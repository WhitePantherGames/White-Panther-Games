const ROWS = 6;
const ROUND_SIZE = 5;
const LAUNCH_LOCAL = new Date(2026, 11, 30).getTime();
const STORAGE_PREFIX = "wpg_daily_math_quiz5_v2_";

let COLS = 5;
let TARGET = "";
let state = null;
let countdownTimer = null;

function getTodayInfo() {
  const now = new Date();
  const todayLocal = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const dayIndex = Math.max(0, Math.floor((todayLocal - LAUNCH_LOCAL) / 86400000));
  const dayKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  return { dayIndex, dayKey };
}

function getDailySet(dayIndex, cols) {
  const set = [];
  for (let i = 0; i < ROUND_SIZE; i++) {
    let eq = generateDailyEquation(dayIndex * ROUND_SIZE + i, cols);
    let offset = 1;
    while (set.includes(eq) && offset < 20) {
      eq = generateDailyEquation(dayIndex * ROUND_SIZE + i + offset * 97, cols);
      offset++;
    }
    set.push(eq);
  }
  return set;
}

function getHintsForEquation(eq) {
  const [lhs, rhs] = eq.split("=");
  const opNames = { "+": "Addition (+)", "-": "Subtraction (-)", "*": "Multiplication (*)", "/": "Division (/)" };
  const opsFound = [...new Set(lhs.match(/[+\-*/]/g) || [])].map(o => opNames[o]);
  return [
    `Clue 1: The equation equals <strong>${rhs}</strong> (ends with <code>=${rhs}</code>).`,
    `Clue 2: Uses <strong>${opsFound.join(" & ")}</strong>.`,
    `Clue 3: Starts with the digit <strong>${eq[0]}</strong>.`
  ];
}

function getStorageKey() {
  return `${STORAGE_PREFIX}${COLS}`;
}

function loadMode(cols) {
  COLS = cols;
  const { dayKey } = getTodayInfo();

  let saved = JSON.parse(localStorage.getItem(getStorageKey()) || "null");
  if (!saved || saved.dayKey !== dayKey) {
    const prevStreak = saved?.seriesDone && saved?.score >= 3 ? saved.streak : 0;
    saved = {
      dayKey,
      qIndex: 0,
      guesses: [],
      current: "",
      hintsUsed: 0,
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

function evaluateGuess(guess, target) {
  const result = Array(COLS).fill("absent");
  const targetChars = target.split("");
  const used = Array(COLS).fill(false);

  for (let i = 0; i < COLS; i++) {
    if (guess[i] === targetChars[i]) {
      result[i] = "correct";
      used[i] = true;
    }
  }
  for (let i = 0; i < COLS; i++) {
    if (result[i] === "correct") continue;
    const found = targetChars.findIndex((ch, idx) => !used[idx] && ch === guess[i]);
    if (found !== -1) {
      result[i] = "present";
      used[found] = true;
    }
  }
  return result;
}

function isValidEquation(eq) {
  if (!/^[0-9+\-*/=]+$/.test(eq)) return false;
  const parts = eq.split("=");
  if (parts.length !== 2 || !parts[0] || !parts[1]) return false;
  if (/^[*/]|[-+*/]{2,}|[-+*/]$/.test(parts[0])) return false;
  if (!/^[0-9]+$/.test(parts[1])) return false;
  if (/(^|[-+*/])0[0-9]/.test(eq)) return false;
  try {
    const lhs = Function(`"use strict"; return (${parts[0]})`)();
    const rhs = Number(parts[1]);
    return Number.isFinite(lhs) && Math.abs(lhs - rhs) < 1e-9;
  } catch {
    return false;
  }
}

function showToast(msg) {
  const toast = document.getElementById("toast");
  toast.textContent = msg;
  toast.classList.remove("hidden");
  clearTimeout(toast._t);
  toast._t = setTimeout(() => toast.classList.add("hidden"), 2200);
}

const KEY_ROWS = [
  ["1", "2", "3", "4", "5", "6", "7", "8", "9", "0"],
  ["+", "-", "*", "/", "=", "⌫", "ENTER"]
];

function render() {
  const { dayIndex } = getTodayInfo();
  const dailySet = getDailySet(dayIndex, COLS);
  TARGET = dailySet[Math.min(state.qIndex, ROUND_SIZE - 1)];

  document.getElementById("day-number").textContent = `#${dayIndex + 1}`;
  document.getElementById("progress-badge").textContent = `${Math.min(state.qIndex + 1, ROUND_SIZE)}/${ROUND_SIZE}`;
  document.getElementById("score-count").textContent = `${state.score}/${ROUND_SIZE}`;
  document.getElementById("streak-count").textContent = state.streak;

  document.querySelectorAll(".tab").forEach(btn => {
    btn.classList.toggle("active", Number(btn.dataset.cols) === COLS);
  });

  const hints = getHintsForEquation(TARGET);
  const used = state.hintsUsed || 0;
  const hintBtn = document.getElementById("hint-btn");
  const hintBox = document.getElementById("hint-box");
  const left = hints.length - used;

  hintBtn.textContent = left > 0 ? `💡 Need a Clue? (${left} left)` : "💡 All 3 Clues Revealed";
  hintBtn.disabled = left <= 0 || state.roundDone || state.seriesDone;
  hintBox.classList.toggle("hidden", used === 0);
  hintBox.innerHTML = hints.slice(0, used).map(h => `<div>${h}</div>`).join("");

  const board = document.getElementById("board");
  const keyStatus = {};
  let html = "";

  for (let r = 0; r < ROWS; r++) {
    html += `<div class="row" style="grid-template-columns: repeat(${COLS}, 1fr);">`;
    if (r < state.guesses.length) {
      const g = state.guesses[r];
      const evals = evaluateGuess(g, TARGET);
      for (let c = 0; c < COLS; c++) {
        const ch = g[c];
        const st = evals[c];
        if (st === "correct" || (st === "present" && keyStatus[ch] !== "correct") || (!keyStatus[ch] && st === "absent")) {
          keyStatus[ch] = st;
        }
        html += `<div class="tile ${st}">${ch}</div>`;
      }
    } else if (r === state.guesses.length && !state.roundDone && !state.seriesDone) {
      for (let c = 0; c < COLS; c++) {
        const ch = state.current[c] || "";
        html += `<div class="tile ${ch ? "filled" : ""}">${ch}</div>`;
      }
    } else {
      for (let c = 0; c < COLS; c++) {
        html += `<div class="tile"></div>`;
      }
    }
    html += `</div>`;
  }
  board.innerHTML = html;

  const keypad = document.getElementById("keypad");
  const roundPanel = document.getElementById("round-panel");
  const endPanel = document.getElementById("end-panel");

  keypad.classList.add("hidden");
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
    document.getElementById("round-answer").textContent = `Equation: ${TARGET}`;
    document.getElementById("next-puzzle-btn").textContent =
      state.qIndex + 1 < ROUND_SIZE ? `Next Equation (${state.qIndex + 2}/${ROUND_SIZE}) →` : "See Final Score 🏆";
  } else {
    keypad.classList.remove("hidden");
    keypad.innerHTML = KEY_ROWS.map(row =>
      `<div class="key-row">${row.map(k => {
        const cls = k === "ENTER" ? "key wide" : k === "⌫" ? "key del" : `key ${keyStatus[k] || ""}`;
        return `<button class="${cls}" data-key="${k}">${k}</button>`;
      }).join("")}</div>`
    ).join("");
  }
}

document.getElementById("hint-btn").addEventListener("click", () => {
  if (state.roundDone || state.seriesDone) return;
  if ((state.hintsUsed || 0) < 3) {
    state.hintsUsed = (state.hintsUsed || 0) + 1;
    save();
    render();
  }
});

function handleKey(key) {
  if (state.roundDone || state.seriesDone) return;
  if (key === "⌫" || key === "Backspace") {
    state.current = state.current.slice(0, -1);
  } else if (key === "ENTER" || key === "Enter") {
    if (state.current.length < COLS) {
      showToast(`Fill all ${COLS} tiles first!`);
      return;
    }
    if (!isValidEquation(state.current)) {
      showToast("Not a valid math equation!");
      return;
    }
    state.guesses.push(state.current);
    if (state.current === TARGET) {
      state.roundDone = true;
      state.roundWon = true;
      state.score += 1;
      state.results.push(true);
    } else if (state.guesses.length >= ROWS) {
      state.roundDone = true;
      state.roundWon = false;
      state.results.push(false);
    }
    state.current = "";
    save();
  } else if (/^[0-9+\-*/=]$/.test(key) && state.current.length < COLS) {
    state.current += key;
  }
  render();
}

document.getElementById("next-puzzle-btn").addEventListener("click", () => {
  if (state.qIndex + 1 < ROUND_SIZE) {
    state.qIndex += 1;
    state.guesses = [];
    state.current = "";
    state.hintsUsed = 0;
    state.roundDone = false;
    state.roundWon = false;
  } else {
    state.seriesDone = true;
    state.streak = state.score >= 3 ? state.streak + 1 : 0;
  }
  save();
  render();
});

document.querySelectorAll(".tab").forEach(btn => {
  btn.addEventListener("click", () => loadMode(Number(btn.dataset.cols)));
});

document.getElementById("keypad").addEventListener("click", (e) => {
  const btn = e.target.closest("button");
  if (btn) handleKey(btn.dataset.key);
});

document.addEventListener("keydown", (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (/^[0-9+\-*/=]$/.test(e.key) || e.key === "Backspace" || e.key === "Enter") {
    e.preventDefault();
    handleKey(e.key);
  }
});

document.getElementById("share-btn").addEventListener("click", () => {
  const { dayIndex } = getTodayInfo();
  const modeLabel = COLS === 5 ? "Very Easy" : COLS === 6 ? "Easy" : "Hard";
  const boxes = state.results.map(r => (r ? "🟩" : "🟥")).join("");
  const text = `White Panther Games Daily Math #${dayIndex + 1} (${modeLabel}) ${state.score}/${ROUND_SIZE}\n${boxes}\n${window.location.origin}`;
navigator.clipboard.writeText(text);
document.getElementById("share-btn").textContent = "Copied! ✅";
});
const helpModal = document.getElementById("help-modal");
const toggleHelp = (show) => helpModal.classList.toggle("hidden", !show);
document.getElementById("help-btn").addEventListener("click", () => toggleHelp(true));
document.getElementById("close-help").addEventListener("click", () => toggleHelp(false));
document.getElementById("start-playing-btn").addEventListener("click", () => toggleHelp(false));
if (!localStorage.getItem("wpg_math_seen_help")) {
toggleHelp(true);
localStorage.setItem("wpg_math_seen_help", "1");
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
loadMode(5);
