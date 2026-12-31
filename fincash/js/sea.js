// A still sea at night: one sail on the horizon and its reflection. One small shader, nothing else.
function makeSea(canvas, { horizon = .7, sail = .5, size = .2, glow = 1 } = {}) {
  const gl = canvas.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power' });
  if (!gl) { canvas.remove(); return null; }
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const code = `precision highp float;
uniform vec2 res, ptr; uniform float t, hor, sx, size, glow, rise, wake; uniform sampler2D tex;
float n2(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  vec4 h=fract(sin(vec4(dot(i,vec2(127.1,311.7)),dot(i+vec2(1,0),vec2(127.1,311.7)),dot(i+vec2(0,1),vec2(127.1,311.7)),dot(i+vec2(1,1),vec2(127.1,311.7))))*43758.5453);
  return mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y); }
float sea(vec2 p){ float a=0., w=.5; for(int i=0;i<4;i++){ a+=w*n2(p+vec2(t*.22,-t*.13)*(1.+float(i)*.4)); p=mat2(1.6,1.2,-1.2,1.6)*p; w*=.52; } return a; }
float sail(vec2 p, float soft){ // p in heights of the canvas from the foot of the sail
  vec2 u=vec2(p.x/size+.52, 1.-p.y/size); if(u.x<0.||u.x>1.||u.y<0.||u.y>1.) return 0.;
  return texture2D(tex,u,soft).r; }
void main(){
  vec2 uv=vec2(gl_FragCoord.x/res.x, 1.-gl_FragCoord.y/res.y); float asp=res.x/res.y, c=0., x=(uv.x-sx)*asp;
  float bob=sin(t*.7)*.004, tilt=sin(t*.5)*.035;
  if(uv.y<hor){ float up=hor-uv.y;
    c+=glow*rise*(.13*exp(-x*x*3.2)*exp(-up*11.)+.05*exp(-up*42.)*exp(-x*x*.5));
    vec2 p=vec2(x+tilt*up,up+bob); c=max(c,sail(p,0.)*rise);
  } else {
    float d=(uv.y-hor)/(1.-hor), z=.16/(d+.035);
    vec2 q=vec2((uv.x-.5)*asp*z*7., z*26.);
    float e=.09, h=sea(q); vec2 s=vec2(sea(q+vec2(e,0.))-h, sea(q+vec2(0.,e))-h)/e;
    vec2 f=vec2((uv.x-ptr.x)*asp*z, (z-.16/(max(ptr.y-hor,0.)/(1.-hor)+.035)))*3.; float r=length(f);
    s+=wake*normalize(f+1e-4)*sin(r*9.-t*7.)*exp(-r*1.5)*1.1;
    float reach=d*.16+.004; vec2 p=vec2(x+s.x*reach*.62, (uv.y-hor)*.92+s.y*reach*1.5);
    c+=sail(p,0.)*rise*(.86-.62*d);
    float g=exp(-pow((x+s.x*.05)/(.05+d*.42),2.)); // the path of light under the sail
    float fa=smoothstep(.06,1.15,s.y+.3*s.x);
    c+=glow*rise*fa*(g*(.62-.36*d)+.05)*smoothstep(0.,.05,d);
    c+=glow*rise*.07*exp(-d*13.)*exp(-x*x*.5);
  }
  float line=exp(-abs(uv.y-hor)*res.y*.9)*smoothstep(rise*.8,rise*.8-.35,abs(uv.x-sx)*1.0)*.34*rise;
  c+=line; c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.;
  float far=length(vec2(x*.55,(uv.y-hor)*1.9)); vec3 low=mix(vec3(1.,.80,.58),vec3(.62,.76,1.),smoothstep(.0,.62,far)); vec3 tint=mix(low,vec3(1.),smoothstep(.45,.95,c));
  gl_FragColor=vec4(c*tint,1.); }`;
  const shader = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s)); gl.attachShader(program, s); };
  const program = gl.createProgram();
  shader(gl.VERTEX_SHADER, 'attribute vec2 a; void main(){ gl_Position=vec4(a,0.,1.); }'); shader(gl.FRAGMENT_SHADER, code);
  gl.linkProgram(program); gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.bindAttribLocation(program, 0, 'a'); gl.vertexAttribPointer(gl.getAttribLocation(program, 'a'), 2, gl.FLOAT, false, 0, 0);
  // The sail, drawn once
  const art = Object.assign(document.createElement('canvas'), { width: 256, height: 256 }), a = art.getContext('2d');
  a.scale(2.56, 2.56); a.fillStyle = '#fff'; a.fill(new Path2D('M14 97C38 88 52 50 56 3C64 44 80 78 94 97Z'));
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, art); gl.generateMipmap(gl.TEXTURE_2D);
  for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);

  const at = Object.fromEntries(['res', 'ptr', 't', 'hor', 'sx', 'size', 'glow', 'rise', 'wake'].map(k => [k, gl.getUniformLocation(program, k)]));
  const state = { rise: still ? 1 : 0, sx: sail, wake: 0, px: .5, py: 1, horizon, size, glow };
  let fine = Math.min(devicePixelRatio || 1, 1.5), slow = 0, last = 0, on = false, id = 0;
  const fit = () => { canvas.width = Math.round(canvas.clientWidth * fine); canvas.height = Math.round(canvas.clientHeight * fine); gl.viewport(0, 0, canvas.width, canvas.height); };
  const draw = ms => {
    gl.uniform2f(at.res, canvas.width, canvas.height); gl.uniform2f(at.ptr, state.px, state.py);
    gl.uniform1f(at.t, still ? 4 : ms / 1000); gl.uniform1f(at.hor, state.horizon); gl.uniform1f(at.sx, state.sx); gl.uniform1f(at.size, state.size);
    gl.uniform1f(at.glow, state.glow); gl.uniform1f(at.rise, state.rise); gl.uniform1f(at.wake, state.wake);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  const frame = ms => {
    // A phone that cannot keep up gets fewer dots, then a still picture.
    const took = ms - last; last = ms; slow = took > 26 && took < 400 ? slow + 1 : Math.max(0, slow - 1);
    if (slow > 24) { slow = 0; fine *= .6; if (fine < .3) { fine = .5; fit(); state.rise = 1; state.wake = 0; draw(ms); return; } fit(); }
    state.wake *= .985; draw(ms); if (on) id = requestAnimationFrame(frame);
  };
  addEventListener('resize', () => { fit(); if (still || !on) draw(performance.now()); });
  state.redraw = x => { state.sx = x; draw(0); };
  fit(); draw(0);
  if (!still) {
    new IntersectionObserver(([e]) => { on = e.isIntersecting && !document.hidden; cancelAnimationFrame(id); if (on) { last = performance.now(); slow = 0; id = requestAnimationFrame(frame); } }).observe(canvas);
    canvas.parentElement.addEventListener('pointermove', e => { const b = canvas.getBoundingClientRect(); state.px = (e.clientX - b.left) / b.width; state.py = (e.clientY - b.top) / b.height; if (state.py > state.horizon) state.wake = Math.min(1, state.wake + .12); });
  }
  return state;
}
