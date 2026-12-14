import {outline, transform, contain, solve} from './wordmark-physics.js?v=1';
(() => {
  const title=document.getElementById('hero-title');
  const originals=[...title?.querySelectorAll('.title-line > svg')||[]];
  if(originals.length!==2)return;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const NS='http://www.w3.org/2000/svg', pointers=new Map(), words=['#jacksander','superstar®'];
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const view=()=>({w:window.visualViewport?.width||innerWidth,h:window.visualViewport?.height||innerHeight,left:window.visualViewport?.offsetLeft||0,top:window.visualViewport?.offsetTop||0});
  const element=(tag,attrs={})=>{const n=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,String(v));return n};
  let active=false,burst=false,resetting=false,drag=null,pinch=null,moved=false,mark=null,pieces=[];
  let quiet=0;
  const rad=Math.PI/180;
  const viewport=()=>{
    const v=view();
    return {...v,left:v.left+1,top:v.top+1,right:v.left+v.w-1,bottom:v.top+v.h-1};
  };
  let frame=0,previous=0,idle=0,resetTimer=0,audio=null,lastSound=0,lastScroll=scrollY;
  const soundBuffers={},soundLoads={},soundBytes={},soundFetches={},soundRetryAfter={};let squeezeSource=null,squeezeGain=null,squeezeFallback=false,resuming=null,output=null,mediaSink=null,effectsPlayer=null,mediaPending=null,directOutput=false,previousSession=null,audioActive=false;
  function prefetchSound(name){
    if(soundBytes[name])return Promise.resolve(soundBytes[name]);
    if(soundFetches[name])return soundFetches[name];
    if(performance.now()<(soundRetryAfter[name]||0))return Promise.resolve(null);
    const early=window.__heroSoundPreload?.[name];if(early)delete window.__heroSoundPreload[name];
    const request=early||fetch(`/assets/wordmark-sounds/${name}.mp3`).then(r=>r.ok?r.arrayBuffer():null);
    soundFetches[name]=request.then(bytes=>{if(!bytes)throw new Error('sound unavailable');return soundBytes[name]=bytes}).catch(()=>{soundRetryAfter[name]=performance.now()+4000;return null}).finally(()=>{delete soundFetches[name]});
    return soundFetches[name];
  }
  function loadSound(name){
    if(soundBuffers[name])return Promise.resolve(soundBuffers[name]);
    if(soundLoads[name])return soundLoads[name];
    if(!audio)return Promise.resolve(null);
    const context=audio;
    soundLoads[name]=prefetchSound(name).then(bytes=>bytes?context.decodeAudioData(bytes.slice(0)):null).then(buffer=>{if(buffer)soundBuffers[name]=buffer;return buffer}).catch(()=>{if(context===audio&&context.state!=='closed')soundRetryAfter[name]=performance.now()+4000;return null}).finally(()=>{delete soundLoads[name]});
    return soundLoads[name];
  }
  // Fetch while the page loads; decode only after a gesture creates the audio context.
  prefetchSound('pop');prefetchSound('squeeze');
  function resumeAudio(){if(!audio)return Promise.resolve(false);if(audio.state==='running')return Promise.resolve(true);if(!resuming){try{resuming=audio.resume().then(()=>audio.state==='running').catch(()=>false).finally(()=>{resuming=null})}catch{return Promise.resolve(false)}}return resuming}
  function createAudio(){
    if(audio&&audio.state!=='closed')return;
    effectsPlayer?.pause();effectsPlayer?.remove();
    audio=new (window.AudioContext||window.webkitAudioContext)({latencyHint:'interactive'});
    output=audio.createGain();mediaSink=null;effectsPlayer=null;mediaPending=null;directOutput=false;resuming=null;
    squeezeSource=squeezeGain=null;squeezeFallback=false;
    try{
      // The effects themselves travel through an unmuted media element. A short
      // silent clip cannot keep iOS's media route open for a separate Web Audio graph.
      mediaSink=audio.createMediaStreamDestination();output.connect(mediaSink);
      effectsPlayer=document.createElement('audio');effectsPlayer.hidden=true;
      effectsPlayer.dataset.heroAudio='';effectsPlayer.setAttribute('playsinline','');
      effectsPlayer.setAttribute('aria-hidden','true');effectsPlayer.preload='auto';
      effectsPlayer.srcObject=mediaSink.stream;document.body.append(effectsPlayer);
    }catch{output.connect(audio.destination);directOutput=true}
  }
  function playEffects(){
    if(!effectsPlayer||mediaPending||!effectsPlayer.paused)return;
    const player=effectsPlayer,context=audio;
    try{
      // Call play synchronously inside touchstart, not after fetch/decode/resume.
      mediaPending=Promise.resolve(player.play()).then(()=>{
        if(context!==audio||!audioActive)return;
        if(directOutput){output.disconnect(audio.destination);directOutput=false}
        resumeAudio();
      }).catch(()=>{
        if(context===audio&&audioActive&&!directOutput){output.connect(audio.destination);directOutput=true}
      }).finally(()=>{if(context===audio)mediaPending=null});
    }catch{if(!directOutput){output.connect(audio.destination);directOutput=true}}
  }
  function stopAudio(){
    audioActive=false;stopSqueeze();effectsPlayer?.pause();
    // Release playback focus when the toy resets or the page is hidden.
    try{if(previousSession!==null&&navigator.audioSession?.type==='playback')navigator.audioSession.type=previousSession}catch{}
    previousSession=null;
  }
  function audioReady(){
    try{
      createAudio();audioActive=true;
      try{if(navigator.audioSession){previousSession??=navigator.audioSession.type;navigator.audioSession.type='playback'}}catch{}
      playEffects();resumeAudio();loadSound('squeeze');loadSound('pop');
    }catch{}
  }
  function playSample(buffer,volume){if(!audio||!buffer)return;if(audio.state!=='running'){const requested=performance.now();resumeAudio().then(ok=>{if(ok&&performance.now()-requested<2500)playSample(buffer,volume)});return}const source=audio.createBufferSource(),gain=audio.createGain();source.buffer=buffer;gain.gain.value=volume;source.connect(gain).connect(output);source.onended=()=>{source.disconnect();gain.disconnect()};source.start()}
  function stopSqueeze(){if(!squeezeSource)return;const source=squeezeSource,gain=squeezeGain;squeezeSource=squeezeGain=null;squeezeFallback=false;try{gain.gain.setTargetAtTime(.0001,audio.currentTime,.015);source.stop(audio.currentTime+.06)}catch{}}
  function squeezeSound(amount,moving){
    if(!audio||audio.state!=='running'||amount<4||(burst&&!drag)){stopSqueeze();return}
    const buffer=soundBuffers.squeeze;
    if(!buffer&&performance.now()>=(soundRetryAfter.squeeze||0))loadSound('squeeze');
    const level=Math.min(1,amount/Math.max(30,drag.body.h*.51)),now=audio.currentTime;
    if(buffer&&squeezeSource&&squeezeFallback)stopSqueeze();
    if(!squeezeSource){const source=buffer?audio.createBufferSource():audio.createOscillator(),gain=audio.createGain();if(buffer){source.buffer=buffer;source.loop=true}else source.type='triangle';gain.gain.value=.0001;source.connect(gain).connect(output);source.onended=()=>{source.disconnect();gain.disconnect();if(squeezeSource===source){squeezeSource=null;squeezeGain=null;squeezeFallback=false}};source.start();squeezeSource=source;squeezeGain=gain;squeezeFallback=!buffer}
    if(squeezeFallback)squeezeSource.frequency.setTargetAtTime(210+level*180,now,.045);else squeezeSource.playbackRate.setTargetAtTime(.99+level*.42,now,.045);
    squeezeGain.gain.setTargetAtTime(squeezeFallback ? .025+level*.02 : (moving ? .27 : .16)+level*.14,now,.03);
  }
  function sound(kind,intensity=1){
    if(!audio)return;
    if(kind==='pop'){stopSqueeze();if(soundBuffers.pop)playSample(soundBuffers.pop,.65);else{loadSound('pop');synthPop()}return}
    if(audio.state!=='running'){const requested=performance.now();resumeAudio().then(ok=>{if(ok&&active&&performance.now()-requested<450)sound(kind,intensity)});return}if(performance.now()-lastSound<85)return;lastSound=performance.now();const t=audio.currentTime,o=audio.createOscillator(),g=audio.createGain(),duration=.086;
    o.type='sine';o.frequency.setValueAtTime(322,t);o.frequency.exponentialRampToValueAtTime(101,t+duration);g.gain.setValueAtTime(.065*Math.min(1,.55+intensity*.12),t);g.gain.exponentialRampToValueAtTime(.0001,t+duration);o.connect(g).connect(output);o.onended=()=>{o.disconnect();g.disconnect()};o.start(t);o.stop(t+duration+.005);
  }
  function synthPop(){if(!audio)return;if(audio.state!=='running'){resumeAudio().then(ok=>{if(ok&&active)synthPop()});return}const now=audio.currentTime,o=audio.createOscillator(),g=audio.createGain();o.type='triangle';o.frequency.setValueAtTime(330,now);o.frequency.exponentialRampToValueAtTime(65,now+.12);g.gain.setValueAtTime(.14,now);g.gain.exponentialRampToValueAtTime(.0001,now+.16);o.connect(g).connect(output);o.onended=()=>{o.disconnect();g.disconnect()};o.start(now);o.stop(now+.17)}
  function activity(){clearTimeout(idle);idle=setTimeout(()=>{if(drag||pinch||pointers.size){activity();return}reset()},10000)}
  function stop(){cancelAnimationFrame(frame);frame=0;previous=0}
  function start(){if(!frame&&active&&(!reduced.matches||drag)){previous=0;frame=requestAnimationFrame(tick)}}
  // Trace at a fixed resolution regardless of device pixel ratio. SVG and
  // canvas use the same font, baseline and horizontal scale for every glyph.
  const family='Helvetica Neue, Helvetica, Arial, sans-serif';
  const cache=new Map();
  function glyph(char,weight){
    const key=weight+char;
    if(cache.has(key))return cache.get(key);
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=160;
    const ctx=canvas.getContext('2d');
    ctx.font=weight+' 100px '+family;ctx.textAlign='center';
    ctx.fillText(char,80,110);
    const data=ctx.getImageData(0,0,160,160).data,points=[];
    for(let row=0;row<160;row++){
      let left=160,right=-1;
      for(let col=0;col<160;col++)if(data[(row*160+col)*4+3]>64){
        left=Math.min(left,col);right=col;
      }
      if(right>=0)points.push({x:left-80,y:row-110},{x:right+1-80,y:row-109});
    }
    const width=ctx.measureText(char).width;
    const hull=points.length?outline(points):[{x:-width/2,y:-70},{x:width/2,y:-70},{x:width/2,y:0},{x:-width/2,y:0}];
    const result={width,hull};
    cache.set(key,result);return result;
  }

  function createBody(parts,x,y,w,h,angle,whole=false){
    const node=element('svg',{class:whole?'hero-play-object':'hero-play-piece',width:w,height:h,overflow:'visible','aria-hidden':true});
    for(const g of parts){
      g.node=element('text',{'font-family':family,'font-size':g.size,'font-weight':g.weight,fill:'white','text-anchor':'middle'});
      g.node.textContent=g.char;
      g.points=g.ink.hull.map(({x,y})=>({dx:x*g.size*g.ratio/100,dy:y*g.size/100}));
      node.append(g.node);
    }
    // Small loose symbols get a finger-sized target without affecting contact.
    if(parts.length===1 && (w<30 || h<30)){
      const width=Math.max(30,w),height=Math.max(30,h);
      node.prepend(element('rect',{x:(w-width)/2,y:(h-height)/2,width,height,fill:'transparent'}));
    }
    const body={node,parts,x,y,w,h,angle,whole,vx:0,vy:0,omega:0,bend:0,rate:0,squash:0,impact:0,scale:1,zoom:1};
    node.addEventListener('pointerdown',event=>{if(event.pointerType!=='touch')down(event,body)});
    node.addEventListener('dragstart',e=>e.preventDefault());
    document.body.append(node);
    return body;
  }

  function layout(p,v){
    const sx=1+p.squash*.32,sy=1-p.squash;
    for(const g of p.parts){
      const slope=2*p.bend*(1-2*g.t)/g.span;
      g.rotation=Math.atan(slope);
      g.curve=2*p.bend*g.t*(1-g.t);
      const c=Math.cos(g.rotation),s=Math.sin(g.rotation);
      for(const q of g.points){
        q.u=(g.x+c*q.dx-s*q.dy)*sx;
        q.v=(g.y+g.curve+s*q.dx+c*q.dy)*sy;
      }
    }
    transform(p);
    // Preserve the center when rotating a long word in a short viewport.
    p.scale=Math.min(p.zoom,(v.w-2)/Math.max(1,p.right-p.left),(v.h-2)/Math.max(1,p.bottom-p.top));
    if(p.scale!==1){
      for(const g of p.parts)for(const q of g.points){q.u*=p.scale;q.v*=p.scale}
      transform(p);
    }
    const width=p.w*p.scale,height=p.h*p.scale;
    p.im=drag?.body===p?0:1/clamp(Math.sqrt(width*height)/70,.35,5);
    p.ii=p.im*12/Math.max(1,width*width+height*height);
  }

  function paint(p){
    const sx=p.scale*(1+p.squash*.32),sy=p.scale*(1-p.squash);
    p.node.style.transform=`translate3d(${p.x}px,${p.y}px,0) rotate(${p.angle}rad) scale(${sx},${sy}) translate(${-p.w/2}px,${-p.h/2}px)`;
    if(p.drawnBend===p.bend)return;
    p.drawnBend=p.bend;
    for(const g of p.parts)g.node.setAttribute('transform',`translate(${p.w/2+g.x} ${p.h/2+g.y+g.curve}) rotate(${g.rotation/rad}) scale(${g.ratio} 1)`);
  }

  function makeOverlay(){
    const boxes=originals.map(n=>n.getBoundingClientRect());
    const left=Math.min(...boxes.map(r=>r.left)),top=Math.min(...boxes.map(r=>r.top));
    const w=Math.max(...boxes.map(r=>r.right))-left,h=Math.max(...boxes.map(r=>r.bottom))-top;
    const parts=[];
    boxes.forEach((line,i)=>{
      const weight=i===0?700:300,size=line.height*1.09,spacing=-size*.035;
      const chars=[...words[i]].map(char=>{
        const ink=glyph(char,weight),fontSize=char==='®'?size*.32:size;
        return {char,weight,ink,size:fontSize,width:ink.width*fontSize/100};
      });
      const span=line.width-line.height*.32;
      const ratio=span/(chars.reduce((sum,g)=>sum+g.width+spacing,0)-spacing);
      let cursor=0;
      for(const g of chars){
        const t=(cursor+g.width/2)*ratio/span;
        const group=g.char==='#'||g.char==='®'?g.char:i?'superstar':'jacksander';
        parts.push({...g,ratio,t,span,group,x:line.left-left-w/2+line.height*.16+span*t,
          y:line.top-top-h/2+line.height*.86-(g.char==='®'?size*.46:0)});
        cursor+=g.width+spacing;
      }
    });
    measureControls();
    mark=createBody(parts,left+w/2,top+h/2,w,h,0,true);
    pieces=[mark];active=true;
    const v=viewport();layout(mark,v);contain(mark,v);paint(mark);
    originals.forEach(n=>{n.style.opacity='0';n.style.pointerEvents='none'});
    activity();
  }
  function reset(immediate=false){
    stopAudio();if(!active||resetting&&!immediate)return;
    stop();clearTimeout(idle);
    if(!immediate&&!reduced.matches){
      resetting=true;
      for(const p of pieces)p.node.animate([{opacity:1},{opacity:0}],{duration:300,easing:'ease-out',fill:'forwards'});
      resetTimer=setTimeout(()=>{
        reset(true);
        originals.forEach(n=>n.animate([{opacity:0},{opacity:1}],{duration:300,easing:'ease-out'}));
      },300);return;
    }
    clearTimeout(resetTimer);document.querySelectorAll('.hero-pop-spark').forEach(n=>n.remove());
    pieces.forEach(p=>p.node.remove());pieces=[];
    originals.forEach(n=>{n.style.removeProperty('opacity');n.style.removeProperty('pointer-events')});
    active=burst=resetting=moved=false;drag=pinch=mark=null;pointers.clear();quiet=0;
  }
  function popBurst(cx,cy){
    if(reduced.matches)return;
    const v=view();cx=clamp(cx,v.left,v.left+v.w);cy=clamp(cy,v.top,v.top+v.h);
    for(let i=0;i<8;i++){
      const spark=document.createElement('span'),theta=i*Math.PI/4+.13,dist=22+(i%3)*5;
      spark.className='hero-pop-spark';spark.style.left=cx+'px';spark.style.top=cy+'px';if(i===1||i===5)spark.classList.add('is-red');document.body.append(spark);
      const anim=spark.animate([{opacity:.8,transform:`translate(-50%,-50%) rotate(${theta}rad) translateX(5px) scaleX(.55)`},{opacity:0,transform:`translate(-50%,-50%) rotate(${theta}rad) translateX(${dist}px) scaleX(1)`}],{duration:330+(i%3)*25,easing:'cubic-bezier(.1,.7,.2,1)'});
      anim.onfinish=()=>spark.remove();anim.oncancel=()=>spark.remove();
    }
  }
  function split(p,v){
    sound('pop',1.5);popBurst(drag.lastX,drag.lastY);stopSqueeze();
    drag=pinch=null;pointers.clear();burst=true;
    const groups=p.whole?['#','jacksander','superstar','®'].map(name=>p.parts.filter(g=>g.group===name)):p.parts.map(g=>[g]);
    const c=Math.cos(p.angle),s=Math.sin(p.angle);
    const children=groups.map((group,i)=>{
      // Split in the parent's local coordinates, then rotate back into the
      // viewport. A bent word keeps its curve until its spring unwinds.
      const single=group.length===1,rotation=single?group[0].rotation:0;
      const points=group.flatMap(g=>g.points.map(q=>({
        u:(g.x+q.dx)*p.scale,v:(g.y+q.dy)*p.scale
      })));
      const left=Math.min(...points.map(q=>q.u)),right=Math.max(...points.map(q=>q.u));
      const top=Math.min(...points.map(q=>q.v)),bottom=Math.max(...points.map(q=>q.v));
      const dx=(left+right)/2,dy=(top+bottom)/2,w=right-left,h=bottom-top;
      let cx=dx,cy=dy;
      if(single){
        const g=group[0],u=dx-g.x*p.scale,v=dy-g.y*p.scale;
        cx=g.x*p.scale+u*Math.cos(rotation)-v*Math.sin(rotation);
        cy=(g.y+g.curve)*p.scale+u*Math.sin(rotation)+v*Math.cos(rotation);
      }
      const parts=group.map(g=>{
        const x=g.x*p.scale-dx,y=g.y*p.scale-dy;
        const t=single ? .5 : clamp(x/w+.5,0,1);
        return {...g,size:g.size*p.scale,t,span:w,x,y};
      });
      const child=createBody(parts,p.x+c*cx-s*cy,p.y+s*cx+c*cy,w,h,p.angle+rotation);
      child.bend=single?0:p.bend*p.scale;
      const direction=(i-(groups.length-1)/2)/(groups.length/2);
      const outward=single?direction*.92:dx/p.w*.8, lift=single?-.38-Math.random()*.32:dy/p.h*.95;
      child.vx=c*outward-s*lift+p.vx*.12;
      child.vy=s*outward+c*lift-.21;
      child.omega=direction*.0019;
      layout(child,v);contain(child,v);paint(child);
      return child;
    });
    p.node.remove();pieces.splice(pieces.indexOf(p),1,...children);
    if(p.whole)mark=null;
    activity();
  }

  function spring(p,target,dt){
    if(p.parts.length===1)return;
    p.rate+=((target-p.bend)*.00076-p.rate*.033)*dt;
    p.bend+=p.rate*dt;
    if(!target&&Math.abs(p.bend)<.025&&Math.abs(p.rate)<.002)p.bend=p.rate=0;
  }

  function settleReduced(){
    stop();const v=viewport(),placed=[];
    for(const p of pieces){
      p.angle=p.omega=p.vx=p.vy=p.squash=p.bend=p.rate=0;
      layout(p,v);contain(p,v);p.y+=v.bottom-p.bottom;transform(p);
      for(const other of placed)if(p.left<other.right&&p.right>other.left&&p.bottom>other.top){
        p.y+=other.top-p.bottom;transform(p);
      }
      contain(p,v);placed.push(p);paint(p);
    }
  }

  function positionHeld(p,v,dt){
    const d=drag;
    const x=d.lastX-d.dx,y=d.lastY-d.dy;
    const beforeX=p.x,beforeY=p.y;
    // Sweep through neighbouring pieces even when pointer events arrive far apart.
    const distance=Math.hypot(x-p.x,y-p.y);
    const move=p.whole ? 1 : Math.min(1,dt*3/Math.max(.01,distance));
    p.x+=(x-p.x)*move;p.y+=(y-p.y)*move;
    layout(p,v);contain(p,v);
    d.overX=x-clamp(x,v.left+p.x-p.left,v.right+p.x-p.right);
    d.overY=y-clamp(y,v.top+p.y-p.top,v.bottom+p.y-p.bottom);
    p.vx=(p.x-beforeX)/dt;p.vy=(p.y-beforeY)/dt;
    const limit=p.h*(p.whole ? .42 : .7);
    spring(p,clamp((d.overY*.8+d.overX*.35+p.vy*13)/p.scale,-limit,limit),dt);
    layout(p,v);contain(p,v);
  }

  function tick(now){
    frame=0;
    if(!active||resetting||pinch)return;
    const dt=previous?clamp(now-previous,1,48):16;previous=now;
    const v=viewport(),steps=Math.ceil(dt/5),step=dt/steps;
    const scene=obstacles.length && (burst || !drag) ? pieces.concat(obstacles) : pieces;
    for(let i=0;i<steps;i++){
      for(const p of pieces){
        p.impact=0;
        if(drag?.body===p){positionHeld(p,v,step);continue}
        p.vy+=.00155*step;p.x+=p.vx*step;p.y+=p.vy*step;p.angle+=p.omega*step;
        p.vx*=Math.exp(-step*.00068);p.omega*=Math.exp(-step*.00095);
        p.squash*=Math.exp(-step*.019);
        if(p.squash<.0005)p.squash=0;
        spring(p,0,step);layout(p,v);
      }
      solve(scene,v);
      for(const p of pieces){
        if(drag?.body===p)continue;
        p.omega=clamp(p.omega,-.009,.009);
        if(p.impact>.25){
          sound('bounce',p.impact);
          p.squash=Math.max(p.squash,Math.min(.105,p.impact*.09));
        }
      }
    }
    if(drag){
      const d=drag,p=d.body,pressure=Math.max(Math.abs(d.overX),Math.abs(d.overY));
      squeezeSound(pressure,now-d.time<120);
      if(p.parts.length>1&&pressure>Math.max(25,p.h*p.scale*.48)){
        d.charge ||= now;
        if(now-d.charge>=900)split(p,v);
      }else d.charge=0;
    }
    let moving=!!drag;
    for(const p of pieces){
      paint(p);
      const speed=Math.hypot(p.vx,p.vy)+Math.abs(p.omega)*Math.max(p.w,p.h)*p.scale/2;
      if(speed>.018||p.squash||p.bend)moving=true;
    }
    quiet=moving?0:quiet+dt;
    if(quiet<160)frame=requestAnimationFrame(tick);
    else{
      for(const p of pieces)p.vx=p.vy=p.omega=0;
      previous=quiet=0;
    }
  }

  function grip(id,point,body,time){
    const rect=body||originals[0].getBoundingClientRect();
    drag={id,body,dx:point.x-rect.x,dy:point.y-rect.y,lastX:point.x,lastY:point.y,time,charge:0,overX:0,overY:0,vx:0,vy:0};
    if(body){
      body.node.classList.add('is-held');
      body.vx=body.vy=body.omega=0;
    }
  }

  function down(event,body){
    if(resetting||event.button!==0||pointers.size>=2||pointers.has(event.pointerId))return;
    if(pointers.size&&(!drag||burst))return;
    audioReady();activity();event.preventDefault();
    // Keep receiving a mouse/pen release outside the lettering or window.
    if(event.pointerType)event.currentTarget.setPointerCapture?.(event.pointerId);
    const point={x:event.clientX,y:event.clientY};
    pointers.set(event.pointerId,point);
    if(pointers.size===1){
      moved=!!body;
      grip(event.pointerId,point,body,event.timeStamp);
      if(body)start();
      return;
    }
    stopSqueeze();stop();
    if(!mark)makeOverlay();
    moved=true;
    const [a,b]=pointers.values();
    pinch={distance:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y)),scale:mark.scale,
      dx:mark.x-(a.x+b.x)/2,dy:mark.y-(a.y+b.y)/2,angle:Math.atan2(b.y-a.y,b.x-a.x),time:event.timeStamp};
    drag=null;
  }
  function move(event){
    if(!pointers.has(event.pointerId)||resetting)return;
    event.preventDefault();
    if(audio&&audio.state!=='running')resumeAudio();
    const point={x:event.clientX,y:event.clientY};
    pointers.set(event.pointerId,point);
    if(pinch){
      const [a,b]=pointers.values(),theta=Math.atan2(b.y-a.y,b.x-a.x);
      const diff=theta-pinch.angle,delta=Math.atan2(Math.sin(diff),Math.cos(diff));
      mark.angle+=delta;
      mark.omega=mark.omega*.65+clamp(delta/Math.max(8,event.timeStamp-pinch.time),-.004,.004)*.35;
      pinch.angle=theta;pinch.time=event.timeStamp;
      mark.zoom=clamp(pinch.scale*Math.hypot(a.x-b.x,a.y-b.y)/pinch.distance,.35,1.45);
      mark.x=pinch.dx+(a.x+b.x)/2;mark.y=pinch.dy+(a.y+b.y)/2;
      const v=viewport();layout(mark,v);contain(mark,v);paint(mark);activity();return;
    }
    const d=drag;
    if(!d||d.id!==event.pointerId)return;
    if(!moved){
      if(Math.hypot(point.x-d.lastX,point.y-d.lastY)<=6)return;
      makeOverlay();moved=true;d.body=mark;mark.node.classList.add('is-held');
      d.dx-=mark.w/2;d.dy-=mark.h/2;
    }
    const dt=Math.max(8,event.timeStamp-d.time);
    d.vx=d.vx*.5+clamp((point.x-d.lastX)/dt,-2,2)*.5;
    d.vy=d.vy*.5+clamp((point.y-d.lastY)/dt,-2,2)*.5;
    d.lastX=point.x;d.lastY=point.y;d.time=event.timeStamp;
    activity();start();
  }
  function up(event){
    if(!pointers.delete(event.pointerId))return;
    stopSqueeze();activity();
    if(pinch){
      pinch=null;
      const [id,point]=pointers.entries().next().value,omega=mark.omega;
      grip(id,point,mark,event.timeStamp);drag.omega=omega;return;
    }
    const d=drag;drag=null;
    if(!d?.body){stopAudio();return}
    const p=d.body;p.node.classList.remove('is-held');
    const throwPiece=event.timeStamp-d.time<90&&event.type!=='pointercancel';
    p.vx=throwPiece?d.vx:0;p.vy=throwPiece?d.vy:0;
    p.omega=throwPiece?clamp((d.dx*p.vy-d.dy*p.vx)*3/Math.max(1,(p.w*p.w+p.h*p.h)*p.scale**2)+(d.omega||0),-.006,.006):0;
    if(reduced.matches)settleReduced();else start();
  }

  originals.forEach(node=>{
    node.addEventListener('pointerdown',event=>{if(event.pointerType!=='touch')down(event,null)});
    node.addEventListener('dragstart',e=>e.preventDefault());
  });
  document.addEventListener('pointermove',move,{passive:false});
  document.addEventListener('pointerup',up);document.addEventListener('pointercancel',up);
  // Safari may take over a second pointer for zoom. Claim only gestures
  // starting on the lettering, leaving ordinary scrolling and links alone.
  const asPointer=(t,e,type)=>({pointerId:t.identifier+10000,button:0,clientX:t.clientX,clientY:t.clientY,
    timeStamp:e.timeStamp,type,preventDefault:()=>e.preventDefault()});
  document.addEventListener('touchstart',event=>{
    for(const t of event.changedTouches){
      if(t.target.closest?.('a,button,input,textarea,dialog'))continue;
      const node=t.target.closest?.('.hero-play-object,.hero-play-piece');
      const body=pieces.find(p=>p.node===node);
      if(body||t.target.closest?.('#hero-title .title-line > svg')||(pointers.size===1&&!burst))
        down(asPointer(t,event,'pointerdown'),body);
    }
  },{passive:false});
  document.addEventListener('touchmove',e=>{
    for(const t of e.changedTouches)move(asPointer(t,e,'pointermove'));
  },{passive:false});
  function endTouches(e){
    for(const t of e.changedTouches)up(asPointer(t,e,e.type==='touchcancel'?'pointercancel':'pointerup'));
  }
  document.addEventListener('touchend',endTouches);document.addEventListener('touchcancel',endTouches);
  title.addEventListener('keydown',event=>{
    if(event.key==='Escape'&&active){event.preventDefault();reset();return}
    const d={ArrowLeft:[-20,0],ArrowRight:[20,0],ArrowUp:[0,-20],ArrowDown:[0,20]}[event.key];
    if(!d||burst||resetting||pointers.size)return;
    event.preventDefault();stop();if(!active)makeOverlay();
    mark.x+=d[0];mark.y+=d[1];const v=viewport();layout(mark,v);contain(mark,v);paint(mark);activity();
  });
  // Fixed controls stay tappable, and loose letters can land on them.
  const launcher=document.getElementById('prime-widget-open');
  let obstacles=[];
  function measureControls(){
    obstacles=[];
    const r=launcher?.getBoundingClientRect();
    if(!r?.width||!r.height)return;
    const points=[{x:r.left,y:r.top},{x:r.right,y:r.top},{x:r.right,y:r.bottom},{x:r.left,y:r.bottom}];
    const bounds={left:r.left,top:r.top,right:r.right,bottom:r.bottom};
    obstacles.push({...bounds,fixed:true,x:r.x,y:r.y,im:0,ii:0,vx:0,vy:0,omega:0,impact:0,parts:[{...bounds,points}]});
  }
  function reflow(shift=0){
    if(!active||resetting)return;
    if(!shift)measureControls();
    const v=viewport();
    for(const p of pieces){
      if(p!==drag?.body&&!pinch)p.y-=clamp(shift,-v.h*.7,v.h*.7);
      layout(p,v);contain(p,v);paint(p);
    }
    activity();
    if(reduced.matches&&!drag&&!pinch)settleReduced();else if(!pinch)start();
  }
  addEventListener('scroll',()=>{const delta=scrollY-lastScroll;lastScroll=scrollY;if(delta)reflow(delta)},{passive:true});
  addEventListener('resize',()=>reflow());window.visualViewport?.addEventListener('resize',()=>reflow());
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stopAudio()});addEventListener('pagehide',()=>reset(true));
})();
