(() => {
  "use strict";

  /**
   * Configurable level data for DJ Puzzle.
   * Kept separate from gameplay logic for easy extension.
   */
  window.DJ_LEVELS = [
    {
      id: 1,
      name: "First Groove",
      bpm: 110,
      timeLimit: 90,
      target: 1200,
      moves: 25,
      tracks: ["KICK", "SNARE", "HAT", "SYNTH"],
      targetRhythm: [
        [1, 0, 1, 0],
        [0, 1, 0, 1],
        [1, 1, 1, 1],
        [1, 0, 0, 1]
      ],
      lockedSlots: [],
      additionalTiles: ["BASS", "SYNTH", "DRUM", "VOCAL"],
      hazardType: "NONE"
    },
    {
      id: 2,
      name: "Two Decks",
      bpm: 125,
      timeLimit: 100,
      target: 1800,
      moves: 25,
      tracks: ["KICK", "SNARE", "HAT", "SYNTH"],
      targetRhythm: [
        [1, 0, 1, 1],
        [0, 1, 0, 1],
        [1, 1, 0, 1],
        [1, 0, 1, 0]
      ],
      lockedSlots: [
        { r: 3, c: 3 }
      ],
      additionalTiles: ["BASS", "SYNTH", "DRUM", "VOCAL", "FX"],
      hazardType: "LOCKED_SLOTS"
    },
    {
      id: 3,
      name: "Loop Lab",
      bpm: 140,
      timeLimit: 120,
      target: 2500,
      moves: 22,
      tracks: ["KICK", "SNARE", "HAT", "SYNTH"],
      targetRhythm: [
        [1, 1, 0, 1],
        [0, 1, 1, 0],
        [1, 0, 1, 1],
        [0, 1, 0, 1]
      ],
      lockedSlots: [
        { r: 1, c: 1 },
        { r: 5, c: 5 }
      ],
      additionalTiles: ["BASS", "SYNTH", "DRUM", "VOCAL", "FX"],
      hazardType: "STATIC_INTERFERENCE"
    },
    {
      id: 4,
      name: "Headliner",
      bpm: 160,
      timeLimit: 130,
      target: 3400,
      moves: 20,
      tracks: ["KICK", "SNARE", "HAT", "SYNTH"],
      targetRhythm: [
        [1, 0, 1, 1],
        [1, 1, 0, 1],
        [1, 1, 1, 0],
        [0, 1, 1, 1]
      ],
      lockedSlots: [
        { r: 1, c: 5 },
        { r: 3, c: 3 },
        { r: 5, c: 1 }
      ],
      additionalTiles: ["BASS", "SYNTH", "DRUM", "VOCAL", "FX"],
      hazardType: "TEMPO_SURGE"
    }
  ];
})();
