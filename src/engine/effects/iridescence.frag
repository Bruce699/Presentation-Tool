#version 300 es
precision highp float;

in vec2 uv;
out vec4 pixel;

uniform vec2 size;
uniform float padding;
uniform float lightOffset;
uniform vec4 radii; // top left, top right, bottom right, bottom left
uniform float time;
uniform float shimmerShift;
uniform float intensity;
uniform float halo;
uniform vec3 pigment[4];
uniform float gradientMix;
uniform bool vertical;
in vec3 surfaceNormal;
in float elevation;
in float underFold;
in float viewDepth;
uniform vec3 cameraFocus; // focal depth, inverse range, maximum sigma in output pixels
uniform bool glassBody;
uniform bool inkPass;
uniform vec3 startFill[2];
in float reveal;
in float rounding;
flat in float halfWidth;
uniform bool waveReveal;

// Mirror each horizontal pass at its endpoints so adjacent bands join smoothly.
vec3 gradientAt(float x) {
  if (!vertical) x = 1. - abs(mod(x, 2.) - 1.);
  vec3 c = mix(pigment[0], pigment[1], smoothstep(.09, .36, x));
  c = mix(c, pigment[2], smoothstep(.38, .62, x));
  return mix(c, pigment[3], smoothstep(.64, .91, x));
}

float bell(float x) { return exp2(-x * x); }

// Analytically convolve the thin, Gaussian-shaped highlights, preserving energy
// as they spread. For exp2(-x²), the width squared is 2 ln(2) times the variance.
float softBell(float x, float width, float sigma) {
  if (sigma == 0.) return bell(x / width);
  float spread = sqrt(width * width + 1.38629436 * sigma * sigma);
  return bell(x / spread) * width / spread;
}

// Signed distance in CSS pixels. Keep the lens thickness independent of the
// long axis, including while a compact control stretches into a search field.
float distanceToEdge(vec2 p) {
  vec2 pair = p.y < 0. ? radii.xy : radii.wz;
  float r = p.x < 0. ? pair.x : pair.y;
  if (waveReveal) r = mix(r, .5 * size.y, rounding);
  vec2 q = abs(p) - vec2(halfWidth, .5 * size.y) + r;
  return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r;
}

// The outside light changes much more slowly than the reflected band.
vec3 atmosphere(float phase) {
  vec3 cool = mix(pigment[2], pigment[0], .28);
  vec3 warm = mix(pigment[3], pigment[1], .13);
  vec3 sky = mix(cool, warm, smoothstep(.13, .44, phase));
  sky = mix(sky, mix(pigment[1], pigment[3], .27), smoothstep(.55, .82, phase));
  return mix(sky, cool, smoothstep(.82, 1., phase));
}

// Smooth, brief blooms on top of the continual drift. Width is the time
// from the peak to half brightness, in seconds.
float bloom(float t, float center, float width) {
  return bell((mod(t - center + 3., 6.) - 3.) / width);
}

void main() {
  vec2 p = (uv - .5) * (size + 2. * padding);
  vec2 st = p / vec2(2. * halfWidth, size.y) + .5;
  float depth = -distanceToEdge(p);
  float pixelWidth = length(vec2(dFdx(depth), dFdy(depth)));
  float aa = max(.001, pixelWidth * .78);
  // Tilt's eased depth falloff, converted from output pixels to signed-distance
  // units along the edge normal. A smoothstep edge of half-width a has variance a²/5.
  float defocus = abs(viewDepth - cameraFocus.x) * cameraFocus.y;
  float sigma = cameraFocus.z * pixelWidth * min(1., defocus * smoothstep(0., .15, defocus));
  if (sigma > 0.) aa = sqrt(aa * aa + 5. * sigma * sigma);
  float coverage = smoothstep(-aa, aa, depth);
  // CSS "to bottom right" reaches its midpoint at both opposite corners.
  vec3 fill = mix(startFill[0], startFill[1], clamp((.5 * (st.x + st.y) - .55) / .45, 0., 1.));
  if (reveal <= 0.) {
    pixel = vec4(fill, coverage);
    return;
  }
  float lens = clamp(min(size.x, size.y), 20., 128.);
  float t = time;
  // Leave the original pill intact. On longer bars ease into wider spacing
  // and let two slower waves vary the local rhythm without a visible seam.
  float wide = smoothstep(3.27, 7., size.x / size.y);
  float span = mix(3.27, 5.15, wide);
  float u = (p.x + lightOffset) / size.y / span;
  // Shift the reflections without moving the bar outline or its contents.
  u += shimmerShift * (1. + .16 * sin(1.9*u + .74*t));
  float swell = sin(1.73*u + .68*t + .6);
  float ripple = cos(3.19*u - .93*t + 1.7);
  float across = u + wide * (.105*swell + .041*ripple);
  float paletteX = size.x < span * size.y ? st.x : across + .5;
  float strength = 1. + wide * (.19*ripple - .14*swell);
  float grain = fract(52.982 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) - .5;

  vec4 outside = vec4(0.);
  if (coverage < 1.) {
    // A broad, drifting pool of light beyond the outline. Attenuate to zero
    // within the padded quad, even against a dark or transparent background.
    float wave = sin(4.1 * (across + .5) + t) + .65 * cos(st.y * 3.3 - t * 1.24);
    float falloff = clamp(-depth / padding, 0., 1.);
    float light = bell(falloff * (2.48 + .18 * wave)) * (1. - smoothstep(.74, 1., falloff));
    vec3 color = atmosphere(fract(t / 6. + .05 * wave - .055 * (across + .5)));
    if (gradientMix > 0.) {
      color = mix(color, gradientAt((vertical ? st.y : paletteX) + .04 * wave), gradientMix);
    }
    float a = clamp((.136 + .016 * wave) * halo * light * strength, 0., 1.);
    outside = vec4(color, reveal * clamp(a + grain / 255., 0., 1.));
    if (coverage == 0.) {
      pixel = outside;
      return;
    }
  }

  // A travelling, bent reflection. Its thin focus line breaks into broader
  // patches at different points on the glass. Keep the centre mostly clear.
  float d = depth / lens;
  vec2 v = st - .5;
  float x = across;
  float y = v.y * clamp(size.y / size.x * 3.25, 1., 1.65);
  float drift = sin(5.4*x + 2.65*t + 1.75*y) + .48 * cos(8.*y - 1.91*t + x);
  float sweep = sin(7.7*x - 3.26*t + 2.7*y + .62*drift);
  float upper = 1. - smoothstep(-.5, .32, y);
  float fold = .071 + .026 * drift + .018 * sweep;
  float line = softBell(d - fold, (.032 + .012 * sweep) * (1. + wide * (.42 + .12 * swell)), sigma / lens);
  float spill = bell((d - fold - .065) / (.124 + .052 * drift));
  float arc = smoothstep(-.64 - .36 * wide, .95 + .32 * wide, sweep + .18 * drift);
  float peak = bloom(t, .53, .062) + .96*bloom(t, 3.17, .067) + bloom(t, 5.07, .055);
  float soft = .45*bloom(t, 1.9, .125) + .34*bloom(t, 2.43, .104) +
               .44*bloom(t, 3.87, .14);
  float flash = peak + soft;
  float current = .5 + .5 * cos(3.7*x + 2.9*y - t*1.68 + .43*drift);
  vec3 spectrum = mix(pigment[0], pigment[1], smoothstep(.2 - .2 * wide, .94 + .06 * wide, current));
  // The distance field has a crease down the centre of a rectangle. Only use
  // it to bend light close to the lip, so no diagonal seams cross the face.
  float bend = 1.7 * smoothstep(.0, .17, d);
  float glint = smoothstep(.48 - .44 * wide, .99, sin(6.4*x + 3.5*y + 2.34*t + bend));
  spectrum = mix(spectrum, pigment[2], .86 * glint * (1. - .7 * peak));

  // A coloured inner caustic, a softer body wash and a fine clear lip.
  float focus = (.21 + .79 * upper + .48 * abs((p.x + lightOffset) / (size.x - 2. * lightOffset))) * (.1 + .9 * arc) * strength;
  float ridge = line * (.225 * focus + .078 * flash) * (1. - .34 * wide);
  float wash = (.012 + .074 * spill + .067 * bell(5.*d)) * mix(focus, .52, .35 * wide);
  float pool = bell(1.3 * sin(2. * x + .42 * sin(4.3*t + wide * 1.2*swell))) * bell(1.56 * (y + .24));
  float flood = flash * (.06 + .29 * pool + .066 * upper);
  vec3 ink = mix(spectrum, mix(pigment[0], pigment[1], .83), min(.86, flood * 3.2));
  if (gradientMix > 0.) {
    float axis = vertical ? st.y : paletteX + .08 * v.y;
    ink = mix(ink, gradientAt(axis + .045 * drift + .035 * sweep), gradientMix);
    wash += (.045 + .115 * bell(6. * d) * strength) * gradientMix;
  }
  float lip = max(1.2, lens * .021);
  float spread = sigma > 0. ? sqrt(lip * lip + 5. * sigma * sigma) : lip;
  float edge = (1. - smoothstep(0., spread, depth)) * (lip / spread);
  float a = clamp((ridge + wash + flood + .025 * pool) * intensity, 0., .85);
  float gloss = (.68 * edge + .25 * softBell(d - .025, .023, sigma / lens)) * (1. - .68 * arc);
  gloss *= min(1., intensity);
  float alpha = mix(a, 1., gloss);
  vec3 color = mix(ink * a, vec3(1.), gloss) / max(alpha, .00001);
  if (elevation > 0.) {
    // Reflect a broad studio light and refract the sky through the lifted face.
    vec3 n = normalize(surfaceNormal);
    vec3 eye = vec3(0., 0., 1.);
    vec3 reflected = reflect(-eye, n);
    vec3 transmitted = refract(-eye, n, 1. / 1.46);
    float grazing = 1. - n.z;
    float spec = pow(max(0., dot(reflected, normalize(vec3(-.42,-.68,.62)))), 12.);
    float band = bell((reflected.y + .54) * 4.2);
    vec3 tint = mix(pigment[2], pigment[1], smoothstep(-.35,.35,transmitted.x));
    float light = clamp(.68*spec + .47*band + .32*grazing, 0., 1.);
    vec3 glass = mix(mix(vec3(.95,.97,1.), tint, .26 + .42*grazing - .23*transmitted.y),
                     vec3(1.), light);
    float weight = clamp(.52*elevation + .58*grazing + .38*light, 0., .95)
                 * smoothstep(0., .065, elevation);
    alpha = mix(alpha, 1., weight);
    color = mix(color, glass, weight / max(alpha, .00001));
  }
  // Use the moving spectrum at full density for thin lettering.
  if (inkPass) {
    // Bend and soften the highlights so the glass reads as drifting light.
    float phase = 2.85 * p.x / size.y + 1.12 * y - 5.1 * t + .36 * drift;
    phase += .36 * sin(.43 * phase + .86 * t + y);
    float ribbon = .5 + .5 * sin(phase);
    vec3 deep = pow(pigment[0], vec3(1.65, 2.25, 1.05));
    vec3 sky = mix(deep, pigment[1], ribbon);
    vec3 tint = mix(sky, mix(ink, pigment[3], .15 * arc), .17);
    float sheen = smoothstep(.38, 1., sin(phase + .65 + .65 * y));
    // Ease into clear glass over a broad shoulder without a hard white band.
    float crest = ribbon * ribbon * ribbon;
    vec3 lit = mix(tint, vec3(1.), .09 * ribbon * glint + .14 * sheen);
    pixel = vec4(mix(lit, vec3(.97, .995, 1.), .82 * crest),
                 mix(.82 - .22 * ribbon + .04 * sheen, .32, crest));
    return;
  }
  // Paint the backing on the mesh so the lower edge can reveal the page.
  if (glassBody) {
    vec3 base = mix(vec3(.937,.947,.984), vec3(.979,.986,.998), st.y);
    base -= .032 * smoothstep(.85, 1., st.y);
    color = mix(base, color, alpha);
    // A rolled lower lip reveals a thin band of the shaded underside.
    if (underFold > 0.) {
      float thickness = .46 * size.y * underFold;
      float vFold = depth / max(thickness, .001);
      float reveal = smoothstep(.0, .13, underFold);
      vec3 underside = mix(pigment[3], vec3(.76, .85, .98), .68);
      underside *= .76 + .21 * smoothstep(.0, .92, vFold);
      color = mix(color, underside, reveal * .76 * (1. - smoothstep(.63, 1.1, vFold)));
      color = mix(color, vec3(1.), reveal * .88 * bell((vFold - 1.08) * 3.4));
    }
    color = mix(fill, color, reveal);
    alpha = 1.;
  }
  // Preserve the halo under partially covered edge pixels.
  float inner = coverage * clamp(alpha + grain / 255., 0., 1.);
  float outer = (1. - coverage) * outside.a;
  pixel = vec4((color * inner + outside.rgb * outer) / max(inner + outer, .00001), inner + outer);
}
