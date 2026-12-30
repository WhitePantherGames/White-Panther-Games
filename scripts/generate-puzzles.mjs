import fs from "node:fs";

const API_KEY = process.env.GEMINI_API_KEY;
if (!API_KEY) throw new Error("Missing GEMINI_API_KEY");

let usedAnswers = [];
try {
  const existing = fs.readFileSync("games/daily-guess/puzzles.js", "utf8");
  usedAnswers = [...existing.matchAll(/"answer":\s*"([^"]+)"/g)].map(m => m[1]);
} catch {}

const REGIONS = [
  "HOLLYWOOD (English / US & UK cinema and music)",
  "BOLLYWOOD (Hindi cinema and music)",
  "TOLLYWOOD (Telugu cinema and music)",
  "KOLLYWOOD (Tamil cinema and music)",
  "SANDALWOOD (Kannada cinema and music)",
  "MOLLYWOOD (Malayalam cinema and music)",
  "POLLYWOOD (Punjabi cinema and music)",
  "NOLLYWOOD (Nigerian cinema and Afrobeats music)",
  "GLOBAL (Korean, Japanese, European, or Latin hits)"
];

const prompt = `Generate 90 brand-new trivia puzzles for a daily movie and song guessing game.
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
        "One-sentence plot premise or song theme summary written in original words (do not use direct movie quotes or song lyrics)",
        "Director, Lead Cast, or Artist hint",
        "Starts with: masked title hint"
      ]
    }
  ],
  "extraTitles": ["30 well-known decoy movie and song titles across all regions for autocomplete"]
}

Rules:
- Include EXACTLY 5 items with type: "MOVIE" AND 5 items with type: "SONG" for EACH of these 9 region codes (use only the uppercase region code in the JSON "region" field):
  ${REGIONS.join("\n  ")}
- Total items in "puzzles" must be 90 (9 regions x 2 types x 5 puzzles).
- Do NOT use any of these recently used answers: ${usedAnswers.slice(-90).join(", ") || "None"}.
- Keep titles accurate, culturally authentic to each industry, and globally/regionally recognizable.`;

const url = [
  "https://",
  "generativelanguage",
  ".googleapis.com",
  "/v1beta/models/gemini-3.5-flash-lite:generateContent"
].join("");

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

if (!Array.isArray(parsed.puzzles) || parsed.puzzles.length < 80) {
  throw new Error(`Expected ~90 puzzles, received ${parsed.puzzles?.length || 0}`);
}

const output = `// Auto-generated on ${new Date().toISOString()}\nconst PUZZLES = ${JSON.stringify(parsed.puzzles, null, 2)};\n\nconst EXTRA_TITLES = ${JSON.stringify(parsed.extraTitles || [], null, 2)};\n`;

fs.writeFileSync("games/daily-guess/puzzles.js", output, "utf8");
console.log(`Updated games/daily-guess/puzzles.js with ${parsed.puzzles.length} puzzles.`);
