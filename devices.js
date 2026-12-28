'use strict';

function buildDesk() {
  const {Model, rgb, rad} = Studio;
  const {PI, sin, cos, max, min} = Math;
  const model = new Model();
  const {world,atlas} = model;
  const plate = model.plate.bind(model);
  const patch = model.patch.bind(model);
  const skyBlue = rgb(0xbad0e2,.31);
  const white = rgb(0xffffff,-1);
  const black = rgb(0x141519,.05);
  const dark = rgb(0x26282c,.1);

  const base = {width:86, depth:51, height:2.1};
  const laptopCenter=[-1.5,0,3.6], nasCenter=[30,0,-6.5];
  const mac=world.local(laptopCenter), nas=world.local(nasCenter);
  const lampCenter=[-33.1,0,-12.8];
  const nasSize={width:10.6,height:16.6,depth:22.3};
  const ash=rgb(0xd9c5ab,.13);
  let seed=3294;
  const random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);

  function gradient(ctx,x1,y1,x2,y2,stops) {
    const fill=ctx.createLinearGradient(x1,y1,x2,y2);
    for (const [offset,color] of stops) fill.addColorStop(offset,color);
    return fill;
  }

  function wood(ctx,w,h) {
    ctx.fillStyle=gradient(ctx,0,h*.1,w*.8,h,[
      [0,'#eee4d5'],[.45,'#e9ddcc'],[1,'#dfceba']
    ]);
    ctx.fillRect(0,0,w,h);
    // Grain traces follow the length of the ash, varying in width and depth.
    for (let i=0;i<h*2.1;i++) {
      const y=random()*h, x=random()*w*1.8-w*.8;
      const len=(.035+random()**2)*w, bend=sin(y*.12)*3, drift=8*random();
      ctx.beginPath();
      ctx.moveTo(x,y);
      ctx.bezierCurveTo(x+len*.22,y+bend-drift,x+len*.62,y+drift-1,x+len,y+bend);
      ctx.strokeStyle=random()>.38?'#895d32':'#fffdf2';
      ctx.lineWidth=.3+random()**4*3;
      ctx.globalAlpha=.017+random()*.081;
      ctx.stroke();
    }
    ctx.globalAlpha=1;
  }
  function shade(ctx,x,z,width,depth,radius,blur,opacity,angle=0) {
    ctx.save();
    ctx.translate(x,z);
    ctx.rotate(-rad(angle));
    // Keep the caster off the bitmap so only the soft contact shadow remains.
    ctx.shadowOffsetX=4096;
    ctx.shadowColor='rgba(36,31,26,'+opacity+')';
    ctx.shadowBlur=blur*2048/base.width;
    ctx.fillStyle='#000';
    const a=rad(angle);
    ctx.translate(-4096*cos(a)*base.width/2048,-4096*sin(a)*base.width/2048);
    ctx.beginPath();
    ctx.roundRect(-width/2,-depth/2,width,depth,radius);
    ctx.fill();
    ctx.restore();
  }
  function tabletop(ctx,w,h) {
    wood(ctx,w,h);
    ctx.scale(w/base.width,h/base.depth);
    ctx.translate(base.width/2,base.depth/2);
    const contact=(cx,cz,x,z,r,angle=0)=>{
      shade(ctx,cx+.89,cz+.65,x+.85,z+.55,r,2.55,.33,angle);
      shade(ctx,cx+.22,cz+.21,x,z,r,.63,.55,angle);
      shade(ctx,cx+.05,cz+.08,x-.32,z-.22,r,.24,.58,angle);
    };
    contact(laptopCenter[0],laptopCenter[2],33.8,23.6,1.25);
    contact(nasCenter[0],nasCenter[2],nasSize.width-.2,nasSize.depth-.3,.46);
    shade(ctx,nasCenter[0]+2.1,nasCenter[2]+1.8,nasSize.width+1.5,nasSize.depth,.85,3.05,.23);
    contact(lampCenter[0],lampCenter[2],10.9,10.9,5.45);
    shade(ctx,lampCenter[0]+3.5,lampCenter[2]+3.7,15.3,14.6,7.3,5.4,.16);
    shade(ctx,laptopCenter[0]+4.2,laptopCenter[2]-9.65,34.6,6.1,2,4,.15);
  }
  // A continuous folded blue surface. The desktop remains legible even at
  // small sizes, and the colour echoes the sky-blue aluminium.
  function wallpaper(ctx,w,h) {
    ctx.scale(w/1200,h/780);
    ctx.fillStyle=gradient(ctx,0,0,820,770,[
      [0,'#d9ecfa'],[.39,'#b2d3ed'],[.74,'#7eafd7'],[1,'#4984bf']
    ]);
    ctx.fillRect(0,0,1200,780);
    const fold=(a,b,c,d,e,f,g,stops,axis)=>{
      ctx.fillStyle=gradient(ctx,...axis,stops);
      ctx.beginPath();
      ctx.moveTo(-4,a);
      ctx.bezierCurveTo(b,c,d,e,f,g);
      ctx.lineTo(1204,784);ctx.lineTo(-4,784);
      ctx.closePath();ctx.fill();
    };
    fold(248,397,417,721,-112,1204,148,[
      [0,'#f3fcff'],[.22,'#c3e4fc'],[.54,'#4595dc'],[1,'#215393']
    ],[593,120,690,520]);
    fold(321,406,553,755,-77,1204,205,[
      [0,'#f6fcff'],[.24,'#87c5f5'],[.52,'#387bc1'],[.9,'#133361']
    ],[530,238,643,612]);
    fold(493,421,724,796,86,1204,247,[
      [0,'#3868a8'],[.34,'#163560'],[.64,'#4589c0'],[1,'#cfedff']
    ],[118,730,1088,259]);
    fold(503,510,803,816,162,1204,321,[
      [0,'#d6f1ff'],[.3,'#6aafe9'],[.72,'#194e86'],[1,'#102f51']
    ],[40,466,1095,785]);
    fold(527,408,827,839,209,1204,497,[
      [0,'#eefbff'],[.23,'#b8daf4'],[.81,'#659bd0'],[1,'#4a77ac']
    ],[452,612,571,829]);
  }
  const surface=atlas.paint(2048,1216,tabletop);
  const display=atlas.paint(1192,768,wallpaper);
  const badge=atlas.paint(160,160,ctx=>{
    ctx.fillStyle='#444548';
    ctx.fill(new Path2D('M81 38C80 20 92 9 108 7C109 23 97 37 81 38M81 45C99 40 113 30 131 52C108 66 109 95 135 105C130 119 118 144 105 144C96 144 92 138 80 138C68 138 63 144 54 144C40 144 19 108 19 79C19 55 34 38 54 38C65 38 73 45 81 45Z'));
  });
  function platform() {
    plate(world,[0,-base.height/2,0],[base.width,base.height,base.depth],2.05,ash,
      {edge:.34,texture:surface,top:white,steps:12});
  }
  // The second character is the Shift legend on the Dubeolsik layout.
  const hangul = {
    Q:'ㅂㅃ', W:'ㅈㅉ', E:'ㄷㄸ', R:'ㄱㄲ', T:'ㅅㅆ', Y:'ㅛ', U:'ㅕ', I:'ㅑ', O:'ㅐㅒ', P:'ㅔㅖ',
    A:'ㅁ', S:'ㄴ', D:'ㅇ', F:'ㄹ', G:'ㅎ', H:'ㅗ', J:'ㅓ', K:'ㅏ', L:'ㅣ',
    Z:'ㅋ', X:'ㅌ', C:'ㅊ', V:'ㅍ', B:'ㅠ', N:'ㅜ', M:'ㅡ'
  };
  const koreanFont='"Apple SD Gothic Neo", "Malgun Gothic", "Noto Sans CJK KR", "Noto Sans KR", sans-serif';
  const keyLabels = new Map();
  function keycap(label,units) {
    const kind=label+':'+units;
    if (keyLabels.has(kind)) return keyLabels.get(kind);
    const jamo=hangul[label];
    const resolution=jamo ? 128 : 72;
    const texture = atlas.paint(resolution,resolution,(ctx,w,h)=>{
      ctx.fillStyle='#26272b';
      ctx.fillRect(0,0,w,h);
      ctx.scale(w/72,h/72);
      if (label==='touch') {
        ctx.beginPath();
        ctx.arc(36,36,24,0,PI*2);
        ctx.fillStyle='#18181a';
        ctx.fill();
        ctx.strokeStyle='#747579';
        ctx.lineWidth=1.4;
        ctx.stroke();
        return;
      }
      ctx.fillStyle='#f7f7f5';
      ctx.textAlign='center';
      ctx.textBaseline='middle';
      if (jamo) {
        ctx.font='550 27px -apple-system, Arial, sans-serif';
        ctx.fillText(label,21,25);
        ctx.font='650 29px '+koreanFont;
        ctx.fillText(jamo[0],48,48);
        if (jamo[1]) {
          ctx.font='600 23px '+koreanFont;
          ctx.fillText(jamo[1],49,21);
        }
        return;
      }
      const length=Array.from(label).length;
      const size = length===1 ? 26 : length<=3 ? 19 : 16;
      ctx.translate(36,38);
      ctx.scale(1/units,1);
      ctx.font='500 '+size+'px -apple-system, Arial, '+koreanFont;
      ctx.fillText(label,0,0,61*units);
    });
    keyLabels.set(kind,texture);
    return texture;
  }

  model.typingAreas={};
  function keyboard(frame) {
    const pitch=1.91, left=-pitch*7.5;
    const rowZ=[-4.78,-2.87,-.96,.95,2.86,4.77];
    model.typingAreas[model.group]={
      center:frame.point([left+7.5*pitch,.2,(rowZ[0]+rowZ[5])/2]),
      width:15*pitch, depth:rowZ[5]-rowZ[0]+pitch
    };
    function key(x,z,label,n=1,h=1) {
      const w=n*pitch-.18, d=h*pitch-.18;
      const y=.09;
      plate(frame,[x,y-.025,z],[w+.117, y*2-.04,d+.117],.265,black,
        {edge:.026,steps:2});
      plate(frame,[x,y+.016,z],[w,y*2,d],.215,dark,{
        edge:.055,steps:3,texture:keycap(label,n),top:white
      });
      if (label==='F'||label==='J')
        plate(frame,[x,.202,z+.651],[.445,.037,.061],.03,rgb(0x57575b,.18),{steps:3});
    }
    function row(r, items) {
      let x=left;
      for (const field of items) {
        const [label,n=1,h=1]=Array.isArray(field) ? field : [field];
        if (label!==null) key(x+n*pitch/2, rowZ[r]+(h-1)*.935, label,n,h);
        x+=pitch*n;
      }
    }
    row(0,[['esc',1.4],...['☼','☀','▣','⌕','♩','☾','◀','▶','▶▶','◁','−','+'].map(s=>[s,1.03]),['touch',1.24]]);
    row(1, ['`',...'1234567890-=',['delete',2]]);
    row(2, [['tab',1.5],...'QWERTYUIOP[]',['\\',1.5]]);
    row(3, [['한/A',1.8],..."ASDFGHJKL;'",['return',2.2]]);
    row(4, [['shift',2.3],...'ZXCVBNM,./',['shift',2.7]]);
    row(5,['fn','ctrl','opt',['cmd',1.3],['',5.4],['cmd',1.3],'opt']);
    const x=left+pitch*13.5;
    key(x-pitch,5.24,'←',1,.49);
    key(x,4.29,'↑',1,.49);
    key(x,5.24,'↓',1,.49);
    key(x+pitch,5.24,'→',1,.49);
  }

  function macbook() {
    model.group=1;
    // Rolled aluminium bottom case, inset keyboard deck and glass trackpad.
    for (const x of [-14.5,14.5]) for (const z of [-9.6,9.6])
      plate(mac,[x,.11,z],[1.5,.22,1.5],.75,dark);
    plate(mac,[0,.28,0],[33.79,.32,23.49],1.16,rgb(0x94aec3,.32),{edge:.158});
    plate(mac,[0,.54,0],[34.01,.73,23.76],1.13,skyBlue,{edge:.145,steps:10});
    plate(mac,[0,.909,-4.33],[28.98,.04,11.67],.39,rgb(0x596d80,.12));
    keyboard(mac.local([0,.926,-4.33]));
    plate(mac,[0,.911,6.45],[14.91,.03,9.14],.46,rgb(0x758896,.15));
    plate(mac,[0,.925,6.45],[14.79,.036,9.01],.43,rgb(0xb8cfe1,.22));
    plate(mac,[0,.682,11.855],[7.15,.235,.075],.034,rgb(0x788b9e,.23));
    plate(mac,[0,.858,11.77],[7.02,.116,.22],.105,rgb(0x9bb5ca,.26));
    const left=mac.local([-17.015,.57,0],0,0,90);
    const right=mac.local([17.015,.57,0],0,0,-90);
    plate(right,[0,0,-8.68],[.34,.02,.34],.17,black);
    plate(left,[0,0,-9.37],[.39,.018,1.73],.195,black);
    plate(left,[0,.015,-9.37],[.24,.022,1.54],.12,rgb(0xa0a1a3));
    for (const z of [-7.1,-5.67]) {
      plate(left,[0,0,z],[.32,.018,.9],.16,black);
      plate(left,[0,.011,z],[.07,.018,.66],.03,rgb(0x747578));
    }
    plate(mac,[0,.858,-11.33],[30.2,.58,.79],.29,black,{edge:.19});
    const lid=mac.local([0,1.04+11.67*sin(rad(75)),-11.38-11.67*cos(rad(75))],0,75);
    plate(lid,[0,0,0],[34.01,.395,23.54],1.1,skyBlue,{edge:.14,steps:10});
    const back=lid.local([0,-.198,0],0,180);
    patch(back,1,1,(u,v)=>[(u-.5)*4.26,.007,(v-.5)*4.26],white,{texture:badge});
    plate(lid,[0,.207,0],[33.74,.081,23.26],.99,rgb(0x111216,.11),{edge:.035,steps:10});
    plate(lid,[0,.254,-.33],[32.69,.024,21.29],.59,black,
      {edge:.009,texture:display,top:rgb(0xffffff,-2),steps:10});
    plate(lid,[0,.27,-10.67],[3.35,.031,.74],.18,rgb(0x09090b),{edge:.009});
    plate(lid,[0,.288,-10.63],[.285,.013,.285],.14,rgb(0x27324b,.12));
    plate(lid,[-.025,.297,-10.65],[.1,.012,.1],.05,rgb(0x41558a));
  }

  // The end panels use x across, y out of the enclosure and z down.
  function diskStation() {
    model.group=2;
    const {width,height,depth}=nasSize;
    const shell=rgb(0x35373b,.115), fascia=rgb(0x292b2f,.11), gap=rgb(0x101115,.02);
    const edge=rgb(0x484a4f,.18), handle=rgb(0x393b3e,.12);
    const middle=8.48;
    const front=nas.local([0,middle,depth/2],0,90);
    const rear=nas.local([0,middle,-depth/2],180,90);
    const panel=(side,x,z,w,h,out,thickness,r,finish,opts={})=>
      plate(side,[x,out-thickness/2,z],[w,thickness,h],r,finish,{steps:3,...opts});
    const decal=(side,x,z,w,h,out,texture)=>
      patch(side,1,1,(u,v)=>[x+w*(u-.5),out,z+h*(v-.5)],white,{texture});

    // Rubber feet, radiused folded cover, recessed bezel and a narrow reveal at the back.
    for(const x of [-4,4]) for(const z of [-8.6,8.6])
      plate(nas,[x,.2,z],[1.65,.4,1.9],.42,black,{edge:.09,steps:3});
    panel(front,0,0,width,height-.36,-.52,depth-1,.52,shell,{edge:.12,steps:9});
    panel(front,0,0,10.48,16.11,-.42,.18,.49,gap);
    panel(front,0,0,10.56,16.19,-.17,.29,.49,fascia,{edge:.094,steps:7});
    panel(front,-1.04,0,7.82,15.24,-.14,.06,.2,gap);

    // A recessed, perforated wordmark is visible on either side.
    const vent=atlas.paint(736,198,(ctx,w,h)=>{
      ctx.textAlign='center';
      ctx.font='bold 158px Arial, sans-serif';
      ctx.fillStyle='#515358';
      ctx.fillText('Synology',w/2,h*.757,w-22);
      ctx.fillStyle='#101115';
      ctx.fillText('Synology',w/2,h*.735,w-22);
      ctx.globalCompositeOperation='source-atop';
      ctx.fillStyle='#303135';
      for(let y=10;y<h;y+=6) for(let x=4+(y%12===4?3:0);x<w;x+=6) ctx.fillRect(x,y,3,3);
    });
    for(const sign of [-1,1]) {
      const face=nas.local([sign*width/2,middle,0],sign*90,90);
      decal(face,0,0,15.45,4.16,.006,vent);
    }

    // Two separate hot-swap sleds with inset finger pulls and keyed barrel locks.
    for(const x of [-2.965,.885]) {
      panel(front,x,0,3.68,14.99,-.099,.07,.13,fascia);
      panel(front,x,-.97,3.45,12.49,-.067,.052,.16,gap);
      panel(front,x,-1.6,3.26,10.97,0,.115,.14,handle,{edge:.05,steps:5});
      panel(front,x,3.96,3.2,.2,-.023,.076,.09,edge);
      panel(front,x,4.52,2.93,.61,-.047,.052,.2,black);
      panel(front,x,6.16,3.33,2.31,-.036,.082,.16,handle);
      for(const [size,out,finish] of [[1.38,-.026,gap],[1.15,-.012,edge],[.96,0,fascia]])
        panel(front,x,6.12,size,size,out,.034,size/2,finish,{steps:9});
      panel(front,x,6.12,.17,.73,.007,.024,.04,gap);
    }

    // Printed indicators and ports sit on a separate strip beside the trays.
    const status=atlas.paint(180,320,(ctx,w)=>{
      ctx.font='bold 39px Arial, sans-serif';
      ctx.fillStyle='#d4d7d6';
      for(const [i,name] of ['STATUS','DISK 1','DISK 2'].entries()) ctx.fillText(name,7,65+108*i,w-12);
    });
    const badge=atlas.paint(192,82,(ctx,w)=>{
      ctx.fillStyle='#d9dbdd';
      ctx.font='bold 49px Arial, sans-serif';
      ctx.fillText('DS720+',8,59,w-16);
    });
    decal(front,4.26,-5.64,1.37,2.44,-.15,status);
    for (const z of [-6.46,-5.64,-4.82]) {
      panel(front,3.35,z,.29,.34,-.14,.06,.13,black);
      panel(front,3.35,z,.168,.225,-.115,.041,.084,rgb(0x9fe54f,-1));
    }
    function usb(side,x,z,out) {
      panel(side,x,z,1.52,.67,out,.055,.064,rgb(0x949799,.32));
      panel(side,x,z,1.37,.54,out+.009,.023,.04,gap);
      panel(side,x,z-.099,1.17,.145,out+.02,.02,.025,rgb(0x4480ae));
    }
    usb(front,3.99,3.51,-.137);
    panel(front,3.99,5.16,1.58,1.31,-.127,.07,.14,gap);
    panel(front,3.99,5.16,1.44,1.17,-.062,.09,.12,edge);
    panel(front,3.99,5.52,.73,.073,-.046,.023,.036,rgb(0x64baff,-1));
    tube(front,t=>[3.99+.255*sin(.59+5.1*t),-.051,5.07-.255*cos(.59+5.1*t)],.026,
      rgb(0xb9bec6),[0,1,0],16);
    panel(front,3.99,4.9,.058,.34,-.043,.023,.028,rgb(0xb9bec6));
    decal(front,3.99,6.94,1.84,.79,-.148,badge);

    // Rear 92 mm exhaust with a honeycomb guard, four screws and port recess.
    panel(rear,0,0,10.51,16.16,-.077,.47,.48,fascia,{edge:.12,steps:7});
    panel(rear,0,-2.74,9.68,9.71,-.058,.04,.44,gap);
    const grill=atlas.paint(530,530,(ctx,w,h)=>{
      ctx.translate(w/2,h/2);
      ctx.fillStyle='#101115';
      ctx.fillRect(-w/2,-h/2,w,h);
      ctx.fillStyle='#25262a';
      for(let i=0;i<7;i++) {
        ctx.rotate(PI*2/7);
        ctx.beginPath();ctx.moveTo(0,-57);
        ctx.bezierCurveTo(18,-142,77,-201,122,-210);
        ctx.bezierCurveTo(190,-162,208,-122,214,-91);
        ctx.bezierCurveTo(146,-112,84,-102,47,-42);
        ctx.closePath();ctx.fill();
      }
      ctx.beginPath();ctx.arc(0,0,67,0,2*PI);ctx.fill();
      ctx.strokeStyle='#4a4b4f';ctx.lineWidth=3.8;
      ctx.beginPath();
      for(let j=-11;j<=11;j++) for(let i=-10;i<=10;i++) {
        const x=27.71*(i+.5*(j%2)),y=24*j;
        if (x*x+y*y>252*252) continue;
        for(let k=0;k<6;k++) {
          const a=PI*k/3;
          ctx[k?'lineTo':'moveTo'](x+16*sin(a),y+16*cos(a));
        }
        ctx.closePath();
      }
      ctx.stroke();
    });
    panel(rear,0,-2.74,9.2,9.2,-.02,.05,4.6,edge,{texture:grill,top:white,steps:16});
    for(const x of [-4.12,4.12]) for(const z of [-6.86,1.38]) {
      panel(rear,x,z,.48,.48,0,.07,.24,edge);
      for (const [w,h] of [[.29,.06],[.06,.29]]) panel(rear,x,z,w,h,.005,.017,.03,gap);
    }
    panel(rear,0,4.91,9.57,4.75,-.056,.04,.24,black);
    for(const x of [-3.21,-1.09]) {
      panel(rear,x,4.02,1.75,1.57,-.036,.055,.06,rgb(0x989a9e,.25));
      panel(rear,x,4.11,1.47,1.05,-.027,.023,.03,gap);
      panel(rear,x,3.53,.7,.36,-.024,.024,.02,gap);
      for(let i=0;i<8;i++) panel(rear,x+(i-3.5)*.15,4.5,.068,.22,-.016,.02,.02,rgb(0xba9566));
    }
    usb(rear,1.27,3.76,-.038);
    panel(rear,1.27,5.44,1.87,.57,-.034,.048,.064,edge);
    panel(rear,1.27,5.44,1.64,.36,-.02,.027,.053,gap);
    for(const [d,out,c] of [[1.61,-.034,edge],[1.33,-.02,gap]])
      panel(rear,3.51,5.03,d,d,out,.04,d/2,c,{steps:7});
    for(const x of [3.28,3.74]) for (const z of [4.81,5.25])
      panel(rear,x,z,.125,.125,-.014,.012,.062,rgb(0xbab7a5));
    panel(rear,-3.21,6.34,.94,.39,-.023,.055,.18,gap);
    panel(rear,-1.09,6.34,.25,.25,-.027,.044,.125,gap);
  }

  // Revolve the lamp's profile around its vertical axis.
  function turn(frame,profile,color) {
    const radius=(t,i)=>profile[t][i];
    const pos=(u,v)=>{
      const t=(profile.length-1)*v, n=min(profile.length-2,Math.floor(t));
      const mix=i=>radius(n,i)+(radius(n+1,i)-radius(n,i))*(t-n);
      const a=PI*2*u;
      const r=mix(0);
      return [r*cos(a),mix(1),r*sin(a)];
    };
    patch(frame,72,(profile.length-1)*2,pos,color);
  }

  // Tubes are swept along curves in all three axes.
  function tube(frame,path,radius,color,axis=[0,0,1],count=24) {
    const norm=v=>{const len=Math.hypot(...v)||1; return v.map(t=>t/len);};
    const cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x];
    const sections=new Map();
    function section(v) {
      if (!sections.has(v)) {
        const p=path(v), p1=path(v-.0001);
        const t=norm(path(v+.0001).map((x,i)=>x-p1[i]));
        const side=norm(cross(axis,t)), up=cross(t,side);
        sections.set(v,{p,side,up});
      }
      return sections.get(v);
    }
    patch(frame,10,count,(u,v)=>{
      const {p,side,up}=section(v), a=PI*2*u;
      return p.map((x,i)=>x+radius*(cos(a)*side[i]+sin(a)*up[i]));
    },color,{flip:true});
  }

  function lamp() {
    model.group=model.lampGroup;
    const light=world.local(lampCenter);
    const satin=rgb(0xc8c7c4,.58), opal=rgb(0xe5e2db,2);
    turn(light,[[.01,.02],[5.17,.02],[5.4,.10],[5.46,.19],[5.46,.54],[5.38,.64],
      [4.89,.72],[1.44,.75],[.68,.94],[.52,1.06],[.52,13.98]],satin);
    turn(light,[[.01,13.08],[4.9,13.12],[7.43,13.24],[8.09,13.44],[8.17,13.65],
      [8.11,14.6],[7.81,15.86],[7.29,17.1],[6.5,18.23],[5.47,19.19],[4.19,19.99],
      [2.83,20.53],[1.42,20.86],[.01,20.98]],opal);
    model.group=0;
  }
  model.lampGroup=3;
  platform();
  lamp();
  macbook();
  diskStation();
  model.base=base;
  function footprint(frame,w,d,y) {
    return [[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,z])=>frame.point([x*w/2+.24,y,z*d/2+.42]));
  }
  model.shadows=[footprint(world,base.width,base.depth,-base.height-1.83),
    footprint(mac,33.5,23.2,-.72),footprint(nas,nasSize.width,nasSize.depth,-.44)];
  model.lamp=[lampCenter[0],14,lampCenter[2]];
  model.anchors=[mac.point([11,15.5,-14.88]),nas.point([0,8.4,11])];
  model.targets=[mac.point([0,11.9,-3]),nas.point([0,nasSize.height/2,0])];
  return model.finish();
}
