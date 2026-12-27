# Pondok Rubi

**[Mainkan Pondok Rubi di GitHub Pages (solo)](https://blacmagister.github.io/vanila/)**

Jelajahi halaman dan pondok bersama Rubi. Gerakkan Rubi dengan joystick, WASD, atau tombol panah. Tekan E atau ketuk tombol aksi di dekat pintu, lampu, atau tempat tidur. Tidur mengganti siang dan malam.

Ketuk nama lokasi di kiri atas untuk membuka peta dengan posisi kedua pemain. Dari pondok, ikuti jalan ke selatan hingga persimpangan. Belok kiri menuju piknik di Kebun Sakura, belok kanan ke dermaga Telaga Biru, atau terus ke selatan menuju Taman Hati. Batas jelajah lembah kini 68 × 37,1 unit.

## Main berdua di Cloudflare

GitHub Pages menjalankan mode solo. Versi multiplayer memakai Cloudflare Workers dengan Static Assets dan satu Durable Object per ruang. Kedua pemain membuka alamat Worker yang sama. Aset, game, dan WebSocket disajikan dari satu domain HTTPS.

1. Gunakan Node.js 22.19 atau lebih baru pada seri 22. Dari direktori utama repo jalankan `npm ci`.
2. Jalankan `npx wrangler login` untuk masuk ke akun Cloudflare milikmu. Jika sudah ada Worker bernama `pondok-rubi` yang perlu dipertahankan, ubah `name` di `wrangler.jsonc` sebelum deploy.
3. Jalankan `npm run deploy`. Wrangler mengunggah game, Worker, dan migrasi Durable Object berbasis SQLite. Buka URL HTTPS yang dicetak setelah deploy.
4. Tekan **♥ Berdua → Buat ruang → Salin tautan**, lalu kirim tautan lengkap ke pasangan. Saat tautan dibuka, indikator berubah menjadi **♥ 2/2**. Pemain pertama berbaju hijau dan pemain kedua merah muda.

Untuk deploy langsung dari GitHub melalui **Workers & Pages**, impor repo sebagai **Worker**, pilih branch `main`, gunakan direktori utama, perintah build `npm run build`, dan perintah deploy `npx wrangler deploy`. Konfigurasi `wrangler.jsonc` memuat binding `ROOMS` dan rute `/api/*`. Mengunggah folder `dist/` saja hanya menyediakan mode solo.

Siapa pun yang memiliki tautan dapat mengisi kursi kosong. Bagikan secara pribadi. Posisi, pintu, lampu, dan waktu siang atau malam tersinkron selama sesi. Saat semua pemain keluar, ruang kembali ke keadaan awal. Koneksi ulang menempatkan pemain di depan pondok.

Untuk uji lokal, jalankan `npm run dev:cloudflare` lalu buka `http://127.0.0.1:8787/`. Gunakan dua tab atau jalankan `npm run test:duo` di terminal kedua. Tes integrasi memeriksa dua pemain, kapasitas ruang, isolasi ruang, perubahan keadaan rumah, serta pemain yang keluar dan bergabung lagi.

## Menjalankan game

Gunakan Node.js 22.19 atau lebih baru pada seri 22 dan browser dengan WebGL 2. Jalankan `npm ci`, lalu `npm run dev -- --host`. Jika WebGL 2 gagal dimulai, game menampilkan petunjuk dan tombol **Coba lagi**.

- `npm test` menguji pintu, kamera, jendela, model Rubi, tekstur, jalur, dan batas lembah.
- `npm run typecheck` memeriksa TypeScript secara ketat, termasuk tipe pustaka. Versi 5.9.3 dipilih agar deklarasi WebGPU dari `@types/three` tidak bertabrakan dengan tipe DOM bawaan.
- `npm run build` memeriksa tipe lalu membangun `dist/` dengan Vite. Push ke `main` menjalankan tes dan build sebelum GitHub Actions menerbitkan hasilnya ke GitHub Pages.

## Material dan tekstur

Kedua mode grafis memakai 19 profil material PBR. `materials.ts` membuat tekstur prosedural 128 × 128 piksel satu kali per profil. Warna dasar memakai sRGB. Peta normal serta peta gabungan oklusi, kekasaran, dan sifat logam (ORM) memakai data linier. Hanya bagian logam seperti gagang pintu dan tiang lampu yang menggunakan kanal metalness. Pantulan langit memakai tekstur lingkungan kecil jika perangkat mendukungnya.

| Permukaan                                    | Profil                                                               |
| -------------------------------------------- | -------------------------------------------------------------------- |
| Pondok dan furnitur                          | Kayu ek, plester, sabak, bata, kaca, kuningan                        |
| Tempat tidur, karpet, kap lampu, dan pakaian | Linen, wol, selimut berjahit, kain kap lampu                         |
| Halaman dan hutan                            | Tanah, batu jalan, kulit pohon, daun pinus, daun dan rumput, kelopak |
| Rubi                                         | Bulu, kulit tas dan sepatu, lapisan mengilap untuk mata dan hidung   |

Atur skala pola, kekasaran, relief, dan sifat logam di `profiles` dalam `materials.ts`. Pilih profil per objek di `world.ts` dan `landscape.ts`. `surfaces.ts` mengatur UV dan menggabungkan bagian yang memakai material sama pada setiap grup. Jendela belakang tetap menyatu dengan dinding saat pintu berputar.

Model dibuat dengan Blender 4.3. Jalankan `blender -b -P fox.py` dari direktori proyek untuk mengekspor ulang `public/rubi.glb`. Nama material dan sendi pada model dipakai oleh `prepareFox` untuk menerapkan tekstur saat game dimuat dan menjaga animasi kaki serta lengan.

## Mode grafis

- **Sedang** memakai rumput dalam satu InstancedMesh dengan kerapatan sekitar lima rumpun per unit persegi, 320 partikel, bayangan dinamis, hamburan Rayleigh dan Mie, serta awan volumetrik dengan maksimal 14 sampel per sinar. Langit diperbarui setiap 120 ms pada tinggi 224 piksel. Motion blur memakai perpindahan kamera dan tekstur kedalaman saat bergerak.
- **Ringan** memakai sekitar 27% dari kerapatan rumput Sedang dan 80 partikel. Mode ini membatasi rasio piksel ke 1 serta menonaktifkan bayangan dinamis, render langit dinamis, dan motion blur.

Parameter lingkungan ada di `meadow.ts` dan `atmosphere.ts`. Parameter blur ada di `motion.ts`.

## Kinerja di ponsel

- Kamera menyaring rumput, pohon, bunga, dan lokasi yang tidak terlihat. Objek yang masih dapat menimbulkan bayangan tetap diperhitungkan. Pemeriksaan tabrakan memakai sel lokal.
- Mode Sedang menyimpan warna dan kedalaman adegan selama pemain diam. Langit dan partikel tetap bergerak. Saat pemain, pasangan, kamera, pintu, atau pencahayaan berubah, game menggambar ulang adegan. Di dalam rumah yang diam, kedua mode melewati render yang tidak dibutuhkan.
- Rasio piksel maksimum tetap 1,6 untuk Sedang dan 1 untuk Ringan. Mode Sedang mempertahankan tekstur, kualitas bayangan 1024 × 1024, jumlah sampel awan, dan motion blur.
