// Barcode-Erkennung über Kamera oder Foto. Ruft onCode(nummer) auf, meldet Text über say().
const Scan = (onCode, say) => {
  const $ = i => document.getElementById(i);
  const valid = c => /^\d{8}$|^\d{12,14}$/.test(c) && [...c].reverse().reduce((s, d, i) => s + d * (i % 2 ? 3 : 1), 0) % 10 === 0;
  let reader = null, native = null, stream = null, run = 0;
  try {
    const Z = ZXing, F = Z.BarcodeFormat, r = new Z.MultiFormatReader();
    r.setHints(new Map([[Z.DecodeHintType.POSSIBLE_FORMATS, [F.EAN_13, F.EAN_8, F.UPC_A]], [Z.DecodeHintType.TRY_HARDER, true]]));
    reader = c => { try { return r.decodeWithState(new Z.BinaryBitmap(new Z.HybridBinarizer(new Z.HTMLCanvasElementLuminanceSource(c)))).getText() } catch { return null } };
  } catch {}
  (async () => { try { const f = await BarcodeDetector.getSupportedFormats(); if (f.includes('ean_13')) native = new BarcodeDetector({formats: ['ean_13', 'ean_8', 'upc_a'].filter(x => f.includes(x))}) } catch {} })();
  async function decode(cv) {
    if (native) try { const r = await native.detect(cv); if (r[0] && valid(r[0].rawValue)) return r[0].rawValue } catch {}
    const t = reader?.(cv); return t && valid(t) ? t : null;
  }
  const cv = document.createElement('canvas'), cx = cv.getContext('2d', {willReadFrequently: true});
  function paint(src, x, y, w, h, W, turn) {
    const k = Math.min(1, W / w), dw = Math.round(w * k), dh = Math.round(h * k);
    cv.width = turn ? dh : dw; cv.height = turn ? dw : dh;
    if (turn) { cx.translate(dh, 0); cx.rotate(Math.PI / 2) }
    cx.drawImage(src, x, y, w, h, 0, 0, dw, dh); return cv;
  }
  function halt() { run++; stream?.getTracks().forEach(t => t.stop()); stream = null; $('vid').srcObject = null; $('view').hidden = true; $('start').disabled = false }
  async function loop(id) {
    let last = null; const v = $('vid');
    while (id === run) {
      if (v.videoWidth) {
        // Sichtbarer Ausschnitt (object-fit: cover), davon die Rahmenmitte mit etwas Rand
        const k = Math.max(v.clientWidth / v.videoWidth, v.clientHeight / v.videoHeight), w = v.clientWidth / k, h = v.clientHeight / k;
        const c = await decode(paint(v, (v.videoWidth - w * .94) / 2, (v.videoHeight - h * .6) / 2, w * .94, h * .6, 1100));
        if (id !== run) return;
        if (c && c === last) { halt(); navigator.vibrate?.(60); onCode(c); return } // zweimal gleich gelesen
        if (c) last = c;
      }
      await new Promise(r => setTimeout(r, 90));
    }
  }
  $('stop').onclick = () => { halt(); say('') };
  $('start').onclick = async () => {
    $('start').disabled = true; say('Kamera wird geöffnet …');
    try {
      const s = await navigator.mediaDevices.getUserMedia({audio: false, video: {facingMode: {ideal: 'environment'}, width: {ideal: 1920}, height: {ideal: 1080}}});
      stream = s; const v = $('vid'); v.srcObject = s; $('view').hidden = false; await v.play();
      const tr = s.getVideoTracks()[0], cap = tr.getCapabilities?.() || {}; let on = false;
      if (cap.focusMode?.includes('continuous')) tr.applyConstraints({advanced: [{focusMode: 'continuous'}]}).catch(() => {});
      $('torch').hidden = !cap.torch; $('torch').onclick = () => tr.applyConstraints({advanced: [{torch: on = !on}]}).catch(() => {});
      say('Barcode in den Rahmen halten, etwa 15 cm Abstand.'); loop(++run);
    } catch (e) {
      halt();
      say(e.name === 'NotFoundError' ? 'Keine Kamera gefunden. Tippe die Nummer ins Suchfeld.' : e.name === 'NotAllowedError' || !navigator.mediaDevices ? 'Die Live-Kamera ist hier nicht freigegeben. Gerade erlaubt? Dann nochmal tippen. Sonst nimm „Barcode fotografieren“ oder öffne die Seite im Browser.' : 'Die Kamera ließ sich nicht starten. Nimm „Barcode fotografieren“.');
    }
  };
  document.addEventListener('visibilitychange', () => { if (document.hidden && stream) { halt(); say('Kamera pausiert.') } });
  async function picture(file) { const i = new Image(), u = URL.createObjectURL(file); try { i.src = u; await i.decode(); return i } finally { setTimeout(() => URL.revokeObjectURL(u), 5000) } }
  $('shot').onchange = async e => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return; halt(); say('Barcode wird gesucht …');
    try {
      const p = await picture(f), W = p.naturalWidth, H = p.naturalHeight;
      for (const turn of [false, true]) for (const [z, w] of [[1, 1000], [1, 1800], [.6, 1200], [.35, 1200], [1, 600]]) {
        const c = await decode(paint(p, W * (1 - z) / 2, H * (1 - z) / 2, W * z, H * z, w, turn));
        if (c) return onCode(c);
        await new Promise(r => setTimeout(r));
      }
      say('Kein Barcode erkannt. Geh näher heran, vermeide Spiegelungen oder tippe die Nummer ins Suchfeld.');
    } catch { say('Das Bild ließ sich nicht öffnen.') }
  };
  return {valid, halt, picture};
};
