/* Link previews for clean URLs.
   GitHub Pages has no routing: a direct hit on /writings/foo is a 404, and a
   404 body carries no preview, which is why links pasted into Instagram or
   Messages come up blank. This writes a real page at each shareable URL —
   served 200, carrying that page's own Open Graph tags — which then hands the
   visitor to the app exactly the way 404.html does.
   Run after changing FILM_PROJECTS or WRITINGS:  node scripts/share-pages.mjs  */
import { readFileSync, writeFileSync, mkdirSync, rmSync, existsSync } from "node:fs";

const SITE = "https://haolang-li.com";
const CARD = SITE + "/assets/share/card.jpg";
const app = readFileSync("assets/app.js", "utf8");

const slugWith = (s, re) => s.toLowerCase().trim().replace(/&/g, "and").replace(re, "-").replace(/^-+|-+$/g, "");
const slugify = (s) => slugWith(s, /[^a-z0-9]+/g) || slugWith(s, /[^\p{L}\p{N}]+/gu);
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const clip = (s, n = 180) => { const t = String(s).replace(/\s+/g, " ").trim(); return t.length > n ? t.slice(0, n - 1).trimEnd() + "…" : t; };

// pull one call's object literal out of the source, by its opening line
function blocks(kind) {
  const out = [];
  const re = new RegExp(`\\n  ${kind}\\("((?:[^"\\\\]|\\\\.)*)", (?:"([^"]*)"|null), \\{`, "g");
  let m;
  while ((m = re.exec(app))) {
    const start = m.index + m[0].length;
    let depth = 1, i = start;
    while (depth > 0 && i < app.length) { const c = app[i++]; if (c === "{") depth++; else if (c === "}") depth--; }
    out.push({ title: m[1], at: m[2] || "", body: app.slice(start, i) });
  }
  return out;
}
const field = (body, name) => (body.match(new RegExp(`\\b${name}: "((?:[^"\\\\]|\\\\.)*)"`)) || [])[1] || "";
const firstStill = (body) => (body.match(/stills: \[\s*"([^"]+)"/) || [])[1] || "";

const pages = [
  { path: "/films/film-projects", title: "Film Projects — Haolang Li", desc: "Films directed and shot by Haolang Li." },
  { path: "/films/generative-projects", title: "Generative Projects — Haolang Li", desc: "AI-made films and test footage, with the prompts behind them." },
  { path: "/films/equipment", title: "Equipment — Haolang Li", desc: "Camera, lens, support and battery packages available for rental." },
  { path: "/films/reviews", title: "Reviews — Haolang Li", desc: "Haolang Li — filmmaker and AI video creator." },
  { path: "/work-experience", title: "Work Experience — Haolang Li", desc: "Where Haolang Li has worked." },
  { path: "/writings", title: "Writings — Haolang Li", desc: "Fiction, essays and research by Haolang Li." },
  { path: "/photography", title: "Photography — Haolang Li", desc: "Photographs by Haolang Li." },
  { path: "/photography/dazzcam", title: "Dazzcam — Haolang Li", desc: "Shot on iPhone, film emulation FXN/FXN2." },
];

for (const f of blocks("film")) {
  const img = firstStill(f.body) || field(f.body, "poster");   // landscape reads better in a link card
  const meta = [field(f.body, "type"), field(f.body, "meta")].filter(Boolean).join(" · ");
  pages.push({
    path: `/films/film-projects/${slugify(f.title)}`,
    title: `${f.title} — Haolang Li`,
    desc: clip(field(f.body, "description") || meta || "A film by Haolang Li."),
    image: img ? `${SITE}/${img}` : CARD,
  });
}
for (const e of blocks("essay")) {
  const locked = /\blocked: \{/.test(e.body);
  pages.push({
    path: `/writings/${slugify(e.title)}`,
    title: `${e.title} — Haolang Li`,
    desc: clip(field(e.body, "dek") || (locked ? "Password protected." : "Writing by Haolang Li.")),
  });
}

// paths that are real pages of their own, not app routes
const SKIP = new Set(["/jfk-jfk", "/generative/TsukishiroTakeout"]);
let written = 0;
for (const p of pages) {
  if (SKIP.has(p.path)) continue;
  const dir = "." + p.path;
  if (existsSync(dir + "/index.html") && !readFileSync(dir + "/index.html", "utf8").includes("share-pages")) continue; // never clobber a hand-made page
  mkdirSync(dir, { recursive: true });
  const url = SITE + p.path;
  writeFileSync(dir + "/index.html", `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${esc(p.title)}</title>
<meta name="description" content="${esc(p.desc)}">
<link rel="canonical" href="${url}">
<meta property="og:site_name" content="Haolang Li">
<meta property="og:type" content="article">
<meta property="og:title" content="${esc(p.title)}">
<meta property="og:description" content="${esc(p.desc)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${esc(p.image || CARD)}">${p.image ? "" : `
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">`}
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(p.title)}">
<meta name="twitter:description" content="${esc(p.desc)}">
<meta name="twitter:image" content="${esc(p.image || CARD)}">
<link rel="icon" type="image/png" href="/assets/logo.png">
<!-- written by scripts/share-pages.mjs — hands the visitor to the app, the way 404.html does -->
<script>
  try { sessionStorage.setItem("hl-redirect-path", location.pathname + location.search + location.hash); } catch (e) {}
  location.replace("/");
</script>
</head>
<body><p><a href="/">Haolang Li</a></p></body>
</html>
`);
  written++;
}
console.log("share pages written:", written);
