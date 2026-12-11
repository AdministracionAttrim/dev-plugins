---
description: Punto de guardado manual de fin de sesion. Analiza el trabajo hecho, actualiza la memoria dinamica del proyecto (.claude/memory/), consolida el feedback en reglas, poda lo que caduca y guarda un snapshot de sesion, sin pedir confirmacion. Usa la skill memory-keeper para el formato.
argument-hint: (sin argumentos; opcionalmente una nota breve de cierre)
allowed-tools: Read, Write, Edit, Glob, Bash
---

Consolida la sesion actual siguiendo las reglas de la skill `memory-keeper` de este plugin: $ARGUMENTS

**Principio:** consolidacion autonoma -- analizar, decidir, ejecutar, informar del resultado. Nada de preguntas de confirmacion a mitad del proceso.

## Fase 1 -- Analisis (silencioso)

1. La fuente principal es **la propia conversacion**: lo que se hizo, lo que se decidio, lo que el usuario corrigio o confirmo, lo que quedo abierto. Git es solo el apoyo, porque el usuario puede haber commiteado durante la sesion y el diff estar vacio.
2. Ejecutar `git status --short`, `git diff --stat` y `git log --oneline -15` para contrastar: rama actual, que hay sin commitear y que commits son de esta sesion.
3. Separar lo encontrado en dos montones, segun la tabla «Memoria frente a snapshot» de `memory-keeper`:
   - **Duradero** (sigue siendo verdad dentro de un mes): decisiones, ramas vivas, iniciativas abiertas, reglas de trabajo nuevas o cambiadas → memorias.
   - **Efimero** (describe como quedo todo hoy): cifras de datos de prueba, resultados de tests, commits, «el lunes mirar X», ofrecido sin respuesta, lecciones puntuales → snapshot.

## Fase 2 -- Actualizar memoria (automatico)

4. Si `.claude/memory/` no existe, crearlo (con `MEMORY.md` vacio) y anadir `.claude/memory/` al `.gitignore` del proyecto si no esta ya.
5. Leer `.claude/memory/MEMORY.md` y las memorias que referencia.
6. Segun la taxonomia de `memory-keeper` (tipos `user`/`feedback`/`project`/`reference`):
   - Actualizar los `project_*.md` relevantes con el estado **duradero** (rama, iniciativas, decisiones). Lo efimero que ya hubiera dentro (cifras, recuentos, fechas de cita, listas de commits) se **saca** de ahi: lo que aun importe va al snapshot de hoy; lo demas se borra.
   - `feedback_*.md`: si el usuario corrigio o confirmo un enfoque, anadir la regla **en presente, sin fecha en la regla** (la fecha va en el Por que). Si ya habia una regla sobre lo mismo, reescribirla fundiendo las dos; si la nueva contradice a la vieja, sustituirla y dejarlo dicho en el Por que.
   - Actualizar `user_*.md` si se aprendio algo nuevo sobre el usuario relevante para este proyecto.
   - Crear `reference_*.md` si se menciono donde vive informacion externa (tickets, canal, dashboard).
   - Borrar contenido obsoleto de memorias existentes (ramas ya cerradas, plazos pasados, trabajo ya terminado, reglas que ya no aplican).
7. Actualizar `MEMORY.md`: una linea por memoria, con el gancho al dia (si el estado de un `project_*` cambio, su linea del indice tambien).

No dupliques memorias: si ya existe una del mismo tipo sobre el mismo tema, actualizala en vez de crear otra.

## Fase 3 -- Consolidar y podar (automatico)

Esta fase existe porque la memoria solo crece si nadie la poda, y `/start` la carga entera en cada sesion.

8. Medir el tamano de cada `user_*`, `feedback_*`, `project_*` y `reference_*` y el total (sin snapshots ni handoffs).
9. **Cualquier `feedback_*.md` que parezca un diario** (entradas encabezadas por fecha, la misma regla repetida con distinta redaccion, «lecciones» de un dia) se reescribe entero como lista de reglas vigentes segun «Feedback: reglas, no diario» de `memory-keeper`: una regla por punto, en presente, fundidas las repetidas, borradas las que ya no aplican, con un unico bloque **Por que** / **Como aplicarlo** al final. No se pierde ninguna regla que siga vigente; se pierde la cronica.
10. **Cualquier archivo por encima de 5 KB** se parte por tema (dos memorias con su propia linea en el indice) o se poda hasta quedar por debajo.
11. **Si el total supera 20 KB**, podar empezando por el archivo mas grande hasta bajar del objetivo. Lo que se quite y aun tenga valor historico puede ir al snapshot de hoy; no se recupera despues.
12. Anotar cuantos archivos se consolidaron o podaron y cuanto se redujo, para el informe.

## Fase 4 -- Snapshot de sesion (automatico)

13. Contar los archivos `.claude/memory/sessions/*.md` existentes.
14. Si hay 5 o mas, borrar el mas antiguo (menor fecha en el nombre de archivo).
15. Crear `.claude/memory/sessions/YYYY-MM-DD-HH-MM.md` con:

```markdown
---
date: YYYY-MM-DD
branch: <rama-actual>
type: <feature|bugfix|refactor|arquitectura>
status: <en-curso|completado|bloqueado>
---

# Sesion: <titulo breve>

## Contexto
[Estado de la rama, que motivo este trabajo]

## Trabajo realizado
[Lista de lo hecho, con los commits de la sesion si los hubo]

## Decisiones de arquitectura
[Decisiones clave tomadas, si las hubo]

## Estado de los datos y las pruebas
[Cifras de la demo o de prueba que haga falta reconocer al volver; resultados de tests de referencia]

## Archivos modificados
[Principales archivos cambiados]

## Siguientes pasos
[Que queda pendiente, que mirar al volver, que se ofrecio y no tuvo respuesta]
```

La seccion **Siguientes pasos** es la que el gancho `SessionStart` del plugin inyecta al abrir la siguiente sesion: escribirla para alguien que llega sin contexto, en 5-10 lineas, la primera con lo mas urgente.

## Fase 5 -- Informe (conciso)

16. Responder SOLO con:

```markdown
## Sesion consolidada

**Cambios:** <resumen de una linea>
**Memorias actualizadas:** <numero> archivos (<nombres>)
**Consolidado/podado:** <numero> archivos, <KB antes> → <KB despues> (o «nada que podar»)
**Memoria total:** <KB> de 20 KB
**Snapshot guardado:** <nombre-de-archivo>.md

Listo para el proximo `/start`.
```

No muestres el contenido propuesto de las memorias, no expliques por que actualizaste cada una, no hagas preguntas. Si un permiso de herramienta es denegado, no preguntes "¿continuo?" -- intenta la alternativa disponible y, si de verdad esta bloqueado, indicalo en el informe final como bloqueador, sin detener el resto de la consolidacion.
