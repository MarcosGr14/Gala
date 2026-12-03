import { defineConfig } from "vite";

export default defineConfig(({ mode }) => ({
  base: !["cloud", "unified"].includes(mode) && process.env.GITHUB_ACTIONS === "true" ? "/Gala/" : "/",
  plugins: process.env.GITHUB_ACTIONS === "true" && mode === "production" ? [{
    name: "canonical-gala-address",
    transformIndexHtml: () => [{
      tag: "script",
      children: 'if (location.hostname === "marcosgr14.github.io") location.replace("https://gala.marcos-gaitan.workers.dev/" + location.search + location.hash);',
      injectTo: "head-prepend",
    }],
  }] : [],
  server: {
    port: 5173, // El puerto por defecto
  },
  build: {
    target: "esnext", // Para usar Vanilla JS moderno sin problemas
  },
}));
