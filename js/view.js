// 描画: 地形 LOD・空・木・街・水面・スキーヤー・粒子
const V = (() => {
  const Q = matchMedia('(pointer:coarse)').matches || /[?&]lite/.test(location.search);   // スマホは軽量設定
  const C = Q ? { pr: 1.25, lod: 1.7, tree: 190, trees: 520, parts: 170, aval: 80, far: 26000, town: 1300 } : { pr: 1.75, lod: 3.1, tree: 430, trees: 3600, parts: 700, aval: 240, far: 60000, town: 3200 };
  const { clamp, lerp, ss } = W;
  const col = c => new THREE.Color(c), v3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const SUN = v3(.70, .52, .45).normalize(), FOG = 0xa9c3df;
  const U = { fogc: { value: col(FOG) }, sl: { value: 0 }, gc: { value: col(0x4d7a2c) }, nite: { value: 0 }, ts: { value: .85 }, f1u: { value: col(0x16302a) }, f2u: { value: col(0x4a3d2c) }, inv: { value: 1 }, sh: { value: null }, img: { value: null }, far: { value: null }, zen: { value: col(0x12408f) }, hor: { value: col(0xc9def0) }, sc: { value: col(0xffe6c4) }, cc: { value: col(0xffffff) }, cov: { value: .2 }, t: { value: 0 }, fgd: { value: new THREE.Vector2(3.6e-5, 0) }, nt: { value: null }, fogd: { value: 1 } };
  let R, scene, cam, sun, pr = Math.min(devicePixelRatio || 1, C.pr);
  const G = {};

  function init(canvas) {
    R = new THREE.WebGLRenderer({ canvas, antialias: !Q, powerPreference: 'high-performance' });
    R.setPixelRatio(pr); R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.22;
    scene = new THREE.Scene(); scene.fog = new THREE.FogExp2(FOG, Q ? 5e-5 : 3.6e-5);
    cam = new THREE.PerspectiveCamera(62, 1, .4, C.far);
    G.hemi = new THREE.HemisphereLight(0x9fc4f2, 0x8fa3bd, 1.75); scene.add(G.hemi); G.lamp = new THREE.SpotLight(0xfff1d6, 0, 120, .62, .7, 1.1); G.lamp.visible = false; scene.add(G.lamp, G.lamp.target);
    sun = new THREE.DirectionalLight(0xffe2ba, 3.3); sun.position.copy(SUN).multiplyScalar(200); scene.add(sun, sun.target);
    if (!Q) {
      R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
      Object.assign(sun.shadow.camera, { left: -70, right: 70, top: 70, bottom: -70, near: 1, far: 500 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .3;
    }
    terrainMat(); sky(); clouds(); snowfall(); props(); water(); town(); skier(); particles(); avalanche(); resize();
    addEventListener('resize', resize);
  }
  function resize() { R.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); }

  function sky() {
    const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false, uniforms: Object.assign({ s: { value: SUN } }, U),
      vertexShader: 'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*vec4(mat3(modelViewMatrix)*position,1.); gl_Position.z=gl_Position.w*.9999; }',
      fragmentShader: `varying vec3 d; uniform vec3 s,zen,hor,sc,cc,fogc; uniform float nite,cov,t,fogd; uniform sampler2D nt;
        float h1(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5); }
        void main(){ vec3 v=normalize(d); float h=max(v.y,0.), a=max(dot(v,s),0.);
        vec3 c=mix(hor,mix(hor,zen,.70),smoothstep(0.,.17,h)); c=mix(c,zen,smoothstep(.12,.75,h));
        float side=pow(max(dot(normalize(v.xz),normalize(s.xz)),0.),3.)*(1.-smoothstep(0.,.45,h)); c=mix(c,c*vec3(1.12,1.,.9)+sc*.10,side*(1.-nite));
        if(nite>.5){ vec3 g=v*170.; vec2 q=vec2(atan(v.z,v.x)*70.,v.y*90.); vec2 i=floor(q); float r=h1(i); vec2 o=fract(q)-.5-.35*(vec2(h1(i+3.),h1(i+7.))-.5); c+=step(.955,r)*smoothstep(.16,.0,length(o))*(.35+.9*h1(i+11.))*smoothstep(.02,.2,h); float mw=exp(-pow(dot(v,normalize(vec3(.5,.35,-.8)))*3.4,2.)); c+=vec3(.05,.06,.10)*mw*texture2D(nt,v.xz*.8+v.y).r*1.6;
          float md=smoothstep(.99965,.9998,a); c+=vec3(.95,.97,1.)*md*(.75+.35*texture2D(nt,v.xy*18.).r)+vec3(.35,.45,.7)*pow(a,350.)*.5; }
        else c+=sc*(pow(a,8.)*.16+pow(a,90.)*.35)+vec3(1.,.96,.88)*smoothstep(.99985,.99993,a)*9.;
        if(v.y>.015){ vec2 p=v.xz/(v.y+.12); vec4 n=texture2D(nt,p*.075+t*.0006), n2=texture2D(nt,p*.31+n.rg*.06-t*.0011), ci=texture2D(nt,p*vec2(.16,.035)+.3);
          float den=n.r*.72+n2.g*.28, k=smoothstep(1.06-cov*.80,1.24-cov*.66,den+.22), lit=clamp(.55+(den-n.g)*1.6+a*.4,.35,1.25);
          vec3 cl=mix(cc*vec3(.62,.67,.78),cc*1.05,lit)+sc*pow(a,14.)*.5*(1.-nite); c=mix(c,cl,k*.93*smoothstep(.015,.14,v.y)); c=mix(c,cc,smoothstep(.62,.95,ci.r)*.22*(1.-cov)*smoothstep(.05,.3,h)); }
        c=mix(fogc,c,clamp(smoothstep(-.02,.10,v.y)+0.,0.,1.)*(1.-fogd));
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        }` });
    G.sky = new THREE.Mesh(new THREE.SphereGeometry(10, 32, 24), m); G.sky.frustumCulled = false; G.sky.renderOrder = -10; scene.add(G.sky);
  }
  const SEA = 2360;                 // 雲海の高さ
  function clouds() {
    G.sea = new THREE.Group(); G.sea.visible = false; scene.add(G.sea); const n = Q ? 3 : 7;
    for (let i = 0; i < n; i++) {
      const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: Object.assign({ k: { value: i / (n - 1) }, s: { value: SUN } }, U), vertexShader: 'varying vec3 p; varying float d; void main(){ vec4 w=modelMatrix*vec4(position,1.); p=w.xyz; vec4 v=viewMatrix*w; d=length(v.xyz); gl_Position=projectionMatrix*v; }',
        fragmentShader: `varying vec3 p; varying float d; uniform sampler2D nt; uniform float k,t,nite; uniform vec3 cc,sc,fogc,s; void main(){ vec2 u=p.xz/5200.+t*.0005; float a=texture2D(nt,u).r*.62+texture2D(nt,u*3.7+.2-t*.001).g*.28+texture2D(nt,u*13.).r*.10, b=texture2D(nt,u+s.xz*.016).r*.62+texture2D(nt,(u+s.xz*.016)*3.7+.2-t*.001).g*.28+.05;
          float al=smoothstep(.10+k*.42,.24+k*.46,a); vec3 c=cc*.86*mix(vec3(.40,.49,.68),vec3(1.),clamp(.55+k*.35+(a-b)*7.,0.,1.15)); c=mix(c,fogc,1.-exp(-d*d*1.1e-9)); gl_FragColor=vec4(c,al*.88*smoothstep(12.,260.,d));
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
          }` });
      const q = new THREE.Mesh(new THREE.CircleGeometry(42000, 48).rotateX(-Math.PI / 2), m); q.position.y = SEA - 90 + i / (n - 1) * 170; q.renderOrder = 2 + i; G.sea.add(q);
    }
  }
  function snowfall() {
    const n = Q ? 500 : 2600, p = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) p[i] = Math.random(); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    G.snu = { cam: { value: v3() }, w: { value: v3() }, k: { value: 600 }, nite: U.nite };
    G.snow = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: G.snu, vertexShader: 'uniform vec3 cam,w; uniform float k; varying float a; void main(){ vec3 b=vec3(44.,26.,44.); vec3 q=position*b+w*(.7+.6*fract(position.x*37.)); q.x+=sin(q.y*.6+position.z*40.)*.6; q=mod(q-cam,b)-b*.5; vec4 v=viewMatrix*vec4(cam+q,1.); gl_Position=projectionMatrix*v; float d=-v.z; gl_PointSize=clamp(.055*k/max(d,.6),1.2,16.); a=smoothstep(22.,9.,d)*smoothstep(.5,2.,d); }', fragmentShader: 'varying float a; uniform float nite; void main(){ float r=length(gl_PointCoord-.5); gl_FragColor=vec4(vec3(1.-nite*.45),a*smoothstep(.5,.15,r)*.85); }' }));
    G.snow.frustumCulled = false; G.snow.visible = false; G.snow.renderOrder = 9; scene.add(G.snow);
  }

  // ---------------- 地形 ----------------
  const N = 32; let tmat, tidx; const tiles = new Map(); let frame = 0;
  function terrainMat() {
    const n = 256, d = new Uint8Array(n * n * 4), per = (x, y, p, k) => { const w = (a) => ((a % p) + p) % p, i = Math.floor(x), j = Math.floor(y), a = ss(0, 1, x - i), b = ss(0, 1, y - j), h = (u, v) => W.hash(w(u) + k * 97, w(v) + k * 31); return lerp(lerp(h(i, j), h(i + 1, j), a), lerp(h(i, j + 1), h(i + 1, j + 1), a), b); };
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const i = (y * n + x) * 4; let a = 0, b = 0;
      for (let o = 0, p = 4, w = .5; o < 5; o++, p *= 2, w *= .5) { a += w * per(x / n * p, y / n * p, p, o); b += w * per(x / n * p, y / n * p, p, o + 9); }
      d[i] = a * 255; d[i + 1] = b * 255; d[i + 2] = W.hash(x, y) * 255; d[i + 3] = 255;
    }
    const nt = new THREE.DataTexture(d, n, n); nt.wrapS = nt.wrapT = THREE.RepeatWrapping; nt.magFilter = THREE.LinearFilter; nt.minFilter = THREE.LinearMipmapLinearFilter; nt.generateMipmaps = true; nt.anisotropy = Q ? 1 : 4; nt.needsUpdate = true; U.nt.value = nt;
    const ld = c => { const t = new THREE.CanvasTexture(c); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = Q ? 2 : 8; return t; }; U.img.value = ld(W.photo.near); U.far.value = ld(W.photo.far);
    const g1 = W.T.inner, g2 = W.T.outer, ub = g => ({ value: new THREE.Vector4(g.x, g.z, 1 / ((g.w - 1) * g.step), 1 / ((g.h - 1) * g.step)) }); U.b1 = ub(g1); U.b2 = ub(g2);
    tmat = new THREE.MeshLambertMaterial();
    tmat.onBeforeCompile = s => {
      Object.assign(s.uniforms, U);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aux; varying vec2 vA; varying vec3 vL; varying vec3 vW; varying vec2 vW0;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvA=aux; vL=vec3(position.xz, position.y+modelMatrix[3].y); vW=normal; vW0=position.xz+modelMatrix[3].xz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D nt,img,far,sh; uniform vec4 b1,b2; uniform float sl,inv,nite; uniform vec3 gc,f1u,f2u; varying vec2 vA; varying vec3 vL; varying vec3 vW; varying vec2 vW0;')
        .replace('#include <color_fragment>', `
          vec2 uv=vL.xy/64.; vec4 n1=texture2D(nt,uv), n2=texture2D(nt,uv*.125), n3=texture2D(nt,uv*4.);
          vec3 wn=normalize(vW);  float dk=smoothstep(200.,1100.,length(vViewPosition)); n1=mix(n1,texture2D(nt,(mat2(.8,.6,-.6,.8)*(vW0))/900.),dk); vec2 rp=vec2(vL.x*.8+vL.y*.6,vL.z); vec4 c2=texture2D(nt,vec2(vL.x-vL.y,vL.z*1.7)/512.); vec4 c1=mix(texture2D(nt,rp/vec2(57.,43.)),texture2D(nt,rp.yx/vec2(610.,433.)+c2.rg*.35),dk);
          n3=mix(n3,texture2D(nt,(mat2(.6,.8,-.8,.6)*vW0)/310.),dk);
          vec2 q1=(vW0-b1.xy)*b1.zw, q2=(vW0-b2.xy)*b2.zw; vec2 e1=min(q1,1.-q1), e2=min(q2,1.-q2); float in1=smoothstep(0.,.03,min(e1.x,e1.y)), in2=smoothstep(0.,.03,min(e2.x,e2.y));
          vec3 ph=mix(vec3(.72),texture2D(far,q2).rgb,in2); ph=mix(ph,texture2D(img,q1+(n1.rg-.5)*.0016).rgb,in1);
          float L=dot(ph,vec3(.3,.5,.2)), warm=(ph.r-ph.b)/max(L,.02), k=vA.x*mix(1.,.25+.75*smoothstep(.40,.62,n1.g*.6+n3.r*.4),smoothstep(700.,1500.,length(vViewPosition)));
          float pr=clamp(smoothstep(.10,.42,warm)+smoothstep(.26,.10,L)*smoothstep(-.35,-.05,warm),0.,1.);             // 写真で雪のない所
          float shd=smoothstep(-.02,-.22,warm)*smoothstep(.75,.35,L);                                                      // 写真に写った日陰
          float st=wn.y+(n2.r-.5)*.30+(n1.g-.5)*.26+(c1.r-.5)*.2-smoothstep(3350.,3900.,vL.z)*.09*(1.-k);
          float snow=smoothstep(.56,.69,st+k*.6)*(1.-pr*.92*(1.-k));
          float sln=vL.z+(n2.r-.5)*620.+(n1.r-.5)*240.+(wn.y-.8)*500.+(L-.6)*260.; float bare=smoothstep(60.,-120.,sln-sl)*(1.-smoothstep(.35,.75,k)); snow*=1.-bare;
          float band=.5+.5*sin(vL.z*.06+c2.r*11.);
          vec3 rock=mix(vec3(.085,.08,.082),vec3(.28,.245,.21),c1.g*.75+band*.25)*(.6+c2.r*.75);
          float rd=1.-smoothstep(50.,380.,length(vViewPosition)); vec2 rq=vec2(vL.x*.7+vL.y*.7,vL.z); vec4 g1=texture2D(nt,rq/vec2(17.,9.)), g2=texture2D(nt,rq/vec2(4.1,1.9)); float stz=vL.z*.93+vL.x*.22-vL.y*.15+(g1.r-.5)*2.6, lay=texture2D(nt,vec2(c2.r*.2,stz/5.5)).r*.6+texture2D(nt,vec2(.4,stz/1.3)).g*.4;
          float crk=min(smoothstep(0.,.035,abs(g1.g-.5)),smoothstep(0.,.03,abs(g2.r-.48)+abs(g1.r-.5)*.3)); float rgh=(lay*.9+g2.g*.6)*mix(.5,1.,crk); 
          rock=mix(rock,vec3(.32,.235,.16),smoothstep(.55,.75,c2.g)*.45); rock=mix(rock,ph*(.55+c1.g*.8),in1*pr*.55); rock*=mix(1.,clamp(.10+lay*1.15+(g2.g-.5)*1.1+(g1.r-.5)*.5,.18,1.4)*mix(.38,1.,crk),rd);
          vec3 grass=gc*(.35+n1.r*.6+n3.g*.45)*mix(vec3(1.),vec3(.55)+ph*.9,.6*in1); grass=mix(grass,vec3(.17,.15,.12)*(.6+n3.r),smoothstep(.52,.70,n1.g*.6+n2.g*.5)*.7); float flat_=smoothstep(.55,.78,wn.y+(n1.g-.5)*.2)*(1.-smoothstep(2650.,3000.,vL.z+(n1.r-.5)*300.));
          vec3 ground=mix(rock,grass,flat_*step(1.,sl)*(1.-smoothstep(sl+100.,sl+500.,vL.z)));
          float nr=1.-smoothstep(16.,150.,length(vViewPosition)); vec4 n4=texture2D(nt,uv*11.), n5=texture2D(nt,uv*29.);
          vec3 sn=mix(vec3(.80,.85,.92),vec3(.95,.955,.965),n1.r*.5+n2.r*.5); sn=mix(sn,sn*clamp(ph/.80,.55,1.12),.6*in2*(1.-shd*.75)*(1.-k*.6)); sn*=1.-shd*.10;
          float crust=smoothstep(.45,.62,n1.g*.55+n3.r*.45); sn*=1.-nr*(.26*(1.-n3.g)+.20*(1.-n4.r)+.12*(1.-n5.g))*(.6+crust*.8);
          sn+=step(.982,texture2D(nt,uv*4.).b)*nr*.35*(1.-nite*.6);
          float fo=vA.y*(1.-smoothstep(.40,.72,L)*in1)*smoothstep(.30,.52,n2.g*.5+n1.r*.5); vec3 fc=mix(vec3(.030,.062,.048),mix(f1u,f2u,smoothstep(.45,.6,n3.g)),.75)*(.6+n3.r*.9); ground=mix(ground,fc,fo*.9); sn=mix(sn,mix(fc,vec3(.6,.66,.74),.12),fo*.85);
          diffuseColor.rgb=mix(ground,sn,snow); float shv=mix(1.,texture2D(sh,q1).r,in1);`)
        .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>\n reflectedLight.directDiffuse*=mix(shv*inv,1.,nite);`)
        .replace('#include <normal_fragment_begin>', Q ? '#include <normal_fragment_begin>' : `#include <normal_fragment_begin>
          { float tf=smoothstep(25.,130.,length(vViewPosition)); vec4 n4s=mix(texture2D(nt,uv*7.),texture2D(nt,mat2(.8,.6,-.6,.8)*uv*1.37),tf); vec4 n3f=mix(n3,texture2D(nt,mat2(.6,-.8,.8,.6)*uv*.73+.3),tf); float k=mix(.95,.62*(1.-dk),snow); vec3 b=vec3(mix(c1.r,n3f.g,snow)-.5+n3f.g*.3-.15,(c1.g-.5)*.8*(1.-snow),mix(n1.g,n4s.g,snow)-.5+n3f.r*.3-.15)*k; b+=vec3(g2.r-.5,(lay-.5)*1.7,g2.g-.5)*1.5*rd*(1.-snow)*(1.-flat_*step(1.,sl)); normal=normalize(normal+(viewMatrix*vec4(b,0.)).xyz); }`);
    };
    const ix = [], M = N + 1, id = (i, j) => j * M + i;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = id(i, j), b = a + 1, c = a + M, e = c + 1; (i + j) & 1 ? ix.push(a, c, b, b, c, e) : ix.push(a, c, e, a, e, b); }
    const ed = [[], [], [], []]; for (let i = 0; i <= N; i++) { ed[0].push(id(i, 0)); ed[1].push(id(N - i, N)); ed[2].push(id(0, N - i)); ed[3].push(id(N, i)); }
    G.edges = ed.flat(); let sk = M * M;
    for (const e of ed) { for (let i = 0; i < N; i++) ix.push(e[i], e[i + 1], sk + i, e[i + 1], sk + i + 1, sk + i); sk += M; }
    tidx = new THREE.BufferAttribute(new Uint16Array(ix), 1);
  }
  const H = new Float32Array((N + 3) * (N + 3)), K = new Float32Array((N + 3) * (N + 3));
  function build(t) {
    const st = t.size / N, M = N + 3, y0 = W.base(t.x + t.size / 2, t.z + t.size / 2);
    for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) { H[j * M + i] = W.h(t.x + (i - 1) * st, t.z + (j - 1) * st, st) - y0; K[j * M + i] = W.aux.k; }
    const nv = (N + 1) * (N + 1), tot = nv + 4 * (N + 1), p = new Float32Array(tot * 3), n = new Float32Array(tot * 3), a = new Float32Array(tot * 2);
    let lo = 1e9, hi = -1e9;
    for (let j = 0, v = 0; j <= N; j++) for (let i = 0; i <= N; i++, v++) {
      const k = (j + 1) * M + i + 1, y = H[k]; lo = Math.min(lo, y); hi = Math.max(hi, y);
      p[v * 3] = i * st - t.size / 2; p[v * 3 + 1] = y; p[v * 3 + 2] = j * st - t.size / 2;
      const nx = (H[k - 1] - H[k + 1]) / (2 * st), nz = (H[k - M] - H[k + M]) / (2 * st), l = 1 / Math.hypot(nx, 1, nz);
      n[v * 3] = nx * l; n[v * 3 + 1] = l; n[v * 3 + 2] = nz * l; a[v * 2] = K[k];
      const wx = t.x + i * st, wz = t.z + j * st, Y = y + y0; a[v * 2 + 1] = Y < 2300 && l > .5 && K[k] < .3 ? W.forest(wx, wz, Y) * (window.townBlocked && townBlocked(wx, wz) ? 0 : 1) : 0;
    }
    const drop = st * 1.2 + 1.5;
    for (let e = 0; e < G.edges.length; e++) { const s = G.edges[e], v = nv + e; for (let c = 0; c < 3; c++) { p[v * 3 + c] = p[s * 3 + c]; n[v * 3 + c] = n[s * 3 + c]; } p[v * 3 + 1] -= drop; a[v * 2] = a[s * 2]; a[v * 2 + 1] = a[s * 2 + 1]; }
    // 四角形の対角線は高低差の小さい方で切る (崖の縁がギザギザにならない)
    const ix = tidx.array.slice(); for (let j = 0, o = 0; j < N; j++) for (let i = 0; i < N; i++, o += 6) { const k = (j + 1) * M + i + 1, a = j * (N + 1) + i, b = a + 1, c = a + N + 1, e = c + 1, f = Math.abs(H[k] - H[k + M + 1]) < Math.abs(H[k + 1] - H[k + M]); ix[o] = a; ix[o + 1] = c; ix[o + 2] = f ? e : b; ix[o + 3] = f ? a : b; ix[o + 4] = f ? e : c; ix[o + 5] = f ? b : e; }
    const g = new THREE.BufferGeometry(); g.setIndex(new THREE.BufferAttribute(ix, 1));
    g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(n, 3)); g.setAttribute('aux', new THREE.BufferAttribute(a, 2));
    g.boundingSphere = new THREE.Sphere(v3(0, (lo + hi) / 2, 0), Math.hypot(t.size * .71, (hi - lo) / 2 + drop));
    const m = new THREE.Mesh(g, tmat); m.position.set(t.x + t.size / 2, y0, t.z + t.size / 2); m.updateMatrix(); m.matrixAutoUpdate = false; m.receiveShadow = !Q; m.visible = false;
    t.mesh = m; scene.add(m);
  }
  const node = (x, z, size) => { const k = size + ':' + x + ':' + z; let t = tiles.get(k); if (!t) tiles.set(k, t = { x, z, size, mesh: null, used: 0 }); t.used = frame; return t; };
  let want = [];
  function walk(t, px, py, pz) {
    const h = t.size / 2, dx = Math.max(Math.abs(px - t.x - h) - h, 0), dz = Math.max(Math.abs(pz - t.z - h) - h, 0), dy = t.mesh ? Math.max(0, Math.abs(py - t.mesh.position.y) - t.size) : 0;
    const d = Math.hypot(dx, dy, dz);
    if (t.size > 64 && d < t.size * C.lod * (t.size > 1500 ? 1.5 : 1) * .55) {
      const ch = [node(t.x, t.z, h), node(t.x + h, t.z, h), node(t.x, t.z + h, h), node(t.x + h, t.z + h, h)]; let ok = true;
      for (const c of ch) if (!c.mesh) { ok = false; want.push([d / t.size, c]); }
      if (ok) { for (const c of ch) walk(c, px, py, pz); return; }
    }
    if (t.mesh) t.mesh.visible = true; else want.push([0, t]);
  }
  function terrain(p, budget) {     // budget[ms] ぶんだけタイルを作る。未完成数を返す
    frame++; want = [];
    for (const t of tiles.values()) if (t.mesh) t.mesh.visible = false;
    walk(node(-29768, -35268, 65536), p.x, p.y, p.z);
    want.sort((a, b) => a[0] - b[0]);
    const t0 = performance.now(); let i = 0;
    for (; i < want.length && performance.now() - t0 < budget; i++) build(want[i][1]);
    if (frame % 60 === 0) for (const [k, t] of tiles) if (frame - t.used > 240) { if (t.mesh) { scene.remove(t.mesh); t.mesh.geometry.dispose(); } tiles.delete(k); }
    return want.length;
  }

  // ---------------- 部品をまとめる小道具 ----------------
  function merge(list) {            // [geometry, color, matrix?] → 頂点色つき 1 ジオメトリ
    const p = [], n = [], c = [];
    for (const [g0, cl, m] of list) { const g = g0.index ? g0.toNonIndexed() : g0.clone(); if (m) g.applyMatrix4(m); const k = col(cl); const a = g.attributes.position.array; for (let i = 0; i < a.length; i++) { p.push(a[i]); n.push(g.attributes.normal.array[i]); } for (let i = 0; i < a.length / 3; i++) c.push(k.r, k.g, k.b); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); return g;
  }
  const mt = (x, y, z, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().compose(v3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), v3(1, 1, 1));
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d), cyl = (a, b, h, s = 8) => new THREE.CylinderGeometry(a, b, h, s);
  const D = new THREE.Object3D();

  // ---------------- 木・岩・旗門・ジャンプ台・建造物 ----------------
  const lastObj = v3(1e9, 0, 0); G.rockSnow = { value: 1 };
  function props() {
    const vc = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }); G.vc = vc;
    // 針葉樹: 枝先が垂れ、段ごとに不ぞろいな傘を重ねる。色 = (雪, 幹, 明るさ)
    const tree = (seed, slim) => {
      const p = [], c = [], n = Q ? 5 : 9, seg = Q ? 7 : 11, tri = (...a) => { for (const [v, k] of a) { p.push(...v); c.push(...k); } };
      for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283, b = (i + 1) / 5 * 6.283, q = (t, r, y) => [Math.cos(t) * r, y, Math.sin(t) * r], k = [0, 1, .8]; tri([q(b, .19, -.6), k], [q(a, .19, -.6), k], [q(a, .05, 6), k]); tri([q(b, .19, -.6), k], [q(a, .05, 6), k], [q(b, .05, 6), k]); }
      for (let i = 0; i < n; i++) {
        const u = i / (n - 1), y = 1.1 + u * 5.6, r = (1.75 * Math.pow(1 - u, .8) + .16) * slim, h = 1.25 * (1 - u * .35), off = W.hash(i, seed) * 6;
        for (let j = 0; j < seg; j++) {
          const P = (e, half) => { const t = off + (e + (half ? .5 : 0)) / seg * 6.283, R = r * (half ? .52 : .82 + .36 * W.hash(i * 31 + e % seg, seed + 5)); return [Math.cos(t) * R, y - (half ? .02 : .42 * r * .75), Math.sin(t) * R]; };
          const T = [[0, y + h, 0], [.25, 0, .55 + u * .3]], A = [P(j, 0), [.95, 0, .95]], M = [P(j, 1), [.15, 0, .35]], B = [P(j + 1, 0), [.95, 0, .95]], O = [[0, y - .1, 0], [0, 0, .16]], lo = v => [v[0], [0, 0, .3]];
          tri(T, M, A); tri(T, B, M); tri(O, lo(A), lo(M)); tri(O, lo(M), lo(B));
        }
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.computeVertexNormals(); return g;
    };
    const tm = new THREE.MeshLambertMaterial({ vertexColors: true }); tm.onBeforeCompile = o => { Object.assign(o.uniforms, U); o.vertexShader = o.vertexShader.replace('#include <common>', '#include <common>\nuniform vec3 f1u,f2u; uniform float ts;').replace('#include <color_vertex>', `#include <color_vertex>
        { float r=fract(instanceMatrix[3].x*.137+instanceMatrix[3].z*.071); vec3 f=mix(f1u,f2u,step(.55,r))*(.75+.6*fract(r*7.3)); vec3 q=mix(f*color.b*1.5,vec3(.88,.92,.98),smoothstep(1.02-ts,1.25-ts*.6,color.r+position.y*.03)); vColor=mix(q,vec3(.14,.10,.075),color.g); }`); };
    G.tree = new THREE.InstancedMesh(tree(3, 1), tm, C.trees); G.tree.castShadow = !Q; G.tree.frustumCulled = false;
    // 岩: 割れ面 (ランダムな平面で切った多面体) に、傾いた層の段差と欠けを付ける
    const rock = (seed, det) => {
      const R1 = (i, k) => W.hash(i * 17 + seed * 131, k + seed * 7), pl = [], n = 15, ax = v3(R1(1, 1) * .7 - .35, 1, R1(2, 1) * .7 - .35).normalize();
      for (let i = 0; i < n; i++) { const y = 1 - 2 * (i + .5) / n, t = i * 2.4 + R1(i, 2) * 1.1, r = Math.sqrt(1 - y * y); pl.push([v3(Math.cos(t) * r, y + R1(i, 3) * .4 - .2, Math.sin(t) * r).normalize(), .66 + R1(i, 4) * .30]); }
      pl.push([v3(ax.x + .25, 1, ax.z - .1).normalize(), .74], [v3(R1(5, 5) - .5, .1, R1(6, 5) - .5).normalize(), .55]);
      const g = new THREE.IcosahedronGeometry(1, det), p = g.attributes.position, nn = g.attributes.normal, d = v3(), c = v3(), sx = 1 + R1(8, 8) * .25, sy = .85 + R1(9, 8) * .55, sz = .78 + R1(10, 8) * .2;
      const cast = q => { let m = 9, w = 0; for (let i = 0; i < pl.length; i++) { const k = q.dot(pl[i][0]); if (k > .05 && pl[i][1] / k < m) { m = pl[i][1] / k; w = i; } } return [m, w]; };
      const pt = q => { const [m, w] = cast(q), h = q.dot(ax) * m * 5.5 + W.noise(q.x * 2 + seed, q.z * 2) * .5, f = h - Math.floor(h), led = Math.abs(pl[w][0].dot(ax)) < .75 ? .075 * W.hash(Math.floor(h) + 40, seed) + .035 * ss(.80, 1, f) : 0; return m * (1 - led - .045 * (W.noise(q.x * 5 + q.y * 3, q.z * 5 + seed) + 1) * .5); };
      const src = p.array.slice(); for (let i = 0; i < p.count; i++) { d.set(src[i * 3], src[i * 3 + 1], src[i * 3 + 2]).normalize(); const m = pt(d); p.setXYZ(i, d.x * m, d.y * m, d.z * m); }
      g.computeVertexNormals();
      for (let i = 0; i < p.count; i += 3) { c.set(0, 0, 0); for (let k = 0; k < 3; k++) c.add(d.set(src[(i + k) * 3], src[(i + k) * 3 + 1], src[(i + k) * 3 + 2])); const f = pl[cast(c.normalize())[1]][0]; for (let k = 0; k < 3; k++) { d.set(nn.getX(i + k), nn.getY(i + k), nn.getZ(i + k)).multiplyScalar(.55).addScaledVector(f, .55).normalize(); nn.setXYZ(i + k, d.x, d.y, d.z); } }
      g.scale(sx, sy, sz); return g;
    };
    const rkm = new THREE.MeshLambertMaterial(); rkm.onBeforeCompile = o => {
      Object.assign(o.uniforms, U, { rs: G.rockSnow });
      o.vertexShader = o.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 rP,rN,rO; varying float rI;').replace('#include <begin_vertex>', `#include <begin_vertex>
        { mat3 im=mat3(instanceMatrix); float z=length(im[0]); rP=position*z; rO=position; rN=normalize(im*normal); rI=fract(instanceMatrix[3].x*.173+instanceMatrix[3].z*.091); }`);
      o.fragmentShader = o.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D nt; uniform float rs; varying vec3 rP,rN,rO; varying float rI; vec4 tri(vec3 p,vec3 w,float k){ return texture2D(nt,p.zy*k)*w.x+texture2D(nt,p.xz*k)*w.y+texture2D(nt,p.xy*k)*w.z; } float rkH; float rkS;')
        .replace('#include <color_fragment>', `
          vec3 p0=rP+rI*vec3(37.,11.,23.), w=pow(abs(rN),vec3(4.)); w/=w.x+w.y+w.z; vec4 a=tri(p0,w,.09), b=tri(p0,w,.42), c=tri(p0,w,1.7);
          float la=dot(rP,normalize(vec3(.22,1.,-.15)))+(a.r-.5)*.7, band=texture2D(nt,vec2(rI+la*.02,la*.75)).r, fine=texture2D(nt,vec2(.3,la*3.1)).g;
          vec3 gneiss=mix(vec3(.17,.165,.165),vec3(.44,.42,.39),smoothstep(.3,.7,band*.55+b.g*.45)); gneiss=mix(gneiss,vec3(.40,.27,.175),smoothstep(.50,.66,a.g*.7+rI*.3)*.75);      // 灰色の片麻岩と、鉄さびの赤茶
          gneiss*=.72+.5*fine*.6+(c.r-.5)*.55; gneiss=mix(gneiss,vec3(.33,.35,.22),smoothstep(.66,.74,b.r)*.35*step(rI,.6));                                                           // 地衣類
          float cr=min(smoothstep(.0,.030,abs(b.r-.5)+abs(a.g-.5)*.25),smoothstep(.0,.05,abs(a.r-.47)+.012)); gneiss*=mix(.36,1.,cr); gneiss*=mix(.55,1.,smoothstep(-.35,.25,rO.y));
          rkS=rs*smoothstep(.70,.80,rN.y*.42+normalize(rO).y*.62+(b.g-.5)*.8+(c.r-.5)*.3); rkS=max(rkS,rs*smoothstep(.80,.92,fine+rN.y*.3)*.5*smoothstep(.0,.3,rN.y));
          gneiss*=.62; rkH=(b.g*.7+c.g*.35+fine*.35)*cr; diffuseColor.rgb=mix(gneiss,mix(vec3(.80,.86,.94),vec3(.95,.96,.97),b.r),rkS);`)
        .replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
          { vec3 dx=dFdx(-vViewPosition), dy=dFdy(-vViewPosition); float hx=dFdx(rkH), hy=dFdy(rkH), k=.16*(1.-rkS*.85)*(1.-smoothstep(25.,70.,length(vViewPosition))); vec3 r1=cross(dy,normal), r2=cross(normal,dx); float dt=dot(dx,r1); normal=normalize(abs(dt)*normal-sign(dt)*(hx*r1+hy*r2)*k); }`);
    };
    const RN = Q ? 24 : 60, RF = Q ? 110 : 260; G.rocks = [0, 1, 2, 3, 4, 5, 6, 7].map(i => { const m = new THREE.InstancedMesh(rock(i % 4 + 1, i < 4 ? (Q ? 4 : 7) : Q ? 1 : 2), rkm, i < 4 ? RN : RF); m.max = i < 4 ? RN : RF; m.castShadow = m.receiveShadow = !Q; m.frustumCulled = false; scene.add(m); return m; }); scene.add(G.tree);

    // 旗門
    const gates = G.gates = []; for (let s = 90, i = 0; s < W.FIN - 60; s += 62, i++) { if (W.waters.some(w => !w.lake && Math.abs(w.s - s) < w.a + 5) || W.cliffs.some(c => s > c[0] - 6 && s < c[0] + 14)) continue; gates.push({ s, off: W.line(s), hw: s > W.TOWN ? 3.6 : 4.6, i }); }
    const fg = t => merge([[cyl(.035, .045, 2.1, 5), 0x222831, mt(0, 1.05, 0)], [box(.62, .52, .03), t, mt(.34, 1.72, 0)]]);
    [0xe11d2e, 0x1656c9].forEach((c, k) => {
      const l = gates.filter(g => g.i % 2 === k), m = new THREE.InstancedMesh(fg(c), vc, l.length * 2); m.frustumCulled = false; let n = 0;
      for (const g of l) for (const e of [-1, 1]) { const p = W.pos(g.s, g.off + e * g.hw); let y = W.ground(p.x, p.z); if (W.aux.w) y = W.level(W.aux.w, W.aux.off); D.position.set(p.x, y - .1, p.z); D.rotation.set(0, Math.atan2(-p.tx, -p.tz) + (e < 0 ? Math.PI : 0), 0); D.scale.setScalar(1.15); D.updateMatrix(); m.setMatrixAt(n++, D.matrix); }
      scene.add(m);
    });
    // ジャンプ台
    const rm = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
    for (const r of W.ramps) {
      const p = [], c = [], ix = [], nl = 13, nw = 4, o = W.pos(r.s, r.off), oy = W.h(o.x, o.z), blue = col(0x2f7fe0), wh = col(0xf4f8ff), red = col(0xe11d2e);
      for (let i = 0; i <= nl; i++) for (let j = 0; j <= nw; j++) {
        const s = r.s - r.l + r.l * i / nl, of = r.off + (j / nw * 2 - 1) * r.w, q = W.pos(s, of), y = W.h(q.x, q.z) + r.h * Math.pow(i / nl, 1.7);
        p.push(q.x - o.x, y - oy + .03, q.z - o.z); const k = i >= nl - 1 ? red : j === 0 || j === nw ? blue : wh; c.push(k.r, k.g, k.b);
      }
      const M = nw + 1; for (let i = 0; i < nl; i++) for (let j = 0; j < nw; j++) { const a = i * M + j; ix.push(a, a + 1, a + M, a + 1, a + M + 1, a + M); }
      const side = (l) => { for (let i = 0; i < l.length; i++) { const b = l[i] * 3; p.push(p[b], p[b + 1] - 5, p[b + 2]); c.push(.62, .74, .9); if (i) { const v = p.length / 3; ix.push(l[i - 1], l[i], v - 1, l[i - 1], v - 1, v - 2); } } };
      const rng = [...Array(nl + 1).keys()]; side(rng.map(i => i * M)); side(rng.map(i => i * M + nw)); side([0, 1, 2, 3, 4].map(j => nl * M + j));
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(ix); g.computeVertexNormals();
      const m = new THREE.Mesh(g, rm); m.position.set(o.x, oy, o.z); m.receiveShadow = m.castShadow = !Q; scene.add(m);
    }
    // 山頂の十字架 / ヘルンリヒュッテ / 湖畔の礼拝堂 / ゴール
    const place = (g, s, off, turn = 0, y = 0) => { const p = W.pos(s, off), m = new THREE.Mesh(g, vc); m.position.set(p.x, W.h(p.x, p.z) + y, p.z); m.rotation.y = Math.atan2(p.tx, p.tz) + turn; m.castShadow = !Q; scene.add(m); return m; };
    place(merge([[box(.16, 3.4, .16), 0x2b2f36, mt(0, 1.7, 0)], [box(1.5, .16, .16), 0x2b2f36, mt(0, 2.6, 0)]]), 1, 7);
    const roof = (w, h, d, c, m) => { const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(0, h); s.lineTo(w / 2, 0); return [new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }).translate(0, 0, -d / 2), c, m]; };
    { const h = W.HUT, m = G.hut = HutModel(Q), g = m.group; g.position.set(h.x, h.y, h.z); g.rotation.y = Math.atan2(-h.tz, h.tx); scene.add(g);
      const l = new THREE.BufferGeometry(); l.setAttribute('position', new THREE.Float32BufferAttribute(m.lamps.flat(), 3)); m.glow = new THREE.Points(l, new THREE.PointsMaterial({ map: G.puff || (G.puff = puff()), color: 0xffbe6a, size: 3.2, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); g.add(m.glow); }
    place(merge([[box(6, 7, 10), 0xe9e2d3, mt(0, 1, 0)], roof(7.4, 4, 11, 0xf3f7fb, mt(0, 4.5, 0)), [box(1.8, 5, 1.8), 0xe9e2d3, mt(0, 7.5, -3.6)], [new THREE.ConeGeometry(1.7, 3.4, 4), 0x5a4a40, mt(0, 11.6, -3.6, 0, .785)], [box(1.3, 2.6, .1), 0x5b3a24, mt(0, 3.3, -5.05)]]), 4330, 50, Math.PI / 2);
    const f = W.pos(W.FIN, 0), arch = new THREE.Group(), hw = 6.4;
    const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 128; const x = cv.getContext('2d'); x.fillStyle = '#d8232a'; x.fillRect(0, 0, 1024, 128); x.fillStyle = '#fff'; x.font = '900 92px Archivo, "Arial Black", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('ZERMATT', 512, 70); for (const a of [100, 924]) { x.fillRect(a - 34, 53, 68, 22); x.fillRect(a - 11, 30, 22, 68); }
    const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace;
    const ban = new THREE.Mesh(box(hw * 2, 1.7, .5), new THREE.MeshLambertMaterial({ map: tx })); ban.position.y = 6.4;
    arch.add(ban, new THREE.Mesh(merge([[box(.8, 7.2, .8), 0xd8232a, mt(-hw, 3.2, 0)], [box(.8, 7.2, .8), 0xd8232a, mt(hw, 3.2, 0)]]), vc)); arch.position.set(f.x, W.h(f.x, f.z), f.z); arch.rotation.y = Math.atan2(-f.tx, -f.tz); scene.add(arch);
    // 観客
    const cr = merge([[cyl(.2, .26, .95, 6), 0xffffff, mt(0, 1.0, 0)], [box(.32, .6, .24), 0x222a38, mt(0, .3, 0)], [new THREE.SphereGeometry(.17, 6, 5), 0xf0c8a4, mt(0, 1.62, 0)]]);
    G.crowd = new THREE.InstancedMesh(cr, new THREE.MeshLambertMaterial({ vertexColors: true }), Q ? 50 : 120); G.crowd.frustumCulled = false; G.crowdP = [];
    const cc = [0xe11d2e, 0x1656c9, 0xf6b21b, 0x26935a, 0xffffff, 0xf06a2a];
    for (let i = 0; i < G.crowd.count; i++) { const e = i % 2 ? 1 : -1, s = W.FIN - 90 + W.hash(i, 1) * 110, p = W.pos(s, e * (6.5 + W.hash(i, 2) * 1)); G.crowdP.push([p.x, W.h(p.x, p.z), p.z, Math.atan2(-p.tz * -e, p.tx * -e), W.hash(i, 4) * 6]); G.crowd.setColorAt(i, col(cc[i % 6])); }
    scene.add(G.crowd);
  }
  function objects(p) {             // 近くの木と岩だけをインスタンスに詰める
    if (Math.hypot(p.x - lastObj.x, p.z - lastObj.z) < 34) return; lastObj.set(p.x, 0, p.z);
    const c = W.OC, r = Math.ceil(C.tree / c), a = Math.floor(p.x / c), b = Math.floor(p.z / c); let t = 0; for (const m of G.rocks) m.count = 0;
    for (let q = 0; q <= r; q++) for (let i = -q; i <= q; i++) for (let j = -q; j <= q; j += Math.abs(i) === q ? 1 : 2 * q || 1) for (const o of W.objs(a + i, b + j)) {
      D.position.set(o.x, o.y - (o.t ? .3 : o.sz * .25), o.z); D.rotation.set(0, o.a, 0); D.scale.setScalar(o.sz); D.updateMatrix();
      if (o.t) { if (t < C.trees) G.tree.setMatrixAt(t++, D.matrix); } else { const v = o.a * 1e4 & 3, l = Math.hypot(o.x - p.x, o.z - p.z) < 80 && G.rocks[v].count < G.rocks[v].max ? v : v + 4, m = G.rocks[l]; if (m.count < m.max) m.setMatrixAt(m.count++, D.matrix); }
    }
    G.tree.count = t; G.tree.instanceMatrix.needsUpdate = true; for (const m of G.rocks) m.instanceMatrix.needsUpdate = true;
  }

  // ---------------- 水面 ----------------
  function water() {
    G.wt = { value: 0 };
    const m = G.wm = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: Object.assign({}, U, { t: G.wt, s: { value: SUN } }),
      vertexShader: 'varying vec3 p; varying float d; void main(){ p=(modelMatrix*vec4(position,1.)).xyz; vec4 v=viewMatrix*vec4(p,1.); d=-v.z; gl_Position=projectionMatrix*v; }',
      fragmentShader: `precision highp float; varying vec3 p; varying float d; uniform float t,nite; uniform vec3 s,hor,zen,sc,fogc; uniform sampler2D nt; uniform vec2 fgd; void main(){ vec2 q=mod(p.xz,628.3185);
        vec4 w1=texture2D(nt,q*.05+t*.012), w2=texture2D(nt,q*.17-t*.02), w3=texture2D(nt,q*.55+vec2(t*.05,-t*.03)); float nr=1.-smoothstep(30.,220.,d);
        vec3 n=normalize(vec3((w1.r-.5)*.13*(.3+.7*nr)+(w2.r-.5)*.14*nr+(w3.r-.5)*.25*nr,1.,(w1.g-.5)*.13*(.3+.7*nr)+(w2.g-.5)*.14*nr+(w3.g-.5)*.25*nr)), v=normalize(cameraPosition-p); float f=.04+.96*pow(1.-max(dot(n,v),0.),5.);
        vec3 r=reflect(-v,n); r.y=abs(r.y); vec3 sk=mix(hor,zen,smoothstep(0.,.6,r.y)); sk=mix(sk,vec3(.72,.78,.86)*(1.-nite*.85),smoothstep(.34,.18,r.y+(w1.r-.5)*.1)*.55);
        vec3 c=mix(mix(vec3(.012,.10,.13),vec3(.03,.24,.26),mix(.5,w1.g,.25+.75*nr))*(1.-nite*.85),sk,f); c+=sc*pow(max(dot(r,s),0.),320.)*5.; 
        float fd=d*fgd.x; c=mix(c,fogc,1.-exp(-fd*fd)); gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        }` });
    for (const w of W.waters) {
      const o = W.pos(w.s, 0), g = new THREE.Group();
      if (w.lake) { const c = new THREE.Mesh(new THREE.CircleGeometry(1.06, 48).rotateX(-Math.PI / 2), m); c.scale.set(w.b, 1, w.a); c.rotation.y = Math.atan2(o.tx, o.tz); c.position.set(o.x, w.y, o.z); scene.add(c); continue; }
      const p = [], ix = []; let n = 0; for (let f = -66; f <= 66; f += 6, n++) for (const e of [-1, 1]) { const q = W.pos(w.s + e * w.a * 1.08, f); p.push(q.x - o.x, W.level(w, f) - w.y, q.z - o.z); }
      for (let i = 0; i < n - 1; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
      const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); b.setIndex(ix); const s = new THREE.Mesh(b, m); s.position.set(o.x, w.y, o.z); scene.add(s);
    }
  }
  function ribbon(lines, w, lift, mat, skip) {
    const p = [], ix = [], o = G.townO;
    for (const l of lines) {
      const pts = []; for (let i = 0; i < l.length - 2; i += 2) { const L = Math.hypot(l[i + 2] - l[i], l[i + 3] - l[i + 1]), n = Math.max(1, Math.round(L / 6)); for (let k = 0; k < n; k++) pts.push([lerp(l[i], l[i + 2], k / n), lerp(l[i + 1], l[i + 3], k / n)]); } pts.push([l[l.length - 2], l[l.length - 1]]);
      const v0 = p.length / 3;
      pts.forEach((c, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / L * w / 2, nz = (b[0] - a[0]) / L * w / 2;
        for (const e of [-1, 0, 1]) { const x = c[0] + nx * e, z = c[1] + nz * e; p.push(x - o.x, W.h(x, z) + lift - o.y, z - o.z); }
        if (i && !(skip && W.near(c[0], c[1]) && W.q.d < 9)) { const q = v0 + i * 3; for (const k of [0, 1]) ix.push(q - 3 + k, q - 2 + k, q + k, q - 2 + k, q + 1 + k, q + k); } });
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); const m = new THREE.Mesh(g, mat); G.town.add(m); return m;
  }

  // ---------------- ツェルマット (実在の建物配置) ----------------
  const bg = new Map(), BC = 32;
  function townData() {             // 当たり判定用。地形より先に呼ぶ
    const b = W.T.town.b; window.TB = [];
    const add = o => { TB.push(o); const r = Math.hypot(o.w, o.d) / 2 + 8; for (let i = Math.floor((o.x - r) / BC); i <= (o.x + r) / BC; i++) for (let j = Math.floor((o.z - r) / BC); j <= (o.z + r) / BC; j++) { const k = i * 10007 + j; bg.has(k) ? bg.get(k).push(o) : bg.set(k, [o]); } };
    for (let i = 0; i < b.length; i += 7) add({ x: b[i], z: b[i + 1], w: b[i + 2], d: b[i + 3], a: b[i + 4], h: b[i + 5], t: b[i + 6], c: Math.cos(b[i + 4]), s: Math.sin(b[i + 4]) });
    const [cx, cz] = W.T.town.church; add({ x: cx, z: cz, w: 40, d: 17, a: .15, h: 14, t: 2, c: Math.cos(.15), s: Math.sin(.15) });
    window.townHit = (x, z, m) => { const l = bg.get(Math.floor(x / BC) * 10007 + Math.floor(z / BC)); if (l) for (const o of l) { const dx = x - o.x, dz = z - o.z; if (Math.abs(dx * o.c + dz * o.s) < o.w / 2 + m && Math.abs(-dx * o.s + dz * o.c) < o.d / 2 + m) return o; } return null; };
    window.townBlocked = (x, z) => townHit(x, z, 5);
  }
  function facade(kind) {
    const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), r = Math.random, ec = document.createElement('canvas'); ec.width = ec.height = 256; const ex = ec.getContext('2d'); ex.fillStyle = '#000'; ex.fillRect(0, 0, 256, 256);
    if (kind) { x.fillStyle = '#efe6d6'; x.fillRect(0, 0, 256, 256); } else { x.fillStyle = '#8a5a38'; x.fillRect(0, 0, 256, 256); for (let y = 0; y < 256; y += 11) { x.fillStyle = `rgba(${r() < .5 ? '30,14,4' : '190,130,80'},${.1 + r() * .2})`; x.fillRect(0, y, 256, 10); x.fillStyle = 'rgba(25,10,2,.55)'; x.fillRect(0, y, 256, 1.6); } }
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
      const a = i * 128 + 36, b = j * 128 + 28, lit = (i + j) % 2; x.fillStyle = kind ? '#7b4a2b' : '#f3ead9'; x.fillRect(a - 5, b - 5, 66, 74);
      x.fillStyle = lit ? '#ffcf7d' : '#2c4358'; x.fillRect(a, b, 56, 64); if (lit) { ex.fillStyle = '#fff'; ex.fillRect(a, b, 26, 64); ex.fillRect(a + 30, b, 26, 64); } x.fillStyle = kind ? '#7b4a2b' : '#f3ead9'; x.fillRect(a + 26, b, 4, 64); x.fillRect(a, b + 22, 56, 4);
      x.fillStyle = kind ? '#8d5b36' : '#a32a2a'; x.fillRect(a - 25, b - 3, 19, 70); x.fillRect(a + 62, b - 3, 19, 70);
      x.fillStyle = '#5a3a22'; x.fillRect(i * 128, j * 128 + 108, 128, 16); x.fillStyle = '#f4f8fc'; x.fillRect(i * 128, j * 128 + 104, 128, 6);
      for (let k = 0; k < 8; k++) { x.fillStyle = 'rgba(20,8,2,.5)'; x.fillRect(i * 128 + k * 16, j * 128 + 110, 3, 14); }
    }
    return [c, ec].map(c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = Q ? 1 : 8; return t; });
  }
  function town() {
    const f = W.pos(W.FIN, 0), O = G.townO = v3(f.x, W.P(W.FIN), f.z); G.town = new THREE.Group(); G.town.position.copy(O); G.town.visible = false; scene.add(G.town);
    const w = [0, 1].map(() => ({ p: [], n: [], u: [], c: [] })), r = { p: [], n: [], c: [] }, rs = { p: [], n: [], c: [] };
    const quad = (o, a, b, c, d, uv, cl) => { const nx = (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]), ny = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]), nz = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]), l = Math.hypot(nx, ny, nz) || 1; for (const [v, i] of [[a, 0], [b, 1], [c, 2], [a, 0], [c, 2], [d, 3]]) { o.p.push(...v); o.n.push(nx / l, ny / l, nz / l); if (uv) o.u.push(...uv[i]); o.c.push(...cl); } };
    const snow = [.93, .96, 1], wood = [.13, .07, .04];
    TB.forEach((b, bi) => {
      if (b.t === 2) return;
      const loc = (u, v, y) => [b.x + u * b.c - v * b.s - O.x, y - O.y, b.z + u * b.s + v * b.c - O.z];
      let lo = 1e9, hi = -1e9; for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const q = loc(i * b.w / 2, j * b.d / 2, 0), y = W.h(q[0] + O.x, q[2] + O.z); lo = Math.min(lo, y); hi = Math.max(hi, y); }
      b.top = hi + b.h; const y0 = lo - 1, y1 = (lo + hi) / 2 + b.h, rh = Math.min(b.d * .27, 5.5), a = b.w / 2, d = b.d / 2, o = w[b.t], k = .62 + W.hash(bi, 5) * .55, cl = b.t ? [k * .3 + .72, k * .3 + .70, k * .28 + .66] : [k, k * (.85 + W.hash(bi, 6) * .2), k * .85];
      const wall = (p, q, L) => { const n = Math.max(1, Math.round(L / 3.4)) / 2, t = (y1 - hi) / 6; quad(o, loc(...q, y0), loc(...p, y0), loc(...p, y1), loc(...q, y1), [[0, -(hi - y0) / 6], [n, -(hi - y0) / 6], [n, t], [0, t]], cl); };
      wall([-a, -d], [a, -d], b.w); wall([a, -d], [a, d], b.d); wall([a, d], [-a, d], b.w); wall([-a, d], [-a, -d], b.d);
      for (const e of [-1, 1]) { const A = loc(e * a, -e * d, y1), B = loc(e * a, e * d, y1), T = loc(e * a, 0, y1 + rh); quad(o, B, A, T, T, [[0, .02], [.3, .02], [.15, .2], [.15, .2]], cl.map(v => v * .8)); }
      const ea = a + .9, ed = d + 1.1, ey = y1 - rh * 1.1 / d, th = .55;     // 軒の出た切妻屋根 + 積雪
      for (const e of [-1, 1]) {
        const p = [loc(-ea * e, ed * e, ey), loc(ea * e, ed * e, ey), loc(ea * e, 0, y1 + rh), loc(-ea * e, 0, y1 + rh)], up = p.map(q => [q[0], q[1] + th, q[2]]);
        quad(rs, up[0], up[1], up[2], up[3], 0, [1, 1, 1]); quad(r, p[3], p[2], p[1], p[0], 0, wood); quad(r, p[0], p[1], up[1], up[0], 0, [.75, .83, .93]);
        quad(r, p[1], p[2], up[2], up[1], 0, [.8, .87, .95]); quad(r, p[3], p[0], up[0], up[3], 0, [.8, .87, .95]);
      }
      if (b.w > 9 && W.hash(bi, 8) < .7) { const u = a * .4, y = y1 + rh * .4, S = .5; for (const [p, q] of [[[-S, -S], [S, -S]], [[S, -S], [S, S]], [[S, S], [-S, S]], [[-S, S], [-S, -S]]]) quad(r, loc(u + q[0], d * .3 + q[1], y), loc(u + p[0], d * .3 + p[1], y), loc(u + p[0], d * .3 + p[1], y + 3), loc(u + q[0], d * .3 + q[1], y + 3), 0, [.35, .3, .28]); }
    });
    const mk = (o, m) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(o.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(o.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(o.c, 3)); if (o.u) g.setAttribute('uv', new THREE.Float32BufferAttribute(o.u, 2)); const e = new THREE.Mesh(g, m); e.castShadow = e.receiveShadow = !Q; G.town.add(e); };
    G.wallM = [0, 1].map(i => { const [a, e] = facade(i); return new THREE.MeshLambertMaterial({ map: a, emissiveMap: e, emissive: 0xffc070, emissiveIntensity: 0, vertexColors: true, side: THREE.DoubleSide }); });
    [0, 1].forEach(i => mk(w[i], G.wallM[i])); mk(r, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })); mk(rs, G.roofM = new THREE.MeshLambertMaterial({ color: 0xeef4fb, side: THREE.DoubleSide }));
    // 聖マウリティウス教会
    const [cx, cz] = W.T.town.church, st = 0xe7dfd0, dk = 0x3c4a44, y = W.h(cx, cz), s = new THREE.Shape(); s.moveTo(-9, 0); s.lineTo(0, 8); s.lineTo(9, 0);
    const wn = []; for (let i = 0; i < 6; i++) for (const e of [-1, 1]) wn.push([box(1.5, 5, .2), 0x35506b, mt(-10 + i * 5, 6, e * 8.05)]);
    const ck = []; for (const [a, b, q] of [[0, 4.05, 0], [0, -4.05, 0], [4.05, 0, 1.571], [-4.05, 0, 1.571]]) ck.push([box(3, 3, .2), 0xf8f4e6, mt(-19 + a, 25, b, 0, q)], [box(.25, 1.4, .3), 0x111111, mt(-19 + a, 25.5, b, 0, q)], [box(1.6, 3, .25), 0x2b2b2b, mt(-19 + a, 20, b, 0, q)]);
    const ch = new THREE.Mesh(merge([[box(34, 14, 16), st, mt(2, 5, 0)], [new THREE.ExtrudeGeometry(s, { depth: 36, bevelEnabled: false }).translate(0, 0, -18), 0xeef3f9, mt(2, 12, 0, 0, Math.PI / 2)], [box(8, 32, 8), st, mt(-19, 13, 0)], [new THREE.ConeGeometry(6.4, 7, 4), dk, mt(-19, 32, 0, 0, Math.PI / 4)], [new THREE.ConeGeometry(2.6, 15, 8), dk, mt(-19, 41, 0)], [box(.2, 2.6, .2), 0xd9b64a, mt(-19, 49.5, 0)], [box(1.3, .2, .2), 0xd9b64a, mt(-19, 49.8, 0)], ...wn, ...ck]), G.vc);
    ch.position.set(cx - O.x, y - O.y, cz - O.z); ch.rotation.y = -.15; ch.castShadow = !Q; G.town.add(ch);
    ribbon(W.T.town.roads, 5, .22, new THREE.MeshLambertMaterial({ color: 0xaab4c2, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, side: THREE.DoubleSide }), true);
    ribbon(W.T.town.rivers, 11, .5, G.wm);
    // 街灯と旗飾り
    const lp = [[cyl(.05, .07, 4.2, 5), 0x20262e, mt(0, 2.1, 0)], [box(.42, .5, .42), 0xffd28a, mt(0, 4.3, 0)], [new THREE.ConeGeometry(.45, .35, 4), 0x20262e, mt(0, 4.75, 0, 0, .785)]], ln = [];
    for (let q = W.TOWN + 40, i = 0; q < W.LEN - 20; q += 24, i++) for (const e of [-1, 1]) { const p = W.pos(q, e * 6.3); if (!townHit(p.x, p.z, .2)) ln.push([p.x, W.h(p.x, p.z), p.z]); }
    const lm = new THREE.InstancedMesh(merge(lp), G.vc, ln.length); lm.frustumCulled = false; ln.forEach((p, i) => { D.position.set(p[0] - O.x, p[1] - O.y, p[2] - O.z); D.rotation.set(0, 0, 0); D.scale.setScalar(1); D.updateMatrix(); lm.setMatrixAt(i, D.matrix); }); G.town.add(lm);
    { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(ln.flatMap(p => [p[0] - O.x, p[1] - O.y + 4.3, p[2] - O.z]), 3)); G.glow = new THREE.Points(g, new THREE.PointsMaterial({ map: G.puff || (G.puff = puff()), color: 0xffbe6a, size: 5, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); G.town.add(G.glow); }
    const bp = [], bc = [], cs = [[.85, .06, .08], [1, 1, 1], [.05, .25, .7], [.95, .65, .05]];
    for (let q = W.TOWN + 60, j = 0; q < W.FIN - 20; q += 46, j++) for (let i = 0; i < 15; i++) { const g = u => { const p = W.pos(q, -6.3 + 12.6 * u); return [p.x - O.x, W.P(q) + 5.6 - Math.sin(u * Math.PI) * 1 - O.y, p.z - O.z]; }, a = g(i / 15), b = g((i + .75) / 15), c = g((i + .37) / 15); c[1] -= .75; bp.push(...a, ...b, ...c); for (let k = 0; k < 3; k++) bc.push(...cs[(i + j) % 4]); }
    const bgm = new THREE.BufferGeometry(); bgm.setAttribute('position', new THREE.Float32BufferAttribute(bp, 3)); bgm.setAttribute('color', new THREE.Float32BufferAttribute(bc, 3)); G.town.add(new THREE.Mesh(bgm, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })));
  }

  // ---------------- スキーヤー ----------------
  function skier() {
    const M = SkierModel(Q); G.sk = M.group; G.skPose = M.pose; scene.add(G.sk);
    G.blob = new THREE.Mesh(new THREE.CircleGeometry(1, 18).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x24405f, transparent: true, opacity: .3, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); scene.add(G.blob);
    // シュプール
    const n = G.tn = Q ? 110 : 260; G.tp = new Float32Array(n * 12); G.ta = new Float32Array(n * 4); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(G.tp, 3)); g.setAttribute('al', new THREE.BufferAttribute(G.ta, 1));
    const ix = []; for (let i = 0; i < n - 1; i++) for (const k of [0, 2]) { const a = i * 4 + k; ix.push(a, a + 1, a + 4, a + 1, a + 5, a + 4); } g.setIndex(ix);
    G.track = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { nk: G.nk = { value: 1 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, vertexShader: 'attribute float al; varying float a; void main(){a=al; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying float a; uniform float nk; void main(){gl_FragColor=vec4(vec3(.50,.60,.76)*nk,a*.5);}' })); G.track.frustumCulled = false; scene.add(G.track);
  }
  const pose = (P, dt) => G.skPose(P, dt);
  let ti = 0;
  function trackPush(P, on) {
    const n = P.n, f = P.face, r = v3().crossVectors(f, n).normalize(); ti++;
    if (ti >= G.tn) { G.tp.copyWithin(0, 12); G.ta.copyWithin(0, 4); ti = G.tn - 1; }
    for (let i = 0; i < 4; i++) { const o = [-.175, -.08, .08, .175][i], b = (ti * 4 + i) * 3; G.tp[b] = P.pos.x + r.x * o; G.tp[b + 1] = P.pos.y + r.y * o + .05; G.tp[b + 2] = P.pos.z + r.z * o; G.ta[ti * 4 + i] = on ? 1 : 0; }
    G.track.geometry.setDrawRange(0, ti * 12); G.track.geometry.attributes.position.needsUpdate = G.track.geometry.attributes.al.needsUpdate = true;
  }

  // ---------------- 粒子 ----------------
  function puff() { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.45, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); }
  function cloud(n, cap) {
    const g = new THREE.BufferGeometry(), o = { n, p: new Float32Array(n * 3), v: new Float32Array(n * 3), s: new Float32Array(n), c: new Float32Array(n * 4), l: new Float32Array(n), m: new Float32Array(n), i: 0 };
    g.setAttribute('position', new THREE.BufferAttribute(o.p, 3)); g.setAttribute('sz', new THREE.BufferAttribute(o.s, 1)); g.setAttribute('cl', new THREE.BufferAttribute(o.c, 4));
    o.u = { tint: G.tint || (G.tint = { value: col(0xffffff) }), t: { value: G.puff || (G.puff = puff()) }, k: { value: 600 } };
    o.mesh = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: o.u, vertexShader: `attribute float sz; attribute vec4 cl; varying vec4 c; uniform float k; void main(){ c=cl; vec4 v=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*v; gl_PointSize=sz<=0.?0.:min(sz*k/max(-v.z,.5),${cap}.); }`, fragmentShader: 'uniform sampler2D t; uniform vec3 tint; varying vec4 c; void main(){ vec4 q=texture2D(t,gl_PointCoord); gl_FragColor=vec4(c.rgb*tint,c.a*q.a); }' }));
    o.mesh.frustumCulled = false; o.mesh.renderOrder = 5; scene.add(o.mesh); return o;
  }
  const RGB = { snow: [.95, .97, 1], water: [.72, .9, 1] };
  function particles() { G.ps = cloud(C.parts, Q ? 90 : 260); }
  function emit(x, y, z, vx, vy, vz, size, life, c = RGB.snow, a = .75) { const o = G.ps, i = o.i = (o.i + 1) % o.n, j = i * 3; o.p[j] = x; o.p[j + 1] = y; o.p[j + 2] = z; o.v[j] = vx; o.v[j + 1] = vy; o.v[j + 2] = vz; o.s[i] = size; o.l[i] = o.m[i] = life; o.c[i * 4] = c[0]; o.c[i * 4 + 1] = c[1]; o.c[i * 4 + 2] = c[2]; o.c[i * 4 + 3] = a; }
  function burst(p, n, sp, up_, size, life, c, vel) { n = Q ? Math.ceil(n * .4) : n; for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, r = Math.random() * sp; emit(p.x, p.y + .15, p.z, Math.cos(a) * r + (vel ? vel.x * .4 : 0), Math.random() * up_ + (vel ? vel.y * .3 : 0), Math.sin(a) * r + (vel ? vel.z * .4 : 0), size * (.5 + Math.random()), life * (.5 + Math.random() * .7), c); } }
  function confetti(p) { const cs = [[.9, .1, .15], [1, .8, .1], [.1, .4, .9], [1, 1, 1]]; for (let i = 0; i < (Q ? 60 : 220); i++) emit(p.x + (Math.random() - .5) * 12, p.y + 2 + Math.random() * 6, p.z + (Math.random() - .5) * 12, (Math.random() - .5) * 6, 5 + Math.random() * 7, (Math.random() - .5) * 6, .32, 3.5, cs[i % 4], 1); }
  function stepParts(dt) {
    const o = G.ps; for (let i = 0; i < o.n; i++) if (o.l[i] > 0) { const j = i * 3; o.l[i] -= dt; if (o.l[i] <= 0) { o.s[i] = 0; continue; } o.v[j + 1] -= 9 * dt; const d = 1 - dt * 1.6; for (let k = 0; k < 3; k++) { o.v[j + k] *= d; o.p[j + k] += o.v[j + k] * dt; } o.s[i] *= 1 + dt * .7; if (o.l[i] < .4) o.c[i * 4 + 3] *= 1 - dt * 3; }
    const a = o.mesh.geometry.attributes; a.position.needsUpdate = a.sz.needsUpdate = a.cl.needsUpdate = true;
  }
  function avalanche() { G.av = cloud(C.aval, Q ? 200 : 420); G.av.mesh.visible = false; for (let i = 0; i < C.aval; i++) { G.av.m[i] = Math.random(); G.av.l[i] = Math.random(); const g = .86 + Math.random() * .14; G.av.c.set([g, g, 1, .8], i * 4); } }
  function avalStep(s, t, strength) {
    const o = G.av; o.mesh.visible = strength > 0; if (!strength) return;
    for (let i = 0; i < o.n; i++) { const a = i / o.n, back = a * a * 85, off = (o.m[i] * 2 - 1) * (20 + back * .15), S = Math.max(0, s - back + Math.max(0, Math.abs(off) - 7) * 2.6), p = W.pos(S, off), w = t * 3 + i, y = W.P(S) + 1 + Math.abs(Math.sin(w * .7)) * (2 + back * .13) * o.l[i] * 2; o.p[i * 3] = p.x + Math.sin(w) * 1.5; o.p[i * 3 + 1] = y; o.p[i * 3 + 2] = p.z + Math.cos(w) * 1.5; o.s[i] = (4 + back * .12) * strength * (.6 + o.l[i]); }
    o.mesh.geometry.attributes.position.needsUpdate = o.mesh.geometry.attributes.sz.needsUpdate = true;
  }

  // ---------------- 1 フレーム ----------------
  // 山が落とす影を標高グリッドから計算 (太陽の向きごとに 1 回)
  function mountainShadow() {
    const g = W.T.inner, w = Q ? 300 : 450, h = Math.round(w * g.h / g.w), d = new Uint8Array(w * h), sx = (g.w - 1) * g.step / w, sz = (g.h - 1) * g.step / h, l = Math.hypot(SUN.x, SUN.z), dx = SUN.x / l, dz = SUN.z / l, tn = SUN.y / l, a = g.a, at = (x, z) => { const i = (x - g.x) / g.step | 0, j = (z - g.z) / g.step | 0; return i < 0 || j < 0 || i >= g.w || j >= g.h ? -1 : a[j * g.w + i]; };
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const x = g.x + (i + .5) * sx, z = g.z + (j + .5) * sz, y = at(x, z); let m = 1e9; for (let s = 45; s < 7000; s *= 1.09, s += 14) { const q = at(x + dx * s, z + dz * s); if (q < 0 || y + tn * s > 4500) break; m = Math.min(m, (y + tn * s - q) / s); if (m < -.05) break; } d[j * w + i] = clamp((m + .035) / .07, 0, 1) * 255; }
    const t = new THREE.DataTexture(d, w, h, THREE.RedFormat); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; if (U.sh.value) U.sh.value.dispose(); U.sh.value = t; G.shd = { d, w, h, sx, sz };
  }
  function shadeAt(p) { const g = W.T.inner, s = G.shd, i = (p.x - g.x) / s.sx | 0, j = (p.z - g.z) / s.sz | 0; return i < 0 || j < 0 || i >= s.w || j >= s.h ? 1 : s.d[j * s.w + i] / 255; }
  let cur, shade = 1, fogBase = 1;
  function setScene(c) {
    cur = c; const { S, T, X } = c, g = X.sn || X.fog > 20; SUN.set(...T.d).normalize(); mountainShadow();
    const f = col(T.f); if (g) f.lerp(col(T.n ? 0x1a2438 : 0xc3ccd8), .72); G.fogc = f; U.fogc.value.copy(f); scene.fog.color.copy(f); fogBase = 3.6e-5 * (Q ? 1.25 : 1) * X.fog; U.fogd.value = g ? 1 : 0; U.sl.value = S.sl; U.gc.value.set(S.g); U.nite.value = T.n; U.ts.value = X.sn ? .95 : S.tree; U.f1u.value.set(S.fol[0]); U.f2u.value.set(S.fol[1]);
    U.zen.value.set(T.z); U.hor.value.set(T.h); U.sc.value.set(T.s); U.cc.value.set(T.c); if (X.cov > .55 && !T.n) U.cc.value.multiplyScalar(.9); U.cov.value = X.cov;
    sun.color.set(T.s); G.sunI = T.i * X.sun; G.hemi.color.set(T.a); G.hemi.groundColor.set(T.b); if (g) { G.hemi.color.lerp(col(0xdfe6ef), .6); } G.hemi.intensity = T.ai * (g ? 1.5 : 1); R.toneMappingExposure = T.e;
    G.tint.value.set(T.n ? 0x5a6c94 : g ? 0xe4eaf2 : 0xffffff).lerp(col(T.s), T.n ? 0 : .18); G.nk.value = T.n ? .22 : 1; G.rockSnow.value = S.roof || X.sn ? 1 : c.s === 'summer' ? .35 : .7; G.sea.visible = !!X.sea; G.snow.visible = !!X.sn; G.lamp.visible = !!T.n; G.lamp.intensity = 260; const lit = T.n ? 1.5 : c.t === 'dawn' || c.t === 'sunset' || g ? .7 : 0; G.wallM.forEach(m => m.emissiveIntensity = lit); G.hut.lit.forEach(m => m.emissiveIntensity = lit); G.hut.snow.forEach(m => m.visible = !!(S.roof || X.sn || S.sl > 2000 && c.s === 'spring')); G.hut.glow.visible = lit > 0; G.hut.glow.material.opacity = lit * .55; G.roofM.color.set(S.roof || X.sn ? 0xeef4fb : 0x6f6a66); G.glow.visible = lit > 0; G.glow.material.opacity = lit * .55; shade = shadeAt(cam.position);
  }
  function atmosphere(t, focus, dt) {
    const c = cam.position; let fb = fogBase; U.t.value = t % 3000; G.hut.time.value = t % 100; U.fogc.value.copy(G.fogc); scene.fog.color.copy(G.fogc); let k = 1;
    if (cur.X.sea) { const d = c.y - SEA, inC = Math.exp(-(d * d) / (2 * 62 * 62)); fb += inC * 7e-3 + (d < 0 ? 5e-5 : 0); k = d < 0 ? 1 - .72 * ss(0, 140, -d) : 1; const wh = col(cur.T.c).multiplyScalar(cur.T.n ? .5 : .82); U.fogc.value.lerp(wh, Math.max(inC, (1 - k) * .5)); scene.fog.color.copy(U.fogc.value); U.fogd.value = Math.max(inC, d < 0 ? .85 * ss(0, 140, -d) : 0); }
    scene.fog.density = fb; U.fgd.value.x = fb; shade += (shadeAt(focus) - shade) * Math.min(1, dt * 3); const q = cur.T.n ? 1 : Math.max(.12, shade); sun.intensity = G.sunI * q * k; G.nk.value = cur.T.n ? .22 : (.5 + .5 * shade) * (cur.T.ai > 1.75 && cur.t !== 'noon' ? .85 : 1) * (k < 1 ? .8 : 1); U.inv.value = 1 / q;
    if (G.snow.visible) { G.snu.cam.value.copy(c); G.snu.w.value.set(t * 5.5, -t * 4.2, t * 1.5); G.snu.k.value = R.domElement.height; }
    if (G.lamp.visible) { const f = v3(0, 0, -1).applyQuaternion(G.sk.quaternion); G.lamp.position.copy(G.sk.position).addScaledVector(f, .4); G.lamp.position.y += 2.1; G.lamp.target.position.copy(G.sk.position).addScaledVector(f, 26); G.lamp.target.updateMatrixWorld(); G.lamp.visible = G.sk.visible; if (!G.sk.visible) G.lampOff = 1; } else if (G.lampOff && G.sk.visible && cur.T.n) { G.lamp.visible = true; G.lampOff = 0; }
  }
  let ema = 16, slow = 0;
  function render(t, focus, dtms) {
    atmosphere(t, focus, Math.min((dtms || 16) / 1000, .1));
    G.sky.position.copy(cam.position); G.wt.value = t % 628;
    sun.target.position.copy(focus); sun.position.copy(focus).addScaledVector(SUN, 220);
    const far = Math.hypot(focus.x - G.townO.x, focus.z - G.townO.z); G.town.visible = far < C.town;
    if (far < 400) { G.crowdP.forEach((c, i) => { D.position.set(c[0], c[1] + Math.abs(Math.sin(t * 5 + c[4])) * .28, c[2]); D.rotation.set(0, c[3], 0); D.scale.setScalar(1); D.updateMatrix(); G.crowd.setMatrixAt(i, D.matrix); }); G.crowd.instanceMatrix.needsUpdate = true; } G.crowd.visible = far < 400;
    const k = R.domElement.height / (2 * Math.tan(cam.fov * Math.PI / 360)); G.ps.u.k.value = k; G.av.u.k.value = k;
    R.render(scene, cam);
    if (dtms) {                     // 重い端末では解像度を自動で下げる
      ema += (Math.min(dtms, 100) - ema) * .05; slow = ema > 24 ? slow + 1 : 0;
      if (slow > 70 && pr > .7) { pr = Math.max(.7, pr * .82); R.setPixelRatio(pr); resize(); slow = 0; ema = 16; }
    }
  }
  function compile() { R.compile(scene, cam); G.town.visible = true; R.render(scene, cam); G.town.visible = false; }
  return { Q, G, U, setScene, init, townData, terrain, objects, pose, trackPush, trackReset() { ti = 0; G.track.geometry.setDrawRange(0, 0); G.ta.fill(0); }, emit, burst, confetti, stepParts, avalStep, render, compile, RGB, get cam() { return cam; }, get info() { return R.info.render; } };
})();
