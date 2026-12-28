'use strict';

function initDesk(model, exitDesk) {
  const products = [
    {
      name:'MacBook Air 15″',label:'맥북 에어', summary:'15인치 · 스카이 블루',
      specs:'Apple M4 · 24GB · 512GB · 스카이 블루',
      link:'Apple에서 15인치 MacBook Air M4 사양 보기', url:'https://support.apple.com/ko-kr/122210'
    },
    {
      name:'Synology DS720+',label:'시놀로지 나스', summary:'DS720+ · 2베이',
      specs:'디스크스테이션 · 2베이 NAS',
      link:'시놀로지 DS720+ 공식 사양 보기 (PDF)',
      url:'https://global.download.synology.com/download/Document/Hardware/DataSheet/DiskStation/20-year/DS720%2B/krn/Synology_DS720_Plus_Data_Sheet_krn.pdf'
    }
  ];
  const $ = selector => document.querySelector(selector);
  const viewport=$('.viewport'),canvas=$('#scene'),inventory=$('.inventory'),detail=$('.detail');
  const viewButton=$('.views'),menu=$('#angles'),shadow=$('.shade div'),glow=$('.lamp-light');
  const options=[...menu.querySelectorAll('.directions button')], light=$('.theme'), back=$('.desk-back');
  const {min,max,round}=Math;
  const clamp=(n,lo,hi)=>min(hi,max(lo,n));
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let selected=0, hover=0, activeCorner=0;
  let width=0,height=0,baseScale=1,currentView,camera,animation;
  let frameId=0,finalFrame,night=0,dark=false,lightChange;
  const renderer=Studio.renderer(canvas,model,requestRender);
  const poses=[
    [[-18,35],[30,31],[0,28],[0,88],[153,31]],
    [[-18,34],[36,24],[0,12],[0,79],[155,23],[0,88]],
    [[-27,19],[35,19],[0,6],[0,88],[174,10]]
  ];

  // Fit the visible geometry to the space between the header and the caption.
  function frame(index, corner, w, h) {
    let [yaw,pitch]=poses[index][corner];
    if (options[corner].classList.contains('keyboard-view')) {
      const area=model.typingAreas[index];
      const [cx,cy,cz]=area.center;
      const scale=min(w*.94/area.width,h*.84/area.depth);
      return {yaw,pitch,scale,dx:0,dy:0,cx,cy,cz};
    }
    if (!index && !corner && w<650 && h>w) {yaw=-13; pitch=40;}
    const v=Studio.axes(yaw,pitch),p=model.points;
    let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity;
    for (let i=0;i<p.length;i+=13) {
      if (index && p[i+12]!==index) continue;
      const x=v.right[0]*p[i]+v.right[2]*p[i+2];
      const y=v.down[0]*p[i]+v.down[1]*p[i+1]+v.down[2]*p[i+2];
      left=min(left,x);right=max(right,x);top=min(top,y);bottom=max(bottom,y);
    }
    const [cx,cy,cz]=index ? model.targets[index-1] : [0,6,0];
    const ox=v.right[0]*cx+v.right[2]*cz, oy=v.down[0]*cx+v.down[1]*cy+v.down[2]*cz;
    const usableW=index ? min(820,w*.82) : min(950,w*.94,w*.48+320);
    const usableH=h*(index ? .77 : .82);
    const scale=min(usableW/(right-left),usableH/(bottom-top));
    return {yaw,pitch,scale,dx:ox-(left+right)/2,dy:oy-(top+bottom)/2,cx,cy,cz};
  }
  function project(c,w,h) {
    const {cx,cy,cz}=c;
    const [x,y]=Studio.view({...c,dx:0,dy:0},0,0,1).project([cx,cy,cz]);
    return Studio.view({...c,dx:c.dx-x,dy:c.dy-y},w,h,c.scale);
  }

  const tiles=products.map((product,i)=>{
    const button=document.createElement('button');
    button.className='product';
    button.innerHTML='<span>'+product.label+'</span><small>'+product.summary+'</small>';
    button.setAttribute('aria-label',product.label+' '+product.name+' 자세히 보기');
    button.addEventListener('click',()=>choose(i+1));
    button.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')highlight(i+1);});
    button.addEventListener('pointerleave',()=>highlight(0));
    button.addEventListener('focus',()=>{if(button.matches(':focus-visible'))highlight(i+1);});
    button.addEventListener('blur',()=>highlight(0));
    inventory.append(button);
    return button;
  });

  function requestRender() {
    if (!frameId) frameId=requestAnimationFrame(draw);
  }
  function animate(to,immediate=false) {
    animation=null;
    if (!camera || reduced.matches || immediate) camera=to;
    else {
      to.yaw-=360*round((to.yaw-camera.yaw)/360);
      animation={from:{...camera},to,start:performance.now(),duration:600};
    }
    requestRender();
  }

  function draw(now) {
    frameId=0;
    if (!width || !height) return;
    if (animation) {
      const {from,to,start,duration}=animation;
      const t=clamp((now-start)/duration,0,1);
      const s=t*t*(3-2*t);
      for (const key in to) camera[key]=from[key]+(to[key]-from[key])*s;
      camera.scale=from.scale*(to.scale/from.scale)**s;
      if (t>=1) animation=null;
      else requestRender();
    }
    if (lightChange) {
      const t=clamp((now-lightChange.start)/460,0,1);
      night=lightChange.from+(Number(dark)-lightChange.from)*t;
      if(t===1) lightChange=null;
      else requestRender();
    }
    currentView=project(camera,width,height);
    currentView.night=night;
    renderer.render(currentView,hover,selected,!!animation || moving || !!lightChange);
    $('.zoom').textContent=round(100*camera.scale/baseScale)+'%';
    const v=currentView,sc=v.scale;
    const polygon=model.shadows[selected].map(point=>{
      const [px,py]=v.project(point);
      return px+'px '+py+'px';
    });
    shadow.style.clipPath='polygon('+polygon.join(',')+')';
    if (!selected) {
      const [lx,ly]=v.project(model.lamp);
      glow.style.cssText='width:'+sc*33+'px;height:'+sc*33+'px;left:'+(lx-sc*16.5)+'px;top:'+(ly-sc*16.5)+'px';
    }
  }
  function setCorner(index) {
    if(activeCorner===index && index<0)return;
    activeCorner=index;
    options.forEach((o,i)=>o.setAttribute('aria-pressed',String(i===index)));
  }
  function highlight(value) {
    if (hover===value) return;
    hover=value;
    tiles.forEach((tile,i)=>{
      tile.classList.toggle('highlight',i===value-1);
    });
    requestRender();
  }
  function go(corner,instant=false) {
    setCorner(corner);
    const to=frame(selected,corner,width,height);
    baseScale=to.scale;
    animate(to,instant);
  }
  function choose(id) {
    if (id===model.lampGroup) {setDark(!dark);return;}
    const previous=selected;
    const focus=document.activeElement;
    selected=selected===id ? 0 : id;
    highlight(0);
    canvas.classList.remove('on-device');
    glow.hidden=!!selected;
    $('.keyboard-view').hidden=!model.typingAreas[selected];
    back.title=selected?'책상 전체로 돌아가기':'이전 화면으로 돌아가기';
    inventory.hidden=!!selected;
    detail.hidden=!selected;
    if (selected) {
      const product=products[selected-1], link=$('.info a');
      link.href=product.url;
      link.title=product.link;
      link.querySelector('span').textContent=product.name;
      $('.info p').textContent=product.specs;
      canvas.setAttribute('aria-label',product.name+' 모형. 드래그나 방향키로 회전, Esc로 책상 전체 보기.');
      if (inventory.contains(focus)) back.focus({preventScroll:true});
    } else {
      canvas.setAttribute('aria-label',deskLabel);
      if (previous && (detail.contains(focus) || focus===back)) tiles[previous-1].focus({preventScroll:true});
    }
    if(previous!==selected && !reduced.matches) {
      for(const layer of [canvas,$('.shade')]) {
        layer.getAnimations().forEach(a=>a.cancel());
        layer.animate([{opacity:0},{}],{duration:290,easing:'ease-out'});
      }
    }
    go(0,true);
  }
  const deskLabel=canvas.getAttribute('aria-label');
  $('.prev').addEventListener('click',()=>choose(selected===1 ? products.length : selected-1));
  $('.next').addEventListener('click',()=>choose(selected===products.length ? 1 : selected+1));
  function reset() {
    if(selected) choose(0);
    else go(0);
  }
  function resize() {
    const w=viewport.clientWidth,h=viewport.clientHeight;
    if(!w || !h || (width===w && height===h))return;
    width=w;height=h;
    go(max(0,activeCorner),true);
  }
  function setDark(value) {
    dark=value;
    document.documentElement.dataset.theme=dark?'night':'day';
    $('meta[name=theme-color]').content=dark?'#182d4b':'#fff';
    light.setAttribute('aria-pressed',String(dark));
    light.title=dark?'조명 끄기':'조명 켜기';
    if(reduced.matches) night=Number(dark);
    else lightChange={start:performance.now(),from:night};
    requestRender();
  }
  light.addEventListener('click',()=>setDark(!dark));
  function openMenu(open) {
    menu.hidden=!open;
    viewButton.setAttribute('aria-expanded',String(open));
  }
  viewButton.addEventListener('click',()=>openMenu(menu.hidden));
  options.forEach((o,i)=>o.addEventListener('click',()=>{
    openMenu(false);
    go(i);
    viewButton.focus({preventScroll:true});
  }));
  document.addEventListener('pointerdown',e=>{if(!e.target.closest('.perspective'))openMenu(false);});
  document.addEventListener('focusin',e=>{if(!e.target.closest('.perspective'))openMenu(false);});
  back.addEventListener('click',()=>selected ? choose(0) : exitDesk());
  $('.in').addEventListener('click',()=>zoom(1.18));
  $('.out').addEventListener('click',()=>zoom(1/1.18));
  $('.zoom').addEventListener('click',()=>go(max(0,activeCorner)));
  let moving=false, dragged=false;
  const pointers=new Map();
  const position=e=>{
    const rect=canvas.getBoundingClientRect();
    return {x:e.clientX-rect.left,y:e.clientY-rect.top};
  };
  function manual() {
    animation=null;
    moving=true;
    highlight(0);
    clearTimeout(finalFrame);
    finalFrame=setTimeout(()=>{moving=false; requestRender();},125);
    requestRender();
  }
  function orbit(x,y) {
    manual();
    setCorner(-1);
    camera.yaw-=x*.35;
    camera.pitch=clamp(camera.pitch+y*.29,6,88);
  }
  function pan(x,y) {
    manual();
    const limit=width*.65/camera.scale+35;
    camera.dx=clamp(camera.dx+x/camera.scale,-limit,limit);
    camera.dy=clamp(camera.dy+y/camera.scale,-limit,limit);
  }
  function zoom(factor,x=width/2,y=height/2) {
    manual();
    const before=camera.scale;
    camera.scale=clamp(before*factor,baseScale*.45,baseScale*9);
    camera.dx+=(x-width/2)*(1/camera.scale-1/before);
    camera.dy+=(y-height/2)*(1/camera.scale-1/before);
  }
  function gesture() {
    const [a,b]=[...pointers.values()];
    return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:max(2,Math.hypot(a.x-b.x,a.y-b.y))};
  }
  canvas.addEventListener('pointerdown', e=>{
    if (pointers.size>=2) return;
    if (canvas===document.activeElement) canvas.blur();
    const pos=position(e);
    if (!pointers.size) dragged=false;
    else dragged=true;
    pointers.set(e.pointerId,{...pos,sx:pos.x,sy:pos.y,pan:e.shiftKey||e.button!==0});
    canvas.setPointerCapture(e.pointerId);
    canvas.classList.remove('on-device');
    canvas.classList.add('dragging');
  });
  function movePointer(e) {
    const p=position(e), prev=pointers.get(e.pointerId);
    if (!prev) {
      if (!pointers.size && !animation && e.pointerType==='mouse') {
        highlight(renderer.pick(p.x,p.y));
        canvas.classList.toggle('on-device',!!hover);
      }
      return;
    }
    // Safari can dispatch a button-free mouse move during a captured click.
    // Use the release coordinates to include the final part of a short drag.
    if (e.type==='pointermove' && e.pointerType==='mouse' && !e.buttons) return;
    if (pointers.size===2) {
      const before=gesture();
      Object.assign(prev,p);
      const after=gesture();
      pan(after.x-before.x,after.y-before.y);
      zoom(after.d/before.d,after.x,after.y);
      return;
    }
    if (!dragged && Math.hypot(p.x-prev.sx,p.y-prev.sy)<4) return;
    dragged=true;
    const panning=prev.pan || e.shiftKey;
    canvas.classList.toggle('panning',panning);
    (panning?pan:orbit)(p.x-prev.x,p.y-prev.y);
    Object.assign(prev,p);
  }
  canvas.addEventListener('pointermove',movePointer);
  function release(e) {
    if (e.type==='pointerup' && pointers.has(e.pointerId)) movePointer(e);
    if (!pointers.delete(e.pointerId)) return;
    if (pointers.size) return;
    canvas.classList.remove('dragging','panning');
    if (!dragged && e.type==='pointerup' && e.button===0) {
      const p=position(e);
      const index=renderer.pick(p.x,p.y);
      if (index) choose(index);
      else if (selected) reset();
    }
  }
  for (const kind of ['pointerup','pointercancel','lostpointercapture']) canvas.addEventListener(kind,release);
  canvas.addEventListener('pointerleave',()=>highlight(0));
  canvas.addEventListener('contextmenu',e=>e.preventDefault());
  canvas.addEventListener('wheel',event=>{
    event.preventDefault();
    const {x,y}=position(event);
    const dy=event.deltaY*(event.deltaMode===1 ? 15 : 1);
    zoom(Math.exp(-clamp(dy,-150,150)*(event.ctrlKey ? .01 : .0017)),x,y);
  },{passive:false});
  addEventListener('keydown',e=>{
    if (e.metaKey || e.ctrlKey || e.altKey || viewport.closest('[hidden]')) return;
    if(e.key==='Escape' && !menu.hidden) {openMenu(false);viewButton.focus();return;}
    if (e.key==='Escape' || e.key==='0') { reset(); return; }
    if (/^[1-9]$/.test(e.key) && Number(e.key)<=products.length) { choose(Number(e.key)); return; }
    if (e.target!==canvas) {
      if(selected && e.key==='ArrowRight') $('.next').click();
      if(selected && e.key==='ArrowLeft') $('.prev').click();
      return;
    }
    const dir={ArrowUp:[0,-28],ArrowDown:[0,28],ArrowLeft:[-28,0],ArrowRight:[28,0]}[e.key];
    if (dir) (e.shiftKey?pan:orbit)(...dir);
    else if (['+','='].includes(e.key)) zoom(1.18);
    else if (e.key==='-') zoom(1/1.18);
    else return;
    e.preventDefault();
  });

  new ResizeObserver(resize).observe(viewport);
  resize();
  return {
    enter() {
      document.documentElement.dataset.theme=dark?'night':'day';
      $('meta[name=theme-color]').content=dark?'#182d4b':'#fff';
      resize();
      requestRender();
    },
    leave() {
      openMenu(false);
      highlight(0);
    }
  };
}

initDesk(buildDesk(), () => {
  if (document.referrer && new URL(document.referrer).origin === location.origin && history.length > 1) {
    history.back();
  } else {
    location.assign('/posts/');
  }
}).enter();
