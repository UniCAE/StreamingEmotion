# Contributing

Thank you for helping. Small, focused pull requests are easiest to review.

## Set up

Run `./scripts/setup.sh` once. `npm test` and `pytest` work without the models, so you can change much of the code without the 2.9 GB download. Browser tests (`npm run test:ui`) need the models, Google Chrome and `ffmpeg`.

## Reporting a wrong reading

This is the most useful thing you can send. Include:

- the sentence and the two or three lines before it
- what Undersay said, and what you think it should say
- which signals mattered (words, voice, face, gesture)

Please do not upload recordings of people who have not agreed to it.

## Changing how things are read

- Fix the general cause. A rule written for one sentence will be declined.
- Run `.venv/bin/python scripts/evaluate.py tests/data/dev.json --show` before and after, and put both results in the pull request. Do not tune against `tests/data/heldout.json`.
- For gestures and expressions, add a test for the movement and one for a similar movement that must *not* count.
- Keep the page responsive. Anything slower than one video frame belongs in a worker or the local service.

## Interface text

Chinese strings are the keys. Every new string needs an English entry in `web/lib/en.js`, and a test checks this. To add a language, start from that file.

## Example clips

Only clips that may be redistributed go into the repository. Add the source page and licence to `web/demos/list.json`. `scripts/demos.py` does the cutting.
