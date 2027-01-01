import fs from "node:fs";

const DOMAIN = ["https://", "whitepanthergames", ".com"].join("");
const XMLNS = ["http://", "www.sitemaps.org", "/schemas/sitemap/0.9"].join("");

const gamesJs = fs.readFileSync("js/games.js", "utf8");
const ids = [...gamesJs.matchAll(/id:\s*"([^"]+)"/g)].map(m => m[1]);

const urls = [
  { path: "/", priority: "1.0" },
  { path: "/about.html", priority: "0.6" },
  { path: "/contact.html", priority: "0.6" },
  { path: "/privacy.html", priority: "0.5" },
  { path: "/terms.html", priority: "0.5" },
  ...ids.map((id, i) => ({
    path: `/play.html?game=${encodeURIComponent(id)}`,
    priority: i < 8 ? "0.8" : "0.7"
  }))
];

const xml = [
  `<?xml version="1.0" encoding="UTF-8"?>`,
  `<urlset xmlns="${XMLNS}">`,
  ...urls.map(u => `  <url><loc>${DOMAIN}${u.path}</loc><priority>${u.priority}</priority></url>`),
  `</urlset>`,
  ``
].join("\n");

fs.writeFileSync("sitemap.xml", xml, "utf8");
console.log(`Generated sitemap.xml with ${urls.length} URLs (${ids.length} games).`);
