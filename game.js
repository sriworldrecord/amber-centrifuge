// Amber Centrifuge - Core Game Loop & Main Menu

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

// UI Elements
const mainMenu = document.getElementById("mainMenu");
const instructionsPanel = document.getElementById("instructionsPanel");
const levelSelectPanel = document.getElementById("levelSelectPanel");
const playBtn = document.getElementById("playBtn");
const levelSelectBtn = document.getElementById("levelSelectBtn");
const instructionsBtn = document.getElementById("instructionsBtn");
const instructionsBackBtn = document.getElementById("instructionsBackBtn");
const levelBackBtn = document.getElementById("levelBackBtn");
const inGameMenuBtn = document.getElementById("inGameMenuBtn");
const levelButtons = document.querySelectorAll(".level-btn");

const state = {
  screen: "menu", // "menu" | "playing"
  currentLevel: 1,
  width: 0,
  height: 0,
  lastTime: 0,
  elapsed: 0,
  fps: 0,
  frameCount: 0,
  fpsTimer: 0,
  centrifugeAngle: 0,
  spinSpeed: 1.4,
  paused: false,
  keys: new Set(),
  pointer: { x: 0, y: 0, down: false },
  embers: [],
};

function initEmbers() {
  state.embers = Array.from({ length: 28 }, () => ({
    x: Math.random() * (state.width || window.innerWidth),
    y: Math.random() * (state.height || window.innerHeight),
    r: 1 + Math.random() * 2.5,
    vy: -12 - Math.random() * 22,
    alpha: 0.25 + Math.random() * 0.55,
  }));
}

function resizeCanvas() {
  const dpr = window.devicePixelRatio || 1;
  state.width = window.innerWidth;
  state.height = window.innerHeight;
  canvas.width = Math.floor(state.width * dpr);
  canvas.height = Math.floor(state.height * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function showOverlay(overlay) {
  mainMenu.classList.add("hidden");
  instructionsPanel.classList.add("hidden");
  levelSelectPanel.classList.add("hidden");
  if (overlay) overlay.classList.remove("hidden");
}

function startGame(level = state.currentLevel) {
  state.currentLevel = level;
  state.screen = "playing";
  state.paused = false;
  state.spinSpeed = 1.2 + (level - 1) * 0.6;
  showOverlay(null);
  inGameMenuBtn.classList.remove("hidden");
}

function returnToMenu() {
  state.screen = "menu";
  state.paused = false;
  inGameMenuBtn.classList.add("hidden");
  showOverlay(mainMenu);
}

function setupUI() {
  playBtn.addEventListener("click", () => startGame(state.currentLevel));
  instructionsBtn.addEventListener("click", () => showOverlay(instructionsPanel));
  levelSelectBtn.addEventListener("click", () => showOverlay(levelSelectPanel));
  instructionsBackBtn.addEventListener("click", () => showOverlay(mainMenu));
  levelBackBtn.addEventListener("click", () => showOverlay(mainMenu));
  inGameMenuBtn.addEventListener("click", returnToMenu);

  levelButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const level = Number(btn.dataset.level) || 1;
      startGame(level);
    });
  });
}

function setupInput() {
  window.addEventListener("keydown", (e) => {
    state.keys.add(e.code);
    if (e.code === "Space" && state.screen === "playing") {
      state.paused = !state.paused;
    }
    if (e.code === "Escape" && state.screen === "playing") {
      returnToMenu();
    }
  });

  window.addEventListener("keyup", (e) => {
    state.keys.delete(e.code);
  });

  canvas.addEventListener("pointermove", (e) => {
    state.pointer.x = e.clientX;
    state.pointer.y = e.clientY;
  });

  canvas.addEventListener("pointerdown", () => {
    state.pointer.down = true;
  });

  window.addEventListener("pointerup", () => {
    state.pointer.down = false;
  });
}

function update(dt) {
  // Floating amber embers
  for (const ember of state.embers) {
    ember.y += ember.vy * dt;
    if (ember.y < -10) {
      ember.y = state.height + 10;
      ember.x = Math.random() * state.width;
    }
  }

  if (state.screen === "playing" && state.paused) return;

  state.elapsed += dt;

  if (state.screen === "playing") {
    if (state.keys.has("ArrowUp") || state.keys.has("KeyW")) {
      state.spinSpeed = Math.min(8, state.spinSpeed + 2 * dt);
    }
    if (state.keys.has("ArrowDown") || state.keys.has("KeyS")) {
      state.spinSpeed = Math.max(0.2, state.spinSpeed - 2 * dt);
    }
  }

  state.centrifugeAngle += state.spinSpeed * dt;
}

function render() {
  const { width, height, centrifugeAngle } = state;
  const cx = width / 2;
  const cy = height / 2;
  const radius = Math.min(width, height) * 0.24;

  ctx.clearRect(0, 0, width, height);

  // Floating amber embers
  for (const ember of state.embers) {
    ctx.fillStyle = `rgba(255, 190, 75, ${ember.alpha})`;
    ctx.beginPath();
    ctx.arc(ember.x, ember.y, ember.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Outer centrifuge ring
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(centrifugeAngle);

  ctx.strokeStyle = "rgba(247, 173, 59, 0.35)";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.stroke();

  // Rotor arms & amber capsules
  const armCount = 6;
  for (let i = 0; i < armCount; i++) {
    const angle = (i * Math.PI * 2) / armCount;
    const x = Math.cos(angle) * radius;
    const y = Math.sin(angle) * radius;

    ctx.strokeStyle = "rgba(247, 173, 59, 0.25)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(x, y);
    ctx.stroke();

    ctx.fillStyle = "#f7ad3b";
    ctx.shadowColor = "#ff9900";
    ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.arc(x, y, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
  }

  // Core
  ctx.fillStyle = "#ffbf47";
  ctx.beginPath();
  ctx.arc(0, 0, 14, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();

  // HUD only when playing
  if (state.screen === "playing") {
    ctx.fillStyle = "rgba(247, 200, 115, 0.85)";
    ctx.font = "14px monospace";
    ctx.fillText(`AMBER CENTRIFUGE - LEVEL ${state.currentLevel}`, 20, 30);
    ctx.fillText(`FPS: ${state.fps} | RPM-ish: ${(state.spinSpeed * 9.55).toFixed(1)}`, 20, 52);
    ctx.fillText(`Controls: [W/S] Speed | [Space] ${state.paused ? "Resume" : "Pause"} | [Esc] Menu`, 20, 74);
  }
}

function gameLoop(timestamp) {
  if (!state.lastTime) state.lastTime = timestamp;
  const dt = Math.min((timestamp - state.lastTime) / 1000, 0.1);
  state.lastTime = timestamp;

  state.frameCount++;
  state.fpsTimer += dt;
  if (state.fpsTimer >= 0.5) {
    state.fps = Math.round(state.frameCount / state.fpsTimer);
    state.frameCount = 0;
    state.fpsTimer = 0;
  }

  update(dt);
  render();

  requestAnimationFrame(gameLoop);
}

function init() {
  resizeCanvas();
  initEmbers();
  window.addEventListener("resize", resizeCanvas);
  setupUI();
  setupInput();
  requestAnimationFrame(gameLoop);
}

init();
