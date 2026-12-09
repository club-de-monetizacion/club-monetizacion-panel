import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    serverActions: {
      // Raised from the 1MB default so a few attachment uploads (screenshots,
      // documents) on a task can go through in one request.
      bodySizeLimit: "15mb",
      // Desafíos se abre en clubdemonetizacion.com/desafios (la web del Club le pasa
      // esas rutas a esta app): sus acciones llegan con el origen del Club.
      allowedOrigins: ["clubdemonetizacion.com", "www.clubdemonetizacion.com"],
    },
  },
};

export default nextConfig;
