// 2027 draft lottery: 3-2-1 format, 16 teams, 37 balls. Pure functions, no page access.
const Lottery=(()=>{
 const pct=t=>t.wins/(t.wins+t.losses);
 // Teams grouped as if the season ended today; the 8 seed is assumed to lose the 7 v 8 play-in game.
 function field(st){
  const worst=[...st].sort((a,b)=>pct(a)-pct(b)||b.losses-a.losses),bottom=worst.slice(0,3).map(t=>t.team);
  const lot=worst.filter(t=>t.seed>=8).map(t=>({...t,group:bottom.includes(t.team)?'Bottom three':t.seed>10?'Missed play-in':t.seed>8?'9 or 10 seed':'Play-in loser',balls:bottom.includes(t.team)?2:t.seed>10?3:t.seed>8?2:1}));
  return{lot,bottom,rest:worst.filter(t=>t.seed<8).map(t=>t.team)};
 }
 const first={WAS:2,UTA:6}; // highest slot each restricted team may land in 2027
 function place(f,pick,lim=first){
  const slot=Array(16).fill(null),left=[...f.lot];
  while(left.length){
   const s=slot.indexOf(null),low=left.filter(t=>f.bottom.includes(t.team)),open=slot.slice(0,12).filter(x=>!x).length;
   const pool=low.length&&low.length>=open?low:left,t=pick(pool);
   let at=s;if(lim[t.team]&&s<lim[t.team]-1){at=slot.findIndex((x,i)=>!x&&i>=lim[t.team]-1)}
   slot[at]=t.team;left.splice(left.indexOf(t),1);
  }
  return slot;
 }
 const draw=(f,rnd=Math.random,lim)=>place(f,p=>{let r=rnd()*p.reduce((s,t)=>s+t.balls,0);return p.find(t=>(r-=t.balls)<0)||p[p.length-1]},lim);
 // No drawing: most balls first, worse record first within a group.
 const projected=f=>place(f,p=>p.reduce((a,b)=>b.balls>a.balls?b:a));
 // Who owns each pick once the order is known. order = 30 original teams, pick 1 first.
 function owners(order,rest){
  const pos=t=>order.indexOf(t)+1,o={},best=(...a)=>a.sort((x,y)=>pos(x)-pos(y));
  order.forEach(t=>o[t]=t);
  let[a,b]=best('HOU','BKN');o[a]='HOU';o[b]='BKN';
  o.NYK=pos('NYK')<=16?'BKN':'NOP';o.PHX='HOU';o.ATL='SAS';
  if(pos('MIA')>=15)o.MIA='CHA';if(pos('DAL')>=3)o.DAL='CHA';if(pos('LAL')>=5)o.LAL='MEM';
  o.SAS=pos('SAS')<=16?'SAC':'OKC';
  [a,b]=best('NOP','MIL');o[a]='NOP';o[b]=pos(b)<=4?'NOP':'ATL';
  if(pos('UTA')<=5){[a,b]=best('CLE','MIN');o.UTA='UTA';o[a]='MEM';o[b]='PHX'}
  else{const q=best('CLE','MIN','UTA');o[q[0]]='MEM';o[q[1]]='UTA';o[q[2]]='PHX'}
  let left;
  if(pos('DEN')<=5){o.DEN='DEN';const q=best('OKC','LAC');o[q[0]]='OKC';left=q[1]}
  else{const q=best('OKC','LAC','DEN');o[q[0]]=o[q[1]]='OKC';left=q[2]}
  [a,b]=best(left,'TOR');o[a]='LAC';o[b]='TOR';
  // second round: 31-46 reverse the lottery result, 47-60 run by record
  const two=[...order.slice(0,16)].reverse().concat(order.slice(16)),p2=t=>two.indexOf(t)+31,b2=(...x)=>x.sort((m,n)=>p2(m)-p2(n)),s={};
  two.forEach(t=>s[t]=t);
  if(p2('ATL')>=56)s.ATL='DAL';
  [a,b]=b2('BOS','ORL');s[a]='UTA';s[b]='PHX';
  [a,b]=b2('BKN','DAL');s[a]='WAS';s[b]='MIL';
  if(pos('SAS')<=16){s.CHA='OKC';s.SAC='OKC'}else s.CHA='SAC';
  Object.assign(s,{CHI:'OKC',CLE:'CHI',DEN:'UTA',LAC:'UTA',MEM:'CHA',MIN:'POR',UTA:'IND',WAS:'NYK',LAL:pos('LAL')>=5?'NOP':'MEM'});
  [a,b]=b2('GSW','PHX');s[a]='PHI';s[b]='WAS';
  const g=b2('HOU','IND','MIA','OKC');s[g[0]]='PHI';s[g[1]]='NOP';s[g[2]]='NYK';
  [a,b]=b2(g[3],'SAS');s[a]='SAS';s[b]='MIA';
  [a,b]=b2('NOP','POR');s[a]='CHA';s[b]=p2(b)>=56?'HOU':'POR';
  // Picks that changed hands since these rules were written (data/picks-moved.json): [new owner, from, to].
  const later=(r,x,p)=>{for(const t in api.moved?.[r]||{})x[t]=(api.moved[r][t].find(m=>p(t)>=m[1]&&p(t)<=m[2])||[t])[0]};later(1,o,pos);later(2,s,p2);
  return order.map((t,i)=>({pick:i+1,from:t,to:o[t]})).concat(two.map((t,i)=>({pick:i+31,from:t,to:s[t]})));
 }
 function odds(f,n=30000){
  const r={},hold={},own={};f.lot.forEach(t=>r[t.team]={one:0,five:0,sum:0,all:Array(16).fill(0)});
  for(let i=0;i<n;i++){const d=draw(f),w=owners(d.concat(f.rest))[0].to;(own[d[0]]??={})[w]=(own[d[0]][w]||0)+1;d.forEach((t,k)=>{const x=r[t];if(!k)x.one++;if(k<5)x.five++;x.sum+=k+1;x.all[k]++})}
  // No. 1 odds are exact; a restricted team's ball is redrawn. Teams in the same position share one top-five figure.
  const tot=f.lot.reduce((s,t)=>s+(first[t.team]?0:t.balls),0),like=t=>first[t.team]?t.team:t.balls+(f.bottom.includes(t.team)?' bottom':'');
  for(const t of f.lot){const g=f.lot.filter(x=>like(x)==like(t));r[t.team].p5=g.reduce((s,x)=>s+r[x.team].five,0)/g.length/n*100;r[t.team].pick=r[t.team].all.map((_,k)=>g.reduce((s,x)=>s+r[x.team].all[k],0)/g.length/n*100)}
  for(const t of f.lot){const x=r[t.team],k=x.one;x.one=x.pick[0]=first[t.team]?0:t.balls/tot*100;x.five=x.p5;for(const w in own[t.team]||{})hold[w]=(hold[w]||0)+x.one*own[t.team][w]/k}
  return{teams:r,hold};
 }
 // Odds by lottery slot, before any team is attached: same balls and floor, no team's repeat-pick limits.
 function general(f,n=30000){
  const slots=place(f,p=>p.reduce((a,b)=>b.balls>a.balls?b:a),{}).map(t=>f.lot.find(x=>x.team==t)),hit={},key=t=>t.group=='Bottom three'?'b':t.balls,g={};
  slots.forEach(t=>{hit[t.team]=key(t);(g[key(t)]??={n:0,all:Array(16).fill(0)}).n++});
  for(let i=0;i<n;i++)draw(f,Math.random,{}).forEach((t,k)=>g[hit[t]].all[k]++);
  const tot=slots.reduce((s,t)=>s+t.balls,0);
  return slots.map(t=>{const x=g[key(t)],pick=x.all.map(v=>v/x.n/n*100);pick[0]=t.balls/tot*100;return{balls:t.balls,group:t.group,pick}});
 }
 const api={field,general,draw,projected,owners,odds,moved:null};
 return api;
})();
if(typeof module!='undefined')module.exports=Lottery;
