// Convierte los Markdown de incidencias/ en docs/datos/incidencias.json.
//
// Uso desde la raíz del repo:
//
//	go run ./scripts/incidencias
//	go run ./scripts/incidencias -check        # no escribe, solo compara
//	go run ./scripts/incidencias -dir=pruebas/incidencias
package main

import (
	"encoding/json"
	"flag"
	"fmt"
	"os"
	"path/filepath"
	"reflect"
	"sort"
	"strings"
	"time"
)

type Incidencia struct {
	ID     string   `json:"id"`
	Titulo string   `json:"titulo"`
	Tipo   string   `json:"tipo"`
	Estado string   `json:"estado"`
	Inicio string   `json:"inicio"`
	Fin    string   `json:"fin"`
	Webs   []string `json:"webs"`
	Texto  string   `json:"texto"`
}

type Salida struct {
	Version     int          `json:"version"`
	Incidencias []Incidencia `json:"incidencias"`
}

func main() {
	entrada := flag.String("dir", "incidencias", "carpeta con los Markdown")
	salida := flag.String("salida", "docs/datos/incidencias.json", "fichero JSON resultante")
	sitios := flag.String("sitios", "sitios.json", "sitios.json para validar los ids")
	check := flag.Bool("check", false, "comprobar que el JSON está actualizado sin escribir")
	flag.Parse()

	ids, err := cargarIds(*sitios)
	if err != nil {
		fmt.Fprintf(os.Stderr, "sitios.json: %v\n", err)
		os.Exit(1)
	}
	generado, err := convertir(*entrada, ids)
	if err != nil {
		fmt.Fprintf(os.Stderr, "incidencias: %v\n", err)
		os.Exit(1)
	}

	contenido, err := json.MarshalIndent(generado, "", "  ")
	if err != nil {
		fmt.Fprintf(os.Stderr, "json: %v\n", err)
		os.Exit(1)
	}
	contenido = append(contenido, '\n')

	if *check {
		actual, err := os.ReadFile(*salida)
		if err != nil {
			fmt.Fprintf(os.Stderr, "%s no existe o no se puede leer: %v\n", *salida, err)
			os.Exit(1)
		}
		var guardado Salida
		if err := json.Unmarshal(actual, &guardado); err != nil {
			fmt.Fprintf(os.Stderr, "%s no es JSON válido: %v\n", *salida, err)
			os.Exit(1)
		}
		if !reflect.DeepEqual(guardado, *generado) {
			fmt.Fprintf(os.Stderr, "%s está desactualizado; ejecuta go run ./scripts/incidencias\n", *salida)
			os.Exit(1)
		}
		fmt.Printf("incidencias.json al día (%d entradas)\n", len(generado.Incidencias))
		return
	}

	if err := os.MkdirAll(filepath.Dir(*salida), 0o755); err != nil {
		fmt.Fprintf(os.Stderr, "carpeta de salida: %v\n", err)
		os.Exit(1)
	}
	if err := os.WriteFile(*salida, contenido, 0o644); err != nil {
		fmt.Fprintf(os.Stderr, "escribir %s: %v\n", *salida, err)
		os.Exit(1)
	}
	fmt.Printf("escrito %s (%d entradas)\n", *salida, len(generado.Incidencias))
}

func cargarIds(ruta string) (map[string]bool, error) {
	contenido, err := os.ReadFile(ruta)
	if err != nil {
		return nil, err
	}
	var datos struct {
		Sitios []struct {
			ID string `json:"id"`
		} `json:"sitios"`
	}
	if err := json.Unmarshal(contenido, &datos); err != nil {
		return nil, err
	}
	ids := make(map[string]bool, len(datos.Sitios))
	for _, s := range datos.Sitios {
		ids[s.ID] = true
	}
	return ids, nil
}

func convertir(dir string, ids map[string]bool) (*Salida, error) {
	entradas, err := os.ReadDir(dir)
	if os.IsNotExist(err) {
		return &Salida{Version: 1, Incidencias: []Incidencia{}}, nil
	}
	if err != nil {
		return nil, err
	}
	salida := &Salida{Version: 1, Incidencias: []Incidencia{}}
	for _, entrada := range entradas {
		if entrada.IsDir() || filepath.Ext(entrada.Name()) != ".md" || strings.HasPrefix(entrada.Name(), "_") {
			continue
		}
		contenido, err := os.ReadFile(filepath.Join(dir, entrada.Name()))
		if err != nil {
			return nil, err
		}
		id := strings.TrimSuffix(entrada.Name(), ".md")
		inc, err := parsear(id, string(contenido), ids)
		if err != nil {
			return nil, fmt.Errorf("%s: %w", entrada.Name(), err)
		}
		salida.Incidencias = append(salida.Incidencias, inc)
	}
	sort.Slice(salida.Incidencias, func(i, j int) bool {
		return salida.Incidencias[i].Inicio < salida.Incidencias[j].Inicio
	})
	return salida, nil
}

func parsear(id, contenido string, ids map[string]bool) (Incidencia, error) {
	var inc Incidencia
	contenido = strings.ReplaceAll(contenido, "\r\n", "\n")
	if !strings.HasPrefix(contenido, "---\n") {
		return inc, fmt.Errorf("falta la cabecera --- al principio")
	}
	resto := strings.TrimPrefix(contenido, "---\n")
	partes := strings.SplitN(resto, "\n---\n", 2)
	if len(partes) != 2 {
		return inc, fmt.Errorf("falta el cierre de la cabecera ---")
	}
	campos := make(map[string]string)
	for _, linea := range strings.Split(partes[0], "\n") {
		linea = strings.TrimSpace(linea)
		if linea == "" || strings.HasPrefix(linea, "#") {
			continue
		}
		clave, valor, ok := strings.Cut(linea, ":")
		if !ok {
			return inc, fmt.Errorf("línea de cabecera no válida: %q", linea)
		}
		campos[strings.TrimSpace(clave)] = strings.TrimSpace(valor)
	}

	inc.ID = id
	inc.Titulo = campos["titulo"]
	inc.Tipo = campos["tipo"]
	inc.Estado = campos["estado"]
	inc.Inicio = campos["inicio"]
	inc.Fin = campos["fin"]

	if inc.Titulo == "" {
		return inc, fmt.Errorf("falta titulo")
	}
	if inc.Tipo != "incidencia" && inc.Tipo != "mantenimiento" {
		return inc, fmt.Errorf("tipo debe ser incidencia o mantenimiento")
	}
	if inc.Estado != "programado" && inc.Estado != "en_curso" && inc.Estado != "resuelto" {
		return inc, fmt.Errorf("estado debe ser programado, en_curso o resuelto")
	}
	if _, err := time.Parse(time.RFC3339, inc.Inicio); err != nil {
		return inc, fmt.Errorf("inicio debe ser RFC3339 con zona horaria: %w", err)
	}
	if inc.Fin != "" {
		if _, err := time.Parse(time.RFC3339, inc.Fin); err != nil {
			return inc, fmt.Errorf("fin debe ser RFC3339 con zona horaria: %w", err)
		}
	}

	inc.Webs = parsearWebs(campos["webs"])
	if len(inc.Webs) == 0 {
		return inc, fmt.Errorf("falta webs")
	}
	for _, web := range inc.Webs {
		if web != "todas" && !ids[web] {
			return inc, fmt.Errorf("web desconocida en sitios.json: %s", web)
		}
	}

	var lineas []string
	for _, linea := range strings.Split(partes[1], "\n") {
		linea = strings.TrimSpace(linea)
		if strings.HasPrefix(linea, "## ") {
			linea = strings.TrimSuffix(strings.TrimPrefix(linea, "## "), ":")
		}
		lineas = append(lineas, linea)
	}
	inc.Texto = strings.TrimSpace(strings.Join(lineas, "\n"))
	if inc.Texto == "" {
		return inc, fmt.Errorf("falta el texto")
	}
	return inc, nil
}

func parsearWebs(valor string) []string {
	valor = strings.TrimSpace(valor)
	valor = strings.TrimPrefix(valor, "[")
	valor = strings.TrimSuffix(valor, "]")
	var webs []string
	for _, web := range strings.Split(valor, ",") {
		web = strings.TrimSpace(web)
		if web != "" {
			webs = append(webs, web)
		}
	}
	return webs
}
