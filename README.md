# Simulasi Call Center

![Banner Rayl Call Center](assets/banner.webp)

Simulasi 3D call center (12 agent) berbasis Three.js. Proyek ini adalah static site murni — tidak perlu build step.

## Struktur

```
index.html                  Shell HTML + elemen UI + meta tag (kecil)
css/style.css               Semua CSS
js/vendor/three.r186.min.js Three.js r186 (bundle khusus: core + OrbitControls)
js/app.js                   Logika simulasi
assets/banner.webp          Banner 1200×900 untuk README & og:image
vercel.json                 Header cache untuk aset vendor
```

## Metadata & preview sosial

`index.html` sudah memuat `description`, `theme-color`, Open Graph (`og:title`, `og:description`, `og:image`, dimensi gambar), dan Twitter Card. Banner yang dipakai adalah `assets/banner.webp` (1200×900).

Path `og:image` masih relatif. Untuk hasil maksimal di WhatsApp/X/LinkedIn setelah deploy, ganti nilai `og:image` dan `twitter:image` menjadi URL absolut, misalnya:

```html
<meta property="og:image" content="https://<domain-anda>.vercel.app/assets/banner.webp" />
```

Tambahkan pula `og:url` dengan URL halaman jika ingin canonical share.

## Deploy ke Vercel

Cara tercepat:

```bash
npx vercel
```

Atau lewat dashboard: **Add New → Project → Import Git Repository**, lalu:
- Framework Preset: **Other** (pure static)
- Build Command: kosongkan
- Output Directory: `.` (root)
- Install Command: kosongkan

Karena tidak ada `package.json`, Vercel akan langsung menyajikan `index.html` sebagai statis. `vercel.json` hanya menambahkan cache panjang untuk file di `js/vendor/` (aman karena versi Three.js tertera di nama file — ganti nama file jika versi berubah).

## Perubahan dari file tunggal sebelumnya

Sebelumnya seluruh aplikasi bersatu dalam satu `index.html` ~1,24 MB, dengan library Three.js disisipkan sebagai string base64 (baris ~1,15 MB). Sekarang:

| Item | Sebelum | Sesudah |
|------|---------|---------|
| `index.html` | 1.240.878 B | ~2,3 KB |
| Three.js | 1.153.937 B base64 (≈355 KB gzip) | 765 KB JS mentah (≈196 KB gzip) |
| CSS/JS | inline | file terpisah, bisa di-cache & di-compress Vercel |

Library juga **dibangun ulang** hanya dengan modul yang dipakai aplikasi (`three` core + `OrbitControls`), sehingga addon yang tidak terpakai (GLTFLoader, EffectComposer, Sky, bloom, dll.) tidak ikut terkirim. Total transfer turun **~45% setelah gzip/brotli**, dan aset vendor dapat di-cache permanen oleh browser/CDN.

## Catatan

- Font tetap dimuat dari Google Fonts. Jika ingin benar-benar mandiri (offline), unduh fontnya dan host di `css/fonts/`.
- `js/app.js` sengaja tetap satu file karena seluruh state simulasi berbagi satu closure yang sama; memecahnya menjadi banyak modul ES akan memerlukan refactor state dan berisiko mengubah perilaku. Pemisahan yang dilakukan sudah menyasar bagian terberat (library) dan memungkinkan caching per-file.
