import { redirect } from "next/navigation";
import { sesionDesafios as auth, entrarADesafios } from "@/lib/sesion-desafios";
import { prisma } from "@/lib/prisma";
import { filasDeLaTabla } from "@/lib/desafios-data";
import { armarPlaza, semillaNueva, zonaDe } from "@/lib/plaza";
import { PlazaVista } from "@/components/desafios/plaza";

export const metadata = { title: "La plaza" };

export default async function Plaza({
  searchParams,
}: {
  searchParams: Promise<{ z?: string; s?: string; q?: string }>;
}) {
  const session = await auth();
  if (!session?.user) redirect(await entrarADesafios());
  const { z, s, q } = await searchParams;

  const esEquipo = session.user.role === "ADMIN";
  // Los mismos que la clasificación y con lo mismo oculto: quien escondió sus cifras
  // tampoco las enseña aquí. El equipo lo ve todo, como en las fichas.
  const [todas, mio] = await Promise.all([
    filasDeLaTabla(false, esEquipo),
    prisma.perfilCreador.findUnique({ where: { userId: session.user.id }, select: { id: true } }),
  ]);
  // Sin semilla en la dirección, cada visita trae gente distinta.
  const plaza = armarPlaza(todas, { zona: zonaDe(z), semilla: s ?? semillaNueva(), busca: q, mioId: mio?.id });

  return <PlazaVista plaza={plaza} mioId={mio?.id ?? null} busca={q ?? ""} puedeEditar />;
}
