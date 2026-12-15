# Concept art

AI-generated concept images for the bright mobile look, one per screen of Level 1. They are reference only: nothing in `src/` imports them, so they stay out of the game build.

| File | Screen | What it shows |
| --- | --- | --- |
| `01-title.jpg` | Title | Snow-capped FORECAST MARKET SCRAMBLE logo over a teal "Arkansas Country Market" storefront, a parking lot of jammed cars, shoppers sprinting with carts, and a candy-style START button. |
| `02-intro.jpg` | Intro | Top half: peach living room, weatherman in a loud plaid suit pointing at "1/4 INCH TONIGHT!" with a PANIC banner, hero spilling coffee. Middle: "LEVEL 1: QUARTER INCH" banner with the survival list (10 milk, 10 bread). Bottom: car abandoned with the door open and engine running, hero leaping for the doors. |
| `03-aisle-dash.jpg` | Aisle dash | Top-down peach checkered aisle with shelves on both sides, hanging DAIRY and BREAD signs, an oncoming shopper, Grandma on her scooter, a milk puddle with cones, and the hero pushing a cart. Teal HUD with milk and bread counts, a timer, score and pause. |
| `04-shelf-grab.jpg` | Shelf grab | Behind-the-hero view of a white dairy case full of gallon jugs, a "LIMIT 10 PER CUSTOMER" sign, rival hands grabbing and tugging, Grandma swiping a jug from the cart, and a teal HUD with MILK 6/10, a countdown and score. |

Source images are 756x1344 (9:16). The game runs at 270x480.

## `at-game-size/`

Each image box-downscaled to 270x480 and snapped to the mobile palette (the Resurrect 64 subset in `src/art/palette.ts` on `claude/mobile-look`) plus four Resurrect 64 greys (`#966c6c`, `#ab947a`, `#694f62`, `#7f708a`). They show how the art would look at the game's real size. Without those four greys, asphalt, walls and shadows turn purple or blue.
