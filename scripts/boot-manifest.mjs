#!/usr/bin/env node
/**
 * postbuild: public/boot-manifest.json — what the boot streams, in real bytes (DESIGN.md §7.4:
 * "the percentage is real bytes"). The stage runtime is a dynamic import whose chunk list
 * Turbopack writes literally into the importing chunk; this finds the chunk that carries
 * StageRuntime (by the marker literal it alone carries), reads that import's full chunk list
 * (StageRuntime + three/R3F) and records each file's decoded size — what fetch() streams — and
 * the same for every file under /data/ (the scenes' data, which the boot counts too).
 *
 *   npm run build   (runs this after next build)
 */
import { existsSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = new URL("..", import.meta.url).pathname;
const VERCEL_STATIC = join(ROOT, ".vercel/output/static");
const MARK = "retrograde:stage-runtime";

function findChunksDir() {
  for (const d of [join(ROOT, ".next/static/chunks"), join(VERCEL_STATIC, "_next/static/chunks")]) {
    if (existsSync(d)) return d;
  }
  const skip = new Set(["node_modules", "cache", "server", "types", "dev", "trace"]);
  const queue = [join(ROOT, ".next"), join(ROOT, ".vercel")].filter((d) => existsSync(d));
  while (queue.length) {
    const dir = queue.shift();
    let entries = [];
    try {
      entries = readdirSync(dir, { withFileTypes: true });
    } catch {
      continue;
    }
    for (const e of entries) {
      if (e.isDirectory() && !skip.has(e.name)) queue.push(join(dir, e.name));
      else if (e.isFile() && e.name.endsWith(".js")) {
        try {
          if (readFileSync(join(dir, e.name), "utf8").includes(MARK)) return dir;
        } catch {
          /* ignore unreadable */
        }
      }
    }
  }
  return null;
}

const CHUNKS = findChunksDir();
if (!CHUNKS) {
  const ls = (d) => {
    try {
      return readdirSync(d).join(", ");
    } catch {
      return "(missing)";
    }
  };
  console.error(`[boot-manifest] no chunks directory found. .next: [${ls(join(ROOT, ".next"))}] · .next/static: [${ls(join(ROOT, ".next/static"))}] · .vercel/output: [${ls(join(ROOT, ".vercel/output"))}]`);
  process.exit(1);
}
const OUT = join(ROOT, "public/boot-manifest.json");

const files = readdirSync(CHUNKS).filter((f) => f.endsWith(".js"));
const text = new Map(files.map((f) => [f, readFileSync(join(CHUNKS, f), "utf8")]));
const marked = files.filter((f) => text.get(f).includes(MARK));
if (marked.length !== 1) {
  console.error(`[boot-manifest] expected one chunk carrying "${MARK}", found ${marked.length}: ${marked.join(", ")}`);
  process.exit(1);
}
// e.v(t=>Promise.all(["static/chunks/a.js","static/chunks/b.js"].map(t=>e.l(t))).then(()=>t(123)))
// Match any array of .js chunk paths passed to .map( (handles static/chunks/, static/immutable/chunks/, etc.)
const LIST = /\[((?:"[^"]+\.js",?)+)\](?:\.map\(|,\s*)/g;
let set = null;
for (const src of text.values()) {
  for (const m of src.matchAll(LIST)) {
    const paths = [...m[1].matchAll(/"([^"]+\.js)"/g)].map((x) => x[1]);
    if (paths.some((p) => p.split("/").pop() === marked[0])) {
      set = paths;
      break;
    }
  }
  if (set) break;
}
if (!set) {
  const hits = [];
  for (const [file, src] of text) {
    const idx = src.indexOf(marked[0]);
    if (idx !== -1) hits.push(`${file}: ${src.slice(Math.max(0, idx - 60), idx + marked[0].length + 40)}`);
  }
  console.error(`[boot-manifest] no import lists ${marked[0]} — hits: ${hits.join(" | ") || "none"}`);
  process.exit(1);
}
const runtime = set.map((p) => {
  const file = p.split("/").pop();
  const url = p.startsWith("/") ? p : p.startsWith("_next/") ? `/${p}` : `/_next/${p}`;
  return { url, bytes: statSync(join(CHUNKS, file)).size };
});

// every file the scenes fetch from /data/ — static ones from public/, route handlers prerendered at
// build (force-static) from their .body — at its decoded size: what a reader counts. Next serves
// the JSON gzipped and chunked, with no Content-Length, so this is the only place its size is known.
const data = [];
const walk = (dir, url, keep) => {
  let entries = [];
  try {
    entries = readdirSync(dir, { withFileTypes: true });
  } catch {
    return;
  }
  for (const e of entries) {
    if (e.isDirectory()) walk(join(dir, e.name), `${url}/${e.name}`, keep);
    else if (keep(e.name)) data.push({ url: `${url}/${e.name.replace(/\.body$/, "")}`, bytes: statSync(join(dir, e.name)).size });
  }
};
walk(join(ROOT, "public/data"), "/data", () => true);
walk(join(ROOT, ".next/server/app/data"), "/data", (f) => f.endsWith(".body"));
data.sort((a, b) => a.url.localeCompare(b.url));

const manifestJson = `${JSON.stringify({ version: 2, runtime, data }, null, 2)}\n`;
writeFileSync(OUT, manifestJson);
if (existsSync(VERCEL_STATIC)) writeFileSync(join(VERCEL_STATIC, "boot-manifest.json"), manifestJson);

// Turbopack also copies a module worker's TypeScript source into static/media, under a module
// no chunk ever requires (the worker itself ships as a bundled chunk): source is never an asset
for (const MEDIA of [join(ROOT, ".next/static/media"), join(VERCEL_STATIC, "_next/static/media")]) {
  let strays = [];
  try {
    strays = readdirSync(MEDIA).filter((f) => /\.(ts|tsx|mts)$/.test(f));
  } catch {
    /* no media yet */
  }
  for (const f of strays) rmSync(join(MEDIA, f));
  if (strays.length) console.log(`boot-manifest: removed ${strays.length} stray source file${strays.length === 1 ? "" : "s"} from ${MEDIA} (${strays.join(", ")})`);
}
const total = runtime.reduce((n, c) => n + c.bytes, 0);
console.log(`boot-manifest: stage runtime = ${runtime.length} chunks, ${(total / 1e6).toFixed(2)} MB decoded · data = ${data.map((d) => `${d.url} ${d.bytes} B`).join(", ")} → public/boot-manifest.json`);
