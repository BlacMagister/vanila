# Pondok Rubi

Jalankan dengan Node 22, `npm ci` lalu `npm run dev -- --host`. Gunakan joystick atau WASD, lalu tombol yang muncul di dekat pintu, lampu atau tempat tidur. Keyboard juga mendukung E. Tidur mengganti siang dan malam.

Model dibuat dengan Blender 4.3. Dari folder proyek jalankan `blender -b -P fox.py` untuk mengekspor ulang public/rubi.glb. Rumah dan halaman dibangun di main.ts. Mode Ringan membatasi rasio piksel ke 1 dan menonaktifkan bayangan dinamis.

Push ke main menjalankan build Vite dan deploy folder dist melalui GitHub Actions.
