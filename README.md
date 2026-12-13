# Forecast Market Scramble

A quarter inch of snow is coming. The town has lost its mind. Get 10 gallons of milk and 10 loaves of bread before it hits.

A comedic phone-first mini game built with Phaser 4, Vite and TypeScript. All pixel art is drawn in code, in the NES treatment from Sky Sanctuary Guardian's `nes-variant`: one 12-colour palette (`src/art/palette.ts`), a 1-pixel ink outline on every sprite, Bayer-dithered skies and floors, and a CRT scanline overlay. Things that must read at a glance carry labels in a tiny 3x5 pixel font drawn into the sprite itself (MILK on the jug, BREAD on the bag, NO MILK in the store window).

## Level 1: Quarter inch

1. **Intro:** the weatherman panics, cars pile up in the lot, you bail out with the engine running.
2. **Aisle dash:** top-down, three lanes. Swipe or arrow keys to change lanes, tap a cart (or Space) to ram it. You can't ram Grandma, but there's only ever one on screen and there's always an open lane.
3. **Milk shelf:** grab up to two items, swipe down to toss them in your cart. Mash to win a tug of war, swipe toward a shoulder bump, swat the hand sneaking into your cart.
4. **Second dash**, then the **bread shelf** (the forecast gets upgraded halfway).
5. **Verdict:** are you prepared for the snow?

Desktop: arrows, Space, 1-4 to grab, S or Down to toss.

## Run it

```
npm install
npm run dev
```

`npm run build:artifact` makes a single-page build in `dist-artifact/` that loads Phaser from a CDN.

Debug: add `?scene=Dash|Shelf|Bread|Verdict|Intro` to the URL to jump straight to a part.
