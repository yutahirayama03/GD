'use strict';
const $=s=>document.querySelector(s);
const app=$('#app'),popup=$('#popup');
// Fit the screen to what the player can actually see. X's iPhone in-app browser floats its
// close/URL/reload bar over the bottom of the page, so that strip is kept free there.
(()=>{
 const root=document.documentElement,ua=navigator.userAgent;
 const xApp=/Twitter/i.test(ua)&&!/Android/i.test(ua);
 root.classList.toggle('xapp',xApp);
 const fit=()=>{
  const h=Math.round(window.visualViewport?.height||innerHeight);
  root.style.setProperty('--app-h',h+'px');
  const free=h-(xApp?64:0);
  root.classList.toggle('short',free<880);
  root.classList.toggle('tiny',free<660);
 };
 fit();
 (window.visualViewport||window).addEventListener('resize',fit);
 addEventListener('orientationchange',()=>setTimeout(fit,300));
})();
const icons={
 cup:'<path fill="#fc982a" d="M0 3h16v5h-2v2h-3V8h2V7h1V5H2v2h1v1h2v2H2V8H0zM7 9h2v4h3v2H4v-2h3z"/><path fill="#ffe037" d="M3 1h10v6h-1v2h-2v2H6V9H4V7H3zm3 11h4v1H6z"/><path fill="#fffbc2" d="M3 1h10v1H3zm2 2h2v4H5z"/>',
 mute:'<path fill="currentColor" d="M0 6h3l4-4h1v12H7l-4-4H0zm10-1h2v1h2V5h2v2h-1v2h1v2h-2v-1h-2v1h-2V9h1V7h-1z"/>',
 audio:'<path fill="currentColor" d="M0 6h3l4-4h1v12H7l-4-4H0zm10-1h1v1h1v4h-1v1h-1zm2-3h1v1h1v1h1v2h1v4h-1v2h-1v1h-1v1h-1v-2h1v-2h1V6h-1V4h-1z"/>',
 book:'<path fill="#77bfff" d="M0 3h16v10H9v1H7v-1H0z"/><path fill="#fff" d="M1 2h5v1h1v9H6v-1H1zm14 0h-5v1H9v9h1v-1h5z"/><path fill="#a0a2ec" d="M2 4h4v1H2zm0 3h4v1H2zm8-3h4v1h-4zm0 3h4v1h-4z"/>',
 people:'<path fill="#b497ff" d="M10 3h4v1h1v4h-1v1h-4V8h1V5h-1zm1 7h4v1h1v3h-4v-2h-1z"/><path fill="#ffe365" d="M3 2h4v1h1v4H7v1H3V7H2V3h1zm-1 8h1V9h4v1h1v1h2v4H0v-4h2z"/>',
 home:'<path fill="currentColor" d="M1 7h2V5h2V3h2V1h2v2h2v2h2v2h2v2h-2v6H9v-5H7v5H3V9H1z"/>',
 close:'<path d="M3 3l10 10M13 3L3 13" stroke="currentColor" stroke-width="2.6"/>',
 dots:'<path fill="white" d="M1 1h14v1h1v8h-1v1H9v2H7v2H6v-4H1v-1H0V2h1z"/><path fill="#100d28" d="M3 5h2v2H3zm4 0h2v2H7zm4 0h2v2h-2z"/>',
 wow:'<path fill="#ffeb42" d="M6 0h5v5h-1v5H7V6H6zm1 12h4v4H7z"/>',
 glint:'<path fill="#aefaff" d="M7 0h2v5h2v2h5v2h-5v2H9v5H7v-5H5V9H0V7h5V5h2z"/>',
 mad:'<path fill="#ff455d" d="M4 0h3v6H6v1H0V4h4zm5 0h3v4h4v3h-6V6H9zM0 9h6v1h1v6H4v-4H0zm9 1h1V9h6v3h-4v4H9z"/>'
};
const icon=(id,cls='icon')=>'<svg aria-hidden="true" class="'+cls+'" viewBox="0 0 16 16" shape-rendering="crispEdges">'+icons[id]+'</svg>';
// The protagonist is drawn independently of the table seed and kept for the full playthrough.
const leads22=[
 {name:'熱血ルーキー',face:0,art:'gd',closeup:'cutin',win:'win',theme:'bolt22'},
 {name:'地蔵ちゃん',face:26,art:'jizo',closeup:'ice',win:'jizo3',wins:['jizo3','jizo4','jizo5'],theme:'crystal22'}
];
const drawLead22=()=>Math.random()<.8?1:0; // 地蔵ちゃん 80%, 熱血ルーキー 20%
let lobby22;
const lead22=(g=game)=>leads22[g?.lead22??lobby22];
function face22(id,g=game){
 return id===0?lead22(g).face:id;
}
const sprite=i=>'<img draggable="false" alt="" src="'+art['p'+face22(i)]+'">';
function tag22(g){
 return `<span class="leadTag22 ${lead22(g).theme}"><i>1P</i><b>${lead22(g).name}</b></span>`
}
$('#scenery').style.setProperty('--sky','url('+art.sky+')');
for(let i=0;i<26;i++)$('#scenery').insertAdjacentHTML('beforeend',`<i class="star" style="left:${(7+i*37)%98}%;top:${(i*i*13+9*i+7)%48}%;--size:${4+i%5*2}px;animation-delay:-${i*.39}s"></i>`);
const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem('gd5-'+key)??(['seen','mixOn','titles','levels'].includes(key)?(localStorage.getItem('gd3-'+key)??localStorage.getItem('gd2-'+key)??localStorage.getItem('gd1-'+key)):null))??fallback}catch{return fallback}};
const save=(key,val)=>{try{localStorage.setItem('gd5-'+key,JSON.stringify(val))}catch{}};
let records=read('records',[]), seen=read('seen',{});
let sound=read('mixOn',true);
const mixSettings=read('levels',{bgm:68,fx:81,voice:90});
const mix=(()=>{
 let ac,limiter,master,bgm,normal,rush,deck=[],hasStarted=false,mode='home',began=0;
 const buffers={},channels={},playing=new Set();
 const bytes=s=>{const t=atob(s),a=new Uint8Array(t.length);for(let i=0;i<t.length;i++)a[i]=t.charCodeAt(i);return a.buffer};
 // The web build lists file paths; the standalone build inlines base64.
 const load=async s=>{if(!s.endsWith('.mp3'))return bytes(s);const r=await fetch(s);if(!r.ok)throw new Error(s);return r.arrayBuffer()};
 let ready;
 function preload(){
 if(ready)return ready;
 ready=(async()=>{
 // Phones decode at half rate: the sound stays in memory for the whole session, and phone speakers lose little.
 const offline=new OfflineAudioContext(2,48000,matchMedia('(pointer: coarse)').matches?24000:48000);
 await Promise.all(Object.keys(songs).map(async k=>buffers[k]=await offline.decodeAudioData(await load(songs[k]))));
 return true;
 })().catch(()=>{ready=null;return false});
 return ready;
 }
 function route(parent,v){
 const n=ac.createGain();n.gain.value=v;n.connect(parent);return n;
 }
 function ramp(g,value,time=.04){
 if(!g)return;
 const t=ac.currentTime;g.gain.cancelScheduledValues(t);
 g.gain.setTargetAtTime(value,t,time);
 }
 function volume(){
 if(!ac)return;
 ramp(master,sound?.74:0,.015);
 ramp(channels.bgm,mixSettings.bgm/100*.49);
 ramp(channels.fx,mixSettings.fx/100*.63);
 ramp(channels.voice,mixSettings.voice/100*.53);
 }
 function startDeck(){
 if(deck.length||!ac||!sound||!buffers.rush||!buffers.battle)return;
 began=ac.currentTime+.025;
 for(const [name,path] of [['battle',normal],['rush',rush]]){
 const src=ac.createBufferSource();src.buffer=buffers[name];src.loop=true;
 src.loopEnd=Math.min(src.buffer.duration,24);src.connect(path);src.start(began);deck.push(src);
 }
 document.documentElement.classList.add('music');
 }
 function unlock(){
 if(!sound)return;
 try{
 if(!ac){
 ac=new AudioContext({latencyHint:'interactive'});
 master=route(ac.destination,0);
 limiter=ac.createDynamicsCompressor();limiter.threshold.value=-12;limiter.knee.value=6;limiter.ratio.value=8;limiter.attack.value=.002;limiter.release.value=.135;
 limiter.connect(master);
 for(const k of ['fx','voice','bgm'])channels[k]=route(limiter,0);
 bgm=route(channels.bgm,1);
 normal=route(bgm,1);rush=route(bgm,0);volume();
 }
 if(ac.state!=='running')ac.resume().catch(()=>{});
 if(!hasStarted){hasStarted=true;preload().then(ok=>{
 if(ok){startDeck();mood(mode)}
 else {hasStarted=false;toast('音声を読み込めませんでした')}
 })}else startDeck();
 }catch{toast('この環境では音声が使えません')}
 }
 function mood(s){
 mode=s;
 if(!ac)return;
 ramp(normal,s==='rush'?0:s==='home'?.59:s==='result'?.52:.8,.065);
 ramp(rush,s==='rush'?1:0,.065);
 }
 function duck(depth,hold=.25){
 if(!ac)return;
 const t=ac.currentTime;
 ramp(bgm,depth,.017);bgm.gain.setTargetAtTime(1,t+hold,.11);
 }
 function stop(group='all',preserve=false){
 if(!ac)return;
 for(const entry of playing){
 if(preserve&&entry.group==='offerVoice')continue;
 if(group!=='all'&&entry.group!==group)continue;
 ramp(entry.channel,0,.009);
 try{entry.node.stop(ac.currentTime+.035)}catch{}
 }
 }
 const impacts12={};
 function impactSound12(name,vol){
  const glass=name==='glass12',sr=ac.sampleRate;
  if(!impacts12[name]){
   const buf=ac.createBuffer(2,Math.round(sr*1.22),sr);
   for(let side=0;side<2;side++){
    const data=buf.getChannelData(side);
    let slow=0,noise=0;
    for(let i=0;i<data.length;i++){
     const t=i/sr,x=Math.random()*2-1;
     slow+=.021*(x-slow);noise+=.42*(x-noise);
     data[i]=glass?(x-noise)*.7*Math.exp(-t*26):
      (.66*Math.sin(6.283*(47*t+6.4*(1-Math.exp(-24*t))))+slow*2.5)*Math.exp(-4.9*t)+noise*.63*Math.exp(-7*t)+x*.35*Math.exp(-60*t)
    }
    if(glass)for(let n=0;n<54;n++){
     const delay=Math.floor(sr*(n<7?n*.002:Math.random()**2*.74)),freq=1040+Math.random()*4480,decay=12+Math.random()*25;
     const strength=(n<7?.125:.082)*(1-delay/sr)*Math.random();
     for(let i=delay;i<Math.min(data.length,delay+sr*.38);i++){
      const t=(i-delay)/sr;
      data[i]+=strength*(Math.sin(6.283*freq*t)+.51*Math.sin(10.38*freq*t))*Math.exp(-decay*t)
     }
    }
   }
   impacts12[name]=buf
  }
  const node=ac.createBufferSource(),channel=route(channels.fx,vol);
  node.buffer=impacts12[name];node.connect(channel);
  const entry={channel,node,group:'effect'};playing.add(entry);
  node.onended=()=>{playing.delete(entry);node.disconnect();channel.disconnect()};node.start()
 }

 function cue(name,vol=1,after=0,group='effect',speed=1,pan=0){
 if(!ac||!sound)return;
 if(name==='glass12'||name==='boom12'){impactSound12(name,vol);return}
 if(!(name in cues))return;
 const vocal=name[0]==='v'&&name!=='victory';
 if(!buffers.effects){
 const now=performance.now();preload().then(ok=>{if(ok&&performance.now()-now<1200&&sound)cue(name,vol,after,group,speed,pan)});
 return;
 }
 if(vocal){if(group!=='offerVoice'){stop('speech');group='speech'}else stop('offerVoice')}
 const t=ac.currentTime+after,[start,duration]=cues[name];
 const node=ac.createBufferSource(),channel=route(channels[vocal?'voice':'fx'],vol);
 node.buffer=buffers.effects;node.playbackRate.value=speed;
 if(pan&&ac.createStereoPanner){
 const side=ac.createStereoPanner();side.pan.value=pan;node.connect(side).connect(channel);
 }else node.connect(channel);
 const entry={channel,node,group};playing.add(entry);
 node.onended=()=>{playing.delete(entry);node.disconnect();channel.disconnect()};
 node.start(t,start,duration);
 }
 function fresh(){
 stop();duck(1,0);mood('battle');cue('rushIn',.48);cue('vGo',.87,.035,'speech',1.1);
 }
 function spinStart(last){
 stop('reel');stop('reach');stop('reward');stop('speech');
 duck(.68,.13);cue('lever',1);cue('motor',.4,.06,'reel',1.07);
 if(last)cue('vFinal',.86,0,'speech',1.16);
 }
 function lock(j){
 cue('lock'+(j%3),1,0,'effect',j>2?(j===3?1.41:1.47):1,(j/(game.width-1)-.5)*.86);
 if(j===game.width-1)stop('reel');
 }
 // A bright pachislot-style blip per column, rising in pitch, with a short thump (user's reference, 2026-12-17).
 function ping(c){
 if(!ac||!sound)return;
 const t=ac.currentTime,out=route(channels.fx,.5);
 const tone=ac.createOscillator(),amp=ac.createGain();
 tone.type='square';tone.frequency.setValueAtTime([988,1319,1760][c]||1760,t);tone.frequency.exponentialRampToValueAtTime(([988,1319,1760][c]||1760)*1.5,t+.05);
 amp.gain.setValueAtTime(.0001,t);amp.gain.exponentialRampToValueAtTime(.22,t+.005);amp.gain.exponentialRampToValueAtTime(.0001,t+.16);
 tone.connect(amp).connect(out);tone.start(t);tone.stop(t+.18);
 const kick=ac.createOscillator(),kg=ac.createGain();
 kick.type='sine';kick.frequency.setValueAtTime(150,t);kick.frequency.exponentialRampToValueAtTime(48,t+.12);
 kg.gain.setValueAtTime(.5,t);kg.gain.exponentialRampToValueAtTime(.0001,t+.16);
 kick.connect(kg).connect(out);kick.start(t);kick.stop(t+.18);
 tone.onended=()=>{amp.disconnect();kg.disconnect();out.disconnect()};
 }
 // While the player still has columns to stop, a crisp pachislot tick keeps the energy up (user's reference video).
 let ticker=0,tickN=0;
 function ticking(on){
 clearInterval(ticker);ticker=0;
 if(!on||!ac||!sound)return;
 ticker=setInterval(()=>{
  if(!ac||!sound||document.hidden)return;
  const t=ac.currentTime,o=ac.createOscillator(),a=ac.createGain(),out=route(channels.fx,.32);
  o.type='square';o.frequency.setValueAtTime(tickN++%2?2350:2960,t);
  a.gain.setValueAtTime(.0001,t);a.gain.exponentialRampToValueAtTime(.12,t+.003);a.gain.exponentialRampToValueAtTime(.0001,t+.035);
  o.connect(a).connect(out);o.start(t);o.stop(t+.04);o.onended=()=>{a.disconnect();out.disconnect()};
 },88);
 }
 function reach(){
 ticking(false);
 stop('reel');duck(.075,1.55);
 cue('alert',.55,0,'reach');cue('rise',.96,.04,'reach');
 cue('vHeat',.96,.1,'speech',1.02);
 }
 function award(h,up,passed){
 stop('reach');
 const special=h.jackpot||h.awaken||passed||h.extra;
 if(special){
 duck(.24,h.jackpot?1.46:.98);
 cue(h.jackpot?'jack':'victory',h.jackpot?1.05:.86,0,'reward');
 cue(h.jackpot?'vSeven':h.awaken?'vAwake':passed?'vWin':'vBoost',1,.14);
 if(h.awaken)cue('crack',.8,0,'reward');
 if(h.jackpot){cue('winCoins',.73,.31,'reward');cue('crack',.54,.44,'reward')}
 }else{
 duck(up?.47:.79,.22);
 if(up){cue('climb',.82);cue('vRise',.82,.04)}
 else if(h.tier===3){cue('climb',.68);if(!h.remaining)cue('vGood',.74,.06)}
 else if(h.tier>=1)cue('coins',h.tier===1?.47:.75,0,'effect',h.tier===1?.84:1.03);
 else cue('miss',.66);
 }
 }
 function toggle(){
 sound=!sound;save('mixOn',sound);
 if(sound){unlock();cue('select',.8)}
 else stop();
 volume();header();
 }
 function result(pass){
 stop('reward');stop('speech');mood('result');duck(.16,1.6);
 cue(pass?'victory':'miss',.96);
 if(pass){cue('winCoins',.72,.28);if(![...playing].some(e=>e.group==='offerVoice'))cue('vWin',1,.22)}
 }
 document.addEventListener('visibilitychange',()=>{
 if(!ac)return;
 if(document.hidden)ac.suspend().catch(()=>{});else if(sound)ac.resume().catch(()=>{});
 });
 function sting(n){
 if(!ac||!sound||!buffers.cues16)return;
 stop('sting');duck(.12,n<3?2.08:2.46);
 const node=ac.createBufferSource(),channel=route(channels.bgm,1.21);
 node.buffer=buffers.cues16;node.connect(channel);
 const entry={node,channel,group:'sting'};playing.add(entry);
 node.onended=()=>{playing.delete(entry);channel.disconnect();node.disconnect()};
 node.start(ac.currentTime,n*3,2.96)
 }
 function win17(){
 if(!ac||!sound)return;
 const start=performance.now();
 preload().then(ok=>{
  if(!ok||!buffers.win17||!sound||!document.querySelector('.show17,.prize18')||performance.now()-start>900)return;
  stop('win17');duck(.16,3.85);
  const node=ac.createBufferSource(),channel=route(channels.bgm,1.24);
  node.buffer=buffers.win17;node.connect(channel);
  const entry={node,channel,group:'win17'};playing.add(entry);
  node.onended=()=>{playing.delete(entry);channel.disconnect();node.disconnect()};
  node.start(ac.currentTime,(performance.now()-start)/1000)
 })
 }
 return {ticking,win17,sting,preload,unlock,cue,mood,duck,stop,volume,fresh,spinStart,lock,ping,reach,award,toggle,result};
})();
mix.preload();
popup.addEventListener('close',()=>{if(screenName==='home'){mix.stop('audition');mix.stop('reward');mix.duck(1,0)}});
function settings(){
 modal('サウンド設定',`<div class="mixer">${[['bgm','BGM'],['fx','スロット効果音'],['voice','ボイス']].map(([key,label])=>`<label>${label}<output>${mixSettings[key]}%</output><input type="range" data-audio="${key}" min="0" max="100" value="${mixSettings[key]}"></label>`).join('')}</div>
 <div class="extraPreview samples"><button data-act="audition" data-id="10">キュイン10連</button><button data-act="audition" data-id="20">キュイン20連</button>
 <button data-act="audition" data-id="0">全員投票ドラム</button><button data-act="sample">ボイス試聴</button></div><button class="textlink" data-act="help">遊び方に戻る</button>
 <p class="fine">音声合成 Open JTalk / HTS Voice “Mei” by MMDAgent Project Team © 2009–2013 Nagoya Institute of Technology, Department of Computer Science. <a href="https://creativecommons.org/licenses/by/3.0/" target="_blank" rel="noopener">CC BY 3.0</a>。音程・速度・音響を加工。</p>`);
}
popup.addEventListener('input',e=>{
 const key=e.target.dataset.audio;if(!key)return;
 mixSettings[key]=+e.target.value;e.target.previousElementSibling.textContent=e.target.value+'%';
 save('levels',mixSettings);mix.volume();
});
// Draw in CSS pixels. Particles are bounded, independent from the game's tables.
// Phones get fewer, lower-resolution particles: the overlay covers the whole screen.
const lite=matchMedia('(pointer: coarse)').matches;
// WebKit (Safari and every iOS browser) strokes text glyph by glyph, so with the heavy
// -webkit-text-stroke used for display type each letter's outline cuts into its neighbour.
// There, the stroke is replaced by a ring of text-shadows, which paint under the whole line.
// Safari and every iPhone browser draw -webkit-text-stroke glyph by glyph, so a thick outline eats into the neighbouring letter.
// There, swap each outline for a ring of text shadows, which is painted under the whole line of text.
const outlineFix=navigator.vendor==='Apple Computer, Inc.'||/iP(hone|ad|od)/.test(navigator.userAgent)||/[?&]outline=1/.test(location.search);
if(outlineFix){
 const ring=(w,color)=>{const r=w/2,out=[];for(let k=0;k<16;k++){const a=k*Math.PI/8;out.push(`${(Math.cos(a)*r).toFixed(2)}px ${(Math.sin(a)*r).toFixed(2)}px 0 ${color}`)}return out.join(',')};
 const selectors=new Set(['[data-outline]']);
 const collect=rules=>{for(const r of rules){
  if(r.cssRules&&!r.selectorText){collect(r.cssRules);continue}
  if(!r.style||!r.selectorText)continue;
  if(!r.style.getPropertyValue('-webkit-text-stroke-width')&&!r.style.getPropertyValue('-webkit-text-stroke'))continue;
  for(const part of r.selectorText.split(','))if(!/:(:?)(before|after)/.test(part))selectors.add(part.trim())
 }};
 for(const sheet of document.styleSheets){try{collect(sheet.cssRules)}catch(e){}}
 const query=[...selectors].join(',');
 const fix=el=>{
  if(el.dataset.outline){el.style.removeProperty('-webkit-text-stroke-width');el.style.removeProperty('text-shadow');delete el.dataset.outline}
  const cs=getComputedStyle(el),w=parseFloat(cs.webkitTextStrokeWidth)||0;
  if(w<.5)return;
  // Gradient lettering (a see-through fill, or a glyph layered on top by ::before/::after) would show the shadows through it, so it keeps its outline.
  if(/text/.test(cs.backgroundClip+cs.webkitBackgroundClip)||/rgba\(.*,\s*0\)$|transparent/.test(cs.webkitTextFillColor))return;
  if(['::before','::after'].some(p=>!/^(none|normal)$/.test(getComputedStyle(el,p).content)))return;
  const old=cs.textShadow==='none'?'':','+cs.textShadow;
  el.dataset.outline='1';
  el.style.setProperty('-webkit-text-stroke-width','0');
  el.style.setProperty('text-shadow',ring(w,cs.webkitTextStrokeColor)+old);
 };
 // Parents first, so a child that only inherits its outline sees the parent's outline already gone.
 const sweep=root=>{if(root.nodeType!==1)return;if(root.matches(query))fix(root);root.querySelectorAll(query).forEach(fix)};
 let queued=new Set(),raf=0;
 const flush=()=>{raf=0;const list=[...queued];queued=new Set();for(const n of list)if(n.isConnected)sweep(n)};
 const queue=n=>{queued.add(n);raf||=requestAnimationFrame(flush)};
 new MutationObserver(ms=>{for(const m of ms){if(m.type==='childList')m.addedNodes.forEach(n=>n.nodeType===1&&queue(n));else queue(m.target)}})
  .observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['class']});
 addEventListener('resize',()=>queue(document.body));
 queue(document.body);
}
// On phones, redraw each full-screen canvas at most ~30 times a second.
function skip30(canvas){
 if(!lite)return false;
 const now=performance.now();
 if(now-(canvas.drawnAt30||0)<30)return true;
 canvas.drawnAt30=now;return false
}
// Full-screen canvas backdrops are the heaviest effects; on phones they render below device resolution and the browser scales them up.
const fx=(()=>{
 const canvas=document.createElement('canvas');canvas.id='fx';canvas.setAttribute('aria-hidden','true');document.body.append(canvas);
 const c=canvas.getContext('2d');
 let particles=[],busy=false,w,h,last,stamp=0;
 const colors=['#fffadd','#ffcb23','#ff4ba7','#b26bff','#5aefff','#ff6721'];
 function size(){
 const d=Math.min(lite?1.25:1.65,devicePixelRatio||1);
 w=innerWidth;h=innerHeight;canvas.width=w*d;canvas.height=h*d;
 c.setTransform(d,0,0,d,0,0);
 }
 function play(){
 if(busy)return;
 busy=true;last=performance.now();requestAnimationFrame(frame);
 }
 function clear(){particles=[];stamp++;wipe()}
 size();addEventListener('resize',size);
 // iOS Safari can drop a canvas's backing store under memory pressure and reset its state,
 // which leaves an identity transform and a partial clear (coin trails). Re-apply every frame.
 function wipe(){c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;c.clearRect(0,0,canvas.width,canvas.height);c.setTransform(canvas.width/w,0,0,canvas.height/h,0,0)}
 function frame(t){
 const dt=Math.min((t-last)/1000,.045);last=t;
 wipe();
 particles=particles.filter(p=>(p.life-=dt)>0);
 for(const p of particles){
 const {x,y,vx,vy,life,kind,r}=p;
 p.x+=vx*dt;p.y+=vy*dt;p.vy+=p.gravity*dt;p.vx*=1-dt*p.drag;
 p.a+=dt*p.spin;
 c.globalAlpha=Math.min(1,life*3.8);
 if(kind==='coin'){
 c.save();c.translate(x,y);c.rotate(p.a*.16);c.scale(.13+.87*Math.abs(Math.sin(p.a)),1);
 c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.fillStyle='#ffba09';c.fill();c.strokeStyle='#ab4607';c.lineWidth=r*.16;c.stroke();
 c.beginPath();c.arc(0,0,r*.73,0,Math.PI*2);c.strokeStyle='#fff682';c.lineWidth=r*.11;c.stroke();
 c.fillStyle='#fffbad';c.fillRect(-r*.15,-r*.48,r*.3,r*.96);c.restore();
 }else{
 c.strokeStyle=p.color;c.lineWidth=r;c.lineCap='round';c.beginPath();c.moveTo(x,y);c.lineTo(x-vx*p.trail,y-vy*p.trail);c.stroke();
 if(kind==='star'){
 c.strokeStyle='#ffffef';c.lineWidth=r*.6;c.beginPath();c.moveTo(x-r*1.8,y);c.lineTo(x+r*1.8,y);c.moveTo(x,y-r*1.8);c.lineTo(x,y+r*1.8);c.stroke();
 }
 }
 }
 if(particles.length)requestAnimationFrame(frame);else busy=false;
 }
 function jet(x,y,n,power,dir,spread,kind){
 if(reduce())return;
 if(lite)n=Math.ceil(n*.5);
 for(let i=0;i<n;i++){
 const a=dir+(Math.random()-.5)*spread,s=(.3+Math.random()*.85)*power;
 const coin=kind==='coin';
 particles.push({x,y,kind,vx:Math.cos(a)*s,vy:Math.sin(a)*s,r:(.4+Math.random())*(coin?10:kind==='star'?2.3:3.3),a:Math.random()*6,life:coin?1.95:.36+Math.random()*.54,gravity:coin?1120:kind==='star'?385:155,drag:coin?.65:2.1,spin:7+Math.random()*14,color:colors[i%6],trail:kind==='star'?.02:.052});
 }
 const cap=lite?190:380;if(particles.length>cap)particles.splice(0,particles.length-cap);play();
 }
 function lock(el,j){
 const r=el.getBoundingClientRect();jet(r.left+r.width*.5,r.bottom-8,11,220,-Math.PI/2,3.7,'star');
 }
 function finale(big){
 if(reduce())return;
 const tag=stamp,pow=Math.max(430,Math.min(1260,h*1.45));
 for(let i=0;i<(big?8:4);i++)setTimeout(()=>{
 if(tag!==stamp)return;
 jet(w*(i%2?.76:.24),h*(.12+Math.random()*.33),big?40:25,Math.min(440,w*.7),0,Math.PI*2,'star');
 if(big&&i<4)jet(w*(i%2?.97:.03),h*.9,13,pow,i%2?-1.95:-1.19,.94,'coin');
 },i*210);
 }
 function strike(){
 jet(w*.5,h*.53,52,Math.min(890,w*1.35),0,Math.PI*2,'dash');
 }
 return {lock,clear,finale,strike};
})();
function curtain(g){
 clearTimeout(g.revealTimer);g.root.querySelector('.spectacle')?.remove();
 g.root.classList.remove('reveal');
}
const moves17=[[["目標設定",7,9],["対象の絞り込み",4],["現状把握",7],["制約整理",11],["ゴール共有",5,8],["論点整理",8,7],["課題の特定",7,9],["仮説出し",6,4],["反論を検証",7,6],["真因の特定",6,8],["施策立案",10,5],["対案提示",7,6],["意思決定",8,7],["撤退基準の設定",7,10],["議論をドライブ",10,7],["リスクの検証"],["実行計画"],["意思決定"],["工程分解",7,8],["指標の設定",12,10],["役割分担",7,7],["合意形成",10,5],["在庫管理",13,8],["条件の統一",7,10]],[["目標設定",9],["対象の絞り込み",9,8],["現状把握",7,7],["制約整理",10],["ゴール共有",9,6],["論点整理",7,11],["優先順位づけ",8],["仮説出し",9],["仮説検証",7,6],["真因の特定",11],["施策立案",6,5],["対案提示",8],["採算の見極め",10,6],["撤退基準の設定",7,8],["議論をドライブ",8,8],["実行計画"],["仮説検証"],["採算の見極め"],["仮説検証",7,9],["指標の設定",12,9],["役割分担",5,9,5],["現場との合意",8,10],["リスク管理",8,5,8],["条件の統一",10,6]],[["目標設定",6,7],["対象の絞り込み",9,4],["現状把握",8],["制約整理",7,6],["ゴール共有",5,8],["論点整理",6,6],["傾向の分析",8],["仮説出し",7],["反証",8,7],["課題の特定",6,6],["施策立案",8],["対案提示",7,5],["意思決定",8,5],["撤退基準の設定",10,7],["議論をドライブ",5,6],["効果検証"],["撤退基準の設定"],["意思決定"],["効果検証",10,7],["指標の設定",7,7],["実行計画",7,8,5],["合意形成",8,4,6],["リスク管理",7,9],["条件の統一",7,8]],[["目標の再定義",8],["範囲の明確化",9,6],["現状把握",8],["制約整理",11,6],["ゴール共有",8,7],["論点整理",9,9],["数値で裏付け",9],["仮説出し",6,8],["論点の絞り込み",7,5],["真因の特定",8,9],["施策立案",7,8],["対案提示",8,4],["優先順位づけ",10],["検証設計",8,7],["議論をドライブ",10],["業務改善"],["現場との合意"],["優先順位づけ"],["実態調査",6,8,9],["指標の設定",8,4,11],["引き継ぎ設計",4,8,8],["合意形成",11,6],["リスク管理",7,6,9],["情報管理",7,10,8]],[["言葉の定義",9],["範囲の明確化",9],["現状把握",7],["制約整理",10],["ゴール共有",6,7],["論点整理",8],["対象の絞り込み",9],["仮説出し",9,8],["反証",9],["真因の特定",9],["施策立案",9],["対案提示",8],["意思決定",7,7],["検証設計",9,4],["議論をドライブ",7],["合意形成"],["効果検証"],["優先順位づけ"],["効果検証",10,4,8],["指標の設定",8,8],["役割分担",9,8],["巻き込み",12,7],["リスク管理",10,6],["代替案の用意",6,7,6]],[["指標の定義",7],["対象の絞り込み",8,8],["数値で裏付け",7],["制約整理",10],["ゴール共有",9,8],["論点整理",5,10],["優先順位づけ",10,8],["仮説出し",6,6],["反証",10],["課題の特定",6],["施策立案",5,7],["対案提示",6,7],["意思決定",6,6],["検証設計",12,5],["議論をドライブ",5,6],["効果検証"],["人員の再配置"],["意思決定"],["仮説検証",9,9,6],["効果検証",11,4,8],["実行計画",10,4,11],["対象の拡張",5,8,8],["公平性の確保",9,5,8],["リスク管理",8,4,11]]];
// Key the move to the actual statement, including HR probes with variable order.
function source17(id,n){
 if(n<15)return cases11[id].rows[n].scene.at(-1);
 return script18[id][n-15][4].replaceAll('/','')
}
function winData17(g,kind,i,quote,points){
 const id=idx11(g),n=kind==='hr'?15+Array.from({length:9},(_,k)=>source17(id,k+15)).indexOf(quote):i%15;
 const match=n>=0&&(kind!=='hr'||n>=15)&&source17(id,n)===quote;
 const [name,...cuts]=match?moves17[id][n]:['合意形成'];
 let rows=[],start=0;
 if(match&&n>=15)rows=script18[id][n-15][4].split('/');
 if(!rows.length||rows.join('')!==quote){
  rows=[];
  for(const size of cuts){rows.push(quote.slice(start,start+size));start+=size}
  rows.push(quote.slice(start))
 }
 if(rows.length===1&&quote.length>13)rows=quote.match(/.{1,11}/gu);
 const group=kind==='hr'?3:Math.floor(n/5);
 const note=kind==='mash'?'28連打 ＋ 全員賛成 12点':kind==='hr'?'人事質問　全７達成':g.boost?'発言 FEVER 突入！':'全７達成！';
 return {group,kind,name,rows,points,note}
}
function specialLogo17(title){
 return `<h1 class="royal17" aria-label="${title}">${[...title].map((c,i)=>`<i style="--j:${i}" data-glyph="${c}" aria-hidden="true">${c}</i>`).join('')}</h1>`
}
function stage17(data){
 const {group,name,kind,rows,note}=data;
 const widths=rows.map(t=>[...t].reduce((s,c)=>s+(/[0-9A-Za-z]/.test(c)?.73:1),0));
 const font=Math.min(90/Math.max(...widths),42/rows.length/1.19,11);
 const label=kind==='mash'?'<span>28連打</span>':Array.from({length:6},(_,i)=>`<svg viewBox="0 0 140 140" style="--i:${i}"><use href="#num7"/></svg>`).join('');
 const stars=Array.from({length:9},(_,i)=>`<i style="--x:${[8,92,31,88,15,64,6,81,47][i]}%;--y:${[33,30,45,52,57,34,13,6,27][i]}%;--wait:${(i*167)%1110}ms"></i>`).join('');
 const v=data.variant||'a',ids=data.ids||[1,2,3,4,5];
 const lines=['異議なし！','それでいこう！','賛成！','完璧！','決まりだね！'];
 const hand='<svg viewBox="0 0 60 200" aria-hidden="true"><path d="M14 200V104c-6-4-10-12-10-22V40c0-5 7-5 7 0v30h2V18c0-6 8-6 8 0v50h2V10c0-6 8-6 8 0v58h2V16c0-6 8-6 8 0v58l6-14c3-6 10-3 8 3l-9 33c-2 8-5 13-10 16v88z" fill="#ffd9b8" stroke="#3a1426" stroke-width="3"/><path d="M8 132h44v68H8z" fill="#1c2340" stroke="#3a1426" stroke-width="3"/><path d="M8 132h44v10H8z" fill="#fff"/></svg>';
 const extra=v==='b'?`<div class="agree17" aria-hidden="true">${ids.slice(0,5).map((id,i)=>`<div style="--i:${i}"><p>${lines[i]}</p><figure>${sprite(id)}</figure></div>`).join('')}</div>`:
  v==='c'?`<div class="hands17" aria-hidden="true">${[0,1,2,3,4].map(i=>`<i style="--i:${i}">${hand}</i>`).join('')}</div>`:
  v==='e'?`<div class="rare17" aria-hidden="true">激レア</div>`:'';
 return `<div class="wash17" aria-hidden="true"></div><div class="stage17">${extra}
 <div class="hero17" aria-hidden="true"><div class="portrait17"><i></i></div></div>
 <div class="crest17" aria-hidden="true">${label}</div>
 <div class="title17">${specialLogo17('満場一致')}</div>
 <div class="tech17"><div class="techInner17"><span>${data.variant==='e'?'超必殺':'必殺'}</span><strong data-glyph="${name}" style="--sz:${Math.min(11.8,71/name.length)}">${name}</strong></div></div>
 <div class="quote17"><div class="sash17">あなたの${group===3?'回答':'発言'}</div><div class="words17" style="--fs:${font};--count:${rows.length}">${rows.map((s,j)=>`<span style="--j:${j}">${s}</span>`).join('')}</div></div>
 <div class="praise17"><div class="cash17">＋<b>0</b><small>点</small></div><div class="tip17">${note}</div></div>
 <div class="stars17" aria-hidden="true">${stars}</div>
 </div><canvas aria-hidden="true"></canvas>
 <div class="sweep17" aria-hidden="true"></div><div class="freeze17" aria-hidden="true"><i></i></div>${speedLabel}`
}
// Bursts start at the edges, with an open centre for the award and the quote.
function paint17(canvas,group){
 const c=canvas.getContext('2d'),tau=Math.PI*2;
 const ink=['#39ebff','#f788ff','#ff8217','#6affa5'][group];
 const colors=['#ffbe18','#fff3a1',ink,'#ff4d46','#fff',ink,'#ffdd61'];
 let w,h,u,d;
 const seed=i=>{const k=Math.sin(i*1024.39+19.43)*22438.32;return k-Math.floor(k)};
 const particles=Array.from({length:162},(_,i)=>[seed(i),seed(i+161),seed(i+992),seed(i-234),colors[i%7]]);
 function resize(){
  w=canvas.clientWidth;h=canvas.clientHeight;
  const ratio=Math.min(lite?.8:1.5,devicePixelRatio,1600/Math.max(w,h));
  canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);c.setTransform(ratio,0,0,ratio,0,0);
  u=Math.min(w,h*.6);d=Math.hypot(w,h)
 }
 return ms=>{
  if(w!==canvas.clientWidth||h!==canvas.clientHeight)resize();
  c.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);c.globalAlpha=1;c.globalCompositeOperation='source-over';
  c.clearRect(0,0,w,h);
  const t=ms/1000;
  c.save();c.translate(w/2,h*.414);
  const impact=Math.max(0,1-Math.abs(t-.36)*4,1-Math.abs(t-.79)*6,1-Math.abs(t-1.51)*5);
  c.globalCompositeOperation='lighter';
  // Speed streaks with a moving vanishing point.
  for(let i=0;i<84;i++){
   const [a,b,v,k,color]=particles[i],angle=(i+a)*tau/84+.08*t;
   const phase=(v+t*(.64+k*.55))%1,r=u*(.42-.3*impact)+phase*phase*d*.7;
   const x=Math.cos(angle),y=Math.sin(angle),len=u*(.1+b*.27+impact*.34),s=(.001+k*.009)*u;
   c.globalAlpha=(.25+.7*impact)*Math.sin(phase*Math.PI);
   c.fillStyle=color;c.beginPath();c.moveTo(x*r,y*r);
   c.lineTo(x*(r+len)-s*y,y*(r+len)+s*x);c.lineTo(x*(r+len)+s*y,y*(r+len)-s*x);c.fill()
  }
  for(const moment of [.29,.72,1.49]){
   const p=(t-moment)/.64;
   if(p<=0||p>=1)continue;
   c.lineWidth=u*.029*(1-p);c.strokeStyle=moment===.72?ink:'#fff7b7';c.globalAlpha=(1-p)**2;
   c.beginPath();c.arc(0,0,(.045+p*.96)*u,0,tau);c.stroke()
  }
  c.restore();
  for(let i=0;i<particles.length;i++){
   const [a,b,v,k,color]=particles[i];
   if(i<72){
    // Fan of foil shards, followed by an upward shower of spinning gold coins.
    const age=(t-.29-b*.18);if(age<0||age>1.03)continue;
    const angle=a*tau,r=u*age*(.82+k*1.15);
    c.save();c.translate(w*.5+Math.cos(angle)*r,h*.43+Math.sin(angle)*r+u*age*age*.45);
    c.rotate(angle+age*v*8);c.globalAlpha=Math.max(0,1-age)*.9;
    c.fillStyle=color;c.beginPath();c.moveTo(0,-u*.052);c.lineTo(u*.017*v,u*.038);c.lineTo(-u*.017,0);c.fill();c.restore();continue
   }
   const age=t-.46-a*1.52;if(age<0)continue;
   const q=age%(1.9+v*.83),x=w*.5+(i%2?1:-1)*((.41+.69*b)*u+q*(.04-.12*k)*u);
   const y=h*(1.12-(.7+v*1.32)*q+.92*q*q),sz=u*(.008+.023*k);
   if(x<-sz||x>w+sz||y>h+sz||y<-sz)continue;
   c.save();c.translate(x,y);c.rotate(v*12+q*3);c.scale(.15+.85*Math.abs(Math.cos(q*8+b*8)),1);
   c.globalAlpha=Math.abs(x-w/2)<u*.44?.27:1;
   if(i%3){
    c.fillStyle=color;c.fillRect(-sz*.37,-sz*.59,sz*.74,sz*1.18)
   }else{
    for(const [s,fill] of [[1,'#b34c00'],[.91,'#fff9bf'],[.77,'#ffb807'],[.62,'#c76502'],[.51,'#ffcc17']]){
     c.fillStyle=fill;c.beginPath();c.arc(0,0,sz*s,0,tau);c.fill()
    }
    c.fillStyle='#fffb9f';c.fillRect(-.125*sz,-.43*sz,.25*sz,.86*sz)
   }
   c.restore()
  }
 }
}
async function unanimous17(g,data){
 let {points,rows,kind,group}=data;
 const el=document.createElement('section'),quiet=reduce();
 // Five looks for 満場一致, picked at random (user, 2026-12-17): A original, B 異議なし,
 // C 挙手, D 議事録ハンコ, and a rare rainbow E about one time in ten.
 const variant=Math.random()<.1?'e':'abc'[chance(3)]; // 議事録 version removed (user, 2026-12-17)
 data={...data,variant,ids:(g.ids||[]).length>=5?g.ids:[1,2,3,4,5]};
 el.className='show17 v17-'+variant+' '+lead22(g).theme+' style17-'+group+(quiet?' calm17':'');
 el.setAttribute('aria-label','満場一致　必殺技 '+data.name+'　'+rows.join('')+'　＋'+points+'点');
 // 地蔵ちゃん has three 満場一致 portraits; pick one each time.
 const lead=lead22(g),win=lead.wins?lead.wins[chance(lead.wins.length)]:lead.win;
 el.style.setProperty('--art','url('+art[win]+')');
 el.style.setProperty('--cut','url('+art[lead22(g).closeup]+')');
 el.innerHTML=stage17(data);
 const draw=paint17(el.querySelector('canvas')),cash=el.querySelector('.cash17 b');
 // 1.5s shorter than the original (user, 2026-12-17: −0.5s, then −1s more).
 const duration=Math.max(3000,460+rows.join('').length*109);
 let last=-100,step=0;
 if(kind!=='slot'){mix.stop();mix.cue('vSeven',.91,.1)}
 if(quiet)mix.cue('gilded',.55);
 else{mix.win17();useSiren(20,.63,.02);buzz([35,36,50,27,70])}
 const extra17={
  b:[[150,()=>mix.cue('lock0',.5)],[320,()=>mix.cue('lock1',.5)],[490,()=>mix.cue('lock2',.5)],[660,()=>mix.cue('lock0',.55)],[830,()=>{mix.cue('lock2',.6);mix.cue('answerUp',.45)}]],
  c:[[240,()=>{mix.cue('boom12',.6);buzz(30)}],[2150,()=>mix.cue('answerUp',.5)]],
  d:[[1300,()=>{mix.cue('boom12',.85);mix.cue('lock2',.6);buzz([50,30,40])}]],
  e:[[60,()=>{mix.cue('chorus4',.6);mix.cue('rewardWave',.5)}],[1200,()=>{mix.cue('winCoins',.6);mix.cue('glass12',.5);buzz([20,30,20])}]]
 }[variant]||[];
 let xstep=0;
 const times=[320,690,965,1510,2220];
 const beats=[
  ()=>{mix.cue('boom12',.66);mix.cue('gilded',.38);buzz(42)},
  ()=>{mix.cue('glass12',.53);mix.cue('lock2',.56);buzz(34)},
  ()=>{mix.cue('answerUp',.55);mix.cue('crack',.38);buzz(15)},
  ()=>{mix.cue('winCoins',.72);mix.cue('rewardWave',.47);buzz(24)},
  ()=>{mix.cue('chorus4',.58);mix.cue('lock2',.6);buzz([18,24,44])}
 ];
 await playCut(g,el,duration,age=>{
  if(!quiet&&age-last>=25){draw(age);last=age}
  while(!quiet&&step<times.length&&age>=times[step])beats[step++]();
  while(!quiet&&xstep<extra17.length&&age>=extra17[xstep][0])extra17[xstep++][1]();
  const progress=quiet?1:Math.max(0,Math.min(1,(age-1510)/710));
  const amount=Math.round(points*(1-(1-progress)**3));
  if(cash.textContent!==String(amount))cash.textContent=amount;
 });
 // The 満場一致 music keeps playing to its end after the show (user, 2026-12-17).
}


const exhibits17=[['slot',0,5,102],['slot',0,7,106],['slot',0,14,115],['mash',1,10,40],['mash',3,13,40],['hr',5,17,94]];
function winList17(){
 modal('満場一致の必殺技',`<p class="fine">演出を選んで再生。戦績には入りません。</p>
 <div class="grid17">${exhibits17.map(([kind,id,n],i)=>`<button data-act="testWin17" data-id="${i}"><small>${kind==='mash'?'28連打':kind==='hr'?'人事の最終質問':'全７'}　／　${cases11[id].title}</small><b>${moves17[id][n][0]}</b><span>▶</span></button>`).join('')}</div><button class="btn" data-act="gallery">演出一覧へ</button>`)
}
async function testWin17(i){
 const [kind,caseId,n,points]=exhibits17[i];
 popup.close();
 const g=game={caseId,lead22:lobby22,demo:true,boost:kind==='slot'&&n<14};
 screen('guestDemo','');mix.mood('rush');
 if(kind==='slot')mix.award({jackpot:true},true,false);
 await unanimous17(g,winData17(g,kind,n,source17(caseId,n),points));
 if(game===g&&screenName==='guestDemo'){home();winList17()}
}


// Full-screen light show. World coordinates use a short side of 440 units.
// Each effect has its own geometry and clock. No per-frame random draws.
const lightshow=(()=>{
 const shots=[],tau=2*Math.PI,{sin,cos}=Math;
 const U=n=>n-Math.floor(n),R=n=>U(sin(n*14.456+93.81)*49313.08);
 const artSet=Array.from({length:27},(_,i)=>{const a=new Image();a.src=art['p'+i];return a});
 const add=(name,a,b,paint)=>shots.push({name,a,b,paint});
 let c,W,H,D,A,B,T,L;
 const gold='#ffda38',ice='#92fcff',white='#fffbe1',pink='#ff57cd';
 function repeat(n,f){for(let i=0;i<n;i++)f(i,i/n)}
 function at(x,y,a,f){c.save();c.translate(x,y);c.rotate(a);f();c.restore()}
 function poly(ps,col,w=0,loop=true){
 c.beginPath();ps.forEach(([x,y],j)=>j?c.lineTo(x,y):c.moveTo(x,y));if(loop)c.closePath();
 if(w){c.strokeStyle=col;c.lineWidth=w;c.stroke()}else{c.fillStyle=col;c.fill()}
 }
 function line(x,y,u,v,col,w){c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()}
 function dot(x,y,r,col){if(r<=0)return;c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=col;c.fill()}
 function arc(x,y,r,col,w=2,a=0,b=tau){if(r<=0)return;c.beginPath();c.arc(x,y,r,a,b);c.strokeStyle=col;c.lineWidth=w;c.stroke()}
 function polar(a,r){return [cos(a)*r,sin(a)*r]}
 function ngon(n,r,rot=0){return Array.from({length:n},(_,i)=>polar(rot+tau*i/n,r))}
 function star(x,y,r,k,color,a=0){poly(Array.from({length:k*2},(_,i)=>{const [dx,dy]=polar(i*Math.PI/k+a,r*(i%2?.34:1));return [x+dx,y+dy]}),color)}
 function text(s,x,y,px,col){c.font=px+'px Dela, sans-serif';c.fillStyle=col;c.textAlign='center';c.textBaseline='middle';c.fillText(s,x,y)}
 const both=fn=>{fn(-1);fn(1)};
 function scatter(n,speed,f){
 repeat(n,i=>{const q=U(R(i)+T*speed*(.55+R(i+401)));f(i,R(i+37)*W-W/2,(2*q-1)*H*.63, .3+R(i+66),q)})
 }
 function sparkle(x,y,r,col){star(x,y,r,4,col);dot(x,y,r*.21,white)}
 // 01–06: sky
 add('論点大展開','#bf69ff','#4cbdff',()=>{
 repeat(5,(i,k)=>repeat(75,(j,u)=>{const a=k*tau+u*4-T*3.4,r=D*.6*u**1.65;
 dot(cos(a)*r,sin(a)*r,1+u*6,j%4===0?white:i%2?A:B)}))
 });
 add('反論一閃','#69dfff','#9a69ff',()=>{
 repeat(11,(i,k)=>{const pts=[];repeat(22,(j,q)=>{const a=k*tau+.12*sin(q*15+i+T*6)+.037*sin(j*33+T*21);pts.push(polar(a,33+q*D*.63))});
 poly(pts,B+'59',12,false);poly(pts,A,5,false);poly(pts,white,1.7,false)})
 });
 add('神回答連発','#fe3969','#ffac53',()=>{
 scatter(60,.75,(i,x,y,r,q)=>{x+=W*(.5-q)*.6;const dx=100*r;line(x,y,x+dx,y-dx*1.45,A+'90',r*8);line(x,y,x+dx*.6,y-dx*.87,B,r*3);sparkle(x,y,11*r,white)})
 });
 add('議論急加速','#26ffed','#3c8fff',()=>{
 repeat(210,i=>{const a=R(i)*tau, q=U(R(i+300)+T*.91),r=35+q**3*D*.65;
 line(...polar(a,r),...polar(a,r+q*q*114),i%3?A:B,1+q*q*3);dot(...polar(a,r),q*2.8,white)})
 });
 add('売上倍増案','#ffac09','#ff4358',()=>{
 scatter(52,.48,(i,x,y,r)=>at(x,y,T+R(i)*4,()=>{c.scale(.11+Math.abs(cos(T*6+i)),1);dot(0,0,22*r,A);arc(0,0,18*r,white,2);text('¥',0,1,20*r,'#aa4011')}))
 });
 add('意見の一致','#ff517d','#6acbff',()=>{
 repeat(8,i=>{const q=U(T*.59+.138*i),x=W*(.42-i%4*.28),y=(i<4?-.31:.27)*H+60*sin(i),r=163*Math.sqrt(q);c.save();c.globalAlpha*=1-q*q;
 repeat(44,(j,k)=>{const a=k*tau,s=r*(j%2?.64:1),dx=cos(a)*s,dy=sin(a)*s;line(x+dx,y+dy+q*q*75,x+dx*.75,y+dy*.75+q*q*54,[A,B,gold,pink][i%4],3);dot(x+dx,y+dy+q*q*75,2.2,white)});c.restore()})
 });
 // 07–12: systems
 add('沈黙の地蔵','#69fbff','#306fff',()=>{
 repeat(35,(i,k)=>at(0,0,k*tau+.08*sin(T+i),()=>{const r=80+R(i)*110+27*cos(i+T*4);poly([[r,0],[D*.6,-42],[D*.6,62]],B+'65');poly([[r,0],[D*.6,-42],[D*.6,5]],A+'bb');line(r,0,D*.6,5,white,1.6)}))
 });
 add('前提を再定義','#bb77ff','#ff4272',()=>{
 for(let x=-W/2;x<W/2;x+=25)for(let y=-H/2;y<H/2;y+=25){
 const q=(1+cos(Math.hypot(x,y)*.035-T*7))*.5,r=q*10;c.fillStyle=(R(x+y*3)>.6?A:B)+(q>.95?'cc':'6b');c.fillRect(x-r,y-r,2*r,2*r)}
 });
 add('多角的分析','#ff88ff','#30fcff',()=>{
 repeat(12,(i,k)=>at(0,0,k*tau+T*.28,()=>{repeat(6,j=>{const r=32+j*76+26*cos(T*4+j);const pts=[[r,0],[r+78,-r*.22],[r+132,0],[r+78,r*.22]];
 poly(pts,(j%2?B:A)+'39');poly(pts,j%2?A:B,2);line(r,0,r+132,0,white,1)})}))
 });
 add('質問ラッシュ','#3dffce','#ca3aff',()=>{
 const n=40,d=W/n;
 repeat(n,(i,k)=>both(sign=>{const h=H*(.19+.21*(.5+.5*cos(k*22-T*7))+.08*sin(T*9+i));
 for(let j=0;j<h;j+=10){c.fillStyle=j/h>.88?white:j/h>.65?A:B;c.fillRect(-W/2+i*d,sign*(H/2-j),d*.8,7)}}))
 });
 add('意見開花','#ffa8de','#ec256e',()=>{
 scatter(130,.32,(i,x,y,r)=>at(x+50*sin(i+T*3),y,i+T*4,()=>{c.scale(r*cos(T*2+i),r);c.fillStyle=i%3?A:white;c.beginPath();c.moveTo(0,14);c.bezierCurveTo(-20,-5,-7,-22,0,-10);c.bezierCurveTo(6,-20,19,-3,0,14);c.fill()}))
 });
 add('議論軌道修正','#18dfff','#ff27d5',()=>{
 repeat(17,(i,k)=>{const z=U(k+T*.52)**2,d=18+z*D*.6;at(0,0,(z-.5)*sin(T*2)*.36,()=>{poly([[-d,-d],[d,-d],[d,d],[-d,d]],i%2?A:B,1+z*5)})});
 repeat(8,(i,k)=>line(0,0,...polar(k*tau,D),white+'99',1.6))
 });
 // 13–18: lucky symbols
 add('議長就任','#ffbc24','#b831ff',()=>{
 scatter(36,-.36,(i,x,y,r)=>at(x,y,.22*sin(T*4+i),()=>{c.scale(r,r);const pts=[[-18,13],[-26,-16],[-11,-4],[0,-26],[11,-4],[26,-16],[18,13]];
 poly(pts,A);poly(pts,white,2);line(-17,19,17,19,gold,5);dot(0,2,6,B)}))
 });
 add('論点一本化','#ff7e18','#ffcf39',()=>{
 const d=138+18*sin(T*3);
 repeat(90,(i,k)=>{const a=k*tau+T*.22;line(...polar(a,d),...polar(a,d+15+42*R(i)*(.5+.5*sin(T*5+i))),i%3?A:B,3)});
 dot(0,0,d,'#0e0722');arc(0,0,d,A+'60',30);arc(0,0,d,B,9);arc(0,0,d,white,3);
 sparkle(...polar(T*2.2,d),44,white)
 });
 add('仮説検証','#60fcff','#ab60ff',()=>{
 repeat(6,(i,k)=>at(0,0,k*Math.PI+T*.42,()=>{c.scale(1,.31);arc(0,0,260,i%2?A:B,5);const a=T*4+i;dot(...polar(a,260),18,white);dot(...polar(a+.17,260),8,A)}))
 });
 add('議論白熱','#ff6600','#ffcc18',()=>{
 repeat(65,(i,k)=>{const a=k*tau+T*.14,r=90+Math.abs(sin(T*4+i))*90;
 poly([polar(a,r),polar(a+.052,D*.74),polar(a+.14,D*.74)],i%2?A+'ac':B+'bc');line(...polar(a,r),...polar(a+.07,D*.62),white,1.5)})
 });
 add('共感の連鎖','#ff2966','#ffbadb',()=>{
 scatter(62,-.4,(i,x,y,r)=>at(x+22*cos(T*4+i),y,.32*cos(T*3+i),()=>{c.scale(r,r);c.fillStyle=i%2?A:B;c.beginPath();c.moveTo(0,20);c.bezierCurveTo(-53,-14,-9,-30,0,-9);c.bezierCurveTo(12,-30,48,-13,0,20);c.fill();dot(-9,-10,3,white)}))
 });
 add('合意の扇','#ffbe15','#e91e4f',()=>{
 both(sign=>repeat(4,(i,k)=>at((k-.35)*W,sign*H*.53,sign===1?-Math.PI/2:Math.PI/2,()=>{
 const d=H*.31+22*sin(T*5+i);
 repeat(16,j=>{const an=(j-8)*(.113+.04*sin(T*4+k));poly([[0,0],polar(an,d),polar(an+.13,d)],j%2?A:B);line(0,0,...polar(an,d*.7),white,1.5)});arc(0,0,d*.77,white,3,-.85,.85)
 })))
 });
 // 19–24: debate
 add('全員賛成','#ff103c','#ffae0f',()=>{
 repeat(3,j=>repeat(12,(i,k)=>{const a=k*tau+T*(j%2?1:-1);at(...polar(a,140+j*123),a+Math.PI/2,()=>{text('7',0,0,54,B);text('7',0,-1,43,A)})}))
 });
 add('発言者集結','#c153ff','#ffe922',()=>{
 repeat(10,(i,k)=>{const a=k*tau+T*.25,x=(W*.43)*cos(a),y=(H*.395)*sin(a),pic=artSet[face22(game?.ids?.[i%5]||i+16)],h=110+16*sin(i+T*6),w=h*pic.naturalWidth/pic.naturalHeight;
 if(pic.naturalWidth){dot(x,y,57,i%2?A:B);arc(x,y,57,white,3);c.drawImage(pic,x-w/2,y-h/2,w,h)}})
 });
 add('結論先出し','#dc1e42','#ffde47',()=>{
 repeat(112,(i,k)=>{const a=k*tau,r=(.1+.34*U(R(i)-T*.49))*D;
 poly([polar(a,r),polar(a-.031,D*.66),polar(a+.031,D*.66)],[A,B,white][i%3])})
 });
 add('論点特定','#ff4263','#ffad47',()=>{
 repeat(5,j=>repeat(6,(i,k)=>{const a=k*tau+T*(j%2?1:-1)*.6;
 arc(0,0,94+j*41,i%2?A:B,j===1?11:3,a,a+.88);line(...polar(a,93+j*41),...polar(a,113+j*41),white,3)}));
 both(s=>{line(s*98,0,s*W,0,A,2);line(0,s*98,0,s*H,A,2)})
 });
 add('提案書殺到','#44baff','#89fff4',()=>{
 scatter(53,.47,(i,x,y,r)=>at(x+70*sin(i+T*3),y,cos(T*2+i),()=>{c.scale(r,r);c.fillStyle=white;c.fillRect(-20,-28,40,56);c.fillStyle=i%2?A:B;c.fillRect(3,-23,12,15);text('ES',-8,-16,10,'#30458c');repeat(5,j=>line(-15,j*5,15,j*5,'#314092',1))}))
 });
 add('データ分析','#28ffb1','#00cdbd',()=>{
 const n=Math.ceil(W/25);repeat(n,(i,k)=>{const p=U(R(i)+T*(.4+R(i+200)*.5));repeat(13,j=>{const y=U(p-j*21/H)*H-H/2;
 text(String((i+j+Math.floor(T*6))%10),k*W-W/2+11,y,17,j===0?white:j<6?A:B+'88')})})
 });
 // 25–30: extremes
 add('緊急動議','#ff1538','#ffcb27',()=>{
 both(sign=>at(0,sign*H*.33,sign*-.15,()=>{
 c.fillStyle='#29070d';c.fillRect(-D,-54,D*2,108);
 both(d=>repeat(Math.ceil(D/13),i=>{const x=(i*26-D)+U(T*4)*26;poly([[x,d*36],[x+12,d*36],[x+24,d*54],[x+12,d*54]],B)}));
 repeat(9,i=>text('GD VOTE',(i-4)*188+U(T)*188*sign,0,32,A))
 }))
 });
 add('地蔵の大逆転','#ff641b','#ffdc28',()=>{
 both(s=>repeat(19,(i,k)=>{const x=s*(W*.3+90*sin(k*3)),y=(k-.55)*H*.75-55*cos(T*4);
 poly([[0,52],[x*.65,y*.58-24],[x,y],[x*.71,y*.68+26]],i%2?A:B);
 line(s*30,38,x,y,white,1.8)}))
 });
 add('代案乱舞','#ff1f60','#ff98cd',()=>{
 repeat(140,(i,k)=>{const r=Math.sqrt(k)*D*.57,a=i*2.4+T*.4;
 at(...polar(a,r),a+T*.8,()=>{c.beginPath();c.ellipse(0,0,16+24*k,13,0,0,tau);c.fillStyle=i%2?A+'77':B+'66';c.fill();c.strokeStyle=i%3?B:A;c.lineWidth=2;c.stroke()})})
 });
 add('反論の応酬','#38bfff','#74fff1',()=>{
 repeat(8,(i,k)=>{const x=cos(i*2.4)*W*.39,y=sin(i*2.4)*H*.37,r=U(k+T*.64)*204;
 arc(x,y,r,A+'44',21);arc(x,y,r,B,3);arc(x,y,r*.8,white,1.2);dot(x,y,5,white)})
 });
 add('反論封じ','#a476ff','#3bdeff',()=>{
 for(let i=-Math.ceil(W/100);i<=Math.ceil(W/100);i++)for(let j=-Math.ceil(H/110);j<=Math.ceil(H/110);j++){
 const x=i*47,y=j*54+(i%2?27:0),h=.5+.5*cos(Math.hypot(x,y)*.026-T*5);
 at(x,y,0,()=>{poly(ngon(6,28),h>.5?A:B,2);poly(ngon(6,25*h),h>.9?B+'bb':A+'55')})}
 });
 add('仮説の連鎖','#ffbe48','#ff795e',()=>{
 both(s=>repeat(3,j=>at(0,(j-1)*H*.36,s*.55,()=>repeat(Math.ceil(D/21),i=>{
 const x=-D+i*42+U(T*3)*42;c.beginPath();c.ellipse(x,0,29,9+6*sin(i+T*6),0,0,tau);c.strokeStyle=i%2?A:B;c.lineWidth=7;c.stroke();line(x-13,-9,x+6,-9,white,2)
 }))))
 });
 // 31–36: climax
 add('発表者決定','#8d52ff','#ffee55',()=>{
 for(let i=-2;i<Math.ceil(W/49)+2;i++)for(let j=-2;j<Math.ceil(H/49)+2;j++){
 const corner=(x,y)=>[-W/2+(x+U(T*2)*2)*49,-H/2+y*49+sin(x*.66+y*.3+T*5)*26];
 poly([corner(i,j),corner(i+1,j),corner(i+1,j+1),corner(i,j+1)],(i+j)%2?A+'99':white+'c0')}
 });
 add('最優秀発言','#ffb319','#fff781',()=>{
 both(s=>repeat(24,(i,k)=>{const a=k*2.85+.14,x=s*sin(a)*W*.42,y=cos(a)*H*.43;
 at(x,y,s*(a-.74+(i%2?.82:0)+.12*sin(T*6+i)),()=>{c.beginPath();c.ellipse(0,0,25,8,0,0,tau);c.fillStyle=i%2?A:B;c.fill();line(-20,0,20,0,white,1.4)})}))
 });
 add('プレゼン喝采','#ec45fa','#37cfff',()=>{
 repeat(8,(i,k)=>{const x=(k-.44)*W,ex=sin(i+T*2.6)*W*.64;
 poly([[x,-H/2],[ex-74,H/2],[ex+74,H/2]],(i%2?A:B)+'66');dot(x,-H/2,15,white)});
 repeat(65,(i,k)=>at((k-.5)*W,H*.52,sin(T*6+i*.14)*.56,()=>line(0,0,0,-40-80*R(i),[A,B,gold,ice][i%4],9)))
 });
 add('因果を証明','#ffa831','#ad55ff',()=>{
 repeat(76,(i,k)=>{const a=k*12+T*3.3,x=sin(a)*W*.41,y=(k-.5)*H;
 if(i%3===0)line(-x,y,x,y,white+'88',2);
 dot(x,y,9+5*cos(a),A);dot(-x,y,9-5*cos(a),B)})
 });
 add('残り１分の提案','#01c4ff','#fed23b',()=>{
 repeat(5,i=>{const r=120+i*67;
 arc(0,0,r,i%2?B:A,2);repeat(60,(j,k)=>{const a=k*tau-T*(i%2?.28:-.29);
 line(...polar(a,r-2),...polar(a,r-(j%5?9:20)),j%5?A:B,2)})});
 repeat(12,(i,k)=>text(String(i+1),...polar((k-2/12)*tau,154),20,white));
 line(0,0,...polar(-T*4,D*.54),B,6);line(0,0,...polar(-T*2,200),white,4)
 });
 add('満場一致の結論','#11fff5','#ff59b6',()=>{
 repeat(5,(i,k)=>{const pts=[];repeat(96,(j,u)=>pts.push([(u-.5)*W,(-.4+k*.29+.07*sin(u*9+i+T*3)+.03*cos(u*19-T*4))*H]));
 pts.forEach(([x,y])=>line(x,y,x+12,y-75-58*sin(x+T*3),(i%2?A:B)+'49',5));
 poly(pts,i%2?A:B,3,false)});
 repeat(4,(i,k)=>{const pts=[];repeat(51,(j,u)=>pts.push([(u-.5)*W*1.06,(.19+k*.31+.09*R(j+i*12)+.02*sin(i+T*4))*H]));poly(pts,i%2?B:A,3,false)})
 });
 function draw(canvas,id,t,layer=-1){
 if(skip30(canvas))return;
 const width=innerWidth,height=innerHeight;
 const scale=Math.min(lite?.8:1.65,devicePixelRatio||1,1400/Math.max(width,height));
 const w=Math.round(width*scale),h=Math.round(height*scale);
 if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
 c=canvas.getContext('2d');const size=Math.min(w,h)/440;
 W=w/size;H=h/size;D=Math.hypot(W,H);T=t;L=id;
 c.setTransform(size,0,0,size,w/2,h/2);
 const shot=shots[id];A=shot.a;B=shot.b;
 const g=c.createRadialGradient(0,0,0,0,0,D*.57);
 g.addColorStop(0,'#0a0425');g.addColorStop(.48,B+'66');g.addColorStop(1,'#08031b');
 c.fillStyle='#090526';c.fillRect(-W/2,-H/2,W,H);c.fillStyle=g;c.fillRect(-W/2,-H/2,W,H);
 if(layer>=0){c.save();c.globalAlpha=.44;shots[layer].paint();c.restore()}
 c.save();shot.paint();c.restore();
 repeat(49,i=>{const z=U(R(i)+t*.6);sparkle((R(i+100)-.5)*W,(R(i+211)-.5)*H,sin(z*Math.PI)*5.5,white)});
 }
 return {shots,draw,artSet};
})();
// Keep the original GD point ledger intact. The HR gauge is a monotone,
// tenth-precision projection with exact easy, hard and MAX boundaries.
function hr(score){
 const s=Math.max(0,score);
 const v=s<=1020?300+s*500/1020:s<=1250?800+(s-1020)*200/230:1000+(s-1250)*300/250;
 // No ceiling: past 130.0 (1500 points) the rating keeps climbing at the same pace.
 return (Math.floor(v+1e-7)/10).toFixed(1)
}
const bestHR=s=>s?hr(s):'—';
const sectors9=[["コンサル", "戦略立案", "マッキンゼー・アンド・カンパニー", "ボストン コンサルティング グループ", "ベイン・アンド・カンパニー", "A.T. カーニー", "アーサー・ディ・リトル", "ローランド・ベルガー", "ドリームインキュベータ", "経営共創基盤", "野村総合研究所", "アクセンチュア", "PwCコンサルティング", "KPMGコンサルティング", "ベイカレント", "日本総合研究所", "三菱総合研究所", "三菱UFJリサーチ＆コンサルティング", "アビームコンサルティング", "クニエ", "シグマクシス", "フロンティア・マネジメント", "タナベコンサルティング", "リブ・コンサルティング", "船井総合研究所", "山田コンサルティンググループ", "日本M&Aセンター"], ["銀行・証券", "投資分析", "ゴールドマン・サックス", "モルガン・スタンレー", "J.P.モルガン", "バンク・オブ・アメリカ", "UBS", "シティグループ", "バークレイズ", "ドイツ銀行", "日本政策投資銀行", "あおぞら銀行", "野村證券", "大和証券", "三菱UFJ銀行", "三井住友銀行", "みずほ銀行", "三菱UFJ信託銀行", "三井住友信託銀行", "SMBC日興証券", "りそな銀行", "SBI証券", "楽天証券", "千葉銀行", "横浜銀行", "静岡銀行", "福岡銀行"], ["商社・卸売", "事業投資", "三菱商事", "伊藤忠商事", "三井物産", "住友商事", "丸紅", "豊田通商", "双日", "兼松", "阪和興業", "長瀬産業", "岩谷産業", "稲畑産業", "日鉄物産", "メタルワン", "岡谷鋼機", "蝶理", "伊藤忠丸紅鉄鋼", "豊島", "ユアサ商事", "国分グループ本社", "三菱食品", "日本アクセス", "山善", "加賀電子", "トラスコ中山"], ["テクノロジー", "プロダクト企画", "Google", "Apple", "Microsoft", "NVIDIA", "Amazon", "Meta", "OpenAI", "Netflix", "Adobe", "Salesforce", "Oracle", "SAP", "IBM", "シスコシステムズ", "インテル", "デル・テクノロジーズ", "日本ヒューレット・パッカード", "ServiceNow", "Datadog", "Snowflake", "パロアルトネットワークス", "フォーティネット", "Red Hat", "アトラシアン", "Cloudflare"], ["ネット・アプリ", "サービス開発", "Preferred Networks", "メルカリ", "LINEヤフー", "サイバーエージェント", "楽天グループ", "ディー・エヌ・エー", "SmartHR", "マネーフォワード", "freee", "Sansan", "ビズリーチ", "エムスリー", "MIXI", "カカクコム", "ZOZO", "GMOインターネットグループ", "サイボウズ", "BASE", "ココナラ", "ラクス", "ユーザベース", "クックパッド", "ウェルスナビ", "タイミー", "note"], ["広告・メディア", "企画制作", "電通", "博報堂", "フジテレビジョン", "日本テレビ放送網", "TBSテレビ", "テレビ朝日", "テレビ東京", "集英社", "講談社", "小学館", "日本経済新聞社", "KADOKAWA", "朝日新聞社", "読売新聞東京本社", "毎日新聞社", "ADKマーケティング・ソリューションズ", "東急エージェンシー", "ジェイアール東日本企画", "電通デジタル", "博報堂DY ONE", "オプト", "セプテーニ", "ベクトル", "PR TIMES", "サニーサイドアップ"], ["不動産・住宅", "都市開発", "三井不動産", "三菱地所", "森ビル", "東急不動産", "住友不動産", "東京建物", "野村不動産", "ヒューリック", "森トラスト", "NTT都市開発", "日鉄興和不動産", "三菱地所レジデンス", "三井不動産レジデンシャル", "東急リバブル", "三井不動産リアルティ", "大和ハウス工業", "積水ハウス", "住友林業", "旭化成ホームズ", "一条工務店", "ミサワホーム", "オープンハウスグループ", "大東建託", "飯田グループホールディングス", "タマホーム"], ["食品・飲料", "商品企画", "サントリーホールディングス", "味の素", "アサヒビール", "キリンビール", "日清食品", "明治", "サッポロビール", "江崎グリコ", "カゴメ", "キッコーマン", "ヤクルト本社", "森永製菓", "ロッテ", "カルビー", "ハウス食品", "キユーピー", "森永乳業", "雪印メグミルク", "日清製粉グループ本社", "ニチレイフーズ", "日本ハム", "日清オイリオグループ", "ニッスイ", "伊藤園", "山崎製パン"], ["自動車・輸送機器", "新規事業", "トヨタ自動車", "本田技研工業", "デンソー", "日産自動車", "ヤマハ発動機", "豊田自動織機", "アイシン", "スズキ", "マツダ", "SUBARU", "ブリヂストン", "いすゞ自動車", "三菱自動車工業", "川崎重工業", "日野自動車", "ダイハツ工業", "ジェイテクト", "豊田合成", "トヨタ紡織", "住友ゴム工業", "横浜ゴム", "Astemo", "日本精工", "NTN", "エフ・シー・シー"], ["電機・半導体", "技術戦略", "キーエンス", "ソニーグループ", "東京エレクトロン", "レーザーテック", "ディスコ", "日立製作所", "アドバンテスト", "村田製作所", "パナソニック ホールディングス", "三菱電機", "キヤノン", "富士フイルム", "ルネサス エレクトロニクス", "キオクシア", "ローム", "京セラ", "TDK", "オムロン", "ニコン", "リコー", "セイコーエプソン", "ブラザー工業", "シャープ", "ミネベアミツミ", "アルプスアルパイン"], ["ゲーム・エンタメ", "コンテンツ企画", "任天堂", "ソニー・インタラクティブエンタテインメント", "オリエンタルランド", "バンダイナムコエンターテインメント", "ポケモン", "スクウェア・エニックス", "カプコン", "コナミデジタルエンタテインメント", "セガ", "Cygames", "東宝", "ソニー・ミュージックエンタテインメント", "サンリオ", "タカラトミー", "コーエーテクモゲームス", "東映", "松竹", "エイベックス", "ホリプロ", "アミューズ", "バンダイ", "ブシロード", "コロプラ", "ガンホー・オンライン・エンターテイメント", "カバー"], ["航空・鉄道・物流", "輸送計画", "日本郵船", "商船三井", "川崎汽船", "全日本空輸", "日本航空", "JR東海", "JR東日本", "JR西日本", "東京メトロ", "東急", "阪急阪神ホールディングス", "小田急電鉄", "京王電鉄", "東武鉄道", "西武鉄道", "京浜急行電鉄", "京成電鉄", "JR九州", "近畿日本鉄道", "名古屋鉄道", "日本通運", "ヤマト運輸", "佐川急便", "日本郵便", "セイノーホールディングス"], ["化粧品・日用品", "ブランド戦略", "P&Gジャパン", "日本ロレアル", "資生堂", "花王", "ユニリーバ・ジャパン", "コーセー", "ライオン", "ユニ・チャーム", "ポーラ", "カネボウ化粧品", "ファンケル", "ロート製薬", "アース製薬", "小林製薬", "エステー", "マンダム", "牛乳石鹸共進社", "クラシエ", "ミルボン", "アルビオン", "オルビス", "ピジョン", "大王製紙", "王子ネピア", "サラヤ"], ["医薬・医療", "研究企画", "中外製薬", "武田薬品工業", "第一三共", "アステラス製薬", "エーザイ", "大塚製薬", "ファイザー", "アストラゼネカ", "ノバルティス ファーマ", "日本イーライリリー", "MSD", "塩野義製薬", "小野薬品工業", "協和キリン", "参天製薬", "テルモ", "オリンパス", "シスメックス", "島津製作所", "日本光電工業", "沢井製薬", "ツムラ", "ゼリア新薬工業", "久光製薬", "ニプロ"], ["通信・システム", "DX推進", "NTTデータ", "NTTドコモ", "KDDI", "ソフトバンク", "日本電気", "富士通", "電通総研", "伊藤忠テクノソリューションズ", "日鉄ソリューションズ", "SCSK", "TIS", "BIPROGY", "日立ソリューションズ", "NTT東日本", "NTT西日本", "大塚商会", "オービック", "富士ソフト", "ネットワンシステムズ", "IIJ", "NECソリューションイノベータ", "日立システムズ", "トランスコスモス", "さくらインターネット", "GMOペイメントゲートウェイ"], ["保険・決済", "リスク分析", "東京海上日動火災保険", "日本生命保険", "三井住友海上火災保険", "損害保険ジャパン", "第一生命保険", "明治安田生命保険", "住友生命保険", "プルデンシャル生命保険", "アフラック生命保険", "オリックス", "三井住友カード", "ジェーシービー", "Visa", "Mastercard", "PayPay", "三菱HCキャピタル", "東京センチュリー", "クレディセゾン", "楽天カード", "オリコ", "ソニー生命保険", "太陽生命保険", "ライフネット生命保険", "イオンフィナンシャルサービス", "ジャックス"], ["エネルギー・建設", "事業開発", "INPEX", "JERA", "東京ガス", "大阪ガス", "関西電力", "東京電力ホールディングス", "中部電力", "ENEOS", "出光興産", "電源開発", "鹿島建設", "大林組", "清水建設", "大成建設", "竹中工務店", "日揮グローバル", "千代田化工建設", "九州電力", "東北電力", "中国電力", "東邦ガス", "コスモ石油", "戸田建設", "西松建設", "五洋建設"], ["機械・素材", "生産企画", "三菱重工業", "ファナック", "信越化学工業", "AGC", "日本製鉄", "ダイキン工業", "小松製作所", "クボタ", "旭化成", "住友化学", "三井化学", "東レ", "住友電気工業", "日本ガイシ", "JFEスチール", "神戸製鋼所", "安川電機", "IHI", "荏原製作所", "DMG森精機", "SMC", "THK", "日東電工", "帝人", "レンゴー"], ["小売・アパレル", "店舗戦略", "ファーストリテイリング", "良品計画", "三越伊勢丹ホールディングス", "ニトリ", "セブン‐イレブン・ジャパン", "イオン", "髙島屋", "アシックス", "ミズノ", "ゴールドウイン", "ワコール", "ローソン", "ファミリーマート", "ヨドバシカメラ", "ビックカメラ", "ワークマン", "しまむら", "パルコ", "パルグループホールディングス", "青山商事", "ドン・キホーテ", "カインズ", "ウエルシア薬局", "スギ薬局", "エービーシー・マート"], ["人材・教育・旅行", "顧客体験設計", "リクルート", "パーソルキャリア", "JTB", "ベネッセコーポレーション", "星野リゾート", "帝国ホテル", "ホテルオークラ", "マイナビ", "パソナ", "リクルートスタッフィング", "レバレジーズ", "エス・エム・エス", "ディップ", "ジェイエイシーリクルートメント", "ワンキャリア", "リンクアンドモチベーション", "グロービス", "学研ホールディングス", "ナガセ", "明光ネットワークジャパン", "エイチ・アイ・エス", "近畿日本ツーリスト", "日本旅行", "共立メンテナンス", "アパホテル"]];
const offerLevels=[130,125,120,120,115,115,110,110,105,105,100,100,100,95,95,95,90,90,90,85,85,85,80,80,80];
const firms9=sectors9.flatMap(([industry,role,...names],sector)=>names.map((name,j)=>({id:25*sector+j,industry,sector,role,name,min:offerLevels[j]})));
const bands9=[
 ['内定通知','人事の封筒が開く','#4eefff','#2561e5',11,22],
 ['採用会議突破','満票の承認印が集結','#6fffae','#048178',16,18],
 ['役員推薦','金の推薦状が降り注ぐ','#ffe56c','#d83721',31,32],
 ['超難関内定','雷鳴とともに金の翼が開く','#ffe760','#fa2647',5,15],
 ['伝説の内定','評価限界突破、虹色の星が舞う','#fff064','#ef318a',35,31]
];
function band9(v){return v>=130?4:v>=120?3:v>=110?2:v>=100?1:0}
function firmName9(id){return firms9[id]?.name||''}
const offerNote='ゲーム内の架空の選考です。企業名は通称・旧称を含み、必要評価や内定は実際の採用とは無関係です。';
const famous9=new Set(['Google','トヨタ自動車','任天堂','三菱商事','ファーストリテイリング','電通','サントリーホールディングス','三井不動産',
 'Apple','本田技研工業','ソニーグループ','メルカリ','博報堂','味の素','日本生命保険',
 'Microsoft','NVIDIA','オリエンタルランド','フジテレビジョン','日本テレビ放送網','全日本空輸','ニトリ','資生堂','花王','アサヒビール','キリンビール','ソフトバンク','KDDI',
 'Amazon','Meta','日本航空','JR東海','日清食品','明治','ポケモン','スクウェア・エニックス','イオン','セブン‐イレブン・ジャパン','楽天グループ','TBSテレビ','テレビ朝日',
 'Netflix','OpenAI','JR東日本','JR西日本','カプコン','テレビ東京','集英社','サッポロビール','江崎グリコ','アシックス','スズキ',
 'Adobe','講談社','小学館','セガ','パナソニック ホールディングス','東京メトロ','カゴメ','キッコーマン','マツダ','SUBARU',
 '野村證券','三菱UFJ銀行','ヤクルト本社','ロッテ','森永製菓','サンリオ','ローソン','ファミリーマート','キヤノン','富士フイルム','東宝','Visa','ブリヂストン',
 '三井住友銀行','みずほ銀行','カルビー','ZOZO','PayPay','タカラトミー','ヨドバシカメラ','ビックカメラ','ハウス食品','キユーピー','ワークマン',
 'しまむら','積水ハウス','森永乳業','雪印メグミルク','オムロン','松竹','JR九州','楽天カード',
 'ヤマト運輸','バンダイ','ドン・キホーテ','日本ハム','エイチ・アイ・エス','リコー','楽天証券',
 '伊藤園','山崎製パン','佐川急便','日本郵便','シャープ','アパホテル','ニッスイ','エービーシー・マート']);
function offerRoll(g){
 const rating=+hr(g.score);
 if(g.score<g.target)return [];
 // Offers reach one level (10 points of 人事評価) higher than the rating alone would, so big names turn up
 // more often (user, 2026-12-18); still a higher rating never gets lower-ranked offers.
 // A player's first game reaches one more level, and 地蔵覚醒 lands among the top-ranked firms (120+) almost
 // every time (user, 2026-12-18). Higher ratings still never get lower-ranked offers within the same case.
 const first=read('plays',0)===0,awake=g.log.some(h=>h.awaken);
 let top=Math.min(130,Math.floor((rating+(first?20:10))/5)*5);
 if(awake)top=Math.max(top,120+5*chance(3));
 const steps=awake?[0,0,0,0,5,5]:[0,0,0,5,5,10],bounds=steps.map(d=>Math.max(80,Math.min(130,top)-d));
 const leading=g.stats.indexOf(Math.max(...g.stats));
 const affinity=[[0,1,9,13,15],[5,7,12,18,19],[2,6,8,11,16],[0,5,14,15,19],[3,4,7,10,12],[1,2,8,16,17]][leading];
 const selected=[];
 for(const [i,bound] of bounds.entries()){
  const candidates=firms9.filter(f=>f.min===bound&&!selected.some(a=>a.sector===f.sector));
  const match=candidates.filter(f=>affinity.includes(f.sector));
  const pool=i===0&&match.length&&chance(3)!==0?match:candidates;
  selected.push(pool[chance(pool.length)])
 }
 // At least one household name among the six, at the level the rating earns (user, 2026-12-18).
 if(!selected.some(f=>famous9.has(f.name))){
  const pool=firms9.filter(f=>famous9.has(f.name)&&bounds.includes(f.min));
  for(let n=0,at=chance(pool.length||1);n<pool.length;n++){
   const f=pool[(at+n)%pool.length];
   const slot=[5,4,3,2,1,0].find(i=>bounds[i]===f.min&&!selected.some((a,k)=>k!==i&&a.sector===f.sector));
   if(slot!==undefined){selected[slot]=f;break}
  }
 }
 return selected
}
// Below the bar: six entry-level firms show up, five fall into shadow and only one stays lit
// (user, 2026-12-17: 「1社しか受からなかった…」 instead of 選考敗退).
async function lone9(g){
 if(game!==g)return;
 const pool=firms9.filter(f=>f.min===80),six=[];
 // Walk the pool from a random start so a fixed random source can never loop forever.
 for(let n=0,at=chance(pool.length);n<pool.length&&six.length<6;n++){const f=pool[(at+n*7)%pool.length];if(!six.some(a=>a.sector===f.sector))six.push(f)}
 const keep=chance(6),firm=six[keep];
 g.offers=[firm];g.accepted=firm.id;g.offerPreview=false;g.lone=false;
 const collection=new Set(read('offerBook9',[]));collection.add(firm.id);save('offerBook9',[...collection]);
 fx.clear();mix.stop('reel');mix.stop('reward');mix.mood('rush');mix.duck(.3,.88);mix.cue('envelope',.65);
 screen('lone9',`<section class="decide9 shortlist9 lone9">
 <div class="offerList9">
  <div class="offerHeading9">
   <div><small>選考結果</small><h1>1社しか<br>受からなかった…</h1></div>
   <div><small>人事評価</small><strong>${hr(g.score)}</strong></div>
  </div>
  <h2>６社内定まで あと <b>${(+hr(g.target)-+hr(g.score)).toFixed(1)}</b></h2>
  <div class="candidates9" aria-label="選考結果">
  ${six.map((f,i)=>`<button tabindex="-1" data-act="lone9" class="${i===keep?'keep9':''}" style="--i:${i}">
   <span class="check9" aria-hidden="true"></span>
   <span><small>${f.industry}　${f.role}</small><b>${pretty9(f.name)}</b></span>
   <span class="stamp9">${i===keep?'内定':'不採用'}</span>
  </button>`).join('')}</div>
  <small class="fiction9">${offerNote}</small>
  <div class="decideAction9"><button class="next9" data-act="lone9" disabled>結果発表中…</button></div>
 </div></section>`);
 const root=$('.lone9'),done=()=>{root.classList.add('done9');const b=root.querySelector('.next9');b.disabled=false;b.textContent='結果を見る ▶';g.lone=true};
 if(reduce()){root.querySelectorAll('.candidates9 button:not(.keep9)').forEach(b=>b.classList.add('out9'));root.querySelector('.keep9').classList.add('rise9');done();return}
 await waitMs(900);
 const order=[...root.querySelectorAll('.candidates9 button:not(.keep9)')].sort(()=>Math.random()-.5);
 for(const b of order){
  if(game!==g||screenName!=='lone9')return;
  b.classList.add('out9');mix.cue('lock0',.45,0,'reward',.7);buzz(20);
  // Three times faster than first built (user, 2026-12-17).
  await waitMs(140)
 }
 await waitMs(350);if(game!==g||screenName!=='lone9')return;
 root.classList.add('dim9');root.querySelector('.keep9').classList.add('rise9');
 mix.cue('lock2',.6,0,'reward',1.05);mix.cue('chorus4',.45,.1);buzz([30,40,30]);
 await waitMs(900);if(game!==g||screenName!=='lone9')return;
 done()
}
function tierStyle9(t){
 const [, ,a,b]=bands9[t];
 return '--gold9:'+a+';--ink9:'+b
}
async function offerScreen(g,offers,preview=false){
 if(game!==g)return;
 // The gallery keeps the full intro. Players see all six offers immediately.
 const honors=!reduce()&&+hr(g.score)>=120;
 if(honors){
  await reveal18(g,offers);
  if(game!==g||screenName!=='honors18')return
 }
 g.offers=offers;g.offerPreview=preview;g.pick9=null;
 const tier=band9(offers[0].min);
 fx.clear();mix.stop('reel');mix.stop('reward');mix.mood('rush');mix.duck(.3,.88);mix.cue('envelope',.65);
 if(tier>=3)mix.cue('chorus4',.73,.28);
 screen('offers',`<section class="decide9 shortlist9">
 <div class="offerList9">
  <div class="offerHeading9">
   <div><small>${preview?'演出デモ':tier===4?'伝説枠 解放':tier===3?'超難関枠 解放':'最終評価'}</small><h1>６社内定！</h1></div>
   <div><small>人事評価</small><strong>${hr(g.score)}</strong></div>
  </div>
  <h2>入社する１社を選ぼう</h2>
  <div class="candidates9" role="group" aria-label="入社先の候補">
  ${offers.map((f,i)=>`<button data-act="pick9" data-id="${i}" aria-pressed="false">
   <span class="check9" aria-hidden="true"></span>
   <span><small>${f.industry}　${f.min>=130?'伝説枠':f.min>=120?'超難関枠':f.role}</small><b>${pretty9(f.name)}</b></span>
   <span><small>必要評価</small><b>${f.min}.0</b></span>
  </button>`).join('')}</div>
  <small class="fiction9">${offerNote}</small>
  ${preview?'<button class="textlink" data-act="backGallery">演出一覧へ</button>':''}
  <div class="decideAction9"><button class="next9" data-act="accept9" disabled>入社先を選択してください</button></div>
 </div></section>`);
 // Blackout, then 「人事評価 xx.x」 slams in and the six firms burst onto the list (user, 2026-12-17).
 // The 120+ reveal already had its own show.
 if(honors||reduce()){for(let i=0;i<6;i++)mix.cue('lock'+i%3,.46,.05+i*.08,'reward',.94+i*.08);return}
 const root=$('.decide9');root.classList.add('hold9');
 const intro=document.createElement('div');intro.className='intro9';intro.setAttribute('aria-hidden','true');
 intro.innerHTML=`<div><small>選考突破</small><h1>人事評価<b>${hr(g.score)}</b></h1></div>`;
 app.append(intro);
 mix.cue('tube',.6);
 await waitMs(450);if(game!==g||screenName!=='offers'){intro.remove();return}
 intro.classList.add('go9');mix.cue('boom12',.8);mix.cue('chorus4',.7,.1);useSiren(5,.6);buzz([40,30,60]);fx.finale(true);
 await waitMs(1350);
 intro.classList.add('out9');setTimeout(()=>intro.remove(),400);
 if(game!==g||screenName!=='offers')return;
 root.classList.remove('hold9');root.classList.add('burst9');
 root.querySelectorAll('.candidates9 button').forEach((b,i)=>b.style.setProperty('--i',i));
 for(let i=0;i<6;i++)mix.cue('lock'+i%3,.6,.12+i*.13,'reward',.94+i*.08)
}
function pick9(i){
 const g=game;
 if(screenName!=='offers'||!g?.offers?.[i])return;
 g.pick9=i;
 document.querySelectorAll('.candidates9 button').forEach((el,n)=>el.setAttribute('aria-pressed',String(i===n)));
 const btn=$('[data-act="accept9"]');
 btn.textContent=g.offers[i].name+'に決める';
 btn.disabled=false
}
function pretty9(name){
 const splitNames={'マッキンゼー・アンド・カンパニー':['マッキンゼー・','アンド・カンパニー'],'ボストン コンサルティング グループ':['ボストン','コンサルティング','グループ'],'サントリーホールディングス':['サントリー','ホールディングス'],'ソニー・インタラクティブエンタテインメント':['ソニー・','インタラクティブ','エンタテインメント'],'ベイン・アンド・カンパニー':['ベイン・アンド・','カンパニー']};
 return splitNames[name]?.map(s=>'<span>'+s+'</span>').join(name.includes(' ')?' ':'')||safeCompany(name)
}
function safeCompany(name){return name.replaceAll('&','&amp;')}
function tryOffer9(i){
 popup.close();
 const g=game=table('2029',i===0?0:1);
 g.demo=true;g.st=2;g.ids=g.groups[2].ids;g.topic=g.groups[2].topic;
 g.info=g.groups[2].info;g.rounds=g.rounds.slice(-TURNS);
 g.score=[1100,1250,1340,1460,1500][i];g.stats=[199,220,258,208,244,191];
 g.reports=[{earned:430,bonus:40},{earned:450,bonus:40},{earned:g.score-880,bonus:40}];
 const picked=[19,10,7,2,0][i];
 const firms=[0,2,3,10,5,9].map((sector,k)=>firms9[sector*25+Math.min(24,picked+Math.floor(k/2))]);
 
 offerScreen(g,firms,true)
}
async function accept9(){
 const g=game,f=g?.offers?.[g.pick9];
 if(screenName!=='offers'||!f)return;
 g.accepted=f.id;
 if(!g.offerPreview){
  const collection=new Set(read('offerBook9',[]));
  g.offers.forEach(n=>collection.add(n.id));save('offerBook9',[...collection])
 }
 if(!reduce()&&+hr(g.score)>=120){
  await reveal18(g,g.offers,f);
  if(game!==g||screenName!=='decision18')return
 }
 openSeal(g,f)
}
function openSeal(g,f){
 const t=+hr(g.score)>=120?band9(+hr(g.score)):band9(f.min),rare=t>=3,max=t===4;
 const [label,,a,b,bg,extra]=bands9[t],quiet=reduce();
 // Six offers get the loudest show in the game; the lone offer never comes here (user, 2026-12-17).
 const six=g.offers?.length===6;
 mix.stop('reel');mix.stop('reward');fx.clear();if(!rare){mix.duck(0,1.22);mix.cue('tube',.75)}
 const card=`<div class="doc9"><div class="docTop9">GD バトルロワイヤル　／　内定通知書</div>
 <div class="medal9"><span>${max?'★':rare?'特':'祝'}</span></div>
 <div class="field9">${f.industry}　・　${f.role}</div>
 <h2 class="${f.name.length>15?'long9':''}">${pretty9(f.name)}</h2>
 <div class="verdict9">${max?'伝説の内定':rare?'特別推薦':'内定獲得'}<i>！</i></div>
 <div class="grade9">人事評価 <b>${hr(g.score)}</b>${max?'<small> MAX</small>':''}</div><div class="signed9">内定</div></div>`;
 screen('signing',`<section class="signing9 grade9-${t}${six?' six9on':''}" style="${tierStyle9(t)}">
 <canvas></canvas><div class="sun9"></div><div class="rings9"></div>
 <div class="mail9"><div class="mailBody9"><i></i><b>GD</b></div><p>${rare?'人事部から特別通知':'人事部からの通知'}</p></div>
 <div class="regalia9">${rare?wing9():''}${card}</div><div class="slogan9">${['採用決定','採用会議突破','役員推薦','人事特別推薦','人事評価 MAX'][t]}</div>
 ${six?`<div class="six9" aria-hidden="true">${g.offers.map((o,i)=>`<i style="--i:${i}" class="${o.id===f.id?'pick9':''}"><b>内定</b><small>${safeCompany(o.name.length>9?o.name.slice(0,8)+'…':o.name)}</small></i>`).join('')}</div>
 <div class="mega9" aria-hidden="true"><b>６社</b><b>内定</b><small>全社制覇！</small></div>`:''}
 <canvas class="coins9"></canvas><button class="btn primary showSheet9" data-act="sheet9" disabled>総合結果を見る ▶</button></section>`);
 const root=$('.signing9'),can=root.querySelector('canvas'),coins=$('.coins9');
 const alive=()=>game===g&&screenName==='signing'&&root.isConnected;
 const start=performance.now(),openAt=quiet||rare?0:1220;
 let ready=false,burst=false,stamped=false,finished=false;
 function frame(now){
  if(!alive())return;
  const elapsed=Math.max(0,now-start),u=elapsed-openAt;
  if(!ready&&(quiet||rare||elapsed>=273)){
   ready=true;root.classList.add('delivered9');mix.cue('envelope',rare?.49:.76,0,'reward',rare?1.08:1.23);
  }
  if(u>=0&&!burst){
   burst=true;root.classList.add('unsealed9');climax9(root,t);mix.mood('rush');mix.duck(.21,3.1);
   mix.cue('signed',.79);mix.cue(max?'vHighest':rare?'vLegend':'vOffer',1,.06);
   if(rare)useSiren(5,.46,.07);else useSiren([3,5,10][t],.56,.06);
   fx.strike();fx.finale(true);buzz([42,60,72,90,130]);
   if(six&&!quiet){
    // Six 内定 stamps land one by one, then 「６社内定」 slams across the screen.
    for(let k=0;k<6;k++)mix.cue('lock'+k%3,.72,.08+k*.12,'reward',1+k*.1);
    setTimeout(()=>{if(!alive())return;root.classList.add('mega9on');mix.cue('boom12',.9);mix.cue('jack',.8,.05,'reward');mix.cue('winCoins',.8,.2);useSiren(10,.6);fx.finale(true);buzz([60,40,90])},880);
    setTimeout(()=>{if(alive()){fx.finale(true);mix.cue('gilded',.7)}},1700);
   }
  }
  if(burst&&!quiet){
   lightshow.draw(can,bg,u*.00076+.4,extra);
   cutStorm(can,u,t+2,{a,b});
   if(rare||six)throwGold(coins,(u+180)%2300);
  }
  if(!stamped&&(quiet||u>1780)){
   stamped=true;root.classList.add('sealed9');mix.cue('crack',.77);mix.cue('applause',.74);buzz(77);
   if(rare){fx.finale(true);mix.cue('winCoins',.68)}
   if(max){mix.cue('gilded',.74,.83);mix.cue('vOffer',.95,.9,'offerVoice')}
  }
  if(!finished&&(quiet||u>(rare?2700:2140))){
   finished=true;const button=root.querySelector('button');button.disabled=false;
   if(!g.offerPreview&&document.activeElement===app)button.focus({preventScroll:true})
  }
  if(!finished||!quiet&&u<5200)requestAnimationFrame(frame)
 }
 requestAnimationFrame(frame)
}
function wing9(){
 return [0,1].map(k=>`<svg class="plumes9 wing${k}" viewBox="0 0 300 340" aria-hidden="true"><defs><linearGradient id="au${k}" x2=".3" y2="1"><stop stop-color="#fff"/><stop offset=".3" stop-color="#fff280"/><stop offset=".61" stop-color="#ffd43b"/><stop offset="1" stop-color="#d56b00"/></linearGradient></defs><g stroke="#fffbc5" stroke-width="2.5" fill="url(#au${k})">${Array.from({length:7},(_,j)=>`<path d="M294 311 Q${30+j*18} ${206+j*17} ${6+j*23} ${5+j*46} Q${108+j*12} ${124+j*35} 295 249Z"/>`).join('')}</g></svg>`).join('')
}
function climax9(root,t){
 if(reduce())return;
 const field=document.createElement('div');
 field.className='climax9';
 field.innerHTML=`<div class="grand9"><span data-letter="内">内</span><span data-letter="定">定</span></div>`;
 root.append(field);
 const w=innerWidth,h=innerHeight,size=Math.min(w,h),rare=t>=3,amount=[12,13,22,14,32][t];
 const crest=t===4?'★':t===3?'稲妻':t===2?'推薦状':t===1?'承認':'通知';
 for(let i=0;i<amount;i++){
  const item=document.createElement('div');
  const s=i%2?1:-1,z=((37*i%79)/79),v=i*Math.PI*2/amount,d=.48*size*(1.1+z);
  let delay=0,path=[],duration=880;
  item.className='ribbon9';
  if(t===3){
   item.innerHTML='<svg viewBox="0 0 110 620" preserveAspectRatio="none"><path fill="#fff695" stroke="#fff" stroke-width="4" d="M43 0 L104 179 L58 163 L90 352 L55 325 L94 615 L15 289 L49 313 L12 113 L57 132 Z"/></svg>';
   item.style.width=size*.13+'px';item.style.height=Math.hypot(w,h)*.67+'px';
   path=['scaleY(0)','scaleY(1.5)','scaleY(1.2)'].map((k,j)=>({opacity:j===1?1:0,transform:'rotate('+i*360/amount+'deg) '+k}));
   delay=z*390;duration=560
  }else if(t===1){
   item.textContent=crest;
   const X=(z-.5)*.84*w,Y=((i*11%17)/17-.5)*h*.85,R=(z-.5)*58;
   path=[3,.94,1.02].map((k,j)=>({transform:`translate(${X}px,${Y}px) rotate(${R}deg) scale(${k})`,opacity:j===0?0:j===1?1:0}));
   delay=i*47;duration=642
  }else if(t===4){
   item.textContent=crest;
   path=Array.from({length:11},(_,j)=>{
    const n=j/10,x=w*.68*n*Math.cos(v+n*1.8),y=h*.75*n*Math.sin(v+n*1.8);
    return {opacity:Math.min(1,n*6,(1-n)*4),transform:`translate(${x}px,${y}px) rotate(${n*175}deg) scale(${.3+n*1.46})`}
   });duration=1280;delay=z*442
  }else{
   item.textContent=crest;
   path=t===2?[{opacity:0,transform:`translate(${(z-.5)*w}px,-75vh) rotate(55deg)`},{opacity:1,offset:.22},{opacity:.93,offset:.73},{opacity:0,transform:`translate(${(z-.5)*w}px,72vh) rotate(-33deg)`}]:[{opacity:0,transform:'scale(.12)'},{opacity:1,offset:.33},{opacity:0,transform:`translate(${d*Math.cos(v)}px,${d*1.7*Math.sin(v)}px) rotate(${s*40}deg) scale(1.7)`}];
   delay=z*426;duration=t===2?1510:1020
  }
  field.append(item);item.animate(path,{delay,duration,fill:'both',easing:'cubic-bezier(.2,.55,.28,1)'})
 }
 mix.cue('lock0',.83,.05);mix.cue('lock2',.81,.23);
 if(rare){mix.cue('crack',.76,.29);mix.cue('chorus'+t,.65,1.04)}
 setTimeout(()=>field.remove(),2200)
}

function sheet9(){
 if(screenName!=='signing'||$('.showSheet9').disabled)return;
 if(game.offerPreview){
  game.log=game.rounds.map(()=>({tier:4,points:46}));game.bestCombo=6;
  game.stats=[260,225,210,205,250,230].map(v=>Math.floor(v*(game.score-120)/1380));
  game.stats[0]+=game.score-120-game.stats.reduce((a,b)=>a+b,0);
  const a=game.stats;game.iq=a[0]+a[4]+a[5];game.eq=a[1]+a[2]+a[3]
 }
 finish()
}
function book9(){
 const got=new Set(read('offerBook9',[]));
 modal('内定図鑑　'+got.size+' / 500',`<div class="search9"><input id="firm9" autocomplete="off" type="search" placeholder="企業名を検索" aria-label="企業名を検索"><select aria-label="業界" id="sector9"><option value="-1">全業界</option>${sectors9.map(([name],i)=>`<option value="${i}">${name}</option>`).join('')}</select></div>
 <div class="bookFilters9"><select aria-label="必要評価" id="border9"><option value="-1">必要評価</option>${Array.from(new Set(offerLevels)).map(n=>`<option value="${n}">${n}.0</option>`).join('')}</select><label><input type="checkbox" id="won9"> 獲得済み</label><strong id="found9"></strong></div>
 <div class="fine">人事評価が各社の必要評価に届くと抽選候補に。選考突破で内定６社を図鑑に登録します。</div><p class="fine">${offerNote}</p>
 <div class="firmRows9"></div>`);
 const clean=s=>s.normalize('NFKC').toLowerCase().replace(/[ ・.‐-]/g,'');
 function fill(){
  const token=clean($('#firm9').value),sector=+$('#sector9').value,limit=+$('#border9').value;
  const subset=firms9.filter(f=>(!$('#won9').checked||got.has(f.id))&&(sector<0||f.sector===sector)&&(limit<0||f.min===limit)&&clean(f.name).includes(token));
  $('#found9').textContent=subset.length+'社';
  $('.firmRows9').innerHTML=subset.map(f=>`<div style="${tierStyle9(band9(f.min))}"><span>${got.has(f.id)?'★':'☆'}</span><b>${safeCompany(f.name)}<small>${f.industry}　${got.has(f.id)?'内定済み':''}</small></b><strong>${f.min}.0</strong></div>`).join('')||'<p>該当する企業はありません。</p>'
 }
 popup.querySelectorAll('input,select').forEach(el=>el.addEventListener('input',fill));fill()
}

const cases11=[{"title": "学食の売上向上", "rows": [{"role": "司会", "scene": ["サクッと、売上ってどう上げる？", "……（無言）", "映えメニューです！", "客数か単価を上げます。", "値上げNGなので客数を増やす。", "値上げはNG。「食べられる人数」を増やす！"], "save": "ハルキ「値上げなしだから客数を増やす話だね」"}, {"role": "戦コン", "scene": ["いつの時間帯を狙う？", "……いつでも。", "24時間営業！", "一番混む昼休みです。", "一番稼ぎどきの平日昼休み。", "稼ぎ頭の「平日昼休み」に絞る！"], "save": "ケント「一番人が多い平日昼休みに絞ろう」"}, {"role": "分析", "scene": ["今の昼休みの状況は？", "……混んでます。", "ガラガラです！", "行列ができて帰る人が多い。", "行列を見て諦める学生が多い。", "客はいるのに、行列で逃しまくってる！"], "save": "ハルキ「行列を見て諦める学生が多いのが現状だね」"}, {"role": "現場", "scene": ["お金や人の縛りは？", "……気合です！", "バイト10人増員！", "増員も大きな投資もNG。", "増員・値上げ・レジ増設はNG。", "増員もレジ増設もNG。今の現場で勝負！"], "save": "ミホ「増員・値上げ・大きな投資はNGだよ」"}, {"role": "２番手", "scene": ["ゴールを一言で", "……いっぱい売る！", "1ボタン化で倍増！", "昼に売れる食数を増やす。", "増員なしで昼の提供数を増やす。", "増員なしで昼の提供数UP！案はまだ先。"], "save": "ハルキ「案は次ね。増員なしで昼の提供数UPがゴールだ」"}, {"role": "司会", "scene": ["どこが問題か、どう見る？", "……気合で出す。", "まず3C分析しよう！", "客の数と店の処理を見ます。", "客が足りないか、店が詰まるか。", "客が足りないか、店が詰まるか。二択だ。"], "save": "レイカ「客数不足か、店の詰まりかで分けよう」"}, {"role": "戦コン", "scene": ["そもそも客は足りてる？", "……混んでるし。", "学生1万人いる！", "並ばず帰る客が多いです。", "食べたい客は十分いる。", "客は十分いる！行列で取りこぼしてるだけ。"], "save": "ケント「食べたい客はいる。行列で逃してるね」"}, {"role": "分析", "scene": ["店のどこが詰まってる？", "……厨房かな？", "全部ちょっと速く！", "レジが一番遅いです。", "厨房は余裕、レジ1台が詰まり。", "厨房は余裕。詰まりはレジ1台だけだ！"], "save": "ケント「厨房は余裕。レジ1台で詰まってるね」"}, {"role": "現場", "scene": ["席が足りないのでは？", "……狭いかも。", "立ち食いに改装！", "席は空いてます。", "空席あり。列はレジ前だけ。", "席は空いてる。レジの小銭も調べよう！"], "save": "ミホ「空席は十分ある。列はレジ前だけだよ」"}, {"role": "２番手", "scene": ["まず解く課題は？", "……混んでること。", "レジを1台買おう！", "レジを速くすることです。", "レジの詰まりを解消すること。", "行列は結果、原因はレジ速度。ここだけ直す！"], "save": "ハルキ「増設NGね。課題はレジの高速化だ」"}, {"role": "司会", "scene": ["レジをどう速くする？", "……速く打つ！", "お釣りは寄付！", "人気定食を1ボタンにする。", "注文の半分超の人気2種を1ボタン化。", "注文の半分超を占める人気2種、ボタン1発！"], "save": "タクミ「人気2種の1ボタン化を軸にしよう」"}, {"role": "戦コン", "scene": ["別の手は？", "……浮かばない。", "セルフ会計で信頼！", "並ぶ間に番号を選ぶ案。", "列で番号を選びレジで言う案。", "列で番号申告。手間と迷いで比べよう！"], "save": "レイカ「列で番号を伝える案とも比べよう」"}, {"role": "分析", "scene": ["どっちを採る？", "……どっちも良い！", "かっこいい方！", "聞き違いがない1ボタン化。", "ミスと負担で1ボタン化優位。", "昼の騒音で番号は聞き間違える。1ボタン一択！"], "save": "ケント「聞き違いゼロの1ボタン化が優位だね」"}, {"role": "現場", "scene": ["失敗したらどうする？", "……すぐ謝る！", "1か月やり切る！", "1週間試してダメなら戻す。", "1週試し、押し間違い増なら撤退。", "1週だけ試す。押し間違いが増えたら即戻す！"], "save": "ミホ「まず1週試して、ミスが増えたら戻そう」"}, {"role": "２番手", "scene": ["人事に結論を一言", "……頑張ります！", "愛で売上倍増！", "1ボタン化で提供数を増やす。", "人気2種の1ボタン化を1週検証。", "人気２種を１キー化。提供数とミスを１週検証！"], "save": "ハルキ「１週試し、昼の売上とミスを比べよう」"}], "qa": [["客が小銭を出す時間が遅ければ速くならないのでは？", "アプリは投資NG。小銭の遅さは未確認なので、1週目で測ります！"], ["1ボタン化で押し間違いが増えませんか？", "人気2種だけなので迷いません。撤退ラインはミホさんが出してくれました！"], ["なぜ番号申告ではなく1ボタン化にしたのですか？", "昼の騒音で聞き違いが起きず、投資ゼロで明日から試せるからです！"]], "goal": ["値上げも増員もなし。昼休みの提供数を増やす", "詰まりはレジだけ。レジを速くする", "人気2種を1ボタン化。まず1週間試す"], "context": "大学の本館学食。一番稼ぎどきの昼休みに行列ができ、並ばずに帰る学生が多い。厨房は余裕で空席もあるのに、レジ1台だけが詰まっている。注文の半分以上が「人気定食2種」。増員・値上げ・大きな設備投資はNG。"}, {"title": "カフェの売上向上", "rows": [{"role": "司会", "scene": ["まず、どの売上を上げる？", "……（うなずく）", "フォロワー数です！", "駅ナカカフェの売上です。", "一番客が多い平日朝の売上。", "狙うは一番客が多い「平日朝の売上」だ！"], "save": "リク「一番客が多い平日朝の売上を上げる話だね」"}, {"role": "戦コン", "scene": ["どんな店を想定する？", "……おしゃれな店。", "全店24時間！", "駅ナカの小型カフェです。", "通勤客が多い駅ナカ小型店。", "通勤客が急いで買う「駅ナカ小型店」に絞る。"], "save": "ショウ「通勤客が多い駅ナカ小型店で揃えよう」"}, {"role": "分析", "scene": ["今の朝の売れ方は？", "……混んでます。", "毎日大繁盛です！", "コーヒーだけの客が多い。", "ほとんどがコーヒー単品買い。", "客は多いのに、みんなコーヒー1杯だけで帰る！"], "save": "ショウ「客は多いけど、ほとんどコーヒー単品買いだね」"}, {"role": "現場", "scene": ["朝ピークの縛りは？", "……気合です！", "新作500円パン！", "増員・値上げ・新商品NG。", "増員・値上げ・新商品・遅延NG。", "増員も新商品もなし。会計速度は守る！"], "save": "ナナ「増員・値上げ・新商品・レジ遅延はNGだよ」"}, {"role": "２番手", "scene": ["ゴールを一言で", "……稼ぐ！", "割引で売上倍増！", "朝の売上を上げます。", "増員も遅延もなしで朝売上UP。", "増員も遅延もなしで朝売上UP！案はまだ先。"], "save": "リク「案は次ね。回転を守って朝売上UPがゴールだ」"}, {"role": "司会", "scene": ["売上をどう分ける？", "……パンを売る。", "駅でビラ配り！", "客数と客単価に分けます。", "売上＝客数×客単価で分解。", "客を増やすか、1人の単価を上げるか。二択だ。"], "save": "アヤカ「まず客数×客単価に分けて見よう」"}, {"role": "戦コン", "scene": ["客数と単価どっち？", "……どっちも！", "2階建てに増築！", "客数は限界なので単価。", "朝はレジが限界。単価を狙う。", "朝はレジが限界。勝負は「客単価」一択！"], "save": "ショウ「朝はレジが限界だから客単価を上げよう」"}, {"role": "分析", "scene": ["なぜパンが売れない？", "……高いのかも。", "ダイエット中！", "棚が奥で見えないから。", "持ち帰り客の列から棚が死角。", "持ち帰り客の列からパンが見えない！"], "save": "ナナ「レジ列から客席奥のパン棚が死角なんだよね」"}, {"role": "現場", "scene": ["そもそも朝パン食べる？", "……食べないかも。", "おにぎりを置こう！", "隣コンビニは売れてます。", "隣コンビニはセット買いが多い。", "隣では売れる。価格の影響は要確認！"], "save": "リク「隣コンビニはセット買いが多いから需要はあるよ」"}, {"role": "２番手", "scene": ["まず解く課題は？", "……売れないこと。", "パン半額セール！", "パンの存在に気づかせる。", "棚の死角を消しセット買い増。", "パンが視界に入らない。死角が原因だ！"], "save": "リク「値下げは別ね。棚の死角を消すのが課題だ」"}, {"role": "司会", "scene": ["どうパンを売る？", "……大声で叫ぶ！", "レジ横に焼き窯！", "レジ横にパンを置く。", "レジ横に袋入りパン＋一言提案。", "袋入りパンをレジ横へ。会計時に渡す！"], "save": "ユウト「袋入りパンをレジ横に置き一言提案しよう」"}, {"role": "戦コン", "scene": ["別の手は？", "……浮かばない。", "強制でパン付き！", "セット割引をする案です。", "モーニング割引をする案。", "対案はセット割。価格か配置かで比較！"], "save": "アヤカ「セット割引をする案とも比べよう」"}, {"role": "分析", "scene": ["割引とレジ横どっち？", "……割引が売れそう！", "お得そうな割引！", "割引は減収するのでレジ横。", "割引は今の客で損。レジ横優位。", "割引は今の客で赤字！タダで増えるレジ横一択。"], "save": "ショウ「割引は既存客で減収する。レジ横が優位だ」"}, {"role": "現場", "scene": ["レジが詰まったら？", "……混んだらやめる。", "1か月ずっと試す！", "1週試して混んだら戻す。", "1週試行。レジ遅延なら即撤退。", "1週だけ試す。レジが詰まったら即撤退！"], "save": "ナナ「1週試して、レジが遅くなったら戻そう」"}, {"role": "２番手", "scene": ["人事に結論を一言", "……頑張ります！", "笑顔で売上倍増！", "レジ横案で朝売上を上げる。", "減収ないレジ横提案を1週検証。", "パンをレジ横へ。売上と待ち時間を１週検証！"], "save": "リク「レジ横提案の効果を１週測ろう」"}], "qa": [["一言提案でレジが遅くなりませんか？", "袋入りパンを手渡しするだけ。遅くなったら1週目で即やめます！"], ["パンの値段自体が高すぎませんか？", "価格の壁は未確認です。まずタダでできる配置換えで1週目に測ります！"], ["なぜセット割引を捨てたのですか？", "元々買う客まで安くなって赤字。利益を削らないレジ横一択です！"]], "goal": ["増員も値上げもなし。朝の売上を上げる", "客数は限界。パン棚の死角を消して単価を上げる", "損しないレジ横パン提案を1週間試す"], "context": "駅ナカの小型カフェ。一番客が多い朝の通勤時間帯はレジが限界で、これ以上客数は増やせない。客のほとんどがコーヒーだけの持ち帰り。パンも売っているが、客席の奥にあってレジ列から見えない。隣のコンビニではコーヒーとパンを一緒に買う客が多い。増員・値上げ・新商品・レジ遅延NG。"}, {"title": "フィットネスジムの売上向上", "rows": [{"role": "司会", "scene": ["巻こう！売上どう上げる？", "……（時計を見る）", "マッチョ人口！", "会員数を増やします。", "値下げNGなので会員数を増やす。", "会費は固定。継続する会員を増やす！"], "save": "カホ「通い続ける会員数を増やす話だね」"}, {"role": "戦コン", "scene": ["どんなジムを想定する？", "……大きいジム？", "24時間温泉付き！", "住宅街の中型ジムです。", "住宅街の一般的な中型ジム。", "住宅街の中型ジム、1店舗のモデルで絞る！"], "save": "マナ「住宅街の中型ジム1店舗に絞ろう」"}, {"role": "分析", "scene": ["今の会員の動きは？", "……増えてるかな？", "継続率120％！", "入会してもすぐ辞める。", "新規の半分近くが3か月で辞める。", "入会から３か月で半数近くが退会！"], "save": "マナ「新規の半分近くが3か月以内に辞めてるのが現状だよ」"}, {"role": "現場", "scene": ["条件の縛りは？", "……残業します！", "会費タダ＋増設！", "値下げ・増員・増設NG。", "値下げ・増員・増設・残業NG。", "値下げも増員も残業もNG。今の人手で勝負！"], "save": "ダイキ「値下げ・増員・増設・残業増はNGだよ」"}, {"role": "２番手", "scene": ["ゴールを一言で", "……仲良く通う！", "予約制で会員倍増！", "会員数を増やして売上UP。", "増員なしで会員数を増やし売上UP。", "増員なしで会員数を増やす！案はまだ先。"], "save": "カホ「案は次ね。増員なしで会員数UPがゴールだ」"}, {"role": "司会", "scene": ["会員数、どこから見る？", "……アンケート？", "看板を塗り替える！", "新規を増やすか退会を減らすか。", "入会を増やすか、退会を止めるか。", "新規入会か、退会防止かで分けよう！"], "save": "マナ「新規集客か、退会防止かで分けて見よう」"}, {"role": "戦コン", "scene": ["すぐ辞める人の特徴は？", "……飽きっぽい人？", "3か月目に飽きる！", "初月あまり来ない人が辞める。", "最初1か月ほぼ来ない人が辞める。", "初月に２回通った人ほど続いてる！"], "save": "マナ「最初の1か月でほぼ来ない人がすぐ辞めてるよ」"}, {"role": "分析", "scene": ["なぜ最初の1か月来ない？", "……忙しいから？", "根性がないから！", "使い方が分からず行きづらい。", "マシンの使い方が分からず不安。", "器具の使い方が分からないのが怖い！"], "save": "マナ「器具の使い方が分からず行きづらいのが本音だね」"}, {"role": "現場", "scene": ["夕方が混んでるからでは？", "……混むと嫌かも。", "24時間営業に！", "待ちは少なく混雑は違う。", "夕方もほぼ待たず混雑は原因外。", "夕方も待たない！混雑は濡れ衣、原因は不安だ。"], "save": "ダイキ「夕方もほぼ待ちなし。混雑は原因じゃないね」"}, {"role": "２番手", "scene": ["まず解く課題は？", "……辞めること。", "退会ボタン隠す！", "初月に来てもらうこと。", "初月の不安を消し2回以上呼ばせる。", "退会の前に、初月の不安を解消しよう！"], "save": "カホ「課題は初月の不安を消し、まず2回通わせることだ」"}, {"role": "司会", "scene": ["初月2回へ効く案は？", "……入口で応援！", "来たら千円あげる！", "入会時に初回と2回目予約。", "入会時に15分案内を2回分予約。", "入会時に空き枠で２回分を予約！"], "save": "ソラ「入会時に初回・2回目の15分案内を予約確定しよう」"}, {"role": "戦コン", "scene": ["別の手は？", "……浮かばない。", "毎朝電話する！", "来ない人にメールを送る。", "未利用者へ週2回メールを送る。", "対案はメール。事前予約と事後連絡で比較！"], "save": "レン「来ない人へメールを送る案とも比べよう」"}, {"role": "分析", "scene": ["どっちを採る？", "……メールが楽！", "優しいメール案！", "確実に来る予約案です。", "不安解消と到達率で予約優位。", "予約なら入会時に次の一歩が決まる！"], "save": "マナ「器具の不安を消せる入会時予約案が優位だね」"}, {"role": "現場", "scene": ["スタッフ回る？撤退は？", "……大変ならやめる。", "半年様子を見る！", "1か月試してダメなら戻す。", "1か月試行。残業増なら即撤退。", "まず1か月だけ試す。残業が増えたら即撤退！"], "save": "ダイキ「まず1か月試し、残業が増えたら戻そう」"}, {"role": "２番手", "scene": ["人事に結論を一言", "……健康第一！", "筋肉は裏切らない！", "入会時予約で退会を減らす。", "入会時予約を1か月検証し売上UP。", "不安を消すその場予約。退会を止めて売上UP！"], "save": "カホ「入会時予約を1か月検証し、退会防止で売上UPへ」"}], "qa": [["やる気がある人だから2回行くだけでは？", "そこは未確認です。だから3か月後に本当に残るか追って確かめます！"], ["予約対応でスタッフが残業になりませんか？", "昼の空き枠だけ使います。残業が増えたら1か月で即撤退します！"], ["なぜメール案を捨てたのですか？", "器具が不安な人はメールを見ても動きません。最初の壁を壊す予約一択です！"]], "goal": ["値下げも増員もなし。会員数を増やして売上UP", "新規を増やすよりすぐ辞める人を止める。最初の1か月が勝負", "入会時に2回分予約を1か月試す"], "context": "住宅街の中型ジム。新規会員は毎月入ってくるが、半分近くが3か月以内に辞めてしまう。すぐ辞める人の大半は「最初の1か月でほぼ来ていない人」。理由は「マシンの使い方が分からず行きづらい」。夕方の混雑はそこまで酷くない。値下げ・トレーナー増員・マシン増設・残業増NG。"}, {"title": "介護士不足の解消", "rows": [{"role": "司会", "scene": ["サクッと、何を増やす？", "……（無言）", "感謝の気持ち！", "働く介護士の人数です。", "現場に残り続ける介護士数。", "応募数じゃない、「現場に残る人数」だ！"], "save": "ハルキ「現場で働く人数を増やす話だね」"}, {"role": "戦コン", "scene": ["誰の話？国でやる？", "……日本全国。", "総理になって法改正！", "A市と介護施設が対象。", "主体はA市と施設。法改正NG。", "総理ごっこはNG！A市と施設の権限で解く。"], "save": "レイカ「僕らは国じゃない。A市と施設に絞ろう」"}, {"role": "分析", "scene": ["今の採用と離職は？", "……人手不足です。", "ほぼゼロです！", "採っても同じだけ辞める。", "採用しても同じだけ辞めて停滞。", "せっかく採っても同じだけ消えてる！"], "save": "ケント「採用しても同じだけ辞めて増えてないよ」"}, {"role": "現場", "scene": ["お金や条件の縛りは？", "……気合です！", "給料2倍＋補助金！", "大型予算・賃上げNG。", "新予算・賃上げ・補助金NG。", "賃上げも補助金もNG。今ある端末と人で勝負！"], "save": "ミホ「新予算・賃上げ・補助金はNGだよ」"}, {"role": "２番手", "scene": ["ゴールを一言で", "……人を集める！", "ペア制で人数倍増！", "予算増なしで介護士を増やす。", "予算増なしで現場の介護士増。", "予算は据え置き。現場の介護士を増やす！"], "save": "ハルキ「案は次ね。予算増なしで介護士増が目標だ」"}, {"role": "司会", "scene": ["どこから分解する？", "……ポスター貼る。", "ロボット100台！", "採用増か、離職減かです。", "入る（採用）か出る（離職）か。", "入れる（採用）か、止める（離職）か。二択だ。"], "save": "ケント「採用を増やすか、離職を止めるかで見よう」"}, {"role": "戦コン", "scene": ["辞めてるのは誰？", "……ベテラン？", "向いてない人！", "1年未満の新人が大半です。", "辞める大半が1年未満の新人。", "採用した半数以上が１年以内に辞めてる！"], "save": "ケント「辞める大半が1年未満の新人なんだよ」"}, {"role": "分析", "scene": ["新人が辞める理由は？", "……きついから。", "根性不足！", "孤立と紙記録の残業です。", "1位が孤立、2位が紙記録の残業。", "1位は孤立、2位は紙の残業。ここが本丸だ！"], "save": "ケント「1位は相談相手なしの孤立、2位は紙記録残業だね」"}, {"role": "現場", "scene": ["結局給料が安いから？", "……給料かも。", "国に陳情しよう！", "給料は3位で賃上げNG。", "給与は3位で権限外。1・2位を解く。", "給与は権限外。上位２つの原因に絞る！"], "save": "ミホ「給与は3位だし賃上げNG。孤立と残業を解こう」"}, {"role": "２番手", "scene": ["まず解く課題は？", "……人手不足。", "採用サイト刷新！", "新人の離職を減らすこと。", "孤立と残業を解き新人離職減。", "人手不足は結果、原因は孤立と残業。穴を塞ぐ！"], "save": "ハルキ「課題は孤立と残業を解き、新人離職を止めることだ」"}, {"role": "司会", "scene": ["離職を止める案は？", "……優しくする！", "毎月1万円あげる！", "先輩ペア＋端末の音声入力。", "先輩ペア固定＋既存端末の音声記録。", "先輩とペアに。記録は今の端末で音声入力！"], "save": "タクミ「予算ゼロの先輩ペア＋既存端末音声入力にしよう」"}, {"role": "戦コン", "scene": ["採用を増やす手は？", "……浮かばない。", "市長がTikTok！", "採用PR動画を作る案です。", "採用PR動画で応募を増やす案。", "対案は採用動画。採用数と定着率で比較！"], "save": "レイカ「採用PR動画で応募を増やす案とも比べよう」"}, {"role": "分析", "scene": ["どっちを採る？", "……採用が派手！", "映えるPR動画！", "すぐ辞めるので定着優先。", "採用増でもすぐ辞める。定着優位。", "新人の半数が辞める。定着が先だ！"], "save": "ケント「すぐ辞めるまま採用を増やしても残らない。定着優位だ」"}, {"role": "現場", "scene": ["先輩が潰れない？撤退は？", "……大変ならやめる。", "全施設で1年やる！", "数施設で3か月試す。", "数施設で3か月。先輩残業増で撤退。", "数施設で３か月。先輩の残業増で見直す！"], "save": "ミホ「まず数施設で3か月試し、先輩残業増なら見直そう」"}, {"role": "２番手", "scene": ["人事に結論を一言", "……仲良く頑張る！", "温かい心で解決！", "ペア＋音声で離職を減らす。", "ペア＋音声を3か月検証し人数増。", "ペア制と音声入力で、新人の離職を防ぐ！"], "save": "ハルキ「穴あきを防ぐペア＋音声を3か月検証します」"}], "qa": [["ペア制で先輩が潰れませんか？", "音声入力で先輩の記録残業も減らします。負担増なら3か月で撤退！"], ["年配スタッフは音声入力を使えますか？", "まず数施設で試し、使いづらい点は現場の声を聞いて直します！"], ["なぜ採用案と両方やらないのですか？", "予算も人手も有限。まずすぐ辞める穴を塞ぐのが最優先です！"]], "goal": ["予算増なしで、A市の働く介護士を増やす", "採用は穴あきバケツ。新人の離職を止める", "ペア制＋音声入力を3か月試す"], "context": "主体はA市＋介護施設（国ではない）。毎年新しく採用しても、1年以内に半数以上が辞めてしまい人数が増えない。辞める理由の1位は「相談相手がいない孤立」、2位は「紙の記録作業による残業」。給与は3位。タブレットは配布済み。新予算・賃上げ・法改正NG。"}, {"title": "地方都市の活性化", "rows": [{"role": "司会", "scene": ["『活性化』って何を増やす？", "……（詰まる）", "笑顔とゆるキャラ！", "商店街の売上です。", "駅前商店街の週末の消費額。", "ふわっとさせない、「駅前の週末消費額」だ！"], "save": "リク「駅前商店街の週末消費額を増やす話にしよう」"}, {"role": "戦コン", "scene": ["どんな地方都市？", "……過疎の村？", "田んぼに免税店！", "人口10万人の市、駅前。", "人口10万人・新幹線ありの市駅前。", "人口10万人の市。駅前に絞ろう！"], "save": "アヤカ「人口10万の市駅前・週末で絵を揃えよう」"}, {"role": "分析", "scene": ["今、駅前には誰がいる？", "……観光客かな？", "毎日大行列！", "地元市民が大半です。", "来る人の大半は地元市民。", "駅前の通行人は地元の人が大半だ！"], "save": "ショウ「駅前に来る人の大半は地元市民なんだよ」"}, {"role": "現場", "scene": ["主体と予算の縛りは？", "……国に頼む！", "テーマパーク建設！", "市と商店街。新予算NG。", "主体は市と商店街。箱物・新予算NG。", "建設も補助金もなし。既存予算で動く！"], "save": "ナナ「主体は市と商店街。箱物・新補助金NGだよ」"}, {"role": "２番手", "scene": ["ゴールを一言で", "……元気にする！", "ゆるキャラで10億！", "駅前の週末消費を増やす。", "新予算なしで駅前の週末消費UP。", "新予算なしで週末消費UP！案はまだ先。"], "save": "リク「案は次ね。新予算なしで週末消費UPがゴールだ」"}, {"role": "司会", "scene": ["どこから分解する？", "……気合で呼ぶ。", "インバウンドSNS！", "観光客と地元客に分けます。", "観光客を呼ぶか、地元客に売るか。", "観光客を呼ぶか、地元客に売るか！"], "save": "アヤカ「いきなりPRは飛躍。観光と地元で分けよう」"}, {"role": "戦コン", "scene": ["観光と地元どっち狙う？", "……観光客かな？", "世界から1万人！", "大半を占める地元客です。", "すでに駅前にいる地元客を狙う。", "帰り道の地元客に、もう１品！"], "save": "ショウ「すでに駅前にいる地元客に買ってもらう方が確実だよ」"}, {"role": "分析", "scene": ["なぜ地元客は買わない？", "……品物が悪い？", "お金がないから！", "17時閉店と入りづらさ。", "17時閉店＋外から中が見えない。", "17時に閉まるし、中が見えず怖くて入れない！"], "save": "ナナ「17時閉店だし、外から見えず素通りしてるよ」"}, {"role": "現場", "scene": ["駐車場が狭いからでは？", "……車社会だし。", "商店街を駐車場に！", "駐車場は空いてます。", "市営駐車場は空いている。原因外。", "駐車場に空きあり。店の入りづらさが壁だ！"], "save": "ナナ「市営駐車場は空いてるから駐車場不足じゃないよ」"}, {"role": "２番手", "scene": ["まず解く課題は？", "……人が来ない。", "市民に1万円配る！", "地元客に買ってもらうこと。", "素通りを止め、地元客に＋1品。", "店内が見えないから素通りされる！"], "save": "リク「給付NGね。入りづらさを解き地元客に＋1品だ」"}, {"role": "司会", "scene": ["どう＋1品買わせる？", "……大声で呼ぶ！", "巨大観覧車を作る！", "駅出口で軒先マルシェ＋19時。", "駅出口で軒先マルシェ＋19時延長。", "駅出口で19時まで軒先マルシェ！"], "save": "ユウト「駅出口の軒先マルシェ＋19時延長を軸にしよう」"}, {"role": "戦コン", "scene": ["別の手は？", "……浮かばない。", "買い物義務化！", "ゆるキャラで観光PR案。", "ゆるキャラ動画で観光客を呼ぶ案。", "対案は観光ＰＲ。観光客か地元客か！"], "save": "アヤカ「ゆるキャラで観光客を呼ぶ案とも比べよう」"}, {"role": "分析", "scene": ["どっちを採る？", "……ゆるキャラ！", "バズりそうな動画！", "地元客の方が確実です。", "無予算で観光大幅増は無理。地元優位。", "今の予算なら、すでに駅を通る地元客だ！"], "save": "ショウ「無予算で観光客大幅増は無理。軒先マルシェ優位だ」"}, {"role": "現場", "scene": ["高齢店主が持つ？撤退は？", "……すぐやめる。", "全店で1年やる！", "5店舗・月1回で3か月試す。", "5店舗・月1回で3か月。負担過多で撤退。", "有志５店で月１回。３か月で負担を確認！"], "save": "ナナ「まず5店・月1回で3か月試し、負担過多なら見直そう」"}, {"role": "２番手", "scene": ["人事に結論を一言", "……街を愛する！", "笑顔で活性化！", "軒先マルシェで消費を増やす。", "軒先マルシェを3か月検証し消費UP。", "軒先マルシェで帰り道にもう１品！"], "save": "リク「地元客狙いの軒先マルシェを3か月検証します」"}], "qa": [["高齢の店主が19時まで協力してくれますか？", "全員に無理強いしません。まず意欲ある5店舗・月1回から始めます！"], ["市内他店との財布の取り合いになりませんか？", "そこは未確認です。郊外モールから駅前へ戻せるか3か月で測ります！"], ["移住促進より駅前消費を選んだ理由は？", "ハコモノも新予算もなし、1年で結果が出るのが駅前消費だからです！"]], "goal": ["新予算なしで、駅前商店街の週末消費を増やす", "観光客より地元客。入りづらさを消す", "駅出口の軒先マルシェを3か月試す"], "context": "主体は市役所＋駅前商店街。人口10万人・新幹線ありの地方都市。駅前に来る人の大半は地元市民だが、店が17時に閉まり中も見えず入りづらいため、すぐ郊外モールへ流れてしまう。駐車場は空いている。ハコモノ建設・新補助金NG。"}, {"title": "若者の選挙投票率向上", "rows": [{"role": "司会", "scene": ["巻こう！何を上げる？", "……（時計見る）", "SNSのいいね数！", "若者の投票率です。", "20代有権者の実際の投票率。", "関心じゃない、「実際に票を入れた率」だ！"], "save": "カホ「20代の実際の投票率を上げる話だね」"}, {"role": "戦コン", "scene": ["国政選挙でやるの？", "……日本全部？", "国会でネット投票！", "市の選挙の20代が対象。", "主体は市選管。市議選の20代。", "市選管の権限内で20代の投票率を上げる！"], "save": "レン「国政は権限外。市選管・市議選の20代に絞ろう」"}, {"role": "分析", "scene": ["今の20代の状況は？", "……低いかな？", "9割行ってます！", "大半が棄権しています。", "投票は3割、7割が棄権中。", "20代の7割が選挙を休んでる！"], "save": "マナ「20代の7割が棄権してるのが現状だよ」"}, {"role": "現場", "scene": ["法律と予算の縛りは？", "……スマホで楽！", "スタバ券1,000円！", "法改正・金券・新予算NG。", "ネット投票・金券（違法）・新予算NG。", "法改正も金券もなし。既存人員を再配置！"], "save": "ダイキ「法改正も金券配布も違法・NG。新予算なしだよ」"}, {"role": "２番手", "scene": ["ゴールを一言で", "……選挙に行く！", "駅投票で90％！", "現行法で20代投票率を上げる。", "現行法・既存予算で20代投票率UP。", "現行法と今の予算で20代の投票率を上げる！"], "save": "カホ「案は次ね。現行法・既存予算で投票率UPが目標だ」"}, {"role": "司会", "scene": ["行かない人をどう分ける？", "……やる気ない。", "インフルエンサー！", "無関心と面倒層に分ける。", "棄権を「無関心」と「面倒・迷い」へ。", "無関心と、行きたいけど迷う人に分ける！"], "save": "マナ「棄権者を無関心層と面倒・迷い層に分けよう」"}, {"role": "戦コン", "scene": ["どっちを攻める？", "……無関心を説得？", "政治授業を義務化！", "大半を占める面倒・迷い層。", "棄権の大半は面倒・迷い層。ここを狙う。", "棄権の7割が面倒層！ここを動かすのが最速だ。"], "save": "マナ「棄権の大半が面倒・迷い層。ここを狙おう」"}, {"role": "分析", "scene": ["何が面倒で迷う？", "……日曜が忙しい？", "看板がダサい！", "遠い点と候補者の違い不明。", "遠い・手ぶら誤解と、公約不明。", "会場の遠さと候補者選びの迷いが壁だ！"], "save": "マナ「距離・手ぶら不可の誤解と、違いが分からない点だね」"}, {"role": "現場", "scene": ["結局みんな無関心では？", "……無関心かも。", "罰金1万円取る！", "無関心は少数派です。", "無関心は3割。7割は面倒で脱落。", "７割は行く気がある。手間が壁だ！"], "save": "ダイキ「無関心は3割。7割は面倒と迷いが壁だね」"}, {"role": "２番手", "scene": ["まず解く課題は？", "……投票率低い。", "ネット投票にする！", "面倒・迷い層の壁を消す。", "面倒・迷い層の距離と迷い解消。", "距離と迷いの両方を減らそう！"], "save": "カホ「ネット投票NGね。面倒・迷い層の距離と迷い解消が課題だ」"}, {"role": "司会", "scene": ["距離と迷いを消す案は？", "……チラシ配る！", "投票所でDJ呼ぶ！", "駅・大学に期日前投票所＋比較表。", "駅・大学へ移設＋手ぶら＋30秒比較。", "駅と大学に期日前投票所と候補者比較表！"], "save": "ソラ「既存人員を駅・大学へ移設し期日前投票所＋比較表を置こう」"}, {"role": "戦コン", "scene": ["別の手は？", "……浮かばない。", "投票所で無料ライブ！", "有名人のSNS動画で啓発。", "有名人SNS動画で関心を高める案。", "対案は動画。意識を変えるか手間を減らすか！"], "save": "レン「有名人のSNS啓発動画案とも比べよう」"}, {"role": "分析", "scene": ["どっちを採る？", "……動画がバズる！", "芸能人が見たい！", "面倒を消す駅・大学案。", "意識改革は難。手間を消す駅案優位。", "動画で距離は縮まらない。駅と大学だ！"], "save": "マナ「動画より、動ける層の手間を消す駅・大学案が優位だ」"}, {"role": "現場", "scene": ["人員回る？検証は？", "……応援を呼ぶ。", "当日祈ります！", "期日前初週の来場数と負担を測る。", "期日前初週で20代実数と負担を検証。", "初週の20代総数を測り、横ばいなら再配置！"], "save": "ダイキ「期日前初週で20代実数と負担を測り、移動のみなら見直そう」"}, {"role": "２番手", "scene": ["人事に結論を一言", "……未来を信じる！", "愛とSNSで解決！", "駅・大学投票所で投票率UP。", "駅・大学投票所を初週検証し率UP。", "駅と大学で期日前投票。距離と迷いを減らす！"], "save": "カホ「手間を消す駅・大学投票所を初週検証します」"}], "qa": [["元々行く人が駅へ移動するだけでは？", "そこは未確認です。期日前初週の20代総数を見て配置を調整します！"], ["人員移設で元の投票所が困りませんか？", "利用の少ない空き会場から移すので、全体の負担の変化を測ります！"], ["なぜSNS動画案を捨てたのですか？", "動画では距離は縮まりません。駅と大学なら普段の動線で投票できます！"]], "goal": ["現行法と既存予算で、市の20代投票率を上げる", "棄権の大半は面倒・迷い層。距離と迷いを消す", "駅・大学の期日前投票所を試す"], "context": "主体は市選挙管理委員会（国ではない）。20代の多くが棄権しているが、その大半は「無関心」ではなく「行ってもいいが面倒・誰に投票すべきか分からない層」。障壁は①投票所が遠い・入場券がないと無理という誤解（手続きは市に要確認）、②候補者の違いが分からない。法改正（ネット投票）・金券配布（違法）・新予算NG。既存会場の人員移設はOK。"}];
// IQ weight, extra questions in the middle, visual style, opening line, risk modifier.
const judges11=[
 ['戦略コンサル',8,[0,1],4,'根拠と優先順位を問います。',42],
 ['総合コンサル',6,[2],5,'実行手順を聞かせてください。',5],
 ['日系大手',3,[3],3,'仲間の声をどう活かしましたか。',-28],
 ['事業責任者',7,[2,4],1,'実際に回る案か、見極めます。',20],
 ['経営企画',5,[0,5,4],2,'効果とリスクを両面から。',-8]
];
const script18=[[[1,"小銭を探す時間は短くなりますか？","新しい精算機を買おう！","まず今のレジで小銭の時間を測ります。","増設はできません。/入力と支払いを分け、/小銭にかかる時間も/初週に測ります！"],[2,"ボタンの押し間違いが増えたら？","……押し間違いか。","元の配置に戻します。","人気２種だけを/大きく表示し、/ミスが増えたら/元に戻します！"],[3,"なぜ番号申告より１ボタン化ですか？","１ボタンは私の案です！","皆で比べ、聞き違いを防げる案を選びました。","班で比べました。/昼の騒音でも/聞き違いを防げて、/追加費用もゼロです！"],[4,"レジが原因だとどう確かめますか？","原因は絶対レジ！","会計と配膳の時間を別々に測ります。","まだ断定しません。/注文・会計・配膳の/所要時間を比べます！"],[6,"行列が短くなれば成功ですか？","回転率がＫＰＩです！","昼の提供数と売上も見ます。","帰った人が増えても/列は短くなります。/昼の提供数と売上で/判断します！"],[9,"誰がレジを設定し、動作を確認しますか？","現場に任せよう！","店長が設定し、レジ担当が試します。","開店前に店長が/２つのキーを設定し、/レジ担当が試し打ちを/済ませます！"],[8,"レジ担当者の意見をどう取り入れますか？","全員この配置で統一！","担当者に試してもらって決めます。","配置を決める前に/担当者に試してもらい、/押し間違えた箇所を/一緒に直します！"],[5,"人気定食が売り切れたらどうしますか？","売り切れるなら中止！","売り切れ時刻を見て仕込みを調整します。","売り切れ時刻と/廃棄数を見て、/翌日の仕込み量を/調整します！"],[7,"試験週に客数が減ったら、どう比べますか？","試験向け定食を作ろう！","試験週を外して同じ曜日で比べます。","定食は変えません。/試験週を外し、/同じ曜日とメニューで/提供数を比べます！"]],[[0,"パンの販売で会計が遅くなりませんか？","声かけして、説明して…","声かけを省き、袋のまま渡します。","長い説明は省きます。/袋入りを手渡しし、/待ち時間が延びたら/元の配置に戻します！"],[2,"パンの値段が高いのが原因では？","……値段のせいかな。","まず同じ値段で置き場所を変えます。","値段は据え置き、/置き場所だけ変えます。/売れ行きが同じなら/価格を調べます！"],[3,"なぜセット割よりレジ横への移動ですか？","棚を移すのは私の案！","班で利益を比べ、値引きを避けました。","班で利益を比べました。/割引は今の客の分まで/利益が減るので、/まず配置で試します！"],[4,"棚を移した効果をどう確かめますか？","置くだけで売上２倍！","同じ価格で、パンの購入率を比べます。","倍増は未確認です。/値段を固定して/棚の位置だけ変え、/購入率を比べます！"],[6,"「ついで買い」を何で測りますか？","クロスセル率です！","飲み物とパンを一緒に買った割合です。","飲み物を買った人の/うち、パンも買った人が/何割かを調べます！"],[9,"朝の準備と補充は誰がしますか？","朝の現場にお任せ！","開店担当が並べて補充もします。","開店担当がパンを並べ、/レジ係が残りを伝え、/開店担当が補充します！"],[8,"接客が苦手な店員にも声かけを求めますか？","全員に声かけを義務化！","希望を聞いて案内札も使います。","声かけは任意です。/店員の意見を聞き、/商品と値段が分かる/卓上札を試します！"],[5,"売れ残りが増えたらどうしますか？","廃棄が怖いから中止！","仕入れは増やさず、並べる数を減らします。","今の在庫だけで試し、/廃棄が増えたら/レジ横に置く数を/減らします！"],[7,"雨の日に客数が減った影響はどう除きますか？","雨の日は傘を売ろう！","同じ天気と曜日で比較します。","パンの効果を見るので、/曜日と天気をそろえ、/同時購入率で比べます！"]],[[2,"もともと意欲が高い人だけが通うのでは？","……意欲の差か。","予約を勧める組と勧めない組で比べます。","新入会者をくじで分け、/予約案内の有無で/３か月後の継続率を/比べます！"],[1,"予約対応で残業が増えませんか？","受付を増員しよう！","今のスタッフが空き時間に対応します。","増員せず昼の空き枠で/対応します。/残業が増えたら/予約枠を減らします！"],[3,"なぜメールより入会時の予約ですか？","予約は私のアイデア！","皆で、器具への不安を直接解く案を選びました。","班で重視したのは/器具への不安です。/対面で使い方を学べる/予約を選びました！"],[4,"予約した人が続くと、どう確かめますか？","予約すれば全員続く！","導入の有無で３か月後の継続率を比べます。","全員とは限りません。/導入時期をずらし、/同じ月の入会者で/継続率を比べます！"],[6,"予約数が増えれば成功ですか？","予約数が最重要ＫＰＩ！","実際の来館数と継続率も追います。","予約だけでは不十分。/初月に２回来た割合と/３か月後の継続率を/追います！"],[9,"初回の器具指導は誰が、何を教えますか？","指導は現場で適当に！","担当者が本人の希望する器具を教えます。","担当者が希望を聞き、/器具を１つ選びます。/次回は一人で使えるまで/練習します！"],[8,"一人で通いたい人にも予約を勧めますか？","２回の予約は全員必須！","希望者だけ予約できます。","まず本人の希望を聞き、/自分で通いたい方には/器具の使い方だけを/案内します！"],[5,"無断キャンセルで枠が無駄になったら？","予約制をやめよう！","前日に確認し、空き枠を開放します。","前日に参加を確認し、/辞退した人の枠は/待っている会員に/開放します！"],[7,"繁忙期だけの効果ではありませんか？","繁忙期は広告も増やそう！","同じ月の入会者同士で比べます。","広告の条件はそろえ、/同じ月に入会した人の/継続率を比べます！"]],[[1,"ペア制で先輩の負担が増えませんか？","先輩をもう一人雇おう！","増員せず、音声入力で記録時間を減らします。","増員せずに音声入力で/記録の負担を減らし、/先輩の残業が増えたら/ペア制を見直します！"],[0,"音声入力に慣れない職員への支援は？","マニュアルと講習と…","一緒に操作し、使いづらい点を直します。","まずは一緒に１件、/記録を作ります。/つまずいた操作を聞き、/手順を直します！"],[3,"なぜ採用強化より離職防止を優先しましたか？","定着を選んだのは私！","班で新人の離職の多さを重視しました。","新人の半数以上が/１年以内に辞めるので、/班で定着支援を/最優先にしました！"],[4,"離職の原因を誰に確認しますか？","原因は絶対に残業！","新人と退職者の両方に聞きます。","残業と決めつけず、/現職の新人と退職者に/孤立や残業の実態を/聞きます！"],[6,"離職防止の効果を何で測りますか？","定着のＫＰＩを追おう！","１年後に残っている新人の割合です。","当初は残業と相談数、/１年後は新人の何割が/働き続けているかを/確認します！"],[9,"夜勤で先輩に会えない日は誰に相談しますか？","夜勤の人に任せよう！","夜勤ごとに相談役を決めます。","勤務表に相談役を明記。/解決できなかった件は/翌朝ペアの先輩に/引き継ぎます！"],[8,"ペアの相性が悪かったらどうしますか？","全員そのまま続けて！","希望を聞いてペアを替えます。","ペア以外の相談窓口を/設けて希望を聞き、/本人が望めば/相手を替えられます！"],[5,"音声の誤変換をどう防ぎますか？","誤記が怖いから中止！","保存前に職員が読み直します。","職員が保存前に/原文を確認します。/重大な誤記が続く場合は/運用を止めます！"],[7,"利用者の個人情報はどう守りますか？","そういえば端末の色は？","承認された端末と場所だけで使います。","大事なのは利用範囲。/施設が承認した/端末と場所に限定し、/録音の保存先も管理します！"]],[[2,"19時まで店を開けるのは負担では？","……店主の負担か。","希望する５店で月１回から試します。","全店には求めません。/希望する５店で/月１回から始め、/負担を聞き取ります！"],[0,"市内の他店から客を奪うだけでは？","駅前の売上と、客数と…","市全体の売上も確認します。","見るのは市全体です。/駅前と他の商店街の/売上を合算し、/増えたか比べます！"],[3,"なぜ移住促進より駅前消費を選びましたか？","駅前を選んだのは私！","班で、今の予算で試せる駅前を選びました。","班で費用と期間を比較。/新予算なしで年内に/効果を確かめられる/駅前を選びました！"],[4,"マルシェで駅前の消費が増えたか分かりますか？","人だかりだし売上倍増！","周辺店も含めて売上を比べます。","人出だけでは不明です。/出店と周辺店の売上を/合算し、通常の同じ/曜日と比べます！"],[6,"通行人が増えれば成功ですか？","人流が成功のＫＰＩ！","買った人の割合と金額も見ます。","通行人のうち/何割が店で買ったか、/一人いくら使ったかで/判断します！"],[9,"誰が出店場所と当番を決めますか？","店主に全部任せよう！","市が場所を、商店会が当番を決めます。","市が場所を調整し、/商店会が出店順と/片付け当番を決めます！"],[8,"出店できない店とも協力できますか？","全店に出店を義務化！","希望する店は案内図に載せます。","出店は任意です。/希望する店を案内図に/載せ、店にも足を運べる/ようにします！"],[5,"駅前が混雑しすぎたらどうしますか？","混雑するなら即中止！","通路を確保し、出店数を絞ります。","先に通路の幅を確保。/混雑が続いたら/出店数を減らします！"],[7,"雨の日も実施しますか？","雨なら観光ＰＲしよう！","軒下を使い、荒天時は中止します。","開催条件に戻すと、/小雨は軒下で実施、/荒天時は中止です。/雨天の売上は別に見ます！"]],[[0,"駅の利用者は投票場所を変えただけでは？","駅の人数と曜日と時間と…","市全体の20代投票率で確認します。","見るのは市全体です。/20代の投票率を比べ、/会場の移動だけか/確かめます！"],[1,"元の投票所で人手が不足しませんか？","増員の予算を取ろう！","必要人数を残し、余裕のある会場から移します。","増員せず、各会場に/必要な人員を残します。/待ち時間が延びたら/配置を戻します！"],[3,"なぜ動画より駅や大学での投票ですか？","駅の案は私の手柄です！","班で、移動の手間を減らす案を選びました。","班で重視したのは距離。/動画より、普段通る駅や/大学で投票できる方が/移動の負担を減らせます！"],[4,"距離が障壁だとどう確かめますか？","全員、遠いから棄権！","棄権の理由を匿名で確認します。","距離と決めつけず、/投票した人としない人に/会場までの時間と/理由を匿名で聞きます！"],[6,"駅の来場者数だけで十分ですか？","駅の集客がＫＰＩです！","市全体で20代の投票率を見ます。","駅以外の会場も含め、/市全体で20代の何割が/投票したかを見ます！"],[9,"誰が会場の移設を判断しますか？","会場の係員に任せよう！","市の選挙管理委員会が判断します。","市の選挙管理委員会が/法令と人員を確認し、/条件を満たす会場だけで/試します！"],[8,"大学に通わない人にも情報は届きますか？","全員、大学に来ればいい！","駅や公共施設でも案内します。","大学に限定せず、/働く人の移動経路も調べ、/駅や公共施設でも/同じ案内を出します！"],[5,"比較表の公平性はどう保ちますか？","不公平が心配だし中止！","選管が公的資料を同じ形式で示します。","選管の確認のもと、/公的資料を同じ形式で/示し、原文にも/案内します！"],[7,"会場が使えなくなったらどうしますか？","ところでポスターは？","代替会場を確認し、市の公式媒体で案内します。","まずは会場の確保です。/代替会場を事前に確認し、/変更時は市の公式媒体で/案内します！"]]];
const rivals16=[
 ['笑顔と未来と、それから…','止めて要約！','長話',0],
 ['予算を倍にしよう！','止めて軌道修正！','予算追加',1],
 ['……誰が答える？','止めて即答！','沈黙',2],
 ['全部、私の案です！','止めて取り返せ！','独り占め',1],
 ['効果は絶対に２倍！','根拠を示せ！','決めつけ',2],
 ['リスク？もうやめよう！','検証で返せ！','即撤退',3],
 ['シナジーを最大化！','ひと言で翻訳！','横文字',0],
 ['ところで別の話ですが…','論点に戻せ！','脱線',4],
 ['全員に強制しよう！','現場の声を拾え！','押し付け',1],
 ['あとは現場に丸投げ！','役割を決めろ！','丸投げ',3]
];
// Each interruption belongs to one specific question. The interviewer determines how many follow-ups are drawn.
function agenda16(g){
 const id=idx11(g),extra=judges11[g.judge][2].map(x=>x+3);
 const order=[0,extra[0],1,...extra.slice(1),2];
 g.exRaw=0;
 return g.agenda=order.map(j=>{
  const [kind,q,line,simple,layout]=script18[id][j];
  return {q,line,simple,source:j<3?j:-1,kind,best:layout.replaceAll('/',''),layout}
 })
}
const panels18=[
 ['学食の','売上向上','値上げも増員もできない。','昼休みの行列、どうする？'],
 ['カフェの','売上向上','朝のレジはすでに限界。','客数を増やさずに売上を伸ばせ！'],
 ['フィットネスジムの','売上向上','入会３か月で半数近くが退会。','値下げせずに会員を増やせ！'],
 ['介護士不足の','解消','新人が１年もたずに辞めていく。','限られた予算で人手を確保せよ！'],
 ['地方都市の','活性化','駅前に人はいる。でも売れない。','新しい補助金なしで街を動かせ！'],
 ['若者の選挙','投票率向上','20代の７割が選挙に行かない。','市の選管ならどうする？']
];
function shards18(){
 return `<div class="ripple18" aria-hidden="true"><i></i><i></i><i></i></div><div class="foil18" aria-hidden="true">${Array.from({length:18},(_,i)=>`<b style="--angle:${20*i}deg;--size:${i%2?1:.58}"></b>`).join('')}</div>`
}
// 地蔵ちゃん is never shown laughing (user rule): her big scenes use the cool, sharp arts (user, 2026-12-18).
function leadArt22(g,k){const l=lead22(g);return l.art==='jizo'?['jizo4','jizo5','jizo3'][k]:l.art+k}
async function topic18(g,practice=false){
 const id=g.caseId,parts=panels18[id],quiet=reduce(),el=document.createElement('section');
 const hue=['#ff684a','#ffbf2e','#43f5fc','#fb63d9','#4bebef','#ffad38'][id];
 const hero=[1,0,1,0,1,0][id];
 screen('topic18','');
 el.className='cinematic18 topic18'+(hero?'':' pair22')+(quiet?' still18':'');
 el.style.setProperty('--hero','url('+art[leadArt22(g,hero)]+')');el.style.setProperty('--tint',hue);
 el.setAttribute('aria-label',lead22(g).name+'　今回のお題　'+cases11[id].title);
 el.innerHTML=`<div class="back18"></div><div class="panel18"><div class="scene18"></div>
 <div class="notice18"><b>今回のお題</b></div>${tag22(g)}
 <div class="topicHead18" style="--big:${Math.min(22,85/parts[1].length)}em"><div class="plate18"><span style="--title:${Math.min(15.8,88/parts[0].length)}">${parts[0]}</span></div>${specialLogo17(parts[1])}</div>
 <div class="problem18"><span>${parts[2]}</span><b>${parts[3]}</b></div>
 <div class="rally18">前提確認 <i>▶</i> 課題の特定 <i>▶</i> 施策立案</div>
 </div>${shards18()}<canvas></canvas><div class="wipe18"></div>${speedLabel}`;
 const render=paint17(el.querySelector('canvas'),id%3);
 let drawn=-100,k=0;
 mix.stop();mix.mood('battle');mix.sting(id%3);mix.cue('rushIn',.58);buzz(22);
 await playCut(g,el,4140,age=>{
  if(quiet)return;
  if(k===0&&age>=274){k++;mix.cue('boom12',.66);mix.cue('vGo',.78);buzz(55)}
  if(k===1&&age>=672){k++;mix.cue('glass12',.62);useSiren(3,.46);buzz([21,29,60])}
  if(k===2&&age>=1110){k++;mix.cue('lock2',.55)}
  if(!quiet&&age-drawn>=28){render(age-140);drawn=age}
 });
 if(game!==g||screenName!=='topic18')return;
 mix.stop('sting');mix.duck(1,0);
 if(practice){home();topicsList18();return}
 g.busy=false;renderBattle(g)
}
function topicsList18(){
 modal('お題発表',`<div class="grid17">${cases11.map((c,i)=>`<button data-act="tryTopic18" data-id="${i}"><small>お題 0${i+1}</small><b>${c.title}</b><span>▶</span></button>`).join('')}</div><button class="btn" data-act="gallery">演出一覧へ</button>`)
}
function tryTopic18(id){popup.close();topic18(game={demo:true,caseId:id},true)}
function nameSize18(f){
 // Leave extra breathing room for the longest names in the database.
 if(f.name.startsWith("ボストン "))return 7.7;
 return Math.min(f.name.length>=9?10.3:11.6,87/Math.max(1,Math.ceil(f.name.length/(f.name.length>9?2:1))))
}
async function reveal18(g,offers,chosen=null){
 const signed=!!chosen,max=+hr(g.score)>=130,el=document.createElement('section'),quiet=reduce();
 const intro=quiet?0:signed?1340:1540;
 screen(signed?'decision18':'honors18','');
 fx.clear();mix.stop();mix.duck(0,2);mix.cue('tube',.91);buzz(20);
 el.className='cinematic18 prize18 '+(max?'max18 ':'')+(signed?'chosen18 ':'')+(quiet?'still18':'');
 el.style.setProperty('--hero','url('+art[leadArt22(g,2)]+')');el.style.setProperty('--tint',max?'#ff75fa':'#ffb826');
 el.innerHTML=`<div class="award18">
 <div class="back18"></div><div class="panel18"><div class="scene18"></div>
 <div class="notice18"><b>${signed?'入社先決定':max?'人事評価　限界突破':'超難関枠　解放'}</b></div>
 <div class="rating18"><small>人事評価</small><b>${hr(g.score)}</b>${max?'<i>MAX</i>':''}</div>
 <div class="ribbon18">${specialLogo17(signed?(max?'伝説の内定':'超難関内定'):'６社内定')}</div>
 ${signed?`<div class="single18"><div class="selected18" style="--size:${nameSize18(chosen)}">${pretty9(chosen.name)}</div><div class="congrats18">すごい企業に<br><em>内定しました！</em></div></div>`:
 `<div class="roster18">${offers.map((f,i)=>`<div style="--idx:${i}"><span style="--len:${Math.min(5.5,78/f.name.length)}">${safeCompany(f.name)}</span><b>内定</b></div>`).join('')}</div>`}
 </div>${shards18()}<canvas></canvas><div class="wipe18"></div></div>
 <div class="outage18"><i></i><b>${signed?'最後の一通':'特別選考'}</b></div>${speedLabel}`;
 const c=el.querySelector('canvas'),draw=paint17(c,max?1:2);
 let pulse=0,revealed=false,step=0,previous=-100,seals=0;
 const sig=signed?[.64,.92]:[.74,1.23];
 await playCut(g,el,intro+(signed?4030:4630),age=>{
  if(!quiet&&pulse<2&&age>=sig[pulse]*1000){
   mix.cue('thump',.96,0,'effect',1+.1*pulse);pulse++;buzz([46,68,22])
  }
  const t=age-intro;
  if(t<0)return;
  if(!revealed){
   revealed=true;el.classList.add('land18');
   mix.mood('rush');mix.win17();mix.cue('boom12',.93);mix.cue('gilded',.64);
   mix.cue(signed?'vOffer':max?'vHighest':'vLegend',.96,.03);useSiren(max?20:10,.68,.04);buzz([44,24,85])
  }
  if(!quiet&&t-previous>27){draw(t);previous=t}
  if(step===0&&t>415){step++;mix.cue('glass12',.54);mix.cue('winCoins',.59);buzz(38)}
  if(!signed&&seals<6&&t>=680+seals*186){mix.cue('lock'+seals%3,.72,0,'reward',.92+.084*seals);seals++;buzz(18)}
  if(step===1&&t>(signed?1040:1760)){
   step++;mix.cue('signed',.78);mix.cue('chorus4',.68);mix.cue('applause',.6,.17);buzz(73)
  }
 });
 if(game===g){mix.stop('win17');mix.duck(1,0)}
}


const stages11=['前提確認','課題の特定','施策立案'];
const nodes11=[
 ['昼の提供数増','レジの遅さ','定食１キー化','席不足','ミス率'],
 ['朝の売上増','パン棚の死角','パンをレジ横','客数増','会計時間'],
 ['継続会員増','初月の不安','入会時２予約','夕方の混雑','残業時間'],
 ['介護職員増','孤立と紙残業','ペア＋音声入力','採用増だけ','先輩の負担'],
 ['駅前の消費増','入りづらさ','軒先マルシェ','駐車場不足','参加店の負担'],
 ['20代投票率増','距離と迷い','期日前会場移設','無関心だけ','移設先の人員']
];
const fixes11=[
 ['階層ワープ','飛躍ブレイク','案は否定せず、後半に保留！','保留BOX'],
 ['前提ハミ出し','前提アンカー','ゴールと制約に戻ろう！','対象外 ×'],
 ['原因外に逆走','本命を照射','棄却した仮説は事実で閉じる！','原因外 ×'],
 ['軸ズレ','天秤ロック','横文字を訳し、同じ軸で比較！','同じ軸で比較']
];
const idx11=g=>g.caseId??(g.difficulty*3+g.st);
// The table's 前提確認 → 課題の特定 → 施策立案 strip; the current phase lights up.
function phases11(g,t){
 const nodes=nodes11[idx11(g)],phase=Math.min(2,Math.floor(t/5));
 return `<div class="branch11">${stages11.map((l,k)=>{
  const lock=t>=5*(k+1);
  return `<span class="${lock?'lock11':k===phase?'now11':''}"><small>${lock?'🔒 ':''}${l}</small><b>${lock?nodes[k]:k===phase?'今ココ '+(t%5+1)+'/5':'？'}</b></span>`}).join('')}</div>`
}
function map11(g,t,focus=-1){
 const [name,iq]=judges11[g.judge],nodes=nodes11[idx11(g)],phase=Math.min(2,Math.floor(t/5));
 return `<button class="map11" data-act="details11"><div class="topic11"><b>${g.info.title}</b><small>${name}　IQ${iq}：EQ${10-iq}</small></div>
 <div class="branch11">${stages11.map((l,k)=>{
 const lock=t>=5*(k+1);
 return `<span class="${lock?'lock11':k===phase?'now11':''} ${focus===k?'aim11':''}"><small>${focus===k?'◎ ':lock?'🔒 ':''}${l}</small><b>${lock?nodes[k]:k===phase?'今ココ '+(t%5+1)+'/5':'？'}</b></span>`}).join('')}</div>
 <div class="hint11">${t>=10?'<s>× '+nodes[3]+'</s>': ''}${t>=5?g.info.goal[Math.min(2,Math.floor(t/5)-1)]:'条件をそろえよう　・　タップで状況を見る'}</div></button>`
}
function details11(){
 const g=game;
 if(!g?.info)return;
 const n=g.log.length,[judge,weight]=judges11[g.judge];
 const stats=skillNames.map((name,j)=>{
  const value=g.stats[j];
  return `<span>${name} <b>${value}</b>　${letters[stages.filter(x=>value>=x).length-1]}</span>`;
 }).join('');
 const notes=g.log.map((hit,i)=>{
  const {scene,role,id}=g.rounds[i];
  return `<article class="entry"><small>${i+1} / 15　${role}・${nameOf23(id)}　＋${hit.points}点</small><p>${scene[0]}</p><b>あなた「${scene[hit.tier+1]}」</b></article>`;
 }).reverse().join('');
 modal('今回の議事録',`<div class="minutes">
  <small>卓 #${g.code}　／　${n} 発言</small><h3>${g.info.title}</h3><p>${g.info.context}</p>
  ${stages11.map((s,k)=>`<article class="entry"><b>${s}</b><p>${n>=5*(k+1)?g.info.goal[k]:n>=5*k?'議論中':'これから'}</p></article>`).join('')}
  <h3>人事の注目ポイント</h3>
  <p>${judge}　論理 ${weight}：協働 ${10-weight}</p>
  <p>IQ ${g.iq}　EQ ${g.eq}　合計 ${g.score}点</p>
  <div class="skillTotals">${stats}</div>
  <h3>今回の発言</h3>${notes||'<p>判定後に発言が残ります。</p>'}
  <button class="btn primary" data-act="close">戻る</button></div>`);
}
function interruption11(g,n){
 const type=idx11(g),nodes=nodes11[type];
 if(n===2&&type===4)return [1,'街の前提がズレた！','過疎の村？ それとも都会？'];
 if(n===4&&type>=3)return [1,['総理大臣ごっこ','補助金ばらまき','総理大臣ごっこ'][type-3],type===4?'来た人に１万円配ろう！':'国に法律を変えてもらおう！'];
 if(n===4)return [1,'前提ちゃぶ台返し','人を増やせば解決では？'];
 if(n===6)return [0,'施策立案マン',['新メニューを！','今すぐ割引！','広告を打とう！','採用動画を！','新しいビルを！','動画を流そう！'][type]];
 if(n===9)return [2,'棄却案の蒸し返し',nodes[3]+'が原因では？'];
 if(n===13)return [3,type===4?'綺麗事ポエムマン':'横文字マン',type===4?'温かい街にしよう！':'MECEに蓋然性を評価しよう！'];
}
function judge11(g,h,i){
 if(g.demo)return h;
 const n=i%15+1,k=h.tier,ratio=judges11[g.judge][1]/10;
 const iqRaw=h.gains[0]+h.gains[4]+h.gains[5],eqRaw=h.points-iqRaw;
 let iq=iqRaw*2,eq=eqRaw*2,bonus=0,move='';
 if(k<=1&&/3C|MECE|横文字/i.test(g.rounds[i].scene[k+1]))iq*=.35;
 if(k>=3&&[4,8,10,13].includes(n))iq+=5;
 if(k>=3&&[6,9,13].includes(n))eq+=6;
 if(k>=3&&n===6&&g.judge===1){eq+=9;move='相手の案を保留'}
 if(k>=3&&n===13&&g.judge===2){eq+=8;move='比較軸の言語化'}
 if(n===6&&k<2&&g.judge===0&&/3C|MECE/.test(g.rounds[i].scene[k+1])){bonus=-5;move='フレーム先行'}
 if(n===1){move='隠れファシリ';eq+=4}
 if(n%5===0&&k>=3){move='主張 Hit & Away ＋10';bonus=10}
 if(n>=11&&n<=14&&!h.awaken&&!g.crashed&&g.score<g.target*(i+1)/15&&chance(4)===0){
  g.crashed=true;move='クラッシャー戦略';bonus=judges11[g.judge][5];iq+=10;eq*=.15
 }
 const base=Math.round((iq*ratio+eq*(1-ratio))*1.5);
 // 地蔵覚醒 pays three times as much (user, 2026-12-18).
 const raw=Math.max(0,base+bonus),points=raw*(h.awaken?3:1);
 return {...h,points,move,delta:raw-base,axes:[Math.round(iq/2),Math.round(eq/2)]}
}
// Rivals go by their 二つ名 only (no first names).
const nameOf23=id=>cast[id]?.[0]??'';
const drama14=[
 ['司会','話が止まらない！','要点を一言で！','長話を一言に要約！','要点','letter'],
 ['戦コン','勝手に予算追加！','予算内に戻せ！','追加予算を撤回！','予算内','brake'],
 ['全員','全員フリーズ！','最初に答えろ！','沈黙を破った！','即答','thump'],
 ['戦コン','手柄を横取り！','全員の成果を守れ！','全員の案として発表！','全員の案','alert']
];
function icon14(t,ok){
 const art=[
 ['<path d="M4 11H53V37H34L21 47V37H4Z"/><path d="M24 26H76V57H63V69L48 57H24Z"/><path stroke="#16183f" stroke-width="6" stroke-dasharray="6" d="M34 42H69"/>','<path d="M6 15H74V55H45L28 69V55H6Z"/><path stroke="#102d41" stroke-width="7" d="M18 35H62"/>'],
 ['<circle cx="35" cy="42" r="30"/><path stroke="#562032" stroke-width="5" d="M23 25L35 40L47 25M35 40V59M22 41H48M22 49H48"/><path d="M63 31V5M50 18H76" stroke="white" stroke-width="7"/>','<path d="M40 4L72 16V37Q70 58 40 74Q10 58 8 37V16Z"/><path d="M21 36L35 50L59 24" fill="none" stroke="#152951" stroke-width="8"/>'],
 ['<path d="M9 23L36 4L69 15L76 55L53 74L12 64Z" fill="#37cbff"/><path d="M9 23L47 31L69 15M47 31L53 74M25 11L38 27M13 45L25 62" stroke="white" fill="none"/>','<path d="M49 3L12 46H35L26 76L69 28H46Z"/>'],
 ['<path d="M6 18L25 31L40 7L55 31L74 18L64 55H16ZM16 62H64V70H16Z"/>','<circle cx="14" cy="28" r="10"/><circle cx="66" cy="28" r="10"/><path d="M3 62V49Q14 35 26 49V62ZM54 62V49Q66 35 77 49V62Z"/><circle cx="40" cy="22" r="15"/><path d="M22 68V50Q40 31 58 50V68Z"/>']
 ];
 return `<svg aria-hidden="true" viewBox="0 0 80 80" stroke="#170931" stroke-width="3" fill="${ok?'#ffea57':t===0?'#fff':'#ffc438'}">${art[t][+ok]}</svg>`
}
function scene14(g,type,line){
 const [role,title]=drama14[type];
 return `<div class="scene14 danger${type}">
 <div class="portrait14">${type===2?g.ids.slice(0,3).map(sprite).join(''):sprite(g.ids[rivals16[type][3]])}</div>
 <div class="message14"><b>${title}</b><span>${role}「${line}」</span></div>
 ${emblem16(type,false)}</div>`
}
function enter14(box,t){
 box.classList.add('interrupt11');
 mix.cue(drama14[t][5],.75);buzz([15,32,22]);
 const scene=box.querySelector('.scene14');
 if(reduce())return;
 const bits=['…','＋¥','❄','★',...badges16];
 for(let i=0;i<10;i++){
  const bit=document.createElement('i');bit.textContent=bits[t];scene.append(bit);
  bit.style.left=(i*11%99)+'%';
  bit.animate([{transform:['translateY(60px)','translateY(62px)','translateY(-62px)','translateX(-120px)'][t%4],opacity:0},{opacity:.9,offset:.3},{transform:['translateY(-55px)','translateY(-70px)','translateY(62px)','translateX(92px)'][t%4],opacity:0}],{duration:960,delay:i*48}).onfinish=()=>bit.remove()
 }
}
function counter14(box,g,t,weak,strong){
 const scene=box.querySelector('.scene14'),def=drama14[t];
 const who=weak?'２番手':'あなた';
 scene.classList.add('solved14');
 scene.innerHTML=`<div class="before14">${emblem16(t,false)}<s>${rivals16[t][2]}</s></div><b class="arrow14">▶</b><div class="after14">${emblem16(t,true)}<b>${weak?'仲間が援護！':def[3]}</b></div>`;
 if(t===3&&!weak)scene.insertAdjacentHTML('beforeend',`<div class="team14">${[0,...g.ids].map((id,i)=>`<div style="--n:${i}">${sprite(id)}</div>`).join('')}</div>`);
 mix.cue('signed',.48);
 if(reduce())return;
 const sweep=document.createElement('div');sweep.className='sweep14 sweep'+t%4;box.append(sweep);
 const y=scene.getBoundingClientRect();
 sweep.style.top=y.top+y.height/2+'px';
 sweep.onanimationend=()=>sweep.remove()
}


// Portrait cut-ins share the same clock as the word barrage and FEVER.
const chief15=`<svg viewBox="0 0 256 260" xmlns="http://www.w3.org/2000/svg" class="chief15" aria-hidden="true">
<defs>
<linearGradient id="blazer15" x1="0" y1="0" x2=".67" y2="1">
<stop stop-color="#484c99"/><stop offset=".42" stop-color="#202059"/><stop offset="1" stop-color="#0a0930"/>
</linearGradient>
<linearGradient id="lens15" x2=".28" y2="1">
<stop stop-color="#79dbfb"/><stop offset=".46" stop-color="#dcfaff"/><stop offset="1" stop-color="white"/>
</linearGradient>
<linearGradient id="hair15" x1="0" y1="0" x2=".2" y2="1"><stop stop-color="#55528d"/><stop offset=".4" stop-color="#2e2858"/><stop offset="1" stop-color="#131131"/></linearGradient>
<linearGradient id="face15" x2=".15" y2="1"><stop stop-color="#e77a57"/><stop offset=".56" stop-color="#ffca99"/><stop offset="1" stop-color="#fff0cd"/></linearGradient>
</defs>
<g stroke="#090726" stroke-width="4" stroke-linejoin="round">
<path fill="url(#blazer15)" d="M83 151L38 165Q24 170 18 218L36 255H222L234 209L203 167L165 151Z"/>
<path fill="#636ab1" stroke="none" d="M28 190L38 168L90 154L59 177L47 186L60 166ZM191 164L212 175L222 202Z"/>
<path fill="white" d="M89 149L132 245L168 149Z"/>
<path fill="#ed2344" stroke-width="3" d="M111 161H146L136 181L149 225L130 244L112 225L123 181Z"/>
<path stroke="#ff8679" stroke-width="4" d="M120 166H132M127 187L123 210"/>
<path fill="#fff" stroke-width="3" d="M95 145L128 162L109 183L86 159ZM160 144L128 162L146 183L170 158Z"/>
<path fill="#37377a" stroke-width="3" d="M87 148L130 242L62 189L76 181L56 170ZM169 148L130 242L194 189L180 181L200 170Z"/>
<path fill="none" stroke="#969fff" stroke-width="2" d="M68 171L82 164L113 219M190 171L173 163L146 219"/>
<path fill="#ffd335" stroke-width="2" d="M84 181L88 188L95 190L88 193L85 200L81 193L74 190L81 187Z"/>
<g class="nod15">
<path fill="#f3a16e" d="M63 101Q35 90 43 118Q47 132 70 130H188Q212 130 213 112Q213 94 192 102Z"/>
<path fill="url(#face15)" d="M60 76L74 43L150 33L192 67L195 111Q195 143 163 153Q133 164 97 155Q62 147 60 122Z"/>
<path stroke="none" fill="#e17c64" d="M65 106L73 122L77 141L66 130ZM191 92L178 101L154 72L141 83L143 70Q115 91 86 91L96 80L73 94L65 111L64 60L163 42Z"/>
<path stroke="none" fill="#f88d7c" d="M77 127H93V132H77ZM165 127H182V132H165Z"/>
<path fill="none" stroke-width="3" stroke-linecap="round" d="M118 139Q131 144 142 136M81 84L111 91M148 91L177 83"/>
<path fill="url(#hair15)" d="M61 110L48 96L46 79L35 82L43 65L33 59L50 49L42 44L59 34L65 18L74 26Q94 11 135 14L127 4L153 12L168 7L166 20L184 16L182 27L205 40L199 45L218 48L207 60L218 72L207 76L213 92L199 89L192 111L180 89L168 69L165 81L149 58Q130 76 105 80L112 69Q87 87 72 83Z"/>
<g stroke="none">
<path fill="#16122e" d="M48 61L60 66L53 58L102 34L85 54Q116 50 143 27L134 48L156 32L153 53L131 67L138 52L111 76L117 62Q90 81 71 78L62 101L52 84L64 78ZM171 39Q197 49 204 73L190 64L196 92L182 81L168 56L165 71L153 55Z"/>
<path fill="#777ac4" d="M53 52L71 36L87 30L72 43ZM84 38L98 25L124 22L100 33ZM115 32L132 20L145 22ZM162 30L174 31L184 40Z"/>
<path fill="#b0caff" d="M62 45L73 36L78 36L66 45ZM91 33L98 26L108 25L98 32ZM181 37L190 41L192 45Z"/>
<path fill="#8f6cff" d="M42 60L53 54L48 58L51 63ZM41 77L50 66L51 73ZM201 50L213 51L206 57ZM209 71L207 65L214 70Z"/>
</g>
<g fill="url(#lens15)" stroke-width="5">
<path d="M63 94L121 97L117 120L110 125L75 123L67 116Z"/>
<path d="M135 97L194 94L189 116L182 123L146 125L139 120Z"/>
<path d="M121 104H135M50 91L66 99M192 99L203 93"/>
</g>
<g stroke="none" fill="#121438"><path d="M91 99H100V115H91ZM155 99H164V115H155Z"/><path fill="white" d="M92 100H96V105H92ZM156 100H160V105H156Z"/></g>
<g class="gleam15" fill="#edffff" stroke="none"><path d="M67 97L119 99L115 118L108 123L76 121L69 115ZM138 99L190 97L187 114L181 121L146 123L141 119Z"/><path fill="#91efff" d="M87 98L97 98L80 121L73 118ZM157 99L167 98L151 123L144 120Z"/></g>
</g>
<g class="file15">
<path fill="#442759" d="M21 200L109 183L124 259H34Z"/>
<path fill="#fff4cb" stroke="none" d="M29 205L104 190L117 257H39Z"/>
<path fill="#ffbd31" d="M46 192L78 186L84 202L49 209Z"/>
<path stroke="#bb8361" stroke-width="3" d="M44 222L96 212M46 231L94 222M48 240L74 235"/>
<path stroke="#ee2255" stroke-width="3" fill="none" d="M99 234Q81 220 80 243Q86 259 100 245Q108 235 91 229M85 238L91 243L99 231"/>
</g>
<g class="mark15">
<path fill="url(#blazer15)" d="M182 191L218 173L237 206Q244 230 222 237Q196 242 191 212Z"/>
<path stroke-width="3" fill="#fff" d="M180 181L211 165L221 182L189 199Z"/>
<g transform="rotate(29 207 145)">
<path fill="#ffcd16" d="M202 101H213V180L208 194L202 180Z"/>
<path fill="#29264e" stroke-width="2" d="M202 108H213V161H202Z"/>
<path fill="none" stroke="#ffefaa" stroke-width="2" d="M205 114V138"/>
</g>
<path fill="url(#face15)" d="M184 188L177 163L171 143Q168 135 176 134L188 119Q196 113 199 121L193 139L203 139L209 143Q225 148 217 160L211 176Z"/>
<path fill="#ed9865" stroke="none" d="M182 171L194 177L211 166L209 174L187 184Z"/>
<path fill="none" stroke-width="2.8" stroke-linecap="round" d="M193 139L183 150M204 141L195 154M213 146L205 158M174 143L183 151L185 161"/>
</g>
</g>
</svg>
`;
// Each character keeps the same pen, hand and score sheet rig.
const hair16=[
 '',
 `<path fill="#622456" d="M53 103Q22 86 41 50Q55 8 118 9Q180 -1 204 38Q222 64 205 101L193 109L181 66L163 81L165 53Q136 76 81 80L69 113Z"/>
 <path fill="#a94573" stroke="none" d="M45 85Q35 22 132 16Q99 21 83 54L104 36L87 61L63 70L61 91ZM140 18Q179 14 199 53L171 34L188 57Z"/>
 <path stroke="#ffbe9b" stroke-width="5" fill="none" d="M58 48Q70 33 82 31M88 28L101 23M170 30L185 42"/>
 <path fill="#ffce35" d="M56 57L60 63L68 64L62 70L64 78L56 73L49 78L51 70L44 64L52 63Z"/>`,
 `<path fill="#e4ebf9" d="M61 108Q38 89 45 63L32 64L54 42L47 34L68 31Q92 5 128 13L150 6L145 15Q210 6 213 60L205 99L193 107L176 53L146 45Q115 68 78 57Z"/>
 <path fill="#8296ba" stroke="none" d="M62 100L52 74L61 54L77 46L75 56L104 53L130 43L112 58L76 61ZM153 40Q194 29 203 69L201 93L185 65L178 49Z"/>
 <path fill="none" stroke="white" stroke-width="6" d="M76 38L110 26M121 26L130 23M168 23L189 33"/>`,
 `<path fill="#42122a" d="M61 110L40 75L45 66L27 40L62 48L51 18L91 29L116 1L128 18L159 2L158 18L211 10L187 39L224 36L202 68L210 75L192 108L173 62L152 76L140 52L96 79L105 62L74 72Z"/>
 <path fill="#ba3825" stroke="none" d="M62 88L44 53L78 61L64 32L91 45L112 18L106 42L149 15L132 42L191 20L168 46L208 42L184 61L186 43L154 54L141 40L113 61L116 48L81 65L68 67Z"/>
 <path fill="#ffad29" stroke="none" d="M64 33L95 43L85 46ZM105 41L145 19L111 45ZM142 41L165 28L181 26L164 36Z"/>`,
 `<path fill="#092934" d="M47 120Q8 45 69 24Q117 -9 154 21Q207 14 217 82L206 130L188 104L177 61L169 84L144 54L116 81L121 69L75 85L66 112Z"/>
 <path fill="#127580" stroke="none" d="M49 103Q17 57 88 26L68 49Q104 14 141 24L105 42L126 38L94 62L109 44L64 73ZM154 29Q195 25 204 80L183 52L187 75Z"/>
 <path stroke="#63fff0" stroke-width="5" d="M50 58L64 49M80 44L89 38M98 34L111 29M181 41L192 56"/>
 <path fill="#ffc94d" d="M45 74L70 57L62 71L43 84Z"/>`
];
const back16=['',
 '<path fill="#5d214b" d="M171 50Q223 -14 243 48L228 42Q260 105 221 143L246 140Q207 198 183 137Z"/><path fill="#a64571" stroke="none" d="M203 47Q226 29 232 81L222 66L227 115L219 98L199 146Z"/>',
 '',
 '',
 '<path fill="#0c4050" d="M52 49Q12 155 39 196L41 173L73 206L88 104H176L180 212L211 179L213 201Q241 142 207 48Z"/>'
];
const look16=['',
 '<path fill="#fff1a0" d="M57 121L64 132L57 145L50 132ZM196 121L203 132L196 145L189 132Z"/><path fill="#ff617a" d="M113 137Q125 144 144 133Q134 155 113 137Z"/>',
 '<path fill="#f0f3ff" stroke="#494263" stroke-width="2.5" d="M128 131Q111 125 96 142Q113 146 128 138Q139 146 159 142Q144 125 128 131Z"/>',
 '<path fill="#472235" stroke-width="2" d="M83 148L107 151L111 145L130 149L146 145L150 151L172 147Q127 177 83 148Z"/><path d="M80 81L113 91M145 91L174 81" stroke-width="7"/>',
 '<path fill="#42e4dc" d="M58 121L65 128L58 138L51 128ZM196 121L203 128L196 138L189 128Z"/>'
];
function chief16(j,mini=false){
 let html=chief15;
 if(j){
  const start=html.indexOf('<path fill="url(#hair15)"'),end=html.indexOf('<g fill="url(#lens15)"');
  html=html.slice(0,start)+hair16[j]+look16[j]+html.slice(end);
  html=html.replace('<g class="nod15">','<g class="nod15">'+back16[j])
   .replaceAll('#37377a',['','#973d69','#266158','#962729','#205573'][j])
   .replaceAll('#ed2344',['','#11cfd8','#c98827','#ffad2c','#ea3080'][j])
   .replaceAll('#484c99',['','#e5648f','#187469','#a7324b','#308fb5'][j])
   .replaceAll('#202059',['','#642044','#0d4146','#4c122a','#124569'][j]);
  if(j===2||j===4){
   const i=html.indexOf('<g fill="url(#lens15)"'),k=html.indexOf('<g stroke="none" fill="#121438">',i);
   html=html.slice(0,i)+`<g fill="url(#lens15)" stroke="${j===4?'#e8a630':'#322845'}" stroke-width="4"><ellipse cx="96" cy="109" rx="24" ry="20"/><ellipse cx="159" cy="109" rx="24" ry="20"/><path d="M120 105H135M55 94L73 102M183 102L202 91"/></g>`+html.slice(k)
  }
 }
 return mini?html.replace(/(id="|url\(#)([a-z]+15)/g,'$1mini$2'):html
}
function examiner16(g){
 return `<aside class="observer10 portrait16">${chief16(g.judge,true)}<div><b>人事</b><span>質問中</span></div></aside>`
}


const looks15=[
 ['#210538','#dc1068','#ff91e8','#ffe6a1'],
 ['#2b0830','#d52313','#ff8828','#fff268'],
 ['#071b48','#0756a5','#46faff','#cfffff'],
 ['#1c062b','#770eaf','#ff4dd2','#ffda27'],
 ['#080c3b','#4638db','#508bff','#ffcf37'],
 ['#06173d','#0561ca','#19f6ff','#ffda36'],
 ['#280839','#ac194b','#ff8c34','#ffe346']
];
const scenes15=[
 ['長話暴走','一言でまとめろ！','３秒要約','結論から言います！'],
 ['予算暴走','予算内に戻せ！','前提奪還','追加予算は使いません！'],
 ['全員凍結','沈黙を破れ！','氷結突破','私から答えます！'],
 ['手柄横取り','全員の成果を守れ！','全員の結論','６人で決めた案です！']
];
drama14.push(
 ['分析','根拠なしの断言！','事実で返せ！','根拠を提示！','検証','alert'],
 ['現場','早すぎる撤退！','検証案を示せ！','リスクを管理！','検証','miss'],
 ['司会','横文字だらけ！','平易に伝えろ！','ひと言に翻訳！','翻訳','winding'],
 ['２番手','議論が脱線！','質問に戻せ！','論点を回収！','本題','enter3'],
 ['戦コン','強制参加を提案！','配慮を示せ！','希望を尊重！','合意','brake'],
 ['現場','責任を丸投げ！','担当を決めろ！','役割を明確化！','分担','knock']
);
scenes15.push(
 ['根拠ゼロ','事実で返せ！','根拠提示'],
 ['即時撤退','検証案を示せ！','検証続行'],
 ['横文字乱舞','平易に伝えろ！','翻訳成功'],
 ['脱線暴走','質問に戻せ！','論点回収'],
 ['強制参加','現場の声を拾え！','合意形成'],
 ['責任転嫁','担当を決めろ！','役割分担']
);
const badges16=['×２','撤退','KPI','？','全員','責任'];
const marks16=['根拠','検証','要点','本題','対話','担当'];
function emblem16(t,ok){
 if(t<4)return icon14(t,ok);
 return `<svg viewBox="0 0 80 80" aria-hidden="true"><path fill="${ok?'#67ffea':'#ffdf48'}" stroke="#170730" stroke-width="4" d="M5 24L22 23L24 5L41 15L58 4L60 23L77 26L69 43L76 58L58 60L53 77L39 67L22 76L18 59L4 57L12 42Z"/><text x="40" y="49" font-family="Zen" font-size="23" font-weight="900" fill="#18082a" text-anchor="middle">${ok?marks16[t-4]:badges16[t-4]}</text></svg>`
}
function halo16(j){
 const motif=['◆','✦','◎','▲','◇'][j];
 return `<div class="halo16" aria-hidden="true">${Array.from({length:12},(_,i)=>`<i style="--i:${i}">${motif}</i>`).join('')}</div>
 <div class="gate16" aria-hidden="true"><i></i><i></i></div>
 <div class="crown16" aria-hidden="true">${icon14(3,false)}</div>`
}
function rush16(t){
 const tag=['……','＋¥','❄','★','×２','STOP','KPI','？','！','→'][t];
 return `<div class="rays16" aria-hidden="true">${Array.from({length:16},(_,i)=>`<i style="--i:${i};--d:${i%4*.04}s">${i%2?'':tag}</i>`).join('')}</div>
 <div class="seal16" aria-hidden="true">${emblem16(t,false)}</div>`
}
async function invade16(g,i,evt){
 const phase=Math.floor(i/5),id=g.rounds[i].id;
 const t=evt[0],el=document.createElement('section');
 el.className='film15 rival15 gd16 event'+[7,1,4,6][t];
 const theme=[0,1,2,3][t];
 el.style.cssText=looks15[theme].map((v,n)=>'--tone'+n+':'+v).join(';');
 const title=['施策乱入','前提崩壊','仮説復活','比較迷子'][t];
 const retort=['案を保留して原因へ！','制約と目的に戻れ！','事実で確かめろ！','同じ軸で比べろ！'][t];
 const who=g.rounds[i].role;
 el.innerHTML=`<div class="show15"><canvas></canvas><div class="shade15"></div><div class="stage15">
 <div class="cap15"><span>${stages11[phase]}　／　割り込み！</span></div>
 ${float15([7,1,4,6][t],'rival')}
 <div class="cast15">${cast15([id])}</div>${rush16([7,1,4,6][t])}
 <div class="text15"><div class="flag15">${who}　${evt[1]}</div>${blazon15(title)}
 <div class="line15">${evt[2]}</div><strong class="call15">${retort}</strong></div>
 </div></div>${speedLabel}`;
 const can=el.querySelector('canvas');
 mix.stop('reel');mix.sting(phase);mix.cue('rushIn',.54);
 let hit=false,last=-1;
 await playCut(g,el,2660,age=>{
  if(age>404&&!hit){hit=true;mix.cue(t===0||t===2?'glass12':'boom12',.75);mix.cue('lock2',.58);buzz([32,37,60])}
  if(last<0||!reduce()&&age-last>=25){field15(can,theme,'rival',reduce()?1:age*.001);last=age}
 });
 if(g===game)mix.stop('sting')
}


function field15(canvas,theme,part,t){
 if(skip30(canvas))return;
 const c=canvas.getContext('2d'),w=innerWidth,h=innerHeight,d=Math.min(lite?.8:1.7,devicePixelRatio||1,1440/Math.max(w,h)),u=Math.min(w,h*.72);
 if(canvas.width!==Math.round(w*d)||canvas.height!==Math.round(h*d)){
  canvas.width=Math.round(w*d);canvas.height=Math.round(h*d)
 }
 c.setTransform(d,0,0,d,0,0);
 c.clearRect(0,0,w,h);
 const [dark,hot,light,gold]=looks15[theme],cx=w*.5,cy=h*(part==='boss'?.39:.34),r=Math.hypot(w,h)*.74;
 const bg=c.createRadialGradient(cx,cy,4,cx,cy,r);
 bg.addColorStop(0,'#fffad0');bg.addColorStop(.13,light);bg.addColorStop(.33,hot);bg.addColorStop(.78,dark);bg.addColorStop(1,'#07051d');
 c.fillStyle=bg;c.fillRect(0,0,w,h);c.save();c.translate(cx,cy);
 const tau=Math.PI*2;
 // A radial screen-tone burst with three different velocities.
 c.globalCompositeOperation='lighter';
 for(let i=0;i<92;i++){
  const angle=i*tau/92+t*.045,spread=i%4===0?.039:.005+i%3*.003;
  const q=(i*.618+t*(.54+i%5*.08))%1;
  c.save();c.rotate(angle);c.globalAlpha=i%4===0?.12:.35;
  c.fillStyle=i%4?light:gold;c.beginPath();c.moveTo(0,0);
  c.lineTo(r,-r*spread);c.lineTo(r,r*spread);c.closePath();c.fill();
  const edge=(.1+q*.98)*r;
  c.globalAlpha=Math.sin(q*Math.PI)*.72;c.fillStyle=i%2?'#fff':gold;
  c.fillRect(edge,0,u*(.045+q*.15),u*(.0018+i%4*.0009));c.restore()
 }
 if(part==='boss'||part==='answer'){
  for(let j=0;j<3;j++){
   c.save();c.rotate(t*(j%2?-.3:.21)+j);
   const rad=u*(.37+.058*j),rr=rad*(.65+.35*Math.min(1,t*3.5));
   c.strokeStyle=j===1?'white':gold;c.lineWidth=u*(j===1?.019:.004);
   c.globalAlpha=.78;c.setLineDash(j===1?[u*.007,u*.024]:j===0?[u*.18,u*.022]:[]);
   c.beginPath();c.arc(0,0,rr,0,tau);c.stroke();c.restore()
  }
 }
 for(let j=0;j<3;j++){
  const step=(t*.7+j/3)%1;c.lineWidth=u*.014*(1-step);c.globalAlpha=(1-step)*.54;
  c.strokeStyle='#fff';c.beginPath();c.arc(0,0,step*r,0,tau);c.stroke()
 }
 c.restore();
 // A deterministic shower of sparks and folded confetti, no new random state per frame.
 for(let i=0;i<76;i++){
  let q=(i*.763+t*(.19+.033*(i%6)))%1,x=(w*(.5+Math.sin(23*i)*.58)+Math.sin(t*4+i)*u*.09),y=q*h;
  c.save();c.translate(x,y);c.globalAlpha=Math.sin(q*Math.PI)*.93;
  c.rotate(t*(i%2?3:-2)+i);const s=u*(.011+i%7*.003);
  c.fillStyle=i%3?gold:'#fff';c.strokeStyle='#fff';c.lineWidth=.75;
  if(i%4===0){
   c.beginPath();for(let j=0;j<8;j++){
    const a=j*tau/8,len=j%2?s*.21:s;
    c.lineTo(Math.cos(a)*len,Math.sin(a)*len)
   }c.closePath();c.fill()
  }else{
   c.scale(Math.cos(i+t*4),1);
   c.fillRect(-s*.32,-s*.72,s*.64,s*1.44);c.strokeRect(-s*.32,-s*.72,s*.64,s*1.44)
  }
  c.restore()
 }
}
function blazon15(title){
 return `<h1 class="blazon15" data-word="${title}" style="--sz:${Math.min(20,87/[...title].length)}">${title}</h1>`
}
function wings15(){
 return `<svg viewBox="0 0 500 240" class="wings15" aria-hidden="true"><defs>
 <linearGradient id="pinion15" x2=".5" y2="1"><stop stop-color="#fff"/><stop offset=".18" stop-color="#fff49f"/><stop offset=".4" stop-color="#f99905"/><stop offset=".59" stop-color="#fffa9a"/><stop offset="1" stop-color="#d75104"/></linearGradient>
 <g id="flight15">${Array.from({length:6},(_,i)=>`<path transform="rotate(${-i*8} 198 165) scale(${1-i*.015}) translate(${i*4} 0)" d="M201 188L183 95Q72 87 6 12Q16 92 98 125L75 122Q103 159 201 188Z" fill="url(#pinion15)" stroke="#fff6aa" stroke-width="3"/>`).join('')}</g></defs>
 <use href="#flight15"/><use href="#flight15" transform="translate(500 0) scale(-1 1)"/></svg>`
}
function float15(t,part){
 const ice='<svg viewBox="0 0 64 64" stroke="#eaffff" stroke-width="3">'+[0,60,120].map(a=>`<path transform="rotate(${a} 32 32)" d="M32 1V63M22 6L32 16L42 6M22 58L32 48L42 58" fill="none"/>`).join('')+'</svg>';
 const file='<svg viewBox="0 0 50 65"><path fill="#fffae4" stroke="#ffa926" stroke-width="2" d="M2 2H48V63H2Z"/><path stroke="#7375a5" stroke-width="3" d="M9 13H39M9 20H32M9 27H38M9 34H36"/><circle cx="30" cy="47" r="10" fill="none" stroke="#ee2b43" stroke-width="3"/></svg>';
 return `<div class="float15" aria-hidden="true">${Array.from({length:10},(_,i)=>{
  const item=part==='boss'?file:part==='answer'?icon('glint'):t===2?ice:emblem16(t,false);
  return `<i style="--x:${i%2?80+i*1.6:12-i*1.8}%;--y:${(i*31+8)%97}%;--r:${(i%2?1:-1)*(10+i*5)}deg;--n:${i}">${item}</i>`
 }).join('')}</div>`
}
function cast15(ids){
 return ids.map((id,i)=>`<div class="actor15" style="--j:${i};--off:${i-(ids.length-1)/2}">${sprite(id)}</div>`).join('')
}
// Keep the spoken line identical to the one used in the log, with pauses at phrase boundaries.
function phrase15(g,line){
 const layout=g.agenda[g.exam.k].layout;
 if(layout.replaceAll('/','')!==line)return spoken8(line);
 return layout.split('/').map(text=>`<span class="phrase15">${text}</span>`).join('')
}
function impactArt15(t){
 if(t===0)return '<div class="slice15"></div>';
 if(t===1)return '<div class="shield15">'+icon14(1,true)+'</div>';
 if(t===2)return '<div class="break15">'+Array.from({length:22},(_,i)=>`<i style="--dir:${i*360/22}deg;--r:${40+(i*11%52)}em"></i>`).join('')+'</div>';
 return '<div class="oath15">'+Array.from({length:6},(_,i)=>`<i style="--dir:${i*60}deg"></i>`).join('')+'</div>'
}


function body15(g,part,data){
 const {k,type:t}=g.exam;
 if(part==='boss')return `<div class="cap15"><span>最 終 審 査</span></div>${halo16(g.judge)}${wings15()}
 <div class="hero15">${chief16(g.judge)}<i class="flare15"></i></div>
 <div class="text15"><div class="flag15">${judges11[g.judge][0]}</div>${blazon15('人事降臨')}
 <div class="line15">${judges11[g.judge][4]}<small>人事質問　全${g.agenda.length}問</small></div></div>`;
 const [danger,call,move]=scenes15[t],num=g.exam.last?'最終質問':'第'+(k+1)+'問';
 if(part==='rival'){
  const ids=t===2?[g.ids[0],g.ids[2],g.ids[1]]:[g.ids[rivals16[t][3]]];
  return `<div class="cap15"><span>${num}　／　${t===2?'異変発生':'割り込み発生'}</span></div>
  <div class="cast15 ${t===2?'frozen15':''}">${cast15(ids)}</div>${rush16(t)}
  <div class="text15"><div class="flag15">${drama14[t][0]}</div>${blazon15(danger)}
  <div class="line15">${data.line}</div><strong class="call15">${call}</strong></div>`
 }
 const {strong,weak,jackpot,outcome}=data;
 const crew=t===3&&!weak?`<div class="crew15">${cast15(g.ids)}</div>`:'';
 return `<div class="cap15"><span>${num}　／　${weak?'仲間がカバー':jackpot?'全７・満場一致':strong?'会心の回答':'切り返し'}</span></div>
 ${crew}${impactArt15(t%4)}<div class="cast15">${cast15([weak?g.ids[4]:0])}</div>
 <div class="text15"><div class="flag15">${weak?'２番手':'あなた'}</div>${blazon15(weak?'仲間が援護':move)}
 <div class="answerLine15">${phrase15(g,outcome)}</div>
 <div class="points15">＋<em>0</em><small>点</small></div></div>`
}


async function film15(g,part,data={}){
 const {type:t,k}=g.exam,boss=part==='boss',rival=part==='rival',reply=part==='answer',quiet=reduce();
 const theme=boss?judges11[g.judge][3]:rival?[0,1,2,3,4,6,3,1,0,2][t]:data.jackpot||g.exam.last?6:5;
 const cut=document.createElement('section');
 cut.className='film15 judge16-'+g.judge+' '+part+'15 event'+t+(data.jackpot?' jackpot15':'');
 cut.setAttribute('aria-live','polite');
 cut.style.cssText=looks15[theme].map((v,i)=>'--tone'+i+':'+v).join(';');
 cut.innerHTML=`<div class="show15"><canvas aria-hidden="true"></canvas><div class="shade15"></div>
 <div class="stage15">${float15(t,part)}${body15(g,part,data)}</div></div>
 ${boss?'<div class="power15"><i></i></div><div class="specs15"><i></i><i></i></div>':''}
 ${speedLabel}`;
 const start=boss?(quiet?460:1070):0;
 // HR cuts run 0.5s shorter than before (user, 2026-12-17).
 const duration=boss?2820:rival?1990:Math.max(2280,930+data.outcome.length*62);
 const canvas=cut.querySelector('canvas'),counter=cut.querySelector('.points15 em');
 let glasses=false,played=false,landed=false,pay=false,last=-100;
 fx.clear();mix.stop();mix.duck(boss?0:.33,boss?3:.94);
 if(boss){mix.cue('tube',.79);buzz(18)}
 else if(rival){mix.cue(['brake','alert','thump','rushIn'][t%4],.78);buzz([23,32,14])}
 else{mix.cue(['crack','gilded','glass12','chorus3'][t%4],.72);buzz([32,22,32])}
 await playCut(g,cut,start+duration,age=>{
  if(quiet){
   cut.classList.add('live15');
   if(reply){cut.classList.add('pay15');counter.textContent=data.bonus}
   return
  }
  if(boss&&!glasses&&age>678){
   glasses=true;cut.classList.add('glint15');mix.cue('letter',.72,0,'effect',1.54)
  }
  if(age<start)return;
  const ms=age-start;
  if(!played){
   played=true;cut.classList.add('live15');
   if(boss){
    mix.sting(3+g.judge);mix.cue('boom12',.87);mix.cue('spotlight',.76);mix.cue('chorus4',.64,.08);
    buzz([70,30,35])
   }else {if(rival)mix.sting(t%3);mix.cue('enter'+(rival?t%6:(t+2)%6),.52)}
  }
  if(!landed&&ms>=398){
   landed=true;
   mix.cue(rival&&t===2?'glass12':'boom12',.69);
   mix.cue(boss?'gilded':rival?['barrage','coins','crack','vChallenge'][t%4]:'answerUp',.64);
   if(boss){useSiren(10,.52);mix.cue('winCoins',.49,.65,'barrage8')}else if(rival)mix.cue('drill',.29,.08,'barrage8');
   buzz(36)
  }
  if(reply&&ms>=890&&!pay){
   pay=true;mix.cue('winCoins',.69);if(data.strong)useSiren(data.jackpot?10:3,.63);
   if(data.jackpot)mix.cue('vSeven',.71);
   cut.classList.add('pay15')
  }
  if(pay){
   const p=quiet?1:Math.min(1,(ms-890)/712);
   counter.textContent=Math.round(data.bonus*(1-(1-p)**3))
  }
  if(last<0||(!quiet&&ms-last>=25)){field15(canvas,theme,part,quiet?.94:ms/1000);last=ms}
 })
}


// Wait for a pause before assigning a different meaning to a tap. This is
// only used at state boundaries, never inside the timed vote.
async function freshInput16(alive,delay=280){
 let until=performance.now()+delay;
 const held=new Set();
 function activity(e){
  if(e.type==='keydown'&&![' ','Enter'].includes(e.key))return;
  if(e.type==='blur'||e.type==='visibilitychange')held.clear();
  if(e.type==='pointerdown')held.add(e.pointerId);
  else if(e.type.startsWith('pointer'))held.delete(e.pointerId);
  until=Math.max(until,performance.now()+240)
 }
 const types=['pointerdown','pointerup','pointercancel','keydown','blur','visibilitychange'];
 for(const type of types)window.addEventListener(type,activity,true);
 try{
  while(alive()&&(held.size||performance.now()<until))await waitMs(Math.max(50,until-performance.now()));
  return alive()
 }finally{
  for(const type of types)window.removeEventListener(type,activity,true)
 }
}
// The most an HR round can add: every answer a 満場一致 (7×6 digits ×2, ＋10, ＋55), ×3, ＋15 at the end.
const HRMAX11=Math.round((42*2+10+55)*3)+15;
// After the 15th turn, a live game that could not reach the bar even with half the HR maximum
// skips HR and ends on 「1社しか受からなかった…」 (user, 2026-12-17).
function toHR11(g){
 if(!g.practice&&g.score+HRMAX11/2<g.target){g.cut=true;showFinish(g,g.totalTaps||0,g.totalBonus||0);return}
 exam11(g,0)
}
async function exam11(g,k){
 if(game!==g)return;
 if(k===0)agenda16(g);
 const {q:question,simple,best:answer,source,kind:type}=g.agenda[k];
 const last=k===g.agenda.length-1;
 const focus=source<0?type===4?1:2:[[1,2,2],[2,1,2],[1,2,2],[2,2,1],[2,0,0],[0,2,1]][idx11(g)][source];
 const {line}=g.agenda[k];
 const ex=g.exam={k,type,answer,question,simple,source,last,ready:false};
 fx.clear();mix.stop();mix.mood('rush');mix.duck(.42,1);
 screen('exam11',`<section class="ex11 ex12 qn${last?2:k%2}">
 <div class="exTop">${judges11[g.judge][0]}　${k+1}/${g.agenda.length} <small>評価 ${hr(g.score)}</small></div>
 ${map11(g,15,focus)}
 <div class="ask11">${examiner16(g)}<h2>${question}</h2></div>
 ${scene14(g,type,line)}
 <div class="exReels">${skillNames.map((s,j)=>`<div class="s${j}"><small>${s}</small><b>${numeral(7)}</b></div>`).join('')}</div>
 <div class="response11" aria-live="polite"> <div class="player14">${sprite(0)}<div><small>あなたの出番</small><b>${drama14[type][2]}</b></div></div></div>
 <button class="btn primary" data-act="exTap11" disabled>人事が注目中…</button></section>`);
 const box=$('.ex11'),alive=()=>game===g&&g.exam===ex&&box.isConnected;
 // The HR entrance plays every game; answer cuts are capped at two per HR round.
 if(k===0){g.exFilms=0;if(!reduce())await film15(g,'boss')}
 // A rival cuts in on every third question: Q2, Q5, Q8… (user, 2026-12-17).
 else if(k%3===1&&!reduce())await film15(g,'rival',{line:rivals16[type][0]});
 if(!alive())return;
 mix.cue('letter',.69);mix.duck(.62,1.5);
 enter14(box,type);
 const button=box.querySelector('[data-act=exTap11]');button.disabled=false;button.textContent=rivals16[type][1];
 // No stop at the question: the reels whirl while it is read and answer by themselves,
 // or sooner on a tap (user, 2026-12-17).
 box.classList.add('whirl11');mix.spinStart(last);ex.ready=true;
 (function spinDigits(){
  if(!alive()||!ex.ready||ex.done)return;
  box.querySelectorAll('.exReels b').forEach(b=>b.innerHTML=numeral(chance(10)));if(!reduce())setTimeout(spinDigits,93)
 })();
 await waitMs(reduce()?150:1100);
 if(alive()&&ex.ready&&!ex.done)exTap11()
}
async function exTap11(){
 const g=game;if(screenName!=='exam11'||!g?.exam?.ready||popup.open)return;
 const {k,type,answer,done,last,question,simple}=g.exam;g.exam.ready=false;
 if(done){
  if(!last){exam11(g,k+1);return}
  showFinish(g,g.totalTaps||0,g.totalBonus||0);return
 }
 const button=$('[data-act=exTap11]');button.disabled=true;button.textContent='判定中…';
 const jackpot=chance(100)<(last?18:9);
 const digits=Array.from({length:6},()=>jackpot?7:chance(10)),sum=digits.reduce((x,y)=>x+y,0),strong=sum>=27,weak=sum<16;
 const box=$('.ex11'),alive=()=>g===game&&box.isConnected;
 const reels=box.querySelectorAll('.exReels b');
 mix.cue('winding',.44);
 for(let i=0;i<6;i++){
  await waitMs(reduce()?30:i===5?380:102);if(!alive())return;
  for(let j=i;j<6;j++)reels[j].innerHTML=numeral(j===i?digits[i]:chance(10));
  reels[i].classList.add('locked12');mix.lock(i);buzz(12);
  if(i===4&&strong)mix.cue('rise',.7)
 }
 mix.stop('reel');box.classList.remove('whirl11');box.classList.add('solve'+type, strong?'win12':'hit12');
 const credit=strong&&type===2?10:0;
 g.exRaw+=sum*2+credit+(jackpot?55:0);
 const bonus=Math.round(g.exRaw*3/g.agenda.length)+(last?15:0)-g.exScore;
 g.eq+=credit;g.score+=bonus;g.exScore+=bonus;
 const outcome=strong?answer:simple;
 button.textContent=weak?'仲間がフォロー！':'あなたの切り返し！';
 if(strong&&!g.practice)save('quotes7',[{stage:stageName(g.st)+' EX'+(k+1),name:'人事',pts:bonus,q:question,a:answer,move:jackpot?winData17(g,'hr',k,answer,bonus).name:null},...read('quotes7',[])].slice(0,100));
 // About two cuts per HR round: 満場一致 and strong answers, until two have played.
 if(jackpot){g.exFilms=(g.exFilms||0)+1;await unanimous17(g,winData17(g,'hr',k,outcome,bonus))}
 else if(strong&&!reduce()&&(g.exFilms||0)<2){g.exFilms=(g.exFilms||0)+1;await film15(g,'answer',{weak,strong,jackpot,bonus,outcome})}
 if(!alive())return;
 counter14(box,g,type,weak,strong);
 const area=box.querySelector('.response11');
 area.classList.add('reveal14');
 area.innerHTML=`<div class="answer14">${sprite(weak?g.ids[4]:0)}<b>${weak?'２番手':jackpot?'あなた・大当たり':'あなた'}　＋<em>${bonus}</em>点</b></div><div>${outcome}</div>`;
 $('.exTop small').textContent='評価 '+hr(g.score);
 await waitMs(350);if(!alive())return;
 button.textContent=last?'最終評価を見る！':'次の質問へ ▶';button.disabled=false;g.exam.done=true;g.exam.ready=true
}

const samples16=[[4,2],[0,4],[3,4],[4,4],[0,6],[0,9],[0,13],[4,13]];
function list16(focus=0){
 modal('割り込み演出',`
 <div class="libraryTitle"><h3>GD中の割り込み</h3></div>
 <div class="newGrid9">${samples16.map(([caseId,n],i)=>`<button data-act="preview16" data-id="${i}">${interruption11({caseId},n)[1]}<small>${stages11[Math.floor((n-1)/5)]}　▶</small></button>`).join('')}</div>
 <div class="libraryTitle"><h3>人事質問中の割り込み</h3></div>
 <div class="newGrid9">${rivals16.map((a,i)=>`<button data-act="preview16" data-id="${i+samples16.length}">${scenes15[i][0]}<small>${scenes15[i][1]} ▶</small></button>`).join('')}</div>
 <button class="btn" data-act="gallery">演出一覧へ</button>`);
 if(focus>0)popup.querySelector('[data-id="'+focus+'"]')?.scrollIntoView({block:'nearest'})
}
async function preview16(i){
 popup.close();
 const g=game=table('2029');
 g.ids=g.groups[0].ids;g.demo=true;g.judge=0;
 screen('guestDemo','');mix.mood('rush');
 if(i<samples16.length){
  const [caseId,n]=samples16[i];
  g.caseId=caseId;
  g.rounds=cases11[caseId].rows.map((row,k)=>({...row,id:g.ids[k%5]}));
  await invade16(g,n-1,interruption11(g,n))
 }else{
  const type=i-samples16.length;
  g.exam={type,k:1,last:type===3};
  await film15(g,'rival',{line:rivals16[type][0]})
 }
 if(game===g&&screenName==='guestDemo'){home();list16(i)}
}


function exList11(){
 modal('人事質問の練習',`<p class="fine">担当人事とお題を選んで練習。戦績には入りません。</p><select class="selector16" aria-label="担当人事">${judges11.map(([name,iq,qs],j)=>`<option value="${j}">${name}　全${3+qs.length}問　IQ${iq}：EQ${10-iq}</option>`).join('')}</select><p class="fine"></p><div class="newGrid9">${cases11.map((c,i)=>`<button data-act="tryEx11" data-id="${i}">GD${'①②③④⑤⑥'[i]}<small>${c.title} ▶</small></button>`).join('')}</div><button class="btn" data-act="gallery">演出一覧へ</button>`)
}
function tryEx11(i){
 const who=Number($('.selector16')?.value||0);
 begin('2029',true,Number(i>=3));
 const g=game;
 g.st=i%3;g.practice=true;g.exPreview=true;
 Object.assign(g,g.groups[g.st]);g.judge=who;
 g.log=Array(15*(g.st+1)).fill({});
 g.score=g.base=0;
 exam11(g,0)
}


const stageName=i=>game?.caseId!=null?'GD':'GD'+'①②③④⑤⑥'[i+(game?.difficulty===1?3:0)];
const banners=['議論成立','合意形成','最終発表'];
const stageFx=[[1,11,5],[25,2,24],[32,4,31]];
const waitMs=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const pad=n=>String(n).padStart(2,'0');
let previewToken=0;
function gallery(){
 modal('演出デモ　'+total9()+'種',`<div class="newGrid9">
 <button data-act="offerDemo" data-id="4">伝説の内定<small>人事評価 130.0 ▶</small></button><button data-act="shows9" data-id="0">発言 FEVER<small>全10種 ▶</small></button>
 <button data-act="voteList">暗転 → 連打<small>全34種 ▶</small></button><button data-act="shows9" data-id="1">ラウンド決着<small>全15種 ▶</small></button>
 <button data-act="volleyList">言葉の弾幕<small>全10種 ▶</small></button><button data-act="shows9" data-id="2">内定演出<small>全５種 ▶</small></button></div>
 <button class="btn primary" data-act="wakeList21">地蔵覚醒　全０からの逆転 ▶</button><button class="btn" data-act="topicsList18">お題発表　全６題 ▶</button><button class="btn primary" data-act="winList17">満場一致　必殺技を再生 ▶</button><button class="btn" data-act="list16">割り込み　GD８場面 ＋ 人事10種 ▶</button><button class="btn primary" data-act="exList11">人事質問を練習　全６卓 ▶</button><div class="specials"><button class="btn primary" data-act="demo">全７ 満場一致</button>
 <button class="btn" data-act="practice">全員投票・連打</button></div>
 <div class="extraPreview"><button data-act="pulseDemo">心音から全員投票</button><button data-act="voteMax">満場一致・20連音</button></div>

 <div class="libraryTitle"><h3>GDキャラ登場　６種</h3></div>
 <div class="castDemo">${spotlights.map((s,j)=>`<button data-act="guestDemo" data-id="${j}">${sprite([18,19,21,22,25,20][j])}<span>${s}</span></button>`).join('')}</div>
 <div class="libraryTitle"><h3>全画面演出　36種</h3><button data-act="previewAll">▶ 連続再生</button></div>
 <div class="effectsGrid">${lightshow.shots.map(({name,a,b},i)=>`<button style="--a:${a};--b:${b}" data-act="preview" data-id="${i}"><small>${pad(i+1)}</small>${name}</button>`).join('')}</div>
 <p class="fine">デモの得点・称号は戦績に入りません。</p>`);
}
function repertoire(isVote){
 const choices=isVote?interrogations:volleys;
 modal(isVote?'暗転 → 連打　34種':'言葉の弾幕　10種',`<div class="fine">${isVote?'質問のあと、最初のタップから４秒間。連打で回答が進化！':'最後の着弾まで流れます。'}</div><div class="repertoire8">${choices.map(([name,detail,bg],i)=>`<button style="--a:${lightshow.shots[bg].a}" data-act="${isVote?'tryVote':'tryVolley'}" data-id="${i}"><small>${pad(i+1)}</small><span><b>${name}</b>${detail}</span><i>▶</i></button>`).join('')}</div><button class="btn" data-act="gallery">演出デモに戻る</button>`)
}
function previewOne(n,auto=false){
 popup.close();const token=++previewToken;
 screen('gallery',`<section class="showroom"><div class="previewTitle">演出デモ　${pad(n+1)} / 36</div>
 <div class="controlRoom"><button data-act="preview" data-id="${(n+35)%36}">◀ 前</button>
 <button data-act="backGallery">一覧へ</button>
 <button data-act="preview" data-id="${n}">${auto?'停止':'もう一度'}</button><button data-act="preview" data-id="${(n+1)%36}">次 ▶</button></div></section>`);
 mix.stop('reward');mix.mood('rush');
 const show=scoreCinema(n,42,356,398,()=>token===previewToken&&screenName==='gallery',-1,true);
 if(auto)show.then(()=>{if(token===previewToken&&screenName==='gallery')n===35?backGallery():previewOne(n+1,true)});
}
function backGallery(){home();gallery()}
function previewBonus(st=0,summary=false,heart=false,max=false){
 begin('2029',true);const g=game;clearTimeout(g.demoId);
 g.practice=true;g.st=st;g.score=183+st*190;g.base=st*190;
 if(summary){g.score+=40;showFinish(g,mashMax,40)}else if(max){g.score+=40;screen('mash','');voteBank(g,mashMax,40)}else signalLoss(g,heart);
}
function useSiren(type,vol=.57,delay=0){
 mix.cue('kyuin'+type,vol,delay,'reward');
}
async function scoreCinema(id,points,before,after,active,layer=-1,preview=false,fast=false,hit=null,quote=""){
 const shot=lightshow.shots[id],pop=document.createElement('div');
 const doubled=points>0&&hit?.factor===2;
 const message=!points?'地蔵化…':hit?.jackpot?'満場一致':hit?.awaken?'地蔵覚醒':doubled?'発言無双':hit?.combo>1?hit.combo+' 連続！':hit?.tier===3?'会心の発言！':'';
 const badge=message?`<div class="dealTag">${message}${doubled?'<b>×２</b>':''}</div>`:'';
 pop.className='payout'+(preview?' preview':'')+(doubled?' doublePay':'')+(!points?' silence':'');
 pop.style.setProperty('--a',shot.a);pop.style.setProperty('--b',shot.b);
 pop.innerHTML=`<canvas aria-hidden="true"></canvas><div class="payCard"><div class="sparkTitle">${shot.name}</div>${badge}<div class="huge"><small>${points?'+':''}</small><b>0</b><span>点</span></div>
 <div class="memo10">${observer10().replace("観察中","記録中")}<span>${["次の発言に期待","発想がユニーク","意見を整理できた","説得力あり！","満場一致、推薦！"][hit?.tier??3]}${hit?.axes?`<small>IQ ＋${hit.axes[0]}　EQ ＋${hit.axes[1]}</small>`:''}</span></div><div class="currentScore">人事評価　<strong>${hr(before)}</strong></div></div>${quote?`<div class="echo"><span>${sprite(0)}</span><p>${quote}</p></div>`:''}`;
 app.append(pop);
 const pic=pop.querySelector('canvas'),num=pop.querySelector('.huge b'),total=pop.querySelector('strong');
 const card=pop.querySelector('.payCard');
 const big=points>=24||doubled;
 if(points&&!reduce()){
  const shower=document.createElement('div');shower.className='scoreShower';
  shower.innerHTML='<div class="goldRing"></div><div class="goldRing ring2"></div>';
  pop.append(shower);
  const items=hit?.gains||[14,14,14];
  items.forEach((value,i)=>{
   const chip=document.createElement('span');chip.className='skillGem s'+i;
   chip.innerHTML=skillIcons[i]+'+'+value;shower.append(chip);
   const a=2*Math.PI*(i/items.length)-Math.PI/2,r=Math.min(innerWidth*.375,innerHeight*.37);
   const x=Math.cos(a)*r,y=Math.sin(a)*r;
   chip.animate([{opacity:0,transform:'translate('+x*1.4+'px,'+y*1.5+'px) scale(2)'},{opacity:1,transform:'translate('+x+'px,'+y+'px) scale(1)',offset:.19},{opacity:1,transform:'translate('+x*.9+'px,'+y*.9+'px) scale(1.1)',offset:.66},{opacity:0,transform:'scale(.55)'}],{duration:fast?360:610,delay:(fast?35:59)*i,easing:'ease-in',fill:'both'});
  });
  if(big)mix.cue('rewardWave',.5,.04,'reward');
 }
 const target=$('.live strong')?.getBoundingClientRect();
 const duration=preview?2350:reduce()?500:fast?480:doubled?2240:big?1940:1670;
 if(points)mix.cue('tally'+id%3,.71,0,'reward',fast?1.18:1);
 else mix.cue('brake',.65,0,'reward',.72);
 if(big||preview)useSiren(id%2?3:1,.39,.05);
 if(points)mix.cue('winCoins',big?.55:.31,duration*.00023,'reward',1.35);
 mix.duck(.48,.68);
 let end=false,powered=false;
 await new Promise(resolve=>{
 const start=performance.now();
 function frame(now){
 if(!preview&&game?.queue&&performance.now()-start>430){pop.remove();resolve();return}
 if(!active()||!pop.isConnected){pop.remove();resolve();return}
 const q=Math.max(0,Math.min(1,(now-start)/duration)),t=q*1.75;
 if(!reduce()||!pic.dataset.static){lightshow.draw(pic,id,reduce()?.4:t,layer);pic.dataset.static='1'}
 const part=Math.min(1,Math.max(0,(q-.11)/.44));
 let frac=1-(1-part)**2;
 if(doubled){
 frac=.5*(Math.max(0,Math.min(1,(q-.07)/.23))+Math.max(0,Math.min(1,(q-.41)/.18)));
 if(q>.345&&!powered){
 powered=true;pop.classList.add('amplified');
 if(!reduce()){mix.cue('lock2',.8,0,'reward',.83);useSiren(1,.54);buzz(18)}
 }
 }
 const amount=Math.round(points*frac);
 num.textContent=amount;total.textContent=hr(before+amount);
 if(!reduce()){
 const amp=(1-frac)*.09;
 card.style.transform='scale('+(1+amp*Math.sin(q*35)) +')';
 }
 if(q>=(doubled?.59:.55)&&!end){
 end=true;mix.cue(points?'crack':'miss',.46,0,'reward',points?1.12:.87);buzz(20);
 if(!reduce())fx.strike();
 pop.classList.add('banked');
 if(!reduce()&&points){
  const bucket=pop.querySelector('.scoreShower');
  if(bucket)for(let i=0;i<(big?38:20);i++){
   const coin=document.createElement('i');bucket.append(coin);
   const a=(i+.4)*2.39996,r=Math.hypot(innerWidth,innerHeight)*(.33+Math.random()*.51);
   const dx=Math.cos(a)*r,dy=Math.sin(a)*r;
   coin.animate([{opacity:0,transform:'scale(.45)'},{opacity:1,offset:.13},{opacity:1,offset:.72},{opacity:0,transform:'translate('+dx+'px,'+dy+'px) rotateY(630deg) rotateZ('+(i*26)+'deg) scale(1.55)'}],{duration:(fast?330:535)+i%6*45,easing:'cubic-bezier(.11,.55,.45,.96)',fill:'both'});
  }
 }
 }
 if(!preview&&q>.78){
 const k=(q-.78)/.22;
 pop.style.opacity=String(1-k**2);
 if(!reduce()&&target)card.style.transform='translate('+((target.left+target.width/2-innerWidth/2)*k*k)+'px,'+((target.top+target.height/2-innerHeight/2)*k*k)+'px) scale('+(1-.9*k*k)+')';
 }
 if(q<1){requestAnimationFrame(frame);return}
 if(!preview){pop.remove();$('.live')?.classList.add('cashed')}
 resolve();
 }
 requestAnimationFrame(frame);
 });
}
const spotlights=['反論カットイン','議論一騎打ち','ロジック覚醒','ファシリ強襲','意見大激突','全員ディベート'];
const spots=[[[1,21],'#65efff','#3352ff'],[[20,28],'#ff4d79','#ae15ce'],[[14,23],'#65ffcd','#00c5bd'],[[0,3],'#fc9cff','#a82bff'],[[25,2],'#ffd643','#ff5136'],[[32,5],'#ffcb39','#fe2e87']];
function showGuest(g,id,n,preview=false){
 const [fxIds,a,b]=spots[n],rival=cast[id],el=document.createElement('div');
 el.className='guest guest'+n;
 el.style.cssText='--a:'+a+';--b:'+b;
 const squad=[...g.ids.filter(m=>m!==id),id];
 el.innerHTML=`<canvas></canvas><div class="arena">
 <div class="slashBand"></div>
 <div class="inkSpeed"></div>
 <div class="rivalShade">${sprite(id)}</div>
 ${n===5?`<div class="crew">${squad.map((m,j)=>`<i style="--j:${j}">${sprite(m)}</i>`).join('')}</div>`:`<div class="guestRival">${sprite(id)}</div>`}
 ${[1,4].includes(n)?`<div class="guestHero">${sprite(0)}</div><i class="versus">VS</i>`:''}
 <div class="guestName"><div>${spotlights[n]}</div><h2>${n===5?'全員、参戦！':rival[0]}</h2>
 <span>${n===5?'５人の意見をまとめろ！':rival[2]}</span></div></div>`;
 app.append(el);
 const canvas=el.querySelector('canvas'),started=performance.now(),length=reduce()?500:preview?2350:n===5?1860:1510;
 mix.sting(n%3);mix.cue('enter'+n,.83);mix.cue(n===5?'vLead':n===1||n===4?'vChallenge':n===3?'vFinalWord':'vLead',.8,.06,'speech',1.19);
 if(n===5)useSiren(5,.54,.16);
 buzz(30);
 let stamp=false;
 return new Promise(resolve=>{
 function frame(now){
  const t=Math.max(0,now-started),q=t/length;
  if(el.isConnected&&game===g&&q<1){
   if(!reduce())lightshow.draw(canvas,fxIds[0],t*.00094,fxIds[1]);
   if(!stamp&&t>380){fx.strike();stamp=true;mix.cue('lock2',.62)}
   if(!reduce()&&q>.88){el.style.opacity=(1-q)/.12;el.style.transform='scale('+(1+2.1*(q-.88))+')'}
   requestAnimationFrame(frame);return
  }
  el.remove();resolve();
 }
 requestAnimationFrame(frame);
 });
}
async function guestDemo(id){
 popup.close();const g=game=table('2029',1);
 g.demo=true;g.ids=[18,20,23,24,25];
 const who=[18,19,21,22,25,20][id];
 if(!g.ids.includes(who))g.ids[0]=who;
 screen('guestDemo','');mix.mood('rush');
 await showGuest(g,who,id,true);
 if(game===g&&screenName==='guestDemo')backGallery();
}
// Effects for the live table (restored from before the mobile rewrite).
function headline(g,kind,headline,sub){
 if(reduce())return;
 const root=g.root,el=document.createElement('div');
 root.querySelector('.callout')?.remove();
 el.className='callout '+kind;
 el.innerHTML='<div><b>'+headline+'</b><small>'+sub+'</small></div>';
 root.querySelector('.machine').append(el);
 setTimeout(()=>el.remove(),kind==='climax'?1650:900);
}
function impact12(el,glass=false,power=1){
 mix.cue(glass?'glass12':'boom12',.86,0,'effect',glass?1.22:.71);
 mix.cue(glass?'coins':'crack',.58,.045,'effect',glass?1.5:.63);
 mix.cue(glass?'answerUp':'rewardWave',.53,.13);
 buzz(glass?[18,30,24]:[42,20,38]);
 if(reduce())return;
 const layer=document.createElement('div');layer.className='debris12';el.append(layer);
 const count=Math.floor(34*power);
 for(let i=0;i<count;i++){
  const a=i/count*6.283,r=(.22+Math.random()*.55)*Math.min(innerWidth*1.6,innerHeight);
  const shard=document.createElement('i');layer.append(shard);
  shard.style.cssText=`--h:${glass?180+chance(55):20+chance(44)};width:${5+chance(glass?29:15)}px;height:${14+chance(65)}px`;
  const tr=(p,y)=>`translate(${Math.cos(a)*r*p}px,${Math.sin(a)*r*p+y}px) rotate(${a*57+90+p*250}deg) rotateY(${p*425}deg)`;
  shard.animate([{transform:tr(.04,0),opacity:1},{transform:tr(.79,12),opacity:1,offset:.42},{transform:tr(1,148),opacity:0}],{duration:640+chance(540),fill:'both'})
 }
 setTimeout(()=>layer.remove(),1240)
}
// A card that flows across the top of the table with its sound, without stopping play.
function banner11(title,body,mode,sub='',who=null,ms=2600){
 const el=document.createElement('div');
 el.className='impact12 flow12 '+mode+(who!==null?' with12':'');
 el.setAttribute('aria-hidden','true');
 el.innerHTML=`<div class="stamp12">${who!==null?`<div class="who12">${sprite(who)}</div>`:''}<small>${sub}</small><h2>${title}</h2><p>${body}</p></div>`;
 el.style.setProperty('--ms',ms+'ms');
 app.append(el);
 if(mode==='save'){mix.cue('letter',.72);mix.cue('answerUp',.5,.12)}
 else{impact12(el,mode==='glass',.6);if(mode==='gold'){useSiren(3,.56);fx.finale(false)}}
 setTimeout(()=>el.remove(),reduce()?1200:ms);
}
// Female cast (by portrait), for おれ / 私.
const women11=new Set([2,6,8,10,13,15,17,18,20,22,24,26]);
function presenter11(g){
 const who=g.ids[chance(g.ids.length)];
 const take=Math.random()<.5;
 const line=take?'発表は'+(women11.has(face22(who,g))?'私':'おれ')+'がやる！':'発表任せます！お願いします！';
 banner11(take?'発表は任せろ！':'発表おねがい！',line,'save','最終提案の前に',who,2400);
}
function cutin(g,subtitle,title){
 const cut=g.root.querySelector('.cut');
 if(reduce()||!cut)return;
 cut.innerHTML='<span>'+subtitle+'</span><b>'+title+'</b>';
 cut.classList.remove('show');void cut.offsetWidth;cut.classList.add('show');
}
function sparkle11(machine,tier){
 if(reduce()||tier<2)return;
 for(let i=0;i<(tier>2?28:12);i++){
  const angle=Math.PI*2*Math.random(),travel=85+chance(135);
  const p=document.createElement('i');
  p.className='sparkle';p.style.background=['#ffe341','#ff80bf','#fff','#63edff'][i%4];p.style.left=(18+chance(64))+'%';
  machine.append(p);
  p.animate([{transform:'translate(0,0) scale(.5)'},{opacity:1,offset:.5},{transform:'translate('+Math.cos(angle)*travel+'px,'+Math.sin(angle)*travel+'px) scale(1.3) rotate(120deg)',opacity:0}],{duration:450+chance(300),easing:'ease-out'}).onfinish=()=>p.remove();
 }
}
// The teammate behind a 援護 line, from the first name it starts with.
const names11=[['タクミ','ケント','レイカ','ミホ','ハルキ'],['ユウト','ショウ','アヤカ','ナナ','リク'],['ダイキ','レン','ソラ','カホ','マナ']];
function helper11(g,name){
 const k=names11[idx11(g)%3].indexOf(name);
 return k<0?null:g.ids[k]
}
// Before the spin, as before the mobile rewrite: the 書記 card on the first turn,
// every rival interruption, and a guest on the other event turns.
// The table's big cuts play a third as often as before the mobile rewrite (user, 2026-12-17).
function rare11(){return Math.random()<1/3}
async function pre11(g,i){
 if(reduce())return;
 const evt=interruption11(g,i+1),live=()=>game===g&&screenName==='battle';
 if(!i&&rare11())banner11('書記だけ決めよう！','進行はみんなで。','save','隠れファシリ',0,1810);
 if(!live())return;
 if(evt){if(rare11())await invade16(g,i,evt);return}
 if(g.events[i]!==undefined&&rare11())await showGuest(g,g.rounds[i].id,g.events[i]);
}
// After the reels stop, as before the mobile rewrite.
async function spectacle11(g,hit,index,passed,assist){
 const root=g.root,machine=root.querySelector('.machine'),turn=index+1;
 const live=()=>game===g&&screenName==='battle';
 if(reduce())return;
 const {tier,jackpot,awaken,up}=hit;
 if(!jackpot&&!awaken&&(passed||hit.extra)){
  fx.strike();fx.finale(false);
  cutin(g,passed?'人事評価 '+hr(g.target)+'突破':hit.combo+'連続で好回答！',passed?'選考突破！':'発言 FEVER！');
  if(passed)confetti();useSiren(passed?10:5,.63);
  buzz([25,45,35,65,60]);
 }else if(!jackpot&&!awaken){
  if(up)headline(g,'levelup',letters[gradeOf(g.score)]+' 昇格！','RANK UP');
  else if(tier>=3)headline(g,'streakup',hit.combo>1?hit.combo+'連続！':'会心の発言！','＋'+hit.points+'点');
 }
 // After 満場一致 / 覚醒 the table comes back quietly: no shake or sparkles on top of the cut's exit (user, 2026-12-18: freeze after 満場一致).
 if(!jackpot&&!awaken){
  if(up||tier>=3){root.classList.remove('quake');void root.offsetWidth;root.classList.add('quake')}
  sparkle11(machine,tier);
 }
 // The word barrage mostly comes with キレキレ, now and then with 好印象; never on 満場一致.
 // A ninth of the original rate; the score-only cut-in is gone from the table (user, 2026-12-17).
 const barrage=!jackpot&&(tier>=3||tier===2&&Math.random()<.25)&&Math.random()<1/9;
 // Hold the answer on screen a moment only when a cut follows.
 // 満場一致 and 覚醒 already had their show: go straight back to the table.
 // FEVER (×2) keeps its cut-in but no longer holds the next spin (user, 2026-12-17).
 if(!jackpot&&!awaken&&(barrage||passed))await waitMs(passed?1150:tier>2?720:440);
 if(!live())return;
 if(barrage){await speech7(g,hit,index);if(!live())return}
 const evt=interruption11(g,turn),nodes=nodes11[idx11(g)];
 // Phase banners slide across with their sound; the table keeps going underneath.
 if(turn%5===0){
  const strip=root.querySelector('.phase11');if(strip)strip.innerHTML=phases11(g,turn);
  banner11(turn===15?'最終提案！':'合意成立！',g.info.goal[turn/5-1],'gold',stages11[turn/5-1]+(hit.delta===10?'　＋10点':''));
  return
 }
 // Right before the final proposal: who presents it?
 if(turn===14)presenter11(g);
 // Table cards flow in as banners and never hold the next spin (user, 2026-12-17).
 let flowing=false;
 if(evt&&tier>=3&&rare11()){
  const k=evt[0];flowing=true;
  banner11(['飛躍ブレイク！','前提奪還！','核心突破！','横文字一掃！'][k],['その案、後半で使おう！','ゴールと制約に戻ろう！','本命は「'+nodes[1]+'」','同じ軸で比べよう！'][k],'glass','',null,1950)
 }else if(assist&&rare11()){
  const [name,line]=g.rounds[index].save.split('「');
  const who=helper11(g,name);
  // Flows in with sound like the phase banners; the next spin is never held (user, 2026-12-17).
  flowing=true;
  banner11((who!==null?nameOf23(who):'仲間')+'が援護！',line.replace(/」$/,''),'save','',who,2450)
 }
 if(live()&&hit.move?.startsWith('クラッシャー')&&rare11()){
  const flip=()=>{if(live())banner11('論点反転！',nodes[1]+'を先に解決！','glass',judges11[g.judge][0]+'　'+(hit.delta>=0?'＋':'')+hit.delta+'点',null,2060)};
  // A second banner in the same turn waits for the first one to pass.
  if(flowing)setTimeout(flip,1500);else flip()
 }
}
// Random votes interrupt the 15 turns. HR questions close the game.
async function collect(g,hit,index,passed){
 const turn=index+1,vote=g.votes.find(v=>v.turn===turn);
 const final=turn===TURNS,checkpoint=turn%5===0;
 logLine(g,hit,index);
 const note=$('.turnNote');
 const boost=g.boost?'次の'+g.boost+'回は得点２倍':'';
 const assist=hit.tier<2&&turn-(g.lastSave11??-9)>=3&&Math.random()<.3;
 if(checkpoint){
  note.textContent=(final?'最終提案':'合意')+'　'+g.info.goal[turn/5-1];
 }else if(turn===1&&!boost){
  note.textContent='次からは回転中に１回だけ予約できます';
 }else if(boost||passed||hit.move){
  note.textContent=boost||(passed?'選考突破！':hit.move);
 }else if(assist){
  g.lastSave11=turn;
  note.textContent='仲間「'+g.rounds[index].save.split('「').at(-1);
 }else{
  note.textContent=turn<5?'盤面のタップでも次の発言へ':'合意　'+g.info.goal[Math.floor(index/5)-1];
 }
 if(checkpoint&&boost)$('.self-line b').textContent='あなた　'+boost;
 await spectacle11(g,hit,index,passed,assist);
 if(game!==g||screenName!=='battle')return;
 const hold=checkpoint?850:vote||g.queue?760:170;
 await waitMs(hold);
 if(game!==g||screenName!=='battle')return;
 // Keep the journal open until the reader decides to return.
 if(popup.open)await new Promise(resolve=>popup.addEventListener('close',resolve,{once:true}));
 if(game!==g||screenName!=='battle')return;
 if(vote){g.voteCancelled=!!g.queue;g.queue=false;signalLoss(g,vote.heart);return}
 if(final){g.queue=false;toHR11(g);return}
 const next=g.queue&&!document.hidden;
 g.busy=g.paying=g.queue=false;
 turnAction(g,'次の発言へ');
 if(next)spin();
}
// Omen, entrance and backing scene travel together with an actual GD question.
const interrogations=[
 ['前提を覆せ','無音から真っ二つに開く',7,24,'inset(49.8% 0)', 'scale(2.8) rotate(-16deg)',null],
 ['仮説の心拍','二度の鼓動から急接近',14,15,'circle(0% at 50% 43%)','scale(.04) rotate(18deg)',null],
 ['残り３秒の結論','秒読みで画面を切り裂く',34,1,'polygon(0 0,0 0,0 100%,0 100%)','translateX(-120%) skewX(-40deg)',['残り３秒','残り２秒','残り１秒']],
 ['議事録からの異議','送信直前に議事録を破る',22,24,'inset(0 49.9% 0 49.9%)','translateY(115%) rotate(28deg)',['議事録を送信中…','異議あり！','再投票！']],
 ['賛否の分岐点','二択が衝突して反転',27,16,'ellipse(0% 90% at 50% 50%)','perspective(520px) rotateY(105deg)',['賛成？','反対？','決着をつけろ！']],
 ['数字で証明','数字が跳ね上がり急落',23,4,'inset(0 0 100% 0)','translateY(-110%) scale(1.6)',['売上は？','×１.５？','×２なら？']],
 ['顧客を特定せよ','照準が集まり相手を捕捉',21,8,'circle(0% at 75% 22%)','translate(50%,-55%) scale(.12)',['ターゲット','全員？','絞り込め！']],
 ['反論の大逆転','反対意見が逆回転で登場',25,26,'circle(0% at 50% 76%)','rotate(-270deg) scale(.01)',['その案…','もしも…','失敗したら？']],
 ['発言権を奪え','マイク点灯から斜めに突入',19,12,'polygon(100% 0,100% 0,100% 0,100% 0)','translate(110%,-60%) skewY(30deg)',['発言者なし','挙手１名','指名、あなた！']],
 ['最終提案の幕開け','会場暗転から金色の大舞台',35,31,'inset(100% 0 0 0)','perspective(520px) rotateX(-90deg) scale(.6)',['討議終了…','最後の発表者は','あなた！']]
];
const moreVotes9=[
 ['司会争奪戦','挙手が３人、司会が決まらない',12,19,['私やります！','僕も！','私も！'],'司会が３人。どうする？','まさか…','全員司会！','１人選ぼう。','役割を分けよう。','進行と記録と時計に分けよう。','１人が進行、２人は時間と論点を管理！'],
 ['ミュート解除','熱弁のあとにマイクが沈黙',6,25,['あの…','聞こえます？','ミュートです！'],'聞こえなかった。要点は？','あ…','最初から！','提案を言います。','施策は{策}です。','{客}向けの{策}です。','{客}に{策}。効果は客数で確認！'],
 ['時計係の暴走','残り時間しか言わない人が覚醒',34,3,['残り５分','残り４分','また時報！？'],'残り３分、どう使う？','えっ…','一旦、休憩。','結論を急ごう。','比較と発表に分けよう。','２分で結論、１分で準備。','比較、決定、発表練習に各１分！'],
 ['白板の大渋滞','矢印だらけの図を一掃',0,8,['図解します','矢印追加','もう書けない！'],'白板、何を残す？','全部…','私の名前！','要点だけ。','目的と施策を残そう。','目的と施策を矢印でつなごう。','目的、課題、施策の順に１本でつなごう！'],
 ['横文字通訳','英単語の嵐を一言で翻訳',13,20,['アジェンダ','アライン','つまり何？'],'ＫＰＩって結局、何？','えーと…','Ｋから始まる…','指標です。','途中の目標です。','売上につながる数字です。','売上を伸ばすなら、週ごとの購入者数！'],
 ['地蔵の一声','無言の参加者が最後に挙手',25,6,['……','あの、','１点だけ。'],'その案、店員さんは困らない？','たしかに…','頑張ってもらう！','負担を調べよう。','現場に聞こう。','１件にかかる時間を測ろう。','追加作業を分で測り、今の人員で試そう！'],
 ['便乗封じ','４連続の同意から一転',16,27,['同じです','僕も同じ','全く同じ！'],'賛成以外に言うことは？','同じ…','大賛成！','補足します。','弱点を挙げます。','既存客が減るリスクです。','新規客の増加と常連の減少を別々に測ろう！'],
 ['脱線回収','雑談が止まらない卓を軌道修正',11,21,['そういえば','ちなみに','何の話だっけ？'],'今、何を決めるんだっけ？','あれ…','ランチ？','施策です。','{店}の施策です。','{課}を解決する案です。','{課}に一番効く案を、費用も含めて選ぼう！'],
 ['無限のそもそも','決まりかけた前提が崩壊',7,28,['結論です！','その前に…','そもそも！'],'前提、もう一回決めない？','また…','全部やり直し！','確認しよう。','違う前提を探そう。','結論が変わるか見よう。','結論が逆転する前提だけ、今確認しよう！'],
 ['多数決ストップ','手が上がる直前に異議',18,24,['では挙手！','３、２…','待った！'],'少数意見、切っていいの？','えっ…','多数が正義！','理由を聞こう。','懸念を聞こう。','不安な条件を１つ聞こう。','反対理由を聞き、対策を足して再投票！'],
 ['予算ゼロ宣告','予算の桁が次々に消える',4,23,['１００万円','１万円','予算ゼロ！'],'広告費ゼロでどう広める？','ゼロ…','念じます。','ＳＮＳで。','既存客に知らせよう。','レシートで告知しよう。','レシートに紹介コードを載せ、来店を追おう！'],
 ['発表者消失','全員が一斉に目をそらす',30,19,['発表者は？','…………','目が合った！'],'誰が発表する？','下を向く。','皆さんどうぞ！','私がやります。','私が要点を話します。','私が発表、記録係が補足。','私が結論と理由を話し、数字は記録係に！'],
 ['根拠の逆襲','架空の数字に鋭いツッコミ',33,14,['絶対増える','２倍いける','根拠は？'],'その数字、どこから出た？','えっと…','肌感です！','仮置きです。','仮説として置きました。','客数と単価から推定しました。','購入率は仮。初週の実測値で更新します！'],
 ['最後のちゃぶ台返し','締めの一言で新案が割り込む',26,32,['以上です！','あ、最後に','別案あります！'],'ラスト10秒、新案どうする？','今！？','延長戦！','次回に。','今の案と比べよう。','今の案の穴を埋められる？','結論は維持し、新案はリスク対策に加えよう！']
];
const mask9=['inset(49.8% 0)','circle(0% at 35% 62%)','polygon(0 100%,0 100%,0 100%,0 100%)','ellipse(90% 0% at 50% 60%)','inset(0 99.9% 0 0)','polygon(100% 0,100% 0,100% 0,100% 0)','inset(0 0 100% 0)'];
const motion9=['translate(60%,80%) rotate(160deg)','scaleY(.08) scaleX(2)','rotate(150deg) scale(1.5)','skewX(-70deg) translateY(125%)','translateX(135%) rotate(-23deg)','scale(4) translateY(24%)','perspective(500px) rotateY(-110deg)'];
interrogations.push(...moreVotes9.map(([n,d,x,y,lead],i)=>[n,d,x,y,mask9[i%7],motion9[(i+Math.floor(i/7)*3)%7],lead]));
// Five turns each for assumptions, diagnosis and proposals. The same order stays visible in the duel.
const orders16=[
 [
 '売上の軸を決めろ！','狙う時間を絞れ！','昼の行列を読め！','増員の可否を問え！','昼の目標を示せ！',
 '店の課題を分けろ！','客不足か見抜け！','詰まる工程を探せ！','席不足説を検証せよ！','行列の原因を示せ！',
 '会計を速くしろ！','レジの対案を出せ！','ミスの差で選べ！','撤退条件を示せ！','学食の改善を語れ！'
 ],[
 '狙う売上を絞れ！','店の立地を決めろ！','朝の買い方を読め！','会計の制約を問え！','朝の目標を示せ！',
 '売上を分解せよ！','客数か単価か選べ！','パンの死角を探せ！','朝の需要を確かめろ！','売れない訳を示せ！',
 'パンを目立たせろ！','配置以外で攻めろ！','利益を守る案を選べ！','待ち時間を検証せよ！','朝の一手を語れ！'
 ],[
 '会費の条件を押さえろ！','対象のジムを絞れ！','会員の動きを読め！','人手の制約を問え！','会員数の目標を示せ！',
 '会員の増減を分けろ！','退会の兆しを探せ！','初月の不安を探れ！','混雑説を検証せよ！','退会の原因を示せ！',
 '次の来館を促せ！','予約以外で攻めろ！','継続に効く案を選べ！','残業リスクを測れ！','退会を防ぐ策を語れ！'
 ],[
 '何を増やすか決めろ！','誰が動けるか絞れ！','採用と離職を見ろ！','施設の制約を問え！','人員の目標を示せ！',
 '人手不足を分解せよ！','離職の多い層を探せ！','新人の本音を探れ！','給与説を検討せよ！','離職の原因を示せ！',
 '新人の離職を防げ！','採用の一手を出せ！','採用か定着か選べ！','先輩の負担を測れ！','定着への策を語れ！'
 ],[
 '活性化を定義せよ！','街の規模を決めろ！','駅前の人流を読め！','市の予算を押さえろ！','街の目標を示せ！',
 '消費者を分けろ！','狙う客層を絞れ！','素通りの訳を探れ！','駐車場説を検証せよ！','駅前の課題を示せ！',
 'もう一品を促せ！','観光の手も出せ！','地元か観光か選べ！','店主の負担を測れ！','駅前の一手を語れ！'
 ],[
 '投票の指標を決めろ！','選挙の範囲を絞れ！','若者の現状を読め！','選管の権限を押さえろ！','投票の目標を示せ！',
 '棄権の理由を分けろ！','動かせる層を探せ！','投票の壁を探れ！','無関心説を検証せよ！','棄権の原因を示せ！',
 '投票の手間を減らせ！','広報の案も出せ！','投票に効く案を選べ！','効果の測り方を示せ！','投票促進策を語れ！'
 ]
];
// The slot result, prompt, and six responses all refer to the same turn.
const goals16=[
 ['今回','何を','増やす？','目標を定めろ！'],
 ['いつ','どこで','誰が？','対象を絞れ！'],
 ['いま','現場で','何が起きてる？','現状を押さえろ！'],
 ['予算は？','権限は？','何ができる？','制約を確認せよ！'],
 ['みんなの','ゴールを','一言で！','目的をそろえろ！'],
 ['結果から','要因へ','分けて考えろ！','要因を分解せよ！'],
 ['どこに','問題が','集中する？','優先課題を絞れ！'],
 ['なぜ？','その奥に','何がある？','原因を突き止めろ！'],
 ['その仮説','事実と','合ってる？','反論を検証せよ！'],
 ['最初に','解くべき','問題は？','核心を一言で！'],
 ['原因に','直接効く','一手は？','打ち手を示せ！'],
 ['視点を','変えて','もう一案！','対案を出せ！'],
 ['二つの案','同じ軸で','比べよう！','採用案を決めろ！'],
 ['失敗の','兆しを','どう測る？','検証方法を示せ！'],
 ['目標・課題','そして','打ち手は？','結論を伝えろ！']
];
const extra16=[
 ['目標メーター','狙う指標をロック',32,4,'目標','climb'],
 ['対象スコープ','照準が対象を捕捉',21,19,'対象','spotlight'],
 ['制約シャッター','禁止条件を赤い枠で固定',7,26,'条件','brake'],
 ['要因ツリー','二方向に枝分かれ',0,22,'分解','letter'],
 ['真因スキャン','原因に走査線が迫る',14,11,'真因','pulse'],
 ['反証バリア','反論と事実が正面衝突',27,8,'反証','glass12'],
 ['施策点火','足元からアイデアが点火',3,33,'一手','enter0'],
 ['二案天秤','候補が左右に揺れる',16,30,'比較','lock2'],
 ['撤退ライン','検証ゲージを止めろ',23,1,'検証','winding'],
 ['結論の一撃','議論を束ねる金の印',35,5,'結論','gilded']
];
interrogations.push(...extra16.map(([name,detail,x,y],i)=>[name,detail,x,y,mask9[(i+3)%7],motion9[(i+4)%7],true]));
const byTurn16=[
 [0,8,10,24],[6,11,18,25],[5,13,17,22],[8,18,20,26],[2,10,12,14,24],
 [1,13,14,27],[1,4,16,19,27],[1,5,8,15,28],[3,7,17,22,29],[2,7,12,16,28],
 [8,11,15,30],[4,17,23,30],[4,7,14,19,31],[3,5,12,20,22,32],[2,9,21,23,33]
];
function votes16(){
 const used=new Set();
 // About one vote per GD: usually 1, sometimes none or 2.
 const r=chance(20),count=r<3?0:r<17?1:2;
 return shuffled(Array.from({length:15},(_,i)=>i),chance).slice(0,count).map(i=>{
  const pool=byTurn16[i].filter(x=>!used.has(x)),heart=pool[chance(pool.length)];
  used.add(heart);return {turn:i+1,heart}
 })
}
function prompt16(g,kind){
 const index=g.demo?byTurn16.findIndex(options=>options.includes(kind)):g.log.length-1;
 const phase=Math.floor(index/5),row=g.rounds[index];
 return {index,phase,row,call:orders16[idx11(g)]?.[index]??goals16[index][3],omens:goals16[index].slice(0,3)}
}
function newOmen16(tv,kind){
 const n=kind-24,icon=extra16[n][4],color=lightshow.shots[interrogations[kind][2]].a;
 const layer=document.createElement('div');layer.className='sign16 pattern'+n;
 layer.style.setProperty('--glow',color);
 layer.innerHTML=`<b>${icon}</b><i></i><i></i><i></i>`;tv.append(layer);
 const frames=[
 ['scaleX(.02)','scaleX(1)'],['scale(2.5) rotate(-130deg)','scale(1)'],['scaleY(.05)','scaleY(1)'],['translateY(-55%) rotate(45deg)','rotate(45deg)'],['translateY(90%)','translateY(-80%)'],['skewX(-45deg) scale(1.9)','skewX(0)'],['translateY(100%) scale(.2)','translateY(-20%) scale(1.4)'],['rotate(-24deg)','rotate(22deg)'],['translateX(-75%)','translateX(75%)'],['scale(2.6) rotate(-42deg)','scale(1) rotate(-9deg)']
 ][n];
 for(const [i,node] of [...layer.querySelectorAll('i')].entries()){
  node.animate([{transform:frames[0],opacity:0},{opacity:.84,offset:.4},{transform:frames[1],opacity:.25}],{duration:490,delay:i*135,iterations:3,direction:n===7?'alternate':'normal'})
 }
 mix.cue(extra16[n][5],.5)
}


function lead9(kind,step,text){
 const i=kind-10;
 const motif=['挙手','×','秒','→','？','…','賛成','脱線','そもそも','票','￥','！','％','新案'];
 const mark=document.createElement('span');
 mark.className='omenMark9';mark.textContent=motif[i];
 const tint=lightshow.shots[interrogations[kind][2]];
 mark.style.color=tint.a;
 text.parentElement.append(mark);
 mark.animate([{opacity:0,transform:'scale(.04) rotate(-20deg)'},{opacity:.32,transform:'scale(.87)',offset:.36},{opacity:0,transform:'scale(1.45) rotate(8deg)'}],{duration:560}).onfinish=()=>mark.remove();
 mix.cue(['knock','brake','lock1','letter','coins','thump','select','enter2','brake','lock2','coins','thump','letter','knock'][i],.64,0,'effect',.81+step*.23)
}

function argumentsFor([shop,when,issue,plan,who]){
 return [
  ['本当に、'+issue+'が原因？','たぶん…','なんとなく。','現場を見よう。',when+'の客数を調べよう。','来店数と購入者数を比べよう。','買わずに帰った人に理由を聞こう！'],
  [plan+'、どう検証する？','ええと…','まず信じます。','試してみよう。','１週間だけ試そう。','実施前後の客数を比べよう。','同じ曜日に、実施店と未実施店を比較！'],
  ['時間がない。結論は？','あの…','今まとめます。',plan+'です。',who+'を狙おう。',when+'に'+plan+'を試そう。',who+'に'+plan+'。１週後に効果判定！'],
  ['誰が、いつ動くの？','誰かが…','みんなで！','担当を決めよう。','私が検証を担当します。','私が明日、店長に相談します。','私が明日、店長と費用と開始日を決めます！'],
  ['意見が割れた。どう決める？','えっ…','じゃんけん？','投票しよう。','判断基準を決めよう。','効果と費用で比べよう。','予算内の案に絞り、見込める利益で決めよう！'],
  [shop+'の売上を２倍にするには？','倍…？','気合いも２倍！','客数を増やそう。','客数と単価を上げよう。','客数と単価に目標を置こう。','客数１.６倍、単価１.２５倍で売上２倍！'],
  ['誰のための提案？','誰だろう…','全人類です。','お客さんです。',when+'の利用者です。',who+'です。',who+'に、'+plan+'を届けよう！'],
  [plan+'が外れたら？','まさか…','祈ります。','案を変えよう。','撤退ラインを決めよう。','利益が落ちたら中止しよう。','１週間で粗利が落ちたら中止し、原因を調査！'],
  ['まだ話していない人は？','あっ…','私です。','順番に聞こう。','残り時間を分けよう。','一人10秒で懸念を聞こう。','一人10秒で懸念を出して、案を磨こう！'],
  ['提案の成否を、何で測る？','うーん…','空気で！','数字です。','売上を見よう。','費用を引いて利益を見よう。','追加費用を引き、前年同月より利益が増えたか見よう！'],
  ...moreVotes9.map(row=>row.slice(5).map(s=>s.replaceAll('{店}',shop).replaceAll('{客}',who).replaceAll('{課}',issue).replaceAll('{策}',plan)))
 ]
}
function revealQuestion(g,kind){
 const spec=interrogations[kind],who=g.ids[(kind+g.log.length)%g.ids.length];
 const [title,,bg,second,clip,enter]=spec,tint=lightshow.shots[bg];
 const {index,phase,row,call}=prompt16(g,kind);
 const [question,...answers]=[row.scene[0],'えっと…',...row.scene.slice(1)];
 g.question8={kind,who,index,title:stages11[phase]+"　"+call,question,answers,bg,second,tint};
 if(reduce()){mash(g);return}
 screen('question',`<section class="question8 q${kind}" style="--a:${tint.a};--b:${tint.b}">
 <canvas></canvas><div class="split8"></div><div class="arc8"></div>
 <div class="challenger8">${sprite(who)}</div>
 <div class="qBody8"><div class="qTop8">${stages11[phase]}　${call}</div>
 <span>${cast[who][0]} からの質問</span>
 <h1>${spoken8(question)}</h1></div>
 <div class="qBar8">連打で答えを進化させろ！</div></section>`);
 const el=$('.question8'),can=el.querySelector('canvas'),start=performance.now(),quiet=reduce();
 const live=()=>game===g&&screenName==='question'&&el.isConnected;
 mix.stop();mix.duck(.19,1.64);mix.cue('spotlight',.87,0,'effect',.95+kind*.022);
 mix.cue('enter'+(kind%6),.51,.08);mix.cue(kind%2?'vChallenge':'vLead',.85,.04,'speech',1.07);
 mix.cue('winding',.55,1.35);buzz([54,50,26]);
 if(!quiet){
  const open=clip.startsWith('circle')?'circle(152% at 50% 50%)':clip.startsWith('polygon')?'polygon(0 0,100% 0,100% 100%,0 100%)':clip.startsWith('ellipse')?'ellipse(105% 105% at 50% 50%)':'inset(0 0 0 0)';
  el.animate([{clipPath:clip},{clipPath:open}],{duration:320,easing:'cubic-bezier(.1,.68,.1,1)'});
  el.querySelector('.challenger8').animate([{transform:enter},{transform:'scale(1.1)',offset:.77},{transform:'scale(1)'}],{duration:483,easing:'ease-out',fill:'both'});
  fx.finale(kind===9);
 }
 function frame(now){
  if(!live())return;
  const ms=Math.max(0,now-start);
  if(!quiet){lightshow.draw(can,bg,.42+ms*.00073,second);cutStorm(can,ms,kind,tint)}
  if(ms>=2170){mash(g);return}
  requestAnimationFrame(frame)
 }
 if(quiet)lightshow.draw(can,bg,.68,second);
 requestAnimationFrame(frame)
}
async function signalLoss(g,heart){
 if(g!==game)return;
 const kind=Number(heart),spec=interrogations[kind],{omens,call,phase}=prompt16(g,kind);
 const phrases=kind<2?null:omens;
 popup.close();fx.clear();mix.stop();mix.duck(0,3.48);
 screenName='signal';g.paying=true;g.queue=false;
 const alive=()=>g===game&&screenName==='signal';
 // The demo gallery still includes the complete dramatic introductions.
 if(reduce()){
  screen('signal',`<section class="voteIntro16"><div><span>${stages11[phase]}</span><h1>全員投票！</h1>
  <p>4秒間、連打で賛成を集めよう</p>${g.voteCancelled?'<small>次の発言の予約を解除しました</small>':''}</div></section>`);
  mix.cue('tube',.57);buzz(18);
  if(await freshInput16(alive,reduce()?350:700))revealQuestion(g,kind);
  return
 }
 const tv=document.createElement('div');
 tv.className='powerOff';tv.setAttribute('aria-hidden','true');
 tv.innerHTML='<i></i><div class="heartPulse"><svg viewBox="0 0 320 92"><path d="M0 48H94L108 42L119 48H133L143 77L158 5L170 87L184 38L194 48H211Q225 27 239 48H320"/></svg></div>';
 app.append(tv);mix.cue('tube',.98);buzz(18);
 await waitMs(kind===0?1000:633);
 if(!alive())return;
 if(phrases){
  tv.insertAdjacentHTML('beforeend',`<div class="phase16">${stages11[phase]}</div>`);
  const text=document.createElement('div');text.className='omen omen'+kind;tv.append(text);
  const palette=lightshow.shots[spec[2]];
  const entrance=['','','scale(3.5)','translateX(-80%) skew(-25deg)','translateX(70%)','translateY(-140%)','scale(.08)','rotate(-140deg)','translateY(160%)','rotateX(85deg) scale(2)'][kind]??motion9[(kind-10)%7];
  for(let i=0;i<3;i++){
   if(kind>=24){if(!i)newOmen16(tv,kind)}else if(kind>=10)lead9(kind,i,text);
   text.textContent=phrases[i];text.style.color=i===2?palette.a:i?'#fff5c1':'#fff';
   const cue=kind===3?'brake':kind===4?'thump':kind===8?'knock':'lock'+i;
   mix.cue(cue,.86,0,'effect',.81+i*.18,i===0?-.46:i===1?.46:0);buzz(21);
   text.animate([{opacity:0,transform:entrance},{opacity:1,transform:'none',offset:.28},{opacity:1,transform:'none',offset:.86},{opacity:0,transform:'scale(.91)'}],{duration:503,fill:'both'});
   await waitMs(514);if(!alive())return
  }
 }else if(kind===1){
  for(let i=0;i<2;i++){
   mix.cue('thump',1.16,0,'effect',1+.085*i);buzz([50,110,35]);
   tv.querySelector('.heartPulse').animate([{opacity:0,scale:.87},{opacity:1,scale:1.05,offset:.14},{opacity:.45,scale:.96,offset:.28},{opacity:.9,scale:1.12,offset:.39},{opacity:0,scale:1.18}],{duration:660});
   await waitMs(i?773:697);if(!alive())return
  }
 }
 if(!alive())return;
 tv.insertAdjacentHTML('beforeend',`<div class="order16">${call}</div>`);
 mix.cue('crack',.6);buzz(32);
 await waitMs(870);if(alive())revealQuestion(g,kind)
}

// The same burst follows two beats, first the blackout break, then the question.
function cutStorm(canvas,ms,kind,tint){
 const c=canvas.getContext('2d'),w=canvas.width,h=canvas.height,S=Math.min(w,h),D=Math.hypot(w,h);
 c.save();c.setTransform(1,0,0,1,w*.5,h*.365);c.globalCompositeOperation='lighter';
 const t=ms*.001;
 for(let k=0;k<2;k++){
  const u=(t-.39*k)/.75;
  if(u<0||u>1)continue;
  c.globalAlpha=.9*(1-u);
  c.strokeStyle=k?tint.b:'#fff1ac';c.lineWidth=S*.022*(1-u)+1;
  c.beginPath();c.arc(0,0,D*.68*(1-(1-u)**2),0,Math.PI*2);c.stroke()
 }
 for(let i=0;i<92;i++){
  const seed=(i*59%97)/97,z=(seed+t*(.65+seed*.54))%1;
  c.save();
  const dir=i*.0683+kind*.51;
  const angle=kind===4?i%2*Math.PI+seed*.53-.26:kind===1?dir+t*.57:kind===7?dir-t*1.9:dir;
  c.rotate(angle);
  c.globalAlpha=Math.sin(z*Math.PI)*(.34+.3*seed);
  c.fillStyle=i%4===0?'#fff':i%2?tint.a:tint.b;
  const x=S*.31+z*z*D*.49;
  c.beginPath();c.moveTo(x,0);c.lineTo(x+z*S*(.17+seed*.5),1+S*.009*seed);c.lineTo(x+z*S*(.09+seed*.5),-S*.01*seed);c.fill();
  c.restore()
 }
 const intensity=Math.max(0,1-Math.abs(ms-365)/211);
 if(intensity>0){
  c.globalAlpha=.72*intensity;
  const grad=c.createRadialGradient(0,0,0,0,0,D*.56);
  grad.addColorStop(0,'#fff');grad.addColorStop(.32,tint.a);grad.addColorStop(1,'transparent');
  c.fillStyle=grad;c.fillRect(-w*.5,-h*.4,w,h*1.05)
 }
 c.restore()
}

async function voteBank(g,taps,bonus){
 if(g!==game||screenName!=='mash')return;
 if(!g.practice&&taps===mashMax)earn(4);g.tableTaps=taps;g.tableBonus=bonus;
 async function settle17(){
 if(!await freshInput16(()=>g===game&&['mash','voteResult'].includes(screenName),250))return;
 if(g.practice){showFinish(g,taps,bonus);return}
 g.totalTaps+=taps;g.totalBonus+=bonus;g.question8=null;
 if(g.log.length===15){toHR11(g);return}
 g.paying=false;g.busy=false;g.mash=null;g.prepared=true;
 mix.mood(g.boost||g.log.length%15>=11?'rush':'battle');fx.clear();renderBattle(g);
 $('.self-line p').textContent='投票で＋'+bonus+'点！ 議論再開！';
 $('.live').classList.add('cashed');
 }
 if(taps===mashMax){
  const n=g.question8?.index??5,quote=g.question8?.answers[5]??g.rounds[n].scene.at(-1);
  const data=winData17(g,'mash',n,quote,bonus);
  data.note=mashMax+'連打 ＋ 全員賛成 '+mashBonus+'点　評価 '+hr(g.score);
  screen('voteResult','');mix.mood('rush');
  await unanimous17(g,data);
  if(game===g&&screenName==='voteResult')settle17();
  return
 }
 if(reduce()){settle17();return}
 const award='賛成票獲得！',duration=2090;
 screen('voteResult',`<section class="voteResult"><canvas></canvas>
 <div class="vBurst"><div class="vRow">${g.ids.map((id,i)=>`<span style="--i:${i}">${sprite(id)}</span>`).join('')}</div>
 <h1>${award}</h1><div class="voteCaption">${taps}連打</div>
 <div class="huge"><small>+</small><b>0</b><span>点</span></div><div class="currentScore">人事評価　<strong>${hr(g.score-bonus)}</strong></div>
 </div></section>`);
 const root=$('.voteResult'),pic=root.querySelector('canvas'),num=root.querySelector('b'),total=root.querySelector('strong');
 const start=performance.now();let lit=false;
 mix.stop();mix.mood('rush');mix.duck(.26,duration/1000);
 useSiren(10,.81);mix.cue('vBonus',.95,.12);fx.finale(true);
 function frame(now){
 if(g!==game||screenName!=='voteResult')return;
 const q=Math.min(1,Math.max(0,(now-start)/duration));
 if(!reduce())lightshow.draw(pic,11,q*2.8,3);
 const points=reduce()?bonus:Math.min(bonus,Math.floor(q*1.85*bonus));
 num.textContent=points;total.textContent=hr(g.score-bonus+points);
 if(!lit&&q>=.6){lit=true;root.classList.add('banked');fx.strike();mix.cue('winCoins',.63);buzz(38)}
 if(q<1){requestAnimationFrame(frame);return}
 settle17();
 }
 requestAnimationFrame(frame);
}
const roundHue=['#47efff','#ff5177','#ffdc49'];
const tiers8=['地蔵','とりあえず発言','意見あり','論点整理','説得力アップ','神回答'];
const tones8=['#c7c4f5','#58e2ff','#60ffac','#ffe143','#ff7c42','#fff269'];
// Vote mash: 28 taps in 4 seconds reach the top. Each tap is a point and all 28 add 12 more, so a full vote is still worth 40.
const mashMax=28,mashBonus=12;
const mashTier=n=>Math.floor(Math.max(0,n)*5/mashMax);
const mashPoints=n=>n+(n>=mashMax?mashBonus:0);
function mash(g){
 if(game!==g)return;
 popup.close();fx.clear();mix.stop();mix.duck(.19,1.03);mix.mood('rush');
 const phase=g.st,q=g.question8;
 const m=g.mash={st:phase,count:0,deadline:0,ended:false};
 screen('mash',`<section class="beatBox duel8" data-tier="0" style="--key:${tones8[0]};--accent:${q.tint.a}">
 <canvas></canvas><div class="shade"></div><div class="wave8"></div>
 <div class="beatStage">
 <div class="duelTop"><span>${g.lastEX?observer10():sprite(q.who)}</span><div><small>${stageName(phase)}　${q.title}</small><p>${q.question}</p></div></div>
 <h1>連打せよ！</h1>
 <div class="speechMeter"><div class="tierName"><b>Lv.0</b>　<span>地蔵</span></div><strong aria-live="polite">${q.answers[0]}</strong></div>
 <div class="voters">${g.ids.map(id=>`<span>${sprite(id)}</span>`).join('')}</div>
 <div class="clock8"><div class="timeBar"><i></i></div><div class="tapTime"><span>4.00</span> 秒</div></div>
 <div class="orb"><div class="meterCircle"></div><button aria-label="連打する" class="smash">PUSH</button></div>
 <div class="tapPoints"><span>0</span><small> 連打</small>　<b>＋0</b><small> 点</small></div>
 <div class="tapRule">最初のタップで４秒スタート</div>
 <div class="tapMini">連打で回答進化　${mashMax}連打で＋${mashBonus}点</div>
 </div></section>`);
 const zone=$('.beatBox'),clock=$('.tapTime span'),bar=$('.timeBar i'),button=$('.smash'),counter=$('.tapPoints span'),gain=$('.tapPoints b'),hint=$('.tapRule'),ring=$('.meterCircle'),canvas=zone.querySelector('canvas');
 const meter=$('.speechMeter'),reply=meter.querySelector('strong'),rank=meter.querySelector('.tierName span');
 const alive=()=>game===g&&screenName==='mash'&&!m.ended&&zone.isConnected;
 const quiet=reduce(),start=performance.now();let lastPaint=0;
 mix.cue('enter4',.78);mix.cue('vVote',.91,.12,'speech',1.12);
 if(!quiet)lightshow.draw(canvas,q.bg,.8);
 function evolve(step){
  zone.dataset.tier=step;zone.style.setProperty('--key',tones8[step]);
  zone.querySelectorAll('.voters span')[step-1].classList.add('voted');
  reply.innerHTML=spoken8(q.answers[step]);reply.style.fontSize=q.answers[step].length>25?'1em':q.answers[step].length>18?'1.2em':'';
  rank.textContent=tiers8[step];meter.querySelector('b').textContent=step===5?'MAX':'Lv.'+step;
  if(step===5)zone.querySelector('h1').textContent='満場一致！';
  else if(step===4)zone.querySelector('h1').textContent='あと'+(mashMax-m.count)+'連打！';
  mix.cue('answerUp',.8,0,'tap',.78+step*.105);buzz([29,17,31]);
  if(quiet)return;
  meter.getAnimations().forEach(a=>a.cancel());
  const startPose=['scale(1.57)','translateX(68%) skewX(-23deg)','translateY(80%) rotate(12deg)','perspective(600px) rotateX(84deg)','scale(2.3) rotate(-11deg)'][step-1];
  meter.animate([{transform:startPose,opacity:.32},{transform:'scale(.93)',opacity:1,offset:.52},{transform:'scale(1.06)',offset:.76},{transform:'none'}],{duration:step===5?365:235,easing:'ease-out'});
  zone.querySelector('.wave8').animate([{scale:.05,opacity:.94},{scale:1.6,opacity:0}],{duration:548,easing:'ease-out'});
  if(step>=3)fx.finale(false);else fx.strike();
 }
 function end(){
  if(!alive())return;
  m.ended=true;
  const max=m.count===mashMax,bonus=mashPoints(m.count);
  g.score+=bonus;
  if(!g.practice&&mashTier(m.count)>=3){
   save('quotes7',[{stage:stageName(phase)+'・'+m.count+'連打',name:g.lastEX?'人事':cast[q.who][0],pts:bonus,q:q.question,a:q.answers[mashTier(m.count)],move:max?moves17[idx11(g)][q.index][0]:null},...read('quotes7',[])].slice(0,100));
  }
  zone.classList.add('timeUp');
  if(max){
   zone.querySelector('.tapTime').textContent='MAX';
   bar.style.transform='scaleX(1)'
  }else{clock.textContent='0.00';bar.style.transform='scaleX(0)'}
  zone.querySelector('.tapMini').textContent=g.practice?'演出デモ　戦績には反映されません':mashTier(m.count)>=3?'この回答を名発言集に保存しました':mashTier(m.count)+'人が賛成！';
  hint.textContent=max?'全員賛成！ 追加で＋'+mashBonus+'点！':'人事評価 '+hr(g.score)+'　獲得 '+bonus+'点';
  reply.setAttribute('aria-label',reply.textContent+'。'+mashTier(m.count)+'人が賛成、'+bonus+'点。人事評価'+hr(g.score));
  if(!max)zone.querySelector('h1').textContent='投票終了！';
  button.textContent=max?'MAX!!':'終了';button.disabled=true;
  mix.stop();mix.duck(.1,.81);mix.cue('crack',.86);
  if(max){mix.cue('gilded',.79);mix.cue('answerUp',.53,0,'tap',1.3)}
  mix.cue(max?'vMax':'vFinish',.89);if(!quiet)fx.strike();
  setTimeout(()=>{if(game===g&&screenName==='mash'&&zone.isConnected)voteBank(g,m.count,bonus)},max?520:890);
 }
 function tap(){
  if(!alive()||popup.open)return;
  const now=performance.now();
  if(m.deadline&&now>=m.deadline){end();return}
  if(!m.deadline){
   m.deadline=now+4000;zone.classList.add('firing');
   mix.stop('speech');mix.cue('barrage',.86);mix.cue('vMash',.84,0,'speech',1.12);mix.duck(.47,4);
  }
  const n=++m.count;
  const tier=mashTier(n),next=mashTier(n-1)<tier;
  let k=n+1;while(k<mashMax&&mashTier(k)===tier)k++;
  hint.textContent=tier<4?'あと'+(k-n)+'連打で回答進化！':n<mashMax?'あと'+(mashMax-n)+'連打で神回答！':'';
  counter.textContent=n;gain.textContent='＋'+mashPoints(n);
  ring.style.setProperty('--progress',360*n/mashMax+'deg');
  mix.cue('knock',.74,0,'tap',.72+n*30/mashMax*.034,n%2?.27:-.27);buzz(13);
  if(next)evolve(tier);
  if(tier===4)zone.querySelector('h1').textContent='あと'+(mashMax-n)+'連打！';
  if(n===10||n===20){zone.classList.add('gear'+n);useSiren(3,.53)}
  if(!quiet){
   button.getAnimations().forEach(a=>a.cancel());
   button.animate([{scale:'.83',translate:'0 7px'},{scale:'1.06'},{scale:'1'}],{duration:164});
   const chip=document.createElement('i');chip.className='flyingPoint';chip.textContent='+'+(mashPoints(n)-mashPoints(n-1));
   const side=n%2?1:-1;zone.append(chip);
   chip.animate([{opacity:1,transform:'translate(-50%,0)'},{opacity:0,transform:'translate('+side*(55+chance(96))+'px,-155px) scale(1.35)'}],{duration:477,easing:'ease-out'}).onfinish=()=>chip.remove();
  }
  if(n===mashMax)end()
 }
 m.tap=tap;
 zone.addEventListener('pointerdown',e=>{if(e.button===0){e.preventDefault();tap()}});
 button.addEventListener('click',e=>{if(e.detail===0)tap()});
 function loop(now){
  if(!alive())return;
  if(m.deadline){
   const left=Math.max(0,m.deadline-now);
   clock.textContent=(left/1000).toFixed(2);bar.style.transform='scaleX('+Math.min(1,left/4000)+')';
   if(!left){end();return}
  }
  // The backdrop runs from the moment the screen opens, as before the mobile rewrite (phones: ~30fps).
  if(!quiet&&(!lite||now-lastPaint>=33)){
   lastPaint=now;
   const step=mashTier(m.count);
   lightshow.draw(canvas,q.bg,(now-start)*(.00048+step*.00012)+m.count*.026,step>=4?q.second:step>=2?15:-1)
  }
  requestAnimationFrame(loop)
 }
 requestAnimationFrame(loop)
}

function showFinish(g,taps,bonus,force){
 const type=force??(10+chance(5)),def=chapters9[type],shot=lightshow.shots[def[2]];
 const st=g.st,base=g.score-g.base-bonus,earned=base+bonus;
 g.reports.push({taps,bonus,base,earned,type,ex:g.exScore||0});
 // Live games go straight from the last HR question to the offers (user, 2026-12-17).
 if(!g.practice){
  const offers=offerRoll(g);
  // 「1社しか」 is for the early cut only; missing the bar after HR is a plain 選考敗退.
  if(offers.length)offerScreen(g,offers);else if(g.cut)lone9(g);else finish();
  return
 }
 fx.clear();mix.stop();mix.mood('rush');mix.duck(.25,1.35);
 const next=g.exPreview?'練習一覧へ':g.practice?'演出一覧へ':(g.score>=g.target?'内定通知を開く':'総合結果を見る');
 screen('recap',`<section class="recap recap${st}" style="--key:${shot.a};--art:url(${art[leadArt22(g,st)]})">
 <div class="finishArt"></div>
 <canvas></canvas>
 <canvas class="chapter9"></canvas><div class="finishShell"><div class="gag9">${def[1]}</div>
 <div class="finishBody">
 <div class="finishTag">${g.practice?'DEMO ・ ':''}${stageName(st)}　終了</div>
 <h1>${def[0]}</h1>
 <div class="roundScore"><b>0</b> 点</div>
 <div class="breakdown"><span>発言 <b>${base-(g.exScore||0)}</b>　EX ＋${g.exScore||0}</span><span>${taps}連打 <b>＋${bonus}</b></span></div>
 <div class="running">人事評価 <b>${hr(g.base)}</b></div>
 <button class="btn primary onward" data-act="advance" disabled>${next} ▶</button>
 </div></div></section>`);
 const canvas=$('.recap canvas'),start=performance.now(),panelArt=$('.finishArt');
 const subtotal=$('.roundScore b'),total=$('.running b'),btn=$('.onward');
 const alive=()=>game===g&&screenName==='recap';
 mix.cue('chorus'+type%5,.54,0,'effect',.92+st*.07);mix.cue('end'+st,.78);useSiren([10,10,20][st],.71,.05);
 mix.cue(type%2?'vDone':'vBonus',.85,.76);mix.cue('tally'+st,.8,.88);
 fx.finale(true);buzz([20,65,25,65,90]);
 let landed=false,added=false;
 function frame(now){
 if(!alive())return;
 const t=Math.max(0,(now-start)/1000);
 const slots=reduce()?1:Math.min(1,Math.max(0,(t-.36)/.83));
 const q=reduce()?1:Math.min(1,Math.max(0,(t-1.36)/.63));
 const amount=Math.round(base*(1-(1-slots)**2))+Math.round(bonus*q);
 if(slots===1&&!added){
 added=true;$('.finishBody').classList.add('addBonus');
 if(!reduce()){mix.cue('knock',.73,0,'tap',1.34);buzz(25)}
 }
 subtotal.textContent=amount;total.textContent=hr(g.base+amount);
 if(!reduce()){lightshow.draw(canvas,def[2],t*.84,stageFx[st][1]);choreography9($('.chapter9'),def,t,g,true)}
 if(!landed&&q===1&&(reduce()||st!==2||t>=2.38)){
 landed=true;panelArt.classList.add('complete');btn.disabled=false;
 if(g.score>=g.target)total.parentNode.classList.add('over');
 if(!reduce()){fx.strike();mix.cue('winCoins',.7);mix.cue('crack',.68);buzz(50)}
 }
 if(!landed||!reduce()&&t<4.2)requestAnimationFrame(frame);
 }
 requestAnimationFrame(frame);
}
function advance(){
 if(screenName!=='recap'||$('.onward').disabled)return;
 if(!game.practice){const offers=offerRoll(game);if(offers.length)offerScreen(game,offers);else if(game.cut)lone9(game);else finish();return}
 if(game.exPreview){home();exList11();return}
 if(game.endPreview){home();shows9(1);return}
 if(game.votePreview){home();repertoire(true)}else backGallery()
}
function demo(){
 begin('2029',true);
 const g=game;
 g.demoId=setTimeout(()=>{if(g===game&&!popup.open&&!g.log.length&&!g.busy)spin()},1430);
}
function bestScore(difficulty){
 return read(difficulty?'sixHard':'sixEasy',0);
}
function observer10(){
 return `<aside class="observer10"><svg viewBox="0 0 70 60" aria-hidden="true">
 <path fill="#28396d" stroke="#070628" stroke-width="3" d="M6 57V43L26 34H43L55 44V57Z"/><path fill="#fff" d="M20 37H43L31 56Z"/><path fill="#ff615c" d="M27 38H35L33 43L35 49L31 54L27 49L29 43Z"/>
 <g class="head10"><path fill="#ffc99b" stroke="#180f2b" stroke-width="3" d="M12 14H48V30L41 37H21L12 29Z"/><path fill="#202040" stroke="#07062c" stroke-width="2" d="M9 25V9H15V4H24V1H44V6H50V24H45L40 12L27 18H16V25Z"/><path fill="#585f94" d="M12 13L20 6H36L23 10Z"/>
 <path fill="#fff" stroke="#21173a" stroke-width="2.5" d="M15 21H28V29H15ZM33 21H46V29H33ZM28 23H33"/><path class="eyes10" stroke="#191832" stroke-width="4" d="M22 23V28M39 23V28"/><path stroke="#943f40" stroke-width="2" d="M28 33H35"/></g>
 <path fill="#fff8d2" stroke="#261136" stroke-width="2" d="M34 40L60 35L67 54L40 59Z"/><path stroke="#9c7995" d="M40 44L58 40M42 48L60 44M44 52L58 49"/><g class="pen10"><path stroke="#160e30" stroke-width="7" d="M49 49L63 28"/><path stroke="#ffdd43" stroke-width="4" d="M49 49L63 28"/><circle fill="#ffbc86" cx="55" cy="41" r="5"/></g></svg><div><b>人事</b><span>観察中</span></div></aside>`
}
function note10(label,hot=false){
 const el=$('.observer10');if(!el)return;
 el.lastElementChild.lastElementChild.textContent=label;
 el.classList.toggle('hot10',hot)
}
function final10(g,r){
 const bg=$('.finalSky10');
 if(!bg)return;
 const start=performance.now();
 const peak=+r.rating>=120;
 if(r.pass){mix.cue('signed',.54);mix.cue('applause',.58,.66)}
 if(reduce())return;
 function frame(t){
  if(!bg.isConnected||game!==g)return;
  const a=Math.max(0,t-start)/1000;
  lightshow.draw(bg,r.pass?peak?31:32:6,a*.55,r.pass?5:11);
  if(a<5.2)requestAnimationFrame(frame)
 }
 requestAnimationFrame(frame)
}
// Each note belongs to one exact scene and one answer. Never draw from unrelated events.
const notes22={
 "学食の売上向上": [
  [
   "学食の売上の前に、君の発言数をゼロから１へ。",
   "映えたのは献立。売上はどこ？",
   "その二択、値上げ禁止で一つ消えるよ。",
   "値上げ案、開幕３秒で無事撤収。",
   "「客数」を「食べられる人数」に訳せるの、強い。",
   "財布は据え置き、胃袋を増やす作戦ね。"
  ],
  [
   "「いつでも」だと書記が時計を描くよ。",
   "深夜２時の学食、誰が並ぶの？",
   "昼休みね。平日と休日は一緒でいい？",
   "平日の昼。やっと全員の時計が合った。",
   "稼ぎ時が決まった。放課後の案は下校です。",
   "平日の昼に絞って、議論の空きコマが消えた。"
  ],
  [
   "混雑の実況からあと一歩。帰った人は？",
   "その学食、昼休み前に見てない？",
   "並ばず帰る人、売上表には載らないもんね。",
   "行列の後ろの「やめとく」まで見てたか。",
   "列の長さより、列にすら入らない人。鋭い。",
   "満員御礼ムードを一言で冷ましたね。"
  ],
  [
   "気合は予算欄のどこに書こうか。",
   "増員禁止の学食にバイト１０人も呼んだの？",
   "大きな出費は封印。小さな工夫に期待。",
   "禁止事項を並べたらレジが１台残った。",
   "増員派と増設派、一言で着席。",
   "増やせないものを先に消す。書記が速い。"
  ],
  [
   "「いっぱい」の単位、食で合ってる？",
   "ゴールを聞いたらボタンが先に出た。",
   "食数なら昼休みの終わりに答え合わせできる。",
   "人は増やさず食数を増やす。板書１行で済んだ。",
   "施策に飛びつく卓を、食数の話に戻したね。",
   "ボタンの話を保留にできたのが一番の早押し。"
  ],
  [
   "気合で列が消えたら学食も助かる。",
   "３Ｃの前にレジ前の１列を見よう。",
   "客と店、ちゃんと両側を見たね。",
   "客が少ないのか、さばけないのか。いい二択。",
   "集客派と現場派、やっと同じ図に乗った。",
   "その二択なら行列を見に行くだけで進むね。",
   "黙ってた間に客側と店側、両方見てた？"
  ],
  [
   "「混んでるし」の続き、空腹で待ってます。",
   "全校生徒が昼に学食集合する設定？",
   "入店前に帰る人まで数えたの、いいね。",
   "食べたい人はいる。ビラ配り班、解散。",
   "客不足説、行列の最後尾で消えました。",
   "逃した客まで数える人、レジにはいないね。",
   "食べたい人はいる。話せる地蔵もいた。"
  ],
  [
   "厨房を疑う前にレジも見てあげて。",
   "全員に「急いで」は分析じゃなくて号令。",
   "レジね。厨房より遅い根拠も聞きたい。",
   "厨房の疑いを晴らして、レジ１台に絞ったね。",
   "厨房は無罪。レジ１台まで特定、お見事。",
   "その一言で調理場の増員案が消えた。",
   "地蔵が口を開いたら、レジが詰まってた。"
  ],
  [
   "狭さと空席、別々に数えようか。",
   "空席があるのに椅子を撤去するの？",
   "空席があるなら、次は列の先を見たいね。",
   "空席とレジ列。反論に答える証拠が２つ。",
   "椅子から小銭へ。調べる場所が一気に絞れた。",
   "空席確認から会計の秒数まで、目の付け所がいい。",
   "黙って座ってた席からレジまで見えてたか。"
  ],
  [
   "混んでるから混む。きれいに一周したね。",
   "レジ増設禁止、議事録の１行目だよ。",
   "レジのどの動作で秒を稼ごうか。",
   "やっと全員の視線がレジに集まった。",
   "行列は結果。書記がそこに二重線引いてた。",
   "行列の話とレジの話を切り分けたのが勝因。",
   "詰まってた議論までレジと一緒に流したね。"
  ],
  [
   "レジの早打ち特訓、昼休みに間に合う？",
   "お釣りの使い道、客に決めさせて。",
   "人気定食から１ボタン化。何割を救える？",
   "半分超なら、２つのボタンから試す価値あり。",
   "注文の半分をワンタッチ。説明も一発で通った。",
   "人気２種で注文の半分。レジ係が一番うれしい。",
   "地蔵の一声、レジの手数まで減らした。"
  ],
  [
   "対案待ちの列ができてます。",
   "信頼でセルフ会計。集計係が青ざめたよ。",
   "並ぶ時間を注文時間に変えるわけね。",
   "番号で短縮ね。昼の騒音でも聞き取れる？",
   "番号案を出して、比べ方まで置いていったね。",
   "手間と迷いを分けたから番号案の弱点が見えた。",
   "無言の間に整理番号まで取ってたの？"
  ],
  [
   "両方採ったらレジ係の手間も倍では？",
   "レジの審査基準、見た目でしたっけ。",
   "聞き違いを避けるならボタン。筋が通った。",
   "速さだけでなく押す人の負担まで見たね。",
   "昼の騒音まで聞こえる比較。現場にいた？",
   "聞き間違いを消す一手。机上の議論を抜けたね。",
   "静かだった人がミスと負担で決着をつけた。"
  ],
  [
   "謝罪の速さよりレジを戻す速さが欲しい。",
   "１か月も押し間違え続けるのは長いよ。",
   "１週間は決まった。「ダメ」の基準は？",
   "押し間違いで撤退。試す側も安心するね。",
   "導入ボタンと一緒に戻すボタンも用意したね。",
   "１週でミスを確認。レジ係の逃げ道まである。",
   "地蔵、口を開くなり撤退条件まで決めた。"
  ],
  [
   "頑張るのは君？　それともレジ係？",
   "愛で倍増。レジのどこに入力する？",
   "ボタンと食数がつながった。あとは測るだけ。",
   "人気２種を１週。明日から動ける結論だね。",
   "食数とミス。速さだけで合格にしないのがいい。",
   "２種、１キー、１週間。書記が拍手してたよ。",
   "ずっと黙ってたのに、最後の１週の段取りは完璧。"
  ]
 ],
 "カフェの売上向上": [
  [
   "うなずき１回、売上の指定ゼロ。",
   "フォロワーはレジを通りません。",
   "駅ナカね。次は朝か夜かで絞ろう。",
   "平日朝に絞ったら終電の話が消えたね。",
   "客の多さで朝を選んだ。早起きした甲斐がある。",
   "平日朝。書記が「いつ？」を消せました。"
  ],
  [
   "おしゃれだけだと駅ビル全部が候補だね。",
   "全店のシフト、今ここで組むの？",
   "駅ナカ小型店。席を増やすのは厳しそう。",
   "通勤客が見えた途端、長居案が消えた。",
   "急ぐ客まで設定したから、案の良し悪しが見える。",
   "店の広さと客の急ぎ具合、両方押さえたね。"
  ],
  [
   "混んでる列の手元、何を持ってる？",
   "大繁盛の中身、レシートで見ようか。",
   "コーヒーの隣が空いてると気づいたね。",
   "単品客が大半。レシート１行に伸びしろ発見。",
   "行列に喜ばず、１杯しか買わない点を見たね。",
   "人は多い、品数は少ない。そこが朝の盲点か。"
  ],
  [
   "気合で電車の発車は遅らせられないよ。",
   "新商品禁止の朝に新作が焼けました。",
   "増員も新作もなし。あとは会計の秒数ね。",
   "禁止事項４つ。店員さんが一番うなずいてる。",
   "売上を追って電車に乗り遅れさせない。大事。",
   "会計速度を守る一言で、長い接客案が消えた。"
  ],
  [
   "店長と気持ちは一致。条件も合わせて。",
   "割り引いて倍増。何個売る気ですか。",
   "朝に絞れたね。何を守って増やす？",
   "人手も待ち時間も増やさない。難所が見えた。",
   "施策は保留。売上の前に議論が加速したね。",
   "朝の売上と列の速さ。両立の条件が残ったね。"
  ],
  [
   "パンの前に売上を二つに割ってみよう。",
   "式を書く前に駅で配り始めたね。",
   "客数と単価。やっと計算が始まるね。",
   "掛け算１行で卓のメモがそろった。",
   "増やす相手を「客」と「１人分」に分けたね。",
   "二択にしたら、列を見る理由ができた。",
   "地蔵の口から売上の式。書記、起きて。"
  ],
  [
   "両方狙うとレジが先に限界ですよ。",
   "単価か客数かを聞いたら階数が増えた。",
   "客数が頭打ちなら、１人分に絞れるね。",
   "朝のレジを根拠に単価を選んだのがいい。",
   "レジの限界から単価へ。乗り換えが速い。",
   "増やすのは行列の長さじゃなくて１会計分ね。",
   "静かだった人が客単価で卓を一本化した。"
  ],
  [
   "値札、列から見えてたか確認しよう。",
   "通勤客全員の食事制限、どこで聞いた？",
   "奥の棚ね。客の目線で歩いてみよう。",
   "持ち帰りの列から棚を見た人、君だけだよ。",
   "パンの味を疑う前に客の位置に立てたね。",
   "売れないパン、そもそも見つかってなかったか。",
   "地蔵、その席から棚の死角まで見えてたの？"
  ],
  [
   "君の朝食だけで需要を決めないで。",
   "パンの検証中にお米が参戦した。",
   "隣で売れるなら、朝食需要はありそう。",
   "隣の店のセット買い、いい比較材料だね。",
   "隣で売れても価格差は保留。結論を急がないね。",
   "パン需要はあり。値段の検証を残したのもいい。",
   "急にしゃべったと思ったら隣の店まで調べてた。"
  ],
  [
   "「売れない」を２回言っても原因は出ないよ。",
   "見えてない棚で半額にしても気づかれないよ。",
   "まず気づいてもらう。パンも案も同じだね。",
   "死角を消してもう１品。筋が見えた。",
   "味でも値段でもなく視界。パン屋が救われた。",
   "棚の死角に議論の答えが隠れてたね。",
   "地蔵が見つけたのはパン棚の死角でした。"
  ],
  [
   "朝から店員の喉に頼りすぎです。",
   "焼き窯を置いたらレジが置けません。",
   "レジ横なら嫌でもパンと目が合うね。",
   "袋入りとひと言。通勤客の秒数を分かってる。",
   "袋入りにしたのが効いた。朝にトングは重い。",
   "パンを渡す瞬間まで決めた。店員役、合格。",
   "無口だった人が「一言提案」を推す説得力。"
  ],
  [
   "対案の棚まで空っぽでしたか。",
   "強制セット、客の選択肢が売り切れた。",
   "セット割ね。今買ってる人の分も引く？",
   "朝割の対案で、値段の議論もできるね。",
   "安くするか、見えるようにするか。いい対立軸。",
   "割引を出したのに、値引き合戦にしなかったね。",
   "沈黙明けに朝割案。比較の材料が増えた。"
  ],
  [
   "売れた数と手元に残る金額、分けようね。",
   "お得なのはお客さん。店側も呼んできて。",
   "割引の減収分まで見てレジ横に決めたね。",
   "元から買う人の分まで値引く罠、見抜いたね。",
   "レジ横推しは納得。「タダ」は店員にも確認を。",
   "割引の穴は見えた。次は棚を動かす手間だね。",
   "黙って計算してた？　既存客分の値引きは痛いね。"
  ],
  [
   "混むのは毎朝。どのくらいで戻す？",
   "１か月遅刻する通勤客の身にもなって。",
   "１週間試すなら、今の待ち時間も測ろう。",
   "列が遅くなったら戻す。朝の店長が安心した。",
   "撤退の速さまで通勤客仕様だね。",
   "１週間、時計片手に売る。試し方まで明快。",
   "黙ってた人が朝の１秒に一番厳しい。"
  ],
  [
   "頑張る間も発車ベルは鳴ってます。",
   "笑顔で倍増なら棚の死角はどうするの。",
   "レジ横と朝売上がつながった。列も見てね。",
   "１週で検証なら来週の朝に答えが出るね。",
   "売上と待ち時間。店長と通勤客の両方を救った。",
   "パンの移動先も、１週後に測るものも明快。",
   "地蔵、最後にレジ横１週間の実験を置いていった。"
  ]
 ],
 "フィットネスジムの売上向上": [
  [
   "時計を見ても会員数は増えません。",
   "筋肉の量に会費はかかりません。",
   "会員増ね。入る人と辞める人、どっちを見る？",
   "会費を固定して、人数に狙いを定めたね。",
   "継続に目を付けた。会費は毎月入るからね。",
   "鍛えるのは継続率。初手でそこまで絞れたか。"
  ],
  [
   "大きいって、何台くらい置けそう？",
   "温泉の維持費で会費が溶けます。",
   "住宅街の中型店。常連の顔が見えてきた。",
   "規模も立地も決めた。筋のいい前提だね。",
   "１店舗に絞って全国展開の暴走を止めたね。",
   "同じジムを全員が想像できた。まず１セット。"
  ],
  [
   "増えた人だけ数えると退会者が泣くよ。",
   "辞めた会員が分裂して戻った？",
   "すぐ辞める。その「すぐ」を月で言える？",
   "３か月で半分。新規集めだけだと息切れするね。",
   "３か月で半数。退会の速さが数字で刺さった。",
   "筋肉が付くより先に会員が減る。そこ見たか。"
  ],
  [
   "残業禁止。気合の使い道を変えよう。",
   "無料で増設。最初に痩せるのは売上です。",
   "３つ封印。スタッフの残業も守ってね。",
   "残業まで封じた。スタッフの拍手が聞こえる。",
   "人も時間も増やさない。工夫する場所が見えた。",
   "今いる人で回す一言、現場に効くね。"
  ],
  [
   "仲良し度、月会費にどう効く？",
   "予約の話が準備運動を飛ばしてきた。",
   "会員数から売上へ。次は人手の条件ね。",
   "増やすのは会員だけ。１行で伝わった。",
   "会員増が先、手段は後。議論の順番を守ったね。",
   "増員なしのひと言で、無理な案が引っ込んだ。"
  ],
  [
   "何を聞くか決めてから配ろうか。",
   "看板より先に会員名簿を見たい。",
   "入会と退会、両方見てやっと増減だね。",
   "入る人と辞める人。書記が矢印２本で済んだ。",
   "新規組と退会防止組、これで同じ話ができる。",
   "入口と出口を分けた。売上の筋が見えたね。",
   "地蔵の一声で入会と退会が分かれた。"
  ],
  [
   "性格診断より来館記録を見よう。",
   "「飽きる」って退会届に書いてあった？",
   "初月の来館数。退会前に気づけそうだね。",
   "初月の不在を拾った。休み始めが見えるね。",
   "初月２回。そこまで言えば次の案が出せる。",
   "続く人の行動から逆算したのがひと味違う。",
   "来ない会員に、話さない君が気づいたか。"
  ],
  [
   "忙しさだけなら初月に限らないよね。",
   "根性を入会条件にしたら会員減るよ。",
   "使い方でつまずく。初心者の目線に戻れたね。",
   "マシンの前で固まる新人、目に浮かんだ。",
   "重かったのはダンベルより最初の一歩か。",
   "器具の怖さまで言えたら、案内役の出番だね。",
   "地蔵、マシンの前で固まる気持ちは分かるらしい。"
  ],
  [
   "嫌なのは分かる。実際、何分待つ？",
   "営業時間を伸ばす前に夕方を見に行こう。",
   "待ちが少ないなら混雑説は弱いね。",
   "夕方の待ち時間で混雑説を下ろせたね。",
   "混雑は無罪。不安の方を調べに行ける。",
   "待ち時間で反論を返す。力技に頼らなかったね。",
   "無言で待ってた人が待ち時間の短さを証明した。"
  ],
  [
   "退会の前に、何が起きてた？",
   "退会ボタンを隠すと苦情が表に出るよ。",
   "退会より前の初月を狙う。いい戻り方。",
   "不安を消して２回来館。行動で測れるね。",
   "辞める直前より入った直後。いい時間の戻し方。",
   "退会届を書く前に不安を拾う。現場が動けるね。",
   "地蔵の一言で初月２回の目標が立った。"
  ],
  [
   "入口から器具まで、もう少し付き添って。",
   "通うほど店の財布が軽くなる仕組み？",
   "２回目まで決めた。次は誰が案内する？",
   "１５分を２回。スタッフの予定表に書けるね。",
   "空き枠を使う一言で、増員案を回避した。",
   "入会の勢いで２回分。未来の自分をよく知ってる。",
   "黙って空き時間を計算してた？　１５分なら回るね。"
  ],
  [
   "２案目で既に息が上がってるよ。",
   "毎朝の電話、退会理由になりそう。",
   "来ない人に絞ったね。開いてくれるかな？",
   "未利用者に週２回。迷惑箱も確認しよう。",
   "来る前に約束か、来ない後に連絡か。いい比較。",
   "メールと予約、効くタイミングの違いを拾えた。",
   "地蔵から週２通。急にまめだね。"
  ],
  [
   "楽なのは送る方？　受け取る方？",
   "優しい文章で器具の怖さまで消える？",
   "予約でも欠席はある。「確実」は少し強いね。",
   "届くか、不安が消えるか。予約を選ぶ理由がある。",
   "予約はその場で次の一歩が決まる。強い一言。",
   "メールを開く前に予約が取れる。比較が鮮やか。",
   "黙ってた人が到達率まで比べてくれた。"
  ],
  [
   "「大変」を残業何分で測ろうか。",
   "半年後だとスタッフも退会しそう。",
   "１か月なら試せそう。撤退ラインも決めよう。",
   "残業を止める条件にしたの、現場思いだね。",
   "鍛えるのは会員。スタッフの耐久力は守ったね。",
   "１か月で残業チェック。無理な継続を防げる。",
   "静かに見てたの、スタッフの勤怠だった？"
  ],
  [
   "健康第一。売上は何番目だろう。",
   "筋肉は残っても会員は辞めるよ。",
   "入会時に予約して退会を減らす。話が通った。",
   "１か月で検証。来館回数も一緒に追いたいね。",
   "不安から予約、退会、売上まで一息でつないだ。",
   "次の予約が売上につながる理由まで言えたね。",
   "地蔵、最後の一言で１か月の予定を決めた。"
  ]
 ],
 "介護士不足の解消": [
  [
   "介護士の前にこの卓の発言者を１人増やそう。",
   "感謝は大事。シフト表は埋まった？",
   "働く人数ね。辞める人も引いて数えよう。",
   "現場に残る人数。採用担当には耳が痛いね。",
   "応募の山より来月のシフト。そこを見たか。",
   "応募数で喜びかけた卓を現場に戻したね。"
  ],
  [
   "全国だとこの卓の持ち時間が足りない。",
   "就任まで待つと議論が終わります。",
   "市と施設なら顔の見える話ができるね。",
   "法改正を外した。市と施設の出番だね。",
   "総理が退席して市と施設で話が進んだね。",
   "市と施設の権限で絞れた。議論が地に足ついた。"
  ],
  [
   "人手不足はお題で聞いたよ。出入りは？",
   "採用と離職、両方ゼロで合ってる？",
   "採っても辞める。増えない理由が見えた。",
   "採用の拍手と退職の見送りが同じ数か。",
   "採用実績の裏まで見た。人数が増えないわけだ。",
   "入った人数だけ見てたら見落とすところだね。"
  ],
  [
   "気合を予算に計上する欄、ないんだ。",
   "賃上げと補助金、禁止札を２枚抜いた。",
   "大きな予算と賃上げを外して、現場の工夫が残った。",
   "使えないお金を先に消した。議論が堅実。",
   "今ある端末に目を付けたのがいいね。",
   "予算ゼロで終わらず手元の道具を挙げたね。"
  ],
  [
   "集めた後も残ってくれるかが問題だね。",
   "ペアにしても人数は同じですよ。",
   "予算はそのまま、働く人は増やす。明快。",
   "現場の人数で測るなら、採用だけでは喜べないね。",
   "予算と現場人数。書記が一発で囲めたよ。",
   "人を残す話を始められるゴールだね。"
  ],
  [
   "分ける前にポスターが刷り上がった。",
   "１００台の見積書、市長に見せられる？",
   "採用と離職。まずは両方の数を見られるね。",
   "入る人と出る人。差し引きで考えられたね。",
   "採用か離職か。打ち手の前に道が分かれた。",
   "採用一色の卓に離職の話を持ち込めたね。",
   "ずっと聞いてた人が採用と離職を仕分けた。"
  ],
  [
   "勤続年数の表、新人の列も見よう。",
   "向き不向きを決める前に辞めた人の声を。",
   "１年未満。支える時期が絞れたね。",
   "新人に集中してるなら、初日からが勝負だね。",
   "１年で半数。採用を倍にする前に見る数字だ。",
   "新人が辞める速さを数字で示した。重いね。",
   "静かに数えてたの、辞めた新人の割合だった？"
  ],
  [
   "「きつい」の中身まで聞いてみよう。",
   "根性で紙の記録は減らないよ。",
   "孤立と記録残業。違う悩みを二つ拾えた。",
   "孤立が先、紙の残業が次。優先順まで明快。",
   "孤立と残業。どちらも現場で動かせる原因だね。",
   "新人の悩みを「忙しい」の一語で済ませなかった。",
   "ずっと一人で聞いてた君が孤立に気づいたか。"
  ],
  [
   "給与以外の回答も開いてみよう。",
   "陳情の前に市と施設でできることを。",
   "３位なら、上の２つも気になるね。",
   "大事でも動かせない。そこを分けたのがいい。",
   "給与の話を切り上げて上位２つに戻れたね。",
   "権限の確認が効いた。賃上げ待ちにならずに済む。",
   "黙って順位を見てたね。１位と２位に戻そう。"
  ],
  [
   "人手不足の原因を探す時間ですよ。",
   "採用ページを直せば新人は残るかな？",
   "定着に絞った。次は新人が辞める理由だね。",
   "孤立と残業。新人が辞める理由に届いたね。",
   "人手不足のひと言を、孤立と残業にほどいたね。",
   "職員数の話を、新人が明日困る話に戻せた。",
   "地蔵、孤立と残業の２つを抱えて戻ってきた。"
  ],
  [
   "その優しさ、担当者を決めたら案になりそう。",
   "その１万円、どの予算から出そうか。",
   "相談相手と記録の手間。二つとも拾えた。",
   "先輩は固定、端末は再利用。具体的でいい。",
   "孤立には先輩、紙には音声。答え合わせがきれい。",
   "相談相手も入力方法も明日から変えられるね。",
   "無言だった人の切り札が音声入力とはね。"
  ],
  [
   "採用側の案も一つ席に呼びたいね。",
   "市長の再生数と応募数は別ですよ。",
   "動画で何を見せたら応募したくなる？",
   "応募を増やす動画。採用後の定着も比べよう。",
   "動画の再生数に逃げず定着率まで見たね。",
   "採用と定着、両方で動画を評価するのは公平。",
   "しゃべり出したら採用動画の企画まであった。"
  ],
  [
   "派手さで選ぶと現場が置いていかれるよ。",
   "映った新人、来年も出演できるかな。",
   "辞める速さを見て定着。順序がいいね。",
   "採っても残らないなら先に職場を直す。納得。",
   "半数が辞める。定着を先にする理由はそれで十分。",
   "採用動画の前に、来年も働ける現場を選んだね。",
   "沈黙を破った人が新人を残す方に決めた。"
  ],
  [
   "先輩が大変って言う前に何を測る？",
   "全施設で１年。それ、本番では？",
   "３か月で測るなら先輩の残業も忘れずに。",
   "先輩の残業に線を引いた。優しさが具体的だ。",
   "新人を守って先輩が辞める展開を防いだね。",
   "３か月の試行に先輩の勤怠も入れたのがいい。",
   "地蔵、先輩の残業まで黙って心配してたか。"
  ],
  [
   "仲良くなる仕組みまで聞かせて。",
   "温かい心で記録の残業は何分減る？",
   "ペアと音声。孤立と残業にひとつずつ効くね。",
   "３か月後、残った人数で答え合わせできるね。",
   "一人にしない。紙に追われない。伝わる結論だ。",
   "先輩と端末に一役ずつ。新人の夜が短くなるね。",
   "最後にしゃべった人が３か月分まとめてくれた。"
  ]
 ],
 "地方都市の活性化": [
  [
   "「活性化」の４文字で卓まで止まった。",
   "笑顔もキャラも、売上の単位は円だよ。",
   "売上にしたね。どこの、いつの売上？",
   "駅前、週末、消費額。曖昧な所が全部埋まった。",
   "「活性化」がレジで測れる言葉になったね。",
   "週末の消費額。ふわっとしたお題が一気に締まった。"
  ],
  [
   "市のお題が村まで引っ越したよ。",
   "免税店に着くまで長靴が要りそう。",
   "人口と駅前。人の流れを考えられそうだね。",
   "新幹線の駅が見えた。誰が降りるか気になるね。",
   "１０万人の市の駅前。地図が一枚で済むね。",
   "市全体の話を駅前まで絞ったのが効いた。"
  ],
  [
   "観光客かどうか、駅前で聞いてみよう。",
   "何の列？　そこまで教えてほしい。",
   "地元の人が多いなら普段の買い物も狙えるね。",
   "駅前で地元客を見た。観光一色にならずに済む。",
   "駅前にいる人を数えたら観光案が静かになった。",
   "新幹線に目を奪われず地元の人を見たね。"
  ],
  [
   "市と商店街、まだ席にいますよ。",
   "予算の縛りを観覧車で飛び越えたね。",
   "市と商店街で今できることに絞れたね。",
   "箱物を封印。議事録からタワーが消えました。",
   "建てずに動かす。今ある店に出番が来たね。",
   "予算据え置きの確認で、駅前再開発が止まった。"
  ],
  [
   "街の元気、体温計では測れません。",
   "その１０億、着ぐるみ何着分ですか。",
   "駅前の週末。集計する場所と日が決まった。",
   "予算そのまま、週末に買ってもらう。明快。",
   "施策の先走りを止めて週末消費に戻したね。",
   "「何を増やすか」で駅前の全員がそろった。"
  ],
  [
   "気合と一緒に誰を呼ぶんだろう。",
   "海外に発信する前に駅前の人も見て。",
   "観光と地元。駅を使う理由から違うね。",
   "新しく呼ぶか、今いる人に売るか。いい分け方。",
   "集客と購買を分けた。商店街の会議に呼びたい。",
   "地元客がちゃんと候補に残る二択だね。",
   "無言で駅前を観察してた？　いい客層の分け方。"
  ],
  [
   "その観光客、今どれくらい駅にいる？",
   "１万人、駅を出た後どこに行く設定？",
   "多い方を狙う。地元の何時ごろかな？",
   "今いる人なら呼ぶ費用がかからないね。",
   "帰り道にもう１品。買う瞬間まで見えた。",
   "観光バスを待たずに帰宅客を狙ったのがいい。",
   "地蔵が目を付けたのは毎日目の前を通る人か。"
  ],
  [
   "店に入る前から品質で負けてるの？",
   "地元全員の財布、いつ調べたの。",
   "早じまいと入りづらさ。店の前で分かるね。",
   "１７時と見えない店内。二つの壁が見えた。",
   "閉まってる、開いてても怖い。店主に伝わるね。",
   "時間と見た目、別々の入りづらさを拾えた。",
   "黙ってた分、閉店時刻も店構えも見てたのね。"
  ],
  [
   "車社会でも空き台数は調べよう。",
   "停めた後、買う店がなくなります。",
   "空いてるなら駐車場を広げる理由は薄いね。",
   "空きありのひと言で、工事案が消えた。",
   "車は入れる。人が店に入れない。切り分けたね。",
   "駐車場の空きを根拠に店先へ話を戻せた。",
   "静かなひと言で駐車場の拡張工事が止まった。"
  ],
  [
   "駅前を歩いてる人、見えてる？",
   "配った１万円、隣町で使われたら？",
   "買ってもらう話になった。あと一歩で原因だね。",
   "素通りから１品へ。変えたい行動が具体的。",
   "店内が見えないから素通り。案の入口が見えた。",
   "通る人はいる。足が止まらない理由を拾ったね。",
   "素通りされてた地元客を地蔵が拾った。"
  ],
  [
   "呼び込みの声で帰り道を変えられそう。",
   "上から店は見えるけど予算はどこ？",
   "１９時まで外に出す。帰り道に届きそう。",
   "駅出口と１９時。場所も時間も客に合わせたね。",
   "１７時閉店と見えない店内、両方に効く案だ。",
   "帰り道に店を出した。客を動かすより早いね。",
   "静かだった地蔵が１９時まで店を開けた。"
  ],
  [
   "軒先にもう一案並べたいところだね。",
   "条例にする前に買いたくなる店を考えよう。",
   "ゆるキャラなら誰を駅に呼びたい？",
   "動画で観光客。再生から来訪までが遠いね。",
   "観光ＰＲを出して、狙う相手の違いを示せた。",
   "地元か観光か。対案のおかげで争点が戻った。",
   "黙ってた間にゆるキャラ動画まで企画してた？"
  ],
  [
   "好きなキャラの話に切り替わった？",
   "再生回数を商店街で使えたらいいね。",
   "地元が堅い理由まで言えば店主も安心だね。",
   "今の予算で呼べるか。そこが勝負だったね。",
   "駅を通る人はもう来てる。集客費の差が効いた。",
   "予算と人通りで決めた。好みで終わらずに済んだ。",
   "地蔵、広告費の話が出た途端に現実派。"
  ],
  [
   "開店前から閉店の判断が速い。",
   "高齢店主の体力測定になってるよ。",
   "５店で月１なら、店主に相談できる規模だね。",
   "小さく始めて負担で止める。店主の味方だ。",
   "参加は有志。駅前全店を巻き込まないのがいい。",
   "月１回を３か月。カレンダーに丸が３つ付いた。",
   "無言で組んだ日程、店主の休みまで守ってる。"
  ],
  [
   "街への愛、どの店で使おうか。",
   "笑顔は無料。消費額を増やす手は？",
   "軒先で何を買うか想像できる結論だね。",
   "３か月あれば普段の週末とも比べられるね。",
   "「帰り道にもう１品」の一言で店主にも届く。",
   "活性化の話を買い物１回に落とせたね。",
   "地蔵の締めで３か月の出店予定まで決まった。"
  ]
 ],
 "若者の選挙投票率向上": [
  [
   "残り時間は見えたね。上げたい数字は？",
   "いいね欄と投票箱は別集計です。",
   "若者って何歳まで？　書記が待ってるよ。",
   "２０代の実際の投票率。分母も決まったね。",
   "関心と投票を分けた。アンケートで終わらずに済む。",
   "「行きたい」と「行った」の差を最初に押さえたね。"
  ],
  [
   "日本全体だと市の出番が遠いね。",
   "国会を開く前に市の権限を確認しよう。",
   "市の２０代に絞った。動くのは誰かな？",
   "市選管、市議選、２０代。迷子が出ない前提だ。",
   "市選管で動かせる範囲。法改正の議論を止めたね。",
   "権限と対象が一息で決まった。巻けてるね。"
  ],
  [
   "低いの何割？　桁だけでもお願い。",
   "９割ならこの卓、お祝いの会ですよ。",
   "棄権が多数。数字を足すともっと伝わる。",
   "投票３割、棄権７割。円グラフが描けたね。",
   "７割が休み。そう聞くと規模が分かるね。",
   "投票した人より、しなかった７割を見たか。"
  ],
  [
   "そのスマホ案、市の判断だけでできる？",
   "金券禁止の前提、レシートに書いておこうか。",
   "法改正も金券も封印。残る手を考えよう。",
   "禁止事項を並べてネット投票の脱線を止めたね。",
   "使える人員の話まで進めたのが一歩先だね。",
   "法改正待ちから職員の配置の話に戻せたね。"
  ],
  [
   "君の決意は届いた。他の２０代は？",
   "９割の根拠、駅のどこかに落ちてない？",
   "法律の枠は守れた。あとは予算だね。",
   "今の法律と予算。市の人に渡せる目標だ。",
   "２０代の投票率。条件ごと１行で収まったね。",
   "「今の予算で」を残して夢の公約大会を防いだ。"
  ],
  [
   "全員やる気なしで片づけると調査が泣くよ。",
   "分ける前に出演者が決まりました。",
   "無関心と面倒。声のかけ方が変わるね。",
   "行かない理由を分けた。全員に同じポスターは卒業。",
   "行く気があっても迷う人。そこを拾えたのは大きい。",
   "「行かない」に二つの理由。議論が動き始めた。",
   "地蔵が口を開いて、迷ってる人の声を拾った。"
  ],
  [
   "説得にかかる時間も比べてみよう。",
   "授業を必修にする権限、市選管にあった？",
   "人数が多い層から。次は面倒の中身だね。",
   "棄権者の中の多数派。分母を見失ってないね。",
   "７割の手間に絞った。動かせる人数が見えたね。",
   "意識を変える前に面倒を減らす。順番がいい。",
   "沈黙明けに棄権の内訳まで出てきた。"
  ],
  [
   "日曜だけなら期日前で解けるかな？",
   "看板のデザイン審査が始まっちゃった。",
   "場所と選び方。地図だけじゃ足りないね。",
   "距離、持ち物、公約。迷う場面が見えた。",
   "行くまでと、選ぶまで。二つの壁が見えたね。",
   "会場を近くするだけでは残る迷いを拾えた。",
   "地蔵、持ち物の誤解まで聞き逃してなかった。"
  ],
  [
   "「かも」で全員まとめる前に内訳を。",
   "罰金の話で市選管が席を立ったよ。",
   "少数派ね。割合を添えたら反論に強いよ。",
   "３対７で返した。思い込みの出番がなかった。",
   "行く気はある７割。反論に数字で答えたね。",
   "無関心の一言で７割を消させなかった。",
   "静かな３対７。声の大きさで決めずに済んだね。"
  ],
  [
   "投票率が低い理由を探してるところです。",
   "市選管だけでネット投票は決められないよ。",
   "動く気のある人を狙った。何が壁かな？",
   "距離と迷い。施策が二つ必要な理由が見えた。",
   "場所と判断、両方を楽にする。いい課題設定。",
   "近くても迷ったら行かない。そこまで見たね。",
   "地蔵が口を開いたら、課題が二つに絞れた。"
  ],
  [
   "チラシを配ると会場は何分近くなる？",
   "投票所で選曲に迷う人まで増えそう。",
   "駅と大学で投票、表で比較。役割が明快。",
   "場所も持ち物も比較時間も。迷う隙を減らしたね。",
   "会場で距離、比較表で迷い。一つずつ解いたね。",
   "駅と大学に置くものが投票箱だけじゃないのがいい。",
   "地蔵から３０秒の比較表。要約力を隠してたね。"
  ],
  [
   "対案まで棄権しないで。",
   "ライブの列と投票の列、どう分ける？",
   "動画を見た後の一歩も聞きたいね。",
   "関心を上げる案だね。手間はどう残る？",
   "意識か手間か。動画を出した意味が伝わった。",
   "動画と会場の差を一言で比べられたね。",
   "沈黙を破って動画案。発信する側に回ったね。"
  ],
  [
   "動画の再生数は開票できません。",
   "推しを見る話に変わってますよ。",
   "面倒を減らすなら生活圏に置く。納得。",
   "意識より動かしやすい距離を選べたね。",
   "「動画で距離は縮まらない」で比較が終わった。",
   "再生数に流されず通り道を選んだね。",
   "静かだった人が駅案に決着をつけた。"
  ],
  [
   "応援に来た人の元の仕事も見ようね。",
   "当日まで祈ると期日前の検証ができないよ。",
   "初週に来場数と職員の負担。両方見たね。",
   "２０代の実数を取るなら年代違いの盛況に強い。",
   "初週の人数が伸びなければ配置変更。次の手がある。",
   "会場別の大行列より２０代の総数を見たね。",
   "発言を控えてた人が現場の負担まで数えてた。"
  ],
  [
   "未来の前に次の選挙の話をしよう。",
   "愛と投稿で投票所までの距離は縮まる？",
   "駅と大学なら通り道で寄れるね。",
   "初週に検証するなら会期中に手を打てるね。",
   "駅と大学。迷わず寄れる一言で締めたね。",
   "期日前を生活圏へ。発表もそのまま任せられる。",
   "地蔵、最後に投票初週の動きまで決めた。"
  ]
 ]
};
const review22=new Map();
cases11.forEach(({title,rows})=>rows.forEach(({scene},i)=>{
 const [quiet,gag,basic,good,great,alt,wake]=notes22[title][i];
 review22.set(scene,{grades:[[quiet],[gag],[basic],[good],[great,alt]],wake});
}));
const general22=[
 ['沈黙も戦略…ですが、次は一言を。','まずは一回、手を挙げてみましょう。','聞く力はありそう。次は話す番です。','緊張が伝わってきました。次こそ！'],
 ['発想はユニーク。あとは根拠を一つ。','場を和ませる力はありますね。','結論から話すと、もっと伝わります。','次は論点を意識してみましょう。'],
 ['要所でしっかり存在感がありました。','チームを前に進める発言でした。','周りの意見をよく聞けていました。','安定感のある議論でした。'],
 ['一緒に働きたいと思わせる発言でした。','議論の流れを変えられる人ですね。','場をまとめる力が光っていました。','面接でまた会いたいです。']
];
function feedback22(g,index){
 const {scene,id}=g.rounds[index],hit=g.log[index];
 // General one-liners only: people seeing the post on X don't know this GD's topic (user, 2026-12-18).
 const choices=general22[hit.awaken||hit.tier>=3?3:hit.tier];
 const prev=read('recent22',[]);
 const comment=choices.find(t=>!prev.includes(t))??choices.at(0);
 if(!g.demo)save('recent22',[comment,...prev.filter(t=>!choices.includes(t))].slice(0,12));
 return {question:scene[0],quote:scene[hit.tier+1],name:cast[id][0],comment};
}
function highlight22(g,title){
 // Keep special titles tied to their defining turn. Otherwise show a strong play.
 const {log}=g;
 if(title==='覚醒した地蔵')return log.findIndex(h=>h.awaken);
 if(title==='ラスト１分の英雄')return log.length-1;
 const tier=title==='珍回答の申し子'?1:title==='国宝級の地蔵'?0:Math.max(...log.map(h=>h.tier));
 const best=Math.max(...log.filter(h=>h.tier===tier).map(h=>h.points));
 const turns=log.map((h,i)=>i).filter(i=>log[i].tier===tier&&log[i].points===best);
 return turns[chance(turns.length)];
}
// 「上位〇〇％」 (user, 2026-12-18), read off the 人事評価. Everyone who gets 6社内定 lands in the top 30%
// (user: offers should read like a top result); above that it climbs to 0.001% at 140.0.
const topKnots27=[[0,99],[50,95],[60,88],[70,70],[80,30],[85,18],[90,10],[95,5],[100,2.5],[105,1.2],[110,.6],[115,.25],[120,.1],[125,.03],[130,.01],[135,.003],[140,.001]];
function topPct27(r){
 const k=topKnots27,x=Math.max(0,+r.rating||0);
 let p=.001;
 if(x<k.at(-1)[0]){const j=k.findIndex(([v])=>v>x),[x0,p0]=k[j-1],[x1,p1]=k[j];p=Math.exp(Math.log(p0)+(Math.log(p1)-Math.log(p0))*(x-x0)/(x1-x0))}
 return Math.max(.001,r.pass?Math.min(30,p):Math.max(35,p));
}
function top27(r){
 const p=Math.min(99,topPct27(r));
 return '上位'+(p>=10?Math.round(p):p>=1?+p.toFixed(1):p>=.1?+p.toFixed(2):+p.toFixed(3))+'%';
}
// X share text. The whole post stays well under X's 280 limit, so nothing up to 「突破できますか？？」 is ever
// folded away (user, 2026-12-18): drop IQ/EQ, then 称号, then 人事のひとこと, then blank lines, until it fits.
function caption10(r,url){
 const firm=firmName9(r.firm);
 const intro=r.pass?'GDバトルロワイヤルで'+firm+'に内定しました！':r.firm!=null?'GDバトルロワイヤルで'+firm+'の1社しか受からなかった…！':'GDバトルロワイヤルで選考敗退…！';
 const end='\n#GDバトルロワイヤル #グループディスカッション'+(url||'\n卓コード '+r.code);
 const rating='人事評価 '+r.rating+'／'+r.rank+'【'+top27(r)+'】';
 const ask='あなたはこのメンツのGD、突破できますか？？';
 const weight=t=>Array.from(t).reduce((n,c)=>n+(c.codePointAt(0)<4352?1:2),0);
 const fits=t=>weight(url?t.slice(0,-url.length):t)+(url?24:0)<=260;
 const iq='IQ '+r.iq+'　EQ '+r.eq,said='人事からのひとこと：'+r.comment,title='称号「'+r.title+'」';
 for(const [lines,gap] of [[[rating,iq,said,title],'\n\n'],[[rating,said,title],'\n\n'],[[rating,said],'\n\n'],[[rating],'\n\n'],[[rating],'\n']]){
  const t=intro+gap+lines.join('\n')+gap+ask+end;
  if(fits(t))return t
 }
 return intro+'\n'+rating+'\n'+ask+end
}
// 「Xで結果をシェア」 goes straight to X's post screen (user, 2026-12-18). The link in the text is the game's
// page, whose og:image thumbnail X shows as a card.
function tweet19(){
 const url='https://twitter.com/intent/tweet?text='+encodeURIComponent(post9());
 const w=window.open(url,'_blank');
 if(w)w.opener=null;else location.href=url;
}
function share19(){
 const g=game;
 modal('Xでシェア',`<div class="sharebox"><img id="photo19" alt="GDの結果画像" style="width:100%;max-height:34svh;object-fit:contain"><textarea id="copytext" readonly rows="7"></textarea><button class="btn primary" data-act="native19" hidden>画像と文章を共有 → Xを選択</button><p class="fine" id="info19">結果画像を準備中…</p><div class="sharing"><button class="btn" data-act="image">画像を保存</button><button class="btn x" data-act="tweet19">Xで投稿</button></div><button class="textlink" data-act="copy">投稿文をコピー</button></div>`);
 $('#copytext').value=shareText();
 const photo=$('#photo19'),info=$('#info19'),btn=$('[data-act=native19]');
 resultImage(true).then(file=>{
 if(!photo.isConnected||game!==g)return;
 g.photo=file;const src=URL.createObjectURL(file);photo.src=src;popup.addEventListener('close',()=>URL.revokeObjectURL(src),{once:true});
 info.textContent='ブラウザ版Xでは、画像を保存してから投稿画面で添付してください。';
 if(navigator.share&&navigator.canShare?.({files:[file]}))btn.hidden=false;
 }).catch(()=>info.textContent='画像を準備できませんでした。文章のみで投稿できます。')
}
async function native19(){
 try{await navigator.share({text:shareText(),files:[game.photo]})}
 catch(e){if(e.name!=='AbortError')toast('画像を保存してXで添付してください')}
}
function header(){
 $('#best').innerHTML=icon('cup')+'<span class="best9">最高評価<b>'+bestHR(game?bestScore(game.difficulty):Math.max(bestScore(0),bestScore(1)))+'</b></span>';
 $('#sound').innerHTML=icon(sound?'audio':'mute')+'<span>'+(sound?'ON':'OFF')+'</span>';
 $('#sound').setAttribute('aria-label',sound?'音を消す':'音を出す');
 $('#sound').setAttribute('aria-pressed',sound);
 $('header .observer10')?.remove();
 if(screenName==='battle')$('header .right').insertAdjacentHTML('beforebegin',observer10());
 $('[data-act="home"]').hidden=screenName==='home';
 $('[data-act="home"]').innerHTML=icon('home');
}
let screenName,game,toastTimer;
function screen(name,html){
 screenName=name;mix.ticking(false);
 document.body.dataset.screen=name;
 document.body.classList.toggle('play',name!=='home');
 header();
 app.innerHTML=html;app.focus({preventScroll:true});window.scrollTo(0,0);
}
function toast(text){
 $('#toast').textContent=text;$('#toast').className='on';clearTimeout(toastTimer);
 toastTimer=setTimeout(()=>$('#toast').className='',2400);
}
const journalNav='<div class="journalNav"><button data-act="book9">内定図鑑</button><button data-act="quotes">名発言集</button><button data-act="medals">実績</button><button data-act="boards">ランキング</button></div>';
function quotes(){
 const list=read('quotes7',[]);
 modal('名発言集',journalNav+(list.length?list.map(x=>`<article class="entry"><small>${x.stage}　${x.name}　＋${x.pts}点</small><p>${x.q}</p>${x.move&&moves17.some(t=>t.some(m=>m[0]===x.move))?`<span class="move17">満場一致　必殺・${x.move}</span>`:''}<b>${x.a}</b></article>`).join(''):'<p>好回答が出ると、質問とセットで最新100件がここに残ります。</p>'))
}
const goals7=[['第一声','初めて好回答を出す'],['議論の主役','好回答３連続'],['全員納得','全リール７'],['発言王','１回で60点以上'],['満票獲得','投票で28連打'],['完走','15発言と人事質問を完走'],['内定候補','人事評価100以上']];
function earn(i){let arr=read('badges7',[]);if(!arr.includes(i))save('badges7',[...arr,i])}
function medals(){
 const got=read('badges7',[]);
 modal('実績 '+got.length+' / 7',journalNav+goals7.map(([a,b],i)=>`<article class="entry"><b class="${got.includes(i)?'gold':''}">${got.includes(i)?'★':'☆'}　${a}</b><p>${b}</p></article>`).join(''))
}
function boards(id){
 const rows=read('top70',[]);
 modal('ランキング',journalNav+'<p>このブラウザの上位10記録</p>'+(rows.map((r,i)=>`<article class="entry"><b>${i+1}位　人事評価 ${hr(r.score)}　${r.rank}</b><p>${safeCompany(firmName9(r.firm))||r.title}　#${r.code}　${r.score}点</p></article>`).join('')||'完走すると記録されます。'))
}
function logLine(g,h,i){
 if(h.tier<2)return;
 const {scene,id}=g.rounds[i];
 save('quotes7',[{stage:stageName(g.st)+'・'+(i%15+1),name:cast[id][0],pts:h.points,q:scene[0],a:scene[h.tier+1],move:h.jackpot?moves17[idx11(g)][i%15][0]:null},...read('quotes7',[])].slice(0,100));
 earn(0);if(h.combo>=3)earn(1);if(h.jackpot)earn(2);if(h.points>=60)earn(3)
}
// Stick particles and punctuation to their preceding word on narrow screens.
let segmenter8;
function spoken8(str){
 if(!('Segmenter' in Intl))return str;
 segmenter8??=new Intl.Segmenter('ja',{granularity:'word'});
 const words=[];
 for(const part of segmenter8.segment(str)){
  const s=part.segment,prev=words.at(-1)||'';
  if(prev&&(/[０-９0-9.．%％]$/.test(prev)||(/[ァ-ヴー]$/.test(prev)&&/^[ァ-ヴー]/.test(s))||s.match(/^[、。？！…」]+$/)||((prev+s).length<=7&&(/^(?:を|が|に|で|と|へ|か|な|の|も|は|だ|た|て|し|よう|う|です|ます|から|なら|まで|でしょ|だろ|倍|円|人|件|週|秒|回|店舗|率|ない|よ|ね|たい)$/.test(s)||(/[０-９0-9]$/.test(prev)&&/^[０-９0-9]/.test(s))))))words[words.length-1]+=s;
  else words.push(s)
 }
 return words.map(w=>'<span>'+w+'</span>').join('')
}
// Contacts are counted at the end of each individual word's flight.
function markHits(root,age,contacts){
 if(!contacts?.length)return;
 let total=0;
 while(total<contacts.length&&age>=contacts[total])total++;
 if(!total||total===root.lastHit)return;
 const panel=root.querySelector('.hits8');
 panel.style.visibility='visible';panel.firstElementChild.textContent=total;
 if(total===contacts.length)panel.classList.add('complete8');
 if(!root.lastHit||Math.floor(total/5)!==Math.floor(root.lastHit/5)||total===contacts.length){
  const target=root.querySelector('.opponent img');
  target.animate([{translate:'0'},{translate:'6% -4%',filter:'brightness(1.85)'},{translate:'-2% 0'},{translate:'0'}],{duration:143});
  root.querySelector('.impact8').animate([{scale:.12,opacity:.9},{scale:.96,opacity:.56,offset:.44},{scale:1.22,opacity:0}],{duration:254});
  panel.animate([{scale:1.21},{scale:1}],{duration:142});
  mix.cue('knock',.47,0,'barrage8',.89+total*.02,.53)
 }
 root.lastHit=total
}

// Every shot pack gets one play before a repeat.
const volleys=[
 ['結論一直線','高速で一点に集中',20,3,'結論から|ズバリ|要するに|一点突破|最優先|即決！'],
 ['根拠の豪雨','数字が頭上から降り注ぐ',23,22,'統計|実測|前年比|購入率|母数|根拠あり'],
 ['論点包囲網','四方から論点を絞る',21,28,'いつ？|だれに？|どこで？|なぜ？|論点整理|どうやって？'],
 ['仮説の二重らせん','仮説と検証が交差',14,29,'仮説|検証|実証|修正|予測|再検証'],
 ['代案ブーメラン','弧を描いて折り返す',26,11,'別案です|次の手|プランＢ|新提案|視点変更|逆転案'],
 ['反論クロス','左右から交互に切り込む',27,1,'でも！|待った！|逆に！|反例あり|再考！|一理ある'],
 ['共感ウェーブ','賛同が横波で押し寄せる',16,17,'賛成！|それだ！|同感！|なるほど|いいね！|納得！'],
 ['因果ドミノ','理由が階段状に連鎖',33,0,'なぜ？|だから|つまり|原因|結果|解決！'],
 ['議事録フラッド','付箋が次々と飛び出す',22,19,'要点|記録済|担当|期限|決定事項|次の一手'],
 ['合意の大花火','言葉が開いて一斉に着弾',5,31,'賛成！|採用！|異議なし|合意！|決定！|満場一致']
];
function volleyMotion(type,n,x,y,side){
 const r=((n*43+11)%101)/100,s=n%2?1:-1,theta=(n%11)*Math.PI*2/11;
 const out=[],points=14;
 for(let j=0;j<=points;j++){
  const u=j/points,v=1-u,z=Math.sin(Math.PI*u),wave=Math.sin(2*Math.PI*u);
  let a=x*(.21*v+.76*u),b=y*(.84*v+.17*u),rot=0,size=.85+.22*z;
  switch(type){
   case 0:a+=side*(r-.5)*.23*v;b+=side*(r-.5)*.15;rot=-20;size=.55+1.02*u;break;
   case 1:a=x*(r*.86+.07);b=y*(-.04+1.15*u);rot=9*s;a+=(x*.76-a)*Math.pow(u,4);b-=y*.94*Math.pow(u,5);break;
   case 2:a=x*.76+(x*(.5+.69*Math.cos(theta))-x*.76)*v;b=y*.17+(y*(.46+.65*Math.sin(theta))-y*.17)*v;rot=28*v*s;size=1.43-.69*u;break;
   case 3:a+=.39*side*z*s*Math.sin(u*10);b+=s*.08*side*Math.cos(u*10);rot=14*s*wave;size+=.28*s*Math.cos(u*10);break;
   case 4:a+=side*z*s*(r*.43+.32);b-=y*z*.31;rot=45*wave*s;size=.48+1.03*z;break;
   case 5:a=x*(.76+(s===1?.49:-1.08)*v);b=y*(.15+.36*r*v+.21*v);rot=s*17;size=.92+u*.42;break;
   case 6:a+=side*.3*Math.sin(u*12+r)*z;b+=side*.15*(r-.5);rot=wave*11;size=.58+z*.89;break;
   case 7:{const step=Math.floor(u*4),p=u*4-step;a=x*(.16+.15*(step+Math.min(1,p*2)))+side*(r-.5)*.17;b=y*(.86-.17*(step+Math.max(0,2*p-1)));rot=-(z*8);break}
   case 8:a=x*(.1+r*.8)*v+x*.76*u+side*.12*wave;b=y*(.94*v*v+.17*(1-v*v));rot=(r-.5)*80*v;size=.4+1.1*z;break;
   case 9:a+=side*.52*Math.sin(theta)*z;b+=side*.55*Math.cos(theta)*z;rot=18*z*s;size=.52+1.07*z;break;
  }
  out.push({transform:`translate3d(${a}px,${b}px,0) translate(-50%,-50%) rotate(${rot}deg) scale(${size})`,opacity:Math.min(1,8*u,11*v)})
 }
 return out
}
function sendWords(root,type){
 const layer=root.querySelector('.swarm'),w=innerWidth,h=innerHeight,words=volleys[type][4].split('|');
 const area=Math.min(w,h*.83),x=Math.min(w,h*.96),offset=(w-x)*.5;
 layer.style.left=offset+'px';
 // On phones the words cross the full-width answer text, so send half as many.
 const count=Math.round((type===9?44:38)*(lite?.5:1)),contacts=[];
 for(let n=0;n<count;n++){
  const word=document.createElement('b'),s=n%3;
  word.textContent=words[n%words.length];word.style.setProperty('--tone',['var(--a)','var(--b)','#fffddd'][s]);
  layer.append(word);
  const wave=type===9,delay=wave?Math.floor(n/11)*348+n%11*9:type===3?Math.floor(n/2)*79:n*39;
  const duration=wave?885:760+n%4*65;
  contacts.push(delay+duration*.9);
  word.animate(volleyMotion(type,n,x,h,area),{duration,delay,easing:type===7?'linear':'cubic-bezier(.27,.13,.67,.94)',fill:'both'})
 }
 return contacts.sort((a,b)=>a-b)
}
// Only the dedicated skip control can finish a cut early.
async function playCut(g,el,ms,render){
 app.append(el);
 const quiet=reduce();
 const duration=quiet?360:ms;
 const rate=ms/duration;
 const start=performance.now();
 const skip=document.createElement('button');
 skip.className='skipScene';
 skip.textContent='結果を見る';
 skip.hidden=true;
 el.append(skip);
 function setRate(animations){
  for(const a of animations)if(a.playbackRate!==rate)a.playbackRate=rate;
 }
 await new Promise(resolve=>{
  let raf;
  function finish(){
   cancelAnimationFrame(raf);
   if(g.speedCut===onSkip)g.speedCut=null;
   // Free full-screen canvas memory now rather than in a later garbage-collection pause.
   el.querySelectorAll('canvas').forEach(c=>{c.width=c.height=0});
   el.remove();
   if(g===game){
    mix.stop('barrage8');
    if(el.classList.contains('film15'))mix.stop('sting');
   }
   resolve();
  }
  function onSkip(){if(!skip.hidden)finish()}
  g.speedCut=onSkip;
  el.addEventListener('click',e=>e.stopPropagation());
  skip.onclick=onSkip;
  function frame(now){
   if(!el.isConnected||game!==g){finish();return}
   const elapsed=Math.max(0,now-start);
   if(elapsed>=500&&skip.hidden)skip.hidden=false;
   if(!quiet)render(Math.min(ms,elapsed*rate));
   if(elapsed>=duration){finish();return}
   raf=requestAnimationFrame(frame);
  }
  if(quiet)render(ms);
  else{
   setRate(el.getAnimations({subtree:true}));
   // Later CSS phases add animations. Only inspect the element that changed.
   el.addEventListener('animationstart',e=>setRate(e.target.getAnimations()));
  }
  frame(start);
 });
}
const speedLabel='';

function throwGold(canvas,age){
 if(skip30(canvas))return;
 const w=innerWidth,h=innerHeight;
 const scale=Math.min(devicePixelRatio||1,lite?.9:1.55,1280/Math.max(w,h));
 if(canvas.width!==Math.round(w*scale)||canvas.height!==Math.round(h*scale)){canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale)}
 const c=canvas.getContext('2d'),t=age/1000,S=Math.min(w,h);
 c.setTransform(scale,0,0,scale,0,0);c.clearRect(0,0,w,h);
 for(let n=0;n<239;n++){
  const r=n*4321.71%91/91,seed=(n*73%157)/157;
  const coin=n<78;
  const u=t-(coin?seed*.95:seed*.2);
  if(u<0)continue;
  const a=n*2.4,x=w*(.5+u*(r-.5)*1.68),y=h*(.96-(1.5+seed*.91)*u+1.33*u*u);
  const flight=u*(r*.85+.43);
  const xx=coin?x:w*(.5+Math.cos(a)*flight),yy=coin?y:h*(.45+Math.sin(a)*flight+.47*u*u);
  if(xx<-40||yy<-40||xx>w+40||yy>h+40)continue;
  c.save();c.translate(xx,yy);c.rotate(a+u*(coin?4:8));
  const sz=S*(.021+seed*.025);
  if(coin){
   c.scale(.16+Math.abs(Math.cos(a+t*8))*.84,1);
   c.fillStyle='#9c3c07';c.beginPath();c.arc(0,sz*.17,sz,0,Math.PI*2);c.fill();
   const grad=c.createLinearGradient(0,-sz,sz*.4,sz);
   ['#ff9f13','#ffef6d','#fffde0','#ffad13','#ffef5d'].forEach((color,k)=>grad.addColorStop(k/4,color));
   c.fillStyle=grad;c.strokeStyle='#fff68b';c.lineWidth=1.5;
   c.beginPath();c.arc(0,0,sz,0,Math.PI*2);c.fill();c.stroke();
   c.strokeStyle='#d1810c';c.beginPath();c.arc(0,0,sz*.72,0,Math.PI*2);c.stroke();
   c.fillStyle='#c47213';c.fillRect(-.12*sz,-.48*sz,.24*sz,.96*sz);
  }else{
   c.fillStyle=['#00ffef','#fff96b','#fff','#ff216a','#73ff3c','#359bff'][n%6];c.fillRect(-sz*.27,0,sz*.54,sz*.87*Math.cos(12*t+n))
  }
  c.restore()
 }
}
const fever9=[
 ['全会一致','賛成の票が一斉に舞う',18,0,'賛成','採用！'],
 ['地蔵覚醒','沈黙の殻が砕ける',25,1,'……','発言！'],
 ['無限挙手','６人が左右から飛び込む',19,2,'挙手','私も！'],
 ['議事録爆速','議事録が画面を埋め尽くす',22,3,'決定','記録！'],
 ['仮説連鎖','仮説と検証が二重らせんに',14,4,'仮説','検証！'],
 ['時間延長','時計の針が高速で巻き戻る',34,5,'延長','もう１案！'],
 ['論破返し','反論を切り返す十字の閃光',1,6,'異議','逆に！'],
 ['採算大逆転','右肩上がりの売上グラフ',4,7,'黒字','増益！'],
 ['満票スタンプ','採用の朱印が頭上から降る',31,8,'可決','決定！'],
 ['発表の主役','６本のスポットライトと喝采',32,9,'拍手','抜擢！']
];
const chapters9=[
 ['議論成立','全員、自己紹介だけで３分。',5,2,'自己紹介','議論開始'],
 ['司会決着','ファシリ候補が３人もいた。',12,0,'立候補','司会決定'],
 ['前提確定','「そもそも」がやっと止まった。',7,1,'前提','確定'],
 ['論点整理','矢印だらけの白板が１行に。',13,3,'論点','要点'],
 ['地蔵始動','最後の１人が、ついに話した。',25,9,'沈黙','発言'],
 ['合意形成','「自分もです」が５人続いた。',18,8,'同感','賛成'],
 ['反論突破','「逆に」を「逆に」で返した。',27,6,'反論','逆に'],
 ['仮説採用','仮説の鬼が初めてうなずいた。',14,4,'仮説','実証'],
 ['予算確保','予算ゼロから黒字が見えた。',4,7,'費用','利益'],
 ['議題に帰還','ランチの話から議題に帰還。',11,5,'脱線','復帰'],
 ['最終発表','締めの一言は、あなたに決定。',30,9,'発表','拍手'],
 ['秒読み決着','残り１秒、結論が間に合った。',34,5,'秒','結論'],
 ['大逆転案','最後の「１点だけ」で全員納得。',26,1,'別案','採用'],
 ['議事録完成','全員の「あのー」まで記録済み。',22,3,'記録','完成'],
 ['満場喝采','人事のペンが止まらなかった。',32,0,'拍手','満票']
];
const groups9=['発言 FEVER','ラウンド決着','内定演出'];
const total9=()=>samples16.length+rivals16.length+lightshow.shots.length+spotlights.length+volleys.length+interrogations.length+fever9.length+chapters9.length+bands9.length;
function shows9(k){
 const list=[fever9,chapters9,bands9][k];
 modal(groups9[k]+'　'+list.length+'種',`<div class="fine">${['好回答３連続・全７から突入。','３段階の決着演出を再生できます。','デモでは６社から選択できます。最上位の演出は人事評価130.0の企業を選んでください。'][k]}</div><div class="repertoire8">
 ${list.map(([n,d,a],i)=>`<button style="--a:${k===2?a:lightshow.shots[a].a}" data-act="${['feverDemo','endingDemo','offerDemo'][k]}" data-id="${i}"><small>${k===1?stageName(Math.floor(i/5)):pad(i+1)}</small><span><b>${n}</b>${d}</span><i>▶</i></button>`).join('')}</div>
 <button class="btn" data-act="gallery">演出デモに戻る</button>`)
}
function endPreview9(i){
 const st=Math.floor(i/5);
 begin('2029',true);const g=game;
 g.practice=true;g.endPreview=true;g.st=st;g.ids=g.groups[st].ids;g.topic=g.groups[st].topic;
 g.base=st*432;g.score=g.base+455;
 showFinish(g,30,40,i)
}
// Motion in the perimeter deliberately leaves the middle of the display readable.
function choreography9(canvas,def,s,g,chapter=false){
 if(skip30(canvas))return;
 const [,,id,style,x,y]=def;
 const w=innerWidth,h=innerHeight,k=Math.min(devicePixelRatio||1,lite?.8:1.45,1320/Math.max(w,h));
 if(canvas.width!==Math.round(w*k)||canvas.height!==Math.round(h*k)){canvas.width=Math.round(w*k);canvas.height=Math.round(h*k)}
 const c=canvas.getContext('2d'),D=Math.hypot(w,h),S=Math.min(w,h*.79),tau=Math.PI*2;
 const {a,b}=lightshow.shots[id];
 c.setTransform(k,0,0,k,0,0);c.clearRect(0,0,w,h);c.translate(w*.5,h*(chapter?.32:.5));
 c.textAlign='center';c.textBaseline='middle';
 const orbit=(v,d)=>[Math.cos(v)*d,Math.sin(v)*d],wrap=v=>(v%1+1)%1;
 function line(x1,y1,x2,y2,color,width){
  c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.stroke()
 }
 function badge(i,px,py,angle,scale,flag=0){
  c.save();c.translate(px,py);c.rotate(angle);c.scale(scale,scale);
  const unit=S*.049,label=i%2?x:y;
  c.font=unit+'px Dela, sans-serif';
  const width=c.measureText(label).width+unit*.96;
  if(flag===1){
   c.fillStyle='#ffefd1';c.strokeStyle='#ff1946';c.lineWidth=unit*.19;c.beginPath();c.arc(0,0,unit*1.76,0,tau);c.fill();c.stroke();
   c.fillStyle='#d60921';c.fillText(label,0,0,unit*2.73)
  }else{
   c.fillStyle='#180733';c.fillRect(-width*.5,-unit*.74,width,unit*1.68);
   c.fillStyle=i%2?a:'#fff59a';c.fillRect(-width*.5,-unit*.88,width,unit*1.53);
   c.fillStyle='#180932';c.fillText(label,0,-unit*.08)
  }
  c.restore()
 }
 switch(style){
  case 0:
   for(let i=0;i<22;i++){
    const v=i*tau/11+s*(i<11?1:-1),r=S*(.53+.15*wrap(i*.124+s*.71));
    badge(i,Math.cos(v)*r,Math.sin(v)*h*(i<11?.38:.51),Math.sin(v)*.33,.77+.19*Math.cos(v))
   }break;
  case 1:
   for(let i=0;i<48;i++){
    const v=i*2.4,z=wrap(s*.77+(i%8)*.13),p=orbit(v,D*z*.69);
    c.save();c.translate(...p);c.rotate(v+z);c.fillStyle=i%2?'#affcffb0':'#fff8';
    c.beginPath();c.moveTo(-12,0);c.lineTo(5,-42*z);c.lineTo(17,8);c.fill();c.restore();
    if(i%4===0)badge(i/4,...p,v*.19,z+.4)
   }break;
  case 2:
   for(let i=0;i<6;i++){
    const z=wrap(s*.59+i*.17),sg=i%2?-1:1,H=S*.38,px=sg*(w*.54-S*.22*Math.sin(z*Math.PI)),py=h*(.63-z*1.3);
    const pic=lightshow.artSet[face22(i?g.ids?.[i-1]||i:0,g)],W=H*pic.naturalWidth/(pic.naturalHeight||1);
    if(pic.complete&&W)c.drawImage(pic,px-W/2,py-H/2,W,H);
    badge(i,px,py+H*.43,sg*.19,.77)
   }break;
  case 3:
   for(let i=0;i<18;i++){
    const z=wrap(s*(.35+i%3*.08)+i*.13),px=(wrap(i*.293)-.5)*w+S*.13*Math.sin(i+s*5);
    c.save();c.translate(px,h*(z*1.5-.8));c.rotate(.6*Math.sin(i+s*4));
    c.fillStyle='#fff8e3';c.fillRect(-S*.102,-S*.13,S*.204,S*.26);
    for(let j=0;j<4;j++)line(-S*.08,-S*.09+j*S*.034,S*.08,-S*.09+j*S*.034,j?'#908bc4':a,S*.011);
    badge(i,0,S*.073,-.17,.51);c.restore()
   }break;
  case 4:
   for(let i=0;i<25;i++){
    const phase=s*4+i*.35,v=(i-12)*h*.054,side=Math.sin(phase)*w*.47;
    line(-side,v,side,v,'#fff9',S*.007);
    for(let j of [-1,1]){c.beginPath();c.fillStyle=j>0?a:'#ffde1e';c.arc(side*j,v,S*.024,0,tau);c.fill()}
    if(i%3===0)badge(i,side,v,Math.cos(phase)*.34,.9)
   }break;
  case 5:{
   const r=S*.51;
   for(let j=0;j<60;j++){
    let v=j*tau/60-s*.71;
    line(...orbit(v,r*(j%5===0?.81:.91)),...orbit(v,r),j%5?a:'#fff',j%5?2:6);
    if(j%10===0)badge(j/10,...orbit(v,r*1.15),v,.76)
   }
   for(let j=0;j<2;j++)line(0,0,...orbit(-s*(j+1)*4,r*(.65+.27*j)),'#fff796',S*.023);
   break}
  case 6:
   for(let i=0;i<12;i++){
    const z=wrap(s*1.63+i*.19),sg=i%2?1:-1,v=sg*(i%3*.2+.28);
    c.save();c.rotate(v);
    const px=(z-.5)*D*1.31*sg,py=(i-6)*.077*h;
    line(px-S*.43*sg,py,px,py,i%2?'#fff49b':a,6);badge(i,px,py,0,1.1);c.restore()
   }break;
  case 7:
   for(let i=0;i<15;i++){
    const u=wrap(s*.65+i*.061),px=(i/14-.5)*w,v=h*(.41-((i/14)*.73+.22*u)),ww=w/18;
    c.fillStyle=i%2?'#ffdb4eae':'#ff6443a6';c.fillRect(px-ww/2,v,ww,h*.68-v);
    if(i%3===0)badge(i,px,v-S*.077,-.22,.78)
   }
   for(let i=0;i<6;i++)line(-w*.6,h*(.62-i*.19),w*.55,h*(-.11-i*.19),'#ffeca4b5',4);break;
  case 8:
   for(let i=0;i<16;i++){
    const z=wrap(s*.76+i*.13),v=(i*.315%1-.5)*w;
    badge(i,v,(wrap(i*.473)-.54)*h,-.25+Math.sin(i)*.32,(.77+Math.max(0,.2-z)*6)*Math.min(1,(1-z)*4),1)
   }break;
  case 9:
   for(let i=0;i<6;i++){
    const px=(i/5-.5)*w,py=-h*.65,q=Math.sin(i*2.3+s*3)*w*.55;
    c.fillStyle=i%2?'#ffec834f':'#dfffff61';c.beginPath();c.moveTo(px,py);c.lineTo(q-S*.42,h*.63);c.lineTo(q+S*.42,h*.63);c.fill();
    badge(i,q,Math.cos(i+s*2)*h*.39,-.16,.94)
   }break;
 }
}
async function feverIntro(g,h,forced){
 if(!g.feverBag?.length)g.feverBag=shuffled(fever9.map((_,i)=>i).filter(i=>i!==1),chance);
 const type=forced??(h.awaken?1:g.feverBag.pop()),def=fever9[type],[name,,bg,style]=def,shot=lightshow.shots[bg];
 const el=document.createElement('section'),quiet=reduce();
 el.className='fever8 fever9 variant'+type;
 el.style.setProperty('--f9',shot.a);el.style.setProperty('--s9',shot.b);el.style.setProperty('--rotation9',type*32+'deg');
 el.innerHTML=`<div class="prism8"></div><canvas class="feverBG9"></canvas><canvas class="parade9"></canvas><canvas class="coins9"></canvas><div class="bulbs8"></div>
 <div class="feverTitle"><em>${name}</em><div class="lettering">${[...'FEVER'].map((l,i)=>`<b style="--i:${i}" data-l="${l}">${l}</b>`).join('')}</div><strong>次の${h.remaining}回　獲得ポイント ×２</strong></div>${speedLabel}`;
 const canvas=el.querySelector('.coins9'),parade=el.querySelector('.parade9'),scene=el.querySelector('.feverBG9');
 fx.clear();mix.stop();mix.mood('rush');mix.duck(0,1.32);
 let gold=false,big=false;
 let letter=0,winding=false;
 await playCut(g,el,quiet?1350:3870,age=>{
  if(!quiet){
   while(letter<5&&age>=170+151*letter){
    const j=letter++;
    mix.cue('letter',.81,0,'barrage8',.84+j*.104+type*.013,j*.21-.42)
   }
   if(!winding&&age>=740){winding=true;mix.cue('winding',.77,0,'barrage8')}
  }
  if(!gold&&(quiet||age>=1270)){
   gold=true;el.classList.add('gold8');fx.strike();fx.finale(true);
   mix.cue('vRally',.82,.11,'speech',1.12);mix.cue('chorus'+type%5,.81,0,'barrage8');mix.cue('gilded',.71,.17,'barrage8');
   mix.cue('winCoins',.57,.36,'barrage8');buzz([48,55,74])
  }
  if(gold&&!quiet){
   const t=(age-1270)/1000;
   if(!big&&t>.97){big=true;fx.finale(false);mix.cue('kyuin10',.6,0,'barrage8');mix.cue('crack',.67,0,'barrage8')}
   if(t<1.98)throwGold(canvas,t*1000);
   lightshow.draw(scene,bg,.45+t*.69);
   choreography9(parade,def,t,g)
  }
 });
 if(game===g)mix.stop('speech')
}

async function speech7(g,h,i,forced){
 const {scene,id}=g.rounds[i],a=scene[h.tier+1],fever=h.extra>0,el=document.createElement('section');
 if(!g.volleyBag?.length)g.volleyBag=shuffled(volleys.map((_,k)=>k),chance);
 const type=forced??g.volleyBag.pop(),[name,,bg,second]=volleys[type],palette=lightshow.shots[bg];
 el.className='speech7 burst8 v'+type+(fever?' blazing':'');
 el.style.setProperty('--a',palette.a);el.style.setProperty('--b',palette.b);
 el.innerHTML=`<canvas></canvas><div class="hits8" aria-hidden="true"><b>0</b>HIT!</div><div class="opponent">${sprite(id)}<i class="impact8"></i><span>${cast[id][0]}</span></div><div aria-hidden="true" class="swarm"></div><div class="saying"><em>${name}</em><p>${scene[0]}</p><strong>${spoken8(a)}</strong><small>${fever?'発言 FEVER！':h.tier>=3?'会心の一言！':'好回答！'} ＋${h.points}点</small></div><div class="talker">${sprite(0)}</div>${speedLabel}`;
 const contacts=reduce()?null:sendWords(el,type);
 const pic=el.querySelector('canvas');
 mix.duck(.37,1.2);mix.cue('enter'+type%6,.65,0,'barrage8');
 let landed=false,drawn=false,beat=0;
 const duration=reduce()?1500:Math.max(h.tier>=3?2790:2440,contacts.at(-1)+360);
 await playCut(g,el,duration,age=>{
  while(contacts&&beat<13&&age>=113*beat){
   const k=beat++;
   mix.cue(k%4===3?'letter':'knock',.28,0,'barrage8',.75+k*.061,k%2?.52:-.52)
  }
  if(!reduce()||!drawn){lightshow.draw(pic,bg,reduce()?.73:age*.00072,second);drawn=true}
  markHits(el,age,contacts);
  if(age>490&&!landed){landed=true;mix.cue('crack',.68,0,'barrage8');buzz(36);if(!reduce())fx.strike()}
 });
 // The full FEVER cut-in was dropped from play to keep rounds light; the x2 bonus still applies.
 if(fever&&game===g)toast('FEVER！ 次の'+h.remaining+'回 獲得ポイント ×２')
}

// A drag or a touch begun on an earlier screen must never trigger a new action.
let pointerOrigin;
document.addEventListener('pointerdown',e=>{
 if(e.isPrimary)pointerOrigin={x:e.clientX,y:e.clientY,screen:app.firstElementChild,dialog:popup.open};
},true);
document.addEventListener('pointercancel',()=>{pointerOrigin=null},true);
document.addEventListener('pointermove',e=>{
 const p=pointerOrigin;
 if(p&&e.isPrimary&&Math.hypot(e.clientX-p.x,e.clientY-p.y)>10)p.drag=true;
},true);
document.addEventListener('click',e=>{
 const p=pointerOrigin;
 pointerOrigin=null;
 if(e.detail&&p&&(p.drag||p.screen!==app.firstElementChild||p.dialog!==popup.open)){
  e.preventDefault();e.stopImmediatePropagation();
 }
},true);
document.addEventListener('click',e=>{
 if(popup.open||e.target.closest('button,header,dialog,a,input,select,textarea,summary'))return;
 // HR questions: a tap anywhere does what the big button says (answer, then next).
 if(screenName==='exam11'){exTap11();return}
 // 内定 letter: a tap anywhere opens the result once its button is ready.
 if(screenName==='signing'){const b=$('[data-act=sheet9]');if(b&&!b.disabled)sheet9();return}
 if(screenName==='lone9'){if(game?.lone){game.lone=false;finish()}return}
 if(screenName!=='battle'||game.demo)return;
 spin()
});

let homeCode23;
function home(){
 previewToken++;
 if(typeof screenName!=='undefined'&&screenName==='gallery'){mix.stop();mix.mood('home');mix.duck(1,0);fx.clear()}
 if(game){clearTimeout(game.demoId);clearTimeout(game.revealTimer);mix.stop();mix.mood('home');mix.duck(1,0);fx.clear()}
 game=null;lobby22=drawLead22();
 // The table is drawn up front so the first screen can show its お題 and start spinning in one tap.
 homeCode23=String(Math.floor(Math.random()*10000)).padStart(4,'0');
 const topic=cases11[Number(homeCode23)%6].title;
 const bolt='<svg viewBox="0 0 100 140"><path d="M3 8h29v9h14v16h13v16h13v13H52l43 72-66-56v-9H18v-9H8V47h22z" fill="#ffab18" stroke="#0a0728" stroke-width="9"/><path d="M3 8h29v9h14v16h13v16h13v5H38l40 60-49-46H18V58H8V47h22z" fill="#ffe836"/></svg>';
 screen('home',`<section class="lobby">
 <h1 class="lobbyLogo" aria-label="GDバトルロワイヤル"><span class="bolt">${bolt}</span><span class="bolt flip">${bolt}</span>${$('#logo').innerHTML}
 <i class="star" style="top:2%;left:2%"></i><i class="star" style="top:81%;right:-5%;animation-delay:-2s"></i><i class="star" style="top:0;right:-2%;--size:4%"></i></h1>
 <div class="team" role="img" aria-label="今回の主人公は${lead22().name}">${[19,18,0,1,22].map((id,i)=>`<div class="fighter" style="--delay:-${i*.37}s">${sprite(id)}${id?icon(['dots','wow','','glint','mad'][i],'emote'):`<span class="player">${tag22()}</span>`}</div>`).join('')}</div>
 <div class="lobbyMenu">
  <div class="brief"><small>今回のお題</small><h2>${topic}</h2>
  <p>発言15回＋人事質問　評価 <b>80.0</b> 以上で６社内定！</p></div>
  <button class="start mainAction" data-act="start"><span>発言する</span></button>
  <nav class="quickNav" aria-label="ゲームメニュー">
   <button data-act="help">${icon('book')}遊び方</button>
   <button data-act="library">${icon('cup')}記録</button>
   <button data-act="collection">${icon('people')}キャラ図鑑</button>
   <button data-act="gallery"><svg class="icon" viewBox="0 0 16 16" aria-hidden="true"><path fill="#ff647c" d="M1 3h14v10H1z"/><path d="M6 5l5 3-5 3z" fill="#fff"/></svg>演出デモ</button>
  </nav>
 </div>
 </section>`);
}
home();

const freshmen=[
 ['図解の女王','空中に四象限を描くだけで全員を納得させる。','論点の可視化'],
 ['採算ニキ','割り勘も新規事業も回収期間で決める。','秒速ペイ計算'],
 ['検証ガチ勢','ランチの店は必ず２案を比較して決める。','仮説の実証'],
 ['分析オタク','発言時間を裏でグラフにしている。','データ分解'],
 ['発表無双','マイクを握ると終了５秒前にぴったり着地。','必殺１分ピッチ'],
 ['巻き込み隊長','うなずいただけの人にも発言権を渡す。','全員発言タイム'],
 ['定義の番人','「そもそも成功って何？」から一歩も引かない。','前提の再定義'],
 ['役員目線ニキ','学生なのに、社長の立場でしか話さない。','経営視点の一撃']
];
function newLines(id,v,[shop,when,issue,plan,who]){
 const prompts=[
 [
 ['ホワイトボード、何軸で切る？','ペンのインクがない。','縦と横で！','金額と時間かな。','効果と実行難度で整理しよう。','利益と実行日数で４象限にしよう。'],
 ['この矢印、因果はある？','矢印を消す。','右肩上がりです！','理由を確認しよう。','他の要因を洗い出そう。','条件を揃えて差が残るか見よう。'],
 ['案が散らかった。どう整理する？','ペンのふたを閉める。','五十音順で！','似た案をまとめよう。','集客と単価で色分けしよう。','課題別に分けて重複案を束ねよう。']
 ],[
 ['１人集めるのにいくら使う？','残高を思い出す。','全財産！','予算で割ろう。','粗利が目安だね。','再来店も含めた粗利を上限に。'],
 [plan+'、何件で元が取れる？','指で数え直す。','１億件です！','費用を出そう。','固定費と粗利を見よう。','初期費用を１件の粗利で割ろう。'],
 ['値引きで何人増えれば黒字？','電卓を裏返す。','友達は呼べます！','客数を確認しよう。','値引き後の粗利が鍵だ。','失う粗利を新規１人の粗利で割ろう。']
 ],[
 ['１週間だけ試すならどうする？','１週間考え込む。','初日に全部やろう。','１店舗で試そう。','曜日を合わせて比較しよう。','類似店を対照に利益の差を見よう。'],
 ['成功って何を測って判断する？','成功を祈っている。','みんなの笑顔！','客数を測ろう。','実施前後の差を出そう。','追加費用を引いた粗利の増分だ。'],
 ['先に潰すべき仮説はどれ？','仮説に潰される。','まず僕の仮説から！','需要があるかだね。','外れたら案が崩れるもの。','予約を募って購入意思を測ろう。']
 ],[
 ['平均だけ見て大丈夫？','心拍数が上がる。','平均以上を目指そう！','中央値も見よう。','分布と外れ値を調べよう。','客層別の分布で違いを探ろう。'],
 [shop+'のデータ、何から取る？','充電が切れた。','天気予報！','レジの記録かな。','来店の時間帯を調べよう。','時間帯別の来店数と購入率だ。'],
 ['昨日だけ好調。何が違った？','昨日の記憶がない。','僕の誕生日です！','天気を調べよう。','周辺のイベントを調べよう。','同じ曜日の他店と比べて切り分けよう。']
 ],[
 ['発表、つかみの一言どうする？','マイクを渡す。','聞こえますかー！','提案から話そう。','課題を一つに絞ろう。','失っている客数を最初に示そう。'],
 ['持ち時間あと10秒。何を残す？','10秒を使い切る。','以上、僕でした！','案の名前だね。','効果を数値で伝えよう。','誰に何をして何人増やすかだ。'],
 ['その施策、一言で言うと？','咳払いが長引く。','めっちゃいい案！',plan+'です。',when+'に絞った'+plan+'だ。',issue+'の解消に'+plan+'を使う。']
 ],[
 ['まだ話してない人、どう思う？','目が合ってしまった。','同じくです！','別の案も聞こう。','懸念点から聞いてみよう。','１人１つずつ反例を出さない？'],
 ['意見が真っ二つ。どうしよう？','真ん中に座り直す。','じゃんけん！','共通点を探そう。','判断軸を先に決めよう。','両案の利益と必要時間で比べよう。'],
 ['反対の人も納得できる？','周りの顔をうかがう。','多数決でいこう！','理由を聞こう。','反対の条件を確認しよう。','懸念が出た時の中止基準を決めよう。']
 ],[
 ['そもそも「新規客」の定義は？','辞書を探し始める。','髪型が新しい人！','初来店の人だね。','初回購入者にしよう。','過去１年に購入歴がない人と置こう。'],
 ['対象は１店舗？ 全店舗？','店舗を検索中。','世界中です！','まず１店で。','平均的な店を選ぼう。','標準店で試し、同タイプに広げよう。'],
 ['比較する期間、揃えてる？','手帳を閉じる。','去年と来年です！','１か月で見よう。','前年同月で比べよう。','曜日と営業日数を揃えて比べよう。']
 ],[
 ['社長なら今この案を通す？','稟議を保留する。','社長交代です！','費用次第ですね。','赤字にならないなら。','予算上限と撤退条件つきで試す。'],
 ['人手が半分なら何を捨てる？','自分が抜ける。','休憩時間です！','作業を減らそう。','手間がかかる施策だね。','１時間あたりの粗利が低い順に削る。'],
 ['他店にマネされたらどうする？','マネしてみる。','仲良くします！','差をつけよう。','既存客との関係を強めよう。','購入履歴で個別に提案して差を出そう。']
 ]];
 return prompts[id-18][v];
}

const cast=[
 ['あなた','何を言うかはスロット次第。','主役補正'],
 ['戦コン志望','横文字が多すぎて、議事録がほぼ英語。','無限の因数分解'],
 ['爆速ファシリ','「よろしく」の「よ」で司会に立候補。第一声は誰にも譲らない。','秒速仕切り'],
 ['伝説の地蔵','全発言をノートに記録中。たまに口を開くと全部正しい。','沈黙の圧'],
 ['体育会エース','声量で合意形成するタイプ。得意なフレームワークは円陣。','全員、声出せ！'],
 ['便乗ニキ','「僕もまったく同じです！」でここまで勝ち上がってきた。','後出しシンクロ'],
 ['クラッシャー','「そもそも」で卓を更地にする。本人は議論を深めているつもり。','前提破壊'],
 ['時計の番人','残り時間は秒単位で把握。何を話し合っているかは知らない。','無慈悲な時報'],
 ['独自性モンスター','実現可能性という言葉を知らない。好きな予算は無限大。','発想の大暴走'],
 ['議事録職人','全員の「あのー」まで書き留める。タイピング音で会話をかき消す。','爆速タイピング'],
 ['共感マスター','どんな意見も全肯定。全員の案が採用されるまで帰れない。','無限いいね'],
 ['結論スナイパー','みんなのアイデアを一言でまとめ、自分の案として発表する。','手柄の横取り'],
 ['仮説の鬼','昼食のメニューも仮説から入る。食べる頃には昼休みが終わっている。','反証タイム'],
 ['データの女王','「みんな」と言うと、何人に聞いたか必ず確認される。','平均値のワナ'],
 ['外銀エース','すべて金額に換算する男。自己紹介が長い人の人件費も計算済み。','秒速の損益計算'],
 ['フェルミ職人','花火大会で空を見ず、人の密度から来場者数を推定する。','概算マジック'],
 ['反論スナイパー','案を出した瞬間に弱点を見抜く。実は誰より真剣に話を聞いている。','反例カウンター'],
 ['論点の支配者','脱線した議論を一言で戻す。口ぐせは「それ、何を決める話？」。','論点回収']
,...freshmen];
const analysts=[1,12,13,14,15,16,17,18,19,20,21,24,25];
const topics=[
 ['学食','昼休み','行列','事前注文','２限終わりの学生'],
 ['映画館','平日','空席','学割ペア券','大学生'],
 ['カフェ','朝','空席','朝食セット','通勤中の会社員'],
 ['カラオケ','昼','空室','昼の学割','空きコマの学生'],
 ['ラーメン屋','ランチ','行列','事前食券','昼休みの会社員'],
 ['水族館','平日','客足の鈍さ','親子割','未就学児の家族'],
 ['銭湯','夜','混雑','時間別料金','仕事帰りの人'],
 ['パン屋','夕方','売れ残り','夕方限定セット','帰宅途中の人']
];
// Prompt, then five replies from silence to jackpot. The table fixes the prompts only.
function lines(id,v,[shop,when,issue,plan,who]){
 if(id>=18)return newLines(id,v,[shop,when,issue,plan,who]);
 const busy=['行列','混雑'].includes(issue);
 const source={
 1:[
 ['売上、どう分解する？','頭が分解された。','お金 × 気持ちです！','客数と客単価です。','新規とリピートに分けよう。','客数を来店数と購入率に分けよう。'],
 ['どこがボトルネック？','水筒を見つめる。','首のあたりです。',when+'が課題です。',issue+'を先に解消しよう。',busy?'客数の上限は席数より回転率です。':'余っている枠に絞って集客しよう。']
 ],
 2:[
 ['私が司会やります！','挙手が間に合わない。','じゃあ僕も司会で！','書記やります！','議論がズレたら私が戻すね。','決める順番、私が図にします。'],
 ['もう多数決でいい？','両方に手を挙げる。','多数決するか多数決で！','全員の案を聞こう。','先に評価軸をそろえよう。','効果が同じなら安い方で決めよう。']
 ],
 3:[
 ['……。','……。','聞こえてますか？ 対面だけど。','メモありがとう！','気になる点、ひとつだけ聞きたい。','その図、発表の１枚目に使おう！'],
 ['……それ、前にも失敗したよ。','地蔵がしゃべった。','過去は振り返りません！','詳しく教えて！','前回の失敗原因を特定しよう。','前回と変える条件を１つに絞ろう。']
 ],
 4:[
 ['駅前でビラ１万枚っす！','駅の方を見つめる。','２万枚いけます！','まずは１００枚で。','何人来たら黒字になる？','専用クーポンで来店率を測ろう。'],
 ['最後は気合いっすよね？','目だけで返事。','声量で売上２倍っす！','その熱量、発表で頼む！','気合いの先に目標を置こう。','目標を１人１日の数字に落とそう。']
 ],
 5:[
 ['僕も同じ意見です！','同じ角度でうなずく。','僕も僕も！','どの部分がいい？','逆に弱点を挙げるなら？','反対派の立場で１回考えてみて。'],
 ['さっきの案でよくない？','さっきの案を思い出せない。','どのさっきですか？','いい点を整理しよう。','別案と比べた強みは？','何もしない場合とも比べよう。']
 ],
 6:[
 ['そもそも'+shop+'って必要？','存在意義を見失う。','そもそも就活って必要？','お題に戻ろう。','必要とする人から考えよう。','なくなると一番困る人が顧客だね。'],
 ['今から全部やり直さない？','そっとペンを置く。','自己紹介からいきます？','どこが気になる？','怪しい前提だけ見直そう。','結論が変わる前提だけ検証しよう。']
 ],
 7:[
 ['残り１分です！','時計を見る。','あと６０秒ですね！','そろそろまとめよう。','３０秒で発表を練習しよう。','結論は私、根拠は２人で分担！'],
 ['時間押してます！','時計に祈る。','時計、止めます？','案を絞ろう。','優先度の低い話は後回しで。','結論に直結する論点だけ残そう。']
 ],
 8:[
 ['宇宙に'+shop+'を出そう！','遠い星を見る。','月なら競合ゼロ！','地球から始めよう。','非日常を売るのはアリ。','宇宙がテーマの限定企画なら売れる。'],
 ['全部無料にしよう！','財布を閉じた。','交通費も出そう！','初回だけはどう？','広告費でまかなえる？','無料枠をスポンサーに売ろう。']
 ],
 9:[
 ['一字一句、もう１回！','無言も記録された。','えーっと、からですか？','要点だけ言うね。','決まったことだけ残そう。','決定と根拠をペアで残そう。'],
 ['議事録もう１２ページです。','１３ページ目を開く。','製本しよう！','要約をお願い！','発表用に３行に絞ろう。','結論・根拠・次の一手に分けよう。']
 ],
 10:[
 ['全部いい！ 全部やろう！','全案に拍手。','予算も全部使おう！','１つずつ試そう。','最初に試すならどれ？','最小予算で検証できる案からいこう。'],
 ['両方の気持ちがわかる！','どちらにも微笑む。','わかるのわかる！','共通点を探そう。','目指すゴールは同じだよね。','違うのは手段だけ。効果で比べよう。']
 ],
 11:[
 ['僕の案として発表します。','手柄が旅立った。','それ、夢で僕も見た！','一緒に発表しよう。','発案者にも話してもらおう。','全員の検証過程こそ武器にしよう。'],
 ['結論、'+plan+'で決まり！','反論を飲み込む。','じゃあ解散！','理由も添えよう。','ほかの案より強い点は？','なぜ今それが効くか、数字で示そう。']
 ],
 12:[
 ['その仮説、どう潰す？','仮説より先に潰れた。','祈れば当たります。','お客さんに聞こう。','選ばなかった人に聞こう。','外れたと言える条件を先に決めよう。'],
 ['それ、原因？ 結果？','思考が一時停止。','結果はメールで届きます。','順番を確認しよう。','原因が先に起きてるか見よう。','両方を生む別の原因も疑おう。']
 ],
 13:[
 ['売上増は広告のおかげ？','グラフと目が合った。','僕の投稿、３いいねです。','先月と比べよう。','季節の影響を外そう。','広告なしの店との差を比べよう。'],
 ['平均だけで判断していい？','平均的な沈黙。','平均以上です、多分。','分布も見よう。','中央値と比べてみよう。','一部の常連が平均を上げてない？']
 ],
 14:[
 ['値引きしたら利益は？','電卓を探す。','利益は来世で回収。','原価を確認しよう。','１件あたりの粗利を出そう。','粗利が半分なら販売数は倍必要。'],
 ['その施策、いくらで元取れる？','視線を帳簿に落とす。','出世払いで！','必要な費用を出そう。','追加の粗利で考えよう。','費用を１人分の粗利で割ろう。']
 ],
 15:[
 ['１日何人まで対応できる？','指が足りない。','詰めれば無限です！','面積から考えよう。','混む時間だけ別で見よう。','同時に入れる人数 × 回転数です。'],
 ['市場規模、ざっくりいくら？','桁を見失った。','だいたい国家予算。','商圏の人口から出そう。','利用者数 × 年間支出です。','人口 × 利用率 × 頻度 × 単価です。']
 ],
 16:[
 ['それ、競合もマネできるよね？','目線をそらす。','先にマネし返す！','独自の強みを探そう。','うちだけの資産はある？','既存客の購買履歴を使えば強い。'],
 ['安くすると既存客も割引だよ？','割引券を隠す。','全員新規ってことで！','初回限定にしよう。','空いてる時間に絞ろう。','新規の利益と既存の値引きを比べよう。']
 ],
 17:[
 ['誰の何を解決するの？','自分の就活を思う。','僕の内定不足です。',who+'が対象です。',when+'の'+issue+'に絞ります。',busy?'待てずに帰る人を逃さない仕組みです。':'今来ない人に、来る理由を作ります。'],
 ['成功って、何で測る？','人事の顔色を見る。','面接官の笑顔です！','売上で見よう。','前年の同じ月と比べよう。','客数と単価、両方の変化を追おう。']
 ]};
 const extra={
 1:[shop+'の売上、どこを伸ばす？','天井を見上げる。','営業時間を２倍に！','客単価を上げよう。',busy?'回転率を上げて客数を増やそう。':when+'の客数を伸ばそう。',busy?'待ち時間を半分にして離脱を防ごう。':when+'の空き枠を売上に変えよう。'],
 2:['誰から案を出す？','誰かの目を見つめる。','まずは人事からどうぞ。',plan+'はどう？',issue+'から考えない？','制限を一つ外すと何ができる？'],
 6:['売上が倍でも赤字なら？','目を閉じる。','会社も２つ作ろう。','コストも見よう。','黒字を最低条件にしよう。','利益を減らさない範囲で比べよう。'],
 8:['有名人を店長にしよう！','推しを思い浮かべる。','僕、空いてます。','まずは一日限定で！','客層とファン層は重なる？','出演料を回収できる客数を出そう。'],
 11:['一番の課題は'+issue+'だね？','うなずきすぎた。','一番の課題は僕です。','ほかの時間はどう？','売上への影響を見よう。',busy?'帰った人の数で損失を見積もろう。':'曜日別に機会損失を計算しよう。'],
 12:['なぜ'+plan+'が効くの？','急に自信を失う。','僕なら買います。',who+'に刺さるから。',issue+'を減らせるから。','一部の店で試して差を見せます。'],
 13:[shop+'の常連に聞けば十分？','常連と目が合った。','僕、常連なので任せて。','初めての人にも聞こう。','来なくなった人が抜けてる。','店を選ばなかった人と比較しよう。'],
 14:[plan+'にいくら出せる？','残高を確認中。','僕の全財産です。','予算を確認しよう。','増える利益が上限だね。','増える粗利から運用費を引こう。'],
 15:[shop+'の客数、どう推定する？','店の前で立ち尽くす。','気配でわかります。','レシートを数える。','入口で１時間数えてみよう。','時間帯ごとに測って合算しよう。'],
 16:[who+'しか狙わないの？','ターゲットを見失う。','全人類に広げます！','ほかの層も見よう。','まずは１層で検証しよう。','狙える人数と獲得費用で比べよう。'],
 17:['売上２倍って、いつまでに？','締切を忘れた。','僕が内定するまでに。','まずは１年で。','四半期ごとに目標を置こう。','１年後の同じ月で比較しよう。']
 };
 return v===2&&extra[id]?extra[id]:source[id][v%2];
}
function modal(title,html){
 cancelQueue();
 popup.innerHTML=`<div class="modal-head row"><h2 id="popupTitle">${title}</h2><button data-act="close" aria-label="閉じる">${icon('close')}</button></div><div class="modal-body">${html}</div>`;
 if(!popup.open)popup.showModal();
 popup.scrollTop=0;
}
function codeForm(){
 return '<form id="enter"><label for="code">卓コードで挑戦</label><select hidden id="entryMode"><option value="0">GD</option></select><div class="row"><input id="code" placeholder="4桁の数字" inputmode="numeric" maxlength="4" autocomplete="off" required pattern="[0-9０-９]{4}"><button class="btn" type="submit">参加する</button></div></form>';
}
function help(){
 modal('遊び方',`<button class="btn" data-act="settings">BGM・効果音・ボイスの設定</button><div class="guide" style="margin-top:18px"><p><b>01</b>１卓 × 15回の発言スロット</p>
 主人公は地蔵ちゃんか熱血ルーキーを毎回ランダムに決定。前提確認、課題の特定、施策立案を５回ずつ。最後は人事５タイプのうち１人が４〜６問を出題。質問数の差は得点換算で調整します。お題をタップすると状況、合意と今回の全発言を確認できます。回すだけで自動回答！ リールは毎回最後まで回ります。全６題からランダムで１題。
 <p><b>02</b>人事の注目ポイント</p>６リールの論理（IQ）と協働（EQ）を担当人事の比率で評価し、15発言用に得点を換算します。IQ・EQの表示は重み付け前の値です。
 <p><b>03</b>突然の全員投票！</p>15発言の途中で平均１回、ランダムに暗転。「連打する」が出たら、最初のタップで４秒間の連打スタート。画面のどこでも１タップ１点。５〜６連打ごとに回答が進化して１人が賛成。17連打から回答が名発言集に残ります。28連打で全員賛成。さらに12点！ スペースキーでも遊べます。
 <p><b>04</b>内定をつかもう！</p>人事評価は30.0から。発言・連打・人事質問の合計が1020点で80.0、1250点で100.0、1500点で130.0。その先も上限なしで上がり、全国ランキングで競えます。120.0以上で超難関枠が登場！ 選考突破で内定６社から１社を選んで確定し、結果をシェアできます。${offerNote}
 <div class="pay"><div>${symbols[4]}<span>全て７で今回と次の２回が２倍</span></div>
 <div>${symbols[3]}<span>好回答３連続ごとに次の１回が２倍</span></div>
 <div>${symbols[0]}<span>６発言目以降、直近５発言の合計が150点以下なら一度だけ地蔵覚醒！ 全０が全８に変わり、次の発言は２倍。連打点は判定外。</span></div></div>
 好回答は出目の合計27以上。２〜14発言目の回転中にタップすると次の１回を予約できます。議事録を開くと予約を解除できます。好回答は名発言集から読めます。得点倍率は最大２倍。全７の確率は通常５％、各卓の最後は10％！
 </div>${screenName==='home'?codeForm():''}<p class="fine">架空の選考を題材にした１人用ゲームです。実際の採用評価とは関係ありません。</p>${privatePreview()&&location.protocol!=="file:"?'<a class="textlink center" href="./GD-Battle-Royale.html" download="GD-Battle-Royale.html">ゲーム本体を保存（HTML）</a>':''}`);
}
function history(){
 modal('戦績',`<div class="summary">${[['挑戦',read('plays',0)],['突破',read('wins',0)],['最高評価',bestHR(Math.max(bestScore(0),bestScore(1)))]].map(([t,n])=>'<div>'+t+'<b>'+n+'</b></div>').join('')}</div>
 <div class="bestModes">最高評価　${bestHR(bestScore(0))}</div>
 ${records.length?'<h3>最近の結果</h3>'+records.map(r=>`<div class="record"><b class="${r.pass?'gold':'pink'}">${r.rank}</b><span>${safeCompany(firmName9(r.firm))||r.title}<small>GD #${r.code} ・ 評価 ${hr(r.score)}</small></span>${screenName==='home'||screenName==='result'?`<button data-act="replay" data-id="${+r.code+(r.difficulty?10000:0)}">再挑戦</button>`:''}</div>`).join(''):'<p class="fine">まだ記録はありません。</p>'}
 ${screenName==='home'?codeForm():''}<p class="fine">戦績・遭遇記録はこのブラウザに保存されます。</p>`);
}
function showTitles(){
 modal('称号図鑑',`<div class="row"><b>獲得した称号　${learned.length} / ${titles.length}</b><button data-act="collection" class="gold">キャラ図鑑 ▶</button></div><div class="badges">${titles.map((title,i)=>`<span class="${learned.includes(title)?'got':''}"><small>${String(i+1).padStart(2,'0')}</small>${learned.includes(title)?title:'？？？'}</span>`).join('')}</div>`);
}
function collection(){
 modal('キャラ図鑑',`<div class="row note"><b>遭遇　${Object.keys(seen).length} / ${cast.length-1}</b><button data-act="titles" class="gold">称号図鑑 ▶</button></div><div class="tiles">${cast.slice(1).map(([name],i)=>`<button data-act="detail" data-id="${i+1}" class="tile">${sprite(i+1)}<span>${name}</span><small>${seen[i+1]?'遭遇 '+seen[i+1]+' 回':'未遭遇'}</small></button>`).join('')}</div>`);
}
function detail(id){
 let [name,profile,skill]=cast[id];
 modal('キャラ図鑑',`<div class="bio"><div class="row"><button data-act="detail" data-id="${id===1?cast.length-1:id-1}" aria-label="前のキャラ">◀</button>${sprite(id)}<button data-act="detail" data-id="${id%(cast.length-1)+1}" aria-label="次のキャラ">▶</button></div><small>No.${('0'+id).slice(-2)}</small><h2>${name}</h2><h3 class="gold">特技「${skill}」</h3><p>${profile}</p></div><button class="btn" data-act="collection">一覧へ</button>`);
}
function randomizer(seed){
 let state=+seed+117;
 return n=>{state=(Math.imul(state,1664525)+1013904223)>>>0;state^=state>>>12;return Math.floor(n*(state>>>0)/4294967296)};
}
function shuffled(a,rand){
 for(let i=a.length-1;i>0;i--){let j=rand(i+1);[a[i],a[j]]=[a[j],a[i]]}
 return a;
}
const codeOf=n=>String(n).padStart(4,'0');
// Pixel symbols. The strips move as a whole, then lock from left to right.
function bitmap(rows,colors){
 const layers={};
 rows.split(' ').forEach((row,y)=>[...row].forEach((k,x)=>{
 if(k!=='.')layers[k]=(layers[k]||'')+'M'+x+' '+y+'h1v1h-1z';
 }));
 return '<svg viewBox="0 0 16 16" shape-rendering="crispEdges" aria-hidden="true">'+Object.entries(layers).map(([k,d])=>'<path fill="'+colors[k]+'" d="'+d+'"/>').join('')+'</svg>';
}
const ink='#1b123b';
const symbols=[
 bitmap('................ .....aaaaaa..... ....abbbbbba.... ...abccddddba... ..abccbbbbbdba.. ..acbbbbbbbbda.. ..abbabbbbabda.. ..abbabbbbabda.. ..adbbbbbbbbda.. ...addbbbbdda... ....aeffffea.... ...abeffffeba... ..abdbfeeebdba.. ..adddddddddda.. ..aaaaaaaaaaaa.. ................',{a:ink,b:'#b1acdc',c:'#f1f5ff',d:'#7972ae',e:'#ac2864',f:'#ff5254'}),
 bitmap('................ ................ ....aaaaaaaa.... ...abbbbbbbba... ..abccccbbbbba.. .abcccbbbbbbbba. .abbbbbbbbbbbda. .abaabaabbaabda. .abaabaabbaabda. .abbbbbbbbbbbda. .abddddddddddda. ..aaabdddaaaaa.. .....abda....... .....ada........ .....aa......... ................',{a:ink,b:'#76e9fd',c:'#fff',d:'#2791eb'}),
 bitmap('................ ................ ..aaaaa..aaaaa.. .abbbbbaabbbbba. abccbbbbbbbbbbba abcbbbbbbbbbbbba abbbbbbbbbbbbbda adbbbbbbbbbbbdda .adbbbbbbbbddda. ..adbbbbbbddda.. ...adbbbbddda... ....adbbddda.... .....adddda..... ......adda...... .......aa....... ................',{a:ink,b:'#ff486f',c:'#ffdadc',d:'#c3135d'}),
 bitmap('.......aa....... ......abba...... .a...abbbba...a. aba..abbbba..aba acbaabccdbbaabca acbbbccddddbbbca .abbbbddddbbbba. .abffbbddbbffba. .abffbbbbbbffba. .acbbbeeeebbbca. ..abbeecceebba.. ..adddddddddda.. ..aaaaaaaaaaaa.. ..acbbbbbbbbca.. ..aaaaaaaaaaaa.. ................',{a:ink,b:'#ffe332',c:'#fff9b4',d:'#ff9b18',e:'#ec382f',f:'#27bce9'}),
 bitmap('................ .aaaaa....aaaaa. .abbbbaaaabbcca. .abcbbbbbbbccda. .abccbbbbbbddda. .abbaaaabbdddaa. .aaaa..abbdda... ......abbdda.... .....abbdda..... ....abbcdda..... ...abbccda...... ...abcbbda...... ..abcbbdda...... ..abbbddda...... ..aaaaaaaa...... ................',{a:'#481441',b:'#ff3137',c:'#fff3b0',d:'#b80636'})
];
const chance=n=>Math.floor(n*Math.random());
const reduce=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const levels6=[
 {name:'GD',jp:'一発勝負',width:6,goals:[0,310,700,1020,1140,1250,1370],smart:3},
 {name:'HARD',jp:'ハード',width:6,goals:[0,340,780,1250,1320,1400,1500],smart:4}
];
const letters=['D','C','B','A','S','SS','SSS'];
const gradeOf=(score,g=game)=>g.mode.goals.filter(x=>score>=x).length-1;
const TURNS=15;
const skillNames=['論理力','共感力','推進力','傾聴力','発想力','決断力'];
const skillIcons=[...symbols.slice(1,4),
 bitmap('......aaaa...... ....aabbbbaa.... ...abccccccba... ..abcaaaaaacba.. .abca......acba. .aba........aba. .aba........aba. .aaa........aaa. addda......addda. adeea......adeea. adeea......adeea. adeea......adeea. addda......addda. .aaa........aaa. ................ ................',{a:ink,b:'#17c994',c:'#beffea',d:'#25d9aa',e:'#dbfff7'}),
 bitmap('......aaaa...... ....aabbbbaa.... ...abccccccba... ..abccccccccba.. ..abcdccccdcba.. ..abddccccddba.. ..abccccccccba.. ...abccccccba... ....abccccba.... ....abbbbbba.... .....aaaaaa..... .....aeeeea..... .....aaaaaa..... ......aeea...... .......aa....... ................',{a:ink,b:'#ff943d',c:'#fff556',d:'#fff',e:'#baf6ff'})
];
skillIcons.push(symbols[4]);
function table(code,difficulty=0,lead22=drawLead22()){
 const mode=levels6[difficulty],rand=randomizer(code),pool=shuffled([...topics],rand);
 const brains=shuffled([...analysts],rand),others=shuffled(cast.map((_,i)=>i).filter(i=>i&&!analysts.includes(i)),rand);
 const groups=[],rounds=[],used=new Set();
 for(let i=0;i<3;i++){
 const topic=pool[i],smart=brains.splice(0,mode.smart);
 const ids=shuffled([...smart.slice(1),...others.splice(0,5-mode.smart)],rand).concat(smart[0]);
 const info=cases11[difficulty*3+i];
 groups.push({topic,ids,info,judge:(i+Number(code)%3)%3});
 rounds.push(...info.rows.map((r,j)=>({...r,id:ids[j%5]})));
 }
 const events={},kinds=shuffled([0,1,2,3,4,5],chance);
 for(let i=0;i<3;i++){
 const times=[0,2+chance(3),6+chance(3),12+chance(3)];
 times.forEach((n,j)=>events[i*15+n]=kinds[(i*4+j)%6]);
 }
 const votes=votes16();
 return {code,lead22,groups,rounds,mode,difficulty,target:mode.goals[3],width:mode.width,events,votes,score:0,base:0,reports:[],st:0,log:[],combo:0,bestCombo:0,stats:Array(mode.width).fill(0),boost:0,iq:0,eq:0,extra:0,showOrder:shuffled(Array.from({length:45},(_,i)=>i%36),chance)};
}

// Only completed GD turns count. Bonus taps and HR questions are separate.
function readyToWake21(g){
 return !g.demo && g.log.length>=5 && g.log.length<TURNS && !g.log.some(h=>h.awaken)
  && g.log.slice(-5).reduce((sum,h)=>sum+h.points,0)<=150
}
async function wake21(g,i,hit){
 const quiet=reduce(),intro=quiet?0:360;
 const el=document.createElement('section');
 const line=g.rounds[i].scene[hit.tier+1];
 el.className='cinematic18 frost21 '+lead22(g).theme+(quiet?' still18':'');
 el.setAttribute('aria-label',lead22(g).name+'、地蔵覚醒！ '+line+' ＋'+hit.points+'点');
 el.style.setProperty('--ice','url('+art[lead22(g).closeup]+')');
 // Louder than before (user, 2026-12-18): rays, triple flash, a 得点×3 slam, coins.
 el.innerHTML=`<div class="thaw21"><div class="aura21"></div><div class="rays21" aria-hidden="true"></div><div class="flash21" aria-hidden="true"></div>
 <div class="portraitBox21">
 <div class="streaks21"><div class="hero21"><i></i></div></div>
 <div class="punch21">${specialLogo17('地蔵覚醒')}</div>
 <div class="iceReels21" aria-label="全リール８">${hit.digits.map((n,k)=>`<i style="--k:${k}">${numeral(n)}</i>`).join('')}</div>
 <div class="speech21"><small>${stages11[Math.floor(i/5)]}　／　${lead22(g).name}の発言</small><b style="--size:${line.length<=18?9.1:line.length<29?7.25:6.3}">${spoken8(line)}</b></div>
 <div class="pay21">＋<em>${hit.points}</em>点</div>
 <div class="triple21" aria-hidden="true"><small>得点３倍！</small><b>×３</b></div>
 </div>${shards18()}<canvas></canvas><div class="wipe18"></div></div>${speedLabel}`;
 mix.stop();mix.duck(0,.51);fx.clear();
 if(!quiet){mix.cue('tube',.95);buzz(18)}
 const draw=paint17(el.querySelector('canvas'),0);
 let launched=false,lock=0,last=-100,paid=false;
 await playCut(g,el,intro+Math.max(3380,1460+line.length*96),age=>{
  const time=age-intro;
  if(time<0)return;
  if(!launched){
   launched=true;el.classList.add('lit21');
   mix.mood('rush');
   if(quiet){mix.cue('vAwake',.82);return}
   mix.sting(2);mix.cue('glass12',.86);mix.cue('boom12',.73);
   mix.cue('vAwake',1,.03);useSiren(10,.62,.12);buzz([70,33,45]);fx.strike()
  }
  if(quiet)return;
  if(time-last>=28){draw(time+230);last=time}
  if(lock<hit.digits.length&&time>=260+lock*78){
   mix.cue('lock'+lock%3,.5,0,'reward',1+lock*.08);lock++
  }
  if(time>=1080&&!paid){paid=true;mix.cue('winCoins',.68);mix.cue('gilded',.58);buzz(47);fx.finale(true)}
  if(time>=1500&&!el.dataset.triple){el.dataset.triple=1;el.classList.add('tripled21');mix.cue('boom12',.85);mix.cue('jack',.7,.05,'reward');mix.cue('winCoins',.75,.15);useSiren(5,.5);fx.finale(true);buzz([60,40,80])}
 });
 if(g===game){mix.stop('sting');mix.duck(1,0)}
}
function wakeList21(){
 modal('地蔵覚醒',`<p class="fine">６発言目以降、直近５発言の合計が150点以下で１ゲームに１回発動。連打の加点は含みません。</p><div class="grid17 demo22">${leads22.map((lead,n)=>[7,10].map(i=>`<button data-act="tryWake21" data-id="${i+n*100}" class="${lead.theme}"><img alt="" src="${art['p'+lead.face]}"><small>${stages11[Math.floor(i/5)]}　／　${i+1}発言目</small><b>${lead.name}</b><span>▶</span></button>`).join('')).join('')}</div><button class="btn" data-act="gallery">演出一覧へ</button>`)
}
async function tryWake21(choice){
 popup.close();const i=choice%100,g=game=table('2029',0,Number(choice>=100));
 g.judge=0;g.ids=g.groups[0].ids;g.log=Array.from({length:i},()=>({points:30}));
 const h=judge11(g,roll(g),i);
 g.demo=true;screen('guestDemo','');
 await wake21(g,i,h);
 if(g===game){home();wakeList21()}
}


function roll(g){
 const last=g.log.length%15===14,size=g.width;
 const awaken=readyToWake21(g);
 const n=awaken?20:g.demo?0:chance(100),jackpot=n<(last?10:5);
 const reels=n<17?Array(size).fill(7):n<25?Array(size).fill(0):Array.from({length:size},()=>chance(10));
 if(!jackpot&&n<17)reels[size-1]=[0,1,2,3,4,5,6,8,9][chance(9)];
 if(n>=25&&reels.slice(0,-1).every(v=>v===7))reels[size-2]=6;
 const blank=reels.every(d=>d===0);
 const digits=awaken?Array(size).fill(8):[...reels];
 const base=digits.reduce((v,d)=>v+d,0);
 const tier=jackpot?4:base>=(34)?3:base>=(27)?2:base>=(16)?1:0;
 const combo=tier>=2?g.combo+1:0;
 const factor=jackpot||g.boost?2:1;
 const gains=digits.map(n=>n*factor);
 const extra=jackpot?2:awaken||(combo>0&&combo%3===0)?1:0;
 const remaining=Math.min(TURNS-g.log.length-1,Math.max(extra,g.boost-1,0));
 return {jackpot,blank,awaken,digits,reels,tier,combo,factor,gains,extra:remaining?extra:0,remaining,points:base*factor};
}

const titles=['百発百中の天才','覚醒した地蔵','歩く模範解答','国宝級の地蔵','珍回答の申し子','ラスト１分の英雄','GDの裏ボス','無双ファシリ','沈黙のスナイパー','最強の２番手','ひらめきの神','ロジックの鬼','場の支配者','共感の達人','気配ゼロの忍者','一発屋の天才','惜しい相槌職人'];
const learned=read('titles',[]);
const numeral=n=>`<svg class="digit" viewBox="0 0 140 140" data-d="${n}"><use href="#num${n}"/></svg>`;
const resting=n=>`<div class="drum">${numeral((n+9)%10)}${numeral(n)}${numeral((n+1)%10)}</div>`;

function begin(code=codeOf(chance(10000)),preview=false,difficulty=0,direct=false){
 popup.close();
 if(game){clearTimeout(game.demoId);clearTimeout(game.revealTimer)}
 fx.clear();mix.fresh();
 const g=game=table(code,preview?difficulty:0,screenName==='home'?lobby22:undefined);game.demo=preview;
 if(!preview){
  g.caseId=Number(code)%6;
  const info=cases11[g.caseId],a=g.groups[0];
  a.info=info;a.judge=Math.floor(Number(code)/6)%judges11.length;
  g.rounds=info.rows.map((r,j)=>({...r,id:a.ids[j%5]}));
  g.totalTaps=g.totalBonus=g.exScore=0;
 }
 if(preview){renderBattle(g);return}
 Object.assign(g,g.groups[0]);
 // From the first screen's slot button: the お題 was already on screen, so go straight to the table and spin.
 if(direct){g.busy=false;renderBattle(g);spin();return}
 g.busy=true;topic18(g);
}
function renderBattle(g){
 const {topic,ids}=g.groups[g.st];g.ids=ids;g.topic=topic;g.info=g.groups[g.st].info;g.judge=g.groups[g.st].judge;g.exScore??=0;g.crashed??=false;
 screen('battle',`<section class="arcade hard six tableStage ${g.boost?'hot':''}" aria-label="発言スロット">
  <button class="topicBar" data-act="details11"><strong>${g.info.title}</strong><span>${icon('book')}議事録</span></button>
  <div class="hud3">
   <div class="turnRow"><b></b><span class="turnTrack" aria-hidden="true">${'<i></i>'.repeat(TURNS)}</span><strong></strong></div>
   <div class="totals"><div class="live"><small>人事評価</small><strong>30.0</strong></div><div class="milestone"><span></span><div class="gauge3"><i></i></div></div></div>
  </div>
  <div class="phase11" aria-hidden="true"></div>
  <div class="exchange rival-line"><div class="actor"></div><div class="bubble"><b></b><p></p></div></div>
  <div class="machine" id="machine">
   <button class="arm24" data-act="spin" aria-label="レバーで発言する"><i class="rail24"></i><i class="stick24"></i><i class="knob24"></i></button>
   <div class="board display"></div>
   <div class="reelbox">${skillNames.slice(0,g.width).map((skill,j)=>`<div class="stack s${j}"><div class="skill">${skillIcons[j]}${skill}</div>
    <div class="window" aria-hidden="true">${resting(g.prepared?g.log.at(-1).digits[j]:7)}</div>
   </div>`).join('')}</div>
   <div class="cut" aria-hidden="true"></div>
  </div>
  <div class="exchange self-line"><div class="actor">${sprite(0)}</div><div class="bubble"><b>あなた</b><p></p></div></div>
  <div class="turnControls">
   <div class="turnStatus">
    <div class="turnNote"></div>
    <button class="cancelQueue" data-act="cancelQueue" aria-label="次の発言の予約を取り消す" hidden>取消</button>
   </div>
   <button class="drive mainAction" data-act="spin"><span></span></button>
  </div>
  <div class="srOnly" role="status" aria-atomic="true"></div>
 </section>`);
 g.root=$('.arcade');g.root.querySelector('.cut').style.backgroundImage='url('+art[lead22(g).closeup]+')';
 showRound(g);updateGoal(g);
 turnAction(g,g.demo?'すぐに見る':'発言する');
 if(g.demo)$('.self-line p').textContent='大当たりの演出を体験！';
}

function turnAction(g,label,available=true){
 const drive=g.root.querySelector('.drive');
 drive.querySelector('span').textContent=label;
 drive.disabled=!available;
 const arm=g.root.querySelector('.arm24');
 arm.disabled=!available;
 arm.setAttribute('aria-label','レバー・'+label);
 drive.classList.toggle('reserved',!!g.queue);
 g.root.querySelector('.cancelQueue').hidden=!g.queue;
}

function showRound(g){
 const t=g.log.length%TURNS,{id,scene,role}=g.rounds[g.log.length],panel=$('.rival-line');
 $('.turnRow b').textContent=g.demo?'演出デモ':stages11[Math.floor(t/5)];
 $('.turnRow strong').textContent=(t+1)+' / '+TURNS;
 document.querySelectorAll('.turnTrack i').forEach((el,i)=>el.className=i===t?'now':i<t?'done':'');
 panel.querySelector('.actor').innerHTML=sprite(id);
 $('.phase11').innerHTML=phases11(g,t);
 const evt=interruption11(g,t+1);
 // On an interruption turn the speaker really says the off-track line the cut names
 // (施策乱入 says a 施策), and the player's answer is the comeback (user, 2026-12-17).
 panel.querySelector('b').textContent=role+' ・ '+nameOf23(id)+(evt&&!g.demo?'　'+evt[1]:'');
 panel.querySelector('p').textContent=evt&&!g.demo?evt[2]:scene[0];
 $('.self-line b').textContent='あなた';
 $('.self-line p').textContent=t?'発言中…':'出た目であなたの発言が決まる！';
 $('.self-line').classList.remove('answered');
 $('.board').textContent=t===14?'最終発言　全７率２倍':g.boost?'発言 FEVER ×２':evt?evt[1]:'発言スロット';
 $('.turnNote').textContent=g.boost?'得点２倍　残り'+g.boost+'回':t>=5?'合意　'+g.info.goal[Math.floor(t/5)-1]:'人事評価 80.0 で６社内定';
 if(!g.demo&&t<5){seen[id]=(seen[id]||0)+1;save('seen',seen)}
}
const stages=[0,10,25,43,65,90];
function gaugeAt(score,target){
 const next=[target,1417,1500].find(n=>score<n),start=next===target?0:next===1417?target:1417;
 return next?100*(score-start)/(next-start):100
}
// Each stopped column sends glowing orbs from the reels into the gauge, which fills on arrival (user's reference, 2026-12-17).
function feed11(g,from,score,gain){
 const gauge=$('.gauge3'),fill=$('.gauge3 i'),live=$('.live');
 if(!gauge||!from)return;
 const land=()=>{if(game!==g||!gauge.isConnected)return;fill.style.width=gaugeAt(score,g.target)+'%';gauge.classList.remove('gulp11');void gauge.offsetWidth;gauge.classList.add('gulp11');live.classList.remove('gulp11');void live.offsetWidth;live.classList.add('gulp11')};
 if(reduce()){land();return}
 const a=from.getBoundingClientRect(),b=gauge.getBoundingClientRect();
 const tx=b.left+b.width*Math.min(1,gaugeAt(score,g.target)/100),ty=b.top+b.height/2;
 const n=gain>0?(lite?4:6):1;
 for(let k=0;k<n;k++){
  const o=document.createElement('i');o.className='orb11'+(k===0&&gain>0?' tag11':'');
  if(k===0&&gain>0)o.textContent='+'+gain;
  const x=a.left+a.width*(.2+.6*Math.random()),y=a.top+a.height*(.3+.4*Math.random());
  o.style.cssText=`left:${x}px;top:${y}px`;document.body.append(o);
  const mx=(x+tx)/2+(Math.random()-.5)*160,my=Math.min(y,ty)-40-Math.random()*80;
  o.animate([{transform:'translate(-50%,-50%) scale(.4)',opacity:0},{transform:`translate(calc(${mx-x}px - 50%),calc(${my-y}px - 50%)) scale(1.25)`,opacity:1,offset:.45},{transform:`translate(calc(${tx-x}px - 50%),calc(${ty-y}px - 50%)) scale(.5)`,opacity:.9}],{duration:520+k*45,easing:'cubic-bezier(.4,0,.6,1)'}).onfinish=()=>{o.remove();if(k===0)land()};
 }
}
// A different, quick effect each time a column stops. It never holds the game (user, 2026-12-17).
// GD words, not pachislot words (user, 2026-12-18): good answers get praise, weak ones get a jab.
const pops11=['論点ドンピシャ！','核心突破！','ロジカル！','ナイス要約！','視野が広い！','ファシリ神！','合意形成！','具体的！','鋭い指摘！','説得力！'];
const flops11=['クラッシャー','支離滅裂','論点ズレ','飛躍しすぎ','空気が凍った','話が長い','根拠ゼロ','ポエム化','結論どこ？','手段の目的化'];
function reelFx11(top,bottom,red,force,weak){
 if(reduce()||!top)return;
 const a=top.getBoundingClientRect(),b=(bottom||top).getBoundingClientRect();
 const el=document.createElement('div'),kind=red?'gold':force||(weak?['flop','crack','drip'][chance(3)]:['pop','ring','stars','bolt','stamp','rainbow','zoom'][chance(7)]);
 el.className='rfx11 rfx11-'+kind;el.setAttribute('aria-hidden','true');
 el.style.cssText=`left:${a.left}px;top:${a.top}px;width:${a.width}px;height:${b.bottom-a.top}px;--r:${(Math.random()*24-12).toFixed(1)}deg`;
 const word=red?'全員うなずいた！':(weak?flops11:pops11)[chance(10)];
 el.innerHTML=kind==='stars'?Array.from({length:8},(_,i)=>`<i style="--i:${i}">★</i>`).join('')+`<b>${word}</b>`:kind==='ring'||kind==='rainbow'?'<i></i><i></i><b>'+word+'</b>':'<b>'+word+'</b>';
 document.body.append(el);setTimeout(()=>el.remove(),kind==='stamp'?900:760);
 if(kind==='bolt'||red)mix.cue('lock2',.35,0,'effect',1.6);
 if(weak)mix.cue('miss',.25,0,'effect',1.3);
}
function updateGoal(g){
 const next=[g.target,1417,1500].find(n=>g.score<n);
 const start=next===g.target?0:next===1417?g.target:1417;
 $('.milestone span').innerHTML=next?`${next===g.target?'６社内定':next===1417?'超難関':'評価130'}まで あと <b>${(+hr(next)-Number(hr(g.score))).toFixed(1)}</b>`:'人事評価 130.0 突破！';
 $('.gauge3 i').style.width=(next?100*(g.score-start)/(next-start):100)+'%';
 $('.live strong').textContent=hr(g.score);
}
function countTo(node,from,to,duration=350){
 const fmt=node.closest('.live')?hr:n=>n;node.dataset.end=to;
 if(reduce()||from===to){node.textContent=fmt(to);return}
 const start=performance.now();
 function frame(t){
 if(!node.isConnected||+node.dataset.end!==to)return;
 const part=Math.min(1,Math.max(0,(t-start)/duration));
 node.textContent=fmt(Math.round(from+(to-from)*(1-(1-part)**3)));
 if(part<1)requestAnimationFrame(frame);
 }
 requestAnimationFrame(frame);
}
function buzz(ms){
 if(sound&&!reduce()&&navigator.vibrate)navigator.vibrate(ms);
}
// The queue holds one future intent. Changing context must never press the next screen.
function cancelQueue(){
 const g=game;
 if(!g?.queue)return;
 g.queue=false;
 if(screenName==='battle'){
  turnAction(g,g.reservable?'次を予約':'判定中…',g.reservable);
  g.root.querySelector('.srOnly').textContent='予約を取り消しました';
 }
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)cancelQueue()});
window.addEventListener('pagehide',cancelQueue);

function spin(){
 const g=game;
 if(!g||screenName!=='battle'||popup.open||document.hidden||g.speedCut)return;
 // Three taps make one turn: the first starts the reels, each tap stops the next column (user, 2026-12-17).
 if(g.stopWait){const go=g.stopWait;g.stopWait=null;go();return}
 if(g.stopping){g.stopQueued=true;return}
 if(g.busy||g.paying){
  if(g.reservable&&!g.queue){
   g.queue=true;
   turnAction(g,'予約済み',false);
   g.root.querySelector('.srOnly').textContent='次の発言を予約しました';
  }
  return;
 }
 if(g.demo&&g.log.length){begin(undefined,false,g.difficulty,true);return}
 if(g.log.length<TURNS)launch(g);
}

async function launch(g){
 const root=g.root,machine=$('.machine'),board=$('.board'),windows=[...root.querySelectorAll('.window')];
 const active=()=>g===game&&screenName==='battle'&&root.isConnected;
 const i=g.log.length,hit=judge11(g,roll(g),i);
 const {tier,reels,points,combo,jackpot,awaken}=hit;
 const still=reduce(),reach=reels.slice(0,-1).every(v=>v===7);
 g.busy=true;g.queue=false;g.reservable=!g.demo&&i>0&&i<TURNS-1;
 fx.clear();
 if(i&&!g.prepared)showRound(g);
 g.prepared=false;
 if(i)$('.self-line p').textContent='発言中…';
 root.classList.remove('quake');root.querySelector('.callout')?.remove();
 if(!g.demo){g.paying=true;await pre11(g,i);g.paying=false;if(!active())return}
 note10('注目中');
 turnAction(g,g.demo?'発言中…':'止める！',!g.demo);
 root.classList.add('spinning');
 machine.className='machine moving';
 const arm=root.querySelector('.arm24');
 arm.classList.remove('pull24');void arm.offsetWidth;arm.classList.add('pull24');
 mix.spinStart(i===TURNS-1);buzz(8);
 if(i===TURNS-1&&!g.demo)headline(g,'final','最終発言','全７率２倍');
 windows.forEach((w,j)=>{
  w.className='window';
  if(still){w.textContent='…';return}
  const strip=shuffled([0,1,2,3,4,5,6,7,8,9],chance).map(numeral).join('');
  w.innerHTML='<div class="rollingStrip" style="--speed:'+(460+45*j)+'ms">'+strip+strip+'</div>';
 });
 // Columns stop one per tap: left (reels 0 and 3), middle, right. The score creeps up a third each time.
 const cols=g.width/2,order=[];
 for(let c=0;c<cols;c++)order.push(c,c+cols);
 const live=$('.live strong'),before=g.score;
 const auto=still||g.demo;
 g.stopping=true;g.stopQueued=false;
 for(let c=0;c<cols;c++){
  if(c===0)await waitMs(auto?75:300);
  else if(auto)await waitMs(still?75:260);
  else if(g.stopQueued){g.stopQueued=false;await waitMs(90)}
  else{turnAction(g,'止める！',true);mix.ticking(true);await new Promise(go=>{g.stopWait=go});mix.ticking(false)}
  if(!active())return;
  turnAction(g,c<cols-1?'止める！':(g.reservable?'次を予約':'発言中…'),c<cols-1||g.reservable);
  // Once the last column is called, further taps reserve the next turn as before.
  if(c===cols-1)g.stopping=false;
  for(const j of [c,c+cols]){
  if(j!==c)await waitMs(still?0:85);
  if(!active())return;
  const last=j===g.width-1;
  // On a reach the last reel holds 1.25s, as before the mobile rewrite, so 合意目前！ reads in full.
  if(last&&reach&&!still)await waitMs(1250);
  if(!active())return;
  windows[j].innerHTML=resting(reels[j]);
  windows[j].className='window locked'+(reels[j]===7?' red':'');
  mix.lock(j);
  if(!still)fx.lock(windows[j],j);
  if(j===c+cols){
   const from=before+Math.round(points*c/cols),to=before+Math.round(points*(c+1)/cols);
   mix.ping(c);countTo(live,from,to,420);
   feed11(g,windows[c],to,+hr(to)-+hr(from)>0?(+hr(to)-+hr(from)).toFixed(1):0);
   if(!still&&!(c===cols-1&&jackpot))reelFx11(windows[c],windows[j],tier>=2&&reels[c]===7&&reels[j]===7,null,tier<=1);
  }
  if(j===2&&reach&&!still){
   machine.classList.add('reach');
   board.textContent='全員賛成まであと１人！';
   windows.at(-1).querySelector('.rollingStrip').getAnimations().forEach(a=>a.playbackRate=.35);
   mix.reach();buzz([20,50,20]);
   headline(g,'climax','合意目前！','あと１人！');useSiren(3,.61);
  }
  }
 }
 g.stopping=false;g.stopWait=null;g.stopQueued=false;
 // With three taps a turn, a quick thumb may still be tapping while the answer lands:
 // the next turn can be reserved until this one has finished.
 g.paying=true;
 if(!g.queue)turnAction(g,g.reservable?'次を予約':'判定中…',g.reservable);
 if(awaken){
  await wake21(g,i,hit);
  if(!active())return;
  windows.forEach(w=>{w.innerHTML=resting(8)});
 }
 // Commit all six skill totals, IQ/EQ and the reply together. The journal can open mid-spin.
 if(hit.axes){g.iq+=hit.axes[0];g.eq+=hit.axes[1]}
 hit.gains.forEach((value,j)=>g.stats[j]+=value);
 const oldScore=g.score;
 g.log.push(hit);g.score+=points;g.combo=combo;g.bestCombo=Math.max(combo,g.bestCombo);g.boost=hit.remaining;
 const passed=oldScore<g.target&&g.score>=g.target,up=gradeOf(oldScore)<gradeOf(g.score);
 hit.up=up;
 const label=awaken?'地蔵覚醒':jackpot?'満場一致！':hit.blank?'地蔵化…':['沈黙…','珍回答','好印象！','キレキレ！'][tier];
 const answer=g.rounds[i].scene[tier+1];
 note10(['様子見','メモ中','好印象','高評価','二重丸'][tier],tier>=3);
 machine.className='machine landed t'+tier;
 board.innerHTML=`${label}<strong>＋${points}点</strong>`;
 $('.self-line b').textContent=combo>1?'あなた　好回答 '+combo+'連続':'あなた';
 // A streak chip by the score keeps a run of good answers in view (user's reference, 2026-12-17).
 {const live=$('.live');let chip=live.querySelector('.streak11');
  if(combo>1){if(!chip){chip=document.createElement('em');chip.className='streak11';live.append(chip)}
   chip.textContent=combo+'連続！';chip.classList.remove('up11');void chip.offsetWidth;chip.classList.add('up11');chip.dataset.hot=combo>=4?'1':''}
  else chip?.remove()}
 $('.self-line p').textContent=answer;
 $('.self-line').classList.add('answered');
 root.classList.toggle('hot',g.boost>0);
 root.classList.remove('spinning');
 updateGoal(g);
 // The columns already counted the score up a third at a time.
 countTo($('.live strong'),g.score,g.score,0);
 root.querySelector('.srOnly').textContent=answer+'　'+label+'、'+points+'点。人事評価'+hr(g.score);
 if(tier>=2)buzz(24);
 if(!awaken)mix.award(hit,up,passed);
 mix.mood(g.boost||i>=11?'rush':'battle');
 root.querySelector('.callout.climax')?.remove();
 if(jackpot){
  await unanimous17(g,winData17(g,'slot',i,answer,points));
  if(!active())return;
  // Let the table paint once on its own before the next work starts.
  await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
  if(!active())return;
 }
 if(g.demo){
  g.busy=g.paying=false;turnAction(g,'本番スタート！');return;
 }
 await collect(g,hit,i,passed);
}
function outcome(g){
 const {score,log,code,bestCombo}=g,pass=score>=g.target;
 const rank=letters[gradeOf(score,g)];
 const main=g.stats.indexOf(Math.max(...g.stats));
 const count=tier=>log.filter(r=>r.tier===tier).length;
 const title=
 log.some(h=>h.awaken)?'覚醒した地蔵':
 bestCombo>=10?'百発百中の天才':
 count(4)>=4?'歩く模範解答':
 count(0)>=8?'国宝級の地蔵':
 count(1)>=12?'珍回答の申し子':
 pass&&score-log.at(-1).points-g.reports.at(-1).bonus<g.target&&log.at(-1).tier>=3?'ラスト１分の英雄':
 score>=g.mode.goals[5]?'GDの裏ボス':
 pass&&count(0)>=4?'沈黙のスナイパー':
 bestCombo>=7?'無双ファシリ':
 count(2)>=13?'最強の２番手':
 pass&&count(4)>=3?'ひらめきの神':
 pass&&main===1?'共感の達人':
 pass&&main===2?'場の支配者':
 pass?'ロジックの鬼':
 count(0)>=5?'気配ゼロの忍者':
 count(4)?'一発屋の天才':
 '惜しい相槌職人';
 const index=highlight22(g,title);
 return {firm:g.accepted,offers:g.offers?.map(f=>f.id)||[],rating:hr(score),rank,title,iq:g.iq,eq:g.eq,pass,score,code,difficulty:g.difficulty,lead22:g.lead22,...feedback22(g,index),combo:bestCombo};
}
function finish(){
 if(game.root)curtain(game);fx.clear();mix.stop('all',true);
 const r=outcome(game);game.result=r;
 const fresh=!game.offerPreview&&!learned.includes(r.title);
 if(!game.offerPreview){
 earn(5);if(+r.rating>=100)earn(6);
 const rankKey='top7'+game.difficulty;
 save(rankKey,[r,...read(rankKey,[])].sort((a,b)=>b.score-a.score).slice(0,10));

 if(fresh){learned.push(r.title);save('titles',learned)}
 records=[r,...records].slice(0,5);save('records',records);
 save(game.difficulty?'sixHard':'sixEasy',Math.max(bestScore(game.difficulty),r.score));save('plays',read('plays',0)+1);
 if(r.pass)save('wins',read('wins',0)+1);
 }
 mix.result(r.pass);if(r.pass)useSiren(20,.71,.13);
 screen('result',`<canvas class="finalSky10"></canvas><section class="stage result review9 ${r.pass?'passed9':''}">
 <div class="reviewTopic9">${game.offerPreview?'演出デモ　':''}${game.info?.title||'GD'}　#${r.code}</div>
 <div class="reviewVerdict9">
  <div><h1${!r.pass&&r.firm!=null?' class="lone9h"':''}>${r.pass?'６社内定！':r.firm!=null?'1社しか受からなかった…':'選考敗退…'}</h1>
  ${r.pass?`<small>入社先　${firms9[r.firm].industry}</small><h2>${pretty9(firmName9(r.firm))}</h2>`:
   `${r.firm!=null?`<small class="lone9f">内定　${safeCompany(firmName9(r.firm))}</small>`:''}<span>６社内定まであと <b>${(+hr(game.target)-Number(r.rating)).toFixed(1)}</b></span>`}
  </div>
  <div class="rating9"><small>人事評価</small><strong>${r.rating}</strong><span>${+r.rating>=130?'MAX突破':r.rank+'ランク'}</span></div>
 </div>
 <div class="top27${topPct27(r)<1?' elite27':''}"><small>全プレイヤー中</small><b>${top27(r)}</b></div>
 <div class="sharing top9"><p>結果をシェアして拡散しよう！</p><button class="btn x" data-act="x"><svg width="17" height="17" viewBox="0 0 20 20"><path fill="currentColor" d="M1 1h5.8L19 19h-5.8zM3.7 2.5l10.4 15h2.2l-10.4-15z" fill-rule="evenodd"/><path stroke="currentColor" stroke-width="1.8" d="M2 19L9 11M11 9L18 1"/></svg>で結果をシェア</button><button class="btn" data-act="image">結果画像を保存</button></div>
 <div class="moment9">
  <div class="title9"><div>${sprite(0)}</div><div><small>${fresh?'NEW！　':''}あなたの称号</small><h2>${r.title}</h2></div></div>
  <p>${r.name}「${r.question}」</p>
  <strong>あなた「${r.quote}」</strong>
  <p class="feedback9"><span>人事のひとこと</span>${r.comment}</p>
 </div>
 ${game.offerPreview?'<button class="next9" data-act="backGallery">演出一覧へ</button>':
 `<button class="next9" data-act="again">同じ卓で再戦</button>
 <button class="other9" data-act="${game.difficulty?'hard':'start'}">別の卓で挑戦</button>`}
 <small class="fiction9">${offerNote}</small>
 <div class="panel report">
 <div class="final-score">GD合計 <b>${r.score}点</b> <i></i> 好回答 <b>${r.combo?r.combo+'連続':'なし'}</b></div>
 <div class="axes21"><div><span>IQ <small>論理</small></span><b>${r.iq}</b></div><div><span>EQ <small>協働</small></span><b>${r.eq}</b></div></div>
 <div class="attributes fiveSkills">${skillNames.slice(0,game.width).map((name,j)=>`<span class="s${j}">${skillIcons[j]}${name} <b>${game.stats[j]}</b></span>`).join('')}</div>
 ${game.reports.map(s=>`<div class="summaryTour">
  <div>発言 <b>${s.earned-(s.ex||0)-s.bonus}点</b></div><div>連打 <b>${s.bonus}点</b></div><div>人事質問 <b>${s.ex||0}点</b></div>
 </div>`).join('')}
 ${r.pass?`<div class="others9">ほかの内定先<br>${r.offers.filter(id=>id!==r.firm).map(id=>safeCompany(firmName9(id))).join(' ・ ')}</div>`:''}
 <button class="other9" data-act="book9">内定図鑑　${read('offerBook9',[]).length} / 500 ▶</button>
 </div>${table23(game,r)}${ranking23(game,r)}
 <button class="textlink" data-act="invite">同じ卓に友達を招待　#${r.code}</button>
 ${journalNav}<div class="row footlinks"><button class="textlink" data-act="titles">称号図鑑 ${learned.length}/${titles.length}</button><button class="textlink" data-act="home">タイトルへ戻る</button></div></section>`);
 final10(game,r);loadRanking23();
 if(r.pass&&!reduce()){confetti();fx.finale(true)}
 if(game.offerPreview){
  $('.result .sharing').remove();
  $('.result [data-act=invite]').remove()
 }
}
// Final screen: everyone at the last table side by side, with their 二つ名 and HR rating.
// Rivals' ratings are fixed per table code, so a rematch on the same table meets the same rivals.
function rivalScore23(g,id,k){
 let h=Number(g.code||0)*131+id*977+k*71;
 for(let i=0;i<3;i++)h=(h*1103515245+12345)%2147483648;
 const smart=analysts.includes(id)?140:0;
 return 640+h%620+smart+(g.difficulty?120:0)
}
function table23(g,r){
 if(!g.ids?.length)return '';
 const people=[{me:true,face:0,name:'あなた',type:lead22(g).name,alias:r.title,score:r.score},
  ...g.ids.slice(0,5).map((id,k)=>({face:id,name:nameOf23(id),type:'',alias:'',score:rivalScore23(g,id,k)}))]
  .map(p=>({...p,rating:+hr(p.score)})).sort((a,b)=>b.rating-a.rating);
 const top=Math.max(...people.map(p=>p.rating),130);
 return `<div class="panel table23"><h3>このGDの人事評価</h3>${people.map((p,i)=>`<div class="row23${p.me?' me23':''}">
 <span class="place23">${i+1}</span><span class="face23">${sprite(p.face)}</span>
 <span class="who23">${p.type?`<small>${p.type}</small>`:''}<b>${p.name}</b>${p.alias?`<em>「${p.alias}」</em>`:''}</span>
 <span class="meter23"><i style="--w:${(p.rating/top*100).toFixed(1)}%"></i><b>${p.rating.toFixed(1)}</b></span></div>`).join('')}</div>`
}
// National ranking (Cloudflare D1 behind /api/ranking). Practice and demo games are not sent.
function ranking23(g,r){
 const can=!g.offerPreview&&!g.demo&&!g.practice;
 const name=read('nick23','');
 return `<div class="panel ranking23"><h3>全国ランキング</h3>
 ${can?`<div class="entry23"><input maxlength="12" placeholder="ニックネーム" value="${name.replace(/"/g,'')}" aria-label="ニックネーム（12文字まで）"><button class="btn primary" data-act="submit23">登録する</button></div><p class="note23">名前・スコア・称号が全国ランキングに公開されます。</p>`:''}
 <div class="board23">読み込み中…</div></div>`
}
async function loadRanking23(mine){
 const box=$('.board23');if(!box)return;
 try{
  const res=await fetch('/api/ranking',{cache:'no-store'});
  if(!res.ok)throw 0;
  const {top,total}=await res.json();
  if(!box.isConnected)return;
  box.innerHTML=(mine?`<p class="mine23">あなたは <b>${mine.rank}位</b> ／ ${mine.total}人中</p>`:`<p class="mine23">登録 ${total}人</p>`)+
   (top.length?`<ol>${top.slice(0,10).map(e=>`<li><span>${e.name.replace(/[<>&]/g,'')}</span><small>${e.title.replace(/[<>&]/g,'')}</small><b>${Number(e.rating).toFixed(1)}</b></li>`).join('')}</ol>`:'<p>まだ誰も登録していません。一番乗りを狙おう！</p>')
 }catch{if(box.isConnected)box.textContent='ランキングを読み込めませんでした。'}
}
async function submit23(){
 const g=game,r=g?.result,input=$('.entry23 input'),button=$('[data-act=submit23]');
 if(!r||!input||g.ranked23)return;
 const name=input.value.normalize('NFKC').trim().slice(0,12);
 if(!name){input.focus();return}
 save('nick23',name);button.disabled=true;button.textContent='送信中…';
 try{
  const res=await fetch('/api/ranking',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({name,score:r.score,title:r.title,code:r.code,lead:g.lead22})});
  if(!res.ok)throw 0;
  g.ranked23=true;button.textContent='登録済み';input.disabled=true;
  loadRanking23(await res.json())
 }catch{button.disabled=false;button.textContent='もう一度送る'}
}
function confetti(){
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 for(let i=0;i<36;i++){
 let p=document.createElement('i');p.className='confetti';
 p.style.cssText='left:'+Math.random()*99+'%;background:'+['#ffda32','#fc70bd','#7cdaff','#a99bff'][i%4]+';animation-delay:'+Math.random()*.45+'s';
 app.append(p);setTimeout(()=>p.remove(),2600);
 }
}
const public19='';
function privatePreview(){
 return location.protocol==='file:'||/^(localhost|127\.0\.0\.1|0\.0\.0\.0|.*--preview\.chatgpt\.site)$/.test(location.hostname);
}
function shareText(){
 const r=game.result;
 const suffix='\n同じ卓に挑戦 → 卓コード '+game.code+'\n#GDバトルロワイヤル';
 const url=public19?'\n'+public19.replace('{code}',game.code):privatePreview()?'':'\n'+location.origin+location.pathname+'?table='+game.code+(game.difficulty?'&mode=hard':'');
 if(!r)return 'この５人とGD、あなたなら生き残れる？\n'+game.ids.map(id=>cast[id][0]).join('・')+'\n'+suffix+url;
 return caption10(r,url)
}
function invite(){
 modal('同じ卓で挑戦',`<div class="sharebox"><div class="kicker">GD #${game.code}</div><p>タイトル画面の「遊び方」から「${game.mode.jp}」を選んで卓コードを入力すると、同じ相手とお題で遊べます。回答は毎回ランダム！</p><textarea id="copytext" readonly rows="6"></textarea>
 <button class="btn primary" data-act="copy">招待文をコピー</button>${!public19&&privatePreview()?'<p class="fine">非公開版のため、招待文にURLは含まれません。相手にもゲーム本体が必要です。</p>':''}</div>`);
 $('#copytext').value=shareText();
}
async function copyText(){
 const field=$('#copytext');field.focus();field.select();
 try{await navigator.clipboard.writeText(field.value)}catch{if(!document.execCommand('copy'))return}
 $('[data-act="copy"]').textContent='コピーしました！';
}
async function resultImage(asFile=false){
 const g=game,r=g.result;
 const canvas=document.createElement('canvas'),c=canvas.getContext('2d');
 canvas.width=1200;canvas.height=900;
 const imgs=await Promise.all(['sky',...[0,...g.ids].map(id=>'p'+face22(id,g))].map(async key=>{const img=new Image();img.src=art[key];await img.decode();return img}));
 const yellow='#ffe137',white='#fff',ink='#100e35',pink='#ff799a',lav='#d6d1ff';
 await Promise.all([document.fonts.load('32px Dela','人事のひとこと'),document.fonts.load('32px Pixel'),document.fonts.load('900 32px Zen','自分')]);
 function text(s,x,y,sz,color=white,font='Dela',align='center',max=1150){
 c.fillStyle=color;c.font=(font==='Zen'?'900 ':'')+sz+'px '+font;c.textAlign=align;c.fillText(s,x,y,max)
 }
 function rect(x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h)}
 c.drawImage(imgs[0],0,0,1200,900);rect(0,0,1200,900,'#0b09344d');
 text('GDバトルロワイヤル',55,82,47,yellow,'Dela','left');text('GD #'+r.code,1145,79,28,white,'Pixel','right');
 {const t=top27(r);c.font='54px Dela';const w=Math.min(300,c.measureText(t).width)+40;rect(715-w/2,33,w,68,pink);rect(720-w/2,38,w-10,58,ink);text(t,715,88,54,yellow,'Dela','center',300)}
 if(r.pass){
 const glow=c.createLinearGradient(0,0,1200,600);
 ['#ff5598','#fff762','#63fff6','#c178ff','#fff88e'].forEach((col,i)=>glow.addColorStop(i/4,col));
 rect(39,116,1122,487,glow);
 for(let i=0;i<34;i++){c.save();c.translate(18+i*35,610+i%4*51);c.rotate(i*2.4);rect(-4,-9,9,18,['#ffde4c','#49ffee','#ff62ae'][i%3]);c.restore()}
 }
 rect(50,127,1100,465,lav);rect(56,133,1088,453,ink);
 const player=imgs[1],pw=386*player.naturalWidth/player.naturalHeight;c.drawImage(player,204.5-pw/2,165,pw,386);
 text(r.pass?'ゲームで６社内定！':r.firm!=null?'1社しか受からなかった…':'選考敗退…',594,225,46,r.pass?yellow:pink);
 text('RANK',979,174,20,lav,'Pixel');text(r.rank,979,246,r.rank==='SSS'?48:59,r.pass?yellow:pink,'Pixel');
 text(r.firm!=null?firmName9(r.firm):r.title,726,305,55,white,'Dela','center',800);
 text('人事評価 '+r.rating+'　'+(r.pass?r.title:'あと'+(+hr(g.target)-Number(r.rating)).toFixed(1)),720,361,36,yellow,'Dela','center',800);
 for(const [x,label,amount,color] of [[334,'IQ  論理',r.iq,'#56eaff'],[728,'EQ  協働',r.eq,'#ff88ca']]){
  rect(x,384,380,66,'#241d52');rect(x,445,380,5,color);
  text(label,x+23,428,31,white,'Zen','left',165);
  text(String(amount),x+352,432,43,color,'Dela','right',163)
 }
 text('人事からのひとこと：'+r.comment,720,500,34,lav,'Zen','center',780);
 text('自分「'+r.quote+'」',720,557,38,'#69fff0','Zen','center',780);
 imgs.slice(2).forEach((img,i)=>{const w=img.naturalWidth/img.naturalHeight*190;c.drawImage(img,180+210*i-w/2,610,w,190)});
 rect(0,822,1200,78,ink);text('あなたはこのメンツのGD、突破できますか？？',600,873,33,yellow);
 if(asFile)return new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(new File([b],'GD-'+r.code+'.png',{type:'image/png'})):reject(),'image/png'));
 const a=document.createElement('a');a.href=canvas.toDataURL('image/png');a.download='GD-'+g.code+'-'+r.rank+'.png';a.click();
}
function leave(){
 if(game?.demo||screenName==='gallery'){home();return}
 if(['battle','mash','recap','exam11','offers'].includes(screenName))modal('タイトルに戻る？','<p>進行中の議論は終了します。</p><div class="sharing"><button class="btn" data-act="quit">戻る</button><button class="btn primary" data-act="close">続ける</button></div>');
 else{home()}
}
function post9(){return shareText()}
function library(){
 modal('記録と図鑑',`<div class="libraryMenu">${journalNav}
 <button class="btn" data-act="history">戦績と卓コード</button>
 <button class="btn" data-act="titles">称号図鑑</button></div>`);
}
const actions={library,cancelQueue,submit23,wakeList21,tryWake21,topicsList18,tryTopic18,winList17,testWin17,list16,preview16,exList11,tryEx11,details11,exTap11,quotes,medals,boards,volleyList:()=>repertoire(false),voteList:()=>repertoire(true),
 tryVolley:async n=>{
  popup.close();const g=game=table('2029');g.demo=true;
  screen('volleyDemo','');mix.mood('rush');
  await speech7(g,{tier:3,extra:0,points:36},n,n);
  if(game===g&&screenName==='volleyDemo'){home();repertoire(false)}
 },
 tryVote:n=>{previewBonus(0,false,n);game.votePreview=true},
 book9,pick9,accept9,sheet9,lone9:()=>{if(game?.lone){game.lone=false;finish()}},shows9,endingDemo:endPreview9,offerDemo:tryOffer9,
 feverDemo:async n=>{
 popup.close();const g=game=table('2029');g.demo=true;
 screen('feverDemo','');mix.mood('rush');
 g.ids=g.groups[0].ids;await feverIntro(g,{remaining:2},Number.isInteger(n)?n:0);
 if(game===g&&screenName==='feverDemo'){home();shows9(0)}
},
 sound:mix.toggle,demo,settings,gallery,backGallery,advance,guestDemo,practice:()=>previewBonus(),pulseDemo:()=>previewBonus(0,false,true),voteMax:()=>previewBonus(0,false,false,true),showEnd:id=>previewBonus(id,true),preview:id=>previewOne(id),previewAll:()=>previewOne(0,true),audition:n=>{if(!sound)mix.toggle();mix.stop();mix.duck(.29,n===10?2:n===20?2.8:4);if(n)useSiren(n,.78);else mix.cue('barrage',.86,0,'audition')},sample:()=>{if(!sound)mix.toggle();mix.stop();mix.cue('climb',.72);mix.cue('vHeat',1,.14)},
 titles:showTitles,home:leave,quit:()=>{popup.close();home()},help,history,collection,detail,close:()=>popup.close(),
 // Only the home screen already shows the お題. Playing again from anywhere else opens with the big お題 reveal (user, 2026-12-18).
 start:()=>begin(screenName==='home'?homeCode23:undefined,false,0,screenName==='home'),hard:()=>begin(undefined,false,1,screenName==='home'),spin,
 again:()=>begin(game.code,false,game.difficulty,false),replay:id=>begin(codeOf(id%10000),false,Number(id>=10000)),invite,copy:copyText,
 x:tweet19,share19,native19,
 image:()=>resultImage().catch(()=>toast('画像を作成できませんでした。'))
};
document.addEventListener('click',event=>{
 const button=event.target.closest('button[data-act]');
 if(!button)return;
 const {act,id}=button.dataset;
 if(act!=='sound')mix.unlock();
 if(!['sound','spin','demo','sample','audition','hard','start','again','replay','advance','preview','previewAll'].includes(act))mix.cue('select',.53);
 actions[act](Number(id));
});
popup.addEventListener('click',e=>{
 if(e.target===popup){
 const b=popup.getBoundingClientRect();
 if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)popup.close();
 }
});
popup.addEventListener('submit',e=>{
 e.preventDefault();let code=$('#code').value.normalize('NFKC');
 if(/^\d{4}$/.test(code)){mix.unlock();begin(code,false,+$('#entryMode').value)}
});
document.addEventListener('keydown',e=>{
 if(e.isComposing||e.altKey||e.ctrlKey||e.metaKey||popup.open)return;
 if(e.repeat){
  if([' ','Enter'].includes(e.key)&&!e.target.closest('input,textarea'))e.preventDefault();
  return;
 }
 if(e.target.closest('button,input,textarea,select,a'))return;
 if(game?.speedCut&&[' ','Enter'].includes(e.key)){e.preventDefault();game.speedCut();return}
 if(screenName==='exam11'&&[' ','Enter'].includes(e.key)){e.preventDefault();exTap11();return}
 if(screenName==='mash'&&[' ','Enter'].includes(e.key)){e.preventDefault();game.mash.tap(e);return}
 if(e.key==='Enter'||e.key===' '){e.preventDefault();$('.start,.drive,.onward')?.click()}
});
const challenge=new URLSearchParams(location.search).get('table');
if(/^\d{4}$/.test(challenge))begin(challenge,false,Number(new URLSearchParams(location.search).get('mode')==='hard'));

if(screenName==='home'){
 const demoSection=new URLSearchParams(location.search).get('demo');
 if(demoSection==='wake')wakeList21();else if(demoSection==='topics')topicsList18();else if(demoSection==='unanimous')winList17();else if(demoSection==='interrupt')list16();else if(demoSection==='ex')exList11();else if(demoSection==='words'||demoSection==='vote')repertoire(demoSection==='vote');
 else if(demoSection==='effects')gallery();
 else if(demoSection==='offer')modal('内定演出デモ','<p>人事評価 130.0　６社から入社先を選べます。</p><button class="btn primary" data-act="offerDemo" data-id="4">内定発表を再生 ▶</button>');
 else if(demoSection==='book')book9();
 else if(demoSection==='fever')shows9(0);
 else if(demoSection==='round')shows9(1)
}
