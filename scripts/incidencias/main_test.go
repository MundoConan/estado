package main

import (
	"encoding/json"
	"fmt"
	"os"
	"path/filepath"
	"reflect"
	"strings"
	"testing"
)

const plantilla = `---
titulo: %s
tipo: %s
estado: %s
inicio: %s
fin: %s
webs: [%s]
---

%s

## Actualizaciones

- 19/12 18:00: confirmado.
`

func escribir(t *testing.T, ruta, contenido string) {
	t.Helper()
	if err := os.WriteFile(ruta, []byte(contenido), 0o644); err != nil {
		t.Fatal(err)
	}
}

func TestConvierteTresIncidenciasOrdenadasPorFecha(t *testing.T) {
	dir := t.TempDir()
	escribir(t, filepath.Join(dir, "2026_12_20_mantenimiento_en_cartas.md"),
		fmt.Sprintf(plantilla, "Mantenimiento en Cartas", "mantenimiento", "programado",
			"2026-12-20T03:00:00+01:00", "2026-12-20T03:30:00+01:00", "cartas",
			"Cartas estará fuera de servicio."))
	escribir(t, filepath.Join(dir, "2026_12_10_caida_de_wiki.md"),
		fmt.Sprintf(plantilla, "Caída de Wiki", "incidencia", "resuelto",
			"2026-12-10T12:00:00+01:00", "2026-12-10T12:45:00+01:00", "wiki",
			"Wiki no respondió durante 45 minutos."))
	escribir(t, filepath.Join(dir, "2026_12_06_lentitud_general.md"),
		fmt.Sprintf(plantilla, "Lentitud general", "incidencia", "en_curso",
			"2026-12-06T09:00:00+01:00", "", "todas",
			"Varias webs responden más lento de lo normal."))
	escribir(t, filepath.Join(dir, "_PLANTILLA.md"), "esto no es una incidencia")

	ids := map[string]bool{"cartas": true, "wiki": true}
	salida, err := convertir(dir, ids)
	if err != nil {
		t.Fatal(err)
	}
	if len(salida.Incidencias) != 3 {
		t.Fatalf("esperaban 3 incidencias, got %d", len(salida.Incidencias))
	}
	primera := salida.Incidencias[0]
	if primera.ID != "2026_12_06_lentitud_general" || primera.Fin != "" || primera.Estado != "en_curso" {
		t.Errorf("primera incidencia mal convertida: %+v", primera)
	}
	if salida.Incidencias[2].ID != "2026_12_20_mantenimiento_en_cartas" {
		t.Error("el orden debe ser por fecha de inicio")
	}
	if !strings.Contains(primera.Texto, "Actualizaciones") || !strings.Contains(primera.Texto, "19/12 18:00") {
		t.Errorf("el texto plano debe incluir las actualizaciones: %q", primera.Texto)
	}
}

func TestRechazaCamposInvalidos(t *testing.T) {
	ids := map[string]bool{"cartas": true}
	for _, caso := range []struct {
		nombre    string
		contenido string
	}{
		{"sin cabecera", "texto sin cabecera"},
		{"tipo malo", fmt.Sprintf(plantilla, "Título", "otro", "resuelto", "2026-12-06T09:00:00+01:00", "", "cartas", "texto")},
		{"estado malo", fmt.Sprintf(plantilla, "Título", "incidencia", "cerrado", "2026-12-06T09:00:00+01:00", "", "cartas", "texto")},
		{"sin zona", fmt.Sprintf(plantilla, "Título", "incidencia", "resuelto", "2026-12-06 09:00:00", "", "cartas", "texto")},
		{"web desconocida", fmt.Sprintf(plantilla, "Título", "incidencia", "resuelto", "2026-12-06T09:00:00+01:00", "", "staff", "texto")},
	} {
		dir := t.TempDir()
		escribir(t, filepath.Join(dir, caso.nombre+".md"), caso.contenido)
		if _, err := convertir(dir, ids); err == nil {
			t.Errorf("%s: esperaba error", caso.nombre)
		}
	}
}

func TestCarpetaVaciaDaJSONVacio(t *testing.T) {
	salida, err := convertir(t.TempDir(), map[string]bool{})
	if err != nil {
		t.Fatal(err)
	}
	if salida.Version != 1 || salida.Incidencias == nil || len(salida.Incidencias) != 0 {
		t.Errorf("esperaba JSON vacío con version 1: %+v", salida)
	}
}

func TestParsearWebs(t *testing.T) {
	webs := parsearWebs("[cartas, wiki, todas]")
	if len(webs) != 3 || webs[0] != "cartas" || webs[2] != "todas" {
		t.Errorf("parseo incorrecto: %v", webs)
	}
}

func TestEjemplosDePruebasCoincidenConElConversor(t *testing.T) {
	ids, err := cargarIds("../../sitios.json")
	if err != nil {
		t.Fatal(err)
	}
	generado, err := convertir("../../pruebas/incidencias", ids)
	if err != nil {
		t.Fatal(err)
	}
	contenido, err := os.ReadFile("../../pruebas/datos/con_problemas/incidencias.json")
	if err != nil {
		t.Fatal(err)
	}
	var guardado Salida
	if err := json.Unmarshal(contenido, &guardado); err != nil {
		t.Fatal(err)
	}
	if !reflect.DeepEqual(guardado, *generado) {
		t.Error("pruebas/datos/con_problemas/incidencias.json no coincide con los Markdown; regenéralo con el conversor")
	}
}
