// rival-ladder.js — the campaign: 8 named rivals up the ledger-house stairs,
// 3 modes to play them in, and the 14 feats that mark a duelist's record.

export const RIVALS = [
  { name: 'Pippa Quill',    title: 'Clerk of Small Debts',   life: 24, suit: 'clubs',    wit: 0.35, quote: 'Every coin remembers, dear.' },
  { name: 'Brother Ansel',  title: 'Keeper of Warm Hands',   life: 27, suit: 'hearts',   wit: 0.45, quote: 'Heal first. Regret later.' },
  { name: 'Marta Copper',   title: 'Warden of the Salt Wall', life: 30, suit: 'diamonds', wit: 0.55, quote: 'My door does not open twice.' },
  { name: 'The Fox Auditor', title: 'He Reads Your Echoes',  life: 30, suit: 'clubs',    wit: 0.65, quote: 'I can hear what you played.' },
  { name: 'Widow Sable',    title: 'Knife of the Red Promise', life: 33, suit: 'spades', wit: 0.72, quote: 'Promises cut both ways.' },
  { name: 'Old Gardener',   title: 'He Plants Debts',        life: 36, suit: 'clubs',    wit: 0.78, quote: 'Everything owed grows.' },
  { name: 'Mother Rain',    title: 'She Forgives Nothing',   life: 39, suit: 'hearts',   wit: 0.85, quote: 'The rain collects in the end.' },
  { name: 'King Under',     title: 'Final Entry in the Ledger', life: 44, suit: 'spades', wit: 0.92, quote: 'Your echo is already mine.' },
];

export const MODES = [
  { id: 'ladder',  name: 'Campaign Ladder', blurb: 'Climb 8 rivals, clerk to king. Wins unlock the next stair.' },
  { id: 'quick',   name: 'Quick Duel',      blurb: 'One duel against a rival drawn at random. No stairs, no mercy.' },
  { id: 'endless', name: 'Echo Endless',    blurb: 'Survive wave after wave; your life carries over, theirs grows.' },
];

export const FEATS = [
  { id: 'first-page',    name: 'First Page',       desc: 'Win your first duel.' },
  { id: 'silencer',      name: 'Silencer',         desc: 'Silence 3 echoes in one duel.' },
  { id: 'loud-and-proud', name: 'Loud and Proud',  desc: 'Win while an echo still threatens you.' },
  { id: 'untouched',     name: 'Untouched',        desc: 'Win with 25 or more life left.' },
  { id: 'by-a-whisper',  name: 'By a Whisper',     desc: 'Win with 3 or less life left.' },
  { id: 'suit-chain',    name: 'Suit Chain',       desc: 'Play 3 cards of one suit in a turn.' },
  { id: 'big-voice',     name: 'Big Voice',        desc: 'Play a 9-power card.' },
  { id: 'free-whisper',  name: 'Free Whisper',     desc: 'Silence an echo with a 0-cost card.' },
  { id: 'shield-wall',   name: 'Shield Wall',      desc: 'Hold 10 or more shield at once.' },
  { id: 'debt-collector', name: 'Debt Collector',  desc: 'Let an enemy echo finish its owner.' },
  { id: 'clerk-beater',  name: 'Clerk Beater',     desc: 'Beat Pippa Quill on the ladder.' },
  { id: 'halfway-up',    name: 'Halfway Up',       desc: 'Reach the 5th stair of the ladder.' },
  { id: 'king-slayer',   name: 'King Slayer',      desc: 'Beat King Under, final entry.' },
  { id: 'endless-five',  name: 'Endless Five',     desc: 'Survive 5 waves of Echo Endless.' },
];
