// Bölüm 1: Terminal Köyü. Yeni görev eklemek için bu listeye bir nesne ekle; arayüze dokunmak gerekmez.
//   guide   Siber Rehber kartları: what (ne işe yarar), life (gerçek hayat), parts + demo (komutun anatomisi)
//           Örnek çıktıyı gerçek kabuk üretir: parts birleştirilip demo dosyaları üzerinde çalıştırılır.
//   steps   Görevler: on(olay, kabuk) true dönünce işaretlenir, hepsi işaretlenince görev biter.
//   broken  Oyuncu görevi imkânsız hale getirdiyse uyarı metni döner.
import { dir, file, HOME, peek } from '../engine/shell.js'

const at = (p) => `${HOME}/${p}`
const has = (s, p) => !!peek(s, at(p))
const isDir = (s, p) => peek(s, at(p))?.type === 'dir'

// Her seferinde aynı çıkan sahte sistem kaydı
export function makeLog(lines, special) {
  const who = ['demirci', 'firinci', 'bekci', 'degirmenci', 'misafir', 'coban']
  const what = ['BILGI giris yapildi', 'BILGI cikis yapildi', 'BILGI kapi acildi', 'BILGI kapi kapandi', 'BILGI devriye tamam', 'UYARI mesale zayif']
  return Array.from({ length: lines }, (_, i) => {
    const m = i * 2, time = `${String((20 + Math.floor(m / 60)) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
    return `${time} ${special[i] ?? `${what[(i * 7 + (i >> 3)) % 6]} kullanici=${who[(i * 5 + (i >> 2)) % 6]}`}`
  }).join('\n')
}

const FLAG3 = 'FLAG{nokta_avcisi}', FLAG5 = 'FLAG{igne_bulundu}', FLAG10 = 'FLAG{terminal_ustasi}'
const MILL = at('degirmen'), CELLAR = at('mahzen')

const street = (a, b, c) => dir({ [a]: dir({ 'kapi.txt': file('Kapalı.'), bahce: dir({ 'elma.txt': file('Kırmızı bir elma.') }) }), [b]: dir({ 'kapi.txt': file('Kapalı.'), 'mektup.txt': file('Tasma burada değil.') }), [c]: dir({ 'not.txt': file('Kedi dün buradan geçti.') }) })

export default [
  {
    id: 'ls', title: 'Halının Altı', command: 'ls', xp: 50, badge: 'gece-gozu',
    story: 'Karanlık bir odadasın. `ls` ışığı yakar; ama adı noktayla başlayan dosyalar halının altındadır. Halıyı `ls -a` kaldırır.',
    learned: 'Saldırganlar da izlerini noktalı dosyalara saklar. Artık nereye bakacağını biliyorsun.',
    guide: {
      what: '`ls` (list), bulunduğun klasörde ne varsa listeler. Terminalde resim yoktur; etrafı görmenin yolu budur.',
      life: 'Karanlık odada ışığı yakmak gibi. Işık her şeyi gösterir ama halının altını göstermez. Onun için halıyı kaldırman gerekir.', icon: 'eye',
      parts: [
        { t: 'ls', kind: 'komut', d: 'Etrafı listele' },
        { t: '-l', kind: 'bayrak', opt: true, d: 'long: izin, sahip ve boyutu da göster' },
        { t: '-a', kind: 'bayrak', opt: true, on: true, d: 'all: noktayla başlayan gizlileri de göster' },
      ],
      demo: () => ({ 'ekmek.txt': file('Sıcak ekmek.'), '.gizli': file('Buldun!'), kiler: dir() }),
      note: 'İkisi birleşebilir: `ls -la`',
    },
    chips: ['ls', 'ls -a'],
    home: () => ({ 'ekmek.txt': file('Sıcak ekmek. Fırıncı selam söyledi.'), 'kedi.txt': file('Miyav.'), '.hazine_haritasi': file('X işareti değirmenin orada...') }),
    steps: [
      { text: 'Işığı yak: `ls` yazıp Enter’a bas', on: (e) => e.type === 'ls' },
      { text: 'Halıyı kaldır: `ls -a` yaz', on: (e) => e.type === 'ls' && e.all && e.path === HOME },
      { text: 'Odada beliren gizli dosyaya tıkla', on: (e) => (e.type === 'click' && e.name === '.hazine_haritasi') || (e.type === 'cat' && e.path.endsWith('/.hazine_haritasi')) },
    ],
    hints: ['Önce sadece iki harf: küçük L ve küçük S. Sonra Enter.', '`ls` yaz, bir boşluk bırak, sonra `-a` ekle. Mor parlayan dosya, aradığın dosya.'],
    broken: (s) => (has(s, '.hazine_haritasi') ? null : 'Hazine haritası ortadan kayboldu.'),
  },
  {
    id: 'cd', title: 'Kilitli Mahzen', command: 'cd, pwd', xp: 50, badge: 'kapi-acan',
    story: 'Köyde iki kapı var: değirmen ve mahzen. Mahzen kilitli, anahtarı da değirmende bir yere saklanmış.',
    learned: '“Permission denied” bir hata değil, çalışan bir güvenlik görevlisidir. Gerçek Linux’ta anahtarın yerini dosya izinleri tutar.',
    guide: {
      what: '`cd` (change directory) seni başka bir klasöre götürür. `pwd` (print working directory) ise şu an nerede durduğunu söyler.',
      life: 'Klasörler oda, `cd` kapıdan geçmektir. `pwd` de AVM’deki “Buradasınız” levhası. Kaybolursan levhaya bak.', icon: 'door',
      parts: [
        { t: 'cd', kind: 'komut', d: 'Klasör değiştir' },
        { t: 'kiler', kind: 'hedef', d: 'Gidilecek klasör. `..` yazarsan bir geri çıkarsın' },
      ],
      then: ['pwd', 'cd ..', 'pwd'],
      demo: () => ({ kiler: dir({ 'un.txt': file('') }) }),
    },
    chips: ['pwd', 'cd mahzen', 'cd degirmen', 'ls -a', 'cd ..'],
    home: () => ({
      degirmen: dir({ 'un.txt': file('Bir çuval un. Altında bir şey parlıyor olabilir.'), '.anahtar': file('Paslı mahzen anahtarı.') }),
      mahzen: dir({ 'fici.txt': file('Boş bir fıçı.') }, { lock: 'mahzen' }),
    }),
    seen: { [HOME]: 'ls' },
    // Dünyayı değiştiren olaylar: anahtarı bulunca mahzen açılır.
    effect(e, s) {
      const found = (e.type === 'ls' && e.all && e.path === MILL) || (e.type === 'cat' && e.path.endsWith('/.anahtar'))
      return found && !s.keys.includes('mahzen') ? { key: 'mahzen', say: 'Un çuvalının altından mahzenin anahtarını aldın!' } : null
    },
    steps: [
      { text: 'Neredesin? `pwd` yaz', on: (e) => e.type === 'pwd' },
      { text: 'Mahzenin kapısını zorla: `cd mahzen`', on: (e) => (e.type === 'denied' || e.type === 'cd') && e.path.startsWith(CELLAR) },
      { text: 'Değirmene gir: `cd degirmen`', on: (e, s) => (e.type === 'cd' && e.path === MILL) || s.keys.includes('mahzen') },
      { text: 'Halının altına bak, anahtarı bul', on: (e, s) => s.keys.includes('mahzen') },
      { text: 'Geri çık (`cd ..`) ve mahzene gir', on: (e) => e.type === 'cd' && e.path === CELLAR },
    ],
    hints: ['Gizli şeyleri gösteren komutu ilk görevde öğrendin. Değirmenin içindeyken dene.', 'Sırayla: `pwd`, `cd mahzen`, `cd degirmen`, `ls -a`, `cd ..`, `cd mahzen`'],
    broken: (s) => (s.keys.includes('mahzen') || has(s, 'degirmen/.anahtar') ? null : 'Anahtar değirmenden kayboldu.'),
  },
  {
    id: 'cat', title: 'Not Defterindeki Bayrak', command: 'cat', xp: 100, badge: 'bayrak-avcisi',
    story: 'Usta sana bir mektup bırakmış. Siber güvenlikçiler “bayrak yakala” oyunlarıyla antrenman yapar: `FLAG{...}` biçimindeki gizli yazıyı bulan kazanır.',
    learned: 'İlk bayrağını yakaladın. Gerçek CTF yarışmaları da tam olarak böyle başlar.',
    guide: {
      what: '`cat`, bir dosyanın içindeki yazıyı ekrana döker. Dosyayı değiştirmez, yalnızca okur.',
      life: 'Dosya kapalı bir defterdir, `cat` onu açıp sana okuyan arkadaşın. Hangi defteri okuyacağını adıyla söylersin.', icon: 'scroll',
      parts: [
        { t: 'cat', kind: 'komut', d: 'Dosyayı oku' },
        { t: 'tarif.txt', kind: 'hedef', d: 'Okunacak dosya, uzantısıyla birlikte' },
      ],
      demo: () => ({ 'tarif.txt': file('3 yumurta, 1 bardak un.\nGizli malzeme: sabır.') }),
      note: 'Gizli dosyada baştaki noktayı unutma: `cat .gizli.txt`',
    },
    chips: ['cat mektup.txt', 'cd mahzen', 'ls -a', 'cat '],
    home: () => ({
      'mektup.txt': file('Çırak, defterimi mahzene sakladım.\nÖğrendiğin her şeyi kullan.\nUstan'),
      mahzen: dir({
        'alisveris.txt': file('2 mum, 1 ip, 3 elma.\nBurada bayrak yok. Daha derine bak!'),
        '.not_defteri.txt': file(`Ustanın defteri, son sayfa:\nGözünün önündekini herkes görür.\n${FLAG3}`),
      }),
    }),
    seen: { [HOME]: 'ls' },
    flag: FLAG3,
    steps: [
      { text: 'Ustanın mektubunu oku: `cat mektup.txt`', on: (e) => e.type === 'cat' && e.path === at('mektup.txt') },
      { text: 'Mahzene in', on: (e) => e.path?.startsWith(CELLAR) && (e.type === 'cd' || e.type === 'cat') },
      { text: 'Gizli not defterini bul ve oku', on: (e) => e.type === 'cat' && e.path.endsWith('/.not_defteri.txt') },
      { text: 'Bulduğun bayrağı terminale yaz', on: (e) => e.type === 'flag' },
    ],
    hints: ['Defter mahzende ve adı noktayla başlıyor. Odaya girince `ls -a` işini görür.', 'Sırayla: `cd mahzen`, `ls -a`, `cat .not_defteri.txt`. Sonra FLAG ile başlayan satırı olduğu gibi yaz.'],
  },
  {
    id: 'find', title: 'Kayıp İzler', command: 'find', xp: 60, badge: 'iz-suren',
    story: 'Köyün kedisi kayıp! Boynundaki `tasma.txt` sokaklardan birinde düşmüş. Her evi tek tek gezersen sabah olur.',
    learned: 'Olay müdahale ekipleri, saldırganın bıraktığı dosyaları koca sunucularda tam olarak bu komutla arar.',
    guide: {
      what: '`find`, bir klasörden başlayıp altındaki bütün klasörlere tek seferde bakar ve aradığını bulunca yolunu söyler.',
      life: 'Kayıp anahtar için bütün evi dolaşmak yerine bir av köpeği salmak gibi. Nereden başlayacağını ve neyin kokusunu alacağını söylersin.', icon: 'lens',
      parts: [
        { t: 'find', kind: 'komut', d: 'Ara' },
        { t: '.', kind: 'hedef', d: 'Nereden? Nokta “durduğum yer” demek' },
        { t: '-name kemik.txt', kind: 'bayrak', opt: true, on: true, d: 'Yalnızca bu addakini göster' },
      ],
      demo: () => ({ bahce: dir({ kulube: dir({ 'kemik.txt': file('') }) }), ev: dir({ 'top.txt': file('') }) }),
      note: 'Adın bir kısmını biliyorsan yıldız kullan: `-name "kem*"`',
    },
    chips: ['find', 'find . -name ', 'cat '],
    home: () => ({ carsi: street('bakkal', 'berber', 'firin'), dere: street('kopru', 'iskele', 'sazlik'), tepe: dir({ kule: dir({ 'fener.txt': file('Sönük.'), kuyu: dir({ 'kova.txt': file('Boş.'), kovuk: dir({ 'tasma.txt': file('PATİ. Bulana bir kase süt borçluyum.\nNot: Kedi kovukta uyuyor, sesini çıkarma!') }) }) }) }) }),
    seen: { [HOME]: 'ls' },
    steps: [
      { text: 'Bütün köye yukarıdan bak: `find`', on: (e) => e.type === 'find' },
      { text: 'Yalnızca tasmayı ara: `find . -name tasma.txt`', on: (e) => e.type === 'find' && e.named && e.found.some((p) => p.endsWith('/tasma.txt')) },
      { text: 'Çıkan yolu kullanarak tasmayı oku', on: (e) => e.type === 'cat' && e.path.endsWith('/tasma.txt') },
    ],
    hints: ['`find` kelimesinden sonra nokta, boşluk ve `-name` gelir. Sonra aradığın dosyanın adı.', 'find sana bir yol verir. Başına cat koy: `cat ./tepe/kule/kuyu/kovuk/tasma.txt`'],
    broken: (s) => (has(s, 'tepe/kule/kuyu/kovuk/tasma.txt') ? null : 'Tasma yerinden oynadı.'),
  },
  {
    id: 'grep', title: 'Samanlıkta İğne', command: 'grep', xp: 70, badge: 'igne-bulan',
    story: 'Nöbet kaydında 320 satır var. Birisi yönetici parolasını yanlışlıkla bu kayda düşürmüş. Parola aynı zamanda bayrağın.',
    learned: 'Kayıtlara düz yazı parola düşmesi gerçek bir açıktır. Saldırgan da savunmacı da önce grep ile kayıtlara bakar.',
    guide: {
      what: '`grep`, bir dosyanın içinde aradığın kelimeyi bulur ve yalnızca o kelimenin geçtiği satırları gösterir.',
      life: 'Samanlıkta iğne ararken mıknatıs kullanmak gibi. Saman yerinde kalır, iğne elinin altına gelir.', icon: 'needle',
      parts: [
        { t: 'grep', kind: 'komut', d: 'Satır ara' },
        { t: '-i', kind: 'bayrak', opt: true, on: true, d: 'ignore case: büyük-küçük harfe bakma' },
        { t: '-n', kind: 'bayrak', opt: true, d: 'number: satır numarasını da yaz' },
        { t: 'kedi', kind: 'hedef', d: 'Aranan kelime' },
        { t: 'gunluk.txt', kind: 'hedef', d: 'Nerede aranacağı' },
      ],
      demo: () => ({ 'gunluk.txt': file('Pazartesi yağmur yağdı.\nSalı bir kedi gördüm.\nÇarşamba ekmek pişti.\nKedi geri geldi!') }),
    },
    chips: ['cat nobet.log', 'grep HATA nobet.log', 'grep parola nobet.log'],
    home: () => ({ 'oku_beni.txt': file('Kayıtlarda parola kelimesini ara.'), 'nobet.log': file(makeLog(320, {
      41: 'HATA giris reddedildi kullanici=yabanci', 42: 'HATA giris reddedildi kullanici=yabanci', 43: 'HATA giris reddedildi kullanici=yabanci',
      118: 'HATA kilit zorlandi kapi=kuzey', 207: `BILGI yonetici girdi parola=${FLAG5}`, 260: 'HATA mesale sondu kule=dogu',
    })) }),
    seen: { [HOME]: 'ls' },
    flag: FLAG5,
    steps: [
      { text: 'Kaydın tamamına bak: `cat nobet.log`', on: (e) => e.type === 'cat' && e.path.endsWith('/nobet.log') },
      { text: 'Yalnızca hataları süz: `grep HATA nobet.log`', on: (e) => e.type === 'grep' && e.hits.length > 0 && e.hits.length < 20 },
      { text: '“parola” geçen satırı bul', on: (e) => e.type === 'grep' && e.hits.length < 20 && e.hits.some((l) => l.includes(FLAG5)) },
      { text: 'Bulduğun bayrağı terminale yaz', on: (e) => e.type === 'flag' },
    ],
    hints: ['Önce aradığın kelime, sonra dosyanın adı gelir: `grep kelime dosya`', '`grep parola nobet.log` yaz. Sonra `FLAG{` ile başlayan kısmı olduğu gibi terminale yaz.'],
  },
  {
    id: 'mkdir', title: 'Yeni Sığınak', command: 'mkdir, touch', xp: 60, badge: 'mimar',
    story: 'Her araştırmacının düzenli bir çalışma yeri olur. Kendine `siginak` adında bir klasör kur, içine boş bir `rapor.txt` koy.',
    learned: 'Uzmanlar her yeni işe ayrı bir klasör açarak başlar. Dağınık kanıt, kayıp kanıttır.',
    guide: {
      what: '`mkdir` (make directory) yeni bir klasör, `touch` ise boş bir dosya oluşturur. İkisi de sessizdir: hata yoksa iş olmuştur.',
      life: '`mkdir` boş bir oda inşa etmek, `touch` odanın içine bomboş bir defter bırakmaktır.', icon: 'hammer',
      parts: [
        { t: 'mkdir', kind: 'komut', d: 'Klasör oluştur' },
        { t: 'atolye', kind: 'hedef', d: 'Yeni klasörün adı (boşluksuz)' },
      ],
      then: ['touch atolye/plan.txt', 'ls atolye'],
      demo: () => ({ 'odun.txt': file('') }),
      note: 'Bir işi bitince `ls` ile kontrol etmek iyi alışkanlıktır.',
    },
    chips: ['mkdir siginak', 'cd siginak', 'touch rapor.txt', 'ls'],
    home: () => ({ 'gorev.txt': file('Sığınak: siginak\nRapor: rapor.txt') }),
    seen: { [HOME]: 'ls' },
    steps: [
      { text: 'Klasörü kur: `mkdir siginak`', on: (e, s) => isDir(s, 'siginak') },
      { text: 'İçine gir', on: (e) => e.type === 'cd' && e.path === at('siginak') },
      { text: 'Boş rapor oluştur: `touch rapor.txt`', on: (e, s) => has(s, 'siginak/rapor.txt') },
      { text: '`ls` ile eserini kontrol et', on: (e, s) => e.type === 'ls' && e.path === at('siginak') && has(s, 'siginak/rapor.txt') },
    ],
    hints: ['Önce klasörü kur, sonra `cd siginak` ile içine gir. Dosyayı içerideyken oluştur.', 'Sırayla: `mkdir siginak`, `cd siginak`, `touch rapor.txt`, `ls`'],
  },
  {
    id: 'cp', title: 'Gizli Kopya', command: 'cp, mv', xp: 70, badge: 'kanit-bekcisi',
    story: 'Hırsızın düşürdüğü `kanit.txt` elinde. Orijinaline dokunmadan `kasa` klasörüne bir kopyasını koy ve kopyayı `kanit_01.txt` diye adlandır.',
    learned: 'Adli bilişimin ilk kuralı: orijinale dokunma, kopya üzerinde çalış.',
    guide: {
      what: '`cp` (copy) dosyanın bir kopyasını çıkarır, aslı yerinde kalır. `mv` (move) ise taşır; aynı klasörde kullanırsan adını değiştirir.',
      life: '`cp` fotokopi çekmektir: elinde iki kâğıt olur. `mv` kâğıdı başka çekmeceye koymak ya da üstündeki etiketi değiştirmektir.', icon: 'copy',
      parts: [
        { t: 'cp', kind: 'komut', d: 'Kopyala' },
        { t: 'foto.txt', kind: 'hedef', d: 'Neyi?' },
        { t: 'album', kind: 'hedef', d: 'Nereye? (klasör ya da yeni ad)' },
      ],
      then: ['mv foto.txt eski_foto.txt', 'ls . album'],
      demo: () => ({ 'foto.txt': file(''), album: dir() }),
    },
    chips: ['cp kanit.txt kasa', 'cd kasa', 'mv kanit.txt kanit_01.txt', 'ls'],
    home: () => ({ 'kanit.txt': file('Çamurlu bir ayak izi. 43 numara.'), kasa: dir() }),
    seen: { [HOME]: 'ls' },
    steps: [
      { text: 'Kanıtı kasaya kopyala: `cp kanit.txt kasa`', on: (e, s) => has(s, 'kanit.txt') && (has(s, 'kasa/kanit.txt') || has(s, 'kasa/kanit_01.txt')) },
      { text: 'Kasaya gir', on: (e) => e.type === 'cd' && e.path === at('kasa') },
      { text: 'Kopyanın adını değiştir: `mv kanit.txt kanit_01.txt`', on: (e, s) => has(s, 'kanit.txt') && has(s, 'kasa/kanit_01.txt') },
    ],
    hints: ['Önce `cp`, sonra `mv`. İkisinde de önce “neyi”, sonra “nereye” gelir.', 'Sırayla: `cp kanit.txt kasa`, `cd kasa`, `mv kanit.txt kanit_01.txt`'],
    broken: (s) => (has(s, 'kanit.txt') ? null : 'Orijinal kanıt yerinde değil! Adli bilişimde orijinale dokunulmaz.'),
  },
  {
    id: 'rm', title: 'İzleri Temizle', command: 'rm', xp: 60, badge: 'temizlikci',
    story: '`indirilenler` klasörüne fatura kılığında iki zararlı `.exe` girmiş, biri de gizlenmiş. İkisini de sil; ama sağlam dosyalara sakın dokunma.',
    learned: '`fatura.pdf.exe` gerçek bir hiledir: son uzantı ne diyorsa dosya odur. Gerçek olayda silmeden önce kanıt için kopya alınır.',
    guide: {
      what: '`rm` (remove) dosyayı siler. Çöp kutusu yoktur: silinen geri gelmez. O yüzden önce `ls`, sonra `rm`.',
      life: 'Çöpe atmak değil, şömineye atmak gibi. Kâğıdı ateşe bırakmadan önce üstünde ne yazdığına bir daha bak.', icon: 'flame',
      parts: [
        { t: 'rm', kind: 'komut', d: 'Sil' },
        { t: 'virus.exe', kind: 'hedef', d: 'Silinecek dosya, tam adıyla' },
      ],
      then: ['ls'],
      demo: () => ({ 'virus.exe': file('x'), 'odev.txt': file('Sağlam') }),
      note: '`rm -r klasör` klasörü içindekilerle birlikte siler. Çok dikkatli kullanılır.',
    },
    chips: ['cd indirilenler', 'ls -a', 'rm '],
    home: () => ({ indirilenler: dir({ 'fatura.pdf': file('Toplam: 12 altın'), 'fatura.pdf.exe': file('☠ zararlı'), 'tatil.jpg': file('Deniz, kum, güneş.'), '.kopya.exe': file('☠ zararlı kopya') }) }),
    seen: { [HOME]: 'ls' },
    steps: [
      { text: '`indirilenler` klasörüne gir', on: (e) => e.path?.startsWith(at('indirilenler')) && (e.type === 'cd' || e.type === 'rm') },
      { text: 'Gizliler dahil her şeye bak', on: (e) => (e.type === 'ls' && e.all) || (e.type === 'find' && e.found.some((p) => p.endsWith('.kopya.exe'))) },
      { text: 'Fatura kılığındaki zararlıyı sil', on: (e, s) => e.type === 'rm' && !has(s, 'indirilenler/fatura.pdf.exe') },
      { text: 'Gizlenmiş kopyasını da sil', on: (e, s) => e.type === 'rm' && !has(s, 'indirilenler/.kopya.exe') },
    ],
    hints: ['Zararlıların ikisi de `.exe` ile bitiyor. Gizli olanı `ls -a` gösterir.', 'Klasörün içindeyken: `rm fatura.pdf.exe`, sonra `rm .kopya.exe`'],
    broken: (s) => (has(s, 'indirilenler/fatura.pdf') && has(s, 'indirilenler/tatil.jpg') ? null : 'Sağlam bir dosya yerinde değil! rm ile silinen geri gelmez.'),
  },
  {
    id: 'chmod', title: 'Erişim İzni', command: 'chmod', xp: 80, badge: 'izin-ustasi',
    story: 'Köyün alarm betiği `alarm.sh` susturulmuş: birisi çalıştırma iznini almış. İzni geri ver ve alarmı çalıştır.',
    learned: 'Gereksiz izin en yaygın güvenlik açığıdır. Uzmanlar “en az yetki” der: kime ne lazımsa yalnızca o kadar.',
    guide: {
      what: '`chmod` (change mode) bir dosyayla neler yapılabileceğini değiştirir: `r` okuma, `w` yazma, `x` çalıştırma.',
      life: 'Araban var ama kontağı kilitli. Bakabilirsin, boyayabilirsin ama süremezsin. `chmod +x` kontak anahtarını verir.', icon: 'key',
      parts: [
        { t: 'chmod', kind: 'komut', d: 'İzni değiştir' },
        { t: '+x', kind: 'bayrak', d: '+ ver, - geri al; x çalıştırma izni' },
        { t: 'zil.sh', kind: 'hedef', d: 'Hangi dosya' },
      ],
      then: ['ls -l', './zil.sh'],
      demo: () => ({ 'zil.sh': file('#!/bin/bash', { run: () => ({ ok: true, say: ['Ding dong!'] }) }) }),
      note: 'Buradaki bir betiği çalıştırmak için başına `./` konur.',
    },
    chips: ['./alarm.sh', 'ls -l', 'chmod +x alarm.sh'],
    home: () => ({ 'alarm.sh': file('#!/bin/bash\n# Köy alarm sistemi\necho "DAN DAN DAN!"', { run: () => ({ ok: true, say: ['DAN! DAN! DAN! Köy alarmı yeniden çalışıyor.'] }) }), 'nobet.txt': file('Alarm çalışmıyor, izinlere bakılsın.') }),
    seen: { [HOME]: 'ls' },
    steps: [
      { text: 'Alarmı çalıştırmayı dene: `./alarm.sh`', on: (e) => e.type === 'noexec' || e.type === 'exec' },
      { text: 'İzinlere bak: `ls -l`', on: (e) => e.type === 'ls' && e.long },
      { text: 'Çalıştırma izni ver: `chmod +x alarm.sh`', on: (e) => e.type === 'chmod' && !!(e.mode & 0o100) && e.path.endsWith('.sh') },
      { text: 'Alarmı çalıştır', on: (e) => e.type === 'exec' && e.ok },
    ],
    hints: ['Satırın başındaki `-rw-r--r--` içinde hiç x yok. Eksik olan izin o.', 'Sırayla: `./alarm.sh`, `ls -l`, `chmod +x alarm.sh`, `./alarm.sh`'],
    broken: (s) => (has(s, 'alarm.sh') ? null : 'Alarm betiği yerinde değil.'),
  },
  {
    id: 'boss', title: 'Köy Muhafızı Final Sınavı', command: 'boss', xp: 200, badge: 'terminal-ustasi', boss: 'Köy Muhafızı', bossSprite: 'boss',
    story: 'Muhafız yolunu kesti: “Ustalığını kanıtla!” Kulede gizli bir geçit, geçitte şifreli bir kasa var. Bu sefer komutları sana kimse söylemeyecek.',
    learned: 'Keşif yaptın, kayıt inceledin, izin yönettin. Bunlar bir güvenlik uzmanının her günkü hareketleri.',
    guide: {
      what: 'Yeni komut yok. Muhafızın dört sınavı var: gizliyi gör (`ls -a`), kayıtta ara (`grep`), izin ver (`chmod`), oku (`cat`).',
      life: 'Kaçış odası gibi: her ipucu bir sonraki kapıyı açar. Takılınca dur ve sor: “Neredeyim, burada ne var?”', icon: 'crown',
      parts: [
        { t: './sandik.sh', kind: 'komut', d: 'Betiği çalıştır' },
        { t: '1234', kind: 'hedef', opt: true, on: true, d: 'Betiğe verilen şifre, araya bir boşluk koyarak' },
      ],
      demo: () => ({ 'sandik.sh': file('', { mode: 0o755, run: ([pin]) => (pin === '1234' ? { ok: true, say: ['Sandık açıldı!'] } : { ok: false, say: ['Şifre gerekli: ./sandik.sh şifre'] }) }) }),
      note: 'Her doğru hamle Muhafızın canını azaltır.',
    },
    chips: ['ls -a', 'cd ', 'cat ', 'grep ', 'chmod +x ', './kasa.sh '],
    home: () => ({
      'emir.txt': file('Kasa, kuledeki gizli geçitte.\nŞifresini nöbetçi kayda yazmış: “sifre” kelimesini ara.'),
      kule: dir({
        'bayraklik.txt': file('Boş. Bayrağı kasaya kaldırmışlar.'),
        '.gecit': dir({
          'nobet.log': file(makeLog(240, { 33: 'UYARI eski kod iptal edildi', 151: 'BILGI kasa sifre=7391 olarak degistirildi', 199: 'HATA kasa zorlandi kullanici=yabanci' })),
          'kasa.sh': file('#!/bin/bash\n# Kullanım: ./kasa.sh şifre', {
            run: ([pin]) => pin === '7391' ? { ok: true, key: 'kasa', say: ['KLİK! Şifre doğru, kasa klasörünün kilidi açıldı.'] }
              : { ok: false, say: [pin ? 'BZZT! Yanlış şifre. Kayıtlara bir daha bak.' : 'Kasa şifre istiyor. Kullanım: ./kasa.sh şifre'] },
          }),
          kasa: dir({ 'bayrak.txt': file(`Tebrikler, artık çırak değilsin.\n${FLAG10}`) }, { lock: 'kasa' }),
        }),
      }),
    }),
    flag: FLAG10,
    steps: [
      { text: 'Emri oku', on: (e) => e.type === 'cat' && e.path.endsWith('/emir.txt') },
      { text: 'Kuledeki gizli geçide gir', on: (e) => e.type === 'cd' && e.path.startsWith(at('kule/.gecit')) },
      { text: 'Nöbet kaydında kasanın şifresini bul', on: (e, s) => (e.type === 'grep' && e.hits.length < 20 && e.hits.some((l) => l.includes('7391'))) || s.keys.includes('kasa') },
      { text: 'Kasa betiğine çalışma izni ver', on: (e) => e.type === 'chmod' && !!(e.mode & 0o100) && e.path.endsWith('/kasa.sh') },
      { text: 'Betiği şifreyle çalıştır', on: (e, s) => s.keys.includes('kasa') },
      { text: 'Açılan kasadaki bayrağı oku', on: (e) => e.type === 'cat' && e.path.endsWith('/bayrak.txt') },
      { text: 'Bayrağı Muhafıza göster: terminale yaz', on: (e) => e.type === 'flag' },
    ],
    hints: ['Geçidin adı noktayla başlıyor. Kuleye girip gizlilere bak, sonra `cd .gecit`', 'Şifre için: `grep sifre nobet.log`. Betik için: `chmod +x kasa.sh`', 'Son hamleler: `./kasa.sh 7391`, `cat kasa/bayrak.txt`, sonra bayrağı yaz.'],
    broken: (s) => (s.keys.includes('kasa') || (has(s, 'kule/.gecit/kasa.sh') && has(s, 'kule/.gecit/nobet.log')) ? null : 'Kasanın parçaları yerinde değil.'),
  },
]
