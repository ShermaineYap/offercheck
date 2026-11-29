import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { Scorer, charWbNgrams, wordTokens, normalise } from './scorer';

const model = JSON.parse(readFileSync(new URL('../public/model.json', import.meta.url), 'utf8'));
const fixtures: { text: string; p: number; label: number }[] = JSON.parse(
  readFileSync(new URL('./__fixtures__.json', import.meta.url), 'utf8'),
);
const scorer = new Scorer(model);

describe('tokenisers match scikit-learn', () => {
  it('char_wb ngrams pad words with spaces', () => {
    expect(charWbNgrams('rm00', 3, 3)).toEqual([' rm', 'rm0', 'm00', '00 ']);
    expect(charWbNgrams('hi', 3, 5)).toEqual([' hi', 'hi ', ' hi ']);
  });
  it('word tokens need 2+ word chars', () => {
    expect(wordTokens('a rm000 per-day!')).toEqual(['rm000', 'per', 'day']);
  });
  it('normalise maps digits and placeholders', () => {
    expect(normalise('RM800 [phone] https://x.y')).toBe('rm000  phonetok   url ');
  });
});

describe('browser model reproduces Python predictions', () => {
  it('matches all 78 real test messages within 0.01', () => {
    let maxDiff = 0;
    for (const f of fixtures) maxDiff = Math.max(maxDiff, Math.abs(scorer.probability(f.text) - f.p));
    expect(maxDiff).toBeLessThan(0.01);
  });
  it('gives the same decisions at the 0.5 threshold', () => {
    const disagree = fixtures.filter((f) => scorer.probability(f.text) >= 0.5 !== f.p >= 0.5);
    expect(disagree.length).toBe(0);
  });
});

describe('explanations', () => {
  it('highlights the scam words in a task-scam message', () => {
    const r = scorer.score('Hi, part time job, just like YouTube videos, daily salary RM300. Deposit RM100 to unlock task.');
    expect(r.band).toBe('scam');
    const hot = r.tokens.filter((t) => t.heat > 0).map((t) => t.text.toLowerCase());
    expect(hot.length).toBeGreaterThan(2);
  });
  it('a plain café hiring post is not flagged as scam', () => {
    const r = scorer.score('Our café in Bangsar is hiring a part-time barista, RM10 per hour, weekends. Walk in for an interview.');
    expect(r.band).not.toBe('scam');
  });
});
