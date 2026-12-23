// Free agency page. Estimates live in data/freeagents.csv; option calls and cap space are worked out here.
const NX={cap:176,a1:223,a2:236.5,mle:16.05,tax:6.47,open:1.45},FS={UFA:'Unrestricted',RFA:'Restricted',PO:'Player option',TO:'Team option',MO:'Mutual option',NG:'Not guaranteed'};
// Does the 2027-28 season happen? Players compare it with the middle of their range, teams with the top.
const keeps=f=>f.status=='PO'?f.option>=(f.low+f.high)/2:f.status=='MO'?f.option>=f.low&&f.option<=f.high:f.option<=f.high;
const call=f=>{if(!f.option)return '';if(f.option>=f.low&&f.option<=f.high&&f.high>f.low)return 'Could go either way';const k=keeps(f);return {PO:['Likely to decline it','Likely to pick it up'],TO:['Likely declined','Likely picked up'],MO:['Likely declined','Likely picked up'],NG:['Likely waived','Likely kept']}[f.status][+k]};
let CS=[];
function faReady(){
 FA.forEach(f=>{f.option=+f.option;f.low=+f.low;f.high=+f.high;f.now=players.find(p=>p.team==f.team&&p.player==f.player&&p.status=='A')?.salary||0});
 const by=Object.fromEntries(FA.map(f=>[f.team+f.player,f]));
 CS=now.map(t=>{const c=[0,0,0],n=[0,0,0];
  for(const p of players){if(p.team!=t.team)continue;const a=at(p,2027);if(!a.a)continue;const f=p.status=='D'||a.t=='LP'?null:by[p.team+p.player],k=f?[0,1,keeps(f)?1:0]:[1,1,1];k.forEach((y,i)=>{if(y){c[i]+=a.a;if(p.status!='D'&&a.t!='LP')n[i]++}})}
  const sp=c.map((v,i)=>NX.cap-v-Math.max(0,12-n[i])*NX.open);return{t,most:sp[0],least:sp[1],mid:sp[2],pay:NX.cap-sp[2]}}).sort((a,b)=>b.mid-a.mid);
 const k=CS.filter(x=>x.mid>=NX.mle),lo=Math.min(...CS.map(x=>x.least))-6,hi=Math.max(...CS.map(x=>x.most))+6,x=v=>((v-lo)/(hi-lo)*100).toFixed(2)+'%',mm=v=>(v<0?'−':'')+'$'+Math.abs(v).toFixed(1)+'M';
 $('csp').textContent=`${k.length} teams project to have more cap space than the $16.1M mid-level exception, led by the ${k[0]?.t.name} at ${mm(k[0]?.mid||0)}. The other ${30-k.length} would mostly work with exceptions.`;
 $('csl').innerHTML='<div class="cs h"><span>Team</span><span>Space under the cap</span><span class="n">Projection</span><span>Best tool</span></div><div>'+CS.map(c=>`<div class="cs"><a href="#team-${c.t.team.toLowerCase()}">${esc(c.t.name)}</a><span class="cl"><u style="left:${x(0)}"></u><i style="left:${x(c.least)};width:${((c.most-c.least)/(hi-lo)*100).toFixed(2)}%" title="${mm(c.least)} to ${mm(c.most)}"></i><s class="${c.mid<0?'neg':''}" style="left:${x(c.mid)}"></s></span><span class="n ${c.mid<0?'':'up'}">${mm(c.mid)}</span><span>${c.mid>=NX.mle?'Cap space':c.pay<=NX.a1?'Mid-level ($16.1M)':c.pay<=NX.a2?'Taxpayer mid-level ($6.5M)':'Minimum deals'}</span></div>`).join('')+'</div>';
 $('fh').textContent=`${FA.length} players could be free agents in 2027`;faList();
}
function faList(){
 const q=plain($('fq').value.trim()),s=$('fs').value,p=$('fp').value,b=$('fb').value,r=FA.filter(f=>(!s||f.status==s)&&(!b||f.rights==b)&&(!p||f.pos==p||f.pos=='G'&&/G/.test(p)||f.pos=='F'&&/F/.test(p))&&(!q||plain(f.player+' '+f.team+' '+TN(f.team)).includes(q))).sort((x,y)=>y.high+y.low-x.high-x.low||y.now-x.now);
 $('fc').textContent=r.length==1?'1 player':`${r.length} players`;
 $('fl').innerHTML=r.map(f=>{const mn=f.high<=2.6,c=call(f);return `<tr><td><b>${pln(f.player)}</b><small><a href="#team-${f.team.toLowerCase()}">${f.team}</a>, ${f.pos}, ${+f.age}</small><td class="n hx">${f.now.toFixed(1)}<td style="padding-left:20px"><span class="tag ${f.option?'o':f.status=='RFA'?'k':'f'}">${FS[f.status]}</span>${f.option?`<small>${m(f.option)}</small><small>${c}</small>`:f.rights=='None'?'<small>Can\'t return to Milwaukee</small>':''}<td><small class="ml">Bird rights</small>${f.rights}<td>${mn?'Minimum':f.low<=2.6?`Minimum to $${f.high}M`:`$${f.low}M to $${f.high}M`}<div class="rg" aria-hidden="true"><i style="left:${f.low/62*100}%;width:${Math.max(0,f.high-f.low)/62*100}%"></i></div></tr>`}).join('')||'<tr><td colspan="5">No players match. Clear the search or change a filter.</tr>';
}
$('fq').oninput=faList;$('fs').onchange=$('fp').onchange=$('fb').onchange=faList;$('fgo').onclick=()=>$('fcs').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'});
