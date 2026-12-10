import { redirect } from "next/navigation";
import { sesionDesafios as auth, entrarADesafios } from "@/lib/sesion-desafios";
import { prisma } from "@/lib/prisma";
import { filasDeLaTabla, type Orden } from "@/lib/desafios-data";
import { ClasificacionVista, PESTANAS } from "@/components/desafios/vistas/clasificacion";

export const metadata = { title: "Clasificación" };

export default async function Clasificacion({
  searchParams,
}: {
  searchParams: Promise<{ t?: string }>;
}) {
  const session = await auth();
  if (!session?.user) redirect(await entrarADesafios());

  const { t } = await searchParams;
  const orden: Orden = PESTANAS.some((p) => p.id === t) ? (t as Orden) : "puntos";
  // El fundador enseña, no compite: sale aparte, arriba, y no en la tabla.
  const conFundador = await filasDeLaTabla();
  const todas = conFundador.filter((f) => !f.fundador);
  const fundador = conFundador.find((f) => f.fundador) ?? null;
  // A mi perfil lo reconozco por su usuario; la tabla solo trae ids de perfil.
  const mio = await prisma.perfilCreador.findUnique({
    where: { userId: session.user.id },
    select: { id: true },
  });

  return <ClasificacionVista todas={todas} orden={orden} mioId={mio?.id ?? null} fundador={fundador} />;
}
