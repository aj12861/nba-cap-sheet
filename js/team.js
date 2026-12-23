// Team pages: payroll bar, exceptions, picks, contracts and "Try a move".
// Payroll bar: one block per player, starting at zero, with the five lines dropped below it.
function bar(t,ps,rest,M,inc){
 const floor=L.cap*.9,ln=[['Floor',floor],['Cap',L.cap],['Luxury tax',L.tax],['First apron',L.a1],['Second apron',L.a2]];
 const out=ps.filter(p=>M.out.includes(p.player)),d=inc.reduce((s,p)=>s+p.salary,0)-out.reduce((s,p)=>s+p.salary,0),pay=t.tax_payroll+d,ap=t.apron_salary+d,hi=Math.max(236,pay+8,ap+8),w=v=>(v/hi*100).toFixed(3)+'%';
 const blk=(p,c)=>`<span class="${c}" style="width:calc(${p.salary}/${pay}*100%)" title="${esc(p.player)} ${m(p.salary)}">${p.salary/hi>.062?esc(p.player.replace(/ \(waived\)/,'').split(' ').slice(1).join(' ')||p.player):''}</span>`;
 const on=ps.filter(p=>!out.includes(p)),dead=p=>p.status=='D'||p.waived;
 $('sb').innerHTML=`<div class="fl" style="width:${w(pay)}">${[...on.filter(p=>!dead(p)).map(p=>blk(p,'')),...inc.map(p=>blk(p,'in')),...on.filter(dead).map(p=>blk(p,'w0'))].join('')}${rest>.15?`<span class="ev" style="width:calc(${rest}/${pay}*100%)" title="Everything else ${m(rest)}"></span>`:''}</div>${ap-pay>.15?`<div class="xa" style="left:${w(pay)};width:${w(ap-pay)}"></div>`:''}`;
 $('sb').setAttribute('aria-label',`Tax payroll ${m(pay)}. Apron payroll ${m(ap)}.`);
 $('sl').innerHTML=ln.map(([n,v],i)=>`<div class="${(i>2?ap:pay)>v?'hotl':''}" style="left:0;right:auto;width:${w(v)};height:${70+i*21}px"><span>${n}</span><b>${m(v)}</b></div>`).join('');
 $('pbt').textContent=`Tax payroll ${m(pay)}.`+(Math.abs(ap-pay)>.15?` Apron payroll ${m(ap)}.`:'');
 $('key').innerHTML='<span>Players</span>'+(inc.length?'<span class="ki">Added in “Try a move”</span>':'')+(on.some(dead)?'<span class="k0">Waived players</span>':'')+(rest>.15?'<span class="ke">Everything else</span>':'')+(ap-pay>.15?'<span class="kx">Counts only toward the aprons</span>':'');
}
function excView(t){
 $('xc').hidden=past()||!RU;if($('xc').hidden)return;const x=Trade.excs(t.team,today(),RU);
 $('xt').innerHTML='<thead><tr><th>Exception<th class="n">Amount<th class="n">Can add now<th class="hx">Expires<th>Hard cap if used</tr></thead><tbody>'+x.map(e=>{const k=t.hard_cap&&e.cap?Math.min(t.hard_cap,e.cap):t.hard_cap||e.cap,u=Math.min(e.amt,k?L['a'+k]-t.apron_salary:1e9);
  return `<tr><td>${esc(EXN(e))}<td class="n">${m(e.amt,2)}<td class="n ${u<.01?'none':''}">${u<.01?'Nothing':m(u,2)}<td class="hx">${e.exp?day(e.exp):'End of the regular season'}<td>${e.cap==1?'First apron':e.cap==2?'Second apron':'None'}</tr>`}).join('')+(x.length?'':'<tr><td colspan="5">None right now.</tr>')+'</tbody>';
}
function pastTeam(t){
 const ps=hist[S.yr].players.filter(p=>p.team==cur).sort((a,b)=>b.salary-a.salary),rest=t.tax_payroll-ps.reduce((s,p)=>s+p.salary,0),y=Object.keys(LS),nx=y[y.indexOf(S.yr)-1];
 $('ts').textContent=`${S.yr} season. ${m(t.tax_payroll)} tax payroll. ${t.tax_bill?`Tax bill ${m(t.tax_bill)}.`:'No tax bill.'} ${t.hard_cap?`Hard-capped at the ${cap(t).toLowerCase()}.`:'Not hard-capped.'}`;
 $('sheet').innerHTML=`<thead><tr><th>Player<th class="n">${S.yr}<th class="n">% of cap<th style="padding-left:24px">Team in ${nx}</tr></thead><tbody>`+ps.map(p=>`<tr><td>${esc(p.player)}<td class="n">${p.salary.toFixed(1)}<td class="n">${(p.salary/L.cap*100).toFixed(1)}%<td style="padding-left:24px">${!p.next_team?'':p.next_team=='-'?'<span style="color:var(--soft)">Not listed</span>':p.next_team==cur?'Stayed':esc(TN(p.next_team))}</tr>`).join('')+`<tr><td>Everything else<td class="n">${(rest<0?'−':'')+Math.abs(rest).toFixed(1)}<td><td></tr><tr><th>Tax payroll<th class="n">${t.tax_payroll.toFixed(1)}<th class="n">${(t.tax_payroll/L.cap*100).toFixed(1)}%<th></tr></tbody>`;
 $('tnote').textContent='Salaries in millions. Rosters are from late in the season, so players traded or waived earlier may be missing. “Everything else” is the gap between listed players and tax payroll: bought-out players, short contracts and salaries counted differently for tax.'+(S.yr=='2023-24'?' That gap is larger in 2023-24, where player records are less complete.':'');
 gauges(t,0);bar(t,ps,rest,{out:[]},[]);
}
const TEAMNOTE={MIL:`<div class="ntc"><h3>League penalty: Gary Trent Jr.</h3><p>On December 19, 2026, the NBA ruled that the Bucks broke salary cap rules to re-sign Trent. His four-year, $64M deal now ends after this season, but the full amount stays on Milwaukee's books through 2029-30.</p><ul><li>The Bucks can't trade Trent this season, or bring him back later</li><li>They forfeit their 2031 and 2032 first-round picks</li><li>They pay a $15M fine, which isn't in these payroll figures</li><li>General manager Jon Horst is suspended without pay through August 31, 2027</li></ul></div>`};
const PK={own:['Own','k'],swap:['Swap','o'],cond:['Conditional','o'],frozen:['Own, frozen','f'],gone:['Traded away','f'],strip:['Stripped','pen']},STRIP={LAC:'The NBA stripped five Clippers first-rounders, 2029 through 2033, on September 2, 2026, over the Kawhi Leonard salary cap case. The 2029 pick it took is the one they got from Indiana.',MIL:'The NBA stripped the Bucks of their own 2031 and 2032 first-rounders on December 19, 2026, over the Gary Trent Jr. contract.'};
function picksView(){
 $('pk').hidden=past()||!picks.length;if($('pk').hidden)return;
 const col=(l,a)=>`<div class="${a.length?'':'none'}"><span class="lb">${l}</span>${a.length?a.map(x=>`<p>${esc(x)}</p>`).join(''):'None'}</div>`;
 for(const[id,rd]of[['pt',1],['pt2',2]])$(id).innerHTML='<div class="pr ph"><span>Draft</span><span>Own pick</span><span>Incoming from trades</span><span>Outgoing from trades</span></div>'+picks.filter(p=>p.team==cur&&p.round==rd).map(p=>{const[k,c]=PK[p.own]||PK.own;return `<div class="pr"><b>${+p.year}</b><div><span class="lb">Own pick</span><p><span class="tag ${c}">${k}</span>${esc(p.note)}</p>${p.stripped?`<p><span class="tag pen">Stripped</span>${esc(p.stripped)}</p>`:''}</div>${col('Incoming',p.incoming)}${col('Outgoing',p.outgoing)}</div>`}).join('');
 $('pn').textContent=(STRIP[cur]?STRIP[cur]+' ':'')+'Ranges such as 5-30 or 31-55 are draft positions. In a swap, two or more teams compare picks and one chooses first. A frozen pick can\'t be traded because the team finished a season over the second apron. Long multi-team swaps are shortened here.';
}
const NOTE=$('tnote').textContent;
function team(){
 $('two').classList.toggle('past',past());$('ntc').innerHTML=!past()&&TEAMNOTE[cur]||'';picksView();excView(now.find(x=>x.team==cur));
 if(past()){const t=teams.find(x=>x.team==cur);$('tn').textContent=t.name;$('jump').value=cur;pastTeam(t);return}
 $('tnote').textContent=NOTE;
 const t=teams.find(x=>x.team==cur),ps=players.filter(p=>p.team==cur).sort((a,b)=>b.salary-a.salary),M=mvOf();
 $('tn').textContent=t.name;$('jump').value=cur;
 $('ts').textContent=`${m(t.tax_payroll)} tax payroll. ${t.tax_bill?`Estimated tax bill ${m(t.tax_bill)}.`:'No tax bill.'} ${t.hard_cap?`Hard-capped at the ${cap(t).toLowerCase()}.`:'Not hard-capped.'}`;
 const ys=YS,sum=(y,all)=>ps.reduce((s,p)=>{const c=at(p,y);return s+(c.a&&(all||!['PO','TO','MO','NG','LAST'].includes(c.t))?c.a:0)},0),rest=t.tax_payroll-ps.reduce((s,p)=>s+p.salary,0);
 $('sheet').innerHTML=`<thead><tr><th>Player<th class="n">2026-27<th class="n">% of cap${ys.map(y=>`<th class="c">${y}-${String(y+1).slice(2)}`).join('')}</tr></thead><tbody>`+ps.map(p=>{const o=M.out.includes(p.player);return `<tr class="${o?'out':''}"><td>${p.status=='D'||at(p,2027).t=='LP'?`<span class="nm2" style="padding-left:32px">${pln(p.player)}</span>`:`<span class="nm2"><label><input type="checkbox" data-p="${esc(p.player)}" ${o?'':'checked'} aria-label="Keep ${esc(p.player)} on the roster"></label>${pln(p.player)}</span>`}<td class="n">${p.salary.toFixed(1)}<td class="n">${(p.salary/L.cap*100).toFixed(1)}%${ys.map(y=>cell(p,y)).join('')}</tr>`}).join('')+(Math.abs(rest)<.15?'':`<tr><td style="padding-left:32px">Everything else<td class="n">${(rest<0?'−':'')+Math.abs(rest).toFixed(1)}<td colspan="6"></tr>`)+`<tr><th>Tax payroll<th class="n">${t.tax_payroll.toFixed(1)}<th class="n">${(t.tax_payroll/L.cap*100).toFixed(1)}%<th colspan="5"></tr><tr class="tot"><th colspan="3">Committed${ys.map(y=>`<td class="c">${sum(y,0).toFixed(1)}`).join('')}</tr><tr class="tot"><th colspan="3">With options and non-guaranteed${ys.map(y=>`<td class="c">${sum(y,1).toFixed(1)}`).join('')}</tr></tbody>`;
 calc();
}
function gauges(t,d){$('ga').innerHTML=['tax','a1','a2'].map(k=>{const r=room(t,k)-d;return `<div class="g"><b class="${r<0?'over':''}">${m(Math.abs(r))}</b>${r<0?'over':'under'} the ${k=='tax'?'luxury tax':LN[k].toLowerCase()}</div>`}).join('')}
function calc(){
 const t=teams.find(x=>x.team==cur),M=mvOf(),find=n=>players.find(p=>p.team+p.player==n);
 const o=players.filter(p=>p.team==cur&&M.out.includes(p.player)).reduce((s,p)=>s+p.salary,0),inc=M.inc.map(find).filter(Boolean),i=inc.reduce((s,p)=>s+p.salary,0),d=i-o;
 gauges(t,d);{const ps=players.filter(p=>p.team==cur).sort((a,b)=>b.salary-a.salary);bar(t,ps,t.tax_payroll-ps.reduce((s,p)=>s+p.salary,0),M,inc)}
 $('inc').innerHTML=inc.map(p=>`<li><span>${esc(p.player)}, ${p.team} ${m(p.salary)}</span><button data-r="${esc(p.team+p.player)}" aria-label="Remove ${esc(p.player)}">Remove</button></li>`).join('');
 const hc=t.hard_cap?room(t,'a'+t.hard_cap)-d:1;
 $('mv').innerHTML=!M.out.length&&!inc.length?'No changes yet.':`Out ${m(o)}, in ${m(i)}. Payroll ${d<0?'falls':'rises'} by ${m(Math.abs(d))}.`+(hc<0?` <span class="hot">Not allowed: this breaks the team's hard cap by ${m(-hc)}.</span>`:'');
 $('reset').disabled=!M.out.length&&!inc.length;
}
function hits(){const q=plain($('add').value.trim());$('hits').innerHTML=q.length<2?'':players.filter(p=>p.team!=cur&&p.status!='D'&&at(p,2027).t!='LP'&&!mvOf().inc.includes(p.team+p.player)&&plain(p.player).includes(q)).slice(0,6).map(p=>`<button data-a="${esc(p.team+p.player)}">${esc(p.player)}, ${p.team} ${m(p.salary)}</button>`).join('')||'<p>No player found. Check the spelling or try a last name.</p>'}
