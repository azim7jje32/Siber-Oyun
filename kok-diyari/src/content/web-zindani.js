// Bölüm 4: Web Zindanı. Biçim ag-ormani.js ile aynı: dersin `net` nesnesi sanal sitelerdir.
// Sayfa bir yazı ya da (req) => { status, headers, body, tag } fonksiyonudur. Gerçek siteye istek gitmez.
import { file, HOME, normalize, peek } from '../engine/shell.js'

const ME = '10.0.6.7'
const has = (s, p) => !!peek(s, `${HOME}/${p}`)
const net = (hosts) => ({ ip: ME, dns: '10.0.6.53', hosts })
// Bir site: ad, etiket, sayfalar (80. kapı) ve isteğe bağlı 443 sayfaları
const site = (name, label, pages, more = {}) => ({ name, label, shown: true, up: true, ms: 6, ports: { 80: ['http', 'nginx 1.24'], ...(more.tls ? { 443: ['https', 'nginx 1.24'] } : {}) }, web: { 80: pages, ...(more.tls ? { 443: more.tls } : {}) }, ...more.extra })
const esc = (s) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])

const F = {
  form: 'FLAG{musteri_her_zaman_hakli_degil}', cookie: 'FLAG{cerez_kiligi}', idor: 'FLAG{baskasinin_faturasi}',
  path: 'FLAG{iki_nokta_bir_kapi}', xss: 'FLAG{pano_buyusu}', sqli: 'FLAG{tirnak_buyusu}', boss: 'FLAG{zindan_ustasi}',
}

// SQL enjeksiyonu için küçük, kasıtlı olarak açık bir giriş sayfası
function login(req, { safe, flag, after }) {
  if (req.method !== 'POST') return { status: 405, body: '<h1>Giriş</h1>\n<form method="post"> kullanici, parola </form>', say: 'Bu sayfaya form gönderilir: curl -d "kullanici=...&parola=..." adres' }
  const u = req.data.kullanici ?? '', p = req.data.parola ?? ''
  if (safe) return { status: 401, body: "SQL: SELECT * FROM uyeler WHERE ad = ? AND parola = ?\nHatalı kullanıcı adı ya da parola.", say: 'Bu kapı soruyu ve cevabı ayrı tutuyor: tırnakların sadece yazı olarak kaldı.', tag: 'safe' }
  const sql = `SELECT * FROM uyeler WHERE ad='${u}' AND parola='${p}'`
  const both = `${u}' ${p}`
  if ((sql.match(/'/g) ?? []).length % 2 && !/'\s*(--|#)/.test(u)) return { status: 500, body: `SQL: ${sql}\nSQL hatası: near "${p || u}": syntax error`, say: 'Tırnak sayısı bozuldu: sorgu yarıda kaldı. Bu, kapının tırnağa açık olduğunun işareti.', tag: 'error' }
  if (/'\s*or\s+'?(\w+)'?\s*=\s*'?\1/i.test(both) || /'\s*(--|#)/.test(u)) return { body: `SQL: ${sql}\n${after.body}`, headers: after.headers, tag: 'bypass', say: 'Sorgunun anlamı değişti: koşul her zaman doğru oldu.' }
  return { status: 401, body: `SQL: ${sql}\nHatalı kullanıcı adı ya da parola.`, tag: 'fail' }
}

// Sunucunun kendi dosyaları (yol atlama için)
const SERVER = {
  '/srv/resimler/kale.png': '\u2591\u2592\u2593 (kale.png: 2 KB resim) \u2593\u2592\u2591',
  '/srv/resimler/ejder.png': '\u2591\u2592\u2593 (ejder.png: 3 KB resim) \u2593\u2592\u2591',
  '/srv/gizli/bayrak.txt': `Buraya hiç kimse gelmemeliydi.\n${F.path}`,
  '/etc/passwd': 'root:x:0:0:root:/root:/bin/bash\nwww-data:x:33:33::/var/www:/usr/sbin/nologin\ncirak:x:1000:1000::/home/cirak:/bin/bash',
}
const serve = (base, files, extra = {}) => (req) => {
  const name = req.query.dosya
  if (!name) return { status: 400, body: 'Hangi dosya? ?dosya=ad', ...extra }
  const path = normalize(base, name)
  if (!Object.hasOwn(files, path)) return { status: 404, body: `Dosya yok: ${path}` }
  return { body: files[path], tag: path.startsWith(base + '/') ? 'ok' : path === '/etc/passwd' ? 'passwd' : 'escape', say: path.startsWith(base + '/') ? undefined : `Sunucu ${base} dışına çıktı: ${path}` }
}

// Lich'in zindanı
const LICH = {
  '/srv/arsiv/gunluk.txt': 'Lich’in günlüğü, 13. gece:\nHazinemi arşivin bir üst katına, hazine klasörüne koydum.\nArşiv bekçisi yalnızca dosya adına bakar, yola değil.',
  '/srv/hazine/bayrak.txt': `Lich’in hazinesi. Zindan artık senin.\n${F.boss}`,
}
const lichOnly = (req, then) => (req.cookies.rol === 'lich' ? then() : { status: 403, body: req.cookies.rol ? `"${esc(req.cookies.rol)}" rolü arşive giremez. Yalnızca lich.` : 'Önce giriş yap.', tag: 'denied' })

const lessons = [
  {
    id: 'oltalama', title: 'Sahte Adres', command: 'grep -o', xp: 70, badge: 'olta-yakalayan',
    story: 'Bankadan “ACİL” bir e-posta geldi: hesabın 24 saat içinde kapanacakmış. Mektupta üç bağlantı var. Hangisi gerçekten bankaya gidiyor?',
    learned: 'Bir adresin sahibi, ilk `/` işaretinden hemen önceki son iki parçadır. `zindan-banka.com.giris-dogrula.xyz` bankanın değil, `giris-dogrula.xyz` sahibinindir. Acele ettiren mektup, ilk alarm işaretidir.',
    guide: {
      what: 'Oltalama (phishing), sahte bir mesajla seni sahte bir sayfaya götürüp parolanı aldırma oyunudur. `grep -o` bir yazının içinden yalnızca aradığın parçayı, örneğin bağlantıları süzer.',
      life: 'Kapına postacı kılığında biri geldi. Üniforması doğru, ama kartındaki şirket adı farklı. Kılığa değil, karta bak.', icon: 'hook',
      parts: [{ t: 'grep', kind: 'komut', d: 'Ara' }, { t: '-o', kind: 'bayrak', opt: true, on: true, d: 'only: satırın tamamı yerine yalnızca eşleşen parça' }, { t: "'http[^ ]*'", kind: 'hedef', d: '“http ile başlayıp boşluğa kadar” demek' }, { t: 'mesaj.txt', kind: 'hedef', d: 'Nerede' }],
      demo: () => ({ 'mesaj.txt': file('Kampanya için tıkla: http://ornek.com/kis\nYardım: https://yardim.ornek.com') }), net: net({}),
      note: 'Gerçek sahip: son nokta ve ondan önceki parça. `kampanya.zindan-banka.com` hâlâ bankanındır.',
    },
    chips: ['cat eposta.txt', "grep -o 'http[^ ]*' eposta.txt", 'nslookup zindan-banka.com', 'nslookup zindan-banka.com.giris-dogrula.xyz'], flag: 'giris-dogrula.xyz',
    home: () => ({ 'eposta.txt': file('Kimden: Zindan Bankası <guvenlik@zindan-banka.com>\nKonu: ACİL! Hesabınız 24 saat içinde kapatılacak\n\nSayın müşterimiz, hesabınızda şüpheli hareket var.\nHemen giriş yapın: http://zindan-banka.com.giris-dogrula.xyz/hesap\nKış kampanyası: https://kampanya.zindan-banka.com/kis\nYardım: https://zindan-banka.com/yardim') }),
    net: net({ '10.0.4.10': { name: 'zindan-banka.com', label: 'Banka', up: true }, '10.0.4.11': { name: 'kampanya.zindan-banka.com', label: 'Kampanya', up: true }, '10.9.6.66': { name: 'zindan-banka.com.giris-dogrula.xyz', label: 'Yabancı', up: true } }),
    steps: [
      { text: 'E-postayı oku: `cat eposta.txt`', on: (e) => e.type === 'cat' },
      { text: "Bağlantıları süz: `grep -o 'http[^ ]*' eposta.txt`", on: (e) => e.type === 'grep' && e.pattern.includes('http') && e.hits.length >= 3 },
      { text: 'Bankanın gerçek adresini sor: `nslookup zindan-banka.com`', on: (e) => e.type === 'dns' && e.ip === '10.0.4.10' },
      { text: 'Şüpheli bağlantının adresini sor', on: (e) => e.type === 'dns' && e.ip === '10.9.6.66' },
      { text: 'Sahte bağlantının gerçek sahibini yaz (son iki parça)', on: (e) => e.type === 'flag' },
    ],
    hints: ['Bağlantılardan birinin adresi bankanınkinden çok farklı bir yere çıkıyor. Adın sonuna bak.', 'Sahte bağlantı `zindan-banka.com.giris-dogrula.xyz`. Sahibi son iki parça: `giris-dogrula.xyz`'],
  },
  {
    id: 'zarf', title: 'Mektubun Zarfı', command: 'grep -i', xp: 70, badge: 'zarf-okuyan',
    story: '“Zindan Lordu”ndan bir mektup: 1000 altın kazanmışsın! Gönderen adı doğru görünüyor. Ama her e-postanın görünmeyen bir zarfı vardır.',
    learned: '“Kimden” satırını herkes istediğini yazabilir. Zarftaki `Return-Path` ve `spf=fail` asıl göndereni ele verir. E-posta programındaki “özgün iletiyi göster” seçeneği bu zarfı açar.',
    guide: {
      what: 'Her e-postanın üstünde başlıklar vardır: kim yolladı, hangi sunucudan geçti, kimlik kontrolü (SPF) geçti mi? `grep -i` büyük-küçük harfe bakmadan bu satırları süzer.',
      life: 'Zarfın üstündeki gönderen adresi kalemle yazılır, herkes istediğini yazar. Ama postane damgası nereden atıldığını söyler. Damgaya bak.', icon: 'stamp',
      parts: [{ t: 'grep', kind: 'komut', d: 'Ara' }, { t: '-i', kind: 'bayrak', opt: true, on: true, d: 'ignore case: From da from da tutsun' }, { t: 'from', kind: 'hedef', d: 'Aranan kelime' }, { t: 'mektup.eml', kind: 'hedef', d: 'E-posta dosyası' }],
      demo: () => ({ 'mektup.eml': file('Return-Path: <sincap@orman.net>\nFrom: Sincap <sincap@orman.net>\nSubject: Fındık') }),
    },
    chips: ['cat odul.eml', 'grep -i from odul.eml', 'grep -i spf odul.eml', 'grep -i return odul.eml'], flag: 'odul-dagitim.top',
    home: () => ({ 'odul.eml': file('Return-Path: <kazanan@odul-dagitim.top>\nReceived: from mail.odul-dagitim.top (10.9.6.67)\n        by mx.zindan.web; Tue, 15 Dec 2026 03:12:44\nAuthentication-Results: mx.zindan.web;\n        spf=fail smtp.mailfrom=odul-dagitim.top;\n        dkim=none\nFrom: "Zindan Lordu" <lord@zindan.web>\nTo: cirak@zindan.web\nSubject: Tebrikler! 1000 altin kazandiniz\n\nOdulunuzu almak icin parolanizi bu mektuba cevap olarak yazin.') }),
    steps: [
      { text: 'Mektubu oku: `cat odul.eml`', on: (e) => e.type === 'cat' },
      { text: 'Gönderen satırlarını süz: `grep -i from odul.eml`', on: (e) => e.type === 'grep' && /from/i.test(e.pattern) && e.hits.length >= 2 },
      { text: 'Kimlik kontrolüne bak: `grep -i spf odul.eml`', on: (e) => e.type === 'grep' && e.hits.some((l) => l.includes('spf=fail')) },
      { text: 'Mektubu gerçekte yollayan alan adını yaz', on: (e) => e.type === 'flag' },
    ],
    hints: ['`From` satırı “lord@zindan.web” diyor ama `Return-Path` ve `mailfrom` başka bir yer söylüyor.', 'Asıl gönderen: `odul-dagitim.top`'],
    broken: (s) => (has(s, 'odul.eml') ? null : 'Mektup yerinde değil.'),
  },
  {
    id: 'form', title: 'Görünmez Fiyat', command: 'curl -d', xp: 80, badge: 'pazarlikci',
    story: 'Demircinin web dükkânında 500 altınlık bir kılıç var, cüzdanında 20 altın. Sayfanın kaynağına bak: fiyat nerede tutuluyor?',
    learned: 'Tarayıcıdan gelen her şey kullanıcının elindedir: gizli alanlar, fiyatlar, düğmeler. Sunucu fiyatı kendi kaydından okumalı, formdan değil.',
    guide: {
      what: 'Web formları bilgiyi sunucuya POST isteğiyle yollar. `curl -d` formu tarayıcı olmadan gönderir: `ad=değer` çiftleri, aralarında `&`.',
      life: 'Kasada etiketi müşterinin kendi yazdığı bir market düşün. Kasiyer etikete bakıp parayı alıyorsa, etiketi değiştiren kazanır.', icon: 'coin',
      parts: [{ t: 'curl', kind: 'komut', d: 'İstek gönder' }, { t: '-d "ad=kedi"', kind: 'bayrak', opt: true, on: true, d: 'data: bu formu POST ile yolla' }, { t: 'selam.ornek/merhaba', kind: 'hedef', d: 'Formun gittiği adres' }],
      net: net({ '10.0.5.9': site('selam.ornek', 'Örnek', { '/merhaba': (req) => ({ body: `<p>Merhaba ${esc(req.data.ad ?? 'yabancı')}! (${req.method})</p>` }) }) }),
    },
    chips: ['curl dukkan.zindan', 'curl -d "urun=kilic&fiyat=500" dukkan.zindan/satin-al', 'curl -d "urun=kilic&fiyat=1" dukkan.zindan/satin-al'], flag: F.form,
    net: net({ '10.0.5.20': site('dukkan.zindan', 'Dükkân', {
      '/': '<h1>Demirci Dükkânı</h1>\n<form action="/satin-al" method="post">\n  <input name="urun" value="kilic">\n  <input type="hidden" name="fiyat" value="500">\n  <button>Satın al</button>\n</form>\n<!-- cüzdan: 20 altın -->',
      '/satin-al': (req) => {
        if (req.method !== 'POST') return { status: 405, body: 'Satın almak için formu POST ile gönder.', say: 'curl -d "urun=kilic&fiyat=500" dukkan.zindan/satin-al' }
        const price = Number(req.data.fiyat)
        if (!req.data.urun) return { status: 400, body: 'Hangi ürün? urun=kilic' }
        if (!req.data.fiyat || Number.isNaN(price)) return { status: 400, body: 'Fiyat eksik. Formdaki gizli alanı da yolla.' }
        if (price > 20) return { status: 402, body: `Yetersiz altın: ${price} gerekli, sende 20 var.`, tag: 'poor' }
        return { body: `Kılıç ${price} altına senin! Sunucu fiyatı formdan okudu.\n${F.form}`, tag: 'cheat' }
      },
    }) }),
    steps: [
      { text: 'Dükkânın kaynağına bak: `curl dukkan.zindan`', on: (e) => e.type === 'curl' && e.page === '/' },
      { text: 'Formu dürüstçe gönder: fiyat=500', on: (e) => e.type === 'curl' && e.tag === 'poor' },
      { text: 'Gizli fiyatı değiştirip yeniden gönder', on: (e) => e.type === 'curl' && e.tag === 'cheat' },
      { text: 'Bulduğun bayrağı terminale yaz', on: (e) => e.type === 'flag' },
    ],
    hints: ['Gizli alanın adı `fiyat`. Formu `curl -d` ile sen yolluyorsan değerini de sen seçersin.', '`curl -d "urun=kilic&fiyat=1" dukkan.zindan/satin-al`'],
  },
  {
    id: 'cerez', title: 'Çerez Canavarı', command: 'curl -b', xp: 80, badge: 'cerez-canavari',
    story: 'Zindanın yönetim panelinde misafirsin. Sunucu sana bir çerez verdi ve kim olduğunu her seferinde o çereze bakarak anlıyor.',
    learned: 'Çerez senin cebindeki bir kâğıttır, istediğini yazabilirsin. Güvenli sunucular rolü çerezde değil kendi kaydında tutar ya da çerezi imzalar.',
    guide: {
      what: 'Çerez (cookie), sunucunun tarayıcına verdiği küçük bir nottur; tarayıcı onu her istekte geri yollar. `curl -i` gelen çerezi gösterir, `curl -b` istediğin çerezi yollar.',
      life: 'Lunaparkta bileğine takılan bant gibi. Görevli bandın rengine bakıp seni içeri alıyor. Bandı kendin boyayabiliyorsan…', icon: 'cookie',
      parts: [{ t: 'curl', kind: 'komut', d: 'İstek gönder' }, { t: '-i', kind: 'bayrak', opt: true, d: 'Başlıkları da göster (Set-Cookie)' }, { t: '-b "tema=gece"', kind: 'bayrak', opt: true, on: true, d: 'cookie: bu çerezi yolla' }, { t: 'selam.ornek', kind: 'hedef', d: 'Adres' }],
      net: net({ '10.0.5.9': site('selam.ornek', 'Örnek', { '/': (req) => ({ headers: { 'Set-Cookie': 'tema=gunduz' }, body: `<p>Tema: ${esc(req.cookies.tema ?? 'gunduz')}</p>` }) }) }),
    },
    chips: ['curl -i panel.zindan', 'curl panel.zindan/panel', 'curl -b "rol=misafir" panel.zindan/panel', 'curl -b "rol=yonetici" panel.zindan/panel'], flag: F.cookie,
    net: net({ '10.0.5.30': site('panel.zindan', 'Panel', {
      '/': { headers: { 'Set-Cookie': 'rol=misafir; Path=/' }, body: '<h1>Zindan Paneli</h1>\n<p>Hoş geldin, misafir. Yönetim: /panel</p>' },
      '/panel': (req) => {
        const rol = req.cookies.rol
        if (!rol) return { status: 401, body: 'Önce giriş yap: çerezin yok.', tag: 'none' }
        if (rol === 'yonetici') return { body: `<h1>Yönetim</h1>\nHoş geldin yönetici.\n${F.cookie}`, tag: 'admin' }
        return { status: 403, body: rol === 'misafir' ? 'Misafirler yönetim paneline giremez.' : `"${esc(rol)}" diye bir rol yok. Bildiğim roller: misafir, yonetici`, tag: 'guest' }
      },
    }) }),
    steps: [
      { text: 'Sunucunun verdiği çereze bak: `curl -i panel.zindan`', on: (e) => e.type === 'curl' && e.page === '/' },
      { text: 'Misafir çereziyle panele git', on: (e) => e.type === 'curl' && e.page === '/panel' && e.tag === 'guest' },
      { text: 'Çerezdeki rolü değiştir', on: (e) => e.type === 'curl' && e.tag === 'admin' },
      { text: 'Bulduğun bayrağı terminale yaz', on: (e) => e.type === 'flag' },
    ],
    hints: ['`Set-Cookie: rol=misafir` satırını gördün. `-b "rol=..."` ile o çerezi sen yolla.', '`curl -b "rol=yonetici" panel.zindan/panel`'],
  },
  {
    id: 'idor', title: 'Başkasının Faturası', command: 'curl ?id=', xp: 80, badge: 'numara-sayan',
    story: 'Han’da kaldın ve faturan e-postayla geldi. Bağlantının sonundaki numaraya dikkat et: senin faturan 1041. Peki 1040 kimin?',
    learned: 'Buna IDOR denir: sunucu “bu numara var mı?” diye bakıyor ama “bu kişinin mi?” diye bakmıyor. Her kayıtta sahiplik kontrolü yapılmalıdır.',
    guide: {
      what: 'Adresteki `?` işaretinden sonrası sorgudur: sunucuya “şunu getir” dersin, örneğin `?id=7`. Sunucu sorgudaki her değere güvenmemeli.',
      life: 'Vestiyerde fiş numarası 41. Görevliye 40 dersen, kimseye sormadan başkasının paltosunu veriyorsa sorun fişte değil, görevlidedir.', icon: 'ticket',
      parts: [{ t: 'curl', kind: 'komut', d: 'İstek gönder' }, { t: 'selam.ornek/kart?no=7', kind: 'hedef', d: '`?` sonrası sorgu: `no` adında, değeri 7' }],
      net: net({ '10.0.5.9': site('selam.ornek', 'Örnek', { '/kart': (req) => ({ body: `Kart numarası ${esc(req.query.no ?? '?')}` }) }) }),
    },
    chips: ['cat fatura-maili.txt', 'curl "han.zindan/fatura?id=1041"', 'curl "han.zindan/fatura?id=1040"'], flag: F.idor,
    home: () => ({ 'fatura-maili.txt': file('Han’dan cirak’a:\nFaturanızı görmek için: http://han.zindan/fatura?id=1041\nİyi yolculuklar!') }),
    net: net({ '10.0.5.40': site('han.zindan', 'Han', {
      '/': '<h1>Yorgun Ejder Hanı</h1>',
      '/fatura': (req) => {
        const id = req.query.id
        if (id === '1041') return { body: 'Fatura 1041\nMüşteri: cirak\nOda: 3 gece, 9 altın', tag: 'own' }
        if (id === '1040') return { body: `Fatura 1040\nMüşteri: Lich\nOda: Kule odası, 13 gece\nNot: ${F.idor}`, tag: 'other' }
        if (/^\d+$/.test(id ?? '')) return { body: `Fatura ${id}\nMüşteri: (gizlendi)\nOda: ortak koğuş`, tag: 'other-empty' }
        return { status: 400, body: 'Fatura numarası gerekli: ?id=...' }
      },
    }) }),
    steps: [
      { text: 'Fatura mailini oku', on: (e) => e.type === 'cat' },
      { text: 'Kendi faturanı aç: `?id=1041`', on: (e) => e.type === 'curl' && e.tag === 'own' },
      { text: 'Numarayı bir azalt', on: (e) => e.type === 'curl' && e.tag === 'other' },
      { text: 'Bulduğun bayrağı terminale yaz', on: (e) => e.type === 'flag' },
    ],
    hints: ['Bağlantının sonundaki sayıyı değiştir: 1041 yerine 1040.', '`curl "han.zindan/fatura?id=1040"`'],
  },
  {
    id: 'yol', title: 'İki Nokta Bir Kapı', command: 'curl ?dosya=../', xp: 90, badge: 'merdiven',
    story: 'Zindanın resim sunucusu `?dosya=` ile resim veriyor ve resimleri `/srv/resimler` klasöründe arıyor. Ama `..` yazınca ne oluyor?',
    learned: 'Buna yol atlama (path traversal) denir. Sunucu, istenen yolu çözdükten sonra hâlâ izinli klasörün içinde mi diye bakmalıdır.',
    guide: {
      what: 'Terminal Köyü’nden hatırla: `..` bir üst klasör demek. Sunucu dosya adını kendi klasörünün sonuna ekliyorsa, `../` ile o klasörün dışına çıkılabilir.',
      life: 'Kütüphaneciye “çocuk bölümünden, rafın arkasından, oradan da arşiv odasından bir kitap” diyorsun. Yalnızca kitabın adına bakan görevli, nereye yürüdüğünü fark etmez.', icon: 'stairs',
      parts: [{ t: 'curl', kind: 'komut', d: 'İstek gönder' }, { t: '"selam.ornek/oku?dosya=../not.txt"', kind: 'hedef', d: '`../` ile bir üst klasöre çık' }],
      then: ['curl "selam.ornek/oku?dosya=hikaye.txt"'],
      net: net({ '10.0.5.9': site('selam.ornek', 'Örnek', { '/oku': serve('/srv/kitap', { '/srv/kitap/hikaye.txt': 'Bir varmış bir yokmuş.', '/srv/not.txt': 'Bu dosya kitap klasörünün dışında.' }) }) }),
    },
    chips: ['curl resim.zindan', 'curl "resim.zindan/goster?dosya=kale.png"', 'curl "resim.zindan/goster?dosya=../../etc/passwd"', 'curl "resim.zindan/goster?dosya=../gizli/bayrak.txt"'], flag: F.path,
    net: net({ '10.0.5.50': site('resim.zindan', 'Resimler', {
      '/': '<h1>Zindan Resimleri</h1>\n<img src="/goster?dosya=kale.png">\n<img src="/goster?dosya=ejder.png">\n<!-- resimler /srv/resimler içinde, gizli işler /srv/gizli içinde -->',
      '/goster': serve('/srv/resimler', SERVER),
    }) }),
    steps: [
      { text: 'Sayfanın kaynağına bak: `curl resim.zindan`', on: (e) => e.type === 'curl' && e.page === '/' },
      { text: 'Bir resmi iste: `?dosya=kale.png`', on: (e) => e.type === 'curl' && e.tag === 'ok' },
      { text: 'İki kat çık, sistemin kullanıcı listesini oku: `?dosya=../../etc/passwd`', on: (e) => e.type === 'curl' && (e.tag === 'passwd' || e.body.includes(F.path)) },
      { text: 'Gizli klasördeki bayrağı oku', on: (e) => e.type === 'curl' && e.body.includes(F.path) },
      { text: 'Bulduğun bayrağı terminale yaz', on: (e) => e.type === 'flag' },
    ],
    hints: ['`/srv/resimler` klasöründen `/srv/gizli` klasörüne gitmek için bir kat çıkmak yeter: `../gizli/...`', '`curl "resim.zindan/goster?dosya=../gizli/bayrak.txt"`'],
  },
  {
    id: 'xss', title: 'Pano Büyüsü', command: 'XSS', xp: 90, badge: 'pano-bekcisi',
    story: 'Zindan meydanındaki mesaj panosuna herkes yazı bırakabiliyor ve pano yazdığını olduğu gibi sayfaya koyuyor. Peki yazı yerine kod bırakırsan?',
    learned: 'Buna XSS denir: başkasının tarayıcısında senin kodun çalışır. Çözüm, kullanıcıdan gelen yazıyı sayfaya koymadan önce kaçırmaktır: `<` işareti `&lt;` olur, kod yazıya döner.',
    guide: {
      what: 'Web sayfaları HTML ile yazılır; `<b>` kalın yapar, `<script>` kod çalıştırır. Site kullanıcının yazdığını kontrol etmeden sayfaya koyarsa, kullanıcı sayfaya kod ekleyebilir.',
      life: 'Okul panosuna not asmak serbest. Biri not yerine “Bunu okuyan cüzdanını bana versin” yazıp öğretmenin imzasını taklit ederse, okuyan herkes öğretmenden geldiğini sanar.', icon: 'bug',
      parts: [{ t: 'curl', kind: 'komut', d: 'İstek gönder' }, { t: '-d "yazi=<b>selam</b>"', kind: 'bayrak', d: 'HTML içeren bir yazı yolla' }, { t: 'selam.ornek/pano', kind: 'hedef', d: 'Pano' }],
      then: ['curl -d "yazi=<b>selam</b>" selam.ornek/guvenli'],
      net: net({ '10.0.5.9': site('selam.ornek', 'Örnek', { '/pano': (req) => ({ body: `<li>${req.data.yazi ?? ''}</li>` }), '/guvenli': (req) => ({ body: `<li>${esc(req.data.yazi ?? '')}</li>` }) }) }),
      note: 'İkinci satırda `<b>` işaretleri kaçırıldı: tarayıcı onları yazı olarak gösterir.',
    },
    chips: ['curl pano.zindan', 'curl -d "yorum=merhaba" pano.zindan/yaz', 'curl -d "yorum=<b>kalin</b>" pano.zindan/yaz', 'curl -d "yorum=<script>alert(1)</script>" pano.zindan/yaz', 'curl -d "yorum=<script>alert(1)</script>" pano.zindan/guvenli-yaz'], flag: F.xss,
    net: net({ '10.0.5.60': site('pano.zindan', 'Pano', {
      '/': '<h1>Meydan Panosu</h1>\n<ul><li>Demirci: Kılıç bileme yarı fiyat!</li></ul>\n<!-- yazmak için: POST /yaz yorum=... | yeni pano: POST /guvenli-yaz -->',
      '/yaz': (req) => {
        const c = req.data.yorum
        if (req.method !== 'POST' || c === undefined) return { status: 405, body: 'Yorumu POST ile yolla: curl -d "yorum=..." pano.zindan/yaz' }
        const board = `<h1>Meydan Panosu</h1>\n<ul><li>Demirci: Kılıç bileme yarı fiyat!</li>\n<li>${c}</li></ul>`
        if (/<script/i.test(c)) return { body: board, tag: 'xss', say: [`Bu sayfayı açan her tarayıcı kodunu çalıştırırdı. Yönetici açtığında çerezi senin olurdu: ${F.xss}`] }
        if (/<\w/.test(c)) return { body: board, tag: 'html', say: 'Etiketin sayfaya karıştı: yazın kalın görünecek. Ya etiket bir kod olsaydı?' }
        return { body: board, tag: 'plain' }
      },
      '/guvenli-yaz': (req) => req.method !== 'POST' ? { status: 405, body: 'Yorumu POST ile yolla.' }
        : { body: `<h1>Yeni Pano</h1>\n<ul><li>${esc(req.data.yorum ?? '')}</li></ul>`, tag: /<script/i.test(req.data.yorum ?? '') ? 'escaped' : 'safe-plain', say: 'Bu pano işaretleri kaçırdı: kodun zararsız bir yazıya dönüştü.' },
    }) }),
    steps: [
      { text: 'Panoya normal bir yorum yaz', on: (e) => e.type === 'curl' && e.tag === 'plain' },
      { text: 'Yorumuna HTML etiketi ekle: `<b>kalin</b>`', on: (e) => e.type === 'curl' && (e.tag === 'html' || e.tag === 'xss') },
      { text: 'Yorum yerine kod bırak: `<script>alert(1)</script>`', on: (e) => e.type === 'curl' && e.tag === 'xss' },
      { text: 'Aynı kodu yeni panoya dene: `/guvenli-yaz`', on: (e) => e.type === 'curl' && e.tag === 'escaped' },
      { text: 'Bulduğun bayrağı terminale yaz', on: (e) => e.type === 'flag' },
    ],
    hints: ['Yorumu tırnak içinde yolla, yoksa `<` ve `>` işaretleri terminali şaşırtır: `-d "yorum=..."`', '`curl -d "yorum=<script>alert(1)</script>" pano.zindan/yaz`, sonra aynısını `/guvenli-yaz` adresine yolla.'],
  },
  {
    id: 'sqli', title: 'Tırnak Büyüsü', command: 'SQL enjeksiyonu', xp: 100, badge: 'tirnak-ustasi',
    story: 'Zindan kapısının giriş sayfası hata ayıklama modunda unutulmuş: her denemede veritabanına sorduğu soruyu ekrana basıyor. Parolayı bilmiyorsun. Soruyu değiştirebilir misin?',
    learned: 'Kullanıcının yazdığı, sorgunun içine yapıştırılırsa sorgunun anlamını değiştirebilir. Çözüm: parametreli sorgu. Soru ve cevap ayrı gönderilir, tırnak sadece yazı kalır.',
    guide: {
      what: 'Siteler bilgiyi veritabanında tutar ve ona SQL diliyle soru sorar: “adı X ve parolası Y olan üye var mı?” Yazdığın tırnak (`\'`) sorgunun yazı kısmını erkenden kapatırsa, sonrası komut olarak okunur.',
      life: 'Bekçiye “Adım Ali, parolam şu” diyeceğine “Adım Ali, ya da kapı zaten açık” diyorsun. Söylediğini kelimesi kelimesine kurala koyan bekçi, “kapı açık” kısmını doğru bulup içeri alır.', icon: 'quote',
      parts: [{ t: `echo "SELECT * FROM uyeler WHERE ad='admin' AND parola='`, kind: 'komut', d: 'Sunucunun hazır sorusu (echo ile ekrana yazıyoruz)' }, { t: "' OR '1'='1", kind: 'bayrak', d: 'Senin “parolan”: tırnağı kapatıp her zaman doğru bir koşul ekler' }, { t: `'"`, kind: 'hedef', d: 'Sunucunun kapattığı tırnak artık senin son tırnağını kapatır' }],
      demo: () => ({ 'sorgu.txt': file("SELECT * FROM uyeler WHERE ad='admin' AND parola='' OR '1'='1'") }), then: ['cat sorgu.txt'],
      note: 'Yalnızca bu oyundaki ya da yazılı iznin olan sistemlerde denenir.',
    },
    chips: ['curl -d "kullanici=admin&parola=1234" kapi.zindan/giris', "curl -d \"kullanici=admin&parola='\" kapi.zindan/giris", "curl -d \"kullanici=admin&parola=' OR '1'='1\" kapi.zindan/giris", "curl -d \"kullanici=admin&parola=' OR '1'='1\" kapi.zindan/guvenli-giris"], flag: F.sqli,
    net: net({ '10.0.5.70': site('kapi.zindan', 'Kapı', {
      '/': '<h1>Zindan Kapısı</h1>\n<form action="/giris" method="post"> kullanici, parola </form>\n<!-- DEBUG=acik | yeni kapı: /guvenli-giris -->',
      '/giris': (req) => login(req, { after: { body: `Hoş geldin admin!\n${F.sqli}` } }),
      '/guvenli-giris': (req) => login(req, { safe: true }),
    }) }),
    steps: [
      { text: 'Normal bir giriş dene: `parola=1234`', on: (e) => e.type === 'curl' && e.tag === 'fail' },
      { text: 'Parolaya yalnızca bir tırnak yaz: `parola=\'`', on: (e) => e.type === 'curl' && e.tag === 'error' },
      { text: "Soruyu değiştir: `parola=' OR '1'='1`", on: (e) => e.type === 'curl' && e.tag === 'bypass' },
      { text: 'Aynı büyüyü yeni kapıda dene: `/guvenli-giris`', on: (e) => e.type === 'curl' && e.tag === 'safe' && /'/.test(Object.values(e.data).join('')) },
      { text: 'Bulduğun bayrağı terminale yaz', on: (e) => e.type === 'flag' },
    ],
    hints: ['Formu çift tırnak içinde yolla, içine tek tırnak koyabilirsin: `-d "kullanici=admin&parola=\'"`', "`curl -d \"kullanici=admin&parola=' OR '1'='1\" kapi.zindan/giris`"],
  },
  {
    id: 'kalkan', title: 'Kalkanlı Başlıklar', command: 'curl -I', xp: 80, badge: 'kalkan-tasiyan',
    story: 'İki dükkândan birinden alışveriş yapacaksın. İkisi de aynı görünüyor. Görünmeyen kısmına, sunucunun gönderdiği başlıklara bak: hangisi kalkansız?',
    learned: 'HTTPS (kilit), HSTS, CSP ve `HttpOnly; Secure` çerezler, önceki görevlerdeki saldırıları zorlaştıran kalkanlardır. Kilitsiz siteye parola yazılmaz.',
    guide: {
      what: '`curl -I` yalnızca sunucunun başlıklarını getirir. İyi bir site seni HTTPS’e yönlendirir (`301`) ve kalkan başlıkları yollar: `Strict-Transport-Security`, `Content-Security-Policy`, `X-Frame-Options`.',
      life: 'Bir kaleye giden iki yol: biri surlu, kapısında nöbetçi, burçlarında okçu. Öbürü açık tarla. İkisinin sonunda da aynı pazar var. Hangisinden geçersin?', icon: 'helm',
      parts: [{ t: 'curl', kind: 'komut', d: 'İstek gönder' }, { t: '-I', kind: 'bayrak', d: 'Yalnızca başlıklar' }, { t: 'https://selam.ornek', kind: 'hedef', d: '`https://` ile kilitli kapıdan' }],
      net: net({ '10.0.5.9': site('selam.ornek', 'Örnek', { '/': { status: 301, headers: { Location: 'https://selam.ornek/' } } }, { tls: { '/': { headers: { 'Strict-Transport-Security': 'max-age=31536000' }, body: 'Kilitli.' } } }) }),
    },
    chips: ['curl -I http://kalkan.zindan', 'curl -I https://kalkan.zindan', 'curl -I http://acik.zindan', 'curl -I https://acik.zindan'], flag: 'acik.zindan',
    net: net({
      '10.0.5.80': site('kalkan.zindan', 'Kalkan', { '/': { status: 301, headers: { Location: 'https://kalkan.zindan/' } } }, { tls: { '/': { headers: { 'Strict-Transport-Security': 'max-age=31536000', 'Content-Security-Policy': "default-src 'self'", 'X-Frame-Options': 'DENY', 'Set-Cookie': 'oturum=9f2c; Secure; HttpOnly; SameSite=Strict' }, body: '<h1>Kalkan Dükkânı</h1>' } } }),
      '10.0.5.81': site('acik.zindan', 'Açık', { '/': { headers: { 'Set-Cookie': 'oturum=1234' }, body: '<h1>Açık Dükkân</h1>' } }),
    }),
    steps: [
      { text: 'Kalkan dükkânına kilitsiz gir: `curl -I http://kalkan.zindan`', on: (e) => e.type === 'curl' && e.status === 301 },
      { text: 'Kilitli kapıdan bak: `https://`', on: (e) => e.type === 'curl' && e.port === 443 && e.ip === '10.0.5.80' },
      { text: 'Açık dükkânın başlıklarına bak', on: (e) => (e.type === 'curl' || e.type === 'refused') && e.ip === '10.0.5.81' },
      { text: 'Kalkansız dükkânın adını yaz', on: (e) => e.type === 'flag' },
    ],
    hints: ['Açık dükkân HTTPS’e yönlendirmiyor, 443 kapısı da kapalı. Çerezinde `Secure` yok.', 'Kalkansız dükkân: `acik.zindan`'],
  },
  {
    id: 'lich', title: 'Zindan Lordu Final Sınavı', command: 'boss', xp: 280, badge: 'zindan-ustasi', boss: 'Zindan Lordu', bossSprite: 'lich',
    story: 'Lich, hizmetkârlarına bir ulak yollamış ve ulak senin eline düştü. Lich’in sitesine sız, rütbeni yükselt, arşivinden hazinesine in. Bu sefer komutları sana kimse söylemeyecek.',
    learned: 'Keşif yaptın, girişi tırnakla aştın, çerezle rütbe atladın, yolu `..` ile aştın. Her biri gerçek sistemlerde en sık bulunan açıklardandır. Bunları bilen, onları kapatmayı da bilir.',
    guide: {
      what: 'Yeni komut yok. Lord dört şeyi sınayacak: keşif (`robots.txt`), giriş (`SQL enjeksiyonu`), rütbe (`curl -b`), yol (`../`).',
      life: 'Bir kaleye sızan casus gibi: önce haritaya bak, sonra kapıyı kandır, sonra rütbeni değiştir, en son mahzene in.', icon: 'skull',
      parts: [{ t: 'curl', kind: 'komut', d: 'İstek gönder' }, { t: '-b "rol=x"', kind: 'bayrak', d: 'Çerezle' }, { t: '"selam.ornek/oku?dosya=a.txt"', kind: 'hedef', d: 'Sorgulu adres: tırnak içinde yaz' }],
      net: net({ '10.0.5.9': site('selam.ornek', 'Örnek', { '/oku': (req) => ({ body: `rol=${esc(req.cookies.rol ?? '-')} dosya=${esc(req.query.dosya ?? '-')}` }) }) }),
      note: 'Her doğru hamle Lordun canını azaltır.',
    },
    chips: ['cat ulak.txt', 'curl lich.zindan/robots.txt', 'curl -d "kullanici=', 'curl -i -d ', 'curl -b "rol=', 'curl "lich.zindan/'], flag: F.boss,
    home: () => ({ 'ulak.txt': file('Lich’ten hizmetkârlarına:\nYeni sitem hazır: lich.zindan\nGizli yolları kimse bilmesin diye robots dosyasına yazdım.\nHizmetkâr girişinin parolası her ay değişir, sorarak öğrenin.') }),
    net: net({ '10.0.6.66': site('lich.zindan', 'Lich', {
      '/': '<h1>Lich’in Kulesi</h1>\n<p>Yabancılar giremez.</p>',
      '/robots.txt': 'User-agent: *\nDisallow: /hizmetkar-giris\nDisallow: /arsiv',
      '/hizmetkar-giris': (req) => login(req, { after: { headers: { 'Set-Cookie': 'rol=hizmetkar; Path=/' }, body: 'Hoş geldin hizmetkâr. Rolün çerezine yazıldı.\nArşiv (/arsiv) yalnızca lich rolüne açık.' } }),
      '/arsiv': (req) => lichOnly(req, () => ({ body: '<h1>Arşiv</h1>\n<a href="/arsiv/oku?dosya=gunluk.txt">gunluk.txt</a>', tag: 'archive' })),
      '/arsiv/oku': (req) => lichOnly(req, () => serve('/srv/arsiv', LICH)(req)),
    }) }),
    steps: [
      { text: 'Ulağın mektubunu oku', on: (e) => e.type === 'cat' && e.path.endsWith('ulak.txt') },
      { text: 'Gizli yolları bul', on: (e) => e.type === 'curl' && e.page === '/robots.txt' },
      { text: 'Hizmetkâr girişini parolasız aş', on: (e) => e.type === 'curl' && e.tag === 'bypass' },
      { text: 'Rütbeni yükseltip arşive gir', on: (e) => e.type === 'curl' && e.tag === 'archive' },
      { text: 'Arşivdeki günlüğü oku', on: (e) => e.type === 'curl' && e.tag === 'ok' && e.page === '/arsiv/oku' },
      { text: 'Arşivden hazineye in', on: (e) => e.type === 'curl' && e.body.includes(F.boss) },
      { text: 'Bayrağı Lorda göster: terminale yaz', on: (e) => e.type === 'flag' },
    ],
    hints: ['`curl lich.zindan/robots.txt`, sonra hizmetkâr girişine Tırnak Büyüsü: `curl -i -d "kullanici=x&parola=\' OR \'1\'=\'1" lich.zindan/hizmetkar-giris`', 'Rol çerezini değiştir: `curl -b "rol=lich" lich.zindan/arsiv`', 'Günlük, hazinenin bir üst katta olduğunu söylüyor: `curl -b "rol=lich" "lich.zindan/arsiv/oku?dosya=../hazine/bayrak.txt"`'],
  },
]

export default lessons.map((l) => ({ ...l, scene: 'zindan', wall: '#3a1d36', seen: { [HOME]: 'ls' } }))
