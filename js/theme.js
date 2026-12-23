// Light and dark mode. The icon shows the mode you're in: sun for light, moon for dark. Follows the visitor's device until they press the button, then remembers their choice in this browser.
{
const root=document.documentElement,device=matchMedia('(prefers-color-scheme: dark)');
const dark=()=>root.dataset.theme?root.dataset.theme=='dark':device.matches;
const show=()=>{const d=dark();for(const[id,on]of[['sun',!d],['todark',!d],['moon',d],['tolight',d]])document.getElementById(id).toggleAttribute('hidden',!on)};
document.getElementById('theme').onclick=()=>{const t=dark()?'light':'dark';root.dataset.theme=t;try{localStorage.setItem('theme',t)}catch(e){}show()};
device.addEventListener('change',show);show();
}
