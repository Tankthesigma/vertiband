// Lightweight exterior illustration. The engineering meshes never leave the app.
function createStudio(canvas) {
  const gl = canvas.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: false });
  if (!gl) return null;

  const vertex = `
    attribute vec3 position, normal;
    attribute float material;
    uniform mat3 turn;
    uniform vec2 scale, offset;
    varying vec3 N, P;
    varying float part;
    void main() {
      vec3 pt=turn*(position+vec3(0.,5.,78.));
      float lens=1.-pt.z/690.;
      gl_Position=vec4(pt.xy*scale+offset*lens,-pt.z/240.,lens);
      P=position;
      N=turn*normal;
      part=material;
    }`;
  const fragment = `
    precision highp float;
    varying vec3 N, P;
    varying float part;
    uniform float beam;
    float sat(float n){return clamp(n,0.,1.);}
    float grain(vec3 p){
      p=fract(p*vec3(.1031,.11369,.13787));
      p+=dot(p,p.yzx+19.19);
      return fract((p.x+p.y)*p.z)-.5;
    }
    float strip(vec3 r,vec3 d,vec3 up,float w,float h){
      vec3 a=normalize(d),b=normalize(cross(up,a)),c=cross(a,b);
      vec2 t=vec2(dot(r,b),dot(r,c))/max(.001,dot(r,a));
      return exp(-t.x*t.x/w/w-t.y*t.y/h/h);
    }
    float lobe(vec3 n,vec3 d,float p){return pow(sat(dot(n,normalize(d))),p);}
    void main(){
      vec3 n=normalize(N);
      if(n.z<0.) n=-n;
      float grainValue=grain(P*3.23);
      vec3 ice=vec3(.76,.86,1.);
      vec3 azure=vec3(.15,.44,1.);
      vec3 key=normalize(vec3(-.82+beam*.28,.98,.49));
      float glint=sat(dot(n,key));
      float edge=pow(1.-n.z,2.2);
      vec3 rgb;
      if(part<.5){
        float u=atan(P.z+89.,P.x)*84.;
        float y=P.y+10.7*smoothstep(10.,146.,-P.z);
        float knit=cos(11.1*y)*.5+.5;
        float fibers=sin(y*11.1+sin(u*6.2)*2.)*cos(u*6.2);
        float hem=smoothstep(11.,11.8,abs(y));
        float pattern=.88+.18*fibers+.28*grainValue+.14*knit+.085*cos(y*3.2)-.21*hem;
        float occlusion=.34+.66*smoothstep(-11.,40.,-P.z);
        float side=lobe(n,vec3(-.94,.12,-.42),2.);
        rgb=(ice*(.095+.14*glint+.34*edge+.16*side+.36*lobe(n,vec3(-.52,.82,-.58),3.))
            +.36*ice*lobe(n,vec3(.56,.54,-.95),4.)+.38*azure*lobe(n,vec3(.89,-.28,-.85),3.))*pattern;
        rgb+=ice*(.72+.2*grainValue)*smoothstep(11.96,12.52,abs(y))*(.25+sat(n.y));
        rgb*=occlusion;
      }else{
        vec3 r=reflect(vec3(0.,0.,-1.),n), vertical=vec3(.24,1.,.04);
        float shading=.34+.66*smoothstep(-43.,46.,P.y-P.x*.73);
        float exposure=.102+.25*glint+.21*lobe(n,vec3(-.4,.8,-.58),2.)+.16*lobe(n,vec3(.56,.54,-.95),2.);
        vec3 spec=ice*(.65*strip(r,vec3(-.55,.8,-.6),vertical,.19,.94)
          +.67*strip(r,vec3(.32,1.,-.12),vec3(1.,0.,0.),.16,1.3)
          +.58*strip(r,vec3(-.88,.14,-.86),vertical,.17,1.04)
          +.22*strip(r,vec3(-.48,.35,.85),vertical,.45,1.2)*shading
          +.56*strip(r,vec3(1.,.55,-.9),vertical,.28,1.5))
          +azure*.94*strip(r,vec3(.94,-.15,-.37),vertical,.2,1.4)
          +azure*.45*strip(r,vec3(-.16,-.72,-.52),vec3(1.,0.,0.),.19,1.5);
        rgb=vec3(.92,.95,1.)*exposure*shading+spec+ice*edge*.27+grainValue*.045;
        if(part>1.5 && part<2.5){
          // Broad traveling softbox, small light guides and recessed top opening.
          float line=P.x*.012-P.y*.016+.5+beam;
          rgb+=ice*(.025+.24*exp(-line*line*5.));
          rgb+=ice*.14*smoothstep(20.,24.,P.y);
          if(P.z>22.5){
            vec2 q=vec2(abs(P.x)-5.15,P.y-17.);
            float d=length(q);
            rgb=mix(rgb,vec3(.025)+ice*(.08+.48*sat(-q.y+.1)),1.-smoothstep(.73,1.,d));
          }
          if(P.y>22.95 && abs(P.x)<6. && P.z>13.9 && P.z<21.){
            float slot=length(max(vec2(abs(P.x)-2.8,abs(P.z-17.6)) - vec2(0.,.1),0.));
            rgb=vec3(.012)+ice*(.065+.6*smoothstep(1.2,1.55,slot)*(1.-smoothstep(1.55,1.9,slot)));
          }
        }
        if(part>2.5)rgb*=.37;
        rgb*=.58+.42*smoothstep(-7.,11.,P.z);
      }
      gl_FragColor=vec4(rgb,1.);
    }`;
  const program = gl.createProgram();
  for (const [kind, src] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ]) {
    const shader = gl.createShader(kind);
    gl.shaderSource(shader, src);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return null;
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  const points = [],
    indices = [],
    outline = [];
  // Connect neighboring profile rings. The bevels carry the studio highlights.
  function loft(rings, mat, cap = false) {
    const count = rings[0].length,
      base = points.length / 7;
    rings.forEach((ring, i) =>
      ring.forEach((v, j) => {
        const a = base + i * count + j,
          b = base + i * count + ((j + 1) % count);
        points.push(...v, mat);
        if (i) indices.push(a, b, b - count, b - count, a - count, a);
        if (cap && j > 0 && j < count - 1 && (i === 0 || i === rings.length - 1))
          indices.push(a - j, a, b);
        if (!mat || mat === 2) outline.push(v);
      }),
    );
  }
  function casework(cx, cy, cz, w, h, depth, r, b, mat) {
    const rings = [];
    for (const side of [-1, 1]) {
      for (let i = 0; i <= 5; i++) {
        const angle = ((side < 0 ? 5 - i : i) * Math.PI) / 10;
        const c = Math.cos(angle),
          s = Math.sin(angle) * side;
        const ring = [];
        for (let corner = 0; corner < 4; corner++)
          for (let j = 0; j <= 9; j++) {
            const a = ((corner + j / 9) * Math.PI) / 2,
              x = Math.cos(a),
              y = Math.sin(a);
            ring.push([
              cx + (corner === 1 || corner === 2 ? -1 : 1) * (w / 2 - r) + x * (r - b + c * b),
              cy + (corner > 1 ? -1 : 1) * (h / 2 - r) + y * (r - b + c * b),
              cz + side * (depth / 2 - b) + s * b,
              c * x,
              c * y,
              s,
            ]);
          }
        rings.push(ring);
      }
    }
    loft(rings, mat, true);
  }
  casework(0, 0, 7.4, 75.5, 46.2, 13.4, 5.3, 1.6, 1);
  casework(0, 0, 18.4, 75.6, 46.4, 8.8, 5.3, 1.2, 2);
  casework(0, 0, -1, 80, 34, 7, 3.1, 1.2, 1);
  casework(0, 0, -7, 63, 29, 9, 4, 2.6, 3);
  for (const side of [-1, 1]) {
    casework(39.2 * side, 0, 9, 3, 34, 19, 1, 0.7, 1);
    for (let i = 0; i < 7; i++) casework(40.7 * side, 0, 1.8 + i * 2.5, 1.5, 33, 1.5, 0.6, 0.37, 1);
    casework(39.1 * side, 0, -4, 5, 34, 7, 1, 0.7, 1);
  }
  casework(-41.4, 0, 7, 2, 5.6, 5.6, 0.95, 0.65, 1);

  // A continuous rolled textile edge follows a curved loop with two doubled ends.
  function ribbon(side, end, layer) {
    const rings = [];
    for (let i = 0; i <= end; i++) {
      const t = 0.57 + ((Math.PI - 0.57) * i) / 128;
      const c = Math.cos(t),
        s = Math.sin(t),
        z = -89 + 89 * c + 10 * Math.pow(Math.max(c, 0), 4);
      const x = 71 * s,
        y = -10.7 * smooth((10 + z) / -136);
      const angle = Math.atan2(71 * c, 89 * s + 40 * Math.pow(Math.max(c, 0), 3) * s);
      const nx = side * Math.cos(angle),
        nz = Math.sin(angle);
      const ring = [];
      for (const h of [1, -1])
        for (let j = 0; j <= 6; j++) {
          const a = (j / 6 + (h === 1 ? 0 : 1)) * Math.PI;
          const q = Math.cos(a),
            p = Math.sin(a),
            offset = layer + 0.77 * q;
          ring.push([
            x * side + nx * offset,
            y + 11.73 * h + 0.77 * p,
            z + nz * offset,
            nx * q,
            p,
            nz * q,
          ]);
        }
      rings.push(ring);
    }
    loft(rings, 0, true);
  }
  function smooth(v) {
    v = Math.max(0, Math.min(1, v));
    return v * v * (3 - 2 * v);
  }
  for (const side of [-1, 1]) {
    ribbon(side, 128, 0);
    ribbon(side, 19, 1.56);
  }
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(points), gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(indices), gl.STATIC_DRAW);
  for (const [name, size, pos] of [
    ['position', 3, 0],
    ['normal', 3, 3],
    ['material', 1, 6],
  ]) {
    const slot = gl.getAttribLocation(program, name);
    gl.enableVertexAttribArray(slot);
    gl.vertexAttribPointer(slot, size, gl.FLOAT, false, 28, pos * 4);
  }
  gl.enable(gl.DEPTH_TEST);
  const [turn, scale, offset, beam] = ['turn', 'scale', 'offset', 'beam'].map((name) =>
    gl.getUniformLocation(program, name),
  );
  const rad = Math.PI / 180;
  const sample = outline.filter((_, i) => i % 5 === 0);
  return function draw(yaw, pitch, roll, zoom, light, frame) {
    const { width, height, cx, cy, w, h } = frame;
    if (!width || !height) return;
    const dpr = Math.min(2, devicePixelRatio, Math.sqrt(2700000 / (width * height)));
    const cw = Math.round(width * dpr),
      ch = Math.round(height * dpr);
    if (canvas.width !== cw || canvas.height !== ch) {
      canvas.width = cw;
      canvas.height = ch;
      gl.viewport(0, 0, cw, ch);
    }
    const [x, y, z] = [pitch * rad, yaw * rad, roll * rad];
    const a = Math.cos(x),
      b = Math.sin(x),
      c = Math.cos(y),
      d = Math.sin(y),
      e = Math.cos(z),
      f = Math.sin(z);
    const m = [
      e * c - f * b * d,
      f * c + e * b * d,
      -a * d,
      -f * a,
      e * a,
      b,
      e * d + f * b * c,
      f * d - e * b * c,
      a * c,
    ];
    const project = (i, j, k) => {
      const s = 1 - (m[2] * i + m[5] * j + m[8] * k) / 690;
      return [(m[0] * i + m[3] * j + m[6] * k) / s, (m[1] * i + m[4] * j + m[7] * k) / s];
    };
    let minX = Infinity,
      minY = Infinity,
      maxX = -Infinity,
      maxY = -Infinity;
    for (const v of sample) {
      const [px, py] = project(v[0], v[1] + 5, v[2] + 78);
      minX = Math.min(minX, px);
      minY = Math.min(minY, py);
      maxX = Math.max(maxX, px);
      maxY = Math.max(maxY, py);
    }
    // Smoothly pull focus from the whole silhouette to the enclosure.
    const [px, py] = project(0, 5, 91);
    const focusX = (minX + maxX) * 0.5 * (1 - zoom) + px * zoom,
      focusY = (minY + maxY) * 0.5 * (1 - zoom) + py * zoom;
    const fit = Math.min(w / (maxX - minX), h / (maxY - minY));
    const mag = fit * (1 - zoom) + Math.min(w * 0.008, h * 0.013) * zoom;
    gl.uniform2f(scale, (2 * mag) / width, (2 * mag) / height);
    gl.uniform2f(offset, (2 * (cx - focusX * mag)) / width - 1, 1 - (2 * (cy + focusY * mag)) / height);
    gl.uniformMatrix3fv(turn, false, m);
    gl.uniform1f(beam, light);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.drawElements(gl.TRIANGLES, indices.length, gl.UNSIGNED_SHORT, 0);
  };
}
