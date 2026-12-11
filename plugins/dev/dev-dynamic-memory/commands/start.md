---
description: Carga en silencio la memoria dinamica completa del proyecto (.claude/memory/) al empezar una sesion de trabajo, para no perder contexto entre sesiones. Solo confirma que se ha leido (cuantas memorias y de cuando es el ultimo snapshot), no muestra el contenido.
argument-hint: (sin argumentos)
allowed-tools: Read, Glob, Write, Edit
---

Carga el contexto de la ultima sesion siguiendo las reglas de la skill `memory-keeper` de este plugin.

**Principio:** cargar contexto debe ser invisible -- leer todo, no decir casi nada.

Al abrir la sesion, el gancho `SessionStart` del plugin ya ha inyectado el indice (`MEMORY.md`) y los «Siguientes pasos» del ultimo snapshot. Este comando es la carga **completa**: para cuando se va a trabajar en serio sobre el proyecto, no para una pregunta suelta.

Pasos (todos en silencio, sin narrar cada uno):

1. Si `.claude/memory/` no existe todavia, crearlo con un `MEMORY.md` vacio y comprobar que `.claude/memory/` esta en el `.gitignore` del proyecto (anadirlo si falta).
2. Leer `.claude/memory/MEMORY.md` (indice).
3. Leer todos los archivos de memoria que referencia el indice (`user_*.md`, `feedback_*.md`, `project_*.md`, `reference_*.md`).
4. Leer el snapshot de sesion mas reciente en `.claude/memory/sessions/` (el archivo `YYYY-MM-DD-HH-MM.md` con fecha mas alta), si existe alguno.
5. Responder EXACTAMENTE con una linea: `Memoria del proyecto cargada (N memorias, snapshot del YYYY-MM-DD).` Si no hay snapshot: `Memoria del proyecto cargada (N memorias, sin snapshot).` Si no habia memoria previa: `Memoria del proyecto creada (vacia).`

No muestres el contenido de las memorias, no lo resumas, no preguntes "en que trabajamos hoy" ni nada parecido -- eso rompe el principio de carga invisible. Si algun archivo de memoria esta corrupto o mal formado, ignoralo y sigue con los demas sin mencionarlo.

Una excepcion a la invisibilidad: si el conjunto de memorias supera los 20 KB (ver «Presupuesto de tamano» en `memory-keeper`), anade una segunda linea: `Aviso: la memoria ocupa N KB; el proximo /wrap-up la podara.` Es el unico momento en que el usuario se entera de que la memoria esta engordando.
