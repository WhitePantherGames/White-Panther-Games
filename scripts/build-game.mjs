import fs from "node:fs";
import path from "node:path";

const API_KEY = process.env.GEMINI_API_KEY;
const RAW_IDEAS = (process.env.GAME_IDEA || "").trim();
const SELECTED_CATEGORY = (process.env.GAME_CATEGORY || "Auto").trim();

if (!API_KEY) throw new Error("Missing GEMINI_API_KEY");
if (!RAW_IDEAS) throw new Error("Missing GAME_IDEA input");

const ideas = RAW_IDEAS.split(",").map(s => s.trim()).filter(Boolean);
const VALID_CATEGORIES = ["Arcade", "Action", "Puzzle", "Car", "2 Player"];
const MODELS = ["gemini-3.5-flash-lite", "gemini-2.5-flash-lite", "gemini-2.5-flash"];

async function generateOneGame(idea) {
  const prompt = `Build a complete, self-contained, single-page HTML5 browser game for "${idea}" for White Panther Games.

Return ONLY valid JSON matching this exact schema:
{
  "id": "kebab-case-folder-name",
  "title": "Clean Game Title",
  "category": "Choose the single best match from: Arcade, Action, Puzzle, Car, 2 Player",
  "description": "One-sentence description of gameplay and controls",
  "indexHtml": "Complete valid index.html linking ./style.css and ./game.js, including a back link <a href=\\"../../index.html\\">← White Panther Games</a>, a sound mute toggle button <button id=\\"mute-btn\\">🔊</button>, score/best HUD, start/game-over overlay, and mobile touch controls",
  "styleCss": "Complete dark-mode CSS (#0f172a background, #1e293b card, #38bdf8 / #22c55e neon accents, responsive mobile-first layout)",
  "gameJs": "Complete bug-free vanilla JavaScript game logic with Web Audio API (AudioContext) synthesized retro sound effects (shoot, jump, score, hit, gameOver) unlocked on first click/keydown, a working mute toggle, localStorage high score, keyboard + mobile touch controls, and smooth 60fps gameplay (no external CDN dependencies or audio files)",
  "faviconSvg": "Complete valid SVG string with xmlns=\\"http://w3.org\\" and viewBox=\\"0 0 256 256\\" depicting a vibrant minimalist icon for this game"
}

Rules:
- Zero external libraries, audio files, or image URLs—draw everything with HTML5 Canvas/DOM and synthesize all sound effects using window.AudioContext oscillators.
- Ensure every variable is declared before use and all controls work on both Chromebook keyboards and mobile touchscreens.`;

  const requestBody = JSON.stringify({
    contents: [{ parts: [{ text: prompt }] }],
    generationConfig: { responseMimeType: "application/json", temperature: 0.7 }
  });

  for (let attempt = 1; attempt <= 6; attempt++) {
    const model = MODELS[Math.min(Math.floor((attempt - 1) / 2), MODELS.length - 1)];
    const url = [
      "https://",
      "generativelanguage",
      ".googleapis.com",
      `/v1beta/models/${model}:generateContent`
    ].join("");

    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": API_KEY
      },
      body: requestBody
    });

    if (res.ok) {
      const data = await res.json();
      return JSON.parse(data.candidates?.[0]?.content?.parts?.[0]?.text);
    }

    if ((res.status === 503 || res.status === 429 || res.status === 404) && attempt < 6) {
      const waitSec = attempt * 10;
      console.log(`[${idea}] Model ${model} busy (${res.status}), retrying in ${waitSec}s...`);
      await new Promise(r => setTimeout(r, waitSec * 1000));
      continue;
    }

    throw new Error(`Gemini API failed for "${idea}": ${res.status} ${await res.text()}`);
  }
}

for (const idea of ideas) {
  console.log(`Generating: ${idea}...`);
  const game = await generateOneGame(idea);
  const safeId = game.id.toLowerCase().replace(/[^a-z0-9-]/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "");
  const finalCategory =
    SELECTED_CATEGORY !== "Auto"
      ? SELECTED_CATEGORY
      : VALID_CATEGORIES.includes(game.category)
        ? game.category
        : "Arcade";

  const gameDir = path.join("games", safeId);
  if (!game.styleCss || game.styleCss.length < 150 || !game.gameJs || game.gameJs.length < 300) {
  throw new Error(`Incomplete code generated for "${idea}"`);
}
game.faviconSvg = (game.faviconSvg || "").replace(/xmlns=["'][^"']*["']/i, 'xmlns="http://www.w3.org/2000/svg"');

  fs.mkdirSync(gameDir, { recursive: true });
  let finalHtml = game.indexHtml || "";
  if (!finalHtml.includes("js/sfx.js")) {
    finalHtml = finalHtml.replace(/<\/body>/i, '  <script src="../../js/sfx.js"></script>\n</body>');
  }
  fs.writeFileSync(path.join(gameDir, "index.html"), finalHtml, "utf8");

  fs.writeFileSync(path.join(gameDir, "index.html"), game.indexHtml, "utf8");
  fs.writeFileSync(path.join(gameDir, "style.css"), game.styleCss, "utf8");
  fs.writeFileSync(path.join(gameDir, "game.js"), game.gameJs, "utf8");
  fs.writeFileSync(path.join(gameDir, "favicon.svg"), game.faviconSvg, "utf8");

  let gamesFile = fs.readFileSync("js/games.js", "utf8");
  if (!gamesFile.includes(`id: "${safeId}"`)) {
    const newEntry = `  ,{
    id: "${safeId}",
    title: ${JSON.stringify(game.title)},
    category: ${JSON.stringify(finalCategory)},
    featured: true,
    thumbnail: "games/${safeId}/favicon.svg",
    url: "games/${safeId}/index.html",
    description: ${JSON.stringify(game.description)}
  }\n];`;
    gamesFile = gamesFile.replace(/\n\];\s*$/, `\n${newEntry}\n`);
    fs.writeFileSync("js/games.js", gamesFile, "utf8");
  }

  console.log(`Built and registered: ${game.title} [${finalCategory}] (${safeId})`);
  if (ideas.length > 1) await new Promise(r => setTimeout(r, 4000));
}
