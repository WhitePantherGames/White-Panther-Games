import fs from "node:fs";

const API_KEY = process.env.GEMINI_API_KEY;
if (!API_KEY) throw new Error("Missing GEMINI_API_KEY");

// Read existing answers so the AI avoids repeating recent movies/songs
let usedAnswers = [];
try {
  const existing = fs.readFileSync("games/daily-guess/puzzles.js", "utf8");
  usedAnswers = [...existing.matchAll(/"answer":\s*"([^"]+)"/g)].map(m => m[1]);
} catch {}

const prompt = `Generate 30 brand-new trivia puzzles for a daily movie and song guessing game.
Return ONLY valid JSON matching this exact schema:
{
  "puzzles": [
    {
      "type": "MOVIE",
      "region": "HOLLYWOOD",
      "answer": "Exact Official Title",
      "clues": [
        "Year • Genre",
        "Theme or Vibe: 4 relevant emojis",
        "Quote or Lyric hint: short recognizable line (use single quotes inside, never double quotes)",
        "Director, Lead Cast, or Artist hint",
        "Starts with: masked title hint"
      ]
    }
  ],
  "extraTitles": ["25 well-known decoy movie and song titles for autocomplete"]
}

Rules:
- Include EXACTLY 5 items for each of these 6 combinations:
  1. type: "MOVIE", region: "HOLLYWOOD"
  2. type: "MOVIE", region: "BOLLYWOOD"
  3. type: "MOVIE", region: "GLOBAL" (Korean, Japanese, Telugu/Tamil, European, or Latin hits)
  4. type: "SONG", region: "HOLLYWOOD"
  5. type: "SONG", region: "BOLLYWOOD"
  6. type: "SONG", region: "GLOBAL" (K-Pop, Latin, Afrobeats, Pakistani, or South Indian hits)
- Do NOT use any of these recently used answers: ${usedAnswers.join(", ") || "None"}.
- Keep titles accurate and globally recognizable.`;

const url = ["https://", "generativelanguage", ".googleapis.com", "/v1beta/models/gemini-3.5-flash-lite:generateContent"].join("");

const res = await fetch(url, {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
    "x-goog-api-key": API_KEY
  },
  body: JSON.stringify({
    contents: [{ parts: [{ text: prompt }] }],
    generationConfig: { responseMimeType: "application/json", temperature: 0.9 }
  })
});

if (!res.ok) {
  throw new Error(`Gemini API failed: ${res.status} ${await res.text()}`);
}

const data = await res.json();
const rawJson = data.candidates?.[0]?.content?.parts?.[0]?.text;
const parsed = JSON.parse(rawJson);

if (!Array.isArray(parsed.puzzles) || parsed.puzzles.length < 30) {
  throw new Error("Invalid puzzle payload returned by Gemini");
}

const output = `// Auto-generated on ${new Date().toISOString()}\nconst PUZZLES = ${JSON.stringify(parsed.puzzles, null, 2)};\n\nconst EXTRA_TITLES = ${JSON.stringify(parsed.extraTitles || [], null, 2)};\n`;

fs.writeFileSync("games/daily-guess/puzzles.js", output, "utf8");
console.log(`Updated games/daily-guess/puzzles.js with ${parsed.puzzles.length} puzzles.`);

