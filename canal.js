// A scroll-scrubbed, illustrative view inside the posterior canal.
// All geometry, lighting and suspended particles are procedural. One unit
// represents the nominal bore radius. This is not a measurement model.
function createCanal(canvas) {
  const gl = canvas.getContext('webgl', {alpha:false, antialias:true, depth:true});
  if (!gl) return null;

  const view = `
    uniform vec4 lens;
    uniform vec3 eye;
    uniform mat3 camera;
    uniform float travel;
    const float radius = 6.65;
    // Transport a transverse offset along the bend, in the local camera frame.
    vec3 place(float d, vec2 offset) {
      float a = d/radius;
      float r = radius-offset.x;
      return camera*(vec3(radius-cos(a)*r, offset.y, sin(a)*r)-eye);
    }
    vec4 project(vec3 p) {
      return vec4(p.xy*lens.xy + p.z*lens.zw, p.z*1.008-.085, p.z);
    }
  `;
  const programs = [];
  function program(vertex, fragment) {
    const handle = gl.createProgram();
    for (const [type,src] of [[gl.VERTEX_SHADER,view+vertex],[gl.FRAGMENT_SHADER,fragment]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader,'precision highp float;\n'+src);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
      gl.attachShader(handle,shader);
      gl.deleteShader(shader);
    }
    gl.bindAttribLocation(handle,0,'pos');
    gl.linkProgram(handle);
    if (!gl.getProgramParameter(handle,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(handle));
    const result = {handle};
    for (const name of ['lens','eye','camera','travel','center','size','spin','brightness']) {
      result[name] = gl.getUniformLocation(handle,name);
    }
    programs.push(result);
    return result;
  }
  function buffer(data, target=gl.ARRAY_BUFFER) {
    const b = gl.createBuffer();
    gl.bindBuffer(target,b);
    gl.bufferData(target,target===gl.ARRAY_BUFFER?new Float32Array(data):new Uint16Array(data),gl.STATIC_DRAW);
    return b;
  }

  // A seamless noise texture gives the membrane fine spatial detail without
  // regenerating noise at every fragment on every scroll event.
  let seed = 117;
  const random = () => ((seed = (Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const pixels = new Uint8Array(256*256*4);
  for (let i=0;i<pixels.length;i++) pixels[i] = random()*256;
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D,texture);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,256,256,0,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  gl.generateMipmap(gl.TEXTURE_2D);

  const wall = program(`
    attribute vec2 pos;
    varying vec3 P,N;
    varying vec2 uv;
    varying float ax;
    vec3 surface(float d,float a) {
      float s=travel+d;
      float r=1.0+.039*sin(4.*a+s*2.)+.021*sin(a*7.-s*3.)+.04*cos(3.*a+s*.72)
           +.009*sin(11.*a+1.4*s+sin(s*3.))+.033*sin(4.*s+a);
      r*=1.+.99*smoothstep(24.8,29.5,s);
      return place(d,r*vec2(cos(a),sin(a)));
    }
    void main(){
      float d=pos.x, a=pos.y;
      P=surface(d,a);
      vec3 tangent=surface(d+.012,a)-surface(d-.012,a);
      vec3 around=surface(d,a+.009)-surface(d,a-.009);
      N=normalize(cross(tangent,around));
      uv=vec2(a/6.2831853,(travel+d)*.135);
      ax=d;
      gl_Position=project(P);
    }`,`
    varying vec3 P,N;
    varying vec2 uv;
    varying float ax;
    uniform sampler2D noiseMap;
    uniform vec3 center;
    uniform float travel;
    float sat(float v){ return clamp(v,0.,1.); }
    float line(float x,float k){ return 1./(1.+x*x*k); }
    vec3 noise(vec2 st,float freq){
      vec3 a=texture2D(noiseMap,st*freq).rgb;
      vec3 b=texture2D(noiseMap,(st-vec2(1.,0.))*freq).rgb;
      return mix(a,b,smoothstep(.05,.95,st.x))-.5;
    }
    void main(){
      vec3 v=normalize(-P);
      vec2 st=uv*vec2(1.,.79);
      vec3 seed=noise(st,.0625);
      vec3 fine=noise(st,.32);
      vec3 grit=noise(st,2.);
      vec3 n=normalize(N+seed*.103+fine*.046+grit*.016);
      vec3 r=reflect(-v,n);
      float edge=pow(1.-sat(dot(v,n)),2.);
      float light=sat(.47+.5*dot(n,vec3(-.55,-.76,-.32))+.10*sin(uv.y*15.));
      float streak=sin(uv.x*31.4159+sin(uv.y*13.)+seed.x*.72+uv.y*6.);
      float ribbon=line(r.y+.16+.16*streak,110.);
      float glint=line(r.x+.39*r.y-.38,360.);
      float strip=line(r.y+.47+.19*r.x,920.);
      float sheen=edge+.055;
      vec3 c=mix(vec3(.009,.039,.114),vec3(.019,.33,.54),light*.8+edge*.16);
      c+=vec3(.03,.30,.44)*edge*(.76+.28*streak);
      c+=vec3(.15,.66,.84)*sheen*(ribbon*.68+glint*.83);
      c+=vec3(.6,.98,1.)*(strip+.7*glint*glint)*(.06+edge*.78);
      float ripple=sin(uv.y*77.+4.*sin(uv.x*18.8496+uv.y*13.)+seed.x+fine.y*.19);
      c+=vec3(.08,.34,.43)*line(ripple,30.)*(.10+light*.18+edge*.11);
      c+=(seed*.066+fine*.048+grit*.051)*(.35+light);
      vec3 delta=P-center;
      c+=vec3(1.,.48,.08)*.29/(.45+dot(delta,delta)*1.7);
      float haze=smoothstep(1.45,6.8,ax);
      float mist=smoothstep(4.,8.,ax);
      vec3 far=mix(vec3(.025,.28,.5),vec3(.24,.79,.93),mist);
      far+=vec3(.1,.19,.22)*(light+.17*streak+.15*ripple+.24*seed.x);
      far+=vec3(.17,.31,.24)*pow(max(0.,dot(v,normalize(vec3(-.26,-.18,-1.)))),25.);
      c=mix(c,far,haze*.79);
      c+=vec3(.10,.24,.30)*.53*smoothstep(23.,29.,travel+ax);
      gl_FragColor=vec4(c,1.);
    }`);
  const tube=[], indices=[];
  const sides=96, rows=126, stride=sides+1;
  for(let i=0;i<=rows;i++){
    const d=10*(i/rows)**1.4;
    for(let j=0;j<=sides;j++){
      tube.push(d,j*Math.PI*2/sides);
      const k=i*stride+j;
      if(i<rows && j<sides) indices.push(k,k+1,k+stride,k+stride,k+1,k+stride+1);
    }
  }
  const wallBuffer=buffer(tube);
  const elements=buffer(indices,gl.ELEMENT_ARRAY_BUFFER);

  // Bevelled, capped prisms. Face normals and local coordinates are retained
  // separately to light the exterior and the transmitted light inside.
  const gem=program(`
    attribute vec3 pos,normal;
    uniform vec3 center;
    uniform mat3 spin;
    uniform float size;
    varying vec3 P,N,Q;
    void main(){
      P=center+spin*pos*size;
      Q=pos;
      N=spin*normal;
      gl_Position=project(P);
    }`,`
    varying vec3 P,N,Q;
    uniform mat3 spin;
    void main(){
      vec3 v=normalize(-P), n=normalize(N);
      vec3 reflection=reflect(-v,n);
      vec3 ray=refract(-v,n,.63)*spin;
      // Intersect the refracted ray with the far facets of the hexagonal core.
      float dist=9.;
      vec3 back=vec3(0.);
      for(int i=0;i<8;i++){
        float a=(float(i)+.5)*1.04719755;
        vec3 axis=i<6?vec3(cos(a),sin(a),0.):vec3(0.,0.,i==6?1.:-1.);
        float t=((i<6?.866:1.24)-dot(Q,axis))/max(.0001,dot(ray,axis));
        if(t<dist && t>0.){dist=t;back=axis;}
      }
      vec3 hit=Q+ray*dist;
      float gleam=abs(dot(spin*back,vec3(.3,.82,.49)));
      float caustic=pow(.5+.5*sin(6.*dot(hit,vec3(1.,.3,.61))+2.*gleam),4.);
      float rim=pow(1.-max(dot(n,v),0.),3.);
      float flare=pow(max(0.,dot(reflection,normalize(vec3(-.5,.78,-.17)))),8.);
      float spec=pow(1.-abs(reflection.y*.88+reflection.x*.22+.04),16.);
      float key=clamp(.46+.54*dot(n,vec3(-.57,.7,-.42)),0.,1.);
      vec3 color=mix(vec3(.72,.217,.014),vec3(1.,.72,.095),.78*gleam+.22*key);
      color+=vec3(.28,.21,.055)*(key+.61*caustic);
      color+=vec3(.45,.64,.92)*(rim+.7*spec+1.4*flare+.5*pow(gleam,6.));
      color+=vec3(.31,.39,.51)*smoothstep(.64,1.05,hit.y+.31*hit.z);
      gl_FragColor=vec4(color,1.);
    }`);
  const unit=v=>{const n=Math.hypot(...v); return v.map(x=>x/n)};
  const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const delta=(a,b)=>a.map((v,i)=>v-b[i]);
  const shape=[];
  function triangle(a,b,c){
    const n=unit(cross(delta(b,a),delta(c,a)));
    for (const v of [a,b,c]) shape.push(...v,...n);
  }
  const profile=[[-1.29,.28],[-1.22,.46],[-.85,.954],[-.76,1],[.76,1],[.85,.954],[1.22,.46],[1.29,.28]];
  for(let i=0;i<6;i++){
    const corner=(k,j)=>{
      const [z,r]=profile[k], a=j*Math.PI/3;
      return [r*Math.cos(a),r*Math.sin(a),z];
    };
    for(let k=0;k<profile.length-1;k++){
      const a=corner(k,i), b=corner(k,i+1), c=corner(k+1,i+1), d=corner(k+1,i);
      triangle(a,b,c); triangle(a,c,d);
    }
    triangle([0,0,-1.29],corner(0,i+1),corner(0,i));
    triangle([0,0,1.29],corner(7,i),corner(7,i+1));
  }
  const stone=buffer(shape);
  const normal=gl.getAttribLocation(gem.handle,'normal');

  const mote=program(`
    attribute vec4 pos;
    uniform float size;
    varying float strength;
    void main(){
      float d=mod(pos.z-travel,7.);
      vec3 P=place(d,pos.xy);
      gl_Position=project(P);
      float defocus=1.-smoothstep(.08,.93,d);
      gl_PointSize=clamp(size*pos.w*(1.+defocus*3.5)/max(.19,P.z),1.,60.);
      strength=(.19+.44*pos.w)*(1.-smoothstep(2.8,6.,d))*smoothstep(.08,.48,d)*(1.-.92*defocus);
    }`,`
    varying float strength;
    void main(){
      vec2 p=gl_PointCoord*2.-1.;
      float v=max(0.,1.-dot(p,p));
      gl_FragColor=vec4(vec3(.64,.9,1.)*v*v*strength,1.);
    }`);
  const dust=[];
  for(let i=0;i<960;i++){
    const a=random()*Math.PI*2,r=.93*Math.sqrt(random());
    dust.push(r*Math.cos(a),r*Math.sin(a),random()*7,.15+random()**3);
  }
  const dustBuffer=buffer(dust);
  // Place the glow behind the crisp facets. A quad avoids point-size limits.
  const bloom=program(`
    attribute vec2 pos;
    uniform float size;
    uniform vec3 center;
    varying vec2 q;
    void main(){
      q=pos;
      gl_Position=project(center+vec3(pos*size,.06));
    }`,`
    varying vec2 q;
    uniform float brightness;
    void main(){
      float d=dot(q,q);
      float light=max(0.,1.-d);
      gl_FragColor=vec4(vec3(1.,.53,.075)*brightness*light*light/(1.+8.*d),1.);
    }`);
  const quad=buffer([-1,-1,1,-1,-1,1,1,1]);
  // Local transverse coordinates, lead distance, radius and drift phase.
  const group=[
    [-.34,.26,.31,.102,1], [.33,-.18,.19,.131,2], [.14,.38,.48,.078,3],
    [0,0,0,.18,4], [-.37,-.32,.04,.072,5], [.48,.17,.01,.052,6],
    [-.18,-.43,.52,.095,7], [-.22,.40,-.32,.055,8], [.16,-.34,-.39,.05,9],
  ];
  const {sin,cos}=Math;
  const rotate=(m,p)=>[0,1,2].map(i=>m[i]*p[0]+m[i+3]*p[1]+m[i+6]*p[2]);
  const use=(program,b,dim,stride=0)=>{
    gl.useProgram(program.handle);
    gl.bindBuffer(gl.ARRAY_BUFFER,b);
    gl.vertexAttribPointer(0,dim,gl.FLOAT,false,stride,0);
  };
  gl.enableVertexAttribArray(0);
  gl.clearColor(.31,.78,.98,1);
  gl.enable(gl.DEPTH_TEST);
  gl.blendFunc(gl.ONE,gl.ONE);
  return function render(layout,t,approach) {
    const {w,h,l,t:top,fw,fh,dpr} = layout;
    const density=Math.min(dpr,Math.sqrt(1700000/(w*h)));
    const width=Math.round(w*density), height=Math.round(h*density);
    if (canvas.width!==width || canvas.height!==height) {
      canvas.width=width;
      canvas.height=height;
      gl.viewport(0,0,width,height);
    }
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    const travel=t*26;
    const roll=-.91+.86*sin(t*5.3-.66)+t*1.95;
    const eye=[.16*sin(7*t+.3),.12*cos(9*t),0];
    const distance=1.79+.29*sin(10*t+.8)+.86*(1-approach);
    function place(d,x,y) {
      const r=6.65-x,a=d/6.65;
      return delta([6.65-r*cos(a),y,r*sin(a)],eye);
    }
    const forward=unit(place(distance,.048*cos(t*12),.047*sin(t*9)));
    const right=unit(cross([sin(roll),cos(roll),0],forward));
    const up=cross(forward,right);
    const camera=[0,1,2].flatMap(i=>[right[i],up[i],forward[i]]);
    const focal=Math.min(fw,fh)*(.87+.075*cos(t*9));
    const lens=[2*focal/w,2*focal/h,(2*l+fw)/w-1,1-(2*top+fh)/h];
    for(const p of programs){
      gl.useProgram(p.handle);
      gl.uniform4fv(p.lens,lens);
      gl.uniformMatrix3fv(p.camera,false,camera);
      gl.uniform3fv(p.eye,eye);
      gl.uniform1f(p.travel,travel);
    }
    const points=group.map(([x,y,z,r,k])=>{
      const a=.24*sin(t*6.8)+.29*t;
      const dx=x*cos(a)-y*sin(a)+.047*sin(k+11*t);
      const dy=x*sin(a)+y*cos(a)+.052*cos(k*2+9*t)-.085*sin(t*Math.PI);
      return {p:rotate(camera,place(distance+z+.105*sin(k+8*t),dx,dy)),r,k};
    });
    use(wall,wallBuffer,2);
    gl.uniform3fv(wall.center,points[3].p);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,elements);
    gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0);

    gl.enable(gl.BLEND);
    gl.depthMask(false);
    use(bloom,quad,2);
    for(const {p,r} of points){
      gl.uniform3fv(bloom.center,p);
      gl.uniform1f(bloom.size,r*4);
      gl.uniform1f(bloom.brightness,.48);
      gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
    }
    gl.depthMask(true);
    gl.disable(gl.BLEND);
    use(gem,stone,3,24);
    gl.enableVertexAttribArray(normal);
    gl.vertexAttribPointer(normal,3,gl.FLOAT,false,24,12);
    for (const {p,r,k} of points) {
      const a=k*2.1+t*(4+k*.41), b=k+t*5, c=k*.4+roll+t*3;
      const x=[cos(a)*cos(c),cos(a)*sin(c),-sin(a)];
      const y=[sin(b)*sin(a)*cos(c)-cos(b)*sin(c),sin(b)*sin(a)*sin(c)+cos(b)*cos(c),sin(b)*cos(a)];
      gl.uniformMatrix3fv(gem.spin,false,[...x,...y,...cross(x,y)]);
      gl.uniform3fv(gem.center,p);
      gl.uniform1f(gem.size,r);
      gl.drawArrays(gl.TRIANGLES,0,shape.length/6);
    }
    gl.disableVertexAttribArray(normal);
    gl.enable(gl.BLEND);
    gl.depthMask(false);
    use(mote,dustBuffer,4);
    gl.uniform1f(mote.size,focal*density*.009);
    gl.drawArrays(gl.POINTS,0,dust.length/4);
    gl.depthMask(true);
    gl.disable(gl.BLEND);
    // Project each stone back onto the overview so the two views can
    // hand off the very same grains as the camera crosses the canal wall.
    if (approach < 1) return points.map(({p,r})=>
      [p[0]*focal/p[2], -p[1]*focal/p[2], r*focal/p[2]]);
  };
}
