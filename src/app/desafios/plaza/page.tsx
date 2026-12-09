import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { filasDeLaTabla } from "@/lib/desafios-data";
import { PlazaVista } from "@/components/desafios/plaza";

export const metadata = { title: "La plaza" };

export default async function Plaza() {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const esEquipo = session.user.role === "ADMIN";
  // Los mismos que la clasificación y con lo mismo oculto: quien escondió sus cifras
  // tampoco las enseña aquí. El equipo lo ve todo, como en las fichas.
  const [habitantes, mio] = await Promise.all([
    filasDeLaTabla(false, esEquipo),
    prisma.perfilCreador.findUnique({ where: { userId: session.user.id }, select: { id: true } }),
  ]);

  return <PlazaVista habitantes={habitantes} mioId={mio?.id ?? null} puedeEditar />;
}
