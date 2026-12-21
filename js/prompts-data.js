/*
  7 IN 7 — Prompt Data
  ====================
  Pre-load upcoming prompts here. Each prompt is hidden from the page until
  its revealAt time passes. After that, it appears automatically.

  NOTE: This file is publicly served. A determined visitor could read upcoming
  prompts in browser source. That's an acceptable tradeoff for this competition.

  TIMEZONE GUIDE (all revealAt / deadline times are UTC):
    Summer (EDT, Apr–Oct): 7pm ET  = 23:00 UTC
    Winter (EST, Nov–Mar): 7pm ET  = 00:00 UTC (next day)

  TO ADD A NEW CYCLE:
    1. Copy the template below and fill in the fields.
    2. Commit and push — the prompt stays hidden until revealAt passes.

  TO RECORD RESULTS:
    Fill in the winners object after the 22nd. Null fields are simply hidden.
    Winners (and the winner graphic) only appear once the cycle lands in the
    Archive — i.e. once its deadline has passed — regardless of when you fill
    them in.

  IMAGE:
    Optional. Save the thumbnail under img/prompts/, named by cycle
    (e.g. img/prompts/2026-07.jpg), and set the image field to that path.
    Like everything else here, it stays hidden until revealAt passes.

  WINNER GRAPHIC:
    Optional. Save under img/prompts/winners/, named by cycle
    (e.g. img/prompts/winners/2026-07.jpg), and set winnerImage to that path.
    Shows in the Past Prompts archive card alongside the winners list.

  RESULTS REVEAL:
    Optional. Set resultsRevealAt (ISO UTC, same format as revealAt/deadline)
    to control exactly when winners + winnerImage become visible. Until that
    time, the cycle shows with no winners at all, even after its deadline has
    passed. If omitted, winners appear as soon as the deadline passes.

  TYPE:
    Optional. Free-text tag (e.g. 'Dialogue Prompt', 'Visual Prompt',
    'Genre Bender'). Shown as a badge next to the Open/Closed status,
    on both the current prompt and archive cards.

  TEMPLATE:
  {
    cycle:           'Month YYYY | Cycle ##',
    month:           'Month YYYY',
    revealAt:        'YYYY-MM-DDTHH:MM:00Z',
    deadline:        'YYYY-MM-DDTHH:MM:00Z',
    resultsRevealAt: null,   // e.g. 'YYYY-MM-DDTHH:MM:00Z' — gates winner reveal
    text:            'The prompt text goes here.',
    type:            null,   // e.g. 'Dialogue Prompt'
    image:           null,   // e.g. 'img/prompts/2026-07.jpg'
    winnerImage:     null,   // e.g. 'img/prompts/winners/2026-07.jpg'
    winners: {
      first:  null,   // { name: 'Writer Name', title: 'Script Title', instagram: 'handle', tiktok: 'handle' }
      second: null,   // instagram/tiktok/facebook are optional; when set, each is shown as a linked icon + handle
      third:  null,   // for a tie, use an array instead of a single object: [ {...}, {...} ]
    },
  },
*/

const PROMPTS = [
  {
    cycle:           'July 2026 | Cycle 01',
    month:           'July 2026',
    revealAt:        '2026-07-07T23:00:00Z',   // 7pm EDT
    deadline:        '2026-07-14T23:00:00Z',   // 7pm EDT
    resultsRevealAt: '2026-07-22T16:00:00Z',   // 12pm EDT
    text:            'A photo of a phonebooth at night.',
    type:            'Photo',
    image:           'img/prompts/2026-07.jpg',
    winnerImage:     'img/prompts/winners/2026-07.png',
    winners: {
      first:  { name: 'Steve Rodgers', title: 'Seven Minutes, One Chance' },
      second: { name: 'John Searson',  title: 'For Me?', instagram: 'JSearsonJr' },
      third:  { name: 'Darius Smith',  title: 'Hello?',  instagram: 'hashharborproductions' },
    },
  },

  {
    cycle:           'August 2026 | Cycle 02',
    month:           'August 2026',
    revealAt:        '2026-08-07T23:00:00Z',   // 7pm EDT
    deadline:        '2026-08-14T23:00:00Z',   // 7pm EDT
    resultsRevealAt: '2026-08-22T16:00:00Z',   // 12pm EDT
    text:            'Feature a phobia of your choice.',
    type:            'Writer\'s Choice',   // e.g. 'Dialogue Prompt'
    image:           'img/prompts/2026-08.jpg',   // e.g. 'img/prompts/2026-07.jpg'
    winnerImage:     'img/prompts/winners/2026-08.png',
    winners: {
      first:  [
        { name: 'Carolyn Minor', title: 'Merripen',   instagram: 'carollikesfood', tiktok: 'thepettymillenial' },
        { name: 'Matthew Tate',  title: 'Autophobia', instagram: 'matthewtate123' },
      ],
      second: null,
      third:  { name: 'Richard Douglas', title: 'Ready or Not, Here I Come', instagram: 'dougyfresh234' },
    },
  },
  
  {
    cycle:           'September 2026 | Cycle 03',
    month:           'September 2026',
    revealAt:        '2026-09-07T23:00:00Z',   // 7pm EDT
    deadline:        '2026-09-14T23:00:00Z',   // 7pm EDT
    resultsRevealAt: '2026-09-22T16:00:00Z',   // 12pm EDT
    text:            'Protagonist must be at least 75 years old.',
    type:            'Character',   // e.g. 'Dialogue Prompt'
    image:           'img/prompts/2026-09.jpg',   // e.g. 'img/prompts/2026-07.jpg'
    winnerImage:     'img/prompts/winners/2026-09.png',
   winners: {
      first:  { name: 'Leah Lopez', title: 'Unwritten', facebook:'LLopezME11' },
      second: { name: 'Richard Douglas',  title: 'La Brasseria', instagram: 'dougyfresh234' },
      third:  { name: 'Glenn Gregory',  title: 'Time To Go' },
    },
  },

  {
    cycle:           'October 2026 | Cycle 04',
    month:           'October 2026',
    revealAt:        '2026-10-07T23:00:00Z',   // 7pm EDT
    deadline:        '2026-10-14T23:00:00Z',   // 7pm EDT
    resultsRevealAt: '2026-10-22T16:00:00Z',   // 12pm EDT
    text:            'We should have buried it deeper.',
    type:            'Line of Dialogue',   // e.g. 'Dialogue Prompt'
    image:           'img/prompts/2026-10.jpg',   // e.g. 'img/prompts/2026-07.jpg'
    winnerImage:     'img/prompts/winners/2026-10.png',
   winners: {
      first:  { name: 'Jaime Bree', title: 'Seeing Red', twitter:'jaim_ee_bree' },
      second: { name: 'Dare Nguyen',  title: 'Pillow', instagram: 'test.cement' },
      third:  { name: 'Glenn Gregory',  title: 'We Should Have Buried It Deeper' },
    },
  },

  {
    cycle:           'November 2026 | Cycle 05',
    month:           'November 2026',
    revealAt:        '2026-11-08T00:00:00Z',   // Nov 7, 7pm EST
    deadline:        '2026-11-15T00:00:00Z',   // Nov 14, 7pm EST
    resultsRevealAt: '2026-11-22T17:00:00Z',   // Nov 22, 12pm EST
    text:            'This Way to the Thrill Rides - on Brighton Pier by EEPaul',
    type:            'Photo',   // e.g. 'Dialogue Prompt'
    image:           'img/prompts/2026-11.jpg',   // e.g. 'img/prompts/2026-07.jpg'
    winnerImage:     'img/prompts/winners/2026-11.png',
    winners: {
      first:  { name: 'Emily Gerber', title: 'Step Right Up!', instagram: 'gerbswoman' },
      second: { name: 'Maximiliano Garcia Hernandez', title: 'September 20th', instagram: 'crimsonsummitmedia' },
      third:  { name: 'Tyler Mandell', title: 'Domestic Drama', instagram: 'tylermandell_' },
    },

  },
  {
    cycle:           'December 2026 | Cycle 06',
    month:           'December 2026',
    revealAt:        '2026-12-08T00:00:00Z',   // December 7, 7pm EST
    deadline:        '2026-12-15T00:00:00Z',   // 14th, 7pm ET
    resultsRevealAt: '2026-12-22T17:00:00Z',   // 22nd, 12pm ET
    text:            'Include a Gift 🎁',
    type:            'Object',
    image:           'img/prompts/2026-12.jpg',
    winnerImage:     'img/prompts/winners/2026-12.png',
    winners: {
      first:  { name: 'Tyler Mandell', title: 'Admissions Day', instagram: 'tylermandell_' },
      second: { name: 'Carolyn Minor', title: 'Duty Free', instagram: 'carollikesfood', tiktok: 'thepettymillenial' },
      third:  { name: 'Glenn Gregory', title: 'My Friend Doghead' },
    },
  },

  // Add future cycles below this line:

];
