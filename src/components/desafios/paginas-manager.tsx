"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { BadgeCheck, ClipboardPaste, ExternalLink, Film, Loader2, Pencil, Plus, RefreshCw, Sparkles, Trash2, TrendingUp } from "lucide-react";
import type { RedSocial } from "@prisma/client";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Avatar } from "@/components/ui/avatar";
import {
  actualizarDesdeLaRed,
  agregarCuenta,
  borrarCuenta,
  editarCuenta,
  registrarAvance,
  verPaginaPublica,
  type VistaPreviaPagina,
} from "@/app/actions/desafios";
import type { VideoLeido } from "@/lib/extractor-redes";
import {
  ESCALERA_VISTAS,
  siguienteVideo,
  FORMATO_INFO,
  RED_INFO,
  REDES,
  abreviar,
  claveVideo,
  detectarRed,
  entero,
  formatosDe,
  normalizarUrlCuenta,
} from "@/lib/desafios";
import type { CuentaVista } from "@/lib/desafios-data";
import { sonar } from "@/lib/sonidos";
import { Insignia } from "./insignia";
import { ReclamarVideoBoton } from "./reclamar-video";
import { cn } from "@/lib/utils";
import { celebrar } from "./celebracion";
import { FotoCampo } from "./foto-campo";
import { RedIcon } from "./red-icon";
import { Sparkline } from "./sparkline";

/** Un número con puntos de millar mientras se escribe: «12500» → «12.500»… solo dígitos. */
const soloDigitos = (s: string) => s.replace(/\D/g, "").slice(0, 10);

/** «hace 5 min», «hace 3 h», «hace 2 días». */
function haceCuanto(iso: string): string {
  const min = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60_000));
  if (min < 1) return "ahora";
  if (min < 60) return `hace ${min} min`;
  const h = Math.round(min / 60);
  if (h < 24) return `hace ${h} h`;
  const d = Math.round(h / 24);
  return `hace ${d} ${d === 1 ? "día" : "días"}`;
}

/** Cada cuánto se vuelve a leer una página sola al abrir «Mis páginas». */
const LEER_CADA_MS = 6 * 60 * 60 * 1000;

export function PaginasManager({
  cuentas,
  claves,
}: {
  cuentas: CuentaVista[];
  /** Las claves de sus insignias (ganadas o revocadas): para saber qué reto de video sigue */
  claves: string[];
}) {
  const yaTiene = new Set(claves);
  const [agregando, setAgregando] = useState(false);
  const router = useRouter();
  // Los videos recientes que enseñó la red al leer cada página (por id de página).
  const [videos, setVideos] = useState<Record<string, VideoLeido[]>>({});
  const leidas = useRef(false);

  // Al abrir la pantalla, las páginas que no se han leído hace rato se actualizan solas,
  // una tras otra y en silencio. Una vez por página y por pestaña.
  useEffect(() => {
    if (leidas.current) return;
    leidas.current = true;
    const viejas = cuentas.filter((c) => {
      if (sessionStorage.getItem(`desafios:leida:${c.id}`)) return false;
      return !c.leidoDeLaRed || Date.now() - new Date(c.leidoDeLaRed).getTime() > LEER_CADA_MS;
    });
    if (viejas.length === 0) return;
    // Sin cancelar al desmontar: si la persona cambia de pantalla, lo leído se guarda igual.
    (async () => {
      let cambio = false;
      for (const c of viejas) {
        sessionStorage.setItem(`desafios:leida:${c.id}`, "1");
        try {
          const r = await actualizarDesdeLaRed(c.id);
          if ("error" in r) continue;
          cambio = true;
          if (r.videos?.length) setVideos((v) => ({ ...v, [c.id]: r.videos! }));
          celebrar(r.nuevos);
        } catch {
          // Sin red o sin sesión: se queda como estaba.
        }
      }
      if (cambio) router.refresh();
    })();
  }, [cuentas, router]);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-[var(--ink-2)]">
          {cuentas.length === 0
            ? "Aún no has dado de alta ninguna página."
            : cuentas.length === 1
              ? "1 página dada de alta"
              : `${cuentas.length} páginas dadas de alta`}
        </p>
        <Button onClick={() => setAgregando(true)}>
          <Plus className="h-4 w-4" /> Agregar página
        </Button>
      </div>

      {cuentas.length === 0 && (
        <div className="glass-panel rounded-2xl p-8 text-center">
          <p className="text-3xl">📲</p>
          <p className="mt-2 font-[family-name:var(--font-titulos)] text-lg font-semibold">
            Da de alta tu primera página
          </p>
          <p className="mx-auto mt-1 max-w-sm text-sm text-[var(--ink-3)]">
            Instagram, TikTok, YouTube o Facebook. Pega el enlace y sacamos solos tu foto y tus
            seguidores; luego se actualizan cada vez que entras. ¿Tienes varias cuentas de la misma red? Agrégalas todas.
          </p>
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        {cuentas.map((c) => (
          <TarjetaCuenta
            key={c.id}
            cuenta={c}
            yaTiene={yaTiene}
            videos={videos[c.id]}
            alLeerVideos={(v) => setVideos((x) => ({ ...x, [c.id]: v }))}
          />
        ))}
      </div>

      {agregando && (
        <AgregarDialog alCerrar={() => setAgregando(false)} />
      )}
    </div>
  );
}

/* ── Una página ────────────────────────────────────────────────────────────── */

function TarjetaCuenta({
  cuenta,
  yaTiene,
  videos,
  alLeerVideos,
}: {
  cuenta: CuentaVista;
  yaTiene: Set<string>;
  videos?: VideoLeido[];
  alLeerVideos: (v: VideoLeido[]) => void;
}) {
  // El siguiente reto de vistas de esta página (en YouTube, uno por formato).
  const retos = formatosDe(cuenta.red)
    .map((formato) => {
      const conseguidos = ESCALERA_VISTAS.filter((u) => yaTiene.has(claveVideo(cuenta.id, formato, u))).length;
      const umbral = siguienteVideo((u) => yaTiene.has(claveVideo(cuenta.id, formato, u)));
      return { formato, umbral, conseguidos };
    });
  const [recien, setRecien] = useState(false);
  const router = useRouter();
  const info = RED_INFO[cuenta.red];
  const [anotando, setAnotando] = useState(false);
  const [editando, setEditando] = useState(false);
  const [cifra, setCifra] = useState(String(cuenta.seguidores));
  const [nota, setNota] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pendiente, empezar] = useTransition();

  const h = cuenta.historial;
  const delta = h.length >= 2 ? cuenta.seguidores - h[h.length - 2].seguidores : null;
  // ¿Algún video reciente (de los que enseña la red) ya alcanza el siguiente reto? En las
  // redes con formatos (YouTube) no se sugiere: la lista no dice si es Short o largo.
  const retoUnico = retos.length === 1 && retos[0].formato === null ? retos[0].umbral : null;
  const videoListo = retoUnico
    ? [...(videos ?? [])].sort((a, b) => b.vistas - a.vistas).find((v) => v.vistas >= retoUnico)
    : undefined;

  function guardarAvance() {
    setError(null);
    empezar(async () => {
      const r = await registrarAvance(cuenta.id, { seguidores: Number(cifra), nota });
      if ("error" in r) return setError(r.error);
      setAnotando(false);
      setNota("");
      router.refresh();
      // Sin insignia nueva, al menos un «guardado»; con ella suena la celebración.
      if (!r.nuevos?.length) sonar("guardado");
      celebrar(r.nuevos);
      // Y ya que está anotando: ¿algún video llegó a su siguiente escalón de vistas?
      setRecien(true);
    });
  }

  function leerDeLaRed() {
    setError(null);
    empezar(async () => {
      const r = await actualizarDesdeLaRed(cuenta.id);
      if ("error" in r) return setError(r.error);
      if (r.videos?.length) alLeerVideos(r.videos);
      router.refresh();
      if (!r.nuevos?.length) sonar("guardado");
      celebrar(r.nuevos);
    });
  }

  function borrar() {
    if (!window.confirm(`¿Quitar «${cuenta.nombre}»? Las insignias que ya ganaste se quedan.`)) return;
    empezar(async () => {
      const r = await borrarCuenta(cuenta.id);
      if ("error" in r) setError(r.error);
      else router.refresh();
    });
  }

  return (
    <article className="glass-panel rounded-2xl p-4">
      <div className="flex items-start gap-3">
        <div className="relative">
          <Avatar src={cuenta.foto} name={cuenta.nombre} size={48} />
          <span
            className="absolute -right-1 -bottom-1 flex h-5 w-5 items-center justify-center rounded-full bg-[#0b1428] ring-1"
            style={{ ["--tw-ring-color" as string]: `${info.color}88` }}
          >
            <RedIcon red={cuenta.red} className="h-3 w-3" />
          </span>
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold text-[var(--ink-0)]">{cuenta.nombre}</p>
          <a
            href={cuenta.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex max-w-full items-center gap-1 truncate text-xs text-[var(--ink-3)] hover:text-[var(--oro-claro)]"
          >
            {info.nombre} <ExternalLink className="h-3 w-3 shrink-0" />
          </a>
        </div>
        <div className="flex gap-1">
          <button onClick={() => setEditando(true)} className="focus-ring rounded-md p-1.5 text-[var(--ink-3)] hover:bg-white/5 hover:text-white" aria-label="Editar página">
            <Pencil className="h-3.5 w-3.5" />
          </button>
          <button onClick={borrar} disabled={pendiente} className="focus-ring rounded-md p-1.5 text-[var(--ink-3)] hover:bg-white/5 hover:text-red-400" aria-label="Quitar página">
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="mt-4 flex items-end justify-between gap-3">
        <div>
          <p className="font-[family-name:var(--font-titulos)] text-3xl leading-none font-bold text-[var(--ink-0)] tabular-nums">
            {entero(cuenta.seguidores)}
          </p>
          <p className="mt-1 flex items-center gap-1.5 text-xs text-[var(--ink-3)]">
            seguidores
            {delta !== null && delta !== 0 && (
              <span className={cn("inline-flex items-center gap-0.5 font-medium", delta > 0 ? "text-emerald-400" : "text-[var(--ink-3)]")}>
                <TrendingUp className={cn("h-3 w-3", delta < 0 && "rotate-180")} />
                {delta > 0 ? "+" : ""}{entero(delta)}
              </span>
            )}
          </p>
          {cuenta.leidoDeLaRed && (
            <p className="mt-1 inline-flex items-center gap-1 text-[11px] text-emerald-400">
              <BadgeCheck className="h-3.5 w-3.5" /> Leído de {info.nombre} · {haceCuanto(cuenta.leidoDeLaRed)}
            </p>
          )}
        </div>
        <Sparkline puntos={h} className="h-10 w-40" />
      </div>

      {anotando ? (
        <div className="mt-4 space-y-2 rounded-xl border border-[var(--linea)] bg-white/[0.03] p-3">
          <Label htmlFor={`c-${cuenta.id}`}>¿Cuántos seguidores tienes hoy?</Label>
          <Input
            id={`c-${cuenta.id}`}
            inputMode="numeric"
            value={cifra}
            onChange={(e) => setCifra(soloDigitos(e.target.value))}
            onFocus={(e) => e.target.select()}
            autoFocus
          />
          <Input
            value={nota}
            onChange={(e) => setNota(e.target.value)}
            placeholder="Nota (opcional): «me hizo viral este video»"
            maxLength={200}
          />
          <div className="flex gap-2">
            <Button size="sm" onClick={guardarAvance} disabled={pendiente || cifra === ""}>
              {pendiente && <Loader2 className="h-3.5 w-3.5 animate-spin" />} Guardar avance
            </Button>
            <Button size="sm" variant="ghost" onClick={() => { setAnotando(false); setError(null); }}>
              Cancelar
            </Button>
          </div>
        </div>
      ) : (
        <div className="mt-4 flex flex-wrap gap-2">
          <Button size="sm" onClick={leerDeLaRed} disabled={pendiente}>
            {pendiente ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
            Actualizar desde {info.nombre}
          </Button>
          <Button size="sm" variant="ghost" onClick={() => { setAnotando(true); setCifra(String(cuenta.seguidores)); }}>
            <TrendingUp className="h-3.5 w-3.5" /> Anotar a mano
          </Button>
        </div>
      )}
      {error && <p className="mt-2 text-xs text-red-400">{error}</p>}

      {videoListo && retoUnico && (
        <div className="reto-recien mt-4 flex items-center gap-3 rounded-xl border border-[var(--oro)]/60 bg-[var(--oro)]/[0.08] p-3">
          <Sparkles className="h-5 w-5 shrink-0 text-[var(--oro-claro)]" />
          <p className="min-w-0 flex-1 text-xs text-[var(--oro-claro)]">
            <strong>Tu video {videoListo.titulo ? `«${videoListo.titulo.slice(0, 48)}${videoListo.titulo.length > 48 ? "…" : ""}»` : ""} tiene {abreviar(videoListo.vistas)} vistas.</strong>{" "}
            Ya puedes reclamar su insignia.
          </p>
          <div className="w-28 shrink-0">
            <ReclamarVideoBoton
              cuentaId={cuenta.id}
              paginaNombre={cuenta.nombre}
              red={cuenta.red}
              formato={null}
              umbral={retoUnico}
              enlaceInicial={videoListo.url}
              destacado
              texto="Reclamar"
            />
          </div>
        </div>
      )}

      {/* Los retos de video de esta página: aquí mismo, sin ir a «Retos» */}
      {retos.some((r) => r.umbral) && (
        <div
          className={cn(
            "mt-4 rounded-xl border p-3 transition",
            recien ? "reto-recien border-[var(--oro)]/60 bg-[var(--oro)]/[0.08]" : "border-[var(--linea)] bg-white/[0.02]",
          )}
        >
          {recien ? (
            <p className="mb-2 flex items-start gap-2 text-xs text-[var(--oro-claro)]">
              <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>
                <strong>¡Avance guardado!</strong> ¿Y tus videos? Si alguno llegó a su siguiente escalón de vistas,
                reclámalo aquí: pega el enlace del video y, si quieres, una captura de las estadísticas.
              </span>
            </p>
          ) : (
            <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold tracking-wide text-[var(--ink-3)] uppercase">
              <Film className="h-3.5 w-3.5 text-[var(--oro)]" /> Retos de video de esta página
            </p>
          )}
          <div className="space-y-2">
            {retos.map(
              ({ formato, umbral, conseguidos }) =>
                umbral && (
                  <div key={formato ?? "todos"} className="flex items-center gap-3">
                    <Insignia tipo="VISTAS" umbral={umbral} red={cuenta.red} formato={formato} estado="bloqueada" tamano={42} />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm leading-tight text-[var(--ink-1)]">
                        ¿Un {formato ? FORMATO_INFO[formato].corto.toLowerCase() : "video"} llegó a <strong>{abreviar(umbral)} vistas</strong>?
                      </p>
                      <p className="text-[11px] text-[var(--ink-3)]">
                        {conseguidos > 0 ? `${conseguidos} ${conseguidos === 1 ? "insignia" : "insignias"} de video aquí · ` : ""}
                        Enlace del video y captura opcional
                      </p>
                    </div>
                    <div className="w-28 shrink-0">
                      <ReclamarVideoBoton
                        cuentaId={cuenta.id}
                        paginaNombre={cuenta.nombre}
                        red={cuenta.red}
                        formato={formato}
                        umbral={umbral}
                        destacado={recien}
                        texto="Reclamar"
                      />
                    </div>
                  </div>
                ),
            )}
          </div>
        </div>
      )}

      {editando && <EditarDialog cuenta={cuenta} alCerrar={() => setEditando(false)} />}
    </article>
  );
}

/* ── Editar nombre y foto ──────────────────────────────────────────────────── */

function EditarDialog({ cuenta, alCerrar }: { cuenta: CuentaVista; alCerrar: () => void }) {
  const router = useRouter();
  const [nombre, setNombre] = useState(cuenta.nombre);
  const [foto, setFoto] = useState(cuenta.foto);
  const [cambioFoto, setCambioFoto] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pendiente, empezar] = useTransition();

  function guardar() {
    empezar(async () => {
      const r = await editarCuenta(cuenta.id, { nombre, ...(cambioFoto ? { foto } : {}) });
      if ("error" in r) return setError(r.error);
      router.refresh();
      alCerrar();
    });
  }

  return (
    <Dialog open onOpenChange={(o) => !o && alCerrar()}>
      <DialogContent>
        <DialogTitle>Editar página</DialogTitle>
        <DialogDescription>Los seguidores se leen solos de la red, o con «Anotar a mano».</DialogDescription>
        <div className="mt-4 space-y-4">
          <FotoCampo valor={foto} nombre={nombre} etiqueta="Foto de la página" onCambia={(f) => { setFoto(f); setCambioFoto(true); }} />
          <div>
            <Label htmlFor="e-nombre">Nombre de la página</Label>
            <Input id="e-nombre" value={nombre} onChange={(e) => setNombre(e.target.value)} maxLength={80} className="mt-1.5" />
          </div>
          {error && <p className="text-sm text-red-400">{error}</p>}
          <Button onClick={guardar} disabled={pendiente || !nombre.trim()}>
            {pendiente && <Loader2 className="h-4 w-4 animate-spin" />} Guardar
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/* ── Agregar una página ────────────────────────────────────────────────────── */

/** Cómo se copia el enlace del perfil en cada red, desde el celular. */
const COMO_COPIAR: Record<RedSocial, string> = {
  TIKTOK: "Abre TikTok → tu perfil → los 3 rayitas o «Compartir perfil» → «Copiar enlace».",
  INSTAGRAM: "Abre Instagram → tu perfil → «Compartir perfil» → «Copiar enlace».",
  YOUTUBE: "Abre YouTube → tu canal → «…» o «Compartir» → «Copiar enlace».",
  FACEBOOK: "Abre Facebook → tu página → «…» → «Copiar enlace».",
};

function AgregarDialog({ alCerrar }: { alCerrar: () => void }) {
  const router = useRouter();
  const [url, setUrl] = useState("");
  const [ayuda, setAyuda] = useState<RedSocial>("TIKTOK");
  // Solo si la red no deja leer la página: nombre y seguidores a mano.
  const [nombre, setNombre] = useState("");
  const [seguidores, setSeguidores] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pendiente, empezar] = useTransition();

  // La red sale del enlace: no hay que elegirla.
  const red = detectarRed(url);
  const norm = red ? normalizarUrlCuenta(url, red) : null;
  const escrito = url.trim() !== "";
  const urlMal = escrito && !norm;

  // Con el enlace bien puesto se lee la página: nombre, foto y seguidores.
  const [vista, setVista] = useState<{ url: string; pagina?: VistaPreviaPagina; error?: string } | null>(null);
  const urlLista = red && norm ? norm.url : null;
  const leyendo = !!urlLista && vista?.url !== urlLista;
  useEffect(() => {
    if (!urlLista || !red) return;
    let vigente = true;
    const t = setTimeout(async () => {
      const r = await verPaginaPublica(red, urlLista).catch(() => ({ error: "Sin conexión" }));
      if (!vigente) return;
      setVista("error" in r ? { url: urlLista, error: r.error } : { url: urlLista, pagina: r.pagina });
    }, 350);
    return () => {
      vigente = false;
      clearTimeout(t);
    };
  }, [urlLista, red]);
  const actual = vista?.url === urlLista ? vista : null;
  const leida = actual?.pagina;
  const aMano = !!actual?.error;

  async function pegar() {
    try {
      const texto = await navigator.clipboard.readText();
      if (texto) setUrl(texto.trim());
    } catch {
      setError("Tu navegador no dejó pegar solo. Mantén presionado el cuadro y elige «Pegar».");
    }
  }

  function enviar(e: React.FormEvent) {
    e.preventDefault();
    if (!red || !norm) return;
    setError(null);
    empezar(async () => {
      const r = await agregarCuenta({
        red,
        url,
        nombre: (leida?.nombre || nombre || norm.usuario?.replace(/^@/, "") || RED_INFO[red].nombre).slice(0, 80),
        seguidores: leida ? leida.seguidores : Number(seguidores || 0),
        foto: leida?.foto ?? null,
      });
      if ("error" in r) return setError(r.error);
      router.refresh();
      alCerrar();
      if (!r.nuevos?.length) sonar("guardado");
      celebrar(r.nuevos);
    });
  }

  return (
    <Dialog open onOpenChange={(o) => !o && alCerrar()}>
      <DialogContent>
        <DialogTitle>Agregar una página</DialogTitle>
        <DialogDescription>Copia el enlace de tu cuenta y pégalo aquí. Lo demás lo sacamos solos.</DialogDescription>
        <form onSubmit={enviar} className="mt-4 space-y-4">
          <div>
            <div className="flex gap-2">
              <Input
                id="a-url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="Pega aquí el enlace de tu cuenta"
                className="h-12 flex-1 text-base"
                autoFocus
                inputMode="url"
                aria-label="Enlace de tu cuenta"
              />
              <Button type="button" variant="outline" className="h-12" onClick={pegar}>
                <ClipboardPaste className="h-4 w-4" /> Pegar
              </Button>
            </div>
            {urlMal && (
              <p className="mt-1.5 text-xs text-red-400">
                {red
                  ? `Ese enlace no es de un perfil de ${RED_INFO[red].nombre}. Copia el enlace de tu perfil, no el de un video.`
                  : "Ese enlace no es de TikTok, Instagram, YouTube ni Facebook."}
              </p>
            )}
          </div>

          {leyendo && red && (
            <div className="flex items-center gap-3 rounded-xl border border-[var(--linea)] bg-white/[0.03] p-3">
              <span className="h-12 w-12 animate-pulse rounded-full bg-white/10" />
              <div className="flex-1 space-y-1.5">
                <p className="inline-flex items-center gap-1.5 text-sm text-[var(--ink-2)]">
                  <Loader2 className="h-4 w-4 animate-spin" /> Buscando tu cuenta de {RED_INFO[red].nombre}…
                </p>
                <span className="block h-2.5 w-24 animate-pulse rounded bg-white/10" />
              </div>
            </div>
          )}

          {leida && red && (
            <div className="tut-entra flex items-center gap-3 rounded-xl border border-emerald-400/40 bg-emerald-400/[0.08] p-3">
              <div className="relative">
                <Avatar src={leida.foto} name={leida.nombre ?? "?"} size={56} />
                <span className="absolute -right-1 -bottom-1 flex h-6 w-6 items-center justify-center rounded-full bg-[#0b1428] ring-1 ring-white/20">
                  <RedIcon red={red} className="h-3.5 w-3.5" />
                </span>
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold text-[var(--ink-0)]">{leida.nombre ?? norm?.usuario}</p>
                <p className="text-sm text-emerald-300">
                  {entero(leida.seguidores)} seguidores
                </p>
                <p className="text-[11px] text-[var(--ink-3)]">¿Es tu cuenta? Dale a «Dar de alta».</p>
              </div>
              <BadgeCheck className="h-6 w-6 shrink-0 text-emerald-400" />
            </div>
          )}

          {aMano && red && (
            <div className="space-y-3 rounded-xl border border-[var(--linea)] bg-white/[0.03] p-3">
              <p className="text-xs text-[var(--ink-2)]">
                {RED_INFO[red].nombre} no nos dejó leer esta cuenta. Escribe el nombre y tus seguidores:
              </p>
              <div className="grid gap-3 sm:grid-cols-2">
                <Input value={nombre} onChange={(e) => setNombre(e.target.value)} maxLength={80} placeholder={norm?.usuario?.replace(/^@/, "") ?? "Nombre de la página"} aria-label="Nombre de la página" />
                <Input inputMode="numeric" value={seguidores} onChange={(e) => setSeguidores(soloDigitos(e.target.value))} placeholder="Seguidores hoy" aria-label="Seguidores hoy" />
              </div>
            </div>
          )}

          {!escrito && (
            <div className="rounded-xl bg-white/[0.04] p-3">
              <p className="mb-2 text-xs font-semibold text-[var(--ink-2)]">¿Cómo copio el enlace?</p>
              <div className="mb-2 flex gap-1.5">
                {REDES.map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setAyuda(r)}
                    aria-label={RED_INFO[r].nombre}
                    className={cn(
                      "focus-ring rounded-lg border p-1.5 transition",
                      ayuda === r ? "border-[var(--oro)] bg-[var(--oro)]/10" : "border-[var(--linea)] opacity-60 hover:opacity-100",
                    )}
                  >
                    <RedIcon red={r} className="h-5 w-5" />
                  </button>
                ))}
              </div>
              <p className="text-xs text-[var(--ink-3)]">{COMO_COPIAR[ayuda]}</p>
            </div>
          )}

          {error && <p className="text-sm text-red-400">{error}</p>}
          <Button
            type="submit"
            className="h-11 w-full"
            disabled={pendiente || leyendo || !norm || (aMano && !seguidores)}
          >
            {pendiente && <Loader2 className="h-4 w-4 animate-spin" />} Dar de alta
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
