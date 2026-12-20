(function(){
'use strict';
var H=3600e3, IST=5.5*H;
var DAYS=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
var D3=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
var M3=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

var CITY={name:'New Delhi',names:['New Delhi','Gurgaon','Noida'],hoodsBy:{'New Delhi':['Hauz Khas','Khan Market','Connaught Place','Saket','Greater Kailash','Defence Colony'],'Gurgaon':['Cyber Hub','Golf Course Road','Sector 29','MG Road','Sushant Lok','Udyog Vihar'],'Noida':['Sector 18','Sector 62','Sector 50','Sector 137','Sector 126','Sector 104']},langs:['English','Hindi']};

var FORMATS=[
  {id:'dinner',name:'Sunday Dinner',en:'Dinner',dow:0,h:20,m:0,size:6,price:1999,hours:2.5,close:24,rev:3,place:'restaurant'}
];
var FM={}; FORMATS.forEach(function(f){FM[f.id]=f;});

var PROMPTS=[
  'Ask about a train journey that went wrong in the best way',
  'Where is the best meal near a railway station?',
  'What would you do with a free year?',
  'Which lane in your city has the best story?',
  'Why did you stay, or why did you come back?',
  'What is the 6 AM habit you cannot give up?',
  'Chai or coffee, and what does that say about you?',
  'What did you eat last that you would cross the city for?'
];

var DIETS=[['veg','Vegetarian'],['egg','Eggetarian'],['nonveg','Non-vegetarian'],['jain','Jain'],['vegan','Vegan']];
var DIET_ADJ={veg:'vegetarian',egg:'eggetarian',nonveg:'non-veg',jain:'Jain',vegan:'vegan'};
var AGES=['20–30','30–40','40–50'];
var AGE_N={'20–30':[22,24,26,28,29],'30–40':[31,33,35,37,39],'40–50':[41,43,45,47,49]};
var SAMPLE_MIXED=[
  {n:'Aarav',j:'Product designer',q:'a train journey that went wrong in the best way'},
  {n:'Meera',j:'Doctor',q:'the last book she finished in one sitting'},
  {n:'Farhan',j:'Software engineer',q:'the best meal he has had near a railway station'},
  {n:'Gurleen',j:'Entrepreneur',q:'why she moved back after five years away'},
  {n:'Lakshmi',j:'Architect',q:'the 6 AM habit she cannot give up'}
];
var SAMPLE_WOMEN=[
  {n:'Meera',j:'Doctor',q:'the last book she finished in one sitting'},
  {n:'Gurleen',j:'Entrepreneur',q:'why she moved back after five years away'},
  {n:'Lakshmi',j:'Architect',q:'the 6 AM habit she cannot give up'},
  {n:'Ananya',j:'Lawyer',q:'a trip she took alone'},
  {n:'Zoya',j:'Photographer',q:'her side project nobody asked for'}
];

/* ---------- helpers ---------- */
function $(id){return document.getElementById(id);}
function pd(t){var d=new Date(t+IST);return {dow:d.getUTCDay(),d:d.getUTCDate(),mo:d.getUTCMonth(),h:d.getUTCHours(),m:d.getUTCMinutes()};}
function tm(t){var p=pd(t);return (p.h%12||12)+':'+String(p.m).padStart(2,'0')+' '+(p.h<12?'AM':'PM');}
function tmShort(t){var p=pd(t);return (p.h%12||12)+(p.m?':'+String(p.m).padStart(2,'0'):'')+' '+(p.h<12?'AM':'PM');}
function short(t){var p=pd(t);return D3[p.dow]+' '+p.d+' '+M3[p.mo];}
function dt(t){return short(t)+', '+tm(t);}
function long(t){var p=pd(t);return DAYS[p.dow]+' '+p.d+' '+M3[p.mo]+', '+tm(t);}
function whenLine(f){return DAYS[f.dow]+'s, '+tm(Date.UTC(2026,0,1,f.h,f.m)-IST);}
function reduced(){return window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;}

function slots(f,n){
  var now=Date.now(), ist=new Date(now+IST);
  var y=ist.getUTCFullYear(), mo=ist.getUTCMonth(), d=ist.getUTCDate(), out=[];
  for(var i=0;out.length<n&&i<70;i++){
    var t=Date.UTC(y,mo,d+i,f.h,f.m)-IST;
    if(new Date(t+IST).getUTCDay()!==f.dow) continue;
    if(t-f.close*H<=now) continue;
    out.push(t);
  }
  return out;
}

/* ---------- state ---------- */
var KEY='socialfuel.v1';
var S={format:'dinner',slot:null,step:1,max:1,
  diet:'veg',halal:false,langs:['English','Hindi'],table:'mixed',age:'20–30',city:'New Delhi',alcohol:'either',areas:[],
  consent:false,d:{name:'',age:'',gender:'',job:'',phone:'',email:'',insta:'',ecName:'',ecPhone:''},touched:{},utr:'',booked:null,preview:false,cancelArm:false,focusId:null,enter:false,burst:false,stampPop:false};
var firstArt=true, enterT=null, artKey='';

function save(){
  try{localStorage.setItem(KEY,JSON.stringify({format:S.format,slot:S.slot,diet:S.diet,halal:S.halal,langs:S.langs,table:S.table,age:S.age,city:S.city,alcohol:S.alcohol,areas:S.areas,d:S.d,booked:S.booked}));}catch(e){}
}
function load(){
  var o=null;
  try{o=JSON.parse(localStorage.getItem(KEY)||'null');}catch(e){}
  if(!o||typeof o!=='object') return;
  if(FM[o.format]) S.format=o.format;
  if(typeof o.slot==='number') S.slot=o.slot;
  if(DIETS.some(function(d){return d[0]===o.diet;})) S.diet=o.diet;
  S.halal=false;
  if(Array.isArray(o.langs)){var l=o.langs.filter(function(x){return CITY.langs.indexOf(x)>-1;}).slice(0,3); if(l.length) S.langs=l;}
  if(o.table==='women'||o.table==='mixed') S.table=o.table;
  if(AGES.indexOf(o.age)>-1) S.age=o.age;
  if(o.alcohol==='none'||o.alcohol==='either') S.alcohol=o.alcohol;
  if(CITY.names.indexOf(o.city)>-1) S.city=o.city;
  if(Array.isArray(o.areas)) S.areas=o.areas.filter(function(a){return hoodsOf(S.city).indexOf(a)>-1;});
  if(o.d&&typeof o.d==='object'){
    Object.keys(S.d).forEach(function(k){if(typeof o.d[k]==='string') S.d[k]=o.d[k].slice(0,80);});
    if(GENDERS.every(function(g){return g[0]!==S.d.gender;})) S.d.gender='';
    if(V.age(S.d.age)) S.age=bandFor(+S.d.age);
  }
  var b=o.booked;
  if(b&&typeof b.t==='number'&&b.t>Date.now()&&FM[b.fmt]&&typeof b.code==='string'&&detailsValid()){
    S.booked={t:b.t,fmt:b.fmt,code:b.code,paid:!!b.paid,utr:typeof b.utr==='string'?b.utr.slice(0,12):''};
    S.step=4;S.max=4;
  }
}
function ensureSlot(){
  if(S.booked) return;
  var list=slots(FM[S.format],3);
  if(list.indexOf(S.slot)<0) S.slot=list[0];
}
function cur(){
  if(S.booked){var b=S.booked;return {f:FM[b.fmt],t:b.t};}
  return {f:FM[S.format],t:S.slot};
}
function hoodsOf(c){return CITY.hoodsBy[c]||[];}
function dietLabel(){var d=DIETS.filter(function(x){return x[0]===S.diet;})[0];return d?d[1]:'';}
function joinOr(a){return a.length<2?a.join(''):a.slice(0,-1).join(', ')+' or '+a[a.length-1];}

/* ---------- rendering ---------- */
function clockHTML(t){
  var L={d:'days',h:'hrs',m:'min',s:'sec'};
  return '<div class="clock" role="timer" data-target="'+t+'">'+['d','h','m','s'].map(function(u){
    return '<div class="unit"><span class="num" data-u="'+u+'">00</span><span class="lab">'+L[u]+'</span></div>';
  }).join('')+'</div>';
}
function tick(){
  var now=Date.now();
  document.querySelectorAll('.clock').forEach(function(c){
    var s=Math.floor(Math.max(0,+c.getAttribute('data-target')-now)/1000);
    var v={d:Math.floor(s/86400),h:Math.floor(s%86400/3600),m:Math.floor(s%3600/60),s:s%60};
    c.querySelectorAll('[data-u]').forEach(function(el){el.textContent=String(v[el.getAttribute('data-u')]).padStart(2,'0');});
  });
}

function seatsSVG(f,t,booked){
  var n=f.size,cx=220,cy=220,R=108,g='',steam='',bub='',emb='',k;
  for(var i=0;i<n;i++){
    var a=90+i*360/n,rad=a*Math.PI/180,x=cx+R*Math.cos(rad),y=cy+R*Math.sin(rad),mine=i===0;
    var xs=x.toFixed(1),ys=y.toFixed(1);
    if(mine&&!booked){
      g+='<g class="seat you-seat" id="seat-you" role="button" tabindex="0" data-act="scroll-book" aria-label="Open seat. Go to booking" style="--i:'+i+'"><circle cx="'+xs+'" cy="'+ys+'" r="38" class="pulse"/><circle cx="'+xs+'" cy="'+ys+'" r="38" class="seat-empty"/><text x="'+xs+'" y="'+(y+5).toFixed(1)+'" text-anchor="middle" class="seat-txt">YOU</text></g>';
    }else{
      g+='<g class="seat" style="--i:'+i+'"><g transform="translate('+xs+' '+ys+') rotate('+(a+90)+')"><circle r="36" class="plate"/><circle r="28" class="plate-ring"/><circle cx="-15" cy="-11" r="8" class="katori"/><circle cx="15" cy="-11" r="8" class="katori"/><circle cx="0" cy="-21" r="7" class="katori"/><circle cx="0" cy="9" r="10" class="roti"/></g>'+(mine?'<circle cx="'+xs+'" cy="'+ys+'" r="42" class="mine-ring"/>':'')+'</g>';
      steam+='<g transform="translate('+xs+' '+(y-34).toFixed(1)+')"><path class="steam" style="--sd:'+((i*0.8)%3).toFixed(1)+'s" d="M-8 0c-7-8 7-14 0-22"/><path class="steam" style="--sd:'+((i*0.8+1.4)%3).toFixed(1)+'s" d="M7 2c-7-8 7-14 0-22"/></g>';
    }
    if(i%2===0){
      var b=(a+180/n)*Math.PI/180;
      bub+='<g transform="translate('+(cx+172*Math.cos(b)).toFixed(1)+' '+(cy+172*Math.sin(b)).toFixed(1)+')"><g class="bub" style="--bd:'+(i*0.6).toFixed(1)+'s"><circle r="13" class="bub-bg"/><circle cx="-5" r="1.8" class="bub-dot"/><circle r="1.8" class="bub-dot"/><circle cx="5" r="1.8" class="bub-dot"/></g></g>';
    }
  }
  for(k=0;k<14;k++){
    emb+='<circle class="ember" cx="'+(110+(k*53)%220)+'" cy="'+(250+(k*37)%70)+'" r="'+(1.4+(k%3)*0.7).toFixed(1)+'" style="--ed:'+(5+k%4)+'s;--el:'+((k*0.47)%5).toFixed(1)+'s;--ex:'+((k%2?1:-1)*(8+k*2))+'px"/>';
  }
  var p=pd(t);
  return '<svg viewBox="0 0 440 440" role="group" aria-label="A round table seen from above with '+n+' steel thalis laid out, one seat for you">'
    +'<defs><radialGradient id="tg"><stop offset="0" stop-color="#FF6A13" stop-opacity=".55"/><stop offset="1" stop-color="#FF6A13" stop-opacity="0"/></radialGradient>'
    +'<linearGradient id="sw" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#FF8A3D" stop-opacity="0"/><stop offset="1" stop-color="#FF8A3D" stop-opacity=".42"/></linearGradient></defs>'
    +'<circle cx="220" cy="220" r="214" class="halo"/><circle cx="220" cy="220" r="198" class="halo-ring"/>'
    +'<circle cx="220" cy="220" r="150" class="table-top"/>'
    +'<circle cx="220" cy="220" r="150" class="tglow"/>'
    +'<path class="sweep" d="M220 220 L370 220 A150 150 0 0 1 334.9 316.4 Z"/>'
    +'<circle cx="220" cy="220" r="141" class="table-rim"/>'
    +'<circle cx="220" cy="220" r="146" class="comet"/><circle cx="220" cy="220" r="146" class="comet b"/>'
    +'<circle cx="220" cy="220" r="44" class="hub"/><text x="220" y="215" text-anchor="middle" class="hub-t">'+D3[p.dow].toUpperCase()+'</text><text x="220" y="235" text-anchor="middle" class="hub-t">'+tmShort(t)+'</text>'
    +'<g class="orbit"><circle cx="282" cy="220" r="3"/><circle cx="158" cy="220" r="2"/></g><g class="orbit b"><circle cx="220" cy="146" r="2.5"/></g>'
    +emb+g+steam+bub+'</svg>';
}


/* ---------- hero: the reveal ---------- */
var PPL=SAMPLE_MIXED.concat([SAMPLE_WOMEN[3],SAMPLE_WOMEN[4]]);
var HUES=[24,36,12,44,30,18,50];
var VEN=[['Perch Cafe','Table for six · short walk from the Metro']];
var FLOATS=['Chai or coffee?','Best meal near a railway station?','A free year. What would you do?','Which Delhi lane has a story?'];
var RV={k:0,sel:-1,s:'locked',t:0,f:null,booked:false,auto:0,openT:0,touched:false};
function rvWords(str){var n=0;return str.split(' ').map(function(w){return '<span class="x-wd">'+w.split('').map(function(c){return '<span class="x-ch" style="--c:'+(n++)+'">'+esc(c)+'</span>';}).join('')+'</span>';}).join(' ');}
function rvPerson(j){return PPL[(RV.k*2+j)%PPL.length];}
function revealHTML(f,t,booked){
  RV.f=f;RV.t=t;RV.booked=booked;RV.s='locked';RV.sel=-1;
  var p=pd(t),fl='',em='',k;
  fl='<div class="x-sign" aria-hidden="true"><div class="x-chain"><i></i><i></i></div><div class="x-plaque"><svg viewBox="0 0 32 32"><path d="M7 13h15v6a6 6 0 0 1-6 6h-3a6 6 0 0 1-6-6z"/><path d="M22 15h2a3 3 0 0 1 0 6h-2"/><path class="st" d="M12 9c-1.5-1.5 1.5-2.5 0-4"/><path class="st st2" d="M17 9c-1.5-1.5 1.5-2.5 0-4"/></svg><b>PERCH</b><span>Cafe</span></div></div>';
  for(k=0;k<12;k++) em+='<i class="x-em" aria-hidden="true" style="--x:'+(8+k*7.5)+'%;--d:'+(5+k%4)+'s;--l:'+((k*.6)%5).toFixed(1)+'s;--s:'+(3+k%3*2)+'px"></i>';
  return '<div class="x-rvl" data-s="locked"><div class="x-sun" aria-hidden="true"></div>'+em+fl
   +'<div class="x-wrap"><div class="x-phone" role="group" aria-label="Sample reveal screen for tonight’s table">'
   +'<div class="x-top"><span>'+D3[p.dow].toUpperCase()+' · '+tmShort(t)+'</span><span><i></i><em id="x-live"></em></span></div>'
   +'<div class="x-venue"><div class="x-lock" aria-hidden="true"><svg viewBox="0 0 56 56"><circle class="x-lk-t" cx="28" cy="28" r="24"/><circle class="x-lk-p" cx="28" cy="28" r="24"/><g class="x-i-lock"><rect x="19" y="26" width="18" height="14" rx="3"/><path d="M23 26v-4a5 5 0 0 1 10 0v4"/></g><g class="x-i-pin"><path d="M28 41s8-6.5 8-13a8 8 0 0 0-16 0c0 6.5 8 13 8 13z"/><circle cx="28" cy="28" r="3"/></g></svg></div>'
   +'<div><p class="x-vl">Tonight’s venue</p><h3 class="x-vn" id="x-vn"></h3><p class="x-vm" id="x-vm"></p></div></div>'
   +'<ul class="x-ppl" id="x-ppl"></ul><p class="x-q" id="x-q" aria-live="polite"></p><div class="x-act" id="x-act"></div><div class="x-sp" id="x-sp" aria-hidden="true"></div>'
   +'</div></div></div>';
}
function rvQ(pop){
  var q=$('x-q'); if(!q) return;
  if(RV.s!=='open') q.innerHTML='<b>Locked</b>Tap reveal to see who is at your table.';
  else if(RV.sel<0) q.innerHTML='<b>Your table</b>Tap anyone to see what they would love to be asked.';
  else{var P=rvPerson(RV.sel);q.innerHTML='<b>'+esc(P.n)+' · '+esc(P.j)+'</b>Ask about '+esc(P.q)+'.';}
  if(pop){q.classList.remove('pop');void q.offsetWidth;q.classList.add('pop');}
}
function paintReveal(){
  var r=document.querySelector('#art .x-rvl'); if(!r) return;
  var open=RV.s==='open',v=VEN[RV.k%VEN.length],hide=tmShort(RV.t-RV.f.rev*H),h='',j;
  r.setAttribute('data-s',RV.s);
  $('x-live').textContent=open?'Sample reveal':'Reveals at '+hide;
  $('x-vn').innerHTML=open?rvWords(v[0]):'Hidden until '+hide;
  $('x-vm').textContent=open?v[1]:'Venue and names appear together';
  for(j=0;j<5;j++){
    var P=rvPerson(j);
    h+='<li><button type="button" class="x-pp'+(RV.sel===j?' on':'')+'" data-p="'+j+'" style="--i:'+j+';--h:'+HUES[PPL.indexOf(P)]+'"'+(open?' aria-pressed="'+(RV.sel===j)+'"':' disabled')+'><span class="x-av"><span class="x-ini">'+esc(P.n.charAt(0))+'</span><span class="x-qm">?</span></span><span class="x-pn">'+(open?esc(P.n):'Guest '+(j+1))+'</span><span class="x-pj">'+(open?esc(P.j):'Hidden')+'</span></button></li>';
  }
  h+='<li><button type="button" class="x-pp you'+(RV.booked?' held':'')+'" data-act="scroll-book" style="--i:5" aria-label="'+(RV.booked?'Your seat. Go to booking':'Open seat. Go to booking')+'"><span class="x-av yv">'+(RV.booked?'✓':'+')+'</span><span class="x-pn">You</span><span class="x-pj">'+(RV.booked?'Seat held':'Open seat')+'</span></button></li>';
  $('x-ppl').innerHTML=h;
  $('x-act').innerHTML=open?'<button class="btn sm" type="button" data-act="scroll-book">'+(RV.booked?'See my booking':'Take the open seat')+'</button><button class="btn sm ghost" type="button" data-rv="shuffle">Shuffle table</button>':'<button class="btn sm" type="button" data-rv="open">Reveal tonight’s table</button>';
  rvQ(false);
}
function rvSparks(){
  var s=$('x-sp'); if(!s||reduced()) return; var h='',i,a,d;
  for(i=0;i<18;i++){a=Math.random()*6.283;d=70+Math.random()*90;h+='<i style="--dx:'+(Math.cos(a)*d).toFixed(0)+'px;--dy:'+(Math.sin(a)*d).toFixed(0)+'px;--r:'+(Math.random()*360|0)+'deg"></i>';}
  s.innerHTML=h; setTimeout(function(){s.innerHTML='';},1100);
}
function rvFocus(sel){var b=$('x-act')&&$('x-act').querySelector(sel); if(b) b.focus({preventScroll:true});}
function rvOpen(user){
  if(RV.s!=='locked') return;
  var r=document.querySelector('#art .x-rvl'); if(!r) return;
  RV.s='opening'; r.setAttribute('data-s','opening');
  var b=$('x-act').querySelector('button'); if(b){b.disabled=true;b.textContent='Revealing…';}
  clearTimeout(RV.openT);
  RV.openT=setTimeout(function(){RV.s='open';paintReveal();rvSparks();if(user) rvFocus('button');},reduced()?0:1100);
}
function rvShuffle(){RV.k=(RV.k+1)%PPL.length;RV.sel=-1;RV.s='open';paintReveal();rvSparks();rvFocus('[data-rv="shuffle"]');}
function rvSelect(j){
  RV.sel=j;
  [].forEach.call(document.querySelectorAll('#x-ppl .x-pp[data-p]'),function(b){var on=+b.getAttribute('data-p')===j;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on);});
  rvQ(true);
}
function initReveal(){
  clearTimeout(RV.auto);clearTimeout(RV.openT);
  paintReveal();
  if(reduced()){RV.s='open';paintReveal();return;}
  if(!RV.touched) RV.auto=setTimeout(function(){rvOpen(false);},RV.booked?600:2600);
}

function renderHero(){
  var c=cur();
  $('next').innerHTML='<p class="next-label">'+(S.booked?'Your ':'Next ')+c.f.en.toLowerCase()+' table in '+S.city+' sits down in</p>'+clockHTML(c.t)+'<p class="next-when">'+long(c.t)+' IST</p>';
  var key=(S.booked?'b':'o')+c.t;
  if(key!==artKey){
    artKey=key;
    $('art').className='art'+(firstArt?' intro':'');
    $('art').innerHTML=revealHTML(c.f,c.t,!!S.booked)+'<figcaption class="art-cap">'+(S.booked?'You are in. This is the screen you get three hours before dinner.':'A sample of the reveal you get three hours before dinner. Give it a tap.')+'</figcaption>';
    initReveal();
    firstArt=false;
  }
}

function stepsHTML(){
  var names=['Night','You','Seat','Reserve'];
  return names.map(function(n,i){
    var k=i+1,cls=S.booked?'done':(k===S.step?'cur':(k<S.step?'done':''));
    var can=!S.booked&&k<=S.max;
    return '<li class="'+cls+'"><button type="button" id="step-'+k+'" data-act="goto" data-step="'+k+'"'+(can?'':' disabled')+(k===S.step&&!S.booked?' aria-current="step"':'')+'><span class="sn">'+k+'</span><span>'+n+'</span></button></li>';
  }).join('');
}

function s1(){
  var f=FM[S.format],sl=slots(f,3);
  return '<h3 class="step-title" id="step-title" tabindex="-1">Pick your Sunday</h3>'
  +'<ul class="facts" style="margin-bottom:24px"><li><span>Dinner</span><span>Table of '+f.size+' strangers</span></li><li><span>Starts</span><span>'+whenLine(f)+'</span></li><li><span>Seat fee</span><span>'+inr(f.price)+'</span></li></ul>'
  +'<fieldset class="fs"><legend>Night</legend><div class="chips">'+sl.map(function(t,i){
    return '<label class="chip" for="slot-'+i+'"><input type="radio" name="slot" id="slot-'+i+'" value="'+t+'"'+(S.slot===t?' checked':'')+'><span>'+short(t)+'</span></label>';
  }).join('')+'</div><p class="hint">Seats close '+dt(S.slot-f.close*H)+'. Cancel free until then.</p></fieldset>';
}

var WA_NUMBER='919315019258',EMAIL='Sarthak@socialfuel.in';
function inr(n){return '₹'+Number(n).toLocaleString('en-IN');}
function waHTML(b,f){
  return '<div class="pay"><p class="mono-l">Last step · Send on WhatsApp</p>'
  +'<p>We opened WhatsApp in a new tab with all your details and selections ready to send. Tap <strong>Send</strong> in WhatsApp to request your seat. We will confirm it there.</p>'
  +'<div class="actions"><button class="btn" type="button" data-act="wa">Open WhatsApp again</button></div>'
  +'<p class="hint">If WhatsApp did not open, tap the button above. Your booking ref is <strong>'+b.code+'</strong>.</p></div>';
}
function waMessage(b,f){
  var g=GENDERS.filter(function(x){return x[0]===S.d.gender;})[0],d=S.d;
  return ['Hi Social Fuel! I would like to book a seat.','',
    'Booking ref: '+b.code,
    'Format: '+f.name+' ('+f.size+' seats)',
    'City: '+S.city,
    'Night: '+long(b.t),
    'Seat fee: '+inr(f.price),'',
    'Name: '+d.name.trim(),'Age: '+d.age.trim(),'Gender: '+(g?g[1]:'-'),'Profession: '+d.job.trim(),
    'Mobile: '+fmtPhone(d.phone),'Email: '+d.email.trim(),'Instagram: '+(d.insta.trim()?'@'+d.insta.trim().replace(/^@/,''):'-'),
    'Emergency contact: '+d.ecName.trim()+' '+fmtPhone(d.ecPhone),'',
    'Table: '+(S.table==='women'?'Women only':'Mixed'),
    'Age band: '+S.age,
    'Food: '+dietLabel()+(S.halal?', halal':''),
    'Alcohol: '+(S.alcohol==='none'?'No alcohol at my table':'Fine either way'),
    'Languages: '+S.langs.join(', '),
    'Areas: '+(S.areas.length?S.areas.join(', '):'Anywhere in '+S.city)].join('\n');
}
function waLink(b,f){return 'https://wa.me/'+WA_NUMBER+'?text='+encodeURIComponent(waMessage(b,f));}
function buildQR(){ return;
  /* UPI QR removed */
  var el=$('upi-qr'); if(!el||el.querySelector('canvas,img')||!window.QRCode) return;
  el.innerHTML='';
  new QRCode(el,{text:el.getAttribute('data-link'),width:176,height:176,colorDark:'#000000',colorLight:'#ffffff',correctLevel:QRCode.CorrectLevel.M});
}
var GENDERS=[['woman','Woman'],['man','Man'],['nonbinary','Non-binary'],['na','Prefer not to say']];
function esc(v){return String(v).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function normPhone(v){var d=String(v||'').replace(/\D/g,'');if(d.length===12&&d.indexOf('91')===0)d=d.slice(2);else if(d.length===11&&d[0]==='0')d=d.slice(1);return d;}
function bandFor(n){return n<=30?AGES[0]:(n<=40?AGES[1]:AGES[2]);}
var V={
  name:function(v){v=String(v).trim();return v.length>=2&&!/\d/.test(v);},
  age:function(v){v=String(v).trim();return /^\d{2}$/.test(v)&&+v>=18;},
  gender:function(v){return GENDERS.some(function(g){return g[0]===v;});},
  job:function(v){return String(v).trim().length>=2;},
  phone:function(v){return /^[6-9]\d{9}$/.test(normPhone(v));},
  email:function(v){return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(v).trim());},
  insta:function(v){v=String(v).trim();return v===''||/^@?[A-Za-z0-9._]{1,30}$/.test(v);},
  ecName:function(v){return String(v).trim().length>=2;},
  ecPhone:function(v){return V.phone(v)&&normPhone(v)!==normPhone(S.d.phone);}
};
var ORDER=['name','age','gender','job','phone','email','insta','ecName','ecPhone'];
function msgFor(k,v){
  if(k==='age'&&/^\d+$/.test(String(v).trim())&&+v<18) return 'You must be 18 or older to join a table.';
  return {name:'Enter your name.',age:'Enter your age as two digits.',gender:'Pick one option.',job:'Tell us what you do. It shows at the reveal.',phone:'Enter a 10-digit Indian mobile number.',email:'Enter a valid email address.',insta:'Use letters, numbers, dots and underscores only.',ecName:'Enter your contact’s name.',ecPhone:'Enter a 10-digit mobile number that is not your own.'}[k];
}
function detailsValid(){return ORDER.every(function(k){return V[k](S.d[k]);});}
function firstInvalid(){for(var i=0;i<ORDER.length;i++){if(!V[ORDER[i]](S.d[ORDER[i]])) return ORDER[i];}return null;}
function fmtPhone(v){var d=normPhone(v);return '+91 '+d.slice(0,5)+' '+d.slice(5);}
function field(k,label,o){
  o=o||{};var v=S.d[k]||'',bad=S.touched[k]&&!V[k](v);
  return '<div class="field'+(o.wide?' wide':'')+'"><label for="f-'+k+'">'+label+(o.opt?'<i>optional</i>':'')+'</label>'
  +'<div class="inp">'+(o.pre?'<span class="pre" aria-hidden="true">'+o.pre+'</span>':'')
  +'<input id="f-'+k+'" data-d="'+k+'" type="'+(o.type||'text')+'" value="'+esc(v)+'" autocomplete="'+(o.ac||'off')+'"'+(o.im?' inputmode="'+o.im+'"':'')+(o.max?' maxlength="'+o.max+'"':'')+(o.ph?' placeholder="'+o.ph+'"':'')+' aria-describedby="e-'+k+'"'+(bad?' aria-invalid="true"':'')+'></div>'
  +'<p class="err" id="e-'+k+'" aria-live="polite">'+(bad?msgFor(k,v):'')+'</p></div>';
}
function s2(){
  var gBad=S.touched.gender&&!V.gender(S.d.gender);
  return '<h3 class="step-title" id="step-title" tabindex="-1">Your details</h3>'
  +'<div class="form-grid">'+field('name','Full name',{ac:'name',max:60,ph:'As on your ID'})+field('age','Age',{im:'numeric',max:2,ph:'e.g. 27'})+'</div>'
  +'<fieldset class="fs"><legend>Gender</legend>'+radioChips('gender',GENDERS,S.d.gender)+'<p class="err" id="e-gender" aria-live="polite">'+(gBad?msgFor('gender'):'')+'</p></fieldset>'
  +'<div class="form-grid">'+field('job','What do you do',{wide:true,ac:'organization-title',max:50,ph:'Designer, doctor, founder, engineer…'})
  +field('phone','Mobile number',{pre:'+91',type:'tel',ac:'tel-national',im:'tel',max:16,ph:'98765 43210'})+field('email','Email',{type:'email',ac:'email',im:'email',max:80,ph:'you@example.com'})
  +field('insta','Instagram',{pre:'@',opt:true,wide:true,max:31,ph:'yourhandle'})+'</div>'
  +'<fieldset class="fs"><legend>Emergency contact (safety only)</legend><div class="form-grid" style="margin-bottom:0">'+field('ecName','Their name',{max:60,ph:'A friend or family member'})+field('ecPhone','Their mobile number',{pre:'+91',type:'tel',im:'tel',max:16,ph:'98765 43210'})+'</div></fieldset>'
  +'<p class="privacy-note"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l8 3v6c0 4.5-3.2 8-8 9-4.8-1-8-4.5-8-9V6z"/><path d="M8.5 12l2.5 2.5L15.5 9.5"/></svg><span>Your phone, email and emergency contact are never shown to other members. Only your first name and what you do appear at the reveal. Instagram is shared only after a mutual yes, so leave it blank to skip. We receive your details by email only after you confirm payment.</span></p>';
}
function radioChips(name,items,val){
  return '<div class="chips">'+items.map(function(it,i){
    return '<label class="chip" for="'+name+'-'+i+'"><input type="radio" name="'+name+'" id="'+name+'-'+i+'" value="'+it[0]+'"'+(val===it[0]?' checked':'')+'><span>'+it[1]+'</span></label>';
  }).join('')+'</div>';
}
function s3(){
  return '<h3 class="step-title" id="step-title" tabindex="-1">Seat preferences</h3>'
  +'<fieldset class="fs"><legend>What do you eat</legend>'+radioChips('diet',DIETS,S.diet)
  +'<p class="hint">Vegetarian, Jain and vegan seats go to venues that can cook for you. You see the menu at the reveal.</p></fieldset>'
  +'<fieldset class="fs"><legend>Languages at the table</legend><div class="chips">'+CITY.langs.map(function(l,i){
    return '<label class="chip" for="lang-'+i+'"><input type="checkbox" name="lang" id="lang-'+i+'" value="'+l+'"'+(S.langs.indexOf(l)>-1?' checked':'')+'><span>'+l+'</span></label>';
  }).join('')+'</div></fieldset>'
  +'<fieldset class="fs"><legend>Table</legend>'+radioChips('table',[['mixed','Mixed table'],['women','Women-only table']],S.table)+'<p class="hint">Women-only tables are for women. Same nights, same kind of venues.</p></fieldset>'
  +'<fieldset class="fs"><legend>Your age group</legend>'+radioChips('ageband',AGES.map(function(a){return [a,a];}),S.age)+'<p class="hint">Tables are built from neighbouring age groups, so you sit with people at a similar stage of life.</p></fieldset>'
  +'<fieldset class="fs"><legend>Alcohol</legend>'+radioChips('alcohol',[['none','No alcohol at my table'],['either','Fine either way']],S.alcohol)+'</fieldset>'
  +'<fieldset class="fs"><legend>City</legend>'+radioChips('city',CITY.names.map(function(c){return [c,c];}),S.city)+'<p class="hint">New Delhi, Gurgaon and Noida are live.</p></fieldset>'
  +'<fieldset class="fs"><legend>Where in '+S.city+'</legend><div class="chips"><label class="chip" for="area-any"><input type="checkbox" name="area" id="area-any" value="any"'+(S.areas.length?'':' checked')+'><span>Anywhere in the city</span></label>'
  +hoodsOf(S.city).map(function(h,i){return '<label class="chip" for="area-'+i+'"><input type="checkbox" name="area" id="area-'+i+'" value="'+h+'"'+(S.areas.indexOf(h)>-1?' checked':'')+'><span>'+h+'</span></label>';}).join('')+'</div></fieldset>';
}

function s4(){
  var c=cur();
  return '<h3 class="step-title" id="step-title" tabindex="-1">Check it, then reserve</h3>'
  +'<ul class="facts">'
  +'<li><span>You</span><span>'+esc(S.d.name.trim())+', '+esc(S.d.age.trim())+' · '+esc(S.d.job.trim())+'</span></li>'
  +'<li><span>Contact</span><span>'+esc(fmtPhone(S.d.phone))+' · '+esc(S.d.email.trim())+'</span></li>'
  +(S.d.insta.trim()?'<li><span>Instagram</span><span>@'+esc(S.d.insta.trim().replace(/^@/,''))+'</span></li>':'')
  +'<li><span>Emergency contact</span><span>'+esc(S.d.ecName.trim())+' · '+esc(fmtPhone(S.d.ecPhone))+'</span></li>'
  +'<li><span>Table</span><span>'+c.f.name+', '+c.f.size+' seats</span></li>'
  +'<li><span>When</span><span>'+long(c.t)+'</span></li>'
  +'<li><span>Where</span><span>'+(S.areas.length?joinOr(S.areas):'Anywhere in '+S.city)+'</span></li>'
  +'<li><span>Food</span><span>'+dietLabel()+(S.halal?', halal':'')+'</span></li>'
  +'<li><span>Seat fee</span><span>'+inr(c.f.price)+'</span></li></ul>'
  +'<label class="check-row" for="consent"><input type="checkbox" id="consent"'+(S.consent?' checked':'')+'><span>I am 18 or older, the details above are true, and you may message me about this table. I will pay for my own food and drinks at the venue.</span></label>'
  +'<p class="hint">Tapping reserve opens WhatsApp with all your details ready to send. We confirm your seat there.</p>';
}

function previewHTML(){
  var b=S.booked,f=FM[b.fmt];
  var list=(S.table==='women'?SAMPLE_WOMEN:SAMPLE_MIXED).slice(0,f.size-1);
  var ages=AGE_N[S.age]||AGE_N['20–30'];
  var area=S.areas.length?joinOr(S.areas):S.city;
  return '<div class="reveal"><p class="tag">Sample reveal. Names are invented for this preview.</p>'
  +'<h4>'+f.name+', '+long(b.t)+'</h4>'
  +'<p>A public '+f.place+' in '+area+', chosen for '+DIET_ADJ[S.diet]+' food'+(S.halal?' and halal':'')+(S.alcohol==='none'?', with no alcohol at your table':'')+'. The real reveal shows the venue name, the menu and a map.</p>'
  +'<ul class="people">'+list.map(function(x,i){return '<li><span class="pn">'+x.n+', '+ages[i]+'</span><span class="pp">'+x.j+'</span><span class="pa">Ask about '+x.q+'</span></li>';}).join('')
  +'<li><span class="pn">You</span><span class="pp">Your seat</span><span class="pa">Ask about whatever you like</span></li></ul>'
  +'<p class="small">Common ground. Everyone here eats '+DIET_ADJ[S.diet]+' and is comfortable in '+joinOr(S.langs)+'.</p></div>';
}
function shareMsg(){
  var b=S.booked,f=FM[b.fmt];
  return 'Hi '+S.d.ecName.trim().split(/\s+/)[0]+'! I am joining a Social Fuel '+f.en.toLowerCase()+' in '+S.city+' on '+long(b.t)+'. It is a table of '+f.size+' at a public venue. I will send you the venue once it is revealed at '+tm(b.t-f.rev*H)+'. Could you check in with me around '+tm(b.t+f.hours*H)+'?';
}
function confirmHTML(){
  var b=S.booked,f=FM[b.fmt],reveal=b.t-f.rev*H,open=Date.now()>=reveal,closed=Date.now()>=b.t-f.close*H;
  var showP=open||S.preview;
  return '<h3 class="done-h" id="step-title" tabindex="-1">'+'Almost there. Send it on WhatsApp.</h3>'+waHTML(b,f)
  +'<p>One seat at a table of '+f.size+' in '+S.city+', '+long(b.t)+'. We build the table after seats close and show it to you at the reveal.</p>'
  +'<p class="small">Seat held for '+esc(S.d.name.trim())+'. We will message '+esc(fmtPhone(S.d.phone))+' and '+esc(S.d.email.trim())+' with the reveal.</p>'
  +'<div class="reveal-box"><p class="mono-l">'+(open?'The reveal is open':'Table and venue revealed in')+'</p>'+(open?'':clockHTML(reveal)+'<p class="small">'+long(reveal)+' IST</p>')+'</div>'
  +'<div class="actions">'+(open?'':'<button class="btn" id="preview" type="button" data-act="preview">'+(S.preview?'Hide the sample reveal':'Preview the reveal')+'</button>')
  +'<button class="btn ghost'+(S.cancelArm?' armed':'')+'" id="cancel" type="button" data-act="cancel">'+(S.cancelArm?'Tap again to cancel your seat':'Cancel my seat')+'</button></div>'
  +'<p class="hint">'+(closed?'Seats have closed, so the fee is not refunded on cancelling.':'Free cancellation until '+dt(b.t-f.close*H)+' IST.')+'</p>'
  +'<div class="actions"><button class="btn ghost sm" type="button" data-act="ics">Add to calendar</button><button class="btn ghost sm" type="button" data-act="invite">Invite a friend</button></div><p class="hint">A friend books their own seat, so you will sit at different tables.</p>'
  +(showP?previewHTML():'')
  +'<div class="share"><h4>Tell someone you trust</h4><p class="small">Send this to a friend or family member before you go.</p><textarea id="share-msg" rows="4" readonly>'+shareMsg()+'</textarea><div class="actions"><button class="btn ghost sm" id="copy" type="button" data-act="copy">Copy message</button><span class="small" id="copy-status" role="status"></span></div></div>';
}

function navHTML(){
  if(S.booked) return '';
  var back='<button class="btn ghost" id="back" type="button" data-act="back"'+(S.step===1?' style="visibility:hidden" tabindex="-1" aria-hidden="true"':'')+'>Back</button>';
  var c=cur();
  if(S.step===1) return back+'<button class="btn" id="next-btn" type="button" data-act="next">Next, your details</button>';
  if(S.step===2) return back+'<button class="btn" id="next-btn" type="button" data-act="next">Next, seat preferences</button>';
  if(S.step===3) return back+'<button class="btn" id="next-btn" type="button" data-act="next"'+(S.langs.length?'':' disabled')+'>Next, reserve</button>';
  return back+'<button class="btn" id="reserve" type="button" data-act="reserve"'+(S.consent?'':' disabled')+'>Reserve on WhatsApp, '+inr(c.f.price)+'</button>';
}

function slipHTML(){
  var c=cur(),b=S.booked;
  var rows=(S.d.name.trim()?[['Name',esc(S.d.name.trim())]]:[]).concat([['City',S.city],['Format',c.f.name],['Night',dt(c.t)],['Table',c.f.size+' seats, '+(S.table==='women'?'women only':'mixed')],['Food',dietLabel()+(S.halal?', halal':'')],['Language',S.langs.join(', ')],['Age band',S.age]]);
  return '<h3>Social Fuel table slip</h3><dl>'+rows.map(function(r){return '<dt>'+r[0]+'</dt><dd>'+r[1]+'</dd>';}).join('')+'</dl>'
  +'<div class="total"><span>Seat fee</span><span>'+inr(c.f.price)+'</span></div>'
  +(b?'<span class="stamp'+(S.stampPop?' pop':'')+'">'+'Sent on WhatsApp'+'</span><p class="slip-note">Ref '+b.code+'</p>':'<p class="slip-note">Seats close '+dt(c.t-c.f.close*H)+' IST. Free cancellation until then.</p>');
}

function renderGauge(){
  var pct=S.booked?100:[12,38,64,88][S.step-1];
  var on=Math.round(pct/10);
  var segs=$('gauge').children;
  for(var i=0;i<segs.length;i++) segs[i].classList.toggle('on',i<on);
  $('gauge').setAttribute('aria-label','Booking progress, '+pct+' percent');
}

function renderPanel(){
  $('steps').innerHTML=stepsHTML();
  $('steps').hidden=!!S.booked;
  var body=$('step-body');
  body.classList.remove('enter');
  body.innerHTML=S.booked?confirmHTML():[null,s1,s2,s3,s4][S.step]();
  if(S.enter&&!reduced()){
    void body.offsetWidth;
    body.classList.add('enter');
    clearTimeout(enterT);
    enterT=setTimeout(function(){body.classList.remove('enter');},900);
  }
  S.enter=false;
  $('nav-row').innerHTML=navHTML();
  $('slip').innerHTML=slipHTML();
  S.stampPop=false;
  renderGauge();
}

var tlKey='',tlSeen=false,tlObs=null;
var TL_ICONS=[
  '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
  '<svg viewBox="0 0 24 24"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>',
  '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/></svg>',
  '<svg viewBox="0 0 24 24"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg>'
];
function renderTimeline(){
  var c=cur(),f=c.f,t=c.t;
  $('how-sub').textContent='Shown for '+f.name+' on '+long(t)+' IST. Pick another night above and it changes.';
  var nodes=[
    [dt(t-f.close*H),'Seats close','Last chance to book, and to cancel for free. After this we build the tables.'],
    [dt(t-f.rev*H),'Your table is revealed','You get the venue, the area and who you are sitting with, with first names, professions and one line about each.'],
    [dt(t),'You sit down','Say "Social Fuel" at the door. Order what you like and pay for your own food.'],
    ['Next morning, '+short(t+24*H),'Say who you would like to see again','Only mutual yeses get each other’s contact details.']
  ];
  var key=JSON.stringify(nodes);
  if(key===tlKey) return;
  tlKey=key;
  var el=$('tl');
  el.classList.remove('go');
  el.innerHTML=nodes.map(function(n,i){return '<li style="--i:'+i+'"><span class="tl-dot"></span><span class="tl-ic" aria-hidden="true">'+TL_ICONS[i]+'</span><time>'+n[0]+'</time><h3>'+n[1]+'</h3><p>'+n[2]+'</p></li>';}).join('');
  void el.offsetWidth;
  if(tlSeen||!('IntersectionObserver' in window)){el.classList.add('go');}
  else if(!tlObs){
    tlObs=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){tlSeen=true;el.classList.add('go');tlObs.disconnect();}});},{threshold:.25});
    tlObs.observe(el);
  }
}

function burst(){
  var b=$('burst');
  if(!b||reduced()) return;
  var cols=['var(--orange)','#FFB26B','var(--ink)','#FFD2A8'],h='';
  for(var i=0;i<30;i++){
    var a=Math.random()*Math.PI*2,d=90+Math.random()*190;
    h+='<i style="--dx:'+(Math.cos(a)*d).toFixed(0)+'px;--dy:'+(Math.sin(a)*d*0.8-30).toFixed(0)+'px;--r:'+((Math.random()*720-360)|0)+'deg;--s:'+(5+(Math.random()*8|0))+'px;--c:'+cols[i%4]+';--d:'+((Math.random()*120)|0)+'ms"></i>';
  }
  b.innerHTML=h;
  setTimeout(function(){b.innerHTML='';},1500);
}

window.addEventListener('load',function(){buildQR();});
function render(){
  var aid=document.activeElement&&document.activeElement.id;
  ensureSlot();
  renderHero();renderPanel();renderTimeline();tick();buildQR();
  var fid=S.focusId||aid;S.focusId=null;
  if(fid){var el=$(fid);if(el&&!el.disabled&&el!==document.activeElement){try{el.focus({preventScroll:true});}catch(e){}}}
  if(S.burst){S.burst=false;burst();}
}

/* ---------- events ---------- */
function toBook(){
  var el=$('book');
  if(el&&el.scrollIntoView) el.scrollIntoView();
  S.focusId='step-title';render();
}
function next(){
  if(S.step===2&&!detailsValid()){
    ORDER.forEach(function(k){S.touched[k]=true;});
    var k=firstInvalid();S.focusId=(k==='gender'?'gender-0':'f-'+k);
    return;
  }
  if(S.step===3&&!S.langs.length) return;
  if(S.step<4){S.step++;S.max=Math.max(S.max,S.step);S.focusId='step-title';S.enter=true;}
}
document.addEventListener('click',function(e){
  var b=e.target.closest&&e.target.closest('[data-act]');
  if(!b) return;
  var act=b.getAttribute('data-act');
  if(act!=='cancel') S.cancelArm=false;
  if(act==='scroll-book'){toBook();return;}
  if(act==='goto'){var k=+b.getAttribute('data-step');if(k<=S.max){S.step=k;S.focusId='step-title';S.enter=true;}}
  else if(act==='next') next();
  else if(act==='back'){if(S.step>1){S.step--;S.focusId='step-title';S.enter=true;}}
  else if(act==='reserve'){
    if(!S.consent||!detailsValid()) return;
    S.booked={t:S.slot,fmt:S.format,code:'SF-'+Math.random().toString(36).slice(2,7).toUpperCase(),paid:false,utr:''};
    S.preview=false;S.focusId='step-title';S.enter=true;S.burst=true;S.stampPop=true;firstArt=true;
    var wl=waLink(S.booked,FM[S.booked.fmt]),wt=window.open(wl,'_blank');
    if(wt){try{wt.opener=null;}catch(e){}}else{window.location.href=wl;}
    save();render();
    return;
  }
  else if(act==='wa'){
    if(S.booked) window.open(waLink(S.booked,FM[S.booked.fmt]),'_blank','noopener');
    return;
  }
  else if(act==='preview'){S.preview=!S.preview;}
  else if(act==='copy'){
    var ta=$('share-msg'),msg=ta.value,st=$('copy-status');
    var fallback=function(){ta.focus();ta.select();if(st) st.textContent='Message selected. Copy it from here.';};
    if(navigator.clipboard&&navigator.clipboard.writeText){
      navigator.clipboard.writeText(msg).then(function(){if(st) st.textContent='Copied.';}).catch(fallback);
    }else fallback();
    return;
  }
  else if(act==='ics'){
    var bk=S.booked,fm=FM[bk.fmt],z=function(ms){return new Date(ms).toISOString().replace(/[-:]|\.\d{3}/g,'');};
    var ics=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Social Fuel//EN','BEGIN:VEVENT','UID:'+bk.code+'@socialfuel','DTSTAMP:'+z(Date.now()),'DTSTART:'+z(bk.t),'DTEND:'+z(bk.t+fm.hours*H),
      'SUMMARY:Social Fuel '+fm.en,'LOCATION:'+S.city+' (venue revealed '+fm.rev+' hours before)','DESCRIPTION:Table of '+fm.size+' strangers. Ref '+bk.code+'.',
      'BEGIN:VALARM','TRIGGER:-P1D','ACTION:DISPLAY','DESCRIPTION:Social Fuel tomorrow','END:VALARM',
      'BEGIN:VALARM','TRIGGER:-PT'+fm.rev+'H','ACTION:DISPLAY','DESCRIPTION:Your table and venue are revealed','END:VALARM','END:VEVENT','END:VCALENDAR'].join('\r\n');
    var a=document.createElement('a');a.href=URL.createObjectURL(new Blob([ics],{type:'text/calendar'}));a.download='social-fuel.ics';document.body.appendChild(a);a.click();a.remove();
    return;
  }
  else if(act==='invite'){
    var u=location.href.split('#')[0]+'#book';
    window.open('https://wa.me/?text='+encodeURIComponent('Social Fuel seats six strangers at a table in New Delhi, Gurgaon and Noida on Sunday nights. Book your own seat: '+u),'_blank','noopener');
    return;
  }
  else if(act==='cancel'){
    if(!S.cancelArm){S.cancelArm=true;}
    else{S.booked=null;S.cancelArm=false;S.preview=false;S.consent=false;S.step=1;S.focusId='step-title';S.enter=true;firstArt=true;}
  }
  save();render();
});
document.addEventListener('keydown',function(e){
  var t=e.target;
  if(t&&t.id==='seat-you'&&(e.key==='Enter'||e.key===' ')){e.preventDefault();toBook();}
});
document.addEventListener('change',function(e){
  var t=e.target,n=t.name,id=t.id,m;
  if(!(t instanceof HTMLInputElement)) return;
  if(t.hasAttribute('data-d')||id==='utr') return;
  S.cancelArm=false;
  if(n==='fmt'){S.format=t.value;S.slot=null;}
  else if(n==='slot'){S.slot=+t.value;}
  else if(n==='diet'){S.diet=t.value;}
  else if(id==='halal'){S.halal=t.checked;}
  else if(n==='lang'){
    var i=S.langs.indexOf(t.value);
    if(t.checked&&i<0){if(S.langs.length>=3){render();return;}S.langs.push(t.value);}
    else if(!t.checked&&i>-1){S.langs.splice(i,1);}
  }
  else if(n==='table'){S.table=t.value;}
  else if(n==='gender'){S.d.gender=t.value;S.touched.gender=true;}
  else if(n==='alcohol'){S.alcohol=t.value;}
  else if(n==='ageband'){S.age=t.value;}
  else if(n==='city'){S.city=t.value;S.areas=[];}
  else if(n==='area'){
    if(t.value==='any'){S.areas=[];}
    else{
      var j=S.areas.indexOf(t.value);
      if(t.checked&&j<0) S.areas.push(t.value);
      else if(!t.checked&&j>-1) S.areas.splice(j,1);
    }
  }
  else if(id==='consent'){S.consent=t.checked;}
  save();render();
});

/* ---------- details fields: validate without re-rendering ---------- */
function fieldUI(k){
  var inp=$('f-'+k),er=$('e-'+k); if(!inp||!er) return;
  var bad=S.touched[k]&&!V[k](S.d[k]);
  er.textContent=bad?msgFor(k,S.d[k]):'';
  if(bad) inp.setAttribute('aria-invalid','true'); else inp.removeAttribute('aria-invalid');
}
document.addEventListener('input',function(e){
  var t=e.target,k=t.getAttribute&&t.getAttribute('data-d');
  if(t.id==='utr'){S.utr=t.value.replace(/\D/g,'').slice(0,12);if(t.value!==S.utr) t.value=S.utr;var er=$('e-utr');if(er) er.textContent='';return;}
  if(!k) return;
  S.d[k]=t.value;
  if(k==='age'&&V.age(t.value)) S.age=bandFor(+t.value);
  if(k==='phone'&&S.touched.ecPhone) fieldUI('ecPhone');
  if(S.touched[k]) fieldUI(k);
  var sl=$('slip'); if(sl) sl.innerHTML=slipHTML();
  save();
});
document.addEventListener('focusout',function(e){
  var t=e.target,k=t.getAttribute&&t.getAttribute('data-d'); if(!k) return;
  S.touched[k]=true;fieldUI(k);
});

/* ---------- start ---------- */
(function(){
  var g=$('gauge'),h='';
  for(var i=0;i<10;i++) h+='<i style="--k:'+i+'"></i>';
  g.innerHTML=h;
  var set=PROMPTS.map(function(p){return '<span>'+p+'</span>';}).join('');
  if($('ticker')) $('ticker').innerHTML='<div class="ticker-set">'+set+'</div><div class="ticker-set" aria-hidden="true">'+set+'</div>';
})();
(function(){
  var art=$('art');
  art.addEventListener('pointermove',function(e){
    if(reduced()) return;
    var r=art.getBoundingClientRect(),px=(e.clientX-r.left)/r.width-.5,py=(e.clientY-r.top)/r.height-.5;
    art.style.setProperty('--ry',(px*16).toFixed(1)+'deg');
    art.style.setProperty('--rx',(-py*16).toFixed(1)+'deg');
    art.style.setProperty('--px',px.toFixed(3));
    art.style.setProperty('--py',py.toFixed(3));
  });
  art.addEventListener('pointerleave',function(){['--rx','--ry'].forEach(function(k){art.style.setProperty(k,'0deg');});['--px','--py'].forEach(function(k){art.style.setProperty(k,'0');});});
  art.addEventListener('click',function(e){
    var b=e.target.closest&&e.target.closest('[data-rv],.x-pp[data-p]'); if(!b) return;
    RV.touched=true; clearTimeout(RV.auto);
    var a=b.getAttribute('data-rv');
    if(a==='open') rvOpen(true); else if(a==='shuffle') rvShuffle(); else if(RV.s==='open') rvSelect(+b.getAttribute('data-p'));
  });
})();
/* ---------- "Meet ..." typewriter ---------- */
(function(){
  var el=$('meet-word'); if(!el) return;
  var W=['designers','doctors','entrepreneurs','engineers','lawyers','writers','chefs','teachers','photographers','founders','musicians','architects'];
  if(reduced()){el.textContent='designers, doctors, entrepreneurs, engineers and more';return;}
  var wi=0,ci=W[0].length,del=true;
  function step(){
    var w=W[wi];
    if(!del){
      ci++;el.textContent=w.slice(0,ci);
      if(ci===w.length){del=true;setTimeout(step,1600);return;}
      setTimeout(step,70+Math.random()*70);
    }else{
      ci--;el.textContent=w.slice(0,ci);
      if(ci<=0){del=false;wi=(wi+1)%W.length;setTimeout(step,380);return;}
      setTimeout(step,38);
    }
  }
  setTimeout(step,2200);
})();
load();
ensureSlot();
render();
setInterval(tick,1000);
})();
