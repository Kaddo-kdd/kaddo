# Kaddo Desktop — Guía de usuario (Español)

Kaddo Desktop permite consultar y administrar el conocimiento de un proyecto Kaddo —Work Items,
Planning, Reports, Audit, Integrations y más— como una app de Windows, sin usar una terminal.
Reutiliza la misma interfaz de Kaddo Admin que obtienes con `kaddo admin`.

## Requisitos

- Windows 10/11 (x64).
- Una carpeta de proyecto Kaddo local (que contenga `.kaddo/config.yml`).
- **No** requiere instalar por separado Node.js, npm ni el CLI de Kaddo — la app es autocontenida.

## Instalación

1. Ejecuta `KaddoDesktop-Setup.exe`.
2. El instalador **no está firmado** (aún no hay certificado), por lo que **Windows SmartScreen
   mostrará una advertencia** en el primer arranque. Elige *Más información → Ejecutar de todas
   formas* si confías en el origen. La app no se presenta como firmada.
3. Kaddo Desktop se instala para el usuario actual en `%LOCALAPPDATA%\KaddoDesktop` y se abre.

## Abrir un proyecto

1. En la pantalla de bienvenida, haz clic en **Abrir proyecto Kaddo existente…** y elige una carpeta
   en el explorador de Windows, o haz clic en un **proyecto reciente**.
2. La app verifica que la carpeta sea un proyecto Kaddo válido (debe contener `.kaddo/config.yml`).
   Si no lo es, verás un mensaje claro y podrás elegir otra carpeta.
3. Una vez validado, Kaddo Desktop arranca un backend local (solo loopback) y muestra la UI de Kaddo
   Admin para ese proyecto. La información coincide exactamente con lo que muestra `kaddo admin` para
   el mismo proyecto.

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

## Lo que NO hace (alcance v1)

- Sin operaciones Git (pull/push/commit), sin publicar PRs.
- Sin colaboración multiusuario ni servidor remoto.
- No crea ni modifica el código fuente de tu proyecto; abrir/cerrar un proyecto nunca ejecuta Git.
- Las funciones de Audit que requieren herramientas externas (p. ej. Docker) no las ejecuta Desktop;
  se informa su disponibilidad, no se instala nada.
- La inicialización guiada de una carpeta no-Kaddo está fuera del alcance v1 (abres proyectos
  existentes).
- Sin auto-actualizaciones; aún sin builds para macOS/Linux.

## Solución de problemas

| Síntoma | Qué hacer |
|---|---|
| SmartScreen bloquea el instalador | El build no está firmado; *Más información → Ejecutar de todas formas* si confías en el origen. |
| "no es un proyecto Kaddo inicializado" | Elige una carpeta con `.kaddo/config.yml`, o inicialízala antes con el CLI de Kaddo. |
| Un proyecto reciente no abre | La carpeta pudo moverse/eliminarse; vuelve a elegirla desde el explorador. |
| La ventana queda en blanco | El backend puede estar arrancando; la app espera a que esté listo antes de mostrar contenido — espera un momento y reábrela. |
| La desinstalación deja una carpeta | Desinstala vía *Configuración → Aplicaciones*; Squirrel puede dejar `%LOCALAPPDATA%\KaddoDesktop` — se puede borrar manualmente. |

## Desinstalación

Usa *Configuración → Aplicaciones → Kaddo Desktop → Desinstalar* en Windows. Tus carpetas de proyecto
y sus datos son independientes de la ubicación de instalación y no se eliminan.
