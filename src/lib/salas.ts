/**
 * Las salas de clase: cada quien entra a la de su rango y ve a los creadores de su mismo
 * nivel, sentados, con Diego al frente dando la clase. Mientras más alto el rango, más
 * profesional el salón: del salón con pizarrón de gis al escenario de conferencia.
 *
 * Lógica pura (sin base ni React): qué sala toca a cada nivel, quién se sienta dónde y qué
 * enseña Diego en cada una. El decorado está en `components/desafios/sala.tsx`.
 */

export type Sala = {
  id: number;
  nombre: string;
  /** Los niveles que entran (el último no tiene tope) */
  desde: number;
  hasta: number;
  descripcion: string;
  /** Lo que Diego va enseñando, uno tras otro */
  lecciones: { titulo: string; dice: string }[];
};

export const SALAS: Sala[] = [
  {
    id: 1,
    nombre: "El salón",
    desde: 1,
    hasta: 2,
    descripcion: "Semilla y Brote · aquí empieza todo",
    lecciones: [
      { titulo: "Tu primer video", dice: "No esperes a tener la cámara perfecta: tu celular basta. Lo importante es publicar." },
      { titulo: "Elige tu tema", dice: "Escoge un tema del que puedas hacer 100 videos sin aburrirte." },
      { titulo: "Los primeros 3 segundos", dice: "Si no enganchas en los primeros 3 segundos, la gente se va. Empieza con lo más fuerte." },
      { titulo: "Constancia", dice: "Un video al día durante 30 días te enseña más que cualquier curso." },
    ],
  },
  {
    id: 2,
    nombre: "El aula",
    desde: 3,
    hasta: 4,
    descripcion: "Explorador y Creador · ya grabas en serio",
    lecciones: [
      { titulo: "Luz y sonido", dice: "Se perdona una imagen regular, pero no un mal audio. Invierte primero en micrófono." },
      { titulo: "Mira tus estadísticas", dice: "Fíjate en qué segundo se va la gente: ahí está lo que tienes que mejorar." },
      { titulo: "Copia formatos, no videos", dice: "Estudia los formatos que funcionan en tu nicho y hazlos a tu manera." },
      { titulo: "Monetiza", dice: "Activa la monetización en cuanto cumplas los requisitos: tu primer dólar cambia todo." },
    ],
  },
  {
    id: 3,
    nombre: "El estudio",
    desde: 5,
    hasta: 6,
    descripcion: "Constante e Influyente · ya tienes audiencia",
    lecciones: [
      { titulo: "Series", dice: "Las series hacen que la gente vuelva: «parte 1, parte 2» engancha." },
      { titulo: "Varias páginas", dice: "Lo que funciona en una página, pruébalo en otra red o en una cuenta nueva." },
      { titulo: "Tu comunidad", dice: "Contesta comentarios: cada respuesta es otro video que el algoritmo empuja." },
      { titulo: "Ingresos que crecen", dice: "Anota lo que ganas cada mes. Lo que se mide, crece." },
    ],
  },
  {
    id: 4,
    nombre: "El auditorio",
    desde: 7,
    hasta: 8,
    descripcion: "Estrella y Referente · eres ejemplo para otros",
    lecciones: [
      { titulo: "Arma tu equipo", dice: "Delega la edición: tu tiempo vale más pensando ideas que cortando clips." },
      { titulo: "Marca personal", dice: "Que te reconozcan en un segundo: mismos colores, misma voz, mismo estilo." },
      { titulo: "Varias fuentes", dice: "No dependas de una sola plataforma: reparte tus ingresos entre varias." },
      { titulo: "Enseña lo que sabes", dice: "Comparte tus logros en la comunidad: a los nuevos les cambia la vida verte." },
    ],
  },
  {
    id: 5,
    nombre: "La conferencia",
    desde: 9,
    hasta: Number.POSITIVE_INFINITY,
    descripcion: "Titán y Leyenda · la élite del Club",
    lecciones: [
      { titulo: "Escala", dice: "Sistemas, no esfuerzo: plantillas, equipo y procesos para publicar sin ti." },
      { titulo: "Tu propio negocio", dice: "Con esta audiencia, ya puedes lanzar tu propio producto o servicio." },
      { titulo: "Legado", dice: "Las leyendas no compiten: abren camino. Ayuda a subir a los que vienen detrás." },
      { titulo: "Nunca dejes de aprender", dice: "El día que dejas de probar cosas nuevas, el algoritmo te deja atrás." },
    ],
  },
];

export const salaDeNivel = (nivel: number): Sala =>
  SALAS.find((s) => nivel >= s.desde && nivel <= s.hasta) ?? SALAS[0];

export const salaPorId = (id: number): Sala | undefined => SALAS.find((s) => s.id === id);

/** Asientos: filas de pupitres que se alejan hacia el fondo (en % del ancho y alto del salón). */
export const FILAS_ASIENTOS = 4;
export const POR_FILA = 6;
export const MAX_ASIENTOS = FILAS_ASIENTOS * POR_FILA;

export type Asiento = { x: number; y: number; escala: number; fila: number };

/** La posición de cada asiento, del más cercano (fila 0) al del fondo. */
export function asientos(): Asiento[] {
  const lista: Asiento[] = [];
  for (let fila = 0; fila < FILAS_ASIENTOS; fila++) {
    // La fila de delante está abajo y es más ancha; las de atrás, más arriba y juntas.
    const y = 90 - fila * 11;
    const escala = 1 - fila * 0.13;
    const ancho = 74 - fila * 9;
    for (let k = 0; k < POR_FILA; k++) {
      const x = 50 - ancho / 2 + (ancho / (POR_FILA - 1)) * k + 6;
      lista.push({ x, y, escala, fila });
    }
  }
  return lista;
}

/**
 * Quién se sienta: primero la persona que mira (en primera fila, al centro), luego los demás
 * por puntos. Los que no caben se cuentan aparte.
 */
export function sentar<T extends { id: string; puntos: number }>(
  gente: T[],
  mioId: string | null,
): { sentados: { persona: T; asiento: Asiento; mio: boolean }[]; fuera: number } {
  const lugares = asientos();
  const mio = mioId ? gente.find((g) => g.id === mioId) : undefined;
  const resto = gente.filter((g) => g.id !== mioId).sort((a, b) => b.puntos - a.puntos);
  // El centro de la primera fila es para quien mira.
  const orden = [2, 3, 1, 4, 0, 5];
  const indices = [...orden, ...lugares.map((_, i) => i).filter((i) => i >= POR_FILA)];
  const lista = mio ? [mio, ...resto] : resto;
  const sentados = lista.slice(0, MAX_ASIENTOS).map((persona, i) => ({
    persona,
    asiento: lugares[indices[i]],
    mio: persona.id === mioId,
  }));
  return { sentados, fuera: Math.max(0, lista.length - MAX_ASIENTOS) };
}
