package main

import (
	"encoding/json"
	"fmt"
	"net"
	"net/url"
	"os"
	"strings"
)

// Sitio es una web vigilada. Los ids son la clave usada en todos los ficheros JSON.
type Sitio struct {
	ID            string `json:"id"`
	Nombre        string `json:"nombre"`
	URL           string `json:"url"`
	TextoEsperado string `json:"texto_esperado"`
}

// Commit controla cada cuánto se guarda un estado sin cambios.
type Commit struct {
	TodoBienMinutos     int `json:"todo_bien_minutos"`
	ConProblemasMinutos int `json:"con_problemas_minutos"`
}

// Umbrales son los números del encargo. Viven en sitios.json para no tocar código.
type Umbrales struct {
	LentaMS          int    `json:"lenta_ms"`
	TimeoutMS        int    `json:"timeout_ms"`
	DiasCertificado  int    `json:"dias_certificado"`
	DiasHistorial    int    `json:"dias_historial"`
	IntervaloMinutos int    `json:"intervalo_minutos"`
	FallosParaCaida  int    `json:"fallos_para_caida"`
	Commit           Commit `json:"commit"`
}

type Config struct {
	Sitios   []Sitio  `json:"sitios"`
	Umbrales Umbrales `json:"umbrales"`
}

func cargarConfig(ruta string) (Config, error) {
	var cfg Config
	contenido, err := os.ReadFile(ruta)
	if err != nil {
		return cfg, fmt.Errorf("leer %s: %w", ruta, err)
	}
	if err := json.Unmarshal(contenido, &cfg); err != nil {
		return cfg, fmt.Errorf("parsear %s: %w", ruta, err)
	}

	// Valores por defecto: si falta un umbral, el script sigue con los del encargo.
	u := &cfg.Umbrales
	if u.LentaMS == 0 {
		u.LentaMS = 3000
	}
	if u.TimeoutMS == 0 {
		u.TimeoutMS = 15000
	}
	if u.DiasCertificado == 0 {
		u.DiasCertificado = 14
	}
	if u.DiasHistorial == 0 {
		u.DiasHistorial = 90
	}
	if u.IntervaloMinutos == 0 {
		u.IntervaloMinutos = 5
	}
	if u.FallosParaCaida == 0 {
		u.FallosParaCaida = 2
	}
	if u.Commit.TodoBienMinutos == 0 {
		u.Commit.TodoBienMinutos = 60
	}
	if u.Commit.ConProblemasMinutos == 0 {
		u.Commit.ConProblemasMinutos = 10
	}

	if err := validarConfig(cfg); err != nil {
		return cfg, err
	}
	return cfg, nil
}

func validarConfig(cfg Config) error {
	if len(cfg.Sitios) == 0 {
		return fmt.Errorf("sitios.json no tiene webs")
	}
	vistos := make(map[string]bool, len(cfg.Sitios))
	for _, s := range cfg.Sitios {
		if s.ID == "" {
			return fmt.Errorf("hay una web sin id")
		}
		if vistos[s.ID] {
			return fmt.Errorf("id repetido: %s", s.ID)
		}
		vistos[s.ID] = true
		if s.Nombre == "" || s.TextoEsperado == "" {
			return fmt.Errorf("%s: faltan nombre o texto esperado", s.ID)
		}
		u, err := url.Parse(s.URL)
		if err != nil || u.Hostname() == "" {
			return fmt.Errorf("%s: url no válida: %s", s.ID, s.URL)
		}
		if u.Scheme != "https" {
			return fmt.Errorf("%s: solo se admiten urls https:// (recibida %q)", s.ID, s.URL)
		}
		if u.User != nil {
			return fmt.Errorf("%s: la url no puede llevar usuario ni contraseña", s.ID)
		}
		if esPrivada(u.Hostname()) {
			return fmt.Errorf("%s: la url apunta a una red local o privada: %s", s.ID, s.URL)
		}
	}
	u := cfg.Umbrales
	if u.LentaMS <= 0 || u.TimeoutMS <= 0 || u.LentaMS >= u.TimeoutMS {
		return fmt.Errorf("umbrales de tiempo no válidos: lenta_ms debe ser menor que timeout_ms")
	}
	if u.DiasCertificado <= 0 || u.DiasHistorial <= 0 || u.IntervaloMinutos <= 0 || u.FallosParaCaida < 1 {
		return fmt.Errorf("umbrales no válidos")
	}
	if u.Commit.TodoBienMinutos <= 0 || u.Commit.ConProblemasMinutos <= 0 {
		return fmt.Errorf("los intervalos de commit deben ser positivos")
	}
	if u.IntervaloMinutos > u.Commit.ConProblemasMinutos || u.Commit.ConProblemasMinutos > u.Commit.TodoBienMinutos {
		return fmt.Errorf("el intervalo de comprobación debe ser menor que el de commit con problemas, y este menor que el de commit normal")
	}
	return nil
}

func esPrivada(host string) bool {
	h := strings.ToLower(strings.Trim(host, "[]"))
	if h == "localhost" || strings.HasSuffix(h, ".localhost") || strings.HasSuffix(h, ".local") || strings.HasSuffix(h, ".internal") {
		return true
	}
	ip := net.ParseIP(h)
	if ip == nil {
		return false
	}
	return ip.IsPrivate() || ip.IsLoopback() || ip.IsLinkLocalUnicast() || ip.IsLinkLocalMulticast() || ip.IsUnspecified()
}
