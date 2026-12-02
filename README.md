# SkripsiPM

Pelacak skripsi + kirim catatan bimbingan dan draft ke Telegram.

## 1. Siapkan bot Telegram
1. Chat @BotFather, kirim /newbot, simpan token-nya.
2. Buka chat dengan bot barumu, kirim pesan "halo".
3. Buka https://api.telegram.org/bot<TOKEN>/getUpdates dan salin angka `chat.id`.

## 2. Deploy ke Vercel
1. Upload folder ini ke GitHub, lalu Import di vercel.com. Atau jalankan `npx vercel` di folder ini.
2. Di Settings, Environment Variables, tambahkan:
   - TELEGRAM_BOT_TOKEN = token dari BotFather
   - TELEGRAM_CHAT_ID = angka chat.id
   - APP_PASSWORD = kata sandi bebas (supaya orang lain tidak bisa memakai bot-mu)
3. Redeploy.

## 3. Pakai
Buka web-nya, Pengaturan, isi Kunci akses dengan APP_PASSWORD. Di tab Bimbingan, tulis catatan, pilih file draft, lalu Simpan dan kirim.

## Catatan
- Batas file 4 MB (batas request Vercel). Untuk file lebih besar, kompres PDF atau kirim per bab.
- Jangan unggah data pribadi pemilik e-KTP. Chat bot Telegram tidak terenkripsi end-to-end.
- Catatan di tab lain tersimpan di browser, gunakan Ekspor di Pengaturan sebagai cadangan.
