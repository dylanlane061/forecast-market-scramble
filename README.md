# Forecast Market Scramble

A quarter inch of snow is coming. The town has lost its mind. Get 10 gallons of milk and 10 loaves of bread before it hits.

A comedic phone-first mini game built with Phaser 4, Vite and TypeScript. The look is a bright, sunny kids' mobile game wrapped round a satire of pre-storm panic buying. All pixel art is drawn in code with a Resurrect 64 palette subset by Kerrie Lake (`src/art/palette.ts`): two-to-three-tone shading, a warm plum-black outline on every sprite, peach store floors, a teal storefront. Big titles use Pixelify Sans (bold); small text uses Press Start 2P. Both are SIL Open Font License fonts loaded from Google Fonts. Things that must read at a glance carry labels in a tiny 3x5 pixel font drawn into the sprite itself (MILK on the carton, BREAD on the loaf, NO MILK in the store window).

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
