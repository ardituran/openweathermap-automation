# Cara kerja automation ini

Panduan buat baca repo ini, jalanin test-nya, dan jelasin ke orang lain tanpa kayak baca manual.

## Ini sebenernya ngapain

Repo ini ngejalanin pengecekan otomatis ke halaman OpenWeatherMap API dan dua endpoint-nya, current weather dan forecast. Cuma itu. Bukan seluruh produk, cuma satu halaman dan dua endpoint, dan itu memang disengaja.

Yang bikin beda: hasilnya bisa diulang. Input sama, hasil sama, entah di laptop saya, laptop kamu, atau di runner CI. Jadi begitu satu run merah, artinya jelas juga: kodenya yang rusak, atau dunia luar yang berubah.

## Dibikin pakai apa

JavaScript biasa di atas Node. Gak ada TypeScript, gak ada Babel, gak ada bundler, gak ada wrapper test framework di atas Playwright. Alasannya biar tooling-nya cukup kecil sampai orang yang baca repo ini bisa ngikutin tiap barisnya.

| Bagian | Pakai apa | Kenapa |
| --- | --- | --- |
| Bahasa | JavaScript, CommonJS (`require`) | Gak ada build step, jadi yang kamu baca itu yang jalan. Butuh Node 20 atau lebih baru. |
| Test runner | Playwright Test 1.66 | Sekali pasang dapat browser, HTTP request client, project, retry, dan HTML report. |
| Validasi schema | ajv 8.20 | Buat mastiin body response sesuai schema JSON, dan itu inti dari lapisan contract. |
| Server lokal | Modul `http` bawaan Node | Server fixture dan API stub cuma sekitar 40 dan 190 baris. Nambah Express buat itu malah nambah bagian yang harus diurus. |
| Halaman fixture | HTML dan CSS biasa | Satu file, tanpa framework, tanpa build. Tugasnya cuma niru bentuk halaman asli. |
| Pemindai credential | Bash (`tools/check-no-secrets.sh`) | Jalan sebelum commit dan di CI. Pola grep biasa, gak perlu pasang tool tambahan. |
| CI | GitHub Actions di `ubuntu-24.04`, Node 20 dan 22 | Ngejalanin suite offline tiap push dan PR, job nightly buat cek live jam 22.00 WIB, plus pengawas yang jadi merah kalau ada malam yang kelewat. |

Gak ada database, gak ada API client library, gak ada layanan reporting. Total dependency cuma tiga paket, dan itu disengaja: tiap dependency itu satu hal lagi yang harus kamu jelasin nanti.

## Kenapa dibikin gini

Automation yang nempel ke situs live itu repot dirawat. Halaman dirombak, kena rate limit, API key kedaluwarsa. Tiap kali test merah, pertanyaannya selalu sama dan selalu mahal: saya yang rusakin, atau situsnya yang berubah?

Dari situ semuanya dipisah. Sebagian besar cek jalan ke file lokal yang gak mungkin berubah sendiri. Sisanya, beberapa smoke test yang nembak situs dan API asli, jalan sesuai jadwal. Tugasnya cuma satu: ngasih tahu kalau salinan lokal saya udah gak sesuai kenyataan.

## Tiga lapisannya

```
                 ┌──────────────────────────────┐
                 │  npm test  (offline, 34)     │
                 │  hijau tanpa internet        │
                 └──────────────┬───────────────┘
           ┌────────────────────┴────────────────────┐
           │                                         │
┌──────────▼───────────┐              ┌──────────────▼─────────────┐
│ UI, 8 cek            │              │ API contract, 16 cek       │
│ halaman palsu :8080  │              │ API palsu :8081            │
│ tests/ui/fixture     │              │ tools/serve-api-stub.js    │
└──────────────────────┘              └────────────────────────────┘

                 ┌──────────────────────────────┐
                 │  npm run test:live (9)       │
                 │  situs asli, butuh internet  │
                 │  6 di antaranya butuh key    │
                 └──────────────────────────────┘
```

### Lapisan 1: cek UI, tapi ke halaman lokal

`tests/ui/fixture/index.html` itu halaman yang saya tulis sendiri, isinya lima kartu produk. Gunanya biar cek UI punya sasaran yang stabil. `tools/serve-fixture.js` nyalain halaman itu di port 8080, tanpa dependency apa pun.

Yang dicek itu aturannya, plus satu yang nyentuh tampilan: ada heading utama yang kelihatan, nama produknya persis sesuai harapan, tiap kartu punya link dokumentasi di path yang benar, tiap kartu punya link subscribe, nama produk karangan gak nemu apa-apa, dan layoutnya gak geser ke samping. Yang nyentuh tampilan itu satu screenshot baseline di `tests/ui/visual.spec.js`, disimpan per project. Kalau ada diff di situ, artinya markup atau CSS-nya berubah, entah disengaja atau gak, dan dua-duanya harus jadi keputusan sadar.

Semuanya dijalanin dua kali, sekali ukuran desktop, sekali ukuran HP. Alasannya simpel: layout rusak dengan cara berbeda di tiap lebar layar.

Kenapa gak langsung ke halaman aslinya? Karena itu yang saya coba pertama kali. Halaman aslinya dirombak, suite lama langsung mati dengan `Expected: >= 5, Received: 0`, gara-gara semua selector-nya nunjuk markup yang udah gak ada. Sekarang data produknya kumpul di satu tempat, `helpers/testData.js`. Jadi kalau halaman asli ganti nama, saya benerin satu test, bukan dua belas.

### Lapisan 2: API contract, ke stub lokal

`tools/serve-api-stub.js` itu tiruan kecil dua endpoint, jalan di port 8081. Dia kenal London dan Jakarta, sisanya dibalas 404. Dia juga bisa bikin kegagalan yang susah dipancing di laptop: 429 plus `Retry-After` kalau akun kena rate limit, 400 kalau koordinat di luar batas, 401 kalau key hilang atau salah.

Yang dicek di sini contract-nya: key yang bener balas 200 dengan body sesuai schema JSON (`helpers/apiSchema.js`, divalidasi pakai ajv), error balik bawa `cod` dan `message`, kota yang gak ada balas 404 bukan 200 kosong, dan request metric balas suhu yang masuk akal dalam Celsius.

Endpoint kedua, `forecast`, jawab bentuk yang beda: daftar slot 3 jam-an plus blok kota. Itu justru alasan endpoint ini ditambahin. Suite yang cuma pernah ngecek satu objek bisa lulus karena kebetulan. Kasus forecast ngecek daftarnya gak kosong, jarak antar slot 3 jam, `cnt=2` motong daftar jadi dua, dan tiap slot tetap masuk rentang Celsius kalau unitnya diminta metric.

Kasus negatifnya (401, 404, 429, 400) gak ditulis di file spec. Semuanya kumpul di satu tabel, `tests/api/data/errorCases.json`, dan satu spec kecil ngeloop tabel itu. Tiap baris nyebut nama kasus, endpoint, query, dan harapannya. Nambah satu kasus negatif berarti nambah satu baris, bukan nambah satu blok kode, dan seluruh daftarnya kebaca dalam satu layar.

Ini lapisan favorit saya, jujur. Bug integrasi paling sering sembunyi di contract, dan server bisa balas 200 padahal isinya kacau.

### Lapisan 3: smoke test ke yang asli

Sembilan test bertanda `@live` nembak situs dan API asli. Tiga smoke UI (halaman kebuka, heading kelihatan, produk dan tombol subscribe masih ada) dan enam smoke API (key bener balas 200 dengan body sesuai schema, key salah balas 401, kota gak ada balas 404, request normal selesai di bawah budget dua detik, forecast balas daftar sesuai schema, forecast `cnt=3` balas tiga slot).

Yang diuji sengaja tipis. Tugasnya cuma jawab satu hal: salinan lokal saya masih sesuai kenyataan? Kalau fixture-nya mulai melenceng dari halaman asli, ini yang merah duluan. Itu tandanya waktunya update fixture.

Kalau `OPENWEATHER_API_KEY` gak ada di environment, enam test API itu di-skip dengan alasan yang dicetak, bukan gagal. Jadi orang yang baru clone repo dan belum punya key tetap dapat hasil hijau, dan tahu persis bagian mana yang gak kecover.

## Cara jalaninnya

Butuh Node 20 atau lebih baru, karena Playwright 1.66 minta itu. Habis itu:

```bash
git clone https://github.com/ardituran/openweathermap-automation.git
cd openweathermap-automation
npm ci
npx playwright install chromium
```

Terus:

| Perintah | Yang dijalankan | Butuh internet? | Butuh key? |
| --- | --- | --- | --- |
| `npm test` | UI desktop, UI mobile, API contract dua endpoint, accessibility, visual. 34 cek, 32 di antaranya jalan di laptop karena cek visual cuma jalan di CI. | Gak | Gak |
| `npm run test:live` | Sembilan smoke test `@live`. | Iya | Untuk 6 di antaranya |
| `npm run check:patterns` | Gagal kalau ada pola terlarang muncul lagi. | Gak | Gak |
| `npm run check:mutation` | Sengaja ngerusak, lalu harus merah. | Gak | Gak |
| `npm run test:stability` | Suite offline, tiga kali berturut-turut. | Gak | Gak |
| `npm run test:headed` | Cek UI, browsernya kelihatan. | Gak | Gak |
| `npm run test:ui` | Mode interaktif Playwright. | Gak | Gak |
| `npm run test:report` | Buka HTML report terakhir. | Gak | Gak |

`npm test` nyalain dua server lokal sendiri, jadi gak perlu buka terminal kedua. Cukup pastikan port 8080 dan 8081 lagi kosong.

Kalau mau jalanin yang live pakai key:

```bash
export OPENWEATHER_API_KEY=your_key_here
npm run test:live
```

Key-nya jangan masuk file. Di `.env.example` cuma ada nama variabelnya, dan `tools/check-no-secrets.sh` bakal bikin build gagal kalau ada yang mirip credential nyelip ke commit.

## Cara baca hasilnya

Kalau hijau, dia bilang berapa test yang lulus. Kalau merah, tiap kegagalan dicetak tiga hal: nilai yang diharapkan, nilai yang diterima, dan file plus baris yang bikin klaim itu. Yang ketiga ini paling berguna, karena nunjuk ke satu assertion, bukan ke seluruh suite.

Urutan baca saya kalau ada yang merah:

1. **Project mana yang gagal?** `ui-desktop`, `ui-mobile`, `api-stub`, atau `live`. Nama project nunjukin lapisannya, dan lapisannya nunjukin apakah dunia luar ikut bermain atau gak.
2. **Masalah contract atau masalah data?** Status code meleset biasanya contract. Jumlah salah atau nama gak cocok hampir selalu data, dan benerinnya di `helpers/testData.js` atau di data test itu sendiri.
3. **Ada buktinya?** Kalau gagal, Playwright nyimpen screenshot, video, dan trace. HTML report-nya juga naik jadi artifact CI, disimpan 7 hari untuk `npm test` dan 14 hari untuk nightly.

Dua kegagalan di repo ini layak diinget, dua-duanya nyata:

| Kelihatannya | Kenyataannya |
| --- | --- |
| `Expected: 200, Received: 401` di key yang harusnya bener. Kesan pertama: key mati atau kodenya rusak. | Key-nya baru berumur lima menit. OpenWeatherMap belum ngaktifin. Dua jam kemudian test yang sama lulus, tanpa satu baris kode diubah. |
| `Expected: 404, Received: 200` di kota yang gak ada. Kesan pertama: API-nya salah atau assertion-nya keliru. | Nama kotanya `Atlantis`, dan itu nama tempat beneran yang emang ke-resolve. Data test saya yang salah, bukan kodenya. |

Dua-duanya saya catat di `docs/api-test-plan.md`. Test plan yang isinya cuma rencana itu kalah berguna dibanding yang mau ngaku di mana rencananya keliru.

## Enam pembatas mutu, dan alasan masing-masing ada

Suite yang hijau hari ini bisa busuk pelan-pelan. Ada yang nambah `waitForTimeout`, ada selector yang mulai bergantung urutan markup, ada assertion yang diam-diam berhenti menguji. Semuanya gak pernah muncul sebagai kegagalan. Enam hal di bawah ini penangkalnya, dan semuanya jalan di CI, jadi gak bergantung pada ada yang inget atau nggak.

| Pembatas | Nyegah apa | Jelasin satu kalimat |
| --- | --- | --- |
| Scan pola terlarang (`tools/check-test-patterns.sh`) | `waitForTimeout`, `networkidle`, `xpath=..`, dan `expect(true).toBeTruthy()` balik lagi | "Pola jelek yang udah dibuang tetap dibuang, dan build yang jagain." |
| Mutation check (`tools/check-tests-catch.js`) | Assertion yang udah gak menguji apa-apa | "Build sengaja ngerusak satu nilai dan harus merah. Kalau tetap hijau, test-nya bohong." |
| Output JUnit di CI | Kegagalan cuma kelihatan di dalam log yang gak ada yang buka | "Kegagalan muncul di dekat kodenya, bukan di tumpukan teks." |
| Job stability (3 kali ulang) | Test yang lulus sekali karena kebetulan | "Suite offline dijalanin tiga kali. Kebetulan gak tahan tiga kali." |
| Budget response time di API live | Dependency yang pelan-pelan melambat | "Bukan ngurusin milidetik, tapi nangkep dependency yang jadi tiga kali lebih lambat." |
| Accessibility check pakai axe | Halaman yang jalan tapi gak bisa dipakai semua orang | "Kualitas itu bukan cuma fiturnya jalan, tapi fiturnya bisa dipakai orang." |

Yang paling sering ditanya itu mutation check, jadi ini versi jujurnya. Script-nya ganti satu nama produk di fixture, jalanin test UI yang seharusnya sadar, dan berharap gagal. Habis itu bikin stub balas 200 buat kota yang gak ada, jalanin test contract yang seharusnya sadar, dan berharap gagal lagi. Terus bikin stub forecast balas daftar slot kosong, dan berharap kasus forecast gagal. Semua file dibalikin lagi setelahnya. Tiga mutasi bukan mutation score yang rigorous. Cukup buat membuktikan assertion-nya masih gigit di lapisan UI dan di dua endpoint API, dan biayanya di bawah dua menit di mesin kecil.

Accessibility check-nya jalan di fixture, bukan di halaman asli, dan itu disengaja. Aturan yang gagal di halaman orang lain gak bisa dibenerin di repo ini, jadi ujungnya cuma jadi noise yang orang pelajari buat dilewatin. Di fixture, aturannya milik kita dan kita yang jaga hijau, dan itu yang bikin cek ini ada gunanya.

Budget response time di suite live itu 2000 ms, sengaja longgar. Angka ketat di API publik yang dipakai bareng-bareng bakal bikin test flaky, dan test flaky itu ditinggalin orang dalam seminggu. Budget-nya buat nangkep dependency yang jadi lambat banget, bukan buat ngukur kecepatan normal.

Baseline visual dirender di runner CI `ubuntu-24.04`, jadi kasusnya cuma jalan di CI dan di-skip di laptop mana pun dengan alasan yang jelas. Render font beda antar sistem operasi, bahkan antar image Linux, jadi baseline dari satu mesin bakal gagal di mesin lain karena selisih beberapa piksel. Langkah refresh-nya ada di maintenance guide di repo qa-workspace-guide.

## Cara jelasin ke orang lain

**Tiga puluh detik, tanpa istilah teknis.**

> Saya bikin test suite otomatis buat halaman OpenWeatherMap API dan dua endpoint-nya, weather dan forecast. Sebagian besar cek jalan ke salinan lokal halaman dan API-nya, jadi gak pernah merah gara-gara internet. Sisanya beberapa smoke test ke yang asli tiap malam, tugasnya cuma ngasih tahu kalau salinan lokal saya udah gak sesuai kenyataan. Suite-nya juga jalan tiap push, jadi gak ada yang perlu inget-inget jalanin.

**Dua menit, buat interviewer atau rekan tim.**

> Bagian menariknya bukan assertion-nya, tapi pemisahannya. Kalau semuanya nembak situs live, satu build merah bisa berarti tiga hal sekaligus: kodenya rusak, situsnya berubah, atau jaringannya ngadat. Gak bisa dibedain tanpa bongkar manual.
>
> Jadi data produknya saya taruh di satu file, plus fixture yang niru bentuk halaman aslinya, plus stub yang pura-pura jadi API-nya. Itu semua jalan offline dan hasilnya deterministik, jadi kalau merah di situ, salahnya pasti saya. Lalu sembilan smoke test nembak situs dan API asli sesuai jadwal, dengan assertion yang sengaja tipis. Fungsinya buat nangkep kalau ada yang berubah, bukan suite lengkap.
>
> Lapisan API itu tempat pemikiran QA-nya. Dua endpoint, weather dan forecast, bentuknya beda: satu objek dan satu daftar. Saya uji contract, bukan happy path: 200 dengan body sesuai schema, 401 buat key yang hilang, 404 buat kota yang gak ada bukan 200 kosong, 429 dengan `Retry-After`, 400 buat koordinat di luar batas. Kasus negatifnya kumpul di satu tabel JSON, jadi nambah satu kasus cukup satu baris. Itu kasus yang bikin produksi rusak, dan test happy path gak pernah nemu itu.

**Pertanyaan yang pasti muncul, plus jawaban singkatnya.**

*Kenapa gak tes situs aslinya aja?* Karena tiap run merah jadi ambigu. Nilai automation itu sinyal yang jelas, dan sinyal jelas butuh sasaran yang kita kendalikan sendiri.

*Kenapa pakai stub, bukan library mocking?* Stub lewat HTTP ngelewatin jalur request yang sebenarnya: query param, header, status code, parsing JSON. Mock fungsi loncat dari semua itu.

*Dari mana tahu test-nya beneran nangkep bug?* Karena udah nangkep dua, dan satu saya rusak sendiri buat ngetes. Nama heading di fixture saya ubah, tiga cek langsung merah, lalu saya balikin. Test yang belum pernah kelihatan gagal itu cuma dugaan.

*Apa yang gak kecover?* Alur autentikasi, endpoint lain, pagination, beban, dan apa pun yang di balik paket berbayar. Semua ada di `docs/api-test-plan.md` beserta alasannya.

*Kalau API key kedaluwarsa?* Nightly merah. Itu fiturnya, bukan masalahnya. Key itu dependency, dan suite yang nyembunyiin dependency mati itu bohong.

## Istilah yang bikin orang bingung

| Istilah | Artinya di sini |
| --- | --- |
| Fixture | Salinan lokal halaman, biar cek punya sasaran yang gak berubah sendiri. |
| Stub | Server palsu lokal yang jawab kayak API asli, termasuk kasus error-nya. |
| Contract | Bentuk response yang dijanjikan: status code, field, tipe, rentang nilai. |
| Smoke test | Cek tipis yang jawab "masih ada atau gak", bukan "sempurna atau gak". |
| Project | Sasaran bernama di satu config Playwright, misalnya `ui-mobile` atau `api-stub`. |
| Artifact | File yang disimpan run CI buat dibaca nanti, di sini HTML report dan hasil JUnit. |
| Mutation check | Sengaja ngerusak satu nilai buat membuktikan suite masih bisa gagal. |
| Visual baseline | Screenshot yang disimpan buat dibandingin, jadi perubahan markup atau CSS kelihatan sebagai diff. |
| Data-driven | Kasus ditulis sebagai baris di file data, dijalanin satu loop test, bukan satu blok per kasus. |
| Flaky | Kadang lulus kadang gagal di kode yang sama. |

## Batasnya sampai mana

- Satu halaman, dua endpoint. Ini contoh cara bangun suite, bukan suite lengkap satu produk.
- Gak ada alur autentikasi, gak ada strategi pulih dari rate limit, gak ada load testing.
- Nightly hijau cuma membuktikan key-nya hidup, bukan membuktikan semua test API jalan. Baca jumlah yang di-skip, jangan cuma warnanya.
- Workflow terjadwal gak bisa sadar kalau dirinya gak jalan, jadi `nightly-watch.yml` ngukur umur run nightly terakhir dan gagal kalau lewat 26 jam. Yang gak bisa dia lakuin: melaporkan scheduler yang mati. Kalau GitHub bener-bener gak jalanin cron, pengawasnya juga ikut antre.
- Nightly terjadwal pertama telat 5 jam 41 menit. Itu sebabnya slot-nya jam 22.00 WIB, bukan 01.00 WIB.
- Satu worker secara bawaan, biar tetap kebaca di mesin satu core. Naikin pakai `PW_WORKERS` di runner yang lebih besar.
- Accessibility check cuma nyakup fixture, bukan halaman asli. Gak ada yang ngukur aksesibilitas halaman asli di sini.
- Baseline visual dirender di image CI, jadi kasus visual cuma jalan di CI. Di laptop kasusnya di-skip dengan alasan, karena render font beda antar mesin dan baseline dari CI bakal gagal di laptop tanpa sebab yang berguna. Refresh-nya lewat tombol Run workflow di `update-baselines.yml`, lalu PNG hasil unduhan di-commit.
- Satu run stability sempat melaporkan satu test UI flaky pas pembatas ini lagi dipasang. Sebelas pengulangan setelahnya gak memunculkan lagi, dan penyebabnya gak pernah ketemu. Job stability ada justru karena run kayak gitu. Kejadian kedua tanggal 2026-12-28 muncul pas load rata-rata host 98 di satu CPU, dan run yang sama juga kena timeout teardown, jadi kemungkinan besar penyebabnya mesinnya lambat, bukan race di logika. Tetap belum terbukti.
