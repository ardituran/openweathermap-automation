# OpenWeatherMap Automation

Test automation untuk halaman API OpenWeatherMap, ditulis dengan Playwright dan JavaScript. Repo ini adalah portofolio kerja QA automation: dari menyusun skenario uji, membangun Page Object Model, sampai menjalankan pengujian lintas perangkat.

## Tentang proyek ini

Proyek ini menguji halaman `https://openweathermap.org/api` secara otomatis. Tujuannya memastikan halaman produk API tampil benar, tautan dokumentasi berfungsi, tombol Subscribe bereaksi, dan tampilan tetap rapi di layar mobile.

Pengujian berjalan terhadap situs OpenWeatherMap yang hidup, bukan tiruan lokal. Hasil uji bisa berubah bila situsnya berubah.

## Skenario uji

Lima skenario ada di `tests/api-page.spec.js`:

1. **Page Load & Content Verification** — halaman API termuat, judul dan heading utama tampil, minimal 5 produk API terlihat.
2. **API Product Card Validation** — setiap kartu produk API punya elemen wajib: nama produk, tautan API doc, dan tombol Subscribe.
3. **Navigate to API Documentation** — klik tautan API doc membawa ke halaman dokumentasi yang benar.
4. **Subscribe Button Interaction** — klik tombol Subscribe memicu aksi yang terdeteksi, misalnya halaman baru atau dialog.
5. **Mobile Responsive Design** — tampilan tetap benar pada viewport mobile, tanpa scroll horizontal.

Produk API yang divalidasi terdaftar di `helpers/testData.js`: One Call API 3.0, Current Weather Data, Air Pollution API, Geocoding API, dan 5 Day / 3 Hour Forecast.

## Tech stack

- Playwright Test (`@playwright/test` versi 1.40 ke atas)
- JavaScript (Node.js)
- Pola Page Object Model (POM)
- Browser uji: Desktop Chrome dan Mobile Chrome (profil iPhone SE)

## Struktur proyek

```
openweathermap-automation/
├── tests/
│   └── api-page.spec.js       # 5 skenario uji
├── pages/
│   └── APIPage.js             # Page Object Model halaman API
├── helpers/
│   └── testData.js            # data uji dan nilai yang diharapkan
├── playwright.config.js       # konfigurasi Playwright
├── package.json               # dependensi dan perintah npm
└── README.md
```

Peran tiap bagian:

- `tests/api-page.spec.js` berisi skenario uji. Setiap skenario satu fungsi `test`, lengkap dengan langkah dan assertion.
- `pages/APIPage.js` menyembunyikan detail selector di balik method seperti `findAPIProduct()` dan `clickSubscribeButton()`. Skenario tidak perlu tahu struktur HTML halaman.
- `helpers/testData.js` memisahkan data uji dari kode uji. Mengubah daftar produk atau nilai yang diharapkan cukup di satu file ini.

## Cara menjalankan

Prasyarat: Node.js versi 16 ke atas dan npm.

1. Clone repo ini.
2. Install dependensi:

   ```bash
   npm install
   ```

3. Install browser Playwright:

   ```bash
   npx playwright install
   ```

Perintah yang tersedia di `package.json`:

| Perintah | Fungsi |
| --- | --- |
| `npm test` | jalankan semua uji, headless |
| `npm run test:headed` | jalankan uji dengan browser terlihat |
| `npm run test:debug` | jalankan uji dalam mode debug |
| `npm run test:ui` | buka mode UI Playwright yang interaktif |
| `npm run test:report` | buka laporan HTML hasil uji |

## Konfigurasi

Pengaturan utama di `playwright.config.js`:

- Base URL `https://openweathermap.org`. Semua uji menyasar halaman `/api`.
- Timeout 30 detik per uji, 5 detik per assertion, 10 detik per aksi.
- Uji berjalan paralel. Di CI: retry 2 kali dengan 1 worker. Di lokal: tanpa retry.
- Bukti kegagalan: screenshot saat gagal, video disimpan saat gagal, trace diambil pada percobaan ulang pertama.
- Laporan: HTML plus daftar hasil di terminal.

Untuk menambah browser lain, buka bagian `firefox` yang masih dikomentari di `playwright.config.js`.

## Catatan dan keterbatasan

- Uji berjalan ke situs OpenWeatherMap yang hidup. Bila struktur HTML berubah, selector di `pages/APIPage.js` mungkin perlu disesuaikan.
- Perilaku tombol Subscribe bisa berbeda-beda: redirect, modal, atau minta login.
- Deteksi menu mobile bersifat opsional karena situs mungkin hanya memakai CSS responsif.
