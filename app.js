{const $=i=>document.getElementById(i),$$=(s,r=document)=>[...r.querySelectorAll(s)],wa=t=>'https://wa.me/2347064688314?text='+encodeURIComponent(t),v=i=>$(i).value.trim();
const views=$$('[data-view]'),drop=$('drop'),nav=$('nav'),menu=$('menu'),base=document.title;
let menuScrollY=0;const unlockPage=()=>{if(document.body.classList.contains('menu-open')){document.body.classList.remove('menu-open');document.body.style.position='';document.body.style.top='';document.body.style.width='';scrollTo(0,menuScrollY)}};const shut=()=>{drop.classList.remove('open');$('dropb').setAttribute('aria-expanded',false);nav.classList.remove('show');menu.setAttribute('aria-expanded',false);menu.textContent='Menu';unlockPage()};
const go=first=>{let h=location.hash.slice(1)||'home',a=views.find(x=>x.dataset.view===h),t=null;if(!a){t=$(h);a=t?.closest('[data-view]')||views[0]}
views.forEach(x=>x.hidden=x!==a);const n=a.dataset.view;document.title=n==='home'?base:a.dataset.title+' | Habsan';
$$('header nav a,aside a').forEach(l=>l.getAttribute('href')==='#'+n?l.setAttribute('aria-current','page'):l.removeAttribute('aria-current'));shut();
if(t&&t!==a)t.scrollIntoView();else if(!first)scrollTo(0,0)};
addEventListener('hashchange',()=>go());go(true);
document.addEventListener('click',e=>{const l=e.target.closest('a[href^="#"]');if(l&&l.getAttribute('href')===(location.hash||'#home')){e.preventDefault();go()}if(!e.target.closest('header'))shut()});
document.addEventListener('keydown',e=>{if(e.key==='Escape')shut()});
$('dropb').onclick=()=>$('dropb').setAttribute('aria-expanded',drop.classList.toggle('open'));
menu.onclick=()=>{const o=!nav.classList.contains('show');if(o){menuScrollY=window.scrollY;document.body.classList.add('menu-open');document.body.style.position='fixed';document.body.style.top=`-${menuScrollY}px`;document.body.style.width='100%';nav.classList.add('show')}else{nav.classList.remove('show');unlockPage()}menu.setAttribute('aria-expanded',o);menu.textContent=o?'Close':'Menu'};
// quick quote
let mode='Sea freight';$$('.modes button').forEach(b=>b.onclick=()=>{mode=b.dataset.m;$$('.modes button').forEach(x=>x.setAttribute('aria-pressed',x===b))});
$('quick').addEventListener('submit',e=>{e.preventDefault();$('qsv').value=mode;$('qfrom').value=v('hfrom');$('qto').value=v('hto');location.hash='quote';quote();setTimeout(()=>$('qname').focus({preventScroll:true}),60)});
// tracking
const track=()=>{$('refgo').href=wa(v('ref')?`Hello Habsan, please can I have an update on shipment ${v('ref')}?`:'Hello Habsan, please can I have an update on my shipment?')};$('ref').addEventListener('input',track);$('ref').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();$('refgo').click()}});
// checklist
let cur='im';const list=()=>{const a=$$('input',$(cur)),y=a.filter(x=>x.checked),n=a.filter(x=>!x.checked),f=l=>l.map(x=>'- '+x.value).join('\n');$('cnt').textContent=`${y.length} of ${a.length} ready`;$('ckgo').href=wa(`Hello Habsan, I am ${cur==='im'?'importing':'exporting'} goods.\n\nDocuments I have:\n${f(y)||'- None yet'}\n\nNot yet:\n${f(n)||'- Nothing'}\n\nPlease advise me on the next step.`)};
const show=t=>{cur=t;for(const k of['im','ex']){$(k).hidden=k!==t;$('t'+k).setAttribute('aria-selected',k===t)}list()};$('tim').onclick=()=>show('im');$('tex').onclick=()=>show('ex');$('im').addEventListener('change',list);$('ex').addEventListener('change',list);list();
// calculator
const nf=(x,d=0)=>x.toLocaleString('en-GB',{maximumFractionDigits:d});
const calc=()=>{const n=i=>Math.max(0,parseFloat($(i).value)||0),q=n('cq'),cbm=n('cl')*n('cw')*n('ch')*q/1e6,kg=n('ck')*q,vol=cbm*1e6/6000;$('o1').textContent=nf(cbm,2)+' m³';$('o2').textContent=nf(kg,1)+' kg';$('o3').textContent=nf(Math.max(kg,vol),1)+' kg';
let r;if(!cbm)r='Enter your package sizes';else if(cbm<=28&&kg<=28000)r=cbm<13&&kg<13000?'Part of a shared container, or one 20 ft':'One 20 ft container';else if(cbm<=57&&kg<=26500)r='One 40 ft container';else if(cbm<=65&&kg<=26500)r='One 40 ft high cube container';else r=Math.max(Math.ceil(cbm/65),Math.ceil(kg/26500))+' × 40 ft high cube containers';$('o4').textContent=r;
$('cgo').href=wa(`Hello Habsan, I would like a quote for this cargo.\n\nPackages: ${nf(q)}\nSize each: ${v('cl')} x ${v('cw')} x ${v('ch')} cm\nWeight each: ${v('ck')} kg\nTotal volume: ${nf(cbm,2)} m³\nTotal weight: ${nf(kg,1)} kg`)};$('cform').addEventListener('input',calc);$('cform').addEventListener('submit',e=>e.preventDefault());calc();
// quote form
const need={qname:'your name',qfrom:'where it is coming from',qto:'where it is going',qwhat:'what you are shipping'};
function quote(){$('qgo').href=wa(`Hello Habsan, I would like a quote.\n\nName: ${v('qname')}${v('qco')?'\nCompany: '+v('qco'):''}\nType: ${v('qdir')}\nService: ${v('qsv')}\nFrom: ${v('qfrom')}\nTo: ${v('qto')}\nGoods: ${v('qwhat')}${v('qwhen')?'\nReady: '+v('qwhen'):''}`);for(const i in need)if(v(i))$(i).removeAttribute('aria-invalid');if(Object.keys(need).every(v))$('err').textContent=''}
$('f').addEventListener('input',quote);$('f').addEventListener('submit',e=>{e.preventDefault();$('qgo').click()});
$('qgo').addEventListener('click',e=>{quote();const m=Object.keys(need).filter(i=>!v(i));if(m.length){e.preventDefault();m.forEach(i=>$(i).setAttribute('aria-invalid',true));$('err').textContent='Please add '+m.map(i=>need[i]).join(', ')+'.';$(m[0]).focus()}});
$$('[data-sv]').forEach(a=>a.addEventListener('click',()=>{$('qsv').value=a.dataset.sv;quote()}))}
