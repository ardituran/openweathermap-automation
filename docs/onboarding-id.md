# Onboarding: dari clone sampai hijau

Panduan ini buat siapa pun yang baru pertama buka repo ini. Entah kamu QA junior yang belum pernah jalanin Playwright, QA mid yang mau nambah kasus, atau QA senior yang mau nilai cakupannya masuk akal atau nggak. Kamu gak perlu baca kodenya dulu. Jalanin dulu, baru baca.

Kalau waktumu cuma lima menit, jalanin empat perintah di bagian bawah. Kalau baris terakhirnya `32 passed, 2 skipped`, setup kamu beres.

## Yang perlu disiapin

| Kebutuhan | Versi | Catatan |
| --- | --- | --- |
| Node.js | 20 atau lebih baru | Cek pakai `node -v`. Playwright 1.66 butuh 20. CI pakai 20 dan 22. |
| npm | Ikut Node | Dipakai buat `npm ci` dan semua script. |
| git | Versi terbaru | Buat clone. |
| Chromium | Dipasang Playwright | Sekali unduh, sekitar 170 MB. |
| Ruang disk | Sekitar 500 MB | Sebagian besar buat Chromium dan cache browser. |
| CPU | Satu core cukup | Suite jalan satu worker secara bawaan. |

Kamu gak butuh API key buat jalanin suite offline, dan gak butuh juga buat lihat smoke test situs asli hijau. Key cuma berpengaruh ke enam kasus API live.

## Setup dari nol sampai hijau

Salin empat perintah ini berurutan. Hasil yang diharapkan ada di bawah tiap perintah, biar kamu tahu ada yang salah atau nggak sebelum lanjut.

```bash
git clone https://github.com/ardituran/openweathermap-automation.git
cd openweathermap-automation
node -v
```

Harusnya keluar `v18.x` atau lebih baru. Di mesin ini keluar `v24.22.3`.

```bash
npm ci
```

Masang tiga dev dependency. Baris terakhirnya kira-kira `added 3 packages, and audited 4 packages in 3s` dan `found 0 vulnerabilities`. Pakai `npm ci`, bukan `npm install`, biar versinya persis seperti di `package-lock.json`.

```bash
npx playwright install chromium
```

Ngunduh Chromium plus headless shell-nya. Bakal ada progress bar, terus selesai. Di Playwright 1.66 yang keunduh Chromium 161 dan Chrome Headless Shell 161. Kalau di mesinmu udah pernah ada project Playwright lain, langkah ini bisa selesai dalam sedetik.

```bash
npm test
```

Baris terakhir `32 passed, 2 skipped`. Di CI perintah yang sama ngelaporin `34 passed`, karena dua cek visual cuma jalan di situ. Run ini nyalain dua server lokal sendiri di port 8080 dan 8081, jadi dua port itu harus kosong. Di mesin satu core siapin waktu beberapa menit, di laptop yang lebih besar lebih cepat.

Kalau angkanya beda, cocokin sama tabel ini.

| Project | Yang dijalankan | Jumlah test |
| --- | --- | --- |
| `ui-desktop` | Cek fixture, baseline visual, accessibility | 8 |
| `ui-mobile` | Delapan yang sama, profil Pixel 5 | 8 |
| `api-stub` | Current weather, forecast, dan tabel error | 18 |
| `live` (cuma lewat `npm run test:live`) | Smoke test ke situs dan API asli | 9 |

Kalau empat perintah itu udah lewat, buka report-nya pakai `npm run test:report`. HTML report terakhir disajikan di `http://localhost:9323`.

## Enam error yang kemungkinan besar kamu temui

Tiap poin di bawah ada pesan mentahnya, penyebabnya, dan cara benerinnya.

### 1. Port udah kepakai

```
Error: http://127.0.0.1:8080/api is already used, make sure that nothing is running on the port/url or set reuseExistingServer:true in config.webServer.
```

Ada proses lain yang megang port 8080 atau 8081, biasanya server fixture yang kamu nyalain sendiri di terminal lain terus lupa dimatiin. Cari dan matiin prosesnya:

```bash
ps -eo pid,etime,args | grep serve-
kill <pid proses itu>
```

Jangan matiin proses lain. Kalau gak ketemu, cek `lsof -i :8080` di macOS atau Linux.

### 2. Browser belum kepasang

```
Executable doesn't exist at /home/kamu/.cache/ms-playwright/chromium_headless_shell-1200/chrome-headless-shell-linux64/chrome-headless-shell
```

Playwright dan binary browser itu dua unduhan terpisah. `npm ci` cuma ngurus yang pertama. Jalanin `npx playwright install chromium`. Kalau pesannya nyebut `webkit-2227`, berarti ada test lama yang minta WebKit; suite ini cuma pakai Chromium, jadi cek kamu udah di `main` terbaru atau belum.

### 3. Modul Playwright gak ketemu

```
Error: Cannot find module '@playwright/test'
```

Kamu mungkin lagi di luar folder repo, atau belum pernah jalanin `npm ci` di dalamnya. Cek pakai `pwd` dan `ls node_modules | head`.

### 4. `npm ci` nolak jalan di Node lama

Node yang lama bakal ngeluarin `EBADENGINE` atau minta kamu upgrade. Package-nya nyantumin `engines.node >= 20`. Pasang Node 20 atau lebih baru, dan kalau kamu ganti versi pakai version manager, jalanin `npm ci` lagi setelahnya.

### 5. Panggilan API live balas 401 padahal key-nya bener

```
Expected: 200
Received: 401
```

Dua penyebab umum. Key OpenWeatherMap yang baru dibuat bisa butuh beberapa menit sampai beberapa jam sebelum aktif, jadi tunggu lalu coba lagi. Key yang kepasang dengan spasi di belakang juga bakal balas 401. Cek panjangnya tanpa nyetak nilainya:

```bash
node -e "const k = process.env.OPENWEATHER_API_KEY || ''; console.log('length', k.length, 'after trim', k.trim().length)"
```

Kalau dua angkanya beda, ada spasi nyempil di situ. Jangan pernah echo atau tempel key-nya di mana pun.

### 6. Scanner credential ngeblokir commit kamu

```
[TEMUAN] assigned-secret docs/how-it-works-id.md:110 (nilai tidak dicetak)
```

Kamu nulis placeholder yang bentuknya kayak credential beneran, misalnya `API_KEY=key_kamu_di_sini`. Scanner-nya nyari nama kayak `API_KEY`, `TOKEN`, atau `SECRET` yang diikuti nilai panjang. Pakai placeholder pendek aja, misalnya `your_key_here`. Scanner-nya sengaja nyetak nama file dan barisnya, dan gak pernah nyetak nilainya.

## Cara baca hasilnya

`npm test` nyetak satu baris per test, dan baris terakhirnya ringkasan.

- `passed` artinya assertion-nya jalan dan cocok.
- `skipped` artinya test-nya gak jalan. Itu bukan lulus. Kasus API live di-skip kalau `OPENWEATHER_API_KEY` gak ada, dan kasus visual di-skip di laptop karena baseline-nya dirender di image CI, dan dua kasus itu jalan di CI. Alasannya dicetak di sebelah barisnya.
- `failed` artinya assertion-nya jalan dan gak cocok. Tepat di atas kegagalan ada Expected, Received, plus file dan baris yang bikin klaim itu. Baca barisnya, bukan seluruh log.

Buktinya ada di mana:

| Apa | Di mana | Kapan ada |
| --- | --- | --- |
| HTML report | `playwright-report/index.html`, buka pakai `npm run test:report` | Setelah tiap run |
| Screenshot, video, trace kegagalan | `test-results/` | Setelah ada yang gagal |
| XML JUnit | `test-results/junit.xml` | Cuma di CI |
| Baseline visual | `tests/ui/visual.spec.js-snapshots/` | Ikut di-commit, satu per project |

Kasus yang di-skip itu lubang di bukti, jadi baca jumlahnya, bukan cuma warnanya. `3 passed, 6 skipped` di `npm run test:live` artinya situsnya kecover, API-nya nggak.

## Jalur per level

Pilih jalur yang sesuai kamu. Tiap tugas ada pengecekan selesai yang bisa kamu verifikasi sendiri.

### Junior: jalanin, terus baca

1. Kerjain bagian setup dari clone baru. Selesai kalau kamu lihat `32 passed, 2 skipped` dan bisa nyebut tiga project yang jalan.
2. Buka report-nya. Cari satu baris dari `tests/api/data/errorCases.json` pakai namanya, misalnya `a rate limited account returns 429 with a Retry-After header`. Selesai kalau kamu bisa bilang kasus itu mengharapkan apa dan file mana yang nulis harapan itu.
3. Bikin merah sengaja. Ganti `"expectStatus": 429` jadi `200` di baris itu, jalanin `npx playwright test tests/api/error-cases.spec.js --project=api-stub`, baca baris Expected dan Received, lalu balikin pakai `git checkout -- tests/api/data/errorCases.json`. Selesai kalau kamu lihat tepat satu test gagal dan bisa jelasin kenapa sembilan lainnya tetap hijau.
4. Jalanin `npm run test:live` tanpa key. Selesai kalau kamu bisa jelasin kenapa barisnya bilang `3 passed, 6 skipped` dan bagian mana yang gak kecover.

### Mid level: nambah kasus, buktiin gigit

1. Tambah satu baris di `tests/api/data/errorCases.json`: key salah di `/data/2.5/forecast` balas 401. Tiru bentuk baris 401 yang udah ada, isi `path` ke endpoint forecast, dan taruh `"appid": "definitely-not-the-key"` di `query` tanpa nyalain `useKey`. Jalanin `npm run test:api`. Selesai kalau kasus baru muncul pakai namanya dan jumlahnya naik dari 18 ke 19.
2. Tambah satu kasus UI di `tests/ui/api-page.spec.js`: tiap link subscribe teksnya persis `Subscribe`. Loop `products` dari `helpers/testData.js` dan cek teks di `apiPage.productSubscribeLink(product.name)`. Jalanin `npm test`. Selesai kalau jumlah yang lulus naik dari 32 ke 34 di laptop, karena kasus yang sama jalan di desktop dan mobile.
3. Rusak baris baru kamu sendiri. Set `expectStatus`-nya jadi `200`, jalanin `npm run test:api`, pastiin yang gagal memang kasus yang baru kamu tambah, lalu balikin. Selesai kalau kamu bisa nyebut pesan kegagalannya.
4. Jalanin `npm run check:mutation` dan baca `tools/check-tests-catch.js`. Selesai kalau kamu bisa jelasin kenapa repo ini nyimpen tiga kerusakan sengaja, bukan percaya aja sama suite yang hijau.

### Senior: tinjau cakupannya, bukan kodenya

Baca `docs/api-test-plan.md` dan `docs/how-it-works.md`, terus tulis review satu halaman yang nyebut tiga celah cakupan. Tiap celah harus ada file atau baris yang buktiin, biaya buat nutupnya, dan risikonya kalau dibiarin. Celah yang udah diketahui dan bisa kamu debat, atau cari sendiri:

- Jalur 429 cuma diuji di stub. Rate limit asli butuh paket berbayar.
- Accessibility cuma jalan di fixture, jadi halaman asli gak pernah diukur.
- Cuma Chromium yang jalan. Firefox dan WebKit sengaja dibuang.
- Koordinat cuma diuji di stub. Di suite live belum ada kasus `lat` dan `lon`.
- Baseline visual cuma cocok di image CI, jadi dua kasus itu di-skip di laptop.
- Budget response time cuma satu angka longgar di satu endpoint.

Selesai kalau kamu punya tiga celah, masing-masing dengan bukti, biaya, risiko, dan rekomendasi tambah sekarang atau terima. Tutup dengan jawaban singkat buat satu pertanyaan: apa yang gak akan kamu tambahin, walaupun kelihatannya keren?

## Lanjut ke mana

- `docs/how-it-works.md` (English) atau `docs/how-it-works-id.md` (Bahasa Indonesia): penjelasan bahasa gampang soal kenapa suite ini dipisah jadi fixture, stub, dan live.
- `docs/api-test-plan.md`: cakupan, daftar kasus, data test, dan alasan di balik apa yang sengaja gak masuk.
- `.github/workflows/ci.yml`, `nightly-live.yml`, `nightly-watch.yml`, `update-baselines.yml`: apa yang jalan tiap push, apa yang jalan jam 22.00 WIB, dan apa yang cuma jalan kalau dimulai manual.
- `tests/api/data/errorCases.json`: tempat paling cepat buat lihat bentuk kasus di repo ini.
