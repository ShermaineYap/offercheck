export type Lang = 'en' | 'ms';
export const REPO_URL = 'https://github.com/ShermaineYap/offercheck';

type Band = 'scam' | 'unclear' | 'normal';
interface NextStep {
  title: string;
  body: string;
  link?: { href: string; label: string };
}

const en = {
  navLabel: 'Main',
  navCheck: 'Check a message',
  navTested: 'How we tested it',
  langLabel: 'Tukar ke Bahasa Melayu',
  title: 'Got a job offer that sounds too easy?',
  lede: 'Paste the message you got on WhatsApp, Telegram or social media. OfferCheck marks the parts that read like a part-time job scam and tells you what to do next.',
  composerLabel: 'Message to check',
  pasteLabel: 'Paste the job message',
  placeholder: 'Paste the job offer here, in English, Malay or a mix of both…',
  checkBtn: 'Check this message',
  loading: 'Loading the model…',
  privacy: 'Checked on your device. The message is never sent anywhere.',
  loadError: 'The model could not load. Check your connection and refresh the page.',
  tryOne: 'Or try a real message:',
  samples: {
    scamEn: 'Scam, English',
    scamMs: 'Scam, Malay',
    real: 'Genuine job post',
    missed: 'A scam we miss',
  } as Record<string, string>,
  verdict: {
    scam: 'This reads like a job scam',
    unclear: 'Some parts look suspicious',
    normal: 'Nothing typical of a scam here',
  } as Record<Band, string>,
  verdictNote: {
    scam: 'Messages like this one led Malaysians to lose money in 2025. Do not pay anything and do not share your bank details.',
    unclear: 'The model is not sure. Check the company yourself before you reply or share any details.',
    normal: 'That does not prove the job is real. Scammers change their wording, so still check who is hiring.',
  } as Record<Band, string>,
  meterLabel: 'Scam score out of 100',
  markedCaption: 'Your message, marked up by the model',
  legendHot: 'pushes towards scam',
  legendSafe: 'pushes towards genuine',
  whyTitle: 'Phrases that weighed most',
  whyNote: 'These are the word patterns the model scored highest in this message. # stands for any digit.',
  nextTitle: 'What to do now',
  next: [
    { title: 'Never pay to get a job.', body: 'No real employer asks for a registration fee, a deposit to "unlock" tasks, or a top-up before you can withdraw your pay.' },
    { title: 'Check the number or bank account.', body: 'Search the phone number, account number or company name on PDRM Semak Mule. "No record found" does not mean it is safe.', link: { href: 'https://semakmule.rmp.gov.my', label: 'Open Semak Mule' } },
    { title: 'Keep your details to yourself.', body: 'Do not send your IC, bank login, TAC or a selfie with your IC to someone you met through a job message.' },
    { title: 'Already sent money?', body: 'Call the National Scam Response Centre at 997 straight away, 24 hours a day. The sooner you call, the better the chance your bank can freeze the money.', link: { href: 'tel:997', label: 'Call 997' } },
  ] as NextStep[],
  disclaimer: 'OfferCheck is a student research project and a second opinion, not a guarantee. It can be wrong in both directions.',
  footer: 'OfferCheck runs a small machine-learning model in your browser. Built for the ML Empowerment Build Challenge 4.0.',
  source: 'Code, data and model on GitHub',
  tested: {
    title: 'How we tested OfferCheck',
    lede: 'Most fake-job detectors are trained on EMSCAD, a set of 17,880 English job-board ads from 2012 to 2014. We wanted to know whether a model like that can spot the scams Malaysians actually receive, so we tested it on real Malaysian messages before building anything.',
    caption: 'Results on 78 real Malaysian messages: 32 scams and 46 genuine job posts. Threshold 0.5.',
    colMeasure: 'Measure',
    colBase: 'Standard model (EMSCAD only)',
    colOurs: 'OfferCheck',
    rowRecall: 'Scams caught',
    rowFalse: 'Genuine posts wrongly flagged',
    rowAuc: 'Ranking quality (AUC)',
    rowEmscad: 'F1 on EMSCAD’s own test split',
    ci: (rl: string, rh: string, fl: string, fh: string) =>
      `With only 78 messages the numbers are uncertain. 95% bootstrap intervals for OfferCheck: scams caught ${rl}–${rh}, genuine posts wrongly flagged ${fl}–${fh}.`,
    ablation: (n: number) =>
      `Is it the Malaysian data or the model design? The same model design trained on EMSCAD alone caught ${n} of 32 scams, so the improvement comes from the Malaysian training messages.`,
    sections: [
      {
        h: 'The test messages',
        p: [
          'Scams: 32 real messages (22 English, 10 Malay) from 12 independent sources. We transcribed them from chat screenshots in Malaysian news and blog reports or copied them from victims’ posts on the Lowyat forum. Phone numbers, names and bank accounts are removed.',
          'Genuine: 39 real part-time and freelance posts from the Lowyat Job Enlistments board and 7 Malay-language part-time ads from Maukerja. We left out any post that looked doubtful.',
          'Every message links back to its source in the public repository. None of them were used for training.',
        ],
      },
      {
        h: 'What we changed',
        p: [
          'We added 171 Malaysian-style training messages written for this project from police and bank descriptions of how these scams work: liking and subscribing tasks, prepaid "merchant" tasks, fake HR recruiters, registration-fee home jobs and mule-account offers. 79 of them are genuine job posts written just as casually, so the model cannot simply learn that informal messages are scams.',
          'The model reads both words and short letter sequences, which helps with Manglish spelling and mixed Malay-English messages. It runs entirely in your browser.',
          'Because the same person wrote the training messages and collected the test set, we measured how close they are. The most similar pair scores 0.45 on a 0-to-1 text-similarity scale, and the typical test message scores 0.20, so there are no copied messages.',
        ],
      },
      {
        h: 'Where it fails',
        p: [
          'It misses follow-up messages that do not mention pay or tasks, such as a "recruiter" describing their digital marketing company. It catches the first message and the task instructions, but not the small talk in between.',
          'It wrongly flags some short or vague genuine posts, such as "looking for F&B helper, PM if interested". On the 0.5 threshold, 8 of 46 genuine posts were flagged. The three bands on the result screen (likely scam above 75, unclear 40 to 75, normal below 40) were chosen after seeing these results, so treat them as a design choice, not a measured result.',
          'The test set is small and mostly 2021 to 2024. Scammers change their scripts, so the model needs new examples over time.',
        ],
      },
    ],
  },
};

const ms: typeof en = {
  ...en,
  navLabel: 'Utama',
  navCheck: 'Semak mesej',
  navTested: 'Cara kami uji',
  langLabel: 'Switch to English',
  title: 'Dapat tawaran kerja yang terlalu mudah?',
  lede: 'Tampal mesej yang anda terima di WhatsApp, Telegram atau media sosial. OfferCheck tandakan bahagian yang berbunyi seperti penipuan kerja sambilan dan beritahu apa yang perlu dibuat.',
  composerLabel: 'Mesej untuk disemak',
  pasteLabel: 'Tampal mesej kerja',
  placeholder: 'Tampal tawaran kerja di sini, dalam Bahasa Melayu, Inggeris atau campuran…',
  checkBtn: 'Semak mesej ini',
  loading: 'Memuatkan model…',
  privacy: 'Disemak dalam peranti anda. Mesej tidak dihantar ke mana-mana.',
  loadError: 'Model tidak dapat dimuatkan. Semak sambungan internet dan muat semula halaman.',
  tryOne: 'Atau cuba mesej sebenar:',
  samples: { scamEn: 'Penipuan, Inggeris', scamMs: 'Penipuan, Melayu', real: 'Iklan kerja sebenar', missed: 'Penipuan yang terlepas' },
  verdict: {
    scam: 'Ini berbunyi seperti penipuan kerja',
    unclear: 'Ada bahagian yang mencurigakan',
    normal: 'Tiada tanda biasa penipuan di sini',
  },
  verdictNote: {
    scam: 'Mesej seperti ini menyebabkan rakyat Malaysia kerugian wang pada 2025. Jangan bayar apa-apa dan jangan kongsi butiran bank anda.',
    unclear: 'Model tidak pasti. Semak syarikat itu sendiri sebelum membalas atau berkongsi maklumat.',
    normal: 'Ini tidak membuktikan kerja itu benar. Penipu sentiasa menukar ayat, jadi tetap semak siapa yang menawarkan kerja.',
  },
  meterLabel: 'Skor penipuan daripada 100',
  markedCaption: 'Mesej anda, ditanda oleh model',
  legendHot: 'menghala ke penipuan',
  legendSafe: 'menghala ke kerja sebenar',
  whyTitle: 'Frasa yang paling berat',
  whyNote: 'Ini corak perkataan yang diberi skor tertinggi oleh model dalam mesej ini. # mewakili sebarang digit.',
  nextTitle: 'Apa perlu dibuat sekarang',
  next: [
    { title: 'Jangan bayar untuk dapat kerja.', body: 'Majikan sebenar tidak minta yuran pendaftaran, deposit untuk "buka" tugasan, atau tambah nilai sebelum anda boleh keluarkan gaji.' },
    { title: 'Semak nombor atau akaun bank.', body: 'Cari nombor telefon, nombor akaun atau nama syarikat di Semak Mule PDRM. "Tiada rekod" tidak bermakna ia selamat.', link: { href: 'https://semakmule.rmp.gov.my', label: 'Buka Semak Mule' } },
    { title: 'Simpan maklumat peribadi anda.', body: 'Jangan hantar IC, log masuk bank, TAC atau swafoto bersama IC kepada orang yang anda kenal melalui mesej kerja.' },
    { title: 'Sudah pindahkan wang?', body: 'Hubungi Pusat Respons Penipuan Kebangsaan (NSRC) di 997 dengan segera, 24 jam sehari. Lebih cepat anda telefon, lebih tinggi peluang bank membekukan wang itu.', link: { href: 'tel:997', label: 'Telefon 997' } },
  ],
  disclaimer: 'OfferCheck ialah projek penyelidikan pelajar dan pendapat kedua, bukan jaminan. Ia boleh tersilap ke dua-dua arah.',
  footer: 'OfferCheck menjalankan model pembelajaran mesin kecil dalam pelayar anda. Dibina untuk ML Empowerment Build Challenge 4.0.',
  source: 'Kod, data dan model di GitHub',
  tested: {
    ...en.tested,
    title: 'Cara kami menguji OfferCheck',
    lede: 'Kebanyakan pengesan kerja palsu dilatih dengan EMSCAD, iaitu 17,880 iklan kerja Inggeris dari 2012 hingga 2014. Kami mahu tahu sama ada model seperti itu dapat mengesan penipuan yang benar-benar diterima rakyat Malaysia, jadi kami mengujinya dengan mesej sebenar sebelum membina apa-apa.',
    caption: 'Keputusan pada 78 mesej sebenar dari Malaysia: 32 penipuan dan 46 iklan kerja sebenar. Ambang 0.5.',
    colMeasure: 'Ukuran',
    colBase: 'Model biasa (EMSCAD sahaja)',
    colOurs: 'OfferCheck',
    rowRecall: 'Penipuan dikesan',
    rowFalse: 'Iklan sebenar tersalah tanda',
    rowAuc: 'Kualiti susunan (AUC)',
    rowEmscad: 'F1 pada set ujian EMSCAD sendiri',
    ci: (rl: string, rh: string, fl: string, fh: string) =>
      `Dengan hanya 78 mesej, angka ini tidak pasti. Selang bootstrap 95% untuk OfferCheck: penipuan dikesan ${rl}–${rh}, iklan sebenar tersalah tanda ${fl}–${fh}.`,
    ablation: (n: number) =>
      `Data Malaysia atau reka bentuk model? Reka bentuk model yang sama, dilatih dengan EMSCAD sahaja, mengesan ${n} daripada 32 penipuan. Jadi peningkatan datang daripada mesej latihan Malaysia.`,
  },
};

export const copy: Record<Lang, typeof en> = { en, ms };
