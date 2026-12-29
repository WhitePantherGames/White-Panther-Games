const PUZZLES = [
  {
    type: "MOVIE",
    answer: "Inception",
    clues: [
      "2010 • Sci-Fi / Thriller",
      "Theme: 💤🌀🏢⏳",
      "Quote: \"You mustn't be afraid to dream a little bigger, darling.\"",
      "Directed by Christopher Nolan • Starring Leonardo DiCaprio",
      "Starts with: I _ _ _ _ _ _ _ N"
    ]
  },
  {
    type: "SONG",
    answer: "Blinding Lights",
    clues: [
      "2019 • Synth-pop / R&B",
      "Vibe: 🌃🚗✨🕶️",
      "Lyric hint: \"I said, ooh, I'm blinded by the...\"",
      "Performed by The Weeknd",
      "Starts with: B _ _ _ _ _ _ _  L _ _ _ _ S"
    ]
  },
  {
    type: "MOVIE",
    answer: "Spider-Man: Into the Spider-Verse",
    clues: [
      "2018 • Animated / Superhero",
      "Theme: 🕷️🎨🌌👟",
      "Quote: \"Anyone can wear the mask.\"",
      "Features Miles Morales & Peter B. Parker",
      "Starts with: S _ _ _ _ _ - M _ N : I _ _ _ ..."
    ]
  },
  {
    type: "SONG",
    answer: "Bohemian Rhapsody",
    clues: [
      "1975 • Classic Rock",
      "Vibe: 👑🎹🎭⚡",
      "Lyric hint: \"Is this the real life? Is this just fantasy?\"",
      "Performed by Queen",
      "Starts with: B _ _ _ _ _ _ _  R _ _ _ _ _ _ Y"
    ]
  }
];

const EXTRA_TITLES = [
  "Interstellar", "The Dark Knight", "Avatar", "Titanic", "Shape of You",
  "Believer", "Levitating", "Avengers: Endgame", "Bad Guy", "Starboy"
];

const ALL_TITLES = [...new Set([...PUZZLES.map(p => p.answer), ...EXTRA_TITLES])].sort();
const LAUNCH_UTC = Date.UTC(2026, 0, 1);
const STORAGE_KEY = "wpg_daily_guess_v1";

function getTodayInfo() {
  const now = new Date();
  const todayUTC = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const dayIndex = Math.max(0, Math.floor((todayUTC - LAUNCH_UTC) / 86_400_000));
  const dayKey = now.toISOString().slice(0, 10);
  return { dayIndex, dayKey, puzzle: PUZZLES[dayIndex % PUZZLES.length] };
}

const { dayIndex, dayKey, puzzle } = getTodayInfo();
let state = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");

if (!state || state.dayKey !== dayKey) {
  const prevStreak = state?.won ? state.streak : 0;
  state = { dayKey, guesses: [], done: false, won: false, streak: prevStreak };
  save();
}

function save() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

const cluesBox = document.getElementById("clues-box");
const input = document.getElementById("guess-input");
const suggestions = document.getElementById("suggestions");
const historyEl = document.getElementById("history");
const endPanel = document.getElementById("end-panel");

function render() {
  document.getElementById("category-badge").textContent = puzzle.type;
  document.getElementById("day-number").textContent = `#${dayIndex + 1}`;
  document.getElementById("streak-count").textContent = state.streak;

  const unlocked = state.done ? 5 : Math.min(5, state.guesses.length + 1);
  cluesBox.innerHTML = puzzle.clues.map((text, i) =>
    i < unlocked
      ? `<div class="clue"><strong>Clue ${i + 1}:</strong> ${text}</div>`
      : `<div class="clue locked">Clue ${i + 1} (Locked)</div>`
  ).join("");

  historyEl.innerHTML = state.guesses.map(g => `<li>❌ ${g}</li>`).join("");

  if (state.done) {
    document.getElementById("controls").classList.add("hidden");
    endPanel.classList.remove("hidden");
    document.getElementById("result-title").textContent = state.won ? "🎉 You Got It!" : "Out of Tries!";
    document.getElementById("answer-reveal").textContent = `Answer: ${puzzle.answer}`;
    startCountdown();
  }
}

function submitGuess(rawValue) {
  if (state.done) return;
  const guess = rawValue.trim();
  if (!guess) return;

  suggestions.classList.add("hidden");
  input.value = "";

  if (guess.toLowerCase() === puzzle.answer.toLowerCase()) {
    state.done = true;
    state.won = true;
    state.streak += 1;
  } else {
    state.guesses.push(guess);
    if (state.guesses.length >= 5) {
      state.done = true;
      state.won = false;
      state.streak = 0;
    }
  }
  save();
  render();
}

input.addEventListener("input", () => {
  const q = input.value.trim().toLowerCase();
  if (!q) { suggestions.classList.add("hidden"); return; }
  const matches = ALL_TITLES.filter(t => t.toLowerCase().includes(q)).slice(0, 6);
  suggestions.innerHTML = matches.map(m => `<li>${m}</li>`).join("");
  suggestions.classList.toggle("hidden", matches.length === 0);
});

suggestions.addEventListener("click", (e) => {
  if (e.target.tagName === "LI") {
    input.value = e.target.textContent;
    suggestions.classList.add("hidden");
  }
});

document.getElementById("submit-btn").addEventListener("click", () => submitGuess(input.value));
document.getElementById("skip-btn").addEventListener("click", () => submitGuess("Skipped"));

document.getElementById("share-btn").addEventListener("click", () => {
  const boxes = state.guesses.map(() => "🟥").join("") + (state.won ? "🟩" : "");
  const score = state.won ? `${state.guesses.length + 1}/5` : "X/5";
  const text = `White Panther Games Daily #${dayIndex + 1} (${puzzle.type}) ${score}\n${boxes}\nhttps://whitepanthergames.com`;
  navigator.clipboard.writeText(text);
  document.getElementById("share-btn").textContent = "Copied! ✅";
});

function startCountdown() {
  setInterval(() => {
    const now = new Date();
    const next = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1);
    const diff = Math.max(0, next - now.getTime());
    const h = String(Math.floor(diff / 3_600_000)).padStart(2, "0");
    const m = String(Math.floor((diff % 3_600_000) / 60_000)).padStart(2, "0");
    const s = String(Math.floor((diff % 60_000) / 1000)).padStart(2, "0");
    document.getElementById("countdown").textContent = `${h}:${m}:${s}`;
  }, 1000);
}

render();
