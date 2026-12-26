import type { Lesson, Question, Quiz, Resource, Subject } from '@/types'

export const SUBJECTS: Subject[] = [
  { id: 'math', name: 'Mathematics', code: 'MAT' },
  { id: 'eng', name: 'English', code: 'ENG' },
  { id: 'sci', name: 'Science', code: 'SCI' },
  { id: 'cs', name: 'Computer Science', code: 'CMP' },
  { id: 'his', name: 'History', code: 'HIS' },
  { id: 'art', name: 'Art and Design', code: 'ART' },
]

type L = [title: string, summary: string, body: string[]]
const LESSONS: Record<string, L[]> = {
  math: [
    [
      'Fractions, decimals and percentages',
      'Move confidently between the three forms.',
      [
        'A fraction, a decimal and a percentage can all name the same quantity. 3/4, 0.75 and 75% are one value written three ways.',
        'To turn a fraction into a decimal, divide the numerator by the denominator. Multiply a decimal by 100 to get a percentage.',
        'Try it: write 7/20 as a decimal and as a percentage.',
      ],
    ],
    [
      'Ratio and proportion',
      'Compare quantities and scale them.',
      [
        'A ratio compares parts with parts. In a mix of 2 parts blue to 3 parts yellow there are 5 parts altogether.',
        'To share 40 in the ratio 2:3, find one part (40 ÷ 5 = 8) and multiply: 16 and 24.',
        'Try it: share 63 in the ratio 4:5.',
      ],
    ],
    [
      'Introduction to algebra',
      'Use letters to describe patterns.',
      [
        'A variable stands for a number we do not know yet. In 3x + 2, x is the variable and 3 is its coefficient.',
        'Collect like terms before doing anything else: 4a + 2b + a = 5a + 2b.',
        'Try it: simplify 7y − 2y + 4.',
      ],
    ],
    [
      'Solving linear equations',
      'Keep both sides balanced.',
      [
        'An equation says two expressions are equal. Whatever you do to one side, do to the other.',
        'For 3x + 5 = 20, subtract 5 to get 3x = 15, then divide by 3 so x = 5.',
        'Check your answer by substituting it back into the original equation.',
      ],
    ],
    [
      'Angles and polygons',
      'Reason about angle facts.',
      [
        'Angles on a straight line sum to 180 degrees and angles in a triangle do too.',
        'A polygon with n sides splits into n − 2 triangles, so its interior angles sum to (n − 2) × 180.',
        'Try it: find the angle sum of a hexagon.',
      ],
    ],
  ],
  eng: [
    [
      'Reading for inference',
      'Find what a text suggests but does not say.',
      [
        'An inference joins a clue in the text with what you already know.',
        'Quote the shortest phrase that proves your point, then explain what it suggests.',
        'Practise on the opening of the class reader: what mood is the writer building, and how?',
      ],
    ],
    [
      'Building a PEEL paragraph',
      'Point, evidence, explanation, link.',
      [
        'Open with a clear point that answers the question.',
        'Support it with evidence and explain the effect of particular words.',
        'Finish by linking back to the question.',
      ],
    ],
    [
      'Persuasive techniques',
      'How writers win a reader over.',
      [
        'Rhetorical questions, emotive language and the rule of three each change how a reader feels.',
        'Name the technique, then say why the writer chose it here.',
        'Write a three-sentence appeal for a cause you care about.',
      ],
    ],
    [
      'Characterisation',
      'Show, rather than tell.',
      [
        'Writers reveal character through action, speech and the reactions of others.',
        'Compare a character at the start and end of a chapter and note what changed.',
      ],
    ],
  ],
  sci: [
    [
      'Cells and their parts',
      'The building blocks of living things.',
      [
        'Animal and plant cells share a nucleus, cytoplasm, membrane and mitochondria.',
        'Plant cells also have a cell wall, chloroplasts and a large vacuole.',
        'Sketch both cells and label the differences.',
      ],
    ],
    [
      'Particles and states of matter',
      'Explain solids, liquids and gases.',
      [
        'Particles in a solid vibrate in fixed positions. In a liquid they slide past each other; in a gas they move freely.',
        'Heating gives particles more energy, which drives melting and evaporation.',
      ],
    ],
    [
      'Forces and motion',
      'Balanced and unbalanced forces.',
      ['Balanced forces leave motion unchanged. An unbalanced force changes speed or direction.', 'Speed is distance divided by time.'],
    ],
    [
      'Acids and alkalis',
      'Use indicators and the pH scale.',
      [
        'The pH scale runs from 0 to 14. Below 7 is acidic, 7 is neutral and above 7 is alkaline.',
        'Neutralising an acid with an alkali makes a salt and water.',
      ],
    ],
  ],
  cs: [
    [
      'Algorithms and flowcharts',
      'Describe a solution step by step.',
      [
        'An algorithm is a precise set of steps that solves a problem.',
        'Flowcharts use ovals for start and end, rectangles for actions and diamonds for decisions.',
      ],
    ],
    [
      'Variables and data types',
      'Store and name information.',
      [
        'A variable is a named place for a value. Common types are integers, strings and booleans.',
        'Choose names that say what the value means, such as total_score.',
      ],
    ],
    [
      'Loops and repetition',
      'Repeat without copying code.',
      [
        'A for loop repeats a known number of times. A while loop repeats until a condition stops being true.',
        'Every while loop needs something inside it that will eventually end it.',
      ],
    ],
    [
      'Staying safe online',
      'Protect accounts and personal information.',
      [
        'Use a long, unique passphrase and turn on two-step verification where you can.',
        'Check the sender and the address before following a link.',
      ],
    ],
  ],
  his: [
    [
      'Using historical sources',
      'Ask who made it, when and why.',
      [
        'A primary source comes from the time being studied; a secondary source looks back on it.',
        'Every source has a point of view. That makes it evidence about its author too.',
      ],
    ],
    [
      'Medieval towns and trade',
      'How towns grew and what they did.',
      ['Markets drew people to crossroads and river crossings.', 'Guilds set standards for crafts and controlled who could trade.'],
    ],
    [
      'The printing press',
      'How ideas began to travel faster.',
      ['Movable type made books far cheaper to produce.', 'Wider reading changed religion, science and politics.'],
    ],
    [
      'The Industrial Revolution',
      'Machines, factories and cities.',
      ['Steam power moved work from homes into factories.', 'Cities grew quickly, often faster than housing and sanitation could cope.'],
    ],
  ],
  art: [
    [
      'Line, shape and tone',
      'The vocabulary of drawing.',
      ['Vary pressure to build tone from light to dark.', 'Sketch a simple object three times: line only, shape only, then tone.'],
    ],
    [
      'Colour relationships',
      'Mix and contrast with purpose.',
      [
        'Complementary colours sit opposite each other on the colour wheel and make each other stand out.',
        'Add white for a tint and black for a shade.',
      ],
    ],
    [
      'Observational drawing',
      'Draw what you see.',
      ['Look at the object more than the page.', 'Measure proportions with your pencil held at arm’s length.'],
    ],
  ],
}

export const lessons: Lesson[] = Object.entries(LESSONS).flatMap(([subjectId, list]) =>
  list.map(([title, summary, body], i) => ({
    id: `l-${subjectId}-${i + 1}`,
    subjectId,
    title,
    summary,
    body,
    minutes: 20 + ((i * 7) % 20),
    kind: i % 3 === 1 ? ('Video' as const) : ('Reading' as const),
  })),
)

export const resources: Resource[] = SUBJECTS.flatMap((s) => [
  {
    id: `r-${s.id}-1`,
    subjectId: s.id,
    title: `${s.name} knowledge organiser`,
    kind: 'Document' as const,
    detail: 'Key terms and ideas for Term 1. PDF, 2 pages (sample).',
  },
  {
    id: `r-${s.id}-2`,
    subjectId: s.id,
    title: `${s.name} class slides`,
    kind: 'Slides' as const,
    detail: 'Slides used in this half term’s lessons (sample).',
  },
  {
    id: `r-${s.id}-3`,
    subjectId: s.id,
    title: `${s.name} revision video`,
    kind: 'Video' as const,
    detail: '8-minute recap. Video hosting is not part of the demo.',
  },
])

const q = (prompt: string, options: string[], answer: number, explain: string): Question => ({ prompt, options, answer, explain })
const QUIZZES: Record<string, Question[]> = {
  math: [
    q('What is 3/5 as a percentage?', ['35%', '60%', '53%', '65%'], 1, '3 ÷ 5 = 0.6, which is 60%.'),
    q('Solve 2x + 6 = 14.', ['x = 4', 'x = 10', 'x = 7', 'x = 3'], 0, 'Subtract 6, then halve.'),
    q('Simplify 5a + 3a − 2a.', ['10a', '6a', '8a', '6'], 1, '5 + 3 − 2 = 6.'),
    q('Share 30 in the ratio 1:2.', ['15 and 15', '5 and 25', '10 and 20', '12 and 18'], 2, 'Three parts of 10 each.'),
    q('Angles in a triangle add up to…', ['90°', '180°', '270°', '360°'], 1, 'Always 180°.'),
  ],
  eng: [
    q(
      'Which is an example of a metaphor?',
      ['The sea was a mirror.', 'The sea was like a mirror.', 'The sea! The sea!', 'The sea whispered softly.'],
      0,
      'It says one thing is another.',
    ),
    q('What does the E stand for first in PEEL?', ['Ending', 'Evidence', 'Emotion', 'Example only'], 1, 'Point, Evidence, Explain, Link.'),
    q(
      'A rhetorical question is one that…',
      ['has no verb', 'needs no answer', 'is always rude', 'ends a chapter'],
      1,
      'It is asked for effect.',
    ),
    q(
      'An inference is…',
      ['a direct quote', 'a conclusion from clues', 'a spelling rule', 'a summary title'],
      1,
      'Clues plus prior knowledge.',
    ),
  ],
  sci: [
    q('Which part controls the cell?', ['Membrane', 'Nucleus', 'Vacuole', 'Cytoplasm'], 1, 'The nucleus holds genetic information.'),
    q('A solution with pH 3 is…', ['alkaline', 'neutral', 'acidic', 'a salt'], 2, 'Below 7 is acidic.'),
    q('Particles move most freely in a…', ['solid', 'liquid', 'gas', 'crystal'], 2, 'Gas particles are far apart.'),
    q('Speed equals…', ['time ÷ distance', 'distance ÷ time', 'distance × time', 'force ÷ time'], 1, 'For example metres per second.'),
  ],
  cs: [
    q('Which shape shows a decision in a flowchart?', ['Oval', 'Rectangle', 'Diamond', 'Arrow'], 2, 'Diamonds ask yes or no.'),
    q('"Hello" is which data type?', ['Integer', 'String', 'Boolean', 'Float'], 1, 'Text is a string.'),
    q('Which loop fits "repeat 10 times"?', ['for', 'if', 'else', 'print'], 0, 'The count is known.'),
    q(
      'The safest password is…',
      ['your birthday', 'password1', 'a long unique passphrase', 'your pet’s name'],
      2,
      'Length and uniqueness matter.',
    ),
  ],
  his: [
    q('A diary written at the time is a…', ['primary source', 'secondary source', 'textbook', 'theory'], 0, 'It comes from the period.'),
    q('Guilds mainly…', ['built castles', 'regulated crafts and trade', 'ran schools only', 'printed money'], 1, 'They set standards.'),
    q('The printing press made books…', ['rarer', 'cheaper', 'heavier', 'secret'], 1, 'Production became much faster.'),
    q('Which power source drove early factories?', ['Nuclear', 'Solar', 'Steam', 'Wind only'], 2, 'Steam engines, alongside water power.'),
  ],
  art: [
    q(
      'Complementary colours are…',
      ['next to each other', 'opposite on the wheel', 'always dark', 'both primary'],
      1,
      'Opposites create contrast.',
    ),
    q('Adding white to a colour makes a…', ['shade', 'tint', 'tone map', 'line'], 1, 'White gives a tint.'),
    q('Tone describes…', ['lightness and darkness', 'paper size', 'brush length', 'frame style'], 0, 'Light to dark.'),
  ],
}
export const quizzes: Quiz[] = SUBJECTS.map((s) => ({
  id: `q-${s.id}`,
  subjectId: s.id,
  title: `${s.name} check-in quiz`,
  questions: QUIZZES[s.id] ?? [],
}))
