import { filasDeLaTabla } from "@/lib/desafios-data";
import { armarPlaza, semillaNueva, zonaDe } from "@/lib/plaza";
import { PlazaVista } from "@/components/desafios/plaza";

export const metadata = { title: "La plaza — Demo" };

/** La plaza de la demostración: solo los perfiles inventados (`soloDemo`), como los vería cualquiera. */
export default async function DemoPlaza({
  searchParams,
}: {
  searchParams: Promise<{ z?: string; s?: string; q?: string }>;
}) {
  const { z, s, q } = await searchParams;
  const todas = await filasDeLaTabla(false, false, true);
  const plaza = armarPlaza(todas, { zona: zonaDe(z), semilla: s ?? semillaNueva(), busca: q });
  return <PlazaVista plaza={plaza} mioId={null} busca={q ?? ""} base="/demo" />;
}
