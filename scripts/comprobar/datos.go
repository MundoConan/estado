package main

import (
	"encoding/json"
	"fmt"
	"os"
	"path/filepath"
	"strconv"
	"strings"
	"time"
)

// SitioActual sigue exactamente el contrato del punto 4 del plan: la página
// solo lee estos campos.
type SitioActual struct {
	ID               string `json:"id"`
	Nombre           string `json:"nombre"`
	URL              string `json:"url"`
	Estado           Estado `json:"estado"`
	TiempoMS         *int64 `json:"tiempo_ms"`
	DiasCertificado  *int   `json:"dias_certificado"`
	AvisoCertificado bool   `json:"aviso_certificado"`
}

type Actual struct {
	Version     int           `json:"version"`
	Actualizado string        `json:"actualizado"`
	Sitios      []SitioActual `json:"sitios"`
}

type Dia struct {
	E string   `json:"e"`
	T []*int64 `json:"t"`
}

type Historial struct {
	Version int                       `json:"version"`
	Sitios  map[string]map[string]Dia `json:"sitios"`
}

// acumulado guarda las muestras de una hora para calcular su media. Vive en
// interno.json, que la página no lee.
type acumulado struct {
	Suma int64 `json:"suma"`
	N    int   `json:"n"`
}

type Interno struct {
	Version            int                             `json:"version"`
	UltimaComprobacion string                          `json:"ultima_comprobacion"`
	UltimoDespliegue   string                          `json:"ultimo_despliegue"`
	Fallos             map[string]int                  `json:"fallos"`
	Tiempos            map[string]map[string]acumulado `json:"tiempos"`
}

func cargarActual(ruta string) (Actual, error) {
	var a Actual
	contenido, err := os.ReadFile(ruta)
	if os.IsNotExist(err) {
		return Actual{Version: 1}, nil
	}
	if err != nil {
		return a, fmt.Errorf("leer %s: %w", ruta, err)
	}
	if err := json.Unmarshal(contenido, &a); err != nil {
		return a, fmt.Errorf("parsear %s: %w", ruta, err)
	}
	return a, nil
}

func cargarHistorial(ruta string) (Historial, error) {
	var h Historial
	contenido, err := os.ReadFile(ruta)
	if os.IsNotExist(err) {
		return nuevoHistorial(), nil
	}
	if err != nil {
		return h, fmt.Errorf("leer %s: %w", ruta, err)
	}
	if err := json.Unmarshal(contenido, &h); err != nil {
		return h, fmt.Errorf("parsear %s: %w", ruta, err)
	}
	if h.Sitios == nil {
		h.Sitios = make(map[string]map[string]Dia)
	}
	return h, nil
}

func nuevoHistorial() Historial {
	return Historial{Version: 1, Sitios: make(map[string]map[string]Dia)}
}

func cargarInterno(ruta string) (Interno, error) {
	var i Interno
	contenido, err := os.ReadFile(ruta)
	if os.IsNotExist(err) {
		return nuevoInterno(), nil
	}
	if err != nil {
		return i, fmt.Errorf("leer %s: %w", ruta, err)
	}
	if err := json.Unmarshal(contenido, &i); err != nil {
		return i, fmt.Errorf("parsear %s: %w", ruta, err)
	}
	if i.Fallos == nil {
		i.Fallos = make(map[string]int)
	}
	if i.Tiempos == nil {
		i.Tiempos = make(map[string]map[string]acumulado)
	}
	return i, nil
}

func nuevoInterno() Interno {
	return Interno{
		Version: 1,
		Fallos:  make(map[string]int),
		Tiempos: make(map[string]map[string]acumulado),
	}
}

func escribirJSON(ruta string, valor any) error {
	contenido, err := json.MarshalIndent(valor, "", "  ")
	if err != nil {
		return err
	}
	contenido = append(contenido, '\n')
	if err := os.MkdirAll(filepath.Dir(ruta), 0o755); err != nil {
		return err
	}
	tmp := ruta + ".tmp"
	if err := os.WriteFile(tmp, contenido, 0o644); err != nil {
		return err
	}
	return os.Rename(tmp, ruta)
}

func estadosPrevios(a Actual) map[string]Estado {
	out := make(map[string]Estado, len(a.Sitios))
	for _, s := range a.Sitios {
		out[s.ID] = s.Estado
	}
	return out
}

func horaDe(texto string) time.Time {
	if texto == "" {
		return time.Time{}
	}
	t, err := time.Parse(time.RFC3339, texto)
	if err != nil {
		return time.Time{}
	}
	return t
}

// cambioRelevante detecta tanto un cambio de estado visible como un cambio
// en el contador de fallos. El contador hay que persistirlo: es lo que permite
// llegar al segundo fallo consecutivo.
func cambioRelevante(estado, anterior Estado, fallos, fallosAnteriores int) bool {
	return estado != anterior || fallos != fallosAnteriores
}

// debeDesplegar decide si esta ejecución publica la página. Los datos se
// guardan en cada ejecución, pero Pages tiene un límite de publicaciones, así
// que el despliegue respeta la cadencia: al momento si cambia el estado, cada
// 10 minutos con problemas y cada hora si todo va bien.
func debeDesplegar(hayCambio bool, ultimo, ahora time.Time, cfg Config, hayProblemas bool) bool {
	if hayCambio || ultimo.IsZero() {
		return true
	}
	minutos := ahora.Sub(ultimo).Minutes()
	if hayProblemas && minutos >= float64(cfg.Umbrales.Commit.ConProblemasMinutos) {
		return true
	}
	return minutos >= float64(cfg.Umbrales.Commit.TodoBienMinutos)
}

func slot(t time.Time) int {
	u := t.UTC()
	return (u.Hour()*60 + u.Minute()) / 5
}

func simbolo(e Estado) rune {
	switch e {
	case EstadoOK:
		return 'o'
	case EstadoLenta:
		return 'l'
	case EstadoCaida:
		return 'x'
	default:
		return '·'
	}
}

func diaNuevo() Dia {
	return Dia{E: strings.Repeat("·", 288), T: make([]*int64, 24)}
}

func ponerSimbolo(d Dia, indice int, e Estado) Dia {
	letras := []rune(d.E)
	for len(letras) < 288 {
		letras = append(letras, '·')
	}
	if indice < 0 || indice > 287 {
		return d
	}
	letras[indice] = simbolo(e)
	d.E = string(letras[:288])
	return d
}

// rellenarDesdeUltima completa con el último estado conocido los minutos que
// no se comprobaron desde la ejecución anterior. Si se cruzó la medianoche,
// rellena el final de ayer y también el principio de hoy: sin eso, cada día
// empezaría con un tramo «sin datos» hasta el primer commit.
func rellenarDesdeUltima(h *Historial, id string, ultima, ahora time.Time, anterior Estado) {
	if ultima.IsZero() {
		return
	}
	fechaHoy := ahora.UTC().Format("2006-01-02")
	fechaUltima := ultima.UTC().Format("2006-01-02")
	if fechaUltima == fechaHoy {
		rellenarHuecos(h, id, fechaHoy, slot(ultima)+1, slot(ahora)-1, anterior)
		return
	}
	rellenarHuecos(h, id, fechaUltima, slot(ultima)+1, 287, anterior)
	rellenarHuecos(h, id, fechaHoy, 0, slot(ahora)-1, anterior)
}

// rellenarHuecos completa con el último estado conocido los minutos que no se
// guardaron entre un commit y el siguiente. No toca días que no existen.
func rellenarHuecos(h *Historial, id, fecha string, desde, hasta int, anterior Estado) {
	dias, ok := h.Sitios[id]
	if !ok {
		return
	}
	d, ok := dias[fecha]
	if !ok {
		return
	}
	for i := desde; i <= hasta; i++ {
		d = ponerSimbolo(d, i, anterior)
	}
	dias[fecha] = d
}

// actualizarMedias escribe en t la media de cada hora con muestras guardadas.
// Recorre todas las fechas del acumulador, no solo la de hoy, para que la
// última hora del día no se pierda al cruzar la medianoche.
func actualizarMedias(h *Historial, id string, tiempos map[string]acumulado) {
	dias, ok := h.Sitios[id]
	if !ok {
		return
	}
	medias := make(map[string]map[int]int64)
	for clave, acum := range tiempos {
		if acum.N == 0 || len(clave) < 12 {
			continue
		}
		hora, err := strconv.Atoi(clave[11:])
		if err != nil || hora < 0 || hora > 23 {
			continue
		}
		fecha := clave[:10]
		if medias[fecha] == nil {
			medias[fecha] = make(map[int]int64)
		}
		medias[fecha][hora] = acum.Suma / int64(acum.N)
	}
	for fecha, porHora := range medias {
		d, ok := dias[fecha]
		if !ok {
			continue
		}
		if d.T == nil {
			d.T = make([]*int64, 24)
		}
		for hora, media := range porHora {
			m := media
			d.T[hora] = &m
		}
		dias[fecha] = d
	}
}

func recortarHistorial(h *Historial, ahora time.Time, dias int) {
	corte := ahora.UTC().AddDate(0, 0, -(dias - 1)).Format("2006-01-02")
	for id, porFecha := range h.Sitios {
		for fecha := range porFecha {
			if fecha < corte {
				delete(porFecha, fecha)
			}
		}
		h.Sitios[id] = porFecha
	}
}

func (i *Interno) sumar(id, fecha string, hora int, ms int64) {
	if i.Tiempos[id] == nil {
		i.Tiempos[id] = make(map[string]acumulado)
	}
	clave := fecha + "-" + strconv.Itoa(hora)
	a := i.Tiempos[id][clave]
	a.Suma += ms
	a.N++
	i.Tiempos[id][clave] = a
}

func recortarInterno(i *Interno, ahora time.Time, dias int) {
	corte := ahora.UTC().AddDate(0, 0, -(dias - 1)).Format("2006-01-02")
	for id, tiempos := range i.Tiempos {
		for clave := range tiempos {
			if len(clave) >= 10 && clave[:10] < corte {
				delete(tiempos, clave)
			}
		}
		i.Tiempos[id] = tiempos
	}
}
