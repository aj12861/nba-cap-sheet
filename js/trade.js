// Trade machine page. The rules live in trade-rules.js.
const stuff=t=>picks.filter(p=>p.team==t).flatMap(p=>[...(['own','swap','cond','frozen'].includes(p.own)?[{own:1,what:p.note,sure:p.own!='cond',frozen:p.own=='frozen'}]:[]),...p.incoming.map(w=>({what:w,sure:Trade.sure(w)}))].map((x,i)=>({...x,from:t,year:+p.year,round:+p.round,id:[t,p.year,p.round,i].join('_')})));
function tradeOpen(t){if(!RU){$('vt').textContent='Trade data did not load. Reload the page to try again.';return}
 S.tr??=blank();if(t&&now.some(x=>x.team==t)&&!S.tr.teams.includes(t)){S.tr=blank();S.tr.teams=[t,t=='ATL'?'BOS':'ATL']}
 $('td').value=S.tr.date;$('td').max=Trade.DEADLINE;trade()}
const pickOf=k=>stuff(k.slice(0,3)).find(x=>x.id==k);
// A first that can't go outright, given everything else in the trade, can still be offered as a swap.
const swapOnly=x=>x.round==1&&x.sure&&!x.frozen&&Trade.stepien(x.from,[...Object.keys(S.tr.pk).filter(k=>k!=x.id).map(k=>({...pickOf(k),...S.tr.pk[k]})),{...x,to:'',prot:''}],picks).some(y=>y.includes(x.year));
const dest=(t,to)=>{const o=S.tr.teams.filter(x=>x!=t);return o.includes(to)?to:o[0]};
function tidy(){const R=S.tr;for(const k in R.mv){const p=players.find(p=>p.team+p.player==k);if(!p||!R.teams.includes(p.team))delete R.mv[k];else{const o=R.mv[k].to;R.mv[k].to=dest(p.team,o);if(o!=R.mv[k].to||R.mv[k].via&&!['match','min'].includes(R.mv[k].via)&&!Trade.excs(o,R.date,RU).some(e=>e.id==R.mv[k].via))R.mv[k].via=''}}
 for(const k in R.pk){const t=k.slice(0,3);if(!R.teams.includes(t))delete R.pk[k];else R.pk[k].to=dest(t,R.pk[k].to)}
 for(const k in R.pk){const x=pickOf(k);if(R.pk[k].prot!='swap'&&swapOnly(x))R.pk[k].prot='swap'}
 for(const t in R.cash)if(!R.teams.includes(t))delete R.cash[t];else R.cash[t].to=dest(t,R.cash[t].to)}
function trade(){
 tidy();const R=S.tr,n=R.teams.length,f=document.activeElement?.dataset?.k;
 const to=(k,t,v)=>n>2?`<label>To <select data-k="${k}" data-to="${esc(v)}">${R.teams.filter(x=>x!=t).map(x=>`<option value="${x}" ${x==dest(t,(k[0]=='m'?R.mv:k[0]=='p'?R.pk:R.cash)[v]?.to)?'selected':''}>${esc(TN(x))}</option>`).join('')}</select></label>`:'';
 $('tg').style.setProperty('--n',n);$('rs').style.setProperty('--n',n);$('tadd').disabled=n>3;
 $('tg').innerHTML=R.teams.map((t,i)=>{const T=now.find(x=>x.team==t),r=room(T,'a1');
  const ps=players.filter(p=>p.team==t&&p.status=='A').sort((a,b)=>b.salary-a.salary).map(p=>{const k=p.team+p.player,on=R.mv[k],u=RU.until[p.player],ban=RU.banned.includes(p.player),no=ban||u>Trade.DEADLINE;
   const why=ban?'Can\'t be traded this season':u>Trade.DEADLINE?'Can\'t be traded this season':u>R.date?`Can't be traded until ${day(u)}`:RU.ntc.includes(p.player)?'Has a no-trade clause':RU.veto.includes(p.player)?'Can veto a trade':'';
   const kk=on&&Trade.kicker(p,RU,R.date);
   return `<div class="ti ${on?'on':''} ${no?'off':''}"><label class="m"><input type="checkbox" data-k="m${esc(k)}" data-m="${esc(k)}" ${on?'checked':''} ${no&&!on?'disabled':''}><span>${esc(p.player)}${why?`<small>${why}</small>`:''}</span><span>${p.salary.toFixed(2)}</span></label>${on&&(n>2||kk>.005)?`<div class="ex">${to('mt'+esc(k),t,k)}${kk>.005?`<label><input type="checkbox" data-k="w${esc(k)}" data-w="${esc(k)}" ${on.waive?'checked':''}>Gives up his trade bonus</label>`:''}</div>`:''}</div>`}).join('');
  const pr=stuff(t),one=x=>{const on=R.pk[x.id],so=swapOnly(x);return `<div class="ti ${on?'on':''} ${x.frozen?'off':''}"><label class="m"><input type="checkbox" data-k="p${x.id}" data-p="${x.id}" ${on?'checked':''} ${x.frozen?'disabled':''}><span><b>${x.year}</b> <span>${x.own?'Own pick':'Incoming pick'}</span>${x.frozen?'<small>Frozen</small>':x.what?`<small>${esc(x.what)}</small>`:''}${so?'<small>Swap only, because of the Stepien rule</small>':''}</span><span></span></label>${on&&(n>2||x.round==1&&!so)?`<div class="ex">${to('pt'+x.id,t,x.id)}${x.round==1&&!so?`<select data-k="q${x.id}" data-q="${x.id}" aria-label="Protection">${[['','Unprotected'],...[3,4,5,8,10].map(z=>[String(z),`Top-${z} protected`]),...(x.sure?[['swap','Right to swap']]:[])].map(([v,l])=>`<option value="${v}" ${v==on.prot?'selected':''}>${l}</option>`).join('')}</select>`:''}</div>`:''}</div>`};
  const ex=Trade.excs(t,R.date,RU),cu=Trade.CUSH,inn=Object.entries(R.mv).filter(([,v])=>v.to==t).map(([k,v])=>[k,v,players.find(p=>p.team+p.player==k)]);
  const fits=inn.length?`<div class="ci"><h4>Coming in</h4>${inn.map(([k,v,p])=>`<div><span>${esc(p.player)} ${p.salary.toFixed(2)}</span><select data-k="v${esc(k)}" data-v="${esc(k)}" aria-label="How to fit ${esc(p.player)}">${[['','Fit automatically',1],['match','Match salaries',1],...(Trade.isMin(p)?[['min','Minimum-salary exception',1]]:[]),...ex.filter(e=>e.k!='tax').map(e=>[e.id,`${EXN(e)}, ${m2(e.amt)}`,p.salary<=e.amt+(e.k=='tpe'?cu:0)])].map(([i,l,ok])=>`<option value="${i}" ${i==(v.via||'')?'selected':''} ${ok||i==v.via?'':'disabled'}>${esc(l)}</option>`).join('')}</select></div>`).join('')}</div>`:'';
  const xl=ex.length?ex.map(e=>`<div class="ti xi"><span>${esc(EXN(e))}<small>${e.k=='tax'?'Only for signing players, not for trades':e.cap?`Sets a hard cap at the ${e.cap==1?'first':'second'} apron`:'Doesn\'t set a hard cap'}</small>${e.exp?`<small>Expires ${day(e.exp)}</small>`:''}</span><span>${e.amt.toFixed(2)}</span></div>`).join(''):'<p>None right now.</p>';
  const c=R.cash[t],np=pr.filter(x=>R.pk[x.id]).length;
  return `<div class="tp"><div class="th"><select data-k="t${i}" data-t="${i}" aria-label="Team">${now.map(x=>`<option value="${x.team}" ${x.team==t?'selected':''} ${x.team!=t&&R.teams.includes(x.team)?'disabled':''}>${esc(x.name)}</option>`).join('')}</select>${n>2?`<button data-x="${i}">Remove</button>`:''}</div><p class="pl">Apron payroll ${m(T.apron_salary)}. ${r<0?`Over the first apron by ${m(-r)}.`:`Under the first apron by ${m(r)}.`}${T.hard_cap?` Hard-capped at the ${cap(T).toLowerCase()}.`:''}</p>${fits}${ps}
  <details data-o="x${t}" ${R.open['x'+t]?'open':''}><summary>Exceptions (${ex.length})</summary>${xl}</details>
  <details data-o="p${t}" ${R.open['p'+t]?'open':''}><summary>Draft picks${np?` (${np})`:''}</summary><h4>First round</h4>${pr.filter(x=>x.round==1).map(one).join('')||'None'}<h4>Second round</h4>${pr.filter(x=>x.round==2).map(one).join('')||'None'}</details>
  <details data-o="c${t}" ${R.open['c'+t]?'open':''}><summary>Cash${c?.amt?` (${m2(c.amt)})`:''}</summary><div class="csh"><label>Millions <input type="number" min="0" max="8.495" step="0.1" data-k="c${t}" data-c="${t}" value="${c?.amt||''}"></label>${c?.amt?to('ct'+t,t,t):''}</div></details></div>`}).join('');
 if(f)[...$('tg').querySelectorAll('[data-k]')].find(e=>e.dataset.k==f)?.focus({preventScroll:true});
 verdict();
}
const ERR={
 banned:()=>"The Bucks can't trade Gary Trent Jr. this season under the NBA's ruling.",
 season:(p,d)=>`${p} can't be traded before the deadline. His restriction lifts ${day(d)}.`,
 until:(p,d)=>`${p} can't be traded until ${day(d)}.`,
 sheet:(p,t)=>`${p} can't go to the ${TN(t)} this season, because his team matched their offer sheet.`,
 cap1:x=>`This would break the team's hard cap at the first apron by ${m2(x)}.`,
 cap2:x=>`This would break the team's hard cap at the second apron by ${m2(x)}.`,
 over1:x=>`The team would finish over the first apron, so it can't take back more salary than it sends. It's taking back ${m2(x)} too much.`,
 over2:()=>"The team would finish over the second apron, so it can't combine salaries. No single player it sends covers the salary coming back.",
 max:(a,b)=>`The salaries this team sends let it take back up to ${m2(a)}. This deal is ${m2(b)} over that.`,
 via:()=>"The deal doesn't fit with the choices under “Coming in”. It works if you set them all to “Fit automatically”.",
 viaCap:e=>`${e.k=='tpe'?`The trade exception from ${e.from}`:e.k=='mle'?'The mid-level exception':'The bi-annual exception'} sets a hard cap at the ${e.cap==1?'first':'second'} apron, and the team would finish over it.`,
 none:()=>"This team sends no salary, and it has no exception or cap room big enough to take these players in.",
 split:()=>"The incoming salaries can't be divided among the players this team is allowed to combine.",
 cash2:()=>"The team would finish over the second apron, so it can't send cash.",
 cashOut:x=>`The team can send only ${m(x,3)} in cash this season.`,cashIn:x=>`The team can receive only ${m(x,3)} in cash this season.`,
 stepien:(a,b)=>`The team could be left without a first-round pick in both ${a} and ${b}, which breaks the Stepien rule.`,
 noswap:y=>`The team has no ${y} first-round pick of its own to swap.`,
 empty:()=>"The team has to send something: a player, a pick or cash.",
 touch:()=>"In a trade of three or four teams, each one has to deal with at least two of the others."},
NT={ntc:p=>`${p} has a no-trade clause, so he has to approve this.`,veto:p=>`${p} can veto this trade.`,
 alone:(p,d)=>`${p} was traded recently, so his salary can't be combined with another until ${day(d)}.`,
 poison:(p,x)=>`${p} counts as ${m2(x)} for this team, because his extension hasn't started.`,
 kick:(p,x)=>`${p} has a trade bonus of about ${m2(x)}, which adds to his salary here.`,
 near:()=>"The numbers are within $20,000 of the limit. Check exact salaries.",
 many:n=>`The team would have ${n} players and has to get down to 15.`,few:n=>`The team would have ${n} players and two weeks to get back to 14.`},
HOW={match:()=>'Matches salaries, taking back no more than it sends',agg:()=>'Combines the salaries it sends, taking back no more than the total',exp:()=>'Uses expanded matching to take back extra salary',tpe:b=>`Uses its trade exception from ${b.from}`,mle:()=>'Uses its mid-level exception',bae:()=>'Uses its bi-annual exception',room:()=>'Uses its room exception',space:()=>'Uses cap room',min:()=>'Uses the minimum-salary exception'};
function verdict(){
 const R=S.tr,all=R.teams.flatMap(stuff),d={date:R.date,teams:R.teams,moves:Object.entries(R.mv).map(([k,v])=>({p:players.find(p=>p.team+p.player==k),...v})),picks:Object.entries(R.pk).map(([k,v])=>({...all.find(x=>x.id==k),...v})),cash:Object.entries(R.cash).filter(([,v])=>v.amt>0).map(([t,v])=>({from:t,...v}))};
 const any=d.moves.length+d.picks.length+d.cash.length,q=Trade.check(d,{teams:now,players,picks,rules:RU}),bad=q.teams.filter(t=>t.errors.length).length;
 const ask=q.ok&&q.teams.some(t=>t.notes.some(x=>['ntc','veto'].includes(x[0])));
 $('vgo').hidden=!any;{const n=blank();$('tclr').disabled=!any&&S.tr.date==n.date&&S.tr.teams.join()==n.teams.join()}
 $('vt').textContent=!any?'Tick players or picks to start.':q.late?'The trade deadline is February 11, 2027. Pick an earlier date.':ask?'This trade works if the player approves it.':q.ok?'This trade works.':bad==1?'This trade doesn\'t work for one team.':`This trade doesn't work for ${bad} teams.`;
 const pk=(x,o)=>`<li>${x.year} ${x.round==1?'first':'second'}-round pick${x.prot=='swap'?' <small>Right to swap</small>':x.prot?` <small>Top-${x.prot} protected</small>`:''}${x.what?` <small>${esc(x.what)}</small>`:''}${o&&R.teams.length>2?` <small>to ${x.to}</small>`:''}</li>`;
 const ul=(h,a)=>`<h4>${h}</h4>${a.length?`<ul>${a.join('')}</ul>`:'<p style="margin:6px 0 0">Nothing</p>'}`;
 $('rs').innerHTML=!any?'':q.teams.map(t=>{const h=[...new Set(t.how.map(b=>HOW[b.k](b)))],rm=(k)=>{const v=L0[k]-t.after;return `<dd class="${v<0?'over':''}">${m2(v)}</dd>`};
  const nt=[...t.notes.map(([k,...a])=>NT[k](...a)),...(t.trig?[`This sets a hard cap at the ${t.trig==1?'first':'second'} apron through June 30.`]:[]),...(t.tpe>=.1&&!t.errors.length?[`It could create a trade exception of up to ${m2(t.tpe)}.`]:[])];
  return `<div class="rc ${t.errors.length?'bad':''}"><h3>${esc(TN(t.team))}</h3>${t.errors.length?`<div class="err">${t.errors.map(([k,...a])=>`<p>${esc(ERR[k](...a))}</p>`).join('')}</div>`:''}${ul('Sends',[...t.out.map(x=>`<li>${esc(x.p.player)} <small>${m2(x.p.salary)}</small>${R.teams.length>2?` <small>to ${x.to}</small>`:''}</li>`),...t.po.map(x=>pk(x,1)),...t.co.map(x=>`<li>Cash <small>${m2(x.amt)}</small></li>`)])}${ul('Gets',[...t.ins.map(x=>`<li>${esc(x.p.player)} <small>${m2(x.p.salary)}</small></li>`),...t.pi.map(x=>pk(x)),...t.ci.map(x=>`<li>Cash <small>${m2(x.amt)}</small></li>`)])}${!t.errors.length&&h.length?ul('How it fits',h.map(x=>`<li>${esc(x)}</li>`)):''}${nt.length?ul('Keep in mind',nt.map(x=>`<li>${esc(x)}</li>`)):''}<dl><dt>Payroll change</dt><dd>${t.diff>0?'+':''}${m2(t.diff)}</dd><dt>Apron payroll after</dt><dd>${m2(t.after)}</dd><dt>Room under the first apron</dt>${rm('a1')}<dt>Room under the second apron</dt>${rm('a2')}</dl></div>`}).join('');
}
$('tg').onchange=e=>{const x=e.target,D=x.dataset,R=S.tr;
 if(D.m){if(x.checked)R.mv[D.m]={to:dest(D.m.slice(0,3)),waive:false};else delete R.mv[D.m]}
 else if(D.p){if(x.checked)R.pk[D.p]={to:dest(D.p.slice(0,3)),prot:swapOnly(pickOf(D.p))?'swap':''};else delete R.pk[D.p]}
 else if(D.v)R.mv[D.v].via=x.value;else if(D.w)R.mv[D.w].waive=x.checked;else if(D.q)R.pk[D.q].prot=x.value;
 else if(D.c){const v=Math.max(0,+x.value||0);if(v)R.cash[D.c]={to:dest(D.c,R.cash[D.c]?.to),amt:v};else delete R.cash[D.c]}
 else if(D.to){(D.k[0]=='m'?R.mv:D.k[0]=='p'?R.pk:R.cash)[D.to].to=x.value;if(D.k[0]=='m')R.mv[D.to].via=''}
 else if(D.t)R.teams[+D.t]=x.value;else return;trade()};
$('tg').onclick=e=>{const b=e.target.closest('[data-x]');if(b){S.tr.teams.splice(+b.dataset.x,1);trade()}};
$('tg').addEventListener('toggle',e=>{if(e.target.dataset.o)S.tr.open[e.target.dataset.o]=e.target.open},true);
$('tadd').onclick=()=>{S.tr.teams.push(now.find(t=>!S.tr.teams.includes(t.team)).team);trade()};
$('tclr').onclick=()=>{S.tr=blank();$('td').value=S.tr.date;trade()};
$('td').onchange=e=>{if(e.target.value){S.tr.date=e.target.value;trade()}};
$('vgo').onclick=()=>$('rs').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'});
