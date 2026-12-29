// Amber Centrifuge - Core Game Loop & Canvas Setup

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const state = {
  width: 0,
  height: 0,
  lastTime: 0,
  elapsed: 0,
  fps: 0,
  frameCount: 0,
  fpsTimer: 0,
  centrifugeAngle: 0,
  spinSpeed: 1.4, // radians per second
  paused: false,
  keys: new Set(),
  pointer: { x: 0, y: 0, down: false },
};

function resizeCanvas() {
  const dpr = window.devicePixelRatio || 1;
  state.width = window.innerWidth;
  state.height = window.innerHeight;
  canvas.width = Math.floor(state.width * dpr);
  canvas.height = Math.floor(state.height * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function setupInput() {
  window.addEventListener("keydown", (e) => {
    state.keys.add(e.code);
    if (e.code === "Space") {
      state.paused = !state.paused;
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
  if (state.paused) return;

  state.elapsed += dt;

  // Adjust spin speed with Up/Down or W/S keys
  if (state.keys.has("ArrowUp") || state.keys.has("KeyW")) {
    state.spinSpeed = Math.min(8, state.spinSpeed + 2 * dt);
  }
  if (state.keys.has("ArrowDown") || state.keys.has("KeyS")) {
    state.spinSpeed = Math.max(0.2, state.spinSpeed - 2 * dt);
  }

  state.centrifugeAngle += state.spinSpeed * dt;
}

function render() {
  const { width, height, centrifugeAngle } = state;
  const cx = width / 2;
  const cy = height / 2;
  const radius = Math.min(width, height) * 0.24;

  ctx.clearRect(0, 0, width, height);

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

  // HUD
  ctx.fillStyle = "rgba(247, 200, 115, 0.85)";
  ctx.font = "14px monospace";
  ctx.fillText(`AMBER CENTRIFUGE`, 20, 30);
  ctx.fillText(`FPS: ${state.fps} | RPM-ish: ${(state.spinSpeed * 9.55).toFixed(1)}`, 20, 52);
  ctx.fillText(`Controls: [W/S or Up/Down] Speed | [Space] ${state.paused ? "Resume" : "Pause"}`, 20, 74);
}

function gameLoop(timestamp) {
  if (!state.lastTime) state.lastTime = timestamp;
  const dt = Math.min((timestamp - state.lastTime) / 1000, 0.1);
  state.lastTime = timestamp;

  // FPS counter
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
  window.addEventListener("resize", resizeCanvas);
  setupInput();
  requestAnimationFrame(gameLoop);
}

init();
