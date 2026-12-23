// Transaction log. Trades list what each team got; everything else is one player per row in data/transactions.json.
const TK={trade:['Trade','k'],ext:['Extension','o'],re:['Re-signing','o'],sign:['Signing','o'],ros:['Signing','o'],two:['Two-way','f'],ten:['10-day','f'],conv:['Two-way','f'],claim:['Claim','f'],waive:['Waiver','f']},TV={ext:p=>`Extended ${p}`,re:p=>`Re-signed ${p}`,sign:p=>`Signed ${p}`,ros:p=>`Signed ${p} for the rest of the season`,two:p=>`Signed ${p} to a two-way deal`,ten:p=>`Signed ${p} to a 10-day deal`,conv:p=>`Converted ${p} to a two-way deal`,waive:p=>`Waived ${p}`},TG={sign:['sign','re','ros','ten'],two:['two','conv'],waive:['waive','claim']},TO={po:'Last year is a player option',to:'Last year is a team option',mo:'Last year is a mutual option',min:'Minimum salary',ng:'Not guaranteed'};
// One line per team and day for waivers, so roster cuts don't bury everything else.
const txMerge=all=>{const out=[];for(const r of all){const l=out[out.length-1];if(r.k=='waive'&&l?.k=='waive'&&l.d==r.d&&l.t==r.t)l.ps.push(r.p);else out.push(r.k=='waive'?{...r,ps:[r.p]}:r)}return out};
const pk=([y,r,w,c])=>`<li><span>${y} ${r==1?'first':'second'}-round pick</span> <small>${esc(w)}</small>${c?` <small>${esc(c)}</small>`:''}</li>`;
const txLine=r=>{const[l,c]=TK[r.k],tag=`<span class="tag ${c}">${l}</span>`;
 if(r.k=='trade')return `<div class="tl">${tag}<div class="td">${Object.entries(r.s).map(([a,g])=>`<div>${lk(a)} <small>get</small><ul>${(g.p||[]).map(p=>`<li>${pln(p)}</li>`).join('')}${(g.k||[]).map(pk).join('')}${(g.r||[]).map(p=>`<li>${esc(p)} <small>Draft rights</small></li>`).join('')}${g.c?`<li><span>Cash</span> <small>${g.c<1?'$'+Math.round(g.c*1000)+'K':'$'+g.c+'M'}</small></li>`:''}</ul></div>`).join('')}</div></div>`;
 const tm=r.y?`${r.y==1?'1 year':r.y+' years'}${r.a?`, $${r.a}M`:''}`:'';
 return `<div class="tl">${tag}<p>${lk(r.t)}<br><span>${r.k=='claim'?`Claimed ${esc(r.p)} off waivers from ${r.f}`:TV[r.k](esc(r.ps?r.ps.join(', '):r.p))}</span>${tm?` <small>${tm}</small>`:''}${r.n?` <small>${TO[r.n]}</small>`:''}</p></div>`};
let xmax=60;
function txReady(){$('xm').insertAdjacentHTML('beforeend',now.map(t=>`<option value="${t.team}">${esc(t.name)}</option>`).join(''));
 if(TX.length)$('xh').textContent=`Every trade, extension, signing and waiver we have since ${day(TX[TX.length-1].d)}, newest first. The latest is from ${day(TX[0].d)}.`;txList()}
function txList(){
 const q=plain($('xq').value.trim()),k=$('xk').value,t=$('xm').value,tn=x=>x+' '+TN(x);
 const hay=r=>r.k=='trade'?Object.entries(r.s).map(([a,g])=>tn(a)+' '+[...(g.p||[]),...(g.r||[])].join(' ')).join(' '):tn(r.t)+' '+r.p;
 const all=TX.filter(r=>(!k||r.k==k||TG[k]?.includes(r.k))&&(!t||(r.k=='trade'?r.s[t]:r.t==t))&&(!q||plain(hay(r)).includes(q)));
 const out=txMerge(all); const show=out.slice(0,xmax),days=[];for(const r of show){const l=days[days.length-1];l&&l[0]==r.d?l[1].push(r):days.push([r.d,[r]])}
 $('xn').textContent=all.length==1?'1 move':`${all.length} moves`;
 $('xl').innerHTML=days.map(([d,a])=>`<div class="dy"><h2>${day(d)}</h2><div>${a.map(txLine).join('')}</div></div>`).join('')||'<p>No moves match. Clear the search or change a filter.</p>';
 $('xx').hidden=out.length<=xmax;
}
$('xq').oninput=$('xk').onchange=$('xm').onchange=()=>{xmax=60;txList()};$('xx').onclick=()=>{xmax+=80;txList()};
