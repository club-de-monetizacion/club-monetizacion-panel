"use client";

import { useState, useTransition } from "react";
import { Loader2, Stethoscope } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { probarLectura } from "@/app/actions/desafios";

/** Moderación: pega el enlace de una página y ve qué contesta la red al servidor. */
export function ProbarLectura() {
  const [url, setUrl] = useState("");
  const [resultado, setResultado] = useState<Awaited<ReturnType<typeof probarLectura>> | null>(null);
  const [pendiente, empezar] = useTransition();
  return (
    <section className="glass-panel rounded-2xl p-4">
      <h2 className="flex items-center gap-2 text-lg font-semibold">
        <Stethoscope className="h-5 w-5 text-[var(--oro)]" /> Probar la lectura de una página
      </h2>
      <p className="mb-3 text-xs text-[var(--ink-3)]">Lo que contesta cada red al servidor, para saber por qué no se lee una página. No guarda nada.</p>
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          empezar(async () => setResultado(await probarLectura(url)));
        }}
      >
        <Input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://instagram.com/usuario" className="flex-1" />
        <Button type="submit" disabled={pendiente || !url.trim()}>
          {pendiente && <Loader2 className="h-4 w-4 animate-spin" />} Probar
        </Button>
      </form>
      {resultado && "error" in resultado && <p className="mt-2 text-sm text-red-400">{resultado.error}</p>}
      {resultado && "success" in resultado && (
        <div className="mt-3 space-y-2 text-xs" data-diagnostico>
          <p className="font-semibold">{resultado.lectura}</p>
          {resultado.pasos.map((p) => (
            <div key={p.fuente} className="rounded-lg bg-black/30 p-2 font-mono break-all">
              <p>{p.fuente}</p>
              <p>
                estado {String(p.estado)} · {p.bytes} bytes{p.redirigeA ? ` · redirige a ${p.redirigeA}` : ""}
              </p>
              <p>{Object.entries(p.marcas).map(([k, v]) => `${v ? "✓" : "✗"} ${k}`).join("  ")}</p>
              <p className="text-[var(--ink-3)]">{p.inicio}</p>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
