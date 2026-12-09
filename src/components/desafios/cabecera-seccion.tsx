import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * La cabecera de cada sección de Desafíos, la misma de los demás apartados del Club (la de
 * Casos de éxito: `.cas-cab`): tarjeta con luz azul y dorada, la pastilla dorada con el
 * nombre, el título grande con su parte en oro (`<em>`) y una línea de explicación.
 * `children` va a la derecha (botones o un resumen) y baja debajo en el celular.
 */
export function CabeceraSeccion({
  chip,
  Icono,
  titulo,
  texto,
  children,
  className,
}: {
  chip: string;
  Icono?: LucideIcon;
  /** El título; lo que va en `<em>` sale en dorado */
  titulo: ReactNode;
  texto?: ReactNode;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <header className={cn("des-cab", className)}>
      <div className="min-w-0 flex-1">
        <span className="des-chip">
          {Icono && <Icono className="h-3.5 w-3.5" />} {chip}
        </span>
        <h1>{titulo}</h1>
        {texto && <p>{texto}</p>}
      </div>
      {children && <div className="des-cab-lado">{children}</div>}
    </header>
  );
}
