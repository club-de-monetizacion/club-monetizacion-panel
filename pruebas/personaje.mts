/**
 * Comprobaciones del personaje y de las escenas de la plaza: `npx tsx pruebas/personaje.mts`.
 */
import { PERMITIDO, ajustarASexo, normalizarPersonaje, personajeAlAzar, personajeSchema, PERSONAJE_DIEGO } from "../src/lib/personaje";
import { PUESTOS, armarEscenas, bordeSuelo, profundidad, sitiosDePaseo, MUNDO } from "../src/lib/plaza";
import type { FilaTabla } from "../src/lib/desafios-data";

let fallos = 0;
const comprueba = (ok: boolean, texto: string) => {
  console.log(`  ${ok ? "✓" : "✗"} ${texto}`);
  if (!ok) fallos++;
};

console.log("Personaje");
const viejo = normalizarPersonaje({ piel: 1, forma: "redonda", pelo: "coleta", colorPelo: 2, ojos: "grandes", boca: "risa", ropa: "camiseta", colorRopa: 3, accesorio: "lentes" }, "x");
comprueba(viejo.sexo === "mujer" && viejo.cara === "lentes" && viejo.cabeza === "ninguno" && viejo.mano === "ninguno", "el de antes se lee: coleta → mujer, lentes → cara");
const viejoH = normalizarPersonaje({ pelo: "cresta", accesorio: "gorra" }, "y");
comprueba(viejoH.sexo === "hombre" && viejoH.cabeza === "gorra", "cresta → hombre, gorra → cabeza");
comprueba(ajustarASexo({ ...viejoH, sexo: "mujer" }).pelo === PERMITIDO.mujer.pelo[0] && ajustarASexo({ ...viejoH, sexo: "mujer", vello: "barba" }).vello === "ninguno", "al cambiar a mujer se quita lo que no le va");
comprueba(!personajeSchema.safeParse({ ...viejo, vello: "barba" }).success, "una mujer con barba no se guarda");
comprueba(!personajeSchema.safeParse({ ...viejoH, ojos: "pestanas" }).success, "un hombre con pestañas no se guarda");
comprueba(personajeSchema.safeParse(PERSONAJE_DIEGO).success, "el de Diego es válido");
let alAzarBien = true;
for (let i = 0; i < 300; i++) {
  const p = personajeAlAzar(`s${i}`);
  if (!personajeSchema.safeParse(p).success || p.ropa === "club" || p.cabeza === "corona") alAzarBien = false;
}
comprueba(alAzarBien, "300 al azar: todos válidos, sin playera del Club ni corona");
comprueba(JSON.stringify(personajeAlAzar("abc")) === JSON.stringify(personajeAlAzar("abc")), "misma semilla, mismo muñeco");

console.log("Escenas de la plaza");
const gente = Array.from({ length: 12 }, (_, i) => ({ id: `p${i}` }) as FilaTabla);
const { grupos, paseantes } = armarEscenas(gente, "central");
const usados = grupos.flatMap((g) => g.gente.map((f) => f.id));
comprueba(usados.length + paseantes.length === 12 && new Set([...usados, ...paseantes.map((f) => f.id)]).size === 12, "nadie se pierde ni se repite");
comprueba(paseantes.length >= 2, "quedan al menos 2 caminando");
comprueba(grupos[0].tipo === "fuente", "la central tiene su fuente");
const pocos = armarEscenas(gente.slice(0, 2), "tiktok");
comprueba(pocos.grupos.length + pocos.paseantes.length > 0 && pocos.grupos.every((g) => g.gente.length > 0), "con dos personas también hay plaza");
const nadie = armarEscenas([], "youtube");
comprueba(nadie.grupos.length === 0 && nadie.paseantes.length === 0, "sin gente, sin escenas");

const fuera = Object.entries(PUESTOS).flatMap(([z, lista]) =>
  lista.filter((p) => p.x - 120 * profundidad(p.y) < bordeSuelo(p.y) - 10 || p.x + 120 * profundidad(p.y) > MUNDO.ancho - bordeSuelo(p.y) + 10).map((p) => `${z}:${p.tipo}@${p.x},${p.y}`),
);
comprueba(fuera.length === 0, `todos los lugares caben en el suelo ${fuera.join(" ")}`);
const paseo = sitiosDePaseo(14, "central");
comprueba(paseo.length === 14 && paseo.every((p) => p.x > 0 && p.x < MUNDO.ancho && p.y > MUNDO.horizonte && p.y < MUNDO.alto), "14 paseantes, todos dentro de la plaza");

console.log(fallos ? `\n${fallos} fallo(s)` : "\nTodo bien");
process.exit(fallos ? 1 : 0);
