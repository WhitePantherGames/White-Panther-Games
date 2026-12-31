import fs from "node:fs";
import path from "node:path";

const API_KEY = process.env.GEMINI_API_KEY;
const FULL_XMLNS = `xmlns="${["http://", "www.w3.org", "/2000/svg"].join("")}"`;
const SFX_TAG = `<script src="../../js/sfx.js"></script>`;

const FALLBACK_SVG = `<svg ${FULL_XMLNS} viewBox="0 0 256 256">
  <rect width="256" height="256" rx="44" fill="#090d16"/>
  <rect x="28" y="28" width="200" height="200" rx="34" fill="#1e293b" stroke="#38bdf8" stroke-width="6"/>
  <circle cx="96" cy="128" r="24" fill="#22c55e"/>
  <circle cx="164" cy="108" r="14" fill="#facc15"/>
  <circle cx="164" cy="148" r="14" fill="#f43f5e"/>
</svg>`;

const gamesJs = fs.readFileSync("js/games.js", "utf8");
const entries = [...gamesJs.matchAll(/id:\s*"([^"]+)"[\s\S]*?title:\s*"([^"]+)"[\s\S]*?category:\s*"([^"]+)"/g)];

let repairedIcons = 0;
let injectedSfx = 0;

function ensureSfxInHtml(htmlPath) {
  if (!fs.existsSync(htmlPath)) return false;
  let html = fs.readFileSync(htmlPath, "utf8");
  if (html.includes("js/sfx.js")) return false;

  if (/<script\s+src=["']\.\/game\.js["']/i.test(html)) {
    html = html.replace(/<script\s+src=["']\.\/game\.js["']/i, `${SFX_TAG}\n  $&`);
  } else if (/<\/body>/i.test(html)) {
    html = html.replace(/<\/body>/i, `  ${SFX_TAG}\n</body>`);
  } else {
    html += `\n${SFX_TAG}\n`;
  }
  fs.writeFileSync(htmlPath, html, "utf8");
  return true;
}

for (const [, id, title, category] of entries) {
  const dir = path.join("games", id);
  if (!fs.existsSync(dir)) continue;

  // 1. Repair favicon.svg if present
  const svgPath = path.join(dir, "favicon.svg");
  if (fs.existsSync(svgPath)) {
    let svg = fs.readFileSync(svgPath, "utf8").trim();
    if (!svg.startsWith("<svg") || !svg.endsWith("</svg>")) {
      svg = FALLBACK_SVG;
    } else if (/xmlns=/i.test(svg)) {
      svg = svg.replace(/xmlns=["'][^"']*["']/i, FULL_XMLNS);
    } else {
      svg = svg.replace("<svg", `<svg ${FULL_XMLNS}`);
    }
    fs.writeFileSync(svgPath, svg, "utf8");
    repairedIcons++;
  }

  // 2. Check if style.css or game.js is missing/broken
  const cssPath = path.join(dir, "style.css");
  const jsPath = path.join(dir, "game.js");
  const htmlPath = path.join(dir, "index.html");

  if (fs.existsSync(htmlPath) && fs.existsSync(cssPath) && fs.existsSync(jsPath)) {
    const css = fs.readFileSync(cssPath, "utf8");
    const js = fs.readFileSync(jsPath, "utf8");

    let jsValid = true;
    try {
      new Function(js);
    } catch {
      jsValid = false;
    }

    if ((css.length < 150 || js.length < 300 || !jsValid) && API_KEY) {
      console.log(`Regenerating broken game files for: ${title} (${id})...`);
      const prompt = `Rebuild a complete, bug-free HTML5 browser game for "${title}" (Category: ${category}) for White Panther Games.
Return ONLY valid JSON:
{
  "indexHtml": "Valid index.html linking ./style.css, ../../js/sfx.js, and ./game.js with <a href=\\"../../index.html\\">← White Panther Games</a>, score/best HUD, start/game-over overlay, and mobile touch controls",
  "styleCss": "Complete dark-mode CSS (#0f172a background, #1e293b card, #38bdf8 and #22c55e neon accents, responsive layout)",
  "gameJs": "Complete valid vanilla JS 60fps Canvas/DOM game with localStorage high score and keyboard + mobile touch controls (no external CDNs)"
}`;

      const url = [
        "https://",
        "generativelanguage",
        ".googleapis.com",
        "/v1beta/models/gemini-3.5-flash-lite:generateContent"
      ].join("");

      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": API_KEY },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { responseMimeType: "application/json", temperature: 0.6 }
        })
      });

      if (res.ok) {
        const data = await res.json();
        const fixed = JSON.parse(data.candidates?.[0]?.content?.parts?.[0]?.text || "{}");
        if (fixed.indexHtml && fixed.styleCss && fixed.gameJs) {
          fs.writeFileSync(htmlPath, fixed.indexHtml, "utf8");
          fs.writeFileSync(cssPath, fixed.styleCss, "utf8");
          fs.writeFileSync(jsPath, fixed.gameJs, "utf8");
          console.log(`Successfully rebuilt: ${title}`);
        }
      }
      await new Promise(r => setTimeout(r, 3000));
    }
  }

  // 3. Auto-inject ../../js/sfx.js into index.html
  if (ensureSfxInHtml(htmlPath)) {
    injectedSfx++;
  }
}

console.log(`Checked ${entries.length} games, repaired ${repairedIcons} SVG icons, and injected sfx.js into ${injectedSfx} games.`);
