# PROJECT_PROGRESS – G0368 DJ Puzzle (2D Rhythm, Hard)

1. **Project:** G0368 – DJ Puzzle. Arrange musical loops to produce the required rhythm.
2. **Requirements:** HTML5/CSS3/JS + Canvas, no dependencies; loop arranging, target rhythm, Test button, audio/visual feedback, obstacles, collisions, score, timer, win/lose, restart/next; exactly 4 levels (L1 static obstacles; L2 dual targets + moving hazard; L3 harder single target; L4 dual targets + moving hazard).
3. **Completed:** all features above, start/level-select/help/pause/complete/game-over/final screens, WebAudio synthesized sounds, keyboard + mouse + touch input, responsive canvas, localStorage level unlock.
4. **Partially completed:** none.
5. **Not implemented:** none required. Optional: music-theory polish, mobile layout tuning.
6. **Level status:** L1 (1 track, 1 locked slot, no hazard) – implemented. L2 (2 tracks, horizontal sweeper hazard) – implemented. L3 (1 track of 5 slots, 2 locked) – implemented. L4 (2 tracks, 2 locked, bouncing hazard) – implemented.
7. **Structure:** `index.html`, `style.css`, `game.js`, `README.md`, `PROJECT_PROGRESS.md`.
8. **Tech:** HTML5 Canvas, vanilla JS, WebAudio API, CSS3.
9. **Known issues:** code was syntax-checked with `node --check` only; it was NOT run in a browser in the authoring session. Verify by playing all four levels. Level data lives in the `LV` array in `game.js`.
10. **Next steps:** open index.html, play each level to confirm win/lose/restart, tune timers (`time`) and hazard speeds (`vx`,`vy` in `initLevel`) if too hard/easy, fix any bugs found.
