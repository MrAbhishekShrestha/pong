# Pong (Functional Reactive Programming)

<img src="assets/pong.png" width="650" alt="Pong game screenshot" />

## About

A single-player Pong game built with TypeScript, RxJS and SVG.

- You control the right paddle with `ArrowUp` and `ArrowDown`
- The left paddle is an AI opponent that tracks the ball
- Ball bounce physics include extra speed when hitting the top quarter of a paddle
- First to **7 points** wins, then click to restart

This project uses functional reactive programming to keep the game state immutable and driven by RxJS streams.

## Features

- Smooth animation with an interval-based observable game loop
- Keyboard input handled via merged RxJS observables
- Game state updated purely with `scan()` and a reducer function
- SVG-based rendering for paddles, ball, and score display
- Restart prompt shown after win/loss

## Run locally

From the project root:

1. `npm install`
2. `npm run build`
   - This compiles `pong.ts` into `dist/pong.js`
3. In another terminal, run:
   - `npx http-server . -p 8080`
4. Open `http://localhost:8080`

## Deployment

This is a static web app, so no backend server is required.

Just deploy the following files/folders to GitHub Pages or any static host:

- `index.html`
- `style.css`
- `dist/pong.js`
- optional: `dist/*.map`

## Notes

See the full development write-up in [REPORT.md](REPORT.md).
