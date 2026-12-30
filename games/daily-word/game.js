const ROWS = 6;
const LAUNCH_LOCAL = new Date(2026, 11, 30).getTime();
const STORAGE_PREFIX = "wpg_daily_word_v1_";

let mode = "DAILY_4"; // "DAILY_4" | "DAILY_5" | "PRACTICE"
let COLS = 4;
let TARGET_OBJ = null;
let state = null;
let countdownTimer = null;

function getTodayInfo() {
  const now = new Date();
  const todayLocal = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const dayIndex = Math.max(0, Math.floor((todayLocal - LAUNCH_LOCAL) / 86400000));
  const dayKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  return { dayIndex, dayKey };
}

function seededRandom(seed) {
  let s = (seed * 7919 + 104729) % 2147483647;
  if (s <= 0) s += 2147483646;
  for (let i = 0; i < 6; i++) s = (s * 16807) % 2147483647;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

function pickWordForMode(m) {
  const { dayIndex } = getTodayInfo();
  if (m === "DAILY_4") {
    const rand = seededRandom(dayIndex + 11);
    return WORDS_4[Math.floor(rand() * WORDS_4.length)];
  }
  if (m === "DAILY_5") {
    const rand = seededRandom(dayIndex + 73);
    return WORDS_5[Math.floor(rand() * WORDS_5.length)];
  }
  if (m === "UNLIM_4") {
    return WORDS_4[Math.floor(Math.random() * WORDS_4.length)];
  }
  return WORDS_5[Math.floor(Math.random() * WORDS_5.length)];
}

function loadMode(newMode) {
  mode = newMode;
  const { dayKey } = getTodayInfo();
  const isUnlimited = mode.startsWith("UNLIM_");
  COLS = mode.endsWith("_4") ? 4 : 5;
  TARGET_OBJ = pickWordForMode(mode);

  if (isUnlimited) {
    state = {
      dayKey,
      guesses: [],
      current: "",
      hintsUsed: 0,
      done: false,
      won: false,
      streak: Number(localStorage.getItem(`${STORAGE_PREFIX}${mode}_streak`) || 0)
    };
  } else {
    const key = `${STORAGE_PREFIX}${mode}`;
    let saved = JSON.parse(localStorage.getItem(key) || "null");
    if (!saved || saved.dayKey !== dayKey) {
      const prevStreak = saved?.won ? saved.streak : 0;
      saved = { dayKey, guesses: [], current: "", hintsUsed: 0, done: false, won: false, streak: prevStreak };
      localStorage.setItem(key, JSON.stringify(saved));
    }
    state = saved;
  }
  render();
}

function save() {
  if (mode.startsWith("UNLIM_")) {
    localStorage.setItem(`${STORAGE_PREFIX}${mode}_streak`, String(state.streak));
  } else {
    localStorage.setItem(`${STORAGE_PREFIX}${mode}`, JSON.stringify(state));
  }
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

function showToast(msg) {
  const toast = document.getElementById("toast");
  toast.textContent = msg;
  toast.classList.remove("hidden");
  clearTimeout(toast._t);
  toast._t = setTimeout(() => toast.classList.add("hidden"), 2000);
}

const KEY_ROWS = [
  ["Q", "W", "E", "R", "T", "Y", "U", "I", "O", "P"],
  ["A", "S", "D", "F", "G", "H", "J", "K", "L"],
  ["ENTER", "Z", "X", "C", "V", "B", "N", "M", "⌫"]
];

function render() {
  const { dayIndex } = getTodayInfo();
  const targetWord = TARGET_OBJ.word;

  document.getElementById("game-heading").innerHTML =
    mode.startsWith("UNLIM_") ? `Unlimited ${COLS}-Letter` : `Daily Word <span id="day-number">#${dayIndex + 1}</span>`;
  document.getElementById("streak-count").textContent = state.streak;

  document.querySelectorAll(".tab").forEach(btn => {
    btn.classList.toggle("active", btn.dataset.mode === mode);
  });

  // Hints
  const hints = [
    `Clue 1: <strong>${TARGET_OBJ.clue}</strong>`,
    `Clue 2: Starts with the letter <strong>${targetWord[0]}</strong>.`
  ];
  const used = state.hintsUsed || 0;
  const hintBtn = document.getElementById("hint-btn");
  const hintBox = document.getElementById("hint-box");
  const left = hints.length - used;

  hintBtn.textContent = left > 0 ? `💡 Need a Clue? (${left} left)` : "💡 All Clues Revealed";
  hintBtn.disabled = left <= 0 || state.done;
  hintBox.classList.toggle("hidden", used === 0);
  hintBox.innerHTML = hints.slice(0, used).map(h => `<div>${h}</div>`).join("");

  // Board
  const board = document.getElementById("board");
  const keyStatus = {};
  let html = "";

  for (let r = 0; r < ROWS; r++) {
    html += `<div class="row" style="grid-template-columns: repeat(${COLS}, 1fr);">`;
    if (r < state.guesses.length) {
      const g = state.guesses[r];
      const evals = evaluateGuess(g, targetWord);
      for (let c = 0; c < COLS; c++) {
        const ch = g[c];
        const st = evals[c];
        if (st === "correct" || (st === "present" && keyStatus[ch] !== "correct") || (!keyStatus[ch] && st === "absent")) {
          keyStatus[ch] = st;
        }
        html += `<div class="tile ${st}">${ch}</div>`;
      }
    } else if (r === state.guesses.length && !state.done) {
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

  const keyboard = document.getElementById("keyboard");
  const endPanel = document.getElementById("end-panel");

  if (state.done) {
    keyboard.classList.add("hidden");
    endPanel.classList.remove("hidden");
    document.getElementById("result-title").textContent = state.won ? "🎉 Word Solved!" : "Out of Tries!";
    document.getElementById("answer-reveal").textContent = `Word: ${targetWord} — ${TARGET_OBJ.clue}`;
    document.getElementById("share-btn").textContent = "Copy Result 📋";

    const nextBtn = document.getElementById("next-practice-btn");
    const cdWrap = document.getElementById("countdown-wrap");
    if (mode.startsWith("UNLIM_")) {
      nextBtn.classList.remove("hidden");
      cdWrap.classList.add("hidden");
    } else {
      nextBtn.classList.add("hidden");
      cdWrap.classList.remove("hidden");
      startCountdown();
    }
  } else {
    keyboard.classList.remove("hidden");
    endPanel.classList.add("hidden");
    keyboard.innerHTML = KEY_ROWS.map(row =>
      `<div class="key-row">${row.map(k => {
        const cls = k === "ENTER" ? "key wide" : k === "⌫" ? "key del" : `key ${keyStatus[k] || ""}`;
        return `<button class="${cls}" data-key="${k}">${k}</button>`;
      }).join("")}</div>`
    ).join("");
  }
}

document.getElementById("hint-btn").addEventListener("click", () => {
  if (state.done) return;
  if ((state.hintsUsed || 0) < 2) {
    state.hintsUsed = (state.hintsUsed || 0) + 1;
    save();
    render();
  }
});

function handleKey(key) {
  if (state.done) return;
  const targetWord = TARGET_OBJ.word;
  if (key === "⌫" || key === "Backspace") {
    state.current = state.current.slice(0, -1);
  } else if (key === "ENTER" || key === "Enter") {
    if (state.current.length < COLS) {
      showToast(`Enter a ${COLS}-letter word!`);
      return;
    }
    state.guesses.push(state.current);
    if (state.current === targetWord) {
      state.done = true;
      state.won = true;
      state.streak += 1;
    } else if (state.guesses.length >= ROWS) {
      state.done = true;
      state.won = false;
      state.streak = 0;
    }
    state.current = "";
    save();
  } else if (/^[A-Za-z]$/.test(key) && state.current.length < COLS) {
    state.current += key.toUpperCase();
  }
  render();
}

document.getElementById("next-practice-btn").addEventListener("click", () => loadMode(mode));

document.querySelectorAll(".tab").forEach(btn => {
  btn.addEventListener("click", () => loadMode(btn.dataset.mode));
});

document.getElementById("keyboard").addEventListener("click", (e) => {
  const btn = e.target.closest("button");
  if (btn) handleKey(btn.dataset.key);
});

document.addEventListener("keydown", (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (/^[A-Za-z]$/.test(e.key) || e.key === "Backspace" || e.key === "Enter") {
    e.preventDefault();
    handleKey(e.key);
  }
});

document.getElementById("share-btn").addEventListener("click", () => {
  const { dayIndex } = getTodayInfo();
  const targetWord = TARGET_OBJ.word;
  const label = mode === "DAILY_4" ? `Daily 4 #${dayIndex + 1}` : mode === "DAILY_5" ? `Daily 5 #${dayIndex + 1}` : `Unlimited ${COLS}-Letter`;
  const grid = state.guesses.map(g =>
    evaluateGuess(g, targetWord).map(s => (s === "correct" ? "🟩" : s === "present" ? "🟨" : "⬛")).join("")
  ).join("\n");
  const score = state.won ? `${state.guesses.length}/${ROWS}` : `X/${ROWS}`;
  const text = `White Panther Games Word Grid (${label}) ${score}\n${grid}\n${window.location.origin}`;
  navigator.clipboard.writeText(text);
  document.getElementById("share-btn").textContent = "Copied! ✅";
});

const helpModal = document.getElementById("help-modal");
const toggleHelp = (show) => helpModal.classList.toggle("hidden", !show);
document.getElementById("help-btn").addEventListener("click", () => toggleHelp(true));
document.getElementById("close-help").addEventListener("click", () => toggleHelp(false));
document.getElementById("start-playing-btn").addEventListener("click", () => toggleHelp(false));

if (!localStorage.getItem("wpg_word_seen_help")) {
  toggleHelp(true);
  localStorage.setItem("wpg_word_seen_help", "1");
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
loadMode("DAILY_4");
