#version 300 es
precision highp float;

uniform vec2 size;
uniform float padding;
uniform float waveTime;
uniform float cameraProgress;
uniform bool projected;
uniform mat4 projection;
uniform vec2 viewSize;
uniform vec2 grid;
out vec2 uv;
out vec3 surfaceNormal;
out float elevation;
out float underFold;
out float viewDepth;
out float reveal;
out float rounding;
uniform float glassMix;
uniform float initialWidth;
flat out float halfWidth;
uniform bool waveReveal;

// The relief and the material boundary share the same moving arc.
vec2 crest(float age) {
  // Give the closed ring time to read before it spreads toward the ends.
  float seed = size.y * (.48 + .055 * smoothstep(0., .17, age));
  float launch = max(0., age - .12);
  float progress = launch * smoothstep(0., .14, launch) / 1.23;
  float travel = 1. - pow(max(0., 1. - progress), 1.8);
  float front = mix(seed, .5 * size.x + .18 * size.y, travel);
  float join = max(.18 * size.y - abs(front - .68 * size.y), 0.);
  float radius = min(front, .68 * size.y) - join * join / (.72 * size.y);
  return vec2(front, radius);
}

// Height and XY gradient of one crest. Start as a complete circle, then
// carry the two outward arcs along the bar at a fixed radius. Increasing
// the radius indefinitely would leave almost vertical slices in the pill.
vec3 pulse(vec2 p, float age) {
  if (age <= 0. || age >= 1.35) return vec3(0.);
  float t = age / 1.35;
  vec2 arc = crest(age);
  float front = arc.x, radius = arc.y;
  vec2 q = vec2(abs(p.x) - (front - radius), p.y);
  if (q.x < -.35 * size.y) return vec3(0.);
  float r = length(q);
  float spread = min(.63 * size.y, .071 * size.x);
  float width = mix(.24 * size.y, spread, smoothstep(.48 * size.y, 1.1 * size.y, front));
  float d = (r - radius) / width;
  float profile = max(0., 1. - d*d);
  float amplitude = smoothstep(0., .14, age) * (1. - .24*t) * (1. - smoothstep(.8, 1., t));
  // Feather the tips so the inward side never becomes a second crest.
  float f = clamp(1. + q.x / (.35 * size.y), 0., 1.);
  float fade = f*f*(3. - 2.*f);
  float derivative = 6.*f*(1.-f) / (.35 * size.y);
  vec2 gradient = (-6. * d / width) * fade * q / max(.001, r);
  gradient.x = sign(p.x) * (gradient.x + derivative * profile);
  return amplitude * profile * profile * vec3(profile * fade, gradient);
}

vec3 waves(vec2 p) {
  return pulse(p, waveTime) + .74 * pulse(p, waveTime - .24);
}

// Follow the moving cap, then orbit it. Coordinates use the bar plane's
// units so the first projected frame matches the timeline camera exactly.
vec4 projectBar(vec2 p, float z) {
  vec2 extent = size + 2. * padding;
  if (projected) {
    vec4 clip = projection * vec4((p + vec2(.5 * size.x, 0.)) / size.y, 0., 1.);
    // Interpolate the same pre-divide depth as the controls on this plane.
    viewDepth = clip.z;
    return vec4(vec2(2., -2.) * clip.xy / viewSize, 0., clip.w);
  }
  if (cameraProgress < 0.) return vec4(vec2(2., -2.) * p / extent, -z / size.y, 1.);
  // Keep the view centered until the bar has reached its full width.
  if (cameraProgress == 0.) return vec4(vec2(2., -2.) * p / viewSize, 0., 1.);
  float t = cameraProgress;
  float turn = t * t;
  float angle = turn * 1.57079633;
  float tilt = radians(70.) * turn;
  float zoom = mix(1., .19 * viewSize.x / size.y, turn);
  float x = halfWidth * (1. - t) * (1. - t);
  float y = viewSize.y * (.18 * t * (1. - t) - .39 * turn);
  vec2 q = (p + vec2(halfWidth, 0.)) * zoom;
  q = mat2(cos(angle), sin(angle), -sin(angle), cos(angle)) * q;
  float depth = q.y * sin(tilt) + z * zoom * cos(tilt);
  q.y = q.y * cos(tilt) - z * zoom * sin(tilt);
  float w = 1. - depth / viewSize.y;
  q += vec2(-x, y) * w;
  return vec4(vec2(2., -2.) * q / viewSize, 0., w);
}

void main() {
  viewDepth = 0.;
  reveal = rounding = glassMix;
  halfWidth = .5 * (waveReveal ? mix(initialWidth, size.x, glassMix) : size.x);
  if (waveTime < 0.) {
    vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
    uv = vec2(p.x, 1. - p.y);
    surfaceNormal = vec3(0., 0., 1.);
    elevation = 0.;
    underFold = 0.;
    gl_Position = projectBar((uv - .5) * (size + 2. * padding), 0.);
    return;
  }

  // Each instance draws one row of the continuous sheet, including its halo.
  uv = vec2(gl_VertexID / 2, gl_InstanceID + (gl_VertexID & 1)) / grid;
  vec2 extent = size + 2. * padding;
  vec2 p = (uv - .5) * extent;
  if (waveReveal) {
    // Keep the wake glassy after the crest passes. Project the halo onto
    // the bar so the glow follows the same boundary as the surface.
    vec2 arc = crest(waveTime);
    // Pick up each end at the original cap and ride just behind the crest.
    // Smooth the two joins without easing the tip away from the wave.
    float start = .5 * initialWidth;
    float finish = .5 * size.x;
    float soft = max(.001, min(.13 * size.y, .45 * (finish - start)));
    float lead = arc.x - .05 * size.y;
    float pickup = max(0., soft - abs(lead - start));
    float settle = max(0., soft - abs(lead - finish));
    halfWidth = clamp(lead, start, finish) + (pickup*pickup - settle*settle) / (4. * soft);
    vec2 pos = min(abs(p), vec2(halfWidth, .5 * size.y));
    float dx = max(0., pos.x - (arc.x - arc.y));
    float behind = (arc.y - length(vec2(dx, pos.y))) / size.y;
    reveal = smoothstep(0., .14, waveTime) * smoothstep(-.08, .26, behind);
    // Each rounded cap starts turning as the wave reaches its shoulder.
    float pastTip = (arc.x - .5 * size.x) / size.y;
    rounding = smoothstep(-.5, .06, (arc.x - start) / size.y);
    reveal = mix(reveal, 1., smoothstep(0., .17, pastTip));
  }
  // From slightly below, both rims lift. The nearer lower rim bows inward.
  float halfH = .5 * size.y;
  float rimX = clamp(p.x, -max(0., halfWidth-halfH), max(0., halfWidth-halfH));
  // Average the neighbouring cross sections so each crest pulls the glass
  // on either side along with it, including the rounded ends.
  vec2 edge = vec2(rimX, halfH);
  vec2 stepX = vec2(.32 * size.y, 0.);
  float rim = waves(edge).x;
  float bend = .44 * rim + .28 * (waves(edge - stepX).x + waves(edge + stepX).x);
  float falloff = 1. - smoothstep(halfH, halfH + padding, abs(p.y));
  // The tips ride the bend but retain their thickness.
  float fromEnd = halfWidth - abs(p.x);
  float body = smoothstep(halfH, 1.32 * size.y, fromEnd);
  float lowerLift = size.y * .19 * bend * falloff;
  float lift = lowerLift + size.y * .065 * mix(bend, rim, .35) * body * falloff;
  underFold = lift / size.y * body * smoothstep(.14, .45, p.y / size.y);
  p.y -= mix(lift, lowerLift, smoothstep(-halfH, halfH, p.y));

  // Evaluate the height field in the expanded plane. Both axes now use the
  // same physical radius, even where a crest has pushed the rim outwards.
  vec3 field = waves(p + vec2(0., lowerLift));
  elevation = field.x;
  // Bias the relief toward the upper face and include its tilt in the normal.
  float relief = .35 - .15 * p.y / size.y;
  float z = relief * size.y * elevation;
  vec2 slope = relief * size.y * field.yz;
  slope.y -= .15 * elevation;
  surfaceNormal = normalize(vec3(-slope, 1.));
  // Move the whole cap outward as the wave arrives. Distribute the small
  // change in length over the shoulder so the tip holds its round profile.
  float tip = max(0., halfWidth - halfH);
  float push = .5 * (waves(vec2(tip, halfH)).x + waves(vec2(tip, 0.)).x);
  float shoulder = 1. - smoothstep(halfH, 2.1 * size.y, fromEnd);
  float outer = 1. - smoothstep(0., padding, -fromEnd);
  float room = max(0., .5 * size.x - halfWidth);
  float reach = .12 * size.y * push * smoothstep(0., .24 * size.y, room);
  p.x += sign(p.x) * reach * shoulder * outer;
  gl_Position = projectBar(p, z);
}
