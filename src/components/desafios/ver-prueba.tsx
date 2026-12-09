"use client";

import { useState, type ReactNode } from "react";
import { ExternalLink, FileSearch, Play } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { sonar } from "@/lib/sonidos";
import { cn } from "@/lib/utils";

/**
 * Cómo se incrusta un video de cada red, si se puede. `vertical` dice si es un video de
 * celular (Shorts, TikTok, Reels), para darle la forma correcta.
 */
export function incrustable(url: string | null): { src: string; vertical: boolean; miniatura: string | null } | null {
  if (!url) return null;
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    return null;
  }
  const host = u.hostname.replace(/^www\.|^m\./, "");
  if (host === "youtu.be" || host.endsWith("youtube.com")) {
    const corto = u.pathname.match(/^\/shorts\/([\w-]{6,})/);
    const id = host === "youtu.be" ? u.pathname.slice(1).split("/")[0] : corto ? corto[1] : u.searchParams.get("v");
    if (!id || !/^[\w-]{6,}$/.test(id)) return null;
    return {
      src: `https://www.youtube-nocookie.com/embed/${id}?rel=0`,
      vertical: !!corto,
      miniatura: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
    };
  }
  if (host.endsWith("tiktok.com")) {
    const id = u.pathname.match(/\/video\/(\d+)/)?.[1];
    return id ? { src: `https://www.tiktok.com/embed/v2/${id}`, vertical: true, miniatura: null } : null;
  }
  if (host.endsWith("instagram.com")) {
    const codigo = u.pathname.match(/^\/(?:p|reel|reels|tv)\/([\w-]+)/)?.[1];
    return codigo ? { src: `https://www.instagram.com/p/${codigo}/embed`, vertical: true, miniatura: null } : null;
  }
  if (host.endsWith("facebook.com") || host === "fb.watch") {
    const vertical = /\/reel\//.test(u.pathname);
    return {
      src: `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(url)}&show_text=false`,
      vertical,
      miniatura: null,
    };
  }
  return null;
}

/**
 * La prueba de una insignia: el video (incrustado cuando la red lo deja), el enlace y la
 * captura. Las capturas se guardan como datos dentro de la propia página, y los
 * navegadores no dejan abrir un `data:` en una pestaña nueva, así que se enseñan aquí.
 */
export function VerPrueba({
  titulo,
  enlace,
  captura,
  nota,
  children,
  className,
}: {
  titulo: string;
  enlace: string | null;
  captura: string | null;
  nota: string | null;
  /** Otro botón para abrirla (la miniatura de la galería de videos) */
  children?: ReactNode;
  className?: string;
}) {
  const [abierto, setAbierto] = useState(false);
  if (!enlace && !captura && !nota) return null;
  const video = incrustable(enlace);
  const abrir = () => {
    sonar("pop");
    setAbierto(true);
  };
  return (
    <>
      {children ? (
        <button type="button" onClick={abrir} className={cn("focus-ring text-left", className)}>
          {children}
        </button>
      ) : (
        <button onClick={abrir} className={cn("inline-flex items-center gap-1 text-[11px] text-[var(--oro-claro)] hover:underline", className)}>
          {enlace ? <Play className="h-3 w-3 fill-current" /> : <FileSearch className="h-3 w-3" />}
          {enlace ? "Ver video" : "Ver prueba"}
        </button>
      )}
      {abierto && (
        <Dialog open onOpenChange={(o) => !o && setAbierto(false)}>
          <DialogContent className="max-w-xl">
            <DialogTitle>{titulo}</DialogTitle>
            <DialogDescription>La prueba que dejó la persona.</DialogDescription>
            <div className="mt-4 max-h-[75vh] space-y-3 overflow-y-auto">
              {video && (
                <div
                  className={cn(
                    "mx-auto overflow-hidden rounded-xl border border-[var(--linea)] bg-black",
                    video.vertical ? "aspect-[9/16] w-full max-w-[320px]" : "aspect-video w-full",
                  )}
                >
                  <iframe
                    src={video.src}
                    title={`Video: ${titulo}`}
                    className="h-full w-full"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    allowFullScreen
                    loading="lazy"
                    referrerPolicy="strict-origin-when-cross-origin"
                  />
                </div>
              )}
              {captura && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={captura} alt="Captura de la prueba" className="max-h-[60vh] w-full rounded-xl border border-[var(--linea)] object-contain" />
              )}
              {enlace && (
                <a
                  href={enlace}
                  target="_blank"
                  rel="noopener noreferrer nofollow"
                  className="flex items-center gap-1.5 break-all text-sm text-[var(--oro-claro)] hover:underline"
                >
                  <ExternalLink className="h-3.5 w-3.5 shrink-0" /> Abrir el video en su red
                </a>
              )}
              {nota && <p className="rounded-lg bg-white/[0.04] p-3 text-sm text-[var(--ink-1)]">{nota}</p>}
            </div>
          </DialogContent>
        </Dialog>
      )}
    </>
  );
}

export type VideoPrueba = {
  id: string;
  titulo: string;
  pagina: string | null;
  red: string | null;
  enlace: string | null;
  captura: string | null;
  nota: string | null;
};

/** «Sus videos»: los videos con los que ganó sus insignias, para verlos ahí mismo. */
export function GaleriaVideos({ videos }: { videos: VideoPrueba[] }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
      {videos.map((v) => {
        const info = incrustable(v.enlace);
        const fondo = info?.miniatura ?? v.captura;
        return (
          <VerPrueba key={v.id} titulo={v.titulo} enlace={v.enlace} captura={v.captura} nota={v.nota} className="group block">
            <span className="relative block aspect-video overflow-hidden rounded-xl border border-[var(--linea)] bg-gradient-to-br from-[#1c2452] to-[#0c1230]">
              {fondo && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={fondo} alt="" loading="lazy" className="h-full w-full object-cover opacity-80 transition group-hover:scale-105 group-hover:opacity-100" />
              )}
              {v.red && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={`/branding/platforms/${v.red.toLowerCase()}.png`} alt="" className="absolute top-1.5 left-1.5 h-5 w-5" />
              )}
              <span className="absolute inset-0 grid place-items-center">
                <span className="grid h-10 w-10 place-items-center rounded-full bg-black/60 text-white backdrop-blur transition group-hover:scale-110 group-hover:bg-[var(--oro)] group-hover:text-[#1a1200]">
                  <Play className="h-4 w-4 fill-current" />
                </span>
              </span>
            </span>
            <span className="mt-1.5 block text-xs leading-tight font-medium text-[var(--ink-1)]">{v.titulo}</span>
            {v.pagina && <span className="block text-[10px] text-[var(--ink-3)]">{v.pagina}</span>}
          </VerPrueba>
        );
      })}
    </div>
  );
}
