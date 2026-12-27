const C=require('../cube.js'),K=require('../data.js');
const sig=(st,set)=>{let v=[];for(let a=0;a<4;a++){ // view from 4 angles
  let r=C.run(st,Array(a).fill('y'));r=C.recolour(r);
  if(set==='OLL')v.push(C.S.map((s,i)=>s.p[1]===1?(r[i]===0?1:0):'').join(''));
  else for(const u of C.AUF)v.push(C.run(r,u).join(''));}
  return v.sort()[0]};
module.exports=sig;
if(require.main===module){
const seen={};let bad=0;
for(const k of K)k.algs.forEach((a,j)=>{const m=C.parse(a);if(!m){console.log('PARSE',k.id,a);bad++;return}
 const st=C.caseOf(m);const ok=C.f2l(st)&&(k.set==='OLL'?!C.topDone(st):C.topDone(st)&&!C.isSolved(st));
 const s=k.set+sig(st,k.set);
 if(!ok){console.log('BAD',k.id,j,a);bad++}
 if(j===0){if(seen[s]){console.log('DUP',k.id,seen[s]);bad++}seen[s]=k.id;if(C.solves(st,m,k.set)!==''){console.log('SELF',k.id);bad++}}
 else if(seen[s]!==k.id){console.log('ALT MISMATCH',k.id,j,seen[s]);bad++}
});
console.log(Object.keys(seen).length,'distinct',bad,'problems');}
