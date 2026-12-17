# SkillUp Academy — Website Pendaftaran Workshop dan Pelatihan

Proyek Ujian Akhir Semester (UAS) Mata Kuliah **Pemrograman Web 1**  
Program Studi Sistem Informasi S-1 — Universitas Pamulang Kampus Serang

---

## Identitas Mahasiswa
* **Nama Mahasiswa:** Arip Rohman
* **NIM:** 241091700007
* **Nomor Absensi:** 02
* **Tema Proyek:** Website Pendaftaran Workshop dan Pelatihan

---

## Deskripsi & Tujuan Pengembangan
**SkillUp Academy** adalah platform web interaktif berbasis klien (*client-side*) yang dirancang untuk memfasilitasi informasi katalog pelatihan teknologi, rincian silabus, jadwal batch, serta pendaftaran peserta workshop secara daring. Website ini memastikan setiap input pendaftar tervalidasi dengan akurat sebelum disimpan dan dikelola secara real-time tanpa memerlukan reload halaman.

---

## Fitur Utama Website
1. **Struktur HTML5 Semantik & Desain Responsif:** Menggunakan elemen `<header>`, `<nav>`, `<main>`, `<section>`, `<article>`, dan `<footer>` dengan tata letak adaptif untuk desktop maupun smartphone.
2. **Katalog Program Workshop Dinamis:** Menampilkan daftar pelatihan lengkap dengan mentor, jadwal, biaya, filter kategori, serta rincian silabus yang dapat dibuka-tutup menggunakan efek animasi jQuery.
3. **Integrasi Data Eksternal via AJAX (`$.ajax()`):** Mengambil daftar program dan info promo terbaru dari file `data/workshops.json` secara asinkron tanpa memuat ulang halaman.
4. **Validasi Formulir Komprehensif:** Validasi real-time pada event `submit` untuk memeriksa kolom wajib kosong, validasi format email menggunakan Regular Expression (Regex), validasi nomor WhatsApp (10–14 digit berawalan `08`/`62`), serta kalkulasi estimasi biaya otomatis.
5. **Pengelolaan Data Peserta (`Array` & `localStorage`):** Menyimpan data peserta secara persisten di browser, dilengkapi fitur pencarian langsung (`keyup`) dan penghapusan data peserta.

---

## Teknologi yang Digunakan
* **HTML5** (Semantic Markup)
* **CSS3** (Custom Properties, CSS Grid, Flexbox, Responsive Media Queries)
* **JavaScript ES6+** (DOM Manipulation, Event Handling, Array, Perulangan `for` & `continue`, `localStorage`)
* **jQuery 3.7.1** (Selector, `.text()`, `.html()`, `.val()`, `.append()`, `.slideToggle()`, `.fadeIn()`, `.on()`)
* **AJAX** (`$.ajax()` untuk konsumsi data `workshops.json`)

---

## Struktur Folder Proyek
```text
uas-web1-workshop/
├── index.html              # Halaman utama aplikasi web
├── README.md               # Dokumentasi proyek
├── css/
│   └── style.css           # Stylesheet utama dan aturan responsif
├── js/
│   └── app.js              # Logika aplikasi, validasi form, DOM, jQuery & AJAX
└── data/
    └── workshops.json      # Sumber data katalog pelatihan dalam format JSON
```

---

## Petunjuk Menjalankan Website
> **Catatan Penting:** Karena website menggunakan fitur **AJAX (`$.ajax()`)** untuk membaca file `data/workshops.json`, jalankan proyek melalui web server lokal (bukan membuka file HTML secara langsung via protokol `file://` agar tidak terblokir kebijakan CORS browser).

1. **Menggunakan VS Code Live Server (Direkomendasikan):**
   * Buka folder `uas-web1-workshop` di Visual Studio Code.
   * Klik kanan pada file `index.html`, lalu pilih **Open with Live Server**.
2. **Menggunakan GitHub Pages:**
   * Akses langsung tautan publikasi di bawah ini.

---

## Tautan Publikasi & Video Tutorial
* **Video Tutorial & Demonstrasi (YouTube / Google Drive):** `[https://youtu.be/yWIlYZEbi9M]`


