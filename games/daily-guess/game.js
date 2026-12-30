const LAUNCH_LOCAL = new Date(2026, 11, 29).getTime();
const STORAGE_PREFIX = "wpg_daily_quiz5_v1_";
const ROUND_SIZE = 5;

let currentType = "MOVIE";
let currentRegion = "ALL";
let state = null;
let countdownTimer = null;

function getDailySet(type, region) {
  const now = new Date();
  const todayLocal = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const dayIndex = Math.max(0, Math.floor((todayLocal - LAUNCH_LOCAL) / 86400000));
  const dayKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;

  const pool = PUZZLES.filter(p => p.type === type && (region === "ALL" || p.region === region));
  const set = [];
  for (let i = 0; i < ROUND_SIZE; i++) {
    set.push(pool[(dayIndex * ROUND_SIZE + i) % pool.length]);
  }
  return { dayIndex, dayKey, set };
}

function getStorageKey() {
  return `${STORAGE_PREFIX}${currentType}_${currentRegion}`;
}

function loadCategory(type, region) {
  currentType = type;
  currentRegion = region;
  const { dayKey } = getDailySet(type, region);
  let saved = JSON.parse(localStorage.getItem(getStorageKey()) || "null");

  if (!saved || saved.dayKey !== dayKey) {
    const prevStreak = saved?.seriesDone && saved?.score >= 3 ? saved.streak : 0;
    saved = {
      dayKey,
      qIndex: 0,
      guesses: [],
      results: [],
      roundDone: false,
      roundWon: false,
      seriesDone: false,
      score: 0,
      streak: prevStreak
    };
    localStorage.setItem(getStorageKey(), JSON.stringify(saved));
  }
  state = saved;
  render();
}

function save() {
  localStorage.setItem(getStorageKey(), JSON.stringify(state));
}

const cluesBox = document.getElementById("clues-box");
const input = document.getElementById("guess-input");
const suggestions = document.getElementById("suggestions");
const historyEl = document.getElementById("history");
const controlsEl = document.getElementById("controls");
const roundPanel = document.getElementById("round-panel");
const endPanel = document.getElementById("end-panel");

function render() {
  const { dayIndex, set } = getDailySet(currentType, currentRegion);
  const puzzle = set[Math.min(state.qIndex, ROUND_SIZE - 1)];

  document.querySelectorAll(".tab").forEach(btn => {
    btn.classList.toggle("active", btn.dataset.type === currentType);
  });
  document.querySelectorAll(".sub-tab").forEach(btn => {
    btn.classList.toggle("active", btn.dataset.region === currentRegion);
  });

  document.getElementById("category-badge").textContent = puzzle.type;
  document.getElementById("region-badge").textContent = puzzle.region;
  document.getElementById("day-number").textContent = `#${dayIndex + 1}`;
  document.getElementById("progress-badge").textContent = `${Math.min(state.qIndex + 1, ROUND_SIZE)}/${ROUND_SIZE}`;
  document.getElementById("score-count").textContent = `${state.score}/${ROUND_SIZE}`;
  document.getElementById("streak-count").textContent = state.streak;

  input.placeholder = currentType === "MOVIE" ? "Type a movie title..." : "Type a song title...";

  const unlocked = state.roundDone || state.seriesDone ? 5 : Math.min(5, state.guesses.length + 1);
  cluesBox.innerHTML = puzzle.clues.map((text, i) =>
    i < unlocked
      ? `<div class="clue"><strong>Clue ${i + 1}:</strong> ${text}</div>`
      : `<div class="clue locked">Clue ${i + 1} (Locked)</div>`
  ).join("");

  historyEl.innerHTML = state.guesses.map(g => `<li>❌ ${g}</li>`).join("");

  controlsEl.classList.add("hidden");
  roundPanel.classList.add("hidden");
  endPanel.classList.add("hidden");

  if (state.seriesDone) {
    endPanel.classList.remove("hidden");
    const icons = state.results.map(r => (r ? "🟩" : "🟥")).join(" ");
    document.getElementById("result-title").textContent = `🏆 Final Score: ${state.score}/${ROUND_SIZE}`;
    document.getElementById("final-summary").textContent = icons;
    document.getElementById("share-btn").textContent = "Copy Result 📋";
    startCountdown();
  } else if (state.roundDone) {
    roundPanel.classList.remove("hidden");
    document.getElementById("round-title").textContent = state.roundWon ? "🎉 Correct!" : "Out of Tries!";
    document.getElementById("round-answer").textContent = `Answer: ${puzzle.answer}`;
    document.getElementById("next-puzzle-btn").textContent =
      state.qIndex + 1 < ROUND_SIZE ? `Next Puzzle (${state.qIndex + 2}/${ROUND_SIZE}) →` : "See Final Score 🏆";
  } else {
    controlsEl.classList.remove("hidden");
  }
}

function submitGuess(rawValue) {
  if (state.roundDone || state.seriesDone) return;
  const guess = rawValue.trim();
  if (!guess) return;

  const { set } = getDailySet(currentType, currentRegion);
  const puzzle = set[state.qIndex];
  suggestions.classList.add("hidden");
  input.value = "";

  if (guess.toLowerCase() === puzzle.answer.toLowerCase()) {
    state.roundDone = true;
    state.roundWon = true;
    state.score += 1;
    state.results.push(true);
  } else {
    state.guesses.push(guess);
    if (state.guesses.length >= 5) {
      state.roundDone = true;
      state.roundWon = false;
      state.results.push(false);
    }
  }
  save();
  render();
}

document.getElementById("next-puzzle-btn").addEventListener("click", () => {
  if (state.qIndex + 1 < ROUND_SIZE) {
    state.qIndex += 1;
    state.guesses = [];
    state.roundDone = false;
    state.roundWon = false;
  } else {
    state.seriesDone = true;
    if (state.score >= 3) {
      state.streak += 1;
    } else {
      state.streak = 0;
    }
  }
  save();
  render();
});

document.querySelectorAll(".tab").forEach(btn => {
  btn.addEventListener("click", () => {
    suggestions.classList.add("hidden");
    input.value = "";
    loadCategory(btn.dataset.type, currentRegion);
  });
});

document.querySelectorAll(".sub-tab").forEach(btn => {
  btn.addEventListener("click", () => {
    suggestions.classList.add("hidden");
    input.value = "";
    loadCategory(currentType, btn.dataset.region);
  });
});

input.addEventListener("input", () => {
  const q = input.value.trim().toLowerCase();
  if (!q) { suggestions.classList.add("hidden"); return; }
  const typeTitles = [...new Set([
    ...PUZZLES.filter(p => p.type === currentType).map(p => p.answer),
    ...EXTRA_TITLES
  ])].sort();
  const matches = typeTitles.filter(t => t.toLowerCase().includes(q)).slice(0, 6);
  suggestions.innerHTML = matches.map(m => `<li>${m}</li>`).join("");
  suggestions.classList.toggle("hidden", matches.length === 0);
});

input.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    e.preventDefault();
    submitGuess(input.value);
  }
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
  const { dayIndex } = getDailySet(currentType, currentRegion);
  const boxes = state.results.map(r => (r ? "🟩" : "🟥")).join("");
  const text = `White Panther Games Daily #${dayIndex + 1} (${currentRegion} ${currentType}) ${state.score}/${ROUND_SIZE}\n${boxes}\nhttps://whitepanthergames.com`;
  navigator.clipboard.writeText(text);
  document.getElementById("share-btn").textContent = "Copied! ✅";
});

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
    const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).getTime();
    const diff = Math.max(0, next - now.getTime());
    const h = String(Math.floor(diff / 3600000)).padStart(2, "0");
    const m = String(Math.floor((diff % 3600000) / 60000)).padStart(2, "0");
    const s = String(Math.floor((diff % 60000) / 1000)).padStart(2, "0");
    document.getElementById("countdown").textContent = `${h}:${m}:${s}`;
  };
  update();
  countdownTimer = setInterval(update, 1000);
}

loadCategory("MOVIE", "ALL");
