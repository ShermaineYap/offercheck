import { useEffect, useMemo, useRef, useState } from 'react';
import { Scorer, BANDS, type Result, type Model } from './scorer';
import metrics from './metrics.json';
import { copy, REPO_URL, type Lang } from './copy';
import { findDetails, lookupValue, checkableOnSemakMule, cleanOcrText, type Detail } from './extract';
import { readImage } from './ocr';
import './app.css';

// Highlight levels are fixed log-odds contributions, so a calm message stays mostly unmarked.
// Real messages from the evaluation set (sources in data/*.jsonl).
const SAMPLES = [
  {
    key: 'scamEn',
    text: 'Hello, do you need a part-time job? Provide online training. The salary is paid on a daily basis, with a daily salary of around 100-300RM No service charge. At least 200 RM per day. Work is easy can be done at home. If you are interested in this job, please contact Whats-App: [phone]',
  },
  {
    key: 'scamMs',
    text: '*JAWATAN KOSONG PART TIME DI RUMAH DIPERLUKAN.* *GAJI RM1000 -1400 SEBULAN.* Pengambilan segera. Buat kerja dirumah. 2-3 jam sahaja sehari. Kerja menulis/ menaip nama dan alamat pelanggan pd sampul utk tujuan pos. Gaji harian/ mingguan. Tempat terhad. Whatsapp ke nbr [phone].',
  },
  {
    key: 'real',
    text: 'We are a Cisco Academy in Cyberjaya. We looking for part timer experience trainer. Conduct lab and tutorial session for degree student. The course may be Computer Networking, Network Security, Ethical Hacking and CyberSecurity. Each lab session is 2 hours on weeks days. Per hour basis. Min Bachelor of Computer Science with 7 year experience.',
  },
  {
    key: 'missed',
    text: 'Our company is hiring for part-time / Full-time online freelance employees. We specialize in Digital Marketing Services in Malaysia that includes Search Engine Optimization, subscriptions, Search Engine Marketing, Social Media Marketing and Google Display Ads.',
  },
] as const;

type View = 'check' | 'tested';

export default function App() {
  const [lang, setLang] = useState<Lang>(() => {
    try {
      return (localStorage.getItem('lang') as Lang) || 'en';
    } catch {
      return 'en';
    }
  });
  const t = copy[lang];
  const [scorer, setScorer] = useState<Scorer | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [text, setText] = useState('');
  const [result, setResult] = useState<Result | null>(null);
  const [checked, setChecked] = useState('');
  const [details, setDetails] = useState<Detail[]>([]);
  const [fromImage, setFromImage] = useState(false);
  const [sender, setSender] = useState<string[]>([]);
  const [ocr, setOcr] = useState<{ state: 'idle' | 'reading' | 'error'; p: number }>({ state: 'idle', p: 0 });
  const fileRef = useRef<HTMLInputElement>(null);
  const [view, setView] = useState<View>(() => (location.hash === '#how-we-tested' ? 'tested' : 'check'));
  const resultRef = useRef<HTMLElement>(null);

  useEffect(() => {
    fetch(`${import.meta.env.BASE_URL}model.json`)
      .then((r) => r.json() as Promise<Model>)
      .then((m) => setScorer(new Scorer(m)))
      .catch(() => setLoadError(true));
  }, []);
  useEffect(() => {
    try {
      localStorage.setItem('lang', lang);
    } catch {
      /* storage unavailable */
    }
    document.documentElement.lang = lang;
  }, [lang]);
  useEffect(() => {
    const onHash = () => setView(location.hash === '#how-we-tested' ? 'tested' : 'check');
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  function check(msg = text, senderLines = fromImage ? sender : []) {
    if (!scorer || !msg.trim()) return;
    setResult(scorer.score(msg));
    setChecked(msg);
    setDetails([...senderLines.flatMap((l) => findDetails(l)), ...findDetails(msg)]);
    requestAnimationFrame(() => resultRef.current?.focus());
  }

  async function readFile(file: File | null | undefined) {
    if (!file || !file.type.startsWith('image/')) return;
    setOcr({ state: 'reading', p: 0 });
    setResult(null);
    try {
      const raw = await readImage(file, (p) => setOcr({ state: 'reading', p }));
      const { text: msg, sender: from } = cleanOcrText(raw);
      setOcr({ state: 'idle', p: 1 });
      if (!msg) {
        setOcr({ state: 'error', p: 0 });
        return;
      }
      setText(msg);
      setSender(from);
      setFromImage(true);
      check(msg, from);
    } catch {
      setOcr({ state: 'error', p: 0 });
    }
  }

  return (
    <div className="page">
      <header className="top">
        <a className="brand" href="#" onClick={() => setView('check')}>
          OfferCheck
        </a>
        <nav aria-label={t.navLabel}>
          <a href="#" aria-current={view === 'check' ? 'page' : undefined} onClick={() => setView('check')}>
            {t.navCheck}
          </a>
          <a href="#how-we-tested" aria-current={view === 'tested' ? 'page' : undefined}>
            {t.navTested}
          </a>
          <button className="lang" onClick={() => setLang(lang === 'en' ? 'ms' : 'en')} aria-label={t.langLabel}>
            {lang === 'en' ? 'BM' : 'EN'}
          </button>
        </nav>
      </header>

      {view === 'check' ? (
        <main>
          <section className="intro">
            <h1>{t.title}</h1>
            <p className="lede">{t.lede}</p>
          </section>

          <section className="composer" aria-label={t.composerLabel}>
            <label htmlFor="msg" className="sr-only">
              {t.pasteLabel}
            </label>
            <textarea
              id="msg"
              value={text}
              onChange={(e) => {
                setText(e.target.value);
                if (!e.target.value) setFromImage(false);
              }}
              onPaste={(e) => {
                const img = [...e.clipboardData.files].find((f) => f.type.startsWith('image/'));
                if (img) {
                  e.preventDefault();
                  readFile(img);
                }
              }}
              placeholder={t.placeholder}
              rows={6}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) check();
              }}
            />
            <div className="composer-row">
              <button className="primary" onClick={() => check()} disabled={!scorer || !text.trim()}>
                {scorer ? t.checkBtn : t.loading}
              </button>
              <button
                className="secondary"
                onClick={() => fileRef.current?.click()}
                disabled={!scorer || ocr.state === 'reading'}
              >
                {t.uploadBtn}
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                hidden
                onChange={(e) => {
                  readFile(e.target.files?.[0]);
                  e.target.value = '';
                }}
              />
            </div>
            <p className="privacy">{t.privacy}</p>
            {ocr.state === 'reading' && (
              <div className="ocr-progress" role="status">
                <span>{t.reading}</span>
                <progress max={1} value={ocr.p} aria-label={t.reading} />
              </div>
            )}
            {ocr.state === 'error' && <p className="error">{t.ocrError}</p>}
            {loadError && <p className="error">{t.loadError}</p>}
            <div className="samples">
              <span>{t.tryOne}</span>
              {SAMPLES.map((s) => (
                <button
                  key={s.key}
                  className="chip"
                  disabled={!scorer}
                  onClick={() => {
                    setText(s.text);
                    setFromImage(false);
                    check(s.text, []);
                  }}
                >
                  {t.samples[s.key]}
                </button>
              ))}
            </div>
          </section>

          {result && (
            <section ref={resultRef} tabIndex={-1} className={`result band-${result.band}`} aria-live="polite">
              <div className="verdict">
                <h2>{t.verdict[result.band]}</h2>
                <Meter p={result.probability} label={t.meterLabel} />
                <p className="verdict-note">{t.verdictNote[result.band]}</p>
              </div>

              {fromImage && <p className="from-image">{t.fromImage}</p>}
              <div className="bubble-wrap">
                <p className="bubble-caption">{t.markedCaption}</p>
                <Marked text={checked} result={result} />
                <p className="legend">
                  <mark className="hl hl-3">{t.legendHot}</mark> <mark className="hl safe">{t.legendSafe}</mark>
                </p>
              </div>

              {result.band !== 'normal' && result.topPhrases.length > 0 && (
                <div className="why">
                  <h3>{t.whyTitle}</h3>
                  <ul>
                    {result.topPhrases.filter((p) => /\p{L}/u.test(p.phrase)).slice(0, 5).map((p) => (
                      <li key={p.phrase}>“{p.phrase.replace(/0/g, '#')}”</li>
                    ))}
                  </ul>
                  <p className="fine">{t.whyNote}</p>
                </div>
              )}

              {details.length > 0 && <Details items={details} lang={lang} />}

              <div className="next">
                <h3>{t.nextTitle}</h3>
                <ul>
                  {t.next.map((n) => (
                    <li key={n.title}>
                      <strong>{n.title}</strong> {n.body}{' '}
                      {n.link && (
                        <a href={n.link.href} target="_blank" rel="noreferrer">
                          {n.link.label}
                        </a>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
              <p className="fine disclaimer">{t.disclaimer}</p>
            </section>
          )}
        </main>
      ) : (
        <Tested lang={lang} />
      )}

      <footer>
        <p>
          {t.footer} <a href={REPO_URL}>{t.source}</a>
        </p>
      </footer>
    </div>
  );
}

function Details({ items, lang }: { items: Detail[]; lang: Lang }) {
  const t = copy[lang].details;
  const [copied, setCopied] = useState<string | null>(null);
  const uniq = items.filter((d, i) => items.findIndex((e) => lookupValue(e) === lookupValue(d)) === i);
  return (
    <div className="details">
      <h3>{t.title}</h3>
      <p className="fine">{t.intro}</p>
      <ul>
        {uniq.map((d) => {
          const v = lookupValue(d);
          return (
            <li key={d.kind + v}>
              <span className="kind">{t.kind[d.kind]}</span>
              <code>{d.value}</code>
              {checkableOnSemakMule(d) ? (
                <span className="actions">
                  <button
                    className="small"
                    onClick={() => {
                      navigator.clipboard?.writeText(v).catch(() => {});
                      setCopied(v);
                    }}
                  >
                    {copied === v ? t.copied : t.copy}
                  </button>
                  <a className="small" href="https://semakmule.rmp.gov.my" target="_blank" rel="noreferrer">
                    {t.check}
                  </a>
                </span>
              ) : (
                <span className="note">{t.note[d.kind]}</span>
              )}
            </li>
          );
        })}
      </ul>
      {uniq.some(checkableOnSemakMule) && <p className="fine">{t.noRecord}</p>}
    </div>
  );
}

function Meter({ p, label }: { p: number; label: string }) {
  const pct = Math.round(p * 100);
  return (
    <div className="meter" role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label={label}>
      <div className="meter-track">
        <span className="tick" style={{ left: `${BANDS.unclear * 100}%` }} />
        <span className="tick" style={{ left: `${BANDS.scam * 100}%` }} />
        <span className="meter-dot" style={{ left: `${pct}%` }} />
      </div>
      <span className="meter-num">{pct}</span>
    </div>
  );
}

function Marked({ text, result }: { text: string; result: Result }) {
  const parts = useMemo(() => {
    const out: { s: string; heat: number }[] = [];
    let last = 0;
    for (const tok of result.tokens) {
      if (tok.start > last) out.push({ s: text.slice(last, tok.start), heat: 0 });
      out.push({ s: text.slice(tok.start, tok.end), heat: tok.heat });
      last = tok.end;
    }
    if (last < text.length) out.push({ s: text.slice(last), heat: 0 });
    return out;
  }, [text, result]);
  return (
    <div className="bubble">
      {parts.map((p, i) => {
        if (p.heat > 0.9) return <mark key={i} className="hl hl-3">{p.s}</mark>;
        if (p.heat > 0.6) return <mark key={i} className="hl hl-2">{p.s}</mark>;
        if (p.heat > 0.4) return <mark key={i} className="hl hl-1">{p.s}</mark>;
        if (p.heat < -0.4) return <mark key={i} className="hl safe">{p.s}</mark>;
        return <span key={i}>{p.s}</span>;
      })}
    </div>
  );
}

function Tested({ lang }: { lang: Lang }) {
  const t = copy[lang].tested;
  const b = metrics.baseline_emscad_word;
  const a = metrics.adapted_emscad_plus_my;
  const pc = (x: number) => `${Math.round(x * 100)}%`;
  const rows = [
    [t.rowRecall, `${b.malaysia_real.tp}/32 (${pc(b.malaysia_real.recall)})`, `${a.malaysia_real.tp}/32 (${pc(a.malaysia_real.recall)})`],
    [t.rowFalse, `${b.malaysia_real.fp}/46`, `${a.malaysia_real.fp}/46 (${pc(a.malaysia_real.fp / 46)})`],
    [t.rowAuc, b.malaysia_real.auc.toFixed(2), a.malaysia_real.auc.toFixed(2)],
    [t.rowEmscad, b.emscad_holdout.f1.toFixed(2), a.emscad_holdout.f1.toFixed(2)],
  ];
  return (
    <main className="tested">
      <h1>{t.title}</h1>
      <p className="lede">{t.lede}</p>
      <table>
        <caption>{t.caption}</caption>
        <thead>
          <tr>
            <th scope="col">{t.colMeasure}</th>
            <th scope="col">{t.colBase}</th>
            <th scope="col">{t.colOurs}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r[0]}>
              <th scope="row">{r[0]}</th>
              <td>{r[1]}</td>
              <td>{r[2]}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="fine">
        {t.ci(pc(a.recall_ci[0]), pc(a.recall_ci[1]), pc(a.fpr_ci[0]), pc(a.fpr_ci[1]))}
      </p>
      <p className="fine">{t.ablation(metrics.ablation_emscad_word_char.malaysia_real.tp)}</p>
      {t.sections.map((s) => (
        <section key={s.h}>
          <h2>{s.h}</h2>
          {s.p.map((p) => (
            <p key={p}>{p}</p>
          ))}
        </section>
      ))}
    </main>
  );
}
