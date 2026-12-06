package main

import (
	"context"
	"io"
	"math"
	"net/http"
	"strings"
	"sync"
	"time"
)

const userAgent = "MundoConanEstado/1.0"

type Estado string

const (
	EstadoOK    Estado = "ok"
	EstadoLenta Estado = "lenta"
	EstadoCaida Estado = "caida"
)

// resultado es lo que se observa en una sola petición. "bien" incluye tanto ok como lenta.
type resultado struct {
	bien            bool
	lenta           bool
	tiempoMS        *int64
	diasCertificado *int
}

func nuevoCliente(cfg Config) *http.Client {
	return &http.Client{
		Timeout: time.Duration(cfg.Umbrales.TimeoutMS) * time.Millisecond,
		// No seguimos redirecciones: sitios.json debe contener la url final.
		CheckRedirect: func(req *http.Request, via []*http.Request) error {
			return http.ErrUseLastResponse
		},
	}
}

// comprobar hace una sola petición por web, lee como máximo 1 MB y decide si
// responde bien, si va lenta o si es un fallo. La decisión de "caída" (2 fallos
// seguidos) se toma después, en decidirEstado.
func comprobar(ctx context.Context, s Sitio, cfg Config, cliente *http.Client, ahora time.Time) resultado {
	if cliente == nil {
		cliente = nuevoCliente(cfg)
	}
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, s.URL, nil)
	if err != nil {
		return resultado{}
	}
	req.Header.Set("User-Agent", userAgent)
	req.Header.Set("Accept", "text/html,application/xhtml+xml")

	inicio := time.Now()
	resp, err := cliente.Do(req)
	if err != nil {
		return resultado{}
	}
	defer resp.Body.Close()

	cuerpo, _ := io.ReadAll(io.LimitReader(resp.Body, 1<<20))
	duracion := time.Since(inicio)
	if resp.StatusCode != http.StatusOK || !strings.Contains(string(cuerpo), s.TextoEsperado) {
		return resultado{}
	}

	ms := duracion.Milliseconds()
	r := resultado{bien: true, tiempoMS: &ms}
	if duracion > time.Duration(cfg.Umbrales.LentaMS)*time.Millisecond {
		r.lenta = true
	}
	r.diasCertificado = diasCertificado(resp, ahora)
	return r
}

// diasCertificado lee la fecha del certificado de la propia conexión HTTPS:
// no hace falta una segunda petición. Devuelve null si no se pudo leer.
func diasCertificado(resp *http.Response, ahora time.Time) *int {
	if resp.TLS == nil || len(resp.TLS.PeerCertificates) == 0 {
		return nil
	}
	dias := int(math.Floor(resp.TLS.PeerCertificates[0].NotAfter.Sub(ahora).Hours() / 24))
	if dias < 0 {
		dias = 0
	}
	return &dias
}

// decidirEstado aplica la regla de los 2 fallos seguidos. Un primer fallo no
// cambia el estado visible; un acierto reinicia el contador.
func decidirEstado(anterior Estado, fallos int, r resultado, cfg Config) (Estado, int) {
	if r.bien {
		if r.lenta {
			return EstadoLenta, 0
		}
		return EstadoOK, 0
	}
	fallos++
	if fallos >= cfg.Umbrales.FallosParaCaida {
		return EstadoCaida, fallos
	}
	if anterior == "" {
		return EstadoOK, fallos
	}
	return anterior, fallos
}

func comprobarTodos(ctx context.Context, cfg Config, cliente *http.Client, ahora time.Time) map[string]resultado {
	resultados := make(map[string]resultado, len(cfg.Sitios))
	var mu sync.Mutex
	var wg sync.WaitGroup
	for _, s := range cfg.Sitios {
		wg.Add(1)
		go func(sitio Sitio) {
			defer wg.Done()
			r := comprobar(ctx, sitio, cfg, cliente, ahora)
			mu.Lock()
			resultados[sitio.ID] = r
			mu.Unlock()
		}(s)
	}
	wg.Wait()
	return resultados
}

// conAvisoCertificado decide si una web debe llevar el aviso en la página.
func conAvisoCertificado(dias *int, cfg Config) bool {
	return dias != nil && *dias < cfg.Umbrales.DiasCertificado
}
