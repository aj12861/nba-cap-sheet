// Draft page: standings, lottery, odds and prospects.
function draftView(){if(!F)return;if(!PJ)stReset()}
// Standings the reader can rearrange. STD runs best to worst; a record belongs to the spot, so teams trade records as they move.
let BASE=[],REC=[],STD=[],view='c',drag=null,oddsT;
const nick=t=>TN(t).split(' ').slice(t=='POR'?-2:-1).join(' '),confOf=t=>BASE.find(x=>x.team==t).conf,edited=()=>STD.some((t,i)=>t!=BASE[i].team);
const cells=()=>view=='l'?STD:[...STD.filter(t=>confOf(t)=='E'),...STD.filter(t=>confOf(t)=='W')];
function stLoad(st){const p=t=>t.wins/(t.wins+t.losses);BASE=[...st].sort((a,b)=>p(b)-p(a)||a.losses-b.losses||(a.conf<b.conf?-1:a.conf>b.conf?1:a.seed-b.seed));REC=BASE.map(t=>[t.wins,t.losses]);STD=BASE.map(t=>t.team);stField()}
function stField(){const n={E:0,W:0};F=Lottery.field(STD.map((team,i)=>{const conf=confOf(team);return{team,conf,seed:++n[conf],wins:REC[i][0],losses:REC[i][1]}}).reverse())}
function stMove(t,row){
 if(view=='l'){const o=STD.filter(x=>x!=t);o.splice(row,0,t);STD=o;return}
 const c=confOf(t),l=STD.filter(x=>x!=t&&confOf(x)==c);l.splice(row%15,0,t);STD=STD.map(x=>confOf(x)==c?l.shift():x);
}
function stDraw(){
 stField();const P=Lottery.projected(F),c=cells(),box=$('std');
 if(!box.firstChild)box.innerHTML=[0,1].map(k=>`<div><h3></h3>${Array(15).fill(`<div class="strw"><button class="stmh"><i></i><span class="vh"></span></button><span class="n"></span><span class="sttn"></span><span class="strc"></span><span class="stsl"></span></div>`).join('')}</div>`).join('');
 box.querySelectorAll('h3').forEach((h,k)=>h.textContent=view=='l'?['1 to 15','16 to 30'][k]:['East','West'][k]);
 box.querySelectorAll('.strw').forEach((e,i)=>{const t=c[i],r=REC[STD.indexOf(t)],k=P.indexOf(t)+1,n=view=='l'?i+1:i%15+1,[h,no,tn,rc,sl]=e.children;
  h.lastChild.textContent=`Move ${nick(t)}, spot ${n}`;no.textContent=n;if(e.dataset.t!=t){tn.innerHTML=`<span class="stlo">${esc(nick(t))}</span><span class="stab">${t}</span>`;e.dataset.t=t}rc.textContent=r.join('-');sl.textContent=k||'';sl.className='stsl'+(k?' y':'');
  e.classList.toggle('stcut',view=='c'&&(n==7||n==11));e.classList.toggle('stdg',drag?.t==t)});
 return P;
}
// Redraw everything that follows from the standings. The slot order is instant; the odds take a moment, so they fill in after.
function stApply(){PJ=stDraw();OD=null;clearTimeout(oddsT);order(PJ,0);oddsT=setTimeout(()=>{stOdds();order(PJ,0)},60)}
function stReset(){STD=BASE.map(t=>t.team);stApply();board()}
function stOdds(){
 if(OD)return;clearTimeout(oddsT);OD=Lottery.odds(F);GO??=Lottery.general(F);
 const[t,p]=Object.entries(OD.hold).sort((a,b)=>b[1]-a[1])[0],src=PJ.filter(x=>Lottery.owners(PJ.concat(F.rest)).some(o=>o.pick<17&&o.from==x&&o.to==t));
 $('dh').textContent=`The ${TN(t)} have the best shot at the No. 1 pick, at about ${Math.round(p)}%`;
 $('ds').textContent=`${src.length?`Their chances come from ${src.map(x=>x==t?'their own pick':`the ${TN(x)}' pick`).join(' and ')}. `:''}This is the first year of the NBA's 3-2-1 lottery, which draws all 16 picks and gives the three worst teams fewer balls than the seven above them.`;
}
function stEnd(ok){
 if(!drag)return;const d=drag;drag=null;clearInterval(d.iv);document.body.classList.remove('dging');$('gh').hidden=true;
 for(const[k,f]of d.ev)removeEventListener(k,f);if(!ok)STD=d.from;
 if(ok&&d.from.some((t,i)=>t!=STD[i]))stApply();else stDraw();
}
$('std').onpointerdown=e=>{
 const row=e.target.closest('.strw');if(!row||drag||e.button||(e.pointerType=='touch'&&!e.target.closest('.stmh')))return;
 const t=row.dataset.t,g=$('gh');let x=e.clientX,y=e.clientY;
 const at=()=>{g.style.transform=`translate(${x+14}px,${y-18}px)`;
  const c=confOf(t),rows=[...$('std').querySelectorAll('.strw')];let best=-1,bd=1e9;
  rows.forEach((q,i)=>{if(view=='c'&&(i<15?'E':'W')!=c)return;const b=q.getBoundingClientRect(),dx=Math.max(b.left-x,0,x-b.right),v=dx*3+Math.abs(b.top+b.height/2-y);if(v<bd)bd=v,best=i});
  if(cells()[best]!=t){stMove(t,best);stDraw()}};
 const mv=v=>{if(v.pointerId!=e.pointerId)return;x=v.clientX;y=v.clientY;at()},up=v=>{if(v.pointerId==e.pointerId)stEnd(1)},no=v=>{if(v.type!='keydown'||v.key=='Escape')stEnd(0)};
 drag={t,from:[...STD],ev:[['pointermove',mv],['pointerup',up],['pointercancel',no],['keydown',no]],iv:setInterval(()=>{const d=y>innerHeight-50?9:y<110?-9:0;if(d&&e.pointerType=='touch'){scrollBy(0,d);at()}},16)};
 for(const[k,f]of drag.ev)addEventListener(k,f);
 g.textContent=nick(t);g.hidden=false;g.style.transform=`translate(${x+14}px,${y-18}px)`;document.body.classList.add('dging');stDraw();
};
$('std').onkeydown=e=>{const row=e.target.closest('.strw'),d={ArrowUp:-1,ArrowDown:1}[e.key];if(!row||!d||drag)return;e.preventDefault();
 const rows=[...$('std').querySelectorAll('.strw')],i=rows.indexOf(row),j=i+d;if(j<0||j>29||(view=='c'&&(i<15)!=(j<15)))return;stMove(row.dataset.t,j);stApply();rows[j].querySelector('.stmh').focus()};
$('stm').onclick=e=>{const v=e.target.dataset.v;if(!v)return;view=v;for(const b of $('stm').children)b.setAttribute('aria-pressed',b.dataset.v==v);stDraw()};
function order(o,sim){
 clearInterval(timer);const all=Lottery.owners(o.concat(F.rest)),info=Object.fromEntries(F.lot.map(t=>[t.team,t]));
 if(GO)grid(sim?0:null);$('lot').innerHTML='<div class="dr dh"><span>Pick</span><span>Team</span><span class="n bl">Balls</span><span class="n">No. 1 odds</span><span class="n">Top 5 odds</span><span class="n mv">Move</span></div><div>'+all.slice(0,16).map(x=>{const i=info[x.from],q=OD?.teams[x.from],d=PJ.indexOf(x.from)+1-x.pick;return `<div class="dr ${sim?'wait':''}"><b>${x.pick}</b><span class="who">${lk(x.to)}${via(x)}</span><span class="n bl">${i.balls}</span><span class="n">${q?q.one.toFixed(1)+'%':'…'}</span><span class="n">${q?q.five.toFixed(1)+'%':'…'}</span><span class="n mv ${d>0?'up':''}">${!sim||!d?'':d>0?'Up '+d:'Down '+-d}</span></div>`}).join('')+'</div>';
 const ul=(h,a)=>`<div><h3>${h}</h3><ol>${a.map(x=>`<li><b>${x.pick}</b><span>${lk(x.to)}${via(x)}</span></li>`).join('')}</ol></div>`;
 const tail=()=>{$('rest').innerHTML=ul('Rest of round one',all.slice(16,30))+ul('Round two, 31 to 45',all.slice(30,45))+ul('Round two, 46 to 60',all.slice(45));$('dn').textContent='Picks 17 to 30 go in reverse order of record. In round two, the 16 lottery teams go in the opposite order of the lottery result, then the rest by record. Traded picks and swaps are applied each time you run it.'};
 const say=()=>{const a=all[0];$('dm').textContent=`The ${TN(a.to)} win No. 1${a.from==a.to?'':` with the ${TN(a.from)}' pick`}.`;$('lot').querySelector('.dr:not(.dh)').classList.add('win')};
 $('unrun').disabled=!sim&&!edited();
 if(!sim){tail();$('dm').textContent=edited()?'Showing the projected order for your standings.':'Showing the projected order.';return}
 const fill=()=>grid(o);
 const rows=[...$('lot').querySelectorAll('.wait')].reverse(),done=()=>{rows.forEach(e=>e.classList.remove('wait'));tail();say();fill()};
 if(matchMedia('(prefers-reduced-motion:reduce)').matches)return done();
 $('dm').textContent='Drawing…';let k=0;timer=setInterval(()=>{rows[k++].classList.remove('wait');if(k==16){clearInterval(timer);done()}},140);
}
// Lottery slots down the side, picks across. After a run, each slot shows its team and the pick it landed on.
function grid(o){
 const info=Object.fromEntries(F.lot.map(t=>[t.team,t]));
 $('op').textContent=o?'Teams are filled in from the lottery you just ran, and the odds now include the limits on Washington and Utah. The highlighted square is the pick each slot landed on.':'Each row is a lottery slot, from the most balls to the fewest. Numbers are percentages. These are general odds, with no limits on individual teams. Run the lottery to fill in the teams and see where each slot lands.';
 $('ot').innerHTML=`<thead><tr><th>Lottery slot${PJ.map((_,k)=>`<th><b>${k+1}</b><small>${o?o[k]:''}</small>`).join('')}</tr></thead><tbody>`+PJ.map((t,i)=>{const u=GO[i],n=o?info[t].balls:u.balls,p=o?OD.teams[t].pick:u.pick;return `<tr><th scope="row">${o?`${i+1}. ${lk(t)}`:`<span>Slot ${i+1}</span>`}<small>${o?'':`<span>${u.group}</span>, `}<span>${n==1?'1 ball':n+' balls'}</span></small></th>${p.map((v,k)=>`<td class="${o&&o[k]==t?'hit':v<.05?'z':''}" style="--v:${Math.min(60,v*2.2).toFixed(0)}">${v<.005?'0':v<.05?'<0.1':v.toFixed(1)}`).join('')}</tr>`}).join('')+'</tbody>';
}
function board(){const q=plain($('pq').value.trim()),o=$('pp').value,r=prospects.filter(p=>(!o||p.pos.split('/').includes(o))&&(!q||plain(p.player+' '+p.school).includes(q)));
 $('pc').textContent=r.length==1?'1 player':`${r.length} players`;
 $('pt3').innerHTML=r.map(p=>`<tr><td class="n">${+p.rank}<td style="padding-left:14px">${esc(p.player)}<td>${esc(p.pos)}<td>${esc(p.school)}<td class="hx">${esc(p.height)}<td class="n">${p.best==p.worst?+p.best:`${+p.best}-${+p.worst}`}<td class="n hx">${+p.boards} of 7</tr>`).join('')||'<tr><td colspan="7">No players match. Clear the search or pick another position.</tr>'}
