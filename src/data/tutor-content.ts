/** Sample syllabus for the AI tutor demo, in English and Urdu. A school's own books would replace it. */
export type Lang = 'en' | 'ur'
export type Text = Record<Lang, string>
export interface TutorQuestion {
  level: 1 | 2 | 3
  prompt: Text
  options: string[]
  answer: number
  explain: Text
}
export interface Chapter {
  id: string
  band: 'A' | 'B' | 'C'
  subjectId: 'math' | 'eng' | 'sci'
  title: Text
  steps: Text[]
  questions: TutorQuestion[]
}

export const BAND_LABEL = { A: 'Grades 1 to 3', B: 'Grades 4 and 5', C: 'Grades 6 to 8' } as const
export const bandFor = (classId: string): Chapter['band'] =>
  ['c1a', 'c2a', 'c3a'].includes(classId) ? 'A' : ['c5a', 'c6a'].includes(classId) ? 'B' : 'C'

const t = (en: string, ur: string): Text => ({ en, ur })
const q = (level: 1 | 2 | 3, prompt: Text, options: string[], answer: number, explain: Text): TutorQuestion => ({
  level,
  prompt,
  options,
  answer,
  explain,
})
const same = (s: string) => t(s, s)

export const CHAPTERS: Chapter[] = [
  {
    id: 'a-math',
    band: 'A',
    subjectId: 'math',
    title: t('Adding and taking away', 'جمع اور تفریق'),
    steps: [
      t(
        'Adding means putting things together. 3 mangoes and 2 mangoes make 5 mangoes.',
        'جمع کا مطلب ہے چیزوں کو ملانا۔ 3 آم اور 2 آم مل کر 5 آم ہوتے ہیں۔',
      ),
      t(
        'Start with the bigger number, then count on. For 7 + 2 say: 7… 8, 9.',
        'بڑے عدد سے شروع کریں اور آگے گنیں۔ 7 + 2 کے لیے کہیں: 7… 8، 9۔',
      ),
      t('Taking away means some things leave. 6 − 4 leaves 2.', 'تفریق کا مطلب ہے کچھ چیزیں نکال دینا۔ 6 − 4 سے 2 بچتے ہیں۔'),
    ],
    questions: [
      q(1, same('2 + 3 = ?'), ['4', '5', '6'], 1, t('Count on from 3: 4, 5.', '3 سے آگے گنیں: 4، 5۔')),
      q(1, same('6 − 1 = ?'), ['5', '7', '4'], 0, t('One less than 6 is 5.', '6 سے ایک کم 5 ہے۔')),
      q(2, same('8 + 5 = ?'), ['12', '14', '13'], 2, t('8 and 2 make 10, then 3 more.', '8 اور 2 مل کر 10، پھر 3 اور۔')),
      q(2, same('15 − 7 = ?'), ['8', '9', '7'], 0, t('Take 5 to reach 10, then 2 more.', 'پہلے 5 نکالیں تو 10، پھر 2 اور۔')),
      q(3, same('27 + 16 = ?'), ['33', '43', '41'], 1, t('Add tens, then ones: 30 + 13.', 'پہلے دہائیاں پھر اکائیاں: 30 + 13۔')),
      q(3, same('50 − 23 = ?'), ['37', '33', '27'], 2, t('50 − 20 is 30, then take 3.', '50 − 20 برابر 30، پھر 3 نکالیں۔')),
    ],
  },
  {
    id: 'a-eng',
    band: 'A',
    subjectId: 'eng',
    title: t('Naming words', 'اسم (نام والے الفاظ)'),
    steps: [
      t(
        'A naming word is called a noun. It names a person, place or thing.',
        'نام والے لفظ کو انگریزی میں noun کہتے ہیں۔ یہ کسی شخص، جگہ یا چیز کا نام ہوتا ہے۔',
      ),
      t('Ali, school and book are nouns.', 'Ali، school اور book سب noun ہیں۔'),
      t('Look around you and name three things. Each name is a noun.', 'اپنے آس پاس تین چیزوں کے نام لیں۔ ہر نام ایک noun ہے۔'),
    ],
    questions: [
      q(
        1,
        t('Which word is a noun?', 'کون سا لفظ noun ہے؟'),
        ['run', 'cat', 'big'],
        1,
        t('A cat is a thing you can name.', 'cat ایک جانور کا نام ہے۔'),
      ),
      q(
        1,
        t('Which word names a place?', 'کون سا لفظ کسی جگہ کا نام ہے؟'),
        ['park', 'jump', 'red'],
        0,
        t('A park is a place.', 'park ایک جگہ ہے۔'),
      ),
      q(
        2,
        t('Find the noun: "The boy sleeps."', 'noun تلاش کریں: "The boy sleeps."'),
        ['The', 'sleeps', 'boy'],
        2,
        t('Boy names a person.', 'boy ایک شخص کا نام ہے۔'),
      ),
      q(
        2,
        t('Choose the plural of "book".', '"book" کی جمع چنیں۔'),
        ['bookes', 'books', 'bookies'],
        1,
        t('Add s to make more than one.', 'ایک سے زیادہ کے لیے s لگائیں۔'),
      ),
      q(
        3,
        t('Which is a proper noun?', 'خاص نام (proper noun) کون سا ہے؟'),
        ['city', 'London', 'river'],
        1,
        t('A special name starts with a capital letter.', 'خاص نام بڑے حرف سے شروع ہوتا ہے۔'),
      ),
      q(
        3,
        t('Choose the plural of "box".', '"box" کی جمع چنیں۔'),
        ['boxes', 'boxs', 'boxen'],
        0,
        t('Words ending in x take es.', 'x پر ختم ہونے والے لفظ کے ساتھ es لگتا ہے۔'),
      ),
    ],
  },
  {
    id: 'a-sci',
    band: 'A',
    subjectId: 'sci',
    title: t('Living and non-living things', 'جاندار اور بے جان چیزیں'),
    steps: [
      t(
        'Living things grow, eat and breathe. Plants and animals are living.',
        'جاندار چیزیں بڑھتی، کھاتی اور سانس لیتی ہیں۔ پودے اور جانور جاندار ہیں۔',
      ),
      t('Non-living things do not grow or eat. A stone is non-living.', 'بے جان چیزیں نہ بڑھتی ہیں نہ کھاتی ہیں۔ پتھر بے جان ہے۔'),
      t('A car moves, but it does not grow. So it is non-living.', 'گاڑی چلتی ہے مگر بڑھتی نہیں، اس لیے وہ بے جان ہے۔'),
    ],
    questions: [
      q(1, t('Which one is living?', 'ان میں جاندار کون سا ہے؟'), ['chair', 'tree', 'stone'], 1, t('A tree grows.', 'درخت بڑھتا ہے۔')),
      q(
        1,
        t('Which one is non-living?', 'ان میں بے جان کون سی ہے؟'),
        ['ball', 'bird', 'fish'],
        0,
        t('A ball does not eat or grow.', 'گیند نہ کھاتی ہے نہ بڑھتی ہے۔'),
      ),
      q(
        2,
        t('What do plants need to grow?', 'پودوں کو بڑھنے کے لیے کیا چاہیے؟'),
        ['sand only', 'darkness', 'water and sunlight'],
        2,
        t('Plants need water and light.', 'پودوں کو پانی اور روشنی چاہیے۔'),
      ),
      q(
        2,
        t('Which animal lives in water?', 'کون سا جانور پانی میں رہتا ہے؟'),
        ['fish', 'goat', 'hen'],
        0,
        t('Fish breathe in water.', 'مچھلی پانی میں سانس لیتی ہے۔'),
      ),
      q(
        3,
        t('Why is a car non-living?', 'گاڑی بے جان کیوں ہے؟'),
        ['it is big', 'it does not grow', 'it has wheels'],
        1,
        t('Moving alone does not make something living.', 'صرف چلنے سے کوئی چیز جاندار نہیں ہوتی۔'),
      ),
      q(
        3,
        t('Which part of a plant takes in water?', 'پودے کا کون سا حصہ پانی جذب کرتا ہے؟'),
        ['flower', 'leaf', 'root'],
        2,
        t('Roots take water from the soil.', 'جڑیں مٹی سے پانی لیتی ہیں۔'),
      ),
    ],
  },
  {
    id: 'b-math',
    band: 'B',
    subjectId: 'math',
    title: t('Fractions', 'کسریں (Fractions)'),
    steps: [
      t(
        'A fraction is part of a whole. Cut a roti into 4 equal parts: each part is 1/4.',
        'کسر کسی پوری چیز کا حصہ ہے۔ روٹی کے 4 برابر ٹکڑے کریں تو ہر ٹکڑا 1/4 ہے۔',
      ),
      t(
        'The bottom number counts all the equal parts. The top number counts the parts you take.',
        'نیچے والا عدد کل برابر حصے بتاتا ہے اور اوپر والا عدد لیے گئے حصے۔',
      ),
      t(
        'To add fractions with the same bottom number, add the top numbers: 1/5 + 2/5 = 3/5.',
        'اگر نیچے والا عدد ایک جیسا ہو تو صرف اوپر والے اعداد جمع کریں: 1/5 + 2/5 = 3/5۔',
      ),
    ],
    questions: [
      q(1, t('Which is one half?', 'آدھا کون سا ہے؟'), ['1/2', '1/3', '2/1'], 0, t('One of two equal parts.', 'دو برابر حصوں میں سے ایک۔')),
      q(
        1,
        t('A pizza has 8 slices. You eat 3. What fraction?', 'پیزا کے 8 ٹکڑے ہیں۔ آپ نے 3 کھائے۔ کتنی کسر؟'),
        ['8/3', '3/8', '3/5'],
        1,
        t('3 parts out of 8.', '8 میں سے 3 حصے۔'),
      ),
      q(2, same('2/7 + 3/7 = ?'), ['5/14', '5/7', '6/7'], 1, t('Add the top numbers only.', 'صرف اوپر والے اعداد جمع کریں۔')),
      q(2, t('Which equals 1/2?', '1/2 کے برابر کون سی ہے؟'), ['2/6', '3/4', '4/8'], 2, t('4 is half of 8.', '4، 8 کا آدھا ہے۔')),
      q(
        3,
        t('What is 3/4 of 20?', '20 کا 3/4 کتنا ہے؟'),
        ['15', '12', '16'],
        0,
        t('One quarter is 5, so three quarters is 15.', 'ایک چوتھائی 5 ہے، تین چوتھائی 15۔'),
      ),
      q(3, same('1/2 + 1/4 = ?'), ['2/6', '2/4', '3/4'], 2, t('Change 1/2 into 2/4 first.', 'پہلے 1/2 کو 2/4 بنائیں۔')),
    ],
  },
  {
    id: 'b-eng',
    band: 'B',
    subjectId: 'eng',
    title: t('Tenses', 'زمانے (Tenses)'),
    steps: [
      t('A tense tells us when something happens.', 'Tense بتاتا ہے کہ کام کب ہوتا ہے۔'),
      t('Present: I play. Past: I played. Future: I will play.', 'حال: I play۔ ماضی: I played۔ مستقبل: I will play۔'),
      t('Some verbs change shape in the past: go becomes went.', 'کچھ verbs ماضی میں بدل جاتے ہیں: go سے went۔'),
    ],
    questions: [
      q(
        1,
        t('Which is past tense?', 'ماضی کون سا ہے؟'),
        ['walk', 'walked', 'will walk'],
        1,
        t('-ed often shows the past.', 'ed اکثر ماضی ظاہر کرتا ہے۔'),
      ),
      q(
        1,
        t('Which is future tense?', 'مستقبل کون سا ہے؟'),
        ['will read', 'read yesterday', 'reads'],
        0,
        t('"Will" points ahead.', 'will مستقبل بتاتا ہے۔'),
      ),
      q(2, t('Past of "go"?', '"go" کا ماضی؟'), ['goed', 'gone to', 'went'], 2, t('Go is irregular.', 'go بے قاعدہ verb ہے۔')),
      q(
        2,
        t('She ___ to school every day.', 'She ___ to school every day.'),
        ['go', 'goes', 'going'],
        1,
        t('With she, add es.', 'she کے ساتھ es لگتا ہے۔'),
      ),
      q(
        3,
        t('They ___ lunch when the bell rang.', 'They ___ lunch when the bell rang.'),
        ['were eating', 'are eating', 'eats'],
        0,
        t('A past action that was in progress.', 'ماضی میں جاری کام۔'),
      ),
      q(
        3,
        t('Past of "teach"?', '"teach" کا ماضی؟'),
        ['teached', 'taught', 'tought'],
        1,
        t('Teach becomes taught.', 'teach سے taught بنتا ہے۔'),
      ),
    ],
  },
  {
    id: 'b-sci',
    band: 'B',
    subjectId: 'sci',
    title: t('The water cycle', 'آبی چکر (Water cycle)'),
    steps: [
      t(
        'The sun heats water. It turns into vapour and rises. This is evaporation.',
        'سورج پانی کو گرم کرتا ہے۔ پانی بخارات بن کر اوپر جاتا ہے۔ اسے evaporation کہتے ہیں۔',
      ),
      t(
        'High up, the vapour cools into tiny drops and makes clouds. This is condensation.',
        'اوپر بخارات ٹھنڈے ہو کر ننھے قطرے اور بادل بناتے ہیں۔ اسے condensation کہتے ہیں۔',
      ),
      t('The drops join and fall as rain. This is precipitation.', 'قطرے مل کر بارش بن کر گرتے ہیں۔ اسے precipitation کہتے ہیں۔'),
    ],
    questions: [
      q(
        1,
        t('What heats the water?', 'پانی کو کون گرم کرتا ہے؟'),
        ['the moon', 'the sun', 'the wind'],
        1,
        t('The sun gives the heat.', 'حرارت سورج سے ملتی ہے۔'),
      ),
      q(
        1,
        t('What are clouds made of?', 'بادل کس سے بنتے ہیں؟'),
        ['tiny water drops', 'smoke', 'cotton'],
        0,
        t('Cooled vapour forms drops.', 'ٹھنڈے بخارات قطرے بنتے ہیں۔'),
      ),
      q(
        2,
        t('Water turning into vapour is called…', 'پانی کا بخارات بننا کہلاتا ہے…'),
        ['condensation', 'freezing', 'evaporation'],
        2,
        t('Liquid becomes gas.', 'مائع گیس بن جاتا ہے۔'),
      ),
      q(
        2,
        t('Rain falling is called…', 'بارش کا گرنا کہلاتا ہے…'),
        ['evaporation', 'precipitation', 'melting'],
        1,
        t('Water comes back down.', 'پانی واپس زمین پر آتا ہے۔'),
      ),
      q(
        3,
        t('Why do drops form high up?', 'اوپر قطرے کیوں بنتے ہیں؟'),
        ['the air is cooler', 'the air is hotter', 'there is no air'],
        0,
        t('Cooling turns vapour into liquid.', 'ٹھنڈک بخارات کو مائع بناتی ہے۔'),
      ),
      q(
        3,
        t('Wet clothes dry faster when it is…', 'گیلے کپڑے کب جلدی سوکھتے ہیں؟'),
        ['cold and still', 'raining', 'warm and windy'],
        2,
        t('Heat and wind speed up evaporation.', 'گرمی اور ہوا evaporation تیز کرتی ہیں۔'),
      ),
    ],
  },
  {
    id: 'c-math',
    band: 'C',
    subjectId: 'math',
    title: t('Linear equations', 'یک درجی مساوات (Linear equations)'),
    steps: [
      t('An equation is like a balance. Both sides are equal.', 'مساوات ترازو کی طرح ہے۔ دونوں طرف برابر ہوتے ہیں۔'),
      t('Whatever you do to one side, do the same to the other.', 'جو عمل ایک طرف کریں، وہی دوسری طرف بھی کریں۔'),
      t(
        'For 3x + 5 = 20: first take 5 from both sides, then divide both sides by 3.',
        '3x + 5 = 20 کے لیے: پہلے دونوں طرف سے 5 نکالیں، پھر دونوں کو 3 پر تقسیم کریں۔',
      ),
      t('Check by putting your value of x back into the equation.', 'آخر میں x کی قیمت مساوات میں رکھ کر جانچیں۔'),
    ],
    questions: [
      q(1, same('x + 4 = 9, x = ?'), ['13', '5', '4'], 1, t('Take 4 from both sides.', 'دونوں طرف سے 4 نکالیں۔')),
      q(1, same('3x = 12, x = ?'), ['4', '9', '36'], 0, t('Divide both sides by 3.', 'دونوں طرف 3 پر تقسیم کریں۔')),
      q(2, same('2x + 6 = 14, x = ?'), ['10', '7', '4'], 2, t('Subtract 6, then halve.', '6 نکالیں، پھر آدھا کریں۔')),
      q(2, same('5x − 3 = 22, x = ?'), ['4', '5', '6'], 1, t('Add 3, then divide by 5.', '3 جمع کریں، پھر 5 پر تقسیم کریں۔')),
      q(
        3,
        same('4x + 3 = 2x + 11, x = ?'),
        ['4', '7', '2'],
        0,
        t('Move 2x across first: 2x + 3 = 11.', 'پہلے 2x دوسری طرف لے جائیں: 2x + 3 = 11۔'),
      ),
      q(3, same('3(x − 2) = 15, x = ?'), ['5', '3', '7'], 2, t('Divide by 3, then add 2.', '3 پر تقسیم کریں، پھر 2 جمع کریں۔')),
    ],
  },
  {
    id: 'c-eng',
    band: 'C',
    subjectId: 'eng',
    title: t('Active and passive voice', 'Active اور Passive voice'),
    steps: [
      t('In active voice the doer comes first: Ali reads a book.', 'Active voice میں کام کرنے والا پہلے آتا ہے: Ali reads a book.'),
      t(
        'In passive voice the thing acted on comes first: A book is read by Ali.',
        'Passive voice میں جس چیز پر کام ہو وہ پہلے آتی ہے: A book is read by Ali.',
      ),
      t(
        'Passive uses a form of "be" and the third form of the verb.',
        'Passive میں "be" کی کوئی شکل اور verb کی تیسری شکل استعمال ہوتی ہے۔',
      ),
    ],
    questions: [
      q(
        1,
        t('Which sentence is active?', 'Active جملہ کون سا ہے؟'),
        ['The ball was kicked.', 'Sara kicked the ball.', 'The ball was kicked by Sara.'],
        1,
        t('The doer comes first.', 'کام کرنے والا پہلے ہے۔'),
      ),
      q(
        1,
        t('Which sentence is passive?', 'Passive جملہ کون سا ہے؟'),
        ['The letter was written.', 'He wrote a letter.', 'She writes daily.'],
        0,
        t('The letter receives the action.', 'کام letter پر ہوا ہے۔'),
      ),
      q(
        2,
        t('Third form of "write"?', '"write" کی تیسری شکل؟'),
        ['wrote', 'writed', 'written'],
        2,
        t('write, wrote, written.', 'write، wrote، written۔'),
      ),
      q(
        2,
        t('Passive of "They clean the room."', '"They clean the room." کا passive'),
        ['The room cleaned.', 'The room is cleaned.', 'The room is cleaning.'],
        1,
        t('is + third form.', 'is کے ساتھ تیسری شکل۔'),
      ),
      q(
        3,
        t('Passive of "She was painting a wall."', '"She was painting a wall." کا passive'),
        ['A wall was being painted.', 'A wall was painted.', 'A wall is being painted.'],
        0,
        t('Keep the continuous: was being.', 'جاری فعل کے لیے was being۔'),
      ),
      q(
        3,
        t('Passive of "Someone has taken my pen."', '"Someone has taken my pen." کا passive'),
        ['My pen was take.', 'My pen has been taken.', 'My pen has taken.'],
        1,
        t('has been + third form.', 'has been کے ساتھ تیسری شکل۔'),
      ),
    ],
  },
  {
    id: 'c-sci',
    band: 'C',
    subjectId: 'sci',
    title: t('Cells', 'خلیے (Cells)'),
    steps: [
      t('All living things are made of cells.', 'تمام جاندار خلیوں سے بنے ہوتے ہیں۔'),
      t(
        'The nucleus controls the cell. Mitochondria release energy.',
        'Nucleus خلیے کو کنٹرول کرتا ہے۔ Mitochondria توانائی خارج کرتے ہیں۔',
      ),
      t('Plant cells also have a cell wall and chloroplasts.', 'پودوں کے خلیوں میں cell wall اور chloroplasts بھی ہوتے ہیں۔'),
    ],
    questions: [
      q(
        1,
        t('Which part controls the cell?', 'خلیے کو کون سا حصہ کنٹرول کرتا ہے؟'),
        ['membrane', 'nucleus', 'vacuole'],
        1,
        t('The nucleus holds the instructions.', 'ہدایات nucleus میں ہوتی ہیں۔'),
      ),
      q(
        1,
        t('All living things are made of…', 'تمام جاندار کس سے بنے ہیں؟'),
        ['cells', 'stones', 'metal'],
        0,
        t('Cells are the building blocks.', 'خلیے بنیادی اکائی ہیں۔'),
      ),
      q(
        2,
        t('Which is found only in plant cells here?', 'ان میں صرف پودوں کے خلیے میں کیا ہے؟'),
        ['nucleus', 'cytoplasm', 'cell wall'],
        2,
        t('Animal cells have no cell wall.', 'جانوروں کے خلیے میں cell wall نہیں ہوتی۔'),
      ),
      q(
        2,
        t('Where is energy released?', 'توانائی کہاں خارج ہوتی ہے؟'),
        ['ribosome', 'mitochondria', 'cell wall'],
        1,
        t('Respiration happens there.', 'Respiration وہاں ہوتی ہے۔'),
      ),
      q(
        3,
        t('Chloroplasts are needed for…', 'Chloroplasts کس کے لیے ضروری ہیں؟'),
        ['photosynthesis', 'digestion', 'breathing in'],
        0,
        t('They capture light.', 'یہ روشنی جذب کرتے ہیں۔'),
      ),
      q(
        3,
        t('What controls what enters a cell?', 'خلیے میں کیا داخل ہو، یہ کون طے کرتا ہے؟'),
        ['cell wall', 'nucleus', 'cell membrane'],
        2,
        t('The membrane is selective.', 'Membrane انتخاب کرتی ہے۔'),
      ),
    ],
  },
]

export const chaptersFor = (classId: string) => CHAPTERS.filter((c) => c.band === bandFor(classId))
