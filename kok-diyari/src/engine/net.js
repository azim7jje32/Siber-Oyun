// Sanal ağ. Gerçek ağa hiçbir istek gitmez: her şey dersin `net` nesnesinden okunur.
//   net = { ip, dns?, hosts: { ip: { name, label, up, ms, ports: { 22: ['ssh', 'OpenSSH 9.6'] }, web: { 80: { '/': 'sayfa' } }, hops } }, listen, allowed }
// Kabuk durumuna eklenenler: known (keşfedilen makineler), pulse (son giden paket), fw (güvenlik duvarı).

const text = (t) => ({ kind: 'text', text: t })
const err = (t) => ({ kind: 'err', text: t })
const tip = (t) => ({ kind: 'tip', text: t })

const isIp = (s) => /^(\d{1,3}\.){3}\d{1,3}$/.test(s) && s.split('.').every((n) => n <= 255)

// Keşfi kaydeder ve sahnede bir paket uçurur
const mark = (state, ip, info) => ({
  ...state,
  known: { ...state.known, [ip]: { ...state.known?.[ip], ...info } },
  pulse: { ip, n: (state.pulse?.n ?? 0) + 1 },
})

function resolve(net, target) {
  if (target === 'localhost' || target === '127.0.0.1' || target === net.ip) return { ip: target === 'localhost' ? '127.0.0.1' : target, self: true, host: { up: true, ms: 0, ports: Object.fromEntries((net.listen ?? []).map((l) => [l.port, [l.name, l.program]])) } }
  if (isIp(target)) return { ip: target, host: Object.hasOwn(net.hosts, target) ? net.hosts[target] : null }
  const hit = Object.entries(net.hosts).find(([, h]) => h.name === target.toLowerCase())
  return hit ? { ip: hit[0], host: hit[1] } : null
}
const unknown = (line) => ({ out: [err(line), tip('Bu ada ya da adrese ulaşılamadı. Harf harf kontrol et.')] })
const usage = (t) => ({ out: [tip(t)] })

const REASON = { 200: 'OK', 301: 'Moved Permanently', 302: 'Found', 400: 'Bad Request', 401: 'Unauthorized', 403: 'Forbidden', 404: 'Not Found', 405: 'Method Not Allowed', 500: 'Internal Server Error' }
const decode = (s) => { try { return decodeURIComponent(s.replace(/\+/g, ' ')) } catch { return s } }
// a=1&b=2 -> { a: '1', b: '2' }
function form(s) {
  const o = Object.create(null)
  for (const part of s.split('&')) { if (!part) continue; const i = part.indexOf('='); o[decode(i < 0 ? part : part.slice(0, i))] = i < 0 ? '' : decode(part.slice(i + 1)) }
  return o
}
function jar(s) {
  const o = Object.create(null)
  for (const part of s.split(';')) { const i = part.indexOf('='); if (i > 0) o[part.slice(0, i).trim()] = part.slice(i + 1).trim() }
  return o
}

const PORT_NAMES = { ssh: 22, telnet: 23, http: 80, https: 443 }

const net = {
  ip(state, [what = '']) {
    const { ip } = state.net
    if (/^a(ddr(ess)?)?$/.test(what)) return {
      state: mark(state, ip, { up: true }),
      out: ['1: lo: <LOOPBACK,UP>', '    inet 127.0.0.1/8', '2: eth0: <BROADCAST,UP>', '    link/ether 02:42:0a:00:00:07', `    inet ${ip}/24`].map(text),
      events: [{ type: 'ip', what: 'addr' }],
    }
    if (/^r(oute)?$/.test(what)) return { out: [text(`default via ${ip.replace(/\d+$/, '1')} dev eth0`)], events: [{ type: 'ip', what: 'route' }] }
    return usage('Adresin için: ip addr   Çıkış kapın için: ip route')
  },

  ping(state, args) {
    let count = 3
    const rest = []
    for (let i = 0; i < args.length; i++) {
      if (args[i] === '-c') count = Math.min(10, Math.max(1, parseInt(args[++i]) || 3))
      else if (args[i].startsWith('-')) return { out: [err(`ping: invalid option '${args[i]}'`), tip('Kaç kez sesleneceğini seçmek için: ping -c 3 adres')] }
      else rest.push(args[i])
    }
    if (!rest[0]) return usage('Kime seslenelim? Örnek: ping 10.0.0.1')
    const r = resolve(state.net, rest[0])
    if (!r) return unknown(`ping: ${rest[0]}: Name or service not known`)
    const ok = !!r.host?.up, out = [text(`PING ${rest[0]} (${r.ip}) 56 bytes of data.`)]
    for (let i = 1; i <= count; i++) out.push(text(ok ? `64 bytes from ${r.ip}: icmp_seq=${i} ttl=64 time=${((r.host.ms || 0.1) + i * 0.1).toFixed(1)} ms` : `From ${state.net.ip} icmp_seq=${i} Destination Host Unreachable`))
    out.push(text(`${count} packets transmitted, ${ok ? count : 0} received, ${ok ? 0 : 100}% packet loss`))
    if (!ok) out.push(tip('Yankı yok: gönderilen paketlerin hepsi kayboldu.'))
    return { state: r.self ? state : mark(state, r.ip, { up: ok }), out, events: [{ type: 'ping', ip: r.ip, ok }] }
  },

  nslookup(state, args) {
    const q = args.find((a) => !a.startsWith('-'))
    if (!q) return usage('Hangi adı soralım? Örnek: nslookup baykus.orman')
    const r = resolve(state.net, q)
    const head = [text(`Server:   ${state.net.dns ?? '10.0.0.53'}`), text('')]
    if (!r?.host || r.self || (isIp(q) && !r.host.name)) return { out: [...head, err(`** server can't find ${q}: NXDOMAIN`), tip('Rehberde böyle bir kayıt yok.')] }
    return {
      state: mark(state, r.ip, { name: true }),
      out: [...head, ...(isIp(q) ? [text(`${q}   name = ${r.host.name}`)] : [text(`Name:     ${r.host.name}`), text(`Address:  ${r.ip}`)])],
      events: [{ type: 'dns', ip: r.ip, reverse: isIp(q) }],
    }
  },

  traceroute(state, args) {
    const q = args.find((a) => !a.startsWith('-'))
    if (!q) return usage('Kimin yolunu izleyelim? Örnek: traceroute kale.orman')
    const r = resolve(state.net, q)
    if (!r) return unknown(`traceroute: ${q}: Name or service not known`)
    const hops = r.self ? [r.ip] : [...(r.host?.hops ?? []), r.host?.up ? r.ip : null]
    const out = [text(`traceroute to ${q} (${r.ip}), 30 hops max`)]
    hops.forEach((h, i) => out.push(text(`${String(i + 1).padStart(2)}  ${h ? `${h}  ${(i + 1) * 4}.2 ms` : '* * *'}`)))
    if (!hops.at(-1)) out.push(tip('Yıldızlar, o duraktan cevap gelmediğini gösterir.'))
    let s = mark(state, r.ip, { up: !!r.host?.up })
    for (const h of hops) if (h) s = { ...s, known: { ...s.known, [h]: { ...s.known[h], up: true } } }
    return { state: r.self ? state : s, out, events: [{ type: 'trace', ip: r.ip }] }
  },

  ss(state, args) {
    const flags = args.filter((a) => a.startsWith('-')).join('').replace(/-/g, '')
    const bad = flags.replace(/[tulnpa]/g, '')
    if (bad) return { out: [err(`ss: invalid option -- '${bad[0]}'`), tip('Dinleyen kapılar için: ss -tln')] }
    const listen = flags.includes('l') || flags.includes('a'), prog = flags.includes('p')
    if (!listen) return { out: [tip('Şu an kurulu bağlantı yok. Dinleyen kapıları görmek için: ss -tln')] }
    const list = state.net.listen ?? []
    const out = [text(`State    Local Address:Port${prog ? '   Process' : ''}`)]
    for (const l of list) out.push(text(`LISTEN   ${`0.0.0.0:${flags.includes('n') ? l.port : l.name}`.padEnd(prog ? 21 : 0)}${prog ? l.program : ''}`))
    return { state: mark(state, state.net.ip, { ports: list.map((l) => l.port) }), out, events: [{ type: 'ss', numeric: flags.includes('n'), prog }] }
  },

  nmap(state, args) {
    let version = false, pick = null, q = null
    for (let i = 0; i < args.length; i++) {
      const a = args[i]
      if (a === '-sV') version = true
      else if (a.startsWith('-p')) pick = a.slice(2) || args[++i] || ''
      else if (a.startsWith('-')) return { out: [err(`nmap: unrecognized option '${a}'`), tip('Burada kullanabileceklerin: -sV ve -p')] }
      else q = a
    }
    if (!q) return usage('Hangi makineyi tarayalım? Örnek: nmap baykus.orman')
    const r = resolve(state.net, q)
    if (!r) return unknown(`Failed to resolve "${q}".`)
    if (!r.self && state.net.allowed && !state.net.allowed.includes(r.ip)) return { out: [tip('Dur! Bu makineyi taramaya iznin yok. Gerçek hayatta izinsiz tarama seni suçlu duruma düşürebilir.')] }
    if (!r.host?.up) return { out: [text('Note: Host seems down.'), text('Nmap done: 1 IP address (0 hosts up)')] }
    const wants = (n) => pick === null || pick === '-' || pick.split(',').some((x) => { const [a, b = a] = x.split('-'); return n >= +a && n <= +b })
    const ports = Object.entries(r.host.ports ?? {}).filter(([n]) => wants(+n))
    const out = [text(`Nmap scan report for ${q}${q === r.ip ? '' : ` (${r.ip})`}`), text('Host is up.')]
    if (ports.length) out.push(text(`PORT      STATE  SERVICE${version ? '  VERSION' : ''}`))
    for (const [n, [name, ver = '']] of ports) out.push(text(`${`${n}/tcp`.padEnd(10)}open   ${version ? name.padEnd(9) + ver : name}`))
    if (!ports.length) out.push(text('All scanned ports are closed.'))
    out.push(text('Nmap done: 1 IP address (1 host up)'))
    return { state: r.self ? state : mark(state, r.ip, { up: true, ports: ports.map(([n]) => +n) }), out, events: [{ type: 'nmap', ip: r.ip, version, ports: ports.map(([n]) => +n) }] }
  },

  // Sayfa bir yazı ya da istek alan bir fonksiyon olabilir: (req) => { status, headers, body, tag }
  curl(state, args) {
    let head = false, onlyHead = false, data = null, cookie = null, method = null, url = null
    for (let i = 0; i < args.length; i++) {
      const a = args[i]
      if (a === '-d' || a === '--data') data = args[++i] ?? ''
      else if (a === '-b' || a === '--cookie') cookie = args[++i] ?? ''
      else if (a === '-X') method = (args[++i] ?? '').toUpperCase()
      else if (a === '-H') i++
      else if (a === '--head') onlyHead = true
      else if (/^-[IisLv]+$/.test(a)) { if (a.includes('I')) onlyHead = true; if (a.includes('i')) head = true }
      else if (a.startsWith('-')) return { out: [err(`curl: option ${a}: is unknown`), tip('Kullanabileceklerin: -I başlık, -i başlık+sayfa, -d form gönder, -b çerez')] }
      else url = a
    }
    const m = url?.match(/^(?:(https?):\/\/)?([^/:?#]+)(?::(\d+))?(\/[^?#]*)?(?:\?([^#]*))?/i)
    if (!m) return usage('Hangi sayfayı getirelim? Örnek: curl http://baykus.orman')
    const r = resolve(state.net, m[2]), https = m[1]?.toLowerCase() === 'https', port = +(m[3] ?? (https ? 443 : 80)), path = m[4] ?? '/'
    if (!r) return unknown(`curl: (6) Could not resolve host: ${m[2]}`)
    const site = r.host?.up && r.host.web?.[port]
    if (!site) return { out: [err(`curl: (7) Failed to connect to ${m[2]} port ${port}: Connection refused`), tip(`${port} numaralı kapıda kimse yok. Hangi kapıların açık olduğunu nmap gösterir.`)], events: [{ type: 'refused', ip: r.ip, port }] }
    const key = path.length > 1 ? path.replace(/\/$/, '') : path
    const req = { method: method || (data !== null ? 'POST' : 'GET'), path: key, query: form(m[5] ?? ''), data: form(data ?? ''), raw: data, cookies: jar(cookie ?? ''), https }
    let page = Object.hasOwn(site, key) ? site[key] : null
    if (typeof page === 'function') page = page(req)
    const res = page === null ? { status: 404, body: '<h1>404 Not Found</h1>' } : typeof page === 'string' ? { body: page } : page
    const status = res.status ?? 200
    const out = []
    if (head || onlyHead) out.push(...[`HTTP/1.1 ${status} ${REASON[status] ?? ''}`, `Server: ${r.host.ports?.[port]?.[1] ?? 'nginx'}`, 'Content-Type: text/html; charset=utf-8',
      ...Object.entries(res.headers ?? {}).flatMap(([k, v]) => [].concat(v).map((x) => `${k}: ${x}`)), ...(onlyHead ? [] : [''])].map((l) => text(l, /^Set-Cookie/.test(l) ? { mark: 'Set-Cookie' } : undefined)))
    if (!onlyHead && res.body) out.push(...res.body.split('\n').map((l) => text(l)))
    if (status === 404) out.push(tip('Kapı açık ama böyle bir sayfa yok.'))
    if (res.say) out.push(...[].concat(res.say).map(tip))
    if (!head && !onlyHead && res.headers?.['Set-Cookie']) out.push(tip('Sunucu bir çerez bıraktı ama göremedin. Başlıkları da görmek için: curl -i'))
    return {
      state: r.self ? state : mark(state, r.ip, { up: true }), out,
      events: [{ type: 'curl', ip: r.ip, port, page: key, status, head: onlyHead, method: req.method, data: req.data, query: req.query, cookies: req.cookies, tag: res.tag, body: res.body ?? '' }],
    }
  },

  ufw(state, [action, what], _stdin, root) {
    if (!root) return { out: [err('ERROR: You need to be root to run this script'), tip('Çiti yalnızca yönetici değiştirebilir. Komutun başına sudo koy.')], events: [{ type: 'noroot' }] }
    let fw = state.fw ?? { on: false, rules: {} }
    const out = []
    if (action === 'status') {
      out.push(text(`Status: ${fw.on ? 'active' : 'inactive'}`))
      const rows = Object.entries(fw.rules)
      if (fw.on && rows.length) out.push(text(''), text('To        Action   From'), ...rows.map(([p, a]) => text(`${p.padEnd(10)}${a.padEnd(9)}Anywhere`)))
    } else if (action === 'enable') {
      fw = { ...fw, on: true }
      out.push(text('Firewall is active and enabled on system startup'))
      if (fw.rules[22] !== 'ALLOW') out.push(tip('Dikkat: 22 için izin kuralı yok. Uzaktan bağlı olsaydın kendini dışarıda bırakırdın!'))
    } else if (action === 'disable') { fw = { ...fw, on: false }; out.push(text('Firewall stopped and disabled on system startup')) }
    else if (action === 'allow' || action === 'deny') {
      const name = (what ?? '').replace(/\/tcp$/, ''), port = Object.hasOwn(PORT_NAMES, name) ? PORT_NAMES[name] : /^\d+$/.test(name) ? +name : 0
      if (port < 1 || port > 65535) return { out: [err('ERROR: Bad port'), tip(`Bir kapı numarası yaz. Örnek: sudo ufw ${action} 22`)] }
      out.push(text(fw.rules[port] ? 'Rule updated' : 'Rule added'))
      fw = { ...fw, rules: { ...fw.rules, [port]: action.toUpperCase() } }
    } else return usage('Kullanım: sudo ufw status, allow 22, deny 23, enable')
    return { state: { ...state, fw }, out, events: [{ type: 'ufw', action, fw }] }
  },
}
net.dig = net.host = net.nslookup
net.netstat = net.ss
net.tracert = net.traceroute
for (const [bad, good] of Object.entries({ ifconfig: 'ip addr', ipconfig: 'ip addr', wget: 'curl adres' })) net[bad] = () => usage(`Bunun modern hali: ${good}`)
for (const far of ['ssh', 'telnet', 'nc']) net[far] = () => usage('Uzak makineye bağlanmak bu ormanın dersi değil. Şimdilik uzaktan bakıyoruz.')

// Kayıtlı trafiği okur. Dosya bulma işi kabukta olduğu için oradan çağrılır.
export function readPackets(packets, rest, ascii) {
  let test = () => true, filter = null
  if (rest.length) {
    const [k, v] = rest
    if (k === 'port' && /^\d+$/.test(v ?? '')) test = (p) => p.sp === +v || p.dp === +v
    else if (k === 'host' && isIp(v ?? '')) test = (p) => p.src === v || p.dst === v
    else return { out: [err('tcpdump: syntax error in filter expression'), tip('Süzmek için: port 80 ya da host 10.0.0.1')] }
    filter = `${k} ${v}`
  }
  const shown = packets.filter(test), out = []
  for (const p of shown) {
    out.push(text(`${p.time} IP ${p.src}.${p.sp} > ${p.dst}.${p.dp}: ${p.info}`))
    if (ascii) out.push(text(`        ${p.data}`))
  }
  out.push(tip(shown.length ? `${shown.length} paket gösterildi.` : 'Bu süzgece uyan paket yok.'))
  return { out, shown, filter }
}

// Ağ olmayan bölümlerde (Terminal Köyü) komutlar nazikçe reddedilir
export const NET = Object.fromEntries(Object.entries(net).map(([k, fn]) => [k, (state, ...a) => (state.net ? fn(state, ...a) : usage('Bu köyde ağ yok. Bu komutu Ağ Ormanı’nda kullanacaksın.'))]))

export const NET_HELP = [
  ['ip addr', 'adresim ne?'], ['ping', 'orada mısın?'], ['nslookup', 'adı adrese çevir'], ['traceroute', 'yolu durak durak izle'], ['ss -tln', 'bende açık kapılar'],
  ['nmap', 'başka makinede açık kapılar'], ['curl', 'sayfa getir (-i başlık, -d form, -b çerez)'], ['tcpdump', 'trafik kaydı oku: tcpdump -r dosya'], ['sudo ufw', 'güvenlik duvarı'],
]
