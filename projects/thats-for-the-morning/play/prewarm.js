// Prepares every surface at once, so the game doesn't freeze while it starts.
// They're made in the game's own drawing surface. When the game asks for one, it's handed over ready-made.
(() => {
  const G = WebGL2RenderingContext.prototype, real = {};
  for (const k of ['createProgram', 'shaderSource', 'compileShader', 'attachShader', 'bindAttribLocation', 'transformFeedbackVaryings', 'linkProgram', 'getProgramParameter', 'getShaderParameter']) real[k] = G[k];
  // The game writes its shaders differently if VR drawing is offered. It isn't used, so hide it and every computer matches.
  const offered = G.getSupportedExtensions, ask = G.getExtension;
  G.getSupportedExtensions = function () { return (offered.call(this) ?? []).filter((n) => !/multiview/i.test(n)); };
  G.getExtension = function (n) { return /multiview/i.test(n) ? null : ask.call(this, n); };
  const ready = new Map(), swap = new WeakMap(), text = new WeakMap(), made = new WeakMap(), compiled = new WeakSet();
  let used = 0, missed = 0;
  const keyOf = (m) => JSON.stringify([m.s.map((x) => x[1]), m.n, m.f]);
  const of = (p) => { if (!made.has(p)) made.set(p, { s: [], n: [], f: null, sh: [] }); return made.get(p); };
  async function prepare() {
    const began = performance.now();
    const { lines, list, attributes } = await (await fetch('prewarm.json')).json();
    const gl = document.getElementById('canvas').getContext('webgl2', attributes);
    const later = gl && gl.getExtension('KHR_parallel_shader_compile');
    if (!later) return;
    const all = list.map((p) => {
      const program = real.createProgram.call(gl);
      const m = { s: p.s.map(([k, parts]) => [k, parts.map((i) => lines[i]).join('\n')]), n: p.n, f: p.f };
      for (const [kind, source] of m.s) {
        const shader = gl.createShader(kind);
        real.shaderSource.call(gl, shader, source);
        real.compileShader.call(gl, shader);
        real.attachShader.call(gl, program, shader);
      }
      for (const [i, name] of m.n) real.bindAttribLocation.call(gl, program, i, name);
      if (m.f) real.transformFeedbackVaryings.call(gl, program, m.f[0], m.f[1]);
      real.linkProgram.call(gl, program);
      const key = keyOf(m);
      ready.set(key, [...(ready.get(key) ?? []), program]);
      return program;
    });
    while (performance.now() - began < 90000) {
      if (all.every((p) => real.getProgramParameter.call(gl, p, later.COMPLETION_STATUS_KHR))) break;
      await new Promise((done) => setTimeout(done, 60));
    }
    console.log('Prepared ' + all.length + ' surfaces in ' + ((performance.now() - began) / 1000).toFixed(1) + ' s');
    hand_over();
  }
  function hand_over() {
    // The game's own calls are noted down, and only carried out if nothing ready-made fits.
    G.shaderSource = function (s, t) { text.set(s, t); };
    G.compileShader = function () {};
    G.getShaderParameter = function (s, what) { return what === this.COMPILE_STATUS && !compiled.has(s) ? true : real.getShaderParameter.call(this, s, what); };
    G.attachShader = function (p, s) { const m = of(p); m.s.push([0, text.get(s)]); m.sh.push(s); };
    G.bindAttribLocation = function (p, i, n) { of(p).n.push([i, n]); };
    G.transformFeedbackVaryings = function (p, v, how) { of(p).f = [v, how]; };
    G.linkProgram = function (p) {
      const m = of(p), found = ready.get(keyOf(m));
      if (found && found.length) { swap.set(p, found.shift()); used++; return; }
      missed++;
      for (const s of m.sh) { if (!compiled.has(s)) { real.shaderSource.call(this, s, text.get(s)); real.compileShader.call(this, s); compiled.add(s); } real.attachShader.call(this, p, s); }
      for (const [i, n] of m.n) real.bindAttribLocation.call(this, p, i, n);
      if (m.f) real.transformFeedbackVaryings.call(this, p, m.f[0], m.f[1]);
      real.linkProgram.call(this, p);
    };
    for (const k of ['useProgram', 'getProgramParameter', 'getProgramInfoLog', 'getUniformLocation', 'getUniformBlockIndex', 'uniformBlockBinding', 'getAttribLocation', 'getActiveUniform', 'getActiveAttrib', 'getActiveUniforms', 'getActiveUniformBlockParameter', 'getActiveUniformBlockName', 'getUniformIndices', 'getFragDataLocation', 'validateProgram', 'deleteProgram']) {
      const o = G[k];
      G[k] = function (p, ...a) { return o.call(this, (p && swap.get(p)) || p, ...a); };
    }
    const detach = G.detachShader;
    G.detachShader = function (p, s) { if (!swap.has(p)) detach.call(this, p, s); };
    window.surfaces = () => ({ used, missed });
  }
  window.prepareSurfaces = () => {
    // Download while the surfaces are prepared, and hand the same bytes to the game, so nothing is fetched twice.
    const get = window.fetch.bind(window), early = {};
    for (const f of ['index.wasm', 'index.pck']) early[f] = get(f).then(async (r) => new Response(await r.arrayBuffer(), { status: r.status, headers: r.headers }));
    window.fetch = (what, ...a) => {
      const name = String(what?.url ?? what).split('/').pop().split('?')[0];
      if (early[name]) { const r = early[name]; delete early[name]; return r; }
      return get(what, ...a);
    };
    return prepare().catch((e) => console.log('Skipped preparing: ' + e));
  };
})();
