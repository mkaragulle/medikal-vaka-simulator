// Biçim: src/data/staged/README.md. Her adımda ilk şık doğrudur; uygulama şıkları karıştırır.
export const internal = [
{ id: 'st-ih-001', title: 'Ramiprille hâlâ nefesi daralan hasta', level: 'Orta', who: '63 yaşında erkek hasta', where: 'Kardiyoloji polikliniği', complaint: 'Eforla nefes darlığı',
  lead: '63 yaşında erkek hasta, tedavisine karşın bir kat merdivende nefesi daraldığı için kontrole geliyor.',
  story: 'Üç yıl önce kalp krizi geçirmiştir. Ramipril, metoprolol süksinat, spironolakton ve furosemid kullanıyor. Diyabeti yoktur, anjiyoödem geçirmemiştir.',
  vitals: '118/74 | 64 | 16 | 97 | 36,5', exam: ['Boyun venöz dolgunluğu yok.', 'Akciğerler temiz, ödem yok.', 'Apekste üçüncü ses yok.'],
  tests: [['Kalp değerlendirmesi', 'cardiac', [['Ejeksiyon fraksiyonu', '%30', '≥%55', 'Düşük'], ['NT-proBNP', '1.420 pg/mL', '<125 pg/mL', 'Yüksek'], ['QRS süresi', '98 ms', '<120 ms', 'Normal'], ['Potasyum', '4,6 mmol/L', '3,5–5,0 mmol/L', 'Normal'], ['eGFR', '62 mL/dk/1,73 m²', '>90', 'Düşük']], 'Düşük ejeksiyon fraksiyonlu, kararlı kalp yetersizliği.']],
  steps: [
    { ask: 'Diyabeti olmayan bu hastada eksik kalan dördüncü temel ilaç grubu hangisidir?', o: ['SGLT2 baskılayıcısı', 'Dihidropiridin kanal blokeri', 'Digoksin', 'Sülfonilüre', 'Alfa bloker'],
      n: ['Dapagliflozin ya da empagliflozin, diyabet olmasa da yatışı ve kalp damar ölümünü azaltır.', 'Bu hastalıkta yaşamı uzatmaz.', 'Yatışı azaltabilir, yaşamı uzatmaz; temel gruplardan değildir.', 'Kalp yetersizliğini iyileştirmez.', 'Yararı gösterilmemiştir, sıvı tutabilir.'] },
    { ask: 'Ramipril yerine sakubitril-valsartan verilecekse hangisi zorunludur?', o: ['Son ramipril dozundan sonra 36 saat beklemek', 'İki ilacı iki hafta birlikte vermek', 'Beta blokeri önce kesmek', 'Sıvı yüklemesi yapmak', 'Spironolaktonu iki katına çıkarmak'],
      n: ['İkisi de bradikinin yıkımını azaltır; birlikte kalırsa anjiyoödem gelişir. Anjiyotensin almaç blokerinden geçilseydi bekleme gerekmezdi.', 'Anjiyoödem riski nedeniyle yasaktır.', 'Yaşamı uzatan ilaçtır, sürdürülür.', 'Kalp yetersizliğini kötüleştirir.', 'Potasyum yükselir.'] } ],
  clues: ['Ejeksiyon fraksiyonu düşük, belirti sürüyor.', 'Dört temel gruptan biri eksiktir.', 'Basınç, potasyum ve böbrek işlevi geçişe uygundur.'],
  pearl: 'Dört sütun: ARNI (ya da ACE baskılayıcı/ARB), beta bloker, mineralokortikoid almaç karşıtı, SGLT2 baskılayıcısı.', trap: 'Hasta idare ediyor diye tedaviyi eksik bırakmak.', change: 'En az üç ay tam tedaviye karşın ejeksiyon fraksiyonu ≤%35 kalırsa takılabilir defibrilatör konuşulur; sol dal bloğu ve QRS ≥150 ms olsaydı resenkronizasyon da eklenirdi.', refs: ['aha-ky'] },

{ id: 'st-ih-002', title: 'Rituksimab sonrası sarılık', level: 'Zor', who: '55 yaşında kadın hasta', where: 'Hematoloji polikliniği', complaint: 'Halsizlik ve sarılık',
  lead: '55 yaşında lenfomalı kadın hasta, kemoterapisinin beşinci küründen sonra halsizlik ve sarılıkla başvuruyor.',
  story: 'Rituksimab içeren tedavi alıyor. Tedavi öncesinde hepatit testi yapılmamıştır. Parasetamol ve bitkisel ürün kullanmamış, alkol almıyor.',
  vitals: '112/68 | 92 | 16 | 98 | 36,8', exam: ['Skleralar sarı.', 'Bilinç açık, asteriksis yok.', 'Karaciğer hafif duyarlı.'],
  tests: [['Karaciğer ve viroloji', 'immunologySerology', [['ALT', '1.180 U/L', '<35 U/L', 'Yüksek'], ['Total bilirubin', '6,8 mg/dL', '0,2–1,2 mg/dL', 'Yüksek'], ['INR', '1,3', '0,8–1,2', 'Yüksek'], ['HBsAg', 'Pozitif', 'Negatif', 'Anormal'], ['Anti-HBc IgG', 'Pozitif', 'Negatif', 'Anormal'], ['HBV DNA', '8.400.000 IU/mL', 'Saptanmaz', 'Yüksek']], 'Eski hepatit B enfeksiyonu yeniden etkinleşmiş.']],
  steps: [
    { ask: 'Hemen başlanması gereken tedavi hangisidir?', o: ['Entekavir ya da tenofovir', 'Hepatit B aşısı', 'Yüksek doz steroid', 'Ribavirin', 'N-asetilsistein ve izlem'],
      n: ['Virüs çoğalmasını hızla baskılar ve direnç engeli yüksektir. Kemoterapi, karaciğer düzelene dek ertelenir.', 'Korunmak içindir, etkin enfeksiyonu tedavi etmez.', 'Virüs çoğalmasını artırır.', 'Hepatit C ve E için kullanılmıştır.', 'Virüsü durdurmaz.'] },
    { ask: 'Bu durum en doğru nasıl önlenirdi?', o: ['Tedaviden önce tarayıp koruyucu antiviral vermek', 'Her kürden sonra ALT ölçmek', 'Rituksimabı yarı dozda vermek', 'Tedavi sırasında aşılamak', 'Yalnız HBsAg pozitif olan hastayı izlemek'],
      n: ['Rituksimab öncesi HBsAg ve anti-HBc bakılır. Yalnız anti-HBc pozitif olanda da risk yüksektir; koruma tedavi bitiminden sonra en az 12–18 ay sürer.', 'ALT yükseldiğinde virüs zaten çoğalmıştır.', 'B hücresi yine yok olur.', 'B hücresi yokken aşı yanıtı gelişmez.', 'HBsAg negatif, anti-HBc pozitif hastada da etkinleşme olur.'] } ],
  clues: ['B hücresini yok eden tedavi viral denetimi kaldırır.', 'Yüksek HBV DNA nedeni kanıtlar.', 'Taranmamış olması önlenebilir bir hatadır.'],
  pearl: 'Rituksimabdan önce üç test: HBsAg, anti-HBc, anti-HBs.', trap: 'ALT yüksekliğini kemoterapi yan etkisi sayıp beklemek.', change: 'HBV DNA saptanmasa ve ilaç başlangıcıyla uyumlu olsaydı ilaca bağlı karaciğer hasarı öne geçerdi.' },

{ id: 'st-ih-003', title: 'Nefes darlığı ve yüksek kalsiyum', level: 'Orta', who: '37 yaşında kadın hasta', where: 'Göğüs hastalıkları polikliniği', complaint: 'Öksürük ve çok su içme',
  lead: '37 yaşında kadın hasta, dört aydır kuru öksürük, halsizlik ve çok su içmeyle başvuruyor.',
  story: 'Bacaklarında geçen kış ağrılı kırmızı şişlikler olmuş ve geçmiştir. Yaz başından beri yakınmaları artmış. Kemik ağrısı ve kilo kaybı yok.',
  vitals: '124/78 | 82 | 18 | 96 | 36,9', exam: ['Akciğer sesleri doğal.', 'Burun kenarında morumsu kabartı var.', 'Boyunda ağrısız küçük bezler ele geliyor.'],
  tests: [['Kan değerleri', 'lab', [['Kalsiyum', '12,1 mg/dL', '8,6–10,2 mg/dL', 'Yüksek'], ['Parathormon', '6 pg/mL', '15–65 pg/mL', 'Düşük'], ['25-OH D vitamini', '18 ng/mL', '20–50 ng/mL', 'Düşük'], ['1,25-(OH)₂ D vitamini', '98 pg/mL', '20–60 pg/mL', 'Yüksek']], 'Kalsiyum parathormondan bağımsız yükselmiş.'], ['Akciğer görüntüleme ve biyopsi', 'imaging', [['Hiler bezler', 'İki yanlı, bakışımlı büyük', 'Normal', 'Anormal'], ['Bez biyopsisi', 'Kazeifikasyonsuz granülom', 'Normal', 'Anormal'], ['ARB ve mantar boyası', 'Negatif', 'Negatif', 'Normal']], 'Enfeksiyon göstermeyen granülom.']],
  steps: [
    { ask: 'Kalsiyum yüksekliğinin mekanizması hangisidir?', o: ['Makrofajlarda 1α-hidroksilaz etkinliği', 'Tümörün PTHrP salgılaması', 'Kemiğe yaygın metastaz', 'Parathormon fazlalığı', 'Kalsiyum algılayıcı almacın bozukluğu'],
      n: ['Granülomdaki makrofajlar D vitaminini denetimsiz etkinleştirir; bağırsaktan kalsiyum emilimi artar. Güneş ve D vitamini takviyesi kötüleştirir.', 'Bu durumda etkin D vitamini yükselmez.', 'Görüntü ve biyopsi desteklemez.', 'Parathormon baskılanmıştır.', 'Parathormon düşük olmazdı.'] },
    { ask: 'Belirti veren hiperkalsemide en uygun özgül tedavi hangisidir?', o: ['Prednizolon', 'D vitamini takviyesi', 'Hidroklorotiyazid', 'Paratiroidektomi', 'İzoniazid'],
      n: ['Sıvıyla birlikte verilir; granülomda etkin D vitamini yapımını baskılar. D vitamini düşük görünse de takviye edilmez.', 'Kalsiyumu daha da yükseltir.', 'Böbrekte kalsiyum tutar.', 'Sorun paratiroitte değildir.', 'Tüberküloz gösterilmemiştir.'] } ],
  clues: ['İki yanlı bakışımlı hiler bez ve eritema nodozum sarkoidozu düşündürür.', 'Düşük parathormonla yüksek etkin D vitamini granülom işaretidir.', 'Burundaki mor kabartı lupus perniodur.'],
  pearl: 'Sarkoidozda 25-OH düşük, 1,25-(OH)₂ yüksek olabilir; yalnız ilkine bakıp takviye yazma.', trap: 'Steroidden önce tüberkülozu dışlamamak.', change: 'Yalnız iki yanlı hiler bez ve eritema nodozum olsaydı çoğu hasta tedavisiz düzelirdi.' },
];

export const pediatrics = [
{ id: 'st-pe-001', title: 'Derste birkaç saniye dalan çocuk', level: 'Kolay', who: '7 yaşında kız hasta', where: 'Çocuk nörolojisi polikliniği', complaint: 'Dalma nöbetleri',
  lead: '7 yaşında kız çocuk, gün içinde defalarca on saniye kadar donup kaldığı için öğretmeninin uyarısıyla getiriliyor.',
  story: 'Dalınca seslenince yanıt vermiyor, sonra kaldığı yerden sürdürüyor. Düşmüyor, sonrasında uykusu gelmiyor. Gelişimi normal, ders başarısı son dönemde düşmüş.',
  vitals: '98/62 | 88 | 20 | 99 | 36,5', exam: ['Nörolojik muayene doğal.', 'Üç dakika derin soluyunca göz kırpma ile birlikte dalma görülüyor.'],
  tests: [['EEG', 'functional', [['Atak sırasında', '3 Hz yaygın diken-dalga', 'Yok', 'Anormal'], ['Zemin etkinliği', 'Normal', 'Normal', 'Normal']], 'Tipik absans nöbeti.']],
  steps: [
    { ask: 'İlk seçilecek ilaç hangisidir?', o: ['Etosüksimid', 'Karbamazepin', 'Fenitoin', 'Gabapentin', 'Metilfenidat'],
      n: ['Talamusun T tipi kalsiyum kanallarını kapatır. Karşılaştırmalı çalışmada valproat kadar etkili, dikkate zararı daha azdır.', 'Absansı artırabilir.', 'Absansta etkisizdir, artırabilir.', 'Absansta etkisizdir.', 'Dikkat eksikliğinde kullanılır; nöbeti durdurmaz.'] },
    { ask: 'Hangi özellik dikkat eksikliğinden çok absansı düşündürür?', o: ['Konuşurken de gelip seslenmeyle kesilmemesi', 'Sıkıcı ve uzun derslerde belirginleşmesi', 'Omzuna dokununca hemen derse dönmesi', 'Yerinde duramama', 'Ödevlerini unutması'],
      n: ['Absans konuşurken ve yemek yerken de gelir, birden başlar ve birden biter.', 'Dikkat sorununda beklenir.', 'Absansta dokunmak yanıt getirmez.', 'Aşırı hareketliliktir.', 'Özgül değildir.'] } ],
  clues: ['Kısa süre, ani bitiş ve sonrasında uyku olmaması absansı gösterir.', 'Derin soluma atağı başlatır.', 'Günde onlarca kez olabilir ve ders başarısını düşürür.'],
  pearl: 'Poliklinikte üç dakika derin solutmak çoğu kez tanıyı koydurur.', trap: 'Karbamazepin başlamak.', change: 'Yaygın tonik-klonik nöbet de olsaydı etosüksimid tek başına yetmezdi; kız çocuğunda valproatın ileride gebelik riski konuşularak seçim yapılırdı.' },

{ id: 'st-pe-002', title: 'Geceleri hiç kuru kalkmayan çocuk', level: 'Kolay', who: '8 yaşında erkek hasta', where: 'Çocuk polikliniği', complaint: 'Gece altını ıslatma',
  lead: '8 yaşında erkek çocuk, doğduğundan beri haftada beş gece altını ıslattığı için getiriliyor.',
  story: 'Gündüz kaçırması, sıkışması ve idrarda yanması yok. Kabız değil. Babası da on yaşına dek ıslatmış. Kamp gezisine gitmek istiyor ama utanıyor.',
  vitals: '100/64 | 84 | 18 | 99 | 36,5', exam: ['Büyüme eğrisi uygun.', 'Bel bölgesinde çukur ya da kıllanma yok.', 'Bacak refleksleri doğal.'],
  tests: [['İdrar incelemesi', 'urine', [['Glukoz', 'Negatif', 'Negatif', 'Normal'], ['Dansite', '1.022', '1.005–1.030', 'Normal'], ['Lökosit', 'Negatif', 'Negatif', 'Normal']], 'Diyabet ve enfeksiyon bulgusu yok.']],
  steps: [
    { ask: 'Kalıcı iyileşme olasılığı en yüksek tedavi hangisidir?', o: ['Islaklık alarmı', 'Gece cezalandırma', 'Sürekli oksibutinin', 'Antibiyotik koruması', 'Mesaneye sonda'],
      n: ['En az 2–3 ay, istekli aile ve çocukla kullanılır; uyanmayı mesane dolgunluğuna bağlar ve bırakınca yineleme ilaçtan azdır.', 'Zararlıdır, çocuk isteyerek ıslatmaz.', 'Gündüz belirtisi olmayanda ilk seçenek değildir.', 'Enfeksiyon yoktur.', 'Gerekçesi yoktur.'] },
    { ask: 'Üç günlük kamp için kısa süreli çözüm istenirse hangisi uygundur?', o: ['Akşam sıvısını kısıtlayarak desmopressin', 'Bol su ile desmopressin', 'Günlük imipramin', 'Kampa göndermemek', 'Furosemidle gece idrarını boşaltmak'],
      n: ['Gece idrarını azaltır. Su kısıtlanmazsa hiponatremi ve nöbet gelişebilir; kampa gitmeden evde denenir.', 'Su zehirlenmesine yol açar.', 'Aşırı dozda ölümcül ritim bozukluğu yapar, ilk seçenek değildir.', 'Çocuğun özgüvenine zarar verir.', 'Uygun değildir.'] } ],
  clues: ['Hiç kuru dönem olmaması birincil tipi gösterir.', 'Gündüz belirtisi olmaması yapısal nedeni uzaklaştırır.', 'Aile öyküsü güçlüdür.'],
  pearl: 'Yalnız gece, muayene ve idrar normal: görüntüleme gerekmez.', trap: 'Kabızlığı sormamak; düzelince ıslatma da düzelebilir.', change: 'Altı ay kuru kaldıktan sonra başlasa ve çok su içseydi önce kan şekeri bakılırdı.' },
];

export const surgery = [
{ id: 'st-gc-001', title: 'Yemeyince bayılan kadın', level: 'Zor', who: '46 yaşında kadın hasta', where: 'Endokrin cerrahi polikliniği', complaint: 'Açken bayılma',
  lead: '46 yaşında kadın hasta, altı aydır kahvaltıyı geciktirdiğinde terleyip şaşkınlaştığı ve bir kez bayıldığı için başvuruyor.',
  story: 'Şekerli içecekle dakikalar içinde düzeliyor. Son dönemde sık yediği için 9 kg almış. Diyabet ilacı kullanmıyor; eşi de diyabetli değil.',
  vitals: '128/78 | 80 | 14 | 98 | 36,5', exam: ['Nörolojik muayene doğal.', 'Karın doğal.', 'Deride pigment değişikliği yok.'],
  tests: [['Gözetimli açlık testi, 14. saat', 'lab', [['Glukoz', '41 mg/dL', '70–100 mg/dL', 'Düşük'], ['İnsülin', '18 µU/mL', '<3 µU/mL beklenir', 'Yüksek'], ['C-peptid', '2,4 ng/mL', '<0,6 ng/mL beklenir', 'Yüksek'], ['β-hidroksibutirat', '0,4 mmol/L', '>2,7 mmol/L beklenir', 'Düşük'], ['Sülfonilüre taraması', 'Negatif', 'Negatif', 'Normal']], 'Şeker düşükken insülin vücut tarafından salgılanıyor.']],
  steps: [
    { ask: 'Sonuçlar hangi tanıyı gösterir?', o: ['İnsülinoma', 'Gizli insülin enjeksiyonu', 'Böbrek üstü yetmezliği', 'Gizli sülfonilüre kullanımı', 'Glukagonoma'],
      n: ['Yüksek insülin ve C-peptid, düşük keton ve negatif ilaç taraması birlikte beta hücre tümörünü gösterir.', 'C-peptid baskılı olurdu.', 'İnsülin düşük, keton yüksek olurdu.', 'Aynı hormon tablosunu yapar ama tarama negatiftir.', 'Şekeri yükseltir, deri döküntüsü yapar.'] },
    { update: 'Tomografide pankreas gövdesinde yüzeyel, tek, 1,4 cm kitle görülüyor; ana kanaldan 5 mm uzakta. Yayılım yok.', ask: 'En uygun tedavi hangisidir?', o: ['Kitleyi enükleasyonla çıkarmak', 'Whipple ameliyatı', 'Total pankreatektomi', 'Ömür boyu diazoksit kullanmak', 'Sisplatinli kemoterapi'],
      n: ['İnsülinomaların çoğu iyi huylu ve tektir. Küçük, yüzeyel ve kanaldan uzak kitle çıkarılınca hasta iyileşir, pankreas korunur.', 'Baş yerleşimli büyük ya da kötü huylu tümörde yapılır.', 'Gereksiz kalıcı diyabet yapar.', 'Ameliyata hazırlıkta ya da uygun olmayanda kullanılır.', 'İyi huylu tümörde yeri yoktur.'] } ],
  clues: ['Açlıkta belirti, düşük glukoz ve şekerle düzelme Whipple üçlüsüdür.', 'Kilo alımı sık yemenin sonucudur.', 'C-peptid iç ve dış kaynaklı insülini ayırır.'],
  pearl: 'Önce biyokimyayla kanıtla, sonra görüntüle. C-peptid yüksekse insülin vücuttandır.', trap: 'Sülfonilüre taraması yapmadan ameliyat planlamak.', change: 'Yüksek kalsiyum ve hipofiz kitlesi de olsaydı MEN1 düşünülür, çok sayıda tümör aranırdı.' },
];
