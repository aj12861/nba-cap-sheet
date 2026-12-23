// Trade rules from the 2023 CBA, with 2026-27 amounts in millions. No page code here, so it can be tested on its own.
const Trade=(()=>{
 const CAP=164.961,A1=209.015,A2=221.686,EXP=9.096,CUSH=.25,CASH=8.495,DEADLINE='2027-02-11',LASTDAY='2027-04-11',NEAR=.02;
 const START=Date.UTC(2026,9,20),END=Date.UTC(2027,3,11),YS=[2027,2028,2029,2030,2031];
 const expanded=x=>Math.max(Math.min(2*x+CUSH,x+EXP),1.25*x+CUSH);
 const at=(p,y)=>{const[a,t='']=(p[`sal_${y%100}_${y%100+1}`]||'').split(':');return a=='U'||a=='R'||!a?{}:{a:+a,t}};
 const sum=(a,f)=>a.reduce((s,x)=>s+f(x),0),near=(a,b)=>Math.abs(a-b)<.006;
 // Minimum deals of up to two seasons can be taken in without matching.
 const MIN1=[1.36,2.19,2.45,2.54,2.63,2.85,3.07,3.29,3.51,3.52,3.88],MIN2=[2.50,2.58,2.80,3.02,3.23,3.45,3.47,3.82];
 function isMin(p){const n=at(p,2027).a,n2=at(p,2028).a,s=p.salary;if(n2)return false;
  return MIN1.some(x=>near(s,x))&&(!n||n>s*1.03&&n<s*(s<1.4?1.8:1.2))||MIN2.some(x=>near(s,x))&&!n}
 const seasons=p=>1+YS.filter(y=>at(p,y).a).length;
 function kicker(p,R,date){const k=R.kick[p.player];if(!k)return 0;
  const left=Math.max(0,Math.min(1,(END-Date.parse(date))/(END-START))),ys=[];
  for(const y of YS){const c=at(p,y);if(!c.a||['PO','TO','MO'].includes(c.t))break;ys.push(c.a)}
  return Math.max(0,Math.min(k[0]/100*(p.salary*left+sum(ys,x=>x))/(1+ys.length),k[1]-p.salary))}
 function poison(p,R){if(!R.poison.includes(p.player))return 0;const a=[p.salary,...YS.map(y=>at(p,y).a).filter(Boolean)];return sum(a,x=>x)/a.length}
 function* splits(a){if(a.length>6){yield[a];yield a.map(x=>[x]);return}
  const go=function*(i,g){if(i==a.length){yield g;return}for(let j=0;j<g.length;j++)yield*go(i+1,g.map((x,k)=>k==j?[...x,a[i]]:x));yield*go(i+1,[...g,[a[i]]])};yield*go(0,[])}
 // Every exception a team holds on a date. cap: the apron line that using it in a trade locks in, 0 for none.
 function excs(t,date,R){return[...(R.tpe[t]||[]).map((h,i)=>({id:'t'+i,k:'tpe',amt:h.amt,from:h.from,exp:h.exp,cap:h.exp<'2027-07-01'?1:h.st?2:0})).filter(h=>h.exp>=date),...[['mle',4,1],['tax',2,2],['room',3,0],['bae',2,1]].filter(([k])=>R[k][t]).map(([k,yrs,cap])=>({id:k,k,amt:R[k][t],yrs,cap}))]}
 const okBin=(v,b)=>!v.via||(v.via=='match'?['match','agg','exp'].includes(b.k):b.id==v.via);
 // Puts every incoming player into one bin without overfilling any.
 function fit(ins,bins,eps){let n=0;const b=bins.filter(x=>x.cap>0),used=b.map(()=>[]),left=b.map(x=>x.cap),v=[...ins].sort((x,y)=>y.s-x.s);
  if(sum(v,x=>x.s)>sum(left,x=>x)+eps)return null;
  const go=i=>{if(i==v.length)return true;if(++n>20000)return false;
   for(let j=0;j<b.length;j++)if(okBin(v[i],b[j])&&v[i].s<=left[j]+eps&&(!b[j].yrs||v[i].yrs<=b[j].yrs)){left[j]-=v[i].s;used[j].push(v[i]);if(go(i+1))return true;left[j]+=v[i].s;used[j].pop()}return false};
  return go(0)?b.map((x,j)=>({...x,got:used[j],left:left[j]})).filter(x=>x.got.length):null}
 function solve(c,eps){
  const{outs,ins,after,capAfter,ex}=c,held=ex.filter(e=>e.k=='tpe'),pick=(...k)=>ex.filter(e=>k.includes(e.k)).map(e=>({k:e.k,id:e.id,cap:e.amt,yrs:e.yrs})),u1=after<=A1+eps,u2=after<=A2+eps,cu=u1?CUSH:0;
  if(!ins.length)return{tier:0,bins:[]};
  const one=outs.map(o=>({k:'match',cap:o.s,of:[o]})),tp=h=>({k:'tpe',id:h.id,cap:h.amt+cu,from:h.from});
  const base=[...held.filter(h=>!h.cap).map(tp),...(u1?pick('room'):[])];
  let r=fit(ins,[...one,...base],eps);if(r)return{tier:0,bins:r};
  const room=capAfter<=CAP+CUSH+eps&&!ins.some(v=>v.via)?{tier:0,bins:[{k:'space',got:ins,left:0}]}:null;
  if(room&&!held.length)return room;
  if(u2){const ag=outs.filter(o=>o.agg),al=outs.filter(o=>!o.agg);
   r=fit(ins,[...al.map(o=>({k:'match',cap:o.s,of:[o]})),...(ag.length?[{k:ag.length>1?'agg':'match',cap:sum(ag,o=>o.s),of:ag}]:[]),...base,...held.filter(h=>h.cap==2).map(tp)],eps);
   if(r)return{tier:r.some(b=>b.k=='agg'||held.some(h=>h.cap==2&&h.id==b.id))?2:0,bins:r}}
  if(u1){const ag=outs.filter(o=>o.agg),al=outs.filter(o=>!o.agg),ext=[...base,...held.filter(h=>h.cap).map(tp),...pick('mle','bae')];
   for(const g of splits(ag)){r=fit(ins,[...g,...al.map(o=>[o])].map(q=>({k:'exp',cap:expanded(sum(q,o=>o.s)),of:q})).concat(ext),eps);if(r)return{tier:1,bins:r}}}
  return room}
 // Firsts a team is sure to have in a given draft.
 const sure=t=>!/protected/i.test(t)&&!/\b(if|unless|only|otherwise|right to swap)\b/.test(t.replace(/\(.*?\)/g,''));
 const CONSEC=[2027,2028,2029,2030,2031,2032,2033];
 function firsts(team,picks){const o={};for(const p of picks)if(p.team==team&&+p.round==1)o[p.year]=(['own','swap','frozen'].includes(p.own)?1:0)+p.incoming.filter(sure).length;return o}
 // Pairs of drafts in a row where these picks could leave the team without a first. sel: [{from,to,year,round,sure,prot}]
 function stepien(t,sel,picks){const G=firsts(t,picks),hit=new Set;
  for(const p of sel){if(p.round!=1||!p.sure||p.prot=='swap')continue;if(p.from==t){G[p.year]--;hit.add(+p.year)}else if(p.to==t&&p.prot=='')G[p.year]++}
  return CONSEC.slice(0,-1).filter(y=>!(G[y]>0)&&!(G[y+1]>0)&&(hit.has(y)||hit.has(y+1))).map(y=>[y,y+1])}
 // deal: {date,teams,moves:[{p,to,waive}],picks:[{from,to,year,round,what,sure,prot}],cash:[{from,to,amt}]}
 function check(d,{teams,players,picks,rules:R}){
  const res=[],date=d.date,late=date>DEADLINE;
  for(const t of d.teams){
   const T=teams.find(x=>x.team==t),E=[],N=[],out=d.moves.filter(m=>m.p.team==t),inn=d.moves.filter(m=>m.to==t),po=d.picks.filter(p=>p.from==t),pi=d.picks.filter(p=>p.to==t),co=d.cash.filter(c=>c.from==t),ci=d.cash.filter(c=>c.to==t);
   const ins=inn.map(m=>{const k=m.waive?0:kicker(m.p,R,date),pp=poison(m.p,R);return{p:m.p,k,pp,s:(pp||m.p.salary)+k,pay:m.p.salary+k,via:m.via||'',min:m.via?m.via=='min':isMin(m.p),yrs:seasons(m.p)}});
   const outs=out.map(m=>({p:m.p,s:m.p.salary,agg:!(R.alone[m.p.player]>date)}));
   const diff=sum(ins,x=>x.pay)-sum(outs,x=>x.s),after=T.apron_salary+diff,capAfter=T.tax_payroll+diff,hc=T.hard_cap;
   for(const{p,to}of out){const u=R.until[p.player];
    if(R.banned.includes(p.player))E.push(['banned']);else if(u>DEADLINE)E.push(['season',p.player,u]);else if(u>date)E.push(['until',p.player,u]);
    if(R.sheet[p.player]==to)E.push(['sheet',p.player,to]);
    if(R.ntc.includes(p.player))N.push(['ntc',p.player]);else if(R.veto.includes(p.player))N.push(['veto',p.player]);
    if(out.length>1&&R.alone[p.player]>date)N.push(['alone',p.player,R.alone[p.player]])}
   for(const x of ins){if(x.pp)N.push(['poison',x.p.player,x.pp]);if(x.k>.005)N.push(['kick',x.p.player,x.k])}
   const line=hc==1?A1:hc==2?A2:0;if(line&&after>line+NEAR&&diff>0)E.push(['cap'+hc,after-line]);
   const c={outs,ins:ins.filter(x=>!x.min),after,capAfter,ex:excs(t,date,R)};
   let s=solve(c,0),close=false;if(!s){s=solve(c,NEAR);close=!!s}
   const need=sum(c.ins,x=>x.s),give=sum(outs,x=>x.s);
   let trig=0,tpe=0;
   const far=c.ins.map(v=>c.ex.find(e=>e.id==v.via)).find(e=>e&&(e.cap==1&&after>A1||e.cap==2&&after>A2));
   if(!s&&far)E.push(['viaCap',far]);else if(!s&&c.ins.some(v=>v.via)&&solve({...c,ins:c.ins.filter(v=>!isMin(v.p)).map(v=>({...v,via:''}))},NEAR))E.push(['via']);else if(!s){
    if(after>A1&&hc==1);else if(after>A1){if(need>give+NEAR)E.push(['over1',need-give]);else E.push([after>A2?'over2':'split'])}
    else{const mx=outs.length?Math.max(sum(outs,o=>expanded(o.s)),expanded(give)):0;E.push(!outs.length?['none']:need>mx?['max',mx,need-mx]:['split'])}
   }else{
    const cash=co.length?2:0;trig=s.tier==1?1:s.tier==2||cash?2:0;if(hc&&hc<=trig)trig=0;
    if(close)N.push(['near']);
    if(co.length&&after>A2)E.push(['cash2']);
    if(!s.bins.some(b=>b.k=='space'))for(const o of outs){if(o.s<=tpe)continue;const q=solve({...c,outs:outs.filter(z=>z!=o)},0);if(q&&q.tier==s.tier&&!q.bins.some(b=>['mle','bae','tpe','room'].includes(b.k)))tpe=o.s}
    for(const b of s.bins)if(b.k=='match'&&b.of.length==1)tpe=Math.max(tpe,b.left);
   }
   const cs=sum(co,x=>x.amt),cr=sum(ci,x=>x.amt),cl=R.cashOut[t]??CASH,cn=R.cashIn[t]??CASH;if(cs>cl+1e-9)E.push(['cashOut',cl]);if(cr>cn+1e-9)E.push(['cashIn',cn]);
   const F=firsts(t,picks);for(const y of stepien(t,d.picks,picks))E.push(['stepien',...y]);
   for(const p of pi)if(p.prot=='swap'&&p.round==1&&!(F[p.year]>0))E.push(['noswap',p.year]);
   if(d.teams.length>1&&!out.length&&!po.length&&!co.length)E.push(['empty']);
   if(d.teams.length>2){const o=new Set([...out.map(m=>m.to),...inn.map(m=>m.p.team),...po.map(p=>p.to),...pi.map(p=>p.from),...co.map(x=>x.to),...ci.map(x=>x.from)]);if(o.size<2)E.push(['touch'])}
   const n=players.filter(p=>p.team==t&&p.status=='A').length-out.length+inn.length;if(n>15)N.push(['many',n]);else if(n<14)N.push(['few',n]);
   res.push({team:t,out,ins,po,pi,co,ci,give,need:sum(ins,x=>x.s),before:T.apron_salary,after,diff,errors:E,notes:N,trig,tpe,how:s?[...s.bins,...(ins.some(x=>x.min)?[{k:'min'}]:[])]:[]})}
  return{late,ok:!late&&res.every(r=>!r.errors.length),teams:res}}
 return{check,excs,CUSH,expanded,isMin,kicker,poison,firsts,stepien,sure,DEADLINE,LASTDAY,CASH};
})();
if(typeof module!='undefined')module.exports=Trade;
