// Bölüm 3: Kripto Kalesi. Biçim terminal-koyu.js ile aynı.
// Şifreli dosyalar: sealed (openssl), pgp (gpg), signed (imzalı), pubkey (açık anahtar). Ayrıntı: engine/crypto.js
import { file, HOME, peek } from '../engine/shell.js'
import { b64enc, pgpText, rot13, sealText, sha256, wrap } from '../engine/crypto.js'

const has = (s, p) => !!peek(s, `${HOME}/${p}`)
const sealed = (key, text) => file(sealText(key, text), { sealed: { key, text } })
const pgp = (who, text) => file(pgpText(who, text), { pgp: { for: who, text } })
const SIG = '\n-----BEGIN PGP SIGNATURE-----\niHUEARYKAB0WIQ' + 'Q3kale' + '\n-----END PGP SIGNATURE-----'
const signed = (text, by, valid = true) => file(text + SIG, { signed: { by, valid } })
const pub = (name) => file(`-----BEGIN PGP PUBLIC KEY BLOCK-----\n${wrap(b64enc(sha256(name)), 48)}\n-----END PGP PUBLIC KEY BLOCK-----`, { pubkey: { name } })
const ROT = "tr 'A-Za-z' 'N-ZA-Mn-za-m'"

// Sızdırılmış parola listesi: her seferinde aynı çıkar
const WORDS = ['123456', 'password', 'qwerty', 'sifre', 'parola', 'ejderha', 'kale', 'sevgilim', 'galatasaray', 'fenerbahce', 'besiktas', 'trabzon', 'istanbul', 'ankara', 'izmir', 'kedi', 'kopek', 'asdasd', 'abc123', 'iloveyou', 'admin', 'prenses', 'sampiyon', 'baykus', 'mahzen', 'kurbaga', 'aslan', 'kartal', 'yildiz', 'deniz', 'gunes', 'futbol', 'bilgisayar', 'merhaba', 'tavsan', 'sincap', 'tilki', 'orman', 'kral', 'kralice']
const ENDS = ['', '1', '12', '123', '1234', '2024', '2025', '2026', '!', '.', '01', '07', '34', '06', '35', '1453', '1905', '1907', '1903', '1967', '99', '00', '*', '_1', '?']
export const LEAK = [...new Set(WORDS.flatMap((w) => ENDS.map((e) => w + e)))]
const leakText = LEAK.join('\n')

const WALL = '#3b3466'
const STRONG = 'Mor-Fener-Kayik-Yagmur'
const FLAG1 = 'FLAG{kilit_degil_kilif}', FLAG2 = 'FLAG{on_uc_adim}', FLAG10 = 'FLAG{kale_ustasi}'
const DRAGON_PW = 'ejderin-kor-atesi-1071'
const BAD_CHEST = 'Bos sandik. Ejder seni kandirdi.'

const fermans = {
  'ferman-1.txt': 'Kale kapıları gün doğumunda açılır.',
  'ferman-2.txt': 'Her çırak haftada bir nöbet tutar.',
  'ferman-3.txt': 'Hazine odasına yalnızca bekçi girer.',
}
const sums = (files, tamper = {}) => Object.entries(files).map(([n, t]) => `${sha256(t)}  ${n}`).join('\n')

const emirPlain = 'Kalenin ejderi parolasini sozluklerden birine sakladi.\nIki sozluk var, biri sahte: imzasina bak, kale.pub senin.\nParolayi ejder.ozet dosyasindan kir.\nUc sandiktan yalniz biri sahici: sandiklar.sha256 bilir.\nSahici sandigi kirdigin parolayla openssl ile ac.'
const chests = {
  'sandik-1.enc': sealed('yanlis-1', BAD_CHEST),
  'sandik-2.enc': sealed(DRAGON_PW, `Ejderin hazinesi. Kale artik senin.\n${FLAG10}`),
  'sandik-3.enc': sealed('yanlis-3', BAD_CHEST),
}

const lessons = [
  {
    id: 'base64', title: 'Kilit Değil Kılıf', command: 'base64', xp: 60, badge: 'kod-cozucu',
    story: 'Kale kapısında anlamsız harflerle dolu bir not buldun. Muhafızlar onu “şifreli” sanıyor. Gerçekten öyle mi?',
    learned: 'Base64 kilit değil, kılıftır: anahtarı yoktur, herkes çözer. Bir uygulama parolanı base64 ile “saklıyorsa” aslında açıkta bırakıyordur.',
    guide: {
      what: '`base64`, yazıyı yalnızca harf ve rakamlardan oluşan bir biçime çevirir. E-postadaki ekler ve web sayfasındaki resimler böyle taşınır. `-d` ile eski haline döner.',
      life: 'Mektubu zarfa koymak gibi değil, aynayla yazmak gibi. Garip görünür ama aynayı tutan herkes okur. Gizlilik yoktur, yalnızca biçim değişir.', icon: 'b64',
      parts: [{ t: 'base64', kind: 'komut', d: 'Kodla' }, { t: '-d', kind: 'bayrak', opt: true, on: true, d: 'decode: kodu çöz' }, { t: 'not.txt', kind: 'hedef', d: 'Hangi dosya' }],
      demo: () => ({ 'not.txt': file(b64enc('Merhaba kale!')) }),
      note: 'Sonu `=` ile biten anlamsız yazılar çoğu zaman base64’tür.',
    },
    chips: ['cat mesaj.txt', 'base64 -d mesaj.txt', 'echo merhaba | base64'], flag: FLAG1,
    home: () => ({ 'mesaj.txt': file(wrap(b64enc(`Muhafizlara not: bu yazi cok gizli!\n${FLAG1}`), 40)) }),
    steps: [
      { text: 'Notu oku: `cat mesaj.txt`', on: (e) => e.type === 'cat' },
      { text: 'Kodu çöz: `base64 -d mesaj.txt`', on: (e) => e.type === 'base64' && e.decode && e.text.includes(FLAG1) },
      { text: 'Kendi adını kodla: `echo adin | base64`', on: (e) => e.type === 'base64' && !e.decode },
      { text: 'Bulduğun bayrağı terminale yaz', on: (e) => e.type === 'flag' },
    ],
    hints: ['Sonu `=` ile biten yazı base64’tür. Çözmek için `-d` bayrağı gerekir.', 'Sırayla: `base64 -d mesaj.txt`, `echo kale | base64`, sonra bayrağı yaz.'],
  },
  {
    id: 'tr', title: 'Sezar’ın Torunu', command: 'tr', xp: 60, badge: 'sezar-torunu',
    story: 'Kütüphanede tuhaf bir parşömen var: kelimeler var ama hiçbiri anlamlı değil. Kenarında bir not: “Her harf on üç adım kaydı.”',
    learned: 'Kaydırma şifresinin yalnızca 25 anahtarı vardır; bilgisayar hepsini bir saniyede dener. Bu yüzden ROT13 bugün sadece spoiler gizlemek için kullanılır.',
    guide: {
      what: '`tr` (translate), gelen yazıdaki harfleri başka harflerle değiştirir. Dosya okumaz; yazıyı ona boru (`|`) ile verirsin.',
      life: 'Julius Sezar mektuplarında her harfi alfabede üç adım kaydırırdı: A yerine D. ROT13 aynı numaranın on üç adımlık hali; iki kez uygularsan metin eski haline döner.', icon: 'wheel',
      parts: [{ t: 'echo kedi |', kind: 'hedef', d: 'Değiştirilecek yazı borudan gelir' }, { t: 'tr', kind: 'komut', d: 'Harfleri değiştir' }, { t: "'a-z'", kind: 'hedef', d: 'Bu harfleri…' }, { t: "'b-za'", kind: 'hedef', d: '…bunlarla değiştir: her harf bir adım kayar' }],
      demo: () => ({}), then: [`echo Merhaba | ${ROT}`],
      note: 'ROT13 komutu uzun: `tr \'A-Za-z\' \'N-ZA-Mn-za-m\'`. Büyük ve küçük harfi ayrı ayrı kaydırır.',
    },
    chips: ['cat parsomen.txt', "echo ABC | tr 'ABC' 'BCD'", `cat parsomen.txt | ${ROT}`], flag: FLAG2,
    home: () => ({ 'parsomen.txt': file(rot13(`Sezarin torunu selam soyler.\nBu yaziyi okuyabiliyorsan kaydirmayi cozdun.\nBayrak: ${FLAG2}`)) }),
    steps: [
      { text: 'Parşömeni oku: `cat parsomen.txt`', on: (e) => e.type === 'cat' },
      { text: "Isın: `echo ABC | tr 'ABC' 'BCD'`", on: (e) => e.type === 'tr' },
      { text: 'Parşömeni ROT13 ile çöz', on: (e) => e.type === 'tr' && e.text.includes(FLAG2) },
      { text: 'Bulduğun bayrağı terminale yaz', on: (e) => e.type === 'flag' },
    ],
    hints: ['Parşömeni `cat` ile oku ve çıktısını `|` ile `tr` komutuna ver.', `Tam komut: \`cat parsomen.txt | ${ROT}\``],
  },
  {
    id: 'sha256sum', title: 'Fermanın Parmak İzi', command: 'sha256sum', xp: 70, badge: 'parmak-izi',
    story: 'Arşivde üç ferman var. Kâtip her birinin parmak izini `ozetler.sha256` dosyasına yazmış. Dün gece biri fermanlardan birinde tek bir kelimeyi değiştirdi.',
    learned: 'İndirdiğin programların yanında verilen SHA-256 özeti tam bunun içindir: dosya yolda değiştiyse parmak izi tutmaz.',
    guide: {
      what: '`sha256sum` bir dosyanın parmak izini (özet, hash) çıkarır: 64 haneli bir sayı. Dosyada tek harf değişse bile parmak izi bambaşka olur.',
      life: 'Kâğıdın parmak izi gibi. Kâğıdı göstermeden izini paylaşabilirsin; izden kâğıdın kendisi geri çıkarılamaz ama aynı kâğıt olup olmadığı anlaşılır.', icon: 'finger',
      parts: [{ t: 'sha256sum', kind: 'komut', d: 'Parmak izini al' }, { t: 'a.txt', kind: 'hedef', d: 'Hangi dosya' }],
      then: ['sha256sum b.txt'],
      demo: () => ({ 'a.txt': file('Kale kapisi acik'), 'b.txt': file('Kale kapisi acik.') }),
      note: 'İki dosya arasında yalnızca bir nokta fark var. Özetlere bak!',
    },
    chips: ['sha256sum ferman-1.txt', 'cat ozetler.sha256', 'sha256sum -c ozetler.sha256'], flag: 'ferman-2.txt',
    home: () => ({ ...Object.fromEntries(Object.entries(fermans).map(([n, t]) => [n, file(n === 'ferman-2.txt' ? 'Her çırak haftada bir nöbet tutmaz.' : t)])), 'ozetler.sha256': file(sums(fermans)) }),
    steps: [
      { text: 'Bir fermanın izini al: `sha256sum ferman-1.txt`', on: (e) => e.type === 'sha' },
      { text: 'Kâtibin listesini oku: `cat ozetler.sha256`', on: (e) => e.type === 'cat' && e.path.endsWith('.sha256') },
      { text: 'Hepsini listeye karşı kontrol et: `sha256sum -c ozetler.sha256`', on: (e) => e.type === 'shacheck' && e.bad.length > 0 },
      { text: 'Değiştirilen fermanın adını yaz', on: (e) => e.type === 'flag' },
    ],
    hints: ['`-c` bayrağı listedeki her dosyayı tek tek kontrol eder. FAILED diyen değiştirilmiştir.', 'Değiştirilen dosya `ferman-2.txt`. Adını olduğu gibi yaz.'],
    broken: (s) => (has(s, 'ozetler.sha256') ? null : 'Özet listesi yerinde değil.'),
  },
  {
    id: 'sizinti', title: 'Sızıntı Listesi', command: 'wc, grep -x', xp: 70, badge: 'sizinti-avcisi',
    story: 'Komşu krallığın parola deposu çalınmış ve liste ortalığa dökülmüş. Kale için dört aday parola var. Saldırganlar önce bu listeyi dener: hangisi listede yok?',
    learned: 'Saldırganlar parola tahmin ederken önce sızmış listeleri dener. Bir parola bir kez sızdıysa, ne kadar karışık görünürse görünsün artık güvenli değildir.',
    guide: {
      what: '`wc -l` bir dosyada kaç satır olduğunu sayar. `grep -x` ise yalnızca satırın tamamı aranan kelimeyle aynıysa eşleşir; `kedi` ararken `kedi123` gelmez.',
      life: 'Karakoldaki aranan kişiler listesi gibi. Kapıdaki görevli gelen herkesin adını listede tek tek arar. Adı tam tutan geri çevrilir.', icon: 'list',
      parts: [{ t: 'grep', kind: 'komut', d: 'Satır ara' }, { t: '-x', kind: 'bayrak', opt: true, on: true, d: 'exact: yalnızca satırın tamamı eşleşirse' }, { t: 'kedi', kind: 'hedef', d: 'Aranan parola' }, { t: 'liste.txt', kind: 'hedef', d: 'Nerede' }],
      then: ['wc -l liste.txt'],
      demo: () => ({ 'liste.txt': file('kedi\nkedi123\nmavi') }),
    },
    chips: ['wc -l sizinti.txt', 'cat adaylar.txt', 'grep -x kale2024 sizinti.txt'], flag: STRONG,
    home: () => ({ 'sizinti.txt': file(leakText), 'adaylar.txt': file(['kale2024', 'ejderha1453', STRONG, 'sampiyon1907'].join('\n')) }),
    steps: [
      { text: 'Sızıntı kaç satır? `wc -l sizinti.txt`', on: (e) => e.type === 'wc' && e.lines > 500 },
      { text: 'Aday parolaları oku: `cat adaylar.txt`', on: (e) => e.type === 'cat' && e.path.endsWith('adaylar.txt') },
      { text: 'Bir adayı listede ara: `grep -x kale2024 sizinti.txt`', on: (e) => e.type === 'grep' && e.hits.length > 0 && e.hits.length < 5 },
      { text: 'Listede olmayan adayı terminale yaz', on: (e) => e.type === 'flag' },
    ],
    hints: ['Her adayı `grep -x aday sizinti.txt` ile ara. Hiçbir şey dönmeyen, listede yoktur.', `Sızmamış aday: \`${STRONG}\`. Büyük-küçük harfiyle yaz.`],
    broken: (s) => (has(s, 'sizinti.txt') ? null : 'Sızıntı listesi yerinde değil.'),
  },
  {
    id: 'john', title: 'Sözlük Saldırısı', command: 'john', xp: 80, badge: 'sozluk-kiran',
    story: 'Kale, parolaları düz yazı değil özet olarak saklıyor. Yine de muhafız başı endişeli: “Zayıf parolası olan var mı?” Kendi kalende izinli bir deneme yap.',
    learned: 'Özet saklamak tek başına yetmez: zayıf parola sözlükte vardır ve saniyede kırılır. Uzun, sözlükte olmayan parola ise yerinde durur.',
    guide: {
      what: 'Özet geri çevrilemez, ama tahmin edilebilir. `john` (John the Ripper) sözlükteki her kelimenin özetini alır ve özet dosyasındakilerle karşılaştırır. Tutan kelime, paroladır.',
      life: 'Kilidi kırmak yerine anahtarlıktaki bütün anahtarları tek tek denemek gibi. Anahtarlıkta senin anahtarının kopyası yoksa sabaha kadar deneseler de açılmaz.', icon: 'pick',
      parts: [{ t: 'john', kind: 'komut', d: 'Özetleri kır' }, { t: '--wordlist=sozluk.txt', kind: 'bayrak', d: 'Denenecek kelimeler' }, { t: 'ozet.txt', kind: 'hedef', d: 'kullanici:özet satırları' }],
      then: ['echo -n kedi | sha256sum'],
      demo: () => ({ 'sozluk.txt': file('elma\nkedi\nkale'), 'ozet.txt': file(`kim:${sha256('kedi')}`) }),
      note: 'Yalnızca kendi sistemin ya da yazılı izin verilen yerlerde denenir.',
    },
    chips: ['cat ozet.txt', 'john --wordlist=sozluk.txt ozet.txt', 'echo -n kurbaga1 | sha256sum'], flag: 'kurbaga1',
    home: () => ({ 'sozluk.txt': file(leakText), 'ozet.txt': file(`tavsan:${sha256('kurbaga1')}\nbaykus:${sha256('Gece-Ucan-Mor-Kanat-42')}`) }),
    steps: [
      { text: 'Özet dosyasına bak: `cat ozet.txt`', on: (e) => e.type === 'cat' && e.path.endsWith('ozet.txt') },
      { text: 'Sözlükle kır: `john --wordlist=sozluk.txt ozet.txt`', on: (e) => e.type === 'john' && e.cracked.length > 0 },
      { text: 'Doğrula: `echo -n kurbaga1 | sha256sum`', on: (e) => e.type === 'sha' && e.hashes.some((h) => h.hash === sha256('kurbaga1')) },
      { text: 'Kırılan parolayı terminale yaz', on: (e) => e.type === 'flag' },
    ],
    hints: ['john’a iki şey ver: `--wordlist=sozluk.txt` ve özet dosyası.', 'Tavşanın parolası `kurbaga1`. Önce `echo -n kurbaga1 | sha256sum` ile doğrula, sonra yaz.'],
    broken: (s) => (has(s, 'ozet.txt') && has(s, 'sozluk.txt') ? null : 'Görev dosyaları yerinde değil.'),
  },
  {
    id: 'rand', title: 'Zar Atan Demirci', command: 'openssl rand', xp: 70, badge: 'zar-atan',
    story: 'Kalenin büyük kapısına yeni bir parola lazım. Demirci kilidi `kilit.sh` olarak kurdu; kısa ya da sızmış parolayı kabul etmiyor.',
    learned: 'Uzunluk, karışıklıktan daha önemlidir. Dört rastgele kelimeden bir cümle hem güçlüdür hem akılda kalır. Gerisini bir parola yöneticisi hatırlar.',
    guide: {
      what: '`openssl rand` bilgisayarın zarını atar: tahmin edilemeyen rastgele baytlar üretir. `-base64` ile bunları parolaya uygun harflere çevirir.',
      life: 'Kendi doğum tarihini parola yapmak, kapı anahtarını paspasın altına koymak gibidir. Zarın seçtiği parolayı ise kimse tahmin edemez.', icon: 'dice',
      parts: [{ t: 'openssl rand', kind: 'komut', d: 'Rastgele üret' }, { t: '-base64', kind: 'bayrak', d: 'Biçim: harf ve rakam (ya da `-hex`)' }, { t: '16', kind: 'hedef', d: 'Kaç bayt: 16 bayt yaklaşık 22 karakter' }],
      then: ['openssl rand -hex 8'], demo: () => ({}),
      note: 'Her çalıştırmada farklı sonuç çıkar. Tekrar dene!',
    },
    chips: ['./kilit.sh 123456', 'openssl rand -base64 12', './kilit.sh '],
    home: () => ({
      'kilit.sh': file('#!/bin/bash\n# Kale kapısı. Kullanım: ./kilit.sh parola', {
        mode: 0o755,
        run: (args) => {
          const pw = args.join(' ')
          if (!pw) return { ok: false, say: ['Kilit parola istiyor. Kullanım: ./kilit.sh parola'] }
          if (LEAK.includes(pw.toLowerCase())) return { ok: false, say: ['RET: Bu parola sızıntı listesinde! Saldırganlar ilk bunu dener.'] }
          if (pw.length < 14) return { ok: false, say: [`RET: Çok kısa (${pw.length} karakter). En az 14 karakter olmalı.`] }
          if (new Set(pw.toLowerCase()).size < 6) return { ok: false, say: ['RET: Çok tekdüze. Aynı harfleri tekrar etme.'] }
          return { ok: true, say: [`KABUL: ${pw.length} karakterlik parola kale kapısına işlendi.`] }
        },
      }),
    }),
    steps: [
      { text: 'Zayıf bir parola dene: `./kilit.sh 123456`', on: (e) => e.type === 'exec' && !e.ok },
      { text: 'Zar at: `openssl rand -base64 12`', on: (e) => e.type === 'rand' },
      { text: 'Güçlü bir parolayı kilide ver (ürettiğin ya da 4 kelimelik bir cümle)', on: (e) => e.type === 'exec' && e.ok },
    ],
    hints: ['Ürettiğin parolayı kopyala ya da uzun bir cümle uydur: `./kilit.sh mavi-kedi-uzun-merdiven`', 'Örnek: `./kilit.sh yesil-ayva-kirik-pusula`'],
    broken: (s) => (has(s, 'kilit.sh') ? null : 'Kilit betiği yerinde değil.'),
  },
  {
    id: 'enc', title: 'Ortak Anahtar', command: 'openssl enc', xp: 80, badge: 'ortak-anahtar',
    story: 'Sınır karakolundan şifreli bir mektup geldi. Karakolla kalenin ortak anahtarı `anahtar.txt` içinde. Mektubu aç, sonra cevabını aynı anahtarla şifrele.',
    learned: 'Simetrik şifrede iki taraf aynı anahtarı kullanır. Peki anahtarı karşıya nasıl güvenle ulaştıracaksın? Sonraki görev bunun cevabı.',
    guide: {
      what: '`openssl enc`, dosyayı bir parolayla şifreler (`-in` girdi, `-out` çıktı, `-k` parola). Aynı komut `-d` ile şifreyi çözer. AES-256 bugün bankaların kullandığı şifredir.',
      life: 'İki kopya anahtarı olan bir sandık gibi. Sandığı kim kilitlediyse, aynı anahtarın kopyası olan da açar.', icon: 'lockbox',
      parts: [{ t: 'openssl enc -aes-256-cbc', kind: 'komut', d: 'AES ile şifrele' }, { t: '-d', kind: 'bayrak', opt: true, on: true, d: 'decrypt: şifreyi çöz' }, { t: '-pbkdf2', kind: 'bayrak', d: 'Parolayı sağlam bir anahtara çevir' }, { t: '-in kutu.enc', kind: 'hedef', d: 'Hangi dosya' }, { t: '-k elma', kind: 'hedef', d: 'Parola' }],
      demo: () => ({ 'kutu.enc': sealed('elma', 'Kutunun içinde üç altın var.') }),
      note: 'Şifrelerken sonuna `-out dosya.enc` ekle.',
    },
    chips: ['cat mektup.enc', 'cat anahtar.txt', 'openssl enc -d -aes-256-cbc -pbkdf2 -in mektup.enc -k ', 'openssl enc -aes-256-cbc -pbkdf2 -in cevap.txt -out cevap.enc -k '],
    home: () => ({ 'mektup.enc': sealed('yedi-kule', 'Karakoldan kaleye:\nKuzey yolunda kurt izi gördük.\nCevabını cevap.enc olarak yolla.'), 'anahtar.txt': file('Karakolla ortak anahtarımız: yedi-kule'), 'cevap.txt': file('Kaleden karakola: Mektup alındı, nöbet iki katına çıktı.') }),
    steps: [
      { text: 'Mektuba bak: `cat mektup.enc`', on: (e) => e.type === 'cat' && e.path.endsWith('.enc') },
      { text: 'Ortak anahtarı oku', on: (e) => e.type === 'cat' && e.path.endsWith('anahtar.txt') },
      { text: 'Mektubu aç: `openssl enc -d … -in mektup.enc -k anahtar`', on: (e) => e.type === 'decrypt' && e.ok },
      { text: 'Cevabını aynı anahtarla şifrele: `-in cevap.txt -out cevap.enc`', on: (e, s) => e.type === 'encrypt' && peek(s, e.out)?.sealed?.key === 'yedi-kule' },
    ],
    hints: ['Komut uzun ama parça parça: `openssl enc -d -aes-256-cbc -pbkdf2 -in mektup.enc -k yedi-kule`', 'Şifrelemede `-d` yok, `-out` var: `openssl enc -aes-256-cbc -pbkdf2 -in cevap.txt -out cevap.enc -k yedi-kule`'],
    broken: (s) => (has(s, 'mektup.enc') && has(s, 'cevap.txt') ? null : 'Görev dosyaları yerinde değil.'),
  },
  {
    id: 'gpg', title: 'Çift Anahtar', command: 'gpg', xp: 90, badge: 'cift-anahtar',
    story: 'Baykuş, ormandan sana açık anahtarını yolladı. Ortak anahtar paylaşmadan ona gizli bir rapor göndereceksin; o da sana bir mektup yollamış.',
    learned: 'Açık anahtarı herkes bilebilir, gizli anahtar asla paylaşılmaz. HTTPS, WhatsApp ve e-posta şifrelemesi bu fikrin üstüne kuruludur.',
    guide: {
      what: 'Asimetrik şifrede herkesin iki anahtarı vardır: herkese dağıtılan açık anahtar ve kimseye verilmeyen gizli anahtar. Açık anahtarla kilitlenen yalnızca gizli anahtarla açılır.',
      life: 'Herkese açık asma kilit dağıtmak gibi. İsteyen bir kutuyu senin kilidinle kapatır, ama anahtarı yalnızca sende. Kutuyu kapatan kişi bile geri açamaz.', icon: 'keys',
      parts: [{ t: 'gpg', kind: 'komut', d: 'Açık anahtar aracı' }, { t: '-e', kind: 'bayrak', d: 'encrypt: şifrele' }, { t: '-r sincap', kind: 'hedef', d: 'recipient: kimin kilidiyle?' }, { t: 'not.txt', kind: 'hedef', d: 'Hangi dosya' }],
      then: ['ls'], demo: () => ({ 'not.txt': file('Fındıklar hazır.') }), gpg: [{ name: 'cirak', secret: true }, { name: 'sincap' }],
      note: 'Çıktı `not.txt.gpg` adıyla yanına yazılır.',
    },
    chips: ['gpg --list-keys', 'gpg --import baykus.pub', 'gpg -e -r baykus rapor.txt', 'gpg -d rapor.txt.gpg', 'gpg -d gelen.gpg'],
    home: () => ({ 'baykus.pub': pub('baykus'), 'rapor.txt': file('Kale raporu: Kuzey kulesi onarıldı.'), 'gelen.gpg': pgp('cirak', 'Baykuştan çırağa:\nRaporun güvenle ulaştı. Açık anahtarın işe yarıyor!') }),
    steps: [
      { text: 'Anahtarlığına bak: `gpg --list-keys`', on: (e) => e.type === 'gpglist' },
      { text: 'Baykuşun açık anahtarını ekle: `gpg --import baykus.pub`', on: (e) => e.type === 'import' && e.name === 'baykus' },
      { text: 'Raporu baykuş için şifrele: `gpg -e -r baykus rapor.txt`', on: (e) => e.type === 'encrypt' && e.for === 'baykus' },
      { text: 'Şifrelediğin raporu açmayı dene', on: (e) => e.type === 'pgpdecrypt' && !e.ok },
      { text: 'Sana gelen mektubu aç: `gpg -d gelen.gpg`', on: (e) => e.type === 'pgpdecrypt' && e.ok },
    ],
    hints: ['Kendi şifrelediğin raporu açamazsın: o baykuşun kilidiyle kapandı. Dene: `gpg -d rapor.txt.gpg`', 'Sırayla: `gpg --list-keys`, `gpg --import baykus.pub`, `gpg -e -r baykus rapor.txt`, `gpg -d rapor.txt.gpg`, `gpg -d gelen.gpg`'],
    broken: (s) => (has(s, 'gelen.gpg') && (has(s, 'rapor.txt') || has(s, 'rapor.txt.gpg')) && has(s, 'baykus.pub') ? null : 'Görev dosyaları yerinde değil.'),
  },
  {
    id: 'verify', title: 'Sahte Ferman', command: 'gpg --verify', xp: 90, badge: 'muhur-okuyan',
    story: 'Kale meydanına iki ferman asıldı. İkisi de kraliyet mühürlü görünüyor ama biri “vergileri bu hesaba yatırın” diyor. Mühürlerin gerçek olup olmadığını kontrol et.',
    learned: 'Dijital imza, “bunu gerçekten o mu yazdı ve yolda değişti mi?” sorusunun cevabıdır. Program güncellemeleri ve resmi belgeler böyle doğrulanır.',
    guide: {
      what: 'İmzalayan kişi kendi gizli anahtarıyla bir mühür basar. Herkes onun açık anahtarıyla `gpg --verify` yaparak mührü kontrol eder: “Good” sahici, “BAD” sahte ya da değiştirilmiş.',
      life: 'Islak imzalı belge gibi, ama taklit edilemeyen bir imza. Belgede tek virgül değişse imza bozulur.', icon: 'seal',
      parts: [{ t: 'gpg', kind: 'komut', d: 'Açık anahtar aracı' }, { t: '--verify', kind: 'bayrak', d: 'İmzayı doğrula' }, { t: 'ilan.txt', kind: 'hedef', d: 'İmzalı dosya' }],
      demo: () => ({ 'ilan.txt': signed('Fındık şenliği cumartesi.', 'sincap') }), gpg: [{ name: 'cirak', secret: true }, { name: 'sincap' }],
      note: 'İmzalayanın açık anahtarı yoksa doğrulama yapılamaz. Önce `--import`.',
    },
    chips: ['gpg --verify ferman-a.txt', 'gpg --import kraliyet.pub', 'gpg --verify ferman-b.txt', 'cat ferman-b.txt'], flag: 'ferman-b.txt',
    home: () => ({
      'kraliyet.pub': pub('kraliyet'),
      'ferman-a.txt': signed('Kraliyet fermanı:\nBu kış kale ambarı halka açıktır.', 'kraliyet', true),
      'ferman-b.txt': signed('Kraliyet fermanı:\nVergilerinizi hemen DEV-HAZINE-77 hesabına yatırın.', 'kraliyet', false),
    }),
    steps: [
      { text: 'Bir fermanı doğrulamayı dene', on: (e) => e.type === 'verify' },
      { text: 'Kraliyetin açık anahtarını ekle', on: (e) => e.type === 'import' && e.name === 'kraliyet' },
      { text: 'Birinci fermanı doğrula', on: (e) => e.type === 'verify' && e.checked && e.path.endsWith('ferman-a.txt') },
      { text: 'İkinci fermanı doğrula', on: (e) => e.type === 'verify' && e.checked && e.path.endsWith('ferman-b.txt') },
      { text: 'Sahte fermanın dosya adını yaz', on: (e) => e.type === 'flag' },
    ],
    hints: ['Anahtar olmadan doğrulama olmaz: `gpg --import kraliyet.pub`', 'İkisini de `gpg --verify` ile kontrol et. BAD diyen `ferman-b.txt`.'],
    broken: (s) => (has(s, 'kraliyet.pub') || s.gpg.keys.some((k) => k.name === 'kraliyet') ? null : 'Kraliyetin açık anahtarı yerinde değil.'),
  },
  {
    id: 'ejder', title: 'Kalenin Ejderi Final Sınavı', command: 'boss', xp: 260, badge: 'kale-ustasi', boss: 'Kalenin Ejderi', bossSprite: 'dragon',
    story: 'Hazine odasında Ejder uyanık. Emrini iki kat şifreyle saklamış, sözlüğünün sahtesini bırakmış, sandıkların ikisini tuzaklamış. Bu sefer komutları sana kimse söylemeyecek.',
    learned: 'Kodlamayı tanıdın, özeti doğruladın, imzaya güvendin, zayıf parolayı kırdın, şifreyi açtın. Kriptografinin beş temel fikri artık senin.',
    guide: {
      what: 'Yeni komut yok. Ejder her öğrendiğini sınayacak: `base64`, `tr`, `gpg --verify`, `john`, `sha256sum -c` ve `openssl enc`.',
      life: 'Matruşka gibi: her kabuğu açınca içinden bir sonrakinin ipucu çıkar. Boru (`|`) ile iki kabuğu tek komutta açabilirsin.', icon: 'dragon',
      parts: [{ t: 'base64 -d sir.b64', kind: 'komut', d: 'Birinci kat: base64' }, { t: '|', kind: 'bayrak', d: 'Boru: çıktıyı sonraki komuta ver' }, { t: ROT, kind: 'komut', d: 'İkinci kat: ROT13' }],
      demo: () => ({ 'sir.b64': file(b64enc(rot13('Ejder uyuyor, sessiz ol.'))) }),
      note: 'Her doğru hamle Ejderin canını azaltır.',
    },
    chips: ['ls', 'base64 -d emir.b64', `| ${ROT}`, 'gpg --import kale.pub', 'gpg --verify ', 'john --wordlist=', 'sha256sum -c ', 'openssl enc -d -aes-256-cbc -pbkdf2 -in '], flag: FLAG10,
    home: () => {
      const sozA = [...LEAK.slice(0, 400), DRAGON_PW, ...LEAK.slice(400)].join('\n')
      return {
        'emir.b64': file(wrap(b64enc(rot13(emirPlain)), 60)),
        'kale.pub': pub('kale'),
        'sozluk-a.txt': signed(LEAK.join('\n'), 'kale', false),
        'sozluk-b.txt': signed(sozA, 'kale', true),
        'ejder.ozet': file(`ejder:${sha256(DRAGON_PW)}`),
        ...chests,
        'sandiklar.sha256': file(Object.entries(chests).map(([n, f]) => `${n === 'sandik-2.enc' ? sha256(f.text) : sha256(n)}  ${n}`).join('\n')),
      }
    },
    steps: [
      { text: 'Emrin ilk katını çöz', on: (e) => e.type === 'base64' && e.decode && e.path?.endsWith('emir.b64') },
      { text: 'İkinci katı çöz ve emri oku', on: (e) => e.type === 'tr' && e.text.includes('sozluk') },
      { text: 'İki sözlükten sahicisini bul', on: (e) => e.type === 'verify' && e.checked && e.valid },
      { text: 'Ejderin parolasını kır', on: (e) => e.type === 'john' && e.cracked.some((c) => c.user === 'ejder') },
      { text: 'Üç sandıktan sahicisini bul', on: (e) => e.type === 'shacheck' && e.ok.length > 0 },
      { text: 'Sahici sandığı aç', on: (e) => e.type === 'decrypt' && e.ok && e.text.includes(FLAG10) },
      { text: 'Bayrağı Ejdere göster: terminale yaz', on: (e) => e.type === 'flag' },
    ],
    hints: [`Emir iki kat: \`base64 -d emir.b64 | ${ROT}\``, 'Önce `gpg --import kale.pub`, sonra iki sözlüğe de `gpg --verify`. Good diyen `sozluk-b.txt`: `john --wordlist=sozluk-b.txt ejder.ozet`', 'Son hamleler: `sha256sum -c sandiklar.sha256`, sonra `openssl enc -d -aes-256-cbc -pbkdf2 -in sandik-2.enc -k ejderin-kor-atesi-1071`'],
    broken: (s) => (['emir.b64', 'ejder.ozet', 'sandik-2.enc', 'sandiklar.sha256', 'sozluk-b.txt'].every((p) => has(s, p)) ? null : 'Görev dosyaları yerinde değil.'),
  },
]

export default lessons.map((l) => ({ ...l, kit: 'kripto', wall: WALL, seen: { [HOME]: 'ls' } }))
