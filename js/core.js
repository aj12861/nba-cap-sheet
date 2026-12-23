// Shared settings and helpers: cap lines for each season, reading contracts, dates and money.
const $=i=>document.getElementById(i),esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const NOW='2026-27',LS={'2026-27':{cap:164.961,tax:200.428,a1:209.015,a2:221.686},'2025-26':{cap:154.647,tax:187.895,a1:195.945,a2:207.824},'2024-25':{cap:140.588,tax:170.814,a1:178.132,a2:188.931},'2023-24':{cap:136.021,tax:165.294,a1:172.346,a2:182.794}};
let L=LS[NOW],LO=155,HI=226;
const LN={cap:'Cap',tax:'Tax',a1:'First apron',a2:'Second apron'};
const W=['No','One','Two','Three','Four','Five','Six','Seven','Eight','Nine','Ten','Eleven','Twelve','Thirteen','Fourteen','Fifteen'];
const m=(v,d=1)=>(v<0?'−':'')+'$'+Math.abs(v).toFixed(d)+'M',pc=v=>Math.max(0,Math.min(100,(v-LO)/(HI-LO)*100));
const plain=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const slug=s=>plain(s).replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,''),bySlug={},pln=n=>bySlug[slug(n)]?`<a class="pln" href="#player-${slug(n)}">${esc(n)}</a>`:esc(n);
let teams=[],players=[],now=[],hist={},picks=[],S={metric:'a1',sort:'pay',mv:{},yr:NOW,tr:null},cur='';
const past=()=>S.yr!=NOW;
function season(y){if(!LS[y])y=NOW;S.yr=y;L=LS[y];teams=y==NOW?now:hist[y].teams;const v=teams.flatMap(t=>[t.tax_payroll,t.apron_salary]);LO=Math.floor((Math.min(L.cap,...v)-4)/5)*5;HI=Math.max(L.a2,...v)+4;document.querySelectorAll('[data-season]').forEach(x=>x.value=y);head();league()}
const csv=t=>{const[h,...r]=t.trim().split(/\r?\n/).map(l=>l.split(','));return r.map(x=>Object.fromEntries(h.map((k,i)=>[k,x[i]])))};
const room=(t,k)=>k=='tax'?t.tax_room:L[k]-t.apron_salary,pay=(t,k)=>k=='tax'?t.tax_payroll:t.apron_salary;
const cap=t=>t.hard_cap==1?'First apron':t.hard_cap==2?'Second apron':'None';

let PI=null,TX=[],FA=[],RU=null,F,OD,GO,PJ,timer,prospects=[];
const TN=a=>now.find(t=>t.team==a)?.name||a;
const lk=t=>`<a href="#team-${t.toLowerCase()}">${esc(TN(t))}</a>`,via=x=>x.from==x.to?'':` <small>from ${esc(TN(x.from))}</small>`;
const L0=LS[NOW];
const MON=['January','February','March','April','May','June','July','August','September','October','November','December'];
const day=s=>{const[y,mo,d]=s.split('-');return `${MON[mo-1]} ${+d}, ${y}`},m2=v=>m(v,2),blank=()=>{return{teams:['LAL','NYK'],mv:{},pk:{},cash:{},open:{},date:today()}};
const YS=[2027,2028,2029,2030,2031],OP={PO:'Player option',TO:'Team option',MO:'Mutual option',NG:'Not guaranteed',EST:'Estimate',LAST:'May be option',LP:'Penalty'},FAN={U:'Unrestricted',R:'Restricted'};
const at=(p,y)=>{const x=p[`sal_${y%100}_${y%100+1}`]||'',[a,t='']=x.split(':');return a=='U'||a=='R'?{fa:a}:a?{a:+a,t}:{}};
function dec(p){if(p.status=='D')return{};if(at(p,2027).t=='LP')return{k:'U',y:2027};for(const y of YS){const c=at(p,y);if(c.fa)return{k:c.fa,y};if(['PO','TO','MO','NG'].includes(c.t))return{k:c.t,y};if(c.t=='LAST'||c.a===undefined)return{k:'S',y}}return{k:'S',y:2032}}
function next(p){const d=dec(p);return p.status=='D'?'Waived, still on the books':d.k=='S'?`Signed through at least ${d.y-1}-${String(d.y).slice(2)}`:d.k=='NG'?`${d.y}-${String(d.y+1).slice(2)} not guaranteed`:FAN[d.k]?`${FAN[d.k]} free agent in ${d.y}`:`${OP[d.k]} in ${d.y}`}
function cell(p,y){const c=at(p,y);if(c.fa)return `<td class="c"><span class="f">${c.fa}FA</span>`;if(c.a===undefined)return '<td class="c">';
 const w=p.status=='D'?'Waived':OP[c.t]||'',k=p.status=='D'?'f':c.t=='LP'?'pen':['PO','TO','MO','NG','LAST'].includes(c.t)?'o':'k';
 return `<td class="c"><span class="${k}">${c.a.toFixed(1)}${w?`<small>${w}</small>`:''}</span>`}
const mvOf=()=>S.mv[cur]??={out:[],inc:[]};
const EXN=e=>e.k=='tpe'?`Trade exception from ${e.from}`:{mle:'Mid-level exception',tax:'Taxpayer mid-level',room:'Room exception',bae:'Bi-annual exception'}[e.k];
const today=()=>{const n=new Date,z=x=>String(x).padStart(2,'0');return `${n.getFullYear()}-${z(n.getMonth()+1)}-${z(n.getDate())}`};
