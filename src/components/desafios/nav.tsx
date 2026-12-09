"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { CLUB } from "@/lib/club-sso";
import { ArrowLeft, Compass, Gamepad2, LogOut, Shirt, ShieldCheck, Target, Trophy, UserRound, Users, Wallet } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";

const ENLACES = [
  { ruta: "", texto: "Mi camino", Icono: Compass, exacto: true },
  { ruta: "/plaza", texto: "Plaza", Icono: Users },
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
 * La barra de arriba de Desafíos: sus secciones y, para el equipo, la moderación. En la
 * demostración pública (`demo`) no hay sesión: sin avatar ni «salir», con la persona que se
 * está viendo (`?p=`) conservada al cambiar de pantalla, y sin «Mis páginas» (se edita).
 */
export function DesafiosNav({
  esEquipo = false,
  usuario,
  base = "/desafios",
  demo = false,
}: {
  esEquipo?: boolean;
  usuario?: { nombre: string | null; foto: string | null; correo: string | null };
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
    <header className="glass-panel sticky top-0 z-30">
      <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-2.5">
        <Link href={destino(base)} className="flex items-center gap-2.5">
          <span className="cir-oro h-9 w-9">
            <Gamepad2 className="h-[18px] w-[18px]" />
          </span>
          <span className="hidden whitespace-nowrap lg:block">
            <span className="block font-[family-name:var(--font-titulos)] text-[15px] leading-tight font-semibold">Desafíos</span>
            <span className="antetitulo block !text-[9px]">Club de Monetización</span>
          </span>
        </Link>

        <nav className="ml-2 hidden flex-1 items-center gap-1 md:flex">
          {enlaces.map(({ href, texto, Icono, exacto }) => (
            <Link
              key={href}
              href={destino(href)}
              className={cn(
                "focus-ring inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm whitespace-nowrap transition",
                activo(href, exacto)
                  ? "bg-[var(--oro)]/15 text-[var(--oro-claro)]"
                  : "text-[var(--ink-2)] hover:bg-white/5 hover:text-white",
              )}
            >
              <Icono className="h-4 w-4" /> {texto}
            </Link>
          ))}
        </nav>
        <div className="flex-1 md:hidden" />

        {!demo && (
          /* El `hidden` va en el envoltorio: `.btn-fantasma` fija su propio `display` y,
             al no estar en una capa de Tailwind, le gana a `hidden` si van juntos. */
          /* Desafíos se abre desde la portada del Club: se vuelve allí. */
          <span className="hidden xl:block">
            <a href={CLUB} className="btn-fantasma h-8 px-3 text-xs whitespace-nowrap">
              <ArrowLeft className="h-3.5 w-3.5" /> Volver al Club
            </a>
          </span>
        )}
        {demo && <span className="chip chip-oro whitespace-nowrap">Demo</span>}
        {!demo && usuario && (
          <>
            <Avatar src={usuario.foto} name={usuario.nombre} email={usuario.correo} size={32} />
            {/* Salir es salir de todo el Club, como en el resto de herramientas
                (`/api/salir-club` borra las cookies del Club y las de aquí). */}
            <form method="post" action="/api/salir-club">
              <button
                type="submit"
                className="focus-ring rounded-md p-1.5 text-[var(--ink-3)] hover:bg-white/5 hover:text-white"
                aria-label="Cerrar sesión"
                title="Cerrar sesión"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </form>
          </>
        )}
      </div>

      {/* En el móvil la navegación va en una segunda fila con scroll */}
      <nav className="flex gap-1 overflow-x-auto border-t border-[var(--linea)] px-3 py-1.5 md:hidden">
        {enlaces.map(({ href, texto, Icono, exacto }) => (
          <Link
            key={href}
            href={destino(href)}
            className={cn(
              "inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs transition",
              activo(href, exacto) ? "bg-[var(--oro)]/15 text-[var(--oro-claro)]" : "text-[var(--ink-2)]",
            )}
          >
            <Icono className="h-3.5 w-3.5" /> {texto}
          </Link>
        ))}
      </nav>
    </header>
  );
}
