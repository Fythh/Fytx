# 🎬 MediaFetch - Media Downloader

Aplikasi web lokal untuk mendownload video atau audio dari platform seperti YouTube, Instagram, dan TikTok untuk penggunaan pribadi.

## 📋 Daftar Isi

- [Fitur](#fitur)
- [Tech Stack](#tech-stack)
- [Requirements](#requirements)
- [Setup Instructions](#setup-instructions)
- [Cara Menggunakan](#cara-menggunakan)
- [Struktur Folder](#struktur-folder)
- [API Documentation](#api-documentation)
- [Troubleshooting](#troubleshooting)

## ✨ Fitur

- ✅ Download video dari YouTube, Instagram, TikTok, dan platform lainnya
- ✅ Extract audio ke format MP3
- ✅ Pilih resolusi video (480p, 720p, 1080p, dll)
- ✅ Pilih bitrate audio (128k, 192k, 256k, 320k, dll)
- ✅ Live preview metadata (judul, thumbnail, durasi)
- ✅ Progress bar saat download
- ✅ Interface yang user-friendly dan responsif
- ✅ File tersimpan otomatis di folder `/downloads`

## 🛠️ Tech Stack

### Backend
- **Node.js** - Runtime JavaScript
- **Express** - Web framework
- **yt-dlp** - Tool untuk download video
- **ffmpeg** - Tool untuk convert audio/video

### Frontend
- **HTML5** - Struktur
- **CSS3** - Styling (with CSS Variables)
- **Vanilla JavaScript** - Logic (ES6+)

## 📦 Requirements

Pastikan Anda sudah install:

1. **Node.js** (versi 14+) - [Download](https://nodejs.org/)
2. **Python** (versi 3.7+) - [Download](https://www.python.org/)
3. **yt-dlp** - Tool untuk download video
4. **ffmpeg** - Tool untuk convert media

## 🚀 Setup Instructions

### 1. Install Node.js

Jika belum install, download dari: https://nodejs.org/

Verifikasi:
```bash
node --version
npm --version
```

### 2. Install yt-dlp

yt-dlp adalah tool yang digunakan untuk download video dari berbagai platform.

```bash
# Menggunakan pip
pip install yt-dlp

# Atau menggunakan brew (macOS)
brew install yt-dlp

# Atau menggunakan choco (Windows)
choco install yt-dlp
```

Verifikasi:
```bash
yt-dlp --version
```

### 3. Install ffmpeg

ffmpeg diperlukan untuk convert audio ke format MP3.

#### Windows

**Option A: Menggunakan Chocolatey**
```bash
choco install ffmpeg
```

**Option B: Download Manual**
1. Kunjungi https://ffmpeg.org/download.html
2. Download executable untuk Windows
3. Extract ke folder, contoh: `C:\ffmpeg`
4. Tambahkan ke PATH environment variable

#### macOS

```bash
# Menggunakan Homebrew
brew install ffmpeg
```

#### Linux (Ubuntu/Debian)

```bash
sudo apt-get update
sudo apt-get install ffmpeg
```

Verifikasi:
```bash
ffmpeg -version
ffprobe -version
```

### 4. Clone atau Download Project

```bash
# Clone (jika menggunakan git)
git clone <repository-url>
cd mediafetch

# Atau extract file jika download ZIP
```

### 5. Install Dependencies Node.js

```bash
npm install
```

Dependencies yang akan diinstall:
- `express` - Web framework
- `cors` - Handle CORS requests

### 6. Jalankan Server

```bash
npm start
```

Server akan berjalan di:
```
http://localhost:3000
```

Output akan terlihat seperti:
```
╔════════════════════════════════════════════════════╗
║  🎬 MediaFetch Server Started                      ║
║                                                    ║
║  URL: http://localhost:3000                       ║
║  Environment: development                         ║
║                                                    ║
║  Tekan Ctrl+C untuk menghentikan server           ║
╚════════════════════════════════════════════════════╝
```

### 7. Buka Browser

Buka browser Anda dan kunjungi:
```
http://localhost:3000
```

## 💻 Cara Menggunakan

### Step 1: Masukkan URL Video

1. Salin URL dari platform video (YouTube, Instagram, TikTok)
2. Paste ke field "URL Video" di aplikasi
3. Klik tombol "🔍 Fetch Metadata"

### Step 2: Pilih Format & Kualitas

1. Tunggu metadata selesai diambil
2. Thumbnail dan info video akan ditampilkan
3. Pilih format: **MP4 (Video)** atau **MP3 (Audio)**
4. Pilih kualitas sesuai kebutuhan:
   - Untuk MP4: Pilih resolusi (480p, 720p, 1080p, dll)
   - Untuk MP3: Pilih bitrate (128k, 192k, 320k, dll)

### Step 3: Download

1. Klik tombol "⬇️ Download"
2. Tunggu progress bar mencapai 100%
3. File akan otomatis tersimpan di folder `/downloads`

### Tips

- 📥 File tersimpan di folder `./downloads` di root project
- ⚡ Resolusi lebih tinggi = file lebih besar dan waktu download lebih lama
- 🔊 Bitrate lebih tinggi = kualitas audio lebih bagus
- ⏸️ Jangan tutup browser atau tab selama download berlangsung

## 📁 Struktur Folder

```
mediafetch/
├── server.js                 # File utama server
├── package.json              # Konfigurasi npm
├── README.md                 # Dokumentasi ini
│
├── routes/
│   ├── fetch.js             # Route untuk fetch metadata
│   └── download.js          # Route untuk download media
│
├── services/
│   ├── ytDlpService.js      # Service untuk yt-dlp
│   └── convertService.js    # Service untuk ffmpeg
│
├── public/
│   ├── index.html           # Frontend HTML
│   ├── styles.css           # Styling
│   ├── app.js               # Frontend JavaScript
│   └── favicon.ico          # Icon (opsional)
│
└── downloads/               # Folder untuk menyimpan file hasil download
    └── (files akan tersimpan di sini)
```

## 📡 API Documentation

### 1. Health Check

**Endpoint:** `GET /api/health`

**Response:**
```json
{
  "status": "OK",
  "message": "MediaFetch server is running"
}
```

### 2. Fetch Metadata

**Endpoint:** `POST /api/fetch`

**Request Body:**
```json
{
  "url": "https://www.youtube.com/watch?v=..."
}
```

**Response (Success):**
```json
{
  "success": true,
  "data": {
    "title": "Video Title",
    "thumbnail": "https://...",
    "duration": 180,
    "uploader": "Channel Name",
    "formats": {
      "video": [
        {
          "format_id": "22",
          "resolution": "720p",
          "height": 720,
          "fps": 30,
          "vcodec": "h.264",
          "filesize": 50000000
        }
      ],
      "audio": [
        {
          "format_id": "251",
          "bitrate": "192k",
          "acodec": "opus",
          "abr": 192,
          "filesize": 5000000
        }
      ]
    }
  }
}
```

**Response (Error):**
```json
{
  "success": false,
  "error": "Error message"
}
```

### 3. Download Media

**Endpoint:** `POST /api/download`

**Request Body:**
```json
{
  "url": "https://www.youtube.com/watch?v=...",
  "format": "mp4",        // atau "mp3"
  "quality": "22"         // format_id dari metadata
}
```

**Response (Streaming):**
```json
// Progress update
{"type": "progress", "data": {"progress": 45.5, "status": "Sedang download..."}}

// Complete
{"type": "complete", "data": {"success": true, "message": "Download selesai", "status": "Selesai"}}
```

## 🐛 Troubleshooting

### Error: "yt-dlp belum terinstall"

**Solusi:**
```bash
pip install yt-dlp
# Atau
pip3 install yt-dlp
```

### Error: "ffmpeg belum terinstall"

**Solusi:**

Windows:
```bash
choco install ffmpeg
```

macOS:
```bash
brew install ffmpeg
```

Linux:
```bash
sudo apt-get install ffmpeg
```

### Error: "Cannot POST /api/fetch"

**Solusi:**
- Pastikan server sudah running dengan `npm start`
- Pastikan mengakses `http://localhost:3000` (bukan https)
- Cek console browser (F12) untuk error message

### Download terlalu lambat

**Penyebab & Solusi:**
- Koneksi internet lambat → tunggu atau coba lagi nanti
- File terlalu besar → pilih resolusi lebih rendah
- Server overload → restart server dengan `npm start`

### File tidak tersimpan di folder downloads

**Solusi:**
1. Pastikan folder `downloads` ada di root project
2. Jika belum ada, buat folder manual: `mkdir downloads`
3. Pastikan user punya permission untuk write ke folder
4. Cek path di `server.js` line dengan `downloads`

### Chrome/Firefox error tentang CORS

**Solusi:**
- Pastikan sudah install cors package: `npm install cors`
- Restart server: Tekan Ctrl+C lalu `npm start`

### Platform tidak support (contoh: Instagram)

**Catatan:**
- Tidak semua platform support live streaming
- Instagram/TikTok memerlukan yt-dlp update terbaru
- Update dengan: `pip install --upgrade yt-dlp`

### Memory/RAM penuh saat download

**Solusi:**
1. Close aplikasi lain yang tidak perlu
2. Pilih resolusi lebih rendah
3. Restart komputer jika perlu
4. Increase Node.js memory: `node --max-old-space-size=4096 server.js`

## 📝 Notes & Disclaimer

- 📌 Aplikasi ini hanya untuk penggunaan pribadi
- 📌 Pastikan Anda memiliki hak untuk mendownload konten
- 📌 Hormati copyright dan intellectual property
- 📌 Jangan digunakan untuk distribusi komersial
- 📌 Beberapa platform mungkin memblokir download (respek hak mereka)

## 🤝 Support & Feedback

Jika ada masalah atau feedback, silakan buka issue atau hubungi developer.

## 📜 License

MIT License - Bebas digunakan untuk keperluan pribadi.

---

**Happy Downloading! 🎥🎵**
