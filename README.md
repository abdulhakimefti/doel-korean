# Doel Korean (দোয়েল)

Job-ready Korean for Bangla speakers. Every word, sentence and screen is in Bangla and English.
No account, no server, no keys. Progress stays in the browser.

## What is inside

- 65 lessons on two metro lines: 30 main lessons and 35 job lessons (15 for any job, 20 for restaurants)
- 300 words and 280 work phrases, each with Bangla and English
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

Lessons are plain text in `src/content/*.txt`, one entry per line, parts split by `|`:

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
- The talks are scripted practice. They look for key words in your reply; there is no AI behind them.
- The voice comes from the phone or browser. Chrome, Edge, Android and iPhone normally have a Korean one. Without it, the app shows text instead.
- Speech checking needs Chrome, Edge or Safari and an internet connection. The browser maker's service hears the audio.
- "Sounds like" hints come from sound rules and can miss exceptions.
- Leaderboard scores are sent by each learner's own browser to public Nostr relays. The signature stops anyone changing your score, but it cannot stop somebody from making up their own. Deleting is a request that relays may ignore.
- Visa rules were checked on 2026-12-22 and will change. Ask 1345 or the university.

## Fonts

All under the SIL Open Font License, from [Fontsource](https://fontsource.org): Anek Bangla, Hind Siliguri, Poppins, Anton, Black Han Sans, Noto Sans KR.
