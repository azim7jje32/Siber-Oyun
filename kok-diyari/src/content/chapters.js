import { createShell } from '../engine/shell.js'
import terminalKoyu from './terminal-koyu.js'
import agOrmani from './ag-ormani.js'
import kriptoKalesi from './kripto-kalesi.js'
import webZindani from './web-zindani.js'

// at: haritadaki durak konumu (480x230 piksel tuval üzerinde)
export const chapters = [
  { id: 'koy', name: 'Terminal Köyü', topic: 'Linux temelleri', at: [66, 158], lessons: terminalKoyu, cleanBadge: 'pusulasiz', won: 'Terminal Köyü kurtarıldı, Ağ Ormanı’nın yolu açıldı!' },
  { id: 'orman', name: 'Ağ Ormanı', topic: 'IP, port ve paketler', at: [178, 178], lessons: agOrmani, cleanBadge: 'orman-fisiltisi', won: 'Ağ Ormanı özgür, Kripto Kalesi’nin kapısı açıldı!' },
  { id: 'kale', name: 'Kripto Kalesi', topic: 'Şifreleme ve parolalar', at: [302, 160], lessons: kriptoKalesi, cleanBadge: 'iz-birakmayan', won: 'Kripto Kalesi düştü, Web Zindanı’nın kapısı aralandı!' },
  { id: 'zindan', name: 'Web Zindanı', topic: 'Phishing ve web açıkları', at: [418, 176], lessons: webZindani, cleanBadge: 'golge', won: 'Web Zindanı temizlendi! Diyarın dört bölgesi de artık senin.' },
]

export const badges = {
  'gece-gozu': { name: 'Gece gözü', icon: 'eye', how: 'Gizli bir dosyayı ortaya çıkar' },
  'kapi-acan': { name: 'Kapı açan', icon: 'key', how: 'Kilitli mahzene gir' },
  'bayrak-avcisi': { name: 'Bayrak avcısı', icon: 'flag', how: 'İlk bayrağını yakala' },
  'iz-suren': { name: 'İz süren', icon: 'lens', how: 'Kayıp tasmayı bul' },
  'igne-bulan': { name: 'İğne bulan', icon: 'needle', how: 'Kayıtlardaki parolayı yakala' },
  mimar: { name: 'Mimar', icon: 'hammer', how: 'Kendi sığınağını kur' },
  'kanit-bekcisi': { name: 'Kanıt bekçisi', icon: 'copy', how: 'Kanıtı bozmadan kopyala' },
  temizlikci: { name: 'Temizlikçi', icon: 'flame', how: 'Zararlı dosyaları sil' },
  'izin-ustasi': { name: 'İzin ustası', icon: 'bell', how: 'Susan alarmı çalıştır' },
  'terminal-ustasi': { name: 'Terminal Ustası', icon: 'crown', how: 'Köy Muhafızını yen' },
  'adres-sahibi': { name: 'Adres sahibi', icon: 'pin', how: 'Kendi IP adresini bul' },
  'yanki-ustasi': { name: 'Yankı ustası', icon: 'echo', how: 'Sönmüş feneri bul' },
  'isim-bilen': { name: 'İsim bilen', icon: 'tree', how: 'Adları adreslere çevir' },
  'yol-okuyan': { name: 'Yol okuyan', icon: 'path', how: 'Kayıp ulağın izini sür' },
  'kapi-bekcisi': { name: 'Kapı bekçisi', icon: 'door', how: 'Şüpheli açık kapıyı yakala' },
  'kapi-sayan': { name: 'Kapı sayan', icon: 'radar', how: 'Baykuşun kulesini izinle tara' },
  ulak: { name: 'Ulak', icon: 'owl', how: 'Gizli yuvayı bul' },
  'paket-avcisi': { name: 'Paket avcısı', icon: 'mail', how: 'Açık kartpostalı yakala' },
  'cit-ustasi': { name: 'Çit ustası', icon: 'fence', how: 'Güvenlik duvarını kur' },
  'orman-ustasi': { name: 'Orman Ustası', icon: 'web', how: 'Örümcek Kraliçe’yi yen' },
  'orman-fisiltisi': { name: 'Orman fısıltısı', icon: 'tree', how: 'Ormanı hiç ipucu almadan bitir' },
  'kod-cozucu': { name: 'Kod çözücü', icon: 'b64', how: 'Base64 mesajı çöz' },
  'sezar-torunu': { name: 'Sezar’ın torunu', icon: 'wheel', how: 'ROT13 parşömeni oku' },
  'parmak-izi': { name: 'Parmak izi', icon: 'finger', how: 'Değiştirilmiş fermanı yakala' },
  'sizinti-avcisi': { name: 'Sızıntı avcısı', icon: 'list', how: 'Sızmamış parolayı bul' },
  'sozluk-kiran': { name: 'Sözlük kıran', icon: 'pick', how: 'Zayıf bir özeti kır' },
  'zar-atan': { name: 'Zar atan', icon: 'dice', how: 'Kale kapısına güçlü parola koy' },
  'ortak-anahtar': { name: 'Ortak anahtar', icon: 'lockbox', how: 'Şifreli mektubu aç ve cevapla' },
  'cift-anahtar': { name: 'Çift anahtar', icon: 'keys', how: 'Açık anahtarla mektup yolla' },
  'muhur-okuyan': { name: 'Mühür okuyan', icon: 'seal', how: 'Sahte fermanı imzasından yakala' },
  'kale-ustasi': { name: 'Kale Ustası', icon: 'dragon', how: 'Kalenin Ejderi’ni yen' },
  'iz-birakmayan': { name: 'İz bırakmayan', icon: 'shield', how: 'Kaleyi hiç ipucu almadan bitir' },
  'olta-yakalayan': { name: 'Olta yakalayan', icon: 'hook', how: 'Sahte bağlantıyı yakala' },
  'zarf-okuyan': { name: 'Zarf okuyan', icon: 'stamp', how: 'E-postanın gerçek göndericisini bul' },
  pazarlikci: { name: 'Pazarlıkçı', icon: 'coin', how: 'Gizli fiyatı değiştir' },
  'cerez-canavari': { name: 'Çerez canavarı', icon: 'cookie', how: 'Çerezle yönetici ol' },
  'numara-sayan': { name: 'Numara sayan', icon: 'ticket', how: 'Başkasının faturasını aç' },
  merdiven: { name: 'Merdiven', icon: 'stairs', how: 'Klasörün dışına çık' },
  'pano-bekcisi': { name: 'Pano bekçisi', icon: 'bug', how: 'XSS’i bul ve kaçırılmışını gör' },
  'tirnak-ustasi': { name: 'Tırnak ustası', icon: 'quote', how: 'Girişi SQL enjeksiyonuyla aş' },
  'kalkan-tasiyan': { name: 'Kalkan taşıyan', icon: 'helm', how: 'Kalkansız dükkânı bul' },
  'zindan-ustasi': { name: 'Zindan Ustası', icon: 'skull', how: 'Zindan Lordu’nu yen' },
  golge: { name: 'Gölge', icon: 'torch', how: 'Zindanı hiç ipucu almadan bitir' },
  pusulasiz: { name: 'Pusulasız', icon: 'star', how: 'Köyü hiç ipucu almadan bitir' },
}

export const isChapterDone = (c, p) => c.lessons.length > 0 && c.lessons.every((l) => p.done.includes(l.id))
export const isChapterOpen = (i, p) => i === 0 || isChapterDone(chapters[i - 1], p)
export const isLessonOpen = (c, i, p) =>
  isChapterOpen(chapters.indexOf(c), p) && (i === 0 || p.done.includes(c.lessons[i - 1].id))

export function findLesson(id) {
  for (const chapter of chapters) {
    const index = chapter.lessons.findIndex((l) => l.id === id)
    if (index >= 0) return { chapter, index, lesson: chapter.lessons[index] }
  }
  return null
}

// Bir görevin başlangıç kabuğu
export const lessonShell = (l) => ({ ...createShell(l.home?.() ?? {}), seen: { ...l.seen }, net: l.net ?? null, known: {}, fw: { on: false, rules: {} }, kit: l.kit ?? null, pot: {}, gpg: { keys: l.gpg ?? [{ name: 'cirak', secret: true }] } })
