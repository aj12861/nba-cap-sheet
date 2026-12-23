// Players page list.
function list(){const q=plain($('q').value.trim()),y=$('yr').value,r=players.filter(p=>(!y||p.status!='D'&&dec(p).y==y&&dec(p).k!='S')&&(!q||plain(p.player+' '+p.team+' '+TN(p.team)).includes(q))).sort((a,b)=>b.salary-a.salary);
 $('ct').textContent=`${r.length} contracts, $${Math.round(r.reduce((s,p)=>s+p.salary,0)).toLocaleString('en-US')}M`;
 $('pl').innerHTML=r.map(p=>`<tr><td><b>${pln(p.player)}</b><td><a href="#team-${p.team.toLowerCase()}">${p.team}</a><td class="n">${p.salary.toFixed(1)}${YS.map(y=>cell(p,y)).join('')}<td class="n"><b>${YS.reduce((t,y)=>t+(at(p,y).a||0),p.salary).toFixed(1)}</b></tr>`).join('')||'<tr><td colspan="9">No contracts match. Clear the search or pick another summer.</tr>'}
