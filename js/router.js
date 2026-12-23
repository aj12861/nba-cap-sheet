// Shows the right page for the address.
function route(top){
 const h=location.hash.slice(1),t=/^team-(\w{3})$/.exec(h),ok=t&&now.some(x=>x.team==t[1].toUpperCase());
 const pm=/^player-([a-z0-9-]+)$/.exec(h),pl1=pm&&bySlug[pm[1]];const tm=/^trade(?:-(\w{3}))?$/.exec(h);const v=ok?'team':pl1?'player':tm?'trade':['players','draft'].includes(h)?h:h=='cba'||h=='rules'?'rules':h=='freeagents'?'fa':h=='transactions'?'tx':h=='league'?'league':'home';
 for(const x of['home','league','team','players','draft','rules','trade','fa','tx','player'])$('v-'+x).hidden=x!=v;
 document.querySelectorAll('nav a').forEach(a=>a.hash=='#'+({rules:'cba',fa:'freeagents',tx:'transactions',player:'players'}[v]||v)?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));
 if($('gsd').open)$('gsd').close();if(v=='player')playerPage(pl1);if(v=='draft')draftView();if(v=='trade')tradeOpen(tm[1]?.toUpperCase());
 if(ok){cur=t[1].toUpperCase();$('tolink').hash='trade-'+t[1].toLowerCase();$('add').value='';$('hits').innerHTML='';team()}else $('jump').value='';
 if(top)scrollTo(0,0);if(go2){go2.scrollIntoView();go2=null}
}
