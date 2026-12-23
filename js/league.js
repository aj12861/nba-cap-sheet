// League page.
function league(){
 const k=S.metric;
 document.querySelectorAll('#metric button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.m==k));$('sort').value=S.sort;
 const lines=c=>Object.keys(L).map(x=>`<i class="${x==k?'on':''}" style="left:${pc(L[x])}%"></i>`).join('')+(c||'');
 $('hd').innerHTML=`<span class="nm">Team</span><span class="tr" style="height:46px">${Object.keys(L).map(x=>`<span class="${x==k?'on':''}" style="left:${pc(L[x])}%">${LN[x].replace(' ','<br>')}</span>`).join('')}</span><span class="n">${k=='tax'?'Tax':'Apron'} payroll</span><span class="n">Room to line</span><span class="n x">Tax bill</span><span class="n x">Hard cap</span>`;
 const f={pay:(a,b)=>pay(b,k)-pay(a,k),room:(a,b)=>room(a,k)-room(b,k),bill:(a,b)=>b.tax_bill-a.tax_bill,name:(a,b)=>a.name<b.name?-1:1}[S.sort];
 $('board').innerHTML=[...teams].sort(f).map(t=>{const p=pay(t,k),r=room(t,k),o=r<0?'over':'',a=pc(p),b=pc(L[k]);
  return `<a class="row${r<0?' ov':''}" href="#team-${t.team.toLowerCase()}"><span class="nm">${esc(t.name)}</span><span class="tr">${lines(`<u class="${o}" style="left:${Math.min(a,b)}%;width:${Math.abs(a-b)}%"></u><s class="${o}" style="left:${a}%"></s>`)}</span><span class="n">${p.toFixed(1)}</span><span class="n ${r<0?'over':''}">${(r<0?'−':'')+Math.abs(r).toFixed(1)}</span><span class="n x">${t.tax_bill?t.tax_bill.toFixed(1):'None'}</span><span class="n x">${cap(t)}</span></a>`}).join('');
}
function head(){
 const c=k=>teams.filter(t=>room(t,k)<0).length,a=c('a1'),b=c('a2'),o=[...teams].sort((x,y)=>room(x,'a2')-room(y,'a2'))[0],tx=teams.reduce((s,t)=>s+t.tax_bill,0);
 $('lh').textContent=`${W[a]||a} teams ${past()?(S.yr=='2025-26'?'were':'finished '+S.yr):'are'} over the first apron${past()&&S.yr=='2025-26'?' in 2025-26':''}, and ${b?(W[b]||b).toLowerCase()+(past()?(b>1?' were':' was'):b>1?' are':' is'):'none is'} over the second`;
 $('nt').textContent=`Millions of dollars, ${S.yr}. The scale starts at $${LO}M, so read a team's position, not its length. ${past()?(S.yr=='2025-26'?'Figures are as of March 6, 2026.':'Figures are from the end of the regular season.'):'Tax bills are estimates.'}`;
 if(past()){const h=[...teams].sort((x,y)=>y.tax_bill-x.tax_bill)[0];$('ls').textContent=`${c('tax')} teams ${S.yr=='2025-26'?'were on course to owe':'owed'} about ${m(tx,0)} in luxury tax. The ${h.name} had the biggest bill, at ${m(h.tax_bill)}.`;return}
 $('ls').textContent=`${c('tax')} teams are on course to pay about ${m(tx,0)} in luxury tax. The ${o.name} are closest to the second apron, with about $${(Math.round(room(o,'a2')*1000)*1000).toLocaleString('en-US')} to spare.`;
}
