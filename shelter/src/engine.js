/* 三维底层：方块拼装、分档灯光、方块状影子。和场景无关，可以单独拿去拍动画。
   灯光规矩：受光按 1/4 米的小格算，亮度分 5 档硬边；全画面只有一种醒目颜色 ACCENT。 */
const Engine = (() => {
  const T = THREE, LAMPS = 8;
  T.ColorManagement.enabled = false;
  const ACCENT = [1, .40, .10], HOT = [1, .78, .50];

  /* ---------- 方块拼装 ---------- */
  function rng(seed) { let s = seed >>> 0; return () => ((s = Math.imul(s ^ (s >>> 15), 1 | s) + 0x6D2B79F5 | 0, ((s ^ (s >>> 14)) >>> 0) / 4294967296)); }
  const hex = c => Array.isArray(c) ? c : [(c >> 16 & 255) / 255, (c >> 8 & 255) / 255, (c & 255) / 255];
  const FACES = [ // 法线, 起角, u 方向, v 方向
    [[1, 0, 0], [1, 0, 1], [0, 0, -1], [0, 1, 0]], [[-1, 0, 0], [0, 0, 0], [0, 0, 1], [0, 1, 0]],
    [[0, 1, 0], [0, 1, 1], [1, 0, 0], [0, 0, -1]], [[0, -1, 0], [0, 0, 0], [1, 0, 0], [0, 0, 1]],
    [[0, 0, 1], [0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [1, 0, 0], [-1, 0, 0], [0, 1, 0]]];
  class Boxes {
    constructor(seed = 7) { this.p = []; this.n = []; this.c = []; this.g = []; this.i = []; this.r = rng(seed); this.m = null; }
    /* x,z 是中心，y 是底。o: cell 每格多大（换色用），vary 颜色起伏，glow 接哪盏灯，skip 不画哪几面，foot 贴地压暗 */
    box(x, y, z, w, h, d, col, o = {}) {
      const c = hex(col), S = [w, h, d], O = [x - w / 2, y, z - d / 2], v3 = new T.Vector3(), cell = o.cell || 1e9, vary = o.vary ?? .07, m = this.m;
      FACES.forEach(([n, a, u, v], fi) => {
        if (o.skip && o.skip.includes(fi)) return;
        const L = k => Math.abs(k[0] * w + k[1] * h + k[2] * d), nu = Math.max(1, Math.round(L(u) / cell)), nv = Math.max(1, Math.round(L(v) / cell));
        for (let iu = 0; iu < nu; iu++) for (let iv = 0; iv < nv; iv++) {
          const k = 1 + (this.r() - .5) * 2 * vary, b = this.p.length / 3;
          for (const [du, dv] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
            const fu = (iu + du) / nu, fv = (iv + dv) / nv, q = [0, 1, 2].map(j => O[j] + (a[j] + u[j] * fu + v[j] * fv) * S[j]);
            const foot = o.foot && fi != 2 && fi != 3 && fv == 0 ? o.foot : 1;
            v3.set(...q); if (m) v3.applyMatrix4(m); this.p.push(v3.x, v3.y, v3.z);
            v3.set(...n); if (m) v3.transformDirection(m); this.n.push(v3.x, v3.y, v3.z);
            this.c.push(c[0] * k * foot, c[1] * k * foot, c[2] * k * foot); this.g.push(o.glow || 0);
          }
          this.i.push(b, b + 1, b + 2, b, b + 2, b + 3);
        }
      });
      return this;
    }
    /* 在一个挪动过、转过的坐标里拼 */
    at(x, y, z, ry, fn, rx = 0, rz = 0) { const o = new T.Object3D(), old = this.m; o.position.set(x, y, z); o.rotation.set(rx, ry, rz, 'YXZ'); o.updateMatrix(); this.m = old ? old.clone().multiply(o.matrix) : o.matrix.clone(); fn(this); this.m = old; return this; }
    geo() { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(this.p), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(this.n), 3)); g.setAttribute('tint', new T.BufferAttribute(new Float32Array(this.c), 3)); g.setAttribute('glow', new T.BufferAttribute(new Float32Array(this.g), 1)); g.setIndex(this.i); return g; }
  }

  /* ---------- 材质 ---------- */
  const VS = `
    attribute vec3 tint; attribute float glow; varying vec3 vW,vN,vC; varying float vG;
    void main(){ vec4 p=vec4(position,1.); vec3 n=normal; vC=tint; vG=glow;
    #ifdef USE_INSTANCING
      p=instanceMatrix*p; n=mat3(instanceMatrix)*n;
    #endif
    #ifdef USE_INSTANCING_COLOR
      vC*=instanceColor;
    #endif
      p=modelMatrix*p; vW=p.xyz; vN=mat3(modelMatrix)*n; gl_Position=projectionMatrix*viewMatrix*p; }`;
  const FS = `
    precision highp float; precision highp sampler2D;
    varying vec3 vW,vN,vC; varying float vG;
    uniform vec4 lampP[${LAMPS}]; uniform float lampI[${LAMPS}]; uniform float glowI[12];
    uniform vec3 sky,gnd,moon,moonDir,fogC,accent,hot; uniform vec2 fogR; uniform float snap,cam;
    uniform sampler2D moonMap,spotMap; uniform mat4 moonM,spotM; uniform vec3 spotP; uniform float spotI;
    float lit(sampler2D m,vec4 q,float bias){ vec3 s=q.xyz/q.w*.5+.5; if(s.x<0.||s.x>1.||s.y<0.||s.y>1.||s.z>1.) return 1.; return step(s.z-bias,texture2D(m,s.xy).r); }
    void main(){
      vec3 n=normalize(vN), P=vW;
      if(snap>.5) P=(floor((vW-n*.03)*4.)+.5)/4.;          // 小格中心：灯圈和影子都是方块边
      vec3 S=P+n*(snap>.5?.24:.05);
      float mo=max(dot(n,moonDir),0.); if(mo>0.) mo*=lit(moonMap,moonM*vec4(S,1.),.004);
      mo=floor(mo*4.+.5)/4.;
      float w=0.;
      for(int i=0;i<${LAMPS};i++){ vec3 d=lampP[i].xyz-P; float l=length(d), a=max(0.,1.-l/lampP[i].w); w+=lampI[i]*a*a*(.25+.75*max(dot(n,d/l),0.)); }
      w=floor(min(w,1.25)*5.+.35)/5.;
      float sp=0.; if(spotI>.01){ vec4 q=spotM*vec4(S,1.); if(q.w>0.){ float r=length(q.xy/q.w); if(r<1.) sp=spotI*(r<.8?1.:.55)*(.35+.65*max(dot(n,normalize(spotP-P)),0.))*lit(spotMap,q,.0006); } }
      vec3 c=vC*(mix(gnd,sky,n.y*.5+.5)+moon*mo+mix(accent,hot,clamp(w*.75,0.,1.))*w*1.9+mix(accent,hot,.8)*sp*1.5);
      int gi=int(vG+.5); if(gi>0){ float g=glowI[gi]; c=mix(vC*.35,mix(accent,hot,g*g*.8),g); if(gi==11) c=vec3(.62,.70,.72)*g; }
      float f=smoothstep(fogR.x,fogR.y,length(vW.xz)-vW.y*.25); f=floor(f*14.+.5)/14.;
      gl_FragColor=vec4(mix(c,fogC,f),1.);
    }`;
  const V3 = (...a) => new T.Vector3(...a);
  const uniforms = { lampP: { value: Array.from({ length: LAMPS }, () => new T.Vector4(0, -50, 0, 1)) }, lampI: { value: new Array(LAMPS).fill(0) }, glowI: { value: new Array(12).fill(0) }, sky: { value: V3() }, gnd: { value: V3() }, moon: { value: V3() }, moonDir: { value: V3(-.55, .62, -.42).normalize() }, fogC: { value: V3() }, fogR: { value: new T.Vector2(14, 36) }, accent: { value: V3(...ACCENT) }, hot: { value: V3(...HOT) }, moonMap: { value: null }, spotMap: { value: null }, moonM: { value: new T.Matrix4() }, spotM: { value: new T.Matrix4() }, spotP: { value: V3() }, spotI: { value: 0 } };
  const solid = snap => new T.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms: { ...uniforms, snap: { value: snap ? 1 : 0 } } });
  const matBlock = solid(true), matFigure = solid(false);
  const matDepth = new T.ShaderMaterial({ side: T.DoubleSide, vertexShader: `void main(){ vec4 p=vec4(position,1.);
    #ifdef USE_INSTANCING
      p=instanceMatrix*p;
    #endif
      gl_Position=projectionMatrix*viewMatrix*modelMatrix*p; }`, fragmentShader: 'void main(){gl_FragColor=vec4(1.);}' });

  /* 灯晕：方格边的圆，贴着灯 */
  function glows(max) {
    const g = new T.BufferGeometry(), p = new Float32Array(max * 3), a = new Float32Array(max * 2); let n = 0;
    g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('info', new T.BufferAttribute(a, 2));
    const m = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { ...uniforms, px: { value: 1 } }, vertexShader: `attribute vec2 info; uniform float px,glowI[12]; varying float vI; void main(){ int k=int(info.x+.5); vI=glowI[k]; vec4 q=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*q; gl_PointSize=vI<.02?0.:px*info.y/-q.z; }`, fragmentShader: `varying float vI; uniform vec3 accent; void main(){ vec2 c=(floor(gl_PointCoord*11.)+.5)/11.-.5; float r=length(c)*2.; float a=r<.3?.3:r<.6?.13:r<.95?.045:0.; if(a==0.) discard; gl_FragColor=vec4(accent*a*vI,1.); }` }));
    m.frustumCulled = false; m.layers.set(1);
    m.add1 = (x, y, z, glow, size) => { p.set([x, y, z], n * 3); a.set([glow, size], n * 2); n++; g.setDrawRange(0, n); };
    return m;
  }

  /* ---------- 画面 ---------- */
  function Stage(canvas, opt = {}) {
    const r = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'low-power', preserveDrawingBuffer: !!opt.keep });
    r.outputColorSpace = 'srgb-linear';
    const scene = new T.Scene(), cam = new T.PerspectiveCamera(36, 1, 1, 120); cam.layers.enable(1);
    const rt = n => { const t = new T.WebGLRenderTarget(n, n, { minFilter: T.NearestFilter, magFilter: T.NearestFilter }); t.depthTexture = new T.DepthTexture(n, n, T.UnsignedIntType); return t; };
    const mRT = rt(1024), sRT = rt(512), mCam = new T.OrthographicCamera(-17, 17, 17, -17, 1, 70), sCam = new T.PerspectiveCamera(19, 1, 1, 40);
    uniforms.moonMap.value = mRT.depthTexture; uniforms.spotMap.value = sRT.depthTexture;
    let W = 0, H = 0, dpr = Math.min(opt.dpr || window.devicePixelRatio || 1, 2);
    const st = { r, scene, cam, uniforms, get dpr() { return dpr; }, frames: 0, shift: [0, 0], // 画面整体右移、上移几成，给字让位
      size(w, h) { if (!w || !h) return; W = w; H = h; r.setPixelRatio(dpr); r.setSize(w, h, false); cam.aspect = w / h; cam.setViewOffset(w, h, -w * st.shift[0], h * st.shift[1], w, h); cam.updateProjectionMatrix(); st.px(); },
      px() { scene.traverse(o => { const u = o.material && o.material.uniforms && o.material.uniforms.px; if (u) u.value = H * dpr / (2 * Math.tan(cam.fov * Math.PI / 360)); }); },
      setDpr(v) { dpr = v; st.size(W, H); },
      spot(from, to, power) { sCam.position.copy(from); sCam.lookAt(to); sCam.updateMatrixWorld(); uniforms.spotP.value.copy(from); uniforms.spotI.value = power; uniforms.spotM.value.multiplyMatrices(sCam.projectionMatrix, sCam.matrixWorldInverse); },
      draw() {
        const d = uniforms.moonDir.value; mCam.position.set(d.x * 34, d.y * 34, d.z * 34); mCam.lookAt(0, 0, 0); mCam.updateMatrixWorld(); uniforms.moonM.value.multiplyMatrices(mCam.projectionMatrix, mCam.matrixWorldInverse);
        scene.overrideMaterial = matDepth;
        uniforms.moonMap.value = uniforms.spotMap.value = null;
        r.setRenderTarget(mRT); r.clear(); r.render(scene, mCam);
        if (uniforms.spotI.value > .01) { r.setRenderTarget(sRT); r.clear(); r.render(scene, sCam); }
        uniforms.moonMap.value = mRT.depthTexture; uniforms.spotMap.value = sRT.depthTexture;
        scene.overrideMaterial = null; r.setRenderTarget(null); r.render(scene, cam); st.frames++;
      } };
    return st;
  }
  return { ACCENT, HOT, LAMPS, Boxes, rng, matBlock, matFigure, uniforms, glows, Stage };
})();
