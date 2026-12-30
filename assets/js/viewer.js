// Realistic 3D backdrop in plain WebGL 2, the same player as the Jahan Logistics site, plus live painting.
// Each scene is a few rendered pictures with depth along one camera path. The two nearest pictures are moved to the
// exact camera position and blended. A mask marks the paintable surfaces, and the paint is added in the shader.
const data = await fetch("assets/scenes/scenes.json?v=2").then((r) => r.json());
const SWAY = { a1: 0.3, a2: 0.1, a3: 0.14, a4: 0.22, a5: 0.05 };
const FOCUS = { a1: [0.42, 0.3, 0.06, 0, 0, 0], a2: [0, 0.1, 0.12, 0], a3: [0.1, 0.15, 0.1, 0], a4: [0, 0, 0], a5: [0, 0, 0.06, 0.05] };
export const VERSION = "?v=2";
export const SETS = { s: { e: "webp", d: "d", gw: 320, gh: 320, tall: 1 }, m: { e: "avif", d: "d", gw: 320, gh: 320, tall: 1 }, w: { e: "avif", d: "e", gw: 400, gh: 225, tall: 0.5625 } };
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
const cameraAt = (s, u) => lookAt(spline(data[s].P, u), spline(data[s].T, u));
const toWorld = ({ x, y, z, p }) => new Float32Array([...x, 0, ...y, 0, ...z, 0, ...p, 1]);
const QUAD = `#version 300 es
out vec2 u;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);u=p;gl_Position=vec4(p*2.-1.,0.,1.);}`;
const MESH_V = (GW, GH) => `#version 300 es
precision highp float;precision highp sampler2D;uniform sampler2D d;uniform mat4 m,vp;uniform float inv;uniform vec2 t;out vec2 u;out float z;
void main(){ivec2 g=ivec2(gl_VertexID%${GW},gl_VertexID/${GW});u=(vec2(g)+.5)/vec2(${GW}.,${GH}.);vec4 q=texelFetch(d,g,0);
z=1./max((q.r*65280.+q.g*255.)/65535.*inv,1./3500.);gl_Position=vp*(m*vec4((u*2.-1.)*t*z,-z,1.));}`;
// everything needed to paint a picture: depth -> place in the room -> old surface or fresh paint
const PAINT = `
uniform sampler2D c,d,k;uniform mat4 m;uniform float inv,kind,prog;uniform vec2 t;uniform vec3 pc,fc;
float iz(vec2 u){vec2 S=vec2(textureSize(d,0)),x=u*S-.5,f=fract(x);ivec2 a=ivec2(floor(x)),hi=ivec2(S)-1;vec4 v;
for(int i=0;i<4;i++){vec4 q=texelFetch(d,clamp(a+ivec2(i&1,i>>1),ivec2(0),hi),0);v[i]=(q.r*65280.+q.g*255.)/65535.*inv;}
return max(mix(mix(v.x,v.y,f.x),mix(v.z,v.w,f.x),f.y),1./3500.);}
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}
float fb(vec2 p){return ns(p)*.5+ns(p*2.1)*.28+ns(p*4.3)*.15+ns(p*8.7)*.07;}
vec3 coat(vec3 col,vec2 u){
vec3 E=m[3].xyz,D=mat3(m)*vec3((u*2.-1.)*t,-1.),w=E+D/iz(u);
if(kind<1.5){vec3 h=E+D*(-E.y/D.y);w=h.x>4.7?E+D*((2.4-E.y)/D.y):h;}else if(kind<2.5)w=E+D*((9.2-E.y)/D.y);
vec3 raw=vec3(.8),paint=pc;float e=0.;
if(kind<1.5){float b=floor(w.z/.185),n=fb(vec2(w.x*.9+b*5.3,w.z*2.2)),q=fb(vec2(w.x*2.6+b*9.1,w.z*21.));
raw=mix(vec3(.74,.70,.62),vec3(.88,.85,.78),smoothstep(.25,.7,n));raw*=.93+.09*h2(vec2(b,1.));raw=mix(raw,vec3(.56,.49,.41),smoothstep(.64,.76,q)*smoothstep(.46,.68,n)*.7);raw*=1.-.13*(1.-smoothstep(.5,1.7,w.z));
e=(prog*1.16-(w.x+4.9)/14.9-h2(vec2(b,3.))*.05-(ns(vec2(w.x*14.,w.z*50.))-.5)*.010)*9.;}
else if(kind<3.5){float a=kind<2.5?w.x+3.4:(w.y>21.7||w.x<3.9)?22.+(5.2-w.x):w.y,j=abs(fract(a/1.2+.5)-.5)*1.2;
raw=mix(vec3(.82,.79,.75),vec3(.87,.85,.81),fb(vec2(a,w.z)*1.6));float se=1.-smoothstep(.05,.15,j+(ns(vec2(a*7.,w.z*5.))-.5)*.05);raw=mix(raw,vec3(.95,.94,.92),se*.85);
if(kind<2.5){float l=floor(a/.27);e=((prog*28.5-l)/3.4*3.-w.z+(ns(vec2(a*38.,l))-.5)*.10)*2.2;}else{float l=floor(a/.34);e=((prog*106.-l)/9.*3.8-w.z+(ns(vec2(a*30.,l))-.5)*.12)*1.8;}}
else if(w.z<.1){float n=fb(w.xy*.9);raw=mix(vec3(.64,.61,.57),vec3(.86,.83,.79),n);raw*=1.-.28*smoothstep(.58,.74,fb(w.xy*.45+9.));paint=fc;e=prog*52.-3.-w.y+(fb(w.xy*1.4)-.5)*3.2;}
else{vec2 q=vec2(w.y+w.x,w.z);float n=fb(q*vec2(1.6,.8)),s=fb(vec2(q.x*7.,q.y*.7));raw=mix(vec3(.76,.75,.72),vec3(.66,.50,.38),smoothstep(.40,.72,n)*.8);raw=mix(raw,vec3(.48,.31,.21),smoothstep(.52,.72,s)*smoothstep(.38,.6,n)*.85);raw*=.92+.14*fb(q*11.);e=(prog*52.-1.-w.y-w.z*.7+(ns(q*vec2(9.,2.))-.5)*.5)*1.4;}
float on=smoothstep(0.,.10,e),wet=on*(1.-smoothstep(.1,2.6,e));vec3 g=col*1.10,P=g*paint+max(col-.86,0.)*.9;P=mix(P,P*1.08+.03,wet);return mix(g*raw,P,on);}
vec3 shade(vec2 u){vec3 q=texture(c,u).rgb;if(kind>4.5)return q;float a=texture(k,u).r;return a>.02?mix(q,coat(q,u),smoothstep(.04,.96,a)):q;}
`;
const MESH_F = `#version 300 es
precision highp float;precision highp sampler2D;${PAINT}in vec2 u;in float z;out vec4 o;
void main(){vec4 q=texture(d,u);float r=1./max((q.r*65280.+q.g*255.)/65535.*inv,1./3500.),bad=abs(r-z)/min(r,z);vec2 e=min(u,1.-u);float n=min(e.x,e.y);
o=vec4(shade(u),max((1.-smoothstep(.02,.12,bad))*smoothstep(0.,.16,n),.012*smoothstep(0.,.03,n)));}`;
const JOIN = `#version 300 es
precision highp float;precision highp sampler2D;${PAINT}uniform sampler2D a,b;uniform vec4 g;uniform float w,rest;in vec2 u;out vec4 o;
void main(){vec4 A=texture(a,u),B=texture(b,u);float i=(1.-w)*A.a+2e-3*A.a*A.a,l=w*B.a+2e-3*B.a*B.a,h=2e-4;
vec3 F=shade(.5+.5*((u*2.-1.)*g.xy+g.zw));o=vec4(mix((A.rgb*i+B.rgb*l+F*h)/(i+l+h),F,rest),1.);}`;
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
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  }
  /** Start loading a scene (rough steps first, so it can be shown early). Only the last few scenes stay in memory. */
  load(s) {
    let b = this.bank.get(s);
    if (!b) {
      const made = b = { keys: Array(keyCount(s)).fill(void 0), use: 0, at: 0, off: 0 };
      this.bank.set(s, made);
      const n = keyCount(s), order = [.../* @__PURE__ */ new Set([0, n - 1, ...[8, 4, 2, 1].flatMap((g) => Array.from({ length: n }, (_, i) => i).filter((i) => i % g === 0))])];
      const get = async (i, tries = 0) => {
        try {
          const [mk, c, d] = await Promise.all([s === "a5" ? null : image(`assets/scenes/${this.folder}/${s}_${i}_m.webp${VERSION}`), image(`assets/scenes/${this.folder}/${s}_${i}.${SETS[this.folder].e}${VERSION}`), image(`assets/scenes/${SETS[this.folder].d}/${s}_${i}.webp${VERSION}`)]);
          if (this.bank.get(s) !== made) return;
          made.keys[i] = { c: this.texture(c, true), d: this.texture(d, false), k: mk ? this.texture(mk, true) : null };
          if (!made.at && made.keys.filter(Boolean).length > 1) made.at = performance.now();
        } catch {
          if (tries < 3) {
            await new Promise((r) => setTimeout(r, 1200 * (tries + 1)));
            return get(i, tries + 1);
          }
        }
      };
      void (async () => {
        const rest = [...order];
        await Promise.all([0, 1, 2, 3].map(async () => {
          while (rest.length) await get(rest.shift());
        }));
      })();
    }
    b.use = ++this.tick;
    if (this.bank.size > KEEP) {
      const [old, v] = [...this.bank].sort((x, y) => x[1].use - y[1].use)[0];
      v.keys.forEach((k) => {
        if (k) {
          this.gl.deleteTexture(k.c);
          this.gl.deleteTexture(k.d); if (k.k) this.gl.deleteTexture(k.k);
        }
      });
      this.bank.delete(old);
    }
    return b;
  }
  /** Draw scene `a`, or a dissolve from `a` to `b`. Returns false while nothing is ready yet. */
  draw(a, b, mix, look) {
    const now = performance.now(), dt = clamp((now - this.clock) / 1e3, 0, 0.4);
    this.clock = now;
    this.dt = dt;
    this.calm = look.calm;
    this.resize(dt);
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
    if (this.painted && this.quality === 1) {
      this.slow = dt > 0.055 ? this.slow + 1 : Math.max(0, this.slow - 0.5);
      if (this.slow > 60) this.quality = 0.8;
    }
    const r = Math.min(devicePixelRatio || 1, 1.5) * this.quality, W = Math.round(this.canvas.clientWidth * r), H = Math.round(this.canvas.clientHeight * r), key = `${W}x${H}`;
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
    let near = 0;
    bank.keys.forEach((k2, i) => {
      if (k2 && Math.abs(i / (n - 1) - u) < Math.abs(near - u)) near = i / (n - 1);
    });
    bank.off += ((this.calm ? clamp(near - u, -0.13, 0.13) : 0) - bank.off) * (1 - Math.exp(-2.6 * this.dt));
    u = clamp(u + bank.off);
    const x = u * (n - 1);
    let lo = -1, hi = -1;
    for (let i = 0; i < n; i++) if (bank.keys[i]) {
      if (i <= x) lo = i;
      if (i >= x && hi < 0) hi = i;
    }
    if (lo < 0 || hi < 0) return false;
    if (lo === hi) {
      if (bank.keys[lo + 1]) hi = lo + 1;
      else if (bank.keys[lo - 1]) lo = lo - 1;
    }
    const cam = cameraAt(s, u), k = SWAY[s] * (1 - look.settle), sx = look.mx * k + Math.sin(look.t * 0.45) * k * 0.3, sy = look.my * k * 0.5 + Math.sin(look.t * 0.33 + 1) * k * 0.16;
    const p = cam.p.map((v, i) => v + cam.x[i] * sx + cam.y[i] * sy);
    const full = Math.tan(S.fov / 2), tall = full * SETS[this.folder].tall, a = this.W / this.H, mx = full * 0.93, my = tall * 0.93;
    const hx = Math.min(full * 0.87, my * a), hy = hx / a, room = mx - hx, rx = Math.max(0, room), ry = Math.max(0, my - hy);
    const ox = clamp((along(FOCUS[s], u) * 0.87 + look.mx * 0.014 + Math.sin(look.t * 0.4) * 6e-3) * full, -rx, rx), oy = clamp(((a > 1 ? -0.05 : 0) + look.my * 8e-3 + Math.sin(look.t * 0.3 + 1) * 4e-3) * full, -ry, ry);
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
      gl.uniform2f(m.u("t"), full, tall);
      this.paint(m, s, u, key, look); gl.drawElements(gl.TRIANGLES, this.count, gl.UNSIGNED_INT, 0);
    });
    gl.disable(gl.DEPTH_TEST);
    const j = this.join, f = hi === lo ? 0 : (x - lo) / (hi - lo);
    gl.useProgram(j.p);
    gl.bindFramebuffer(gl.FRAMEBUFFER, into().f);
    this.bind(j, "a", 0, this.a.t);
    this.bind(j, "b", 1, this.b.t);
    const near2 = f < 0.5 ? lo : hi, held = bank.keys[near2]; this.bind(j, "c", 2, held.c); this.bind(j, "d", 3, held.d); gl.uniformMatrix4fv(j.u("m"), false, toWorld(cameraAt(s, near2 / (n - 1)))); gl.uniform1f(j.u("inv"), S.inv[near2]); gl.uniform2f(j.u("t"), full, tall); this.paint(j, s, u, held, look);
    gl.uniform4f(j.u("g"), hx / full, hy / tall, ox / full, oy / tall);
    gl.uniform1f(j.u("w"), ease(f, 0.36, 0.64));
    gl.uniform1f(j.u("rest"), ease(look.settle, 0.7, 0.97) * (1 - ease(Math.min(f, 1 - f), 0.02, 0.08)));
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
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, img);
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
const image = async (src) => {
  const i = new Image();
  i.src = src;
  await i.decode();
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
