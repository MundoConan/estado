// Comprobador de las webs públicas de MundoConan.
//
// Uso desde la raíz del repo:
//
//	go run ./scripts/comprobar                       # escribe datos, no hace commit
//	go run ./scripts/comprobar -commit               # lo que usa la Action
//	go run ./scripts/comprobar -ahora=2026-12-06T17:00:00Z -dir=/tmp/datos
package main

import (
	"context"
	"flag"
	"fmt"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"time"
)

func main() {
	rutaConfig := flag.String("config", "sitios.json", "fichero de configuración")
	dirDatos := flag.String("dir", "docs/datos", "carpeta donde se escriben los JSON")
	hacerPush := flag.Bool("commit", false, "hacer commit y push cuando haya datos nuevos")
	horaTexto := flag.String("ahora", "", "hora UTC simulada (RFC3339), solo para pruebas")
	flag.Parse()

	ahora := time.Now().UTC()
	if *horaTexto != "" {
		horasimulada, err := time.Parse(time.RFC3339, *horaTexto)
		if err != nil {
			fmt.Fprintf(os.Stderr, "ahora no válido: %v\n", err)
			os.Exit(1)
		}
		ahora = horasimulada.UTC()
	}

	cfg, err := cargarConfig(*rutaConfig)
	if err != nil {
		fmt.Fprintf(os.Stderr, "configuración: %v\n", err)
		os.Exit(1)
	}

	rutaActual := filepath.Join(*dirDatos, "actual.json")
	rutaHistorial := filepath.Join(*dirDatos, "historial.json")
	rutaInterno := filepath.Join(*dirDatos, "interno.json")
	anterior, err := cargarActual(rutaActual)
	if err != nil {
		fmt.Fprintf(os.Stderr, "actual.json: %v\n", err)
		os.Exit(1)
	}
	historial, err := cargarHistorial(rutaHistorial)
	if err != nil {
		fmt.Fprintf(os.Stderr, "historial.json: %v\n", err)
		os.Exit(1)
	}
	interno, err := cargarInterno(rutaInterno)
	if err != nil {
		fmt.Fprintf(os.Stderr, "interno.json: %v\n", err)
		os.Exit(1)
	}

	previos := estadosPrevios(anterior)
	ultima := horaDe(interno.UltimaComprobacion)
	ultimoDespliegue := horaDe(interno.UltimoDespliegue)
	observaciones := comprobarTodos(context.Background(), cfg, nuevoCliente(cfg), ahora)

	nuevo := Actual{Version: 1}
	hayCambio := false
	hayProblemas := false
	fechaHoy := ahora.UTC().Format("2006-01-02")
	indiceHoy := slot(ahora)

	for _, s := range cfg.Sitios {
		r := observaciones[s.ID]
		fallosAnteriores := interno.Fallos[s.ID]
		estado, fallos := decidirEstado(previos[s.ID], fallosAnteriores, r, cfg)
		// El contador también se guarda al momento: si el primer fallo no se
		// persistiera, la ejecución siguiente empezaría en 0 y nunca se
		// alcanzarían los 2 fallos seguidos que marcan la caída.
		if cambioRelevante(estado, previos[s.ID], fallos, fallosAnteriores) {
			hayCambio = true
		}
		if estado != EstadoOK {
			hayProblemas = true
		}
		interno.Fallos[s.ID] = fallos

		nuevo.Sitios = append(nuevo.Sitios, SitioActual{
			ID:               s.ID,
			Nombre:           s.Nombre,
			URL:              s.URL,
			Estado:           estado,
			TiempoMS:         r.tiempoMS,
			DiasCertificado:  r.diasCertificado,
			AvisoCertificado: conAvisoCertificado(r.diasCertificado, cfg),
		})

		if historial.Sitios[s.ID] == nil {
			historial.Sitios[s.ID] = make(map[string]Dia)
		}
		if _, ok := historial.Sitios[s.ID][fechaHoy]; !ok {
			historial.Sitios[s.ID][fechaHoy] = diaNuevo()
		}
		dia := historial.Sitios[s.ID][fechaHoy]
		dia = ponerSimbolo(dia, indiceHoy, estado)
		historial.Sitios[s.ID][fechaHoy] = dia

		rellenarDesdeUltima(&historial, s.ID, ultima, ahora, previos[s.ID])

		if r.tiempoMS != nil {
			interno.sumar(s.ID, fechaHoy, ahora.Hour(), *r.tiempoMS)
		}
	}
	// Las medias se calculan después de acumular todas las muestras y se
	// escriben para cualquier fecha con datos, no solo la de hoy.
	for _, s := range cfg.Sitios {
		actualizarMedias(&historial, s.ID, interno.Tiempos[s.ID])
	}

	desplegar := debeDesplegar(hayCambio, ultimoDespliegue, ahora, cfg, hayProblemas)
	nuevo.Actualizado = ahora.Format(time.RFC3339)
	interno.UltimaComprobacion = nuevo.Actualizado
	if desplegar {
		interno.UltimoDespliegue = nuevo.Actualizado
	}
	recortarHistorial(&historial, ahora, cfg.Umbrales.DiasHistorial)
	recortarInterno(&interno, ahora, cfg.Umbrales.DiasHistorial)

	// Los tres JSON se guardan en cada ejecución: así el acumulador de tiempos
	// y el contador de fallos no se pierden entre despliegues.
	for _, archivo := range []struct {
		ruta  string
		valor any
	}{
		{rutaActual, nuevo},
		{rutaHistorial, historial},
		{rutaInterno, interno},
	} {
		if err := escribirJSON(archivo.ruta, archivo.valor); err != nil {
			fmt.Fprintf(os.Stderr, "escribir %s: %v\n", archivo.ruta, err)
			os.Exit(1)
		}
	}
	if *hacerPush {
		if err := commitYPush(*dirDatos, nuevo.Actualizado); err != nil {
			fmt.Fprintf(os.Stderr, "git: %v\n", err)
			os.Exit(1)
		}
	}

	for _, s := range nuevo.Sitios {
		tiempo := "sin tiempo"
		if s.TiempoMS != nil {
			tiempo = fmt.Sprintf("%d ms", *s.TiempoMS)
		}
		fmt.Printf("%s: %s (%s)\n", s.ID, s.Estado, tiempo)
	}
	fmt.Printf("desplegar=%t\n", desplegar)
}

func commitYPush(dirDatos, instante string) error {
	archivos := []string{
		filepath.Join(dirDatos, "actual.json"),
		filepath.Join(dirDatos, "historial.json"),
		filepath.Join(dirDatos, "interno.json"),
	}
	if salida, err := ejecutarGit(append([]string{"add"}, archivos...)...); err != nil {
		return fmt.Errorf("git add: %w: %s", err, salida)
	}
	// git diff --cached --quiet devuelve 0 si no hay nada que commitear.
	if err := exec.Command("git", "diff", "--cached", "--quiet").Run(); err == nil {
		return nil
	}
	mensaje := "actualiza estados " + instante
	salida, err := ejecutarGit(
		"-c", "user.name=github-actions[bot]",
		"-c", "user.email=41898282+github-actions[bot]@users.noreply.github.com",
		"commit", "-m", mensaje,
	)
	if err != nil {
		return fmt.Errorf("git commit: %w: %s", err, salida)
	}
	// La rama data es una foto generada, no historia: se reemplaza entera en
	// cada ejecución para que el repo no crezca con 288 commits al día.
	salida, err = ejecutarGit("push", "--force", "origin", "HEAD:data")
	if err != nil {
		return fmt.Errorf("git push a data: %w: %s", err, salida)
	}
	return nil
}

func ejecutarGit(args ...string) (string, error) {
	salida, err := exec.Command("git", args...).CombinedOutput()
	return strings.TrimSpace(string(salida)), err
}
