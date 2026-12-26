# Undak Embun

Game simulasi bertani dan kehidupan pedesaan Nusantara 2D top-down yang adaptif untuk PC, Laptop, Tablet, Android, dan iOS, lengkap dengan penyimpanan awan Neon Postgres dan Papan Panen Desa live.

## Fitur Utama
- **Sawah Berundak (Terasering) & Irigasi Subak:** Cangkul petak, tanam benih Nusantara (Padi Pandan Wangi, Kangkung, Cabai Rawit, Jagung Manis, Singkong, Bawang Merah, Terong Ungu), siram dengan Gembor, dan nikmati pengairan otomatis di tepi saluran irigasi serta saat hujan Labuh.
- **4 Musim Tropis Indonesia (Pranata Mangsa):** *Rendeng* (Musim Tanam Sejuk), *Gadu* (Panen Raya Keemasan), *Pancaroba* (Angin Gunung & Senja), dan *Labuh* (Hujan Tropis Penyubur).
- **Semua Elemen Interaktif:** Rumah Limasan (masuk ke interior untuk tidur di Dipan Kelambu, memasak masakan Nusantara di Tungku Pawon, simpan barang di Peti Kayu Jati, seruput Teh Melati), Warung Bu Sari, Bengkel Kang Asep, Leuit & Keranjang Koperasi (+10% bonus panen), Papan Misi Balai Desa, Pos Ronda & Kentongan Bambu, Saung Sawah, Sumur Timba Batu Kali, Empang Ikan dengan mini-game tarik pancing, pohon kelapa/pisang/mangga/bambu, ayam kampung & bebek sawah, hama sawah (keong mas & wereng), serta 4 NPC warga desa.
- **Adaptif Semua Perangkat:** Keyboard (`WASD`/Panah, `E`/`Spasi`, `1-9`, `I`, `M`) + Mouse di desktop, serta joystick sentuh, tombol aksi kontekstual, dan tap langsung ke petak di HP & tablet.
- **Neon Postgres Cloud Save:** Langsung main tanpa registrasi rumit, klaim Nama Petani + PIN 4 angka untuk lanjut lintas perangkat, dan pantau Papan Panen Desa live.

## Menjalankan Secara Lokal

```bash
npm install
npm run test
npm run dev
```

Siapkan `.env.local` berisi `DATABASE_URL` (pooled Neon Postgres) dan `SESSION_SECRET`. Skema tabel tersedia di `db/schema.sql`.
