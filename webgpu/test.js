// Does WebGPU work in this browser? Asks for the graphics card the way the demos do, then runs one small computation.
(async () => {
  const verdict = document.getElementById('verdict'), detail = document.getElementById('detail'), box = document.getElementById('test');
  const ua = navigator.userAgent, phone = /Android|iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  const os = phone ? '' : /Windows/.test(ua) ? 'windows' : /Macintosh/.test(ua) ? 'macos' : /Linux/.test(ua) ? 'linux' : '';
  const link = os && document.querySelector('[data-os=' + os + ']');
  if (link) link.insertAdjacentText('afterend', ' (this looks like your system)');

  const show = (state, head, text) => {
    box.dataset.state = state;
    verdict.textContent = head;
    detail.textContent = text;
    if (state === 'no' && link) {
      const a = document.createElement('a');
      a.href = link.getAttribute('href');
      a.textContent = 'What to try on ' + link.textContent;
      detail.append(' ', a, '.');
    }
  };
  const compute = async device => {
    const usage = GPUBufferUsage, size = 256;
    const out = device.createBuffer({size, usage: usage.STORAGE | usage.COPY_SRC});
    const read = device.createBuffer({size, usage: usage.MAP_READ | usage.COPY_DST});
    const module = device.createShaderModule({code: `@group(0) @binding(0) var<storage, read_write> a: array<u32>;
      @compute @workgroup_size(64) fn main(@builtin(global_invocation_id) i: vec3u) { a[i.x] = i.x * i.x; }`});
    const pipeline = await device.createComputePipelineAsync({layout: 'auto', compute: {module, entryPoint: 'main'}});
    const enc = device.createCommandEncoder(), pass = enc.beginComputePass();
    pass.setPipeline(pipeline);
    pass.setBindGroup(0, device.createBindGroup({layout: pipeline.getBindGroupLayout(0), entries: [{binding: 0, resource: {buffer: out}}]}));
    pass.dispatchWorkgroups(1);
    pass.end();
    enc.copyBufferToBuffer(out, 0, read, 0, size);
    device.queue.submit([enc.finish()]);
    await read.mapAsync(GPUMapMode.READ);
    return new Uint32Array(read.getMappedRange()).every((x, i) => x === i * i);
  };
  const run = async () => {
    if (!window.isSecureContext) return ['no', 'WebGPU is not available on this address.', 'Browsers allow it only on https pages and on localhost.'];
    if (!navigator.gpu) return ['no', 'WebGPU is not available in this browser.', 'The browser does not have it, or has it switched off.'];
    const adapter = await navigator.gpu.requestAdapter({powerPreference: 'high-performance'});
    if (!adapter) return ['no', 'The browser has WebGPU, but could not use your graphics card.', 'Graphics acceleration may be off, or the card or its driver may not be supported.'];
    const device = await adapter.requestDevice(), info = adapter.info || {};
    const right = await compute(device);
    device.destroy();
    if (!right) return ['no', 'WebGPU started, but gave a wrong answer.', 'A newer graphics driver may help.'];
    const card = [info.vendor, info.architecture].filter(Boolean).join(' ');
    if (info.isFallbackAdapter) return ['slow', 'WebGPU works, but without your graphics card.', 'The browser is using the processor instead, so the demos will be slow.'];
    return ['yes', 'WebGPU works in this browser.', (card ? 'Graphics card: ' + card + '. ' : '') + (phone ? 'The pentagrams page still does not run on phones or tablets.' : 'You do not need to change anything.')];
  };
  const late = new Promise(done => setTimeout(done, 15000, ['no', 'The test did not finish.', 'The browser did not answer within 15 seconds.']));
  try {
    show(...await Promise.race([run(), late]));
  } catch (e) {
    show('no', 'WebGPU started, but failed.', 'The browser reported: ' + e.message);
  }
})();
