// Checks every algorithm and every claim the beginner lessons make against the cube simulator.
global.CUBE = require('../cube.js'); global.CASES = require('../data.js');
const { LESSONS } = require('../cube-school/content.js'); global.GOALS = require('../cube-school/goals.js');
const C=CUBE,G=GOALS,S=C.S,P=C.parse,run=(s,a)=>C.run(s,P(a));let bad=0;const ok=(n,v)=>{if(!v)bad++;console.log(v?'ok  ':'FAIL',n)};
const at=(p,n)=>C.at(p,n);
ok('6 triggers',run(G.IDS,"R U R' U' ".repeat(6)).every((v,i)=>v===i));
// shapes
const E={B:[0,1,-1],R:[1,1,0],F:[0,1,1],L:[-1,1,0]},flip=set=>{const st=G.IDS.slice();for(const s of set){const p=E[s],n=p.map((v,i)=>i===1?0:v),a=at(p,[0,1,0]),b=at(p,n);[st[a],st[b]]=[st[b],st[a]]}return st};
const eo=st=>Object.keys(E).filter(k=>S[st[at(E[k],[0,1,0])]].f===0).join('');const X="F R U R' U' F'";
ok('dot->L front right',eo(run(flip('BRFL'),X))==='RF');ok('L back left -> line LR',eo(run(flip('RF'),X))==='RL');ok('line LR -> cross',eo(run(flip('BF'),X))==='BRFL');ok('line FB -> dot',eo(run(flip('RL'),X))==='');
// edges: permutations of 4
const permE=o=>{const st=G.IDS.slice(),k=['B','R','F','L'];k.forEach((d,i)=>{const s=E[k[o[i]]],t=E[d];st[at(t,[0,1,0])]=at(s,[0,1,0]);st[at(t,t.map((v,i)=>i===1?0:v))]=at(s,s.map((v,i)=>i===1?0:v))});return st};
const all=[];(function f(a){a.length===4?all.push(a):[0,1,2,3].forEach(x=>a.includes(x)||f([...a,x]))})([]);
const matched=st=>Object.keys(E).filter(k=>st[at(E[k],[0,1,0])]===at(E[k],[0,1,0]));const best=st=>C.AUF.map(a=>matched(C.run(st,a))).sort((a,b)=>b.length-a.length)[0];
ok('two edges can always match',all.every(o=>best(permE(o)).length>=2));
ok('opposite -> adjacent or done after one',all.filter(o=>best(permE(o)).length===2&&C.AUF.every(a=>{const m=matched(C.run(permE(o),a)).join('');return m.length<2||m==='BF'||m==='RL'})).every(o=>C.AUF.every(a=>{const s=C.run(permE(o),a);if(matched(s).length<2)return true;const t=run(s,"R U R' U R U2 R' U");return C.AUF.some(b=>['BR','RF','FL','BL'].includes(matched(C.run(t,b)).join('')))})));
// corners
const Q=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,z])=>[x,1,z]),cyc="U R U' L' U R' U' L",fix=st=>Q.filter(p=>S[st[at(p,[0,1,0])]].p.join()===p.join());
const pc=o=>{const st=G.IDS.slice();o.forEach((s,i)=>{const a=G.pieceAt(Q[i]),b=G.pieceAt(Q[s]);const u=x=>x.find(q=>S[q].f===0),r=x=>x.filter(q=>S[q].f!==0);st[u(a)]=u(b);r(a).forEach((q,j)=>st[q]=r(b)[j])});return st};
const even=o=>{let c=0;for(let i=0;i<4;i++)for(let j=i+1;j<4;j++)c+=o[i]>o[j];return c%2===0};
ok('no corner home -> one after a round',all.filter(even).map(pc).filter(s=>!fix(s).length).every(s=>fix(run(s,cyc)).length===1));
ok('one corner home, FR -> solved in 1-2 rounds',all.filter(even).map(pc).filter(s=>fix(s).length===1&&fix(s)[0].join()==='1,1,1').every(s=>fix(run(s,cyc)).length===4||fix(run(run(s,cyc),cyc)).length===4));
const yel=(n)=>{const st=C.run(G.IDS,C.inv(P("R' D' R D ".repeat(n))));return S[st.findIndex((v,i)=>v===at([1,1,1],[0,1,0]))].f};ok('twist 2 = yellow right',yel(2)===1);ok('twist 4 = yellow front',yel(4)===2);
const wh=n=>{const st=C.run(G.IDS,C.inv(P("R U R' U' ".repeat(n)))),i=st.indexOf(at([1,-1,1],[0,-1,0]));return S[i].p.join('')+S[i].f};ok('corner 1 right,3 up,5 front',wh(1)==='1111'&&wh(3)==='1110'&&wh(5)==='1112');
const po=run(G.IDS,"R U R' U'");ok('trigger pops corner',S[po.indexOf(at([1,-1,1],[0,-1,0]))].p[1]===1);const pe=run(G.IDS,"U R U' R' U' F' U F");ok('right alg pops edge, keeps the rest',S[pe.indexOf(at([1,0,1],[0,0,1]))].p[1]===1&&G.IDS.every(i=>S[i].p[1]>0||S[i].p.join()==='1,0,1'||pe[i]===i));
const u=run(C.solved(),'U');ok('clockwise blue->orange (left)',u[at([-1,1,0],[-1,0,0])]===2);
// demo cards: every petal-lift really lifts, every demo ends as said
const show=(d)=>{const st=G.before(P(d.alg),P(d.from||''));return st};
for(const l of LESSONS)for(const d of[...l.pre,...l.post])if(d.alg&&!d.solved){const st=show(d),p=G.paint(st,d.m),e=G.paint(G.upright(C.run(st,P(d.alg))),d.m);if(p.join()===e.join())console.log('note: nothing visible changes in',l.id,d.h),bad++}
const mid=show({alg:'R',from:'F2 R2 B2 L2'});ok('white front on right edge',S[mid[at([1,0,1],[0,0,1])]].f===3);const o=show({alg:"F L'",from:'R2 B2 L2'});ok('white facing out bottom row',S[o[at([0,-1,1],[0,0,1])]].f===3);
for (const k of CASES) for (const a of k.algs) {
  const st = G.before(P(k.algs[0]));
  if (!k.lv || !P(a) || G.solves(st, P(a), k.goal) === null || G.DONE[k.goal](st)) ok(k.id + ': ' + a, false);
}
console.log(CASES.length, 'cases,', LESSONS.length, 'lessons,', bad, 'problems');
process.exit(bad ? 1 : 0);
