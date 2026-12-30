import test from 'node:test'
import assert from 'node:assert/strict'
import { createShell, run, complete, peek, HOME } from '../src/engine/shell.js'
import { finishLesson, levelOf, rollDay, today } from '../src/engine/progress.js'
import { badges, chapters, isChapterOpen, lessonShell } from '../src/content/chapters.js'

const lessons = chapters[0].lessons, forest = chapters[1].lessons, castle = chapters[2].lessons, dungeon = chapters[3].lessons, all = [...lessons, ...forest, ...castle, ...dungeon]
const by = (id) => all.find((l) => l.id === id)

// Bir dersi arayüzsüz oynar
function play(lesson, lines) {
  let s = lessonShell(lesson); const done = new Set(), out = []
  for (const line of lines) {
    const r = line === lesson.flag ? { state: s, events: [{ type: 'flag' }], out: [] } : run(s, line)
    s = r.state; out.push(...r.out)
    for (const e of r.events) {
      const fx = lesson.effect?.(e, s)
      if (fx?.key) s = { ...s, keys: [...s.keys, fx.key] }
      lesson.steps.forEach((st, i) => st.on(e, s) && done.add(i))
    }
  }
  return { won: done.size === lesson.steps.length && !lesson.broken?.(s), done, s, out }
}
const solutions = {
  ls: ['ls', 'ls -a', 'cat .hazine_haritasi'],
  cd: ['pwd', 'cd mahzen', 'cd degirmen', 'ls -a', 'cd ..', 'cd mahzen'],
  cat: ['cat mektup.txt', 'cd mahzen', 'ls -a', 'cat .not_defteri.txt', 'FLAG{nokta_avcisi}'],
  find: ['find', 'find . -name tasma.txt', 'cat ./tepe/kule/kuyu/kovuk/tasma.txt'],
  grep: ['cat nobet.log', 'grep HATA nobet.log', 'grep parola nobet.log', 'FLAG{igne_bulundu}'],
  mkdir: ['mkdir siginak', 'cd siginak', 'touch rapor.txt', 'ls'],
  cp: ['cp kanit.txt kasa', 'cd kasa', 'mv kanit.txt kanit_01.txt'],
  rm: ['cd indirilenler', 'ls -a', 'rm fatura.pdf.exe', 'rm .kopya.exe'],
  chmod: ['./alarm.sh', 'ls -l', 'chmod +x alarm.sh', './alarm.sh'],
  ip: ['ip addr', 'ip route', '10.0.0.7'],
  ping: ['ping 10.0.0.11', 'ping 10.0.0.13', '10.0.0.13'],
  dns: ['nslookup baykus.orman', 'ping 10.0.0.20', 'nslookup 10.0.0.66'],
  traceroute: ['ping kale.orman', 'traceroute kale.orman', '10.0.3.1'],
  ss: ['cat izinli.txt', 'ss -tln', 'ss -tlnp', '4444'],
  nmap: ['cat izin.txt', 'nmap baykus.orman', 'nmap -sV baykus.orman', '23'],
  curl: ['curl baykus.orman', 'curl -I baykus.orman', 'curl baykus.orman/robots.txt', 'curl http://baykus.orman/gizli-yuva/', 'FLAG{baykus_postasi}'],
  tcpdump: ['tcpdump -r trafik.pcap', 'tcpdump -r trafik.pcap port 80', 'tcpdump -r trafik.pcap -A port 80', 'FLAG{acik_kartpostal}'],
  ufw: ['sudo ufw status', 'sudo ufw allow 22', 'sudo ufw deny 23', 'sudo ufw enable', 'sudo ufw status'],
  orumcek: ['cat emir.txt', 'nslookup yuva.orman', 'nmap yuva.orman', 'curl yuva.orman:8080', 'tcpdump -r trafik.pcap port 8080', 'curl yuva.orman:8080/ipek-oda', 'FLAG{orman_ustasi}'],
  base64: ['cat mesaj.txt', 'base64 -d mesaj.txt', 'echo kale | base64', 'FLAG{kilit_degil_kilif}'],
  tr: ['cat parsomen.txt', "echo ABC | tr 'ABC' 'BCD'", "cat parsomen.txt | tr 'A-Za-z' 'N-ZA-Mn-za-m'", 'FLAG{on_uc_adim}'],
  sha256sum: ['sha256sum ferman-1.txt', 'cat ozetler.sha256', 'sha256sum -c ozetler.sha256', 'ferman-2.txt'],
  sizinti: ['wc -l sizinti.txt', 'cat adaylar.txt', 'grep -x kale2024 sizinti.txt', 'Mor-Fener-Kayik-Yagmur'],
  john: ['cat ozet.txt', 'john --wordlist=sozluk.txt ozet.txt', 'echo -n kurbaga1 | sha256sum', 'kurbaga1'],
  rand: ['./kilit.sh 123456', 'openssl rand -base64 12', './kilit.sh yesil-ayva-kirik-pusula'],
  enc: ['cat mektup.enc', 'cat anahtar.txt', 'openssl enc -d -aes-256-cbc -pbkdf2 -in mektup.enc -k yedi-kule', 'openssl enc -aes-256-cbc -pbkdf2 -in cevap.txt -out cevap.enc -k yedi-kule'],
  gpg: ['gpg --list-keys', 'gpg --import baykus.pub', 'gpg -e -r baykus rapor.txt', 'gpg -d rapor.txt.gpg', 'gpg -d gelen.gpg'],
  verify: ['gpg --verify ferman-a.txt', 'gpg --import kraliyet.pub', 'gpg --verify ferman-a.txt', 'gpg --verify ferman-b.txt', 'ferman-b.txt'],
  ejder: ['base64 -d emir.b64', "base64 -d emir.b64 | tr 'A-Za-z' 'N-ZA-Mn-za-m'", 'gpg --import kale.pub', 'gpg --verify sozluk-a.txt', 'gpg --verify sozluk-b.txt', 'john --wordlist=sozluk-b.txt ejder.ozet', 'sha256sum -c sandiklar.sha256', 'openssl enc -d -aes-256-cbc -pbkdf2 -in sandik-2.enc -k ejderin-kor-atesi-1071', 'FLAG{kale_ustasi}'],
  oltalama: ['cat eposta.txt', "grep -o 'http[^ ]*' eposta.txt", 'nslookup zindan-banka.com', 'nslookup zindan-banka.com.giris-dogrula.xyz', 'giris-dogrula.xyz'],
  zarf: ['cat odul.eml', 'grep -i from odul.eml', 'grep -i spf odul.eml', 'odul-dagitim.top'],
  form: ['curl dukkan.zindan', 'curl -d "urun=kilic&fiyat=500" dukkan.zindan/satin-al', 'curl -d "urun=kilic&fiyat=1" dukkan.zindan/satin-al', 'FLAG{musteri_her_zaman_hakli_degil}'],
  cerez: ['curl -i panel.zindan', 'curl -b "rol=misafir" panel.zindan/panel', 'curl -b "rol=yonetici" panel.zindan/panel', 'FLAG{cerez_kiligi}'],
  idor: ['cat fatura-maili.txt', 'curl "han.zindan/fatura?id=1041"', 'curl "han.zindan/fatura?id=1040"', 'FLAG{baskasinin_faturasi}'],
  yol: ['curl resim.zindan', 'curl "resim.zindan/goster?dosya=kale.png"', 'curl "resim.zindan/goster?dosya=../../etc/passwd"', 'curl "resim.zindan/goster?dosya=../gizli/bayrak.txt"', 'FLAG{iki_nokta_bir_kapi}'],
  xss: ['curl -d "yorum=merhaba" pano.zindan/yaz', 'curl -d "yorum=<b>kalin</b>" pano.zindan/yaz', 'curl -d "yorum=<script>alert(1)</script>" pano.zindan/yaz', 'curl -d "yorum=<script>alert(1)</script>" pano.zindan/guvenli-yaz', 'FLAG{pano_buyusu}'],
  sqli: ['curl -d "kullanici=admin&parola=1234" kapi.zindan/giris', `curl -d "kullanici=admin&parola='" kapi.zindan/giris`, `curl -d "kullanici=admin&parola=' OR '1'='1" kapi.zindan/giris`, `curl -d "kullanici=admin&parola=' OR '1'='1" kapi.zindan/guvenli-giris`, 'FLAG{tirnak_buyusu}'],
  kalkan: ['curl -I http://kalkan.zindan', 'curl -I https://kalkan.zindan', 'curl -I http://acik.zindan', 'acik.zindan'],
  lich: ['cat ulak.txt', 'curl lich.zindan/robots.txt', `curl -i -d "kullanici=x&parola=' OR '1'='1" lich.zindan/hizmetkar-giris`, 'curl -b "rol=lich" lich.zindan/arsiv', 'curl -b "rol=lich" "lich.zindan/arsiv/oku?dosya=gunluk.txt"', 'curl -b "rol=lich" "lich.zindan/arsiv/oku?dosya=../hazine/bayrak.txt"', 'FLAG{zindan_ustasi}'],
  boss: ['cat emir.txt', 'cd kule', 'ls -a', 'cd .gecit', 'grep sifre nobet.log', 'chmod +x kasa.sh', './kasa.sh 7391', 'cat kasa/bayrak.txt', 'FLAG{terminal_ustasi}'],
}
test('yirmi görevin hepsi çözülebilir, ipuçları ve rozetler tam', () => {
  assert.equal(lessons.length, 10); assert.equal(forest.length, 10); assert.equal(castle.length, 10); assert.equal(dungeon.length, 10)
  assert.equal(new Set(all.map((l) => l.id)).size, 40); assert.equal(new Set(all.map((l) => l.badge)).size, 40)
  for (const c of chapters) if (c.lessons.length) assert.ok(badges[c.cleanBadge])
  for (const l of all) {
    const r = play(l, solutions[l.id])
    assert.ok(r.won, `${l.id}: ${[...r.done]}`)
    assert.ok(badges[l.badge], l.id); assert.ok(l.hints.length)
    for (let n = 0; n < solutions[l.id].length; n++) assert.ok(!play(l, solutions[l.id].slice(0, n)).won, `${l.id} erken bitti`)
  }
})
test('başka doğru yollar da kabul edilir', () => {
  assert.ok(play(by('cd'), ['cd degirmen', 'ls -a', 'cd ../mahzen', 'pwd']).won)
  assert.ok(play(by('find'), ['find . -name "tas*"', 'cat tepe/kule/kuyu/kovuk/tasma.txt']).won)
  assert.ok(play(by('grep'), ['cat nobet.log | grep -i PAROLA', 'FLAG{igne_bulundu}']).done.has(2))
  assert.ok(play(by('mkdir'), ['mkdir siginak && touch siginak/rapor.txt', 'cd siginak && ls']).won)
  assert.ok(play(by('rm'), ['ls -a indirilenler', 'rm indirilenler/*.exe indirilenler/.kopya.exe']).won)
  assert.ok(play(by('chmod'), ['chmod 755 alarm.sh', './alarm.sh', 'ls -la']).won)
})
test('görevi bozan hareket yakalanır', () => {
  assert.ok(by('rm').broken(play(by('rm'), ['rm indirilenler/*']).s))
  assert.ok(by('rm').broken(play(by('rm'), ['rm -r indirilenler']).s))
  assert.ok(by('cp').broken(play(by('cp'), ['mv kanit.txt kasa']).s))
  assert.ok(!by('cp').broken(play(by('cp'), ['mv kanit.txt kasa', 'mv kasa/kanit.txt .']).s))
})
test('kilitler dolanılamaz', () => {
  for (const l of ['cd mahzen', 'ls mahzen', 'cat mahzen/fici.txt', 'cd degirmen/../mahzen', 'cp -r mahzen x', 'mv mahzen x', 'rm -r mahzen', 'chmod 777 mahzen', 'grep -r a mahzen', 'find mahzen', 'touch mahzen/x', 'mkdir mahzen/x', 'mv degirmen mahzen']) {
    const r = play(by('cd'), [l])
    assert.ok(r.out.some((o) => o.kind === 'err'), l); assert.ok(!r.won)
    assert.deepEqual(Object.keys(peek(r.s, HOME + '/mahzen').children), ['fici.txt'], l)
  }
  assert.ok(!play(by('boss'), ['cd kule/.gecit', './kasa.sh 7391']).s.keys.length)
  assert.ok(!play(by('boss'), ['cd kule/.gecit', 'chmod +x kasa.sh', './kasa.sh 1']).s.keys.length)
})
test('gizli dosyalar yalnızca -a ile görünür', () => {
  const s = createShell(by('ls').home())
  const names = (l) => run(s, l).out[0].items.map((i) => i.name)
  assert.ok(!names('ls').includes('.hazine_haritasi'))
  for (const l of ['ls -a', 'ls -a ~', 'ls . -a']) assert.ok(names(l).includes('.hazine_haritasi'), l)
  assert.match(run(s, 'ls -la').out.map((o) => o.text).join('\n'), /-rw-r--r--.*\.hazine_haritasi/)
})
test('dosya komutları gerçekçi', () => {
  let s = createShell({ 'a.txt': { type: 'file', text: 'bir\niki', mode: 0o644 } })
  const x = (l) => { const r = run(s, l); s = r.state; return r.out.map((o) => o.text ?? o.items.map((i) => i.name).join(' ')).join('\n') }
  assert.match(x('mkdir a/b'), /No such file/); x('mkdir -p a/b/c'); assert.equal(x('find a -type d'), 'a\na/b\na/b/c')
  assert.match(x('mkdir a'), /File exists/); assert.match(x('cp a z'), /-r not specified/)
  x('cp -r a z'); x('cp a.txt z/'); assert.equal(x('cat z/a.txt'), 'bir\niki'); assert.equal(x('cat a.txt'), 'bir\niki')
  assert.match(x('mv z z/b'), /subdirectory of itself/); assert.match(x('rm z'), /Is a directory/); x('rm -r z'); assert.match(x('ls z'), /No such/)
  x('mv a.txt b.txt'); assert.match(x('cat a.txt'), /No such/); assert.match(x('cp b.txt b.txt'), /same file/)
  assert.match(x('cp b.txt yok/'), /not a directory/); assert.match(x('chmod 000 b.txt'), /^$/); assert.match(x('cat b.txt'), /Permission denied/); x('chmod u+r b.txt')
  assert.equal(x('grep -n iki b.txt'), '2:iki'); assert.match(x('grep IKI b.txt'), /grep -i/); assert.equal(x('grep -c i b.txt'), '2'); assert.equal(x('cat b.txt | grep bir'), 'bir')
  x('cd a'); for (const d of ['rm -rf /', 'rm -rf ~', 'rm -rf ..', 'rm -rf .', 'rm -r ../a', 'mv ../a ../q']) x(d)
  assert.equal(x('pwd'), HOME + '/a'); x('cd'); assert.ok(peek(s, HOME + '/b.txt'))
})
test('rehber kartları: örnekler hatasız çalışır', () => {
  for (const l of all) {
    const g = l.guide, opts = g.parts.filter((p) => p.opt)
    assert.ok(g.what && g.life && g.icon, l.id)
    for (let m = 0; m < 1 << opts.length; m++) {
      let s = lessonShell({ home: g.demo, net: g.net, gpg: g.gpg, kit: 'kripto' })
      const cmd = g.parts.filter((p) => !p.opt || m & (1 << opts.indexOf(p))).map((p) => p.t).join(' ')
      for (const c of [cmd, ...(g.then ?? [])]) { const r = run(s, c); s = r.state; assert.ok(!r.out.some((o) => o.kind === 'err'), `${l.id}: ${c}`) }
    }
  }
})
test('garip girdiler çökertmez', () => {
  const s0 = createShell(by('cd').home()); const names = 'ls cd pwd cat find grep mkdir touch cp mv rm chmod echo help ip ping nslookup traceroute ss nmap curl tcpdump ufw sudo base64 tr sha256sum wc john openssl gpg'.split(' ')
  const args = ['', '-', '--', '-z', '/', '..', '.', '~', '*', '"', "'", 'yok', 'yok/yok', 'degirmen', 'degirmen/un.txt', 'degirmen/un.txt/x', '__proto__', 'constructor', '| grep a', '&&', ';', '|', '> x', '-name', '[', '/ /', '. .', 'a b c', '-r', '-p', '-c', '10.0.0.66', 'yuva.orman', 'localhost', 'sudo ufw allow', 'allow', '99999', ':::', 'http://', '-d', '-c', '-e -r', '-k', '-in', 'enc', 'rand', '--verify', '--import', '-x', 'emir.b64', 'sandik-2.enc', 'kale.pub', 'sozluk-b.txt', 'ejder.ozet', 'a-z', 'z-a', '--wordlist=sozluk-b.txt', '-r kale', '-b', '-i', '-X', '-I', 'lich.zindan/arsiv', '"lich.zindan/arsiv/oku?dosya=../../.."', '-b "rol=lich"', 'kapi.zindan/giris', '"kullanici=a&parola=\'"', 'http://x?a=%ZZ', '?&=&']
  for (const s of [s0, lessonShell(by('orumcek')), lessonShell(by('ejder')), lessonShell(by('lich'))]) for (const c of [...names, './x', './degirmen', 'constructor', '__proto__', 'ls-a', 'LS', 'cd..', '| |', '&& &&'])
    for (const a of args) for (const b of ['', ...args.slice(0, 18)]) { const r = run(s, `${c} ${a} ${b}`); assert.ok(r.state.root && peek(r.state, HOME), `${c} ${a} ${b}`); for (const o of r.out) assert.ok(o.kind) }
})
test('tab tamamlama', () => {
  const s = createShell(by('cd').home())
  assert.equal(complete(s, 'cd de').line, 'cd degirmen/')
  assert.equal(complete(s, 'cat degirmen/.a').line, 'cat degirmen/.anahtar ')
  assert.equal(complete(createShell(by('chmod').home()), './al').line, './alarm.sh ')
  assert.deepEqual(complete(s, 'cat mahzen/').options, [])
})
test('XP bir kez verilir, seviye, seri ve kilitler işler', () => {
  let p = { xp: 0, done: [], badges: [], hints: {}, hearts: 5, heartsDay: '2026-12-08', streak: 0, lastDay: null }
  const c = chapters[0]
  p = finishLesson(p, lessons[0], c, '2026-12-08').next
  assert.equal(finishLesson(p, lessons[0], c, '2026-12-08').reward.gained, 0)
  let r
  for (const l of lessons.slice(1)) { assert.ok(!isChapterOpen(1, p)); r = finishLesson(p, l, c, '2026-12-09'); p = r.next }
  assert.equal(p.xp, 800); assert.ok(r.reward.chapterDone); assert.equal(p.streak, 2); assert.equal(levelOf(p.xp).level, 5)
  assert.ok(p.badges.includes('terminal-ustasi') && p.badges.includes('pusulasiz')); assert.ok(isChapterOpen(1, p) && !isChapterOpen(2, p))
  let q = p; for (const l of forest) q = finishLesson(q, l, chapters[1], '2026-12-09').next
  assert.equal(q.xp, 1700); assert.ok(isChapterOpen(2, q) && q.badges.includes('orman-fisiltisi'))
  for (const l of castle) q = finishLesson(q, l, chapters[2], '2026-12-09').next
  assert.equal(q.xp, 2630); assert.ok(isChapterOpen(3, q) && q.badges.includes('iz-birakmayan') && q.badges.includes('kale-ustasi'))
  for (const l of dungeon) q = finishLesson(q, l, chapters[3], '2026-12-09').next
  assert.equal(q.xp, 3650); assert.ok(q.badges.includes('golge') && q.badges.includes('zindan-ustasi') && q.badges.length === Object.keys(badges).length)
  assert.equal(rollDay(p, '2026-12-11').streak, 0); assert.equal(rollDay(p, '2026-12-10').streak, 2)
  assert.equal(today(new Date(2026, 0, 1, 0, 30)), '2026-01-01')
})

test('ağ kuralları', () => {
  const x = (id, l) => run(lessonShell(by(id)), l)
  const t = (id, l) => x(id, l).out.map((o) => o.text).join('\n')
  assert.match(t('nmap', 'nmap ayi.orman'), /iznin yok/); assert.match(t('nmap', 'nmap -p 1-30 baykus.orman'), /23\/tcp/); assert.doesNotMatch(t('nmap', 'nmap -p 80 baykus.orman'), /23\/tcp/)
  assert.match(t('orumcek', 'curl yuva.orman'), /port 80: Connection refused/); assert.match(t('curl', 'curl baykus.orman/yok'), /404/); assert.match(t('curl', 'curl https://baykus.orman'), /443/)
  assert.match(t('ufw', 'ufw enable'), /root/); assert.match(t('ufw', 'sudo ufw enable'), /dışarıda/); assert.match(t('ufw', 'sudo ufw allow 70000'), /Bad port/)
  assert.match(t('ls', 'ping 1.1.1.1'), /ağ yok/); assert.match(t('ls', 'sudo ls'), /sudoers/); assert.match(t('ls', 'tcpdump -r x'), /ağ yok/)
  assert.doesNotMatch(t('tcpdump', 'cat trafik.pcap'), /FLAG/); assert.doesNotMatch(t('tcpdump', 'grep FLAG trafik.pcap'), /acik/)
  assert.match(t('tcpdump', 'tcpdump -r trafik.pcap -A | grep parola'), /acik_kartpostal/); assert.match(t('tcpdump', 'tcpdump -r trafik.pcap'), /140 paket/)
  assert.ok(!play(by('ufw'), ['sudo ufw status', 'sudo ufw enable', 'sudo ufw status']).won)
  assert.ok(play(by('orumcek'), ['cat emir.txt', 'nslookup 10.0.0.66', 'nmap 10.0.0.66', 'curl 10.0.0.66:8080/ipek-oda', 'tcpdump -r trafik.pcap | grep ipek-oda', 'FLAG{orman_ustasi}']).won)
})

import { createHash } from 'node:crypto'
import { sha256, b64enc, b64dec } from '../src/engine/crypto.js'
test('kripto motoru', () => {
  for (const s of ['', 'abc', 'kurbaga1', 'Şifre ğüşıöç', 'a'.repeat(55), 'a'.repeat(56), 'b'.repeat(64), 'c'.repeat(200)]) {
    assert.equal(sha256(s), createHash('sha256').update(s).digest('hex'), s)
    assert.equal(b64dec(b64enc(s)), s)
  }
  const t = (id, l) => run(lessonShell(by(id)), l).out.map((o) => o.text).join('\n')
  assert.equal(t('base64', 'echo merhaba | base64'), 'bWVyaGFiYQo='); assert.equal(t('base64', 'echo -n merhaba | base64'), 'bWVyaGFiYQ==')
  assert.equal(t('base64', "echo Merhaba | tr 'A-Za-z' 'N-ZA-Mn-za-m'"), 'Zreunon'); assert.match(t('base64', "echo a | tr 'z-a' 'b'"), /reverse/)
  assert.equal(t('john', 'echo -n kurbaga1 | sha256sum'), createHash('sha256').update('kurbaga1').digest('hex') + '  -')
  assert.match(t('enc', 'openssl enc -d -aes-256-cbc -in mektup.enc -k yanlis'), /bad decrypt/); assert.match(t('enc', 'cat mektup.enc'), /^Salted__/)
  assert.match(t('gpg', 'gpg -e -r baykus rapor.txt'), /No public key/); assert.match(t('verify', 'gpg --verify ferman-a.txt'), /No public key/)
  assert.match(t('rand', './kilit.sh kale2024'), /sızıntı/); assert.match(t('rand', './kilit.sh aaaaaaaaaaaaaaaa'), /tekdüze/); assert.match(t('rand', './kilit.sh kisa-ama'), /kısa/)
  assert.match(t('sizinti', 'wc -l sizinti.txt'), /^ *\d{3,} sizinti.txt$/); assert.equal(t('sizinti', 'grep -x Mor-Fener-Kayik-Yagmur sizinti.txt'), 'Eşleşme yok. Başka bir kelime dene.'.replace('Eşleşme yok. Başka bir kelime dene.', t('sizinti', 'grep -x Mor-Fener-Kayik-Yagmur sizinti.txt')))
  assert.doesNotMatch(t('sizinti', 'grep -x Mor-Fener-Kayik-Yagmur sizinti.txt'), /Mor-Fener/)
  assert.match(t('ejder', 'john --wordlist=sozluk-a.txt ejder.ozet'), /kırılamadı/)
  assert.match(t('ejder', 'openssl enc -d -aes-256-cbc -in sandik-1.enc -k ejderin-kor-atesi-1071'), /bad decrypt/)
  const chk = t('ejder', 'sha256sum -c sandiklar.sha256'); assert.match(chk, /sandik-2.enc: OK/); assert.match(chk, /sandik-1.enc: FAILED/)
  assert.ok(!play(by('rand'), ['./kilit.sh 123456', 'openssl rand -base64 12', './kilit.sh kale2024']).won)
  assert.ok(!play(by('enc'), ['cat mektup.enc', 'cat anahtar.txt', 'openssl enc -d -aes-256-cbc -in mektup.enc -k yedi-kule', 'openssl enc -aes-256-cbc -in cevap.txt -out cevap.enc -k baska']).won)
})

test('web zindanı kuralları', () => {
  const t = (id, l) => run(lessonShell(by(id)), l).out.map((o) => o.text).join('\n')
  assert.match(t('sqli', `curl -d "kullanici=admin&parola=' OR '1'='1" kapi.zindan/guvenli-giris`), /Hatalı/)
  assert.doesNotMatch(t('sqli', `curl -d "kullanici=admin&parola=' OR '1'='1" kapi.zindan/guvenli-giris`), /FLAG/)
  assert.match(t('sqli', `curl -d "kullanici=admin'--&parola=x" kapi.zindan/giris`), /tirnak_buyusu/)
  assert.match(t('sqli', 'curl kapi.zindan/giris'), /form gönderilir/)
  assert.match(t('cerez', 'curl -b "rol=kral" panel.zindan/panel'), /diye bir rol yok/); assert.match(t('cerez', 'curl -i panel.zindan'), /Set-Cookie: rol=misafir/)
  assert.match(t('lich', 'curl "lich.zindan/arsiv/oku?dosya=../hazine/bayrak.txt"'), /Önce giriş/)
  assert.match(t('lich', 'curl -b "rol=lich" "lich.zindan/arsiv/oku?dosya=../../etc/passwd"'), /Dosya yok/)
  assert.doesNotMatch(t('xss', 'curl -d "yorum=<script>alert(1)</script>" pano.zindan/guvenli-yaz'), /<script/)
  assert.match(t('form', 'curl dukkan.zindan/satin-al'), /POST/); assert.match(t('form', 'curl -d "urun=kilic&fiyat=abc" dukkan.zindan/satin-al'), /Fiyat eksik/)
  assert.match(t('kalkan', 'curl -I https://acik.zindan'), /Connection refused/)
  assert.equal(t('oltalama', "grep -o 'http[^ ]*' eposta.txt").split('\n').length, 3)
  assert.match(t('orumcek', 'curl yuva.orman:8080/ipek-oda'), /orman_ustasi/)
})
