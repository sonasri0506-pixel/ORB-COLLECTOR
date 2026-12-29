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
  }
];
