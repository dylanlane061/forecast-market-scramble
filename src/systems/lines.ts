/** Every silly thing anyone says. Pick one at random with `line(pool)`. */

export function line(pool: readonly string[]): string {
  return pool[Math.floor(Math.random() * pool.length)];
}

export const WEATHERMAN = [
  "Folks. I'm not gonna sugarcoat this.",
  'I have been doing this for 31 years...',
  '...and I have NEVER seen a system like this.',
  'We are looking at... a QUARTER INCH.',
  'Of snow. Tonight.',
  'Get to the store. Hug your kids. God bless.',
] as const;

export const TICKER =
  'SCHOOLS CLOSED THRU THURSDAY  *  GOVERNOR: "HOLD YOUR LOVED ONES"  *  0.0 IN. ON THE GROUND  *  LOCAL MAN BUYS 40 LBS OF BOLOGNA  *  CHURCHES OFFER EMERGENCY CASSEROLE LINE  *  DEALERSHIP SOLD OUT OF TRUCKS WITH 4WD AND OPINIONS  *  ';

export const LOT_CAPTIONS = [
  'Engine: still running.',
  'Door: wide open.',
  'Priorities: correct.',
] as const;

/** What a shopper wails when you win an item off them. */
export const LOSER_WAILS = [
  'MY CHILDREN ARE GOING TO STARVE!',
  'HOW WILL I SURVIVE TWO WHOLE DAYS?!',
  'TELL MY FAMILY I LOVED THEM!',
  'THAT WAS MY LAST CHANCE AT FRENCH TOAST!',
  "I'LL HAVE TO EAT MY DECORATIVE GOURDS!",
  'THIS IS HOW CIVILIZATION ENDS!',
  'I HAVE A DEEP FREEZER TO FILL!',
  'MY GRANDBABIES WILL HEAR OF THIS!',
  'I WAS GONNA SURVIVE ON THAT!',
  "WHAT DO I TELL MY SUNDAY SCHOOL CLASS?!",
  'THE CEREAL WILL BE DRY! DRY!!',
] as const;

export const CHURCH_LADY = [
  'Bless your heart. That is MY milk.',
  'I have SIX casseroles to make, sugar.',
  'The Lord told me 2%.',
  "Honey, I've been praying on this gallon.",
  'Move, darlin. Jesus is my cart driver.',
] as const;

export const CART_RAMMER = [
  "'SCUSE ME, BUD!",
  "MY TRUCK'S STILL RUNNING TOO!",
  'BREAD IS A FOOD GROUP!',
  'I GOT FOUR KIDS AND A DEEP FREEZER!',
  "THIS IS FOR MY GRANDDADDY'S FRENCH TOAST!",
] as const;

export const GRANDMA = [
  'BEEP BEEP, BABY.',
  "I SURVIVED THE ICE STORM OF '09!",
  'OUTTA MY WAY, I GOT COUPONS!',
  'THIS SCOOTER DOES 4 MPH, SON!',
] as const;

export const CANT_RAM_GRANDMA = ['YOU CANNOT RAM A GRANDMOTHER.', 'ABSOLUTELY NOT.', 'SHE KNOWS YOUR MAMA.'] as const;

export const PA = [
  'Attention shoppers: we are OUT of patience.',
  'Cleanup on aisle 5. It is milk. It is all milk.',
  'Would the owner of a running Camry... never mind, there are forty of you.',
  'Reminder: the snow is not here yet. Please stop crying in produce.',
  'A child has been found. He is fine. He has 12 loaves of bread.',
] as const;

export const DROPPED = ['MY MILK!!', 'NOOOOO!', 'CLEANUP ON AISLE 5!', 'MY BABIES!!'] as const;

export const STOLE_FROM_CART = [
  "Finders keepers, sugar!",
  'Thank you, I will pray for you!',
  "GOT ONE! WOOO!",
  'The Lord provides!',
] as const;

export const GRAB = ['YOINK!', 'MINE!', 'GOT IT!', 'SURVIVAL!'] as const;
export const SWAT = ['SWAT!', 'NOPE!', 'NOT TODAY!', 'BONK!'] as const;
export const BOUNCE = ['BOUNCED!', 'HIP CHECK!', 'BOX OUT!'] as const;
