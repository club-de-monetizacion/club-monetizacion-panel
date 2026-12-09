import { Shirt } from "lucide-react";
import { redirect } from "next/navigation";
import { sesionDesafios as auth, entrarADesafios } from "@/lib/sesion-desafios";
import { perfilDe } from "@/lib/desafios-data";
import { PersonajeEditor } from "@/components/desafios/personaje-editor";
import { CabeceraSeccion } from "@/components/desafios/cabecera-seccion";

export const metadata = { title: "Mi personaje" };

export default async function MiPersonaje() {
  const session = await auth();
  if (!session?.user) redirect(await entrarADesafios());
  // El personaje cuelga del perfil de creador: sin perfil, primero se crea en «Mi camino».
  const perfil = await perfilDe(session.user.id, false);
  if (!perfil) redirect("/desafios");

  return (
    <div className="animate-fade-in space-y-6">
      <CabeceraSeccion
        chip="Mi personaje"
        Icono={Shirt}
        titulo={<>Así te ven <em>en la plaza</em></>}
        texto={
          perfil.personajePropio
            ? "Cambia lo que quieras y guarda: los demás lo verán al momento."
            : "Te tocó uno al azar. Arma el tuyo: hombre o mujer, cara, pelo, ojos, ropa, extras y colores."
        }
      />
      <PersonajeEditor inicial={perfil.personaje} nombre={perfil.nombre} nivel={perfil.nivel.numero} />
    </div>
  );
}
