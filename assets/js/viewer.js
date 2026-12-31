// Realistic 3D backdrop in plain WebGL 2, with live painting.
// Each scene is a close sequence of rendered pictures with depth along one camera path. The two pictures on either side
// of the camera are moved to its exact position and joined, so the view stays sharp while scrolling. Only the pictures
// near the camera are kept on the graphics chip. A mask marks the paintable surfaces; the paint is added in the shader.
const data = await fetch("assets/scenes/scenes.json?v=4").then((r) => r.json());
const SWAY = { a1: 0.3, a2: 0.1, a3: 0.14, a4: 0.22, a5: 0.05 };
const FOCUS = { a1: [0.42, 0.3, 0.06, 0, 0, 0], a2: [0, 0.1, 0.12, 0], a3: [0.1, 0.15, 0.1, 0], a4: [0, 0, 0], a5: [0, 0, 0.06, 0.05] };
export const VERSION = "?v=4";
// w, l: laptops (large, small); m, s: phones. "side" is half the picture's width and "tall" half its height, in camera units
export const SETS = {
  w: { e: "avif", d: "e", gw: 640, gh: 360, side: 0.75, tall: 0.421875 }, l: { e: "webp", d: "e", gw: 640, gh: 360, side: 0.75, tall: 0.421875 },
  m: { e: "avif", d: "d", gw: 352, gh: 480, side: 0.4125, tall: 0.5625 }, s: { e: "webp", d: "d", gw: 352, gh: 480, side: 0.4125, tall: 0.5625 }
};
const COARSE = 5, REACH = 4; // every 5th picture stays ready; the rest only within 4 steps of the camera
const KEEP = 3, FADE = 1.3;
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const ease = (v, a = 0, b = 1) => {
  const k = clamp((v - a) / (b - a));
  return k * k * (3 - 2 * k);
};
export const keyCount = (s) => data[s].inv.length;
const along = (a, u) => {
  const x = clamp(u) * (a.length - 1), i = Math.min(a.length - 2, Math.floor(x));
  return a[i] + (a[i + 1] - a[i]) * (x - i);
};
const spline = (pts, u) => {
  const n = pts.length - 1, x = clamp(u, 0, 0.99999) * n, i = Math.floor(x), f = x - i;
  const [a, b, c, d] = [-1, 0, 1, 2].map((j) => pts[clamp(i + j, 0, n)]);
  return [0, 1, 2].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * f + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * f * f + (-a[k] + 3 * b[k] - 3 * c[k] + d[k]) * f ** 3));
};
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a) => {
  const l = Math.hypot(...a) || 1;
  return a.map((v) => v / l);
};
const lookAt = (p, t) => {
  const z = unit(p.map((v, i) => v - t[i])), x = unit(cross([0, 0, 1], z));
  return { x, y: cross(z, x), z, p };
};
// phone pictures are cut out around the subject, so each has its own sideways offset
const shift = (s, u, side) => side > 0.7 ? 0 : clamp(along(FOCUS[s], u) * 0.6525, side - 0.75, 0.75 - side);
const cameraAt = (s, u) => lookAt(spline(data[s].P, u), spline(data[s].T, u));
const toWorld = ({ x, y, z, p }) => new Float32Array([...x, 0, ...y, 0, ...z, 0, ...p, 1]);
const QUAD = `#version 300 es
out vec2 u;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);u=p;gl_Position=vec4(p*2.-1.,0.,1.);}`;
const MESH_V = (GW, GH) => `#version 300 es
precision highp float;precision highp sampler2D;uniform sampler2D d;uniform mat4 m,vp;uniform float inv,off;uniform vec2 t;out vec2 u;out float z;
void main(){ivec2 g=ivec2(gl_VertexID%${GW},gl_VertexID/${GW});u=(vec2(g)+.5)/vec2(${GW}.,${GH}.);vec4 q=texelFetch(d,g,0);
z=1./max((q.r*65280.+q.g*255.)/65535.*inv,1./3500.);gl_Position=vp*(m*vec4(((u*2.-1.)*t+vec2(off,0.))*z,-z,1.));}`;
// everything needed to paint a picture: depth -> place in the room -> old surface or fresh paint
const PAINT = `
uniform sampler2D c,d,k;uniform mat4 m;uniform float inv,off,kind,prog;uniform vec2 t;uniform vec3 pc,fc;
float iz(vec2 u){vec2 S=vec2(textureSize(d,0)),x=u*S-.5,f=fract(x);ivec2 a=ivec2(floor(x)),hi=ivec2(S)-1;vec4 v;
for(int i=0;i<4;i++){vec4 q=texelFetch(d,clamp(a+ivec2(i&1,i>>1),ivec2(0),hi),0);v[i]=(q.r*65280.+q.g*255.)/65535.*inv;}
return max(mix(mix(v.x,v.y,f.x),mix(v.z,v.w,f.x),f.y),1./3500.);}
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}
float fb(vec2 p){return ns(p)*.5+ns(p*2.1)*.28+ns(p*4.3)*.15+ns(p*8.7)*.07;}
vec3 coat(vec3 col,vec2 u){
vec3 E=m[3].xyz,D=mat3(m)*vec3((u*2.-1.)*t+vec2(off,0.),-1.),w=E+D/iz(u);
if(kind<1.5){vec3 h=E+D*(-E.y/D.y);w=h.x>4.7?E+D*((2.4-E.y)/D.y):h;}else if(kind<2.5)w=E+D*((9.2-E.y)/D.y);
else if(kind<3.5){if(w.x<4.05||w.x>4.7){vec3 q=E+D*((5.2-E.x)/max(D.x,1e-4));w=D.x>1e-3&&q.y<22.?q:E+D*((22.-E.y)/D.y);}}
else if(D.z<0.&&abs(w.x)<4.2){vec3 q=E+D*(-E.z/D.z);float zt=E.z+D.z*((sign(D.x)*4.35-E.x)/(abs(D.x)<1e-4?1e-4:D.x));if(abs(q.x)<4.3||zt<.5)w=vec3(q.xy,0.);}
vec3 raw=vec3(.8),paint=pc;float e=0.;
if(kind<1.5){float b=floor(w.z/.185),n=fb(vec2(w.x*.9+b*5.3,w.z*2.2)),q=fb(vec2(w.x*2.6+b*9.1,w.z*21.));
raw=mix(vec3(.74,.70,.62),vec3(.88,.85,.78),smoothstep(.25,.7,n));raw*=.93+.09*h2(vec2(b,1.));raw=mix(raw,vec3(.56,.49,.41),smoothstep(.64,.76,q)*smoothstep(.46,.68,n)*.7);raw*=1.-.13*(1.-smoothstep(.5,1.7,w.z));
e=(prog*1.16-(w.x+4.9)/14.9-h2(vec2(b,3.))*.05-(fb(vec2(w.x*2.2+b*3.1,w.z*70.))-.5)*.05-(ns(vec2(w.x*16.,w.z*90.))-.5)*.012)*9.;}
else if(kind<3.5){float a=kind<2.5?w.x+3.4:(w.y>21.7||w.x<3.9)?22.+(5.2-w.x):w.y,j=abs(fract(a/1.2+.5)-.5)*1.2;
raw=mix(vec3(.82,.79,.75),vec3(.87,.85,.81),fb(vec2(a,w.z)*1.6));float se=1.-smoothstep(.05,.15,j+(ns(vec2(a*7.,w.z*5.))-.5)*.05);raw=mix(raw,vec3(.95,.94,.92),se*.85);
float W=kind<2.5?.27:.34,aw=a+(ns(vec2(a*2.,w.z*5.))-.5)*.035+(ns(vec2(a*20.,w.z*40.))-.5)*.02,l=floor(aw/W),top=h2(vec2(l,7.))*.5;
float front=kind<2.5?(prog*28.5-l)/3.4*3.-top*step(.001,1.-prog):(prog*106.-l)/9.*3.8-top*step(.001,1.-prog);
e=(front-w.z+(fb(vec2(a*16.,w.z*7.+l))-.5)*.34+(ns(vec2(a*70.,w.z*70.))-.5)*.16)*.9;}
else if(w.z<.1){float n=fb(w.xy*.9);raw=mix(vec3(.64,.61,.57),vec3(.86,.83,.79),n);raw*=1.-.28*smoothstep(.58,.74,fb(w.xy*.45+9.));paint=fc;e=prog*52.-3.-w.y+(fb(w.xy*1.4)-.5)*3.2;}
else{vec2 q=vec2(w.y+w.x,w.z);float n=fb(q*vec2(1.6,.8)),s=fb(vec2(q.x*7.,q.y*.7));raw=mix(vec3(.76,.75,.72),vec3(.66,.50,.38),smoothstep(.40,.72,n)*.8);raw=mix(raw,vec3(.48,.31,.21),smoothstep(.52,.72,s)*smoothstep(.38,.6,n)*.85);raw*=.92+.14*fb(q*11.);e=(prog*52.-1.-w.y-w.z*.7+(ns(q*vec2(9.,2.))-.5)*.5)*1.4;}
float on=smoothstep(0.,kind>1.5&&kind<3.5?.045:.10,e),wet=on*(1.-smoothstep(.1,2.6,e));vec3 g=col*1.10,P=g*paint+max(col-.86,0.)*.9;P=mix(P,P*1.08+.03,wet);return mix(g*raw,P,on);}
vec3 shade(vec2 u){vec3 q=texture(c,u).rgb;if(kind>4.5)return q;float a=texture(k,u).r;return a>.02?mix(q,coat(q,u),smoothstep(.04,.96,a)):q;}
`;
const MESH_F = `#version 300 es
precision highp float;precision highp sampler2D;${PAINT}in vec2 u;in float z;out vec4 o;
void main(){vec4 q=texture(d,u);float r=1./max((q.r*65280.+q.g*255.)/65535.*inv,1./3500.),bad=abs(r-z)/min(r,z);vec2 e=min(u,1.-u);float n=min(e.x,e.y);
o=vec4(shade(u),max((1.-smoothstep(.015,.06,bad))*smoothstep(0.,.10,n),.012*smoothstep(0.,.02,n)));}`;
const JOIN = `#version 300 es
precision highp float;precision highp sampler2D;${PAINT}uniform sampler2D a,b;uniform vec4 g;uniform float w,rest;in vec2 u;out vec4 o;
void main(){vec4 A=texture(a,u),B=texture(b,u);float i=(1.-w)*A.a+2e-3*A.a*A.a,l=w*B.a+2e-3*B.a*B.a,h=1e-8;
vec3 P=(A.rgb*i+B.rgb*l)/max(i+l,1e-6);if(rest>0.||i+l<1e-6){vec3 F=shade(.5+.5*((u*2.-1.)*g.xy+g.zw));P=mix((A.rgb*i+B.rgb*l+F*h)/max(i+l+h,1e-6),F,rest);}o=vec4(P,1.);}`;
const MIX = `#version 300 es
precision highp float;uniform sampler2D a,b;uniform float w,n;in vec2 u;out vec4 o;
void main(){vec3 c=mix(texture(a,u).rgb,texture(b,u).rgb,w);vec2 p=floor(gl_FragCoord.xy);c+=n*(fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453)-.5);o=vec4(c,1.);}`;
export class SceneEngine {
  gl;
  bank = /* @__PURE__ */ new Map();
  tick = 0;
  seen = [];
  fade = 0;
  clock = 0;
  painted = false;
  size = "";
  W = 1;
  H = 1;
  quality = 1;
  slow = 0;
  mesh;
  join;
  mixer;
  a;
  b;
  c1;
  c2;
  out;
  hold;
  folder;
  count;
  dt = 0;
  calm = false;
  queue = [];
  pace = 16;
  canvas;
  constructor(canvas, folder) {
    const gl = canvas.getContext("webgl2", { alpha: true, antialias: false, depth: false, powerPreference: "high-performance" });
    if (!gl) throw new Error("WebGL 2 is not available");
    this.gl = gl;
    this.canvas = canvas;
    this.folder = folder;
    this.mesh = program(gl, MESH_V(SETS[folder].gw, SETS[folder].gh), MESH_F);
    this.join = program(gl, QUAD, JOIN);
    this.mixer = program(gl, QUAD, MIX);
    const { gw, gh } = SETS[folder], idx = new Uint32Array(this.count = (gw - 1) * (gh - 1) * 6);
    let q = 0;
    for (let y = 0; y < gh - 1; y++) for (let x = 0; x < gw - 1; x++) {
      const k = y * gw + x;
      idx.set([k, k + 1, k + gw, k + 1, k + gw + 1, k + gw], q);
      q += 6;
    }
    gl.bindVertexArray(gl.createVertexArray());
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); // the picture files are already stored bottom row first
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  }
  /** Start loading a scene: every 5th picture first, then the ones closest to the camera. Only the last few scenes stay in memory. */
  load(s) {
    let b = this.bank.get(s);
    if (!b) {
      const n = keyCount(s), made = b = { keys: Array(n).fill(void 0), files: Array(n).fill(void 0), busy: new Set(), x: 0, use: 0, at: 0, off: 0 };
      this.bank.set(s, made);
      const set = SETS[this.folder], dir = `assets/scenes/${this.folder}/${s}_`, left = new Set(made.keys.keys());
      const next = () => { let best = -1, score = 1e9; for (const i of left) { const away = Math.abs(i - made.x), v = away < 5 ? away : i % COARSE && i !== n - 1 ? 100 + away : 10 + away; if (v < score) { score = v; best = i; } } left.delete(best); return best; };
      const file = async (url, tries = 0) => { try { const r = await fetch(url + VERSION); if (!r.ok) throw new Error(url); return await r.blob(); } catch (e) { if (tries > 2) throw e; await new Promise((r) => setTimeout(r, 1200 * (tries + 1))); return file(url, tries + 1); } };
      for (let q = 0; q < 8; q++) void (async () => {
        while (left.size && this.bank.get(s) === made) { const i = next(); try { const f = await Promise.all([file(`${dir}${i}.${set.e}`), file(`assets/scenes/${set.d}/${s}_${i}.webp`), s === "a5" ? null : file(`${dir}${i}_m.webp`)]); if (this.bank.get(s) === made) made.files[i] = f; } catch { /* the neighbouring pictures cover a missing one */ } }
      })();
    }
    b.use = ++this.tick;
    if (this.bank.size > KEEP) {
      const [old, v] = [...this.bank].sort((x, y) => x[1].use - y[1].use)[0];
      this.bank.delete(old); v.keys.forEach((k) => this.drop(k));
    }
    this.keep(s, b);
    return b;
  }
  drop(k) { if (k) for (const t of [k.c, k.d, k.k]) if (t) this.gl.deleteTexture(t); }
  /** Put the pictures around the camera on the graphics chip and remove far ones. */
  keep(s, b) {
    const n = b.keys.length, coarse = (i) => i % COARSE === 0 || i === n - 1;
    b.keys.forEach((k, i) => { if (k && !coarse(i) && Math.abs(i - b.x) > REACH + 2) { this.drop(k); b.keys[i] = void 0; } });
    const want = b.files.map((f, i) => i).filter((i) => b.files[i] && !b.keys[i] && !b.busy.has(i) && (coarse(i) || Math.abs(i - b.x) <= REACH)).sort((p, q) => Math.abs(p - b.x) - Math.abs(q - b.x));
    while (want.length && b.busy.size < 3) {
      const i = want.shift(); b.busy.add(i);
      Promise.all(b.files[i].map((f) => f ? picture(f) : null)).then((parts) => { if (this.bank.get(s) === b) this.queue.push({ s, b, i, parts, made: [], step: 0 }); else b.busy.delete(i); }).catch(() => { b.files[i] = void 0; b.busy.delete(i); });
    }
  }
  /** Send waiting pictures to the graphics chip, a little per frame so scrolling never stops for them. */
  feed() {
    let left = this.queue.some((q) => !q.b.at) ? 9 : 1;
    while (left-- > 0 && this.queue.length) {
      const q = this.queue[0], part = q.parts[q.step], gone = this.bank.get(q.s) !== q.b;
      if (!gone) q.made[q.step] = part ? this.texture(part, [1, 0, 2][q.step]) : null;
      part?.close?.(); q.step++;
      if (gone) { q.parts.slice(q.step).forEach((x) => x?.close?.()); q.made.forEach((t) => t && this.gl.deleteTexture(t)); this.queue.shift(); q.b.busy.delete(q.i); }
      else if (q.step === 3) { q.b.keys[q.i] = { c: q.made[0], d: q.made[1], k: q.made[2] }; if (!q.b.at) q.b.at = performance.now(); this.queue.shift(); q.b.busy.delete(q.i); }
    }
  }
  /** Draw scene `a`, or a dissolve from `a` to `b`. Returns false while nothing is ready yet. */
  draw(a, b, mix, look) {
    const now = performance.now(), dt = clamp((now - this.clock) / 1e3, 0, 0.4);
    this.clock = now;
    this.dt = dt;
    this.calm = look.calm;
    this.resize(dt);
    this.feed();
    let one = this.view(a, look, () => this.c1), two = b && mix > 1e-3 ? this.view(b, look, () => this.c2) : false;
    const got = [];
    if (!one && !two) return false;
    if (!one) {
      mix = 1;
      got.push(b[0]);
    } else {
      got.push(a[0]);
      if (two) {
        mix *= ease((now - this.bank.get(b[0]).at) / 1e3, 0, 0.9);
        if (mix > 0.02) got.push(b[0]);
      } else mix = 0;
    }
    if (this.painted && !got.some((s) => this.seen.includes(s))) {
      [this.out, this.hold] = [this.hold, this.out];
      this.fade = 1;
    }
    this.seen = got;
    this.fade = Math.max(0, this.fade - dt / FADE);
    this.painted = true;
    this.blend(this.c1, this.c2, mix, this.out, 0);
    this.blend(this.out, this.hold, ease(this.fade), null, 0.012);
    return true;
  }
  destroy() {
    this.bank.clear();
    this.gl.getExtension("WEBGL_lose_context")?.loseContext();
  }
  resize(dt) {
    // if the device cannot keep up over a longer stretch, draw slightly fewer pixels, once
    if (this.painted && dt < 0.2) { this.pace += (dt * 1e3 - this.pace) * 0.03; this.slow = this.pace > 30 ? this.slow + 1 : 0; if (this.slow > 80 && this.quality === 1) { this.quality = 0.75; this.slow = 0; } }
    const r = Math.min(devicePixelRatio || 1, 2) * this.quality, W = Math.round(this.canvas.clientWidth * r), H = Math.round(this.canvas.clientHeight * r), key = `${W}x${H}`;
    if (key === this.size || !W || !H) return;
    this.size = key;
    this.W = this.canvas.width = W;
    this.H = this.canvas.height = H;
    this.painted = false;
    const gl = this.gl, make = (old, depth) => {
      if (old) {
        gl.deleteTexture(old.t);
        gl.deleteFramebuffer(old.f);
        if (old.d) gl.deleteRenderbuffer(old.d);
      }
      const t = gl.createTexture(), f = gl.createFramebuffer();
      let d = null;
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, W, H);
      params(gl, gl.LINEAR, gl.LINEAR);
      gl.bindFramebuffer(gl.FRAMEBUFFER, f);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
      if (depth) {
        d = gl.createRenderbuffer();
        gl.bindRenderbuffer(gl.RENDERBUFFER, d);
        gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, W, H);
        gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, d);
      }
      return { t, f, d };
    };
    this.a = make(this.a, true);
    this.b = make(this.b, true);
    this.c1 = make(this.c1, false);
    this.c2 = make(this.c2, false);
    this.out = make(this.out, false);
    this.hold = make(this.hold, false);
  }
  view([s, u], look, into) {
    const S = data[s], bank = this.load(s), n = S.inv.length;
    bank.x = u * (n - 1);
    const ready = bank.keys.map((k2, i) => k2 ? i : -1).filter((i) => i >= 0);
    if (!ready.length) return false;
    const pick = (x2) => ready.reduce((p2, i) => Math.abs(i - x2) < Math.abs(p2 - x2) ? i : p2, ready[0]);
    const step = 1 / (n - 1), near = pick(bank.x) * step;
    bank.off += ((this.calm ? clamp(near - u, -0.7 * step, 0.7 * step) : 0) - bank.off) * (1 - Math.exp(-4 * this.dt));
    u = clamp(u + bank.off);
    let x = u * (n - 1), lo = ready.filter((i) => i <= x).pop() ?? -1, hi = ready.find((i) => i >= x) ?? -1, held = 0;
    if (lo < 0 || hi < 0 || hi - lo > (this.calm ? 2 : COARSE + 1)) { lo = hi = pick(x); x = lo; u = lo * step; held = 1; } // neighbours still loading: show the nearest picture as it is, never a stretched one
    const cam = cameraAt(s, u), k = held ? 0 : SWAY[s] * 0.6 * (1 - look.settle), sx = look.mx * k + Math.sin(look.t * 0.45) * k * 0.3, sy = look.my * k * 0.5 + Math.sin(look.t * 0.33 + 1) * k * 0.16;
    const p = cam.p.map((v, i) => v + cam.x[i] * sx + cam.y[i] * sy);
    const full = Math.tan(S.fov / 2), { side, tall } = SETS[this.folder], a = this.W / this.H, mx = side * 0.94, my = tall * 0.94, mid = shift(s, u, side);
    const hx = Math.min(full * 0.87, my * a, mx), hy = hx / a, room = mx - hx, rx = Math.max(0, room), ry = Math.max(0, my - hy);
    const ox = mid + clamp((along(FOCUS[s], u) * 0.87 + look.mx * 0.014 + Math.sin(look.t * 0.4) * 6e-3) * full - mid, -rx, rx), oy = clamp(((a > 1 ? -0.05 : 0) + look.my * 8e-3 + Math.sin(look.t * 0.3 + 1) * 4e-3) * full, -ry, ry);
    const N = 0.05, F = 9e3, { x: X, y: Y, z: Z } = cam, tx = -dot(X, p), ty = -dot(Y, p), tz = -dot(Z, p), A = ox / hx, B = oy / hy, C = -(F + N) / (F - N), D = -2 * F * N / (F - N), vp = new Float32Array(16);
    for (let i = 0; i < 4; i++) {
      const vx = i < 3 ? X[i] : tx, vy = i < 3 ? Y[i] : ty, vz = i < 3 ? Z[i] : tz;
      vp[i * 4] = vx / hx + A * vz;
      vp[i * 4 + 1] = vy / hy + B * vz;
      vp[i * 4 + 2] = C * vz + (i === 3 ? D : 0);
      vp[i * 4 + 3] = -vz;
    }
    const gl = this.gl, m = this.mesh;
    gl.useProgram(m.p);
    gl.enable(gl.DEPTH_TEST);
    gl.viewport(0, 0, this.W, this.H);
    gl.clearColor(0, 0, 0, 0);
    [[lo, this.a], [hi, this.b]].forEach(([i, target]) => {
      const key = bank.keys[i];
      gl.bindFramebuffer(gl.FRAMEBUFFER, target.f);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      this.bind(m, "c", 0, key.c);
      this.bind(m, "d", 1, key.d);
      gl.uniformMatrix4fv(m.u("m"), false, toWorld(cameraAt(s, i / (n - 1))));
      gl.uniformMatrix4fv(m.u("vp"), false, vp);
      gl.uniform1f(m.u("inv"), S.inv[i]);
      gl.uniform2f(m.u("t"), side, tall); gl.uniform1f(m.u("off"), shift(s, i / (n - 1), side));
      this.paint(m, s, u, key, look); gl.drawElements(gl.TRIANGLES, this.count, gl.UNSIGNED_INT, 0);
    });
    gl.disable(gl.DEPTH_TEST);
    const j = this.join, f = hi === lo ? 0 : (x - lo) / (hi - lo);
    gl.useProgram(j.p);
    gl.bindFramebuffer(gl.FRAMEBUFFER, into().f);
    this.bind(j, "a", 0, this.a.t);
    this.bind(j, "b", 1, this.b.t);
    const near2 = f < 0.5 ? lo : hi, pic = bank.keys[near2]; this.bind(j, "c", 2, pic.c); this.bind(j, "d", 3, pic.d); gl.uniformMatrix4fv(j.u("m"), false, toWorld(cameraAt(s, near2 / (n - 1)))); gl.uniform1f(j.u("inv"), S.inv[near2]); gl.uniform2f(j.u("t"), side, tall); gl.uniform1f(j.u("off"), shift(s, near2 / (n - 1), side)); this.paint(j, s, u, pic, look);
    gl.uniform4f(j.u("g"), hx / side, hy / tall, (ox - shift(s, near2 / (n - 1), side)) / side, oy / tall);
    gl.uniform1f(j.u("w"), ease(f, 0.36, 0.64));
    gl.uniform1f(j.u("rest"), held ? 1 : ease(look.settle, 0.7, 0.97) * (1 - ease(Math.min(f, 1 - f), 0.02, 0.08)));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    return true;
  }
  blend(a, b, w, into, grain) {
    const gl = this.gl, m = this.mixer;
    gl.useProgram(m.p);
    gl.bindFramebuffer(gl.FRAMEBUFFER, into ? into.f : null);
    gl.viewport(0, 0, this.W, this.H);
    this.bind(m, "a", 0, a.t);
    this.bind(m, "b", 1, b.t);
    gl.uniform1f(m.u("w"), w);
    gl.uniform1f(m.u("n"), grain);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  paint(p, s, u, key, look) {
    const gl = this.gl, kind = +s[1]; gl.uniform1f(p.u("kind"), kind); if (kind > 4) return;
    this.bind(p, "k", 4, key.k); gl.uniform1f(p.u("prog"), look.paint(s, u)); gl.uniform3fv(p.u("pc"), look.colour[s]); gl.uniform3fv(p.u("fc"), look.floor);
  }
  bind(m, name, slot, t) {
    const gl = this.gl;
    gl.activeTexture(gl.TEXTURE0 + slot);
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.uniform1i(m.u(name), slot);
  }
  texture(img, smooth) {
    const gl = this.gl, t = gl.createTexture();
    gl.activeTexture(gl.TEXTURE7);
    gl.bindTexture(gl.TEXTURE_2D, t);
    if (smooth === 2) gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, img);
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, img);
    if (smooth) gl.generateMipmap(gl.TEXTURE_2D);
    params(gl, smooth ? gl.LINEAR_MIPMAP_LINEAR : gl.NEAREST, smooth ? gl.LINEAR : gl.NEAREST);
    return t;
  }
}
const params = (gl, min, mag) => {
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, min);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, mag);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
};
const picture = async (blob) => {
  try { return await createImageBitmap(blob, { premultiplyAlpha: "none", colorSpaceConversion: "none" }); } catch { /* older browsers */ }
  const i = new Image(), url = URL.createObjectURL(blob);
  i.src = url;
  try { await i.decode(); } finally { URL.revokeObjectURL(url); }
  return i;
};
function program(gl, vs, fs) {
  const p = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    gl.attachShader(p, s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s) || "Shader error");
  }
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || "Link error");
  const c = /* @__PURE__ */ new Map();
  return { p, u: (n) => {
    if (!c.has(n)) c.set(n, gl.getUniformLocation(p, n));
    return c.get(n);
  } };
}
