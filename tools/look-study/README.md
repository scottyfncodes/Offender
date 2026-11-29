# Look study

The source of the pictures on `/look/`. Not part of the game.

One scene (`scene.js`: Norman's cell on C Block, the corridor, Walt's cell, Officer Doyle), rendered by
three.js in headless Chromium. Each look in `looks.js` is a camera, some lighting, a way of making
surfaces, and a shader that turns four passes (lit colour, flat colour, light only, normals and depth)
into a print, a painting or a photograph of a model.

```
npm install          # three, pinned
npm run looks        # the eight looks       -> out/final/*.png
npm run cameras      # the camera study      -> out/cams/*.png
```

Needs Playwright with Chromium available to Node (it is preinstalled in the cloud build environment).
Frames are 780 x 1328 at 1.5x: an iPhone browser viewport, portrait. Chromium renders in software here,
so these prove what the look is, not how fast a phone draws it.

The look ids are GITCRAFT style-atlas ids, because the production records the owner's pick by them:
`risograph` Riso, `flat-geometric` Poster, `low-poly-3d` Stop-motion, `notebook` Sketchbook,
`linocut` Block print, `halftone-comic` The funnies, `pixel-art` Crunchy, `isometric` Doll's house.

Once a look is chosen, its camera, palette and shader move into the game proper and this folder stays
as the record of what was considered.
