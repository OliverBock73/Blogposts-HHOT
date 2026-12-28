// Datum als Tagesnummer (UTC), damit Zeitzonen und Sommerzeit nichts verschieben.
{
const D=(y,m,d)=>Date.UTC(y,m-1,d)/864e5;
const parse=s=>/^\d{4}-\d\d-\d\d$/.test(s||'')?D(...s.split('-').map(Number)):null;
const iso=n=>new Date(n*864e5).toISOString().slice(0,10);
const parts=n=>{const t=new Date(n*864e5);return{y:t.getUTCFullYear(),m:t.getUTCMonth()+1,d:t.getUTCDate(),w:t.getUTCDay()}};
const easter=y=>{const a=y%19,b=Math.floor(y/100),c=y%100,d=b>>2,e=b%4,g=Math.floor((8*b+13)/25),h=(19*a+b-d-g+15)%30,i=c>>2,k=c%4,l=(32+2*e+2*i-h-k)%7,m=Math.floor((a+11*h+22*l)/451),q=h+l-7*m+114;return D(y,Math.floor(q/31),q%31+1)};
const LAND={'':'Nur bundesweite Feiertage',BW:'Baden-Württemberg',BY:'Bayern',BE:'Berlin',BB:'Brandenburg',HB:'Bremen',HH:'Hamburg',HE:'Hessen',MV:'Mecklenburg-Vorpommern',NI:'Niedersachsen',NW:'Nordrhein-Westfalen',RP:'Rheinland-Pfalz',SL:'Saarland',SN:'Sachsen',ST:'Sachsen-Anhalt',SH:'Schleswig-Holstein',TH:'Thüringen'};
const memo={};
const holidays=(y,s='')=>memo[y+s]??=(()=>{
 const e=easter(y),M=new Map(),a=(n,t)=>M.set(n,t),i=l=>l.split(' ').includes(s);
 a(D(y,1,1),'Neujahr');if(i('BW BY ST'))a(D(y,1,6),'Heilige Drei Könige');if(i('BE MV'))a(D(y,3,8),'Frauentag');
 a(e-2,'Karfreitag');a(e+1,'Ostermontag');a(D(y,5,1),'Tag der Arbeit');a(e+39,'Christi Himmelfahrt');a(e+50,'Pfingstmontag');
 if(i('BW BY HE NW RP SL'))a(e+60,'Fronleichnam');if(i('SL BY'))a(D(y,8,15),s==='BY'?'Mariä Himmelfahrt (je nach Gemeinde)':'Mariä Himmelfahrt');
 if(i('TH'))a(D(y,9,20),'Weltkindertag');a(D(y,10,3),'Tag der Einheit');if(i('BB HB HH MV NI SN ST SH TH'))a(D(y,10,31),'Reformationstag');
 if(i('BW BY NW RP SL'))a(D(y,11,1),'Allerheiligen');if(i('SN')){let n=D(y,11,22);while(parts(n).w!==3)n--;a(n,'Buß- und Bettag')}
 a(D(y,12,25),'1. Weihnachtstag');a(D(y,12,26),'2. Weihnachtstag');return M})();
const hol=(n,s)=>holidays(parts(n).y,s).get(n);
const free=(n,s)=>{const w=parts(n).w;return w===0||w===6||!!hol(n,s)};
const leave=(a,b,s)=>{let c=0;for(let n=a;n<=b;n++)if(!free(n,s))c++;return c};
// Lohnende Fenster: Blöcke zwischen zwei Arbeitstagen, die durch Feiertage mindestens doppelt so lang sind wie der Einsatz.
const windows=(y,s)=>{const out=[];
 for(let a=D(y,1,1)-5;a<=D(y,12,31);a++){if(!free(a,s)||free(a-1,s))continue;
  for(let b=a+2;b<a+17;b++){if(!free(b,s)||free(b+1,s))continue;
   const u=leave(a,b,s),len=b-a+1,names=[];if(u>9)break;
   for(let n=a;n<=b;n++){const h=hol(n,s),w=parts(n).w;if(h&&w%6)names.push(h)}
   if(!names.length||len<4||(u&&len/u<2))continue;out.push({a,b,u,len,names})}}
 // kein Fenster zeigen, das ein anderes mit gleichem oder kleinerem Einsatz umschließt
 return out.filter(x=>!out.some(z=>z!==x&&z.a<=x.a&&z.b>=x.b&&z.u<=x.u)).sort((p,q)=>p.a-q.a||p.b-q.b)};
window.Kal={D,parse,iso,parts,easter,LAND,holidays,free,leave,windows,
 MON:['Januar','Februar','März','April','Mai','Juni','Juli','August','September','Oktober','November','Dezember'],
 span(a,b){const p=parts(a),q=parts(b),f=x=>`${x.d}. ${Kal.MON[x.m-1].slice(0,3)}`;return p.m===q.m&&p.y===q.y?`${p.d}. bis ${f(q)}`:`${f(p)} bis ${f(q)}`}};
}
