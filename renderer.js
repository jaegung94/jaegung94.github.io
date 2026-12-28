'use strict';

// Centimetres, with Y up and positive Z towards the front edge of the desk.
const Studio = (() => {
  const {sin, cos, hypot, PI, min, max} = Math;
  const rad = degrees => degrees * PI / 180;
  const unit = v => {
    const length = hypot(...v) || 1;
    return v.map(x => x / length);
  };
  const dot = (a, b) => a[0]*b[0] + a[1]*b[1] + a[2]*b[2];
  const cross = ([x,y,z], [a,b,c]) => [y*c-z*b, z*a-x*c, x*b-y*a];
  const sub = (a,b) => a.map((v,i) => v - b[i]);
  const rgb = (hex, gloss = .04) => [
    (hex >> 16) / 255, (hex >> 8 & 255) / 255, (hex & 255) / 255, gloss
  ];

  class Frame {
    constructor(parent, offset = [0,0,0], yaw = 0, pitch = 0, roll = 0) {
      const a = rad(yaw), b = rad(pitch), c = rad(roll);
      const rotation = ([x,y,z]) => {
        const u = x*cos(c) - y*sin(c), v = x*sin(c) + y*cos(c);
        const w = z*cos(b) + v*sin(b);
        const result = [u*cos(a) + w*sin(a), v*cos(b)-z*sin(b), w*cos(a)-u*sin(a)];
        return parent ? parent.dir(result) : result;
      };
      this.x = rotation([1,0,0]);
      this.y = rotation([0,1,0]);
      this.z = rotation([0,0,1]);
      this.origin = parent ? parent.point(offset) : offset;
    }
    dir([x,y,z]) {
      return this.x.map((v,i) => v*x + this.y[i]*y + this.z[i]*z);
    }
    point(p) { return this.dir(p).map((v,i) => v + this.origin[i]); }
    local(...values) { return new Frame(this, ...values); }
  }

  // A single atlas keeps the plate, display and all keycaps in one draw call.
  class Atlas {
    constructor() {
      this.image = document.createElement('canvas');
      this.image.width = 2048;
      this.image.height = 3072;
      this.context = this.image.getContext('2d');
      this.x = this.y = this.height = 0;
    }
    paint(w, h, draw) {
      if (this.x + w > 2048) {
        this.x = this.height = 0;
        this.y = this.nextY;
      }
      const {x,y,context:ctx} = this;
      if (y + h > this.image.height) throw new Error('Texture atlas is full');
      ctx.save();
      ctx.translate(x, y);
      ctx.beginPath();
      ctx.rect(0, 0, w, h);
      ctx.clip();
      draw(ctx, w, h);
      ctx.restore();
      this.height = max(h, this.height);
      this.x += w;
      this.nextY = y + this.height;
      return [x + 2, y + 2, w - 4, h - 4].map((v,i) => v / (i%2 ? this.image.height : this.image.width));
    }
  }

  const STRIDE = 13;
  class Model {
    constructor() {
      this.atlas = new Atlas();
      this.points = [];
      this.faces = [];
      this.group = 0;
      this.world = new Frame();
    }
    vertex(frame, p, n, color, uv, texture) {
      const i = this.points.length / STRIDE;
      const u = texture ? texture[0]+texture[2]*uv[0] : -1;
      const v = texture ? texture[1]+texture[3]*uv[1] : -1;
      this.points.push(...frame.point(p), ...frame.dir(n), ...color, u,v, this.group);
      return i;
    }
    bridge(a,b) {
      for (let j=0; j<a.length; j++) {
        const k = (j+1) % a.length;
        this.faces.push(a[j], b[j], a[k], a[k], b[j], b[k]);
      }
    }
    // Rounded rectangle with separate edge and corner radii.
    plate(frame, center, size, radius, color, {edge=.04, texture, top=color, steps=6} = {}) {
      const [cx, cy, cz] = center, [w,h,d] = size;
      const r = min(radius, w/2, d/2);
      const e = min(h*.49, r*.96, edge);
      const perimeter = [];
      for (let i=0; i<4; i++) {
        const x = (i===0 || i===3 ? 1:-1)*(w/2-r);
        const z = (i<2 ? 1:-1)*(d/2-r);
        for (let j=0; j<=steps; j++) {
          const a = (i + j/steps) * PI/2;
          perimeter.push([x,z,cos(a),sin(a)]);
        }
      }
      const ring = (side, a, cap=false) => {
        const rr = r - e*(1-cos(a));
        const y = cy + side * (h/2 - e*(1-sin(a)));
        return perimeter.map(([x,z,nx,nz]) => {
          const u = x + nx*rr, v = z + nz*rr;
          return this.vertex(frame, [cx+u,y,cz+v], [nx*cos(a),side*sin(a),nz*cos(a)],
            cap ? top : color, [.5+u/w, .5+v/d], cap && texture);
        });
      };
      const bottom = ring(-1,PI/2), lower = ring(-1,0), upper = ring(1,0);
      const rim = ring(1,PI/2), lid = texture || top!==color ? ring(1,PI/2,true) : rim;
      this.bridge(bottom, lower);
      this.bridge(lower, upper);
      if (steps>3 && e>.012) {
        const middle = ring(1,PI/4);
        this.bridge(upper, middle);
        this.bridge(middle, rim);
      } else this.bridge(upper, rim);
      const low = this.vertex(frame,[cx,cy-h/2,cz],[0,-1,0],color);
      const high = this.vertex(frame,[cx,cy+h/2,cz],[0,1,0],top,[.5,.5],texture);
      for (let i=0; i<lid.length; i++) {
        const j = (i+1)%lid.length;
        this.faces.push(bottom[i],bottom[j],low,lid[j],lid[i],high);
      }
    }
    // Parametric surfaces use derivatives to give the shell a continuous normal.
    patch(frame, cols, rows, surface, color, {flip=false, texture} = {}) {
      const grid = [];
      for (let j=0; j<=rows; j++) {
        const row = [];
        for (let i=0; i<=cols; i++) {
          const u=i/cols, v=j/rows, eps=.0005;
          const du = sub(surface(min(1,u+eps),v),surface(max(0,u-eps),v));
          const dv = sub(surface(u,min(1,v+eps)),surface(u,max(0,v-eps)));
          const n = unit(flip ? cross(du,dv) : cross(dv,du));
          const tint = typeof color==='function' ? color(u,v) : color;
          const k = this.vertex(frame, surface(u,v), n, tint, [u,v], texture);
          row.push(k);
          if (i && j) {
            const prev = grid[j-1];
            this.faces.push(prev[i-1],prev[i],k,k,k-1,prev[i-1]);
          }
        }
        grid.push(row);
      }
    }
    finish() {
      this.points = new Float32Array(this.points);
      this.faces = new Uint32Array(this.faces);
      return this;
    }
  }

  function axes(yaw, pitch) {
    const a=rad(yaw), b=rad(pitch);
    return {
      right:[cos(a),0,-sin(a)],
      down:[sin(a)*sin(b),-cos(b),cos(a)*sin(b)],
      eye:[sin(a)*cos(b),sin(b),cos(a)*cos(b)]
    };
  }

  function view(camera, width, height, scale) {
    const {right,down,eye} = axes(camera.yaw, camera.pitch);
    const origin = [width/2 + camera.dx*scale, height/2 + camera.dy*scale];
    const project = point => [
      dot(right,point)*scale + origin[0], dot(down,point)*scale + origin[1], dot(eye,point)
    ];
    return {right,down,eye,origin,width,height,scale,project};
  }

  const vertexSource = `#version 300 es
    in vec3 position, normal;
    in vec4 pigment;
    in vec2 tex;
    in float item;
    uniform vec3 right, down, eye;
    uniform vec2 scale, offset;
    uniform float hover, selected;
    out vec2 uv;
    out vec3 tint;
    out float shine, focus;
    out vec3 world;
    flat out float material;
    void main() {
      vec2 xy = vec2(dot(position, right), dot(position, down));
      gl_Position = vec4(xy*scale+offset, -dot(position,eye)*.012, 1.0);
      if (selected>0. && item!=selected) gl_Position=vec4(3.,3.,3.,1.);
      world=position;
      material=pigment.a;
      uv = tex;
      vec3 light = normalize(vec3(-.60,.86,.21));
      float diff = max(0.,dot(normal,light));
      float top = normal.y*.5+.5;
      float gloss = pigment.a>1.5 ? .08 : pigment.a;
      float facing = max(0.,dot(eye,normal));
      float rim = pow(1.-facing, 4.);
      float spec = max(0.,dot(normal, normalize(light+eye)));
      float strength = .43+.27*top+.38*diff;
      float band = .5+.5*cos(5.*dot(reflect(-eye,normal),vec3(.2,1.,-.7)));
      tint = pigment.rgb*(strength+gloss*(band-.32)*.27);
      shine = gloss*(.48*pow(spec,22.)+.40*rim+.04*band);
      if (gloss<0.) { tint=pigment.rgb; shine=0.; }
      focus = item==hover && selected<0. ? .095 : 0.;
    }`;
  const fragmentSource = `#version 300 es
    precision highp float;
    in vec2 uv;
    in vec3 tint;
    in float shine, focus;
    in vec3 world;
    flat in float material;
    uniform float night, selected;
    uniform vec3 lightCenter;
    uniform sampler2D atlas;
    out vec4 pixel;
    void main() {
      vec4 albedo = texture(atlas,uv);
      if (uv.x>=0. && albedo.a<.42) discard;
      vec3 base = (uv.x<0. ? tint : tint*albedo.rgb)+shine;
      if (night>0.) {
        float lamp = max(0.,1.-length((world-lightCenter)*vec3(1.,.85,1.))*.022);
        lamp = smoothstep(0.,1.,lamp);
        vec3 illumination = vec3(.49,.52,.61)+vec3(.72,.45,.16)*lamp;
        if (selected>0.) illumination=vec3(.96,.94,.96);
        vec3 lit = base * illumination;
        if (material < -1.5) {
          float tone = dot(base,vec3(.38,.48,.14));
          lit = mix(vec3(.035,.075,.16),vec3(.44,.62,.9),tone*tone);
        } else if (material>1.5) {
          lit = vec3(1.,.91,.75)*(.78+.21*base.g);
        } else {
          lit += vec3(.13,.067,.016)*lamp*lamp;
        }
        base = mix(base,lit,night);
      }
      float grain = fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005838))))-.5;
      pixel = vec4(mix(base,vec3(.73,.82,.91),focus)+grain*.012,1.);
    }`;

  function gpu(gl, model) {
    const program = gl.createProgram();
    for (const [type,src] of [[gl.VERTEX_SHADER,vertexSource],[gl.FRAGMENT_SHADER,fragmentSource]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader,src);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program,shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program,gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    gl.uniform3fv(gl.getUniformLocation(program,'lightCenter'),model.lamp);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER,model.points,gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,model.faces,gl.STATIC_DRAW);
    let offset=0;
    for (const [name,count] of Object.entries({position:3,normal:3,pigment:4,tex:2,item:1})) {
      const index = gl.getAttribLocation(program,name);
      gl.enableVertexAttribArray(index);
      gl.vertexAttribPointer(index,count,gl.FLOAT,false,STRIDE*4,offset*4);
      offset += count;
    }
    const uniform = {};
    for (const key of ['right','down','eye','scale','offset','hover','selected','night']) {
      uniform[key]=gl.getUniformLocation(program,key);
    }
    gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,model.atlas.image);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    const aniso = gl.getExtension('EXT_texture_filter_anisotropic');
    if (aniso) gl.texParameterf(gl.TEXTURE_2D,aniso.TEXTURE_MAX_ANISOTROPY_EXT,
      min(8,gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
    gl.enable(gl.DEPTH_TEST);
    gl.clearColor(0,0,0,0);
    return (v, hover, selected) => {
      gl.viewport(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight);
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      for (const key of ['right','down','eye']) gl.uniform3fv(uniform[key],v[key]);
      gl.uniform2f(uniform.scale,v.scale*2/v.width,-v.scale*2/v.height);
      gl.uniform2f(uniform.offset,v.origin[0]*2/v.width-1,1-v.origin[1]*2/v.height);
      gl.uniform1f(uniform.night,v.night || 0);
      gl.uniform1f(uniform.hover,hover||-1);
      gl.uniform1f(uniform.selected,selected||-1);
      gl.drawElements(gl.TRIANGLES,model.faces.length,gl.UNSIGNED_INT,0);
    };
  }
  // Orthographic projection is affine. The same triangles provide exact pointer
  // picking and a depth-buffered Canvas fallback on machines without WebGL 2.
  function projectMesh(model, v) {
    const p = model.points;
    const out = new Float32Array(p.length/STRIDE * 3);
    for (let i=0,j=0; i<p.length; i+=STRIDE,j+=3) {
      const x=p[i], y=p[i+1], z=p[i+2];
      out[j] = (v.right[0]*x+v.right[2]*z)*v.scale+v.origin[0];
      out[j+1] = (v.down[0]*x+v.down[1]*y+v.down[2]*z)*v.scale+v.origin[1];
      out[j+2] = v.eye[0]*x+v.eye[1]*y+v.eye[2]*z;
    }
    return out;
  }

  function pick(model, coords, x, y, solo) {
    const {faces:f, points:p} = model;
    let winner=0, nearest=-Infinity;
    for (let i=0; i<f.length; i+=3) {
      if (solo && p[f[i]*STRIDE+12]!==solo) continue;
      const a=f[i]*3, b=f[i+1]*3, c=f[i+2]*3;
      const ax=coords[a], bx=coords[b], cx=coords[c];
      if (x<min(ax,bx,cx) || x>max(ax,bx,cx)) continue;
      const ay=coords[a+1], by=coords[b+1], cy=coords[c+1];
      if (y<min(ay,by,cy) || y>max(ay,by,cy)) continue;
      const det=(bx-ax)*(cy-ay)-(by-ay)*(cx-ax);
      if (Math.abs(det)<1e-6) continue;
      const u=((x-ax)*(cy-ay)-(y-ay)*(cx-ax))/det;
      const t=((y-ay)*(bx-ax)-(x-ax)*(by-ay))/det;
      if (u<0 || t<0 || u+t>1) continue;
      const z=coords[a+2]*(1-u-t)+coords[b+2]*u+coords[c+2]*t;
      if (z>nearest) { nearest=z; winner=p[f[i]*STRIDE+12]; }
    }
    return winner;
  }

  function software(canvas, model) {
    const ctx=canvas.getContext('2d',{alpha:true});
    const {points:p,faces:f} = model;
    const pixels=model.atlas.context.getImageData(0,0,2048,model.atlas.image.height).data;
    const light=unit([-.53,.85,.32]);
    let frame, depth;
    return (v,hover,selected) => {
      const w=canvas.width, h=canvas.height, ratio=w/v.width;
      if (frame?.width!==w || frame.height!==h) {
        frame=ctx.createImageData(w,h);
        depth=new Float32Array(w*h);
      }
      const data=frame.data;
      data.fill(0);
      depth.fill(-Infinity);
      const coords=projectMesh(model,v);
      const half=unit(light.map((l,i)=>l+v.eye[i]));
      const brightness=new Float32Array(coords.length/3);
      const shine=new Float32Array(brightness.length);
      for (let j=0,i=0; i<p.length; i+=STRIDE,j++) {
        const nx=p[i+3],ny=p[i+4],nz=p[i+5],gloss=p[i+9];
        const diffuse=max(0,light[0]*nx+light[1]*ny+light[2]*nz);
        const spec=max(0,half[0]*nx+half[1]*ny+half[2]*nz);
        brightness[j]=gloss<0 ? 1 : .56+.13*ny+.36*diffuse;
        shine[j]=(gloss>1.5 ? .08 : max(0,gloss))*(.04+.5*spec**22);
      }
      for (let i=0; i<f.length; i+=3) {
        if (selected && p[f[i]*STRIDE+12]!==selected) continue;
        const a=f[i]*3,b=f[i+1]*3,c=f[i+2]*3;
        const ax=coords[a]*ratio, bx=coords[b]*ratio, cx=coords[c]*ratio;
        const x0=max(0,Math.ceil(min(ax,bx,cx))),x1=min(w-1,Math.floor(max(ax,bx,cx)));
        if (x1<x0) continue;
        const ay=coords[a+1]*ratio, by=coords[b+1]*ratio, cy=coords[c+1]*ratio;
        const y0=max(0,Math.ceil(min(ay,by,cy))),y1=min(h-1,Math.floor(max(ay,by,cy)));
        const det=(bx-ax)*(cy-ay)-(by-ay)*(cx-ax);
        if (y1<y0 || Math.abs(det)<1e-7) continue;
        const ia=f[i]*STRIDE,ib=f[i+1]*STRIDE,ic=f[i+2]*STRIDE;
        const mix=p[ia+12]===hover && hover && !selected ? .095 : 0;
        const lamp=v.night ? max(0,1-Math.hypot(p[ia]-model.lamp[0],p[ia+1]-model.lamp[1],p[ia+2]-model.lamp[2])*.022) : 0;
        for (let y=y0; y<=y1; y++) {
          for (let x=x0; x<=x1; x++) {
            const u=((x-ax)*(cy-ay)-(y-ay)*(cx-ax))/det;
            const t=((y-ay)*(bx-ax)-(x-ax)*(by-ay))/det;
            const k=1-u-t;
            if (u<-.00001 || t<-.00001 || k<-.00001) continue;
            const z=coords[a+2]*k+coords[b+2]*u+coords[c+2]*t, pos=y*w+x;
            if (z<=depth[pos]) continue;
            const br=brightness[f[i]]*k+brightness[f[i+1]]*u+brightness[f[i+2]]*t;
            const sh=shine[f[i]]*k+shine[f[i+1]]*u+shine[f[i+2]]*t;
            let tex=-1;
            if (p[ia+10]>=0) {
              const tx=(p[ia+10]*k+p[ib+10]*u+p[ic+10]*t)*2048|0;
              const ty=(p[ia+11]*k+p[ib+11]*u+p[ic+11]*t)*model.atlas.image.height|0;
              tex=(ty*2048+tx)*4;
              if (pixels[tex+3]<107) continue;
            }
            depth[pos]=z;
            data[pos*4+3]=255;
            for (let channel=0;channel<3;channel++) {
              const base=k*p[ia+6+channel]+u*p[ib+6+channel]+t*p[ic+6+channel];
              let value=base*br*(tex<0?255:pixels[tex+channel])+sh*255;
              if (v.night) {
                let shade=selected ? .95 : [.51,.54,.64][channel]+lamp*[.85,.5,.03][channel];
                if (p[ia+9]>1.5) shade=[1.36,1.24,1.05][channel];
                if (p[ia+9]<-1.5) shade=[.46,.7,1.1][channel];
                value*=1-v.night+shade*v.night;
              }
              data[pos*4+channel]=value*(1-mix)+mix*(channel===0?186:channel===1?209:232);
            }
          }
        }
      }
      ctx.putImageData(frame,0,0);
    };
  }

  function renderer(canvas, model, redraw) {
    const gl = canvas.getContext('webgl2', {alpha:true, antialias:true, powerPreference:'low-power'});
    let draw=gl ? gpu(gl,model) : software(canvas,model);
    if (gl) {
      canvas.addEventListener('webglcontextlost',event=>event.preventDefault());
      canvas.addEventListener('webglcontextrestored',()=>{ draw=gpu(gl,model); redraw(); });
    }
    let lastView, projected, solo;
    return {
      render(v,hover,selected,moving) {
        const density = gl ? min(2.25,max(1.5,devicePixelRatio)) : moving ? .7 : 1.65;
        const ratio = min(density, Math.sqrt(6000000/(v.width*v.height)), 5600/max(v.width,v.height));
        const w=Math.round(v.width*ratio), h=Math.round(v.height*ratio);
        if (canvas.width!==w || canvas.height!==h) { canvas.width=w; canvas.height=h; }
        draw(v,hover,selected);
        projected=null;
        lastView=v;
        solo=selected;
      },
      pick(x,y) {
        if (!lastView) return 0;
        projected ||= projectMesh(model,lastView);
        return pick(model,projected,x,y,solo);
      }
    };
  }
  return {Model, axes, view, rgb, rad, renderer};
})();
