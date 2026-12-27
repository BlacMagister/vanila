# Pondok Rubi

Jalankan dengan Node 22, `npm ci` lalu `npm run dev -- --host`. Gunakan joystick atau WASD, lalu tombol yang muncul di dekat pintu, lampu atau tempat tidur. Keyboard juga mendukung E. Tidur mengganti siang dan malam.

Model dibuat dengan Blender 4.3. Dari folder proyek jalankan `blender -b -P fox.py` untuk mengekspor ulang public/rubi.glb. Rumah dan halaman dibangun di main.ts. Mode Ringan membatasi rasio piksel ke 1 dan menonaktifkan bayangan dinamis.

Push ke main menjalankan build Vite dan deploy folder dist melalui GitHub Actions.

## Grafis

- Sedang memakai 2.400 rumpun rumput prosedural dalam satu InstancedMesh, 320 partikel dengan animasi vertex shader, hamburan Rayleigh dan Mie, serta awan volumetrik dengan 14 sampel per sinar. Langit diperbarui setiap 120 ms pada tinggi 224 piksel.
- Motion blur memakai perpindahan kamera dan tekstur kedalaman. Sampel tambahan hanya aktif saat bergerak. Bagian tengah dekat Rubi dipertahankan tajam.
- Ringan memakai 650 rumpun dan 80 partikel. Mode ini melewati render langit dinamis dan motion blur. Kedua mode memakai tekstur PBR prosedural untuk tanah.
- Parameter lingkungan tersedia di meadow.ts dan atmosphere.ts. Parameter blur ada di motion.ts.
