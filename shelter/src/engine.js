/* 三维底层：方块拼装、像素表面、分档灯光、方块状影子。和场景无关，可以单独拿去拍动画。
   灯光规矩：受光、影子、表面都按 1/8 米的小格算，亮度分 9 档，档与档之间用散点过渡；醒目颜色只给灯和火（ACCENT）。 */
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
  /* 表面的样子，在着色器里按小格算：铁皮的锈、木纹、混凝土的水渍、地上的裂缝和草 */
  const MT = { plain: 0, tin: 1, wood: 2, conc: 3, paint: 4, yard: 5, dirt: 6, cloth: 7, leaf: 8, block: 9, road: 10, sway: 12, DYE: 20 }; // 加 DYE：这块跟着每个人自己的颜色走
  class Boxes {
    constructor(seed = 7) { this.p = []; this.n = []; this.c = []; this.g = []; this.k = []; this.i = []; this.r = rng(seed); this.m = null; }
    /* x,z 是中心，y 是底。o 可以直接写材质号；或 {mt 材质, vary 颜色起伏, glow 接哪盏灯, skip 不画哪几面, foot 贴地压暗} */
    box(x, y, z, w, h, d, col, o = {}) {
      if (typeof o == 'number') o = { mt: o };
      const c = hex(col), S = [w, h, d], O = [x - w / 2, y, z - d / 2], v3 = new T.Vector3(), vary = o.vary ?? .06, m = this.m, mt = o.mt || 0, off = [this.r() * 40 | 0, this.r() * 40 | 0];
      FACES.forEach(([n, a, u, v], fi) => {
        if (o.skip && o.skip.includes(fi)) return;
        const L = q => Math.abs(q[0] * w + q[1] * h + q[2] * d), lu = L(u), lv = L(v), swap = mt % 20 == MT.wood && lv > lu; // 木纹顺着长的那边
        const k = 1 + (this.r() - .5) * 2 * vary, b = this.p.length / 3;
        for (const [du, dv] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
          const q = [0, 1, 2].map(j => O[j] + (a[j] + u[j] * du + v[j] * dv) * S[j]), foot = o.foot && fi != 2 && fi != 3 && !dv ? o.foot : 1, U = du * lu + off[0], V = dv * lv + off[1];
          v3.set(...q); if (m) v3.applyMatrix4(m); this.p.push(v3.x, v3.y, v3.z);
          v3.set(...n); if (m) v3.transformDirection(m); this.n.push(v3.x, v3.y, v3.z);
          this.c.push(c[0] * k * foot, c[1] * k * foot, c[2] * k * foot); this.g.push(o.glow || 0, mt); this.k.push(swap ? V : U, swap ? U : V, fi == 2 || fi == 3 ? .5 : dv);
        }
        this.i.push(b, b + 1, b + 2, b, b + 2, b + 3);
      });
      return this;
    }
    /* 在一个挪动过、转过的坐标里拼 */
    at(x, y, z, ry, fn, rx = 0, rz = 0) { const o = new T.Object3D(), old = this.m; o.position.set(x, y, z); o.rotation.set(rx, ry, rz, 'YXZ'); o.updateMatrix(); this.m = old ? old.clone().multiply(o.matrix) : o.matrix.clone(); fn(this); this.m = old; return this; }
    geo() { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(this.p), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(this.n), 3)); g.setAttribute('tint', new T.BufferAttribute(new Float32Array(this.c), 3)); g.setAttribute('info', new T.BufferAttribute(new Float32Array(this.g), 2)); g.setAttribute('face', new T.BufferAttribute(new Float32Array(this.k), 3)); g.setIndex(this.i); return g; }
  }

  /* ---------- 材质 ---------- */
  const VS = `
    attribute vec3 tint,face; attribute vec2 info; varying vec3 vW,vN,vC,vF; varying vec2 vG; uniform float time;
    void main(){ vec4 p=vec4(position,1.); vec3 n=normal; vC=tint; vG=info; vF=face;
      if(info.y>19.5){ vG.y-=20.;
    #ifdef USE_INSTANCING_COLOR
        vC*=instanceColor;
    #endif
      }
      if(abs(vG.y-12.)<.5){ vG.y=7.; float k=(1.-face.z)*(.6+.4*sin(position.x*3.)); p.x+=sin(time*1.7+position.z*2.)*.07*k; p.z+=sin(time*2.3+position.x*2.4)*.10*k; }   // 晾着的布会飘
    #ifdef USE_INSTANCING
      p=instanceMatrix*p; n=mat3(instanceMatrix)*n;
    #endif
      p=modelMatrix*p; vW=p.xyz; vN=mat3(modelMatrix)*n; gl_Position=projectionMatrix*viewMatrix*p; }`;
  const FS = `
    precision highp float; precision highp sampler2D;
    varying vec3 vW,vN,vC,vF; varying vec2 vG;
    uniform vec4 lampP[${LAMPS}]; uniform float lampI[${LAMPS}]; uniform float glowI[12];
    uniform vec3 sky,gnd,moon,moonDir,fogC,accent,hot; uniform vec2 fogR; uniform float snap;
    uniform sampler2D moonMap,spotMap; uniform mat4 moonM,spotM; uniform vec3 spotP; uniform float spotI;
    float h(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
    float lit(sampler2D m,vec4 q,float bias){ vec3 s=q.xyz/q.w*.5+.5; if(s.x<0.||s.x>1.||s.y<0.||s.y>1.||s.z>1.) return 1.; return step(s.z-bias,texture2D(m,s.xy).r); }
    /* 每 1/8 米一格的表面。a 单格、b 三格一团、d 八格一片 */
    vec3 skin(vec3 c,int m,vec2 t,float up,float a,float b,float d){
      float col=h(vec2(t.x,7.)); vec3 rust=mix(vec3(.23,.135,.085),vec3(.40,.235,.13),a);
      if(m==1){ float r=mod(t.x,3.); c*=r<.5?.66:r<1.5?1.1:.94; c=mix(c,rust*(r<.5?.7:1.),step(.66,b*.35+d*.4+col*(.42-abs(up-.45)*.1)+(1.-up)*.12)); return c*(.93+.14*a); }
      if(m==2){ float g=h(vec2(floor(t.x/5.+h(vec2(t.y,3.))*5.),t.y)); c*=.70+.46*g+.10*a; if(b>.93) c*=.62; return c; }
      if(m==3){ c*=.86+.13*a+.16*d; if(up>1.-col*.55) c*=.80; if(b>.90) c*=.80; if(up<.12&&b>.35) c=mix(c,vec3(.19,.22,.12),.5); return c; }
      if(m==4){ c*=.88+.14*a+.10*d; float k=b*.5+d*.42+(1.-up)*.18; if(k>.74) c=rust; else if(k>.68) c*=.72; return c*(up<.15?.75:1.); }
      if(m==5){ c*=.86+.07*a+.05*b+.16*d; vec2 j=mod(t,24.); if(j.x<1.||j.y<1.){ c*=.62; if(b>.55) c=mix(vec3(.17,.22,.09),vec3(.27,.31,.13),a); } if(b>.965) c*=.78; if(a>.996) c=vec3(.33,.20,.09); return c; }
      if(m==6){ float g=b*.45+d*.55; vec3 e=vec3(.27,.225,.165)*(.78+.4*a), f=mix(vec3(.145,.185,.085),vec3(.30,.32,.15),a); c=c*3.2*mix(e,f,step(.46,g)); if(a>.99) c=vec3(.36,.22,.09); return c; }
      if(m==7){ float r=mod(t.x+floor(t.y*.25),5.); c*=(r<1.?.76:r<2.?.88:1.)*(.92+.12*a); if(b>.90) c*=.72; return c; }
      if(m==8) return c*(.42+.95*a)*(.8+.4*b);
      if(m==9){ float y=mod(t.y,3.), x=mod(t.x+(mod(floor(t.y/3.),2.)<1.?0.:3.),6.); vec2 w=vec2(floor((t.x+(mod(floor(t.y/3.),2.)<1.?0.:3.))/6.),floor(t.y/3.)); c*=.82+.30*h(w)+.06*a; if(y<1.||x<1.) c*=.72; if(up>1.-col*.42) c*=.78; if(up<.2&&b>.4) c*=.68; if(d>.9&&b>.35) c*=.62; return c; }
      if(m==10){ c*=.86+.09*a+.18*d; if(b>.95) c*=.75; return c; }
      return c*(.90+.17*a);
    }
    void main(){
      vec3 n=normalize(vN), P=vW; float res=snap>.5?8.:18.; vec2 e=vF.xy*res, t=floor(e+.001);
      vec2 fw=fwidth(e); float far=1.-smoothstep(.55,1.5,max(fw.x,fw.y));          // 太远就不画小格，免得闪
      float a=h(t), b=h(floor(t/3.)+31.), d=h(floor((t+floor(b*3.))/8.)+77.);
      vec3 base=mix(vC*.92,skin(vC,int(vG.y+.5),t,vF.z,a,b,d),max(far,.25));
      if(snap>.5) P=(floor((vW-n*.03)*8.)+.5)/8.;          // 光和影子也落在同样大的小格上
      vec3 S=P+n*(snap>.5?.14:.05); float di=(a-.5)*far;
      float mo=max(dot(n,moonDir),0.); if(mo>0.) mo*=lit(moonMap,moonM*vec4(S,1.),.004);
      float w=0.;
      for(int i=0;i<${LAMPS};i++){ vec3 q=lampP[i].xyz-P; float l=length(q), k=max(0.,1.-l/lampP[i].w); w+=lampI[i]*k*k*(.22+.78*max(dot(n,q/l),0.)); }
      w=max(0.,floor(min(w,1.3)*9.+.5+di*.6)/9.);
      float sp=0.; if(spotI>.01){ vec4 q=spotM*vec4(S,1.); if(q.w>0.){ float r=length(q.xy/q.w)+di*.12; if(r<1.) sp=spotI*(r<.72?1.:r<.88?.6:.3)*(.35+.65*max(dot(n,normalize(spotP-P)),0.))*lit(spotMap,q,.0006); } }
      vec3 c=base*(mix(gnd,sky,n.y*.5+.5)+moon*mo+mix(accent,hot,clamp(w*.8,0.,1.))*w*1.75+mix(accent,hot,.95)*sp*1.3);
      int gi=int(vG.x+.5); if(gi>0){ float g=glowI[gi]; c=mix(vC*.35,mix(accent,hot,g*g*.8)*(.86+.18*a),g); if(gi==11) c=vec3(.66,.68,.60)*g; if(gi==7) c=mix(base*(sky+.1),vec3(1.,.80,.52)*(.72+.3*a),g*.92); }
      float f=smoothstep(fogR.x,fogR.y,length(vW.xz)-vW.y*.25); f=floor(f*24.+.5+di)/24.;
      gl_FragColor=vec4(mix(c,fogC,clamp(f,0.,1.)),1.);
    }`;
  const V3 = (...a) => new T.Vector3(...a);
  const uniforms = { lampP: { value: Array.from({ length: LAMPS }, () => new T.Vector4(0, -50, 0, 1)) }, lampI: { value: new Array(LAMPS).fill(0) }, glowI: { value: new Array(12).fill(0) }, sky: { value: V3() }, gnd: { value: V3() }, moon: { value: V3() }, moonDir: { value: V3(-.55, .62, -.42).normalize() }, fogC: { value: V3() }, fogR: { value: new T.Vector2(14, 36) }, accent: { value: V3(...ACCENT) }, hot: { value: V3(...HOT) }, moonMap: { value: null }, spotMap: { value: null }, moonM: { value: new T.Matrix4() }, spotM: { value: new T.Matrix4() }, spotP: { value: V3() }, spotI: { value: 0 }, time: { value: 0 } };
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
    const m = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { ...uniforms, px: { value: 1 } }, vertexShader: `attribute vec2 info; uniform float px,glowI[12]; varying float vI; void main(){ int k=int(info.x+.5); vI=glowI[k]; vec4 q=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*q; gl_PointSize=vI<.02?0.:px*info.y/-q.z; }`, fragmentShader: `varying float vI; uniform vec3 accent; void main(){ vec2 c=(floor(gl_PointCoord*11.)+.5)/11.-.5; float r=length(c)*2.; float a=r<.3?.2:r<.6?.08:r<.95?.028:0.; if(a==0.) discard; gl_FragColor=vec4(accent*a*vI,1.); }` }));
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
    let W = 0, H = 0, dpr = Math.min(opt.dpr || window.devicePixelRatio || 1, 1.8);
    const st = { r, scene, cam, uniforms, get dpr() { return dpr; }, frames: 0, shift: [0, 0], // 画面整体右移、上移几成，给字让位
      size(w, h) { if (!w || !h) return; W = w; H = h; r.setPixelRatio(dpr); r.setSize(w, h, false); cam.aspect = w / h; cam.setViewOffset(w, h, -w * st.shift[0], h * st.shift[1], w, h); cam.updateProjectionMatrix(); st.px(); },
      px() { scene.traverse(o => { const u = o.material && o.material.uniforms && o.material.uniforms.px; if (u) u.value = H * dpr / (2 * Math.tan(cam.fov * Math.PI / 360)); }); },
      setDpr(v) { dpr = v; st.size(W, H); },
      spot(from, to, power) { sCam.position.copy(from); sCam.lookAt(to); sCam.updateMatrixWorld(); uniforms.spotP.value.copy(from); uniforms.spotI.value = power; },
      /* 两张影子图轮流更新，一格只画一张，省电；人动得慢，看不出差一格 */
      draw() {
        const d = uniforms.moonDir.value, all = !st.frames, on = uniforms.spotI.value > .01;
        scene.overrideMaterial = matDepth; uniforms.moonMap.value = uniforms.spotMap.value = null;
        if (all || st.frames % 2 || !on) { mCam.position.set(d.x * 34, d.y * 34, d.z * 34); mCam.lookAt(0, 0, 0); mCam.updateMatrixWorld(); uniforms.moonM.value.multiplyMatrices(mCam.projectionMatrix, mCam.matrixWorldInverse); r.setRenderTarget(mRT); r.clear(); r.render(scene, mCam); }
        if (on && (all || st.frames % 2 == 0)) { uniforms.spotM.value.multiplyMatrices(sCam.projectionMatrix, sCam.matrixWorldInverse); r.setRenderTarget(sRT); r.clear(); r.render(scene, sCam); }
        uniforms.moonMap.value = mRT.depthTexture; uniforms.spotMap.value = sRT.depthTexture;
        scene.overrideMaterial = null; r.setRenderTarget(null); r.render(scene, cam); st.frames++;
      } };
    return st;
  }
  return { ACCENT, HOT, LAMPS, MT, Boxes, rng, matBlock, matFigure, uniforms, glows, Stage };
})();
