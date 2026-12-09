import type { ReactNode } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Orbitron } from "next/font/google";
import { CabeceraClub } from "@/components/desafios/cabecera-club";
import { CelebracionGlobal } from "@/components/desafios/celebracion";
import { DespertadorSonido } from "@/components/desafios/sonido";
import { Tutorial } from "@/components/desafios/tutorial";
import { DesafiosNav } from "@/components/desafios/nav";
import { MantenimientoAviso, MantenimientoFranja } from "@/components/desafios/mantenimiento-aviso";
import { PieDelClub } from "@/components/layout/pie-del-club";
import { CLUB } from "@/lib/club-sso";
import { estadoMantenimiento } from "@/lib/mantenimiento";
import { entrarADesafios, sesionDesafios } from "@/lib/sesion-desafios";

export const dynamic = "force-dynamic";

/* La letra de las marcas del Club («CASOS DE ÉXITO», «DESAFÍOS»…). */
const orbitron = Orbitron({ variable: "--font-orbitron", subsets: ["latin"], weight: ["700"] });

/* Se abre en clubdemonetizacion.com/desafios: título, icono y enlace son los del Club. */
export const metadata: Metadata = {
  metadataBase: new URL(CLUB),
  title: { absolute: "Desafíos — Club de Monetización", template: "%s — Desafíos del Club" },
  description: "El reto de los creadores del Club de Monetización.",
  icons: { icon: CLUB + "/icono-192.png", apple: CLUB + "/icono-180.png" },
  openGraph: {
    title: "Desafíos — Club de Monetización",
    url: CLUB + "/desafios",
    siteName: "Club de Monetización",
    images: [CLUB + "/og.jpg"],
  },
  robots: { index: false, follow: false },
};

/**
 * Desafíos lleva la cabecera y el pie del Club, no la barra de Tareas: vive en
 * clubdemonetizacion.com/desafios (la web del Club le pasa esas rutas a esta app) y entran
 * el equipo y las cuentas verificadas (`lib/sesion-desafios.ts`). Si el equipo lo pone en
 * mantenimiento, los demás ven un aviso en su lugar.
 */
export default async function DesafiosLayout({ children }: { children: ReactNode }) {
  const session = await sesionDesafios();
  if (!session) redirect(await entrarADesafios());
  const { user } = session;
  const esEquipo = user.role === "ADMIN";

  // En mantenimiento, solo el equipo entra; los demás ven el aviso (ver `lib/mantenimiento.ts`).
  const mantenimiento = await estadoMantenimiento();
  const enPausa = mantenimiento.activo && !esEquipo;

  return (
    <div className={`${orbitron.variable} relative flex min-h-screen flex-col`}>
      <CabeceraClub
        usuario={{ nombre: user.name, foto: user.image, correo: user.email }}
        rol={esEquipo ? "ADMIN" : "MIEMBRO"}
      />
      {enPausa ? (
        <div className="flex-1">
          <MantenimientoAviso estado={mantenimiento} />
        </div>
      ) : (
        <>
          <DesafiosNav esEquipo={esEquipo} />
          {mantenimiento.activo && <MantenimientoFranja />}
          <CelebracionGlobal />
          <DespertadorSonido />
          <Tutorial />
          <main className="relative z-10 mx-auto w-full max-w-6xl flex-1 px-4 py-6 md:py-8">{children}</main>
        </>
      )}
      <PieDelClub />
    </div>
  );
}
