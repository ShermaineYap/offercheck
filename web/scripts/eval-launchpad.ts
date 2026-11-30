// LaunchPad Hacks evaluation. Two questions, both on the same 78 real test messages:
//  1. Contact details: users paste real numbers, but the model was trained and tested with
//     placeholders. Does rewriting numbers as placeholders (redactForModel) change decisions?
//  2. Screenshots: if the user uploads a chat screenshot instead of pasting text, does the
//     on-device OCR path give the same decision as the typed text?
// Run after `python3 eval/render_screenshots.py`:  npx tsx scripts/eval-launchpad.ts
import { readFileSync, writeFileSync } from 'node:fs';
import { createWorker } from 'tesseract.js';
import { Scorer } from '../src/scorer';
import { cleanOcrText, redactForModel } from '../src/extract';

const root = new URL('../../', import.meta.url);
const read = (p: string) => readFileSync(new URL(p, root), 'utf8');
const rows = ['data/test_scam_real.jsonl', 'data/test_genuine_lowyat.jsonl', 'data/test_genuine_maukerja.jsonl']
  .flatMap((f) => read(f).split('\n').filter(Boolean).map((l) => JSON.parse(l)))
  .map((r) => ({ id: r.id as string, label: r.label as number, text: r.text as string }));
const filled: Record<string, string> = JSON.parse(read('eval/out/filled.json'));
const scorer = new Scorer(JSON.parse(read('web/public/model.json')));
const T = 0.5;
const decide = (t: string) => scorer.probability(t) >= T;

function summary(name: string, decisions: boolean[], ref: boolean[]) {
  const scams = rows.map((r, i) => (r.label === 1 ? decisions[i] : null)).filter((x) => x !== null);
  const genuine = rows.map((r, i) => (r.label === 0 ? decisions[i] : null)).filter((x) => x !== null);
  const s = {
    name,
    scams_caught: scams.filter(Boolean).length,
    scams_total: scams.length,
    genuine_flagged: genuine.filter(Boolean).length,
    genuine_total: genuine.length,
    same_decision_as_reference: decisions.filter((d, i) => d === ref[i]).length,
    n: rows.length,
  };
  console.log(
    `${name.padEnd(34)} scams ${s.scams_caught}/${s.scams_total}  genuine flagged ${s.genuine_flagged}/${s.genuine_total}  same as reference ${s.same_decision_as_reference}/${s.n}`,
  );
  return s;
}

// Character error rate between two strings (Levenshtein / reference length), whitespace-normalised.
function cer(ref: string, hyp: string) {
  const a = ref.replace(/\s+/g, ' ').trim();
  const b = hyp.replace(/\s+/g, ' ').trim();
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++)
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[b.length] / Math.max(1, a.length);
}

async function main() {
  const ref = rows.map((r) => decide(r.text)); // the published result: placeholder text
  const out: Record<string, unknown> = { threshold: T, test_messages: rows.length };

  console.log('\n1. Contact details (texts with realistic invented numbers)');
  const withContacts = rows.filter((r) => /\[(phone|account|email)\]/.test(r.text)).map((r) => r.id);
  out.messages_with_contact_details = withContacts.length;
  const rawDec = rows.map((r) => decide(filled[r.id]));
  const redDec = rows.map((r) => decide(redactForModel(filled[r.id])));
  out.reference = summary('Reference (placeholder text)', ref, ref);
  out.raw_numbers = summary('Real numbers, scored as typed', rawDec, ref);
  out.redacted = summary('Real numbers, rewritten (new)', redDec, ref);
  out.prob_shift = {
    raw_mean_abs: mean(rows.map((r) => Math.abs(scorer.probability(filled[r.id]) - scorer.probability(r.text)))),
    redacted_mean_abs: mean(rows.map((r) => Math.abs(scorer.probability(redactForModel(filled[r.id])) - scorer.probability(r.text)))),
  };

  console.log('\n2. Screenshots read on the device (eng + msa, tesseract best_int)');
  const worker = await createWorker(['eng', 'msa'], 1, {
    langPath: new URL('web/public/ocr/lang', root).pathname,
    gzip: true,
    cachePath: '/tmp/tess-cache',
  });
  const per: { id: string; style: string; p_text: number; p_ocr: number; cer: number; ms: number }[] = [];
  for (const style of ['light', 'dark']) {
    const dec: boolean[] = [];
    for (const r of rows) {
      const t0 = performance.now();
      const { data } = await worker.recognize(new URL(`eval/out/screens/${r.id}_${style}.png`, root).pathname);
      const ms = performance.now() - t0;
      const text = redactForModel(cleanOcrText(data.text).text);
      const pText = scorer.probability(redactForModel(filled[r.id]));
      const pOcr = scorer.probability(text);
      dec.push(pOcr >= T);
      per.push({ id: r.id, style, p_text: round(pText), p_ocr: round(pOcr), cer: round(cer(filled[r.id], cleanOcrText(data.text).text)), ms: Math.round(ms) });
    }
    const typed = rows.map((r) => decide(redactForModel(filled[r.id])));
    out[`ocr_${style}`] = summary(`Screenshot, ${style} mode`, dec, typed);
  }
  await worker.terminate();
  out.ocr_cer_median = median(per.map((p) => p.cer));
  out.ocr_ms_median_node = median(per.map((p) => p.ms));
  out.ocr_prob_diff_median = median(per.map((p) => Math.abs(p.p_ocr - p.p_text)));
  out.ocr_flips = per.filter((p) => p.p_ocr >= T !== p.p_text >= T);
  console.log(`median character error rate ${out.ocr_cer_median}, median score change ${out.ocr_prob_diff_median}`);
  writeFileSync(new URL('results/launchpad_eval.json', root), JSON.stringify({ ...out, per_screenshot: per }, null, 1));
  console.log('\nwritten results/launchpad_eval.json');
}
const mean = (a: number[]) => round(a.reduce((x, y) => x + y, 0) / a.length);
const median = (a: number[]) => { const s = [...a].sort((x, y) => x - y); return round(s[Math.floor(s.length / 2)]); };
const round = (x: number) => Math.round(x * 1000) / 1000;
main();
