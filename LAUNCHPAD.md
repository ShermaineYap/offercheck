# OfferCheck for LaunchPad Hacks

This branch (`launchpad`) is the version submitted to LaunchPad Hacks. It extends OfferCheck,
which was first built on 29 Nov 2026 for the ML Empowerment Build Challenge 4.0. That version is
tagged `ml-empowerment-submission` and is still live at https://shermaineyap.github.io/offercheck/.

Live LaunchPad version: https://shermaineyap.github.io/offercheck-launchpad/

## Built before LaunchPad's judging, for another event (29 Nov 2026)
Everything at tag `ml-empowerment-submission`: the Malaysian test set, the training data, the
in-browser model, the result screen with highlights, the Malay interface and the "How we tested it" page.

## Added during LaunchPad Hacks (30 Nov to 4 Dec 2026)
- **Screenshot and poster upload, read on the device** (`web/src/ocr.ts`). Tesseract (English + Malay)
  runs in the browser from files this site serves itself, so the image is never uploaded. Images can
  also be pasted straight into the box.
- **Numbers and links in the message** (`web/src/extract.ts`): Malaysian mobile and landline numbers,
  bank accounts, links (including the number hidden in a `wa.me` link), e-mails and Telegram handles,
  each with a copy button and a link to PDRM Semak Mule, or a short warning.
- **Screenshot clean-up** (`cleanOcrText`): drops times, ticks and status-bar text, joins wrapped lines,
  and treats a line that is only a phone number as the sender (listed for checking, not scored).
- **Evaluation** (`eval/render_screenshots.py`, `web/scripts/eval-launchpad.ts`, results in
  `results/launchpad_eval*.json`) and 12 new unit tests.

## Measured results (same 78 real test messages)
| | Scams caught (of 32) | Genuine flagged (of 46) | Same decision as typed text |
|---|---|---|---|
| Typed text (published OfferCheck result) | 29 | 8 | |
| Screenshot, run 1, light and dark mode | 30 | 11 | 74 of 78 |
| Screenshot, run 2 (sender-line fix), light and dark | 29 | 9 | 77 of 78 |

- Run 1's four changes were all posts close to the 0.5 line, caused by the reader adding the chat
  header's phone number to the message. The sender-line fix was found by looking at these results,
  so run 2 is optimistic.
- The screenshots are computer-rendered chat bubbles (390-pixel-wide phone, 2x). Photos of screens,
  blurry images and decorated posters will read worse.
- Replacing real phone numbers, accounts and e-mails with the training placeholders before scoring
  changed no decisions (78 of 78 the same), so the app scores the message as written.
- Median read time per screenshot: under 1 second in Node on the build machine (`ocr_ms_median_node`).

## Reproduce
```bash
python3 eval/render_screenshots.py          # needs Python Playwright + Chromium
cd web && npm ci && npx vitest run && npx tsx scripts/eval-launchpad.ts
```

## Credits
Tesseract OCR and tesseract.js (Apache-2.0), tesseract.js-data language files, Playwright, plus the
libraries listed in the main README. Code written with help from Claude (Anthropic), an AI assistant.
