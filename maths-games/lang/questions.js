// Questions for the Hindi and English races, sports and battles. Every question can be answered by reading alone; the question and each tapped answer are also spoken.
// first = picture → first letter · word = picture → word · gap = missing letter · odd = the one that is different
// The word lists (WORDS, LOOK, SAME, SIM, L, ODD, cut, REC) come from hindi.js or english.js.
// Nobody chooses the kind of question: every game mixes them, easier kinds and easier words first. PLAN: the kinds at each level (₹1 … ₹500);
// POOL: which word groups (0 easy … 4 hard), the easier group in the first half of a game
const PLAN=[['first','word'],['first','word'],['first','word','gap'],['first','word','gap','odd'],['first','word','gap','odd'],['word','gap','odd']];
const POOL=[[0],[0,1],[1,2],[1,2],[2,3],[2,3],[3],[3,4],[4]],opAt=(t,i,r=R)=>{const p=PLAN[Math.min(t,PLAN.length-1)],at=Math.floor(i*p.length/8);return p[at<p.length?at:r(0,p.length-1)]};
const one=(a,r)=>a[r(0,a.length-1)];
const mixUp=(a,r)=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=r(0,i);[a[i],a[j]]=[a[j],a[i]]}return a};
const clash=(a,b)=>a===b||SAME.some(g=>g.includes(a)&&g.includes(b));
// letters to choose from: look-alikes first at the harder levels, never another name for the same picture
function wrongLetters(c,w,t,r){const no=new Set([c,...(w[3]||''),...(L.never[c]||'')]);SAME.forEach(g=>g.includes(w[0])&&g.forEach(x=>no.add(cut(x)[0])));
  const ok=x=>!no.has(x)&&!SIM_NO(c,x),sim=mixUp([...(SIM[c]||'')].filter(ok),r),far=mixUp([...L.letters].filter(x=>ok(x)&&!(SIM[c]||'').includes(x)),r);
  return(t<2?far:t<4?[sim[0],...far]:[...sim,...far]).filter(Boolean).slice(0,2)}
// how alike two words look: same letters in the same places, same start, same length
const alike=(a,b)=>{const x=cut(a),y=cut(b);let n=0;for(let i=0;i<Math.min(x.length,y.length);i++)n+=x[i]===y[i]?2:x[i][0]===y[i][0]?1:0;return n+(x[0][0]===y[0][0]?1:0)+(x.length===y.length?1:0)};
const pic=w=>`<span class="qp">${w[1]}</span>`,ask=t=>`<span class="ql">${t}</span>`;
function sumQ(t,r=R,op='first',i=0){const g=POOL[t],pool=WORDS.filter(w=>i<4?w[2]===g[0]:g.includes(w[2]));
  if(op==='first'){const w=one(WORDS.filter(w=>L.starts(w[0])&&(t>2||w[2]<4)),r),c=cut(w[0])[0][0];return{op,s:L.qFirst,t:'f'+w[0],n:c,near:wrongLetters(c,w,t,r),show:ask(L.qFirst)+pic(w)}}
  // the wrong words always look like the right one
  if(op==='word'){const w=one(pool,r);return{op,s:L.qWord,t:'w'+w[0],n:w[0],near:mixUp(LOOK[w[0]],r).slice(0,2),show:ask(L.qWord)+pic(w)}}
  if(op==='gap'){const c=[],all=WORDS.filter(w=>g.includes(w[2]));all.forEach(w=>{const p=cut(w[0]);p.forEach((x,i)=>{if(L.canGap(p,i,t))c.push([w,p,i])})});const[w,p,i]=one(c,r);
    return{op,s:L.qGap,t:'g'+w[0],n:p[i],near:wrongLetters(p[i],['','','',''],t,r),show:ask(L.qGap)+pic(w)+`<span class="qw">${p.map((x,j)=>j===i?'<i></i>':x).join('')}</span>`}}
  return ODD(t,r)}
// speech: the question, then the letter or word that is tapped. The next question waits until the tapped word has been heard
const NAMEOF=Object.fromEntries(WORDS.map(w=>[w[1],w[0]])),nameOf=v=>NAMEOF[v]||v;let tapping=Promise.resolve();
const sayQ=async q=>{const tok=++qTok;await tapping;if(tok===qTok)speak(q.s)},tapped=v=>{qTok++;tapping=Promise.race([speak(nameOf(v)),new Promise(r=>setTimeout(r,1500))])};
const replayOf=q=>Object.assign(()=>sayQ(q),{q:1});
const qShow=q=>q.show,qOpts=q=>shuffle([q.n,...q.near.slice(0,2)]);
