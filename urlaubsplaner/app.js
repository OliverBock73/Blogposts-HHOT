{
const $=i=>document.getElementById(i),K=Kal,esc=s=>String(s??'').replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
const STAT={idee:'Idee',geplant:'Geplant',gebucht:'Gebucht',erlebt:'Erlebt'};
const now=new Date(),today=K.D(now.getFullYear(),now.getMonth()+1,now.getDate());
const mem=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch{return null}};
let year=+mem('fw-year')||(now.getMonth()>=9?now.getFullYear()+1:now.getFullYear());
let month=year===now.getFullYear()?now.getMonth()+1:5;
let db=null,assets=null,user=null,sample=null,uid=null,ready=false;
let places=[],cfg={},seen={},names={},taste={},cards=[],known={},offers=[],openId=null,moodF='',onlyMatch=false,lastVote=null,sugg=[],routeS=null;
const P=id=>places.find(p=>p.id===id);

// ---------- kleine Helfer
let tt;const toast=t=>{$('toast').textContent=t;$('toast').classList.add('on');clearTimeout(tt);tt=setTimeout(()=>$('toast').classList.remove('on'),3800);
 const d=[...document.querySelectorAll('dialog[open]')].pop();(d||document.body).append($('toast'))};
const euro=n=>new Intl.NumberFormat('de-DE',{style:'currency',currency:'EUR',maximumFractionDigits:0}).format(n);
const okId=x=>/^[\w.~:@+-]+$/.test(x);
const pic=(p,cls='')=>{const f=(p.photos||[]).find(okId);return f?`<img class="${cls}" src="/_blob/${f}" alt="${esc(p.title)}" loading="lazy">`:poster(p.scene,p.id+p.title)};
const hearts=p=>Object.entries(p.hearts||{}).filter(([,v])=>v===1).map(([k])=>k);
const mine=p=>uid&&p.hearts?.[uid]===1,both=p=>hearts(p).length>1;
const HEART='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5C5 15.5 2.5 12 2.5 8.4 2.5 5.500 4.700 3.500 7.300 3.500c1.900 0 3.700 1.100 4.700 3 1-1.900 2.800-3 4.700-3 2.600 0 4.800 2 4.800 4.900 0 3.600-2.500 7.100-9.500 12.100Z"/></svg>';
const heartLabel=p=>{const h=hearts(p);return both(p)?'Wir beide':h.length?(h[0]===uid?'Ich':names[h[0]]||'1'):''};
const heartBtn=p=>`<button type="button" class="heart ${both(p)?'both':''}" data-heart="${esc(p.id)}" aria-pressed="${!!mine(p)}" aria-label="${esc(p.title)}: will ich hin">${HEART}${esc(heartLabel(p))}</button>`;
const dates=p=>{const a=K.parse(p.start),b=K.parse(p.end);return a!=null&&b!=null&&b>=a?[a,b]:null};
const monthsText=b=>{b=[...(b||[])].sort((x,y)=>x-y);if(!b.length)return'';if(b.length>9)return'Fast immer gut';const s=m=>K.MON[m-1].slice(0,3),r=[];let i=0;while(i<b.length){let j=i;while(b[j+1]===b[j]+1)j++;r.push(j>i+1?s(b[i])+' bis '+s(b[j]):b.slice(i,j+1).map(s).join(', '));i=j+1}return r.join(', ')};
const sub=p=>{const d=dates(p);return[p.land,d?K.span(...d):monthsText(p.best)].filter(Boolean).join(' · ')};
const card=(p,cls='')=>`<article class="card ${cls}"><button class="open" type="button" data-open="${esc(p.id)}" aria-label="${esc(p.title)} öffnen"></button>${pic(p)}${p.status&&p.status!=='idee'?`<span class="tag ${p.status==='gebucht'?'s':''}">${STAT[p.status]||''}</span>`:''}${heartBtn(p)}<div class="cap2"><b>${esc(p.title)}</b><span>${esc(sub(p))}</span></div></article>`;
const st=()=>K.LAND[cfg.state]?cfg.state:'';

// ---------- Speichern: pro Dokument nacheinander
const q={};
const write=(path,fn)=>{if(!db){toast('Speichern geht gerade nicht. Seid ihr bei Claude angemeldet?');return Promise.resolve(false)}
 const run=async()=>{try{await fn(db.doc(path));return true}catch(e){try{if(e?.code==='unavailable'){await new Promise(r=>setTimeout(r,700+Math.random()*600));await fn(db.doc(path));return true}}catch(x){e=x}
  toast(e?.code==='quota_exceeded'?'Der Speicher ist voll. Löscht ein paar alte Ideen.':e?.code==='invalid_argument'?'Nicht gespeichert. Zum Ändern braucht ihr beide Bearbeiten-Rechte.':'Das wurde nicht gespeichert. Bitte noch mal versuchen.');return false}};
 return q[path]=(q[path]||Promise.resolve()).then(run)};
const patch=(id,o)=>write('places/'+id,d=>d.update(o));
const clean=o=>({title:'',land:'',scene:'meer',moods:[],best:[],nights:null,cost:null,status:'idee',start:'',end:'',note:'',links:[],photos:[],stops:[],acts:[],hearts:{},at:Date.now(),...o});
const create=async(o,id)=>{id=id||'i'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);const h=uid?{[uid]:1}:{};
 const ok=await write('places/'+id,async d=>{if((await d.get()).exists)await d.update({hearts:h});else await d.set(clean({...o,hearts:h}))});return ok?id:null};
const fromZ=z=>({title:z.title,land:z.land,scene:z.scene,moods:z.moods,best:z.best,nights:z.nights,note:z.why,src:'katalog'});
const setNo=(id,v)=>uid&&write('seen/'+uid,async d=>{(await d.get()).exists?await d.update({no:{[id]:v}}):await d.set({no:{[id]:v}})});
const toggleHeart=async id=>{const p=P(id);if(!p||!uid)return toast('Dafür müsst ihr bei Claude angemeldet sein.');const v=mine(p)?0:1,m=v&&hearts(p).length>0;if(await patch(id,{hearts:{[uid]:v}})&&m)showMatch(p)};
const showMatch=p=>{const d=$('match');d.innerHTML=`<div class="pad"><h2 id="mah">Da wollt ihr beide hin</h2><div class="pic">${pic(p)}</div><h3>${esc(p.title)}</h3><div class="acts"><button class="go" type="button" data-plan="${esc(p.id)}">Gleich einplanen</button><button class="line" type="button" data-close>Später</button></div></div>`;d.showModal()};

// ---------- Jahr
const tripsIn=y=>places.filter(p=>{const d=dates(p);return d&&K.parts(d[0]).y<=y&&K.parts(d[1]).y>=y}).sort((a,b)=>dates(a)[0]-dates(b)[0]);
let landW=0;
const drawYear=()=>{
 $('yh').textContent=year;const T=tripsIn(year),s=st(),a0=K.D(year,1,1),a1=K.D(year,12,31),L=a1-a0+1;
 let nights=0,off=0,sum=0;for(const p of T){const[a,b]=dates(p),x=Math.max(a,a0),y=Math.min(b,a1);nights+=y-x;off+=K.leave(x,y,s);if(K.parts(a).y===year)sum+=+p.cost||0}
 const row=(v,t)=>`<div><dt>${esc(t)}</dt><dd>${esc(v)}</dd></div>`;
 let h=row(T.length,T.length===1?'Reise':'Reisen')+row(nights,'Nächte unterwegs');const ps=[cfg.p1,cfg.p2].filter(p=>p&&+p.days>0);
 h+=ps.length?ps.map(p=>row(`${off} von ${+p.days}`,`Urlaubstage ${p.name||''}`)).join(''):row(off,'Urlaubstage verplant');
 h+=row(euro(sum)+(+cfg.budget?` von ${euro(+cfg.budget)}`:''),'Reisebudget');$('ystats').innerHTML=h;
 const W=Math.max(document.documentElement.clientWidth,1260),H=430;
 if(W!==landW){landW=W;$('land').innerHTML=panorama(W,H);$('panoin').style.width=W+'px'}
 // Ballons weichen seitlich aus, das Seil zeigt weiter auf den echten Termin
 const X0=T.map(p=>{const[a,b]=dates(p);return((Math.max(a,a0)+Math.min(b,a1)+1)/2-a0)/L*W}),gap=Math.min(136,(W-152)/Math.max(1,T.length-1)),X=[...X0];
 for(let n=0;n<60;n++){for(let i=1;i<X.length;i++){const o=gap-(X[i]-X[i-1]);if(o>0){X[i-1]-=o/2;X[i]+=o/2}}for(let i=0;i<X.length;i++)X[i]=Math.min(W-76-gap*(X.length-1-i),Math.max(76+gap*i,X[i]))}
 let out=`<svg class="ropes" width="${W}" height="${H}" aria-hidden="true">${X.map((x,i)=>`<path d="M${x} ${150+(i%2)*46}L${X0[i]} ${H}"/>`).join('')}</svg>`;
 T.forEach((p,i)=>{const[a,b]=dates(p),x=X[i],top=14+(i%2)*46;
  out+=`<button type="button" class="bal ${p.status==='gebucht'||p.status==='erlebt'?'fix':''}" data-open="${esc(p.id)}" style="left:${x}px;top:${top}px"><span class="fl" style="animation-delay:-${i*1.3}s"><span class="env">${pic(p)}</span><svg class="bas" viewBox="0 0 30 27" aria-hidden="true"><path d="M2 0 8 13M28 0 22 13M15 0V13" stroke="#5d2c28" stroke-width="1.5"/><path d="M6 13H24L22 26Q15 28 8 26Z" fill="#a8572f"/><path d="M5 12H25V16H5Z" fill="#7c3a22"/></svg><b>${esc(p.title)}<small>${esc(K.span(a,b))}</small></b></span></button>`});
 if(!T.length)out=`<div class="empty0"><h3>${ready?'Noch kein Ballon in der Luft':'Eure Reisen werden geladen'}</h3>${ready?`<p>Jede Reise, die ihr für ${year} plant, steigt hier auf.</p><button type="button" class="go" data-plan="">Erste Reise planen</button>`:''}</div>`;
 $('balloons').innerHTML=out;
 const H0=[...K.holidays(year,s)];
 const focus=document.activeElement?.dataset?.m;
 $('months').innerHTML=K.MON.map((m,i)=>{const a=K.D(year,i+1,1),n=(i<11?K.D(year,i+2,1):a1+1)-a,pc=x=>(x-a)/n*100;
  const bars=T.map(p=>{const[x,y]=dates(p),u=Math.max(x,a),v=Math.min(y+1,a+n);return v>u?`<i style="left:${pc(u)}%;width:${(v-u)/n*100}%"></i>`:''}).join('');
  return `<button type="button" data-m="${i+1}" aria-pressed="${month===i+1}">${m}<span class="strip">${bars}${H0.filter(([d])=>d>=a&&d<a+n).map(([d,t])=>`<i class="h" style="left:${pc(d)}%" title="${esc(t)}"></i>`).join('')}</span></button>`}).join('');
 if(focus)document.querySelector(`[data-m="${focus}"]`)?.focus({preventScroll:true});
 drawMonth()};
const winDays=w=>{let o='';for(let n=w.a;n<=w.b;n++)o+=`<i class="${!K.free(n,st())?'u':K.free(n,st())&&K.holidays(K.parts(n).y,st()).has(n)?'h':''}"></i>`;return`<div class="days" aria-hidden="true">${o}</div>`};
const useTxt=w=>w.u?`${w.u} ${w.u===1?'Urlaubstag':'Urlaubstage'}, ${w.len} Tage frei`:`${w.len} Tage frei ohne Urlaub`;
const drawMonth=()=>{drawOffers();
 const s=st(),m=K.MON[month-1];$('mh').textContent=`${m} ${year}`;
 const hs=[...K.holidays(year,s)].filter(([d])=>K.parts(d).m===month).sort((a,b)=>a[0]-b[0]);
 const wd=['So','Mo','Di','Mi','Do','Fr','Sa'];$('mhol').textContent=hs.length?hs.map(([d,t])=>`${wd[K.parts(d).w]} ${K.parts(d).d}.${month}. ${t}`).join(' · '):'Keine Feiertage in diesem Monat.';
 const w=K.windows(year,s).filter(x=>[K.parts(x.a),K.parts(x.b)].some(p=>p.m===month&&p.y===year));
 $('wins').innerHTML=(w.length?w.map(x=>`<div class="win"><b>${K.span(x.a,x.b)}</b><span>${useTxt(x)}</span>${winDays(x)}<button type="button" class="line" data-resw="${x.a},${x.b}">Vorschlag holen</button><button type="button" class="txt" data-planw="${x.a},${x.b}">Selbst planen</button></div>`).join('')+`<p class="key"><span><i style="background:var(--hot)"></i>Urlaub nehmen</span><span><i style="background:var(--sun)"></i>Feiertag</span><span><i style="background:light-dark(#8fd3c8,#2e8b86)"></i>Wochenende</span></p>`
  :`<p style="margin-bottom:14px">Keine Brückentage zu holen. Eine ganze Woche kostet 5 Urlaubstage und bringt 9 freie Tage.</p><div class="acts"><button type="button" class="go" data-resm="1">Vorschlag für ${m} holen</button><button type="button" class="line" data-plan="">Selbst planen</button></div>`)+(cfg.state?'':'<p class="dim" style="margin-top:14px">Gerechnet mit bundesweiten Feiertagen. Euer Bundesland stellt ihr unter Einstellungen ein.</p>');
 const own=places.filter(p=>(p.best||[]).includes(month)&&!dates(p)&&p.status!=='erlebt').sort((a,b)=>hearts(b).length-hearts(a).length);
 const cat=ZIELE.filter(z=>z.best.includes(month)&&!P('c-'+z.id)&&!seen[z.id]&&!isKnown(z)).sort((a,b)=>score(b)-score(a)||a.best.length-b.best.length).slice(0,Math.max(0,8-own.length));
 $('mih').textContent=own.length?`Passt gut im ${m}`:`Schön im ${m}`;
 $('mideas').innerHTML=own.slice(0,8).map(p=>card(p,'small')).join('')+cat.map(catCard).join('')};

// ---------- Ideenwand
const drawWall=()=>{
 const t=$('q').value.trim().toLowerCase();$('fmoods').innerHTML=Object.entries(MOODS).map(([k,v])=>`<button type="button" class="chip" data-mood="${k}" aria-pressed="${moodF===k}">${v}</button>`).join('');
 const L=places.filter(p=>(!onlyMatch||both(p))&&(!moodF||(p.moods||[]).includes(moodF))&&(!t||[p.title,p.land,p.note].join(' ').toLowerCase().includes(t))).sort((a,b)=>hearts(b).length-hearts(a).length||(b.at||0)-(a.at||0));
 const R=['3/4','4/5','1/1','2/3'];
 $('wall').innerHTML=L.length?L.map(p=>card(p).replace('class="card "',`class="card" style="aspect-ratio:${R[(p.id.charCodeAt(p.id.length-1)+p.title.length)%4]}"`)).join(''):
 `<div class="none">${places.length||!ready?`<h2>${ready?'Nichts gefunden':'Wird geladen'}</h2>${ready?'<p>Mit diesen Filtern hängt nichts an der Wand.</p><button class="line" type="button" id="freset">Filter zurücksetzen</button>':''}`:`<div class="fan">${poster('nord','a')}${poster('meer','c')}${poster('wueste','b')}</div><h2>Hier ist noch Platz</h2><p>Hängt auf, was euch auf Instagram hängen geblieben ist, oder wischt euch durch ein paar Ziele.</p><a class="go" href="#entdecken" style="display:inline-flex;align-items:center;min-height:46px;padding:0 20px;border-radius:99px;font-weight:600;text-decoration:none">Ziele entdecken</a>`}</div>`};

// ---------- Geschmack: was wer mag
const T0={a:{},s:{}},tasteOf=u=>({...T0,...(taste[u]||{})});
const akte=()=>[...AKTIV,...cards.map(c=>({id:c.id,title:String(c.title||''),text:String(c.text||''),m:c.m,own:1}))],A=id=>akte().find(a=>a.id===id);
const cnt=u=>Object.values(tasteOf(u).a).filter(Boolean).length+Object.values(tasteOf(u).s).filter(Boolean).length;
const other=()=>[...new Set([...Object.keys(taste),...places.flatMap(hearts)])].filter(u=>u!==uid).sort((a,b)=>cnt(b)-cnt(a))[0]||null;
const oName=()=>{const o=other();return o&&names[o]||'die andere Hälfte'};
const setTaste=(k,id,v)=>uid&&write('taste/'+uid,async d=>{const o={[k]:{[id]:v}};(await d.get()).exists?await d.update(o):await d.set({...T0,...o})});
const bothA=()=>{const m=tasteOf(uid).a,o=tasteOf(other()).a;return akte().filter(x=>m[x.id]===1&&o[x.id]===1)};
const likedA=()=>{const m=tasteOf(uid).a,o=tasteOf(other()).a;return akte().filter(x=>m[x.id]===1||o[x.id]===1)};
const terms=()=>String(cfg.kennen||'').toLowerCase().split(/[,;\n]/).map(s=>s.trim()).filter(s=>s.length>2);
const isKnown=z=>{if(known[z.id])return true;const t=z.title.toLowerCase(),l=z.land.toLowerCase().split(','),r=l.length>1?l[0].trim():'';return terms().some(x=>t.includes(x)||x.includes(t)||(r&&(r.includes(x)||x.includes(r))))};
// Ziele, die zu euren Antworten passen, liegen weiter oben im Stapel
const score=z=>{let n=0;for(const u of[uid,other()]){if(!u)continue;const{a,s}=tasteOf(u);for(const k of z.akt)n+=a[k]||0;for(const x of STIL){const m=s[x.id]==='a'?x.ma:s[x.id]==='b'?x.mb:[];n+=.5*m.filter(q=>z.moods.includes(q)).length}}return n};
const tasteTxt=()=>{const L=[],m=tasteOf(uid),o=tasteOf(other()),b=bothA().map(x=>x.title),l=likedA().map(x=>x.title).filter(t=>!b.includes(t)),no=akte().filter(x=>m.a[x.id]===-1||o.a[x.id]===-1).map(x=>x.title);
 if(b.length)L.push('Beide wollen: '+b.join(', '));if(l.length)L.push('Eine Person will: '+l.slice(0,15).join(', '));if(no.length)L.push('Eher nicht: '+no.slice(0,15).join(', '));
 const st=STIL.map(x=>{const v=[m.s[x.id],o.s[x.id]].filter(q=>q==='a'||q==='b').map(q=>x[q]);return v.length?[...new Set(v)].join(' gegen '):''}).filter(Boolean);if(st.length)L.push('Reisestil: '+st.join('; '));
 if(cfg.profil)L.push('So reisen sie: '+String(cfg.profil).slice(0,900));if(cfg.kennen)L.push('Kennen sie schon, nicht vorschlagen: '+String(cfg.kennen).slice(0,1500));return L.join('\n')||'Noch keine Angaben zu Vorlieben.'};

// ---------- Entdecken: drei Stapel
const KINDS={akt:['Aktivitäten','Aktivität','Aktivitäten'],stil:['Vorlieben','Frage','Fragen'],orte:['Orte','Ziel','Ziele']};
let kind=KINDS[mem('fw-kind')]?mem('fw-kind'):'akt';
const LEVEL=['','eher günstig','mittleres Budget','eher teuer'];
const deckList=()=>{const me=tasteOf(uid);if(kind==='akt')return akte().filter(x=>!me.a[x.id]);if(kind==='stil')return STIL.filter(x=>!me.s[x.id]);
 const m=$('dmood').value,mo=+$('dmonth').value;return ZIELE.filter(z=>!seen[z.id]&&!isKnown(z)&&!mine(P('c-'+z.id)||{})&&(!m||z.moods.includes(m))&&(!mo||z.best.includes(mo))).map(z=>[z,score(z)]).sort((a,b)=>b[1]-a[1]).map(x=>x[0])};
const dcard=z=>{if(kind==='akt')return`<article class="card" data-z="${esc(z.id)}">${plakat(z.m,z.id)}<div class="cap2"><b>${esc(z.title)}</b><p>${esc(z.text)}</p></div></article>`;
 if(kind==='stil')return`<article class="card stil" data-z="${z.id}">${duell(z)}<b class="ha">${esc(z.a)}</b><i>oder</i><b class="hb">${esc(z.b)}</b></article>`;
 const fit=z.akt.filter(k=>likedA().some(x=>x.id===k)).map(k=>A(k).title).slice(0,2);
 return`<article class="card" data-z="${z.id}">${poster(z.scene,z.id)}<div class="cap2"><b>${esc(z.title)}</b><span>${esc(z.land)} · ${monthsText(z.best)}</span><p>${esc(z.why)}</p><span>${fit.length?'Passt zu euch: '+esc(fit.join(', ')):`Etwa ${z.nights} Nächte, ${LEVEL[z.level]}`}</span></div></article>`};
const doneCard=()=>kind==='akt'?`<h3>Alles durchgewischt</h3><p>Legt unten eigene Ideen in den Stapel oder lasst euch neue ausdenken.</p><a class="lnk" href="#wir">Ansehen, was passt</a>`:kind==='stil'?`<h3>Alles beantwortet</h3><p>Wo ihr euch einig seid und wo es knirscht, steht unter „Wir zwei“.</p><a class="lnk" href="#wir">Ansehen</a>`:`<h3>Stapel durch</h3><p>Ändert den Filter, holt euch neue Vorschläge von Claude oder seht die abgelehnten noch mal an.</p><button type="button" class="line" id="again">Abgelehnte zurückholen</button>`;
let deckKey='',topId=null;
const drawDeck=()=>{if(drag||busy)return;const L=deckList(),i=L.findIndex(z=>z.id===topId);if(i>0)L.unshift(...L.splice(i,1));topId=L[0]?.id||null;
 $('v-entdecken').dataset.kind=kind;$('kinds').innerHTML=Object.entries(KINDS).map(([k,v])=>`<button type="button" data-kind="${k}" aria-pressed="${k===kind}">${v[0]}</button>`).join('');
 $('ofil').hidden=kind!=='orte';$('own').hidden=kind!=='akt';
 const t=L[0];$('no').textContent=kind==='stil'?t?.a||'Links':'Eher nicht';$('yes').textContent=kind==='stil'?t?.b||'Rechts':kind==='akt'?'Will ich machen':'Will ich hin';$('mid').textContent=kind==='stil'?'Egal':'Kennen wir';$('mid').hidden=kind==='akt';
 for(const b of['yes','no','mid'])$(b).disabled=!t;$('undo').hidden=!lastVote||lastVote.kind!==kind;
 $('dcount').textContent=t?`Noch ${L.length} ${KINDS[kind][L.length===1?1:2]}. Wischen geht auch.`:'';
 const k=kind+L.slice(0,2).map(z=>z.id+(z.akt?z.akt.filter(a=>tasteOf(uid).a[a]===1).length:'')).join();if(k===deckKey&&$('deck').firstChild)return;deckKey=k;
 $('deck').innerHTML=t?L.slice(0,2).reverse().map(dcard).join(''):`<div class="done">${doneCard()}</div>`};
let busy=false,drag=null;
const vote=async v=>{const c=$('deck').querySelector('.card:last-child');if(!c||busy)return;if(!db||!uid)return toast('Zum Abstimmen müsst ihr bei Claude angemeldet sein.');
 busy=true;const k=kind,id=c.dataset.z,o=tasteOf(other());c.classList.add('fly');c.style.transform=v==='mid'?'translateY(-115%)':`translateX(${v?130:-130}%) rotate(${v?16:-16}deg)`;c.style.opacity=0;await new Promise(r=>setTimeout(r,260));
 let ok,after=null;
 if(k==='orte'){const z=ZIELE.find(x=>x.id===id),old=P('c-'+id);if(v===1&&old&&hearts(old).some(h=>h!==uid))after=()=>showMatch(old);ok=v==='mid'?await setKnown(id,1):v?await create(fromZ(z),'c-'+id):await setNo(id,1)}
 else if(k==='akt'){ok=await setTaste('a',id,v?1:-1);if(v&&o.a[id]===1)after=()=>showAktMatch(A(id))}
 else{const w=v==='mid'?'e':v?'b':'a';ok=await setTaste('s',id,w);const q=o.s[id];if(q&&q!=='e'&&w!=='e')after=()=>toast(q===w?'Da seid ihr euch einig':'Da tickt ihr verschieden. Der Kompromiss steht unter „Wir zwei“.')}
 busy=false;lastVote=ok?{kind:k,id,v}:null;if(!ok)deckKey='';if(topId===id)topId=null;drawDeck();if(ok&&after)after()};
const setKnown=(id,v)=>write('settings/known',async d=>{const o={k:{[id]:v}};(await d.get()).exists?await d.update(o):await d.set(o)});
$('yes').onclick=()=>vote(1);$('no').onclick=()=>vote(0);$('mid').onclick=()=>vote('mid');
$('undo').onclick=async()=>{if(!lastVote||busy)return;const{kind:k,id,v}=lastVote,p=P('c-'+id);lastVote=null;topId=id;
 if(k==='akt')await setTaste('a',id,0);else if(k==='stil')await setTaste('s',id,'');else if(v==='mid')await setKnown(id,0);else if(!v)await setNo(id,0);
 else if(p){if(hearts(p).length>1||dates(p)||p.photos?.length)await patch(p.id,{hearts:{[uid]:0}});else await write('places/'+p.id,d=>d.delete())}topId=id;drawDeck()};
$('kinds').onclick=e=>{const b=e.target.closest('[data-kind]');if(!b||busy)return;kind=b.dataset.kind;mem('fw-kind',kind);topId=null;drawDeck();document.querySelector(`#kinds [data-kind="${kind}"]`).focus({preventScroll:true})};
$('deck').onpointerdown=e=>{const c=e.target.closest('.card:last-child');if(c&&!busy){drag={c,x:e.clientX,id:e.pointerId,dx:0}}};
$('deck').onpointermove=e=>{if(!drag||e.pointerId!==drag.id)return;drag.dx=e.clientX-drag.x;if(Math.abs(drag.dx)>6&&!drag.on){drag.on=1;$('deck').setPointerCapture(e.pointerId)}drag.c.style.transform=`translateX(${drag.dx}px) rotate(${drag.dx/22}deg)`};
const endDrag=e=>{if(!drag)return;const d=drag;drag=null;if(e.type==='pointerup'&&Math.abs(d.dx)>90)vote(d.dx>0?1:0);else{d.c.style.transform='';const h=e.type==='pointerup'&&!d.on&&e.target.closest('.ha,.hb');if(h)vote(h.classList.contains('hb')?1:0);else drawDeck()}};
$('deck').onpointerup=endDrag;$('deck').onpointercancel=endDrag;
$('dmood').innerHTML='<option value="">Jede Stimmung</option>'+Object.entries(MOODS).map(([k,v])=>`<option value="${k}">${v}</option>`).join('');
const mopt=t=>`<option value="">${t}</option>`+K.MON.map((m,i)=>`<option value="${i+1}">${m}</option>`).join('');$('dmonth').innerHTML=mopt('Jeder Monat');$('amonth').innerHTML=mopt('egal');
$('dmood').onchange=$('dmonth').onchange=()=>{topId=null;drawDeck()};
const addCard=async(o,like)=>{const id='k'+Date.now().toString(36)+Math.random().toString(36).slice(2,5);if(!await write('cards/'+id,d=>d.set({title:String(o.title).slice(0,80),text:String(o.text||'').slice(0,240),m:MOTIVE.includes(o.m)?o.m:'herz',by:uid||'',at:Date.now()})))return false;if(like)await setTaste('a',id,1);return true};
$('own').onsubmit=async e=>{e.preventDefault();const t=$('ownin').value.trim();if(!t)return $('ownin').focus();if(await addCard({title:t,text:'Eigene Idee'},true)){$('ownin').value='';toast('Liegt im Stapel. Mal sehen, was die andere Hälfte sagt.')}};
$('ownai').onclick=async e=>{const b=e.currentTarget;if(!sample)return toast('Claude ist hier gerade nicht erreichbar.');b.disabled=true;b.textContent='Claude denkt nach';
 try{const r=await sample.json(`Denk dir 8 Reise-Aktivitäten für ein Paar aus, über die beide getrennt abstimmen. Konkret, überraschend, überall in der Welt möglich, keine Ortsnamen, keine Packlisten.
${tasteTxt()}
Gibt es schon, nicht wiederholen: ${akte().map(x=>x.title).join(', ')}
Antworte nur mit JSON: ein Array aus 8 Objekten {"title":"höchstens 5 Wörter auf Deutsch","text":"ein lebendiger, kurzer Satz auf Deutsch ohne Werbesprache","m":eins aus ${MOTIVE.join(', ')}}`);
  const L=(Array.isArray(r)?r:Object.values(r||{}).find(Array.isArray)||[]).filter(x=>x?.title).slice(0,8);let n=0;for(const x of L)if(await addCard(x))n++;toast(n?`${n} neue Karten liegen im Stapel`:'Da kam nichts Brauchbares. Versucht es noch mal.')}
 catch(x){toast(askErr(x))}b.disabled=false;b.textContent='Neue von Claude'};
const showAktMatch=x=>{const d=$('match');d.innerHTML=`<div class="pad"><h2 id="mah">Das wollt ihr beide</h2><div class="pic">${plakat(x.m,x.id)}</div><h3>${esc(x.title)}</h3><div class="acts"><button class="go" type="button" data-akt="${esc(x.id)}">Wo geht das?</button><button class="line" type="button" data-close>Weiter</button></div></div>`;d.showModal()};

// ---------- Eine Aktivität im Detail
const catCard=z=>`<article class="card small"><button class="open" type="button" data-cat="${z.id}" aria-label="${esc(z.title)} auf die Wand und öffnen"></button>${poster(z.scene,z.id)}<div class="cap2"><b>${esc(z.title)}</b><span>${esc(z.land)}</span></div></article>`;
const openAkt=id=>{const x=A(id);if(!x)return;if($('match').open)$('match').close();const d=$('akt'),me=tasteOf(uid).a[id],ot=tasteOf(other()).a[id],Z=ZIELE.filter(z=>z.akt.includes(id)&&!isKnown(z)&&!(seen[z.id]&&!P('c-'+z.id))),onW=Z.filter(z=>P('c-'+z.id)),rest=Z.filter(z=>!P('c-'+z.id)).sort((a,b)=>score(b)-score(a)),tr=places.filter(p=>p.status!=='erlebt').sort((a,b)=>!!dates(b)-!!dates(a)||a.title.localeCompare(b.title));
 d.innerHTML=`<div class="pad"><div class="ah"><div class="pic">${plakat(x.m,x.id)}</div><div><h2 id="akh">${esc(x.title)}</h2><p>${esc(x.text)}</p><p class="dim">${me===1&&ot===1?'Wollt ihr beide.':me===1?`Willst du.${me&&ot===-1?` ${esc(oName())} eher nicht.`:''}`:me&&ot===1?`Will ${esc(oName())}, du eher nicht.`:''}</p><div class="chips"><button type="button" class="chip" data-av="1" aria-pressed="${me===1}">Will ich machen</button><button type="button" class="chip" data-av="-1" aria-pressed="${me===-1}">Eher nicht</button></div></div><button type="button" class="x" data-close aria-label="Schließen">×</button></div>
 ${Z.length?`<div><h3>Geht zum Beispiel hier</h3><div class="mini">${onW.map(z=>card(P('c-'+z.id),'small')).join('')}${rest.slice(0,8-Math.min(4,onW.length)).map(catCard).join('')}</div></div>`:''}
 ${tr.length?`<form id="akf"><label for="akt-p">In eine Reise packen</label><div class="capr"><select id="akt-p">${tr.map(p=>`<option value="${esc(p.id)}">${esc(p.title)}</option>`).join('')}</select><button class="go">Dazu</button></div></form>`:''}
 <div class="acts"><button type="button" class="line" id="akask">Claude nach Zielen dafür fragen</button>${x.own?'<button type="button" class="line" id="akdel">Karte löschen</button>':''}</div></div>`;
 d.onclick=async e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.av){const v=+b.dataset.av;await setTaste('a',id,(tasteOf(uid).a[id]===v)?0:v);if(d.open)openAkt(id)}
  if(b.id==='akask'){d.close();location.hash='entdecken';$('awish').value=x.title;setTimeout(()=>{$('ask').scrollIntoView({block:'start'});$('awish').focus({preventScroll:true})},60)}
  if(b.id==='akdel'){if(b.dataset.sure){if(await write('cards/'+id,q=>q.delete()))d.close()}else{b.dataset.sure=1;b.textContent='Wirklich löschen?'}}};
 if($('akf'))$('akf').onsubmit=async e=>{e.preventDefault();const p=P($('akt-p').value);if(p&&await patch(p.id,{acts:[...new Set([...(p.acts||[]),x.title])]})){d.close();toast(`Gehört jetzt zu ${p.title}`)}};
 if(!d.open)d.showModal()};

// ---------- Wir zwei
const aCard=x=>`<article class="card small"><button class="open" type="button" data-akt="${esc(x.id)}" aria-label="${esc(x.title)} öffnen"></button>${plakat(x.m,x.id)}<div class="cap2"><b>${esc(x.title)}</b></div></article>`;
const drawWir=()=>{const o=other(),m=tasteOf(uid),t=tasteOf(o),N=akte().length+STIL.length;let sh=0,eq=0;
 for(const x of akte())if(m.a[x.id]&&t.a[x.id]){sh++;eq+=m.a[x.id]===t.a[x.id]}
 for(const x of STIL)if(m.s[x.id]&&t.s[x.id]){sh++;eq+=m.s[x.id]===t.s[x.id]?1:m.s[x.id]==='e'||t.s[x.id]==='e'?.5:0}
 const pr=(n,c)=>`<div class="prog"><span>${esc(n)}</span><u><i style="width:${Math.min(100,c/N*100)}%"></i></u><span>${c} von ${N}</span></div>`;
 const pc=Math.round(eq/sh*100);
 $('wh').textContent=!ready?'Wird geladen':sh>=5?`Ihr tickt zu ${pc} % gleich`:'Wie gut passt ihr beim Reisen zusammen?';
 $('wsub').innerHTML=(sh>=5?`<p>Aus ${sh} Antworten, die ihr beide gegeben habt.</p>`:`<p>Jeder wischt für sich durch Aktivitäten und Vorlieben. ${o?'Ab fünf gemeinsamen Antworten':'Sobald ihr beide dabei seid,'} rechnet die App aus, wie ähnlich ihr reist.</p>`)+pr('Ich',cnt(uid))+(o?pr(names[o]||'Die andere Hälfte',cnt(o)):'<p>Bisher ist nur eine Person dabei. Über „Teilen“ kommt die zweite dazu.</p>')+`<div class="acts"><button type="button" class="go" data-go="akt">Aktivitäten wischen</button><button type="button" class="line" data-go="stil">Vorlieben klären</button></div>`;
 const B=bothA(),mi=akte().filter(x=>m.a[x.id]===1),show=B.length?B:mi;
 $('wa').innerHTML=`<h2>${B.length?'Das machen wir':'Das will ich machen'}</h2>${B.length?'':`<p class="dim">${mi.length?`Noch hat euch nichts gemeinsam erwischt.`:'Hier landet, worauf ihr Lust habt.'}</p>`}<div class="mini">${show.map(aCard).join('')}</div>`;
 const v=q=>q==='a'?0:q==='e'?1:2,rows=STIL.filter(x=>m.s[x.id]).map(x=>{const a=m.s[x.id],b=t.s[x.id],c=[[],[],[]];c[v(a)].push('<em>Ich</em>');if(b)c[v(b)].push(`<em class="o">${esc(names[o]||'Du')}</em>`);const df=b&&a!==b&&a!=='e'&&b!=='e';return{df,h:`<div class="sty${df?' df':''}"><button type="button" data-sa="${x.id}" aria-pressed="${a==='a'}">${esc(x.a)}</button><div class="trk">${c.map(q=>`<span>${q.join('')}</span>`).join('')}</div><button type="button" data-sb="${x.id}" aria-pressed="${a==='b'}">${esc(x.b)}</button>${df?`<p><b>Kompromiss:</b> ${esc(x.mitte)}</p>`:''}</div>`}}).sort((a,b)=>b.df-a.df);
 const f=document.activeElement?.dataset,fk=f?.sa?['sa',f.sa]:f?.sb?['sb',f.sb]:null;
 $('ws').innerHTML=`<h2>So reisen wir</h2><p class="dim">${rows.length?'Tippt auf eine Seite, um eure eigene Antwort zu ändern.':'Beantwortet ein paar Entweder-oder-Fragen, dann steht hier euer Reisestil.'}</p>${rows.map(r=>r.h).join('')}`;
 if(fk)document.querySelector(`[data-${fk[0]}="${fk[1]}"]`)?.focus({preventScroll:true});
 const dv=(a,b)=>akte().filter(x=>m.a[x.id]===a&&t.a[x.id]===b),L=[['Will nur ich',dv(1,-1)],[`Will nur ${oName()}`,dv(-1,1)]].filter(x=>x[1].length);
 $('wd').hidden=!L.length;$('wd').innerHTML=`<h2>Kann jeder mal allein machen</h2>${L.map(([n,a])=>`<div><h3>${esc(n)}</h3><div class="chips">${a.map(x=>`<button type="button" class="chip" data-akt="${esc(x.id)}">${esc(x.title)}</button>`).join('')}</div></div>`).join('')}`};

// ---------- Claude
const askErr=e=>e?.code==='rate_limited'?'Gerade zu viele Anfragen. Versucht es in ein paar Minuten noch mal.':e?.code==='not_granted'?'Claude darf hier noch nicht antworten. Erlaubt es, wenn die App danach fragt.':'Das hat nicht geklappt. Versucht es noch mal.';
$('apre').onclick=e=>{const b=e.target.closest('button');if(b){$('awish').value=b.textContent;$('awish').focus()}};
$('ask').onsubmit=async e=>{e.preventDefault();if(!sample)return $('astat').textContent='Claude ist hier gerade nicht erreichbar.';
 const wish=$('awish').value.trim(),mo=+$('amonth').value,ni=+$('anights').value,like=places.filter(p=>hearts(p).length).slice(0,25).map(p=>p.title),have=places.map(p=>p.title).concat(ZIELE.map(z=>z.title)).slice(0,120);
 $('abtn').disabled=true;$('astat').textContent='Claude denkt sich was aus. Das dauert einen Moment.';
 try{const r=await sample.json(`Du planst Reisen für ein Paar aus Deutschland. Schlage 4 konkrete, unterschiedliche Reisen vor, keine Standardziele und keine Pauschalreise-Klischees. Jede Reise braucht eine klare Idee, warum genau dort.
Wunsch: ${wish||'keiner genannt'}
Monat: ${mo?K.MON[mo-1]:'egal'}
Nächte: ${ni||'egal'}
Orte, die ihnen gefallen: ${like.join(', ')||'noch keine'}
${tasteTxt()}
Nicht noch mal vorschlagen: ${have.join(', ')}
Antworte nur mit JSON: ein Array aus 4 Objekten {"title":"kurzer Ortsname","land":"Region, Land","why":"zwei lebendige Sätze auf Deutsch, konkret, ohne Werbesprache","best":[Monatszahlen 1-12],"nights":Zahl,"cost":grobe Gesamtkosten in Euro für zwei als Zahl,"moods":[aus ${Object.keys(MOODS).join(', ')}],"scene":eins aus ${Object.keys(SCENES).join(', ')}}`);
  const A=Array.isArray(r)?r:Object.values(r||{}).find(Array.isArray)||[];
  sugg=A.slice(0,6).filter(x=>x?.title).map((x,i)=>({key:'s'+Date.now().toString(36)+i,title:String(x.title).slice(0,80),land:String(x.land||'').slice(0,80),note:String(x.why||'').slice(0,600),best:(Array.isArray(x.best)?x.best:[]).map(Number).filter(n=>n>=1&&n<=12),nights:+x.nights>0?Math.round(+x.nights):null,cost:+x.cost>0?Math.round(+x.cost):null,moods:(Array.isArray(x.moods)?x.moods:[]).filter(m=>Object.hasOwn(MOODS,m)),scene:Object.hasOwn(SCENES,x.scene)?x.scene:'meer',src:'claude'}));
  $('astat').textContent=sugg.length?'Die Kosten sind grob geschätzt.':'Da kam nichts Brauchbares. Versucht es noch mal.';drawSugg()}
 catch(x){$('astat').textContent=askErr(x)}$('abtn').disabled=false};
const drawSugg=()=>{$('ares').innerHTML=sugg.map(x=>`<div class="sug">${poster(x.scene,x.key)}<div><h3>${esc(x.title)}</h3><p class="dim">${esc([x.land,monthsText(x.best),x.nights&&x.nights+' Nächte',x.cost&&'ca. '+euro(x.cost)].filter(Boolean).join(' · '))}</p><p>${esc(x.note)}</p><button type="button" class="line" data-sug="${x.key}" ${P(x.key)?'disabled':''}>${P(x.key)?'Hängt an der Wand':'An die Wand'}</button></div></div>`).join('')};

// ---------- Fotos
const jpeg=(src,t=0,b=0)=>new Promise((ok,no)=>{const w=src.naturalWidth,h=src.naturalHeight,ch=Math.max(1,h*(1-t-b)),k=Math.min(1,1600/Math.max(w,ch)),c=document.createElement('canvas');c.width=Math.round(w*k);c.height=Math.round(ch*k);c.getContext('2d').drawImage(src,0,h*t,w,ch,0,0,c.width,c.height);c.toBlob(x=>x?ok(x):no(Error()),'image/jpeg',.85)});
const loadImg=f=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>no(Error());i.src=URL.createObjectURL(f)});
const askCrop=(img)=>new Promise(ok=>{const d=$('crop');let res=null;
 d.innerHTML=`<div class="pad"><h2 id="ch">Rand abschneiden</h2><p class="dim">So verschwinden Instagram-Leiste und Kommentare.</p><div id="cropv"><img alt="Vorschau" src="${img.src}"><i id="ct"></i><i id="cb"></i></div><div><label for="r1">Oben</label><input id="r1" type="range" min="0" max="45" value="0"></div><div><label for="r2">Unten</label><input id="r2" type="range" min="0" max="45" value="0"></div><div class="acts"><button type="button" class="go" id="cok">Übernehmen</button><button type="button" class="line" id="cno">Bild weglassen</button></div></div>`;
 const up=()=>{$('ct').style.height=$('r1').value+'%';$('cb').style.height=$('r2').value+'%'};$('r1').oninput=$('r2').oninput=up;up();
 $('cok').onclick=()=>{res=[$('r1').value/100,$('r2').value/100];d.close()};$('cno').onclick=()=>d.close();d.onclose=()=>ok(res);d.showModal()});
let uploading=false;
const upload=async files=>{const ids=[];if(!assets){toast('Bilder hochladen dürfen nur Personen mit Bearbeiten-Rechten.');return ids}if(uploading){toast('Moment, ein Upload läuft noch.');return ids}uploading=true;
 try{for(const f of files){if(!f.type.startsWith('image/'))continue;let img;try{img=await loadImg(f)}catch{toast('Dieses Bildformat kann der Browser nicht lesen. Ein Screenshot klappt immer.');continue}
  const cut=img.naturalHeight/img.naturalWidth>1.5?await askCrop(img):[0,0];
  if(cut)try{toast('Bild wird hochgeladen');ids.push((await assets.upload(await jpeg(img,...cut))).id)}catch(e){toast(e?.message||'Das Bild wurde nicht hochgeladen.')}
  URL.revokeObjectURL(img.src)}}finally{uploading=false}return ids};
const addPhotos=async(files,id)=>{files=[...files].filter(f=>f.type.startsWith('image/'));if(!files.length)return;if(!db)return toast('Speichern geht gerade nicht. Seid ihr bei Claude angemeldet?');
 const ids=await upload(files);if(!ids.length)return;
 if(id){const p=P(id);if(p&&await patch(id,{photos:[...(p.photos||[]),...ids]}))toast(ids.length>1?'Bilder sind drin':'Bild ist drin')}
 else{const n=await create({title:'Neuer Fund',photos:ids});if(n)openTrip(n,true)}};
addEventListener('paste',e=>{const f=[...(e.clipboardData?.files||[])].filter(f=>f.type.startsWith('image/'));if(f.length&&!$('crop').open){e.preventDefault();addPhotos(f,openId)}});
let dc=0;const hasF=e=>[...(e.dataTransfer?.types||[])].includes('Files');
addEventListener('dragenter',e=>{if(hasF(e)){dc++;document.body.classList.add('drop')}});addEventListener('dragleave',e=>{if(hasF(e)&&--dc<=0){dc=0;document.body.classList.remove('drop')}});
addEventListener('dragover',e=>hasF(e)&&e.preventDefault());addEventListener('drop',e=>{if(!hasF(e))return;e.preventDefault();dc=0;document.body.classList.remove('drop');if(!$('crop').open)addPhotos(e.dataTransfer.files,openId)});
$('cappic').onclick=()=>$('capfile').click();$('capfile').onchange=async e=>{await addPhotos(e.target.files,null);e.target.value=''};
const asUrl=s=>{s=s.trim();if(/^(www\.)?instagram\.com\//i.test(s))s='https://'+s;s=s.replace(/^http:/i,'https:');try{const u=new URL(s);return u.protocol==='https:'?u.href:null}catch{return null}};
const linkName=u=>{try{const x=new URL(u),h=x.hostname.replace(/^www\./,'');return h==='instagram.com'?(x.pathname.includes('/reel')?'Reel auf Instagram ansehen':'Auf Instagram ansehen'):h}catch{return u}};
$('cap').onsubmit=async e=>{e.preventDefault();const v=$('capin').value.trim();if(!v)return $('capin').focus();const m=v.match(/(https?:\/\/|www\.|instagram\.com\/)\S+/i),u=m&&asUrl(m[0]),rest=u?v.replace(m[0],'').trim():v;
 const id=await create({title:(rest||'Neuer Fund').slice(0,120),links:u?[u]:[]});if(id){$('capin').value='';openTrip(id,true)}};

// ---------- Reise im Detail
const moodChips=p=>Object.entries(MOODS).map(([k,v])=>`<button type="button" class="chip" data-tm="${k}" aria-pressed="${(p.moods||[]).includes(k)}">${v}</button>`).join('');
const bestChips=p=>K.MON.map((m,i)=>`<button type="button" class="chip" data-tb="${i+1}" aria-pressed="${(p.best||[]).includes(i+1)}" aria-label="${m}">${m.slice(0,3)}</button>`).join('');
const statSeg=p=>Object.entries(STAT).map(([k,v])=>`<button type="button" class="chip" data-ts="${k}" aria-pressed="${(p.status||'idee')===k}">${v}</button>`).join('');
const shots=p=>(p.photos||[]).filter(okId).map((f,i)=>`<div class="shot"><img src="/_blob/${f}" alt="Bild ${i+1} zu ${esc(p.title)}" loading="lazy"><div>${i?`<button type="button" data-top="${f}">Titelbild</button>`:''}<button type="button" data-del="${f}">Entfernen</button></div></div>`).join('')+`<button type="button" class="add" id="addp">Bilder hinzufügen</button>`;
const linkList=p=>(p.links||[]).map((u,i)=>`<li>${asUrl(u)?`<a href="${esc(asUrl(u))}" target="_blank" rel="noopener">${esc(linkName(u))}</a>`:esc(u)}<button type="button" class="x" data-dl="${i}" aria-label="Link entfernen">×</button></li>`).join('');
const stops=p=>(p.stops||[]).map((s,i)=>`<div class="stop"><input data-s="${i}" data-k="ort" value="${esc(s.ort)}" placeholder="Ort" aria-label="Ort ${i+1}"><input data-s="${i}" data-k="n" type="number" min="0" value="${esc(s.n)}" placeholder="Nächte" aria-label="Nächte in Ort ${i+1}"><button type="button" class="x" data-ds="${i}" aria-label="Station entfernen">×</button><input class="tip" data-s="${i}" data-k="tip" value="${esc(s.tip)}" placeholder="Was wollen wir dort?" aria-label="Notiz zu Ort ${i+1}"></div>`).join('');
const actChips=p=>{const on=p.acts||[],z=ZIELE.find(z=>'c-'+z.id===p.id),L=likedA(),h=[...(z?L.filter(x=>z.akt.includes(x.id)):[]),...bothA(),...(z?akte().filter(x=>z.akt.includes(x.id)):[])].map(x=>x.title);return[...new Set([...on,...h])].slice(0,on.length+8).map(t=>`<button type="button" class="chip" data-ta="${esc(t)}" aria-pressed="${on.includes(t)}">${esc(t)}</button>`).join('')||'<span class="dim">Wischt unter „Entdecken“ durch die Aktivitäten, dann stehen hier eure Treffer.</span>'};
const calcTxt=p=>{const d=dates(p);if(!d)return'Noch kein Termin. Mit Datum steigt die Reise als Ballon übers Jahr auf.';const u=K.leave(...d,st()),n=d[1]-d[0],sn=(p.stops||[]).reduce((a,s)=>a+(+s.n||0),0);return`<b>${n} ${n===1?'Nacht':'Nächte'}, ${u} ${u===1?'Urlaubstag':'Urlaubstage'}</b>${sn?(sn===n?'Die Route füllt die Reise genau.':sn<n?`${n-sn} ${n-sn===1?'Nacht ist':'Nächte sind'} in der Route noch frei.`:`Die Route ist ${sn-n} ${sn-n===1?'Nacht':'Nächte'} zu lang.`):''}`};
const openTrip=(id,focus)=>{const p=P(id);if(!p){if(openTrip.w)return;openTrip.w=1;let n=0;const t=setInterval(()=>{if(P(id)||++n>40){clearInterval(t);openTrip.w=0;if(P(id))openTrip(id,focus)}},80);return}
 openId=id;routeS=null;const d=$('trip');
 d.innerHTML=`<div class="cover"><div id="t-cov" style="height:100%"></div><button type="button" class="x" data-close aria-label="Schließen">×</button><span id="t-heart"></span></div><div class="pad">
 <div><input id="t-title" data-f="title" aria-label="Name der Reise" maxlength="120"><input id="t-land" data-f="land" aria-label="Land oder Region" placeholder="Land oder Region"></div>
 <div class="seg" id="t-stat"></div>
 <div class="tg"><div><label for="t-start">Los geht’s</label><input id="t-start" type="date" data-f="start"></div><div><label for="t-end">Zurück</label><input id="t-end" type="date" data-f="end"></div><div><label for="t-nights">Wunschdauer</label><input id="t-nights" type="number" min="1" inputmode="numeric" data-f="nights" placeholder="Nächte"></div><div><label for="t-cost">Budget in €</label><input id="t-cost" type="number" min="0" inputmode="numeric" data-f="cost" placeholder="für zwei"></div></div>
 <p class="calc" id="t-calc"></p>
 <div><label>Bilder</label><div class="shots" id="t-shots"></div><input type="file" id="t-file" accept="image/*" multiple hidden></div>
 <div><h3>Das wollen wir dort machen</h3><div class="chips" id="t-acts" style="margin:12px 0"></div><form id="t-af" class="capr"><input id="t-ain" class="pl" aria-label="Eigene Aktivität" placeholder="Eigene Idee dazu" maxlength="80"><button class="line pl">Dazu</button></form></div>
 <div><h3 style="margin-bottom:10px">Anreise, Schlafen, Kosten</h3><div id="t-off"></div></div>
 <div class="trip2"><div><h3>Route</h3><div id="t-stops" style="display:grid;gap:10px"></div><div class="acts"><button type="button" class="line" id="t-adds">Station dazu</button><button type="button" class="line" id="t-route">Route vorschlagen lassen</button></div><p class="dim" id="t-rs" role="status"></p><div id="t-rp"></div></div>
 <div><h3>Gedanken und Links</h3><textarea id="t-note" rows="5" data-f="note" aria-label="Notizen" placeholder="Warum dahin? Was wollt ihr auf keinen Fall verpassen?"></textarea><ul class="links" id="t-links"></ul><form id="t-lf" class="capr"><input id="t-lin" aria-label="Link" placeholder="Insta-Link oder Webseite" class="pl"><button class="line pl">Link dazu</button></form></div></div>
 <div><label>Stimmung</label><div class="chips" id="t-moods"></div></div><div><label>Beste Monate</label><div class="chips" id="t-best"></div></div>
 <div class="tg"><div style="grid-column:span 2"><label for="t-scene">Postermotiv ohne Foto</label><select id="t-scene" data-f="scene">${Object.entries(SCENES).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select></div></div>
 <div class="acts"><button type="button" class="line" id="t-del">Reise löschen</button></div></div>`;
 fillTrip(true);if(!d.open)d.showModal();d.scrollTop=0;if(focus){$('t-title').focus();$('t-title').select()}};
const last={};
const put=(id,h)=>{const e=$(id);if(e&&last[id]!==h){const f=document.activeElement?.dataset,k=f&&e.contains(document.activeElement)?Object.entries(f)[0]:null;last[id]=h;e.innerHTML=h;if(k)e.querySelector(`[data-${k[0].replace(/[A-Z]/g,c=>'-'+c.toLowerCase())}="${CSS.escape(k[1])}"]`)?.focus({preventScroll:true})}};
const fillTrip=first=>{const p=P(openId);if(!p){if($('trip').open)$('trip').close();return}
 if(first)for(const k in last)delete last[k];
 for(const e of $('trip').querySelectorAll('[data-f]'))if(first||(e!==document.activeElement&&!e.dataset.dirty)){const v=p[e.dataset.f]??'';if(e.value!==String(v))e.value=v}
 const cv=(p.photos||[])[0]||p.scene;if(first||$('t-cov').dataset.k!==cv+p.title){$('t-cov').dataset.k=cv+p.title;$('t-cov').innerHTML=pic(p);const c=$('t-cov').firstChild;c.style.cssText='width:100%;height:100%;object-fit:cover;display:block'}
 put('t-heart',heartBtn(p));put('t-stat',statSeg(p));put('t-calc',calcTxt(p));put('t-shots',shots(p));put('t-acts',actChips(p));put('t-off',tripOffer(p));put('t-links',linkList(p));put('t-moods',moodChips(p));put('t-best',bestChips(p));
 if(first||!$('t-stops').contains(document.activeElement)||document.activeElement.tagName==='BUTTON')put('t-stops',stops(p))};
const saveField=async e=>{const f=e.dataset.f,p=P(openId);if(!f||!p)return;let v=e.value;if(f==='nights'||f==='cost')v=v===''?null:Math.max(0,Math.round(+v)||0);if(f==='title'){v=v.trim()||'Ohne Namen'}
 if(v===(p[f]??''))return;const o={[f]:v};
 if(f==='start'||f==='end'){const a=K.parse(f==='start'?v:p.start),b=K.parse(f==='end'?v:p.end);
  if(f==='start'&&a!=null&&(b==null||b<a))o.end=K.iso(a+(p.nights||7));if(f==='end'&&a!=null&&b!=null&&b<a){e.value=p.end||'';return toast('Zurück kann nicht vor dem Start liegen.')}
  if(v&&(p.status||'idee')==='idee')o.status='geplant';if(!v){o.start=o.end='';if(p.status==='geplant')o.status='idee'}}
 e.dataset.dirty=1;const ok=await patch(openId,o);delete e.dataset.dirty;if(ok)fillTrip()};
$('trip').addEventListener('change',e=>{const t=e.target;if(t.id==='t-file'){addPhotos(t.files,openId).then(()=>t.value='');return}
 if(t.dataset.f)return saveField(t);if(t.dataset.s){const p=P(openId),L=(p.stops||[]).map(s=>({...s}));const s=L[t.dataset.s];if(!s)return;s[t.dataset.k]=t.dataset.k==='n'?(t.value===''?'':Math.max(0,+t.value||0)):t.value;last['t-stops']=stops({stops:L});p.stops=L;patch(openId,{stops:L})}});
$('trip').addEventListener('submit',async e=>{e.preventDefault();if(e.target.id==='t-af'){const t=$('t-ain').value.trim(),p=P(openId);if(t&&await patch(openId,{acts:[...new Set([...(p.acts||[]),t])]}))$('t-ain').value='';return}const u=asUrl($('t-lin').value);if(!u)return toast('Das ist kein gültiger Link.');const p=P(openId);if(await patch(openId,{links:[...(p.links||[]),u]}))$('t-lin').value=''});
$('trip').addEventListener('close',()=>{openId=null;routeS=null});
$('trip').addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;const p=P(openId),d=b.dataset;if(!p)return;const tog=(a,x)=>(a||[]).includes(x)?a.filter(y=>y!==x):[...(a||[]),x];
 if(d.ta)patch(openId,{acts:tog(p.acts,d.ta)});else if(d.tm)patch(openId,{moods:tog(p.moods,d.tm)});else if(d.tb)patch(openId,{best:tog(p.best,+d.tb).sort((x,y)=>x-y)});else if(d.ts)patch(openId,{status:d.ts});
 else if(d.top)patch(openId,{photos:[d.top,...p.photos.filter(x=>x!==d.top)]});
 else if(d.del){if(d.sure){if(await patch(openId,{photos:p.photos.filter(x=>x!==d.del)}))assets?.delete(d.del).catch(()=>{})}else{d.sure=1;b.textContent='Sicher?'}}
 else if(d.dl)patch(openId,{links:p.links.filter((_,i)=>i!==+d.dl)});
 else if(d.ds){last['t-stops']='';patch(openId,{stops:p.stops.filter((_,i)=>i!==+d.ds)})}
 else if(b.id==='t-res'){const t=dates(p),m=(p.best||[]).map(m=>K.D(year,m,1)).find(x=>x>today)??Math.max(today+30,K.D(year,month,1));let x=t?t[0]:m;if(!t)while(K.parts(x).w!==6)x++;$('trip').close();openRes({a:x,b:t?t[1]:x+(p.nights||7),ziel:[p.title,p.land].filter(Boolean).join(', '),fuer:p.id})}
 else if(b.id==='addp')$('t-file').click();
 else if(b.id==='t-adds'){last['t-stops']='';await patch(openId,{stops:[...(p.stops||[]),{ort:'',n:'',tip:''}]});const L=$('t-stops')?.querySelectorAll('[data-k=ort]');L?.[L.length-1]?.focus()}
 else if(b.id==='t-del'){if(b.dataset.sure){const id=openId,ph=p.photos||[];if(await write('places/'+id,x=>x.delete())){if(id.startsWith('c-'))setNo(id.slice(2),1);ph.forEach(f=>assets?.delete(f).catch(()=>{}));if($('trip').open)$('trip').close();toast('Reise gelöscht')}}else{b.dataset.sure=1;b.textContent='Wirklich löschen? Bilder und Notizen gehen mit.'}}
 else if(b.id==='t-route')askRoute(p,b);
 else if(b.id==='t-take'&&routeS){last['t-stops']='';if(await patch(openId,{stops:routeS})){routeS=null;$('t-rp').innerHTML='';$('t-rs').textContent='Übernommen.'}}});
const askRoute=async(p,b)=>{if(!sample)return $('t-rs').textContent='Claude ist hier gerade nicht erreichbar.';const id=openId,d=dates(p),n=d?d[1]-d[0]:p.nights||7;b.disabled=true;$('t-rs').textContent='Claude skizziert eine Route.';
 try{const r=await sample.json(`Skizziere eine Reiseroute für ein Paar. Ziel: ${p.title}, ${p.land||''}. Dauer: genau ${n} Nächte.${d?` Reisezeit: ${p.start} bis ${p.end}.`:''} Notizen: ${(p.note||'').slice(0,800)||'keine'}. Das wollen sie dort machen: ${(p.acts||[]).join(', ')||'offen'}. ${tasteTxt().replace(/\n/g,'. ')}. Stimmung: ${(p.moods||[]).map(m=>MOODS[m]).join(', ')||'offen'}. Wenige Ortswechsel, echte Orte, kurze Wege. Antworte nur mit JSON: ein Array aus {"ort":"Ortsname","n":Nächte als Zahl,"tip":"ein konkreter Satz auf Deutsch, was man dort macht"}. Die Summe der Nächte ist ${n}.`);
  const A=Array.isArray(r)?r:Object.values(r||{}).find(Array.isArray)||[];if(openId!==id)return;
  routeS=A.slice(0,20).filter(x=>x?.ort).map(x=>({ort:String(x.ort).slice(0,100),n:Math.max(0,Math.round(+x.n)||0),tip:String(x.tip||'').slice(0,400)}));
  $('t-rs').textContent=routeS.length?'Vorschlag von Claude. Prüft Wege und Öffnungszeiten vor dem Buchen.':'Da kam nichts Brauchbares.';
  $('t-rp').innerHTML=routeS.length?`<div class="calc">${routeS.map(s=>`<p style="margin-bottom:8px"><b>${esc(s.ort)}, ${s.n} ${s.n===1?'Nacht':'Nächte'}</b>${esc(s.tip)}</p>`).join('')}<button type="button" class="go" id="t-take">${p.stops?.length?'Bisherige Route ersetzen':'Übernehmen'}</button></div>`:''}
 catch(x){if(openId===id)$('t-rs').textContent=askErr(x)}finally{b.disabled=false}};

// ---------- Durchgerechnete Vorschläge
const O=id=>offers.find(o=>o.id===id),oDates=o=>dates(o),zielOf=o=>ZIELE.find(z=>z.id===o.ziel);
const oScene=o=>zielOf(o)?.scene||(Object.hasOwn(SCENES,o.scene)?o.scene:'meer');
const oPlace=o=>places.find(p=>p.offer===o.id&&dates(p));
const oGone=o=>{const z=zielOf(o);return z&&!P('c-'+z.id)&&(isKnown(z)||!!seen[z.id])};
const oFor=(y,m)=>offers.filter(o=>{const d=oDates(o);return d&&!oGone(o)&&K.parts(d[0]).y===y&&(!m||K.parts(d[0]).m===m||K.parts(d[1]).m===m)}).sort((a,b)=>oDates(a)[0]-oDates(b)[0]);
const nUt=(a,b)=>{const u=K.leave(a,b,st());return`${b-a} ${b-a===1?'Nacht':'Nächte'}, ${u===0?'kein Urlaubstag':u+(u===1?' Urlaubstag':' Urlaubstage')}`};
const oCard=o=>{const[a,b]=oDates(o),p=oPlace(o),u=o.unterkunft[0];return`<article class="off"><div class="offp">${poster(oScene(o),o.id)}</div><div class="offt"><h3>${esc(o.title)}</h3><p class="dim">${esc(K.span(a,b))}, ${nUt(a,b)}</p><p>${esc(o.kurz)}</p><ul>${o.anreise[0]?`<li><b>Hin</b><span>${esc(o.anreise[0].text)}</span></li>`:''}${u?`<li><b>Schlafen</b><span>${esc(u.name)}${u.ort?', '+esc(u.ort):''}${u.nacht?`, ${euro(u.nacht)} pro Nacht`:''}</span></li>`:''}</ul></div><div class="offk"><b>${euro(Vor.sum(o))}</b><span>für zwei zusammen</span><button type="button" class="go" data-off="${esc(o.id)}">Ansehen</button>${p?'<span>Ist eingeplant</span>':''}</div></article>`};
const drawOffers=()=>{const L=oFor(year,month),Y=oFor(year);
 $('moff').innerHTML=(resBusy?`<p class="calc" role="status"><b>Claude recherchiert</b>${esc(resBusy)}</p>`:'')+L.map(oCard).join('');
 $('yoff').hidden=Y.length<2;$('yoff').innerHTML=Y.length<2?'':`<h2>Durchgerechnet für ${year}</h2><div class="ol">${Y.map(o=>{const[a,b]=oDates(o);return`<button type="button" data-off="${esc(o.id)}"><b>${esc(o.title)}</b><span>${esc(K.span(a,b))}</span><span>${K.leave(a,b,st())} UT</span><strong>${euro(Vor.sum(o))}</strong></button>`}).join('')}</div><p class="dim">UT sind Urlaubstage pro Person. Alle Preise gelten für zwei.</p>`};
const src=u=>u?` <a href="${esc(u)}" target="_blank" rel="noopener">${esc(linkName(u))}</a>`:'';
const preis=x=>x.preis?`<strong>${euro(x.preis)}${x.belegt?'':'<small>geschätzt</small>'}</strong>`:'<strong></strong>';
const openOffer=id=>{const o=O(id);if(!o)return;for(const x of['trip','res','akt'])if($(x).open)$(x).close();const d=$('offer'),[a,b]=oDates(o),t=Vor.sum(o),p=oPlace(o),cl=places.find(q=>q!==p&&dates(q)&&dates(q)[0]<=b&&dates(q)[1]>=a),old=a<today;
 const sec=(h,c)=>c?`<section><h3>${h}</h3>${c}</section>`:'',rows=L=>L.length?`<ul class="ro">${L.map(x=>`<li><span>${esc(x.text)}${src(x.url)}</span>${preis(x)}</li>`).join('')}</ul>`:'';
 d.innerHTML=`<div class="cover">${poster(oScene(o),o.id)}<button type="button" class="x" data-close aria-label="Schließen">×</button><div class="cap2"><b id="oh">${esc(o.title)}</b><span>${esc(o.land)} · ${esc(K.span(a,b))} ${K.parts(a).y}</span></div></div><div class="pad offd">
 <p class="lead">${esc(o.kurz)}</p>
 <div class="okz"><div><b>${euro(t)}</b><span>für euch zwei</span></div><div><b>${euro(t/2)}</b><span>pro Person</span></div><div><b>${K.leave(a,b,st())}</b><span>Urlaubstage</span></div><div><b>${b-a}</b><span>Nächte</span></div></div>
 <div class="acts"><button type="button" class="go" id="otake" ${old?'disabled':''}>${p?'Ist eingeplant, öffnen':'So einplanen'}</button><button type="button" class="line" id="ore">Neu recherchieren</button></div>
 ${cl&&!p?`<p class="dim">Der Termin überschneidet sich mit ${esc(cl.title)}.</p>`:''}
 ${o.haken?`<p class="hak"><b>Der Haken</b>${esc(o.haken)}</p>`:''}
 ${sec('Hin und zurück',rows(o.anreise))}
 ${sec('Schlafen',o.unterkunft.length?`<ul class="ro">${o.unterkunft.map(u=>`<li><span><b>${esc(u.name)}</b>${u.ort?', '+esc(u.ort):''}<br>${esc(u.text)}${src(u.url)}</span><strong>${u.nacht?euro(u.nacht):''}<small>${u.nacht?'pro Nacht, ':''}${u.naechte} ${u.naechte===1?'Nacht':'Nächte'}${u.nacht&&!u.belegt?', geschätzt':''}</small></strong></li>`).join('')}</ul>`:'')}
 ${sec('Vor Ort',rows(o.erleben))}
 ${sec('Tag für Tag',o.tage.length?`<ol class="tag4">${o.tage.map(x=>{const m=x.match(/^([^:]{2,28}):\s*(.+)$/s);return m?`<li><b>${esc(m[1])}</b><span>${esc(m[2])}</span></li>`:`<li><span>${esc(x)}</span></li>`}).join('')}</ol>`:'')}
 ${sec('Was es kostet',`<ul class="ro">${Vor.KO.filter(([k])=>o.kosten[k]).map(([k,n])=>`<li><span>${n}</span><strong>${euro(o.kosten[k])}</strong></li>`).join('')}<li class="su"><span>Zusammen für zwei</span><strong>${euro(t)}</strong></li></ul><p class="dim">${esc(o.kostenHinweis)}</p>`)}
 ${o.buchen?sec('Zuerst buchen',`<p>${esc(o.buchen)}</p>`):''}
 ${sec('Quellen',o.quellen.length?`<ul class="qu">${o.quellen.map(q=>`<li><a href="${esc(q.u)}" target="_blank" rel="noopener">${esc(q.t||linkName(q.u))}</a></li>`).join('')}</ul>`:'<p>Ohne Webquellen erstellt. Alle Preise sind Schätzungen.</p>')}
 <p class="dim">${K.parse(o.stand)!=null?`Recherchiert am ${o.stand.split('-').reverse().map(Number).join('.')}. `:''}Preise ohne Zusatz stammen aus Webtreffern und gelten oft noch für 2026 oder als Ab-Preis. Prüft sie auf der verlinkten Seite, bevor ihr bucht.</p></div>`;
 $('otake').onclick=async()=>{if(p){d.close();return openTrip(p.id)}const z=zielOf(o),pid=o.fuer&&P(o.fuer)?o.fuer:z?'c-'+z.id:'o-'+o.id,ex=P(pid);
  const S=o.unterkunft.map(u=>({ort:u.ort||u.name,n:u.naechte||'',tip:u.name+(u.nacht?`, etwa ${euro(u.nacht)} pro Nacht`:'')})),L=[...o.anreise,...o.unterkunft].map(x=>x.url).filter(Boolean),x={start:o.start,end:o.end,cost:t,offer:o.id,links:[...new Set([...(ex?.links||[]),...L])].slice(0,20),...(ex?.stops?.length?{}:{stops:S}),...(ex?.status==='gebucht'?{}:{status:'geplant'})};
  const ok=ex?await patch(pid,x):await create({title:o.title,land:o.land,scene:oScene(o),moods:z?.moods||[],best:z?.best||[],nights:b-a,note:o.kurz,...x},pid);if(!ok)return;
  d.close();const q=K.parts(a);setYear(q.y);month=q.m;location.hash='jahr';drawYear();scrollMonth();toast('Der Ballon steigt')};
 $('ore').onclick=()=>{d.close();openRes({a:Math.max(a,today+7),b:Math.max(b,today+7+b-a),ziel:o.title.split(':')[0],id:o.id,fuer:o.fuer||p?.id||''})};
 if(!d.open)d.showModal();d.scrollTop=0};

// Recherche durch Claude. In die Websuche gehen nur Ziel, Termin, Startort und Aktivitäten, keine Namen und keine Notizen.
let resBusy='',resCtl=null;
const openRes=({a,b,ziel='',id='',fuer=''})=>{if(resBusy)return toast('Claude recherchiert gerade noch einen anderen Vorschlag.');const d=$('res');
 d.innerHTML=`<form class="pad" id="rf"><div class="dh"><h2 id="rh">Vorschlag recherchieren</h2><button type="button" class="x" data-close aria-label="Schließen">×</button></div><p class="dim">Claude sucht Anreise, Unterkunft und Preise im Web und rechnet die Reise durch. Das dauert meist ein paar Minuten.</p>
 <div><label for="rz">Wohin</label><input id="rz" maxlength="100" value="${esc(ziel)}" placeholder="Leer lassen, dann sucht Claude aus" list="rzl"><datalist id="rzl">${places.map(p=>`<option value="${esc(p.title)}">`).join('')}</datalist></div>
 <div class="two"><div><label for="ra">Frühestens los</label><input id="ra" type="date" required value="${K.iso(a)}"></div><div><label for="rb">Spätestens zurück</label><input id="rb" type="date" required value="${K.iso(b)}"></div></div>
 <div class="two"><div><label for="rs">Start in</label><input id="rs" maxlength="60" required value="${esc(cfg.start||'')}" placeholder="Eure Stadt"></div><div><label for="rm">Höchstens in €</label><input id="rm" type="number" min="0" inputmode="numeric" placeholder="für zwei, egal"></div></div>
 <div class="acts"><button class="go" type="submit" id="rgo">Recherche starten</button></div><p id="rst" role="status"></p></form>`;
 $('rf').onsubmit=async e=>{e.preventDefault();const x=K.parse($('ra').value),y=K.parse($('rb').value),z=$('rz').value.trim(),ab=$('rs').value.trim(),max=+$('rm').value||0;
  if(x==null||y==null||y<x)return toast('Zurück kann nicht vor dem Start liegen.');if(x<=today)return toast('Der Zeitraum muss in der Zukunft liegen.');if(!sample)return toast('Claude ist hier gerade nicht erreichbar.');if(!db)return toast('Zum Speichern müsst ihr bei Claude angemeldet sein.');
  if(ab!==cfg.start)write('settings/main',async q=>{(await q.get()).exists?await q.update({start:ab}):await q.set({start:ab})});
  let web=false;try{web=!!(await sample.limits()).webSearch}catch{}
  const m=K.parts(x).m,pool=[...places.filter(p=>hearts(p).length&&!dates(p)&&(!p.best?.length||p.best.includes(m))).map(p=>p.title),...ZIELE.filter(q=>q.best.includes(m)&&!isKnown(q)&&!seen[q.id]).sort((p,q)=>score(q)-score(p)).slice(0,10).map(q=>`${q.title} (${q.land})`)],like=(bothA().length?bothA():likedA()).slice(0,8).map(q=>q.title);
  resBusy=`${z||'Ein Ziel für euch'}, ${K.span(x,y)}`;$('rgo').disabled=true;$('rst').textContent=web?'Claude sucht im Web. Ihr könnt das Fenster schließen, der Vorschlag taucht dann beim Monat auf. Die App muss offen bleiben.':'Websuche ist hier nicht verfügbar. Claude schätzt aus dem Gedächtnis.';render();
  try{resCtl=new AbortController();const r=await sample.json(`Plane eine buchbare Reise für 2 Erwachsene ab ${ab} und rechne sie ehrlich durch.
Ziel: ${z||'such das passendste aus: '+[...new Set(pool)].slice(0,14).join('; ')}
Zeitraum: frühestens los am ${K.iso(x)}, spätestens zurück am ${K.iso(y)}. Nutze die freien Tage sinnvoll aus.${max?` Höchstens ${max} Euro insgesamt für zwei.`:''}
Gern dabei: ${like.join(', ')||'Natur, gutes Essen, wenig Trubel'}. Lieber kleine Unterkünfte als Bettenburgen, mittlere Preisklasse, höchstens drei Quartiere.
Heute ist der ${K.iso(today)}. ${web?'Recherchiere im Web: echte Verbindungen und ob sie in diesem Monat fahren, echte Häuser mit Preis, Öffnungszeiten und Eintritt, Mietwagen und Transfers. Nenne nur URLs, die du in den Suchergebnissen gesehen hast. Setze "belegt" nur auf true, wenn der Preis aus einer Quelle stammt.':'Du kannst nicht im Web suchen. Setze "belegt" überall auf false, lass url und quellen leer und nenne nur Häuser, die es sicher gibt.'}
Alle Preise in ganzen Euro zusammen für zwei, hin und zurück. Die Nächte der Quartiere ergeben genau die Nächte der Reise. Deutsch, konkret, per ihr, keine Werbesprache.
Antworte nur mit JSON in dieser Form: ${Vor.FORM}
scene ist eins aus ${Object.keys(SCENES).join(', ')}. Höchstens 3 Unterkünfte, 5 Erlebnisse, 8 Einträge in tage, 8 Quellen.`,{signal:resCtl.signal,modelTier:'default',...(web?{webSearch:true}:{})});
   const o=Vor.norm(r),t=dates(o);if(!o.title||!t||!Vor.sum(o))throw{code:'leer'};if(t[0]<x||t[1]>y){o.start=K.iso(x);o.end=K.iso(Math.min(y,x+t[1]-t[0]))}
   if(!web){o.quellen=[];for(const q of[...o.anreise,...o.unterkunft,...o.erleben])q.belegt=false}
   const zi=ZIELE.find(q=>[z,o.title].some(n=>n&&n.toLowerCase().includes(q.title.toLowerCase())));
   const nid=id||'r'+Date.now().toString(36)+Math.random().toString(36).slice(2,5),doc={...o,ziel:zi?.id||'',fuer,ab,stand:K.iso(today),at:Date.now()};
   const ok=await write('offers/'+nid,q=>q.set(doc));resBusy='';if(ok){if(fuer&&P(fuer))await patch(fuer,{offer:nid});if(!offers.some(q=>q.id===nid))offers=[...offers,{...doc,id:nid}];else offers=offers.map(q=>q.id===nid?{...doc,id:nid}:q);
    if(d.open)openOffer(nid);else toast(`Vorschlag fertig: ${o.title}`)}else if($('rgo'))$('rgo').disabled=false}
  catch(q){resBusy='';const t=q?.code==='leer'?'Da kam kein vollständiger Vorschlag. Versucht es noch mal, am besten mit einem Ziel.':askErr(q);if(d.open&&$('rst')){$('rst').textContent=t;$('rgo').disabled=false}else toast(t)}
  render()};
 d.showModal()};
const tripOffer=p=>{const o=O(p.offer);if(!o)return`<p class="dim">Noch nichts recherchiert.</p><button type="button" class="line" id="t-res">Anreise, Unterkunft und Kosten recherchieren</button>`;return`<ul class="ro">${o.anreise[0]?`<li><span>${esc(o.anreise[0].text)}</span></li>`:''}${o.unterkunft.map(u=>`<li><span>${esc(u.name)}${u.ort?', '+esc(u.ort):''}, ${u.naechte} ${u.naechte===1?'Nacht':'Nächte'}</span><strong>${u.nacht?euro(u.naechte*u.nacht):''}</strong></li>`).join('')}<li class="su"><span>Alles zusammen für zwei</span><strong>${euro(Vor.sum(o))}</strong></li></ul>${p.start!==o.start||p.end!==o.end?'<p class="dim">Der Termin hat sich geändert. Die Preise gelten für den alten.</p>':''}<div class="acts"><button type="button" class="line" data-off="${esc(o.id)}">Ganze Recherche ansehen</button></div>`};

// ---------- Einplanen
const openPlan=(id,a,b)=>{for(const x of['match','trip'])if($(x).open)$(x).close();const d=$('plan'),L=places.filter(p=>!dates(p)&&p.status!=='erlebt').sort((x,y)=>hearts(y).length-hearts(x).length||x.title.localeCompare(y.title));const p0=P(id)||null;
 if(p0&&!L.includes(p0))L.unshift(p0);
 d.innerHTML=`<form class="pad" id="pf"><div class="dh"><h2 id="ph">Reise einplanen</h2><button type="button" class="x" data-close aria-label="Schließen">×</button></div>
 <div><label for="pw">Wohin</label><select id="pw"><option value="">Neues Ziel eintippen</option>${L.map(p=>`<option value="${esc(p.id)}" ${p.id===id?'selected':''}>${esc(p.title)}${both(p)?' (wollt ihr beide)':''}</option>`).join('')}</select></div>
 <div id="pnb"><label for="pn">Name</label><input id="pn" maxlength="120" placeholder="Zum Beispiel Wochenende in Triest"></div>
 <div class="two"><div><label for="pa">Los geht’s</label><input id="pa" type="date" required></div><div><label for="pb">Zurück</label><input id="pb" type="date" required></div></div>
 <p class="calc" id="pc"></p><div id="phint"></div><div class="acts"><button class="go" type="submit">Ballon steigen lassen</button></div></form>`;
 const cur=()=>P($('pw').value);
 const upd=()=>{$('pnb').hidden=!!cur();const x=K.parse($('pa').value),y=K.parse($('pb').value),c=$('pc');if(x==null||y==null||y<x){c.textContent='Sucht euch einen Zeitraum aus.';return}
  const u=K.leave(x,y,st()),m=K.parts(x).m,z=cur(),cl=places.find(p=>p!==z&&dates(p)&&dates(p)[0]<=y&&dates(p)[1]>=x);c.innerHTML=`<b>${y-x} ${y-x===1?'Nacht':'Nächte'}, ${u} ${u===1?'Urlaubstag':'Urlaubstage'}</b>${cl?`Überschneidet sich mit ${esc(cl.title)}. `:''}${z?.best?.length?(z.best.includes(m)?`${K.MON[m-1]} ist eine gute Zeit dafür.`:`Schöner wäre es dort: ${monthsText(z.best)}.`):''}`};
 const hint=()=>{const z=cur(),w=K.windows(year,st()).filter(w=>w.a>today&&(z?.best?.length?z.best.includes(K.parts(w.a).m):K.parts(w.a).m===month)).slice(0,5);$('phint').innerHTML=w.length?`<label>Günstige Zeiträume ${year}</label><div class="chips">${w.map(w=>`<button type="button" class="chip" data-w="${w.a},${w.b}">${K.span(w.a,w.b)}: ${w.u} Urlaubstage</button>`).join('')}</div>`:''};
 const setD=(x,y)=>{$('pa').value=K.iso(x);$('pb').value=K.iso(y);upd()};
 if(a!=null)setD(a,b);else if(p0){const e=dates(p0);if(e)setD(...e);else{const bm=(p0.best||[]).filter(m=>K.D(year,m,1)>today),m=bm.includes(month)?month:bm[0];if(m){let x=K.D(year,m,1);while(K.parts(x).w!==6)x++;setD(x,x+(p0.nights||7))}}}
 else{let x=K.D(year,month,1);while(K.parts(x).w!==6)x++;setD(x,x+8)}
 $('pw').onchange=()=>{upd();hint()};$('pb').onchange=upd;$('pa').onchange=()=>{const x=K.parse($('pa').value),y=K.parse($('pb').value);if(x!=null&&(y==null||y<x))$('pb').value=K.iso(x+(cur()?.nights||7));upd()};
 $('phint').onclick=e=>{const w=e.target.closest('[data-w]');if(w)setD(...w.dataset.w.split(',').map(Number))};upd();hint();
 $('pf').onsubmit=async e=>{e.preventDefault();const x=K.parse($('pa').value),y=K.parse($('pb').value),z=cur(),nm=$('pn').value.trim();if(x==null||y==null||y<x)return toast('Zurück kann nicht vor dem Start liegen.');if(!z&&!nm){toast('Wie soll die Reise heißen?');return $('pn').focus()}
  const o={start:K.iso(x),end:K.iso(y)};const ok=z?await patch(z.id,{...o,...(z.status==='gebucht'?{}:{status:'geplant'})}):await create({title:nm,...o,status:'geplant'});if(!ok)return;d.close();const t=K.parts(x);setYear(t.y);month=t.m;location.hash='jahr';drawYear();scrollMonth();toast('Der Ballon steigt')};
 d.showModal()};

// ---------- Einstellungen
$('openset').onclick=()=>{const d=$('set'),v=(k,f)=>esc(cfg[k]?.[f]??'');
 d.innerHTML=`<form class="pad" id="sf"><div class="dh"><h2 id="sh">Einstellungen</h2><button type="button" class="x" data-close aria-label="Schließen">×</button></div>
 <div><label for="s-state">Bundesland für Feiertage</label><select id="s-state">${Object.entries(K.LAND).map(([k,t])=>`<option value="${k}" ${k===st()?'selected':''}>${t}</option>`).join('')}</select></div>
 <div><label for="s-start">Wir starten in</label><input id="s-start" maxlength="60" value="${esc(cfg.start||'')}" placeholder="Eure Stadt"></div>
 ${['p1','p2'].map((k,i)=>`<div class="two"><div><label for="s-${k}n">Person ${i+1}</label><input id="s-${k}n" value="${v(k,'name')}" maxlength="40"></div><div><label for="s-${k}d">Urlaubstage im Jahr</label><input id="s-${k}d" type="number" min="0" max="366" inputmode="numeric" value="${v(k,'days')}"></div></div>`).join('')}
 <div><label for="s-b">Reisebudget im Jahr in €</label><input id="s-b" type="number" min="0" inputmode="numeric" value="${esc(cfg.budget??'')}"></div><div><label for="s-k">Kennen wir schon</label><textarea id="s-k" rows="4" placeholder="Orte mit Komma oder in Zeilen">${esc(cfg.kennen||'')}</textarea><p class="dim">Hier passt auch eine ganze Liste rein. Diese Ziele schlägt die App nicht mehr vor.</p></div><div><label for="s-r">So reisen wir</label><textarea id="s-r" rows="5" placeholder="Was mögt ihr, was nervt euch?">${esc(cfg.profil||'')}</textarea><p class="dim">Claude richtet Vorschläge und Routen danach aus.</p></div><button class="go" type="submit">Speichern</button></form>`;
 $('sf').onsubmit=async e=>{e.preventDefault();const n=i=>$(i).value===''?null:Math.max(0,+$(i).value||0),pp=k=>({name:$(`s-${k}n`).value.trim(),days:n(`s-${k}d`)});if(await write('settings/main',x=>x.set({...cfg,start:$('s-start').value.trim(),kennen:$('s-k').value.trim(),profil:$('s-r').value.trim(),state:$('s-state').value,p1:pp('p1'),p2:pp('p2'),budget:n('s-b')}))){d.close();toast('Gespeichert')}};d.showModal()};

// ---------- Bedienung
const setYear=y=>{year=y;mem('fw-year',y)};
const scrollMonth=()=>{const w=$('pano');w.scrollTo({left:(month-.5)/12*landW-w.clientWidth/2,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'})};
$('yprev').onclick=()=>{setYear(year-1);drawYear()};$('ynext').onclick=()=>{setYear(year+1);drawYear()};
$('q').oninput=drawWall;$('fmatch').onclick=e=>{onlyMatch=!onlyMatch;e.currentTarget.setAttribute('aria-pressed',onlyMatch);drawWall()};
document.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b){if(e.target.tagName==='DIALOG'&&e.target.id!=='crop'){const r=e.target.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)e.target.close()}return}const d=b.dataset;
 if('close'in d)b.closest('dialog').close();else if(d.heart)toggleHeart(d.heart);else if(d.open){if($('akt').open)$('akt').close();openTrip(d.open)}else if(d.akt)openAkt(d.akt);else if(d.go){kind=d.go;mem('fw-kind',kind);topId=null;location.hash='entdecken'}
 else if(d.sa||d.sb){const i=d.sa||d.sb,v=d.sa?'a':'b';setTaste('s',i,tasteOf(uid).s[i]===v?'e':v)}
 else if(d.off)openOffer(d.off);else if(d.resw){const[a,z]=d.resw.split(',').map(Number);openRes({a,b:z})}else if(d.resm){let x=Math.max(K.D(year,month,1),today+7);while(K.parts(x).w!==6)x++;openRes({a:x,b:x+8})}
 else if('plan'in d)openPlan(d.plan);else if(d.planw)openPlan('',...d.planw.split(',').map(Number));
 else if(d.m){month=+d.m;drawYear()}else if(d.mood){moodF=moodF===d.mood?'':d.mood;drawWall();document.querySelector(`[data-mood="${d.mood}"]`)?.focus()}
 else if(d.cat){const z=ZIELE.find(z=>z.id===d.cat);b.disabled=true;const id=await create(fromZ(z),'c-'+z.id);b.disabled=false;if(id){if($('akt').open)$('akt').close();openTrip(id)}}
 else if(d.sug){const s=sugg.find(x=>x.key===d.sug);b.disabled=true;const{key,...o}=s;if(await create(o,key))toast('Hängt an der Wand');drawSugg()}
 else if(b.id==='freset'){moodF='';onlyMatch=false;$('fmatch').setAttribute('aria-pressed',false);$('q').value='';drawWall()}
 else if(b.id==='again'&&uid){await write('seen/'+uid,x=>x.set({no:{}}));$('dmood').value=$('dmonth').value='';topId=null;drawDeck()}});
addEventListener('keydown',e=>{if($('v-entdecken').hidden||document.querySelector('dialog[open]')||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))return;if(e.key==='ArrowRight')vote(1);if(e.key==='ArrowLeft')vote(0)});
const route=()=>{const h=['ideen','entdecken','wir'].includes(location.hash.slice(1))?location.hash.slice(1):'jahr';for(const x of['jahr','ideen','entdecken','wir']){$('v-'+x).hidden=x!==h;const a=document.querySelector(`nav a[href="#${x}"]`);x===h?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current')}render()};
const render=()=>{if(!$('v-jahr').hidden)drawYear();if(!$('v-ideen').hidden)drawWall();if(!$('v-entdecken').hidden){drawDeck();drawSugg()}if(!$('v-wir').hidden)drawWir();if(openId)fillTrip()};
addEventListener('hashchange',()=>{route();scrollTo(0,0)});
const ro=new ResizeObserver(()=>{if(!$('v-jahr').hidden&&Math.max(document.documentElement.clientWidth,1260)!==landW)drawYear()});ro.observe(document.documentElement);

// Eingaben über ein Update der Seite retten
const KEEP=['capin','awish','amonth','anights','q','ownin'];
const start=d=>{for(const i of KEEP)if(d?.[i])$(i).value=d[i];if(d?.sugg)sugg=d.sugg;route();const w=$('pano');w.scrollLeft=(month-.5)/12*landW-w.clientWidth/2;connect()};
const banner=t=>{$('banner').textContent=t||'';$('banner').hidden=!t};
const connect=async()=>{
 const use=n=>window.claude?.use?window.claude.use(n).catch(()=>null):Promise.resolve(null);
 const slow=setTimeout(()=>banner('Eure Daten sind noch nicht da. Die App versucht es weiter.'),10000);
 use('sample').then(s=>sample=s);use('assets').then(a=>assets=a);
 [db,user]=await Promise.all([use('db'),use('user')]);uid=await user?.id?.()??null;
 if(!db){clearTimeout(slow);ready=true;banner('Zum Speichern müsst ihr bei Claude angemeldet sein.');return render()}
 const err=()=>{clearTimeout(slow);ready=true;banner('Die Verbindung ist weg. Ladet die Seite neu, um weiterzuplanen.');render()};
 const who=async()=>{const ids=[...new Set(places.flatMap(hearts).concat(Object.keys(taste)))].filter(i=>i!==uid&&!(i in names));if(!ids.length||!user?.profiles)return;const ps=await user.profiles(ids);for(const i of ids)names[i]=(ps?.[i]?.name||'').split(' ')[0];render()};
 db.collection('places').onSnapshot(s=>{places=s.docs.map(d=>({title:'',...d.data(),id:d.id}));if(!s.metadata?.fromCache||places.length)ready=true;if(!s.metadata?.fromCache){clearTimeout(slow);banner('')}render();who()},err);
 db.collection('taste').onSnapshot(s=>{taste=Object.fromEntries(s.docs.map(d=>[d.id,d.data()]));render();who()},err);
 db.collection('cards').onSnapshot(s=>{cards=s.docs.map(d=>({...d.data(),id:d.id})).sort((a,b)=>(a.at||0)-(b.at||0));render()},err);
 db.collection('offers').onSnapshot(s=>{offers=s.docs.map(d=>({...Vor.norm(d.data()),fuer:String(d.data().fuer||''),id:d.id}));render()},err);
 db.doc('settings/known').onSnapshot(s=>{known=Object.fromEntries(Object.entries(s.data()?.k||{}).filter(([,v])=>v));render()},err);
 db.doc('settings/main').onSnapshot(s=>{cfg=s.data()||{};render()},err);
 if(uid)db.doc('seen/'+uid).onSnapshot(s=>{seen=Object.fromEntries(Object.entries(s.data()?.no||{}).filter(([,v])=>v));render()},err)};
const hot=window.claude?.hot;hot?.snapshot?.(()=>({...Object.fromEntries(KEEP.map(i=>[i,$(i).value])),sugg}));
hot?.ready?hot.ready(start):start(hot?.data??{});
}
