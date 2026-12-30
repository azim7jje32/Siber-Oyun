# Kök Diyarı

Siber güvenliği sıfırdan, oynayarak öğreten retro piksel web oyunu. (React + Vite + Tailwind CSS)

## Çalıştırma

En kolayı: `oyna.html` dosyasına çift tıkla. Kurulum gerekmez.

Geliştirmek için (Node.js 20.19 veya üstü):

    npm install
    npm run dev      # geliştirme sunucusu, tarayıcıyı açar
    npm test         # oyun motoru testleri
    npm run build    # dist/index.html: tek dosyalık sürüm

## Klasörler

    src/
      content/      Müfredat. chapters.js bölümler ve rozetler, terminal-koyu.js Bölüm 1, ag-ormani.js Bölüm 2, kripto-kalesi.js Bölüm 3, web-zindani.js Bölüm 4
      engine/       shell.js sanal Linux, net.js sanal ağ (gerçek ağa istek gitmez), crypto.js kripto komutları, progress.js XP/seri/can, profiles.js yerel profiller, sound.js 8-bit sesler
      pixel/        Piksel çizimler, avatarlar (avatars.js) ve harita
      components/   Ekranlar: ProfileGate, Hud, MapScreen, LessonScreen, Guide, Room, Terminal ve pencereler
    tests/          Testler

## Yeni ders eklemek

`src/content/terminal-koyu.js` içindeki listeye bir nesne ekle: hikaye, rehber kartları (`guide`), dosya sistemi (`home`),
görevler (`steps`) ve ipuçları (`hints`). Arayüz koduna dokunmak gerekmez.
Yeni rozet kullanıyorsan `chapters.js` içindeki `badges` listesine de yaz.

## Kurallar

- Bölüm 1 toplam 800, Bölüm 2 toplam 900, Bölüm 3 toplam 930, Bölüm 4 toplam 1020 XP verir; bir görevi tekrar oynamak XP vermez ama günlük seriyi korur.
- Her ipucu 1 can harcar. Canlar her gün dolar, her yeni ders 1 can kazandırır. Yanlış komut can götürmez.
- İlerleme tarayıcının localStorage alanında, `kok-diyari/v2` anahtarında profil profil durur. Parola yoktur; aynı tarayıcıyı kullanan herkes profilleri görür.
- Eski `v1` kaydı ilk oluşturulan karaktere aktarılır.
