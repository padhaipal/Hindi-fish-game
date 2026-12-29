// Questions for the Hindi and English races, sports and battles. All are read, never heard: no question needs sound.
// first = picture → first letter · word = picture → word · gap = missing letter · odd = the one that is different
// The word lists (WORDS, EXTRA, SAME, SIM, L, ODD, cut) come from hindi.js or english.js.
const OPN=L.ops,opsOf=id=>OPN[(S.ops||{})[id]]?S.ops[id]:'mix';
const opsRow=id=>`<div class="seg ops">${Object.entries(OPN).map(([k,t])=>`<button data-o="${k}" class="${k===opsOf(id)?'on':''}">${t}</button>`).join('')}</div>`;
function bindOps(root,id,redraw){root.querySelectorAll('.ops button').forEach(b=>b.onclick=()=>{S.ops=S.ops||{};S.ops[id]=b.dataset.o;save();sfx.tap();redraw()})}
// what the mix asks at each level (₹1 … ₹500), and which word groups (0 easy … 4 hard) it uses
const PLAN=[['first'],['first','word'],['first','word'],['word','gap'],['word','gap','odd'],['word','gap','odd'],['word','gap','odd'],['word','gap','odd'],['word','gap','odd']];
const POOL=[[0,1],[0,1],[0,1,2],[1,2],[1,2],[2,3],[2,3],[3,4],[3,4]],signs=(ops,t)=>ops==='mix'?PLAN[t]:[ops];
const uniqBy=(a,f)=>{const s=new Set();return a.filter(x=>!s.has(f(x))&&s.add(f(x)))},one=(a,r)=>a[r(0,a.length-1)];
const mixUp=(a,r)=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=r(0,i);[a[i],a[j]]=[a[j],a[i]]}return a};
const clash=(a,b)=>a===b||SAME.some(g=>g.includes(a)&&g.includes(b));
// letters to choose from: look-alikes first at the harder levels, never another name for the same picture
function wrongLetters(c,w,t,r){const no=new Set([c,...(w[3]||''),...(L.never[c]||'')]);SAME.forEach(g=>g.includes(w[0])&&g.forEach(x=>no.add(cut(x)[0])));
  const ok=x=>!no.has(x)&&!SIM_NO(c,x),sim=mixUp([...(SIM[c]||'')].filter(ok),r),far=mixUp([...L.letters].filter(x=>ok(x)&&!(SIM[c]||'').includes(x)),r);
  return(t<2?far:t<4?[sim[0],...far]:[...sim,...far]).filter(Boolean).slice(0,2)}
// how alike two words look: same letters in the same places, same start, same length
const alike=(a,b)=>{const x=cut(a),y=cut(b);let n=0;for(let i=0;i<Math.min(x.length,y.length);i++)n+=x[i]===y[i]?2:x[i][0]===y[i][0]?1:0;return n+(x[0][0]===y[0][0]?1:0)+(x.length===y.length?1:0)};
const pic=w=>`<span class="qp">${w[1]}</span>`,ask=t=>`<span class="ql">${t}</span>`;
function sumQ(t,r=R,ops='mix',op=one(signs(ops,t),r)){const pool=WORDS.filter(w=>POOL[t].includes(w[2]));
  if(op==='first'){const w=one(WORDS.filter(w=>L.starts(w[0])&&(t>2||w[2]<4)),r),c=cut(w[0])[0][0];return{t:'f'+w[0],n:c,near:wrongLetters(c,w,t,r),show:ask(L.qFirst)+pic(w)}}
  if(op==='word'){const w=one(pool,r),all=uniqBy([...pool.map(x=>x[0]),...EXTRA[t<3?0:t<6?1:2]],x=>x).filter(x=>!clash(x,w[0]));
    const near=t<3?mixUp(all.filter(x=>cut(x)[0][0]!==cut(w[0])[0][0]),r).slice(0,2):mixUp(mixUp(all,r).sort((a,b)=>alike(b,w[0])-alike(a,w[0])).slice(0,4),r).slice(0,2);
    return{t:'w'+w[0],n:w[0],near,show:ask(L.qWord)+pic(w)}}
  if(op==='gap'){const c=[];pool.forEach(w=>{const p=cut(w[0]);p.forEach((x,i)=>{if(L.canGap(p,i,t))c.push([w,p,i])})});const[w,p,i]=one(c,r);
    return{t:'g'+w[0],n:p[i],near:wrongLetters(p[i],['','','',''],t,r),show:ask(L.qGap)+pic(w)+`<span class="qw">${p.map((x,j)=>j===i?'<i></i>':x).join('')}</span>`}}
  return ODD(t,r)}
const qShow=q=>q.show,qOpts=q=>shuffle([q.n,...q.near.slice(0,2)]);
