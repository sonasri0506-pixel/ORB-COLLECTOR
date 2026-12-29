const CANVAS_WIDTH = 960;
const CANVAS_HEIGHT = 600;

window.addEventListener("DOMContentLoaded", () => {
  const canvas = document.getElementById("gameCanvas");
  if (!canvas) {
    return;
  }

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    return;
  }

  ctx.fillStyle = "#080d1e";
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  ctx.fillStyle = "#29d8ff";
  ctx.font = "bold 56px system-ui, -apple-system, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.shadowColor = "rgba(41, 216, 255, 0.6)";
  ctx.shadowBlur = 18;
  ctx.fillText("ORB COLLECTOR", CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 - 16);

  ctx.shadowBlur = 0;
  ctx.fillStyle = "#9fb8d9";
  ctx.font = "18px system-ui, -apple-system, sans-serif";
  ctx.fillText("G0118 — Phase 01 Initialized", CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 + 36);
});
