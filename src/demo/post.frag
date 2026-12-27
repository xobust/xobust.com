// Pass 2: scales the low-res frame up with hard pixels and adds a light CRT finish.
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif

uniform vec2      u_resolution;  // screen size
uniform float     u_time;
uniform sampler2D u_frame;       // output of pass 1
uniform float     u_rows;        // rows in the low-res frame, for the scanlines

void main() {
  vec2 uv = gl_FragCoord.xy / u_resolution;
  vec2 c = uv - 0.5;
  uv = 0.5 + c * (1.0 + 0.03 * dot(c, c));       // slight barrel curve

  float fringe = 0.001;
  vec3 col = vec3(
    texture2D(u_frame, uv + vec2(fringe, 0.0)).r,
    texture2D(u_frame, uv).g,
    texture2D(u_frame, uv - vec2(fringe, 0.0)).b);

  col *= 0.92 + 0.08 * sin(uv.y * u_rows * 6.2831853);  // faint line per pixel row
  col *= 1.0 - 1.2 * dot(c, c);                          // vignette
  float grain = fract(sin(dot(gl_FragCoord.xy + u_time, vec2(12.9898, 78.233))) * 43758.5453);
  col += (grain - 0.5) * 0.03;                           // film grain
  gl_FragColor = vec4(col, 1.0);
}
