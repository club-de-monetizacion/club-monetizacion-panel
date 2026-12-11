/**
 * Genera la voz de Diego para el tutorial de Desafíos con ElevenLabs.
 *
 *   ELEVENLABS_API_KEY=… DIEGO_VOICE_ID=… npx tsx scripts/voz-tutorial.mts [--todo]
 *
 * Lee lo que dice Diego en cada paso (`dice: "…"` en components/desafios/tutorial.tsx),
 * crea un MP3 por texto en public/desafios/voz/ y apunta cuál es cuál en
 * src/lib/tutorial-voz.json. El tutorial reproduce el audio cuyo texto es igual al que
 * enseña: si alguien cambia un texto y no vuelve a correr esto, ese paso queda en silencio
 * (nunca dice algo distinto de lo escrito).
 *
 * Solo genera los textos nuevos o cambiados; `--todo` los rehace todos. Las claves van por
 * variable de entorno: nunca en el repositorio.
 */
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile, rm } from "node:fs/promises";
import path from "node:path";

const RAIZ = path.resolve(import.meta.dirname, "..");
const TUTORIAL = path.join(RAIZ, "src/components/desafios/tutorial.tsx");
const CARPETA = path.join(RAIZ, "public/desafios/voz");
const MANIFIESTO = path.join(RAIZ, "src/lib/tutorial-voz.json");

const clave = process.env.ELEVENLABS_API_KEY;
const voz = process.env.DIEGO_VOICE_ID;
if (!clave || !voz) {
  console.error("Faltan ELEVENLABS_API_KEY y/o DIEGO_VOICE_ID");
  process.exit(1);
}
const todo = process.argv.includes("--todo");

type Entrada = { texto: string; archivo: string };

// Los textos de cada paso: `dice: "…"` con seis espacios delante (los del guion de la mano
// van más adentro y son etiquetas cortas, no se leen).
const fuente = await readFile(TUTORIAL, "utf8");
const textos = [...fuente.matchAll(/^ {6}dice: "((?:[^"\\]|\\.)*)",$/gm)].map((m) => JSON.parse(`"${m[1]}"`) as string);
if (textos.length === 0) throw new Error("No encontré los textos del tutorial");

let anterior: Entrada[] = [];
try {
  anterior = JSON.parse(await readFile(MANIFIESTO, "utf8"));
} catch {}

/** Lo que se le manda a la voz: sin comillas angulares ni paréntesis, que se leen raro. */
const paraLeer = (t: string) =>
  t
    .replace(/[«»]/g, "")
    .replace(/\s*\(([^)]*)\)/g, ", $1,")
    .replace(/1,000/g, "mil")
    .replace(/\s+/g, " ")
    .trim();

await mkdir(CARPETA, { recursive: true });
const nuevo: Entrada[] = [];
for (const texto of textos) {
  const archivo = `${createHash("sha1").update(`${voz}|${texto}`).digest("hex").slice(0, 12)}.mp3`;
  const ya = anterior.find((e) => e.archivo === archivo);
  if (ya && !todo) {
    nuevo.push(ya);
    continue;
  }
  process.stdout.write(`· ${texto.slice(0, 60)}… `);
  const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voz}?output_format=mp3_44100_96`, {
    method: "POST",
    headers: { "xi-api-key": clave, "Content-Type": "application/json", Accept: "audio/mpeg" },
    body: JSON.stringify({
      text: paraLeer(texto),
      model_id: "eleven_multilingual_v2",
      voice_settings: { stability: 0.45, similarity_boost: 0.85, style: 0.35, use_speaker_boost: true },
    }),
  });
  if (!res.ok) throw new Error(`ElevenLabs ${res.status}: ${await res.text()}`);
  await writeFile(path.join(CARPETA, archivo), Buffer.from(await res.arrayBuffer()));
  console.log("✓");
  nuevo.push({ texto, archivo });
}

// Los MP3 que ya no corresponden a ningún texto se borran.
for (const e of anterior) {
  if (!nuevo.some((n) => n.archivo === e.archivo)) await rm(path.join(CARPETA, e.archivo), { force: true });
}
await writeFile(MANIFIESTO, `${JSON.stringify(nuevo, null, 2)}\n`);
console.log(`✓ ${nuevo.length} audios en public/desafios/voz`);
