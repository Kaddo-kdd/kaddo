---
title: Kaddo Desktop
description: Consulta y administra el conocimiento de un proyecto Kaddo como app de Windows — sin terminal — reutilizando la interfaz de Kaddo Admin.
---

**Kaddo Desktop** permite consultar y administrar el conocimiento de un proyecto Kaddo —Work Items,
Planning, Reports, Audit, Integrations y más— como una aplicación de Windows, sin usar una terminal.
Reutiliza la misma interfaz de Kaddo Admin que obtienes con [`kaddo admin`](/es/commands/admin/), de
modo que no hay UI paralela ni una segunda fuente de verdad.

Está pensada para perfiles no técnicos (PMs, BAs, POs) que necesitan consultar y mantener el
conocimiento del proyecto sin instalar Node.js, npm ni el CLI de Kaddo.

## Requisitos

- Windows 10/11 (x64).
- Una carpeta de proyecto Kaddo local (que contenga `.kaddo/config.yml`).
- **No** requiere instalar por separado Node.js, npm ni el CLI de Kaddo — la app es autocontenida.

## Instalación

1. Descarga y ejecuta `KaddoDesktop-Setup.exe` desde el release más reciente de **Kaddo Desktop** en la
   [página de Releases del repositorio](https://github.com/Kaddo-kdd/kaddo/releases) (los builds de
   escritorio se etiquetan `desktop-v*`, separados de los releases de librerías `v*`).
2. Si el build **no está firmado**, **Windows SmartScreen** mostrará una advertencia en el primer
   arranque. Elige *Más información → Ejecutar de todas formas* si confías en el origen. La app nunca
   se presenta como firmada cuando no lo está.
3. Kaddo Desktop se instala para el usuario actual en `%LOCALAPPDATA%\KaddoDesktop` y se abre.

## Verifica tu descarga (opcional)

Cada release de Kaddo Desktop adjunta un catálogo `SHA256SUMS` y —una vez aprovisionada la firma—
una firma `SHA256SUMS.minisig` y la clave pública `release-signing-key.pub`.

- **Integridad** — confirma que el instalador coincide con el hash publicado:

  ```powershell
  certutil -hashfile KaddoDesktop-Setup.exe SHA256
  ```

  Compara la salida con la línea correspondiente de `SHA256SUMS`.

- **Autenticidad** — si hay una firma adjunta, verifica el catálogo con
  [minisign](https://jedisct1.github.io/minisign/):

  ```sh
  minisign -Vm SHA256SUMS -p release-signing-key.pub
  ```

> Estas comprobaciones demuestran que el archivo proviene de Kaddo y no fue alterado. Son
> **independientes** de Authenticode / SmartScreen (confianza del SO), que se gestiona en WI-127
> —ver *Instalación*, paso 2.

## Abrir un proyecto

1. En la pantalla de bienvenida, haz clic en **Abrir proyecto Kaddo existente…** y elige una carpeta
   en el explorador de Windows, o haz clic en un **proyecto reciente**.
2. La app verifica que la carpeta sea un proyecto Kaddo válido (debe contener `.kaddo/config.yml`). Si
   no lo es, verás un mensaje claro y podrás elegir otra carpeta.
3. Una vez validado, Kaddo Desktop arranca un backend local (solo loopback) y muestra la UI de Kaddo
   Admin para ese proyecto. La información coincide exactamente con lo que muestra `kaddo admin` para
   el mismo proyecto.

## La barra superior

Con un proyecto abierto, aparece una barra superior dentro de la app, sobre Kaddo Admin:

- **Nombre del proyecto** — el proyecto abierto y su ruta.
- **Recent** — un menú para cambiar a un proyecto reciente.
- **Open…** — elegir otra carpeta de proyecto.
- **← Start** — cerrar el proyecto y volver a la pantalla de bienvenida.

## Cambiar de proyecto / proyectos recientes

- Se recuerdan el último proyecto abierto y los recientes (guardados solo como configuración local de
  la app, nunca como datos del proyecto).
- Abrir otro proyecto detiene limpiamente el backend anterior primero, de modo que los datos y las
  sesiones nunca se mezclan entre proyectos.
- Si una carpeta recordada falta o ya no es válida, la app te lo indica en vez de asumir que sigue
  disponible.

## Cerrar

Cierra la ventana normalmente. El backend local se apaga de forma limpia (sesiones invalidadas,
servidor y SQLite cerrados) — no quedan procesos en segundo plano.

## Actualizaciones automáticas

Cuando un build se publica a través del canal de actualización del proyecto, Kaddo Desktop comprueba
si hay una versión más reciente poco después de arrancar y la descarga en segundo plano; cuando hay
una actualización lista, ofrece reiniciar (**Reiniciar ahora** / **Más tarde**). Si un build no tiene
canal de actualización configurado, la app simplemente nunca encuentra actualizaciones — siempre
puedes reinstalar la última desde la [página de Releases](https://github.com/Kaddo-kdd/kaddo/releases).

## Lo que NO hace (alcance v1)

- Sin operaciones Git (pull/push/commit), sin publicar PRs.
- Sin colaboración multiusuario ni servidor remoto.
- No crea ni modifica el código fuente de tu proyecto; abrir/cerrar un proyecto nunca ejecuta Git.
- Las funciones de Audit que requieren herramientas externas (p. ej. Docker) no las ejecuta Desktop;
  se informa su disponibilidad, no se instala nada.
- La inicialización guiada de una carpeta no-Kaddo está fuera del alcance v1 (abres proyectos
  existentes).
- Aún sin builds para macOS/Linux.

## Solución de problemas

| Síntoma | Qué hacer |
|---|---|
| SmartScreen bloquea el instalador | Un build sin firmar se marca; *Más información → Ejecutar de todas formas* si confías en el origen. |
| "no es un proyecto Kaddo inicializado" | Elige una carpeta con `.kaddo/config.yml`, o inicialízala antes con el CLI de Kaddo. |
| Un proyecto reciente no abre | La carpeta pudo moverse/eliminarse; vuelve a elegirla desde el explorador. |
| La ventana queda en blanco | El backend puede estar arrancando; la app espera a que esté listo antes de mostrar contenido — espera un momento y reábrela. |
| La desinstalación deja una carpeta | Desinstala vía *Configuración → Aplicaciones*; Squirrel puede dejar `%LOCALAPPDATA%\KaddoDesktop` — se puede borrar manualmente. |

## Desinstalación

Usa *Configuración → Aplicaciones → Kaddo Desktop → Desinstalar* en Windows. Tus carpetas de proyecto
y sus datos son independientes de la ubicación de instalación y no se eliminan.

## Seguridad

Kaddo Desktop sigue las mejores prácticas de seguridad de Electron: `contextIsolation: true`,
`nodeIntegration: false`, renderer en sandbox, CSP restrictiva, validación de IPC (incluido el
sender), acceso solo loopback, y preserva la autenticación + CSRF de Kaddo Admin. Nunca se expone
como servidor de red y mantiene las restricciones existentes para operaciones Git y modificación de
conocimiento.
