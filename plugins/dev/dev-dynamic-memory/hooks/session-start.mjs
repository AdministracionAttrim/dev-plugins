/** Gancho SessionStart de dev-dynamic-memory: la «carga ligera».
 *
 * Al abrir una sesion (tambien al reanudar, tras /clear y tras un compact) inyecta como contexto el indice de la
 * memoria del proyecto (`.claude/memory/MEMORY.md`) y los «Siguientes pasos» del ultimo snapshot. Son unos cientos de
 * tokens: suficientes para que Claude sepa que hay memoria y por donde se iba, sin pagar la carga completa de /start en
 * una sesion de dos minutos. La carga completa sigue siendo /start, a mano.
 *
 * Si el proyecto no tiene `.claude/memory/MEMORY.md`, no escribe nada. Nunca falla: cualquier error se traga y sale 0.
 * Node puro, sin dependencias. */
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const TOPE_INDICE = 1800;
const TOPE_PASOS = 900;
const OBJETIVO_KB = 20;

function recortar(texto, tope) {
  const t = texto.trim();
  return t.length <= tope ? t : t.slice(0, tope).replace(/\s+\S*$/, "") + " …";
}

function leerEntrada() {
  try {
    return JSON.parse(readFileSync(0, "utf8"));
  } catch {
    return {};
  }
}

function siguientesPasos(texto) {
  // Desde el encabezado «## Siguientes pasos» hasta el siguiente encabezado de nivel 2 o el final del fichero.
  const inicio = texto.search(/^##\s+Siguientes pasos\s*$/m);
  if (inicio < 0) return "";
  const cuerpo = texto.slice(inicio).replace(/^##[^\n]*\n/, "");
  const fin = cuerpo.search(/^##\s/m);
  return fin < 0 ? cuerpo : cuerpo.slice(0, fin);
}

function cabecera(texto) {
  const fm = texto.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!fm) return "";
  const campo = (k) => (fm[1].match(new RegExp(`^${k}\\s*:\\s*(.+)$`, "m")) ?? [])[1]?.trim();
  return [campo("date"), campo("branch") && `rama ${campo("branch")}`, campo("status")].filter(Boolean).join(" · ");
}

try {
  const entrada = leerEntrada();
  const raiz = entrada.cwd || process.cwd();
  const dir = join(raiz, ".claude", "memory");
  const indice = join(dir, "MEMORY.md");
  if (!existsSync(indice)) process.exit(0);

  const memorias = readdirSync(dir).filter((f) => /^(user|feedback|project|reference)_.*\.md$/.test(f));
  const bytes = memorias.reduce((n, f) => n + statSync(join(dir, f)).size, 0);
  const kb = Math.round(bytes / 1024);

  const partes = [];
  partes.push(
    `[dev-dynamic-memory] Este proyecto tiene memoria en .claude/memory/ (${memorias.length} memorias, ${kb} KB). Indice:`,
  );
  partes.push(recortar(readFileSync(indice, "utf8"), TOPE_INDICE) || "(indice vacio)");

  const sesiones = join(dir, "sessions");
  if (existsSync(sesiones)) {
    const ultimo = readdirSync(sesiones)
      .filter((f) => /^\d{4}-\d{2}-\d{2}-\d{2}-\d{2}\.md$/.test(f))
      .sort()
      .at(-1);
    if (ultimo) {
      const texto = readFileSync(join(sesiones, ultimo), "utf8");
      const pasos = siguientesPasos(texto);
      partes.push(`Ultimo snapshot (${cabecera(texto) || ultimo}) — siguientes pasos:`);
      partes.push(pasos ? recortar(pasos, TOPE_PASOS) : "(sin seccion «Siguientes pasos»)");
    }
  }

  partes.push(
    "Esto es solo el indice. Si la tarea toca algo de lo listado, lee esa memoria antes de actuar; para cargarlo todo, el usuario puede pedir /dev-dynamic-memory:start. No anuncies que hay memoria ni la resumas si el usuario no pregunta.",
  );
  if (kb > OBJETIVO_KB) {
    partes.push(`Aviso: la memoria ocupa ${kb} KB (objetivo ${OBJETIVO_KB}); el proximo /wrap-up debe podarla.`);
  }

  process.stdout.write(
    JSON.stringify({
      hookSpecificOutput: { hookEventName: "SessionStart", additionalContext: partes.join("\n\n") },
    }),
  );
} catch {
  // Un gancho de arranque nunca debe romper la sesion.
}
process.exit(0);
