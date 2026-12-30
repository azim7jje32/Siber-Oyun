// Dosyasız 8-bit sesler (Web Audio).
let ctx
const TUNES = {
  step: [[660, 0], [880, 0.08]],
  error: [[160, 0], [120, 0.09]],
  open: [[440, 0], [554, 0.07]],
  win: [[523, 0], [659, 0.1], [784, 0.2], [1047, 0.3], [784, 0.42], [1047, 0.52]],
}
export function play(name, on) {
  if (!on) return
  try {
    ctx ??= new AudioContext()
    if (ctx.state === 'suspended') ctx.resume()
    for (const [f, at] of TUNES[name]) {
      const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + at
      o.type = 'square'; o.frequency.value = f
      g.gain.setValueAtTime(0.04, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.14)
      o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + 0.15)
    }
  } catch { /* ses yoksa sessiz devam */ }
}
