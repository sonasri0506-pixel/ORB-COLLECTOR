const CONFIG = {
  CANVAS_WIDTH: 960,
  CANVAS_HEIGHT: 600,
  TITLE: "ORB COLLECTOR",
  TOTAL_LEVELS: 5,
  MAX_DELTA_TIME: 0.033,
  PLAYER: {
    RADIUS: 12,
    SPEED: 220,
    START_X: 120,
    START_Y: 300
  },
  HAZARD: {
    RADIUS: 40,
    PULSE_SPEED: 4,
    PULSE_AMPLITUDE: 4
  },
  STATES: {
    MENU: "MENU",
    PLAYING: "PLAYING",
    PAUSED: "PAUSED",
    WIN: "WIN",
    LOSE: "LOSE"
  },
  COLORS: {
    BACKGROUND: "#10172b",
    TITLE: "#e8eefc",
    SUBTEXT: "#9fb3d9",
    ACCENT: "#5ce1e6",
    PLAYER: "#5ce1e6",
    PLAYER_OUTLINE: "#ffffff",
    HAZARD_CORE: "#ff4d6d",
    HAZARD_GLOW: "rgba(255, 77, 109, 0.35)",
    OVERLAY: "rgba(11, 16, 32, 0.72)"
  }
};
