# MAFIA JILID IV — Camp & Makrab FIKOM Almuslim

Landing page *countdown* perpanjangan pendaftaran **MAFIA JILID IV (Meuturi Aneuk FIKOM Almuslim)** — Camp & Makrab khusus mahasiswa baru FIKOM Universitas Almuslim Angkatan 2026.

## Fitur Utama

- **Countdown Real-Time (`23.59 WIB`, 16 Desember 2026)** dengan *remaining-time fuse bar* dan status penutupan otomatis.
- **Maskot 3D Cyber-Fox (Three.js)** dengan animasi kedipan mata robotik, pelacakan kepala 3D, kedutan telinga, sirkuit menyala, dan partikel bara api.
- **Viewer Baju Peserta 3D Interaktif** (*Long Sleeve* depan & belakang dapat diputar 360°, di-*zoom*, dan dilihat versi 2D-nya).
- **Latar Roll Film 35mm** berisi 48 foto dokumentasi FIKOM terkompresi (`.webp`) + mode **Intip Foto** & *lightbox* galeri.
- **Informasi & Pembayaran Praktis:** Jadwal, lokasi, fasilitas HTM Rp200.000, tombol salin rekening BSI sekali klik, kontak WhatsApp panitia, serta tautan langsung ke Google Form pendaftaran.
- **SEO & Social Share Ready:** Open Graph (`1200×630`, < 150 KB ramah WhatsApp/Instagram), Twitter Card, `robots.txt`, `sitemap.xml`, dan JSON-LD `Event` schema.

## Struktur Proyek

```text
├── index.html
├── styles.css
├── script.js
├── fox3d.js
├── shirt3d.js
├── vercel.json
├── robots.txt
├── sitemap.xml
├── .github/workflows/ci.yml
└── assets/
    ├── og-banner.jpg
    ├── favicon.png
    ├── logo-bar.png
    ├── poster-mafia-iv.webp
    ├── fox-albedo.webp / fox-depth.png / fox-masks.png
    ├── shirt-atlas.webp / shirt-roughness.png / shirt-design-sheet.webp / shirt-mesh.json
    ├── vendor/three.module.min.js
    └── photos/photo-01.webp ... photo-48.webp
```

## Menjalankan Secara Lokal

```powershell
python -m http.server 8123
```

Buka `http://localhost:8123` di browser.

## Deploy & CI/CD ke Vercel

1. Push repositori ini ke GitHub (`main` branch).
2. Buka [Vercel](https://vercel.com/new) → **Import Git Repository** → pilih repo `mafia-jilid-iv`.
3. Biarkan **Framework Preset: Other** dan **Build Command: (kosong)**, lalu klik **Deploy**.
4. Setiap `git push` ke `main` akan otomatis memicu validasi GitHub Actions (`.github/workflows/ci.yml`) dan *deploy* produksi di Vercel.
5. Jika domain Vercel berbeda dari `https://mafia-jilid-iv.vercel.app`, perbarui URL di `index.html` (`og:url`, `og:image`, `twitter:image`, `canonical`, dan JSON-LD), `robots.txt`, serta `sitemap.xml`.
