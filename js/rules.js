// Rules page: which teams are hard-capped, and frozen picks.
function rules(){
 const li=a=>a.map(t=>lk(t)).join(', '),h=k=>now.filter(t=>t.hard_cap==k).map(t=>t.team);
 for(const[k,l]of[[1,'Capped here now'],[2,'Capped here now'],[0,'Teams that can still go over both aprons']]){const a=h(k);$('hc'+k).innerHTML=a.length?`<strong>${l} (${a.length}):</strong> ${li(a)}`:'None right now.'}
 const z=picks.filter(p=>p.round==1&&p.own=='frozen');$('fz').innerHTML=z.length?`<strong>Frozen now:</strong> ${z.map(p=>`${lk(p.team)} (${+p.year})`).join(', ')}`:'';
}
