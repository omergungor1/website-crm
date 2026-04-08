Şimdi bir crm uygulaması geliştiriyoruz. 
Projede suopabase psql, storage ve auth kullanacağız. 

Proje ilk açıldığında login form bizi karşılamalı. Login olmayan kimse diğer sayfaları göremez. 

Bu proje bir site yapma sürecinin crm yazılımıdır. Sistemi otomasyon ile daha kolay süreç yönetmek için yapıyoruz. Tüm proje mobil ve web uyumlu responsive olmalıdır. Mobil ve web de sorunsuz kullanılabilmelidir.


Sabit iki adet admin kullanıcı olacak. Bu adminler tüm projeleri listeleyebilir. Tüm güncellemeleri yapabilir. Admin kullanıcısı harici olanlar sadece kendi projelerini görebilir, editleyebilir. Bu kullanıcı admin mi diye api seviyesinde basit bir fonksiyon ekle. Admin kullanıcılarını oraya ekleyeyim ben. "omergungorco@gmail.com" ilk admin kullanıcımız. 



Proje ilk açıldığı zaman login ve signup form bizi karşılayacaktır. Ardından login olunca dashboard açılacaktır. Dashboardda [+ Yeni Site] ekle butonu olmalıdır. Altında tüm ilgili siteler listelenmelidir. (Admin kullanıcısında tüm siteler listelenmelidir. Normal kullanıcıda sadece kendi site projeleri listelenmelidir.) Kullanıcı bir siteye tıklar ve sitenin detay sayfası açılır. 


Detay sayfasında site ile ilgili bilgiler yer almalıdır. Ayrıca şu ayar sayfalarını açacak butonlar eklenmelidir. -> Domain, Blog, Kurulum Formu, Güncelleme Formu, Mesaj, Ayarlar

Her buton site ile ilgili ayarlamaların yapılacağı sayfayı açmalıdır. 
- Domainler: kullanıcı web sitesine domain ekleyebilir, silebilir "ilk eklenen domain ana domain seçilir. Kullanıcı istediği domaini ana domain seçebilir." -> Tüm projeler vercelde serve ediliyor. Bu nedenle domaini bağla butonu olmalıdır. Vervel NS ve DNS ayarları için gerekli talimatları açan birer kurulum modalı açılmalıdır. 
- Blog: MVP de olmayacak. Daha sonra eklenecek. Sadece ilgili sayfayı üret boş dursun.
- Kurulum formu: aşağıda vereceğim kurulum bilgilerinin doldurulacağı formdur. Kullanıcı paylaş butonu ile bu sayfayı paylaşabilir. Bu sayfa kurulum form linki login olmadan da açılabilmeli ve editlenebilmelidir. Bu formu müşteri ile paylaşacağız. Kullanıcı gerekli bilgileri dolduracaktır. Bu kurulum formunu login olmadan kullanıcı açabilmeli, güncelleyebilmeli ve kaydedebilmelidir. Kurulum formunda neler olacağını aşağıda detaylı paylaşacağım. Kurulum formu her proje için bir tanedir. Paylaşılıp harici doldurulup güncellenebileceği gibi, kullanıcı paylaş yapmadan da crm içinde doldurup güncelleyebilir.
- Edit form: edit talepleri her site için birden fazla olabilir. güncelleme talepleri listelesidir. [+ Yeni Güncelleme] ile yeni güncelleme talebi açılabilmelidir. Kullanıcı güncelleme talebini buraya girmelidir. Formda şunlar olmalıdır: 1- Sayfa seç (Sabit sayfa isimleri olacak, çoklu seçim yapılabilir. Tüm sayfalar seçimi de olsun. Sabit şu sayfaları yazalım: Ana sayfa, hakkımızda, iletişim, hizmetler, hizmet bölgeleri, Özel -> kullanıcı domain veya açıklama yazar.). 2- Detaylı açıklama (Bu seçilen sayfalarda hangi güncellemeleri yapmak istiyor, bunu detaylı anlatsın) 3-Görsel yükleme (Eğer görsel güncelleme isteniyorsa görselleri yüklesin. Çoklu görsel yüklenebilmelidir. max 20 görsel, resimler max 3mb) -> Talebi kaydet butonu. Kaydedilen talepler beklemede ise güncellenebilmelidir. yapılıyor veya tamamlandı ise güncellenemez
- Mesajlar: MVP de olmayacak. Sadece sayfasını ekle ve boş kalsın
- Site Ayarları: WEb sitesinin genel ayarları burada olacaktır. Burada kullanıcı şunları görebilir ve güncelleyebilmelidir -> Google analitics kurulum, search consol kurulum.





### “Kurulum Formu” Details
- İşletme adı
- telefon → wp kullanıyor musun?
- adres
- Google map linki
- Çalışma saatleri
- Menü ve ürünler
- Paket servis var mı?
- Site içinde kullanılmasını istediğin görseller
- Sektör
- Dükkan resimlerini yükle (isteğe bağlı galeri)
- Logonuz varsa yükleyin → hayır sistem benim için uygun bir logo üretsin (daha sonra ai ile oto üret beğendiğini seçsin - yeniden üret)
- Verdiğiniz hizmetleri yazınız
- sosyal hesap linklerini yapıştı
- google işletme hesap linkini yapıştır
- domain seç → boştaki domainleri kontrol + tr karakter içermemelidir…!
    - → Önerilen abc.com
    - https://whois.whoisxmlapi.com/pricing
    - https://domain-availability.whoisxmlapi.com/api
- Aktif kullandığınız mail adresini yazınız
- Uygun renk palet önerisi ver 3 adet → kullanıcı seçsin? → uyumlu renk ai karar versin
- Sayfaları ayarlayın
    - KVKK / gizlilik sözleşmesi sayfaları istiyor musun?
- Marka dili: resmi / samimi / genç / premium
- Rakip örnek site (beğendiği stil) → ne kadar benzetelim?
    - ( ) az  ( ) orta ( ) çok
- Ana hedef ne?
    - arama
    - WhatsApp
    - rezervasyon
    - sipariş
- İçerik boşluklarını doldurmak için
    - “Hakkımızda” metni (ya da AI yazsın checkbox)
    - Slogan / kısa açıklama
- Yetkili adı (Bizim için)
- Yetkili iletişim telefonu (biz ulaşmak istersek)

---

- Hangi sayfalar olsun? → ( silme&ekleme )
    - Ana Sayfa (silinemez)
    - Hizmetler → input [hizmet adı, açıklama] [+ Hizmet Ekle] → elle gir, açıklama, Görsel
    - Hizmet bölgeleri → elle manuel ekle, belki açıklama alanı da ekle
    - İletişim
    - Hakkımızda → İşletmeni kısaca anlat:…
    - Galeri
    - Yorumlar → “ABC çilingir yorumları” long tail trafiği çeker → mapten çek, ben el ile yazacağım?
    - Blog (Ekstra özellik)
    - Kampanyalar / Fiyatlar
    - Ürünler → tek tek ekle, resim sistem ayarlasın-ben yükleyeceğim
    