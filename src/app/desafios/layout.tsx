import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { CelebracionGlobal } from "@/components/desafios/celebracion";
import { DesafiosNav } from "@/components/desafios/nav";
import { MantenimientoAviso, MantenimientoFranja } from "@/components/desafios/mantenimiento-aviso";
import { estadoMantenimiento } from "@/lib/mantenimiento";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Desafíos",
  description: "El reto de los creadores del Club de Monetización.",
  robots: { index: false, follow: false },
};

/**
 * Desafíos tiene su propia cabecera y no la barra lateral del equipo: está pensado para
 * que algún día entren los creadores del Club y solo vean esto. Si el equipo lo pone en
 * mantenimiento, los demás ven un aviso en su lugar.
 */
export default async function DesafiosLayout({ children }: { children: ReactNode }) {
  const session = await auth();
  if (!session?.user) redirect("/login");
  const { user } = session;
  const esEquipo = user.role === "ADMIN";

  // En mantenimiento, solo el equipo entra; los demás ven el aviso (ver `lib/mantenimiento.ts`).
  const mantenimiento = await estadoMantenimiento();
  if (mantenimiento.activo && !esEquipo) return <MantenimientoAviso estado={mantenimiento} />;

  return (
    <div className="relative min-h-screen">
      <DesafiosNav
        esEquipo={esEquipo}
        usuario={{ nombre: user.name ?? null, foto: user.image ?? null, correo: user.email ?? null }}
      />
      {mantenimiento.activo && <MantenimientoFranja />}
      <CelebracionGlobal />
      <main className="relative z-10 mx-auto w-full max-w-6xl px-4 py-6 md:py-8">{children}</main>
    </div>
  );
}
