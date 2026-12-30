const DAILY_COUNT = 10;
const LAUNCH_LOCAL = new Date(2026, 11, 30).getTime();
const BEST_KEY = "wpg_country_best_v1";
const DAILY_PREFIX = "wpg_country_daily_v2_";

let mode = "ENDLESS";
let region = "ALL";
let topic = "MIX";
let lives = 3;
let score = 0;
let streak = 0;
let bestScore = Number(localStorage.getItem(BEST_KEY) || 0);
let dailyState = null;
let currentQuestion = null;
let locked = false;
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

function flagToCode(flagEmoji) {
  return [...flagEmoji]
    .map(ch => String.fromCharCode(ch.codePointAt(0) - 127397))
    .join("")
    .toLowerCase();
}

function getPool() {
  return region === "ALL" ? COUNTRIES : COUNTRIES.filter(c => c.region === region);
}

function buildQuestion(rand, forcedTarget = null) {
  const pool = getPool();
  const target = forcedTarget || pool[Math.floor(rand() * pool.length)];
  const qKind = topic === "FLAG" ? 0 : topic === "CAPITAL" ? 1 : topic === "LANDMARK" ? 2 : Math.floor(rand() * 3);

  const distractors = [...pool]
    .filter(c => c.name !== target.name)
    .sort(() => rand() - 0.5)
    .slice(0, 3);

  if (qKind === 0) {
    return {
      typeLabel: "IDENTIFY THE FLAG",
      flagCode: flagToCode(target.flag),
      visual: target.name,
      isFlag: true,
      prompt: "Which country does this flag belong to?",
      correct: target.name,
      options: [target.name, ...distractors.map(d => d.name)].sort(() => rand() - 0.5)
    };
  }
  if (qKind === 1) {
    return {
      typeLabel: "WORLD CAPITALS",
      visual: target.name,
      isFlag: false,
      prompt: `What is the capital city of ${target.name}?`,
      correct: target.capital,
      options: [target.capital, ...distractors.map(d => d.capital)].sort(() => rand() - 0.5)
    };
  }
  return {
    typeLabel: "FAMOUS LANDMARKS",
    visual: target.landmark,
    isFlag: false,
    prompt: "Which country is home to this famous landmark?",
    correct: target.name,
    options: [target.name, ...distractors.map(d => d.name)].sort(() => rand() - 0.5)
  };
}

function startSession() {
  locked = false;
  document.getElementById("quiz-area").classList.remove("hidden");
  document.getElementById("end-panel").classList.add("hidden");
  document.getElementById("feedback-bar").classList.add("hidden");

  document.querySelectorAll(".tab").forEach(b => b.classList.toggle("active", b.dataset.mode === mode));
  document.querySelectorAll(".sub-tab").forEach(b => b.classList.toggle("active", b.dataset.region === region));
  document.querySelectorAll(".topic-tab").forEach(b => b.classList.toggle("active", b.dataset.topic === topic));

  if (mode === "ENDLESS") {
    lives = 3;
    score = 0;
    streak = 0;
    nextEndlessQuestion();
  } else {
    const { dayKey } = getTodayInfo();
    const key = `${DAILY_PREFIX}${region}_${topic}`;
    let saved = JSON.parse(localStorage.getItem(key) || "null");
    if (!saved || saved.dayKey !== dayKey) {
      saved = { dayKey, qIndex: 0, score: 0, results: [], done: false };
      localStorage.setItem(key, JSON.stringify(saved));
    }
    dailyState = saved;
    if (dailyState.done) {
      showEndScreen();
    } else {
      nextDailyQuestion();
    }
  }
}

function nextEndlessQuestion() {
  locked = false;
  document.getElementById("feedback-bar").classList.add("hidden");
  document.getElementById("status-badge").textContent = `${"❤️".repeat(lives)} • SCORE: ${score}`;
  document.getElementById("best-label").innerHTML = `Best: <strong>${bestScore}</strong> 🏆`;
  currentQuestion = buildQuestion(Math.random);
  renderQuestion();
}

function nextDailyQuestion() {
  locked = false;
  const { dayIndex } = getTodayInfo();
  document.getElementById("feedback-bar").classList.add("hidden");
  document.getElementById("status-badge").textContent = `DAY #${dayIndex + 1} • ${dailyState.qIndex + 1}/${DAILY_COUNT}`;
  document.getElementById("best-label").innerHTML = `Score: <strong>${dailyState.score}/${DAILY_COUNT}</strong>`;

  const seedBase = (dayIndex + 1) * 1009 + (region + topic).split("").reduce((a, c) => a + c.charCodeAt(0), 0);
  const dayRand = seededRandom(seedBase);
  const shuffled = [...getPool()];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(dayRand() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }

  const target = shuffled[dailyState.qIndex % shuffled.length];
  const qRand = seededRandom(seedBase + dailyState.qIndex * 37);
  currentQuestion = buildQuestion(qRand, target);
  renderQuestion();
}


function renderQuestion() {
  document.getElementById("q-type").textContent = currentQuestion.typeLabel;
  const vis = document.getElementById("prompt-visual");

  if (currentQuestion.isFlag) {
    vis.className = "prompt-visual";
    const flagUrl = ["https://", "flagcdn.com", "/w160/", currentQuestion.flagCode, ".png"].join("");
    vis.innerHTML = `<img class="flag-img" src="${flagUrl}" alt="Country Flag" />`;
  } else {
    vis.className = "prompt-visual text-mode";
    vis.textContent = currentQuestion.visual;
  }

  document.getElementById("prompt-text").textContent = currentQuestion.prompt;

  const grid = document.getElementById("options-grid");
  grid.innerHTML = currentQuestion.options
    .map(opt => `<button class="opt-btn" data-val="${opt.replace(/"/g, "&quot;")}">${opt}</button>`)
    .join("");
}

document.getElementById("options-grid").addEventListener("click", (e) => {
  const btn = e.target.closest(".opt-btn");
  if (!btn || locked) return;
  locked = true;

  const chosen = btn.dataset.val;
  const isRight = chosen === currentQuestion.correct;
  const feedback = document.getElementById("feedback-bar");
  feedback.classList.remove("hidden");

  document.querySelectorAll(".opt-btn").forEach(b => {
    b.disabled = true;
    if (b.dataset.val === currentQuestion.correct) b.classList.add("correct");
    else if (b === btn && !isRight) b.classList.add("wrong");
  });

  if (mode === "ENDLESS") {
    if (isRight) {
      score += 1;
      streak += 1;
      if (score > bestScore) {
        bestScore = score;
        localStorage.setItem(BEST_KEY, String(bestScore));
      }
      feedback.textContent = `✅ Correct! Streak: ${streak} 🔥`;
      setTimeout(nextEndlessQuestion, 950);
    } else {
      lives -= 1;
      streak = 0;
      feedback.textContent = `❌ Answer: ${currentQuestion.correct}`;
      setTimeout(() => (lives > 0 ? nextEndlessQuestion() : showEndScreen()), 1250);
    }
  } else {
    dailyState.results.push(isRight);
    if (isRight) dailyState.score += 1;
    dailyState.qIndex += 1;
    if (dailyState.qIndex >= DAILY_COUNT) dailyState.done = true;
    localStorage.setItem(`${DAILY_PREFIX}${region}_${topic}`, JSON.stringify(dailyState));
    feedback.textContent = isRight ? "✅ Correct!" : `❌ Answer: ${currentQuestion.correct}`;
    setTimeout(() => (dailyState.done ? showEndScreen() : nextDailyQuestion()), 1100);
  }
});

function showEndScreen() {
  document.getElementById("quiz-area").classList.add("hidden");
  document.getElementById("end-panel").classList.remove("hidden");
  document.getElementById("share-btn").textContent = "Copy Score 📋";

  const playAgainBtn = document.getElementById("play-again-btn");
  const countdownWrap = document.getElementById("countdown-wrap");

  if (mode === "ENDLESS") {
    document.getElementById("status-badge").textContent = "GAME OVER";
    document.getElementById("end-title").textContent = `🏆 Final Score: ${score}`;
    document.getElementById("end-summary").textContent = `Personal Best: ${bestScore} • Region: ${region}`;
    playAgainBtn.classList.remove("hidden");
    countdownWrap.classList.add("hidden");
  } else {
    const { dayIndex } = getTodayInfo();
    const icons = dailyState.results.map(r => (r ? "🟩" : "🟥")).join("");
    document.getElementById("status-badge").textContent = `DAY #${dayIndex + 1} COMPLETE`;
    document.getElementById("end-title").textContent = `🌍 Daily 10 Score: ${dailyState.score}/${DAILY_COUNT}`;
    document.getElementById("end-summary").textContent = icons;
    playAgainBtn.classList.add("hidden");
    countdownWrap.classList.remove("hidden");
    startCountdown();
  }
}

document.getElementById("play-again-btn").addEventListener("click", startSession);

document.getElementById("share-btn").addEventListener("click", () => {
  let text = "";
  if (mode === "ENDLESS") {
    text = `White Panther Games Country & Flag Quiz (${region})\nScore: ${score} 🏆 (Best: ${bestScore})\n${window.location.origin}`;
  } else {
    const { dayIndex } = getTodayInfo();
    const boxes = dailyState.results.map(r => (r ? "🟩" : "🟥")).join("");
    text = `White Panther Games Daily 10 Flags #${dayIndex + 1} (${region}) ${dailyState.score}/${DAILY_COUNT}\n${boxes}\n${window.location.origin}`;
  }
  navigator.clipboard.writeText(text);
  document.getElementById("share-btn").textContent = "Copied! ✅";
});

document.querySelectorAll(".tab").forEach(btn => {
  btn.addEventListener("click", () => {
    mode = btn.dataset.mode;
    startSession();
  });
});

document.querySelectorAll(".sub-tab").forEach(btn => {
  btn.addEventListener("click", () => {
    region = btn.dataset.region;
    startSession();
  });
});

document.querySelectorAll(".topic-tab").forEach(btn => {
  btn.addEventListener("click", () => {
    topic = btn.dataset.topic;
    startSession();
  });
});

const helpModal = document.getElementById("help-modal");
const toggleHelp = (show) => helpModal.classList.toggle("hidden", !show);
document.getElementById("help-btn").addEventListener("click", () => toggleHelp(true));
document.getElementById("close-help").addEventListener("click", () => toggleHelp(false));
document.getElementById("start-playing-btn").addEventListener("click", () => toggleHelp(false));

if (!localStorage.getItem("wpg_country_seen_help")) {
  toggleHelp(true);
  localStorage.setItem("wpg_country_seen_help", "1");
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
startSession();
