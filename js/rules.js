// CBA page (its section is called v-rules): links to each part, which teams are hard-capped, and frozen picks.
{const h=[...document.querySelectorAll('#v-rules .w>h2')];$('toc').innerHTML=h.filter(x=>!x.closest('.srcs')).map((x,i)=>`<button>${esc(x.textContent)}</button>`).join('');
 $('toc').onclick=e=>{const b=e.target.closest('button');if(b)h.filter(x=>!x.closest('.srcs'))[[...$('toc').children].indexOf(b)].scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'})}}
function rules(){
 const li=a=>a.map(t=>lk(t)).join(', '),h=k=>now.filter(t=>t.hard_cap==k).map(t=>t.team);
 for(const[k,l]of[[1,'Capped here now'],[2,'Capped here now'],[0,'Teams that can still go over both aprons']]){const a=h(k);$('hc'+k).innerHTML=a.length?`<strong>${l} (${a.length}):</strong> ${li(a)}`:'None right now.'}
 const z=picks.filter(p=>p.round==1&&p.own=='frozen');$('fz').innerHTML=z.length?`<strong>Frozen now:</strong> ${z.map(p=>`${lk(p.team)} (${+p.year})`).join(', ')}`:'';
}
