const ROWS = 6;
const DAILY_SIZE = 10;
const LAUNCH_LOCAL = new Date(2026, 11, 30).getTime();
const STORAGE_PREFIX = "wpg_daily_word_quiz10_v1_";

let mode = "DAILY_4";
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

function getDailyWordList(m, dayIndex) {
  const bank = m === "DAILY_4" ? WORDS_4 : WORDS_5;
  const rand = seededRandom((dayIndex + 1) * (m === "DAILY_4" ? 31 : 79));
  const shuffled = [...bank];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled.slice(0, DAILY_SIZE);
}

function loadMode(newMode) {
  mode = newMode;
  const { dayIndex, dayKey } = getTodayInfo();
  const isUnlimited = mode.startsWith("UNLIM_");
  COLS = mode.endsWith("_4") ? 4 : 5;

  if (isUnlimited) {
    const bank = COLS === 4 ? WORDS_4 : WORDS_5;
    TARGET_OBJ = bank[Math.floor(Math.random() * bank.length)];
    state = {
      dayKey,
      qIndex: 0,
      guesses: [],
      current: "",
      hintsUsed: 0,
      results: [],
      roundDone: false,
      roundWon: false,
      done: false,
      won: false,
      score: 0,
      streak: Number(localStorage.getItem(`${STORAGE_PREFIX}${mode}_streak`) || 0)
    };
  } else {
    const dailyList = getDailyWordList(mode, dayIndex);
    const key = `${STORAGE_PREFIX}${mode}`;
    let saved = JSON.parse(localStorage.getItem(key) || "null");
    if (!saved || saved.dayKey !== dayKey) {
      const prevStreak = saved?.done && saved?.score >= 5 ? saved.streak : 0;
      saved = {
        dayKey,
        qIndex: 0,
        guesses: [],
        current: "",
        hintsUsed: 0,
        results: [],
        roundDone: false,
        roundWon: false,
        done: false,
        score: 0,
        streak: prevStreak
      };
      localStorage.setItem(key, JSON.stringify(saved));
    }
    state = saved;
    TARGET_OBJ = dailyList[Math.min(state.qIndex, DAILY_SIZE - 1)];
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
  const isUnlimited = mode.startsWith("UNLIM_");
  if (!isUnlimited) {
    const dailyList = getDailyWordList(mode, dayIndex);
    TARGET_OBJ = dailyList[Math.min(state.qIndex, DAILY_SIZE - 1)];
  }
  const targetWord = TARGET_OBJ.word;

  const heading = document.getElementById("game-heading");
  const scoreWrap = document.getElementById("score-wrap");
  if (isUnlimited) {
    heading.textContent = `Unlimited ${COLS}-Letter`;
    scoreWrap.classList.add("hidden");
  } else {
    heading.innerHTML = `Daily ${COLS} #${dayIndex + 1} • ${Math.min(state.qIndex + 1, DAILY_SIZE)}/${DAILY_SIZE}`;
    scoreWrap.classList.remove("hidden");
    document.getElementById("score-count").textContent = `${state.score}/${DAILY_SIZE}`;
  }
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
  hintBtn.disabled = left <= 0 || state.done || state.roundDone;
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
    } else if (r === state.guesses.length && !state.done && !state.roundDone) {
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
  const roundPanel = document.getElementById("round-panel");
  const endPanel = document.getElementById("end-panel");

  keyboard.classList.add("hidden");
  roundPanel.classList.add("hidden");
  endPanel.classList.add("hidden");

  if (state.done) {
    endPanel.classList.remove("hidden");
    const nextBtn = document.getElementById("next-practice-btn");
    const cdWrap = document.getElementById("countdown-wrap");
    document.getElementById("share-btn").textContent = "Copy Result 📋";

    if (isUnlimited) {
      document.getElementById("result-title").textContent = state.won ? "🎉 Word Solved!" : "Out of Tries!";
      document.getElementById("answer-reveal").textContent = `Word: ${targetWord} — ${TARGET_OBJ.clue}`;
      nextBtn.classList.remove("hidden");
      cdWrap.classList.add("hidden");
    } else {
      const icons = state.results.map(r => (r ? "🟩" : "🟥")).join("");
      document.getElementById("result-title").textContent = `🏆 Final Score: ${state.score}/${DAILY_SIZE}`;
      document.getElementById("answer-reveal").textContent = icons;
      nextBtn.classList.add("hidden");
      cdWrap.classList.remove("hidden");
      startCountdown();
    }
  } else if (state.roundDone) {
    roundPanel.classList.remove("hidden");
    document.getElementById("round-title").textContent = state.roundWon ? "🎉 Correct!" : "Out of Tries!";
    document.getElementById("round-answer").textContent = `Word: ${targetWord} — ${TARGET_OBJ.clue}`;
    document.getElementById("next-round-btn").textContent =
      state.qIndex + 1 < DAILY_SIZE ? `Next Word (${state.qIndex + 2}/${DAILY_SIZE}) →` : "See Final Score 🏆";
  } else {
    keyboard.classList.remove("hidden");
    keyboard.innerHTML = KEY_ROWS.map(row =>
      `<div class="key-row">${row.map(k => {
        const cls = k === "ENTER" ? "key wide" : k === "⌫" ? "key del" : `key ${keyStatus[k] || ""}`;
        return `<button class="${cls}" data-key="${k}">${k}</button>`;
      }).join("")}</div>`
    ).join("");
  }
}

document.getElementById("hint-btn").addEventListener("click", () => {
  if (state.done || state.roundDone) return;
  if ((state.hintsUsed || 0) < 2) {
    state.hintsUsed = (state.hintsUsed || 0) + 1;
    save();
    render();
  }
});

function handleKey(key) {
  if (state.done || state.roundDone) return;
  const targetWord = TARGET_OBJ.word;
  const isUnlimited = mode.startsWith("UNLIM_");

  if (key === "⌫" || key === "Backspace") {
    state.current = state.current.slice(0, -1);
  } else if (key === "ENTER" || key === "Enter") {
    if (state.current.length < COLS) {
      showToast(`Enter a ${COLS}-letter word!`);
      return;
    }
    state.guesses.push(state.current);
    if (state.current === targetWord) {
      if (isUnlimited) {
        state.done = true;
        state.won = true;
        state.streak += 1;
      } else {
        state.roundDone = true;
        state.roundWon = true;
        state.score += 1;
        state.results.push(true);
      }
    } else if (state.guesses.length >= ROWS) {
      if (isUnlimited) {
        state.done = true;
        state.won = false;
        state.streak = 0;
      } else {
        state.roundDone = true;
        state.roundWon = false;
        state.results.push(false);
      }
    }
    state.current = "";
    save();
  } else if (/^[A-Za-z]$/.test(key) && state.current.length < COLS) {
state.current += key.toUpperCase();
}
render();
}
document.getElementById("next-round-btn").addEventListener("click", () => {
if (state.qIndex + 1 < DAILY_SIZE) {
state.qIndex += 1;
state.guesses = [];
state.current = "";
state.hintsUsed = 0;
state.roundDone = false;
state.roundWon = false;
} else {
state.done = true;
state.streak = state.score >= 5 ? state.streak + 1 : 0;
}
save();
render();
});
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
const isUnlimited = mode.startsWith("UNLIM_");
let text = "";
if (isUnlimited) {
const grid = state.guesses.map(g =>
evaluateGuess(g, targetWord).map(s => (s === "correct" ? "🟩" : s === "present" ? "🟨" : "⬛")).join("")
).join("\n");
    const score = state.won ? `${state.guesses.length}/${ROWS}` : `X/${ROWS}`;
    text = `White Panther Games Word Grid (Unlimited ${COLS}-Letter) ${score}\n${grid}\n${window.location.origin}`;
  } else {
    const boxes = state.results.map(r => (r ? "🟩" : "🟥")).join("");
    text = `White Panther Games Daily ${COLS} #${dayIndex + 1} (${state.score}/${DAILY_SIZE})\n${boxes}\n${window.location.origin}`;
}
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
