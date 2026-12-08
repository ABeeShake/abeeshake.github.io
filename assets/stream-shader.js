/* Color Chord Counterpoint WebGL Silk-Ink Stream Shader
 * Combines Codrops Voronoi/FBM organic ink bleed with three translucent silk forecast
 * channels (Indigo = HBML, Madder = Anytime UQ, Saffron = Teaching) driven by pointer
 * tension and scroll drift. Automatically falls back to 2D Canvas and respects reduced motion. */
(() => {
  'use strict';

  const CHORDS = {
    all: { indigo: 1.0, madder: 1.0, saffron: 1.0 },
    indigo: { indigo: 1.35, madder: 0.16, saffron: 0.16 },
    madder: { indigo: 0.16, madder: 1.35, saffron: 0.16 },
    saffron: { indigo: 0.16, madder: 0.16, saffron: 1.35 },
  };

  const VERT = `
    attribute vec2 a_pos;
    varying vec2 v_uv;
    void main() {
      v_uv = a_pos * 0.5 + 0.5;
      gl_Position = vec4(a_pos, 0.0, 1.0);
    }
  `;

  const FRAG = `
    precision highp float;
    varying vec2 v_uv;
    uniform float u_time;
    uniform vec2 u_res;
    uniform vec2 u_mouse;
    uniform float u_scroll;
    uniform float u_vel;
    uniform float u_dark;
    uniform vec3 u_solo;

    float hash21(vec2 p) {
      p = fract(p * vec2(123.34, 456.21));
      p += dot(p, p + 45.32);
      return fract(p.x * p.y);
    }

    float noise(vec2 p) {
      vec2 i = floor(p);
      vec2 f = fract(p);
      vec2 u = f * f * (3.0 - 2.0 * f);
      return mix(
        mix(hash21(i + vec2(0.0, 0.0)), hash21(i + vec2(1.0, 0.0)), u.x),
        mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
        u.y
      );
    }

    float fbm(vec2 p) {
      float v = 0.0;
      float a = 0.5;
      for (int i = 0; i < 4; i++) {
        v += a * noise(p);
        p = p * 2.03 + vec2(1.7, 9.2);
        a *= 0.5;
      }
      return v;
    }

    float silkLane(vec2 uv, float baseCenter, float freq, float phase, float width, float bleed) {
      float drift = u_time * 0.28 + u_scroll * 2.0;
      float pull = (u_mouse.y - 0.5) * exp(-abs(uv.x - u_mouse.x) * 3.0) * 0.14;
      float wave = baseCenter
        + 0.13 * sin(uv.x * freq + drift + phase)
        + 0.045 * cos(uv.x * (freq * 1.7) - drift * 0.65 + phase * 1.3)
        + pull;
      float ink = (bleed - 0.5) * (0.045 + 0.025 * clamp(u_vel, 0.0, 1.5));
      float d = abs(uv.y - wave + ink);
      float body = (1.0 - smoothstep(width * 0.84, width, d));
      float weave = 0.84 + 0.16 * sin((uv.x * 160.0 + uv.y * 40.0) + bleed * 10.0 - drift * 1.8);
      float edgeHighlight = smoothstep(width * 0.82, width * 0.96, d) * (1.0 - smoothstep(width * 0.96, width + 0.012, d)) * 0.28;
      return clamp(body * weave + edgeHighlight, 0.0, 1.0);
    }

    void main() {
      vec2 uv = v_uv;
      vec2 p = vec2(uv.x * (u_res.x / max(1.0, u_res.y)), uv.y);
      float bleed1 = fbm(p * 3.1 + vec2(u_time * 0.08 + u_scroll * 0.5, 0.0));
      float bleed2 = fbm(p * 4.4 - vec2(u_time * 0.06, u_scroll * 0.4));

      float aI = silkLane(uv, 0.62, 3.8, 0.2, 0.15, bleed1) * u_solo.x;
      float aM = silkLane(uv, 0.49, 4.7, 2.1, 0.14, bleed2) * u_solo.y;
      float aS = silkLane(uv, 0.36, 3.2, 4.2, 0.13, bleed1 * 0.6 + bleed2 * 0.4) * u_solo.z;

      vec3 paper = mix(vec3(0.980, 0.976, 0.965), vec3(0.059, 0.071, 0.106), u_dark);
      vec3 cIndigo = mix(vec3(0.169, 0.184, 0.498), vec3(0.553, 0.580, 1.000), u_dark);
      vec3 cMadder = mix(vec3(0.698, 0.227, 0.396), vec3(0.922, 0.463, 0.624), u_dark);
      vec3 cSaffron = mix(vec3(0.949, 0.702, 0.102), vec3(0.961, 0.769, 0.263), u_dark);

      vec3 col = paper;
      if (u_dark < 0.5) {
        // Subtractive translucent silk chord blending on sunlit paper
        col = mix(col, col * mix(vec3(1.0), cIndigo * 0.92 + 0.12, 0.84), clamp(aI * 0.68, 0.0, 0.85));
        col = mix(col, col * mix(vec3(1.0), cMadder * 0.94 + 0.10, 0.86), clamp(aM * 0.66, 0.0, 0.85));
        col = mix(col, col * mix(vec3(1.0), cSaffron * 0.96 + 0.10, 0.82), clamp(aS * 0.64, 0.0, 0.85));
      } else {
        col = mix(col, cIndigo, clamp(aI * 0.42, 0.0, 0.55));
        col = mix(col, cMadder, clamp(aM * 0.40, 0.0, 0.55));
        col = mix(col, cSaffron, clamp(aS * 0.36, 0.0, 0.50));
      }

      // Subtle hairline horizon ticks for time-series rhythm
      float tick = (1.0 - smoothstep(0.0, 0.0028, abs(uv.y - 0.5))) * 0.06;
      col = mix(col, mix(vec3(0.10, 0.12, 0.18), vec3(0.85, 0.87, 0.92), u_dark), tick);

      gl_FragColor = vec4(col, 1.0);
    }
  `;

  function compile(gl, type, src) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) return null;
    return sh;
  }

  function mountCanopy(stage) {
    let canvas = stage.querySelector('.canopy-canvas');
    if (!canvas) return;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const theme = window.matchMedia('(prefers-color-scheme: dark)');
    let paused = motion.matches;
    const selected = stage.dataset.defaultChannel ||
      stage.querySelector('[data-channel][aria-pressed="true"]')?.dataset.channel || 'all';
    let channel = CHORDS[selected] ? selected : 'all';
    const target = { ...CHORDS[channel] }, current = { ...CHORDS[channel] };
    const mouse = { x: .5, y: .5, tx: .5, ty: .5 };
    const buttons = [...stage.querySelectorAll('[data-channel]')];
    const pause = stage.querySelector('[data-pause]');
    const clock = document.querySelector('.stream-clock');
    let time = 12.4, last = 0, raf = 0, visible = true;
    let gl = null, program = null, locations = null, ctx = null;

    // A failed WebGL context cannot be reused as a 2D context.
    // Replace the canvas so the fallback also works after shader/link failure.
    function fallback() {
      const replacement = canvas.cloneNode(false);
      canvas.replaceWith(replacement);
      canvas = replacement;
      gl = null; program = null; locations = null;
      ctx = canvas.getContext('2d');
    }
    try {
      gl = canvas.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power' });
      if (gl) {
        const vertex = compile(gl, gl.VERTEX_SHADER, VERT);
        const fragment = compile(gl, gl.FRAGMENT_SHADER, FRAG);
        if (vertex && fragment) {
          program = gl.createProgram();
          gl.attachShader(program, vertex); gl.attachShader(program, fragment);
          gl.linkProgram(program);
          gl.deleteShader(vertex); gl.deleteShader(fragment);
          if (!gl.getProgramParameter(program, gl.LINK_STATUS)) program = null;
        }
        if (program) {
          gl.useProgram(program);
          const buffer = gl.createBuffer();
          gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
          gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,1,-1,-1,1,1,1]), gl.STATIC_DRAW);
          const position = gl.getAttribLocation(program, 'a_pos');
          gl.enableVertexAttribArray(position);
          gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
          locations = Object.fromEntries(['time','res','mouse','scroll','vel','dark','solo']
            .map(key => [key, gl.getUniformLocation(program, 'u_' + key)]));
        } else fallback();
      } else fallback();
    } catch { fallback(); }

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const width = Math.max(1, Math.round(canvas.clientWidth * dpr));
      const height = Math.max(1, Math.round(canvas.clientHeight * dpr));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width; canvas.height = height;
        if (gl) gl.viewport(0, 0, width, height);
      }
    }
    function draw() {
      resize();
      const setting = document.documentElement.dataset.theme;
      const dark = setting === 'dark' || (setting !== 'light' && theme.matches);
      if (program) {
        gl.uniform1f(locations.time, time);
        gl.uniform2f(locations.res, canvas.width, canvas.height);
        gl.uniform2f(locations.mouse, mouse.x, mouse.y);
        gl.uniform1f(locations.scroll, 0);
        gl.uniform1f(locations.vel, 0);
        gl.uniform1f(locations.dark, dark ? 1 : 0);
        gl.uniform3f(locations.solo, current.indigo, current.madder, current.saffron);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      } else if (ctx) {
        const w = canvas.width, h = canvas.height;
        ctx.fillStyle = dark ? '#0F121B' : '#FAF9F6';
        ctx.fillRect(0, 0, w, h);
        [
          { base: .36, freq: 3.8, phase: .2, color: dark ? '#8D94FF' : '#2B2F7F', voice: 'indigo' },
          { base: .51, freq: 4.7, phase: 2.1, color: dark ? '#EB769F' : '#B23A65', voice: 'madder' },
          { base: .66, freq: 3.2, phase: 4.2, color: '#F2B31A', voice: 'saffron' },
        ].forEach(lane => {
          ctx.fillStyle = lane.color;
          ctx.globalAlpha = .22 * current[lane.voice];
          ctx.beginPath();
          for (let i = 0; i <= 100; i++) {
            const u = i / 100;
            const y = lane.base + .1 * Math.sin(u * lane.freq + time * .28 + lane.phase);
            if (!i) ctx.moveTo(0, (y - .09) * h); else ctx.lineTo(u * w, (y - .09) * h);
          }
          for (let i = 100; i >= 0; i--) {
            const u = i / 100;
            const y = lane.base + .1 * Math.sin(u * lane.freq + time * .28 + lane.phase);
            ctx.lineTo(u * w, (y + .09) * h);
          }
          ctx.closePath(); ctx.fill();
        });
        ctx.globalAlpha = 1;
      }
      if (clock) clock.textContent = 'STREAM t=' + String(Math.floor(time * 10) % 10000).padStart(4, '0');
    }
    function frame(now) {
      raf = 0;
      if (document.hidden || !visible) { last = 0; return; }
      const dt = last ? Math.min(.05, (now - last) / 1000) : 0;
      last = now;
      if (!paused) time += dt * .28;
      const blend = motion.matches || paused ? 1 : 1 - Math.exp(-dt * 8);
      for (const key of Object.keys(current)) current[key] += (target[key] - current[key]) * blend;
      if (!paused) {
        mouse.x += (mouse.tx - mouse.x) * blend;
        mouse.y += (mouse.ty - mouse.y) * blend;
      }
      draw();
      const settling = Object.keys(current).some(key => Math.abs(target[key] - current[key]) > .002);
      if (!paused || settling) raf = requestAnimationFrame(frame);
      else last = 0;
    }
    function wake() {
      if (!raf && !document.hidden && visible) raf = requestAnimationFrame(frame);
    }
    function preview(voice) {
      stage.dataset.focus = voice;
      Object.assign(target, CHORDS[voice] || CHORDS.all);
      wake();
    }
    function setChannel(next) {
      channel = CHORDS[next] ? next : 'all';
      buttons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.channel === channel)));
      preview(channel);
    }
    function updatePause() {
      if (pause) {
        pause.setAttribute('aria-pressed', String(paused));
        pause.textContent = paused ? 'Resume stream' : 'Pause stream';
      }
      stage.dataset.paused = String(paused);
      wake();
    }
    buttons.forEach(button => button.addEventListener('click', () => setChannel(button.dataset.channel)));
    pause?.addEventListener('click', () => { paused = !paused; updatePause(); });
    motion.addEventListener('change', () => { paused = motion.matches; updatePause(); });
    theme.addEventListener('change', wake);
    stage.addEventListener('pointermove', event => {
      if (paused || event.pointerType === 'touch') return;
      const box = canvas.getBoundingClientRect();
      mouse.tx = Math.max(0, Math.min(1, (event.clientX - box.left) / box.width));
      mouse.ty = 1 - Math.max(0, Math.min(1, (event.clientY - box.top) / box.height));
    });
    stage.addEventListener('pointerleave', () => { mouse.tx = .5; mouse.ty = .5; });
    // Hover and keyboard focus share the same preview. Content always remains available.
    document.querySelectorAll('[data-voice]:not(.signal-path), .site-nav a').forEach(node => {
      const voice = node.dataset.voice || (/teaching/.test(node.getAttribute('href')) ? 'saffron' :
        /research/.test(node.getAttribute('href')) ? 'indigo' : 'all');
      const enter = () => { if (channel === 'all') preview(voice); };
      const leave = event => {
        if (event.relatedTarget && node.contains(event.relatedTarget)) return;
        if (channel === 'all') {
          const parent = node.parentElement.closest('[data-voice]');
          preview(parent?.dataset.voice || channel);
        }
      };
      node.addEventListener('pointerenter', enter); node.addEventListener('pointerleave', leave);
      node.addEventListener('focusin', enter); node.addEventListener('focusout', leave);
    });
    new ResizeObserver(wake).observe(stage);
    new IntersectionObserver(entries => {
      visible = entries[0].isIntersecting;
      if (visible) wake();
      else { cancelAnimationFrame(raf); raf = 0; last = 0; }
    }, { rootMargin: '80px' }).observe(stage);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) { cancelAnimationFrame(raf); raf = 0; last = 0; }
      else wake();
    });
    canvas.addEventListener('webglcontextlost', event => {
      event.preventDefault();
      fallback(); wake();
    });
    setChannel(channel); updatePause();
  }
  document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('.canopy-stage').forEach(mountCanopy);
  });
})();
