# Tanque arrojador de esferas

By Gabriel De Ornelas from \Tripiante\

A tank on a floor with walls and boxes throwing spheres at targets. The example uses the FixedFunction (FF) module, so no shader code appears in the example. The code shows the game loop that drives the animation, a scene tree for the tank, three cameras, billboards, and a HUD.

## Requirements

Node.js 18 or later (tested with Node 24)

npm

A browser with WebGL2 support

## Run

Install the dependencies. This is the only step that needs a network connection.

```
npm install
```

Start the development server.

```
npm run dev
```

Open `http://localhost:5173` in your browser.

## Controls

Press `W` or `S` to move the tank forward and backward.

Press `A` or `D` to rotate the Tank left and right.

Press `←` or `→` to rotate the canion left and right.

Press `↑` or `↓` to change the shooting angle of the canion.

Press `1`, `2` or `3` to change the power of shooting, or `F` to increase the power of shooting.

Press `Space` to shoot.

Press `C` to change the camera (third person, top-down, or from the cannon).

Press `V` to change the skin of the tank.

Press `R` to restart.

The audio starts with the first key press, because browsers block sound until the user interacts with the page.

## Game loop

Each frame runs three steps in this order:

`procesarAcciones` reads the keys that were pressed once (camera, color, power, shoot, restart).

`actualizar(dt)` changes the state of the tank, the bullet and the targets according to the action that was played.

`render` draws the scene.

`dt` is the time since the last frame, in seconds. The value is clamped to 0.1 s. A hidden tab does not make the tank jump when the tab becomes visible again. The speeds are in units per second (radians per second for the turns). The tank moves at the same speed on a 60 Hz display and on a 120 Hz display.

`actualizar` never calls WebGL and `render` never changes the state.

## Other commands

| Command           | Action                                          |
| ----------------- | ----------------------------------------------- |
| `npm run build`   | Type-check with `tsc` and build to `dist/`      |
| `npm run preview` | Serve the built `dist/` folder locally          |

## Project layout

```
## Project layout

```
index.html                          page markup
src/main.ts                         WebGL setup, the canvas, and the game loop
src/input.ts                        keyboard: held keys and one-time actions
src/estado.ts                       game state and actualizar(dt)
src/render.ts                       sky, opaque world, billboards, and HUD drawing
src/sonido.ts                       music and sound effects
src/tipos.ts                        shared interfaces (State, Nodo, Obstaculo, Arbusto)
src/style.css                       page and canvas styles
src/constantes/elementosEscena.ts   sizes, physics values, obstacle and bush lists
src/constantes/figuras.ts           sphere and cylinder generators, vertex layout
src/constantes/vertices.ts          floor, cube and quad meshes
src/constantes/visuales.ts          colors, canvas size, HUD space, cameras
src/escena/escena.ts                builds and updates the three trees (world, billboards, HUD)
src/escena/mundo.ts                 floor, boxes and walls, targets, bullet in flight
src/escena/tanque.ts                tank hierarchy: chassis, wheels, turret, cannon
src/escena/vegetacion.ts            bushes and grass as cylindrical billboards
src/escena/interfaz.ts              HUD: camera, score, power, crosshair, and text
src/gl/pipeline.ts                  WebGL state, light, and projections
src/gl/mallas.ts                    meshes: vertex and index buffers, VAO
src/gl/texturas.ts                  image textures, emoji, circle, and font atlas
src/gl/recursos.ts                  loads all meshes and textures once
src/gl/dibujante.ts                 drawing helper: material, texture, matrices
src/logica/arbol.ts                 scene tree: update and draw
src/logica/camara.ts                view matrix for the three cameras
src/logica/disparo.ts               turns the cannon pose into the bullet's launch
src/logica/fisica.ts                bullet physics, collisions, tank movement
src/logica/vision.ts                line of sight to detect targets
src/logica/nivel.ts                 builds walls, targets, and grass from data
src/logica/reinicio.ts              resets the state
src/niveles/nivel1.ts               walls and targets of the level (data only)
src/textures/*.png                  Wood_07-512x512, metal, camo, bush, grass, sky, caucho
src/textures/BoldPixels-black.png   bitmap font (black)
src/textures/BoldPixels-white.png   bitmap font (white)
src/sonidos/*.mp3                   alerta, choque, disparo, explosion, laser, musica, rodaje, victoria, zoom
src/vendor/ff/ff.ts                 FF v1.0 (read only; do not edit)
src/vendor/ff/ff.vert.glsl          FF vertex shader
src/vendor/ff/ff.frag.glsl          FF fragment shader
```
```

## Troubleshooting

**Blank page or "WebGL2 is not available."** Enable hardware acceleration in the browser, or try another browser.

**Port 5173 is in use.** Stop the other process, or run `npx vite --port 3000`.

**No sound.** Press any key: the browser only allows audio after the first interaction.