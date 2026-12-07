import { renderer, worker } from './pdfRuntime';

const scriptValue = (value) => JSON.stringify(value).replace(/</g, '\\u003c');
const inlineModule = (source) => source.replace(/<\/script/gi, '<\\/script');

export default function pdfViewerHtml(bytes) {
  return `<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; font-src data: blob:">
<style>
  body { margin: 0; background: #EFF4FF; color: #0B1C30; font: 16px system-ui, sans-serif; padding-bottom: 72px; }
  nav { position: fixed; bottom: 0; left: 0; right: 0; display: flex; flex-wrap: wrap; gap: 8px; align-items: center; justify-content: center; background: #F8F9FF; border-top: 1px solid #bec8d5; padding: 10px; }
  button { font: inherit; min-height: 44px; min-width: 44px; padding: 0 10px; border: 1px solid #bec8d5; border-radius: 24px; background: white; color: #006194; }
  button:disabled { opacity: .45; }
  canvas { display: block; margin: 8px auto; background: white; }
  #status { text-align: center; padding: 0 12px; min-height: 0; }
</style>
<nav aria-label="PDF controls">
  <button id="previous" aria-label="Previous page" disabled>Previous</button>
  <span id="page" aria-live="polite"></span>
  <button id="next" aria-label="Next page" disabled>Next</button>
  <button id="out" aria-label="Zoom out" disabled>−</button>
  <button id="in" aria-label="Zoom in" disabled>+</button>
</nav>
<p id="status" role="status">Loading PDF…</p>
<canvas aria-label="PDF page"></canvas>
<script type="module">${inlineModule(renderer)}</script>
<script type="module">${inlineModule(worker)}</script>
<script type="module">
  const get = (id) => document.getElementById(id);
  const controls = ['previous', 'next', 'out', 'in'].map(get);
  const canvas = document.querySelector('canvas');
  const status = get('status');
  let pdf;
  let page = 1;
  let zoom = 1;

  function fail(error) {
    controls.forEach((button) => { button.disabled = true; });
    status.textContent = 'This PDF could not be displayed.';
    window.ReactNativeWebView?.postMessage(JSON.stringify({
      type: 'preview-error',
      code: error?.name || 'UnknownError',
    }));
  }

  async function render() {
    controls.forEach((button) => { button.disabled = true; });
    try {
      const pdfPage = await pdf.getPage(page);
      const natural = pdfPage.getViewport({ scale: 1 });
      const displayScale = Math.min(1, (window.innerWidth - 16) / natural.width) * zoom;
      const density = Math.min(window.devicePixelRatio || 1, 2);
      const display = pdfPage.getViewport({ scale: displayScale });
      const pixelScale = Math.min(density, 4096 / Math.max(display.width, display.height));
      const viewport = pdfPage.getViewport({ scale: displayScale * pixelScale });
      canvas.width = Math.ceil(viewport.width);
      canvas.height = Math.ceil(viewport.height);
      canvas.style.width = display.width + 'px';
      canvas.style.height = display.height + 'px';
      await pdfPage.render({ canvasContext: canvas.getContext('2d'), viewport }).promise;
      get('page').textContent = page + ' / ' + pdf.numPages;
      get('previous').disabled = page <= 1;
      get('next').disabled = page >= pdf.numPages;
      get('out').disabled = zoom <= 0.5;
      get('in').disabled = zoom >= 3;
      status.textContent = '';
    } catch (error) {
      fail(error);
    }
  }

  try {
    // Use PDF.js's in-page worker so embedded WebViews do not need blob workers.
    const pdfjs = globalThis.pdfjsLib;
    if (!pdfjs || !globalThis.pdfjsWorker?.WorkerMessageHandler) {
      const error = new Error('PDF.js did not initialize.');
      error.name = 'RendererInitializationError';
      throw error;
    }
    const data = Uint8Array.from(atob(${scriptValue(bytes)}), (character) => character.charCodeAt(0));
    pdf = await pdfjs.getDocument({
      data,
      isEvalSupported: false,
      isOffscreenCanvasSupported: false,
      isImageDecoderSupported: false,
      useWasm: false,
      useSystemFonts: true,
    }).promise;
    get('previous').onclick = () => { page--; render(); };
    get('next').onclick = () => { page++; render(); };
    get('out').onclick = () => { zoom = Math.max(0.5, zoom / 1.25); render(); };
    get('in').onclick = () => { zoom = Math.min(3, zoom * 1.25); render(); };
    await render();
  } catch (error) {
    fail(error);
  }
</script>
</html>`;
}
