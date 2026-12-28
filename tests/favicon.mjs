// Regenerates the favicon from the torus in src/demo/scene.frag:
//   public/favicon.png         the still icon
//   src/demo/favicon-frames.png  one full turn, as a strip of frames
// Run: pnpm build && node tests/favicon.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { open } from './open.mjs';

const FRAMES = 24;       // must match src/demo/favicon.ts
const STILL_SIZE = 96;
const FRAME_SIZE = 32;   // a tab icon on a high-resolution screen
const TURN = Math.PI;    // seconds until the twist (t * 0.5) looks the same again: a quarter turn

// Hold the tilt still, so the last frame leads back into the first
let shader = readFileSync(new URL('../src/demo/scene.frag', import.meta.url), 'utf8');
for (const wobble of ['sin(t * 0.3)', 'sin(t * 0.23)']) {
  if (!shader.includes(wobble)) throw new Error(`scene.frag no longer contains ${wobble}`);
  shader = shader.replace(wobble, '0.0');
}

const page = await open('/404.html', {});
const [still, strip] = await page.evaluate(({ shader, FRAMES, STILL_SIZE, FRAME_SIZE, TURN }) => {
  const big = 256; // draw large, then shrink for smooth edges
  const glCanvas = Object.assign(document.createElement('canvas'), { width: big, height: big });
  const gl = glCanvas.getContext('webgl', { preserveDrawingBuffer: true });
  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, 'attribute vec2 a; void main() { gl_Position = vec4(a, 0.0, 1.0); }'],
    [gl.FRAGMENT_SHADER, shader],
  ]) {
    const part = gl.createShader(type);
    gl.shaderSource(part, source);
    gl.compileShader(part);
    if (!gl.getShaderParameter(part, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(part));
    gl.attachShader(program, part);
  }
  gl.linkProgram(program);
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(gl.getAttribLocation(program, 'a'), 2, gl.FLOAT, false, 0, 0);
  const at = (name) => gl.getUniformLocation(program, name);
  gl.uniform2f(at('u_resolution'), big, big);
  gl.uniform2f(at('u_mouse'), 0.5, 0.5);
  gl.uniform2f(at('u_offset'), 0, 0);
  gl.uniform1f(at('u_zoom'), 0.98);
  gl.uniform1f(at('u_scene'), 0); // the torus

  function drawFrames(size, count) {
    const canvas = Object.assign(document.createElement('canvas'), { width: size * count, height: size });
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingQuality = 'high';
    for (let i = 0; i < count; i++) {
      gl.uniform1f(at('u_time'), (i / FRAMES) * TURN);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(i * size, 0, size, size, size * 0.22);
      ctx.clip();
      ctx.filter = 'brightness(1.35)'; // tiny icons need more light
      ctx.drawImage(glCanvas, i * size, 0, size, size);
      ctx.restore();
    }
    return canvas.toDataURL('image/png').split(',')[1];
  }
  return [drawFrames(STILL_SIZE, 1), drawFrames(FRAME_SIZE, FRAMES)];
}, { shader, FRAMES, STILL_SIZE, FRAME_SIZE, TURN });
await page.context().browser().close();

writeFileSync(new URL('../public/favicon.png', import.meta.url), Buffer.from(still, 'base64'));
writeFileSync(new URL('../src/demo/favicon-frames.png', import.meta.url), Buffer.from(strip, 'base64'));
