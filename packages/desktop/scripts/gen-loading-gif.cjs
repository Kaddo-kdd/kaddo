'use strict'
// Generate the installer loading animation frames with the Kaddo identity (eye +
// amber spinner on navy), using Electron's Chromium <canvas> — no image libs.
// Writes PNG frames to a directory; a separate ffmpeg step assembles the GIF that
// electron-winstaller shows while Squirrel installs the app (replaces the default
// green GIF). Run: electron scripts/gen-loading-gif.cjs <framesDir>
const { app, BrowserWindow } = require('electron')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')

const FRAMES_DIR = process.env.KADDO_GIF_FRAMES || path.join(os.tmpdir(), 'kaddo-gif-frames')
// Match the footprint of Squirrel's default install-spinner.gif (268x167): the
// install window sizes itself to the GIF.
const W = 268
const H = 167
const N = 30 // one full rotation

function writeHtml() {
  const html = `<!doctype html><meta charset="utf-8"><body style="margin:0">
<script>
  const W=${W}, H=${H};
  window.render = function (t) {
    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    const ctx = c.getContext('2d');
    // background (navy + faint amber glow)
    ctx.fillStyle = '#141b2d'; ctx.fillRect(0,0,W,H);
    const cyEye = 72;
    const g = ctx.createRadialGradient(W/2, cyEye, 12, W/2, cyEye, 150);
    g.addColorStop(0, 'rgba(244,185,66,0.12)'); g.addColorStop(1, 'rgba(244,185,66,0)');
    ctx.fillStyle = g; ctx.fillRect(0,0,W,H);
    const cx = W/2, cy = cyEye, s = 0.8;
    // eye
    ctx.save(); ctx.translate(cx - 50*s, cy - 50*s); ctx.scale(s, s);
    ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.strokeStyle = '#f8f6f0';
    ctx.lineWidth = 8;
    ctx.beginPath(); ctx.moveTo(7,50);
    ctx.bezierCurveTo(26,24,74,24,93,50); ctx.bezierCurveTo(74,76,26,76,7,50);
    ctx.closePath(); ctx.stroke();
    ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(50,50,20,0,2*Math.PI); ctx.stroke();
    ctx.fillStyle = '#f4b942'; ctx.beginPath(); ctx.arc(50,50,10,0,2*Math.PI); ctx.fill();
    ctx.restore();
    // spinner ring
    const R = 58;
    ctx.lineWidth = 3.5; ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(244,185,66,0.18)';
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, 2*Math.PI); ctx.stroke();
    const a0 = t*2*Math.PI - Math.PI/2, a1 = a0 + Math.PI*0.6;
    ctx.strokeStyle = '#f4b942';
    ctx.beginPath(); ctx.arc(cx, cy, R, a0, a1); ctx.stroke();
    // caption
    ctx.fillStyle = '#cdd4e1';
    ctx.font = '600 12px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Installing Kaddo Desktop\\u2026', cx, 150);
    return c.toDataURL('image/png');
  };
</script></body>`
  const file = path.join(os.tmpdir(), 'kaddo-gen-gif.html')
  fs.writeFileSync(file, html)
  return file
}

app.whenReady().then(async () => {
  try {
    fs.mkdirSync(FRAMES_DIR, { recursive: true })
    const win = new BrowserWindow({ width: W, height: H, show: false })
    await win.loadFile(writeHtml())
    for (let i = 0; i < N; i++) {
      const durl = await win.webContents.executeJavaScript(`window.render(${i / N})`)
      const buf = Buffer.from(durl.split(',')[1], 'base64')
      fs.writeFileSync(path.join(FRAMES_DIR, 'frame_' + String(i).padStart(3, '0') + '.png'), buf)
    }
    win.destroy()
    process.stdout.write('__GIF__frames=' + N + ' dir=' + FRAMES_DIR + '\n')
    app.exit(0)
  } catch (err) {
    process.stdout.write('__GIF__err ' + (err && err.message ? err.message : err) + '\n')
    app.exit(1)
  }
})
