# Revisión de seguridad — Kaddo Desktop (WI-123 AC-11)

Revisión de las prácticas de seguridad de Electron aplicadas en `@kaddo/desktop`, con evidencia en
código. Fecha: 2027-01-01. Ámbito: MVP (Fase 5).

## Resumen

| Control (WI-123 §4.7) | Estado | Evidencia |
|---|---|---|
| `contextIsolation: true` | ✅ | `src/main/index.js` (webPreferences) |
| `nodeIntegration: false` | ✅ | `src/main/index.js` (webPreferences) |
| Sandbox del renderer (`sandbox: true`) | ✅ | `src/main/index.js` (webPreferences) |
| `webSecurity: true` | ✅ | `src/main/index.js` (webPreferences) |
| Preload mínimo (sin Node, sin ipcRenderer genérico) | ✅ | `src/preload/index.js` |
| Validación de IPC incl. sender | ✅ | `fromTrustedSender()` en cada `ipcMain.handle` |
| Sin acceso directo a FS desde el renderer | ✅ | El bridge solo expone 4 invokes de proyecto |
| Sin exposición de comandos de sistema | ✅ | No hay canal de shell/exec en el preload |
| Navegación restringida a contenido autorizado | ✅ | `will-navigate` + `isAuthorized()` |
| Enlaces externos de forma controlada | ✅ | `setWindowOpenHandler` → `shell.openExternal` (solo http/https/mailto) |
| Bloqueo de `<webview>` | ✅ | `will-attach-webview` → preventDefault |
| Solo loopback (no servidor accesible por red) | ✅ | `createAdminServer({ host: '127.0.0.1' })`; puerto efímero |
| Auth + CSRF del Admin Server preservados | ✅ | La ventana carga la URL loopback; cookie `httpOnly`+`SameSite=strict` y guard de Origin del server intactos |
| Elección explícita de proyecto por el usuario | ✅ | Solo se abre vía diálogo del SO o recientes confirmados |
| CSP en pantallas propias | ✅ | `src/renderer/welcome.html` (meta CSP estricta, sin `unsafe-inline`; estilos en `welcome.css`) |
| Una sola instancia (evita corrupción de storage) | ✅ | `app.requestSingleInstanceLock()` |

## Detalle

### Aislamiento del renderer
El `BrowserWindow` usa `contextIsolation: true`, `nodeIntegration: false` y `sandbox: true`. El
renderer no puede acceder a `require`, `process` ni APIs de Node. Toda interacción con el proceso main
pasa por un bridge explícito (`contextBridge.exposeInMainWorld('kaddo', …)`) con exactamente cuatro
métodos (`openProjectDialog`, `openProjectPath`, `closeProject`, `getState`). No se expone
`ipcRenderer` genérico ni ningún canal de FS/shell.

### Validación de IPC (incluye sender)
Cada manejador `ipcMain.handle` verifica `event.sender === mainWindow.webContents` antes de actuar
(`fromTrustedSender`). Un frame no confiable recibe `{ ok:false, reason:'Untrusted sender.' }`.

### Navegación y enlaces externos
`will-navigate` solo permite `file://` (pantalla de bienvenida) y el origen loopback del Admin Server
activo; cualquier otra URL se cancela y se abre con `shell.openExternal`, filtrando a
`http/https/mailto`. `setWindowOpenHandler` niega popups y enruta su URL del mismo modo.
`will-attach-webview` bloquea la incrustación de `<webview>`.

### Superficie de red
El backend se crea con `host: '127.0.0.1'` y un puerto efímero gestionado por la app; nunca escucha en
`0.0.0.0`. Por tanto Desktop no es un servidor accesible por red (WI-123 §4.7).

### Auth / CSRF
Desktop no reimplementa autenticación: carga la UI desde `http://127.0.0.1:<port>/`, de modo que la
cookie de sesión (`httpOnly`, `SameSite=strict`) y el guard de Origin para escrituras del Admin Server
siguen aplicando igual que en `kaddo admin`. No se inyectan credenciales ni se desactiva CSRF.

## Hallazgos / limitaciones

1. **CSP del renderer propio:** ~~`style-src 'unsafe-inline'`~~ **Resuelto.** Los estilos se movieron a
   `src/renderer/welcome.css` y la CSP se endureció a `style-src 'self'` (sin `unsafe-inline`); el
   warning de Electron ya no aparece (verificado en smoke).
2. **CSP de la UI Admin:** la define `@kaddo/admin`; queda fuera del alcance de este paquete.
3. **Firma de código:** el instalador es **sin firmar** (no hay certificado). SmartScreen advertirá; no
   debe presentarse como firmado. No es una vulnerabilidad del runtime, sí una limitación de
   distribución/confianza (WI-123 §4.8).
4. **Sandbox de auditoría (Docker):** el camino de `discoverAuditIsolated` no está disponible en el build
   empaquetado (fuera de MVP, escenario F); los endpoints de Audit que lo requieren responden 503.
5. **`--no-sandbox` en CI:** se usa solo para ejecutar el smoke en entornos sin GPU/sandbox del SO; la
   configuración de producción mantiene `sandbox: true`.

## Restricciones preservadas
Operaciones Git, ejecución de analizadores y modificación de conocimiento siguen gobernadas por Core y
el Admin Server; Desktop no añade superficies para ellas (WI-123 §4.7, AC-12).
