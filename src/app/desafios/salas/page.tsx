import { GraduationCap } from "lucide-react";
import { redirect } from "next/navigation";
import { sesionDesafios as auth, entrarADesafios } from "@/lib/sesion-desafios";
import { filasDeLaTabla, perfilDe } from "@/lib/desafios-data";
import { salaDeNivel, salaPorId } from "@/lib/salas";
import { CabeceraSeccion } from "@/components/desafios/cabecera-seccion";
import { SalaVista, SelectorSalas, type Alumno } from "@/components/desafios/sala";

export const metadata = { title: "Salas de clase" };

export default async function Salas({ searchParams }: { searchParams: Promise<{ s?: string }> }) {
  const session = await auth();
  if (!session?.user) redirect(await entrarADesafios());
  const esEquipo = session.user.role === "ADMIN";
  const [perfil, filas] = await Promise.all([perfilDe(session.user.id), filasDeLaTabla(false, esEquipo)]);
  if (!perfil) redirect("/desafios");

  const miSala = salaDeNivel(perfil.nivel.numero);
  const { s } = await searchParams;
  const sala = salaPorId(Number(s)) ?? miSala;
  // Se puede visitar tu sala y las de abajo; las de arriba se ven, pero cerradas. El equipo entra a todas.
  const bloqueada = !esEquipo && sala.id > miSala.id;

  const alumnos: Alumno[] = filas
    .filter((f) => !f.fundador && f.nivel.numero >= sala.desde && f.nivel.numero <= sala.hasta)
    .map((f) => ({ id: f.id, nombre: f.nombre, personaje: f.personaje, puntos: f.puntos, nivel: f.nivel }));
  // Quien no sale en la tabla igual se ve a sí mismo en su sala.
  if (sala.id === miSala.id && !alumnos.some((a) => a.id === perfil.id)) {
    alumnos.push({ id: perfil.id, nombre: perfil.nombre, personaje: perfil.personaje, puntos: perfil.puntos, nivel: perfil.nivel });
  }

  return (
    <div className="animate-fade-in space-y-5">
      <CabeceraSeccion
        chip="Salas de clase"
        Icono={GraduationCap}
        titulo={<>Tu sala: <em>{miSala.nombre}</em></>}
        texto={`Aquí están los creadores de tu mismo rango, con Diego dando la clase. Mientras más subas de nivel, mejor es tu sala. ${sala.descripcion}.`}
      />
      <SelectorSalas actual={sala.id} miSala={miSala.id} todoAbierto={esEquipo} />
      <SalaVista sala={sala} alumnos={bloqueada ? [] : alumnos} mioId={perfil.id} bloqueada={bloqueada} />
      <p className="text-center text-xs text-[var(--ink-3)]">
        {bloqueada
          ? "Sube de nivel para entrar a esta sala."
          : `${alumnos.length} ${alumnos.length === 1 ? "creador" : "creadores"} en esta sala · Toca a Diego para el siguiente tema, o a alguien para ver su perfil.`}
      </p>
    </div>
  );
}
