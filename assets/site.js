/* Social Fuel shared site script */
(function(){
'use strict';
var H=3600e3, IST=5.5*H;
var D3=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
var M3=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
function $(id){return document.getElementById(id);}
function reduced(){return window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;}
/* ---------- theme ---------- */
function effectiveTheme(){
  var a=document.documentElement.getAttribute('data-theme');
  if(a==='dark'||a==='light') return a;
  return (window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches)?'dark':'light';
}
function themeLabel(){$('theme').setAttribute('aria-label','Switch to '+(effectiveTheme()==='dark'?'light':'dark')+' theme');}
$('theme').addEventListener('click',function(){
  var nx=effectiveTheme()==='dark'?'light':'dark';
  document.documentElement.setAttribute('data-theme',nx);
  try{localStorage.setItem('socialfuel.theme',nx);}catch(e){}
  themeLabel();
});
try{var th=localStorage.getItem('socialfuel.theme');if(th==='dark'||th==='light') document.documentElement.setAttribute('data-theme',th);}catch(e){}

themeLabel();
/* ---------- motion layer: reveals, progress, glow, magnetic buttons, tilt ---------- */
(function(){
  if(reduced()) return;
  var els=[].slice.call(document.querySelectorAll('.rv'));
  els.forEach(function(el){var sib=[].filter.call(el.parentNode.children,function(c){return c.classList.contains('rv');});el.style.setProperty('--fd',Math.min(sib.indexOf(el),7));});
  els.forEach(function(el){el.classList.remove('rv');el.classList.add('fx');});
  if('IntersectionObserver' in window){
    var io=new IntersectionObserver(function(es){es.forEach(function(e){
      if(!e.isIntersecting) return; var el=e.target; io.unobserve(el); el.classList.add('fx-in');
      setTimeout(function(){el.classList.add('fx-done');},1500);
    });},{threshold:.15,rootMargin:'0px 0px -6% 0px'});
    els.forEach(function(el){io.observe(el);});
  }else els.forEach(function(el){el.classList.add('fx-in','fx-done');});
  var bar=document.createElement('div'); bar.id='sf-prog'; document.body.appendChild(bar);
  function prog(){var h=document.documentElement,m=h.scrollHeight-h.clientHeight;bar.style.transform='scaleX('+(m>0?Math.min(1,h.scrollTop/m):0)+')';}
  window.addEventListener('scroll',prog,{passive:true}); window.addEventListener('resize',prog); prog();
  if(!window.matchMedia('(pointer:fine)').matches) return;
  var glow=document.createElement('div'); glow.id='sf-glow'; document.body.appendChild(glow);
  var gx=0,gy=0,raf=0;
  document.addEventListener('pointermove',function(e){
    gx=e.clientX;gy=e.clientY;glow.style.opacity=1;
    if(!raf) raf=requestAnimationFrame(function(){raf=0;glow.style.transform='translate('+gx+'px,'+gy+'px)';});
    var t=e.target; if(!t.closest) return;
    var c=t.closest('.fx-done.quote,.fx-done.stat');
    if(c){var q=c.getBoundingClientRect();c.style.setProperty('--tilty',(((e.clientX-q.left)/q.width-.5)*8).toFixed(1)+'deg');c.style.setProperty('--tiltx',(-((e.clientY-q.top)/q.height-.5)*8).toFixed(1)+'deg');}
  },{passive:true});
  document.addEventListener('pointerout',function(e){
    var t=e.target; if(!t.closest) return;
    var c=t.closest('.quote,.stat'); if(c&&!c.contains(e.relatedTarget)){c.style.setProperty('--tiltx','0deg');c.style.setProperty('--tilty','0deg');}
    if(!e.relatedTarget) glow.style.opacity=0;
  });
})();
/* ---------- instagram feed: paste your widget ID below ---------- */
(function(){
  /* provider: 'behold' (behold.so) or 'elfsight' (elfsight.com). id: the feed/widget ID from that service. */
  var IG={provider:'behold',id:'',
    /* OR paste post / reel links here (no widget account needed), e.g. 'https://www.instagram.com/reel/AbCdEfG/' */
    posts:[]};
  var box=document.getElementById('ig-feed'); if(!box) return;
  function fallback(){
    box.innerHTML='<div class="ig-fallback"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1"/></svg><p><strong>See what happens at the table</strong>Photos, reels and stories from past Sunday dinners are on our Instagram page.</p></div>';
  }
  var id=String(IG.id||'').replace(/[^A-Za-z0-9_-]/g,'');
  if(!id){
    var links=(IG.posts||[]).map(function(u){var m=String(u).match(/^https:\/\/(?:www\.)?instagram\.com\/(p|reel|tv)\/([A-Za-z0-9_-]+)/);return m?'https://www.instagram.com/'+m[1]+'/'+m[2]+'/':null;}).filter(Boolean);
    if(!links.length){fallback();return;}
    box.innerHTML='<div class="ig-grid">'+links.map(function(u){return '<div class="ig-post"><blockquote class="instagram-media" data-instgrm-permalink="'+u+'" data-instgrm-version="14" style="width:100%;max-width:540px;min-width:260px;margin:0 auto"><a href="'+u+'" target="_blank" rel="noopener">View on Instagram</a></blockquote></div>';}).join('')+'</div>';
    var es=document.createElement('script');es.async=true;es.src='https://www.instagram.com/embed.js';
    es.onload=function(){if(window.instgrm&&window.instgrm.Embeds) window.instgrm.Embeds.process();};
    document.head.appendChild(es);
    return;
  }
  var sc=document.createElement('script');
  if(IG.provider==='elfsight'){
    sc.src='https://elfsightcdn.com/platform.js';sc.async=true;
    box.innerHTML='<div class="elfsight-app-'+id+'" data-elfsight-app-lazy></div>';
  }else{
    sc.type='module';sc.src='https://w.behold.so/widget.js';
    box.innerHTML='<behold-widget feed-id="'+id+'"></behold-widget>';
  }
  sc.onerror=fallback;
  document.head.appendChild(sc);
})();
/* ---------- animated counters ---------- */
(function(){
  var box=$('counters'); if(!box) return;
  var items=box.querySelectorAll('.counter'),nums=box.querySelectorAll('.count');
  for(var i=0;i<items.length;i++) items[i].style.setProperty('--i',i);
  function fmt(n,el){var d=+el.getAttribute('data-dec')||0;return n.toFixed(d)+el.getAttribute('data-suffix');}
  if(reduced()||!('IntersectionObserver' in window)){box.classList.add('go');return;}
  for(var k=0;k<nums.length;k++) nums[k].textContent=fmt(0,nums[k]);
  function run(){
    box.classList.add('go');
    var t0=performance.now(),dur=1900;
    (function frame(now){
      var p=Math.min(1,(now-t0)/dur),e=1-Math.pow(1-p,3);
      for(var j=0;j<nums.length;j++){
        var el=nums[j],stagger=Math.min(1,Math.max(0,(now-t0-j*150)/dur)),ej=1-Math.pow(1-stagger,3);
        el.textContent=fmt((+el.getAttribute('data-to'))*ej,el);
      }
      if(p<1||now-t0<dur+600) requestAnimationFrame(frame);
    })(t0);
  }
  var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){io.disconnect();run();}});},{threshold:.35});
  io.observe(box);
})();
/* ---------- background video ---------- */
(function(){
  var v=$('bg-video'); if(!v) return;
  var c=navigator.connection;
  if(c&&(c.saveData||/(^|-)2g$/.test(c.effectiveType||''))){v.pause();v.innerHTML='';v.removeAttribute('autoplay');v.load();return;}
  v.muted=true;
  function on(){v.classList.add('on');}
  if(v.readyState>=2) on(); else v.addEventListener('loadeddata',on);
  setTimeout(on,1500);
  if(reduced()){v.removeAttribute('autoplay');v.pause();return;}
  var pr=v.play(); if(pr&&pr.catch) pr.catch(function(){});
})();
/* ---------- live IST clock ---------- */
(function(){
  var root=$('ist'); if(!root) return;
  var ds=root.querySelectorAll('.ist-time .d'), last=[], first=true;
  var hr=$('h-hr'), mn=$('h-mn'), sc=$('h-sc'), ap=$('ist-ap'), dateEl=$('ist-date');
  function sync(){
    var n=new Date(Date.now()+IST);
    root.style.setProperty('--sd0',(-(n.getUTCSeconds()+n.getUTCMilliseconds()/1000)).toFixed(3)+'s');
  }
  function upd(){
    var n=new Date(Date.now()+IST),h=n.getUTCHours(),m=n.getUTCMinutes(),s=n.getUTCSeconds();
    var str=String(h%12||12).padStart(2,'0')+String(m).padStart(2,'0')+String(s).padStart(2,'0');
    for(var i=0;i<6;i++){
      if(last[i]!==str[i]){
        ds[i].textContent=str[i]; last[i]=str[i];
        if(!first&&!reduced()){ds[i].classList.remove('flip');void ds[i].offsetWidth;ds[i].classList.add('flip');}
      }
    }
    ap.textContent=h<12?'AM':'PM';
    dateEl.textContent=D3[n.getUTCDay()]+' '+n.getUTCDate()+' '+M3[n.getUTCMonth()];
    hr.style.transform='rotate('+(((h%12)+m/60)*30).toFixed(2)+'deg)';
    mn.style.transform='rotate('+((m+s/60)*6).toFixed(2)+'deg)';
    if(reduced()) sc.style.transform='rotate('+(s*6)+'deg)';
    first=false;
  }
  function loop(){upd();setTimeout(loop,1000-(Date.now()%1000)+5);}
  sync();loop();
  document.addEventListener('visibilitychange',function(){if(!document.hidden){sync();upd();}});
})();
/* ---------- ?city= from links and search ---------- */
(function(){
  try{
    var c=new URLSearchParams(location.search).get('city');
    if(['New Delhi','Gurgaon','Noida'].indexOf(c)>-1){
      var o=JSON.parse(localStorage.getItem('socialfuel.invite')||'{}')||{};o.city=c;localStorage.setItem('socialfuel.invite',JSON.stringify(o));
      var n=$('city-note');if(n){n.hidden=false;n.querySelector('b').textContent=c;}
    }
  }catch(e){}
})();
/* ---------- mobile nav + experiences menu ---------- */
(function(){
  var top=document.querySelector('.top'),tg=$('nav-toggle'); if(!top||!tg) return;
  var hm=top.querySelector('.has-menu'),mb=hm&&hm.querySelector('.menu-btn');
  function close(){top.classList.remove('open');tg.setAttribute('aria-expanded','false');if(hm) hm.classList.remove('open');if(mb) mb.setAttribute('aria-expanded','false');}
  tg.addEventListener('click',function(){var o=top.classList.toggle('open');tg.setAttribute('aria-expanded',o);});
  if(mb) mb.addEventListener('click',function(){var o=hm.classList.toggle('open');mb.setAttribute('aria-expanded',o);});
  document.addEventListener('keydown',function(e){if(e.key==='Escape') close();});
  document.addEventListener('click',function(e){if(!top.contains(e.target)) close();});
})();
/* ---------- anchor scroll after load (e.g. dinners.html#book) ---------- */
(function(){
  var h=location.hash.slice(1); if(!h) return;
  setTimeout(function(){var el=document.getElementById(h);if(el) el.scrollIntoView();},350);
})();
/* ---------- generic timelines ---------- */
(function(){
  [].forEach.call(document.querySelectorAll('.tl[data-auto]'),function(el){
    if(reduced()||!('IntersectionObserver' in window)){el.classList.add('go');return;}
    var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){el.classList.add('go');io.disconnect();}});},{threshold:.25});
    io.observe(el);
  });
})();
/* ---------- video on about page ---------- */
(function(){
  var v=$('about-video'); if(!v||reduced()||!('IntersectionObserver' in window)) return;
  new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){var p=v.play();if(p&&p.catch)p.catch(function(){});}else v.pause();});},{threshold:.2}).observe(v);
})();
/* ---------- next Sunday dinner countdown ---------- */
(function(){
  var boxes=[].slice.call(document.querySelectorAll('[data-next-dinner]')); if(!boxes.length) return;
  var DAYS=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
  function next(){
    var now=Date.now(),ist=new Date(now+IST);
    for(var i=0;i<70;i++){
      var t=Date.UTC(ist.getUTCFullYear(),ist.getUTCMonth(),ist.getUTCDate()+i,20,0)-IST;
      if(new Date(t+IST).getUTCDay()===0&&t-24*H>now) return t;
    }
  }
  var t=next(),p=new Date(t+IST);
  boxes.forEach(function(b){
    var w=b.querySelector('[data-when]'); if(w) w.textContent=DAYS[p.getUTCDay()]+' '+p.getUTCDate()+' '+M3[p.getUTCMonth()]+', 8:00 PM IST';
    var sh=b.querySelector('[data-short]'); if(sh) sh.textContent=D3[p.getUTCDay()]+' '+p.getUTCDate()+' '+M3[p.getUTCMonth()]+' \u00b7 8 PM';
  });
  function tick(){
    var s=Math.floor(Math.max(0,t-Date.now())/1000),v={d:Math.floor(s/86400),h:Math.floor(s%86400/3600),m:Math.floor(s%3600/60),s:s%60};
    [].forEach.call(document.querySelectorAll('[data-next-dinner] [data-u]'),function(el){el.textContent=String(v[el.getAttribute('data-u')]).padStart(2,'0');});
  }
  tick();setInterval(tick,1000);
})();
/* ---------- home: experience orbit ---------- */
(function(){
  var orb=$('orb'); if(!orb) return;
  var nodes=[].slice.call(orb.querySelectorAll('.orb-node')),core=orb.querySelector('.orb-core');
  var tag=core.querySelector('.orb-tag'),nm=core.querySelector('.orb-name'),ds=core.querySelector('.orb-desc'),go=core.querySelector('.orb-go');
  var cur=-1,timer=0,touched=false;
  function show(i,pop){
    cur=i;var n=nodes[i];
    nodes.forEach(function(x,k){x.classList.toggle('on',k===i);x.setAttribute('aria-pressed',k===i);});
    tag.textContent=n.getAttribute('data-tag');nm.textContent=n.getAttribute('data-name');ds.textContent=n.getAttribute('data-desc');
    go.setAttribute('href',n.getAttribute('data-href'));go.setAttribute('aria-label','Open '+n.getAttribute('data-name'));
    if(pop){[tag,nm,ds,go].forEach(function(e){e.style.animation='none';void e.offsetWidth;e.style.animation='';});}
  }
  function stop(){touched=true;clearInterval(timer);}
  nodes.forEach(function(n,i){
    n.addEventListener('pointerenter',function(){stop();show(i,true);});
    n.addEventListener('focus',function(){stop();show(i,true);});
    n.addEventListener('click',function(){stop();show(i,true);});
  });
  show(0,false);
  if(!reduced()) timer=setInterval(function(){if(!touched&&!document.hidden) show((cur+1)%nodes.length,true);},2800);
  orb.addEventListener('pointermove',function(e){
    if(reduced()) return;
    var r=orb.getBoundingClientRect();
    orb.style.setProperty('--px',((e.clientX-r.left)/r.width-.5).toFixed(3));
    orb.style.setProperty('--py',((e.clientY-r.top)/r.height-.5).toFixed(3));
  });
})();
/* ---------- big icon on experience pages ---------- */
(function(){
  var a=document.querySelector('.act-art'); if(!a) return;
  a.addEventListener('pointermove',function(e){
    if(reduced()) return;
    var r=a.getBoundingClientRect();
    a.style.setProperty('--px',((e.clientX-r.left)/r.width-.5).toFixed(3));
    a.style.setProperty('--py',((e.clientY-r.top)/r.height-.5).toFixed(3));
  });
  a.addEventListener('pointerleave',function(){a.style.setProperty('--px',0);a.style.setProperty('--py',0);});
  a.addEventListener('click',function(){
    if(reduced()) return;
    a.classList.remove('spin');void a.offsetWidth;a.classList.add('spin');
    var s=a.querySelector('.act-sparks'),h='';
    for(var i=0;i<18;i++){var an=Math.random()*6.283,d=70+Math.random()*110;h+='<i style="--dx:'+(Math.cos(an)*d).toFixed(0)+'px;--dy:'+(Math.sin(an)*d).toFixed(0)+'px;--r:'+(Math.random()*360|0)+'deg"></i>';}
    s.innerHTML=h;setTimeout(function(){s.innerHTML='';},1000);
  });
})();
/* ---------- experience filters + surprise me ---------- */
(function(){
  var f=$('filters'),grid=$('act-grid'); if(!f||!grid) return;
  var cards=[].slice.call(grid.querySelectorAll('.club-card')),cnt=$('filter-count'),sur=$('surprise'),t=0;
  function apply(v){
    var n=0;
    cards.forEach(function(c){
      var ok=v==='all'||(c.getAttribute('data-tags')||'').split(' ').indexOf(v)>-1;
      c.hidden=!ok;c.classList.remove('pick');if(ok) n++;
    });
    cnt.textContent=n+(n===1?' experience':' experiences')+(v==='all'?'':' for "'+v+'"');
  }
  f.addEventListener('change',function(e){if(e.target.name==='vibe') apply(e.target.value);});
  if(sur) sur.addEventListener('click',function(){
    var vis=cards.filter(function(c){return !c.hidden;}); if(!vis.length) return;
    cards.forEach(function(c){c.classList.remove('pick');});
    var c=vis[Math.floor(Math.random()*vis.length)];
    c.scrollIntoView({behavior:reduced()?'auto':'smooth',block:'center'});
    clearTimeout(t);setTimeout(function(){c.classList.add('pick');},reduced()?0:350);
    t=setTimeout(function(){c.classList.remove('pick');},4500);
  });
  apply('all');
})();
/* ---------- invite builder on experience pages ---------- */
(function(){
  var box=$('invite'); if(!box) return;
  var act=box.getAttribute('data-act'),WA='919315019258',KEY='socialfuel.invite';
  var st={lvl:'',time:'',city:'',name:''},extra=[];
  [].forEach.call(box.querySelectorAll('fieldset[data-label]'),function(fs){var r=fs.querySelector('input[type=radio]');if(r){extra.push({k:r.name,l:fs.getAttribute('data-label')});st[r.name]='';}});
  try{var o=JSON.parse(localStorage.getItem(KEY)||'null');if(o&&typeof o==='object'){['time','city','name'].forEach(function(k){if(typeof o[k]==='string') st[k]=o[k].slice(0,40);});}}catch(e){}
  function msg(){
    var l=['Hi Social Fuel! I would like to join '+act+'. Please share the details for the next one.'];
    if(st.lvl) l.push(box.getAttribute('data-lvl-label')+': '+st.lvl);
    extra.forEach(function(x){if(st[x.k]) l.push(x.l+': '+st[x.k]);});
    if(st.time) l.push('Best time: '+st.time);
    if(st.city) l.push('City: '+st.city);
    if(st.name) l.push('Name: '+st.name);
    return l.join('\n');
  }
  function row(id,v){var e=$(id);if(e) e.textContent=v||'Not chosen';}
  function paint(){
    extra.forEach(function(x){row('iv-'+x.k,st[x.k]);});
    row('iv-lvl',st.lvl);row('iv-time',st.time);row('iv-city',st.city);row('iv-name',st.name);
    var m=msg();$('iv-msg').value=m;$('iv-send').setAttribute('href','https://wa.me/'+WA+'?text='+encodeURIComponent(m));
    try{localStorage.setItem(KEY,JSON.stringify({time:st.time,city:st.city,name:st.name}));}catch(e){}
  }
  [].forEach.call(box.querySelectorAll('input[type=radio]'),function(r){
    if(st[r.name]===r.value) r.checked=true;
    r.addEventListener('change',function(){st[r.name]=r.value;paint();});
  });
  var nm=$('iv-name-in'); nm.value=st.name;
  nm.addEventListener('input',function(){st.name=nm.value.replace(/[\r\n]/g,' ').slice(0,40);paint();});
  if($('iv-copy')) $('iv-copy').addEventListener('click',function(){
    var ok=$('iv-ok'),m=$('iv-msg').value;
    function done(){ok.textContent='Copied';setTimeout(function(){ok.textContent='';},1800);}
    if(navigator.clipboard&&navigator.clipboard.writeText) navigator.clipboard.writeText(m).then(done,function(){$('iv-msg').select();});
    else{$('iv-msg').select();try{document.execCommand('copy');done();}catch(e){}}
  });
  paint();
})();
/* ---------- club pass (home hero) ---------- */
(function(){
  var P=$('pass'); if(!P) return;
  var wrap=P.parentNode,slots=[].slice.call(P.querySelectorAll('button.pass-slot')),KEY='socialfuel.pass',st={name:'',on:[]};
  var LV=['Guest','Newcomer','Newcomer','Regular','Regular','Regular','Insider','Insider','Insider','Insider','Insider','Full tank'];
  try{var o=JSON.parse(localStorage.getItem(KEY)||'null');if(o){if(typeof o.name==='string') st.name=o.name.slice(0,18);if(Array.isArray(o.on)) st.on=o.on.filter(function(x){return typeof x==='string';});}}catch(e){}
  var nm=$('pass-name'),cap=$('pass-cap');nm.value=st.name;
  function paint(){
    slots.forEach(function(s){s.setAttribute('aria-pressed',st.on.indexOf(s.getAttribute('data-slug'))>-1);});
    var n=slots.filter(function(s){return s.getAttribute('aria-pressed')==='true';}).length;
    [].forEach.call(P.querySelectorAll('.pass-fuel i'),function(i,k){i.classList.toggle('on',k<Math.ceil(n/slots.length*10-.001));});
    $('pass-lv').textContent=LV[n];
    $('pass-count').textContent=n+' of '+slots.length+' stamped';
    try{localStorage.setItem(KEY,JSON.stringify(st));}catch(e){}
  }
  function info(s){
    $('pass-label').textContent=s.getAttribute('data-name')+' · '+s.getAttribute('data-tag');
    var a=$('pass-link');a.href=s.getAttribute('data-href');a.hidden=false;a.setAttribute('aria-label','Open '+s.getAttribute('data-name'));
  }
  function spark(){
    if(reduced()) return;var s=P.querySelector('.act-sparks'),h='';
    for(var i=0;i<16;i++){var a=Math.random()*6.283,d=60+Math.random()*100;h+='<i style="--dx:'+(Math.cos(a)*d).toFixed(0)+'px;--dy:'+(Math.sin(a)*d).toFixed(0)+'px;--r:'+(Math.random()*360|0)+'deg"></i>';}
    s.innerHTML=h;setTimeout(function(){s.innerHTML='';},1000);
  }
  slots.forEach(function(s){
    var slug=s.getAttribute('data-slug');
    s.addEventListener('mouseenter',function(){info(s);});
    s.addEventListener('focus',function(){info(s);});
    s.addEventListener('click',function(){
      var i=st.on.indexOf(slug);if(i>-1) st.on.splice(i,1);else{st.on.push(slug);spark();}
      info(s);paint();
      if(st.on.length===slots.length) $('pass-label').textContent='Full tank. Welcome to the club.';
    });
  });
  nm.addEventListener('input',function(){st.name=nm.value.slice(0,18);paint();});
  wrap.addEventListener('pointermove',function(e){
    if(reduced()) return;var r=wrap.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;
    P.style.setProperty('--ry',((x-.5)*14).toFixed(1)+'deg');P.style.setProperty('--rx',(-(y-.5)*14).toFixed(1)+'deg');
    P.style.setProperty('--gx',(x*100).toFixed(0)+'%');P.style.setProperty('--gy',(y*100).toFixed(0)+'%');
  });
  wrap.addEventListener('pointerleave',function(){P.style.setProperty('--rx','0deg');P.style.setProperty('--ry','0deg');});
  paint();
})();
/* ---------- design your week ---------- */
(function(){
  var box=$('week'); if(!box) return;
  var days=[].slice.call(box.querySelectorAll('.day')),send=$('week-send'),cnt=$('week-count');
  function paint(){
    var lines=['Hi Social Fuel! This is my ideal club week:'],n=0;
    days.forEach(function(d){
      var sel=d.querySelector('select'),v=sel.value,ic=d.querySelector('use');
      d.classList.toggle('on',!!v);
      if(v){n++;ic.setAttribute('href','#i-'+v);lines.push(d.getAttribute('data-d')+': '+sel.options[sel.selectedIndex].text);}
      else ic.setAttribute('href','');
    });
    cnt.textContent=n?(n+(n===1?' day':' days')+' planned'):'Pick an experience for any day you would show up';
    send.setAttribute('aria-disabled',n?'false':'true');
    send.setAttribute('href',n?'https://wa.me/919315019258?text='+encodeURIComponent(lines.join('\n')):'#');
  }
  box.addEventListener('change',paint);paint();
})();
/* ---------- home search ---------- */
(function(){
  var f=$('search'); if(!f) return;
  try{var o=JSON.parse(localStorage.getItem('socialfuel.invite')||'{}');if(o&&o.city) f.city.value=o.city;}catch(e){}
  f.addEventListener('submit',function(e){
    e.preventDefault();var c=f.city.value,a=f.act.value;
    location.href=(a||'experiences.html')+(c?'?city='+encodeURIComponent(c):'');
  });
})();
/* ---------- experiences hub: ?vibe= ---------- */
(function(){
  if(!$('act-grid')) return;
  var v=(new URLSearchParams(location.search).get('vibe')||'').replace(/[^a-z]/g,'');
  var r=v&&document.querySelector('#filters input[value="'+v+'"]');
  if(r){r.checked=true;r.dispatchEvent(new Event('change',{bubbles:true}));}
})();
/* ---------- suggest an experience ---------- */
(function(){
  var box=$('suggest'); if(!box) return;
  var st={idea:'',role:'',city:'',name:''};
  function paint(){
    var l=['Hi Social Fuel! I have an idea for the club.'];
    if(st.idea) l.push('Idea: '+st.idea);
    if(st.role) l.push('Me: '+st.role);
    if(st.city) l.push('City: '+st.city);
    if(st.name) l.push('Name: '+st.name);
    var m=l.join('\n');$('sg-msg').value=m;
    var ok=st.idea.trim().length>2;
    var s=$('sg-send');s.setAttribute('aria-disabled',ok?'false':'true');
    s.setAttribute('href',ok?'https://wa.me/919315019258?text='+encodeURIComponent(m):'#');
  }
  [].forEach.call(box.querySelectorAll('input[type=radio]'),function(r){r.addEventListener('change',function(){st[r.name]=r.value;paint();});});
  $('sg-idea').addEventListener('input',function(e){st.idea=e.target.value.replace(/\r/g,'').slice(0,300);paint();});
  $('sg-name').addEventListener('input',function(e){st.name=e.target.value.replace(/[\r\n]/g,' ').slice(0,40);paint();});
  paint();
})();

/* ---------- elite home: rotating word, glow, experience preview ---------- */
(function(){
  var r=$('rot'),h=document.querySelector('.e-hero');
  if(h&&!reduced()) h.addEventListener('pointermove',function(e){var b=h.getBoundingClientRect();h.style.setProperty('--mx',((e.clientX-b.left)/b.width*100).toFixed(0)+'%');h.style.setProperty('--my',((e.clientY-b.top)/b.height*100).toFixed(0)+'%');});
  var L=$('xlist'),pv=$('xprev'); if(!L||!pv) return;
  var rows=[].slice.call(L.querySelectorAll('.xrow'));
  function show(x){
    rows.forEach(function(y){y.classList.toggle('on',y===x);});
    pv.querySelector('use').setAttribute('href','#i-'+x.getAttribute('data-slug'));
    pv.querySelector('.xp-tag').textContent=x.getAttribute('data-tag');
    pv.querySelector('.xp-name').textContent=x.getAttribute('data-name');
    pv.querySelector('.xp-desc').textContent=x.getAttribute('data-desc');
    var a=pv.querySelector('.btn');a.setAttribute('href',x.getAttribute('href'));a.textContent='Open '+x.getAttribute('data-name');
    [].forEach.call(pv.children,function(c){c.style.animation='none';void c.offsetWidth;c.style.animation='';});
  }
  rows.forEach(function(x){x.addEventListener('mouseenter',function(){show(x);});x.addEventListener('focus',function(){show(x);});});
  show(rows[0]);
})();

/* ---------- hero word roll (fixed height, no layout shift) ---------- */
(function(){
  var r=$('roll'); if(!r||reduced()) return;
  var n=r.children.length-1,i=0;
  setInterval(function(){
    if(document.hidden) return;
    i++;r.style.transition='transform .75s cubic-bezier(.75,0,.2,1)';r.style.transform='translateY(-'+(i*1.3)+'em)';
    if(i===n) setTimeout(function(){r.style.transition='none';r.style.transform='translateY(0)';i=0;},780);
  },2400);
})();
/* ---------- header: hide on scroll down, show on scroll up ---------- */
(function(){
  var t=document.querySelector('.top'); if(!t) return; var y=window.scrollY||0;
  window.addEventListener('scroll',function(){
    var c=window.scrollY; if(Math.abs(c-y)<8) return;
    t.classList.toggle('hide',c>y&&c>260&&!t.classList.contains('open')&&!t.contains(document.activeElement));
    y=c;
  },{passive:true});
})();

/* ---------- upcoming events: next date for each weekly slot, soonest first ---------- */
(function(){
  var box=$('evs'); if(!box) return;
  var cards=[].slice.call(box.querySelectorAll('[data-dow]')),now=Date.now(),ist=new Date(now+IST);
  var today=Date.UTC(ist.getUTCFullYear(),ist.getUTCMonth(),ist.getUTCDate());
  cards.forEach(function(c){
    var dow=+c.getAttribute('data-dow'),h=+c.getAttribute('data-h'),m=+c.getAttribute('data-m'),cut=(+c.getAttribute('data-cutoff')||0)*H,t=0;
    for(var i=0;i<15;i++){var x=today+i*24*H+h*H+m*6e4-IST;if(new Date(x+IST).getUTCDay()===dow&&x-cut>now){t=x;break;}}
    c._t=t;var p=new Date(t+IST),days=Math.round((Date.UTC(p.getUTCFullYear(),p.getUTCMonth(),p.getUTCDate())-today)/864e5);
    c.querySelector('[data-ev="n"]').textContent=p.getUTCDate();
    c.querySelector('[data-ev="m"]').textContent=M3[p.getUTCMonth()];
    c.querySelector('[data-ev="when"]').textContent=days===0?'Today':days===1?'Tomorrow':days<7?'This '+D3[p.getUTCDay()]:'Next '+D3[p.getUTCDay()];
  });
  cards.sort(function(a,b){return a._t-b._t;}).forEach(function(c){box.appendChild(c);});
  box.scrollLeft=0;requestAnimationFrame(function(){box.scrollLeft=0;});
})();
/* ---------- host with us form ---------- */
(function(){
  var box=$('host'); if(!box) return;
  var st={kind:'',city:''};
  function paint(){
    var l=['Hi Social Fuel! I would like to work with the club.'];
    if(st.kind) l.push('I want to: '+st.kind);
    if(st.city) l.push('City: '+st.city);
    var idea=$('h-idea').value.replace(/\r/g,'').trim(),nm=$('h-name').value.replace(/[\r\n]/g,' ').trim();
    if(idea) l.push('Details: '+idea); if(nm) l.push('Name: '+nm);
    var m=l.join('\n');$('h-msg').value=m;
    var a=$('h-send');a.setAttribute('aria-disabled',st.kind?'false':'true');a.setAttribute('href',st.kind?'https://wa.me/919315019258?text='+encodeURIComponent(m):'#');
  }
  box.addEventListener('change',function(e){if(e.target.type==='radio'){st[e.target.name]=e.target.value;paint();}});
  box.addEventListener('input',paint);paint();
})();
/* ---------- run-of-show + story: animate when in view ---------- */
(function(){
  var els=[].slice.call(document.querySelectorAll('.ros,.story'));
  if(!els.length) return;
  if(reduced()||!('IntersectionObserver' in window)){els.forEach(function(e){e.classList.add('go');});return;}
  var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('go');io.unobserve(e.target);}});},{threshold:.2});
  els.forEach(function(e){io.observe(e);});
})();
/* ---------- horizontal scrollers: drag with mouse ---------- */
(function(){
  [].forEach.call(document.querySelectorAll('.hs'),function(el){
    var down=false,x0=0,s0=0,moved=false;
    el.addEventListener('pointerdown',function(e){if(e.pointerType!=='mouse'||el.scrollWidth<=el.clientWidth) return;down=true;moved=false;x0=e.clientX;s0=el.scrollLeft;});
    window.addEventListener('pointermove',function(e){if(!down) return;var dx=e.clientX-x0;if(Math.abs(dx)>4) moved=true;el.scrollLeft=s0-dx;});
    window.addEventListener('pointerup',function(){down=false;});
    el.addEventListener('click',function(e){if(moved){e.preventDefault();moved=false;}},true);
  });
})();

})();
