#version 300 es
precision highp float;

in float y;    // top to bottom of the gradient
in vec2 folds;
in vec3 field; // centre, softness and strength of the travelling light
in vec3 blue;
out vec4 pixel;

// A soft S-curve with long tails. Normalize it at both edges of the slide so
// the wave reshapes the middle of the wash without pulsing the top or base.
float fade(float distanceY) {
  return distanceY * inversesqrt(distanceY * distanceY + field.y * field.y);
}

float glow(float distanceX, float width) {
  float u = distanceX / width;
  return exp2(-u * u);
}

void main() {
  float top = fade(-field.x);
  float bottom = fade(1. - field.x);
  float wave = (fade(y - field.x) - top) / (bottom - top);
  float base = mix(y, smoothstep(0., 1., y), .72);
  float wash = mix(base, wave, field.z) * smoothstep(0., .24, y);

  // Two soft openings in the blue, bending in opposite directions.
  float left = folds.x + .09 * y * y;
  float right = folds.y - .10 * y * y;
  float veils = .17 * glow(left - .40, .065) + .27 * glow(right - .64, .05);
  float ridges = .07 * glow(left - .29, .08) + .10 * glow(right - .54, .08);
  wash *= 1. + (ridges - veils) * smoothstep(.15, .85, y);
  vec3 color = mix(vec3(1.), blue, .89 * wash);

  // Stationary dither breaks up visible steps in the large, nearly white areas.
  float grain = fract(52.982 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))));
  pixel = vec4(color + (grain - .5) * (2. / 255.) * smoothstep(0., .08, y), 1.);
}
