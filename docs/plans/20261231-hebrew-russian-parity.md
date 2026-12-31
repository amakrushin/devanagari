# Hebrew and Russian feature parity

## Overview
- Bring the Hebrew and Russian courses up to what the Devanagari course offers: all 11 phrase
  topics, 100 recall words, a numbers group, and a pronunciation clip on every card.
- Gendered phrases get two cards, one per form, each with its own clip.
- Almost all of the work is course data. Code changes: Hebrew's audio block in the registry and
  its audio directory in the service worker.

| | Devanagari | Russian now → after | Hebrew now → after |
|---|---|---|---|
| Phrase topics | 11 (305 phrases) | 5 (135) → 11 (305 + pairs) | 0 → 11 (305 + pairs) |
| Recall words | 100 | 35 → 100 | 35 → 100 |
| Numbers | 10 digits | none → 0–10 | none → 0–10 |
| Clips | phrases | every card → every card | none → every card |

### Out of scope
- Daily words stay at 40 per course (Devanagari has 460).
- No syllable or vowel-point group matching the Devanagari combinations and compounds.
- No clips on daily-word cards or on Devanagari combinations, compounds and words.

## Context (from discovery)
- `js/courses.js`: Hebrew has no `audio` block. `js/audio.js`, `js/app.js` and
  `tools/generate-audio.mjs` are already course-independent and need no feature change.
- `js/app.js`: a glyph with a plain space is a phrase; right-to-left is applied per course.
- `sw.js`: precaches the audio manifests and prefetches the clips of the listed directories. A
  manifest listed in `SHELL` but missing on disk makes the whole install fail.
- `russian.json`: letters, `ruwords`, then greetings, basics, shopping, directions, questions.
- `hebrew.json`: letters, `finals`, `hewords`; no group is flagged `audio`.
- `tests/russian-data.test.mjs`: the mirror test requires equal group sizes and matching notes by
  index, so it must learn about pairs.
- `tests/courses.test.mjs` and `tests/audio-data.test.mjs` assert that Hebrew has no audio.
- Baseline: 169 tests pass.
- Voice probe: the installed gTTS lists Hebrew as `iw` and produced clips. Pointed masculine and
  feminine forms of the same spelling gave different clips; unpointed text gave different clips
  on two runs. Correct pronunciation still has to be checked by ear.

## Development Approach
- **testing approach**: regular (code first, then tests), tests in the same task, as in the
  previous plans of this project
- complete each task fully, with all tests passing, before the next one
- update this plan when scope changes
- minimal code comments, no new acronyms, no commits until explicitly asked

## Testing Strategy
- unit and data tests via `node --test`
- no e2e suite in this project; browser check in the acceptance task
- tests cover structure, not language quality; that needs the review in Task 7

## Progress Tracking
- mark completed items with `[x]` immediately when done
- add newly discovered tasks with ➕ prefix
- document issues/blockers with ⚠️ prefix

## Solution Overview
- The Devanagari topics are the source list. Each source phrase maps to one card, or to two
  adjacent cards when the natural wording depends on gender.
- Existing slugs never change, so saved progress and existing clips stay valid.
- The mirror check moves to a helper shared by both courses' tests.
- Hebrew audio is switched on only in the task that also generates its clips, so neither the
  tests nor the service worker ever see a missing manifest.

## Technical Details

### Gender pairs
- Pair only when the form depends on the speaker or the person addressed. The masculine card
  comes first and keeps the base slug; the feminine slug adds `f`.
- The English note is the source note plus a suffix: ` (man speaking)` / ` (woman speaking)` or
  ` (to a man)` / ` (to a woman)`. The suffix also makes the English → language direction
  unambiguous.
- When speaker and addressee would both vary, reword so only one does. Never four cards.
- Third persons and groups use the ordinary masculine or plural form, without a pair.
- Russian addresses people with polite вы, so its pairs come mainly from the speaker's past tense
  and short adjectives. Existing cards to pair: `Я понял.` and `Я потерялся.`

### Hebrew text
- Everyday unpointed spelling. When both forms of a pair are spelled the same, put vowel points
  on the distinguishing word: `זה שלְךָ.` / `זה שלָךְ.` This keeps glyphs unique, the card
  readable without a hint, and the voice on the right form.
- ➕ Ambiguous single words (`ספר`, `בן`) and phrases where `את` means "you" carry a pointed
  `tts` from the start.
- If the voice misreads an ordinary unpointed phrase, add a pointed `tts` and leave `glyph` alone.
- `roman` is Latin, using the letter cards' values (`kh`, `ts`, `sh`), with `?` when the glyph
  has one.
- Slugs: `p` plus Latin letters for phrases, `w…` for words.

### Localised notes
- Notes copy the Devanagari source except for these substitutions, kept as a table per course in
  the tests. Matching is by whole word, so `nepal` never matches inside `nepali`:

| Source | Russian | Hebrew |
|---|---|---|
| nepali | russian | hebrew |
| nepal | russia | israel |
| kathmandu | moscow | tel aviv |
| ratnapark | the center | the center |
| dal bhat | borscht | hummus |
| momos | pelmeni | falafel |

### Phrase wording
- No commas or digits; exactly one closing `.` or `?`. Capitals only at the start and in proper
  nouns (Russian).
- Glyphs are unique across a course, but the source repeats itself: "that is too much" is in both
  shopping and transport, and "just a little" and "nothing needed" have near-twins in food. Give
  repeated meanings different wording.

### Group order
- Letters, words, `numbers`, then topics in Devanagari order: greetings, basics, shopping, time,
  directions, transport, food, smalltalk, questions, grammar, artschool. Selection is stored by
  group id, so inserting groups is safe for saved progress.

### Words and numbers
- Add 65 words to each recall group, taken from the meanings of the Devanagari `words` group.
  Skip meanings already present and those needing two words, such as "elder sister". The source
  barely covers 65 for Hebrew (`פה` is already "here", `ילד` already "boy"), so fill any gap with
  common words from outside it.
- ➕ No daily word had to be promoted: enough basic words were free in both courses, so the
  daily files are unchanged.
- `numbers` holds 0–10 as words: recall, audible, slugs `n0`–`n10`, note = English number word.
  Hebrew uses the feminine counting forms (`אחת, שתיים, שלוש`).

### Letter audio
- Every Hebrew letter gets a `tts` with its Hebrew name (`אלף`, `בית`, …); final forms say the
  name plus `סופית`.

### Clip volume
- Hebrew needs at least 443 clips before pairs (27 letters, 100 words, 11 numbers, 305 phrases).
  Russian adds at least 246 (65 words, 11 numbers, 170 phrases).
- At the current average clip size the total grows from about 7 MB to roughly 17–20 MB. Every
  installed course downloads all courses' clips, as it does today. Accepted here.
- Clips are cached by slug and never refreshed. Corrections made before release cost nothing;
  replacing a released clip requires bumping `AUDIO_CACHE`, which downloads everything again.

## Implementation Steps

### Task 1: Pair-aware mirror check and Russian pairs

**Files:**
- Create: `tests/phrase-mirror.mjs`
- Create: `tests/phrase-mirror.test.mjs`
- Modify: `russian.json`, `tests/russian-data.test.mjs`
- Create: `audio/russian/*.mp3`; Modify: `audio/russian/manifest.json`

- [x] add a helper that walks source and target phrases together, accepts one card or an adjacent
      pair per source phrase, and applies the course's substitution table
- [x] test the helper: single card, both pair kinds, missing half, wrong order, missing phrase,
      extra phrase, whole-word substitution of `nepal` and `nepali`
- [x] use the helper in the Russian mirror test in place of the size and index checks
- [x] pair `Я понял.` and `Я потерялся.`, keeping their slugs
- [x] run `node tools/generate-audio.mjs russian`
- [x] run tests - must pass before Task 2

### Task 2: Remaining Russian topics

**Files:**
- Modify: `russian.json`, `tests/russian-data.test.mjs`
- Create: `audio/russian/*.mp3`; Modify: `audio/russian/manifest.json`

- [x] author time (30), transport (25) and food (30), with pairs where needed
- [x] author smalltalk (25), grammar (30) and artschool (30), with pairs where needed; grammar
      cards show the natural Russian pattern, not a word-for-word copy
- [x] put all 11 topics in Devanagari order
- [x] extend the group-order and phrase-group tests to 11 topics, with the substitution table
- [x] let the Russian phrase-shape test accept capitalised proper nouns after the first word; it
      rejects `Я живу в Москве.` today
- [x] generate clips, rerunning until none is missing
- [x] run tests - must pass before Task 3

### Task 3: Russian words and numbers

**Files:**
- Modify: `russian.json`, `russian-words.json`, `tests/russian-data.test.mjs`
- Create: `audio/russian/*.mp3`; Modify: `audio/russian/manifest.json`

- [x] grow `ruwords` to 100 and refill the daily file to 40
- [x] add the `numbers` group after `ruwords` and update the group-order test
- [x] test: 100 recall words, 40 daily words, no overlap between them
- [x] test: numbers cover 0–10 in order, are recall and audible, and decompose into taught letters
- [x] generate clips
- [x] run tests - must pass before Task 4

### Task 4: Hebrew letter names, words and numbers

**Files:**
- Modify: `hebrew.json`, `hebrew-words.json`, `tests/hebrew-data.test.mjs`

- [x] add `tts` names to the 22 letters and 5 final forms
- [x] grow `hewords` to 100 and refill the daily file to 40
- [x] add the `numbers` group after `hewords`; update the group-order test and drop "Five" from
      its name
- [x] flag every group `"audio": true`; this has no effect until Task 6
- [x] test: every letter has a Hebrew `tts`, every group is flagged, word counts and overlap,
      numbers shape
- [x] run tests - must pass before Task 5

### Task 5: Hebrew phrase topics

**Files:**
- Modify: `hebrew.json`, `tests/hebrew-data.test.mjs`

- [x] limit the no-space, single-word and no-points tests to letters, words and numbers
- [x] test phrase shape: at least two words, Hebrew letters with optional points, ends in `.` or
      `?`, Latin `roman` with a matching question mark, unique NFC glyphs, slug pattern
- [x] test: a pair whose spelling matches once points are removed has points on both cards
- [x] author greetings, basics, shopping and time (110 source phrases) with pairs; add them to the
      mirror and group-order tests and run the tests
- [x] author directions, transport, food and smalltalk (110) the same way
- [x] author questions, grammar and artschool (85) the same way
- [x] run tests - must pass before Task 6

### Task 6: Turn on Hebrew audio

**Files:**
- Modify: `js/courses.js`, `sw.js`
- Modify: `tests/courses.test.mjs`, `tests/audio-data.test.mjs`
- Create: `audio/hebrew/*.mp3`, `audio/hebrew/manifest.json`

- [x] add `audio: {lang: 'iw', dir: 'audio/hebrew/'}` to the Hebrew course
- [x] run `node tools/generate-audio.mjs hebrew` until none is missing; pacing alone takes at
      least 9 minutes, so run it in the background
- [x] add the Hebrew manifest to `SHELL` and its directory to `AUDIO_DIRS`; leave `AUDIO_CACHE`
      unchanged because no released clip changes
- [x] update the two tests that assert Hebrew is silent
- [x] test: `sw.js` lists the manifest and directory of every course with an audio block
- [x] run tests - must pass before Task 7

### ➕ Task 6a: Sound for letters and digits in every course

**Files:**
- Modify: `tools/generate-characters.mjs`, `characters.json`, `js/app.js`, `tests/data.test.mjs`
- Create: 59 clips in `audio/devanagari/`

- [x] flag Devanagari `characters` and `digits` as audible; Russian and Hebrew already are
- [x] fix the character generator, which dropped every `audio` flag when run
- [x] speak the character after a letter or digit quiz is answered, in place of the chime, and
      hold the card for 1.7 s; playing it earlier would give the answer away
- [x] generate the clips after the Hebrew run
- [x] run tests - must pass before Task 7

### ➕ Task 6b: Local server and double click

**Files:**
- Create: `Makefile`
- Modify: `js/app.js`, `README.md`

- [x] `make serve` starts the local server
- [x] a double click on a lesson starts it; a single click still selects it
- [x] checked in a headless browser for all three courses, together with the letter quiz sound

### Task 7: Language and listening review (stop for the user)

This task needs a person. Prepare the material, then stop; Task 8 starts only after the user
confirms the review. Without a fluent speaker, the user decides whether to release anyway.

**Files:**
- Modify: `russian.json`, `hebrew.json` and affected clips, as corrections require

- [ ] produce a review table per course outside the repository: glyph, reading, English, pair
- [ ] get the text reviewed, ideally by a fluent speaker; Hebrew first, as it is all new
- [ ] listen to all Hebrew letter names, words and numbers, every pair that uses vowel points, and
      a sample of each topic; single unpointed words give the voice no context
- [ ] listen to the new Russian words and numbers and a sample of each new topic
- [ ] for each correction, edit the text or `tts`, delete that clip and rerun the generator
- [ ] run tests - must pass before Task 8

### Task 8: Version bump and acceptance

**Files:**
- Modify: `js/app.js`, `sw.js`, `icons/*`

- [x] bump APP_VERSION to 0.8.0 and CACHE_VERSION to match, regenerate icons
- [ ] in a browser, check both courses: play buttons on letters, words, numbers and phrases; both
      recall directions; Hebrew punctuation and points; long phrases on a phone-sized screen
- [ ] check that long Russian words fit a narrow screen; `.glyph-phrase` has no `overflow-wrap`,
      so add it if one overflows
- [ ] check that saved 0.7.0 Russian progress loads with its learned cards intact
- [ ] update from 0.7.0 on a throttled connection: the install waits for all new clips (at least
      689) before the new version takes over. If that stalls, stop the install waiting for clips
- [ ] check offline playback after the first visit
- [ ] confirm Devanagari is unchanged
- [x] run full test suite: `node --test`

### Task 9: [Final] Update documentation
- [x] README: Hebrew and Russian content, Hebrew audio directory, pair and vowel-point rules
- [ ] move this plan to `docs/plans/completed/`

## Post-Completion
- Try the update from 0.7.0 on a real iPhone, since clip download time there is untested.
- Update each installed app once while online so it downloads the new clips.
- Daily words can grow towards 460 later as pure data.
