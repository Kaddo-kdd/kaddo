---
type: feature
id: WI-124
title: >-
  Kaddo Desktop — Sincronización con repositorio (git pull/push in-app +
  auto-refresh local)
status: draft
work_type: feature
knowledge_level: K2
created_at: '2027-01-01'
source:
  type: chat
  imported_at: '2027-01-01'
  source_format: markdown-frontmatter
  source_hash: 8428f053bfb27e144fcb3c28c042b57b4138d23153a7e64049b6430ebc166a60
  inferred: false
generated_by: kaddo-admin
affected_modules: []
summary: >-
  Permitir que un usuario no técnico, desde la app de escritorio Kaddo Desktop
  (WI-123), trabaje sobre un proyecto Kaddo versionado en Git sin usar la
  terminal: traer los cambios del repositorio remoto (pull) y enviar los cambios
  locales (commit + push), además de ver reflejados…
telemetry_work_item_id: 74b87ccc-f74b-4af6-af4c-9402c7f03a3c
original_snapshot:
  title: >-
    Kaddo Desktop — Sincronización con repositorio (git pull/push in-app +
    auto-refresh local)
  description: >-
    Permitir que un usuario no técnico, desde la app de escritorio Kaddo Desktop
    (WI-123), trabaje sobre un proyecto Kaddo versionado en Git sin usar la
    terminal: traer los cambios del repositorio remoto (pull) y enviar los
    cambios locales (commit + push), además de ver reflejados…
  type: feature
---

# Kaddo Desktop — Sincronización con repositorio

## Intención capturada

Permitir que un usuario no técnico, desde la app de escritorio Kaddo Desktop (WI-123),
trabaje sobre un proyecto Kaddo versionado en Git sin usar la terminal: traer los cambios
del repositorio remoto (pull) y enviar los cambios locales (commit + push), además de ver
reflejados en la UI, de forma automática, los cambios que ocurran en los archivos de
`knowledge/` del proyecto mientras la app está abierta.

## Motivación

WI-123 entrega una app local de solo-lectura/administración sobre un proyecto ya clonado.
Los equipos mantienen el conocimiento en Git; hoy, sincronizar requiere terminal. Esta
funcionalidad cierra ese hueco para perfiles no-dev y hace que la app sea útil en un flujo
colaborativo básico basado en Git.

## Alcance (en alcance)

- **Git pull en la app:** un control visible para traer los últimos cambios del remoto del
  proyecto abierto, con indicación de resultado (actualizado / sin cambios / conflicto).
- **Git commit + push en la app:** revisar los archivos modificados del proyecto, escribir
  un mensaje y enviarlos al remoto, con manejo claro de errores (sin remoto, credenciales,
  rechazo por divergencia).
- **Auto-refresh local:** detectar cambios en los archivos de `knowledge/` (y `.kaddo/`) del
  proyecto en disco y refrescar la vista de Admin automáticamente (o avisar para recargar),
  de modo que editar fuera de la app o un pull se reflejen sin reabrir el proyecto.
- **Estado de sincronización:** mostrar rama actual, si hay cambios locales sin enviar, y si
  el remoto está por delante.

## Fuera de alcance

- Resolución de conflictos de merge asistida/visual (más allá de informarlos con claridad).
- Colaboración multiusuario en tiempo real / backend compartido.
- Gestión de credenciales/identidades Git dentro de la app (se apoya en la configuración Git
  existente del sistema del usuario).
- Operaciones Git avanzadas (rebase interactivo, cherry-pick, gestión de ramas).

## Preguntas abiertas

- ¿Qué biblioteca/mecanismo Git usar desde Electron (git del sistema vía child_process vs.
  una lib JS) respetando la política de cadena de suministro pnpm del monorepo?
- ¿El auto-refresh debe ser automático o un aviso "hay cambios, recargar"? ¿Con qué
  granularidad (watch de FS) sin degradar rendimiento?
- ¿Cómo se exponen pull/push sin que la app maneje credenciales en texto plano?
- ¿Reutiliza el módulo `git` existente de Kaddo o es lógica nueva del backend de Admin?

## Notas

- Depende de WI-123 (app base). Debe seguir el ciclo Kaddo (refinamiento → human review →
  ready → implementación) antes de implementarse; esto es solo intención capturada.
- Mantener los mismos controles de seguridad de WI-123 (sin exponer credenciales, acciones
  destructivas confirmadas).
