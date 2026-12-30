// Makes the English versions of the two maths games: site/ganit → /maths/ and site/mango → /mango-market/. Only words and speech change,
// so a fix to a Hindi maths game reaches the English one on the next build. The build stops, naming the text, if any Hindi is left.
// Purse, avatar and levels are shared with the Hindi versions on the same phone. There are no English recordings: the phone's own voice speaks.
import { readFileSync } from 'node:fs';
const load = f => JSON.parse(readFileSync(new URL(f, import.meta.url), 'utf8'));
const COUNT = `const NAMES=(()=>{const a='zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' '),t='- - twenty thirty forty fifty sixty seventy eighty ninety'.split(' '),
w=n=>n<20?a[n]:n<100?t[n/10|0]+(n%10?'-'+a[n%10]:''):n<1000?a[n/100|0]+' hundred'+(n%100?' and '+w(n%100):''):w(n/1000|0)+' thousand'+(n%1000?(n%1000<100?' and ':' ')+w(n%1000):'');return Array.from({length:10000},(_,n)=>w(n))})();
const EN=()=>{const v=speechSynthesis.getVoices();for(const l of[/^en[-_]IN/i,/^en[-_]GB/i,/^en/i]){const x=v.find(o=>l.test(o.lang));if(x)return x}return null};\n`;

export function englishMaths(s, game) {
  const swap = (a, b) => { if (s.split(a).length !== 2) throw new Error(`lang/english-maths.mjs: expected once in ${game}: ${a}`); s = s.replace(a, () => b); };
  const re = (r, b) => { if (!r.test(s)) throw new Error(`lang/english-maths.mjs: not found in ${game}: ${r}`); s = s.replace(r, () => b); };
  const own = load('english-maths-text.json')[game]; let text = own;
  re(/^const CLIPS=.*$/m, 'const CLIPS={};'); re(/^const PACKS=\{.*?\}/m, 'const PACKS={}');
  swap('<html lang="hi">', '<html lang="en">'); s = s.replaceAll("u.lang='hi-IN'", "u.lang='en-IN'");
  if (game === 'maths') {
    const { TEXT, NAMES } = load('english-text.json');
    re(/const NAMES=\['शून्य'[\s\S]*?\nfor\(let n=101.*\n/, COUNT);
    re(/hiVoice=vs\.find.*?\|\|null/, 'hiVoice=EN()'); swap('<title>PadhaiPal गणित', '<title>PadhaiPal Maths'); swap('padhaipal-maths.vercel.app/ganit/', 'padhaipal-maths.vercel.app/maths/');
    s = s.replace(/\['(\w+)','([^']+)','[^']*[\u0900-\u097F][^']*',(?=\d)/g, (m, id, e) => { if (!NAMES[id]) throw new Error('lang/english-text.json: no name for ' + id); return `['${id}','${e}',${JSON.stringify(NAMES[id])},`; });
    text = { ...TEXT, ...own };
  } else {
    re(/const NAMES=\['शून्य'.*?\];\n/, COUNT); swap("speechSynthesis.getVoices().find(v=>/^hi/i.test(v.lang))", 'EN()');
    swap('href="../ganit/', 'href="../maths/');
  }
  s = s.replace(/\/\*[^*]*\*\//g, '').replace(/^\s*\/\/ .*$/gm, '').replace(/ \/\/ (?![^`'"]*[`'"]).*$/gm, '').replace(/\n{2,}/g, '\n');
  for (const [hi, en] of Object.entries(text).sort((a, b) => b[0].length - a[0].length)) {
    if (!s.includes(hi) && hi in own) throw new Error(`lang/english-maths-text.json: not used in ${game}: ${hi}`);
    s = s.replaceAll(hi, () => en.replace(/(?<=\w)'(?=\w)/g, '’'));
  }
  s = s.replaceAll('।', '');
  const left = [...new Set(s.match(/[^\n]{0,50}[\u0900-\u097F]+[^\n]{0,30}/g) || [])];
  if (left.length) throw new Error(`lang/english-maths.mjs: still Hindi in ${game}:\n` + left.join('\n'));
  return s;
}
