/* Komşu · yemek kütüphanesi
   Satır biçimi:  ad | tür (s: sıcak yemek, a: atıştırmalık / tatlı, i: içecek) | başka adları (; ile) | temel malzemeler | tarife göre olabilecekler
   Alerjenler malzemelerden kendiliğinden bulunur; malzeme adlarını sade tut (ör. "Tereyağı", "Un", "Ceviz"). */
'use strict';
const YEMEK_HAM = `
Mercimek çorbası|s|kırmızı mercimek çorbası|Kırmızı mercimek,Kuru soğan,Havuç,Patates,Tereyağı,Tuz|Un,Kimyon,Pul biber,Limon
Ezogelin çorbası|s||Kırmızı mercimek,Bulgur,Pirinç,Kuru soğan,Domates salçası,Tereyağı,Nane,Tuz|Pul biber,Biber salçası
Yayla çorbası|s||Yoğurt,Pirinç,Yumurta,Un,Tereyağı,Nane,Tuz|
Tarhana çorbası|s|tarhana|Tarhana,Domates salçası,Tereyağı,Tuz|Pul biber,Nane,Sarımsak
Domates çorbası|s||Domates,Un,Tereyağı,Süt,Tuz|Kaşar peyniri,Fesleğen
Tavuk suyu çorbası|s|tavuk çorbası|Tavuk,Şehriye,Havuç,Limon,Tuz|Un,Yumurta,Maydanoz
Düğün çorbası|s||Kuzu eti,Un,Yoğurt,Yumurta,Limon,Tereyağı,Tuz|Pul biber
İşkembe çorbası|s||İşkembe,Un,Sarımsak,Sirke,Tereyağı,Tuz|Yumurta,Limon,Pul biber
Kelle paça çorbası|s|paça çorbası;kelle paça|Kuzu paça,Sarımsak,Sirke,Un,Tereyağı,Tuz|Limon,Yumurta
Toyga çorbası|s||Yoğurt,Buğday,Nohut,Un,Yumurta,Tereyağı,Nane,Tuz|
Kara lahana çorbası|s|pancar çorbası;karalahana çorbası;lahana çorbası|Kara lahana,Barbunya,Mısır unu,Kuru soğan,Tereyağı,Tuz|Pirinç,Pul biber,Sarımsak,Kuru fasulye
Yüksük çorbası|s||Yüksük makarna,Nohut,Yeşil mercimek,Domates salçası,Tereyağı,Tuz|Kıyma,Nane
Mantar çorbası|s||Mantar,Un,Süt,Tereyağı,Tuz|Krema,Kekik
Şehriye çorbası|s||Şehriye,Domates salçası,Tereyağı,Tuz|Maydanoz,Limon
Brokoli çorbası|s||Brokoli,Patates,Kuru soğan,Süt,Tereyağı,Tuz|Krema
Sebze çorbası|s||Havuç,Patates,Kabak,Kuru soğan,Tereyağı,Tuz|Bezelye,Domates salçası,Un
Lebeniye çorbası|s||Yoğurt,Nohut,Pirinç,Yumurta,Tereyağı,Nane,Tuz|Kıyma
Ayran aşı çorbası|s|ayran aşı;ayran çorbası|Yoğurt,Buğday,Nohut,Yumurta,Nane,Tuz|Pazı,Ispanak
Kesme çorbası|s|erişte çorbası;kesme aşı|Erişte,Yeşil mercimek,Kuru soğan,Domates salçası,Tereyağı,Tuz|Nane
Mısır çorbası|s||Mısır,Un,Süt,Tereyağı,Tuz|Krema
Balık çorbası|s||Balık,Havuç,Patates,Kuru soğan,Limon,Tuz|Un,Yumurta
Kuru fasulye|s|etli kuru fasulye|Kuru fasulye,Kuru soğan,Domates salçası,Tereyağı,Tuz|Pastırma,Kuşbaşı et,Pul biber,Sucuk
Nohut yemeği|s|etli nohut;nohut|Nohut,Kuru soğan,Domates salçası,Tereyağı,Tuz|Kuşbaşı et,Pul biber
Barbunya pilaki|s|barbunya;zeytinyağlı barbunya|Barbunya,Kuru soğan,Havuç,Patates,Zeytinyağı,Domates,Tuz|Sarımsak,Maydanoz,Limon
Yeşil mercimek yemeği|s|mercimek yemeği|Yeşil mercimek,Kuru soğan,Domates salçası,Bulgur,Sıvı yağ,Tuz|Kıyma,Pul biber
Pilav|s|pirinç pilavı;şehriyeli pilav|Pirinç,Tereyağı,Tuz|Şehriye,Tavuk suyu,Nohut
Bulgur pilavı|s||Bulgur,Kuru soğan,Domates salçası,Tereyağı,Tuz|Sivri biber,Domates,Şehriye,Nohut
İç pilav|s||Pirinç,Kuş üzümü,Dolmalık fıstık,Kuru soğan,Tereyağı,Tarçın,Yenibahar,Tuz|Tavuk ciğeri,Dereotu
Perde pilavı|s||Pirinç,Tavuk,Un,Yumurta,Tereyağı,Badem,Kuş üzümü,Tuz|Yoğurt
Tavuklu pilav|s||Pirinç,Tavuk,Tereyağı,Tuz|Nohut
Hamsili pilav|s||Hamsi,Pirinç,Kuru soğan,Tereyağı,Kuş üzümü,Dolmalık fıstık,Tuz|Dereotu
Karnıyarık|s||Patlıcan,Kıyma,Kuru soğan,Domates,Sivri biber,Sıvı yağ,Tuz|Sarımsak,Maydanoz
İmam bayıldı|s||Patlıcan,Kuru soğan,Domates,Sarımsak,Zeytinyağı,Tuz|Maydanoz,Sivri biber,Şeker
Musakka|s|patlıcan musakka|Patlıcan,Kıyma,Kuru soğan,Domates,Sıvı yağ,Tuz|Sivri biber,Patates,Domates salçası
Oturtma|s|patlıcan oturtma|Patlıcan,Kıyma,Kuru soğan,Domates,Sıvı yağ,Tuz|Sivri biber
Hünkâr beğendi|s||Kuzu eti,Patlıcan,Süt,Un,Tereyağı,Kaşar peyniri,Domates,Tuz|Kuru soğan
Ali nazik|s||Patlıcan,Yoğurt,Kıyma,Sarımsak,Tereyağı,Tuz|Pul biber
Patlıcan kebabı|s||Patlıcan,Kıyma,Domates,Sivri biber,Tuz|Kuru soğan,Sarımsak
Kuzu tandır|s|tandır|Kuzu eti,Tuz,Karabiber|Patates,Kekik
Tas kebabı|s||Kuşbaşı et,Kuru soğan,Domates salçası,Tereyağı,Tuz|Patates,Havuç,Bezelye
Orman kebabı|s||Kuşbaşı et,Patates,Bezelye,Havuç,Kuru soğan,Tereyağı,Tuz|Domates salçası
Güveç|s|kuzu güveç;et güveç|Kuşbaşı et,Patlıcan,Domates,Sivri biber,Kuru soğan,Tuz|Sarımsak,Patates
Haşlama|s|et haşlama;kuzu haşlama|Kuzu eti,Patates,Havuç,Kuru soğan,Tuz|Kabak,Limon
Tavuk sote|s||Tavuk göğsü,Sivri biber,Domates,Kuru soğan,Sıvı yağ,Tuz|Mantar,Sarımsak
Fırında tavuk|s|fırın tavuk;tavuk but|Tavuk,Patates,Domates salçası,Sıvı yağ,Tuz|Sarımsak,Kekik,Havuç
Köfte|s|ızgara köfte;izmir köfte;fırında köfte|Kıyma,Kuru soğan,Ekmek,Yumurta,Tuz,Karabiber|Kimyon,Maydanoz,Patates,Domates
Kadınbudu köfte|s||Kıyma,Pirinç,Kuru soğan,Yumurta,Un,Sıvı yağ,Tuz|Kaşar peyniri
Sulu köfte|s|ekşili köfte;terbiyeli köfte|Kıyma,Pirinç,Kuru soğan,Un,Domates salçası,Tuz|Patates,Havuç,Limon,Yumurta
İçli köfte|s||Bulgur,Kıyma,Kuru soğan,Ceviz,Sıvı yağ,Tuz|İrmik,Maydanoz,Pul biber
Mantı|s|kayseri mantısı|Un,Kıyma,Kuru soğan,Yumurta,Yoğurt,Sarımsak,Tereyağı,Tuz|Pul biber,Nane,Domates salçası
Etli yaprak sarma|s|etli dolma;yaprak dolması;etli sarma|Asma yaprağı,Kıyma,Pirinç,Kuru soğan,Domates salçası,Tuz|Yoğurt,Nane
Zeytinyağlı yaprak sarma|s|zeytinyağlı sarma;yalancı dolma;sarma|Asma yaprağı,Pirinç,Kuru soğan,Zeytinyağı,Kuş üzümü,Dolmalık fıstık,Nane,Tuz|Limon,Tarçın,Yenibahar,Şeker
Lahana sarması|s|lahana dolması|Lahana,Pirinç,Kıyma,Kuru soğan,Domates salçası,Tuz|Nane,Pul biber,Yoğurt
Kara lahana sarması|s|karalahana dolması;pancar sarması;kara lahana dolması|Kara lahana,Pirinç,Kıyma,Mısır unu,Kuru soğan,Tuz|Domates salçası
Biber dolması|s|dolma|Dolmalık biber,Pirinç,Kıyma,Kuru soğan,Domates,Tuz|Nane,Maydanoz,Yoğurt
Kabak dolması|s||Kabak,Pirinç,Kıyma,Kuru soğan,Domates,Tuz|Nane,Yoğurt
Zeytinyağlı enginar|s|enginar|Enginar,Havuç,Bezelye,Patates,Kuru soğan,Zeytinyağı,Limon,Dereotu,Tuz|Şeker,Un
Zeytinyağlı taze fasulye|s|taze fasulye;fasulye|Taze fasulye,Kuru soğan,Domates,Zeytinyağı,Tuz|Şeker,Sarımsak,Kuşbaşı et
Zeytinyağlı pırasa|s|pırasa|Pırasa,Havuç,Pirinç,Zeytinyağı,Limon,Tuz|Şeker
Zeytinyağlı kereviz|s|kereviz|Kereviz,Havuç,Patates,Kuru soğan,Zeytinyağı,Portakal,Tuz|Bezelye,Şeker
Ispanak yemeği|s|ıspanak|Ispanak,Kuru soğan,Pirinç,Domates salçası,Tuz|Kıyma,Yoğurt,Yumurta
Bamya|s|bamya yemeği|Bamya,Kuru soğan,Domates,Limon,Tuz|Kuşbaşı et,Sıvı yağ
Türlü|s|sebze türlü|Patlıcan,Kabak,Patates,Taze fasulye,Kuru soğan,Domates,Sivri biber,Tuz|Kuşbaşı et
Etli bezelye|s|bezelye|Bezelye,Havuç,Patates,Kuru soğan,Domates salçası,Tuz|Kuşbaşı et
Kapuska|s||Lahana,Kıyma,Kuru soğan,Pirinç,Domates salçası,Tuz|Pul biber
Patates yemeği|s|patates oturtma|Patates,Kuru soğan,Domates salçası,Sıvı yağ,Tuz|Kıyma,Sivri biber
Şakşuka|s||Patlıcan,Kabak,Patates,Domates,Sarımsak,Sıvı yağ,Tuz|Sivri biber,Yoğurt
Menemen|s||Yumurta,Domates,Sivri biber,Tereyağı,Tuz|Kuru soğan,Beyaz peynir,Pul biber
Çılbır|s||Yumurta,Yoğurt,Sarımsak,Tereyağı,Pul biber,Tuz|Sirke
Kuymak|s|mıhlama|Mısır unu,Tereyağı,Kolot peyniri,Tuz|
Keşkek|s|herle|Buğday,Kuzu eti,Tereyağı,Tuz|Tavuk,Pul biber
Mutancana|s||Kuzu eti,Kuru kayısı,Kuru üzüm,Badem,Kuru soğan,Bal,Tarçın,Tereyağı,Tuz|Karabiber,Kuru incir
Fırın makarna|s|makarna fırında|Makarna,Süt,Un,Tereyağı,Kaşar peyniri,Yumurta,Tuz|Kıyma
Makarna|s|salçalı makarna|Makarna,Domates salçası,Sıvı yağ,Tuz|Beyaz peynir,Tereyağı,Kıyma,Yoğurt
Erişte|s|ev eriştesi|Erişte,Tereyağı,Tuz|Ceviz,Beyaz peynir
Hamsi tava|s|hamsi|Hamsi,Mısır unu,Sıvı yağ,Tuz|Limon
Fırında balık|s|balık|Balık,Patates,Domates,Kuru soğan,Zeytinyağı,Limon,Tuz|Sarımsak,Defne yaprağı
Gözleme|a||Yufka,Beyaz peynir,Maydanoz,Sıvı yağ|Ispanak,Patates,Kıyma,Tereyağı
Börek|a|su böreği;kol böreği;sigara böreği;tepsi böreği;peynirli börek|Yufka,Beyaz peynir,Maydanoz,Yumurta,Süt,Sıvı yağ|Ispanak,Kıyma,Patates,Tereyağı,Susam
Çiğ börek|a|çibörek|Un,Kıyma,Kuru soğan,Sıvı yağ,Tuz|
Pide|a|kıymalı pide;peynirli pide;karadeniz pidesi|Un,Maya,Kıyma,Kuru soğan,Domates,Tuz|Beyaz peynir,Kaşar peyniri,Yumurta,Tereyağı
Lahmacun|a||Un,Maya,Kıyma,Kuru soğan,Domates,Biber salçası,Maydanoz,Tuz|Sarımsak,Pul biber
Poğaça|a|peynirli poğaça|Un,Yoğurt,Süt,Sıvı yağ,Yumurta,Maya,Beyaz peynir,Tuz|Susam,Çörek otu,Patates,Zeytin
Açma|a||Un,Süt,Tereyağı,Maya,Şeker,Yumurta,Tuz|Susam,Zeytin
Simit|a|gevrek|Un,Maya,Pekmez,Susam,Tuz|
Katmer|a||Un,Tereyağı,Antep fıstığı,Kaymak,Şeker|
Pişi|a|bişi|Un,Maya,Su,Sıvı yağ,Tuz|Yoğurt
Kete|a||Un,Tereyağı,Yoğurt,Maya,Tuz|Ceviz,Susam
Çörek|a|paskalya çöreği|Un,Süt,Tereyağı,Maya,Şeker,Yumurta|Mahlep,Susam
Bazlama|a||Un,Maya,Yoğurt,Tuz|
Mısır ekmeği|a|mısır çöreği|Mısır unu,Buğday unu,Yumurta,Yoğurt,Sıvı yağ,Tuz|Beyaz peynir
Hamsikoli|a|hamsili ekmek|Hamsi,Mısır unu,Kuru soğan,Pırasa,Maydanoz,Sıvı yağ,Tuz|Pul biber
Kaygana|a||Yumurta,Un,Süt,Tereyağı|Şeker,Hamsi
Mücver|a||Kabak,Yumurta,Un,Beyaz peynir,Dereotu,Taze soğan,Tuz|Nane,Sarımsak,Yoğurt
Kurabiye|a|tuzlu kurabiye;un kurabiyesi|Un,Tereyağı,Yumurta,Şeker|Ceviz,Fındık,Susam,Çörek otu
Kek|a|tarçınlı kek;havuçlu kek;limonlu kek|Un,Yumurta,Şeker,Süt,Sıvı yağ,Kabartma tozu|Kakao,Ceviz,Fındık,Havuç,Tarçın,Limon
Islak kek|a||Un,Yumurta,Şeker,Süt,Sıvı yağ,Kakao,Kabartma tozu|Ceviz,Hindistan cevizi
Revani|a||İrmik,Un,Yumurta,Şeker,Yoğurt,Kabartma tozu|Hindistan cevizi,Limon
Şekerpare|a||Un,İrmik,Tereyağı,Yumurta,Şeker,Kabartma tozu|Fındık,Limon
Kalburabastı|a||Un,İrmik,Sıvı yağ,Yoğurt,Şeker,Ceviz|Kabartma tozu
Baklava|a|cevizli baklava|Baklava yufkası,Tereyağı,Ceviz,Şeker|Antep fıstığı,Limon
Künefe|a||Tel kadayıf,Künefe peyniri,Tereyağı,Şeker|Antep fıstığı
Güllaç|a||Güllaç yaprağı,Süt,Şeker,Ceviz|Gül suyu,Nar
Lokma|a||Un,Maya,Şeker,Sıvı yağ|Limon,Tarçın
Sütlaç|a|fırın sütlaç|Süt,Pirinç,Şeker,Nişasta,Tarçın|Fındık
Muhallebi|a||Süt,Pirinç unu,Nişasta,Şeker|Tarçın,Fındık,Hindistan cevizi
Keşkül|a||Süt,Badem,Pirinç unu,Nişasta,Şeker|Hindistan cevizi,Antep fıstığı
Aşure|a||Buğday,Nohut,Kuru fasulye,Şeker,Kuru kayısı,Kuru incir,Kuru üzüm|Ceviz,Fındık,Nar,Tarçın,Portakal kabuğu
Zerde|a||Pirinç,Şeker,Zerdeçal,Nişasta|Dolmalık fıstık,Kuş üzümü,Gül suyu
İrmik helvası|a|helva|İrmik,Tereyağı,Süt,Şeker|Dolmalık fıstık,Tarçın
Un helvası|a||Un,Tereyağı,Şeker,Su|Ceviz
Kabak tatlısı|a||Bal kabağı,Şeker|Ceviz,Tahin,Kaymak
Ayva tatlısı|a||Ayva,Şeker,Karanfil|Kaymak,Ceviz
Kısır|a||Bulgur,Domates salçası,Biber salçası,Taze soğan,Maydanoz,Nar ekşisi,Zeytinyağı,Tuz|Marul,Nane,Limon,Ceviz
Mercimek köftesi|a||Kırmızı mercimek,Bulgur,Kuru soğan,Domates salçası,Taze soğan,Maydanoz,Tuz|Kimyon,Marul,Limon
Çiğ köfte (etsiz)|a|çiğ köfte;etsiz çiğ köfte|Bulgur,Biber salçası,Kuru soğan,Sarımsak,Domates salçası,Nar ekşisi,Tuz|Ceviz,Maydanoz,Marul
Patates salatası|a||Patates,Taze soğan,Maydanoz,Zeytinyağı,Limon,Tuz|Dereotu,Turşu,Yumurta
Çoban salatası|a||Domates,Salatalık,Sivri biber,Kuru soğan,Maydanoz,Zeytinyağı,Limon,Tuz|
Gavurdağı salatası|a||Domates,Ceviz,Kuru soğan,Maydanoz,Nar ekşisi,Zeytinyağı,Tuz|Sivri biber
Piyaz|a||Kuru fasulye,Kuru soğan,Maydanoz,Zeytinyağı,Limon,Tuz|Yumurta,Tahin,Sirke,Domates
Humus|a||Nohut,Tahin,Limon,Sarımsak,Zeytinyağı,Tuz|Kimyon,Pul biber
Haydari|a||Süzme yoğurt,Sarımsak,Dereotu,Nane,Zeytinyağı,Tuz|Beyaz peynir
Cacık|a||Yoğurt,Salatalık,Sarımsak,Nane,Tuz|Dereotu,Zeytinyağı
Ezme|a|acılı ezme|Domates,Sivri biber,Kuru soğan,Maydanoz,Nar ekşisi,Zeytinyağı,Tuz|Ceviz,Pul biber
Babagannuş|a|patlıcan salatası|Patlıcan,Tahin,Sarımsak,Limon,Zeytinyağı,Tuz|Yoğurt,Ceviz
Muhammara|a|acuka|Biber salçası,Ceviz,Galeta unu,Nar ekşisi,Zeytinyağı,Kimyon,Tuz|Sarımsak
Fava|a|bakla ezmesi|Kuru bakla,Kuru soğan,Zeytinyağı,Dereotu,Tuz|Limon,Şeker
Midye dolma|a||Midye,Pirinç,Kuru soğan,Zeytinyağı,Kuş üzümü,Dolmalık fıstık,Tuz|Limon,Tarçın,Yenibahar
Ayran|i||Yoğurt,Su,Tuz|Nane
Limonata|i|ev yapımı limonata|Limon,Şeker,Su|Nane
Şerbet|i|lohusa şerbeti|Şeker,Su,Karanfil,Tarçın|Limon
Boza|i||Darı,Şeker,Su|Tarçın,Leblebi
Salep|i|sahlep|Süt,Salep,Şeker|Tarçın
Ihlamur|i|ıhlamur çayı|Ihlamur,Su|Bal,Limon
Komposto|i|hoşaf|Kuru kayısı,Kuru üzüm,Şeker,Su|Karanfil,Elma
`;
const YEMEKLER = YEMEK_HAM.trim().split('\n').map(satir => {
  const [ad, tur, diger, temel, olasi] = satir.split('|');
  const liste = s => (s || '').split(/[;,]/).map(x => x.trim()).filter(Boolean);
  return { ad, tur: { s: 'sicak', a: 'atistirmalik', i: 'icecek' }[tur], diger: liste(diger), temel: liste(temel), olasi: liste(olasi) };
});
