// Each layer is a camera-facing bounding rectangle. Intersect the cylinder
// analytically in the fragment shader, shading only the visible wall and lid.
const vertex = `
attribute vec2 corner;
uniform vec4 pose;
uniform vec2 viewport;
varying vec2 plane;
void main() {
  plane = corner;
  float c = cos(pose.w), s = sin(pose.w);
  vec2 px = pose.xy + mat2(c,s,-s,c) * (corner * pose.z);
  gl_Position = vec4(px / viewport * vec2(2.,-2.) + vec2(-1.,1.), 0., 1.);
}`

const fragment = `
precision highp float;
uniform sampler2D stone;
uniform vec4 material; // index, sandstone, opacity, v0
uniform vec4 camera;   // sin pitch, cos pitch, azimuth, exposure
uniform vec2 rows;     // count and height per year
uniform vec4 pose;
varying vec2 plane;
float gray(vec2 p) {
  return texture2D(stone, (p + 0.5) / 1024.0).r;
}
void main() {
  float x = plane.x, i = material.x, s = material.y, v0 = material.w;
  float u = 1024.0 * (0.5 + (asin(clamp(x,-1.,1.)) + camera.z) / 6.28318531);
  float chip = gray(vec2(u,v0+18.));
  float z2 = .984 + chip*.03 - x*x;
  if(z2 <= 0.) discard;
  float z = sqrt(z2), lip = camera.x * z;
  float thickness = camera.y * .195;
  float y = plane.y - (lip - thickness*.5 + (chip-.5)*.05);
  if(y < -2.*lip || y > thickness) discard;

  float light, spec;
  vec2 tex;
  if (y >= 0.) {
    float t = y / thickness;
    float key = max(0., -.76*x + z*.65);
    float rim = pow(1.-min(z,1.), 3.);
    float diffuse = .245 + key*.84 + rim*.82;
    light = diffuse * (.72 + .32*t + .28*camera.w - max(0.,1.-t*11.)*.36);
    spec = 48.*pow(key,22.) + rim*98. + max(0.,1.-(thickness-y)*pose.z)*28.*key;
    tex = vec2(u,v0 + t*rows.y);
  } else {
    float back = z + y / camera.x;
    float c = cos(camera.z), a = sin(camera.z);
    tex = 512. + 184.*(mat2(c,-a,a,c)*vec2(x,back)) + i*vec2(151.,61.);
    float edge = max(0.,1.-(z-abs(back))*35.);
    float ambient = i == rows.x-1. ? 1. : .14 + camera.w*.52;
    light = ambient * (.95 - .39*x - .18*back) + edge*.2;
    spec = (edge*70. + 27. - x*24.)*ambient;
  }
  float grain = gray(tex);
  float relief = gray(tex - vec2(1.)) - grain;
  float base = 36. + 172.*s;
  float value = (base + (grain*255.-127.)*(.34+base*.003))*light;
  float shine = spec*max(0.,.8+relief*5.) + max(0.,grain*255.-205.)*1.75*light;
  float hue = x*x*x*.15;
  float tint = sin(s*3.14159265);
  vec3 rgb = value*vec3(1.,.81-.1*tint,.67-.21*tint) + shine*vec3(1.,.93-hue,.8-2.*hue);
  gl_FragColor = vec4(rgb/255.,material.z);
}`

type Pose = {
  x: number
  y: number
  radius: number
  angle: number
  price: number
}

export function gpuRock(overlay: HTMLCanvasElement, count: number, lost: () => void) {
  const canvas = document.createElement('canvas')
  const gl = canvas.getContext('webgl', {
    alpha: true,
    depth: false,
    stencil: false,
    antialias: false,
    powerPreference: 'low-power',
  })
  if (!gl) return
  const program = gl.createProgram()!
  for (const [type, code] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(type)!
    gl.shaderSource(shader, code)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
    gl.deleteShader(shader)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program)
    return
  }
  gl.useProgram(program)
  const buffer = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -0.48, 1, -0.48, -1, 0.48, 1, 0.48]),
    gl.STATIC_DRAW,
  )
  const corner = gl.getAttribLocation(program, 'corner')
  gl.enableVertexAttribArray(corner)
  gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0)
  const tex = gl.createTexture()
  gl.bindTexture(gl.TEXTURE_2D, tex)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
  gl.texImage2D(
    gl.TEXTURE_2D,
    0,
    gl.LUMINANCE,
    1,
    1,
    0,
    gl.LUMINANCE,
    gl.UNSIGNED_BYTE,
    new Uint8Array([127]),
  )
  const location = (name: string) => gl.getUniformLocation(program, name)
  const viewport = location('viewport'),
    camera = location('camera'),
    pose = location('pose'),
    material = location('material')
  gl.uniform2f(location('rows'), count, 1024 / count)
  gl.enable(gl.BLEND)
  gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
  canvas.setAttribute('aria-hidden', 'true')
  canvas.setAttribute('data-surface', 'rock')
  canvas.addEventListener('webglcontextlost', lost)
  overlay.before(canvas)

  return {
    setMap(gray: Uint8Array) {
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.LUMINANCE,
        1024,
        1024,
        0,
        gl.LUMINANCE,
        gl.UNSIGNED_BYTE,
        gray,
      )
    },
    begin(w: number, h: number, dpr: number, pitch: number, focus: number) {
      const scale = Math.min(2, Math.max(1.5, dpr), Math.sqrt(4400000 / (w * h)))
      if (canvas.width !== Math.round(w * scale) || canvas.height !== Math.round(h * scale)) {
        canvas.width = Math.round(w * scale)
        canvas.height = Math.round(h * scale)
        gl.viewport(0, 0, canvas.width, canvas.height)
      }
      gl.clear(gl.COLOR_BUFFER_BIT)
      gl.uniform2f(viewport, w, h)
      gl.uniform4f(camera, Math.sin(pitch), Math.cos(pitch), focus * 1.32, focus * 0.45)
    },
    layer(i: number, d: Pose, opacity: number) {
      gl.uniform4f(pose, d.x, d.y, d.radius, d.angle)
      gl.uniform4f(
        material,
        i,
        Math.min(1, Math.max(0, (114 - d.price) / 73)),
        opacity,
        ((count - 1 - i) * 1024) / count,
      )
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
    },
    dispose() {
      canvas.removeEventListener('webglcontextlost', lost)
      gl.deleteBuffer(buffer)
      gl.deleteTexture(tex)
      gl.deleteProgram(program)
      canvas.remove()
    },
  }
}
