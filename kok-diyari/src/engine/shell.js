// Sanal Linux kabuğu. Saf fonksiyonlardan oluşur: React bilmez, testleri tests/ altında.
// run(state, satır) -> { state, out, events }
//   out:    ekrana basılacak satırlar  { kind: 'text' | 'err' | 'tip' | 'good' | 'ls' | 'clear', ... }
//   events: derslerin dinlediği olaylar { type: 'ls' | 'cd' | 'cat' | 'find' | 'grep' | 'rm' | ..., path }
// Dosya sistemi değişmez (immutable) bir ağaçtır: her yazma komutu yeni ağaç üretir.

import { NET, NET_HELP, readPackets } from './net.js'
import { CRYPTO_HELP, makeCrypto } from './crypto.js'

export const dir = (children = {}, opts = {}) => ({ type: 'dir', children, mode: 0o755, ...opts })
export const file = (text = '', opts = {}) => ({ type: 'file', text, mode: 0o644, ...opts })

export const HOME = '/home/cirak'

export function createShell(home, start = HOME) {
  return {
    root: dir({ home: dir({ cirak: dir(home) }) }),
    cwd: start,
    keys: [],   // toplanan anahtarlar
    seen: {},   // yol -> 'ls' | 'all'
  }
}

// ---------------------------------------------------------------- yollar ve ağaç

const split = (path) => path.split('/').filter(Boolean)
const base = (path) => split(path).pop() ?? '/'
const join = (a, b) => (a === '/' ? '/' + b : `${a}/${b}`)
const within = (path, parent) => path === parent || path.startsWith(parent === '/' ? '/' : parent + '/')

export function normalize(cwd, path = '') {
  let p = path
  if (p === '~' || p.startsWith('~/')) p = HOME + p.slice(1)
  const parts = p.startsWith('/') ? [] : split(cwd)
  for (const s of p.split('/')) {
    if (!s || s === '.') continue
    if (s === '..') parts.pop()
    else parts.push(s)
  }
  return '/' + parts.join('/')
}

export const pretty = (path) => (within(path, HOME) ? '~' + path.slice(HOME.length) : path)

const isLocked = (state, node) => !!node.lock && !state.keys.includes(node.lock)

// Düğümü bulur. Aradaki kilitli klasörlerin içi görünmez.
export function lookup(state, path) {
  let node = state.root
  for (const s of split(path)) {
    if (node.type !== 'dir') return { error: 'notdir' }
    if (isLocked(state, node)) return { error: 'denied' }
    if (!Object.hasOwn(node.children, s)) return { error: 'missing' }
    node = node.children[s]
  }
  return { node, locked: isLocked(state, node) }
}

// Dersler için: kilitlere bakmadan düğümü getirir
export function peek(state, path) {
  let node = state.root
  for (const s of split(path)) {
    if (node.type !== 'dir' || !Object.hasOwn(node.children, s)) return null
    node = node.children[s]
  }
  return node
}

// node null ise siler
function put(root, parts, node) {
  if (!parts.length) return node
  const [head, ...rest] = parts
  const children = { ...root.children }
  if (rest.length) children[head] = put(children[head], rest, node)
  else if (node) children[head] = node
  else delete children[head]
  return { ...root, children }
}
const write = (state, path, node) => ({ ...state, root: put(state.root, split(path), node) })

export function entries(state, path, all) {
  const { node } = lookup(state, path)
  if (!node || node.type !== 'dir') return []
  return Object.entries(node.children)
    .filter(([n]) => all || !n.startsWith('.'))
    .sort(([a], [b]) => a.localeCompare(b, 'tr'))
    .map(([name, n]) => ({ name, dir: n.type === 'dir', exec: n.type === 'file' && !!(n.mode & 0o100), locked: isLocked(state, n) }))
}

// ---------------------------------------------------------------- çıktı yardımcıları

const text = (t, mark) => ({ kind: 'text', text: t, mark })
const err = (t) => ({ kind: 'err', text: t })
const tip = (t) => ({ kind: 'tip', text: t })
const good = (t) => ({ kind: 'good', text: t })

const fail = (cmd, arg, error) => ({
  missing: [err(`${cmd}: ${arg}: No such file or directory`), tip('Bu adda bir şey yok. ls yazıp doğru adı kontrol et.')],
  denied: [err(`${cmd}: ${arg}: Permission denied`), tip('Kapı kilitli: buraya girme iznin yok.')],
  notdir: [err(`${cmd}: ${arg}: Not a directory`), tip('Bu bir klasör değil, dosya. Dosyaların içine cat ile bakılır.')],
})[error]

export const modeText = (node) =>
  (node.type === 'dir' ? 'd' : '-') + [6, 3, 0].map((s) => 'rwx'.replace(/./g, (c, i) => ((node.mode >> s) & (4 >> i) ? c : '-'))).join('')

const size = (node) => (node.type === 'dir' ? 4096 : new TextEncoder().encode(node.text).length)

const globRe = (g, flags) => new RegExp('^' + g.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*+/g, '.*').replace(/\?/g, '.') + '$', flags)

// -a -rf gibi bayrakları ayırır. Tanınmayan bayrakta hata satırı döner.
function parse(cmd, args, allowed) {
  const flags = new Set(), rest = []
  let only = false
  for (const a of args) {
    if (a === '--') only = true
    else if (!only && /^-./.test(a)) for (const c of a.replace(/^--?/, '')) {
      if (!allowed.includes(c)) return { bad: { out: [err(`${cmd}: invalid option -- '${c}'`), tip(`Bu bayrak burada yok. ${allowed ? 'Kullanabileceklerin: ' + [...allowed].map((x) => '-' + x).join(' ') : 'Bayraksız dene.'}`)] } }
      flags.add(c)
    } else rest.push(a)
  }
  return { flags, rest }
}
const usage = (t) => ({ out: [tip(t)] })

// Hedef klasör mü, yeni ad mı? cp ve mv için ortak.
function target(state, cmd, dest, source, many) {
  const path = normalize(state.cwd, dest)
  const t = lookup(state, path)
  if (t.error === 'denied' || t.locked) return { out: fail(cmd, dest, 'denied') }
  if (t.node?.type === 'dir') return { path: join(path, base(source)) }
  if (many || dest.endsWith('/')) return { out: [err(`${cmd}: target '${dest}' is not a directory`), tip('Hedef klasör yok. Önce mkdir ile oluştur.')] }
  const parent = lookup(state, normalize(path, '..'))
  if (parent.node?.type !== 'dir' || parent.locked) return { out: fail(cmd, dest, parent.locked ? 'denied' : parent.error ?? 'notdir') }
  return { path }
}

function transfer(cmd, state, args) {
  const { flags, rest, bad } = parse(cmd, args, cmd === 'cp' ? 'rRaf' : 'f')
  if (bad) return bad
  if (rest.length < 2) return usage(`İki ad gerek: neyi, nereye. Örnek: ${cmd} eski.txt yeni.txt`)
  const dest = rest.at(-1), out = [], events = []
  for (const arg of rest.slice(0, -1)) {
    const from = normalize(state.cwd, arg)
    const { node, locked, error } = lookup(state, from)
    if (error || locked) { out.push(...fail(cmd, arg, error ?? 'denied')); continue }
    if (cmd === 'cp' && node.type === 'dir' && !['r', 'R', 'a'].some((f) => flags.has(f))) {
      out.push(err(`cp: -r not specified; omitting directory '${arg}'`), tip(`Klasör kopyalamak için: cp -r ${arg} ${dest}`)); continue
    }
    const t = target(state, cmd, dest, from, rest.length > 2)
    if (t.out) { out.push(...t.out); continue }
    if (t.path === from) { out.push(err(`${cmd}: '${arg}' and '${dest}' are the same file`)); continue }
    if (node.type === 'dir' && within(t.path, from)) { out.push(err(`${cmd}: cannot ${cmd === 'cp' ? 'copy' : 'move'} '${arg}' to a subdirectory of itself`)); continue }
    if (cmd === 'mv' && within(state.cwd, from)) { out.push(err(`mv: cannot move '${arg}': Device or resource busy`), tip('Şu an içinde durduğun klasörü taşıyamazsın.')); continue }
    const old = peek(state, t.path)
    if (old?.type === 'dir' && (node.type !== 'dir' || Object.keys(old.children).length)) { out.push(err(`${cmd}: cannot overwrite directory '${t.path}'`)); continue }
    state = write(state, t.path, node)
    if (cmd === 'mv') state = write(state, from, null)
    events.push({ type: cmd, path: from, to: t.path })
  }
  return { state, out, events }
}

// ---------------------------------------------------------------- komutlar

const HELP = [
  ['ls', 'etrafı göster (-a gizliler, -l ayrıntı)'],
  ['cd klasör', 'klasöre gir (cd .. geri çıkar)'],
  ['pwd', 'neredeyim?'],
  ['cat dosya', 'dosyayı oku'],
  ['find', 'dosya ara: find . -name ad'],
  ['grep', 'satır ara: grep kelime dosya'],
  ['mkdir', 'klasör oluştur'],
  ['touch', 'boş dosya oluştur'],
  ['cp', 'kopyala: cp neyi nereye'],
  ['mv', 'taşı, yeniden adlandır'],
  ['rm', 'sil (geri dönüşü yok!)'],
  ['chmod', 'izin ver: chmod +x betik.sh'],
  ['clear', 'ekranı temizle'],
]

const COMMANDS = {
  ls(state, args) {
    const { flags, rest, bad } = parse('ls', args, 'alh1')
    if (bad) return bad
    const all = flags.has('a'), long = flags.has('l'), out = [], events = []
    const show = (list) => {
      if (!long) return out.push({ kind: 'ls', items: list.map(({ node, ...i }) => i) })
      for (const { name, node } of list) out.push(text(`${modeText(node)}  cirak  ${String(size(node)).padStart(5)}  ${name}`))
    }
    for (const arg of rest.length ? rest : ['.']) {
      const path = normalize(state.cwd, arg)
      const { node, locked, error } = lookup(state, path)
      if (error || locked) {
        out.push(...fail('ls', arg, error ?? 'denied'))
        if (locked || error === 'denied') events.push({ type: 'denied', path })
        continue
      }
      if (node.type === 'file') { show([{ name: arg, node }]); events.push({ type: 'ls', path, all, long }); continue }
      if (rest.length > 1) out.push(text(`${arg}:`))
      let list = entries(state, path, all).map((e) => ({ ...e, node: node.children[e.name] }))
      if (all) list = [{ name: '.', dir: true, node }, { name: '..', dir: true, node: peek(state, normalize(path, '..')) }, ...list]
      if (list.length) show(list)
      else out.push(tip('Burada görünen bir şey yok. Gizli olabilir mi?'))
      state = { ...state, seen: { ...state.seen, [path]: all || state.seen[path] === 'all' ? 'all' : 'ls' } }
      events.push({ type: 'ls', path, all, long })
    }
    return { state, out, events }
  },

  cd(state, args) {
    const arg = args[0] ?? '~'
    const path = normalize(state.cwd, arg)
    const { node, locked, error } = lookup(state, path)
    if (error || locked) {
      const e = error ?? 'denied'
      return { out: fail('cd', arg, e), events: e === 'denied' ? [{ type: 'denied', path }] : [] }
    }
    if (node.type !== 'dir') return { out: fail('cd', arg, 'notdir') }
    return { state: { ...state, cwd: path }, events: [{ type: 'cd', path }] }
  },

  pwd: (state) => ({ out: [text(state.cwd)], events: [{ type: 'pwd', path: state.cwd }] }),

  cat(state, args, stdin) {
    if (!args.length && stdin) return { out: stdin.map((l) => text(l)) }
    if (!args.length) return usage('Hangi dosyayı okuyalım? Örnek: cat dosya.txt')
    const out = [], events = []
    for (const arg of args) {
      const path = normalize(state.cwd, arg)
      const { node, locked, error } = lookup(state, path)
      const e = error ?? (locked ? 'denied' : null)
      if (e) {
        out.push(...fail('cat', arg, e))
        if (e === 'denied') events.push({ type: 'denied', path })
      } else if (node.type === 'dir') out.push(err(`cat: ${arg}: Is a directory`), tip(`Bu bir klasör. İçine girmek için: cd ${arg}`))
      else if (!(node.mode & 0o400)) out.push(err(`cat: ${arg}: Permission denied`), tip('Bu dosyayı okuma iznin yok (r eksik).'))
      else {
        if (node.text) out.push(...node.text.split('\n').map((l) => text(l)))
        else out.push(tip('Bu dosya boş.'))
        events.push({ type: 'cat', path })
      }
    }
    return { out, events }
  },

  find(state, args) {
    const at = args.findIndex((a) => a.startsWith('-'))
    const starts = at < 0 ? args : args.slice(0, at)
    let name = null, type = null
    for (let i = at; at >= 0 && i < args.length; i += 2) {
      const [k, v] = [args[i], args[i + 1]]
      if (!['-name', '-iname', '-type'].includes(k)) return { out: [err(`find: unknown predicate '${k}'`), tip('Örnek: find . -name harita.txt')] }
      if (v === undefined) return { out: [err(`find: missing argument to '${k}'`), tip(`${k} kelimesinden sonra aradığın adı yaz.`)] }
      if (k === '-type') type = v
      else name = globRe(v, k === '-iname' ? 'i' : '')
    }
    const out = [], found = []
    const walk = (node, path, shown) => {
      if ((!name || name.test(base(path))) && (!type || type === node.type[0])) { out.push(text(shown)); found.push(path) }
      if (node.type !== 'dir') return
      if (isLocked(state, node)) return out.push(err(`find: '${shown}': Permission denied`))
      for (const k of Object.keys(node.children).sort((a, b) => a.localeCompare(b, 'tr'))) walk(node.children[k], join(path, k), shown.replace(/\/$/, '') + '/' + k)
    }
    for (const s of starts.length ? starts : ['.']) {
      const path = normalize(state.cwd, s)
      const { node, error } = lookup(state, path)
      if (error) out.push(err(`find: '${s}': No such file or directory`), tip(`Adıyla aramak için: find . -name ${s}`))
      else walk(node, path, s)
    }
    if (!out.length) out.push(tip('Eşleşen bir şey yok. Adı doğru mu? Arama, durduğun yerden aşağı doğru yapılır.'))
    return { out, events: [{ type: 'find', path: state.cwd, found, named: !!name }] }
  },

  grep(state, args, stdin) {
    const { flags, rest, bad } = parse('grep', args, 'inrcvRExo')
    if (bad) return bad
    const [pattern, ...files] = rest
    const deep = flags.has('r') || flags.has('R')
    if (!pattern || (!files.length && !stdin && !deep)) return usage('Ne arayalım, nerede? Örnek: grep HATA kayit.log')
    const regex = (f) => { try { return new RegExp(pattern, f) } catch { return new RegExp(pattern.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), f) } }
    const exact = (re) => (flags.has('x') ? new RegExp(`^(?:${re.source})$`, re.flags) : re)
    const re = exact(regex(flags.has('i') ? 'i' : '')), out = [], sources = []
    const add = (node, path, shown) => {
      if (isLocked(state, node)) return out.push(err(`grep: ${shown}: Permission denied`))
      if (node.type === 'file') return node.mode & 0o400 ? sources.push({ path, shown, lines: node.text.split('\n') }) : out.push(err(`grep: ${shown}: Permission denied`))
      if (!deep) return out.push(err(`grep: ${shown}: Is a directory`), tip(`Klasörün içinde aramak için: grep -r ${pattern} ${shown}`))
      for (const [k, n] of Object.entries(node.children)) add(n, join(path, k), shown.replace(/\/$/, '') + '/' + k)
    }
    for (const f of files.length ? files : stdin ? [] : ['.']) {
      const path = normalize(state.cwd, f)
      const { node, error } = lookup(state, path)
      if (error) out.push(...fail('grep', f, error))
      else add(node, path, f)
    }
    if (!files.length && stdin) sources.push({ path: '-', shown: '-', lines: stdin })
    const hits = []
    for (const s of sources) {
      const pre = sources.length > 1 || deep ? `${s.shown}:` : ''
      let n = 0
      s.lines.forEach((l, i) => {
        const m = l.match(re)
        if (!!m === flags.has('v')) return
        n++; hits.push(l)
        if (flags.has('o') && m) { for (const x of l.match(new RegExp(re.source, re.flags + 'g')) ?? []) if (x) out.push(text(pre + x)) }
        else if (!flags.has('c')) out.push(text(pre + (flags.has('n') ? `${i + 1}:` : '') + l, m?.[0]))
      })
      if (flags.has('c')) out.push(text(pre + n))
    }
    if (!hits.length && sources.length && !flags.has('c')) {
      const loose = sources.some((s) => s.lines.some((l) => regex('i').test(l)))
      out.push(tip(loose ? `Büyük-küçük harf tutmadı. Harfe bakmadan ara: grep -i ${pattern} ${files.join(' ')}` : 'Eşleşen satır yok. Başka bir kelime dene.'))
    }
    return { out, events: [{ type: 'grep', path: sources[0]?.path, pattern, hits }] }
  },

  mkdir(state, args) {
    const { flags, rest, bad } = parse('mkdir', args, 'p')
    if (bad) return bad
    if (!rest.length) return usage('Klasörün adı ne olsun? Örnek: mkdir siginak')
    const out = [], events = []
    for (const arg of rest) {
      const path = normalize(state.cwd, arg), parts = split(path)
      for (let i = 1; i <= parts.length; i++) {
        const p = '/' + parts.slice(0, i).join('/'), last = i === parts.length
        const { node, error } = lookup(state, p)
        if (error === 'missing' && (last || flags.has('p'))) { state = write(state, p, dir()); events.push({ type: 'mkdir', path: p }) }
        else if (error) { out.push(...fail('mkdir', arg, error)); break }
        else if (last && (!flags.has('p') || node.type === 'file')) out.push(err(`mkdir: cannot create directory '${arg}': File exists`), tip('Bu adda bir şey zaten var.'))
      }
    }
    return { state, out, events }
  },

  touch(state, args) {
    const { rest, bad } = parse('touch', args, '')
    if (bad) return bad
    if (!rest.length) return usage('Dosyanın adı ne olsun? Örnek: touch rapor.txt')
    const out = [], events = []
    for (const arg of rest) {
      const path = normalize(state.cwd, arg)
      const { error } = lookup(state, path), parent = lookup(state, normalize(path, '..'))
      if (error && (error !== 'missing' || parent.error || parent.locked)) { out.push(...fail('touch', arg, parent.locked ? 'denied' : parent.error ?? error)); continue }
      if (error) state = write(state, path, file())
      events.push({ type: 'touch', path })
    }
    return { state, out, events }
  },

  cp: (state, args) => transfer('cp', state, args),
  mv: (state, args) => transfer('mv', state, args),

  rm(state, args) {
    const { flags, rest, bad } = parse('rm', args, 'rRfi')
    if (bad) return bad
    if (!rest.length) return usage('Neyi silelim? Dikkat: rm geri alınamaz. Örnek: rm eski.txt')
    const out = [], events = []
    for (const arg of rest) {
      const path = normalize(state.cwd, arg)
      const { node, locked, error } = lookup(state, path)
      if (error === 'missing' && flags.has('f')) continue
      if (error || locked) { out.push(...fail('rm', arg, error ?? 'denied')); continue }
      if (within(HOME, path)) { out.push(err(`rm: it is dangerous to operate recursively on '${path}'`), tip('Az kalsın bütün köyü siliyordun! Gerçek hayatta bu komut bilgisayarı çökertir.')); continue }
      if (within(state.cwd, path)) { out.push(err(`rm: refusing to remove '${arg}'`), tip('İçinde durduğun klasörü silemezsin. Önce cd .. ile çık.')); continue }
      if (node.type === 'dir' && !flags.has('r') && !flags.has('R')) { out.push(err(`rm: cannot remove '${arg}': Is a directory`), tip(`Klasör silmek için: rm -r ${arg}`)); continue }
      state = write(state, path, null)
      events.push({ type: 'rm', path })
    }
    return { state, out, events }
  },

  chmod(state, args) {
    const [spec, ...files] = args
    if (!spec || !files.length) return usage('Hangi izin, hangi dosya? Örnek: chmod +x betik.sh')
    const sym = spec.match(/^([ugoa]*)([+\-=])([rwx]+)$/), num = /^0?[0-7]{3}$/.test(spec)
    if (!sym && !num) return { out: [err(`chmod: invalid mode: '${spec}'`), tip('Çalıştırma izni vermek için: chmod +x dosya')] }
    const out = [], events = []
    for (const arg of files) {
      const path = normalize(state.cwd, arg)
      const { node, locked, error } = lookup(state, path)
      if (error) { out.push(...fail('chmod', arg, error)); continue }
      if (locked || !within(path, HOME)) { out.push(err(`chmod: changing permissions of '${arg}': Operation not permitted`), tip('Bu senin değil. İzinleri yalnızca sahibi değiştirebilir.')); continue }
      let mode = num ? parseInt(spec, 8) : node.mode
      if (sym) {
        const bits = [...sym[3]].reduce((b, c) => b | { r: 4, w: 2, x: 1 }[c], 0)
        const who = !sym[1] || sym[1].includes('a') ? 'ugo' : sym[1]
        for (const w of who) {
          const s = { u: 6, g: 3, o: 0 }[w]
          if (sym[2] === '+') mode |= bits << s
          else if (sym[2] === '-') mode &= ~(bits << s)
          else mode = (mode & ~(7 << s)) | (bits << s)
        }
      }
      state = write(state, path, { ...node, mode })
      events.push({ type: 'chmod', path, mode })
    }
    return { state, out, events }
  },

  whoami: () => ({ out: [text('cirak')] }),
  echo: (_, args) => { const n = args[0] === '-n'; return { out: [{ kind: 'text', text: (n ? args.slice(1) : args).join(' '), nonl: n }] } },
  clear: () => ({ out: [{ kind: 'clear' }] }),
  help: (state) => ({ out: [...HELP.slice(0, -1), ...(state.net ? NET_HELP : []), ...(state.kit === 'kripto' ? CRYPTO_HELP : []), HELP.at(-1)].map(([c, d]) => text(c.padEnd(11) + d)) }),
  man: () => usage('Komutların kılavuzu soldaki Siber Rehber sekmesinde. Kısa liste için: help'),
  // Ağ Ormanı'nda çırak yönetici yetkisi kazanır
  sudo(state, [cmd, ...args]) {
    if (state.net) {
      if (!cmd) return usage('sudo tek başına çalışmaz. Örnek: sudo ufw status')
      return cmd !== 'sudo' && Object.hasOwn(COMMANDS, cmd) ? COMMANDS[cmd](state, args, null, true) : { out: [err(`sudo: ${cmd}: command not found`)] }
    }
    return { out: [err('cirak is not in the sudoers file.'), tip('Henüz çıraksın. Kök yetkisi bu yolculuğun sonunda.')] }
  },

  tcpdump(state, args) {
    if (!state.net) return NET.ip(state)
    let name = null, ascii = false
    const rest = []
    for (let i = 0; i < args.length; i++) {
      const a = args[i]
      if (/^-[Anr]+$/.test(a)) {
        if (a.includes('A')) ascii = true
        if (a.endsWith('r')) name = args[++i] ?? ''
      } else if (a.startsWith('-')) return { out: [err(`tcpdump: invalid option -- '${a.slice(1)}'`), tip('Burada kullanabileceklerin: -r ve -A')] }
      else rest.push(a)
    }
    if (!name) return usage('Canlı dinleme yapmıyoruz, kayıt okuyoruz. Örnek: tcpdump -r trafik.pcap')
    const path = normalize(state.cwd, name)
    const { node, error } = lookup(state, path)
    if (error) return { out: fail('tcpdump', name, error) }
    if (!node.packets) return { out: [err(`tcpdump: ${name}: unknown file format`), tip('Bu bir trafik kaydı değil. Kayıtlar .pcap ile biter.')] }
    const r = readPackets(node.packets, rest, ascii)
    return { out: r.out, events: r.shown ? [{ type: 'pcap', path, shown: r.shown, filter: r.filter, ascii }] : [] }
  },
}
Object.assign(COMMANDS, NET, makeCrypto({ lookup, normalize, write, fail }))
COMMANDS.bash = COMMANDS.sh = () => usage('Güzel numara! Ama bu köyde betikler izinle çalışır: chmod +x betik.sh, sonra ./betik.sh')

export const commandNames = Object.keys(COMMANDS)

// ./betik.sh biçiminde çalıştırma. Betiğin ne yaptığını dosyadaki run(args) söyler.
function execute(state, cmd, args) {
  const path = normalize(state.cwd, cmd)
  const { node, locked, error } = lookup(state, path)
  if (error || locked) return { out: fail('bash', cmd, error ?? 'denied') }
  if (node.type === 'dir') return { out: [err(`bash: ${cmd}: Is a directory`), tip(`Klasöre girmek için: cd ${cmd}`)] }
  if (!(node.mode & 0o100)) return { out: [err(`bash: ${cmd}: Permission denied`), tip('Bu dosyanın çalıştırma izni (x) yok.')], events: [{ type: 'noexec', path }] }
  if (!node.run) return usage('Çalıştı ama hiçbir şey yapmadı: bu bir betik değil.')
  const r = node.run(args)
  return {
    state: r.key ? { ...state, keys: [...new Set([...state.keys, r.key])] } : state,
    out: r.ok ? r.say.map(good) : r.say.map(tip),
    events: [{ type: 'exec', path, ok: r.ok }],
  }
}

// Yeni başlayanların en sık yaptığı yazım hataları
function typoTip(state, cmd) {
  const low = cmd.toLocaleLowerCase('en')
  const here = lookup(state, normalize(state.cwd, cmd)).node
  if (here?.type === 'file') return /\.sh$/.test(cmd) ? `Buradaki bir betiği çalıştırmak için başına ./ koy: ./${cmd}` : `Bu bir dosya adı. Okumak için: cat ${cmd}`
  if (here?.type === 'dir') return `Bu bir klasör adı. Girmek için: cd ${cmd}`
  if (/^ls-/.test(low)) return `Arada boşluk eksik: ls ${low.slice(2)}`
  if (/^cd(\.\.|~)/.test(low)) return `Arada boşluk eksik: cd ${low.slice(2)}`
  if (/^chmod\+/.test(low)) return `Arada boşluk eksik: chmod ${low.slice(5)}`
  if (low !== cmd && Object.hasOwn(COMMANDS, low)) return `Linux büyük-küçük harfe bakar. Küçük harfle dene: ${low}`
  if (['sl', 'is', 'ıs', '1s', 'l', 'lss', 'dir'].includes(low)) return 'ls mi demek istedin? (küçük L ve S)'
  if (['dc', 'c', 'cs'].includes(low)) return 'cd mi demek istedin?'
  if (['act', 'cta', 'caat', 'type'].includes(low)) return 'cat mı demek istedin?'
  const near = commandNames.find((n) => n.length > 2 && [...n].sort().join('') === [...low].sort().join('') || (n.length > 3 && (n.startsWith(low) || low.startsWith(n))))
  if (near) return `${near} mi demek istedin?`
  return 'Böyle bir komut yok. Komut listesi için: help'
}

// Satırı kelimelere böler; tırnaksız * işaretini dosya adlarına açar.
function tokenize(line) {
  return [...line.matchAll(/&&|[|;>]|(?:"[^"]*"|'[^']*'|[^\s"'|;>&]|["'&])+/g)].map(([raw]) => {
    const op = ['&&', '|', ';', '>'].includes(raw)
    return { op, word: raw.replace(/"([^"]*)"|'([^']*)'/g, (_, a, b) => a ?? b), glob: !op && raw.replace(/"[^"]*"|'[^']*'/g, '').includes('*') }
  })
}
function expand(state, { word, glob }) {
  if (!glob) return [word]
  const slash = word.lastIndexOf('/') + 1, head = word.slice(0, slash), pat = word.slice(slash)
  const hits = entries(state, normalize(state.cwd, head || '.'), pat.startsWith('.')).filter((e) => globRe(pat).test(e.name)).map((e) => head + e.name)
  return hits.length ? hits : [word]
}

function single(state, tokens, stdin) {
  const [cmd, ...args] = tokens.flatMap((t) => expand(state, t))
  if (!cmd) return {}
  if (stdin && !['grep', 'cat', 'base64', 'sha256sum', 'tr', 'wc'].includes(cmd)) return { out: [tip('Boru ( | ) ucuna şunları koyabilirsin: grep, cat, base64, sha256sum, tr, wc')] }
  if (Object.hasOwn(COMMANDS, cmd)) return COMMANDS[cmd](state, args, stdin)
  if (cmd.includes('/')) return execute(state, cmd, args)
  return { out: [err(`${cmd}: command not found`), tip(typoTip(state, cmd))] }
}

export function run(state, line) {
  const out = [], events = []
  let group = [], stdin = null
  const tokens = tokenize(line)
  if (tokens.some((t) => t.op && t.word === '>')) return { state, out: [tip('Dosyaya yazdırma ( > ) henüz bu köyde yok.')], events }
  for (const t of [...tokens, { op: true, word: ';' }]) {
    if (!t.op) { group.push(t); continue }
    const r = single(state, group, stdin)
    state = r.state ?? state
    const lines = r.out ?? []
    events.push(...(r.events ?? []))
    group = []
    if (t.word === '|') {
      const data = lines.filter((l) => l.kind === 'text' || l.kind === 'ls')
      stdin = data.flatMap((l) => (l.kind === 'ls' ? l.items.map((i) => i.name) : l.text))
      stdin.raw = stdin.length ? stdin.join('\n') + (data.at(-1).nonl ? '' : '\n') : ''
      out.push(...lines.filter((l) => l.kind === 'err' || l.kind === 'tip'))
    } else { stdin = null; out.push(...lines) }
    if (t.word === '&&' && lines.some((l) => l.kind === 'err')) break
  }
  return { state, out, events }
}

// Tab tamamlama: tek eşleşmede satırı tamamlar, çoğulda seçenekleri döner.
export function complete(state, line) {
  const at = line.lastIndexOf(' ') + 1
  const head = line.slice(0, at), word = line.slice(at)
  let dirPart = '', options
  if (!head.trim() && !word.includes('/')) options = commandNames.map((name) => ({ name }))
  else {
    const slash = word.lastIndexOf('/') + 1
    dirPart = word.slice(0, slash)
    const path = normalize(state.cwd, dirPart || '.')
    const { locked, error } = lookup(state, path)
    options = error || locked ? [] : entries(state, path, word.slice(slash).startsWith('.'))
  }
  const stem = word.slice(dirPart.length)
  const hits = options.filter((o) => o.name.startsWith(stem))
  if (hits.length !== 1) return { line, options: hits.map((o) => o.name) }
  return { line: head + dirPart + hits[0].name + (hits[0].dir ? '/' : ' '), options: [] }
}
