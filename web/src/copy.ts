export type Lang = 'en' | 'ms';
export const REPO_URL = 'https://github.com/ShermaineYap/offercheck';

type Band = 'scam' | 'unclear' | 'normal';
type Kind = 'phone' | 'account' | 'link' | 'email' | 'handle';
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
  lede: 'Paste the message you got on WhatsApp, Telegram or social media, or upload a screenshot or job poster. OfferCheck marks the parts that read like a part-time job scam, pulls out the numbers to check, and tells you what to do next.',
  composerLabel: 'Message to check',
  pasteLabel: 'Paste the job message',
  placeholder: 'Paste the job offer here, in English, Malay or a mix of both…',
  checkBtn: 'Check this message',
  loading: 'Loading the model…',
  privacy: 'Checked on your device. Your message and screenshot are never sent anywhere.',
  uploadBtn: 'Upload a screenshot',
  reading: 'Reading the screenshot on your device…',
  ocrError: 'Could not read any text in that image. Try a sharper screenshot, or paste the message instead.',
  fromImage: 'Read from your screenshot on this device. Check the text in the box matches the message, then check again if you fix anything.',
  details: {
    title: 'Numbers and links in this message',
    intro: 'Scammers change their wording, but they reuse phone numbers and bank accounts. Search these on PDRM Semak Mule before you reply.',
    kind: { phone: 'Phone', account: 'Bank account', link: 'Link', email: 'E-mail', handle: 'Telegram' } as Record<Kind, string>,
    copy: 'Copy',
    copied: 'Copied',
    check: 'Check on Semak Mule',
    note: {
      link: 'Do not open links from a stranger, and never log in or pay through one.',
      email: 'Real companies hire from a company address, not a free e-mail account.',
      handle: 'Real recruiters do not move you to a Telegram group to earn commission.',
      phone: '',
      account: '',
    } as Record<Kind, string>,
    noRecord: '"No record found" on Semak Mule does not mean the number is safe. New scam numbers appear every day.',
  },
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
  footer: 'OfferCheck runs a small machine-learning model and a text reader in your browser. Screenshot reading and number checks were added for LaunchPad Hacks.',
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
        h: 'Screenshots and numbers (added for LaunchPad Hacks)',
        p: [
          'Many offers are shared as screenshots or posters, so OfferCheck now reads images on your device with an open-source text reader (Tesseract, English and Malay). To test it, we turned each of the 78 test messages into a phone chat screenshot, in light and dark mode, filling the removed phone numbers with invented ones, then compared the decision from the screenshot with the decision from the typed text.',
          'First run: the same decision for 74 of 78 messages in both modes. All four changes were posts close to the 0.5 line, and the cause was the chat header: the reader added the sender\'s phone number to the message. We changed OfferCheck to treat a line that is only a phone number as the sender, listed for checking but not scored. Second run, with a realistic header: the same decision for 77 of 78 messages in both modes. The one change is a genuine post that moved from 0.49 to 0.64. This fix was found by looking at these test messages, so the second-run figure is optimistic.',
          'Our test screenshots are clean and computer-made. Photos of a screen, blurry images and posters with decorative fonts will be read less accurately, so always check the text in the box.',
          'We also tested whether real phone numbers should be replaced with the placeholders used in the training data before scoring. It changed no decisions, so OfferCheck scores your message exactly as written and only uses the numbers it finds for the Semak Mule check.',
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
  lede: 'Tampal mesej yang anda terima di WhatsApp, Telegram atau media sosial, atau muat naik tangkapan skrin atau poster kerja. OfferCheck tandakan bahagian yang berbunyi seperti penipuan kerja sambilan, keluarkan nombor untuk disemak, dan beritahu apa yang perlu dibuat.',
  composerLabel: 'Mesej untuk disemak',
  pasteLabel: 'Tampal mesej kerja',
  placeholder: 'Tampal tawaran kerja di sini, dalam Bahasa Melayu, Inggeris atau campuran…',
  checkBtn: 'Semak mesej ini',
  loading: 'Memuatkan model…',
  privacy: 'Disemak dalam peranti anda. Mesej dan tangkapan skrin anda tidak dihantar ke mana-mana.',
  uploadBtn: 'Muat naik tangkapan skrin',
  reading: 'Membaca tangkapan skrin dalam peranti anda…',
  ocrError: 'Tiada teks dapat dibaca dalam gambar itu. Cuba tangkapan skrin yang lebih jelas, atau tampal mesej itu.',
  fromImage: 'Dibaca daripada tangkapan skrin anda dalam peranti ini. Pastikan teks dalam kotak sama dengan mesej, dan semak semula jika anda membetulkan apa-apa.',
  details: {
    title: 'Nombor dan pautan dalam mesej ini',
    intro: 'Penipu menukar ayat, tetapi mereka guna semula nombor telefon dan akaun bank. Cari nombor ini di Semak Mule PDRM sebelum membalas.',
    kind: { phone: 'Telefon', account: 'Akaun bank', link: 'Pautan', email: 'E-mel', handle: 'Telegram' },
    copy: 'Salin',
    copied: 'Disalin',
    check: 'Semak di Semak Mule',
    note: {
      link: 'Jangan buka pautan daripada orang yang tidak dikenali, dan jangan log masuk atau membayar melaluinya.',
      email: 'Syarikat sebenar mengambil pekerja melalui e-mel syarikat, bukan akaun e-mel percuma.',
      handle: 'Perekrut sebenar tidak memindahkan anda ke kumpulan Telegram untuk dapat komisen.',
      phone: '',
      account: '',
    },
    noRecord: '"Tiada rekod" di Semak Mule tidak bermakna nombor itu selamat. Nombor penipuan baharu muncul setiap hari.',
  },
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
  footer: 'OfferCheck menjalankan model pembelajaran mesin kecil dan pembaca teks dalam pelayar anda. Bacaan tangkapan skrin dan semakan nombor ditambah untuk LaunchPad Hacks.',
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
