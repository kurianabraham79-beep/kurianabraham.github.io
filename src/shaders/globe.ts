/* Particle globe — every dot is a point on a Fibonacci sphere, filtered by a
 * Natural Earth land mask. Assembly, lighting, limb fade and twinkle all
 * happen on the GPU so the CPU only advances a handful of uniforms. */

export const globeVertex = /* glsl */ `
  uniform float uTime;
  uniform float uAssemble;
  uniform float uPixelRatio;
  uniform float uSize;
  uniform vec3 uLightDir;
  uniform vec3 uFocus;

  attribute vec3 aScatter;
  attribute float aSeed;
  attribute float aKind;

  varying vec3 vColor;
  varying float vAlpha;

  const vec3 AMBER = vec3(1.0, 0.68, 0.26);
  const vec3 AMBER_HOT = vec3(1.0, 0.82, 0.55);
  const vec3 CYAN = vec3(0.22, 0.85, 0.96);
  const vec3 TEAL = vec3(0.13, 0.42, 0.55);
  const vec3 OCEAN = vec3(0.16, 0.28, 0.36);

  float easeOut(float t) { return 1.0 - pow(1.0 - t, 3.0); }

  void main() {
    float delay = aSeed * 0.55;
    float t = easeOut(clamp((uAssemble - delay) / 0.45, 0.0, 1.0));
    vec3 p = mix(aScatter, position, t);

    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;

    vec3 viewN = normalize(normalMatrix * position);
    vec3 worldN = normalize(mat3(modelMatrix) * position);

    float facing = viewN.z;                       // 1 = facing camera
    float front = smoothstep(-0.15, 0.25, facing);
    float limb = pow(1.0 - clamp(facing, 0.0, 1.0), 2.2);
    float lit = dot(worldN, normalize(uLightDir)) * 0.5 + 0.5;

    float twinkle = 0.75 + 0.25 * sin(uTime * (1.2 + aSeed * 2.4) + aSeed * 60.0);
    float focus = 1.0 - smoothstep(0.0, 0.55, distance(position, uFocus));

    vec3 col;
    float a;
    if (aKind > 0.5) {
      // Land, with a real day/night terminator: warm amber on the lit side,
      // a dim teal night side, and sparse city lights that only show at night.
      float day = smoothstep(0.38, 0.78, lit);
      float shade = fract(aSeed * 7.0);
      vec3 night = mix(TEAL, CYAN * 0.9, 0.35 + shade * 0.5);
      vec3 dayCol = mix(AMBER * 0.92, AMBER_HOT, shade * 0.35);
      col = mix(night, dayCol, day);
      // specular sheen where the light glances off towards the viewer
      vec3 V = vec3(0.0, 0.0, 1.0);
      vec3 L = normalize(mat3(viewMatrix) * normalize(uLightDir));
      float spec = pow(max(dot(reflect(-L, viewN), V), 0.0), 10.0);
      col = mix(col, AMBER_HOT, spec * 0.5);
      // city lights: rare, brighter, mostly on the night side
      float city = step(0.972, fract(aSeed * 13.37));
      col = mix(col, mix(AMBER_HOT, CYAN, day), city);
      col = mix(col, AMBER_HOT, focus * 0.85);
      a = mix(0.5, 1.0, day) * twinkle + city * mix(0.75, 0.25, day) + focus * 0.45 + spec * 0.35;
      a += limb * 0.4 * (0.35 + lit);
    } else {
      col = mix(OCEAN, CYAN, limb * 0.6);
      a = 0.16 + limb * 0.35;
    }

    a *= mix(0.06, 1.0, front);
    a *= smoothstep(0.0, 0.25, t);                // fade in while assembling

    vColor = col;
    vAlpha = a;

    // size variance breaks up the sampling lattice so land reads organically\n    float size = uSize * (aKind > 0.5 ? (0.72 + 0.56 * fract(aSeed * 3.71)) : 0.7) * (1.0 + focus * 0.6);
    gl_PointSize = size * uPixelRatio * (6.5 / -mv.z);
  }
`

export const pointFragment = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float d = length(c);
    float m = 1.0 - smoothstep(0.15, 0.5, d);
    if (m <= 0.001) discard;
    gl_FragColor = vec4(vColor, vAlpha * m);
  }
`

export const atmosphereVertex = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vWorldNormal;
  void main() {
    vNormal = normalize(normalMatrix * normal);
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

export const atmosphereFragment = /* glsl */ `
  uniform vec3 uLightDir;
  uniform float uIntensity;
  varying vec3 vNormal;
  varying vec3 vWorldNormal;
  void main() {
    // Rendered on the BackSide: t is 0 at the halo's outer silhouette and grows
    // towards the planet's limb (where the opaque core then hides the rest).
    float t = clamp(-dot(vNormal, vec3(0.0, 0.0, 1.0)), 0.0, 1.0);
    float rim = pow(smoothstep(0.0, 0.5, t), 3.4);
    float lit = dot(vWorldNormal, normalize(uLightDir)) * 0.5 + 0.5;
    vec3 col = mix(vec3(0.13, 0.6, 0.78), vec3(1.0, 0.6, 0.2), smoothstep(0.45, 0.95, lit));
    gl_FragColor = vec4(col, rim * uIntensity * mix(0.75, 1.0, lit));
  }
`

export const coreFragment = /* glsl */ `
  uniform vec3 uLightDir;
  uniform float uOpacity;
  varying vec3 vNormal;
  varying vec3 vWorldNormal;
  void main() {
    float f = 1.0 - clamp(dot(vNormal, vec3(0.0, 0.0, 1.0)), 0.0, 1.0);
    float lit = dot(vWorldNormal, normalize(uLightDir)) * 0.5 + 0.5;
    vec3 base = vec3(0.012, 0.03, 0.045);
    vec3 rimCol = mix(vec3(0.08, 0.35, 0.45), vec3(0.75, 0.42, 0.14), smoothstep(0.4, 0.95, lit));
    vec3 col = base + rimCol * pow(f, 3.5) * 0.55 + vec3(0.03, 0.05, 0.06) * lit;
    gl_FragColor = vec4(col, 0.94 * uOpacity);
  }
`

/* Arcs + orbit lines: a bright travelling packet with a fading trail. */
export const flowVertex = /* glsl */ `
  attribute float aT;
  attribute float aLine;
  varying float vT;
  varying float vLine;
  varying float vFront;
  void main() {
    vT = aT;
    vLine = aLine;
    vec3 n = normalize(normalMatrix * normalize(position));
    vFront = n.z;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

export const flowFragment = /* glsl */ `
  uniform float uTime;
  uniform float uReveal;
  uniform float uBase;
  uniform float uSpeed;
  uniform float uOcclude;
  varying float vT;
  varying float vLine;
  varying float vFront;

  const vec3 AMBER = vec3(1.0, 0.68, 0.26);
  const vec3 CYAN = vec3(0.22, 0.85, 0.96);

  void main() {
    float seed = fract(sin(vLine * 91.7) * 4375.85);
    float head = fract(uTime * uSpeed * (0.6 + seed * 0.8) + seed);
    float d = vT - head;
    if (d > 0.5) d -= 1.0;
    if (d < -0.5) d += 1.0;
    float trail = d < 0.0 ? exp(d * 22.0) : exp(-d * 180.0);
    vec3 col = mix(CYAN, AMBER, step(0.5, fract(vLine * 0.5)));
    float ends = smoothstep(0.0, 0.06, vT) * (1.0 - smoothstep(0.94, 1.0, vT));
    float a = (uBase + trail * 0.95) * ends;
    a *= step(vT, uReveal);
    a *= mix(1.0, smoothstep(-0.35, 0.15, vFront), uOcclude);
    gl_FragColor = vec4(mix(col, vec3(1.0), trail * 0.35), a);
  }
`

export const pulseVertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

export const pulseFragment = /* glsl */ `
  uniform float uTime;
  uniform vec3 uColor;
  uniform float uOpacity;
  varying vec2 vUv;
  void main() {
    float d = length(vUv - 0.5) * 2.0;
    float core = 1.0 - smoothstep(0.05, 0.16, d);
    float a = core;
    for (int i = 0; i < 3; i++) {
      float r = fract(uTime * 0.45 + float(i) / 3.0);
      float ring = (1.0 - smoothstep(0.0, 0.035, abs(d - r))) * (1.0 - r);
      a += ring;
    }
    a += (1.0 - smoothstep(0.0, 0.5, d)) * 0.25;
    gl_FragColor = vec4(mix(uColor, vec3(1.0), core * 0.5), a * uOpacity);
  }
`
