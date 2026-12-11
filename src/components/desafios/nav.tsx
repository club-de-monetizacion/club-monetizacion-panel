"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Compass, GraduationCap, Shirt, ShieldCheck, Target, Trophy, UserRound, Users, Wallet } from "lucide-react";
import { cn } from "@/lib/utils";
import { BotonTutorial } from "./tutorial";

const ENLACES = [
  { ruta: "", texto: "Mi camino", Icono: Compass, exacto: true },
  { ruta: "/plaza", texto: "Plaza", Icono: Users },
  { ruta: "/salas", texto: "Salas", Icono: GraduationCap },
  { ruta: "/retos", texto: "Retos", Icono: Target },
  { ruta: "/clasificacion", texto: "Clasificación", Icono: Trophy },
  { ruta: "/monetizacion", texto: "Monetización", Icono: Wallet },
  { ruta: "/paginas", texto: "Mis páginas", Icono: UserRound },
  { ruta: "/personaje", texto: "Mi personaje", Icono: Shirt },
];

/** Lo que se edita: no sale en la demostración pública. */
const SE_EDITA = ["/paginas", "/personaje"];

type Enlace = { href: string; texto: string; Icono: typeof Compass; exacto?: boolean };

/**
 * Las secciones de Desafíos y, para el equipo, la moderación: una franja bajo la cabecera
 * del Club (`cabecera-club.tsx`), que es la que lleva la marca, la campanita y la cuenta.
 * En una demostración (`demo`) se conserva la persona que se ve (`?p=`) y no sale lo que se edita.
 */
export function DesafiosNav({
  esEquipo = false,
  base = "/desafios",
  demo = false,
}: {
  esEquipo?: boolean;
  base?: string;
  demo?: boolean;
}) {
  const ruta = usePathname() ?? "";
  const persona = useSearchParams().get("p");
  const sufijo = demo && persona ? `?p=${encodeURIComponent(persona)}` : "";

  const activo = (href: string, exacto?: boolean) =>
    exacto ? ruta === href : ruta === href || ruta.startsWith(`${href}/`);

  const enlaces: Enlace[] = ENLACES.filter((e) => !(demo && SE_EDITA.includes(e.ruta))).map((e) => ({
    href: `${base}${e.ruta}`,
    texto: e.texto,
    Icono: e.Icono,
    exacto: e.exacto,
  }));
  if (esEquipo) enlaces.push({ href: `${base}/admin`, texto: "Moderación", Icono: ShieldCheck });

  const destino = (href: string) => (href.endsWith("/clasificacion") ? href : `${href}${sufijo}`);

  return (
    <nav className="secciones-desafios" aria-label="Secciones de Desafíos">
      <div className="mx-auto flex max-w-6xl gap-1.5 overflow-x-auto px-4 py-2.5">
        {enlaces.map(({ href, texto, Icono, exacto }) => (
          <Link
            key={href}
            href={destino(href)}
            aria-current={activo(href, exacto) ? "page" : undefined}
            className={cn(
              "focus-ring inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs whitespace-nowrap transition md:text-sm",
              activo(href, exacto)
                ? "bg-[var(--oro)]/15 text-[var(--oro-claro)]"
                : "text-[var(--ink-2)] hover:bg-white/5 hover:text-white",
            )}
          >
            <Icono className="h-3.5 w-3.5 md:h-4 md:w-4" /> {texto}
          </Link>
        ))}
        {demo ? <span className="chip chip-oro ml-auto whitespace-nowrap">Demo</span> : <BotonTutorial className="ml-auto" />}
      </div>
    </nav>
  );
}
