# Pondok Rubi

**[Mainkan Pondok Rubi di browser](https://blacmagister.github.io/vanila/)**

Jelajahi halaman dan pondok bersama Rubi. Gerakkan Rubi dengan joystick, WASD, atau tombol panah. Tekan E atau ketuk tombol aksi di dekat pintu, lampu, atau tempat tidur. Tidur mengganti siang dan malam.

## Menjalankan game

Gunakan Node.js 22.12 atau lebih baru pada seri 22 dan browser dengan WebGL 2. Jalankan `npm ci`, lalu `npm run dev -- --host`. Jika WebGL 2 gagal dimulai, game menampilkan petunjuk dan tombol **Coba lagi**.

- `npm test` menguji pintu, kamera, jendela, model Rubi, dan tekstur.
- `npm run typecheck` memeriksa TypeScript secara ketat, termasuk tipe pustaka. Versi 5.9.3 dipilih agar deklarasi WebGPU dari `@types/three` tidak bertabrakan dengan tipe DOM bawaan.
- `npm run build` memeriksa tipe lalu membangun `dist/` dengan Vite. Push ke `main` menjalankan tes dan build sebelum GitHub Actions menerbitkan hasilnya ke GitHub Pages.

## Material dan tekstur

Kedua mode grafis memakai 19 profil material PBR. `materials.ts` membuat tekstur prosedural 128 × 128 piksel satu kali per profil. Warna dasar memakai sRGB. Peta normal serta peta gabungan oklusi, kekasaran, dan sifat logam (ORM) memakai data linier. Hanya bagian logam seperti gagang pintu dan tiang lampu yang menggunakan kanal metalness. Pantulan langit memakai tekstur lingkungan kecil jika perangkat mendukungnya.

| Permukaan | Profil |
| --- | --- |
| Pondok dan furnitur | Kayu ek, plester, sabak, bata, kaca, kuningan |
| Tempat tidur, karpet, kap lampu, dan pakaian | Linen, wol, selimut berjahit, kain kap lampu |
| Halaman dan hutan | Tanah, batu jalan, kulit pohon, daun pinus, daun dan rumput, kelopak |
| Rubi | Bulu, kulit tas dan sepatu, lapisan mengilap untuk mata dan hidung |

Atur skala pola, kekasaran, relief, dan sifat logam di `profiles` dalam `materials.ts`. Pilih profil per objek di `world.ts`. `surfaces.ts` mengatur UV dan menggabungkan bagian yang memakai material sama pada setiap grup. Jendela belakang tetap menyatu dengan dinding saat pintu berputar.

Model dibuat dengan Blender 4.3. Jalankan `blender -b -P fox.py` dari direktori proyek untuk mengekspor ulang `public/rubi.glb`. Nama material dan sendi pada model dipakai oleh `prepareFox` untuk menerapkan tekstur saat game dimuat dan menjaga animasi kaki serta lengan.

## Mode grafis

- **Sedang** memakai 2.400 rumpun rumput dalam satu InstancedMesh, 320 partikel, bayangan dinamis, hamburan Rayleigh dan Mie, serta awan volumetrik dengan maksimal 14 sampel per sinar. Langit diperbarui setiap 120 ms pada tinggi 224 piksel. Motion blur memakai perpindahan kamera dan tekstur kedalaman saat bergerak.
- **Ringan** memakai 650 rumpun dan 80 partikel. Mode ini membatasi rasio piksel ke 1 serta menonaktifkan bayangan dinamis, render langit dinamis, dan motion blur.

Parameter lingkungan ada di `meadow.ts` dan `atmosphere.ts`. Parameter blur ada di `motion.ts`.
