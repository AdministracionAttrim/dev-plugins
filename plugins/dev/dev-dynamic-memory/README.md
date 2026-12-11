# dev-dynamic-memory

Sistema de memoria dinámica por proyecto para Claude Code: mantiene contexto entre sesiones (usuario, feedback, estado del proyecto, referencias externas), permite traspasar tareas a otro miembro del equipo y da control manual para inspeccionar o corregir lo guardado. Todo vive dentro del repo, en `.claude/memory/`, fuera de git.

## Qué incluye

### Comandos

| Comando | Qué hace |
|---|---|
| `/start` | Carga **completa**: al empezar una sesión de trabajo, lee en silencio toda la memoria guardada (índice, memorias por tipo, último snapshot de sesión). No muestra ni resume nada, solo confirma: `Memoria del proyecto cargada (5 memorias, snapshot del 2026-11-06).` Avisa en una segunda línea si la memoria supera el presupuesto. |
| `/wrap-up` | Punto de guardado manual de fin de sesión. Parte de la conversación (y de `git status`/`git log` como apoyo), actualiza las memorias relevantes (`project_*`, `feedback_*`, `user_*`, `reference_*`), **consolida el feedback en reglas y poda lo que caduca o sobra**, y guarda un snapshot de la sesión en `.claude/memory/sessions/`. No pide confirmación durante el proceso, solo informa del resultado (incluido cuánto ocupa la memoria). |
| `/handoff [en qué se centrará la siguiente sesión]` | Genera un documento de traspaso puntual y autocontenido en `.claude/memory/handoffs/`, pensado para entregar a **otra persona** (o a una sesión sin contexto previo), no para que lo retomes tú mismo. Redacta datos sensibles y evita duplicar contenido que ya vive en otros artefactos (specs, ADRs, issues, commits). |
| `/memory-status` | Muestra al usuario, de forma transparente, qué hay guardado: memorias agrupadas por tipo con su tamaño, total frente al presupuesto de 20 KB, número de snapshots de sesión (hasta el límite de 5) y handoffs pendientes. Es el contrapunto visible al silencio de `/start`. |
| `/memory-forget <tema o archivo>` | Borra o corrige a mano una memoria concreta (obsoleta, equivocada, o que ya no se quiere guardar), sin esperar a que `/wrap-up` la detecte sola. Pide confirmación antes de borrar si hay ambigüedad sobre qué archivo se refiere. |

### Gancho `SessionStart` (carga ligera, automática)

Al abrir cualquier sesión en un proyecto que tenga `.claude/memory/MEMORY.md` (también al reanudar, tras `/clear` y tras un compact), el plugin inyecta como contexto **solo el índice y los «Siguientes pasos» del último snapshot**: unos cientos de tokens. Así Claude sabe que hay memoria y por dónde se iba sin que haya que ejecutar nada, y `/start` queda para la carga completa cuando se va a trabajar en serio. Si el proyecto no tiene memoria, el gancho no escribe nada. Es un script Node sin dependencias (`hooks/session-start.mjs`).

### Skill

- **memory-keeper**: no es un comando, es la skill que define las reglas compartidas de formato, taxonomía, ubicación y tamaño que usan todos los comandos anteriores (dónde vive la memoria, formato de cada archivo, qué no guardar nunca, qué va a una memoria y qué va al snapshot, cómo se escribe el feedback, cuánto puede ocupar todo). Se activa automáticamente siempre que hay que leer, crear o actualizar `.claude/memory/`.

### Organización de la memoria por tipos

Toda la memoria vive en `.claude/memory/` dentro del repo, indexada en `MEMORY.md`. Cada archivo (menos el índice) es de exactamente uno de estos cuatro tipos, indicado en `metadata.type` del frontmatter:

| Tipo | Contenido | Cuándo se guarda |
|---|---|---|
| `user_*.md` | Rol, objetivos, nivel de conocimiento del usuario en este proyecto | Al aprender algo sobre quién es el usuario o cómo trabaja |
| `feedback_*.md` | Correcciones o confirmaciones sobre CÓMO abordar el trabajo | Cuando el usuario corrige o confirma un enfoque no obvio |
| `project_*.md` | Estado del trabajo en curso: rama, decisiones, bugs, iniciativas activas | Cuando cambia el estado de "quién hace qué, por qué, para cuándo" |
| `reference_*.md` | Punteros a sistemas externos (tickets, canal de Slack, dashboard) | Cuando se menciona dónde vive información fuera del repo |

Además de estos cuatro tipos, existen dos carpetas especiales:

- `.claude/memory/sessions/YYYY-MM-DD-HH-MM.md` — snapshots de sesión (máximo 5; `/wrap-up` borra el más antiguo al superar el límite).
- `.claude/memory/handoffs/YYYY-MM-DD-<slug-tarea>.md` — documentos de traspaso puntuales generados por `/handoff`.

No se guarda nunca lo que se puede derivar leyendo el código, lo que ya está en `git log`/`git blame`, recetas de depuración puntuales, ni nada ya documentado en `CLAUDE.md`.

### Memoria frente a snapshot, feedback como reglas y presupuesto

Tres reglas que evitan que la memoria engorde hasta no servir (son las que `/wrap-up` aplica en su fase de consolidación):

- **Una memoria dice lo que sigue siendo verdad dentro de un mes; un snapshot dice cómo estaba todo al cerrar la sesión.** Cifras de datos de prueba, resultados de tests, listas de commits, «el lunes mirar X» y lo ofrecido sin respuesta van al snapshot, nunca a `project_*.md`.
- **`feedback_*.md` es una lista de reglas vigentes, no un diario.** Cada regla en presente y sin fecha (la fecha va en el *Por qué*); si ya hay una sobre lo mismo se funde con ella, si la contradice la sustituye, si ya no aplica se borra.
- **Presupuesto:** el conjunto de memorias que carga `/start` por debajo de 20 KB (unos 5.000 tokens) y ningún archivo por encima de 5 KB. `/wrap-up` mide y poda; `/start` y `/memory-status` avisan si se supera.

## Cómo instalarlo

Instala el plugin `dev-dynamic-memory` desde el marketplace interno `attrim-marketplace` con el flujo habitual de instalación de plugins de Claude Code (añadir el marketplace si no lo tienes ya, y luego instalar este plugin por su slug).

## Cómo usarlo

**Flujo básico de sesión:**

1. Al abrir una sesión, el gancho `SessionStart` ya ha recordado a Claude el índice y los siguientes pasos. Para una consulta corta no hace falta más. Si vas a trabajar en serio, ejecuta `/start`: si es la primera vez, el plugin crea `.claude/memory/` (con `MEMORY.md` vacío) y añade la entrada al `.gitignore` del proyecto; si ya había memoria previa, la carga entera en silencio y responde solo `Memoria del proyecto cargada (N memorias, snapshot del AAAA-MM-DD).`
2. Trabajas normalmente en la tarea (features, decisiones, feedback que le das a Claude sobre cómo abordar el proyecto).
3. Al terminar la sesión, ejecuta `/wrap-up` (opcionalmente con una nota breve, ej. `/wrap-up terminada la migración de auth`). El comando parte de la conversación (con `git status`/`git log` de apoyo), actualiza las memorias de tipo `project`/`feedback`/`user`/`reference` que correspondan, consolida y poda lo que haga falta, y guarda un snapshot en `.claude/memory/sessions/`. El informe final dice cuánto ocupa la memoria.

**Traspasar una tarea a un compañero:**

- Si vas a dejar una tarea a medias para que la continúe otro miembro del equipo (o tú mismo en otra máquina), ejecuta `/handoff continuar la migración de auth a signals`. Se genera un archivo como `.claude/memory/handoffs/2026-07-20-migrar-auth-a-signals.md` con el resumen del estado, qué queda pendiente y qué skills debería invocar el siguiente agente. Como `.claude/memory/` está fuera de git, ese archivo no viaja con un `git pull` — hay que compartirlo aparte (Slack, copiar el contenido, etc.).

**Consultar y corregir la memoria a mano:**

- Para ver qué hay guardado sin abrir archivos uno a uno: `/memory-status`. Lista las memorias agrupadas por tipo, cuántos snapshots hay (de un máximo de 5) y qué handoffs quedan pendientes.
- Si una memoria quedó obsoleta o es incorrecta (por ejemplo, menciona una rama ya cerrada), corrígela con `/memory-forget rama feature/auth-antigua`. El comando busca coincidencias, pide confirmación si hay ambigüedad, y borra o actualiza el archivo según lo que se le pida.

## Requisitos / configuración previa

- No requiere configuración ni dependencias externas: los comandos solo usan herramientas estándar (`Read`, `Write`, `Edit`, `Glob`, `Bash`). El gancho `SessionStart` necesita `node` en el PATH (el mismo que usa Claude Code); si no está, el gancho falla en silencio y todo lo demás sigue funcionando.
- Convive con la memoria automática de Claude Code (`~/.claude/projects/<proyecto>/memory/`): esta es la fuente de verdad del **estado del proyecto** (`project_*` y snapshots), que la automática no guarda por diseño. La skill `memory-keeper` dice cómo evitar duplicar hechos entre las dos.
- La memoria se guarda siempre en `.claude/memory/` **dentro del repo del proyecto actual**, nunca en `~/.claude` ni en rutas absolutas de usuario/máquina.
- `.claude/memory/` debe estar en el `.gitignore` del proyecto — el propio plugin añade esa entrada automáticamente la primera vez que se usa, si no está ya. Es memoria local del proyecto (y de quien la generó), no memoria de equipo: nunca se commitea ni se propone en un PR.

## Notas relevantes

- `/wrap-up` y `/handoff` son complementarios, no equivalentes: `/wrap-up` guarda contexto acumulativo y tipado para que **tú mismo** lo retomes en una sesión futura (vía `/start`); `/handoff` genera un documento suelto, de un solo uso, para entregar a **otra persona** sin acceso a tu historial de conversación.
- Como los handoffs quedan fuera de git, compartirlos con un compañero requiere un paso manual (Slack, pegar el contenido, etc.) — no basta con que el compañero haga `git pull`.
- `/handoff` redacta explícitamente datos sensibles (claves, contraseñas, tokens, datos personales) antes de guardarlos en el documento de traspaso.
- Los snapshots de sesión están limitados a 5: al crear uno nuevo por encima del límite, `/wrap-up` borra automáticamente el más antiguo.

## Historial de versiones

- **1.1.0** — Gancho `SessionStart` (carga ligera del índice y los siguientes pasos). `/wrap-up` parte de la conversación y no solo del `git diff`, consolida el feedback en reglas sin fecha, saca lo efímero de `project_*` al snapshot y poda por presupuesto (20 KB total, 5 KB por archivo). `memory-keeper` incorpora la tabla «memoria frente a snapshot», las reglas de feedback, el presupuesto y la convivencia con la memoria automática de Claude Code. `/start` confirma con el recuento y la fecha del snapshot; `/memory-status` enseña tamaños. Los snapshots ganan la sección «Estado de los datos y las pruebas».
- **1.0.0** — Versión inicial: `/start`, `/wrap-up`, `/handoff`, `/memory-status`, `/memory-forget` y la skill `memory-keeper`.
