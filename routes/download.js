/**
 * Download Routes
 * 
 * POST /api/download - Download video/audio dari URL
 */

const express = require('express');
const router = express.Router();
const path = require('path');
const { exec } = require('child_process');
const ytDlpService = require('../services/ytDlpService');

/**
 * POST /api/download
 * Download video/audio
 */
router.post('/download', async (req, res) => {
  try {
    const { url, format, quality } = req.body;

    // Validasi input
    if (!url) {
      return res.status(400).json({
        success: false,
        error: 'URL harus diisi'
      });
    }

    if (!format || !['mp4', 'mp3'].includes(format)) {
      return res.status(400).json({
        success: false,
        error: 'Format harus mp4 atau mp3'
      });
    }

    if (!quality) {
      return res.status(400).json({
        success: false,
        error: 'Quality harus dipilih'
      });
    }

    // Download media
    const downloadDir = path.join(__dirname, '..', 'downloads');
    
    // Setup response untuk streaming progress
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Transfer-Encoding', 'chunked');

    const onProgress = (progressData) => {
      res.write(JSON.stringify({
        type: 'progress',
        data: progressData
      }) + '\n');
    };

    const result = await ytDlpService.downloadMedia(url, format, quality, downloadDir, onProgress);

    // Buka folder downloads di Windows Explorer secara otomatis
    exec(`start "" "${downloadDir}"`, (err) => {
      if (err) console.error('Gagal membuka folder:', err);
    });

    // Kirim hasil akhir
    res.write(JSON.stringify({
      type: 'complete',
      data: result
    }) + '\n');

    res.end();

  } catch (error) {
    console.error('Download error:', error);
    res.status(400).json({
      success: false,
      error: error.message
    });
  }
});

module.exports = router;
