/**
 * YtDlp Service (ULTRA-COMPATIBLE VERSION)
 * 
 * Untuk yt-dlp version lama yang tidak support newer options
 * Tested dengan yt-dlp 2022+ versions
 */

const { execSync, spawn } = require('child_process');
const path = require('path');
const fs = require('fs');
const toolPaths = require('../utils/toolPaths');

let activeDownloadProcess = null;

/**
 * Mendapatkan argumen cookie yang valid
 * @returns {Array} Argumen cookie untuk yt-dlp
 */
function getCookieArgs() {
  const cookiesPath = path.join(__dirname, '..', 'cookies.txt');
  
  if (fs.existsSync(cookiesPath)) {
    const cookieSize = fs.statSync(cookiesPath).size;
    
    // Validasi cookies.txt tidak kosong dan terformat dengan benar
    if (cookieSize > 50) {
      console.log(`🍪 Menggunakan cookies.txt lokal (${cookieSize} bytes)`);
      return ['--cookies', cookiesPath];
    } else {
      console.warn('⚠️  cookies.txt terlalu kecil atau kosong, fallback ke strategy lain');
    }
  }
  
  // STRATEGY 1: Gunakan Android client (often bypass login requirement)
  // STRATEGY 2: Gunakan web client dengan user-agent
  return [
    '--extractor-args', 'youtube:player_client=android',
    '--user-agent', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
  ];
}

/**
 * Cek apakah yt-dlp sudah terinstall
 * @returns {boolean}
 */
function isYtDlpInstalled() {
  try {
    execSync(`"${toolPaths.ytdlp}" --version`, { stdio: 'pipe' });
    return true;
  } catch (err) {
    return false;
  }
}

/**
 * Get yt-dlp version string
 * @returns {string}
 */
function getYtDlpVersion() {
  try {
    const version = execSync(`"${toolPaths.ytdlp}" --version`, { stdio: 'pipe' }).toString().trim();
    return version;
  } catch (err) {
    return 'unknown';
  }
}

/**
 * Fetch metadata dari URL menggunakan yt-dlp
 * @param {string} url - URL video
 * @returns {Promise<Object>} - Metadata video (title, thumbnail, duration, formats)
 */
async function fetchMetadata(url) {
  return new Promise((resolve, reject) => {
    if (!isYtDlpInstalled()) {
      reject(new Error('yt-dlp belum terinstall. Silakan install terlebih dahulu: pip install yt-dlp'));
    }

    // Command untuk mendapatkan metadata dalam format JSON
    // MINIMAL OPTIONS untuk kompatibilitas maksimal
    const command = toolPaths.ytdlp;
    const args = [
      '-j', // Output JSON
      '--no-warnings',
      ...getCookieArgs(),
      url
    ];

    console.log(`📥 Mengambil metadata dari: ${url}`);
    console.log(`📦 yt-dlp version: ${getYtDlpVersion()}`);

    let output = '';
    let errorOutput = '';

    const process = spawn(command, args, {
      stdio: ['pipe', 'pipe', 'pipe']
    });

    process.stdout.on('data', (data) => {
      output += data.toString();
    });

    process.stderr.on('data', (data) => {
      errorOutput += data.toString();
      console.log(`[yt-dlp stderr]: ${data.toString()}`);
    });

    process.on('close', (code) => {
      if (code === 0) {
        try {
          // Output bisa jadi multiple JSON objects, kita ambil yang pertama
          const lines = output.trim().split('\n').filter(line => line.trim());
          const jsonStr = lines[0];
          const metadata = JSON.parse(jsonStr);
          
          // Extract informasi penting
          const result = {
            title: metadata.title || 'Unknown',
            thumbnail: metadata.thumbnail || null,
            duration: metadata.duration || 0,
            uploader: metadata.uploader || 'Unknown',
            formats: extractFormats(metadata.formats || []),
            rawFormatCount: (metadata.formats || []).length
          };

          console.log(`✓ Metadata berhasil diambil: ${result.title}`);
          console.log(`✓ Total formats available: ${result.rawFormatCount}`);
          resolve(result);
        } catch (err) {
          reject(new Error(`Gagal parse metadata JSON: ${err.message}`));
        }
      } else {
        // Parse error message untuk memberikan hint yang lebih baik
        const errorMsg = errorOutput || 'Unknown error';
        
        if (errorMsg.includes('Sign in to confirm')) {
          reject(new Error(`⚠️  [Authentication Error]\n\nYouTube memerlukan autentikasi.\n\nSOLUSI:\n1. Buka terminal\n2. Pastikan sudah login YouTube di browser\n3. Jalankan: yt-dlp --cookies-from-browser firefox\n4. Letakkan hasil cookies.txt di folder root aplikasi\n5. Restart aplikasi`));
        } else if (errorMsg.includes('Requested format is not available')) {
          reject(new Error(`⚠️  [Format Error]\n\nFormat yang diminta tidak tersedia untuk video ini.\n\nSOLUSI:\n- Refresh metadata untuk melihat format yang tersedia\n- Pilih quality/format berbeda\n- Update yt-dlp: pip install --upgrade yt-dlp`));
        } else {
          reject(new Error(`yt-dlp error (code ${code}):\n${errorMsg.substring(0, 200)}`));
        }
      }
    });

    process.on('error', (err) => {
      reject(new Error(`Gagal menjalankan yt-dlp: ${err.message}`));
    });
  });
}

/**
 * Extract format yang tersedia dari metadata
 * @param {Array} formats - Array format dari yt-dlp
 * @returns {Object} - Grouped formats untuk video dan audio
 */
function extractFormats(formats) {
  console.log(`📊 Processing ${formats.length} formats...`);
  
  const videoFormats = new Map();
  const audioFormats = new Map();

  formats.forEach(format => {
    // Video formats
    if (format.vcodec && format.vcodec !== 'none' && format.height) {
      const resolution = `${format.height}p`;
      const existing = videoFormats.get(resolution);
      
      if (!existing || 
          (format.fps || 30) > (existing.fps || 30) ||
          ((format.fps || 30) === (existing.fps || 30) && (format.filesize || 0) > (existing.filesize || 0))) {
        videoFormats.set(resolution, {
          format_id: format.format_id,
          resolution: resolution,
          height: format.height,
          fps: format.fps || 30,
          vcodec: format.vcodec,
          acodec: format.acodec || 'none',
          filesize: format.filesize,
          ext: format.ext || 'mp4'
        });
      }
    }

    // Audio formats
    if (format.acodec && format.acodec !== 'none' && format.vcodec === 'none') {
      const abr = format.abr || 0;
      const bitrate = abr ? `${abr}k` : `${format.tbr || 0}k`;
      const existing = audioFormats.get(bitrate);
      
      if (!existing || (format.abr || 0) > (existing.abr || 0)) {
        audioFormats.set(bitrate, {
          format_id: format.format_id,
          bitrate: bitrate,
          acodec: format.acodec,
          abr: format.abr,
          filesize: format.filesize,
          ext: format.ext || 'mp4'
        });
      }
    }
  });

  const sortedVideo = Array.from(videoFormats.values())
    .sort((a, b) => (b.height || 0) - (a.height || 0))
    .slice(0, 10);

  const sortedAudio = Array.from(audioFormats.values())
    .sort((a, b) => (b.abr || 0) - (a.abr || 0))
    .slice(0, 8);

  console.log(`✓ Video formats found: ${sortedVideo.length}`);
  console.log(`✓ Audio formats found: ${sortedAudio.length}`);

  return {
    video: sortedVideo,
    audio: sortedAudio
  };
}

/**
 * Download video/audio dari URL menggunakan yt-dlp
 * @param {string} url - URL video
 * @param {string} format - Format output (mp4 atau mp3)
 * @param {string} quality - Kualitas (resolusi untuk video, bitrate untuk audio)
 * @param {string} downloadDir - Direktori tujuan
 * @param {Function} onProgress - Callback untuk progress
 * @returns {Promise<Object>} - Info file yang didownload
 */
async function downloadMedia(url, format, quality, downloadDir, onProgress) {
  return new Promise((resolve, reject) => {
    if (!isYtDlpInstalled()) {
      reject(new Error('yt-dlp belum terinstall'));
    }

    console.log(`📥 Downloading: ${url} | Format: ${format} | Quality: ${quality}`);

    const ffmpegPath = path.join(__dirname, '..', 'tools', 'ffmpeg', 'bin');
    const args = [
      '--no-warnings',
      ...getCookieArgs(),
      '-o', path.join(downloadDir, '%(title)s.%(ext)s')
    ];

    // Add ffmpeg location
    if (fs.existsSync(path.join(ffmpegPath, 'ffmpeg.exe'))) {
      args.push('--ffmpeg-location', ffmpegPath);
    }

    if (format === 'mp4') {
      // Better format selection dengan fallback
      const formatString = quality === 'best' 
        ? 'bestvideo+bestaudio/best'
        : `${quality}+bestaudio/best`;
      
      args.push('-f', formatString);
      args.push('--merge-output-format', 'mp4');
      args.push('--postprocessor-args', 'ffmpeg:-c:v copy -c:a aac -b:a 192k');
    } else if (format === 'mp3') {
      args.push('-f', 'bestaudio/best');
      args.push('-x');
      args.push('--audio-format', 'mp3');
      args.push('--audio-quality', '192');
    }

    args.push(url);

    console.log(`🔧 Download format: ${format === 'mp4' ? (quality === 'best' ? 'bestvideo+bestaudio/best' : `${quality}+bestaudio/best`) : 'bestaudio/best'}`);

    let output = '';
    let errorOutput = '';

    const process = spawn(toolPaths.ytdlp, args, {
      stdio: ['ignore', 'pipe', 'pipe']
    });
    activeDownloadProcess = process;

    process.stdout.on('data', (data) => {
      const dataStr = data.toString();
      output += dataStr;
      
      // Parse progress info
      if (dataStr.includes('[download]')) {
        const percentMatch = dataStr.match(/\[download\]\s+([\d.]+)%/);
        const speedMatch = dataStr.match(/at\s+([^\s]+)\/s/);
        const etaMatch = dataStr.match(/ETA\s+([\d:]+)/);

        if (percentMatch && onProgress) {
          onProgress({
            progress: parseFloat(percentMatch[1]),
            speed: speedMatch ? `${speedMatch[1]}/s` : null,
            eta: etaMatch ? etaMatch[1] : null,
            status: 'Sedang download...'
          });
        }
      }
    });

    process.stderr.on('data', (data) => {
      const errorStr = data.toString();
      errorOutput += errorStr;
      console.log(`[yt-dlp error]: ${errorStr}`);
    });

    process.on('close', (code) => {
      activeDownloadProcess = null;
      
      if (code === 0) {
        console.log('✓ Download selesai');
        resolve({
          success: true,
          message: 'Download selesai',
          status: 'Selesai'
        });
      } else if (code === null) {
        reject(new Error('Download dibatalkan'));
      } else {
        if (errorOutput.includes('Requested format is not available')) {
          reject(new Error(`❌ Format error: Quality "${quality}" tidak tersedia untuk video ini.\n\nCoba:\n- Refresh metadata\n- Pilih quality berbeda\n- Update yt-dlp: pip install --upgrade yt-dlp`));
        } else if (errorOutput.includes('Sign in')) {
          reject(new Error(`❌ Authentication error: Video memerlukan login.\n\nSolusi:\n1. Extract cookies YouTube\n2. Letakkan di root folder aplikasi\n3. Restart aplikasi`));
        } else {
          reject(new Error(`❌ yt-dlp error (code ${code}):\n${errorOutput.substring(0, 200)}`));
        }
      }
    });

    process.on('error', (err) => {
      activeDownloadProcess = null;
      reject(new Error(`Gagal menjalankan yt-dlp: ${err.message}`));
    });
  });
}

/**
 * Batalkan proses download yang sedang berjalan
 * @returns {boolean}
 */
function cancelDownload() {
  if (activeDownloadProcess) {
    console.log('🛑 Membatalkan proses download...');
    activeDownloadProcess.kill('SIGKILL');
    activeDownloadProcess = null;
    return true;
  }
  return false;
}

module.exports = {
  isYtDlpInstalled,
  fetchMetadata,
  downloadMedia,
  cancelDownload
};
