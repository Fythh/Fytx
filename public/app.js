/**
 * MediaFetch - Frontend Application (Tailwind Version)
 * 
 * Main logic untuk handle user interaction dan API calls
 */

// ========================================
// DOM Elements
// ========================================

const urlInput = document.getElementById('urlInput');
const fetchBtn = document.getElementById('fetchBtn');
const loadingFetch = document.getElementById('loadingFetch');
const metadataSection = document.getElementById('metadataSection');
const thumbnail = document.getElementById('thumbnail');
const thumbnailFallback = document.getElementById('thumbnailFallback');
const videoTitle = document.getElementById('videoTitle');
const videoUploader = document.getElementById('videoUploader');
const videoDuration = document.getElementById('videoDuration');
const videoFilesize = document.getElementById('videoFilesize');
const metadataStatusText = document.getElementById('metadataStatusText');
const metadataStatusDot = document.getElementById('metadataStatusDot');
const metadataStatus = document.getElementById('metadataStatus');
const formatSelect = document.getElementById('formatSelect');
const customFormatDropdown = document.getElementById('customFormatDropdown');
const formatSelectBtn = document.getElementById('formatSelectBtn');
const formatDropdownMenu = document.getElementById('formatDropdownMenu');
const formatSelectLabel = document.getElementById('formatSelectLabel');
const formatSelectIcon = document.getElementById('formatSelectIcon');
const formatOptions = document.querySelectorAll('.format-option');
const qualityContainer = document.getElementById('qualityContainer');
const downloadBtn = document.getElementById('downloadBtn');
const cancelBtn = document.getElementById('cancelBtn');
const downloadProgress = document.getElementById('downloadProgress');
const progressStatus = document.getElementById('progressStatus');
const progressPercent = document.getElementById('progressPercent');
const progressFill = document.getElementById('progressFill');
const progressSpeed = document.getElementById('progressSpeed');
const progressEta = document.getElementById('progressEta');

const toastContainer = document.getElementById('toastContainer');
const toastTemplate = document.getElementById('toastTemplate');

const authorInfoBtn = document.getElementById('authorInfoBtn');
const authorModal = document.getElementById('authorModal');
const authorModalOverlay = document.getElementById('authorModalOverlay');
const authorModalContent = document.getElementById('authorModalContent');
const closeAuthorModalIcon = document.getElementById('closeAuthorModalIcon');
const closeAuthorModalBtn = document.getElementById('closeAuthorModalBtn');

// ========================================
// State Management
// ========================================

const state = {
  currentMetadata: null,
  selectedFormat: null,
  selectedQuality: null,
  isLoading: false,
  isDownloading: false
};

// ========================================
// Event Listeners
// ========================================

// Fetch button click
fetchBtn.addEventListener('click', handleFetch);

// Enter key on URL input
urlInput.addEventListener('keypress', (e) => {
  if (e.key === 'Enter') {
    handleFetch();
  }
});

// Custom Dropdown Logic
let isDropdownOpen = false;

function toggleDropdown() {
  isDropdownOpen = !isDropdownOpen;
  if (isDropdownOpen) {
    formatDropdownMenu.classList.remove('closed');
    formatDropdownMenu.classList.add('open');
    formatSelectBtn.classList.add('border-secondary');
    formatSelectIcon.style.transform = 'rotate(180deg)';
  } else {
    formatDropdownMenu.classList.remove('open');
    formatDropdownMenu.classList.add('closed');
    formatSelectBtn.classList.remove('border-secondary');
    formatSelectIcon.style.transform = 'rotate(0deg)';
  }
}

formatSelectBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  toggleDropdown();
});

document.addEventListener('click', (e) => {
  if (isDropdownOpen && !customFormatDropdown.contains(e.target)) {
    toggleDropdown();
  }
});

formatOptions.forEach(option => {
  option.addEventListener('click', () => {
    const value = option.getAttribute('data-value');
    const label = option.textContent;
    
    // Update label and hidden select
    formatSelectLabel.textContent = label;
    formatSelect.value = value;
    
    // Trigger format change
    handleFormatChange({ target: formatSelect });
    
    // Close dropdown
    toggleDropdown();
  });
});

// Format selection change (fallback if triggered programmatically)
formatSelect.addEventListener('change', handleFormatChange);

// Author Modal Logic
function openAuthorModal() {
  authorModal.classList.remove('invisible', 'opacity-0');
  authorModalContent.classList.remove('scale-95');
  authorModalContent.classList.add('scale-100');
}

function closeAuthorModal() {
  authorModal.classList.add('invisible', 'opacity-0');
  authorModalContent.classList.remove('scale-100');
  authorModalContent.classList.add('scale-95');
}

authorInfoBtn.addEventListener('click', openAuthorModal);
authorModalOverlay.addEventListener('click', closeAuthorModal);
closeAuthorModalIcon.addEventListener('click', closeAuthorModal);
closeAuthorModalBtn.addEventListener('click', closeAuthorModal);

// Download button click
downloadBtn.addEventListener('click', handleDownload);

// Cancel button click
cancelBtn.addEventListener('click', handleCancel);

// ========================================
// Handler Functions
// ========================================

/**
 * Handle fetch metadata
 */
async function handleFetch() {
  const url = urlInput.value.trim();

  if (!url) {
    showToast('Error', 'Silakan masukkan URL terlebih dahulu', 'error');
    return;
  }

  try {
    state.isLoading = true;
    showLoading(true);
    hideMetadata();

    const response = await fetch('http://localhost:3000/api/fetch', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url })
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Gagal fetch metadata');
    }

    const result = await response.json();
    
    if (result.success) {
      state.currentMetadata = result.data;
      displayMetadata(result.data);
      showToast('Success', 'Metadata berhasil diambil', 'success');
    } else {
      throw new Error(result.error);
    }

  } catch (error) {
    showToast('Error', error.message, 'error');
  } finally {
    state.isLoading = false;
    showLoading(false);
  }
}

/**
 * Handle format change and render quality buttons
 */
function handleFormatChange(e) {
  const format = e.target.value;
  state.selectedFormat = format;
  state.selectedQuality = null;
  
  // Clear quality container
  qualityContainer.innerHTML = '';
  videoFilesize.textContent = '-';

  if (!format || !state.currentMetadata) {
    qualityContainer.innerHTML = `
      <div class="col-span-2 text-center py-4 text-outline-variant text-sm border border-dashed border-white/10 rounded-lg">
          Pilih format terlebih dahulu
      </div>
    `;
    updateDownloadButtonState();
    return;
  }

  const formats = state.currentMetadata.formats;
  let qualityOptions = [];

  if (format === 'mp4' && formats.video && formats.video.length > 0) {
    qualityOptions = formats.video.map(f => ({
      value: f.format_id,
      label: `${f.resolution} (${f.fps}fps)`,
      desc: f.filesize ? formatBytes(f.filesize) : 'Unknown size'
    }));
  } else if (format === 'mp3' && formats.audio && formats.audio.length > 0) {
    qualityOptions = formats.audio.map(f => ({
      value: f.format_id,
      label: `${f.bitrate}`,
      desc: f.filesize ? formatBytes(f.filesize) : 'Unknown size'
    }));
  }

  if (qualityOptions.length === 0) {
    qualityContainer.innerHTML = `
      <div class="col-span-2 text-center py-4 text-outline-variant text-sm border border-dashed border-error/30 rounded-lg text-error">
          Format tidak tersedia
      </div>
    `;
  } else {
    qualityOptions.forEach(opt => {
      const btn = document.createElement('button');
      btn.className = 'quality-btn py-2 px-3 bg-surface-container border border-white/5 text-on-surface-variant rounded-lg font-button text-sm hover:border-white/20 hover:text-white transition-all flex flex-col items-center justify-center';
      btn.innerHTML = `
        <span>${opt.label}</span>
        <span class="text-[10px] opacity-60 font-normal mt-0.5">${opt.desc}</span>
      `;
      btn.dataset.value = opt.value;
      
      btn.addEventListener('click', () => {
        // Deselect others
        document.querySelectorAll('.quality-btn').forEach(b => {
          b.classList.remove('bg-secondary/10', 'border-secondary', 'text-secondary');
          b.classList.add('bg-surface-container', 'border-white/5', 'text-on-surface-variant');
        });
        
        // Select this
        btn.classList.remove('bg-surface-container', 'border-white/5', 'text-on-surface-variant');
        btn.classList.add('bg-secondary/10', 'border-secondary', 'text-secondary');
        
        state.selectedQuality = opt.value;
        videoFilesize.textContent = opt.desc;
        updateDownloadButtonState();
      });

      qualityContainer.appendChild(btn);
    });
  }

  updateDownloadButtonState();
}

/**
 * Handle download
 */
async function handleDownload() {
  if (!state.selectedFormat || !state.selectedQuality) {
    showToast('Error', 'Format dan kualitas harus dipilih', 'error');
    return;
  }

  try {
    state.isDownloading = true;
    showProgress(true);
    updateDownloadButtonState(); // this will hide downloadBtn and show cancelBtn

    const url = urlInput.value.trim();
    const format = state.selectedFormat;
    const quality = state.selectedQuality;

    updateStatusUI('downloading');

    const response = await fetch('http://localhost:3000/api/download', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url, format, quality })
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Gagal download');
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

    while (state.isDownloading) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');

      for (let i = 0; i < lines.length - 1; i++) {
        const line = lines[i].trim();
        if (!line) continue;

        try {
          const data = JSON.parse(line);
          
          if (data.type === 'progress') {
            updateProgress(data.data.progress);
            progressStatus.textContent = data.data.status || 'Downloading...';
            if (data.data.speed) progressSpeed.textContent = `Speed: ${data.data.speed}`;
            if (data.data.eta) progressEta.textContent = `Time Remaining: ${data.data.eta}`;
          } else if (data.type === 'complete') {
            updateProgress(100);
            progressStatus.textContent = data.data.status;
            updateStatusUI('done');
            showToast('Success', 'Download selesai! Cek folder /downloads', 'success');
            // Reset download state manually since it finished properly
            state.isDownloading = false;
            updateDownloadButtonState();
            setTimeout(() => showProgress(false), 3000);
          }
        } catch (e) {
          // Skip non-JSON
        }
      }

      buffer = lines[lines.length - 1];
    }

  } catch (error) {
    if (error.message.includes('dibatalkan')) {
      showToast('Info', 'Download dibatalkan oleh pengguna', 'success'); // styled as info/success
    } else {
      showToast('Error', error.message, 'error');
    }
  } finally {
    state.isDownloading = false;
    updateDownloadButtonState();
    if (!state.isDownloading) {
        showProgress(false);
        // If not 'done', revert status to 'ready'
        if (metadataStatusText && metadataStatusText.textContent !== 'Done') {
            updateStatusUI('ready');
        }
    }
  }
}

/**
 * Handle Cancel
 */
async function handleCancel() {
  if (!state.isDownloading) return;
  
  cancelBtn.disabled = true;
  cancelBtn.innerHTML = '<span class="material-symbols-outlined spin">autorenew</span> Canceling...';

  try {
    const response = await fetch('http://localhost:3000/api/cancel', {
      method: 'POST'
    });
    
    const result = await response.json();
    if (!result.success) {
      throw new Error(result.message);
    }
    
    // The fetch stream will close and throw an error natively, 
    // handled by catch block in handleDownload.
    state.isDownloading = false;
    
  } catch (error) {
    showToast('Error', 'Gagal membatalkan: ' + error.message, 'error');
  } finally {
    cancelBtn.disabled = false;
    cancelBtn.innerHTML = '<span class="material-symbols-outlined">cancel</span> Cancel Download';
    updateDownloadButtonState();
    showProgress(false);
  }
}

// ========================================
// UI Update Functions
// ========================================

function displayMetadata(metadata) {
  if (metadata.thumbnail) {
    thumbnail.src = metadata.thumbnail;
    thumbnail.style.display = 'block';
    thumbnailFallback.style.display = 'none';
  } else {
    thumbnail.style.display = 'none';
    thumbnailFallback.style.display = 'block';
  }

  videoTitle.textContent = metadata.title;
  videoTitle.title = metadata.title;
  videoUploader.textContent = `By ${metadata.uploader}`;
  videoDuration.textContent = formatDuration(metadata.duration);

  // Reset selections
  state.selectedFormat = null;
  state.selectedQuality = null;
  videoFilesize.textContent = '-';
  formatSelect.value = '';
  if (formatSelectLabel) formatSelectLabel.textContent = '-- Pilih Format --';
  qualityContainer.innerHTML = `
    <div class="col-span-2 text-center py-4 text-outline-variant text-sm border border-dashed border-white/10 rounded-lg">
        Pilih format terlebih dahulu
    </div>
  `;

  showMetadata(true);
  updateStatusUI('ready');
  updateDownloadButtonState();
}

function updateStatusUI(statusType) {
  if (!metadataStatusText || !metadataStatusDot) return;
  
  if (statusType === 'ready') {
    metadataStatusText.textContent = 'Ready';
    metadataStatusText.className = '';
    metadataStatusDot.className = 'w-2 h-2 rounded-full bg-secondary animate-pulse';
  } else if (statusType === 'downloading') {
    metadataStatusText.textContent = 'Downloading';
    metadataStatusText.className = 'text-primary font-bold tracking-wide';
    metadataStatusDot.className = 'w-2 h-2 rounded-full bg-primary animate-bounce';
  } else if (statusType === 'done') {
    metadataStatusText.textContent = 'Done';
    metadataStatusText.className = 'text-green-400 font-bold tracking-wide';
    metadataStatusDot.className = 'w-2 h-2 rounded-full bg-green-400 shadow-[0_0_8px_rgba(74,222,128,0.6)]';
  }
}

function formatDuration(seconds) {
  if (!seconds) return '-';
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);
  if (hours > 0) return `${hours}:${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  return `${minutes}:${String(secs).padStart(2, '0')}`;
}

function formatBytes(bytes, decimals = 2) {
    if (!+bytes) return '0 Bytes';
    const k = 1024;
    const dm = decimals < 0 ? 0 : decimals;
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB', 'PB', 'EB', 'ZB', 'YB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(dm))} ${sizes[i]}`;
}

function updateProgress(percent) {
  progressPercent.textContent = `${Math.round(percent)}%`;
  progressFill.style.width = `${percent}%`;
}

function updateDownloadButtonState() {
  if (state.isDownloading) {
    downloadBtn.classList.add('hidden');
    cancelBtn.classList.remove('hidden');
  } else {
    cancelBtn.classList.add('hidden');
    downloadBtn.classList.remove('hidden');
    
    const isEnabled = state.selectedFormat && state.selectedQuality && !state.isLoading;
    downloadBtn.disabled = !isEnabled;
  }
}

function showLoading(show) {
  loadingFetch.classList.toggle('hidden', !show);
  loadingFetch.classList.toggle('flex', show);
  fetchBtn.disabled = show;
  if(show) {
      fetchBtn.innerHTML = '<span class="material-symbols-outlined spin">autorenew</span> Fetching...';
  } else {
      fetchBtn.innerHTML = '<span class="material-symbols-outlined">search</span> Fetch Metadata';
  }
}

function showMetadata(show) {
  if (show) {
    metadataSection.classList.remove('hidden');
    // small delay to allow display:block to apply before animating opacity
    setTimeout(() => {
      metadataSection.classList.remove('opacity-0', 'translate-y-4');
      metadataSection.classList.add('opacity-100', 'translate-y-0');
    }, 50);
  } else {
    metadataSection.classList.remove('opacity-100', 'translate-y-0');
    metadataSection.classList.add('opacity-0', 'translate-y-4');
    setTimeout(() => {
        metadataSection.classList.add('hidden');
    }, 500);
  }
}

function hideMetadata() {
  showMetadata(false);
}

function showProgress(show) {
  if (show) {
    downloadProgress.classList.remove('hidden');
    updateProgress(0);
    progressStatus.textContent = 'Processing Queue...';
    progressSpeed.textContent = 'Menghubungkan...';
    progressEta.textContent = 'Menunggu server...';
  } else {
    downloadProgress.classList.add('hidden');
  }
}

/**
 * Show Toast Notification
 * @param {string} title 
 * @param {string} message 
 * @param {string} type 'success' | 'error'
 */
function showToast(title, message, type = 'success') {
  const clone = toastTemplate.content.cloneNode(true);
  const toastItem = clone.querySelector('.toast-item');
  const toastIcon = clone.querySelector('.toast-icon');
  const toastTitle = clone.querySelector('.toast-title');
  const toastMessage = clone.querySelector('.toast-message');
  const closeBtn = clone.querySelector('.toast-close');

  toastTitle.textContent = title;
  toastMessage.textContent = message;

  if (type === 'success') {
    toastItem.classList.add('border-success', 'text-on-surface');
    toastIcon.classList.add('text-success');
    toastIcon.textContent = 'check_circle';
    // Add success color to custom config if not exist, defaulting to green-500
    toastItem.style.borderColor = '#10b981'; 
    toastIcon.style.color = '#10b981';
  } else {
    toastItem.classList.add('border-error', 'text-on-surface');
    toastIcon.classList.add('text-error');
    toastIcon.textContent = 'error';
  }

  toastContainer.appendChild(toastItem);

  // Auto remove
  const timeout = setTimeout(() => removeToast(toastItem), 5000);

  closeBtn.addEventListener('click', () => {
    clearTimeout(timeout);
    removeToast(toastItem);
  });
}

function removeToast(element) {
  element.classList.remove('toast-enter');
  element.classList.add('toast-exit');
  setTimeout(() => {
    if (element.parentNode) {
      element.parentNode.removeChild(element);
    }
  }, 300); // match exit animation duration
}

// ========================================
// Initialization
// ========================================

console.log('🎬 MediaFetch UI loaded successfully');

window.addEventListener('load', async () => {
  try {
    const response = await fetch('http://localhost:3000/api/health');
    if (response.ok) {
      console.log('✓ Connected to server');
    }
  } catch (err) {
    showToast('Connection Error', 'Cannot connect to local server. Make sure it is running.', 'error');
  }
});
