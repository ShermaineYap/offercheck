# OfferCheck

**Paste a job offer you got on WhatsApp, Telegram or social media. OfferCheck marks the parts that read like a Malaysian part-time job scam and tells you what to do next.** The model runs entirely in your browser, so the message never leaves your phone.

Live app: https://shermaineyap.github.io/offercheck/

Demo video: see `media/OfferCheck_demo.mp4` (link to YouTube in the Devpost submission).

Built by Shermaine Yap (APU, Malaysia) for the ML Empowerment Build Challenge 4.0.

> **LaunchPad Hacks version:** this branch adds screenshot reading on the device and Semak Mule checks for the numbers in a message. Live at https://shermaineyap.github.io/offercheck-launchpad/. What was added, and how it was measured, is in [LAUNCHPAD.md](LAUNCHPAD.md).

## Why

Malaysian police recorded 8,926 part-time job scam cases and RM222.9 million in losses in 2025, up 144% on 2024 ([The Star, 10 Jan 2026](https://www.thestar.com.my/news/nation/2026/01/10/cops-no-fees-for-job-applications)), and another 1,537 cases with RM31.8 million lost in January to March 2026 ([NST](https://www.nst.com.my/amp/news/nation/2026/05/1430474/malaysia-records-1537-job-scam-cases-rm318mil-losses-q1)). The offers arrive as short, casual chat messages in English, Malay or a mix of both. Bank Negara Malaysia has found that about 95% of online fraud cases are transfers the victim authorised themselves ([RinggitPlus](https://ringgitplus.com/en/guides/how-to-spot-and-avoid-financial-scams/)), so the best moment to stop the scam is when the message is read.

Most published fake-job detectors are trained on EMSCAD: 17,880 English job-board ads from 2012 to 2014, of which 866 are fraudulent ([Vidros et al., 2017](https://mdpi.com/1999-5903/9/1/6)). We tested whether a model like that works on the messages Malaysians actually receive.

## Results

Test set: 78 real Malaysian messages (32 scams, 46 genuine job posts). None of them were used for training. Threshold 0.5.

| | Standard model (EMSCAD only, word TF-IDF) | Same design as OfferCheck, EMSCAD only | **OfferCheck** |
|---|---|---|---|
| Scams caught | 9/32 (28%) | 6/32 (19%) | **29/32 (91%)** |
| Genuine posts wrongly flagged | 7/46 (15%) | 4/46 (9%) | **8/46 (17%)** |
| AUC | 0.60 | 0.61 | **0.93** |
| F1 on EMSCAD's own test split | 0.82 | 0.82 | **0.82** |

95% bootstrap intervals for OfferCheck: scams caught 80–100%, genuine posts wrongly flagged 7–29%. With 78 messages these numbers are uncertain.

- The standard model is excellent on its own data (AUC 0.985) and close to chance on Malaysian messages (AUC 0.60). That gap is the main finding.
- The ablation in the middle column shows that the improvement comes from the Malaysian training data, not the change in model design.
- Adding Malaysian data did not hurt performance on EMSCAD.
- Results by language: English 19/22 scams caught, 6/39 genuine posts flagged. Malay 10/10 scams caught, 2/7 genuine posts flagged (very small sample).

All numbers come from `results/metrics.json`, produced by `ml/train.py`.

## How it works

1. **Data.** EMSCAD, plus 171 Malaysian-style messages written for this project (`data/train_my_synthetic.py`): 92 scams and 79 genuine posts in English, Malay and Manglish. The scam examples follow modus operandi described by PDRM, banks and platforms: like-and-subscribe tasks, prepaid "merchant" tasks, product boosting, fake HR and job-portal impersonation, registration-fee home jobs, mule-account offers and overseas job traps. The genuine examples are written just as casually, with emojis, RM amounts and "no experience needed", so the model cannot learn that informal messages are scams.
2. **Model.** TF-IDF on word 1–2 grams plus character 3–5 grams (which helps with Manglish spelling), then logistic regression. The Malaysian examples are weighted 8× because EMSCAD is much larger.
3. **In the browser.** The vectoriser vocabulary, IDF weights and coefficients are exported to `web/public/model.json` (1.2 MB, 377 KB gzipped). `web/src/scorer.ts` re-implements scikit-learn's tokenisers. Tests check that it reproduces Python's probabilities on all 78 test messages within 0.01, with identical decisions.
4. **Explanations.** Each feature's contribution (TF-IDF value × coefficient) is spread back onto the words of the message and shown as highlighter marks. These are the model's actual reasons, not a chatbot's narration.

## Test data and ethics

- `data/test_scam_real.jsonl`: 32 scam messages (22 English, 10 Malay) from 12 independent sources. They were transcribed from chat screenshots in Malaysian news and blog reports (Vulcan Post, World of Buzz, Sinar Harian) or copied from posts on the Lowyat forum and a Malay blog where victims shared the messages they received. Each line has its source URL, a `group` (messages from the same conversation share a group) and a `stage` (`first_contact` or `follow_up`).
- `data/test_genuine_lowyat.jsonl`: 39 genuine posts from the Lowyat Job Enlistments board (first 420 characters). Posts that looked doubtful, such as paid fake reviews or "document forwarder" offers, were left out.
- `data/test_genuine_maukerja.jsonl`: 7 Malay-language part-time ads from Maukerja (excerpts).
- Phone numbers, e-mail addresses, personal names and bank account numbers are replaced with `[phone]`, `[email]`, `[name]` and `[account]`.
- Leakage check: the same person wrote the training messages and collected the test set, so `ml/train.py` reports each test message's nearest training message by character n-gram cosine similarity. The maximum is 0.45 and the median 0.20, so there are no near-copies.
- If you own a quoted message and want it removed, please open an issue.

## Limitations

- The test set is small (78 messages) and mostly from 2021 to 2024.
- OfferCheck misses follow-up messages with no pay or task language, for example a "recruiter" describing their digital marketing company.
- It wrongly flags some short or vague genuine posts, for example "looking for F&B helper, PM if interested".
- The three bands on the result screen (likely scam ≥ 75, unclear 40–75, normal < 40) were chosen after looking at these results. Treat them as a design choice, not a measured result.
- The Malay genuine set has only 7 ads, so the false-alarm rate on Malay messages is barely measured.
- OfferCheck gives a second opinion, not a guarantee.

## Reproduce

```bash
pip install -r requirements.txt
# EMSCAD (Kaggle "Real or Fake Job Posting Prediction"), mirrored on Hugging Face:
curl -L -o data/emscad.csv https://huggingface.co/datasets/victor/real-or-fake-fake-jobposting-prediction/resolve/main/fake_job_postings.csv
python ml/train.py    # trains all three models, writes results/metrics.json and results/test_predictions.csv
python ml/export.py   # writes results/model.json; copy it to web/public/model.json

cd web
npm ci
npx vitest run        # tokeniser and parity tests
npm run dev
```

## What to do if you got a message like this

- Never pay to get a job, to "unlock" tasks or to withdraw your earnings.
- Check the phone number, bank account or company on PDRM Semak Mule: https://semakmule.rmp.gov.my. "No record found" does not mean the number is safe.
- If you have already sent money, call the National Scam Response Centre on **997** straight away. It is open 24 hours a day.

## Licence

MIT. Test messages are quoted for research and public-interest education, with their sources.
