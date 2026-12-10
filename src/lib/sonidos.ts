/**
 * Los sonidos de Desafíos, hechos al momento con Web Audio: no hay archivos que bajar y
 * cada uno dura menos de un segundo. Solo funcionan en el navegador.
 *
 * Los navegadores no dejan sonar nada hasta que la persona toca la página. Por eso el
 * contexto de audio se despierta con su primer toque (`despertar`), y a partir de ahí
 * suenan también los avisos que llegan después de una acción del servidor (el logro).
 *
 * Quien no quiere sonidos los apaga con el botón del altavoz: se recuerda en este
 * navegador (`localStorage`).
 */

export type Sonido =
  | "pop" | "no" | "dados" | "guardado" | "logro" | "nivel"
  | "agarra" | "lanza" | "rebote" | "aterriza" | "mareo"
  | "chapoteo" | "campana" | "foto" | "pasos" | "luz" | "aplauso" | "pagina"
  | "brindis" | "claqueta" | "musica" | "onair" | "risas" | "corazones" | "fuego" | "golpe" | "levanta" | "desbloqueo";

const CLAVE = "desafios:sonido";
const EVENTO = "desafios:sonido-cambia";

let ctx: AudioContext | null = null;
let maestro: GainNode | null = null;
let ruidoBuf: AudioBuffer | null = null;

function contexto(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const C = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!C) return null;
    ctx = new C();
    maestro = ctx.createGain();
    maestro.gain.value = 0.32;
    maestro.connect(ctx.destination);
  }
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

/** Despierta el audio con el primer toque de la persona (lo llama `SonidosDespertador`). */
export function despertar() {
  contexto();
}

export function sonidoActivo(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return localStorage.getItem(CLAVE) !== "no";
  } catch {
    return true;
  }
}

export function ponerSonido(activo: boolean) {
  try {
    localStorage.setItem(CLAVE, activo ? "si" : "no");
  } catch {
    /* sin almacenamiento: dura lo que la pestaña */
  }
  window.dispatchEvent(new CustomEvent(EVENTO, { detail: activo }));
  if (activo) sonar("pop");
}

/** Para que el botón del altavoz se entere si se cambia desde otro sitio. */
export function alCambiarSonido(fn: (activo: boolean) => void) {
  const h = (e: Event) => fn((e as CustomEvent<boolean>).detail);
  window.addEventListener(EVENTO, h);
  return () => window.removeEventListener(EVENTO, h);
}

/* ── Piezas ─────────────────────────────────────────────────────────────────── */

type Onda = OscillatorType;

/** Un tono con su envolvente: sube rápido y se apaga. Puede deslizarse de una nota a otra. */
function tono(
  c: AudioContext,
  { f, f2, t = 0, d = 0.15, onda = "sine", vol = 0.5 }: { f: number; f2?: number; t?: number; d?: number; onda?: Onda; vol?: number },
) {
  const ini = c.currentTime + t;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = onda;
  o.frequency.setValueAtTime(f, ini);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, ini + d);
  g.gain.setValueAtTime(0.0001, ini);
  g.gain.exponentialRampToValueAtTime(vol, ini + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, ini + d);
  o.connect(g).connect(maestro!);
  o.start(ini);
  o.stop(ini + d + 0.02);
}

/** Un soplo de ruido filtrado (golpes, agua, aire, aplausos). */
function ruido(
  c: AudioContext,
  { t = 0, d = 0.2, filtro = "bandpass", f = 1200, f2, q = 1, vol = 0.4 }: {
    t?: number; d?: number; filtro?: BiquadFilterType; f?: number; f2?: number; q?: number; vol?: number;
  },
) {
  if (!ruidoBuf) {
    ruidoBuf = c.createBuffer(1, c.sampleRate, c.sampleRate);
    const datos = ruidoBuf.getChannelData(0);
    for (let i = 0; i < datos.length; i++) datos[i] = Math.random() * 2 - 1;
  }
  const ini = c.currentTime + t;
  const s = c.createBufferSource();
  s.buffer = ruidoBuf;
  const fl = c.createBiquadFilter();
  fl.type = filtro;
  fl.frequency.setValueAtTime(f, ini);
  if (f2) fl.frequency.exponentialRampToValueAtTime(f2, ini + d);
  fl.Q.value = q;
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, ini);
  g.gain.exponentialRampToValueAtTime(vol, ini + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, ini + d);
  s.connect(fl).connect(g).connect(maestro!);
  s.start(ini, Math.random() * 0.5);
  s.stop(ini + d + 0.02);
}

/* ── El catálogo ────────────────────────────────────────────────────────────── */

const DO = 523.25, MI = 659.25, SOL = 783.99, DO2 = 1046.5, MI2 = 1318.5, SOL2 = 1568;

const SONIDOS: Record<Sonido, (c: AudioContext, fuerza: number) => void> = {
  /** Dos copas que chocan */
  brindis: (c) => {
    tono(c, { f: 2093, d: 0.35, onda: "sine", vol: 0.22 });
    tono(c, { f: 2637, t: 0.005, d: 0.3, onda: "sine", vol: 0.14 });
    tono(c, { f: 2349, t: 0.14, d: 0.4, onda: "sine", vol: 0.16 });
  },
  /** ¡Acción! El chasquido de la claqueta */
  claqueta: (c) => {
    ruido(c, { d: 0.05, filtro: "highpass", f: 1800, vol: 0.55 });
    tono(c, { f: 300, f2: 120, d: 0.06, onda: "square", vol: 0.12 });
  },
  /** Un compás bailable: bombo y un arpegio */
  musica: (c) => {
    [0, 0.24, 0.48, 0.72].forEach((t) => tono(c, { f: 110, f2: 50, t, d: 0.14, onda: "sine", vol: 0.45 }));
    [DO, MI, SOL, DO2, SOL, MI, DO2, MI2].forEach((f, i) => tono(c, { f, t: i * 0.12, d: 0.11, onda: "square", vol: 0.07 }));
  },
  /** El pitido de «al aire» */
  onair: (c) => {
    tono(c, { f: 1000, d: 0.12, onda: "sine", vol: 0.2 });
    tono(c, { f: 1000, t: 0.18, d: 0.25, onda: "sine", vol: 0.2 });
  },
  /** Jajaja: saltitos de tono */
  risas: (c) => {
    for (let i = 0; i < 5; i++) tono(c, { f: 520 + (i % 2) * 90, f2: 420, t: i * 0.09, d: 0.07, onda: "triangle", vol: 0.2 });
  },
  /** Corazones que suben en un directo */
  corazones: (c) => {
    [DO2, MI2, SOL2].forEach((f, i) => tono(c, { f, f2: f * 1.06, t: i * 0.07, d: 0.12, onda: "sine", vol: 0.18 }));
  },
  /** La flamita de ánimos: un soplo que prende y chisporrotea */
  fuego: (c) => {
    ruido(c, { d: 0.45, filtro: "lowpass", f: 400, f2: 2400, vol: 0.4 });
    tono(c, { f: 180, f2: 420, d: 0.3, onda: "sawtooth", vol: 0.06 });
    for (let i = 0; i < 6; i++) ruido(c, { t: 0.15 + i * 0.06, d: 0.02, filtro: "highpass", f: 3000 + i * 400, vol: 0.18 });
    tono(c, { f: SOL, t: 0.2, d: 0.12, onda: "triangle", vol: 0.2 });
    tono(c, { f: DO2, t: 0.3, d: 0.2, onda: "triangle", vol: 0.2 });
  },
  /** Cae al suelo de golpe */
  golpe: (c, fuerza) => {
    tono(c, { f: 140, f2: 55, d: 0.16, onda: "sine", vol: 0.3 + fuerza * 0.4 });
    ruido(c, { d: 0.08, filtro: "lowpass", f: 600, vol: 0.2 + fuerza * 0.2 });
  },
  /** Se levanta y se sacude */
  levanta: (c) => {
    ruido(c, { d: 0.18, filtro: "bandpass", f: 900, f2: 2600, q: 2, vol: 0.18 });
    tono(c, { f: 440, f2: 660, t: 0.08, d: 0.12, onda: "triangle", vol: 0.15 });
  },
  /** Algo nuevo se desbloquea (prendas por nivel) */
  desbloqueo: (c) => {
    [SOL, DO2, MI2, SOL2].forEach((f, i) => tono(c, { f, t: i * 0.06, d: 0.25, onda: "triangle", vol: 0.18 }));
    ruido(c, { t: 0.2, d: 0.35, filtro: "highpass", f: 5000, vol: 0.1 });
  },
  pop: (c) => tono(c, { f: 620, f2: 940, d: 0.08, onda: "triangle", vol: 0.35 }),
  no: (c) => {
    tono(c, { f: 220, f2: 180, d: 0.12, onda: "square", vol: 0.12 });
    tono(c, { f: 196, f2: 150, t: 0.11, d: 0.16, onda: "square", vol: 0.12 });
  },
  dados: (c) => {
    for (let i = 0; i < 5; i++) ruido(c, { t: i * 0.045, d: 0.04, f: 2400 + i * 300, q: 4, vol: 0.25 });
    tono(c, { f: 880, t: 0.24, d: 0.1, onda: "triangle", vol: 0.25 });
  },
  guardado: (c) => {
    tono(c, { f: SOL, d: 0.12, onda: "triangle", vol: 0.3 });
    tono(c, { f: DO2, t: 0.09, d: 0.22, onda: "triangle", vol: 0.3 });
  },
  /** ¡Insignia desbloqueada! Un arpegio que sube y unos destellos. */
  logro: (c) => {
    [DO, MI, SOL, DO2].forEach((f, i) => tono(c, { f, t: i * 0.085, d: 0.28, onda: "triangle", vol: 0.32 }));
    [DO, MI, SOL].forEach((f) => tono(c, { f: f * 2, t: 0.36, d: 0.7, onda: "sine", vol: 0.16 }));
    tono(c, { f: DO2, t: 0.36, d: 0.8, onda: "triangle", vol: 0.26 });
    for (let i = 0; i < 6; i++) tono(c, { f: 2200 + ((i * 397) % 1600), t: 0.42 + i * 0.06, d: 0.12, vol: 0.06 });
  },
  nivel: (c) => {
    [DO, SOL, DO2, MI2, SOL2].forEach((f, i) => tono(c, { f, t: i * 0.1, d: 0.32, onda: "square", vol: 0.09 }));
    tono(c, { f: DO2, t: 0.5, d: 0.9, onda: "triangle", vol: 0.3 });
  },
  agarra: (c) => tono(c, { f: 300, f2: 720, d: 0.12, onda: "sine", vol: 0.4 }),
  /** El silbido del aire: más fuerte cuanto más rápido se lanza. */
  lanza: (c, fuerza) => {
    ruido(c, { d: 0.35, f: 600, f2: 2600, q: 0.8, vol: 0.12 + 0.25 * fuerza });
    tono(c, { f: 500, f2: 1100 + 500 * fuerza, d: 0.22, onda: "sine", vol: 0.15 });
  },
  rebote: (c, fuerza) => tono(c, { f: 180 + 120 * fuerza, f2: 420 + 200 * fuerza, d: 0.13, onda: "sine", vol: 0.2 + 0.25 * fuerza }),
  aterriza: (c, fuerza) => {
    tono(c, { f: 140, f2: 60, d: 0.16, onda: "sine", vol: 0.3 + 0.3 * fuerza });
    ruido(c, { d: 0.09, filtro: "lowpass", f: 900, vol: 0.2 + 0.2 * fuerza });
  },
  mareo: (c) => {
    for (let i = 0; i < 4; i++) tono(c, { f: 1400 - i * 120, f2: 1600 - i * 120, t: i * 0.09, d: 0.1, onda: "sine", vol: 0.12 });
  },
  chapoteo: (c) => {
    ruido(c, { d: 0.32, f: 1500, f2: 500, q: 1.4, vol: 0.35 });
    tono(c, { f: 900, f2: 1500, t: 0.03, d: 0.1, vol: 0.12 });
    tono(c, { f: 1100, f2: 1800, t: 0.12, d: 0.08, vol: 0.08 });
  },
  campana: (c) => {
    tono(c, { f: 1318.5, d: 0.6, onda: "sine", vol: 0.25 });
    tono(c, { f: 2637, d: 0.4, onda: "sine", vol: 0.08 });
    tono(c, { f: 1046.5, t: 0.14, d: 0.7, onda: "sine", vol: 0.2 });
  },
  foto: (c) => {
    ruido(c, { d: 0.03, f: 3500, q: 2, vol: 0.35 });
    ruido(c, { t: 0.06, d: 0.05, f: 2200, q: 2, vol: 0.3 });
    tono(c, { f: 3200, t: 0.08, d: 0.12, vol: 0.05 });
  },
  pasos: (c) => {
    ruido(c, { d: 0.05, filtro: "lowpass", f: 700, vol: 0.25 });
    ruido(c, { t: 0.16, d: 0.05, filtro: "lowpass", f: 650, vol: 0.2 });
  },
  luz: (c) => tono(c, { f: 1800, f2: 2400, d: 0.05, onda: "square", vol: 0.05 }),
  aplauso: (c) => {
    for (let i = 0; i < 14; i++) ruido(c, { t: i * 0.055 + Math.random() * 0.03, d: 0.04, f: 1600 + Math.random() * 900, q: 1.2, vol: 0.22 });
  },
  pagina: (c) => {
    ruido(c, { d: 0.14, f: 2400, f2: 1200, q: 0.7, vol: 0.12 });
    tono(c, { f: 740, t: 0.04, d: 0.08, onda: "triangle", vol: 0.12 });
  },
};

/**
 * Hace sonar un sonido, si la persona no los apagó. `fuerza` (0–1) los hace más fuertes o
 * más agudos: un lanzamiento suave suena distinto a uno con todas las ganas.
 */
export function sonar(cual: Sonido, fuerza = 0.5) {
  if (!sonidoActivo()) return;
  const c = contexto();
  if (!c || !maestro) return;
  try {
    SONIDOS[cual](c, Math.max(0, Math.min(1, fuerza)));
  } catch {
    /* un sonido nunca rompe nada */
  }
}
