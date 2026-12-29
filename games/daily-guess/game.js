const PUZZLES = [
  {
    type: "MOVIE",
    answer: "Inception",
    clues: [
      "2010 • Sci-Fi / Action",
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
    answer: "The Dark Knight",
    clues: [
      "2008 • Superhero / Crime",
      "Theme: 🦇🃏🏙️🔥",
      "Quote: \"Why so serious?\"",
      "Starring Christian Bale & Heath Ledger",
      "Starts with: T _ E  D _ _ K  K _ _ _ _ T"
    ]
  },
  {
    type: "SONG",
    answer: "Shape of You",
    clues: [
      "2017 • Pop / Dancehall",
      "Vibe: 💃🕺🍻❤️",
      "Lyric hint: \"The club isn't the best place to find a lover...\"",
      "Performed by Ed Sheeran",
      "Starts with: S _ _ _ E  O F  Y _ U"
    ]
  },
  {
    type: "MOVIE",
    answer: "Interstellar",
    clues: [
      "2014 • Sci-Fi / Adventure",
      "Theme: 🚀🕳️🌽⌚",
      "Quote: \"Love is the one thing we're capable of perceiving that transcends time and space.\"",
      "Starring Matthew McConaughey & Anne Hathaway",
      "Starts with: I _ _ _ _ _ _ _ _ _ _ R"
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
  },
  {
    type: "MOVIE",
    answer: "Titanic",
    clues: [
      "1997 • Romance / Drama",
      "Theme: 🚢🧊💎🎻",
      "Quote: \"I'm the king of the world!\"",
      "Starring Leonardo DiCaprio & Kate Winslet",
      "Starts with: T _ _ _ _ _ C"
    ]
  },
  {
    type: "SONG",
    answer: "Believer",
    clues: [
      "2017 • Pop Rock",
      "Vibe: 🥁🔥💪⚡",
      "Lyric hint: \"First things first, I'ma say all the words inside my head...\"",
      "Performed by Imagine Dragons",
      "Starts with: B _ _ _ _ _ _ R"
    ]
  },
  {
    type: "MOVIE",
    answer: "Avengers: Endgame",
    clues: [
      "2019 • Superhero / Sci-Fi",
      "Theme: 🛡️🔨🧤⏳",
      "Quote: \"I love you 3000.\"",
      "Directed by Anthony & Joe Russo • Marvel Studios",
      "Starts with: A _ _ _ _ _ _ S : E _ _ _ _ _ E"
    ]
  },
  {
    type: "SONG",
    answer: "Levitating",
    clues: [
      "2020 • Disco-Pop",
      "Vibe: 🪩🚀✨🌙",
      "Lyric hint: \"If you wanna run away with me, I know a galaxy...\"",
      "Performed by Dua Lipa",
      "Starts with: L _ _ _ _ _ _ _ _ G"
    ]
  },
  {
    type: "MOVIE",
    answer: "Jurassic Park",
    clues: [
      "1993 • Sci-Fi / Adventure",
      "Theme: 🦖🌴🚙🧬",
      "Quote: \"Life, uh, finds a way.\"",
      "Directed by Steven Spielberg",
      "Starts with: J _ _ _ _ _ _ C  P _ _ K"
    ]
  },
  {
    type: "SONG",
    answer: "Despacito",
    clues: [
      "2017 • Reggaeton / Latin Pop",
      "Vibe: 🏖️🎸💃☀️",
      "Lyric hint: \"Sí, sabes que ya llevo un rato mirándote...\"",
      "Performed by Luis Fonsi ft. Daddy Yankee",
      "Starts with: D _ _ _ _ _ _ _ O"
    ]
  },
  {
    type: "MOVIE",
    answer: "The Lion King",
    clues: [
      "1994 • Animated / Musical",
      "Theme: 🦁👑🌅🐗",
      "Quote: \"Hakuna Matata! What a wonderful phrase.\"",
      "Features Simba, Mufasa, and Scar",
      "Starts with: T _ E  L _ _ N  K _ _ G"
    ]
  },
  {
    type: "SONG",
    answer: "Bad Guy",
    clues: [
      "2019 • Electropop",
      "Vibe: 😈💚🕷️🎧",
      "Lyric hint: \"So you're a tough guy, like it really rough guy...\"",
      "Performed by Billie Eilish",
      "Starts with: B _ D  G _ Y"
    ]
  },
  {
    type: "MOVIE",
    answer: "Avatar",
    clues: [
      "2009 • Sci-Fi / Fantasy",
      "Theme: 💙🌳🐉🌌",
      "Quote: \"I see you.\"",
      "Directed by James Cameron • Set on Pandora",
      "Starts with: A _ _ _ _ R"
    ]
  },
  {
    type: "SONG",
    answer: "Starboy",
    clues: [
      "2016 • R&B / Electropop",
      "Vibe: ⭐✝️🏎️🖤",
      "Lyric hint: \"Look what you've done...\"",
      "Performed by The Weeknd ft. Daft Punk",
      "Starts with: S _ _ _ _ _ Y"
    ]
  },
  {
    type: "MOVIE",
    answer: "The Matrix",
    clues: [
      "1999 • Sci-Fi / Cyberpunk",
      "Theme: 🕶️💊💻🟢",
      "Quote: \"There is no spoon.\"",
      "Starring Keanu Reeves as Neo",
      "Starts with: T _ E  M _ _ _ _ X"
    ]
  },
  {
    type: "SONG",
    answer: "Uptown Funk",
    clues: [
      "2014 • Funk-Pop",
      "Vibe: 🕺🎺🕶️🔥",
      "Lyric hint: \"This hit, that ice cold, Michelle Pfeiffer, that white gold...\"",
      "Performed by Mark Ronson ft. Bruno Mars",
      "Starts with: U _ _ _ _ N  F _ _ K"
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
      "Starts with: S _ _ _ _ _ - M _ N : I _ _ O ..."
    ]
  },
  {
    type: "SONG",
    answer: "Rolling in the Deep",
    clues: [
      "2010 • Soul / Pop",
      "Vibe: 🎤💔🔥🌊",
      "Lyric hint: \"There's a fire starting in my heart...\"",
      "Performed by Adele",
      "Starts with: R _ _ _ _ _ G  I N  T _ E  D _ _ P"
    ]
  },
  {
    type: "MOVIE",
    answer: "Forrest Gump",
    clues: [
      "1994 • Drama / Comedy",
      "Theme: 🏃‍♂️🍫🏓🪶",
      "Quote: \"Life was like a box of chocolates. You never know what you're gonna get.\"",
      "Starring Tom Hanks",
      "Starts with: F _ _ _ _ _ T  G _ _ P"
    ]
  },
  {
    type: "SONG",
    answer: "Smells Like Teen Spirit",
    clues: [
      "1991 • Grunge / Alternative Rock",
      "Vibe: 🎸🔊🏫🔥",
      "Lyric hint: \"With the lights out, it's less dangerous...\"",
      "Performed by Nirvana",
      "Starts with: S _ _ _ _ S  L _ _ E  T _ _ N  S _ _ _ _ T"
    ]
  },
  {
    type: "MOVIE",
    answer: "Toy Story",
    clues: [
      "1995 • Animated / Family",
      "Theme: 🤠🚀🧸🛏️",
      "Quote: \"To infinity and beyond!\"",
      "Features Woody & Buzz Lightyear",
      "Starts with: T _ Y  S _ _ _ Y"
    ]
  },
  {
    type: "SONG",
    answer: "Thriller",
    clues: [
      "1982 • Pop / Funk",
      "Vibe: 🧟‍♂️🌕🎃🕺",
      "Lyric hint: \"Cause this is thriller, thriller night...\"",
      "Performed by Michael Jackson",
      "Starts with: T _ _ _ _ _ _ R"
    ]
  },
  {
    type: "MOVIE",
    answer: "Joker",
    clues: [
      "2019 • Psychological Thriller",
      "Theme: 🤡 stairs 🎭🚬",
      "Quote: \"Put on a happy face.\"",
      "Starring Joaquin Phoenix as Arthur Fleck",
      "Starts with: J _ _ _ R"
    ]
  },
  {
    type: "SONG",
    answer: "Someone Like You",
    clues: [
      "2011 • Pop / Ballad",
      "Vibe: 🎹🌧️💔🎤",
      "Lyric hint: \"Never mind, I'll find someone like you...\"",
      "Performed by Adele",
      "Starts with: S _ _ _ _ _ E  L _ _ E  Y _ U"
    ]
  },
  {
    type: "MOVIE",
    answer: "3 Idiots",
    clues: [
      "2009 • Comedy / Drama",
      "Theme: 🎓📸🛠️💡",
      "Quote: \"All izz well!\"",
      "Directed by Rajkumar Hirani • Starring Aamir Khan",
      "Starts with: 3  I _ _ _ _ S"
    ]
  },
  {
    type: "SONG",
    answer: "Kesariya",
    clues: [
      "2022 • Romantic / Bollywood",
      "Vibe: 🧡✨🌸🎶",
      "Lyric hint: \"Kesariya tera ishq hai piya...\"",
      "Sung by Arijit Singh • From Brahmāstra",
      "Starts with: K _ _ _ _ _ _ A"
    ]
  },
  {
    type: "MOVIE",
    answer: "Finding Nemo",
    clues: [
      "2003 • Animated / Adventure",
      "Theme: 🐠🦈🌊🤿",
      "Quote: \"Just keep swimming.\"",
      "Set in the Great Barrier Reef & Sydney",
      "Starts with: F _ _ _ _ _ G  N _ _ O"
    ]
  },
  {
    type: "SONG",
    answer: "As It Was",
    clues: [
      "2022 • Synth-pop",
      "Vibe: 🕺🔴🔵🕰️",
      "Lyric hint: \"In this world, it's just us, you know it's not the same...\"",
      "Performed by Harry Styles",
      "Starts with: A S  I T  W _ S"
    ]
  }
];

const EXTRA_TITLES = [
  "Oppenheimer", "Barbie", "Dangal", "Bahubali", "The Godfather",
  "Pulp Fiction", "Gladiator", "Harry Potter", "Frozen", "Dune",
  "Anti-Hero", "Flowers", "Cruel Summer", "Stay", "Closer",
  "Counting Stars", "Radioactive", "Perfect", "Dynamite", "Butter"
];

const ALL_TITLES = [...new Set([...PUZZLES.map(p => p.answer), ...EXTRA_TITLES])].sort();
const LAUNCH_UTC = Date.UTC(2026, 0, 1);
const STORAGE_PREFIX = "wpg_daily_guess_v2_";

let currentMode = "ALL"; // "ALL" | "MOVIE" | "SONG"
let state = null;
let countdownTimer = null;

function getPool(mode) {
  return mode === "ALL" ? PUZZLES : PUZZLES.filter(p => p.type === mode);
}

function getTodayInfo(mode) {
  const now = new Date();
  const todayUTC = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const dayIndex = Math.max(0, Math.floor((todayUTC - LAUNCH_UTC) / 86_400_000));
  const dayKey = now.toISOString().slice(0, 10);
  const pool = getPool(mode);
  return { dayIndex, dayKey, puzzle: pool[dayIndex % pool.length] };
}

function loadMode(mode) {
  currentMode = mode;
  const { dayKey } = getTodayInfo(mode);
  const key = STORAGE_PREFIX + mode;
  let saved = JSON.parse(localStorage.getItem(key) || "null");

  if (!saved || saved.dayKey !== dayKey) {
    const prevStreak = saved?.won ? saved.streak : 0;
    saved = { dayKey, guesses: [], done: false, won: false, streak: prevStreak };
    localStorage.setItem(key, JSON.stringify(saved));
  }
  state = saved;
  render();
}

function save() {
  localStorage.setItem(STORAGE_PREFIX + currentMode, JSON.stringify(state));
}

const cluesBox = document.getElementById("clues-box");
const input = document.getElementById("guess-input");
const suggestions = document.getElementById("suggestions");
const historyEl = document.getElementById("history");
const controlsEl = document.getElementById("controls");
const endPanel = document.getElementById("end-panel");

function render() {
  const { dayIndex, puzzle } = getTodayInfo(currentMode);

  document.querySelectorAll(".tab").forEach(btn => {
    btn.classList.toggle("active", btn.dataset.mode === currentMode);
  });

  document.getElementById("category-badge").textContent = puzzle.type;
  document.getElementById("day-number").textContent = `#${dayIndex + 1}`;
  document.getElementById("streak-count").textContent = state.streak;

  input.placeholder = currentMode === "MOVIE"
    ? "Type a movie title..."
    : currentMode === "SONG"
      ? "Type a song title..."
      : "Type a movie or song title...";

  const unlocked = state.done ? 5 : Math.min(5, state.guesses.length + 1);
  cluesBox.innerHTML = puzzle.clues.map((text, i) =>
    i < unlocked
      ? `<div class="clue"><strong>Clue ${i + 1}:</strong> ${text}</div>`
      : `<div class="clue locked">Clue ${i + 1} (Locked)</div>`
  ).join("");

  historyEl.innerHTML = state.guesses.map(g => `<li>❌ ${g}</li>`).join("");

  if (state.done) {
    controlsEl.classList.add("hidden");
    endPanel.classList.remove("hidden");
    document.getElementById("result-title").textContent = state.won ? "🎉 You Got It!" : "Out of Tries!";
    document.getElementById("answer-reveal").textContent = `Answer: ${puzzle.answer}`;
    document.getElementById("share-btn").textContent = "Copy Result 📋";
    startCountdown();
  } else {
    controlsEl.classList.remove("hidden");
    endPanel.classList.add("hidden");
  }
}

function submitGuess(rawValue) {
  if (state.done) return;
  const guess = rawValue.trim();
  if (!guess) return;

  const { puzzle } = getTodayInfo(currentMode);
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

document.querySelectorAll(".tab").forEach(btn => {
  btn.addEventListener("click", () => {
    suggestions.classList.add("hidden");
    input.value = "";
    loadMode(btn.dataset.mode);
  });
});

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
  const { dayIndex, puzzle } = getTodayInfo(currentMode);
  const boxes = state.guesses.map(() => "🟥").join("") + (state.won ? "🟩" : "");
  const score = state.won ? `${state.guesses.length + 1}/5` : "X/5";
  const label = currentMode === "ALL" ? puzzle.type : `${currentMode} MODE`;
  const text = `White Panther Games Daily #${dayIndex + 1} (${label}) ${score}\n${boxes}\nhttps://whitepanthergames.com`;
  navigator.clipboard.writeText(text);
  document.getElementById("share-btn").textContent = "Copied! ✅";
});

// How to Play modal (auto-opens once on first visit)
const helpModal = document.getElementById("help-modal");
const toggleHelp = (show) => helpModal.classList.toggle("hidden", !show);
document.getElementById("help-btn").addEventListener("click", () => toggleHelp(true));
document.getElementById("close-help").addEventListener("click", () => toggleHelp(false));
document.getElementById("start-playing-btn").addEventListener("click", () => toggleHelp(false));

if (!localStorage.getItem("wpg_daily_seen_help")) {
  toggleHelp(true);
  localStorage.setItem("wpg_daily_seen_help", "1");
}

function startCountdown() {
  if (countdownTimer) clearInterval(countdownTimer);
  const update = () => {
    const now = new Date();
    const next = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1);
    const diff = Math.max(0, next - now.getTime());
    const h = String(Math.floor(diff / 3_600_000)).padStart(2, "0");
    const m = String(Math.floor((diff % 3_600_000) / 60_000)).padStart(2, "0");
    const s = String(Math.floor((diff % 60_000) / 1000)).padStart(2, "0");
    document.getElementById("countdown").textContent = `${h}:${m}:${s}`;
  };
  update();
  countdownTimer = setInterval(update, 1000);
}

loadMode("ALL");
