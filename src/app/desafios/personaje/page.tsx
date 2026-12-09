import { redirect } from "next/navigation";
import { sesionDesafios as auth, entrarADesafios } from "@/lib/sesion-desafios";
import { perfilDe } from "@/lib/desafios-data";
import { PersonajeEditor } from "@/components/desafios/personaje-editor";

export const metadata = { title: "Mi personaje" };

export default async function MiPersonaje() {
  const session = await auth();
  if (!session?.user) redirect(await entrarADesafios());
  // El personaje cuelga del perfil de creador: sin perfil, primero se crea en «Mi camino».
  const perfil = await perfilDe(session.user.id, false);
  if (!perfil) redirect("/desafios");

  return (
    <div className="animate-fade-in space-y-6">
      <header>
        <p className="antetitulo">Mi personaje</p>
        <h1 className="text-3xl font-bold">Así te ven en la plaza</h1>
        <p className="mt-1 max-w-xl text-sm text-[var(--ink-2)]">
          {perfil.personajePropio
            ? "Cambia lo que quieras y guarda: los demás lo verán al momento."
            : "Te tocó uno al azar. Arma el tuyo: cara, pelo, ojos, ropa y colores."}
        </p>
      </header>
      <PersonajeEditor inicial={perfil.personaje} nombre={perfil.nombre} />
    </div>
  );
}
