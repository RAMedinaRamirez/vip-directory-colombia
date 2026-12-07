// Empaqueta el prototipo como página estática de un solo archivo HTML con rutas por #,
// para publicarlo como artifact privado de Claude. Uso: npm run preview:build
import { build } from "esbuild";
import { execFileSync } from "node:child_process";
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const aqui = dirname(fileURLToPath(import.meta.url));
const raiz = resolve(aqui, "..");
const salida = resolve(aqui, "dist");
rmSync(salida, { recursive: true, force: true });
mkdirSync(salida, { recursive: true });

const r = await build({
  entryPoints: [resolve(aqui, "main.tsx")],
  bundle: true,
  minify: true,
  write: false,
  format: "iife",
  jsx: "automatic",
  target: "es2020",
  define: { "process.env.NODE_ENV": '"production"' },
  alias: {
    "@": resolve(raiz, "src"),
    "next/link": resolve(aqui, "shims/link.tsx"),
    "next/navigation": resolve(aqui, "shims/navigation.ts"),
  },
  loader: { ".tsx": "tsx", ".ts": "ts" },
  logLevel: "warning",
});
// Las rutas absolutas /marca/... pasan a relativas: el artifact sirve sus propios archivos por ruta relativa.
const js = r.outputFiles[0].text.replaceAll('"/marca/', '"marca/');

execFileSync(resolve(raiz, "node_modules/.bin/tailwindcss"), ["-i", resolve(aqui, "estilos.css"), "-o", resolve(salida, "estilos.css"), "--minify"], { stdio: "inherit", cwd: raiz });
const css = readFileSync(resolve(salida, "estilos.css"), "utf8");
rmSync(resolve(salida, "estilos.css"));

const html = `<!DOCTYPE html>
<html lang="es-CO">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>VIP Directory Colombia</title>
<link rel="icon" href="marca/favicon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Bodoni+Moda:ital,opsz,wght@0,6..96,400..900;1,6..96,400..900&family=Jost:wght@300..700&family=Manrope:wght@300..700&display=swap">
<style>${css}</style>
</head>
<body class="antialiased">
<div id="app"><p style="padding:48px 20px;color:#A9A9AE;font-family:system-ui">Cargando VIP Directory Colombia…</p></div>
<script src="app.js"></script>
</body>
</html>`;
writeFileSync(resolve(salida, "index.html"), html);
writeFileSync(resolve(salida, "app.js"), js);
cpSync(resolve(raiz, "public/marca"), resolve(salida, "marca"), { recursive: true });
console.log("Vista previa lista en", salida);
