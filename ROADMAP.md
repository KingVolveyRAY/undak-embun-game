# 🗺️ Roadmap Pengembangan Undak Embun (Berbasis Referensi Stardew Valley)

Dokumen ini membagi pengembangan **Undak Embun** menjadi versi-versi bertahap agar setiap fitur dibangun matang, rapi, dan seimbang antara kualitas visual *pixel-art* Nusantara dan kedalaman gameplay ala *Stardew Valley*.

---

## ✅ v2.0 — Dunia Luas, Gua Bertingkat, Pedang, Audio Spasial & PWA (Selesai)
- Pemisahan wilayah **Lahan & Sawah Pemain (`ladang`)** dengan **Kampung Warga (`kampung`)** via transisi *fade out/in*.
- Total **7 wilayah terhubung** (`Rumah Limasan`, `Lahan & Sawah`, `Kampung Warga`, `Hutan Bambu`, `Gua Tambang`, plus jalur **Bus Desa** ke `Pesisir Selatan` dan `Lembah Kabut`) + **Peta Wilayah interaktif** berikon karakter.
- **Gua Tambang multi-lantai** dengan distribusi bijih logam makin variatif di kedalaman, Lift Tambang per 5 lantai, dan monster khusus gua (hanya Slime Sawah di ladang).
- **5 Pedang berdasarkan bahan**, **Upgrade Alat Lv.1–5** berbasis Bijih Ore di Bengkel Kang Asep, **Kotak Penjualan otomatis tiap pagi**, **Kuda Sumbawa**, item penambah **Max Tenaga permanen**, **Audio Spasial menggema di gua**, **Menu Pengaturan Roda Gerigi**, **Event Khusus Musiman**, dan **PWA Installable**.

---

## 🚧 v2.1 — Layar Awal, Kustomisasi Karakter, Load/New Game & Perombakan Tekstur (Rilis Saat Ini)
Mengadaptasi alur pembukaan klasik *Stardew Valley* ke nuansa pedesaan Nusantara:
- **Layar Loading Khusus (`Loading Screen`):** Animasi persiapan sawah & pemuatan aset sebelum masuk menu utama — tidak langsung menampilkan peta mentah di belakang menu.
- **Halaman Judul Ilustrasi (`Title Screen`):** Pemandangan pagi Nusantara (gunung berkabut, sawah berundak, awan bergerak, burung melintas) dengan menu **Permainan Baru (New Game)** dan **Muat Permainan (Load Game)**.
- **Kustomisasi Karakter & Setup Ladang Penuh:**
  - Input **Nama Karakter**, **Nama Ladang (Farm Name)**, dan **Hal Favorit (Favorite Thing)** yang muncul sebagai *easter egg* penuh kenangan saat menyantap *Buah Dewata* / *Jamu Keraton* (seperti *Stardrop* di Stardew Valley!).
  - Kustomisasi **Warna Kulit**, **Gaya & Warna Rambut**, **Penutup Kepala Nusantara** (Caping Bambu, Iket Sunda, Peci, Kerudung, atau Tanpa Topi), **Warna Baju**, dan **Warna Celana** dengan pratinjau 4 arah — tampil konsisten di dunia game, saat berkuda, dan di Peta Wilayah!
- **Slot Muat Permainan (Load Game):** Mendukung beberapa slot simpanan lokal sekaligus masuk ke **Neon Postgres Cloud Save** dengan Nama + PIN.
- **Perombakan Tekstur Painterly Pixel-Art:** Mengganti visual balok sederhana pada **Kuda Sumbawa**, **Kandang Kuda**, **Halte Bus & Bus Nusantara**, **Kotak Penjualan**, **Mulut Gua Tambang**, dan **Kios Pedagang Pesisir** dengan sprite *painterly pixel-art* berdetail tinggi yang serasi dengan `rumah_limasan.png` dan `warung.png`.

---

## 📋 v2.2 — Sistem 5 Skill RPG, Peleburan Logam & Tipe Ladang (Tahap Berikutnya)
- **5 Skill RPG (Level 1–10):** *Bertani, Menambang, Memancing, Meramu Hutan,* dan *Bertarung* — kenaikan level mengurangi konsumsi tenaga alat dan membuka pilihan **Profesi** khusus di Level 5 & Level 10.
- **Tungku Peleburan (Smelter / Furnace):** Mengolah Bijih Tembaga/Besi/Emas/Pamor + Batu Bara menjadi **Batangan Logam** untuk tempaan tingkat lanjut & kerajinan alat otomatis (seperti Penyiram Otomatis / *Sprinkler* Bambu).
- **Pilihan Tipe Ladang saat New Game:** *Sawah Terasering (Standar)*, *Ladang Sungai (Memancing)*, *Ladang Rimba (Kayu & Jamur)*, dan *Ladang Bukit (Tambang)*.

---

## 📋 v2.3 — Balai Gotong Royong (Bundles), Mesin Pengolah & Hewan Peliharaan
- **Bundel Balai Gotong Royong (terinspirasi Community Center):** Kumpulkan hasil panen 4 musim, ikan tawar/laut, hasil tambang, dan masakan Nusantara untuk membuka peningkatan desa permanen:
  - **Rumah Kaca (Greenhouse)** agar tanaman tumbuh di semua musim.
  - **Jalur Kereta Tambang** untuk transportasi cepat antar wilayah.
  - **Hutan Keramat** untuk kayu keras (*Hardwood*) & buah langka harian.
- **Mesin Artisan Nusantara:** Pengolah Kopi Sangrai, Pembuat Telur Asin, Penggilingan Tepung Beras, dan Sambal Kemasan.
- **Hewan Peliharaan Halaman:** Adopsi Kucing Kampung atau Anjing Desa yang bisa diberi nama & dielus tiap hari.

---

## 📋 v2.4 — Jadwal NPC Dinamis, Upgrade Rumah Limasan & Museum Desa
- **Jadwal Harian NPC & Heart Events:** Warga desa berpindah tempat sesuai jam & cuaca, lengkap dengan cutscene persahabatan tiap kelipatan 2 hati dan sistem pernikahan desa.
- **Upgrade Rumah Limasan:** Memperluas interior (dapur lengkap, ruang tidur tamu, dan ruang simpan bawah tanah / *Cellar*).
- **Museum & Koleksi Nusantara:** Menyumbangkan permata, artefak gua, serta melengkapi ensiklopedia panen, ikan, dan masakan.
