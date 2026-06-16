/**
 * MediaFetch - Server Utama
 * 
 * Aplikasi web lokal untuk mendownload video/audio dari YouTube, Instagram, TikTok
 * Tech Stack: Node.js + Express
 */

const express = require('express');
const path = require('path');
const fs = require('fs');
const cors = require('cors');

// Import routes
const fetchRoutes = require('./routes/fetch');
const downloadRoutes = require('./routes/download');
const cancelRoutes = require('./routes/cancel');

// Inisialisasi Express app
const app = express();
const PORT = 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// Buat folder downloads jika belum ada
const downloadDir = path.join(__dirname, 'downloads');
if (!fs.existsSync(downloadDir)) {
  fs.mkdirSync(downloadDir, { recursive: true });
  console.log(`✓ Folder downloads berhasil dibuat: ${downloadDir}`);
}

// Routes
app.use('/api', fetchRoutes);
app.use('/api', downloadRoutes);
app.use('/api', cancelRoutes);

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'MediaFetch server is running' });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(500).json({
    success: false,
    error: err.message || 'Internal Server Error'
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`
╔════════════════════════════════════════════════════╗
║  🎬 MediaFetch Server Started                      ║
║                                                    ║
║  URL: http://localhost:${PORT}                    ║
║  Environment: ${process.env.NODE_ENV || 'development'}          ║
║                                                    ║
║  Tekan Ctrl+C untuk menghentikan server           ║
╚════════════════════════════════════════════════════╝
  `);
});
