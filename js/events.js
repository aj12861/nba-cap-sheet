// Buttons and menus. Loaded last, because it starts the site.
$('metric').onclick=e=>{const b=e.target.closest('button');if(b){S.metric=b.dataset.m;league()}};
$('sort').onchange=e=>{S.sort=e.target.value;league()};
document.querySelectorAll('[data-season]').forEach(x=>x.onchange=e=>{season(e.target.value);if(!$('v-team').hidden)team()});
$('jump').onchange=e=>{location.hash=e.target.value?'team-'+e.target.value.toLowerCase():'league'};
$('sheet').onchange=e=>{const n=e.target.dataset.p,M=mvOf();if(!n)return;M.out=e.target.checked?M.out.filter(x=>x!=n):[...M.out,n];e.target.closest('tr').classList.toggle('out',!e.target.checked);calc()};
$('run').onclick=()=>{stEnd(0);stOdds();order(Lottery.draw(F),1);const b=$('lot').getBoundingClientRect();if(b.top>innerHeight*.7||b.bottom<150)$('lot').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'})};$('unrun').onclick=stReset;$('pq').oninput=board;$('pp').onchange=board;
$('add').oninput=hits;$('q').oninput=list;$('yr').onchange=list;
$('hits').onclick=e=>{const b=e.target.closest('[data-a]');if(b){mvOf().inc.push(b.dataset.a);$('add').value='';hits();calc();$('add').focus()}};
$('inc').onclick=e=>{const b=e.target.closest('[data-r]');if(b){const M=mvOf();M.inc=M.inc.filter(x=>x!=b.dataset.r);calc()}};
$('reset').onclick=()=>{S.mv[cur]={out:[],inc:[]};team()};
addEventListener('hashchange',()=>route(1));
start();
