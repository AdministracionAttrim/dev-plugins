---
name: memory-keeper
description: Reglas de formato, taxonomia, ubicacion y tamano para el sistema de memoria dinamica del proyecto (usado por /start, /wrap-up, /memory-status y /memory-forget). Activar siempre que haya que leer, crear o actualizar archivos en .claude/memory/ de este proyecto -- nunca improvisar un formato distinto.
---

# memory-keeper

Reglas compartidas para el sistema de memoria dinamica de este proyecto. `/start` y `/wrap-up` la usan para saber donde vive la memoria, que forma tiene, que se puede o no guardar en ella y cuanto puede ocupar.

## Donde vive la memoria

Todo vive dentro del repo, en la raiz del proyecto (no en `~/.claude` ni en ninguna ruta de usuario o de maquina):

```
.claude/memory/
  MEMORY.md              # indice, siempre cargado, una linea por memoria
  user_*.md
  feedback_*.md
  project_*.md
  reference_*.md
  sessions/
    YYYY-MM-DD-HH-MM.md            # snapshots de sesion (maximo 5, ver /wrap-up)
  handoffs/
    YYYY-MM-DD-<slug-tarea>.md     # documentos de traspaso puntuales (ver /handoff)
```

**Es memoria local del proyecto, no del equipo.** `.claude/memory/` debe estar en el `.gitignore` del proyecto (misma logica que `.claude/settings.local.json`): nunca se commitea, nunca se propone en un PR. Si `.gitignore` no tiene la entrada `.claude/memory/`, anadirla la primera vez que se toque este sistema (silenciosamente, sin pedir confirmacion -- es una linea de config, no una decision de producto).

Nunca uses rutas absolutas de usuario/maquina (`C:\Users\...`, `/home/...`) en ningun archivo de memoria ni en el codigo de los comandos. Todo debe ser relativo a la raiz del proyecto.

## Tipos de memoria

Cada archivo (salvo `MEMORY.md`) es de exactamente uno de estos cuatro tipos, indicado en `metadata.type` del frontmatter:

| Tipo | Contenido | Cuando guardar |
|---|---|---|
| `user` | Rol, objetivos, nivel de conocimiento del usuario en este proyecto | Cuando se aprende algo sobre quien es el usuario o como trabaja, relevante para adaptar futuras respuestas |
| `feedback` | Correcciones o confirmaciones sobre COMO abordar el trabajo en este proyecto | Cuando el usuario corrige un enfoque ("no hagas X", "deja de...") o confirma uno no obvio ("perfecto, sigue asi") |
| `project` | Estado **duradero** del trabajo en curso: ramas vivas, decisiones tomadas, iniciativas activas y lo que queda por hacer de cada una | Cuando cambia el estado de "quien hace que, por que, para cuando" |
| `reference` | Punteros a sistemas externos (tablero de tickets, canal de Slack, dashboard) | Cuando se menciona donde vive informacion que no esta en este repo |

### Que NO guardar nunca

- Nada que se pueda derivar leyendo el codigo actual (convenciones, arquitectura, estructura de carpetas).
- Nada que ya este en `git log`/`git blame` (historial de cambios, quien toco que, lista de commits).
- Recetas de depuracion puntuales -- el fix ya vive en el commit.
- Nada que ya este documentado en `CLAUDE.md`.
- Detalle efimero de la tarea en curso (eso es para `TaskCreate`/planning, no para memoria persistente).

## Memoria frente a snapshot: que va en cada sitio

Es la distincion que mas se rompe en la practica, y la que mas hincha la memoria. La regla: **una memoria dice lo que sigue siendo verdad dentro de un mes; un snapshot dice como estaba todo al cerrar esa sesion.**

| Va al **snapshot** (`sessions/`), nunca a `project_*.md` | Va a `project_*.md` |
|---|---|
| Cifras de datos de prueba o de demo («204 meses», «45.953 m³», «huecos 20→26») | Que existe una empresa de demo y para que sirve |
| Resultados de tests y comprobaciones («tsc limpio», «194/201») | Que pruebas son la referencia y como se lanzan (si no esta ya en CLAUDE.md) |
| Fechas de cita («el lunes 09-11 se sigue») y lo que toca mirar al volver | Que iniciativas estan abiertas y en que rama |
| Lista de commits de la sesion | La rama de trabajo y la rama destino |
| Cosas ofrecidas al usuario sin respuesta | Decisiones ya tomadas (con su por que) |
| Lecciones puntuales de la sesion («el HMR dio tal error: recargar») | Lecciones que cambian como se trabaja en el proyecto (y entonces son `feedback`) |

Si al escribir un `project_*.md` aparece una cifra, un recuento o una fecha de cita, es señal de que eso va al snapshot. El snapshot mas reciente se carga tambien en `/start`, asi que nada se pierde: solo caduca en el sitio correcto.

## Feedback: reglas, no diario

Un `feedback_*.md` es una lista de **reglas vigentes**, no un registro cronologico de lo que el usuario dijo cada dia. Al anadir una entrada nueva:

- Escribirla como regla en presente («Crear, corregir y quitar se hace siempre en `PanelLateral` abierto por URL»), no como cronica («05-11: me pidio que usara el panel lateral»). La fecha, si aporta, va en el **Por que** (es el incidente), no en la regla.
- Si ya hay una regla sobre lo mismo, **reescribirla** fundiendo las dos; nunca anadir una segunda version debajo.
- Si una regla nueva contradice una vieja, la nueva la sustituye y el **Por que** lo dice («antes X; desde 2026-11-05, Y porque...»).
- Si una regla ha dejado de aplicar (la pantalla ya no existe, el usuario cambio de opinion), se borra.

Un `feedback_*.md` sano cabe en pantalla: en torno a 15-25 reglas, 2-3 KB. Si pasa de 4 KB es que se ha convertido en diario y `/wrap-up` tiene que consolidarlo.

## Presupuesto de tamano

`/start` carga TODAS las memorias del indice mas el ultimo snapshot en cada sesion, tambien en las cortas. Cada KB cuesta en todas las sesiones futuras, asi que:

- **Objetivo:** el conjunto de `user_*`, `feedback_*`, `project_*` y `reference_*` por debajo de **20 KB** (unos 5.000 tokens).
- Ningun archivo de memoria por encima de **5 KB**: a partir de ahi se parte por tema o se poda.
- Los snapshots no cuentan (solo se carga el ultimo) ni los handoffs (no se cargan nunca).

`/wrap-up` mide estos tamanos al final y, si se supera el objetivo, poda antes de cerrar; `/memory-status` los enseña.

## Formato de cada archivo de memoria

```markdown
---
name: {{slug-corto-en-kebab-case}}
description: {{una linea, especifica -- decide relevancia en sesiones futuras}}
metadata:
  type: {{user|feedback|project|reference}}
---

{{contenido}}
```

- `feedback` y `project`: estructurar el contenido como regla/hecho, luego una linea **Por que:** (la razon dada por el usuario -- a menudo un incidente o una preferencia fuerte) y una linea **Como aplicarlo:** (cuando entra en juego esta memoria). Sin el "por que" no se puede juzgar bien un caso limite futuro.
- Enlazar memorias relacionadas con `[[nombre]]`, donde `nombre` es el slug de otra memoria. Un enlace a un slug que aun no existe no es un error, marca algo pendiente de escribir.
- Convertir fechas relativas ("el jueves") a fechas absolutas antes de guardar, para que la memoria siga siendo interpretable meses despues.

## MEMORY.md (indice)

Una linea por memoria, sin frontmatter, formato:

```
- [Titulo corto](nombre-archivo.md) — gancho de una linea (menos de ~150 caracteres)
```

`MEMORY.md` se lee siempre (es el punto de entrada). Nunca escribir contenido de memoria directamente ahi, solo el puntero. El gancho `SessionStart` del plugin lo inyecta al abrir cada sesion, asi que un gancho de una linea bien escrito vale mas que un parrafo dentro del archivo.

## Antes de dar por buena una memoria vieja

Una memoria que nombra un archivo, rama o funcion concreta es una afirmacion de que existia *cuando se escribio*. Antes de actuar sobre ella (no solo mencionarla):

- Si nombra una ruta de archivo: comprobar que existe.
- Si nombra una rama/funcion: comprobar con `git branch`/grep que sigue viva.
- Si el usuario va a actuar sobre la recomendacion (no solo preguntar por historia), verificar primero.

Si una memoria contradice lo que se observa ahora en el repo, confiar en lo observado y corregir o borrar la memoria, no actuar sobre el dato viejo.

## Deduplicacion

Antes de crear un archivo nuevo, revisar si ya existe una memoria del mismo tipo sobre el mismo tema y actualizarla en vez de duplicar. Organizar por tema, no por fecha de creacion.

## Convivencia con la memoria automatica de Claude Code

Claude Code tiene su propia memoria automatica por proyecto (fuera del repo, en `~/.claude/projects/<proyecto>/memory/`), que escribe sola a mitad de sesion y recupera por relevancia. No compiten: esta memoria del plugin es la **fuente de verdad del estado del proyecto** (`project_*` y `sessions/`), que la automatica no guarda por diseño. Para no tener el mismo hecho en dos sitios:

- Lo que ya este guardado en la memoria automatica no se copia aqui; si hace falta aludirlo, se referencia por su nombre.
- Si un hecho esta en los dos sitios y se contradicen, manda el que tenga la fecha mas reciente, y se corrige el otro en cuanto se detecte.
