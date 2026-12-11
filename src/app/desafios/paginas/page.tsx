import { UserRound } from "lucide-react";
import { redirect } from "next/navigation";
import { sesionDesafios as auth, entrarADesafios } from "@/lib/sesion-desafios";
import { perfilDe } from "@/lib/desafios-data";
import { PaginasManager } from "@/components/desafios/paginas-manager";
import { PerfilForm } from "@/components/desafios/perfil-form";
import { CabeceraSeccion } from "@/components/desafios/cabecera-seccion";

export const metadata = { title: "Mis páginas" };

export default async function MisPaginas() {
  const session = await auth();
  if (!session?.user) redirect(await entrarADesafios());
  const perfil = await perfilDe(session.user.id);
  if (!perfil) redirect("/desafios");

  return (
    <div className="animate-fade-in space-y-8">
      <CabeceraSeccion
        chip="Mis páginas"
        Icono={UserRound}
        titulo={<>Tus redes y <em>tu perfil</em></>}
        texto={
          "Pega el enlace de tus páginas y sacamos solos tu foto y tus seguidores; cada vez que entras se actualizan y cada avance cuenta para tus insignias. Aquí mismo reclamas tus videos con más vistas. Si tienes más de una cuenta de la misma red, agrégalas todas."
        }
      />

      <PaginasManager cuentas={perfil.cuentas} claves={perfil.logros.map((l) => l.clave)} />

      <section>
        <h2 className="mb-3 text-lg font-semibold">Mi perfil de creador</h2>
        <div className="glass-panel rounded-2xl p-5">
          <PerfilForm
            existe
            inicial={{
              nombre: perfil.nombre,
              bio: perfil.bio ?? "",
              nicho: perfil.nicho ?? "",
              foto: perfil.foto,
              visible: perfil.visible,
              mostrarSeguidores: perfil.mostrarSeguidores,
              mostrarIngresos: perfil.mostrarIngresos,
            }}
          />
        </div>
      </section>
    </div>
  );
}
