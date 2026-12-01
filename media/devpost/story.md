## Problem statement
Malaysian police recorded **8,926 part-time job scam cases and RM222.9 million in losses in 2025**, up 144% on 2024, and another 1,537 cases (RM31.8 million) in January to March 2026. The offers arrive as short, casual WhatsApp and Telegram messages in English, Malay or a mix of both: "like YouTube videos, RM300 a day", "pay RM60 to register for a home packing job". Bank Negara Malaysia has found that about 95% of online fraud cases are transfers the victim authorised themselves, so the best moment to stop the scam is when the message is first read.

Most published fake-job detectors are trained on EMSCAD: 17,880 English job-board ads from 2012 to 2014. **Before building anything, I tested whether a model like that works on real Malaysian messages. It caught 9 of 32.**

## Solution overview
**OfferCheck** is a web app. You paste the job offer you received, and a machine-learning model running **in your browser** scores it, marks the words that make it look like a scam, and tells you what to do next. The message is never sent anywhere. I checked this: the app makes zero network requests while checking.

## Target users
Malaysian students, fresh graduates and anyone looking for part-time work, the people these syndicates target with "easy money" offers. I am one of them.

## Key features
- **Highlighted reasons.** The pasted message is shown back as a chat bubble with the scam-like words marked in highlighter. These are the model's own contributions, not a chatbot's narration.
- **Three clear verdicts:** likely scam, unclear, or nothing typical of a scam, with a 0–100 score.
- **What to do now:** never pay to get a job, check the number or bank account on PDRM Semak Mule, and call the NSRC on 997 (24 hours) if money has already moved.
- **English and Bahasa Melayu** interface, and it reads Malay, English and Manglish messages.
- **Private by design:** runs entirely on the device. No server, no account.
- **"How we tested it" page** in the app, with the full results and limitations.

## Technical implementation
1. **A real Malaysian test set (78 messages).** 32 scam messages from 12 independent sources, transcribed from chat screenshots in Malaysian news and blog reports or copied from victims' Lowyat forum posts (22 English, 10 Malay). 46 genuine part-time and freelance posts from Lowyat Job Enlistments and Maukerja. Phone numbers, names and account numbers are redacted, and every message links to its source.
2. **Baseline.** TF-IDF + logistic regression on EMSCAD. It performs well on its own test split (AUC 0.985) and close to chance on Malaysian messages (AUC 0.60, 9 of 32 scams caught).
3. **Adapted model.** EMSCAD plus 171 Malaysian-style training messages I wrote from police, bank and platform descriptions of these scams: like-and-subscribe tasks, prepaid "merchant" tasks, product boosting, fake HR, registration-fee home jobs and mule-account offers. 79 of them are **genuine posts written just as casually** (emojis, RM amounts, "no experience needed"), so the model cannot learn that informal messages are scams. Features are word 1–2 grams plus character 3–5 grams (for Manglish spelling), with logistic regression.
4. **Results on the 78 real messages:**

| | Standard model | Same design, no Malaysian data | **OfferCheck** |
|---|---|---|---|
| Scams caught | 9/32 | 6/32 | **29/32 (91%)** |
| Genuine posts wrongly flagged | 7/46 | 4/46 | **8/46 (17%)** |
| AUC | 0.60 | 0.61 | **0.93** |
| F1 on EMSCAD test split | 0.82 | 0.82 | **0.82** |

The ablation shows the gain comes from the Malaysian data, not the model design, and EMSCAD performance did not drop. 95% bootstrap intervals: scams caught 80–100%, false alarms 7–29%.

5. **Leakage check.** I wrote the training messages and also collected the test set, so I measured how similar they are. The highest character n-gram cosine similarity between a test message and any training message is 0.45 (median 0.20), so there are no near-copies.
6. **In the browser.** The vectoriser and weights are exported to JSON (377 KB gzipped). A TypeScript re-implementation of scikit-learn's tokenisers reproduces the Python probabilities on all 78 test messages within 0.01. Unit tests enforce this, and the GitHub Actions deploy runs them on every push.

## Creativity and innovation
Instead of wrapping a chatbot, OfferCheck starts from a **measured gap**: models trained on Western job-board ads do not transfer to Malaysian chat scams. It closes that gap with locally grounded data and keeps the whole thing small enough to run on a phone with no server. The highlighter view turns a linear model's weights into something a non-technical person can read at a glance.

## Real-world impact
Part-time job scams are one of Malaysia's fastest-growing scam types. OfferCheck meets people at the moment of decision, before they reply, and points them to the official tools: Semak Mule and the 997 hotline. It costs nothing to run and needs no data from the user, so it can be shared freely in campus groups and family chats.

## Social impact statement
OfferCheck helps students, job seekers and families in Malaysia spot part-time job scams before they lose money, in Malay and English, without giving up their privacy.

## Design and user experience
Mobile-first, because these messages arrive on phones. One paste box, one button, and four real sample messages to try (including one scam it misses, to be honest about its limits). The typeface is Atkinson Hyperlegible, chosen for legibility. There is a single animation: the highlighter swipes across the suspicious words. The interface works in English and Bahasa Melayu, supports keyboard focus and respects reduced-motion settings.

## Limitations
- The test set is small (78 messages) and mostly from 2021 to 2024.
- OfferCheck misses follow-up messages that never mention pay or tasks.
- It wrongly flags some short or vague genuine posts (8 of 46).
- The band cut-offs (75 and 40) were chosen after looking at the results.
- Only 7 genuine Malay posts were tested, so the false-alarm rate on Malay messages is barely measured.
- It is a second opinion, not a guarantee.

## What's next
Collect more real messages (with consent) through a "report a message" option, add Chinese and Tamil, and test a small multilingual transformer against this baseline.

## Built with
Python, scikit-learn, pandas, TypeScript, React, Vite, Vitest, Playwright, GitHub Pages and GitHub Actions. I built OfferCheck with help from Claude (Anthropic's AI assistant) for research, coding and the video. The voiceover is text-to-speech.

## Team
Shermaine Yap Shi Min (solo): research, data collection and labelling, modelling, app, video.
