// Kripto Kalesi komutları: base64, tr, sha256sum, wc, john, openssl, gpg.
// Gerçek şifreleme yapılmaz: şifreli dosyalar düz metnini ve anahtarını dosya düğümünde saklar
// (sealed: openssl, pgp: gpg), komut doğru anahtarı görünce metni açar. sha256 ise gerçektir.

const text = (t, extra) => ({ kind: 'text', text: t, ...extra })
const err = (t) => ({ kind: 'err', text: t })
const tip = (t) => ({ kind: 'tip', text: t })
const usage = (t) => ({ out: [tip(t)] })
const lines = (s) => (s.endsWith('\n') ? s.slice(0, -1) : s).split('\n')

// ---------------------------------------------------------------- gerçek SHA-256
const K = [], H0 = []
for (let c = 2, n = 0; n < 64; c++) {
  let prime = true
  for (let d = 2; d * d <= c; d++) if (c % d === 0) { prime = false; break }
  if (!prime) continue
  if (n < 8) H0[n] = (Math.sqrt(c) * 2 ** 32) | 0
  K[n++] = (Math.cbrt(c) * 2 ** 32) | 0
}
export function sha256(str) {
  const b = new TextEncoder().encode(str), len = b.length, total = ((len + 72) >> 6) << 6
  const m = new Uint8Array(total); m.set(b); m[len] = 0x80
  const dv = new DataView(m.buffer)
  dv.setUint32(total - 4, (len * 8) >>> 0); dv.setUint32(total - 8, Math.floor((len * 8) / 2 ** 32))
  const h = H0.slice(), w = new Int32Array(64), rot = (x, n) => (x >>> n) | (x << (32 - n))
  for (let o = 0; o < total; o += 64) {
    for (let i = 0; i < 16; i++) w[i] = dv.getInt32(o + i * 4)
    for (let i = 16; i < 64; i++) {
      const a = w[i - 15], z = w[i - 2]
      w[i] = (w[i - 16] + (rot(a, 7) ^ rot(a, 18) ^ (a >>> 3)) + w[i - 7] + (rot(z, 17) ^ rot(z, 19) ^ (z >>> 10))) | 0
    }
    let [A, B, C, D, E, F, G, H] = h
    for (let i = 0; i < 64; i++) {
      const t1 = (H + (rot(E, 6) ^ rot(E, 11) ^ rot(E, 25)) + ((E & F) ^ (~E & G)) + K[i] + w[i]) | 0
      const t2 = ((rot(A, 2) ^ rot(A, 13) ^ rot(A, 22)) + ((A & B) ^ (A & C) ^ (B & C))) | 0
      H = G; G = F; F = E; E = (D + t1) | 0; D = C; C = B; B = A; A = (t1 + t2) | 0
    }
    ;[A, B, C, D, E, F, G, H].forEach((v, i) => (h[i] = (h[i] + v) | 0))
  }
  return h.map((x) => (x >>> 0).toString(16).padStart(8, '0')).join('')
}

export function b64enc(s) {
  let bin = ''
  for (const x of new TextEncoder().encode(s)) bin += String.fromCharCode(x)
  return btoa(bin)
}
export function b64dec(s) {
  const bin = atob(s.replace(/\s+/g, ''))
  return new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)))
}
export const wrap = (s, n = 64) => s.match(new RegExp(`.{1,${n}}`, 'g'))?.join('\n') ?? ''
export const rot13 = (s) => s.replace(/[a-z]/gi, (c) => String.fromCharCode((c <= 'Z' ? 65 : 97) + ((c.toLowerCase().charCodeAt(0) - 84) % 26)))

// Şifreli dosyanın ekranda görünen anlamsız hali
export const sealText = (key, plain) => 'Salted__' + wrap(b64enc(sha256(key + '|' + plain) + sha256(plain)).replace(/=/g, ''), 48)
export const pgpText = (who, plain) => `-----BEGIN PGP MESSAGE-----\n${wrap(b64enc(sha256(who + plain)), 48)}\n-----END PGP MESSAGE-----`

function expand(set) {
  const out = []
  for (let i = 0; i < set.length; i++) {
    if (set[i + 1] === '-' && i + 2 < set.length) {
      const a = set.charCodeAt(i), b = set.charCodeAt(i + 2)
      if (a > b) return { error: `tr: range-endpoints of '${set.slice(i, i + 3)}' are in reverse collating sequence order` }
      for (let c = a; c <= b && out.length < 4000; c++) out.push(String.fromCharCode(c))
      i += 2
    } else out.push(set[i])
  }
  return { chars: out }
}

export const CRYPTO_HELP = [
  ['base64', 'kodla; -d ile çöz'], ['tr', "harf değiştir: ... | tr 'a-z' 'b-za'"], ['sha256sum', 'parmak izi; -c ile listeye karşı kontrol'],
  ['wc -l', 'satır say'], ['john', 'özeti sözlükle kır'], ['openssl rand', 'rastgele parola üret'], ['openssl enc', 'ortak anahtarla şifrele/çöz'], ['gpg', 'açık anahtarla şifrele, imza doğrula'],
]

export function makeCrypto({ lookup, normalize, write, fail }) {
  // Bir dosyayı okur. Sorun varsa { out } döner.
  const read = (state, cmd, arg) => {
    const path = normalize(state.cwd, arg)
    const { node, locked, error } = lookup(state, path)
    if (error || locked) return { out: fail(cmd, arg, error ?? 'denied') }
    if (node.type === 'dir') return { out: [err(`${cmd}: ${arg}: Is a directory`)] }
    return { node, path }
  }
  // Yazılacak yerin klasörü var mı?
  const canWrite = (state, cmd, arg) => {
    const path = normalize(state.cwd, arg)
    const parent = lookup(state, normalize(path, '..'))
    if (parent.error || parent.locked || parent.node.type !== 'dir') return { out: fail(cmd, arg, parent.locked ? 'denied' : parent.error ?? 'notdir') }
    if (lookup(state, path).node?.type === 'dir') return { out: [err(`${cmd}: ${arg}: Is a directory`)] }
    return { path }
  }
  // Dosyalardan ya da borudan gelen girdi
  const sources = (state, cmd, files, stdin) => {
    if (!files.length && stdin) return { list: [{ name: '-', text: stdin.raw }], out: [] }
    const list = [], out = []
    for (const f of files) { const r = read(state, cmd, f); if (r.out) out.push(...r.out); else list.push({ name: f, path: r.path, text: r.node.text, node: r.node }) }
    return { list, out }
  }

  return {
    base64(state, args, stdin) {
      const decode = args.some((a) => ['-d', '--decode', '-D'].includes(a))
      const bad = args.find((a) => a.startsWith('-') && !['-d', '--decode', '-D', '-w0', '-i'].includes(a))
      if (bad) return { out: [err(`base64: invalid option -- '${bad.replace(/^-+/, '')}'`), tip('Çözmek için: base64 -d dosya')] }
      const files = args.filter((a) => !a.startsWith('-'))
      if (!files.length && !stdin) return usage('Neyi kodlayalım? Örnek: base64 -d mesaj.txt ya da echo merhaba | base64')
      const { list, out } = sources(state, 'base64', files.slice(0, 1), stdin)
      if (!list.length) return { out }
      const src = list[0].text
      if (!decode) { const enc = b64enc(src); return { out: lines(wrap(enc, 76)).map((l) => text(l)), events: [{ type: 'base64', decode: false, text: enc }] } }
      let plain
      try { plain = b64dec(src) } catch { return { out: [err('base64: invalid input'), tip('Bu base64 değil. Base64 yalnızca harf, rakam, + / ve = içerir.')] } }
      return { out: lines(plain).map((l) => text(l)), events: [{ type: 'base64', decode: true, text: plain, path: list[0].path }] }
    },

    tr(state, args, stdin) {
      const del = args[0] === '-d', sets = args.filter((a, i) => !(i === 0 && del))
      if (!stdin) return usage("tr dosya okumaz, borudan beslenir. Örnek: cat dosya | tr 'a-z' 'A-Z'")
      if (!sets[0] || (!del && !sets[1])) return usage("İki harf kümesi gerek: tr 'abc' 'xyz'")
      const a = expand(sets[0]), b = del ? { chars: [] } : expand(sets[1])
      if (a.error || b.error) return { out: [err(a.error ?? b.error)] }
      const map = new Map()
      a.chars.forEach((c, i) => map.set(c, del ? '' : b.chars[Math.min(i, b.chars.length - 1)]))
      const res = [...stdin.raw].map((c) => (map.has(c) ? map.get(c) : c)).join('')
      return { out: res ? lines(res).map((l) => text(l)) : [], events: [{ type: 'tr', text: res }] }
    },

    sha256sum(state, args, stdin) {
      const check = args.some((a) => a === '-c' || a === '--check')
      const bad = args.find((a) => a.startsWith('-') && !['-c', '--check', '-b', '-t'].includes(a))
      if (bad) return { out: [err(`sha256sum: invalid option -- '${bad.replace(/^-+/, '')}'`), tip('Listeye göre kontrol için: sha256sum -c liste.sha256')] }
      const files = args.filter((a) => !a.startsWith('-'))
      if (!files.length && !stdin) return usage('Neyin parmak izini alalım? Örnek: sha256sum dosya.txt')
      if (!check) {
        const { list, out } = sources(state, 'sha256sum', files, stdin)
        const hashes = list.map((f) => ({ path: f.path ?? '-', hash: sha256(f.text) }))
        return { out: [...out, ...hashes.map((h, i) => text(`${h.hash}  ${list[i].name}`))], events: hashes.length ? [{ type: 'sha', hashes }] : [] }
      }
      const r = read(state, 'sha256sum', files[0] ?? '-')
      if (r.out) return { out: r.out }
      const ok = [], badList = [], out = []
      for (const row of r.node.text.split('\n')) {
        const m = row.match(/^([0-9a-fA-F]{64})\s+\*?(.+)$/)
        if (!m) continue
        const f = read(state, 'sha256sum', m[2].trim())
        if (f.out) { out.push(text(`${m[2]}: FAILED open or read`)); continue }
        const good = sha256(f.node.text) === m[1].toLowerCase()
        ;(good ? ok : badList).push(f.path)
        out.push(text(`${m[2]}: ${good ? 'OK' : 'FAILED'}`, good ? undefined : { mark: 'FAILED' }))
      }
      if (!ok.length && !badList.length) return { out: [err(`sha256sum: ${files[0]}: no properly formatted SHA256 checksum lines found`)] }
      if (badList.length) out.push(err(`sha256sum: WARNING: ${badList.length} computed checksum${badList.length > 1 ? 's' : ''} did NOT match`))
      return { out, events: [{ type: 'shacheck', ok, bad: badList }] }
    },

    wc(state, args, stdin) {
      const flags = args.filter((a) => a.startsWith('-')).join('').replace(/-/g, '')
      if (flags.replace(/[lwc]/g, '')) return { out: [err(`wc: invalid option -- '${flags.replace(/[lwc]/g, '')[0]}'`), tip('Satır saymak için: wc -l dosya')] }
      const files = args.filter((a) => !a.startsWith('-'))
      if (!files.length && !stdin) return usage('Neyi sayalım? Örnek: wc -l liste.txt')
      const { list, out } = sources(state, 'wc', files, stdin)
      const events = []
      for (const f of list) {
        const n = f.name === '-' ? (f.text.match(/\n/g) ?? []).length : f.text ? f.text.split('\n').length : 0
        const cols = { l: n, w: f.text.split(/\s+/).filter(Boolean).length, c: new TextEncoder().encode(f.text).length }
        const pick = flags ? [...'lwc'].filter((k) => flags.includes(k)) : ['l', 'w', 'c']
        out.push(text(`${pick.map((k) => String(cols[k]).padStart(5)).join(' ')}${f.name === '-' ? '' : ' ' + f.name}`))
        events.push({ type: 'wc', path: f.path, lines: n })
      }
      return { out, events }
    },

    john(state, args) {
      let words = null
      const files = []
      for (let i = 0; i < args.length; i++) {
        const a = args[i]
        if (/^--?w(ordlist)?=/.test(a)) words = a.slice(a.indexOf('=') + 1)
        else if (a === '--wordlist' || a === '-w') words = args[++i] ?? ''
        else if (/^--format=/.test(a) || a === '--show') continue
        else if (a.startsWith('-')) return { out: [err(`Unknown option: "${a}"`), tip('Örnek: john --wordlist=sozluk.txt ozet.txt')] }
        else files.push(a)
      }
      if (!files.length) return usage('Hangi özet dosyasını kıralım? Örnek: john --wordlist=sozluk.txt ozet.txt')
      if (!words) return usage('john’a bir sözlük ver: john --wordlist=sozluk.txt ozet.txt')
      const w = read(state, 'john', words)
      if (w.out) return { out: w.out }
      const h = read(state, 'john', files[0])
      if (h.out) return { out: h.out }
      const targets = h.node.text.split('\n').map((l) => l.trim().match(/^([^:\s]+):([0-9a-fA-F]{64})$/)).filter(Boolean)
      if (!targets.length) return { out: [text('No password hashes loaded (see FAQ)'), tip('Bu dosyada özet yok. Satırlar kullanici:özet biçiminde olmalı.')] }
      const table = new Map(w.node.text.split('\n').map((x) => [sha256(x), x]))
      const cracked = [], missed = []
      for (const [, user, hash] of targets) {
        const pw = table.get(hash.toLowerCase())
        if (pw !== undefined) cracked.push({ user, pw }); else missed.push(user)
      }
      const out = [text(`Loaded ${targets.length} password hash${targets.length > 1 ? 'es' : ''} (Raw-SHA256)`), ...cracked.map((c) => text(`${c.pw.padEnd(16)} (${c.user})`, { mark: c.pw })),
        text(`${cracked.length}g 0:00:00:01 DONE (${table.size} words)`)]
      if (missed.length) out.push(tip(`${missed.join(', ')} kırılamadı: parolası bu sözlükte yok.`))
      return { state: { ...state, pot: { ...state.pot, ...Object.fromEntries(cracked.map((c) => [c.user, c.pw])) } }, out, events: [{ type: 'john', cracked, missed }] }
    },

    openssl(state, [sub, ...args]) {
      if (sub === 'rand') {
        const kind = args.find((a) => a === '-base64' || a === '-hex'), n = parseInt(args.find((a) => /^\d+$/.test(a)))
        if (!n || n < 1 || n > 64) return usage('Kaç baytlık rastgelelik? Örnek: openssl rand -base64 16')
        const bytes = new Uint8Array(n)
        if (globalThis.crypto?.getRandomValues) globalThis.crypto.getRandomValues(bytes)
        else bytes.forEach((_, i) => (bytes[i] = (Math.random() * 256) | 0))
        if (!kind) return usage('Ham baytlar ekranda okunmaz. Biçim seç: -base64 ya da -hex')
        const t = kind === '-hex' ? [...bytes].map((x) => x.toString(16).padStart(2, '0')).join('') : btoa(String.fromCharCode(...bytes))
        return { out: [text(t)], events: [{ type: 'rand', text: t }] }
      }
      if (sub !== 'enc') return usage('Burada kullanabileceklerin: openssl rand ve openssl enc')
      let decrypt = false, cipher = false, pbkdf2 = false, inName = null, outName = null, key = null
      for (let i = 0; i < args.length; i++) {
        const a = args[i]
        if (a === '-d') decrypt = true
        else if (a === '-e') decrypt = false
        else if (/^-aes-(128|192|256)-(cbc|ctr|gcm)$/.test(a) || a === '-chacha20') cipher = true
        else if (a === '-pbkdf2' || a === '-salt' || a === '-a' || a === '-base64') pbkdf2 ||= a === '-pbkdf2'
        else if (a === '-in') inName = args[++i] ?? ''
        else if (a === '-out') outName = args[++i] ?? ''
        else if (a === '-k') key = args[++i] ?? ''
        else if (a === '-pass') key = (args[++i] ?? '').replace(/^pass:/, '')
        else return { out: [err(`enc: Unknown option: ${a}`), tip('Örnek: openssl enc -d -aes-256-cbc -pbkdf2 -in dosya.enc -k parola')] }
      }
      if (!cipher) return usage('Hangi şifre? Örnek: -aes-256-cbc')
      if (!inName) return usage('Hangi dosya? -in dosya')
      if (!key) return usage('Parola ver: -k parola')
      const src = read(state, 'enc', inName)
      if (src.out) return { out: src.out }
      const warn = pbkdf2 ? [] : [tip('Uyarı: -pbkdf2 eklemeyi unutma; parolayı daha sağlam anahtara çevirir.')]
      let dest = null
      if (outName) { dest = canWrite(state, 'enc', outName); if (dest.out) return { out: dest.out } }
      if (decrypt) {
        const s = src.node.sealed
        if (!s) return { out: [err('bad magic number'), tip('Bu dosya openssl ile şifrelenmemiş.')] }
        if (s.key !== key) return { out: [err('bad decrypt'), tip('Yanlış parola: kilit açılmadı.')], events: [{ type: 'decrypt', path: src.path, ok: false }] }
        const events = [{ type: 'decrypt', path: src.path, ok: true, text: s.text }]
        if (dest) return { state: write(state, dest.path, { type: 'file', text: s.text, mode: 0o644 }), out: warn, events }
        return { out: [...warn, ...lines(s.text).map((l) => text(l))], events }
      }
      if (!dest) return usage('Şifreli çıktı ekranda okunmaz. Dosyaya yaz: -out dosya.enc')
      return {
        state: write(state, dest.path, { type: 'file', text: sealText(key, src.node.text), mode: 0o644, sealed: { key, text: src.node.text } }),
        out: warn, events: [{ type: 'encrypt', path: src.path, out: dest.path }],
      }
    },

    gpg(state, args) {
      let mode = null, to = null, outName = null
      const files = []
      for (let i = 0; i < args.length; i++) {
        const a = args[i]
        if (['--list-keys', '-k', '--list-public-keys', '--list-secret-keys', '-K'].includes(a)) mode = 'list'
        else if (a === '--import') mode = 'import'
        else if (a === '-e' || a === '--encrypt') mode = 'encrypt'
        else if (a === '-d' || a === '--decrypt') mode = 'decrypt'
        else if (a === '--verify') mode = 'verify'
        else if (a === '-r' || a === '--recipient') to = args[++i] ?? ''
        else if (a === '-er') { mode = 'encrypt'; to = args[++i] ?? '' }
        else if (a === '-o' || a === '--output') outName = args[++i] ?? ''
        else if (['-a', '--armor', '--batch', '--yes'].includes(a)) continue
        else if (a.startsWith('-')) return { out: [err(`gpg: invalid option "${a}"`), tip('Kullanabileceklerin: --list-keys, --import, -e -r, -d, --verify')] }
        else files.push(a)
      }
      const keys = state.gpg?.keys ?? []
      const find = (name) => keys.find((k) => k.name === name)
      if (mode === 'list') return { out: keys.flatMap((k) => [text(`${k.secret ? 'sec' : 'pub'}   ed25519  2026-12-01`), text(`uid   ${k.name}${k.secret ? '  (senin anahtarın, gizli parçası sende)' : ''}`)]), events: [{ type: 'gpglist' }] }
      if (!mode) return usage('Ne yapalım? gpg --list-keys, --import, -e -r alıcı dosya, -d dosya, --verify dosya')
      if (!files.length) return usage(`Hangi dosya? Örnek: gpg ${mode === 'encrypt' ? '-e -r baykus ' : '--' + mode + ' '}dosya`)
      const src = read(state, 'gpg', files[0])
      if (src.out) return { out: src.out }
      const n = src.node
      if (mode === 'import') {
        if (!n.pubkey) return { out: [err('gpg: no valid OpenPGP data found.'), tip('Bu bir açık anahtar dosyası değil.')] }
        const fresh = !find(n.pubkey.name)
        return {
          state: fresh ? { ...state, gpg: { keys: [...keys, { name: n.pubkey.name }] } } : state,
          out: [text(`gpg: key ${sha256(n.pubkey.name).slice(0, 16).toUpperCase()}: ${fresh ? `public key "${n.pubkey.name}" imported` : `"${n.pubkey.name}" not changed`}`)],
          events: [{ type: 'import', name: n.pubkey.name }],
        }
      }
      if (mode === 'encrypt') {
        if (!to) return usage('Kimin için şifreleyelim? -r alıcı')
        if (!find(to)) return { out: [err(`gpg: ${to}: skipped: No public key`), tip('Önce alıcının açık anahtarını içe aktar: gpg --import dosya.pub')], events: [{ type: 'nokey', name: to }] }
        const dest = canWrite(state, 'gpg', outName ?? files[0] + '.gpg')
        if (dest.out) return { out: dest.out }
        return { state: write(state, dest.path, { type: 'file', text: pgpText(to, n.text), mode: 0o644, pgp: { for: to, text: n.text } }), out: [], events: [{ type: 'encrypt', for: to, path: src.path, out: dest.path }] }
      }
      if (mode === 'decrypt') {
        if (!n.pgp) return { out: [err('gpg: no valid OpenPGP data found.'), tip('Bu dosya gpg ile şifrelenmemiş.')] }
        const k = find(n.pgp.for)
        if (!k?.secret) return { out: [text(`gpg: encrypted for "${n.pgp.for}"`), err('gpg: decryption failed: No secret key')], events: [{ type: 'pgpdecrypt', ok: false, path: src.path }] }
        const events = [{ type: 'pgpdecrypt', ok: true, path: src.path, text: n.pgp.text }]
        if (outName) { const dest = canWrite(state, 'gpg', outName); if (dest.out) return { out: dest.out }; return { state: write(state, dest.path, { type: 'file', text: n.pgp.text, mode: 0o644 }), out: [], events } }
        return { out: [text(`gpg: encrypted for "${n.pgp.for}"`), ...lines(n.pgp.text).map((l) => text(l))], events }
      }
      // verify
      if (!n.signed) return { out: [err('gpg: no signature found'), tip('Bu dosyada imza yok.')] }
      const { by, valid } = n.signed
      if (!find(by)) return { out: [text(`gpg: Signature made Tue 01 Dec 2026, key ${sha256(by).slice(0, 16).toUpperCase()}`), err("gpg: Can't check signature: No public key"), tip(`İmzacının (${by}) açık anahtarı sende yok. Önce --import.`)], events: [{ type: 'verify', path: src.path, checked: false }] }
      return {
        out: [text(`gpg: Signature made Tue 01 Dec 2026`), valid ? text(`gpg: Good signature from "${by}"`, { mark: 'Good signature' }) : err(`gpg: BAD signature from "${by}"`)],
        events: [{ type: 'verify', path: src.path, checked: true, valid, by }],
      }
    },
  }
}
