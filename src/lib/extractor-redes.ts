/**
 * Nuestro propio lector de datos públicos de las redes: con el enlace de una página saca
 * su nombre, su foto y sus seguidores, y con el enlace de un video, sus vistas.
 *
 * Solo lee lo que cualquiera ve sin iniciar sesión, y por las puertas que las redes dejan
 * abiertas para que otros sitios inserten sus perfiles y publicaciones:
 *
 * | Red       | Página                                  | Video                              |
 * |-----------|-----------------------------------------|------------------------------------|
 * | YouTube   | API de Google si hay `YOUTUBE_API_KEY`; | la página del video (`viewCount`)  |
 * |           | si no, la página pública del canal      |                                    |
 * | TikTok    | `tiktok.com/embed/@usuario`             | la lista de ese mismo widget       |
 * | Instagram | `instagram.com/<usuario>/embed/`        | `instagram.com/p/<código>/embed/`  |
 * | Facebook  | las etiquetas públicas de la página     | — (no lo enseña sin sesión)        |
 *
 * No inicia sesión, no se hace pasar por ninguna app y no esquiva bloqueos: si una red no
 * contesta o cambia su página, devuelve `ok: false` y la persona lo anota a mano, como
 * antes. Por eso todo aquí falla en silencio y con un mensaje amable.
 *
 * Las fotos se guardan como imagen (WebP de 160 px): las direcciones de Instagram, TikTok
 * y Facebook caducan a los pocos días.
 */
import sharp from "sharp";
import type { RedSocial } from "@prisma/client";

export type PaginaLeida = {
  nombre: string | null;
  /** data:image/webp;base64,… listo para guardar, o null */
  foto: string | null;
  seguidores: number;
  /** Si la red da la cifra redondeada (165K) en vez de la exacta */
  redondeado: boolean;
  /** Videos recientes con sus vistas, cuando la red los enseña */
  videos: VideoLeido[];
};

export type VideoLeido = {
  url: string;
  vistas: number;
  titulo?: string | null;
};

type Lectura<T> = { ok: true; datos: T } | { ok: false; error: string };

const NAVEGADOR = "Mozilla/5.0";
const ESPERA = 9_000;

const NO_CONTESTA: Record<RedSocial, string> = {
  YOUTUBE: "YouTube no contestó. Anota la cifra a mano.",
  TIKTOK: "TikTok no contestó. Anota la cifra a mano.",
  INSTAGRAM: "Instagram no contestó. Anota la cifra a mano.",
  FACEBOOK: "Facebook no contestó. Anota la cifra a mano.",
};

async function traer(url: string, idioma = "en-US,en;q=0.9"): Promise<string | null> {
  try {
    const res = await fetch(url, {
      headers: { "User-Agent": NAVEGADOR, "Accept-Language": idioma },
      cache: "no-store",
      redirect: "follow",
      signal: AbortSignal.timeout(ESPERA),
    });
    if (!res.ok) return null;
    return await res.text();
  } catch {
    return null;
  }
}

/** «165K», «2.9M», «238,035», «238.035», «1,2 mil» → número. */
export function numeroDeTexto(bruto: string): number | null {
  const t = bruto.trim().toLowerCase().replace(/\s+/g, " ");
  const m = t.match(/^([\d.,]+)\s*(k|m|b|mil|millones|mill\.?|mm)?/);
  if (!m) return null;
  let cifra = m[1];
  const sufijo = m[2];
  if (sufijo) {
    // Con sufijo la coma o el punto son decimales: «1,2 mil», «2.9M».
    cifra = cifra.replace(",", ".");
    const n = Number(cifra);
    if (!Number.isFinite(n)) return null;
    const por = sufijo === "k" || sufijo === "mil" ? 1e3 : sufijo === "b" ? 1e9 : 1e6;
    return Math.round(n * por);
  }
  // Sin sufijo, puntos y comas separan miles: «238,035» o «238.035».
  const n = Number(cifra.replace(/[.,]/g, ""));
  return Number.isFinite(n) ? n : null;
}

const meta = (html: string, prop: string) =>
  html.match(new RegExp(`<meta[^>]+(?:property|name)="${prop}"[^>]+content="([^"]*)"`, "i"))?.[1] ?? null;

const desescapar = (s: string) =>
  s
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#039;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");

/** Baja la foto y la deja en un WebP chico. Si falla, null: la página queda sin foto. */
async function fotoComoImagen(url: string | null | undefined): Promise<string | null> {
  if (!url) return null;
  try {
    const res = await fetch(url, {
      headers: { "User-Agent": NAVEGADOR },
      signal: AbortSignal.timeout(ESPERA),
    });
    if (!res.ok) return null;
    const bytes = Buffer.from(await res.arrayBuffer());
    const webp = await sharp(bytes).resize(160, 160, { fit: "cover" }).webp({ quality: 78 }).toBuffer();
    return `data:image/webp;base64,${webp.toString("base64")}`;
  } catch {
    return null;
  }
}

/* ── YouTube ───────────────────────────────────────────────────────────────── */

async function paginaYoutube(url: string): Promise<Lectura<PaginaLeida>> {
  const clave = process.env.YOUTUBE_API_KEY;
  if (clave) {
    const { leerCanalYoutube } = await import("./youtube");
    const r = await leerCanalYoutube(url);
    if (r.ok) {
      return {
        ok: true,
        datos: {
          nombre: r.canal.nombre || null,
          foto: await fotoComoImagen(r.canal.foto),
          seguidores: r.canal.seguidores,
          redondeado: false,
          videos: [],
        },
      };
    }
  }
  const html = await traer(url);
  if (!html) return { ok: false, error: NO_CONTESTA.YOUTUBE };
  const subs = html.match(/"content":"([\d.,]+[KMB]?) subscribers?"/)?.[1];
  const seguidores = subs ? numeroDeTexto(subs) : null;
  if (seguidores === null) {
    return { ok: false, error: "No pude leer los suscriptores de ese canal. Anota la cifra a mano." };
  }
  return {
    ok: true,
    datos: {
      nombre: desescapar(meta(html, "og:title") ?? "") || null,
      foto: await fotoComoImagen(meta(html, "og:image")),
      seguidores,
      redondeado: true,
      videos: [],
    },
  };
}

function idYoutube(enlace: string): string | null {
  try {
    const u = new URL(enlace);
    if (u.hostname === "youtu.be") return u.pathname.slice(1) || null;
    const v = u.searchParams.get("v");
    if (v) return v;
    const [a, b] = u.pathname.split("/").filter(Boolean);
    if ((a === "shorts" || a === "live" || a === "embed") && b) return b;
  } catch {}
  return null;
}

async function videoYoutube(enlace: string): Promise<Lectura<VideoLeido>> {
  const id = idYoutube(enlace);
  if (!id) return { ok: false, error: "No reconozco ese enlace de YouTube" };
  const html = await traer(`https://www.youtube.com/watch?v=${encodeURIComponent(id)}`);
  const vistas = html?.match(/"viewCount":"(\d+)"/)?.[1];
  if (!html || !vistas) return { ok: false, error: NO_CONTESTA.YOUTUBE };
  return {
    ok: true,
    datos: { url: enlace, vistas: Number(vistas), titulo: desescapar(meta(html, "og:title") ?? "") || null },
  };
}

/* ── TikTok ────────────────────────────────────────────────────────────────── */

type TiktokWidget = {
  userInfo?: { nickname?: string; avatarThumbUrl?: string; followerCount?: number | string };
  videoList?: { id?: string; desc?: string; playCount?: number | string; authorUniqueId?: string }[];
};

function usuarioTiktok(enlace: string): string | null {
  try {
    const parte = new URL(enlace).pathname.split("/").find((p) => p.startsWith("@"));
    return parte ? parte.slice(1) : null;
  } catch {
    return null;
  }
}

async function widgetTiktok(usuario: string, intento = 1): Promise<TiktokWidget | null> {
  const html = await traer(`https://www.tiktok.com/embed/@${encodeURIComponent(usuario)}`);
  // TikTok a veces falla una vez cuando le llegan varias seguidas: se reintenta una vez.
  if (!html && intento === 1) {
    await new Promise((r) => setTimeout(r, 900));
    return widgetTiktok(usuario, 2);
  }
  const json = html?.match(/<script id="__FRONTITY_CONNECT_STATE__"[^>]*>([\s\S]*?)<\/script>/)?.[1];
  if (!json) return null;
  try {
    const datos = JSON.parse(json) as { source?: { data?: Record<string, TiktokWidget> } };
    return Object.values(datos.source?.data ?? {}).find((v) => v?.userInfo) ?? null;
  } catch {
    return null;
  }
}

const videosDelWidget = (w: TiktokWidget, usuario: string): VideoLeido[] =>
  (w.videoList ?? [])
    .filter((v) => v.id && v.playCount !== undefined)
    .map((v) => ({
      url: `https://www.tiktok.com/@${v.authorUniqueId ?? usuario}/video/${v.id}`,
      vistas: Number(v.playCount),
      titulo: v.desc || null,
    }))
    .filter((v) => Number.isFinite(v.vistas));

async function paginaTiktok(url: string): Promise<Lectura<PaginaLeida>> {
  const usuario = usuarioTiktok(url);
  if (!usuario) return { ok: false, error: "Usa el enlace de tu perfil: tiktok.com/@tuusuario" };
  const w = await widgetTiktok(usuario);
  const seguidores = Number(w?.userInfo?.followerCount);
  if (!w || !Number.isFinite(seguidores)) return { ok: false, error: NO_CONTESTA.TIKTOK };
  return {
    ok: true,
    datos: {
      nombre: w.userInfo?.nickname || null,
      foto: await fotoComoImagen(w.userInfo?.avatarThumbUrl),
      seguidores,
      // TikTok redondea a partir de 10 mil (343.8K)
      redondeado: seguidores >= 10_000,
      videos: videosDelWidget(w, usuario),
    },
  };
}

/** Los enlaces cortos (vm.tiktok.com/…) se abren para saber de qué video son. */
async function enlaceLargoTiktok(enlace: string): Promise<string> {
  try {
    const u = new URL(enlace);
    if (u.hostname === "vm.tiktok.com" || u.hostname === "vt.tiktok.com") {
      const res = await fetch(enlace, {
        headers: { "User-Agent": NAVEGADOR },
        redirect: "follow",
        signal: AbortSignal.timeout(ESPERA),
      });
      return res.url || enlace;
    }
  } catch {}
  return enlace;
}

async function videoTiktok(enlaceBruto: string, paginaUrl?: string): Promise<Lectura<VideoLeido>> {
  const enlace = await enlaceLargoTiktok(enlaceBruto);
  const id = enlace.match(/\/video\/(\d+)/)?.[1];
  const usuario = usuarioTiktok(enlace) ?? (paginaUrl ? usuarioTiktok(paginaUrl) : null);
  if (!id || !usuario) return { ok: false, error: "No reconozco ese enlace de TikTok" };
  const w = await widgetTiktok(usuario);
  if (!w) return { ok: false, error: NO_CONTESTA.TIKTOK };
  const v = videosDelWidget(w, usuario).find((x) => x.url.endsWith(`/video/${id}`));
  // El widget solo enseña los videos recientes y los fijados.
  if (!v) return { ok: false, error: "TikTok no enseña las vistas de ese video (solo las de los recientes). Anótalo a mano." };
  return { ok: true, datos: { ...v, url: enlaceBruto } };
}

/* ── Instagram ─────────────────────────────────────────────────────────────── */

function usuarioInstagram(url: string): string | null {
  try {
    const [a] = new URL(url).pathname.split("/").filter(Boolean);
    if (!a || ["p", "reel", "reels", "tv", "stories", "explore"].includes(a)) return null;
    return a;
  } catch {
    return null;
  }
}

/** Instagram mete sus datos en JSON escapado dentro del HTML: se quita una capa de «\». */
const sinEscapes = (html: string) => html.replace(/\\\\\//g, "/").replace(/\\"/g, '"').replace(/\\\//g, "/");

async function paginaInstagram(url: string): Promise<Lectura<PaginaLeida>> {
  const usuario = usuarioInstagram(url);
  if (!usuario) return { ok: false, error: "Usa el enlace de tu perfil: instagram.com/tuusuario" };
  const bruto = await traer(`https://www.instagram.com/${encodeURIComponent(usuario)}/embed/`);
  if (!bruto) return { ok: false, error: NO_CONTESTA.INSTAGRAM };
  const html = sinEscapes(bruto);
  let seguidores = Number(html.match(/"followers_count":(\d+)/)?.[1]);
  let redondeado = false;
  if (!Number.isFinite(seguidores)) {
    // Plan B: la página normal del perfil, que dice «124K Followers».
    const perfil = await traer(`https://www.instagram.com/${encodeURIComponent(usuario)}/`);
    const texto = perfil ? meta(perfil, "og:description") : null;
    const n = texto ? numeroDeTexto(desescapar(texto)) : null;
    if (n === null) return { ok: false, error: NO_CONTESTA.INSTAGRAM };
    seguidores = n;
    redondeado = true;
  }
  const foto = html.match(/"profile_pic_url":"([^"]+)"/)?.[1]?.replace(/\\u0026/g, "&");
  const nombre = html.match(/"full_name":"([^"]*)"/)?.[1];
  return {
    ok: true,
    datos: {
      nombre: nombre ? JSON.parse(`"${nombre}"`) : null,
      foto: await fotoComoImagen(foto),
      seguidores,
      redondeado,
      videos: [],
    },
  };
}

async function videoInstagram(enlace: string): Promise<Lectura<VideoLeido>> {
  const codigo = enlace.match(/instagram\.com\/(?:[^/]+\/)?(?:p|reel|reels|tv)\/([A-Za-z0-9_-]+)/)?.[1];
  if (!codigo) return { ok: false, error: "No reconozco ese enlace de Instagram" };
  const bruto = await traer(`https://www.instagram.com/p/${codigo}/embed/captioned/`);
  if (!bruto) return { ok: false, error: NO_CONTESTA.INSTAGRAM };
  const vistas = Number(sinEscapes(bruto).match(/"video_view_count":(\d+)/)?.[1]);
  if (!Number.isFinite(vistas)) {
    return { ok: false, error: "Instagram no enseña las vistas de esa publicación. Anótalo a mano." };
  }
  return { ok: true, datos: { url: enlace, vistas } };
}

/* ── Facebook ──────────────────────────────────────────────────────────────── */

async function paginaFacebook(url: string): Promise<Lectura<PaginaLeida>> {
  const html = await traer(url, "es-MX,es;q=0.9");
  if (!html) return { ok: false, error: NO_CONTESTA.FACEBOOK };
  const desc = desescapar(meta(html, "og:description") ?? meta(html, "description") ?? "");
  // «Diego Cabrera 22. 238.035 seguidores · …» o «… 238K followers …»
  const cifra = desc.match(/([\d.,]+\s*(?:k|m|mil|millones)?)\s*(?:seguidores|followers)/i)?.[1];
  const seguidores = cifra ? numeroDeTexto(cifra) : null;
  if (seguidores === null) {
    return { ok: false, error: "Facebook no enseña los seguidores de esa página. Anota la cifra a mano." };
  }
  return {
    ok: true,
    datos: {
      nombre: desescapar(meta(html, "og:title") ?? "") || null,
      foto: await fotoComoImagen(desescapar(meta(html, "og:image") ?? "")),
      seguidores,
      redondeado: /[km]|mil/i.test(cifra ?? ""),
      videos: [],
    },
  };
}

/* ── Diagnóstico (Moderación) ──────────────────────────────────────────────── */

export type PasoDiagnostico = {
  fuente: string;
  estado: number | string;
  redirigeA: string | null;
  bytes: number;
  /** Lo que buscamos en esa respuesta y si estaba */
  marcas: Record<string, boolean>;
  inicio: string;
};

/**
 * Lo que contesta cada fuente de una red, sin interpretar: para ver desde el servidor (en
 * producción) por qué una lectura falla. Solo lo usa el equipo.
 */
export async function diagnosticar(red: RedSocial, url: string): Promise<PasoDiagnostico[]> {
  const fuentes: { fuente: string; marcas: Record<string, RegExp> }[] = [];
  const usuario = red === "TIKTOK" ? usuarioTiktok(url) : red === "INSTAGRAM" ? usuarioInstagram(url) : null;
  if (red === "INSTAGRAM" && usuario) {
    fuentes.push(
      { fuente: `https://www.instagram.com/${usuario}/embed/`, marcas: { followers_count: /followers_count/, login: /accounts\/login|loginForm/ } },
      { fuente: `https://www.instagram.com/${usuario}/`, marcas: { "og:description": /og:description/, Followers: /Followers/, login: /accounts\/login/ } },
    );
  } else if (red === "TIKTOK" && usuario) {
    fuentes.push({ fuente: `https://www.tiktok.com/embed/@${usuario}`, marcas: { FRONTITY: /__FRONTITY_CONNECT_STATE__/, followerCount: /followerCount/ } });
  } else if (red === "YOUTUBE") {
    fuentes.push({ fuente: url, marcas: { subscribers: /subscribers?"/ } });
  } else {
    fuentes.push({ fuente: url, marcas: { seguidores: /seguidores|followers/, "og:description": /og:description/ } });
  }
  const pasos: PasoDiagnostico[] = [];
  for (const f of fuentes) {
    try {
      const res = await fetch(f.fuente, {
        headers: { "User-Agent": NAVEGADOR, "Accept-Language": "en-US,en;q=0.9" },
        cache: "no-store",
        redirect: "follow",
        signal: AbortSignal.timeout(ESPERA),
      });
      const texto = await res.text();
      pasos.push({
        fuente: f.fuente,
        estado: res.status,
        redirigeA: res.redirected ? res.url : null,
        bytes: texto.length,
        marcas: Object.fromEntries(Object.entries(f.marcas).map(([k, re]) => [k, re.test(texto)])),
        inicio: texto.replace(/\s+/g, " ").slice(0, 160),
      });
    } catch (e) {
      pasos.push({ fuente: f.fuente, estado: String(e), redirigeA: null, bytes: 0, marcas: {}, inicio: "" });
    }
  }
  return pasos;
}

/* ── Lo que usa el resto de la app ─────────────────────────────────────────── */

/** Nombre, foto y seguidores de una página a partir de su enlace (ya normalizado). */
export function leerPagina(red: RedSocial, url: string): Promise<Lectura<PaginaLeida>> {
  switch (red) {
    case "YOUTUBE":
      return paginaYoutube(url);
    case "TIKTOK":
      return paginaTiktok(url);
    case "INSTAGRAM":
      return paginaInstagram(url);
    case "FACEBOOK":
      return paginaFacebook(url);
  }
}

/** Las vistas de un video. `paginaUrl` ayuda en TikTok cuando el enlace no trae el usuario. */
export async function leerVideo(
  red: RedSocial,
  enlace: string,
  paginaUrl?: string,
): Promise<Lectura<VideoLeido>> {
  switch (red) {
    case "YOUTUBE":
      return videoYoutube(enlace);
    case "TIKTOK":
      return videoTiktok(enlace, paginaUrl);
    case "INSTAGRAM":
      return videoInstagram(enlace);
    case "FACEBOOK":
      return { ok: false, error: "Facebook no enseña las vistas sin iniciar sesión. Anótalo a mano." };
  }
}
