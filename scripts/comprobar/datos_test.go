package main

import (
	"os"
	"path/filepath"
	"strings"
	"testing"
	"time"
)

func TestCadenaTiene288HuecosYSimbolosCorrectos(t *testing.T) {
	d := diaNuevo()
	if n := len([]rune(d.E)); n != 288 {
		t.Fatalf("esperaba 288 huecos, got %d", n)
	}
	if len(d.T) != 24 {
		t.Fatalf("esperaba 24 horas, got %d", len(d.T))
	}
	d = ponerSimbolo(d, 0, EstadoOK)
	d = ponerSimbolo(d, 100, EstadoLenta)
	d = ponerSimbolo(d, 287, EstadoCaida)
	letras := []rune(d.E)
	if letras[0] != 'o' || letras[100] != 'l' || letras[287] != 'x' {
		t.Fatalf("símbolos mal escritos: %c %c %c", letras[0], letras[100], letras[287])
	}
}

func TestRellenarHuecosEntreCommits(t *testing.T) {
	h := nuevoHistorial()
	h.Sitios["cartas"] = map[string]Dia{"2026-12-06": diaNuevo()}
	rellenarHuecos(&h, "cartas", "2026-12-06", 12, 14, EstadoOK)
	letras := []rune(h.Sitios["cartas"]["2026-12-06"].E)
	for i, quiere := range map[int]rune{11: '·', 12: 'o', 13: 'o', 14: 'o', 15: '·'} {
		if letras[i] != quiere {
			t.Errorf("hueco %d: esperaba %c, got %c", i, quiere, letras[i])
		}
	}
	rellenarHuecos(&h, "inexistente", "2026-12-06", 0, 287, EstadoOK)
}

func TestHistorialSeRecortaA90Dias(t *testing.T) {
	h := nuevoHistorial()
	h.Sitios["cartas"] = make(map[string]Dia)
	ahora := time.Date(2026, 12, 6, 12, 0, 0, 0, time.UTC)
	for i := 0; i < 91; i++ {
		fecha := ahora.AddDate(0, 0, -i).Format("2006-01-02")
		h.Sitios["cartas"][fecha] = diaNuevo()
	}
	interno := nuevoInterno()
	interno.Tiempos["cartas"] = make(map[string]acumulado)
	for i := 0; i < 91; i++ {
		fecha := ahora.AddDate(0, 0, -i).Format("2006-01-02")
		interno.Tiempos["cartas"][fecha+"-12"] = acumulado{Suma: 100, N: 1}
	}
	recortarHistorial(&h, ahora, 90)
	recortarInterno(&interno, ahora, 90)
	if n := len(h.Sitios["cartas"]); n != 90 {
		t.Errorf("esperaban 90 días, got %d", n)
	}
	if _, ok := h.Sitios["cartas"]["2026-09-06"]; ok {
		t.Error("el día 91 sigue en el historial")
	}
	if n := len(interno.Tiempos["cartas"]); n != 90 {
		t.Errorf("esperaban 90 horas en interno, got %d", n)
	}
}

func TestCambioRelevanteIncluyeContadorDeFallos(t *testing.T) {
	if !cambioRelevante(EstadoOK, EstadoOK, 1, 0) {
		t.Error("el primer fallo hay que guardarlo aunque el estado visible no cambie")
	}
	if !cambioRelevante(EstadoOK, EstadoCaida, 0, 2) {
		t.Error("la recuperación es un cambio")
	}
	if cambioRelevante(EstadoOK, EstadoOK, 0, 0) {
		t.Error("sin cambios no hay nada que guardar")
	}
}

func TestCadenciaDeDespliegue(t *testing.T) {
	cfg := configPrueba("https://mundoconan.com")
	ahora := time.Date(2026, 12, 6, 12, 0, 0, 0, time.UTC)

	if !debeDesplegar(true, ahora.Add(-time.Minute), ahora, cfg, false) {
		t.Error("un cambio de estado se publica al momento")
	}
	if !debeDesplegar(false, time.Time{}, ahora, cfg, false) {
		t.Error("la primera ejecución publica la página")
	}
	if debeDesplegar(false, ahora.Add(-59*time.Minute), ahora, cfg, false) {
		t.Error("sin cambios y todo bien, antes de una hora no se publica")
	}
	if !debeDesplegar(false, ahora.Add(-60*time.Minute), ahora, cfg, false) {
		t.Error("sin cambios, a la hora se publica")
	}
	if debeDesplegar(false, ahora.Add(-9*time.Minute), ahora, cfg, true) {
		t.Error("con problemas, antes de 10 minutos no se publica")
	}
	if !debeDesplegar(false, ahora.Add(-10*time.Minute), ahora, cfg, true) {
		t.Error("con problemas, a los 10 minutos se publica")
	}
}

func TestMedianocheRellenaElPrincipioDelDia(t *testing.T) {
	h := nuevoHistorial()
	h.Sitios["cartas"] = map[string]Dia{
		"2026-12-06": diaNuevo(),
		"2026-12-07": diaNuevo(),
	}
	ultima := time.Date(2026, 12, 6, 23, 30, 0, 0, time.UTC)
	ahora := time.Date(2026, 12, 7, 0, 31, 0, 0, time.UTC)

	rellenarDesdeUltima(&h, "cartas", ultima, ahora, EstadoOK)

	ayer := []rune(h.Sitios["cartas"]["2026-12-06"].E)
	for i := 283; i <= 287; i++ {
		if ayer[i] != 'o' {
			t.Errorf("final de ayer, posición %d: esperaba o, got %c", i, ayer[i])
		}
	}
	hoy := []rune(h.Sitios["cartas"]["2026-12-07"].E)
	for i := 0; i <= 5; i++ {
		if hoy[i] != 'o' {
			t.Errorf("principio de hoy, posición %d: esperaba o, got %c", i, hoy[i])
		}
	}
	if hoy[6] != '·' {
		t.Errorf("la posición actual no la rellena esta función: got %c", hoy[6])
	}
}

func TestMediasHorariasDeTodasLasFechas(t *testing.T) {
	h := nuevoHistorial()
	h.Sitios["cartas"] = map[string]Dia{
		"2026-12-06": diaNuevo(),
		"2026-12-05": diaNuevo(),
	}
	tiempos := map[string]acumulado{
		"2026-12-06-10": {Suma: 100 + 200, N: 2},
		"2026-12-05-23": {Suma: 999, N: 1},
	}
	actualizarMedias(&h, "cartas", tiempos)
	media := h.Sitios["cartas"]["2026-12-06"].T[10]
	if media == nil || *media != 150 {
		t.Fatalf("esperaba media 150, got %v", media)
	}
	// La última hora del día anterior también se escribe al cruzar medianoche.
	ultima := h.Sitios["cartas"]["2026-12-05"].T[23]
	if ultima == nil || *ultima != 999 {
		t.Fatalf("esperaba la media de ayer a las 23, got %v", ultima)
	}
	if otra := h.Sitios["cartas"]["2026-12-06"].T[11]; otra != nil {
		t.Error("una hora sin muestras debe quedar en null")
	}
}

func TestEscrituraYLecturaDeDatos(t *testing.T) {
	dir := t.TempDir()
	ruta := filepath.Join(dir, "actual.json")
	valor := Actual{
		Version:     1,
		Actualizado: "2026-12-06T12:00:00Z",
		Sitios: []SitioActual{{
			ID: "cartas", Nombre: "Cartas", URL: "https://cartas.mundoconan.com",
			Estado: EstadoOK, AvisoCertificado: false,
		}},
	}
	if err := escribirJSON(ruta, valor); err != nil {
		t.Fatal(err)
	}
	leido, err := cargarActual(ruta)
	if err != nil {
		t.Fatal(err)
	}
	if leido.Actualizado != valor.Actualizado || len(leido.Sitios) != 1 {
		t.Fatalf("round trip incorrecto: %+v", leido)
	}
	contenido, err := os.ReadFile(ruta)
	if err != nil {
		t.Fatal(err)
	}
	if !strings.Contains(string(contenido), "\"tiempo_ms\": null") {
		t.Error("el contrato pide tiempo_ms null y con sangría")
	}
}

func TestSlot(t *testing.T) {
	momento := time.Date(2026, 12, 6, 17, 59, 0, 0, time.UTC)
	if n := slot(momento); n != 215 {
		t.Errorf("17:59 debe ser el hueco 215, got %d", n)
	}
}
