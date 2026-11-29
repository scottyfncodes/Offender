# Look study

The source of the pictures on `/look/`. Not part of the game.

Sets are built in code (`scene.js`: Norman's cell on C Block with its corridor, the intake wall, and a
few small still lifes) and rendered by three.js in headless Chromium. A look (`looks.js`) is some
lighting, a way of making surfaces, and a shader that turns four passes (lit colour, flat colour,
light only, normals and depth) into a picture. A shot (`shots.js`) is a set, a camera and a time of day.

```
npm install            # three, pinned
npm run plates         # the first-screen and in-play plates   -> out/fin/*.png
npm run icons          # the six app icon options
npm run companions     # sketchbook drawings and block prints
```

Needs Playwright with Chromium available to Node (preinstalled in the cloud build environment).
Chromium renders in software here, so these show what the look is, not how fast a phone draws it.

## The approved direction: `stopmotion`

- `clay.js` makes every surface by hand, in the shader, from position in the world: a pressed, uneven
  surface for light to catch (thumbed clay, felt, wood grain, brushed paint, pitted concrete), colour
  that is never quite even, and wear where hands and feet would put it. It also nudges every vertex a
  few millimetres so nothing has a true edge.
- The `stopmotion` shader in `looks.js` is the lens: shallow focus, a little bloom from the practical
  lights, darkening where things touch, a warm grade and film grain.
- `paint.js` paints the flats: the sky and town beyond the window, and the intake placard.

What carries into the game: the materials (cheap), the palette, the character proportions, the
cameras. What does not carry as-is: soft shadows and contact darkening are baked into the sets for
phones, and focus blur is kept for the title and conversations.

## The earlier exploration

`npm run looks` and `npm run cameras` re-render the eight looks and four camera distances from the
first round. Norman has been remodelled since, so they will not match the published pictures exactly;
those were rendered at commit `a7ac810`. Look ids are GITCRAFT style-atlas ids: `risograph` Riso,
`flat-geometric` Poster, `low-poly-3d` Stop-motion (first pass), `notebook` Sketchbook, `linocut`
Block print, `halftone-comic` The funnies, `pixel-art` Crunchy, `isometric` Doll's house.
