// Loads the data files, then draws the page.
async function start(d){
 try{const g=async f=>{const r=await fetch(f);if(!r.ok)throw r.status;return csv(await r.text())};
  let ht,hp;[now,players,ht,hp]=await Promise.all(['teams','players','teams-history','players-history'].map(f=>g(`data/${f}.csv`)));
  picks=await fetch('data/picks.json').then(r=>r.ok?r.json():[]).catch(()=>[]);
  Lottery.moved=await fetch('data/picks-moved.json').then(r=>r.ok?r.json():null).catch(()=>null);
  RU=await fetch('data/trade.json').then(r=>r.ok?r.json():null).catch(()=>null);
  TX=await fetch('data/transactions.json').then(r=>r.ok?r.json():[]).catch(()=>[]);
  FA=await g('data/freeagents.csv').catch(()=>[]);
  let st;[prospects,st]=await Promise.all([g('data/prospects.csv'),g('data/standings.csv')]);stLoad(st.map(t=>({...t,seed:+t.seed,wins:+t.wins,losses:+t.losses})));
  const nm=Object.fromEntries(now.map(t=>[t.team,t.name]));
  for(const y in LS)if(y!=NOW)hist[y]={teams:ht.filter(t=>t.season==y).map(t=>({team:t.team,name:nm[t.team],tax_payroll:+t.tax_payroll,tax_bill:+t.tax_bill,tax_room:LS[y].tax-t.tax_payroll,apron_salary:+t.apron_salary,hard_cap:+t.hard_cap})),players:hp.filter(p=>p.season==y).map(p=>({...p,salary:+p.salary}))};
 }catch(e){$('lh').textContent='Payroll data did not load';$('ls').textContent=$('hs').textContent='Reload the page to try again.';return}
 now.forEach(t=>{for(const k in t)if(k!='team'&&k!='name')t[k]=+t[k]});players.forEach(p=>{p.salary=+p.sal_26_27;if(p.status=='A')bySlug[slug(p.player)]=p});
 if(d?.S)S={...S,...d.S};$('q').value=d?.q||'';$('yr').value=d?.y||'';
 $('jump').insertAdjacentHTML('beforeend',now.map(t=>`<option value="${t.team}">${esc(t.name)}</option>`).join(''));
 document.querySelectorAll('[data-season]').forEach(x=>x.innerHTML=Object.keys(LS).map(y=>`<option>${y}</option>`).join(''));
 season(S.yr);list();rules();faReady();txReady();home();route();
}
