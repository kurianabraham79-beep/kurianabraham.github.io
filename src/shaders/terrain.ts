/* Flowing data terrain — a grid of points displaced by layered value noise. */

export const terrainVertex = /* glsl */ `
  uniform float uTime;
  uniform float uPixelRatio;
  uniform vec2 uPointer;     // world-space x/z of the pointer projected on the plane
  uniform float uPointerStrength;
  uniform float uCopyMask;   // 1 on desktop: quieten terrain under the hero copy

  attribute float aSeed;

  varying vec3 vColor;
  varying float vAlpha;

  float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(h(i), h(i + vec2(1.0, 0.0)), u.x), mix(h(i + vec2(0.0, 1.0)), h(i + vec2(1.0, 1.0)), u.x), u.y);
  }
  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) { v += a * noise(p); p *= 2.03; a *= 0.5; }
    return v;
  }

  void main() {
    vec3 p = position;
    float t = uTime * 0.06;
    vec2 q = vec2(p.x * 0.22 + t, p.z * 0.28 - t * 0.6);
    float elev = fbm(q) * 1.15 + sin(p.x * 0.35 + uTime * 0.15) * 0.08;
    // ridge so the landscape reads as dunes
    elev = pow(elev, 1.6) * 1.35;

    float pd = distance(p.xz, uPointer);
    elev += exp(-pd * pd * 0.6) * 0.32 * uPointerStrength;

    p.y += elev;

    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;

    float depth = -mv.z;
    float far = 1.0 - smoothstep(10.0, 20.0, depth);
    float edge = smoothstep(0.0, 0.18, 1.0 - abs(position.x) / 13.0);

    float hi = step(0.982, aSeed);
    vec3 base = mix(vec3(0.22, 0.36, 0.48), vec3(0.45, 0.62, 0.74), smoothstep(0.3, 1.2, elev));
    vec3 accent = mix(vec3(0.22, 0.85, 0.96), vec3(1.0, 0.68, 0.26), step(0.991, aSeed));
    float glint = 0.6 + 0.4 * sin(uTime * 1.5 + aSeed * 90.0);

    vColor = mix(base, accent, hi);
    float near = smoothstep(3.5, 7.5, depth);   // thin out the closest rows
    vAlpha = (0.16 + elev * 0.34 + hi * glint * 0.85) * far * edge * mix(0.35, 1.0, near);
    vAlpha += exp(-pd * pd * 0.6) * 0.22 * uPointerStrength * far;

    // keep the hero highlights legible: fade terrain in the lower-left copy zone
    vec2 ndc = gl_Position.xy / gl_Position.w;
    float zone = smoothstep(-0.8, -0.5, ndc.y) * (1.0 - smoothstep(-0.25, 0.25, ndc.x));
    vAlpha *= 1.0 - zone * 0.7 * uCopyMask;

    gl_PointSize = clamp((1.0 + hi * 1.2) * uPixelRatio * (24.0 / depth), 1.4, 3.4 * uPixelRatio);
  }
`
