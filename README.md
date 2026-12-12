# Görev Defteri — BTÖ-303 Ara Uygulama 7

Node.js 22+ ile çalışan, ek paket gerektirmeyen Vercel uygulaması. Görevler Supabase PostgreSQL üzerinde kalıcıdır; sunucu Supabase REST API'sini kullanır.

## Kurulum

1. Supabase SQL Editor'da `supabase/schema.sql` dosyasını çalıştırın. İşlem yalnızca `hafta12_` önekli iki tablo oluşturur. İlk görevler bir kez eklenir.
2. `.env.example` dosyasını `.env.local` olarak kopyalayın. `SUPABASE_URL`, sunucuya özel `SUPABASE_SECRET_KEY` (veya service_role anahtarı) ve `API_KEY` değerlerini girin. Anahtarlar Git'e eklenmez.
3. `npm start` komutuyla `http://localhost:3000` adresinde açın.
4. Vercel'de aynı üç ortam değişkenini Production için tanımlayın ve projeyi yayınlayın. Framework: Other; Output Directory: public. `vercel.json` API ve sayfa yönlendirmelerini sağlar.

`npm test` sözleşme, anahtar reddi, CRUD, doğrulama, CORS ve harici servis hata davranışını kontrol eder. `npm run check` sözdizimini doğrular.

## Sayfalar

- `/`: ortak görev listesi ve şehir seçmeli hava durumu.
- `/konsol`: değiştirilebilir sunucu, Bearer anahtarı, HTTP yöntemi, yol, JSON gövdesi, durum kodu ve yanıt.
- `/nasil-calisir`: öğrencinin kendi cümleleriyle düzenlemesi için açıklama taslağı. Gerçek sınıf deneyimi uydurulmamıştır.

Standart `/api/tasks` adresleri her istekte anahtar ister. `/api/ping` ve `/api/hava` anahtarsızdır. Üyeliksiz sayfa işlemleri `/api/web/tasks` altında aynı köken kontrolüyle yürütülür. Bu kontrol tarayıcıda çapraz köken kullanımını engeller; kullanıcı kimlik doğrulaması değildir. Görev listesi yönerge gereği herkese açık ve ortaktır.

## Sınıfta tamamlanacaklar

Adres ve test anahtarını elle paylaşın. En az iki arkadaşın API'sini konsoldan okuyun. Birine “Ali buradaydı” görevi ekleyip yalnızca kendi görevinizi silin. Kendi listenizde bir arkadaşın bıraktığı görevi görün. Son olarak açıklama sayfasındaki taslağı kendi cümleleriniz ve gerçek gözleminizle 5–7 cümleye tamamlayın.

Harici servis: https://open-meteo.com/ . API çağrısı tarayıcıdan değil, `lib/app.mjs` içindeki sunucu uç noktasından yapılır.
