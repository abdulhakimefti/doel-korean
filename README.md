# Doel Korean (দোয়েল)

Job-ready Korean for Bangla speakers. Every word, sentence and screen is in Bangla and English.
No account, no server, no keys. Progress stays in the browser.

## What is inside

- 435 lessons: 370 main lessons in four levels, and 65 job lessons (any job, restaurant, cafe, convenience store, hotel, cleaning, factory)
- 5,431 words and 520 work phrases, each with Bangla and English, and a grammar point in 200 lessons
- TOPIK II practice for levels 3 and 4: three timed mock tests (150 questions), 42 more questions by type, and three sets of writing tasks 51 to 54 with model answers
- All four skills in every lesson: listening, reading, speaking, writing
- Strict lives: 5 lives, a mistake costs one, two right answers on the same point win it back.
  At zero a repair round brings only your mistakes. A lesson needs 80%.
- Spaced review with [FSRS](https://github.com/open-spaced-repetition/ts-fsrs), one memory per skill
- Word boxes from red (don't know) to blue (mastered), and an "I guessed" button
- "What can I do now?" badges, earned by passing a talk without help on two different days
- Shift simulator, number drill, pocket phrases, words from your own workday
- Student visa page: job checker, weekly hours, document list
- Weekly leaderboard with a nickname only
- Works offline once opened, and can be installed on a phone

## Run it

```
npm install
npm run dev        # http://localhost:5199
npm test
npm run typecheck
npm run build      # makes dist/
```

Pushing to `main` publishes the site with GitHub Pages (`.github/workflows/deploy.yml`).

## Add lessons

Main lessons 31 to 370 (`course1.txt` to `course4.txt`) are built, not edited by hand: words come from `tools/dict/*.txt`, sentences, grammar and talks from `tools/lessons/*.txt`, and `python -X utf8 tools/build.py` puts them together. Words that no line of their lesson uses get their sentence from `tools/examples/*.txt`; run `python -X utf8 tools/examples.py` after the build to add and check them. TOPIK questions are in `src/content/topik*.txt`; the first lines of `src/content/topik.ts` explain the types.

The other lessons are plain text in `src/content/*.txt`, one entry per line, parts split by `|`:

| Line | Meaning |
| --- | --- |
| `=M31\|한국어\|বাংলা\|English` | a new lesson (job lessons add a tag at the end) |
| `w\|ko\|bn\|en\|example ko\|example bn\|example en` | a word with its example |
| `p\|ko\|bn\|en` | a phrase |
| `g\|pattern\|bn\|en` and `x\|ko\|bn\|en` | a grammar point and its examples |
| `s\|written\|sounds like\|bn\|en` | a sound rule |
| `d\|A or B\|ko\|bn\|en` | a line of the lesson's talk |
| `q\|bn\|en\|right\|wrong\|wrong` | the question about the talk; the right answer comes first |

`npm test` checks that each lesson is complete and that no meaning is missing.
`tests/e2e/robot.ts` can play lessons through the real screen (see the comment at the top of that file).

## Honest limits

- The Korean was written for this app and has **not yet been checked by a fluent Korean speaker**.
- The word list has about as many words as learners usually need for TOPIK 4, but it is not an official TOPIK list, and finishing the app does not guarantee a level.
- Every word has an example sentence, but no fluent Korean speaker has reviewed them yet.
- The TOPIK questions are our own, at about level 3 to 4. The level shown after a mock test is an estimate. Writing is not marked by the app.
- The talks are scripted practice. They look for key words in your reply; there is no AI behind them.
- The voice comes from the phone or browser. Chrome, Edge, Android and iPhone normally have a Korean one. Without it, the app shows text instead.
- Speech checking needs Chrome, Edge or Safari and an internet connection. The browser maker's service hears the audio.
- "Sounds like" hints come from sound rules and can miss exceptions.
- Leaderboard scores are sent by each learner's own browser to public Nostr relays. The signature stops anyone changing your score, but it cannot stop somebody from making up their own. Deleting is a request that relays may ignore.
- Visa rules were checked on 2026-12-22 and will change. Ask 1345 or the university.

## Word list

Korean words for lessons 31 to 370: 한국어 학습용 어휘 목록 (2003), [National Institute of Korean Language](https://www.korean.go.kr), used under [KOGL Type 1](https://www.kogl.or.kr) (free use with credit). The Bangla and English meanings, sentences, talks and questions were written for this app.

## Fonts

All under the SIL Open Font License, from [Fontsource](https://fontsource.org): Anek Bangla, Hind Siliguri, Poppins, Anton, Black Han Sans, Noto Sans KR.
