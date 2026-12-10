/**
 * Da de alta el perfil de Diego en Desafíos: el del fundador, que guía el tutorial y sale
 * en su palco de la plaza, pero **no compite** (`fundador = true`: fuera de la clasificación
 * y de las zonas VIP).
 *
 *   npx tsx scripts/desafios-diego.mts           crea o actualiza
 *   npx tsx scripts/desafios-diego.mts --oculto  igual, pero sin salir en la plaza (`visible = false`):
 *                                                para prepararlo antes de publicar la versión que lo entiende
 *   npx tsx scripts/desafios-diego.mts --quitar  lo borra (sus páginas, avances e insignias)
 *
 * Las cifras de hoy son las públicas de sus páginas (9 dic 2026). Las de antes son una
 * **historia simulada** (decisión de César) para que su ficha enseñe cómo se ve el progreso
 * cuando alguien anota sus avances. Se puede repetir sin duplicar nada: la historia solo se
 * crea en las páginas que aún no tienen avances anteriores.
 */
import { PrismaClient, type RedSocial } from "@prisma/client";
import { PERSONAJE_DIEGO } from "../src/lib/personaje";
import { claveLogro, logrosAlcanzados, normalizarUrlCuenta } from "../src/lib/desafios";

const prisma = new PrismaClient();

const PAGINAS: { red: RedSocial; nombre: string; url: string; seguidores: number }[] = [
  { red: "YOUTUBE", nombre: "Diego Cabrera 22", url: "https://www.youtube.com/@diegocabrera22", seguidores: 165_000 },
  { red: "TIKTOK", nombre: "diegocabreramonetizacion", url: "https://www.tiktok.com/@diegocabreramonetizacion", seguidores: 343_700 },
  { red: "INSTAGRAM", nombre: "diegocabrera22___", url: "https://www.instagram.com/diegocabrera22___", seguidores: 124_266 },
  { red: "FACEBOOK", nombre: "Diego Cabrera 22", url: "https://www.facebook.com/diegocabreraclips", seguidores: 237_000 },
  { red: "FACEBOOK", nombre: "Apoco si?", url: "https://www.facebook.com/profile.php?id=61596627073801", seguidores: 8_700 },
  { red: "FACEBOOK", nombre: "Ponte pilas we", url: "https://www.facebook.com/profile.php?id=61597266051346", seguidores: 5_800 },
];

/** Cuántos meses hacia atrás y desde qué fracción de lo de hoy arranca cada página. */
const MESES = 10;

/** Una curva que crece cada vez más rápido, con algo de ruido, de `desde` a `hasta`. */
function historia(hasta: number, desde: number, semilla: number): number[] {
  let x = semilla;
  const azar = () => ((x = (x * 9301 + 49297) % 233280) / 233280);
  return Array.from({ length: MESES }, (_, i) => {
    const t = i / MESES;
    const base = desde + (hasta - desde) * Math.pow(t, 1.6);
    return Math.round(base * (0.97 + azar() * 0.04));
  });
}

async function main() {
  const quitar = process.argv.includes("--quitar");
  const visible = !process.argv.includes("--oculto");
  const candidatos = await prisma.user.findMany({
    where: { role: "ADMIN", name: { contains: "Diego Cabrera", mode: "insensitive" } },
    select: { id: true, name: true },
  });
  if (candidatos.length !== 1) throw new Error(`Se esperaba un solo usuario de Diego y hay ${candidatos.length}`);
  const diego = candidatos[0];

  if (quitar) {
    const borrado = await prisma.perfilCreador.deleteMany({ where: { userId: diego.id } });
    console.log(`✓ perfil de Diego borrado (${borrado.count})`);
    return;
  }

  const perfil = await prisma.perfilCreador.upsert({
    where: { userId: diego.id },
    create: {
      userId: diego.id,
      nombre: "Diego Cabrera",
      nicho: "Fundador del Club de Monetización",
      bio: "Te enseño a monetizar YouTube, Facebook y TikTok con contenido y automatizaciones de IA. Aquí te guío para que llegues a tu siguiente meta.",
      personaje: PERSONAJE_DIEGO,
      fundador: true,
      visible,
      mostrarSeguidores: true,
    },
    update: { fundador: true, personaje: PERSONAJE_DIEGO, visible },
  });

  const ahora = Date.now();
  for (const [n, p] of PAGINAS.entries()) {
    const norm = normalizarUrlCuenta(p.url, p.red);
    if (!norm) throw new Error(`Enlace no válido: ${p.url}`);
    const cuenta = await prisma.cuentaSocial.upsert({
      where: { perfilId_url: { perfilId: perfil.id, url: norm.url } },
      create: { perfilId: perfil.id, red: p.red, nombre: p.nombre, url: norm.url, seguidores: p.seguidores },
      update: { nombre: p.nombre, seguidores: p.seguidores },
    });
    const yaTiene = await prisma.avanceCuenta.count({ where: { cuentaId: cuenta.id } });
    if (yaTiene === 0) {
      // La historia simulada: un avance al mes, y el de hoy con la cifra real.
      const desde = p.seguidores * (p.seguidores > 50_000 ? 0.45 : 0.08);
      const meses = historia(p.seguidores, desde, 17 + n * 31);
      await prisma.avanceCuenta.createMany({
        data: [
          ...meses.map((s, i) => ({
            cuentaId: cuenta.id,
            seguidores: s,
            createdAt: new Date(ahora - (MESES - i) * 30 * 86_400_000),
          })),
          { cuentaId: cuenta.id, seguidores: p.seguidores, createdAt: new Date(ahora) },
        ],
      });
      // La página se dio de alta cuando empezó su historia
      await prisma.cuentaSocial.update({ where: { id: cuenta.id }, data: { createdAt: new Date(ahora - MESES * 30 * 86_400_000) } });
    }
  }

  // Sus insignias: las de seguidores y audiencia que ya alcanzan sus cifras, y la
  // monetización (está monetizado).
  const cuentas = await prisma.cuentaSocial.findMany({ where: { perfilId: perfil.id }, select: { id: true, red: true, nombre: true, seguidores: true } });
  const logros = [
    ...logrosAlcanzados(cuentas),
    { clave: claveLogro("MONETIZACION", 1), tipo: "MONETIZACION" as const, red: null, umbral: 1 },
  ];
  const r = await prisma.logroCreador.createMany({
    data: logros.map((l) => ({ perfilId: perfil.id, clave: l.clave, tipo: l.tipo, red: l.red, umbral: l.umbral })),
    skipDuplicates: true,
  });
  console.log(`✓ perfil de Diego (${perfil.id}): ${cuentas.length} páginas, ${r.count} insignias nuevas${visible ? "" : " · oculto"}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
