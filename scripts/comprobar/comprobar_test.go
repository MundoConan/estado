package main

import (
	"context"
	"crypto/tls"
	"crypto/x509"
	"fmt"
	"net/http"
	"net/http/httptest"
	"strings"
	"sync/atomic"
	"testing"
	"time"
)

func configPrueba(urls ...string) Config {
	cfg := Config{
		Umbrales: Umbrales{
			LentaMS:          3000,
			TimeoutMS:        300,
			DiasCertificado:  14,
			DiasHistorial:    90,
			IntervaloMinutos: 5,
			FallosParaCaida:  2,
			Commit:           Commit{TodoBienMinutos: 60, ConProblemasMinutos: 10},
		},
	}
	for i, u := range urls {
		cfg.Sitios = append(cfg.Sitios, Sitio{
			ID:            fmt.Sprintf("web%d", i),
			Nombre:        fmt.Sprintf("Web %d", i),
			URL:           u,
			TextoEsperado: "MundoConan",
		})
	}
	return cfg
}

func servidorBueno(t *testing.T, peticiones *atomic.Int32, agentes *[]string) *httptest.Server {
	t.Helper()
	return httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		peticiones.Add(1)
		*agentes = append(*agentes, r.UserAgent())
		fmt.Fprint(w, "<html><title>MundoConan Cartas</title>MundoConan</html>")
	}))
}

func TestSieteWebsRespondenBienConUnaPeticionCadaUna(t *testing.T) {
	var total atomic.Int32
	var agentes []string
	var servidores []*httptest.Server
	for i := 0; i < 7; i++ {
		servidores = append(servidores, servidorBueno(t, &total, &agentes))
		t.Cleanup(servidores[i].Close)
	}
	urls := make([]string, 0, 7)
	for _, s := range servidores {
		urls = append(urls, s.URL)
	}
	cfg := configPrueba(urls...)
	resultados := comprobarTodos(context.Background(), cfg, nuevoCliente(cfg), time.Now())

	if len(resultados) != 7 {
		t.Fatalf("esperaba 7 resultados, got %d", len(resultados))
	}
	for id, r := range resultados {
		if !r.bien || r.lenta || r.tiempoMS == nil {
			t.Errorf("%s: esperaba ok, got %+v", id, r)
		}
	}
	if n := total.Load(); n != 7 {
		t.Errorf("esperaba 7 peticiones (una por web), got %d", n)
	}
	for _, a := range agentes {
		if a != userAgent {
			t.Errorf("User-Agent esperado %q, got %q", userAgent, a)
		}
	}
}

func TestReglaDeDosFallosSeguidos(t *testing.T) {
	cfg := configPrueba("https://ejemplo.com")

	estado, fallos := decidirEstado(EstadoOK, 0, resultado{}, cfg)
	if estado != EstadoOK || fallos != 1 {
		t.Fatalf("primer fallo: esperaba ok/1, got %s/%d", estado, fallos)
	}
	estado, fallos = decidirEstado(estado, fallos, resultado{}, cfg)
	if estado != EstadoCaida || fallos != 2 {
		t.Fatalf("segundo fallo: esperaba caida/2, got %s/%d", estado, fallos)
	}
	estado, fallos = decidirEstado(estado, fallos, resultado{bien: true}, cfg)
	if estado != EstadoOK || fallos != 0 {
		t.Fatalf("recuperación: esperaba ok/0, got %s/%d", estado, fallos)
	}
}

func TestDosFallosSeguidosConServidorDeMentira(t *testing.T) {
	var bien atomic.Bool
	var peticiones atomic.Int32
	servidor := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		peticiones.Add(1)
		if bien.Load() {
			fmt.Fprint(w, "MundoConan")
			return
		}
		fmt.Fprint(w, "pagina del staff")
	}))
	t.Cleanup(servidor.Close)

	cfg := configPrueba(servidor.URL)
	cliente := nuevoCliente(cfg)
	ahora := time.Now()
	previo := EstadoOK
	fallos := 0

	for i := 0; i < 2; i++ {
		r := comprobar(context.Background(), cfg.Sitios[0], cfg, cliente, ahora)
		if r.bien {
			t.Fatalf("petición %d: el texto equivocado no puede contar como bien", i+1)
		}
		previo, fallos = decidirEstado(previo, fallos, r, cfg)
	}
	if previo != EstadoCaida {
		t.Fatalf("después de dos fallos esperaba caida, got %s", previo)
	}
	bien.Store(true)
	r := comprobar(context.Background(), cfg.Sitios[0], cfg, cliente, ahora)
	previo, fallos = decidirEstado(previo, fallos, r, cfg)
	if previo != EstadoOK || fallos != 0 {
		t.Fatalf("tras recuperarse esperaba ok/0, got %s/%d", previo, fallos)
	}
	if n := peticiones.Load(); n != 3 {
		t.Errorf("esperaba 3 peticiones, got %d", n)
	}
}

func TestResponde200SinElTextoEsperadoEsFallo(t *testing.T) {
	servidor := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.WriteHeader(http.StatusOK)
		fmt.Fprint(w, "<html><title>Otra web</title></html>")
	}))
	t.Cleanup(servidor.Close)
	cfg := configPrueba(servidor.URL)
	r := comprobar(context.Background(), cfg.Sitios[0], cfg, nuevoCliente(cfg), time.Now())
	if r.bien {
		t.Fatal("200 sin el texto esperado debe contar como fallo")
	}
	estado, fallos := decidirEstado(EstadoOK, 0, r, cfg)
	if estado != EstadoOK || fallos != 1 {
		t.Fatalf("el primer fallo no debe marcar caída: got %s/%d", estado, fallos)
	}
}

func TestMasLentoQueElUmbralNoSumaFallos(t *testing.T) {
	servidor := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		time.Sleep(30 * time.Millisecond)
		fmt.Fprint(w, "MundoConan")
	}))
	t.Cleanup(servidor.Close)
	cfg := configPrueba(servidor.URL)
	cfg.Umbrales.LentaMS = 5
	r := comprobar(context.Background(), cfg.Sitios[0], cfg, nuevoCliente(cfg), time.Now())
	if !r.bien || !r.lenta {
		t.Fatalf("esperaba bien+lenta, got %+v", r)
	}
	estado, fallos := decidirEstado(EstadoOK, 3, r, cfg)
	if estado != EstadoLenta || fallos != 0 {
		t.Fatalf("lenta debe reiniciar el contador: got %s/%d", estado, fallos)
	}
}

func TestSinRespuestaCortaEnElTimeout(t *testing.T) {
	servidor := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		<-r.Context().Done()
	}))
	t.Cleanup(servidor.Close)
	cfg := configPrueba(servidor.URL)
	cfg.Umbrales.TimeoutMS = 60
	inicio := time.Now()
	r := comprobar(context.Background(), cfg.Sitios[0], cfg, nuevoCliente(cfg), time.Now())
	if r.bien {
		t.Fatal("una petición sin respuesta no puede contar como bien")
	}
	if time.Since(inicio) > time.Second {
		t.Fatal("el timeout no se respetó")
	}
}

func TestAvisoDeCertificado(t *testing.T) {
	ahora := time.Now()
	for _, caso := range []struct {
		dias     int
		esperado bool
	}{
		{10, true},
		{13, true},
		{14, false},
		{41, false},
	} {
		resp := &http.Response{TLS: &tls.ConnectionState{
			PeerCertificates: []*x509.Certificate{{NotAfter: ahora.AddDate(0, 0, caso.dias)}},
		}}
		dias := diasCertificado(resp, ahora)
		if dias == nil || *dias != caso.dias {
			t.Errorf("días: esperaba %d, got %v", caso.dias, dias)
		}
		if aviso := conAvisoCertificado(dias, configPrueba()); aviso != caso.esperado {
			t.Errorf("aviso con %d días: esperaba %t, got %t", caso.dias, caso.esperado, aviso)
		}
	}
	if dias := diasCertificado(&http.Response{}, ahora); dias != nil {
		t.Errorf("sin TLS esperaba nil, got %v", *dias)
	}
}

func TestNoSigueRedirecciones(t *testing.T) {
	servidor := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		http.Redirect(w, r, "/final", http.StatusFound)
	}))
	t.Cleanup(servidor.Close)
	cfg := configPrueba(servidor.URL)
	cfg.Sitios[0].TextoEsperado = "MundoConan"
	r := comprobar(context.Background(), cfg.Sitios[0], cfg, nuevoCliente(cfg), time.Now())
	if r.bien {
		t.Fatal("una redirección no debe contar como respuesta correcta")
	}
}

func TestConfigRechazaHttpYRedesPrivadas(t *testing.T) {
	for _, caso := range []struct {
		url   string
		pista string
	}{
		{"http://mundoconan.com", "https"},
		{"https://127.0.0.1", "privada"},
		{"https://192.168.1.10", "privada"},
		{"https://localhost", "privada"},
		{"https://wiki.local", "privada"},
	} {
		cfg := configPrueba(caso.url)
		if err := validarConfig(cfg); err == nil || !strings.Contains(err.Error(), caso.pista) {
			t.Errorf("%s: esperaba error con %q, got %v", caso.url, caso.pista, err)
		}
	}
	cfg := configPrueba("https://mundoconan.com")
	cfg.Umbrales.TimeoutMS = 5000
	if err := validarConfig(cfg); err != nil {
		t.Errorf("config válida rechazada: %v", err)
	}
}
