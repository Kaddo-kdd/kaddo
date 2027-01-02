'use strict'
// Generate packages/desktop/assets/icon.ico from the Kaddo brand SVG, using
// Electron's Chromium to rasterize the vector crisply at each icon size (no
// image libraries needed). Draws the SVG to a <canvas> and exports PNG with
// alpha via toDataURL. Run: electron scripts/gen-icon.cjs
const { app, BrowserWindow } = require('electron')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')

// Kaddo brand icon source (navy rounded square + white eye + amber pupil).
const SVG = path.resolve(__dirname, '..', 'assets', 'icon-source.svg')
const OUT_DIR = path.resolve(__dirname, '..', 'assets')
const SIZES = [16, 24, 32, 48, 64, 128, 256]

function writeHtml(svgB64) {
  const html = `<!doctype html><meta charset="utf-8"><body style="margin:0">
<img id="g" src="data:image/svg+xml;base64,${svgB64}">
<script>
  const img = document.getElementById('g');
  window.__ready = new Promise((res) => {
    if (img.complete && img.naturalWidth) res(true);
    else { img.onload = () => res(true); img.onerror = () => res(false); }
  });
  window.render = function (size) {
    const c = document.createElement('canvas');
    c.width = size; c.height = size;
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, size, size);
    const pad = size * 0.07, maxW = size - 2 * pad, maxH = size - 2 * pad;
    const iw = img.naturalWidth || 48, ih = img.naturalHeight || 46;
    const s = Math.min(maxW / iw, maxH / ih), w = iw * s, h = ih * s;
    ctx.drawImage(img, (size - w) / 2, (size - h) / 2, w, h);
    return c.toDataURL('image/png');
  };
</script></body>`
  const file = path.join(os.tmpdir(), 'kaddo-gen-icon.html')
  fs.writeFileSync(file, html)
  return file
}

/** Assemble a Vista+ ICO whose entries are PNG-encoded images. */
function buildIco(pngs) {
  const count = pngs.length
  const header = Buffer.alloc(6)
  header.writeUInt16LE(1, 2) // type = icon
  header.writeUInt16LE(count, 4)
  const dir = Buffer.alloc(count * 16)
  let offset = 6 + count * 16
  pngs.forEach((p, i) => {
    const d = i * 16
    dir.writeUInt8(p.size >= 256 ? 0 : p.size, d + 0)
    dir.writeUInt8(p.size >= 256 ? 0 : p.size, d + 1)
    dir.writeUInt16LE(1, d + 4) // color planes
    dir.writeUInt16LE(32, d + 6) // bits per pixel
    dir.writeUInt32LE(p.buf.length, d + 8)
    dir.writeUInt32LE(offset, d + 12)
    offset += p.buf.length
  })
  return Buffer.concat([header, dir, ...pngs.map((p) => p.buf)])
}

app.whenReady().then(async () => {
  try {
    const svgB64 = fs.readFileSync(SVG).toString('base64')
    fs.mkdirSync(OUT_DIR, { recursive: true })
    const file = writeHtml(svgB64)

    const win = new BrowserWindow({ width: 300, height: 300, show: false })
    await win.loadFile(file)
    const ok = await win.webContents.executeJavaScript('window.__ready')
    if (!ok) throw new Error('SVG failed to load into the canvas')

    const pngs = []
    for (const size of SIZES) {
      const durl = await win.webContents.executeJavaScript(`window.render(${size})`)
      pngs.push({ size, buf: Buffer.from(durl.split(',')[1], 'base64') })
    }
    win.destroy()

    fs.writeFileSync(path.join(OUT_DIR, 'icon.ico'), buildIco(pngs))
    fs.writeFileSync(path.join(OUT_DIR, 'icon-256.png'), pngs[pngs.length - 1].buf)
    process.stdout.write('__ICON__ok sizes=' + SIZES.join(',') + '\n')
    app.exit(0)
  } catch (err) {
    process.stdout.write('__ICON__err ' + (err && err.message ? err.message : err) + '\n')
    app.exit(1)
  }
})
