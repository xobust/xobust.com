// Pass 1: the effects, drawn at low resolution.
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif

uniform vec2  u_resolution;  // low-res target size
uniform float u_time;
uniform vec2  u_mouse;       // 0..1 on the demo screen, smoothed in JS
uniform vec2  u_offset;      // where the effect is centred, so it clears the text
uniform float u_zoom;        // size of the torus, 1 = fills most of the height
uniform float u_scene;       // 0 torus, 1 tunnel (+ fraction = transition)
uniform float u_beat;        // 1 on each beat, decaying to 0

const float PI = 3.14159265;

// Duotone palette: brightness 0..1 goes dark ink -> cool blue -> warm highlight
const vec3 INK  = vec3(0.03, 0.035, 0.05);
const vec3 COOL = vec3(0.42, 0.48, 1.0);
const vec3 WARM = vec3(1.0, 0.74, 0.6);
vec3 tone(float t) {
  return mix(mix(INK, COOL, smoothstep(0.0, 0.65, t)), WARM, smoothstep(0.65, 1.0, t));
}

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

mat2 rotate(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }

// --- Effect 1: tunnel. Polar coordinates turned into a grid on the tunnel wall ---
vec3 tunnel(vec2 p, float t) {
  p -= (u_mouse - 0.5) * 0.6;                     // look toward the pointer
  float r = max(length(p), 0.001);                // distance from the centre of the screen
  float a = atan(p.y, p.x);                       // angle around the centre, -PI..PI
  float depth = 0.4 / r;                          // small r = far down the tunnel
  vec2 wall = vec2(depth + t * 0.8,               // along the tunnel; + time = flying forward
                   a / PI * 4.0 + t * 0.05);      // around it: 8 segments, slowly rotating
  vec2 cell = abs(fract(wall) - 0.5);             // 0 in the middle of a grid cell, 0.5 at its edge
  float line = smoothstep(0.42, 0.5, max(cell.x, cell.y));
  float pulse = 0.5 + 0.5 * sin(depth * 2.0 - t * 3.0);  // bands of light moving toward you
  float fog = smoothstep(0.0, 0.5, r);            // the far end fades into the dark
  return tone(fog * (0.1 + 0.8 * line * (0.4 + 0.6 * pulse)));
}

// --- Effect 2: a raymarched, twisting torus ---
// Returns the distance from p to the surface. The tube has a square cross-section:
// a round one would look the same however much it was twisted.
float torusDistance(vec3 p, float t) {
  p.yz *= rotate(0.95 + 0.25 * sin(t * 0.3) + (u_mouse.y - 0.5) * 1.2);
  p.xy *= rotate(0.25 * sin(t * 0.23) + (u_mouse.x - 0.5) * 1.2);

  float angle = atan(p.z, p.x);                   // position around the ring
  vec2 q = vec2(length(p.xz) - 1.0, p.y);         // position within the tube
  q *= rotate(angle * 0.75 + t * 0.5);            // 3 quarter turns per lap, so the ends line up

  vec2 d = abs(q) - 0.22;
  float square = length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - 0.07;  // 0.07 rounds the corners
  return square * 0.6;                            // the twist bends space, so step carefully
}

vec3 torus(vec2 p, float t) {
  vec3 origin = vec3(0.0, 0.0, -4.4);
  vec3 dir = normalize(vec3(p / u_zoom, 1.4));
  float dist = 0.0;
  float glow = 0.0;
  for (int i = 0; i < 80; i++) {
    float h = torusDistance(origin + dir * dist, t);
    glow += 0.02 / (0.05 + abs(h));
    if (h < 0.001 || dist > 8.0) break;
    dist += h;
  }
  vec3 col = tone(0.07 - 0.04 * length(p) + glow * 0.006);  // background plus a faint halo
  if (dist < 8.0) {
    vec3 pos = origin + dir * dist;
    vec2 e = vec2(0.001, 0.0);
    vec3 n = normalize(vec3(
      torusDistance(pos + e.xyy, t) - torusDistance(pos - e.xyy, t),
      torusDistance(pos + e.yxy, t) - torusDistance(pos - e.yxy, t),
      torusDistance(pos + e.yyx, t) - torusDistance(pos - e.yyx, t)));
    float diffuse = max(dot(n, normalize(vec3(0.6, 0.8, -0.5))), 0.0);
    float rim = pow(1.0 - max(dot(n, -dir), 0.0), 3.0);
    col = tone(0.12 + 0.55 * diffuse + 0.4 * rim);
  }
  return col;
}

vec3 effect(float index, vec2 p, float t) {
  if (index < 0.5) return torus(p, t);
  return tunnel(p, t);
}

void main() {
  vec2 p = (gl_FragCoord.xy - 0.5 * u_resolution) / u_resolution.y - u_offset;
  float current = floor(u_scene);
  float progress = fract(u_scene);

  vec3 col = effect(current, p, u_time);
  if (progress > 0.0) {
    // Pixel dissolve into the next effect, in 3x3 blocks
    vec3 next = effect(mod(current + 1.0, 2.0), p, u_time);
    col = mix(col, next, step(hash(floor(gl_FragCoord.xy / 3.0)), progress));
  }
  col *= 1.0 + 0.08 * u_beat;
  gl_FragColor = vec4(col, 1.0);
}
