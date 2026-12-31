const scoreValEl = document.getElementById('score-val');
const bestValEl = document.getElementById('best-val');
const timerBarEl = document.getElementById('timer-bar');
const questionTextEl = document.getElementById('question-text');
const userAnswerEl = document.getElementById('user-answer');
const overlayEl = document.getElementById('overlay');
const overlayTitleEl = document.getElementById('overlay-title');
const overlayDescEl = document.getElementById('overlay-desc');
const startBtnEl = document.getElementById('start-btn');
const muteBtnEl = document.getElementById('mute-btn');

let score = 0;
let bestScore = localStorage.getItem('speed_math_best') || 0;
bestValEl.textContent = bestScore;

let currentAnswer = 0;
let userInput = '';
let gameActive = false;
let timeLeft = 100;
let timerInterval = null;
let isMuted = false;

// Web Audio API Setup
let audioCtx = null;

function initAudio() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
}

function playSound(type) {
  if (isMuted || !audioCtx) return;
  
  try {
    if (audioCtx.state === 'suspended') {
      audioCtx.resume();
    }

    const osc = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();
    osc.connect(gainNode);
    gainNode.connect(audioCtx.destination);

    const now = audioCtx.currentTime;

    if (type === 'score') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(440, now);
      osc.frequency.exponentialRampToValueAtTime(880, now + 0.15);
      gainNode.gain.setValueAtTime(0.3, now);
      gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.15);
      osc.start(now);
      osc.stop(now + 0.15);
    } else if (type === 'hit') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.exponentialRampToValueAtTime(110, now + 0.2);
      gainNode.gain.setValueAtTime(0.3, now);
      gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.2);
      osc.start(now);
      osc.stop(now + 0.2);
    } else if (type === 'gameover') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(300, now);
      osc.frequency.linearRampToValueAtTime(100, now + 0.5);
      gainNode.gain.setValueAtTime(0.4, now);
      gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.5);
      osc.start(now);
      osc.stop(now + 0.5);
    }
  } catch (e) {
    console.error('Audio error:', e);
  }
}

muteBtnEl.addEventListener('click', () => {
  isMuted = !isMuted;
  muteBtnEl.textContent = isMuted ? '🔇' : '🔊';
});

function generateQuestion() {
  const ops = ['+', '-', '*'];
  const op = ops[Math.floor(Math.random() * ops.length)];
  let num1, num2;

  if (op === '+') {
    num1 = Math.floor(Math.random() * 50) + 1;
    num2 = Math.floor(Math.random() * 50) + 1;
    currentAnswer = num1 + num2;
  } else if (op === '-') {
    num1 = Math.floor(Math.random() * 50) + 1;
    num2 = Math.floor(Math.random() * 50) + 1;
    if (num1 < num2) {
      let temp = num1;
      num1 = num2;
      num2 = temp;
    }
    currentAnswer = num1 - num2;
  } else {
    num1 = Math.floor(Math.random() * 12) + 1;
    num2 = Math.floor(Math.random() * 12) + 1;
    currentAnswer = num1 * num2;
  }

  questionTextEl.textContent = `${num1} ${op === '*' ? '×' : op} ${num2} = ?`;
  userInput = '';
  userAnswerEl.textContent = userInput;
}

function startGame() {
  initAudio();
  score = 0;
  scoreValEl.textContent = score;
  gameActive = true;
  overlayEl.classList.remove('active');
  startBtnEl.blur();
  timeLeft = 100;
  generateQuestion();
  startTimer();
}

function startTimer() {
  clearInterval(timerInterval);
  const drainRate = 100 / (Math.max(3, 10 - Math.floor(score / 5)) * 10);
  
  timerInterval = setInterval(() => {
    timeLeft -= drainRate;
    timerBarEl.style.width = `${Math.max(0, timeLeft)}%`;

    if (timeLeft < 30) {
      timerBarEl.style.backgroundColor = 'var(--accent-red)';
    } else {
      timerBarEl.style.backgroundColor = 'var(--accent-green)';
    }

    if (timeLeft <= 0) {
      endGame();
    }
  }, 100);
}

function submitAnswer() {
  if (!gameActive) return;
  
  if (userInput === '' || isNaN(parseInt(userInput))) return;

  if (parseInt(userInput) === currentAnswer) {
    score++;
    scoreValEl.textContent = score;
    playSound('score');
    if (score > bestScore) {
      bestScore = score;
      bestValEl.textContent = bestScore;
      localStorage.setItem('speed_math_best', bestScore);
    }
    timeLeft = 100;
    generateQuestion();
    startTimer();
  } else {
    playSound('hit');
    timeLeft -= 20;
    userInput = '';
    userAnswerEl.textContent = userInput;
  }
}

function endGame() {
  gameActive = false;
  clearInterval(timerInterval);
  playSound('gameover');
  overlayTitleEl.textContent = 'Game Over';
  overlayDescEl.innerHTML = `You solved <strong>${score}</strong> equations!`;
  startBtnEl.textContent = 'PLAY AGAIN';
  overlayEl.classList.add('active');
}

// Input handling
document.querySelectorAll('.num-btn').forEach(btn => {
  btn.addEventListener('click', (e) => {
    if (!gameActive) return;
    const val = btn.getAttribute('data-val');
    if (val === '-') {
      if (userInput.startsWith('-')) {
        userInput = userInput.slice(1);
      } else {
        userInput = '-' + userInput;
      }
    } else {
      if (userInput.length < 6) {
        userInput += val;
      }
    }
    userAnswerEl.textContent = userInput;
  });
});

document.getElementById('btn-del').addEventListener('click', () => {
  if (!gameActive) return;
  userInput = userInput.slice(0, -1);
  userAnswerEl.textContent = userInput;
});

document.getElementById('btn-submit').addEventListener('click', () => {
  submitAnswer();
});

window.addEventListener('keydown', (e) => {
  if (!gameActive) {
    if (e.key === 'Enter' || e.key === ' ') {
       e.preventDefault();
      startGame();
    }
    return;
  }

  if ((e.key >= '0' && e.key <= '9') || e.key === '-') {
    if (userInput.length < 6) {
      userInput += e.key;
      userAnswerEl.textContent = userInput;
    }
  } else if (e.key === 'Backspace') {
    userInput = userInput.slice(0, -1);
    userAnswerEl.textContent = userInput;
  } else if (e.key === 'Enter' || e.key === 'NumpadEnter') {
    e.preventDefault();
    submitAnswer();
  }
});

startBtnEl.addEventListener('click', startGame);
