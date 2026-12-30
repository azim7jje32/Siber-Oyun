// Bölüm 2: Ağ Ormanı. Biçim terminal-koyu.js ile aynı; farkı `net`: dersin sanal ağı (engine/net.js).
// Host seçenekleri: shown (adresi baştan görünür), label (sahnedeki adı).
import { file, HOME, peek } from '../engine/shell.js'

const ME = '10.0.0.7'
const OWL = '10.0.0.20'
const NEST = '10.0.0.66'
const owl = { name: 'baykus.orman', label: 'Baykuş', up: true, ms: 3, ports: { 22: ['ssh', 'OpenSSH 9.6'], 80: ['http', 'nginx 1.24'] }, web: { 80: { '/': '<h1>Baykuş Postası</h1>\n<p>Mektubunuz emin kanatlarda.</p>' } } }
const net = (hosts, more) => ({ ip: ME, hosts, ...more })
const demoNet = net({ '10.0.0.5': { name: 'sincap.orman', up: true, ms: 2, hops: ['10.0.0.1'], ports: { 22: ['ssh', 'OpenSSH 9.6'], 80: ['http', 'nginx 1.24'] }, web: { 80: { '/': '<h1>Sincap Fındık Evi</h1>' } } } }, { listen: [{ port: 22, name: 'ssh', program: 'sshd' }, { port: 631, name: 'ipp', program: 'yazici' }] })

// Sahte trafik kaydı. special: sıra -> paket
function capture(count, special) {
  return file('ÔÃ²¡ (ikili kayıt: cat ile okunmaz, tcpdump -r ile açılır)', {
    packets: Array.from({ length: count }, (_, i) => {
      const time = `21:${String(Math.floor(i / 20)).padStart(2, '0')}:${String((i * 3) % 60).padStart(2, '0')}`
      const src = `10.0.0.${[7, 9, 12, 15][(i * 3 + (i >> 2)) % 4]}`, sp = 50000 + i * 7
      const usual = i % 3 ? { dst: '10.0.0.30', dp: 443, info: 'HTTPS (sifreli)', data: ['9f.a1..7c.e0', 'x8#..q!..2b', '..u7%k..0d.'][i % 3] + '..' } : { dst: '10.0.0.53', dp: 53, info: 'DNS sorgu', data: 'A? baykus.orman' }
      return { time, src, sp, ...usual, ...special[i] }
    }),
  })
}
const web = (dst, dp, info, data = info) => ({ dst, dp, info: `HTTP: ${info}`, data })

const FLAG7 = 'FLAG{baykus_postasi}', FLAG8 = 'FLAG{acik_kartpostal}', FLAG10 = 'FLAG{orman_ustasi}'
const has = (s, p) => !!peek(s, `${HOME}/${p}`)

export default [
  {
    id: 'ip', title: 'Fenerinin Adresi', command: 'ip', xp: 60, badge: 'adres-sahibi',
    story: 'Ormana girdin ve sana bir fener verdiler. Ormandaki her fenerin bir adresi var; ulaklar seni ancak onunla bulur. Önce kendi adresini öğren.',
    learned: '`127.0.0.1` hep kendini, `10.` ya da `192.168.` ile başlayanlar ise iç ağı gösterir. Dışarıdan görünmezler.',
    guide: {
      what: 'IP adresi, ağdaki her cihazın numarasıdır. `ip addr` sana kendi numaranı söyler: `inet` yazan satıra bak.',
      life: 'Evinin posta adresi gibi. Adresin yoksa mektup gelmez. `ip route` de mahalleden şehre çıkan kapıyı gösterir: evindeki modem.', icon: 'pin',
      parts: [{ t: 'ip', kind: 'komut', d: 'Ağ ayarlarını göster' }, { t: 'addr', kind: 'hedef', d: 'address: adreslerim. `route` yazarsan çıkış kapısı' }],
      then: ['ip route'], net: net({}, { ip: '10.0.0.99' }),
      note: '`lo` satırı kendi kendine konuşmandır. Seni dışarıya tanıtan `eth0` satırıdır.',
    },
    chips: ['ip addr', 'ip route'], flag: ME,
    net: net({ '10.0.0.1': { label: 'Orman kapısı', shown: true, up: true } }),
    steps: [
      { text: 'Adreslerini göster: `ip addr`', on: (e) => e.type === 'ip' && e.what === 'addr' },
      { text: 'Ormanın çıkış kapısını bul: `ip route`', on: (e) => e.type === 'ip' && e.what === 'route' },
      { text: '`eth0` altındaki kendi adresini terminale yaz (eğik çizgiden öncesi)', on: (e) => e.type === 'flag' },
    ],
    hints: ['`ip addr` çıktısında iki tane `inet` var. 127 ile başlayan sen değil, aynadaki yansıman.', 'Adresin `10.0.0.7`. Yalnızca bunu yazıp Enter’a bas.'],
  },
  {
    id: 'ping', title: 'Yankı Vadisi', command: 'ping', xp: 60, badge: 'yanki-ustasi',
    story: 'Vadide dört fener var ama biri sönmüş ve karanlıkta hangisi olduğu seçilmiyor. Seslen, yankı vermeyeni bul.',
    learned: 'Yankı gelmemesi “kapalı” demek olmayabilir: bazı duvarlar ping’e bilerek susar. Uzmanlar tek işarete güvenmez.',
    guide: {
      what: '`ping` bir makineye “orada mısın?” diye seslenir. Cevap gelirse makine ayaktadır, `time` da cevabın kaç milisaniyede geldiğini söyler.',
      life: 'Vadiye bağırıp yankıyı dinlemek gibi. Yankı çabuk dönerse yakın, geç dönerse uzak. Hiç dönmezse ya kimse yok ya da susuyor.', icon: 'echo',
      parts: [{ t: 'ping', kind: 'komut', d: 'Seslen' }, { t: '-c 1', kind: 'bayrak', opt: true, d: 'count: kaç kez seslenileceği' }, { t: '10.0.0.5', kind: 'hedef', d: 'Kime? (adres ya da ad)' }],
      net: demoNet, note: 'Gerçek Linux’ta `-c` yazmazsan ping durmaz. `Ctrl + C` ile susturursun.',
    },
    chips: ['ping 10.0.0.11', 'ping 10.0.0.12', 'ping 10.0.0.13', 'ping 10.0.0.14'], flag: '10.0.0.13',
    net: net(Object.fromEntries([11, 12, 13, 14].map((n) => [`10.0.0.${n}`, { shown: true, up: n !== 13, ms: n - 8 }]))),
    steps: [
      { text: 'İlk fenere seslen: `ping 10.0.0.11`', on: (e) => e.type === 'ping' && e.ip.startsWith('10.0.0.1') },
      { text: 'Öbürlerini de dene, sönük olanı bul', on: (e) => e.type === 'ping' && e.ip === '10.0.0.13' },
      { text: 'Yankı vermeyenin adresini terminale yaz', on: (e) => e.type === 'flag' },
    ],
    hints: ['Sırayla 11, 12, 13 ve 14’e seslen. `100% packet loss` diyen sönmüş demektir.', 'Sönük fener `10.0.0.13`. Önce ping at, sonra adresi tek başına yaz.'],
  },
  {
    id: 'dns', title: 'İsim Ağacı', command: 'nslookup', xp: 70, badge: 'isim-bilen',
    story: 'Kimse numara ezberlemez; herkes “baykuş” der. İsim Ağacı adları adreslere çevirir. Bu gece `10.0.0.66` adresinden garip sesler geldi: kim o?',
    learned: 'Saldırganlar tanıdık adlara benzeyen sahte adlar kurar. Adın hangi adrese gittiğine bakmak, ilk kontrol noktasıdır.',
    guide: {
      what: 'DNS, adları IP adreslerine çeviren rehberdir. `nslookup` bu rehbere soru sorar. Adres verirsen tersine, adı söyler.',
      life: 'Telefonundaki kişi listesi gibi: “Annem”e basarsın, telefon numarayı bulup arar. Numaradan kişiyi de bulabilirsin.', icon: 'tree',
      parts: [{ t: 'nslookup', kind: 'komut', d: 'Rehbere sor' }, { t: 'sincap.orman', kind: 'hedef', d: 'Sorulan ad (ya da adres)' }],
      then: ['nslookup 10.0.0.5'], net: demoNet,
    },
    chips: ['nslookup baykus.orman', 'ping ', 'nslookup 10.0.0.66'],
    net: net({ [OWL]: owl, '10.0.0.66': { name: 'tilki.orman', label: 'Yabancı', up: true, ms: 9 } }),
    steps: [
      { text: 'Baykuşun adresini sor: `nslookup baykus.orman`', on: (e) => e.type === 'dns' && e.ip === OWL },
      { text: 'Çıkan adrese seslen', on: (e) => e.type === 'ping' && e.ip === OWL },
      { text: 'Şimdi tersine sor: `10.0.0.66` kim?', on: (e) => e.type === 'dns' && e.ip === NEST && e.reverse },
    ],
    hints: ['`Address` satırındaki numarayı al, başına `ping` koy.', 'Sırayla: `nslookup baykus.orman`, `ping 10.0.0.20`, `nslookup 10.0.0.66`'],
  },
  {
    id: 'traceroute', title: 'Kayıp Ulak', command: 'traceroute', xp: 70, badge: 'yol-okuyan',
    story: 'Kaleye giden ulak geri dönmedi. Yol birkaç köprüden geçiyor ve biri yıkılmış. Ulağın en son nerede görüldüğünü bul.',
    learned: 'İnternet yavaşladığında uzmanlar önce bunu yapar: sorun sende mi, yolda mı, karşıda mı?',
    guide: {
      what: 'Paketler hedefe tek adımda gitmez, yönlendirici denen duraklardan geçer. `traceroute` bu durakları sırayla listeler.',
      life: 'Kargo takibi gibi: şubeden çıktı, aktarma merkezine ulaştı, dağıtıma çıktı. Paket kaybolduysa en son görüldüğü yere bakarsın.', icon: 'path',
      parts: [{ t: 'traceroute', kind: 'komut', d: 'Yolu izle' }, { t: 'sincap.orman', kind: 'hedef', d: 'Nereye giden yol?' }],
      net: demoNet, note: '`* * *` gören durak cevap vermemiş demektir.',
    },
    chips: ['ping kale.orman', 'traceroute kale.orman'], flag: '10.0.3.1',
    net: net({ '10.0.0.1': { label: 'Kapı', up: true }, '10.0.2.1': { label: 'Taş köprü', up: true }, '10.0.3.1': { label: 'Asma köprü', up: true }, '10.0.9.1': { name: 'kale.orman', label: 'Kale', up: false, hops: ['10.0.0.1', '10.0.2.1', '10.0.3.1', null] } }),
    steps: [
      { text: 'Kaleye seslen: `ping kale.orman`', on: (e) => e.type === 'ping' && e.ip === '10.0.9.1' },
      { text: 'Yolu durak durak izle: `traceroute kale.orman`', on: (e) => e.type === 'trace' && e.ip === '10.0.9.1' },
      { text: 'Cevap veren son durağın adresini yaz', on: (e) => e.type === 'flag' },
    ],
    hints: ['Yıldızlardan hemen önceki satıra bak. Ulak en son orada görüldü.', 'Son cevap veren durak `10.0.3.1`.'],
  },
  {
    id: 'ss', title: 'Açık Kapılar', command: 'ss', xp: 70, badge: 'kapi-bekcisi',
    story: 'Kulübende hangi kapıların açık olması gerektiği `izinli.txt` dosyasında yazıyor. Ama gece rüzgâr esiyor: listede olmayan bir kapı açık kalmış.',
    learned: 'Gereksiz her açık kapı, saldırgana bir davettir. Uzmanlar düzenli olarak “hangi kapı neden açık?” diye sorar.',
    guide: {
      what: 'Port, bir bilgisayardaki numaralı kapıdır: web `80`, güvenli web `443`, uzaktan giriş `22`. `ss` hangi kapılarda birinin beklediğini gösterir.',
      life: 'IP adresi apartmanın adresi, port ise daire numarası. Ulak doğru apartmana gelse de zili doğru dairede çalmalı.', icon: 'door',
      parts: [
        { t: 'ss', kind: 'komut', d: 'Kapıları göster' },
        { t: '-tl', kind: 'bayrak', d: 't: TCP kapıları, l: dinleyenler (listen)' },
        { t: '-n', kind: 'bayrak', opt: true, on: true, d: 'numeric: ad yerine numara yaz' },
        { t: '-p', kind: 'bayrak', opt: true, d: 'process: kapıyı hangi program açmış?' },
      ],
      net: demoNet, note: 'Hepsi birleşir: `ss -tlnp`',
    },
    chips: ['cat izinli.txt', 'ss -tln', 'ss -tlnp'], flag: '4444',
    home: () => ({ 'izinli.txt': file('Açık olması gereken kapılar:\n22  uzaktan giriş\n80  web sayfam') }),
    net: net({}, { listen: [{ port: 22, name: 'ssh', program: 'sshd' }, { port: 80, name: 'http', program: 'nginx' }, { port: 4444, name: 'krb524', program: 'solucan.bin' }] }),
    steps: [
      { text: 'İzinli kapıları oku: `cat izinli.txt`', on: (e) => e.type === 'cat' },
      { text: 'Açık kapıları listele: `ss -tln`', on: (e) => e.type === 'ss' && e.numeric },
      { text: 'Kapıları kimin açtığına bak: `-p` ekle', on: (e) => e.type === 'ss' && e.prog },
      { text: 'Listede olmayan kapının numarasını yaz', on: (e) => e.type === 'flag' },
    ],
    hints: ['Dosyada iki kapı var, ekranda üç. Fazla olan hangisi?', '`ss -tlnp` yaz. `solucan.bin` programının açtığı kapı: `4444`'],
  },
  {
    id: 'nmap', title: 'Kapı Sayan', command: 'nmap', xp: 80, badge: 'kapi-sayan',
    story: 'Baykuş senden yardım istedi: kulesinde unutulmuş eski bir kapı varmış. Başkasının kapılarını yoklamadan önce izin mektubunu oku.',
    learned: 'Telnet (23) her şeyi, parolayı bile açık yollar; yerini şifreli SSH almıştır. Ve altın kural: yalnızca yazılı iznin olan yeri tara.',
    guide: {
      what: '`nmap` uzaktaki bir makinenin kapılarını tek tek yoklar ve açık olanları listeler. `ss` kendi evine, `nmap` dışarıdan bir eve bakar.',
      life: 'Güvenlik görevlisinin gece bütün kapı kollarını yoklaması gibi. Kendi binandaysa görevdir, başkasının binasındaysa suç.', icon: 'radar',
      parts: [{ t: 'nmap', kind: 'komut', d: 'Kapıları yokla' }, { t: '-sV', kind: 'bayrak', opt: true, d: 'version: kapının ardındaki programın sürümünü de sor' }, { t: 'sincap.orman', kind: 'hedef', d: 'Hangi makine' }],
      net: demoNet,
    },
    chips: ['cat izin.txt', 'nmap baykus.orman', 'nmap -sV baykus.orman'], flag: '23',
    home: () => ({ 'izin.txt': file('Yalnızca baykus.orman taranabilir.\nKulemde SSH ve web olmalı, fazlasını bana söyle.\nİmza: Baykuş') }),
    net: net({ [OWL]: { ...owl, ports: { 22: ['ssh', 'OpenSSH 9.6'], 23: ['telnet', 'Linux telnetd (eski)'], 80: ['http', 'nginx 1.24'] } }, '10.0.0.30': { name: 'ayi.orman', label: 'Ayı', shown: true, up: true } }, { allowed: [OWL] }),
    steps: [
      { text: 'İzin mektubunu oku: `cat izin.txt`', on: (e) => e.type === 'cat' },
      { text: 'Kapıları yokla: `nmap baykus.orman`', on: (e) => e.type === 'nmap' && e.ip === OWL },
      { text: 'Sürümlere de bak: `-sV` ekle', on: (e) => e.type === 'nmap' && e.ip === OWL && e.version },
      { text: 'Unutulmuş kapının numarasını yaz', on: (e) => e.type === 'flag' },
    ],
    hints: ['Baykuş SSH ve web olmalı demişti. Üçüncü hizmet ne?', '`nmap -sV baykus.orman` çıktısında “eski” yazan satır: kapı `23`'],
  },
  {
    id: 'curl', title: 'Baykuş Postası', command: 'curl', xp: 80, badge: 'ulak',
    story: 'Baykuşun web sayfasında gizli bir köşe var. Tarayıcı süsü gösterir, sen perdenin arkasına bakacaksın. İpucu: siteler saklamak istedikleri yolları `robots.txt` dosyasına yazar.',
    learned: '`robots.txt` gizlemez, aksine yolu gösterir. Saklamak istediğin sayfaya parola koyman gerekir.',
    guide: {
      what: '`curl` bir web sayfasını tarayıcı olmadan, ham haliyle getirir. Sayfanın arkasındaki gerçek metni görürsün.',
      life: 'Lokantada tabağı beklemek yerine mutfağa girip tarife bakmak gibi. Garsonun getirmediği şeyler de orada durur.', icon: 'owl',
      parts: [{ t: 'curl', kind: 'komut', d: 'Sayfayı getir' }, { t: '-I', kind: 'bayrak', opt: true, d: 'Yalnızca zarfı (başlıkları) göster' }, { t: 'http://sincap.orman', kind: 'hedef', d: 'Adres. Sonuna `/sayfa` eklenebilir' }],
      net: demoNet,
    },
    chips: ['curl baykus.orman', 'curl -I baykus.orman', 'curl baykus.orman/robots.txt'], flag: FLAG7,
    net: net({ [OWL]: { ...owl, web: { 80: { ...owl.web[80], '/robots.txt': 'User-agent: *\nDisallow: /gizli-yuva', '/gizli-yuva': `<h1>Gizli yuva</h1>\n<!-- Kimse bulamaz sanmıştım: ${FLAG7} -->` } } } }),
    steps: [
      { text: 'Sayfayı getir: `curl baykus.orman`', on: (e) => e.type === 'curl' && e.page === '/' && !e.head },
      { text: 'Yalnızca zarfa bak: `-I` ekle', on: (e) => e.type === 'curl' && e.head },
      { text: 'Gizli yolları oku: `curl baykus.orman/robots.txt`', on: (e) => e.type === 'curl' && e.page === '/robots.txt' },
      { text: 'Yasaklanan sayfayı getir', on: (e) => e.type === 'curl' && e.page === '/gizli-yuva' && !e.head },
      { text: 'Bulduğun bayrağı terminale yaz', on: (e) => e.type === 'flag' },
    ],
    hints: ['`Disallow` yazan satırdaki yolu, sitenin adının hemen sonuna ekle.', '`curl baykus.orman/gizli-yuva` yaz, sonra `FLAG{` ile başlayan kısmı gir.'],
  },
  {
    id: 'tcpdump', title: 'Paket Avı', command: 'tcpdump', xp: 90, badge: 'paket-avcisi',
    story: 'Muhafızlar dün geceki ulak trafiğini `trafik.pcap` dosyasına kaydetmiş. Birisi parolasını şifresiz yollamış. Bul ki uyaralım; parola aynı zamanda bayrağın.',
    learned: 'Adres çubuğundaki kilit (HTTPS) tam da bunun için var. Kilitsiz sayfaya parola yazılmaz.',
    guide: {
      what: 'Ağdaki her şey paket denen küçük parçalarla gider. `tcpdump` kaydedilmiş paketleri okur: kim, kime, hangi kapıdan, ne yolladı?',
      life: 'HTTP (port `80`) kartpostaldır: postacı bile okur. HTTPS (port `443`) kapalı zarftır: herkes zarfı görür ama içini okuyamaz.', icon: 'mail',
      parts: [{ t: 'tcpdump', kind: 'komut', d: 'Paketleri göster' }, { t: '-r ornek.pcap', kind: 'bayrak', d: 'read: bu kayıt dosyasını oku' }, { t: '-A', kind: 'bayrak', opt: true, d: 'Paketlerin içini de yazı olarak göster' }, { t: 'port 80', kind: 'hedef', opt: true, d: 'Yalnızca bu kapının trafiği' }],
      demo: () => ({ 'ornek.pcap': capture(4, { 2: web('10.0.0.20', 80, 'GET /', 'GET / Merhaba baykus!') }) }), net: demoNet,
    },
    chips: ['ls', 'tcpdump -r trafik.pcap', 'tcpdump -r trafik.pcap port 80', 'tcpdump -r trafik.pcap -A port 80'], flag: FLAG8,
    home: () => ({ 'trafik.pcap': capture(140, { 22: web(OWL, 80, 'GET /'), 58: web(OWL, 80, 'GET /hava-durumu'), 91: web(OWL, 80, 'POST /giris', `kullanici=tavsan&parola=${FLAG8}`), 120: web(OWL, 80, 'GET /cikis') }) }),
    net: net({ [OWL]: { ...owl, shown: true }, '10.0.0.30': { label: 'Posta', shown: true, up: true } }),
    steps: [
      { text: 'Kaydı aç: `tcpdump -r trafik.pcap`', on: (e) => e.type === 'pcap' },
      { text: 'Yalnızca kartpostalları süz: sona `port 80` ekle', on: (e) => e.type === 'pcap' && e.filter === 'port 80' },
      { text: 'Paketlerin içini aç: `-A` ekle', on: (e) => e.type === 'pcap' && e.ascii && e.shown.some((p) => p.data.includes(FLAG8)) },
      { text: 'Bulduğun bayrağı terminale yaz', on: (e) => e.type === 'flag' },
    ],
    hints: ['140 paketin yalnızca 4’ü şifresiz. Önce `port 80` ile onları ayır.', 'Tam komut: `tcpdump -r trafik.pcap -A port 80`. Parola kelimesinden sonrasını yaz.'],
    broken: (s) => (has(s, 'trafik.pcap') ? null : 'Trafik kaydı yerinde değil.'),
  },
  {
    id: 'ufw', title: 'Orman Çiti', command: 'ufw', xp: 80, badge: 'cit-ustasi',
    story: 'Kurtlar eski telnet kapısından (`23`) giriyor. Kulübenin çevresine çit kur: SSH (`22`) girebilsin, telnet giremesin.',
    learned: 'Önce izin ver, sonra çiti kapat. Sırayı karıştıran yöneticiler kendi sunucularının dışında kalır.',
    guide: {
      what: 'Güvenlik duvarı, hangi kapıya kimin gelebileceğine karar verir. `ufw` onu yönetir. Yönetici işi olduğu için başına `sudo` konur.',
      life: 'Davetli listesi olan bir kapı görevlisi gibi. Listede adı olan girer, yasaklı olan geri çevrilir. Görevliye talimatı yalnızca ev sahibi verir.', icon: 'fence',
      parts: [{ t: 'sudo', kind: 'bayrak', d: 'Bunu yönetici olarak yap' }, { t: 'ufw', kind: 'komut', d: 'Güvenlik duvarı' }, { t: 'allow 22', kind: 'hedef', d: '`allow` izin ver, `deny` engelle; sonra kapı numarası' }],
      then: ['sudo ufw enable', 'sudo ufw status'], net: net({}, {}),
    },
    chips: ['sudo ufw status', 'sudo ufw allow 22', 'sudo ufw deny 23', 'sudo ufw enable'],
    net: net({ '10.0.0.40': { label: 'Dost', shown: true, up: true }, '10.0.0.44': { label: 'Kurt', shown: true, up: true } }, { listen: [{ port: 22, name: 'ssh', program: 'sshd' }, { port: 23, name: 'telnet', program: 'telnetd' }] }),
    steps: [
      { text: 'Çitin durumuna bak: `sudo ufw status`', on: (e) => e.type === 'ufw' && e.action === 'status' },
      { text: 'Dosta izin ver: `sudo ufw allow 22`', on: (e) => e.type === 'ufw' && e.fw.rules[22] === 'ALLOW' },
      { text: 'Kurdu engelle: `sudo ufw deny 23`', on: (e) => e.type === 'ufw' && e.fw.rules[23] === 'DENY' },
      { text: 'Çiti kapat: `sudo ufw enable`', on: (e) => e.type === 'ufw' && e.fw.on && e.fw.rules[22] === 'ALLOW' && e.fw.rules[23] === 'DENY' },
      { text: 'Durumu yeniden kontrol et', on: (e) => e.type === 'ufw' && e.action === 'status' && e.fw.on && e.fw.rules[22] === 'ALLOW' && e.fw.rules[23] === 'DENY' },
    ],
    hints: ['Her komut `sudo ufw` ile başlar. Önce izinler, en son `enable`.', 'Sırayla: `sudo ufw status`, `sudo ufw allow 22`, `sudo ufw deny 23`, `sudo ufw enable`, `sudo ufw status`'],
  },
  {
    id: 'orumcek', title: 'Örümcek Kraliçe Final Sınavı', command: 'boss', xp: 240, badge: 'orman-ustasi', boss: 'Örümcek Kraliçe', bossSprite: 'spider',
    story: 'Ormanın bütün ağlarını ören Kraliçe, bayrağı yuvasındaki gizli bir odaya sakladı. Yuvayı bul, açık kapısını keşfet, elçilerinin trafiğinden odanın adını öğren.',
    learned: 'Adı çözdün, kapıyı buldun, trafiği okudun, gizli sayfaya ulaştın. Ağ güvenliği uzmanlarının izinli testleri de bu sırayla yürür.',
    guide: {
      what: 'Yeni komut yok. Kraliçe dört şeyi sınayacak: adı çöz (`nslookup`), kapıyı bul (`nmap`), trafiği oku (`tcpdump`), sayfayı getir (`curl`).',
      life: 'Dedektif gibi düşün: önce adres, sonra hangi kapı açık, sonra kim girip çıkmış, en son içeri bak.', icon: 'web',
      parts: [{ t: 'curl', kind: 'komut', d: 'Sayfayı getir' }, { t: 'sincap.orman:8080', kind: 'hedef', d: 'İki nokta üst üsteden sonrası kapı numarası. Yazmazsan 80 sayılır' }],
      net: net({ '10.0.0.5': { name: 'sincap.orman', up: true, ports: { 8080: ['http', 'nginx'] }, web: { 8080: { '/': '<h1>Arka kapıya hoş geldin</h1>' } } } }),
      note: 'Her doğru hamle Kraliçenin canını azaltır.',
    },
    chips: ['ls', 'cat emir.txt', 'nslookup ', 'nmap ', 'curl ', 'tcpdump -r '], flag: FLAG10,
    home: () => ({
      'emir.txt': file('Kraliçenin yuvası: yuva.orman (tarama iznin var)\nElçilerin kaydı: trafik.pcap\nOdanın adı, yuvanın kapısından geçen trafikte saklı.'),
      'trafik.pcap': capture(160, { 35: web(OWL, 80, 'GET /'), 72: web(NEST, 8080, 'GET /'), 104: web(NEST, 8080, 'GET /ipek-oda'), 140: web(OWL, 80, 'GET /robots.txt') }),
    }),
    net: net({ [OWL]: owl, [NEST]: { name: 'yuva.orman', label: 'Yuva', up: true, ms: 13, ports: { 22: ['ssh', 'OpenSSH 9.6'], 8080: ['http', 'orumcek-ag 6.6'] }, web: { 8080: { '/': '<h1>Yuvama hoş geldin, küçük sinek</h1>\n<p>Gerçek odamın adını yalnızca elçilerim bilir.</p>', '/ipek-oda': `<h1>İpek Oda</h1>\n<p>Ağımı çözdün... ${FLAG10}</p>` } } } }, { allowed: [NEST] }),
    steps: [
      { text: 'Emri oku', on: (e) => e.type === 'cat' && e.path.endsWith('/emir.txt') },
      { text: 'Yuvanın adresini öğren', on: (e) => e.type === 'dns' && e.ip === NEST },
      { text: 'Yuvanın açık kapılarını bul', on: (e) => e.type === 'nmap' && e.ip === NEST },
      { text: 'Web kapısını çal, sayfasını getir', on: (e) => e.type === 'curl' && e.ip === NEST },
      { text: 'O kapının trafiğinden gizli odanın adını öğren', on: (e) => (e.type === 'pcap' && e.filter && e.shown.some((p) => p.info.includes('ipek-oda'))) || (e.type === 'grep' && e.hits.some((l) => l.includes('ipek-oda'))) },
      { text: 'Gizli odanın sayfasını getir', on: (e) => e.type === 'curl' && e.page === '/ipek-oda' && !e.head },
      { text: 'Bayrağı Kraliçeye göster: terminale yaz', on: (e) => e.type === 'flag' },
    ],
    hints: ['Başlangıç: `cat emir.txt`, `nslookup yuva.orman`, `nmap yuva.orman`', 'Web sayfası 8080 kapısında: `curl yuva.orman:8080`. Trafiği aynı kapıya göre süz: `tcpdump -r trafik.pcap port 8080`', 'Son hamle: `curl yuva.orman:8080/ipek-oda`, sonra bayrağı yaz.'],
    broken: (s) => (has(s, 'trafik.pcap') && has(s, 'emir.txt') ? null : 'Görev dosyaları yerinde değil.'),
  },
]
