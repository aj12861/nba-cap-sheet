// Home page. Every figure is worked out from the data files, so nothing here needs updating by hand.
const nDays=d=>Math.round((Date.parse(d)-Date.parse(today()))/864e5);
function home(){
 const c=k=>now.filter(t=>L0[k]-t.apron_salary<0).length,o=c('a1'),hc=now.filter(t=>t.hard_cap==1).length,td=today();
 $('hf-league').textContent=o==1?'One team is over the first apron':`${o} teams are over the first apron`;
 $('hf-players').textContent=`${players.filter(p=>p.status=='A').length} players under contract`;
 $('hf-rules').textContent=`${hc} teams are hard-capped at the first apron`;
 if(RU)$('hf-trade').textContent=`${Object.values(RU.tpe).flat().filter(e=>e.exp>=td).length} trade exceptions are open`;
 if(FA.length)$('hf-fa').textContent=`${FA.length} players could be free agents in 2027`;
 if(TX.length)$('hf-tx').textContent=`${TX.length} moves since ${day(TX[TX.length-1].d)}`;
 // A short simulation is enough here: it only settles who owns the pick, and the odds themselves are exact.
 const f=F;setTimeout(()=>{const[t,p]=Object.entries(Lottery.odds(f,2000).hold).sort((a,b)=>b[1]-a[1])[0];$('hf-draft').textContent=`The ${TN(t)} have the best shot at the No. 1 pick, at about ${Math.round(p)}%`},50);
 $('ht').innerHTML=[...now].sort((a,b)=>a.name<b.name?-1:1).map(t=>{const r=L0.a1-t.apron_salary;return `<a class="${r<0?'ov':''}" href="#team-${t.team.toLowerCase()}"><span class="st1">${esc(t.name)}</span><span class="st2">${esc(nick(t.team))}</span><span class="${r<0?'over':''}">${(r<0?'−':'')+Math.abs(r).toFixed(1)}</span></a>`}).join('');
 $('hm').innerHTML=txMerge(TX).slice(0,5).map(r=>`<div><time datetime="${r.d}">${day(r.d)}</time>${txLine(r)}</div>`).join('');
 homeDates(td);
 if(RU)$('hj').textContent=`by Jeremiah Thomas, as of ${day(RU.asOf)}.`;
 $('hst').textContent=document.querySelector('footer').textContent.match(/Standings as of [A-Z][a-z]+ \d+, \d{4}\./)?.[0]||'';
}
// Key dates: the trade deadline, the days players become tradeable before it, and the end of the season.
function homeDates(td){
 const D=Trade.DEADLINE,n=nDays(D),by={},E=[],left=d=>{const k=nDays(d);return k?k==1?'1 day away':`${k} days away`:'Today'};
 $('hdl').hidden=n<0;if(n>=0){$('hdn').textContent=n?n==1?'1 day until the trade deadline':`${n} days until the trade deadline`:'Today is the trade deadline';$('hdd').textContent=day(D)}
 for(const[p,d]of Object.entries(RU?.until||{}))if(d>=td&&d<=D&&bySlug[slug(p)]&&!RU.banned.includes(p))(by[d]??=[]).push(bySlug[slug(p)]);
 for(const d of Object.keys(by).sort().slice(0,4)){const a=by[d].sort((x,y)=>y.salary-x.salary),s=a.length>4?a.slice(0,3):a;E.push([d,a.length==1?'1 player becomes tradeable':`${a.length} players become tradeable`,s.map(p=>pln(p.player)).join(', ')+(a.length>s.length?` <span>and ${a.length-s.length} more</span>`:'')])}
 if(Trade.LASTDAY>=td)E.push([Trade.LASTDAY,'The regular season ends','Tax bills are based on payroll that day.']);
 $('hk').innerHTML=E.map(([d,t,s])=>`<li><time datetime="${d}">${day(d)}<small>${left(d)}</small></time><div><b>${t}</b><small>${s}</small></div></li>`).join('');$('hkw').hidden=!E.length&&n<0;
}
// Search from any page. The one search box moves into a pop-up, then back to the home page when it closes.
{
const box=document.querySelector('.gs'),spot=box.nextElementSibling,d=$('gsd');
$('gsb').onclick=()=>{if(!$('v-home').hidden){scrollTo(0,0);$('gq').focus();return}d.prepend(box);d.showModal();$('gq').focus()};
$('gsx').onclick=()=>d.close();d.onclick=e=>{if(e.target==d){const r=d.getBoundingClientRect();if(e.clientY<r.top||e.clientY>r.bottom||e.clientX<r.left||e.clientX>r.right)d.close()}};
d.onclose=()=>{$('gq').value='';gsHide();spot.before(box)};
$('try').onclick=e=>{const b=e.target.closest('button');if(b){$('gq').value=b.textContent;$('gq').focus();gsShow()}};
}
