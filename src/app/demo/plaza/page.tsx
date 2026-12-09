import { filasDeLaTabla } from "@/lib/desafios-data";
import { PlazaVista } from "@/components/desafios/plaza";

export const metadata = { title: "La plaza — Demo" };

/** La plaza de la demostración: solo los perfiles inventados (`soloDemo`), como los vería cualquiera. */
export default async function DemoPlaza() {
  const habitantes = await filasDeLaTabla(false, false, true);
  return <PlazaVista habitantes={habitantes} mioId={null} base="/demo" />;
}
