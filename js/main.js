window.addEventListener("DOMContentLoaded", () => {
  const canvas = document.getElementById("gameCanvas");
  if (!canvas) {
    return;
  }

  const game = new Game(canvas);
  game.init();
});
