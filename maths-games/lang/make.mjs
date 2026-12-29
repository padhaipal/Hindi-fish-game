// Makes the Hindi and English games from the maths game: same races, sports, battles, avatar and shop, but letters and words instead of sums,
// speech for the question and the tapped answer only, and only the two-players-on-one-phone battle. Any change to those shared parts in site/ganit reaches all three on the next build.
// Every cut and swap must match exactly once, so the build stops if site/ganit changes in a way this file does not know about.
import { readFileSync } from 'node:fs';
const here = new URL('.', import.meta.url), read = f => readFileSync(new URL(f, here), 'utf8');

function common(s) {
  const one = a => { if (s.split(a).length !== 2) throw new Error(`lang/make.mjs: expected once, found ${s.split(a).length - 1}: ${a.slice(0, 80)}`); };
  const swap = (a, b) => { one(a); s = s.replace(a, () => b); };
  const cut = (from, to, by = '') => { one(from); const i = s.indexOf(from), j = s.indexOf(to, i); if (j < 0) throw new Error('lang/make.mjs: no end: ' + to); s = s.slice(0, i) + by + s.slice(j); };
  cut('// ---------- Hindi number names', 'const PRAISE=', 'const NAMES=[]; // numbers are never spoken here\n');
  cut('.busx::before{', '\n');
  cut('// ---------- audio: Hindi speech', 'function tone(', `// ---------- speech: a recording if there is one (audio/), else the phone's own voice ----------
let actx=null,qTok=0,spTok=0,spSrc=null;const ctxA=()=>{if(!actx)actx=new(window.AudioContext||window.webkitAudioContext)();return actx},bufs={};
const say=async()=>{},synth=window.speechSynthesis;try{synth&&synth.getVoices()}catch(e){}
function hush(){spTok++;if(spSrc)try{spSrc.stop()}catch(e){}spSrc=null;try{synth&&synth.cancel()}catch(e){}}
function stopSpeech(){qTok++;hush()}
function unlock(){try{ctxA().resume()}catch(e){}if(!bufs.on){bufs.on=1;Object.values(REC).forEach((f,i)=>setTimeout(()=>getRec(f).catch(()=>{}),i*25))}}
const getRec=f=>bufs[f]=bufs[f]||fetch('audio/'+f+'.mp3').then(r=>{if(!r.ok)throw new Error(f);return r.arrayBuffer()}).then(a=>new Promise((y,n)=>ctxA().decodeAudioData(a,y,n))).catch(e=>{delete bufs[f];throw e});
function phoneSay(text){return new Promise(res=>{if(!synth)return res();let d=0;const f=()=>{if(!d){d=1;res()}};try{const u=new SpeechSynthesisUtterance(text),v=synth.getVoices(),is=x=>v.find(o=>o.lang.replace('_','-').toLowerCase().startsWith(x));
  u.lang=L.tts+'-IN';const w=is(L.tts+'-in')||is(L.tts==='en'?'en-gb':L.tts)||is(L.tts);if(w)u.voice=w;u.rate=L.rate;u.onend=u.onerror=f;setTimeout(f,900+text.length*110);synth.speak(u)}catch(e){f()}})}
async function speak(text){hush();const tok=spTok,f=REC[text];if(f)try{const b=await getRec(f);if(tok!==spTok)return;const c=ctxA(),s=c.createBufferSource();s.buffer=b;s.connect(c.destination);s.start();spSrc=s;return new Promise(r=>{s.onended=r;setTimeout(r,b.duration*1000+300)})}catch(e){if(tok!==spTok)return}
  return phoneSay(text)}
`);
  cut('// ---------- question makers for the levels', '// far ahead →', '/*WORDS*/');
  cut('// numbers to put in order:', '// ---------- money of any size');
  cut('// Frog Hop: a number line.', "{id:'race',g:2");
  s = s.replace("{id:'race',g:2", "{id:'race',g:0"); swap("{id:'sport',g:2", "{id:'sport',g:0");
  cut('// Coin Bags: equal bags', "{id:'battle',g:4"); swap("{id:'battle',g:4", "{id:'battle',g:0"); swap("s:'एक फ़ोन पर, या WhatsApp से'", "s:'दो बच्चे, एक फ़ोन'");
  if (s.includes("{id:'raaz'")) cut('// Mystery Bag:', '];\nconst GROUPS=');
  cut('const GROUPS=', '\n', "const GROUPS=['मुकाबला'];");
  cut('function runGame(', '// Drawn, because the emoji');
  cut('// Three ways: same phone', '// Everywhere: YOU', '// Two children on one phone, sitting face to face.\n');
  cut(',OWN=/', ';\nconst bUnit', '');
  cut('const bBase=()=>', '// cricket: a right answer', '');
  cut('const scoreAt=', 'function bRnd(', '');
  cut('function bParse(h)', 'const pips=', '');
  cut('// a friend opened a challenge link', '// a side-on motorbike');
  cut(`<div class="q sub">कैसे खेलोगे?</div>`, '`;\n', '<button class="opt wide two">▶ शुरू करो</button>');
  cut("$('.link',stage).onclick=()=>{unlock();battleRun(", '  draw()}', '};\n');
  cut('// ---------- frog hop ----------', '// ---------- race ----------');
  cut('  const id=location.hash.slice(1),g=', "else if(id==='shop')", '  const id=location.hash.slice(1),g=GAMES.find(x=>x.id===id);\n  if(g)g.screen(g);');
  cut("window.addEventListener('pageshow'", "window.addEventListener('hashchange'");
  swap("spk.classList.toggle('off',!f)", "spk.classList.toggle('off',!(f&&f.q))"); // the listen button shows only while there is a question
  const poor = "say(`${it[2]} ${NAMES[it[3]]} ${rup(it[3])} ${ka(it)} है। और पैसे कमाओ!`)"; if (s.split(poor).length !== 3) throw new Error('lang/make.mjs: shop'); s = s.replaceAll(poor, "toast(`₹${it[3]-S.coins} और चाहिए`)");
  swap('</style>\n</head>', `.eq .ql{display:block;font-size:17px;font-weight:700;opacity:.8;line-height:1.3}.eq .qp{display:inline-block;font-size:64px;line-height:1.15;vertical-align:middle}.eq .qw{display:inline-flex;align-items:center;font-size:42px;margin-left:12px;vertical-align:middle;letter-spacing:1px}.eq .qw i{width:42px;height:46px;margin:0 3px;border:3px dashed var(--mango-d);border-radius:10px;background:#fff3c4}
.half .eq .qp{font-size:46px}.half .eq .qw{font-size:32px}.half .eq .qw i{width:32px;height:36px}.half .eq .ql{font-size:15px}.opts:has(.opt.w){flex-wrap:wrap;gap:8px}.opt.w{width:auto;min-width:84px;padding:0 10px;font-size:24px;line-height:1.5}.opt.l{font-size:19px;padding:0 7px}.half .opt.w{font-size:22px;min-width:84px;padding:0 10px}.half .opt.l{font-size:18px;padding:0 7px}
</style>\n</head>`);
  // words need wider buttons than single letters or pictures
  swap('const b=h(`<button class="opt">${v}</button>`);', 'const b=h(`<button class="opt${wide(v)}">${v}</button>`);');
  swap('`<button class="opt" data-v="${v}">${v}</button>`', '`<button class="opt${wide(v)}" data-v="${v}">${v}</button>`');
  swap('function askOpts(', "const wide=v=>/^[a-z\\u0900-\\u097F]{2,}$/.test(v)?v.length>6?' w l':' w':'';\nfunction askOpts(");
  return s.replace(/\/\*[^*]*\*\//g, m => (m === '/*WORDS*/' ? m : '')).replace(/^\s*\/\/ .*$/gm, '').replace(/ \/\/ (?![^`'"]*[`'"]).*$/gm, '').replace(/\n{2,}/g, '\n');
}

export function makeLang(src, lang) {
  let s = common(src);
  if (lang === 'english') {
    s = s.replace('<html lang="hi">', '<html lang="en">').replace('<title>PadhaiPal गणित', '<title>PadhaiPal English');
    const { TEXT, NAMES } = JSON.parse(read('english-text.json'));
    // shop and avatar items: the English name goes where the Hindi one was
    s = s.replace(/\['(\w+)','([^']+)','[^']*[\u0900-\u097F][^']*',(?=\d)/g, (m, id, e) => { if (!NAMES[id]) throw new Error('lang/english-text.json: no name for ' + id); return `['${id}','${e}',${JSON.stringify(NAMES[id])},`; });
    for (const [hi, en] of Object.entries(TEXT).sort((a, b) => b[0].length - a[0].length)) { if (!s.includes(hi)) throw new Error('lang/english-text.json: not used any more: ' + hi); s = s.replaceAll(hi, () => en); }
    const left = [...new Set(s.match(/[^`'"<>]*[\u0900-\u097F][^`'"<>]*/g) || [])]; if (left.length) throw new Error('lang/english-text.json: still Hindi:\n' + left.join('\n'));
  } else s = s.replace('<title>PadhaiPal गणित', '<title>PadhaiPal हिंदी').replace('पढ़ाईपाल गणित', 'पढ़ाईपाल हिंदी');
  return s.replace("'padhaipal_maths_v1'", `'padhaipal_${lang}_v1'`).replace('/*WORDS*/', () => `// ---------- letters and words ----------\n${read(lang + '.js')}${read('questions.js')}`);
}
