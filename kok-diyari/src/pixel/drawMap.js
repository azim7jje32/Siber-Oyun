// Dünya haritası: 480x230 piksellik tuvale kodla çizilir, CSS ile büyütülür.
export const W = 480, H = 230

export default function drawMap(ctx, nodes, openCount) {
  let seed = 7
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
  const R = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), w, h) }
  const disc = (cx, cy, r, c) => { for (let y = -r; y <= r; y++) { const w = Math.floor(Math.sqrt(r * r - y * y)); R(cx - w, cy + y, w * 2 + 1, 1, c) } }

  // --- Gökyüzü
  ;['#090d16', '#0b1122', '#0f172a', '#15193a', '#1e1b4b', '#2a1f5e'].forEach((c, i) => R(0, i * 17, W, 18, c))
  for (let b = 1; b < 6; b++) for (let x = b % 2; x < W; x += 2) R(x, b * 17 - 1, 1, 1, ['', '#0b1122', '#0f172a', '#15193a', '#1e1b4b', '#2a1f5e'][b])
  for (let i = 0; i < 110; i++) R(rnd() * W, rnd() * 80, 1, 1, ['#f1f5f9', '#94a3b8', '#a855f7'][(rnd() * 3) | 0])
  for (let y = -10; y <= 10; y++) for (let x = -10; x <= 10; x++) if (x * x + y * y <= 100 && (x - 5) ** 2 + (y + 3) ** 2 > 72) R(60 + x, 24 + y, 1, 1, '#f5e6a8')

  // --- Uzak dağlar
  const ridge = (base, amp, f, c) => { for (let x = 0; x < W; x++) { const y = base - Math.abs(((x * f) % 2) - 1) * amp - Math.sin(x / 23) * 5; R(x, y, 1, H, c) } }
  ridge(104, 34, 0.021, '#1b1a44'); ridge(110, 20, 0.037, '#16183a')

  // --- Zemin: dört bölge
  const ground = [['#14432f', '#1a5a3c', '#0f3324'], ['#0c3a3a', '#124f4a', '#092b2d'], ['#2a2858', '#383576', '#1e1d45'], ['#34182f', '#4a2140', '#251024']]
  const zoneAt = (x, y) => { const j = x + Math.sin(y / 9) * 7; return j < 122 ? 0 : j < 240 ? 1 : j < 362 ? 2 : 3 }
  const top = (x) => 106 + Math.sin(x / 31) * 4
  for (let x = 0; x < W; x++) for (let y = top(x) | 0; y < H; y++) R(x, y, 1, 1, ground[zoneAt(x, y)][y < top(x) + 2 ? 1 : 0])
  for (let i = 0; i < 900; i++) { const x = rnd() * W | 0, y = top(x) + 4 + rnd() * (H - 110) | 0; R(x, y, 2, 1, ground[zoneAt(x, y)][1 + (rnd() * 2 | 0)]) }

  // --- Patika
  const pts = [[-12, 190], ...nodes, [492, 200]]
  const curve = []
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1], bend = i % 2 ? 14 : -10
    for (let t = 0; t < 1; t += 0.012) curve.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + Math.sin(t * Math.PI) * bend, i])
  }
  curve.forEach(([x, y]) => disc(x | 0, (y | 0) + 1, 6, '#2b1a14'))
  curve.forEach(([x, y]) => disc(x | 0, y | 0, 5, '#7a5230'))
  curve.forEach(([x, y]) => R(x - 3 + rnd() * 7, y - 3 + rnd() * 6, 2, 1, rnd() > 0.5 ? '#9a6b3f' : '#5f3f26'))

  // --- Köy
  const house = (x, y, w, roof) => {
    R(x - 1, y + 19, w + 4, 2, '#0a241a'); R(x, y, w, 19, '#c9a479'); R(x + w - 3, y, 3, 19, '#9c7a55')
    R(x, y, w, 1, '#5b3826'); R(x + (w >> 1) - 1, y, 2, 19, '#8a6544')
    for (let i = 0; i < 11; i++) R(x - 4 + i, y - i - 1, w + 8 - i * 2, 1, i % 3 === 2 ? roof[1] : roof[0])
    R(x + w - 7, y - 14, 4, 8, '#6b7280'); R(x + w - 6, y - 19, 2, 3, '#475569'); R(x + w - 4, y - 24, 2, 3, '#334155')
    R(x + 3, y + 5, 5, 5, '#5b3826'); R(x + 4, y + 6, 3, 3, '#fde047')
    R(x + w - 9, y + 8, 6, 11, '#5b3826'); R(x + w - 5, y + 13, 1, 1, '#eab308')
  }
  house(10, 112, 24, ['#a855f7', '#6b21a8']); house(44, 101, 26, ['#dc4c3e', '#93281f']); house(90, 116, 22, ['#eab308', '#a16207'])
  // değirmen
  R(104, 88, 12, 20, '#b8ad9c'); R(112, 88, 4, 20, '#8f8575'); R(102, 85, 16, 4, '#7c2d12'); R(105, 81, 10, 4, '#9a3412')
  for (let i = 2; i < 14; i++) { R(110 + i, 92 - i, 2, 2, '#f1e3c4'); R(110 - i, 92 - i, 2, 2, '#f1e3c4'); R(110 + i, 92 + i, 2, 2, '#f1e3c4'); R(110 - i, 92 + i, 2, 2, '#f1e3c4') }
  R(109, 91, 4, 4, '#5b3826')
  // kuyu, çit, tarla
  R(24, 168, 14, 7, '#64748b'); R(26, 169, 10, 3, '#0f172a'); R(25, 158, 1, 11, '#8a6544'); R(36, 158, 1, 11, '#8a6544'); R(22, 155, 18, 3, '#93281f')
  for (let x = 78; x < 116; x += 6) { R(x, 200, 2, 8, '#8a6544'); R(x, 202, 7, 1, '#a0623a') }
  for (let y = 212; y < 226; y += 5) for (let x = 78; x < 118; x += 5) { R(x, y, 3, 2, '#22c55e'); R(x + 1, y - 2, 1, 2, '#eab308') }

  // --- Orman
  const pine = (x, y, s, lit) => {
    R(x - 1, y - 3, 3, 5, '#4a2f1d'); R(x - s, y + 1, s * 2 + 1, 1, '#06201f')
    for (let k = 0; k < 3; k++) for (let i = 0; i < s; i++) { const w = i + 2 - k; if (w > 0) { R(x - w, y - 3 - k * (s * 0.7) - (s - i) + 1, w * 2 + 1, 1, '#14715a'); R(x + 1, y - 3 - k * (s * 0.7) - (s - i) + 1, w, 1, '#0d5145') } }
    if (lit) R(x, y - 5 - s * 2.5, 2, 2, '#4ade80')
  }
  const trees = [[130, 122], [146, 116], [163, 122], [181, 115], [199, 121], [216, 116], [232, 124], [138, 140], [156, 144], [206, 143], [224, 148], [146, 212], [170, 220], [198, 214], [222, 221]]
  trees.forEach(([x, y], i) => pine(x, y, 9 + (i % 3), i < 7))
  // ağ bağlantıları: ağaç tepeleri arasında paketler
  for (let i = 0; i < 6; i++) { const [ax, ay] = trees[i], [bx, by] = trees[i + 1]; for (let t = 0; t <= 1; t += 0.12) R(ax + (bx - ax) * t, ay + (by - ay) * t - 30 + Math.sin(t * Math.PI) * 5, 1, 1, '#4ade80') }

  // --- Kale
  const tower = (x, y, w, h) => { R(x, y, w, h, '#7a78ad'); R(x + w - 4, y, 4, h, '#55538a'); R(x, y, 2, h, '#9a98cc'); for (let i = 0; i < w; i += 6) R(x + i, y - 4, 4, 4, '#7a78ad'); R(x + (w >> 1) - 1, y + 8, 3, 6, '#fde047') }
  R(262, 92, 78, 46, '#67659c'); for (let i = 0; i < 78; i += 6) R(262 + i, 88, 4, 4, '#67659c')
  for (let y = 96; y < 136; y += 6) for (let x = 264 + (y % 12); x < 338; x += 14) R(x, y, 6, 1, '#504e82')
  tower(254, 78, 18, 62); tower(332, 78, 18, 62); tower(290, 56, 24, 60)
  R(301, 40, 1, 14, '#cbd5e1'); R(302, 40, 11, 7, '#a855f7'); R(304, 42, 3, 3, '#eab308')
  R(292, 116, 20, 24, '#2a2858'); R(294, 112, 16, 4, '#2a2858'); R(299, 122, 6, 6, '#eab308'); R(301, 128, 2, 7, '#eab308')
  R(252, 139, 100, 3, '#1a1940')
  for (let i = 0; i < 9; i++) { const x = 250 + i * 12, y = 204 + (i % 3) * 6; R(x, y, 5, 3, '#55538a'); R(x, y, 4, 1, '#7a78ad') }

  // --- Zindan
  for (let i = 0; i < 44; i++) { const w = 92 - Math.abs(i - 44) * 0.9 + Math.sin(i) * 4 | 0; R(418 - w / 2, 98 + i, w, 1, i % 5 ? '#4d2648' : '#5c2f55') }
  for (let i = 0; i < 18; i++) R(398 + rnd() * 2 + (18 - i) * 0.5, 80 + i, 40 - (18 - i), 1, '#4d2648')
  disc(418, 122, 17, '#1a0816'); R(401, 122, 35, 20, '#1a0816')
  ;[[408, 120], [424, 120]].forEach(([x, y]) => { R(x, y, 5, 4, '#ef4444'); R(x + 1, y + 1, 2, 2, '#fde047') })
  for (let x = 403; x < 434; x += 5) { R(x, 136, 3, 6, '#e2d5c0'); R(x + 1, 134, 1, 2, '#e2d5c0') }
  for (let i = 0; i < 18; i++) { R(384 + i, 98 + i * 0.6, 1, 1, '#cbd5e1'); R(384 + i * 0.4, 98 + i, 1, 1, '#cbd5e1'); if (i % 5 === 4) for (let t = 0; t <= 1; t += 0.2) R(384 + i + (i * 0.4 - i) * t, 98 + i * 0.6 + (i - i * 0.6) * t, 1, 1, '#94a3b8') }
  ;[[380, 140], [456, 140]].forEach(([x, y]) => { R(x, y, 2, 12, '#5b3826'); R(x - 1, y - 5, 4, 5, '#f97316'); R(x, y - 4, 2, 3, '#fde047') })
  for (let i = 0; i < 10; i++) { const x = 374 + rnd() * 98, y = 204 + rnd() * 20; R(x, y, 6, 3, '#5c2f55'); R(x + 1, y - 2, 3, 2, '#6e3a66') }

  // --- Kilitli bölgelerin üstüne sis
  const edge = [122, 240, 362, 480][openCount - 1] ?? W
  for (let x = edge - 8; x < W; x++) for (let y = 34; y < H; y++) {
    const d = x - edge + Math.sin(y / 9) * 7
    if (d < 0 || (d < 8 && (x + y) % 2)) continue
    if (y < 44 && (x + y) % 2) continue
    R(x, y, 1, 1, (x + y) % 2 ? 'rgba(9,13,22,.62)' : 'rgba(12,16,36,.42)')
  }
}
