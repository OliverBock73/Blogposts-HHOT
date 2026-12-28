// Durchgerechnete Reisevorschläge: Daten säubern, anzeigen, von Claude recherchieren lassen.
{
const s=(x,n=400)=>x==null||typeof x==='object'?'':String(x).trim().slice(0,n),eu=x=>{const n=Math.round(+x);return Number.isFinite(n)&&n>0?n:0},arr=x=>Array.isArray(x)?x:[];
const url=u=>{try{const x=new URL(String(u));return x.protocol==='https:'?x.href:''}catch{return''}};
const KO=[['anreise','Anreise'],['mobil','Unterwegs vor Ort'],['unterkunft','Unterkunft'],['essen','Essen und Trinken'],['erleben','Erlebnisse']];
// Alles aus der Datenbank oder von Claude läuft hier durch, bevor es angezeigt wird.
const norm=o=>{o=o||{};const k=o.kosten||{},u=arr(o.unterkunft).filter(x=>x?.name).slice(0,6).map(x=>({name:s(x.name,120),ort:s(x.ort,80),naechte:eu(x.naechte),nacht:eu(x.nacht),belegt:x.belegt===true,text:s(x.text),url:url(x.url)}));
 const li=(a,n)=>arr(a).filter(x=>x?.text).slice(0,n).map(x=>({text:s(x.text,500),preis:eu(x.preis),belegt:x.belegt===true,url:url(x.url)}));
 const us=u.reduce((a,x)=>a+x.naechte*x.nacht,0),kosten=Object.fromEntries(KO.map(([i])=>[i,eu(k[i])]));if(us)kosten.unterkunft=us;
 return{ziel:s(o.ziel,60),title:s(o.title,100),land:s(o.land,100),start:s(o.start,10),end:s(o.end,10),kurz:s(o.kurz,600),anreise:li(o.anreise,6),unterkunft:u,erleben:li(o.erleben,8),tage:arr(o.tage).map(x=>s(x,400)).filter(Boolean).slice(0,16),kosten,kostenHinweis:s(o.kostenHinweis,500),haken:s(o.haken,500),buchen:s(o.buchen,400),quellen:arr(o.quellen).map(x=>({t:s(x?.t,120),u:url(x?.u)})).filter(x=>x.u).slice(0,12),stand:s(o.stand,10),ab:s(o.ab,60),scene:s(o.scene,20),at:+o.at||0}};
const sum=o=>KO.reduce((a,[k])=>a+(o.kosten[k]||0),0);
const FORM=`{"title":"kurzer Name der Reise","land":"Region, Land","start":"JJJJ-MM-TT","end":"JJJJ-MM-TT","kurz":"1 bis 2 Sätze, warum dort und warum dann","anreise":[{"text":"konkrete Verbindung mit Anbieter, Dauer und Umstiegen","preis":Zahl,"belegt":true oder false,"url":"https"}],"unterkunft":[{"name":"echtes Haus","ort":"Ort","naechte":Zahl,"nacht":Preis pro Nacht für zwei,"belegt":true oder false,"text":"ein Satz","url":"https"}],"erleben":[{"text":"konkret, mit Öffnung oder Ruhetag","preis":Zahl,"belegt":true oder false,"url":"https"}],"tage":["Sa 1.5.: ein Satz", ...],"kosten":{"anreise":Zahl,"mobil":Zahl,"unterkunft":Zahl,"essen":Zahl,"erleben":Zahl},"kostenHinweis":"was belegt ist, was geschätzt ist, was am stärksten schwankt","haken":"der ehrliche Nachteil","buchen":"was zuerst gebucht werden muss und bis wann","quellen":[{"t":"Kurztitel","u":"https"}],"scene":"Motiv"}`;
window.Vor={KO,norm,sum,FORM};
}
