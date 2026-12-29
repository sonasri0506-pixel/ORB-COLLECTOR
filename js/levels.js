const Levels = [
  {
    level: 1,
    timeLimit: 60,
    hint: "Collect 2 open orbs, then 2 more appear behind the walls!",
    step2Hint: "2 more orbs appeared behind the walls!",
    walls: [
      { x: 250, y: 150, width: 24, height: 110 },
      { x: 686, y: 340, width: 24, height: 110 },
      { x: 410, y: 105, width: 140, height: 22 },
      { x: 410, y: 473, width: 140, height: 22 }
    ],
    steps: [
      [
        { orbitRadius: 130, angle: 0, angularSpeed: 1.0 },
        { orbitRadius: 130, angle: Math.PI, angularSpeed: 1.0 }
      ],
      [
        { orbitRadius: 210, angle: Math.PI / 2, angularSpeed: -0.95 },
        { orbitRadius: 210, angle: (Math.PI * 3) / 2, angularSpeed: -0.95 }
      ]
    ]
  },
  {
    level: 2,
    timeLimit: 60,
    dualTargetWindow: 4,
    hint: "Collect each linked pair within 4s or the pair respawns!",
    walls: [
      { x: 260, y: 180, width: 22, height: 90 },
      { x: 678, y: 330, width: 22, height: 90 }
    ],
    movingBlockers: [
      {
        x: 360,
        y: 120,
        width: 110,
        height: 22,
        vx: 140,
        vy: 0,
        minX: 220,
        maxX: 740,
        minY: 120,
        maxY: 142
      }
    ],
    steps: [
      [
        { orbitRadius: 125, angle: 0, angularSpeed: 1.05 },
        { orbitRadius: 125, angle: Math.PI, angularSpeed: 1.05 }
      ],
      [
        { orbitRadius: 175, angle: Math.PI / 3, angularSpeed: -1.1 },
        { orbitRadius: 175, angle: (Math.PI * 4) / 3, angularSpeed: -1.1 }
      ],
      [
        { orbitRadius: 220, angle: Math.PI / 2, angularSpeed: 1.15 },
        { orbitRadius: 220, angle: (Math.PI * 3) / 2, angularSpeed: 1.15 }
      ]
    ]
  },
  {
    level: 3,
    timeLimit: 55,
    hint: "Watch for the warning ring before the core expands!",
    hazard: {
      minRadius: 40,
      maxRadius: 80,
      cycleDuration: 4,
      warningDuration: 0.7
    },
    walls: [
      { x: 240, y: 140, width: 22, height: 100 },
      { x: 698, y: 360, width: 22, height: 100 }
    ],
    steps: [
      [
        { orbitRadius: 120, angle: 0, angularSpeed: 1.1 },
        { orbitRadius: 120, angle: Math.PI / 2, angularSpeed: 1.1 },
        { orbitRadius: 120, angle: Math.PI, angularSpeed: 1.1 },
        { orbitRadius: 120, angle: (Math.PI * 3) / 2, angularSpeed: 1.1 },
        { orbitRadius: 205, angle: Math.PI / 4, angularSpeed: -0.95 },
        { orbitRadius: 205, angle: (Math.PI * 3) / 4, angularSpeed: -0.95 },
        { orbitRadius: 205, angle: (Math.PI * 5) / 4, angularSpeed: -0.95 },
        { orbitRadius: 205, angle: (Math.PI * 7) / 4, angularSpeed: -0.95 }
      ]
    ]
  }
];
