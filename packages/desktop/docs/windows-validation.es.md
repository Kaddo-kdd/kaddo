# Procedimiento de validación en Windows limpio — Kaddo Desktop (WI-123 AC-17)

AC-17 exige validar la app en un **entorno Windows limpio** (sin Node.js/npm/Kaddo CLI global) con un
proyecto Kaddo existente. Esta es la evidencia ya obtenida y el procedimiento para la firma final en
una VM pristina.

## Evidencia ya obtenida (entorno de desarrollo Windows 11)

- Electron 45.8.3 / Node 24.24.0 / Windows 11 x64.
- App **empaquetada** e **instalada** (`KaddoDesktop-Setup.exe` → `%LOCALAPPDATA%\KaddoDesktop`)
  ejecutada de punta a punta: backend loopback, sesión SQLite (`node:sqlite`), `/overview` 200,
  `/work-items` = 114 (datos reales), apagado limpio, install → run → uninstall.
- La app es **autocontenida**: empaqueta su propio runtime de Node (vía Electron) y todo el backend
  bundleado; no invoca Node/npm/CLI del sistema.

## Pendiente: validación en VM 100% limpia

El equipo de desarrollo tiene Node instalado, por lo que la ausencia de dependencia del Node del
sistema está demostrada por construcción (runtime embebido + bundle), pero **no** ejecutada en una
máquina sin Node. Procedimiento recomendado para la firma final (manual o en runner de Windows de CI):

1. Provisionar una VM Windows 10/11 x64 recién instalada, **sin** Node.js/npm/Kaddo CLI.
   Verificar: `where node` y `where npm` no devuelven nada.
2. Copiar a la VM: `KaddoDesktop-Setup.exe` y una carpeta de proyecto Kaddo válida (con
   `.kaddo/config.yml`).
3. **Escenario A (instalación):** ejecutar el instalador. SmartScreen advertirá (sin firma) →
   *Más información → Ejecutar de todas formas*. Confirmar que arranca desde el menú Inicio, sin
   terminal, y que aparece la pantalla de bienvenida.
4. **Escenario B (proyecto existente):** abrir la carpeta del proyecto; confirmar que el backend
   arranca, Admin es navegable y la información coincide con `kaddo admin` (si se dispone de él en
   otra máquina).
5. **Escenario C (proyecto inválido):** abrir una carpeta sin `.kaddo/config.yml`; confirmar error
   comprensible y que no se modifica ningún archivo.
6. **Escenario D (persistencia):** navegar Work Items, cerrar; reabrir; confirmar almacenamiento
   intacto y ausencia de procesos huérfanos (Administrador de tareas: sin `KaddoDesktop.exe`).
7. **Escenario E (cambio de proyecto):** abrir un segundo proyecto; confirmar que no se mezclan datos
   ni sesiones.
8. **Escenario F (Audit/opcionales):** abrir Audit; confirmar que reporta disponibilidad de
   herramientas externas/Docker sin instalarlas ni ejecutarlas fuera de los controles.
9. **Escenario G (app empaquetada):** repetir las comprobaciones principales sobre el instalador real
   (no dev). Confirmar resolución de módulos/paths, frontend cargado, API funcional, SQLite
   compatible, y desinstalación vía *Configuración → Aplicaciones*.
10. **Smoke automatizado (opcional):** en la VM, ejecutar el `.exe` instalado con
    `KADDO_DESKTOP_SMOKE=<ruta-proyecto>` y `KADDO_DESKTOP_SMOKE_OUT=<archivo>`; confirmar
    `"pass": true` en el archivo de resultado.

## Estado

- AC-17: **validado en Windows 11** (desarrollo) con la app instalada; **pendiente** la ejecución del
  procedimiento anterior en una VM pristina para la firma final del DoD.
