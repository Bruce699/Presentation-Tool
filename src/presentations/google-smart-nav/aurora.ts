import fragmentSource from './aurora.frag?raw'

// The broad waves vary only across the slide. Evaluate them at the edges of
// 96 columns and let the GPU interpolate between them, with no vertex buffers.
const columns = 96
const vertexSource = `#version 300 es
uniform float seconds;
out float y;
out vec2 folds;
out vec3 field;
out vec3 blue;

void main() {
  float x = float(gl_VertexID / 2) / ${columns}.0;
  y = float(gl_VertexID & 1);
  gl_Position = vec4(2. * x - 1., 1. - 2. * y, 0., 1.);

  // Fit to the moving half-intensity contour on either side of the phone.
  // Start near the right-hand swell, then let it travel to the left.
  float t = seconds * .5 + 1.45;
  float swell = cos(4.08 * x + .923 * t - 1.86);
  float drift = cos(7.41 * x - .503 * t + 2.44);
  folds = vec2(x + .026 * drift, x - .035 * swell);
  float offset = .121 * swell + .061 * drift;
  float depth = smoothstep(0., .18, offset);
  field.x = .56 + 1.46 * offset - .024 * depth;
  field.y = .185 + .025 * sin(5.2 * x + .61 * t);
  field.z = .49 + .18 * depth;

  // Keep the base nearly even, with a slight shift between the Gemini spark,
  // the lettering blue and the phone's cooler periwinkle.
  vec3 spark = vec3(49, 134, 255) / 255.;
  vec3 ink = vec3(53, 110, 242) / 255.;
  vec3 fold = vec3(96, 117, 202) / 255.;
  blue = mix(mix(spark, ink, .39 + .14 * drift), fold, .10 + .06 * swell);
}`

function createProgram(gl: WebGL2RenderingContext) {
  const program = gl.createProgram()
  if (!program) return null
  const attach = (type: number, source: string) => {
    const shader = gl.createShader(type)
    if (!shader) return
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
    gl.deleteShader(shader)
  }
  attach(gl.VERTEX_SHADER, vertexSource)
  attach(gl.FRAGMENT_SHADER, fragmentSource)
  gl.linkProgram(program)
  return program
}

export function startAurora(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext('webgl2', {
    alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'low-power',
  })
  if (!gl) return

  let frame = 0
  let program: WebGLProgram | null = null
  let elapsed = 0
  const interval = 1000 / 30

  const start = () => {
    const parallel = gl.getExtension('KHR_parallel_shader_compile')
    program = createProgram(gl)
    let last = 0
    let time: WebGLUniformLocation | null = null

    const draw = (now: number) => {
      frame = requestAnimationFrame(draw)
      if (last && now - last < interval - 1) return
      // No catch-up or jump after the tab has been in the background.
      if (last) elapsed += Math.min(now - last, 100) / 1000
      last = now
      gl.uniform1f(time, elapsed)
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 2 * (columns + 1))
    }

    const showWhenReady = (now: number) => {
      if (!program) return
      if (parallel && !gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR)) {
        frame = requestAnimationFrame(showWhenReady)
        return
      }
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        console.warn('Smart Nav shader unavailable', gl.getProgramInfoLog(program))
        gl.deleteProgram(program)
        program = null
        return
      }
      gl.useProgram(program)
      time = gl.getUniformLocation(program, 'seconds')
      draw(now)
      canvas.dataset.ready = ''
    }
    showWhenReady(performance.now())
  }

  const stop = (event?: Event) => {
    event?.preventDefault() // Allow the browser to restore a lost context.
    cancelAnimationFrame(frame)
    delete canvas.dataset.ready
    gl.useProgram(null)
    gl.deleteProgram(program)
    program = null
  }

  canvas.addEventListener('webglcontextlost', stop)
  canvas.addEventListener('webglcontextrestored', start)
  frame = requestAnimationFrame(start)
  return () => {
    canvas.removeEventListener('webglcontextlost', stop)
    canvas.removeEventListener('webglcontextrestored', start)
    stop()
  }
}
