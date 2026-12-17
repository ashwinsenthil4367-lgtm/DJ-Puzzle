
# 🎧 DJ Puzzle (G0368)

A 2D rhythm-based puzzle game where players arrange musical loop tiles to recreate target rhythms, overcome obstacles, and complete challenging levels within a limited time.

**Arrange the loops. Match the rhythm. Beat the challenge!**

---

## 🎮 About the Game

DJ Puzzle is a browser-based rhythm puzzle game built using HTML5, CSS3, and Vanilla JavaScript.

The main objective is to arrange musical loop tiles in the correct sequence to match the target rhythm displayed on the game board.

Players must use logical thinking and timing to complete each level while managing their attempts and avoiding moving obstacles.

## ✨ Features

- **Four Progressive Levels:** Play through four levels with increasing difficulty.
- **Rhythm Matching:** Arrange musical loop tiles to recreate target patterns.
- **Multiple Tracks:** Work with different musical tracks, including drums, bass, and lead.
- **Interactive Gameplay:** Select, drag, and place tiles on the game board.
- **Locked Slots:** Work around fixed tile positions.
- **Moving Hazards:** Avoid obstacles that can remove unlocked tiles.
- **Audio Feedback:** Enjoy synthesized sound effects using the Web Audio API.
- **Sound Toggle:** Turn game audio on or off from the in-game control bar.
- **Automatic Pause:** An active level pauses when the browser tab becomes hidden.
- **Scoring System:** Earn points for successfully completing levels.
- **Timer and Attempts:** Complete challenges within the available time and attempts.
- **Keyboard Controls:** Use keyboard shortcuts for convenient gameplay.
- **Pause and Restart:** Pause the game or restart the current level.
- **Level Progression:** Unlock new levels by completing previous ones.
- **Progress Saving:** Save unlocked level progress using Local Storage.
- **Responsive Interface:** Play using a canvas-based game interface.

## 🕹️ How to Play

1. Start the game and select an available level.
2. Observe the target rhythm displayed above the tracks.
3. Select the required musical tiles.
4. Place the tiles into their correct slots.
5. Match the target rhythm across all tracks.
6. Test your mix to check your arrangement.
7. Complete the level before the timer runs out.

Avoid moving hazards and manage your available attempts carefully.

## 🎛️ Game Controls

| Action | Control |
|---|---|
| Select a tile | Click a tile |
| Place a tile | Click a slot |
| Move tiles | Drag and drop |
| Remove a tile | Right-click or drag outside |
| Select tiles | Keys 1–7 |
| Navigate slots | Arrow keys |
| Place selected tile | Enter |
| Remove placed tile | Backspace / Delete |
| Test the mix | T |
| Pause / Resume | P or Esc |
| Restart level | R |

## 🏆 Levels

| Level | Name | Challenge |
|---|---|---|
| 1 | First Groove | Basic rhythm matching with a locked slot |
| 2 | Two Decks | Multiple tracks with a moving horizontal hazard |
| 3 | Loop Lab | More slots and additional locked positions |
| 4 | Headliner | Multiple tracks with a bouncing hazard |

Each level introduces additional challenges and requires players to plan their tile arrangements carefully.

## 🛠️ Technologies Used

| Technology | Purpose |
|---|---|
| HTML5 | Game structure and canvas element |
| CSS3 | Styling, layout, and responsive interface |
| JavaScript | Game logic, interactions, scoring, and level management |
| HTML5 Canvas API | 2D game rendering |
| Web Audio API | Procedurally generated sounds and sound effects |
| Local Storage API | Saving unlocked level progress |

**Dependencies:** No external libraries or frameworks.

## 📁 Project Structure

```text
DJ-Puzzle/
│
├── index.html
├── style.css
├── game.js
├── README.md
└── PROJECT_PROGRESS.md
```

## 🚀 How to Run the Project

DJ Puzzle runs directly in a modern web browser.

1. Clone or download this repository.
2. Extract the downloaded ZIP file if necessary.
3. Open the project folder.
4. Locate `index.html`.
5. Open `index.html` in a modern web browser.
6. Start playing!

No backend server or external dependencies are required.

## 🧰 Troubleshooting

- **No sound:** Start the game by clicking a menu button. Browsers generally require a user interaction before audio can play.
- **Progress not retained:** Level unlocks are saved in the browser's Local Storage. Use the same browser and site context to retain that progress.
- **Game board sizing:** The canvas scales to fit the available browser window while preserving its original proportions.
- **Unexpected gameplay behavior:** Refresh the page and retry the affected level. Check the browser developer console for JavaScript errors when reporting a bug.

## 📌 Project Details

| Property | Details |
|---|---|
| Project ID | G0368 |
| Project Name | DJ Puzzle |
| Game Type | 2D Rhythm Puzzle |
| Difficulty | Hard |
| Platform | Web Browser |
| Architecture | Client-side application |
| Technologies | HTML5, CSS3, JavaScript |
| Dependencies | None |

## 🔮 Future Improvements

Possible enhancements for future versions include:

- Additional levels and rhythm patterns.
- Improved touch-screen gameplay.
- More musical combinations.
- Additional sound effects and visual animations.
- Enhanced scoring and difficulty options.

## 📄 License

This project is developed as part of a personal game development project.

---

**DJ Puzzle – Arrange the loops. Match the rhythm. Beat the challenge!** 🎧


## Audio and Focus Behavior

Use the **Sound: On/Off** button in the game control bar to enable or mute synthesized game audio. The selected sound state applies to gameplay sound effects and rhythm playback during the current page session.

When an active level is open, switching to another browser tab automatically pauses the game. Use the on-screen Resume button or the pause shortcut to continue.
