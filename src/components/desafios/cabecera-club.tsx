"use client";

import { useEffect, useRef } from "react";
import Script from "next/script";
import { CLUB } from "@/lib/club-sso";
import { initials } from "@/lib/utils";

/**
 * LA CABECERA DEL CLUB, la misma de Casos de éxito, Mi perfil o la Bóveda: «Volver al
 * panel» a la izquierda, la marca, la campanita y la foto con su menú.
 *
 * Desafíos vive en clubdemonetizacion.com/desafios, así que lleva la identidad de esa web
 * y no la de Tareas. Dos piezas vienen del propio Club, tal cual, para que sean idénticas:
 *  · `club-volver.js` viste el `.hd-volver` (texto, color y a dónde vuelve);
 *  · `club-cuenta.js` monta la campanita en `[data-club-campana]` y la palomita del nombre.
 * Los estilos son una copia de `club-ui.css` (`.cabecera-club` en `globals.css`).
 *
 * ⚠️ El menú se abre y se cierra a mano con `classList`, no con estado de React:
 * `club-cuenta.js` también le quita la clase «abierto» (al abrir la campanita), y React no
 * se enteraría.
 */
export function CabeceraClub({
  usuario,
  rol,
}: {
  usuario: { nombre: string | null; foto: string | null; correo: string };
  rol: "ADMIN" | "MIEMBRO";
}) {
  const caja = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const c = caja.current;
    if (!c) return;
    const boton = c.querySelector<HTMLButtonElement>(":scope > button");
    const menu = c.querySelector<HTMLDivElement>(".club-menu");
    if (!boton || !menu) return;
    const cierra = () => {
      c.classList.remove("abierto");
      boton.setAttribute("aria-expanded", "false");
    };
    const alBoton = (e: MouseEvent) => {
      e.stopPropagation();
      boton.setAttribute("aria-expanded", c.classList.toggle("abierto") ? "true" : "false");
    };
    const alMenu = async (e: MouseEvent) => {
      e.stopPropagation();
      if (!(e.target as Element).closest("[data-salir]")) return;
      // Salir es salir de todo el Club, como en el resto de sus webs.
      const enElClub = /^(www\.)?clubdemonetizacion\.com$/i.test(location.hostname);
      try {
        await fetch(enElClub ? "/api/sesion" : CLUB + "/api/sesion", {
          method: "POST",
          credentials: enElClub ? "same-origin" : "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "salir" }),
        });
      } catch {
        /* sin red: igual se va al Club, que pedirá entrar si la sesión sigue */
      }
      try {
        localStorage.setItem("club_salida", String(Date.now()));
      } catch {}
      location.replace(CLUB);
    };
    boton.addEventListener("click", alBoton);
    menu.addEventListener("click", alMenu);
    document.addEventListener("click", cierra);
    return () => {
      boton.removeEventListener("click", alBoton);
      menu.removeEventListener("click", alMenu);
      document.removeEventListener("click", cierra);
    };
  }, []);

  const nombre = usuario.nombre || usuario.correo.split("@")[0];
  const foto = usuario.foto && /^https:\/\//.test(usuario.foto) ? usuario.foto : null;
  const ini = initials(usuario.nombre, usuario.correo);

  return (
    <header className="cabecera-club">
      <div className="hd">
        <a className="hd-volver" href={CLUB} />
        <a className="brand" href="/desafios">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={CLUB + "/logo.png"} alt="" />
          <b>
            DESAFÍOS<i>Club de Monetización</i>
          </b>
        </a>
        <div className="club-cuenta" ref={caja}>
          <span data-club-campana suppressHydrationWarning />
          <button type="button" aria-label="Tu cuenta" aria-expanded="false">
            {foto ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={foto} alt="" referrerPolicy="no-referrer" />
            ) : (
              <span className="ini">{ini}</span>
            )}
          </button>
          <div className="club-menu" role="menu">
            <div className="quien">
              {foto ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={foto} alt="" referrerPolicy="no-referrer" />
              ) : (
                <span className="ini">{ini}</span>
              )}
              <div>
                <b>{nombre}</b>
                <span>{rol === "ADMIN" ? "Equipo" : "Miembro"}</span>
              </div>
            </div>
            <hr />
            <a href={CLUB}>
              <svg viewBox="0 0 24 24">
                <path d="M3.5 11.2 12 4l8.5 7.2M5.8 9.6V20h12.4V9.6" />
              </svg>
              Volver al panel
            </a>
            <a href={CLUB + "/perfil"}>
              <svg viewBox="0 0 24 24">
                <circle cx="12" cy="8.3" r="3.6" />
                <path d="M4.9 19.8c0-3.7 3.2-5.9 7.1-5.9s7.1 2.2 7.1 5.9" />
              </svg>
              Mi perfil
            </a>
            <hr />
            <button type="button" className="fuera" data-salir>
              <svg viewBox="0 0 24 24">
                <path d="M15 17l5-5-5-5M20 12H9M11 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h5" />
              </svg>
              Cerrar sesión
            </button>
          </div>
        </div>
      </div>
      <Script src={CLUB + "/club-volver.js"} strategy="afterInteractive" />
      <Script src={CLUB + "/club-cuenta.js"} strategy="afterInteractive" />
    </header>
  );
}
