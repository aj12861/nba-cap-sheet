// Translations. Each file in lang/ maps the English on the page to one language. {0}, {1}... stand for a
// team, player, number or date, or for a phrase that has its own line.
const Lang=(()=>{
 const V=document.currentScript.src.split('?')[1]||''; // the version the publish step added to this file's link
 const CODES=['en','es','fr','it','pt','de','sr'],NUM={no:0,none:0,one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,eleven:11,twelve:12,thirteen:13,fourteen:14,fifteen:15};
 let exact=new Map,pats=[],on=false,memo=new Map,want='en';
 // Reads one language file. Exact phrases go in a table; phrases with {0} become patterns, longest first.
 function read(rows){exact=new Map;pats=[];
  for(const[en,tx]of Object.entries(rows)){if(!/\{\d\}/.test(en)){exact.set(en,tx);continue}
   const ids=[];const src=en.replace(/[.*+?^$()|[\]\\]/g,'\\$&').replace(/\{(\d)\}/g,(m,d)=>{ids.push(+d);return '(.+?)'});
   pats.push({en,tx,ids,re:new RegExp('^'+src+'$'),len:en.replace(/\{\d\}/g,'').length})}
  pats.sort((a,b)=>b.len-a.len)}
 const generic=new Set(['{0} and {1}','{0} or {1}']);
 // Returns the translation, or null when nothing in the table fits.
 function tr(t,depth){
  if(!/[A-Za-z]/.test(t))return t;
  const e=exact.get(t);if(e)return e;
  if(depth&&NUM[t.toLowerCase()]!==undefined)return String(NUM[t.toLowerCase()]);
  if(!depth){const s=t.split(/(?<=[.!?”)])\s+(?=[A-Z0-9“$+])(?<!No\.\s)/);if(s.length>1){const o=s.map(x=>tr(x,0));if(o.every(x=>x!==null))return o.join(' ');
    for(let i=1;i<s.length;i++){const a=tr(s.slice(0,i).join(' '),0),b=tr(s.slice(i).join(' '),0);if(a!==null&&b!==null)return a+' '+b}}}
  for(const p of pats){if(!depth&&generic.has(p.en))continue;const m=p.re.exec(t);if(!m)continue;
   const v={};p.ids.forEach((d,i)=>{const x=m[i+1];v[d]=tr(x,depth+1)??list(x,depth)});return p.tx.replace(/\{(\d)\}/g,(q,d)=>v[d])}
  return null;
 }
 const list=(x,d)=>x.includes(', ')?x.split(', ').map(y=>tr(y,d+1)??y).join(', '):x;
 function text(s){if(!on)return s;const k=s.replace(/\s+/g,' ').trim();if(!k)return s;if(!memo.has(k))memo.set(k,tr(k,0));const v=memo.get(k);return v===null?s:s.match(/^\s*/)[0]+v+s.match(/\s*$/)[0]}
 const orig=new WeakMap,attrs=new WeakMap,A=['placeholder','aria-label'];
 function node(n){if(/^(SCRIPT|STYLE)$/.test(n.parentNode?.nodeName))return;let o=orig.get(n);if(o===undefined)orig.set(n,o=n.nodeValue);const v=text(o);if(n.nodeValue!==v)n.nodeValue=v}
 function el(e){let o=attrs.get(e);for(const a of A){if(!e.hasAttribute(a))continue;if(!o)attrs.set(e,o={});o[a]??=e.getAttribute(a);e.setAttribute(a,text(o[a]))}}
 function walk(root){if(root.nodeType==3)return node(root);if(root.nodeType!=1)return;el(root);const w=document.createTreeWalker(root,5);while(w.nextNode())w.currentNode.nodeType==3?node(w.currentNode):el(w.currentNode)}
 // Turns source names inside class="src" into links. It runs after each translation, so every language gets them.
 const LINKS=[['Basketball Reference','https://www.basketball-reference.com/'],['Sports Business Classroom','https://sportsbusinessclassroom.com/'],['NBA Economics','https://github.com/jtran226/nba_economics'],['SportsDataverse','https://www.sportsdataverse.org/'],['Hoops Rumors','https://www.hoopsrumors.com/'],['RealGM','https://basketball.realgm.com/'],['Spotrac','https://www.spotrac.com/nba/'],['JJNBA','https://jjnba.com/'],['ESPN','https://www.espn.com/nba/']];
 function sources(){document.querySelectorAll('.src').forEach(e=>{e.innerHTML=(e.dataset.src??=e.innerHTML);if(on)walk(e);
  for(const[n,u]of LINKS){if([...e.querySelectorAll('a')].some(a=>a.textContent==n))continue;const w=document.createTreeWalker(e,4);let t;while((t=w.nextNode())&&(!t.nodeValue.includes(n)||t.parentNode.closest('a')));
   if(t){const r=t.splitText(t.nodeValue.indexOf(n)),a=document.createElement('a');r.splitText(n.length);a.href=u;r.replaceWith(a);a.append(n)}}})}
 async function set(l){if(!CODES.includes(l))l='en';want=l;
  if(l=='en')on=false;else{let rows;try{const r=await fetch(`lang/${l}.json${V&&'?'+V}`);if(!r.ok)throw 0;rows=await r.json()}catch(e){return}if(want!=l)return;read(rows);on=true}
  memo=new Map;document.documentElement.lang=l=='sr'?'sr-Latn':l;walk(document.body);sources();document.title=text('AJ NBA Cap Sheet')}
 function start(l){new MutationObserver(m=>{if(on)for(const x of m)x.addedNodes.forEach(n=>x.target.closest?.('.src')||walk(n))}).observe(document.body,{childList:true,subtree:true});set(l)}
 return{set,start,codes:CODES};
})();
// Language menu. The choice is remembered in the visitor's browser.
{
let l='en';try{l=localStorage.getItem('lang')||'en'}catch(e){}if(!Lang.codes.includes(l))l='en';
const s=document.getElementById('lang');Lang.start(l);s.value=l;
s.onchange=()=>{Lang.set(s.value);try{localStorage.setItem('lang',s.value)}catch(e){}};
}
