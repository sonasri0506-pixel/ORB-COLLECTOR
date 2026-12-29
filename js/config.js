const CONFIG = {
  CANVAS_WIDTH: 960,
  CANVAS_HEIGHT: 600,
  TITLE: "ORB COLLECTOR",
  TOTAL_LEVELS: 5,
  LEVEL_TIME_LIMIT: 45,
  STORAGE_KEY: "orb_collector_progress_v1",
  MAX_DELTA_TIME: 0.033,
  PLAYER: {
    RADIUS: 12,
    SPEED: 220,
    START_X: 120,
    START_Y: 300,
    LIVES: 3,
    INVULNERABILITY_DURATION: 1.5
  },
  HAZARD: {
    RADIUS: 40,
    PULSE_SPEED: 4,
    PULSE_AMPLITUDE: 4
  },
  ORB: {
    RADIUS: 9,
    COUNT: 4,
    POINTS: 100,
    MIN_ORBIT_RADIUS: 110,
    MAX_ORBIT_RADIUS: 230,
    BASE_ANGULAR_SPEED: 1.1
  },
  FLOATING_TEXT: {
    DURATION: 0.75,
    RISE_SPEED: 36
  },
  VISUALS: {
    STAR_COUNT: 70,
    TRAIL_LENGTH: 12,
    MAX_PARTICLES: 200,
    PARTICLES_PER_ORB: 14
  },
  STATES: {
    MENU: "MENU",
    HELP: "HELP",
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
    ORB_CORE: "#ffd166",
    ORB_GLOW: "rgba(255, 209, 102, 0.3)",
    ORBIT_RING: "rgba(159, 179, 217, 0.15)",
    WALL_FILL: "#243254",
    WALL_STROKE: "#4c669e",
    OVERLAY: "rgba(11, 16, 32, 0.72)"
  }
};
