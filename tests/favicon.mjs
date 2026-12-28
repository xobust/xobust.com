// Regenerates public/favicon.png, the still icon, from the torus in src/demo/scene.frag.
// On the home page src/demo/favicon.ts replaces it with the running effect.
// Run: pnpm build && node tests/favicon.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { open } from './open.mjs';

const SIZE = 96;
const TIME = 3; // where the home page starts

const shader = readFileSync(new URL('../src/demo/scene.frag', import.meta.url), 'utf8');
const page = await open('/404.html', {});
const icon = await page.evaluate(({ shader, SIZE, TIME }) => {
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

  gl.uniform1f(at('u_time'), TIME);
  gl.drawArrays(gl.TRIANGLES, 0, 3);

  const canvas = Object.assign(document.createElement('canvas'), { width: SIZE, height: SIZE });
  const ctx = canvas.getContext('2d');
  ctx.beginPath();
  ctx.roundRect(0, 0, SIZE, SIZE, SIZE * 0.22);
  ctx.clip();
  ctx.imageSmoothingQuality = 'high';
  ctx.filter = 'brightness(1.35)'; // tiny icons need more light
  ctx.drawImage(glCanvas, 0, 0, SIZE, SIZE);
  return canvas.toDataURL('image/png').split(',')[1];
}, { shader, SIZE, TIME });
await page.context().browser().close();

writeFileSync(new URL('../public/favicon.png', import.meta.url), Buffer.from(icon, 'base64'));
