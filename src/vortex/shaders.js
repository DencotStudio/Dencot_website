export const CARD_VERT = /* glsl */ `
varying vec2 vUv;
varying vec3 vN;
varying vec3 vW;

void main() {
  vUv = uv;
  vec4 w = modelMatrix * vec4(position, 1.0);
  vW = w.xyz;
  vN = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * w;
}
`

export const CARD_FRAG = /* glsl */ `
uniform sampler2D uMap;
uniform vec3 uColor;
uniform vec3 uStage;
uniform vec3 uLit;
uniform vec3 uCore;
uniform vec2 uSize;
uniform float uAlpha;
uniform float uFog;
uniform float uHover;
uniform float uGlint;

varying vec2 vUv;
varying vec3 vN;
varying vec3 vW;

float sdRoundBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

void main() {
  vec2 p = (vUv - 0.5) * uSize;
  float d = sdRoundBox(p, uSize * 0.5, 0.085);
  float w = max(fwidth(d) * 1.2, 1e-5);
  float coverage = 1.0 - smoothstep(-w, w, d);
  if (coverage < 0.002) discard;

  vec3 N = normalize(vN);
  if (!gl_FrontFacing) N = -N;
  vec3 V = normalize(cameraPosition - vW);

  vec3 col = gl_FrontFacing ? texture2D(uMap, vUv).rgb : uColor * 0.58;

  float facing = clamp(dot(N, V), 0.0, 1.0);
  col *= 0.84 + 0.16 * facing;

  float edgeGlow = smoothstep(-0.05, 0.0, d);
  float fresnel = pow(1.0 - facing, 3.0);
  float lambert = clamp(dot(N, normalize(uCore - vW)), 0.0, 1.0);
  col += uLit * (edgeGlow * 0.3 + fresnel * 0.22) * (0.35 + lambert);

  if (uGlint > -0.4 && uGlint < 1.6) {
    float g = vUv.x * 0.85 + vUv.y * 0.4 - uGlint;
    col += uLit * 0.2 * exp(-60.0 * g * g);
  }

  col += uHover * 0.035;
  col = mix(col, uStage, uFog);

  gl_FragColor = vec4(col, coverage * uAlpha);
}
`

export const BG_VERT = /* glsl */ `
void main() {
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`

export const BG_FRAG = /* glsl */ `
uniform vec2 uRes;
uniform vec2 uCore;
uniform vec3 uStage;
uniform vec3 uAccent;
uniform float uSpin;
uniform float uDisp;
uniform float uTravel;
uniform float uOpen;
uniform float uLight;
uniform float uSeed;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

void main() {
  vec2 frag = gl_FragCoord.xy;
  vec2 uv = frag / uRes;
  float aspect = uRes.x / uRes.y;

  vec2 p = (frag - uCore) / uRes.y;
  float r = length(p);
  float a = atan(p.y, p.x);

  float vignette = smoothstep(1.3, 0.15, length((uv - 0.5) * vec2(aspect, 1.0)));

  float S = uSpin * 2.0 + uDisp * 0.15;
  float rays = pow((0.5 + 0.5 * sin(9.0 * a + 2.0 * S)) * (0.5 + 0.5 * sin(23.0 * a - 3.0 * S + 1.7)), 3.0)
    * exp(-2.4 * r) * smoothstep(0.0, 0.14, r);

  float rings = pow(1.0 - abs(fract(log(r + 0.001) * 2.4 - uTravel) - 0.5) * 2.0, 22.0)
    * smoothstep(0.06, 0.35, r) * exp(-1.1 * r);

  float halo = exp(-5.2 * r);
  float core = exp(-260.0 * r * r);
  vec3 tint = mix(vec3(1.0, 0.96, 0.95), uAccent, 0.5);

  vec3 dark = uStage * mix(0.5, 1.0, vignette)
    + tint * (halo * 0.26 + rays * 0.15)
    + vec3(1.0) * rings * 0.04
    + vec3(1.0, 0.97, 0.96) * core * 0.72;
  dark *= 1.0 - uOpen * 0.6;

  vec3 light = uStage * mix(0.9, 1.0, vignette);
  light = mix(light, mix(vec3(1.0), uAccent, 0.2), halo * 0.3);
  light += vec3(1.0) * (rays * 0.09 + core * 0.3);
  light -= 0.025 * rings;
  light = mix(light, vec3(0.955, 0.95, 0.94), uOpen * 0.55);

  vec3 col = mix(dark, light, uLight);
  float amp = mix(0.04, 0.028, uLight);
  col += (hash(frag + uSeed) - 0.5) * amp;

  gl_FragColor = vec4(col, 1.0);
}
`
