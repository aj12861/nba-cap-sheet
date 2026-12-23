// Site search, on the home page and behind the search button in the top bar. Headings are read from the page, so they match in whichever language is showing.
let go2=null,gi=-1,gres=[];
const PG=[['players','salary contract list'],['draft','lottery standings odds mock prospects big board'],['cba','rules reglas règles regole regras regeln pravila collective bargaining agreement cap luxury tax apron exceptions mid-level'],['trade','trade machine checker'],['freeagents','free agency cap space bird rights'],['transactions','signings waivers extensions moves log two-way']];
// Other names people type for a school.
const SCH={BYU:'Brigham Young',UConn:'Connecticut',USC:'Southern California Southern Cal',LSU:'Louisiana State',UCLA:'California Los Angeles',UNLV:'Nevada Las Vegas',TCU:'Texas Christian',VCU:'Virginia Commonwealth',UCF:'Central Florida',SMU:'Southern Methodist','NC State':'North Carolina State','North Carolina':'UNC','St. John\'s':'Saint Johns','Saint Joseph\'s':'St Josephs','Saint Mary\'s':'St Marys','Saint Louis':'St Louis',Pittsburgh:'Pitt',Mississippi:'Ole Miss','UC Santa Barbara':'UCSB California Santa Barbara','SE Melbourne':'South East Melbourne'};
let piP;const loadPI=()=>PI?Promise.resolve(PI):piP??=fetch('data/playerinfo.json').then(r=>{if(!r.ok)throw 0;return r.json()}).then(j=>PI=j).catch(e=>{piP=null;throw e});
function gsFind(){
 const q=plain($('gq').value).replace(/[.'’]/g,'').split(/\s+/).filter(Boolean),R=[];if(!q.length)return R;
 const score=(name,more,base)=>{const n=plain(name).replace(/[.'’]/g,''),h=n+' '+plain(more||'').replace(/[.'’]/g,''),w=h.split(/[\s()-]+/);if(!q.every(x=>h.includes(x)))return null;return base+(n==q.join(' ')?-60:0)+(q.every(x=>n.split(/[\s-]+/).some(y=>y.startsWith(x)))?0:q.every(x=>w.some(y=>y.startsWith(x)))?20:40)};
 const long=q.join('').length>2,sch=(name,f,base)=>{const x=score(name,long&&f?f+' '+(SCH[f]||''):'',base),w=plain(f||'').replace(/[.'’]/g,'').replace(/ \(.*/,'');return x===null||x-base>30?(score(name,'',base)):x-base>=20&&w==q.join(' ')?x-10:x};let many=0;
 const add=(sc,o)=>{if(sc!==null)R.push({sc,...o})};
 for(const t of now)add(score(t.name,t.team,0),{h:'team-'+t.team.toLowerCase(),n:t.name,s:`<span>Team</span>`});
 const nav=Object.fromEntries([...document.querySelectorAll('nav a')].map(a=>[a.hash.slice(1),a.textContent]));
 for(const[h,k]of PG)add(score(nav[h],k,1),{h,n:nav[h],s:'<span>Page</span>'});
 for(const p of Object.values(bySlug)){const f=PI?.p[slug(p.player)]?.d?.[3]||'',b=2-p.salary/100,sc=sch(p.player,f,b),by=sc!==null&&score(p.player,'',b)===null;many+=by;add(sc,{h:'player-'+slug(p.player),n:p.player,s:by?`<span>${esc(f)}</span>, ${esc(TN(p.team))}`:`${esc(TN(p.team))}, ${m(p.salary)}`})}
 for(const[v,h,sel]of[['rules','cba','h2,h3'],['draft','draft','h2,h3'],['trade','trade','h2'],['fa','freeagents','h2,h3']])for(const e of $('v-'+v).querySelectorAll(sel))if(!e.closest('#rest,#std')&&e.textContent){const n=e.firstChild.textContent;add(score(n,e.dataset.k,5),{h,n,s:esc(nav[h]),to:e})}
 for(const p of prospects)add(sch(p.player,p.school,8+p.rank/100),{h:'draft',n:p.player,s:`<span>2027 prospect</span>, ${esc(p.school)}`,pq:p.player});
 const seen=new Set;for(const x of TX)for(const n of x.k=='trade'?Object.values(x.s).flatMap(g=>[...(g.p||[]),...(g.r||[])]):[x.p])if(n&&!bySlug[slug(n)]&&!seen.has(n)){seen.add(n);add(score(n,'',12),{h:'transactions',n,s:esc(nav.transactions),xq:n})}
 return R.sort((a,b)=>a.sc-b.sc||a.n.localeCompare(b.n)).slice(0,many?60:10);
}
function gsShow(){
 const on=$('gq').value.trim();gres=on&&now.length?gsFind():[];gi=gres.length?0:-1;
 $('gr').innerHTML=gres.map((x,i)=>`<a role="option" id="go${i}" tabindex="-1" aria-selected="${!i}" data-i="${i}" href="#${x.h}"><b>${esc(x.n)}</b><small>${x.s}</small></a>`).join('')||'<p>No matches. Try a player, a team, a school or a cap rule.</p>';
 $('gr').hidden=!on;$('gq').setAttribute('aria-expanded',!!on);gsSel();
}
function gsSel(){[...$('gr').querySelectorAll('a')].forEach((a,i)=>{a.setAttribute('aria-selected',i==gi);if(i==gi)a.scrollIntoView({block:'nearest'})});gi<0?$('gq').removeAttribute('aria-activedescendant'):$('gq').setAttribute('aria-activedescendant','go'+gi)}
function gsHide(){$('gr').hidden=true;$('gq').setAttribute('aria-expanded',false)}
function gsPick(x){
 go2=x.to||null;if(x.pq){$('pq').value=x.pq;$('pp').value='';board();go2=$('pq').closest('.pb')}
 if(x.xq){$('xq').value=x.xq;$('xk').value=$('xm').value='';$('xq').dispatchEvent(new Event('input',{bubbles:true}))}
 $('gq').value='';gsHide();if($('gsd').open)$('gsd').close();
}
$('gq').oninput=gsShow;$('gq').onfocus=()=>{if($('gq').value.trim())gsShow();if(!PI)loadPI().then(()=>{if($('gq').value.trim()&&document.activeElement==$('gq'))gsShow()}).catch(()=>{})};
$('gq').onkeydown=e=>{const n=gres.length;if(e.key=='Escape'){gsHide();return}if($('gr').hidden||!n)return;if(e.key=='ArrowDown'||e.key=='ArrowUp'){e.preventDefault();gi=(gi+(e.key=='ArrowDown'?1:n-1))%n;gsSel()}else if(e.key=='Enter'&&gi>=0){e.preventDefault();$('go'+gi).click()}};
$('gr').onmousedown=e=>e.preventDefault();$('gr').onclick=e=>{const a=e.target.closest('a');if(a&&!e.metaKey&&!e.ctrlKey&&!e.shiftKey)gsPick(gres[a.dataset.i])};
$('gq').onblur=()=>setTimeout(()=>{if(!$('gr').contains(document.activeElement))gsHide()},150);
