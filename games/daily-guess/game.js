const LAUNCH_LOCAL = new Date(2026, 11, 29).getTime();
const STORAGE_PREFIX = "wpg_daily_guess_v3_";

let currentType = "MOVIE";
let currentRegion = "ALL";
let state = null;
let countdownTimer = null;

function getPool(type, region) {
  return PUZZLES.filter(p => p.type === type && (region === "ALL" || p.region === region));
}

function getTodayInfo(type, region) {
  const now = new Date();
  const todayLocal = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const dayIndex = Math.max(0, Math.floor((todayLocal - LAUNCH_LOCAL) / 86400000));
  const dayKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  const pool = getPool(type, region);
  return { dayIndex, dayKey, puzzle: pool[dayIndex % pool.length] };
}

function getStorageKey() {
  return `${STORAGE_PREFIX}${currentType}_${currentRegion}`;
}

function loadCategory(type, region) {
  currentType = type;
  currentRegion = region;
  const { dayKey } = getTodayInfo(type, region);
  let saved = JSON.parse(localStorage.getItem(getStorageKey()) || "null");

  if (!saved || saved.dayKey !== dayKey) {
    const prevStreak = saved?.won ? saved.streak : 0;
    saved = { dayKey, guesses: [], done: false, won: false, streak: prevStreak };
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
const endPanel = document.getElementById("end-panel");

function render() {
  const { dayIndex, puzzle } = getTodayInfo(currentType, currentRegion);

  document.querySelectorAll(".tab").forEach(btn => {
    btn.classList.toggle("active", btn.dataset.type === currentType);
  });
  document.querySelectorAll(".sub-tab").forEach(btn => {
    btn.classList.toggle("active", btn.dataset.region === currentRegion);
  });

  document.getElementById("category-badge").textContent = puzzle.type;
  document.getElementById("region-badge").textContent = puzzle.region;
  document.getElementById("day-number").textContent = `#${dayIndex + 1}`;
  document.getElementById("streak-count").textContent = state.streak;

  input.placeholder = currentType === "MOVIE" ? "Type a movie title..." : "Type a song title...";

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

  const { puzzle } = getTodayInfo(currentType, currentRegion);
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
  const { dayIndex } = getTodayInfo(currentType, currentRegion);
  const boxes = state.guesses.map(() => "🟥").join("") + (state.won ? "🟩" : "");
  const score = state.won ? `${state.guesses.length + 1}/5` : "X/5";
  const text = `White Panther Games Daily #${dayIndex + 1} (${currentRegion} ${currentType}) ${score}\n${boxes}\nhttps://whitepanthergames.com`;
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
