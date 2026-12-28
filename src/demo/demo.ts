/**
 * Runs the full-screen effect on the home page: two shader passes, pointer, controls.
 * The effect is drawn at low resolution, then scaled up by the post pass.
 */
import sceneSource from './scene.frag?raw';
import postSource from './post.frag?raw';
import { createPass, type Pass } from './webgl';
import { createFavicon } from './favicon';

const EFFECTS = ['Torus', 'Tunnel']; // same order as effect() in scene.frag
const EFFECT_SECONDS = 14;
const DISSOLVE_SECONDS = 1.2;
const LOW_RES_ROWS = 240;

/** Returns false if WebGL isn't available; the section then keeps its CSS background. */
export function startDemo(section: HTMLElement): boolean {
  const canvas = section.querySelector('canvas')!;
  const gl = canvas.getContext('webgl', { antialias: false, alpha: false });
  if (!gl) return false;
  const scene = createPass(gl, sceneSource);
  const post = createPass(gl, postSource);
  if (!scene || !post) return false;

  const button = (name: string) => section.querySelector<HTMLButtonElement>(`[data-control="${name}"]`)!;
  const effectButton = button('effect');
  const pauseButton = button('pause');

  // --- One oversized triangle covers the screen; both passes draw it ---
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  function usePass(pass: Pass) {
    gl!.useProgram(pass.program);
    gl!.enableVertexAttribArray(pass.position);
    gl!.vertexAttribPointer(pass.position, 2, gl!.FLOAT, false, 0, 0);
  }

  // --- Low-resolution target for the scene pass ---
  const texture = gl.createTexture();
  const framebuffer = gl.createFramebuffer();
  let lowResColumns = 1;
  let offset = [0, 0];
  let zoom = 1;

  function resize() {
    const { clientWidth: width, clientHeight: height } = canvas;
    const dpr = Math.min(window.devicePixelRatio, 2);
    const aspect = width / Math.max(1, height);
    canvas.width = Math.max(1, Math.round(width * dpr));
    canvas.height = Math.max(1, Math.round(height * dpr));
    lowResColumns = Math.max(1, Math.round(LOW_RES_ROWS * aspect));
    const wide = aspect > 1.2;
    offset = wide ? [aspect * 0.25, 0.06] : [0, 0.2]; // beside the text, or above it
    zoom = wide ? 0.8 : Math.min(0.62, aspect * 0.95);

    gl!.bindTexture(gl!.TEXTURE_2D, texture);
    gl!.texImage2D(gl!.TEXTURE_2D, 0, gl!.RGBA, lowResColumns, LOW_RES_ROWS, 0, gl!.RGBA, gl!.UNSIGNED_BYTE, null);
    gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_MIN_FILTER, gl!.NEAREST);
    gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_MAG_FILTER, gl!.NEAREST);
    gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_WRAP_S, gl!.CLAMP_TO_EDGE);
    gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_WRAP_T, gl!.CLAMP_TO_EDGE);
    gl!.bindFramebuffer(gl!.FRAMEBUFFER, framebuffer);
    gl!.framebufferTexture2D(gl!.FRAMEBUFFER, gl!.COLOR_ATTACHMENT0, gl!.TEXTURE_2D, texture, 0);
  }

  const updateFavicon = createFavicon(canvas);

  // --- State. Both clocks only advance while the animation runs ---
  let time = 3;          // drives the motion
  let schedule = 0;      // decides which effect is showing
  let shownEffect = -1;
  const target = [0.5, 0.5];
  const pointer = [0.5, 0.5];

  /** Effect index, plus a fraction while dissolving into the next one. */
  function currentScene() {
    const index = Math.floor(schedule / EFFECT_SECONDS) % EFFECTS.length;
    const dissolve = ((schedule % EFFECT_SECONDS) - (EFFECT_SECONDS - DISSOLVE_SECONDS)) / DISSOLVE_SECONDS;
    return index + Math.min(0.999, Math.max(0, dissolve));
  }

  /** forceIcon updates the tab icon now, rather than a few times a second. */
  function draw(forceIcon = true) {
    const sceneValue = currentScene();

    gl!.bindFramebuffer(gl!.FRAMEBUFFER, framebuffer);
    gl!.viewport(0, 0, lowResColumns, LOW_RES_ROWS);
    usePass(scene!);
    gl!.uniform2f(scene!.uniform('u_resolution'), lowResColumns, LOW_RES_ROWS);
    gl!.uniform2f(scene!.uniform('u_offset'), offset[0], offset[1]);
    gl!.uniform1f(scene!.uniform('u_zoom'), zoom);
    gl!.uniform2f(scene!.uniform('u_mouse'), pointer[0], pointer[1]);
    gl!.uniform1f(scene!.uniform('u_time'), time);
    gl!.uniform1f(scene!.uniform('u_scene'), sceneValue);
    gl!.drawArrays(gl!.TRIANGLES, 0, 3);

    gl!.bindFramebuffer(gl!.FRAMEBUFFER, null);
    gl!.viewport(0, 0, canvas.width, canvas.height);
    usePass(post!);
    gl!.uniform1i(post!.uniform('u_frame'), 0);
    gl!.uniform2f(post!.uniform('u_resolution'), canvas.width, canvas.height);
    gl!.uniform1f(post!.uniform('u_rows'), LOW_RES_ROWS);
    gl!.uniform1f(post!.uniform('u_time'), time % 100);
    gl!.drawArrays(gl!.TRIANGLES, 0, 3);

    // The torus fills about this much of the height; WebGL counts y from the bottom, 2D from the top
    updateFavicon({
      centerX: canvas.width / 2 + offset[0] * canvas.height,
      centerY: canvas.height / 2 - offset[1] * canvas.height,
      side: canvas.height * zoom,
    }, forceIcon);

    const effect = Math.floor(sceneValue);
    if (effect !== shownEffect) {
      shownEffect = effect;
      effectButton.textContent = EFFECTS[effect];
    }
  }

  // --- Loop: runs unless paused, scrolled away or in a background tab ---
  let paused = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let onScreen = true;
  let frameId = 0;
  let lastFrame = 0;

  function loop(now: number) {
    // The first frame's timestamp can be slightly older than lastFrame, hence the lower limit
    const delta = Math.min(0.1, Math.max(0, (now - lastFrame) / 1000));
    lastFrame = now;
    time += delta;
    schedule += delta;
    const ease = 1 - Math.exp(-delta * 4); // same smoothing at 60 and 120 Hz
    pointer[0] += (target[0] - pointer[0]) * ease;
    pointer[1] += (target[1] - pointer[1]) * ease;
    draw(false);
    frameId = requestAnimationFrame(loop);
  }

  function update() {
    cancelAnimationFrame(frameId);
    if (paused || !onScreen || document.hidden) return;
    lastFrame = performance.now();
    frameId = requestAnimationFrame(loop);
  }

  // --- Controls ---
  function showPaused() {
    pauseButton.textContent = paused ? 'Play' : 'Pause';
    pauseButton.setAttribute('aria-label', paused ? 'Play animation' : 'Pause animation');
  }
  pauseButton.addEventListener('click', () => {
    paused = !paused;
    showPaused();
    update();
  });

  effectButton.addEventListener('click', () => {
    const phase = schedule % EFFECT_SECONDS;
    const dissolveStart = EFFECT_SECONDS - DISSOLVE_SECONDS;
    // Jump to the dissolve, or straight to the next effect when paused or already dissolving
    schedule += !paused && phase < dissolveStart ? dissolveStart - phase : EFFECT_SECONDS - phase;
    if (paused) draw();
  });

  // --- Watchers ---
  section.addEventListener('pointermove', (event) => {
    const rect = canvas.getBoundingClientRect();
    target[0] = (event.clientX - rect.left) / rect.width;
    target[1] = 1 - (event.clientY - rect.top) / rect.height;
  });
  new ResizeObserver(() => { resize(); draw(); }).observe(canvas);
  new IntersectionObserver(([entry]) => { onScreen = entry.isIntersecting; update(); }).observe(canvas);
  document.addEventListener('visibilitychange', update);
  canvas.addEventListener('webglcontextlost', () => {
    paused = true;
    update();
    section.classList.remove('is-running');
  });

  showPaused();
  resize();
  draw();
  update();
  section.classList.add('is-running'); // reveals the canvas and the controls
  return true;
}
