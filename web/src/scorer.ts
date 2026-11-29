// In-browser re-implementation of the trained scikit-learn pipeline:
// normalise -> TF-IDF (word 1-2 grams + char_wb 3-5 grams, sublinear tf, l2 norm per part)
// -> logistic regression. Parity with Python is checked in scorer.test.ts.

export interface ModelPart {
  name: string;
  analyzer: 'word' | 'char_wb';
  ngram: [number, number];
  terms: string[];
  idf: number[];
  coef: number[];
}
export interface Model {
  intercept: number;
  parts: ModelPart[];
}

interface Indexed extends ModelPart {
  index: Map<string, number>;
}

export interface TokenHeat {
  text: string; // original text slice
  start: number;
  end: number;
  heat: number; // summed contribution to the log-odds (positive = scam-like)
}

export interface Result {
  probability: number;
  band: 'scam' | 'unclear' | 'normal';
  tokens: TokenHeat[];
  topPhrases: { phrase: string; weight: number }[];
  topSafePhrases: { phrase: string; weight: number }[];
}

export const BANDS = { scam: 0.75, unclear: 0.4 } as const;

export function normalise(t: string): string {
  let s = t.toLowerCase();
  s = s.replace(/https?:\/\/\S+|wa\.me\/\S+|www\.\S+/g, ' url ');
  s = s.replace(/\[(phone|email|link|name|account|company|surname|channel)\]/g, ' $1tok ');
  s = s.replace(/\d/g, '0');
  return s;
}

// sklearn default token_pattern r"(?u)\b\w\w+\b"
const WORD_RE = /[\p{L}\p{N}_]{2,}/gu;

export function wordTokens(s: string): string[] {
  return s.match(WORD_RE) ?? [];
}

export function wordNgrams(tokens: string[], min: number, max: number): string[] {
  const out: string[] = [];
  for (let n = min; n <= max; n++) {
    for (let i = 0; i + n <= tokens.length; i++) out.push(tokens.slice(i, i + n).join(' '));
  }
  return out;
}

// sklearn _char_wb_ngrams
export function charWbNgrams(s: string, min: number, max: number): string[] {
  const out: string[] = [];
  const text = s.replace(/\s\s+/g, ' ');
  for (const raw of text.split(/\s+/).filter(Boolean)) {
    const w = ' ' + raw + ' ';
    const chars = Array.from(w);
    const len = chars.length;
    for (let n = min; n <= max; n++) {
      let offset = 0;
      out.push(chars.slice(offset, offset + n).join(''));
      while (offset + n < len) {
        offset += 1;
        out.push(chars.slice(offset, offset + n).join(''));
      }
      if (offset === 0) break;
    }
  }
  return out;
}

export class Scorer {
  private parts: Indexed[];
  private intercept: number;
  constructor(model: Model) {
    this.intercept = model.intercept;
    this.parts = model.parts.map((p) => ({ ...p, index: new Map(p.terms.map((t, i) => [t, i])) }));
  }

  // Returns per-part sparse vectors {featureIndex: tfidf} after l2 normalisation.
  private vectorise(norm: string): Map<number, number>[] {
    return this.parts.map((p) => {
      const grams =
        p.analyzer === 'word'
          ? wordNgrams(wordTokens(norm), p.ngram[0], p.ngram[1])
          : charWbNgrams(norm, p.ngram[0], p.ngram[1]);
      const tf = new Map<number, number>();
      for (const g of grams) {
        const i = p.index.get(g);
        if (i !== undefined) tf.set(i, (tf.get(i) ?? 0) + 1);
      }
      let ss = 0;
      for (const [i, c] of tf) {
        const v = (1 + Math.log(c)) * p.idf[i];
        tf.set(i, v);
        ss += v * v;
      }
      const nrm = Math.sqrt(ss) || 1;
      for (const [i, v] of tf) tf.set(i, v / nrm);
      return tf;
    });
  }

  probability(text: string): number {
    const vecs = this.vectorise(normalise(text));
    let z = this.intercept;
    vecs.forEach((v, k) => {
      for (const [i, x] of v) z += x * this.parts[k].coef[i];
    });
    return 1 / (1 + Math.exp(-z));
  }

  score(text: string): Result {
    const probability = this.probability(text);
    const norm = normalise(text);
    const vecs = this.vectorise(norm);
    const band = probability >= BANDS.scam ? 'scam' : probability >= BANDS.unclear ? 'unclear' : 'normal';

    // Contribution of each feature = tfidf value * coefficient (what the model actually adds up).
    const contrib = new Map<string, number>(); // key: part:term
    vecs.forEach((v, k) => {
      const p = this.parts[k];
      for (const [i, x] of v) contrib.set(`${p.analyzer}:${p.terms[i]}`, x * p.coef[i]);
    });

    // Spread contributions back onto the words of the ORIGINAL text so we can highlight them.
    // normalise() only lowercases, swaps digits and rewrites links/placeholders, so we tokenise the
    // original text with the same regex and normalise each word on its own.
    const tokens: TokenHeat[] = [];
    const origRe = /[\p{L}\p{N}_]{2,}/gu;
    let m: RegExpExecArray | null;
    const normWords: string[] = [];
    while ((m = origRe.exec(text)) !== null) {
      tokens.push({ text: m[0], start: m.index, end: m.index + m[0].length, heat: 0 });
      normWords.push(m[0].toLowerCase().replace(/\d/g, '0'));
    }
    for (let i = 0; i < tokens.length; i++) {
      const w = normWords[i];
      tokens[i].heat += contrib.get(`word:${w}`) ?? 0;
      if (i + 1 < tokens.length) {
        const bg = contrib.get(`word:${w} ${normWords[i + 1]}`) ?? 0;
        tokens[i].heat += bg / 2;
        tokens[i + 1].heat += bg / 2;
      }
      // char n-grams of this word (each occurrence of a gram shares its weight)
      const grams = charWbNgrams(w, 3, 5);
      for (const g of grams) {
        const c = contrib.get(`char_wb:${g}`);
        if (c) tokens[i].heat += c / Math.max(1, countGram(norm, g));
      }
    }

    const phrases = [...contrib.entries()]
      .filter(([k]) => k.startsWith('word:'))
      .map(([k, w]) => ({ phrase: k.slice(5), weight: w }));
    const topPhrases = phrases.filter((p) => p.weight > 0).sort((a, b) => b.weight - a.weight).slice(0, 10);
    const topSafePhrases = phrases.filter((p) => p.weight < 0).sort((a, b) => a.weight - b.weight).slice(0, 4);
    return { probability, band, tokens, topPhrases, topSafePhrases };
  }
}

function countGram(norm: string, g: string): number {
  // how many times this char n-gram occurs across the whole message (for fair sharing)
  let n = 0;
  for (const w of norm.split(/\s+/).filter(Boolean)) {
    const grams = charWbNgrams(w, g.length, g.length);
    for (const x of grams) if (x === g) n++;
  }
  return n;
}
