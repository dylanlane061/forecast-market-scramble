# Forecast Market Scramble

A quarter inch of snow is coming. The town has lost its mind. Get 10 gallons of milk and 10 loaves of bread before it hits.

A comedic phone-first mini game built with Phaser 4, Vite and TypeScript. The look is a bright, sunny kids' mobile game wrapped round a satire of pre-storm panic buying. All pixel art is drawn in code with a Resurrect 64 palette subset by Kerrie Lake (`src/art/palette.ts`): two-to-three-tone shading, a warm plum-black outline on every sprite, peach store floors, a teal storefront. Big titles use Pixelify Sans (bold); small text uses Press Start 2P. Both are SIL Open Font License fonts loaded from Google Fonts. Things that must read at a glance carry labels in a tiny 3x5 pixel font drawn into the sprite itself (MILK on the carton, BREAD on the loaf, NO MILK in the store window).

## Concept art in the game

The painted concept art lives in `docs/concept-art`. The title screen and the two intro panels use it directly: `tools/snap-art.py` shrinks each painting to the game's 270-pixel width and snaps every pixel to the palette, writing `public/art/*.png` (run `python3 tools/snap-art.py` after changing a painting; it needs Pillow and NumPy). Four warm greys (mauve, heather, dusk, taupe) were added to the palette so asphalt and walls keep their colour when snapped.

Everything that moves or can be tapped is still drawn in code, restyled to match the paintings: gallon jugs, the salmon tile floor, traffic cones round the spill, cream aisle signs, the white dairy case. The HUD follows the concept layout: counts on the left, a big snow countdown, the score and a pause button (P or Esc on a keyboard), with the news ticker underneath.

## Level 1: Quarter inch

1. **Intro:** the weatherman panics on the living room TV, and you leap out of a car you didn't turn off.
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
