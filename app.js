const arena = document.querySelector("#arena");
const target = document.querySelector("#target");
const startButton = document.querySelector("#start-button");
const readyPanel = document.querySelector("#arena-ready");
const readyTitle = document.querySelector("#ready-title");
const readyCopy = document.querySelector("#ready-copy");
const countdown = document.querySelector("#arena-countdown");
const hint = document.querySelector("#arena-hint");
const durationSelect = document.querySelector("#duration");
const scoreElement = document.querySelector("#score");
const hitCountElement = document.querySelector("#hit-count");
const accuracyElement = document.querySelector("#accuracy");
const reactionElement = document.querySelector("#reaction");
const bestScoreElement = document.querySelector("#best-score");
const scoreProgress = document.querySelector("#score-progress");
const roundLabel = document.querySelector("#round-label");
const sizeButtons = [...document.querySelectorAll("[data-size]")];

const BEST_SCORE_KEY = "flick-best-score";
const targetSizes = { small: 36, medium: 56, large: 76 };
const state = {
  active: false,
  score: 0,
  hits: 0,
  misses: 0,
  reactions: [],
  startedAt: 0,
  endsAt: 0,
  duration: Number(durationSelect.value),
  timer: null,
  targetSize: "medium",
  bestScore: readBestScore(),
};

function readBestScore() {
  try {
    const savedScore = Number(localStorage.getItem(BEST_SCORE_KEY));
    return Number.isFinite(savedScore) && savedScore > 0 ? savedScore : 0;
  } catch (error) {
    console.warn("Could not read the saved best score.", error);
    return 0;
  }
}

function saveBestScore(score) {
  try {
    localStorage.setItem(BEST_SCORE_KEY, String(score));
  } catch (error) {
    console.warn("Could not save the best score.", error);
  }
}

function updateStats() {
  const attempts = state.hits + state.misses;
  const accuracy = attempts ? Math.round((state.hits / attempts) * 100) : null;
  const averageReaction = state.reactions.length
    ? Math.round(state.reactions.reduce((sum, time) => sum + time, 0) / state.reactions.length)
    : null;

  scoreElement.textContent = state.score.toLocaleString();
  hitCountElement.textContent = state.hits;
  accuracyElement.textContent = accuracy === null ? "—" : accuracy;
  reactionElement.textContent = averageReaction === null ? "—" : averageReaction;
  bestScoreElement.textContent = state.bestScore ? state.bestScore.toLocaleString() : "—";
  scoreProgress.style.width = `${Math.min((state.score / Math.max(state.bestScore, 100)) * 100, 100)}%`;
}

function placeTarget() {
  const bounds = arena.getBoundingClientRect();
  const size = targetSizes[state.targetSize];
  const padding = size / 2 + 14;
  const x = padding + Math.random() * Math.max(0, bounds.width - padding * 2);
  const y = padding + Math.random() * Math.max(0, bounds.height - padding * 2);

  target.style.left = `${x}px`;
  target.style.top = `${y}px`;
  target.classList.toggle("size-small", state.targetSize === "small");
  target.classList.toggle("size-large", state.targetSize === "large");
  target.hidden = false;
  target.dataset.appearedAt = String(performance.now());
}

function finishRound() {
  if (!state.active) return;
  state.active = false;
  window.clearInterval(state.timer);
  target.hidden = true;
  readyPanel.hidden = false;
  countdown.textContent = "00";
  hint.textContent = "ROUND COMPLETE";
  readyTitle.textContent = "Nice work. Reset and go again.";
  const accuracy = state.hits + state.misses
    ? `${Math.round((state.hits / (state.hits + state.misses)) * 100)}%`
    : "no shots";
  readyCopy.textContent = `${state.hits} hits · ${state.score.toLocaleString()} points · ${accuracy} accuracy`;
  startButton.querySelector("span").textContent = "Play again";

  if (state.score > state.bestScore) {
    state.bestScore = state.score;
    saveBestScore(state.bestScore);
    updateStats();
  }
}

function updateCountdown() {
  const remaining = Math.max(0, state.endsAt - performance.now());
  countdown.textContent = String(Math.ceil(remaining / 1000)).padStart(2, "0");
  if (remaining <= 0) finishRound();
}

function startRound() {
  if (state.active) return;
  state.duration = Number(durationSelect.value);
  state.active = true;
  state.score = 0;
  state.hits = 0;
  state.misses = 0;
  state.reactions = [];
  state.startedAt = performance.now();
  state.endsAt = state.startedAt + state.duration * 1000;

  readyPanel.hidden = true;
  hint.textContent = "CLICK THE TARGET";
  roundLabel.innerHTML = `ROUND 01 <span>/</span> ${state.duration} SEC`;
  updateStats();
  placeTarget();
  updateCountdown();
  state.timer = window.setInterval(updateCountdown, 100);
}

target.addEventListener("click", (event) => {
  event.stopPropagation();
  if (!state.active) return;

  const reactionTime = performance.now() - Number(target.dataset.appearedAt);
  state.reactions.push(reactionTime);
  state.hits += 1;
  state.score += Math.max(50, Math.round(1000 - reactionTime));
  updateStats();
  placeTarget();
});

arena.addEventListener("click", (event) => {
  if (!state.active || event.target.closest("#target")) return;
  state.misses += 1;
  updateStats();
});

startButton.addEventListener("click", startRound);

sizeButtons.forEach((button) => {
  button.addEventListener("click", () => {
    if (state.active) return;
    state.targetSize = button.dataset.size;
    sizeButtons.forEach((sizeButton) => {
      const selected = sizeButton === button;
      sizeButton.classList.toggle("selected", selected);
      sizeButton.setAttribute("aria-pressed", String(selected));
    });
  });
});

durationSelect.addEventListener("change", () => {
  if (!state.active) {
    roundLabel.innerHTML = `ROUND 01 <span>/</span> ${durationSelect.value} SEC`;
    countdown.textContent = String(durationSelect.value).padStart(2, "0");
  }
});

document.addEventListener("keydown", (event) => {
  if (event.code === "Space" && !state.active && event.target === document.body) {
    event.preventDefault();
    startRound();
  }
});

countdown.textContent = String(state.duration).padStart(2, "0");
updateStats();
