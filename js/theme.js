// Light and dark mode. The icon shows the mode you're in: sun for light, moon for dark. Follows the visitor's device until they press the button, then remembers their choice in this browser.
{
const root=document.documentElement,device=matchMedia('(prefers-color-scheme: dark)');
const dark=()=>root.dataset.theme?root.dataset.theme=='dark':device.matches;
const show=()=>{const d=dark();for(const[id,on]of[['sun',!d],['todark',!d],['moon',d],['tolight',d]])document.getElementById(id).toggleAttribute('hidden',!on);document.querySelector('meta[name=theme-color]').content=d?'#0047ba':'#002e5d'};
document.getElementById('theme').onclick=()=>{const t=dark()?'light':'dark';root.dataset.theme=t;try{localStorage.setItem('theme',t)}catch(e){}show()};
device.addEventListener('change',show);show();
}
// Opened from a phone's home screen, the page can stay loaded for days. Coming back after six hours loads the latest data.
{const start=Date.now();document.addEventListener('visibilitychange',()=>{if(!document.hidden&&Date.now()-start>216e5&&(navigator.standalone||matchMedia('(display-mode: standalone)').matches))location.reload()})}
