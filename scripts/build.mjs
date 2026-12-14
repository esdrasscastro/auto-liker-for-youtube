/**
 * Empacota a extensão para as lojas.
 * - Recompila o CSS do Tailwind.
 * - Monta build/chrome e build/firefox com o manifest correto de cada loja.
 * - Gera os .zip em dist-zips/ prontos para upload.
 *
 * Uso: npm install && npm run package
 */
import { readFileSync, writeFileSync, mkdirSync, rmSync, cpSync, createWriteStream } from "node:fs";
import { execSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import path from "node:path";
import archiver from "archiver";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const p = (...a) => path.join(root, ...a);

// 1) CSS de produção
console.log("• Compilando CSS…");
execSync("npx tailwindcss -i ./src/popup/input.css -o ./dist/output.css --minify", {
  cwd: root, stdio: "inherit",
});

const manifest = JSON.parse(readFileSync(p("manifest.json"), "utf8"));
const version = manifest.version;

// Apenas o necessário em runtime (sem node_modules, dev files, etc.)
const RUNTIME = [
  "icons",
  "_locales",
  "dist/output.css",
  "src/i18n.js",
  "src/config.js",
  "src/content.js",
  "src/background.js",
  "src/popup/popup.html",
  "src/popup/popup.js",
];

// Manifest por loja
const targets = {
  // Chrome/Edge ignoram browser_specific_settings; removemos para evitar avisos.
  chrome: (m) => { const c = structuredClone(m); delete c.browser_specific_settings; return c; },
  // Firefox usa o bloco gecko (id + versão mínima) e background.scripts no MV3.
  firefox: (m) => {
    const c = structuredClone(m);
    c.background = { scripts: ["src/config.js", "src/background.js"] };
    return c;
  },
};

function zipDir(srcDir, outFile) {
  return new Promise((resolve, reject) => {
    mkdirSync(path.dirname(outFile), { recursive: true });
    const out = createWriteStream(outFile);
    const archive = archiver("zip", { zlib: { level: 9 } });
    out.on("close", () => resolve(archive.pointer()));
    archive.on("error", reject);
    archive.pipe(out);
    archive.directory(srcDir, false);
    archive.finalize();
  });
}

for (const [name, xform] of Object.entries(targets)) {
  const outDir = p("build", name);
  rmSync(outDir, { recursive: true, force: true });
  mkdirSync(outDir, { recursive: true });

  for (const f of RUNTIME) {
    const dst = path.join(outDir, f);
    mkdirSync(path.dirname(dst), { recursive: true });
    cpSync(p(f), dst, { recursive: true });
  }
  writeFileSync(path.join(outDir, "manifest.json"), JSON.stringify(xform(manifest), null, 2) + "\n");

  const zipPath = p("dist-zips", `auto-like-youtube-${name}-v${version}.zip`);
  const bytes = await zipDir(outDir, zipPath);
  console.log(`✓ ${name}: ${path.relative(root, zipPath)} (${(bytes / 1024).toFixed(1)} KB)`);
}
console.log("Pronto. Faça upload dos .zip em dist-zips/.");
