// 首页的两幅场景：照片拆成天空 / 电线 / 前景三层，在 WebGL 里重新合成。坐标用 1387×2000 的“画面单位”。
// road 为真是首屏的乡间小路（电线、路灯都在这里画），为假是页尾那张 logo 原照片。
// 图层由照片离线拆出：sky 天空亮度，mask 前景剪影，fore 前景亮度，sway 上半是叶子、下半是枝干的摆动幅度。

/**
 * @param {HTMLCanvasElement} canvas
 * @param {{ sky: HTMLImageElement, mask: HTMLImageElement, fore: HTMLImageElement, sway: HTMLImageElement }} img
 * @param {{ road?: boolean, day?: boolean, clear?: boolean, origin?: number[], cx?: number, y0?: number, y1?: number, maxDpr?: number, still?: boolean, bg?: number[], onframe?: (lamp: number[], state: object) => void, onpluck?: (wire: object) => void }} opt
 */
export function createScene(canvas, img, opt = {}) {
  const gl = canvas.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power', preserveDrawingBuffer: !!opt.still })
  if (!gl) return null
  const IW = 1387,
    IH = 2000,
    road = opt.road !== false,
    LAMP = opt.origin || [1003, 990],
    still = matchMedia('(prefers-reduced-motion: reduce)').matches
  const HEAD = 'precision highp float;uniform vec2 res;uniform vec4 cam;uniform float t,day,lamp,dpr,road,clear;uniform vec2 par,org;varying vec2 q;'
  const COMMON = `
    float hash(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
    float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
    // 白天从路灯向外铺开，夜晚收回来
    float localDay(vec2 p){float d=distance(p*vec2(1387.,2000.),org)/1500.;return smoothstep(0.,1.,(day*1.9-d)/.45);}
    float dots(vec2 px,float a,float pitch,float c){float s=sin(a),k=cos(a);vec2 g=mat2(k,-s,s,k)*px/pitch;vec2 f=fract(g)-.5;float r=sqrt(clamp(c,0.,1.)/3.1416)*1.34;float w=.75/pitch;return smoothstep(r+w,r-w,length(f))*smoothstep(0.,.035,c);}
    const float CELL=15.;const vec3 PAPER=vec3(.972,.970,.960),INK=vec3(.105,.196,.400),SKYINK=vec3(.42,.58,.84),PINK=vec3(.945,.560,.620);`
  const VQ = 'attribute vec2 a;uniform vec4 cam;varying vec2 q;void main(){q=cam.xy+vec2(a.x*.5+.5,.5-a.y*.5)*cam.zw;gl_Position=vec4(a,0,1);}'
  const FS_SKY =
    HEAD +
    'uniform sampler2D sky;uniform vec3 bg;' +
    COMMON +
    `
    // 取自 GitHub 横幅的胶片调色：按亮度逐档量出来的平均色
    vec3 film(float v){vec3 c=mix(vec3(.092,.142,.200),vec3(.130,.226,.352),smoothstep(.05,.30,v));c=mix(c,vec3(.180,.303,.462),smoothstep(.28,.46,v));c=mix(c,vec3(.262,.386,.552),smoothstep(.44,.62,v));c=mix(c,vec3(.522,.517,.636),smoothstep(.60,.74,v));c=mix(c,vec3(.800,.665,.715),smoothstep(.72,.87,v));return mix(c,vec3(.965,.815,.770),smoothstep(.86,1.,v));}
    void main(){
      vec2 p=q+par;vec2 dir=vec2(-.020,.0035);float a=fract(t*.018),b=fract(a+.5);
      vec2 w=vec2(noise(p*vec2(5.,9.)+t*.02),noise(p*vec2(6.,8.)-t*.017))*.006;
      float v=mix(texture2D(sky,p-dir*(a-.5)+w).r,texture2D(sky,p-dir*(b-.5)+w).r,abs(a-.5)*2.);
      float d=localDay(q);float end=smoothstep(.49,.628,q.y)*(1.-road);vec3 n=mix(film(v*1.04),bg,end);
      vec2 px=(q-cam.xy)/cam.zw*res/dpr+cam.xy*vec2(0.,1.)/cam.zw*res/dpr;
      float c=mix(.62,.03,smoothstep(.12,.66,v))*mix(1.,.55,smoothstep(.30,.75,q.y)*road);vec2 e=((q-cam.xy)/cam.zw-vec2(.5,.5-(1.-clear)*1.1))/vec2(.40,.27);c*=1.-.84*exp(-dot(e,e)*1.1)*step(.001,clear);
      float k=smoothstep(.60,.95,v)*mix(1.,smoothstep(.30,.45,q.y),road)*mix(.74,.62,road);
      c*=1.-end;k*=1.-end;vec3 pr=PAPER;pr*=mix(vec3(1.),PINK,dots(px+vec2(1.6,-1.2),1.309,4.6,k));pr*=mix(vec3(1.),SKYINK,dots(px,.785,4.6,c));
      gl_FragColor=vec4(mix(n,pr,d),1.);}`
  const FS_FORE =
    HEAD +
    'uniform sampler2D mask,fore,sway,sky;uniform vec2 mouse;uniform float gust,wind;uniform vec3 bg;' +
    COMMON +
    `
    void main(){
      vec2 im=q*vec2(1387.,2000.);
      // 树枝：整棵一起摆，离树根越远幅度越大
      float b=texture2D(sway,vec2(q.x,q.y*.5+.5)).r;
      vec2 o=vec2(sin(t*.83+im.y*.0016)+.45*sin(t*1.57+im.x*.0021+1.7)+.35*wind,.30*sin(t*1.21+im.x*.0026))*(1.6+1.5*wind)*b;
      vec2 z=im+o;vec2 best=z;float m=texture2D(mask,z/vec2(1387.,2000.)).r;
      // 叶子：切成一片片小圆，各自平移加转动，形状不变；重叠处取并集，不会裂开
      if(texture2D(sway,vec2(q.x,q.y*.5)).r>.02){
        m=0.;vec2 id=floor(z/CELL);
        for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
          vec2 k=id+vec2(float(i),float(j));vec2 c=(k+.5+(vec2(hash(k),hash(k+19.7))-.5)*.4)*CELL;
          float s=texture2D(sway,vec2(c.x/1387.,c.y/4000.)).r;float ph=hash(k+7.3)*6.283,sp=2.1+2.6*hash(k+3.1);vec2 dm=c-mouse;
          float g=(.35+.65*wind)+gust*.55*exp(-dot(dm,dm)/52000.);g=min(g,2.4)*s;
          float an=(sin(t*sp+ph)+.5*sin(t*sp*1.73+ph*2.))*.085*g;vec2 mv=vec2(sin(t*sp*.8+ph*1.7),cos(t*sp*.67+ph))*.75*g;
          vec2 r=z-c-mv;float sn=sin(an),cs=cos(an);r=vec2(cs*r.x+sn*r.y,-sn*r.x+cs*r.y);
          if(dot(r,r)<CELL*CELL){float v=texture2D(mask,(c+r)/vec2(1387.,2000.)).r;if(v>m){m=v;best=c+r;}}
        }
      }
      float f=texture2D(fore,best/vec2(1387.,2000.)).r;m=smoothstep(.36,.64,m);
      float d=localDay(q);float low=mix(smoothstep(.44,.62,q.y),smoothstep(.90,.998,q.y),road);
      vec3 n=vec3(.050,.064,.078)+f*vec3(.105,.132,.165)*(1.+.9*smoothstep(.84,.93,q.y));float hl=smoothstep(.70,1.,texture2D(sky,q).r);n+=hl*vec3(.120,.046,.036)*(1.-smoothstep(.55,.72,q.y));
      vec2 l=im-org-vec2(0.,10.);float lit=exp(-dot(l*vec2(1.,.55),l*vec2(1.,.55))/60000.)*lamp*step(0.,l.y);n+=lit*vec3(.20,.14,.07)*(.25+f);
      vec2 wi=abs(im-vec2(1206.,1703.))-vec2(24.,60.);float win=smoothstep(2.,-2.,max(wi.x,wi.y))*road;n+=win*smoothstep(.35,.9,f)*vec3(1.05,.72,.36)*(1.-d);
      n=mix(n,bg,low);
      vec2 px=(q-cam.xy)/cam.zw*res/dpr+cam.xy*vec2(0.,1.)/cam.zw*res/dpr;
      float c=clamp(1.02-f*1.15,0.,1.);c=mix(1.,c,smoothstep(.62,.70,q.y));c*=1.-mix(smoothstep(.42,.60,q.y),smoothstep(.72,.975,q.y),road);
      vec3 pr=mix(PAPER,INK,max(dots(px,.785,4.6,c),smoothstep(.93,1.,c)));
      vec3 col=mix(n,pr,d);
      gl_FragColor=vec4(col*m,m);}`
  const VS_G =
    'attribute vec4 a;attribute vec4 c;uniform vec4 cam;varying vec4 k;varying vec2 uv;void main(){k=c;uv=a.zw;vec2 p=(a.xy/vec2(1387.,2000.)-cam.xy)/cam.zw;gl_Position=vec4(p.x*2.-1.,1.-p.y*2.,0,1);}'
  const FS_WIRE = 'precision highp float;varying vec4 k;varying vec2 uv;void main(){float a=smoothstep(1.,1.-uv.y,abs(uv.x))*k.a;gl_FragColor=vec4(k.rgb*a,a);}'
  const FS_SPR =
    'precision highp float;uniform sampler2D leaf;varying vec4 k;varying vec2 uv;void main(){float a;if(uv.x>2.){vec2 p=uv-vec2(4.);float d=length(p);a=smoothstep(1.,0.,d);a=a*a*a*k.a;}else a=texture2D(leaf,uv).a*abs(k.a);gl_FragColor=k.a<0.?vec4(k.rgb*a,0.):vec4(k.rgb*a,a);if(uv.x>2.)gl_FragColor=vec4(k.rgb*a,0.);}'
  const FS_POST =
    HEAD +
    COMMON +
    `
    void main(){
      float d=localDay(q);vec2 im=q*vec2(1387.,2000.);vec2 l=im-org-vec2(-2.,2.);float r=length(l);
      vec2 u=l/max(r,.001);float cone=smoothstep(.55,.98,dot(u,normalize(vec2(-.10,1.))));
      vec3 warm=vec3(1.,.80,.52);
      float glow=(.95*exp(-r*r/110.)+.30*exp(-r/26.)+.10*exp(-r/120.)+cone*.17*exp(-r/300.))*lamp;
      vec2 w=im-vec2(1206.,1703.);glow+=.13*exp(-length(w*vec2(1.,.8))/70.)*(1.-day)*road;
      vec2 s=gl_FragCoord.xy/res;vec2 gp=floor(gl_FragCoord.xy/max(1.,dpr*.8))+floor(t*14.)*vec2(17.3,9.1);float g0=hash(gp)-.5;vec3 grain=vec3(g0)*.8+(vec3(hash(gp+31.7),hash(gp+71.3),hash(gp+113.9))-.5)*.35;
      float vig=1.-.34*road*pow(length((s-.5)*vec2(1.1,.95))*1.25,2.6);
      vec3 add=warm*glow*(1.-d)+grain*.088*(1.-d);
      gl_FragColor=vec4(max(add,0.),1.-mix(vig,1.,d)+max(-(g0*.088*(1.-d)),0.));}`
  const sh = (type, src) => {
    const s = gl.createShader(type)
    gl.shaderSource(s, src)
    gl.compileShader(s)
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s))
    return s
  }
  const prog = (vs, fs) => {
    const p = gl.createProgram()
    gl.attachShader(p, sh(gl.VERTEX_SHADER, vs))
    gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs))
    gl.linkProgram(p)
    const u = {}
    for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
      const n = gl.getActiveUniform(p, i).name
      u[n] = gl.getUniformLocation(p, n)
    }
    return { p, u, a: gl.getAttribLocation(p, 'a'), c: gl.getAttribLocation(p, 'c') }
  }
  const P = { sky: prog(VQ, FS_SKY), fore: prog(VQ, FS_FORE), wire: prog(VS_G, FS_WIRE), spr: prog(VS_G, FS_SPR), post: prog(VQ, FS_POST) }
  const tex = (src, unit) => {
    const x = gl.createTexture()
    gl.activeTexture(gl.TEXTURE0 + unit)
    gl.bindTexture(gl.TEXTURE_2D, x)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src)
    for (const [k, v] of [
      [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
      [gl.TEXTURE_MAG_FILTER, gl.LINEAR]
    ])
      gl.texParameteri(gl.TEXTURE_2D, k, v)
  }
  tex(img.sky, 0)
  tex(img.mask, 1)
  tex(img.fore, 2)
  tex(img.sway, 3)
  const lc = document.createElement('canvas')
  lc.width = lc.height = 96
  const l2 = lc.getContext('2d')
  l2.scale(0.96, 0.96)
  l2.fillStyle = l2.strokeStyle = '#fff'
  l2.lineWidth = 3
  l2.lineCap = 'round'
  l2.fill(
    new Path2D(
      'M36.3 67.9L4.4 60.4L24 57.2L7.2 40.5C17.5 38.1 14.8 28 9.1 15.6C17.4 22.7 32.2 30.8 33.8 19.9L41.7 33.2L50.5 10.3C55.8 15.5 63 15.5 74.1 2.2C68.6 16.7 70.2 27.2 79.5 25.9L63.9 45.8L79.4 45.9C72.4 53.8 81.4 59.6 95.4 65.2C83 66.6 71.2 69 74.5 79.4L51.7 73.3L57.9 89.5Z'
    )
  )
  l2.stroke(new Path2D('M36.3 67.9C29 80.4 24.6 91 16.1 97.4'))
  tex(lc, 4)
  const quad = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, quad)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)
  const dyn = gl.createBuffer()

  // —— 电线：起点、终点、中点下垂、粗细。位置描自原照片 ——
  const defs = [
    [0, 613, 1400, 193, 42, 1.5],
    [0, 740, 1400, 238, 24, 1.9],
    [0, 738, 1188, 972, 26, 2],
    [0, 753, 1190, 981, 23, 2],
    [0, 657, 1215, 1077, 52, 1],
    [0, 775, 1230, 1127, 22, 1],
    [0, 790, 690, 1185, 8, 1],
    [1137, 868, 1400, 520, 5, 1.4],
    [1168, 870, 1400, 577, 5, 1.3],
    [1198, 868, 1400, 625, 5, 1.4],
    [1262, 868, 1400, 718, 3, 1.4],
    [1312, 878, 1400, 790, 2, 1.4],
    [1285, 938, 1400, 845, 2, 1.2],
    [1288, 974, 1400, 968, 1, 1.4],
    [1133, 888, 736, 1458, 14, 1],
    [1190, 884, 752, 1460, 14, 1],
    [1188, 936, 700, 1268, 10, 1.4],
    [1186, 944, 700, 1279, 10, 1.2],
    [1192, 990, 776, 1458, 10, 0.9],
    [1206, 1005, 797, 1462, 10, 0.9],
    [1240, 1274, 836, 1562, 18, 3],
    [1264, 1262, 1400, 1187, 3, 2.6],
    [1213, 1010, 1222, 1392, 2, 1],
    [1282, 985, 1400, 1235, 3, 0.9],
    [1268, 985, 1400, 1330, 3, 0.8],
    [536, 1606, 1062, 1592, 5, 1.6],
    [775, 1474, 1062, 1482, 5, 0.9]
  ]
  const N = 44
  const wires = (road ? defs : []).map(([x0, y0, x1, y1, sag, w]) => {
    const len = Math.hypot(x1 - x0, y1 - y0),
      nx = -(y1 - y0) / len,
      ny = (x1 - x0) / len,
      s = ny < 0 ? -1 : 1,
      bx = [],
      by = []
    for (let i = 0; i < N; i++) {
      const k = i / (N - 1),
        g = 4 * k * (1 - k) * sag
      bx.push(x0 + (x1 - x0) * k)
      by.push(y0 + (y1 - y0) * k + g)
    }
    return {
      bx,
      by,
      nx: nx * s,
      ny: ny * s,
      w,
      len,
      y: new Float32Array(N),
      v: new Float32Array(N),
      hold: null,
      free: Math.min(1, len / 700),
      c2: 200 * 200 * Math.min(1.7, Math.max(1, (600 / len) ** 1.1)),
      ph: x0 * 0.01 + y0
    }
  })
  const view = { x: 0, y: 0, w: 1, h: 1, W: 1, H: 1, dpr: 1 },
    st = {
      t: still ? 40 : 0,
      day: opt.day ? 1 : 0,
      dayTo: opt.day ? 1 : 0,
      lamp: 0,
      lampSeq: 0,
      scroll: 0,
      gust: 0,
      puff: 0,
      blow: 0,
      wind: 1,
      mx: -9999,
      my: -9999,
      px: 0,
      py: 0
    }
  const signals = [],
    leaves = []
  let ptr = null,
    raf = 0,
    last = 0,
    on = false,
    nextSig = 0.6,
    bg = opt.bg || [0.0627, 0.0784, 0.0941]

  function resize() {
    const r = canvas.getBoundingClientRect()
    view.W = r.width
    view.H = r.height
    view.dpr = Math.min(devicePixelRatio || 1, opt.maxDpr || 1.5)
    canvas.width = Math.round(r.width * view.dpr)
    canvas.height = Math.round(r.height * view.dpr)
    gl.viewport(0, 0, canvas.width, canvas.height)
    camera()
    if (!on || still) draw()
  }
  function camera() {
    const A = view.W / view.H
    let w = 1,
      h = IW / IH / A
    if (h > 0.6) {
      h = 0.6
      w = (h * A * IH) / IW
    }
    if (!road) {
      // 枫叶顶端离页首至少 100px
      const y1 = Math.max(0, Math.min(0.637 - h, 0.29 - (100 / view.H) * h))
      view.w = w
      view.h = h
      view.x = w >= 1 ? 0 : Math.max(0, Math.min(1 - w, opt.cx - w / 2))
      view.y = Math.max(0, y1 - 0.07 * (1 - Math.min(1, st.scroll)))
      return
    }
    const y0 = opt.y0 ?? (A > 1 ? 0.165 : 0.2),
      y1 = opt.y1 ?? 1 - h
    view.w = w
    view.h = h
    view.x = w >= 1 ? 0 : Math.max(0, Math.min(1 - w, (opt.cx || 0.735) - w / 2))
    const s = Math.min(1, st.scroll)
    view.y = Math.min(1 - h, y0 + (Math.max(y1, y0) - y0) * s)
  }
  const toImg = (cx, cy) => [(view.x + (cx / view.W) * view.w) * IW, (view.y + (cy / view.H) * view.h) * IH]
  const project = (x, y) => [((x / IW - view.x) / view.w) * view.W, ((y / IH - view.y) / view.h) * view.H]

  function pointer(cx, cy) {
    const [x, y] = toImg(cx, cy)
    if (ptr) {
      const dx = x - ptr[0],
        dy = y - ptr[1],
        sp = Math.hypot(dx, dy)
      st.gust = Math.min(5, st.gust + sp * 0.012)
      if (sp > 60 && x < 800 && y > 860 && leaves.length < 7 && Math.random() < 0.1) leaves.push(leaf(x, y, 0.6))
      if (sp > 0.5 && sp < 420)
        for (const w of wires)
          if (!w.hold)
            for (let i = 0; i < N - 1; i++) {
              const ax = w.bx[i],
                ay = w.by[i],
                ex = w.bx[i + 1] - ax,
                ey = w.by[i + 1] - ay,
                den = dx * ey - dy * ex
              if (Math.abs(den) < 1e-6) continue
              const s = ((ax - ptr[0]) * ey - (ay - ptr[1]) * ex) / den,
                u = ((ax - ptr[0]) * dy - (ay - ptr[1]) * dx) / den
              if (s >= 0 && s <= 1 && u >= 0 && u <= 1) {
                const c = Math.max(3, Math.min(N - 4, i + u))
                w.hold = { c, d: 0 }
                break
              }
            }
    }
    ptr = [x, y]
    st.mx = x
    st.my = y
    st.px = cx / view.W - 0.5
    st.py = cy / view.H - 0.5
  }
  function pluck(w, c, d) {
    for (let j = 0; j < N; j++) w.y[j] = d * Math.pow(j < c ? j / c : (N - 1 - j) / (N - 1 - c), 1.5)
  }
  function tap(cx, cy) {
    const [x, y] = toImg(cx, cy)
    let best = null,
      bd = 46
    for (const w of wires)
      for (let i = 2; i < N - 2; i++) {
        const d = Math.hypot(w.bx[i] - x, w.by[i] - y)
        if (d < bd) {
          bd = d
          best = [w, i]
        }
      }
    if (best) pluck(best[0], best[1], 22 * best[0].free + 4)
  }
  const leaf = (x, y, k = 1) => ({
    x,
    y,
    vx: -20 - Math.random() * 40,
    vy: 14,
    r: Math.random() * 6,
    vr: (Math.random() - 0.5) * 3,
    f: Math.random() * 6,
    s: (13 + Math.random() * 9) * k,
    a: 0,
    life: 0,
    hue: Math.random()
  })

  function step(dt) {
    st.t += dt
    st.gust *= Math.exp(-dt * 1.5)
    st.puff *= Math.exp(-dt * 0.5)
    st.blow += (st.puff - st.blow) * (1 - Math.exp(-dt * 2.2))
    st.wind = 0.55 + 0.5 * (Math.sin(st.t * 0.31) * 0.5 + Math.sin(st.t * 0.83 + 2) * 0.3 + 0.4) + st.blow
    st.day += Math.sign(st.dayTo - st.day) * Math.min(Math.abs(st.dayTo - st.day), dt / 1.15)
    if (st.dayTo) st.lamp += (0 - st.lamp) * Math.min(1, dt * 9)
    else {
      st.lampSeq += dt
      const s = st.lampSeq
      st.lamp =
        s < 0.5
          ? 0
          : s < 0.56
            ? 0.7
            : s < 0.72
              ? 0.08
              : s < 0.78
                ? 0.85
                : s < 1.02
                  ? 0.2
                  : Math.min(1, st.lamp + dt * 2.2) * (1 - 0.035 * Math.max(0, Math.sin(st.t * 47) * Math.sin(st.t * 3.1)))
    }
    const sub = Math.max(1, Math.ceil(dt * 320)),
      h = dt / sub // 步长固定得够小，掉帧时电线也不会抖散
    for (const w of wires) {
      if (w.hold && ptr) {
        const i = Math.round(w.hold.c),
          d = (ptr[0] - w.bx[i]) * w.nx + (ptr[1] - w.by[i]) * w.ny,
          lim = 26 * w.free + 5
        if (Math.abs(d) > lim) {
          pluck(w, w.hold.c, Math.sign(d) * lim)
          w.v.fill(0)
          w.hold = null
          if (opt.onpluck) opt.onpluck(w)
        } else {
          pluck(w, w.hold.c, d)
          w.v.fill(0)
          continue
        }
      }
      const f = (Math.sin(st.t * 1.7 + w.ph) + Math.sin(st.t * 2.9 + w.ph * 2.1)) * 16 * st.wind * w.free
      for (let k = 0; k < sub; k++) {
        for (let i = 1; i < N - 1; i++) w.v[i] += (w.c2 * 0.25 * (w.y[i - 1] - 2 * w.y[i] + w.y[i + 1]) - w.v[i] * 1.5 + f) * h
        for (let i = 1; i < N - 1; i++) w.y[i] += w.v[i] * h
      }
    }
    nextSig -= dt
    if (road && nextSig < 0 && signals.length < 6) {
      nextSig = 1.1 + Math.random() * 2.2
      const i = [2, 3, 1, 0, 2, 4][(Math.random() * 6) | 0]
      signals.push({ w: wires[i], k: 0, sp: 190 + Math.random() * 120, stop: i === 2 || i === 3 || i === 4 })
    }
    if (!road) {
      st.lamp = 0
      if (nextSig < 0) {
        nextSig = 3 + Math.random() * 3
        if (leaves.length < 3) leaves.push(leaf(1010 + Math.random() * 300, 420 + Math.random() * 260, 0.8))
      }
    }
    for (let i = signals.length; i--;) {
      const s = signals[i]
      s.k += (s.sp * dt) / s.w.len
      if (s.k >= 1) {
        signals.splice(i, 1)
        if (s.stop && leaves.length < 4 && Math.random() < 0.7) {
          leaves.push(leaf(s.w.bx[N - 1] - 6, s.w.by[N - 1] + 6))
          pluck(s.w, N - 6, 5)
        }
      }
    }
    for (let i = leaves.length; i--;) {
      const l = leaves[i],
        g = st.wind + st.gust * 0.8 * Math.exp(-((l.x - st.mx) ** 2 + (l.y - st.my) ** 2) / 60000)
      l.life += dt
      l.a = Math.min(1, l.life * 3) * Math.min(1, Math.max(0, (1960 - l.y) / 160))
      l.vx += (-62 * g - l.vx) * dt * 0.8 + Math.sin(l.life * 2.3 + l.f) * 60 * dt
      l.vy += (46 + 24 * Math.sin(l.life * 3.1 + l.f) - l.vy) * dt * 1.6
      l.x += l.vx * dt
      l.y += l.vy * dt
      l.r += l.vr * dt * (1 + g * 0.4)
      if (l.y > 1960 || l.x < -40) leaves.splice(i, 1)
    }
  }

  function common(p) {
    gl.useProgram(p.p)
    const u = p.u
    if (u.cam) gl.uniform4f(u.cam, view.x, view.y, view.w, view.h)
    if (u.res) gl.uniform2f(u.res, canvas.width, canvas.height)
    if (u.t) gl.uniform1f(u.t, st.t)
    if (u.day) gl.uniform1f(u.day, st.day)
    if (u.lamp) gl.uniform1f(u.lamp, st.lamp)
    if (u.dpr) gl.uniform1f(u.dpr, view.dpr)
    if (u.road) gl.uniform1f(u.road, road ? 1 : 0)
    if (u.org) gl.uniform2f(u.org, ...LAMP)
    if (u.clear) gl.uniform1f(u.clear, opt.clear ? Math.max(0.001, 1 - st.scroll * 1.6) : 0)
    if (u.par) gl.uniform2f(u.par, st.px * 0.008, st.py * 0.004)
    ;['sky', 'mask', 'fore', 'sway', 'leaf'].forEach((n, i) => u[n] && gl.uniform1i(u[n], i))
    if (u.mouse) gl.uniform2f(u.mouse, st.mx, st.my)
    if (u.gust) gl.uniform1f(u.gust, st.gust)
    if (u.wind) gl.uniform1f(u.wind, st.wind)
    if (u.bg) gl.uniform3fv(u.bg, bg)
  }
  function full(p) {
    common(p)
    gl.bindBuffer(gl.ARRAY_BUFFER, quad)
    gl.enableVertexAttribArray(p.a)
    gl.vertexAttribPointer(p.a, 2, gl.FLOAT, false, 0, 0)
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
  }
  function geom(p, d) {
    if (!d.length) return
    common(p)
    gl.bindBuffer(gl.ARRAY_BUFFER, dyn)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(d), gl.DYNAMIC_DRAW)
    gl.enableVertexAttribArray(p.a)
    gl.enableVertexAttribArray(p.c)
    gl.vertexAttribPointer(p.a, 4, gl.FLOAT, false, 32, 0)
    gl.vertexAttribPointer(p.c, 4, gl.FLOAT, false, 32, 16)
    gl.drawArrays(gl.TRIANGLES, 0, d.length / 8)
  }
  const mix3 = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k)
  function wireDay(x, y) {
    const d = Math.hypot(x - LAMP[0], y - LAMP[1]) / 1500,
      k = Math.max(0, Math.min(1, (st.day * 1.9 - d) / 0.45))
    return k * k * (3 - 2 * k)
  }
  function draw() {
    const upx = (view.w * IW) / view.W // 一个 CSS 像素等于多少画面单位
    gl.disable(gl.BLEND)
    full(P.sky)
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
    const d = []
    for (const w of wires) {
      const half = Math.max(w.w * 0.5, w.w * 0.5 * upx * 0.8) + (0.7 * upx) / view.dpr,
        fe = Math.min(1, (1.4 * upx) / view.dpr / half),
        al = w.w < 1.1 ? 0.62 : 0.92
      let p = null
      for (let i = 0; i < N; i++) {
        const x = w.bx[i] + w.nx * w.y[i],
          y = w.by[i] + w.ny * w.y[i],
          c = [...mix3([0.045, 0.062, 0.088], [0.13, 0.22, 0.43], wireDay(x, y)), al]
        const q = [
          [x + w.nx * half, y + w.ny * half, 1, fe, ...c],
          [x - w.nx * half, y - w.ny * half, -1, fe, ...c]
        ]
        if (p) d.push(...p[0], ...p[1], ...q[0], ...q[0], ...p[1], ...q[1])
        p = q
      }
    }
    geom(P.wire, d)
    const g = [],
      spr = (x, y, sx, r, f, c, uv) => {
        const co = Math.cos(r),
          si = Math.sin(r),
          pt = (u, v) => {
            const a = u * sx * f,
              b = v * sx
            g.push(x + a * co - b * si, y + a * si + b * co, uv ? (u + 1) / 2 : 4 + u, uv ? (v + 1) / 2 : 4 + v, ...c)
          }
        pt(-1, -1)
        pt(1, -1)
        pt(-1, 1)
        pt(-1, 1)
        pt(1, -1)
        pt(1, 1)
      }
    for (const s of signals) {
      const w = s.w
      for (let k = 0; k < 16; k++) {
        const e = s.k - (k * 3) / w.len
        if (e < 0) break
        const f = e * (N - 1),
          i = Math.min(N - 2, f | 0),
          u = f - i,
          y = w.y[i] * (1 - u) + w.y[i + 1] * u,
          x = w.bx[i] * (1 - u) + w.bx[i + 1] * u + w.nx * y,
          yy = w.by[i] * (1 - u) + w.by[i + 1] * u + w.ny * y,
          dy = wireDay(x, yy),
          a = (1 - k / 16) * Math.min(1, s.k * 12)
        if (dy < 0.5) {
          spr(x, yy, k ? 5 : 15, 0, 1, [0.62, 0.78, 1, a * 0.42])
          if (!k) spr(x, yy, 4.5, 0, 1, [1, 1, 1, 1])
        } else if (!k) spr(x, yy, 4, 0.785, 1, [0.86, 0.3, 0.4, 1], 2)
      }
    }
    const lf = []
    for (const l of leaves) {
      const dy = wireDay(l.x, l.y),
        near = Math.exp(-((l.x - LAMP[0]) ** 2 + (l.y - LAMP[1] - 120) ** 2) / 50000) * st.lamp,
        c = mix3(mix3([0.5, 0.3, 0.36], [0.62, 0.38, 0.28], l.hue), [1, 0.74, 0.46], near)
      lf.push([l, mix3(c, [0.88, 0.36, 0.45], dy)])
    }
    for (const [l, c] of lf) spr(l.x, l.y, l.s, l.r, Math.cos(l.life * 2.1 + l.f) * 0.75 + 0.25 * Math.sign(Math.cos(l.life * 2.1 + l.f)), [...c, l.a], 1)
    full(P.fore)
    geom(P.spr, g)
    full(P.post)
    if (opt.onframe) opt.onframe(project(...LAMP), st)
  }
  function loop(n) {
    raf = requestAnimationFrame(loop)
    const dt = Math.min(0.04, (n - last) / 1000 || 0)
    last = n
    camera()
    step(dt)
    draw()
  }
  const api = {
    resize,
    project,
    tap,
    pointer,
    st,
    view,
    LAMP,
    breeze(n) {
      st.puff = n
    },
    leave() {
      ptr = null
      for (const w of wires) if (w.hold) w.hold = null
    },
    scroll(s) {
      const d = Math.abs(s - st.scroll)
      st.scroll = s
      st.gust = Math.min(3, st.gust + d * 2)
      ptr = null
      if (still) {
        camera()
        draw()
      }
    },
    setDay(d, now) {
      st.dayTo = d ? 1 : 0
      if (!d) {
        st.lampSeq = now ? 9 : 0
        st.lamp = now ? 1 : 0
      }
      if (now || still) {
        st.day = st.dayTo
        st.lamp = d ? 0 : 1
        draw()
      }
    },
    start() {
      if (on || still) {
        if (still) draw()
        return
      }
      on = true
      last = performance.now()
      raf = requestAnimationFrame(loop)
    },
    stop() {
      on = false
      cancelAnimationFrame(raf)
    },
    sim(sec) {
      for (let i = 0; i < sec * 60; i++) step(1 / 60)
      camera()
      draw()
    },
    destroy() {
      api.stop()
      gl.getExtension('WEBGL_lose_context')?.loseContext()
    }
  }
  if (still) st.lamp = opt.day ? 0 : 1
  resize()
  return api
}
