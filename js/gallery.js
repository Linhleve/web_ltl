// gallery.js - Quản lý gallery ảnh

const GALLERY_IMAGES = [
  { src: 'assets/images/gallery_01.png', title: 'Neon Waves' },
  { src: 'assets/images/gallery_02.png', title: 'Mountain Sunset' },
  { src: 'assets/images/gallery_03.png', title: 'Cyberpunk City' },
  { src: 'assets/images/gallery_04.png', title: 'Ocean Depths' },
  { src: 'assets/images/gallery_05.png', title: 'Cherry Blossom' },
  { src: 'assets/images/gallery_06.png', title: 'Milky Way' },
  { src: 'assets/images/gallery_07.png', title: 'Autumn Forest' },
  { src: 'assets/images/gallery_08.png', title: 'Mandala Art' },
];

const galleryState = {
  images: [...GALLERY_IMAGES],
  currentIndex: 0,
  isPlaying: false,
  slideshowInterval: null,
  zoomLevel: 1,
  viewMode: 'single',      // 'single' | 'grid'
  isTransitioning: false,
  selectedImages: new Set(),
};

// === DOM REFERENCES ===
let galleryEl, mainImageEl, imageTitleEl, imageCounterEl;
let gridViewEl, gridContainerEl;
let progressBarEl;
let slideshowBtn;

function initGallery() {
  galleryEl        = document.getElementById('gallery-container');
  mainImageEl      = document.getElementById('main-image');
  imageTitleEl     = document.getElementById('image-title');
  imageCounterEl   = document.getElementById('image-counter');
  gridViewEl       = document.getElementById('grid-view');
  gridContainerEl  = document.getElementById('grid-container');
  progressBarEl    = document.getElementById('progress-bar');
  slideshowBtn     = document.getElementById('slideshow-btn');

  renderMainImage(0, 'none');
  updateUI();
}

// === RENDER ===

function renderMainImage(index, direction) {
  if (galleryState.isTransitioning) return;

  const img = galleryState.images[index];
  if (!img) return;

  galleryState.isTransitioning = true;

  // Fade out
  mainImageEl.classList.add('fade-out');

  setTimeout(() => {
    mainImageEl.src = img.src;
    mainImageEl.alt = img.title;
    mainImageEl.style.transform = `scale(${galleryState.zoomLevel})`;

    // Slide direction
    if (direction === 'right') {
      mainImageEl.classList.add('slide-from-right');
    } else if (direction === 'left') {
      mainImageEl.classList.add('slide-from-left');
    }

    mainImageEl.classList.remove('fade-out');
    mainImageEl.classList.add('fade-in');

    setTimeout(() => {
      mainImageEl.classList.remove('fade-in', 'slide-from-right', 'slide-from-left');
      galleryState.isTransitioning = false;
    }, 400);

    updateUI();
  }, 200);
}

function updateUI() {
  const idx = galleryState.currentIndex;
  const total = galleryState.images.length;

  imageTitleEl.textContent = galleryState.images[idx]?.title || '';
  imageCounterEl.textContent = `${idx + 1} / ${total}`;

  // Update dots
  const dotsEl = document.getElementById('dots-container');
  if (dotsEl) {
    dotsEl.innerHTML = galleryState.images.map((_, i) =>
      `<div class="dot ${i === idx ? 'active' : ''}" onclick="goToImage(${i})"></div>`
    ).join('');
  }

  // Slideshow button
  if (slideshowBtn) {
    slideshowBtn.innerHTML = galleryState.isPlaying
      ? '<span class="icon">⏸</span>'
      : '<span class="icon">▶</span>';
    slideshowBtn.classList.toggle('active', galleryState.isPlaying);
  }

  // Selected indicator
  const selectedBadge = document.getElementById('selected-badge');
  if (selectedBadge) {
    const isSelected = galleryState.selectedImages.has(idx);
    selectedBadge.style.display = isSelected ? 'flex' : 'none';
  }
}

// === NAVIGATION ===

function navigate(direction) {
  const total = galleryState.images.length;
  if (total === 0) return;

  if (direction === 'next') {
    galleryState.currentIndex = (galleryState.currentIndex + 1) % total;
    renderMainImage(galleryState.currentIndex, 'right');
  } else if (direction === 'prev') {
    galleryState.currentIndex = (galleryState.currentIndex - 1 + total) % total;
    renderMainImage(galleryState.currentIndex, 'left');
  }
}

function goToImage(index) {
  if (index === galleryState.currentIndex) return;
  const dir = index > galleryState.currentIndex ? 'right' : 'left';
  galleryState.currentIndex = index;
  renderMainImage(index, dir);
  if (galleryState.viewMode === 'grid') hideGrid();
}

// === SLIDESHOW ===

function toggleSlideshow() {
  if (galleryState.isPlaying) {
    stopSlideshow();
  } else {
    startSlideshow();
  }
}

function startSlideshow() {
  galleryState.isPlaying = true;
  galleryState.slideshowInterval = setInterval(() => {
    navigate('next');
    updateProgressBar();
  }, 3000);
  updateUI();
  startProgressBar();
}

function stopSlideshow() {
  galleryState.isPlaying = false;
  clearInterval(galleryState.slideshowInterval);
  galleryState.slideshowInterval = null;
  updateUI();
  resetProgressBar();
}

function startProgressBar() {
  if (!progressBarEl) return;
  progressBarEl.style.transition = 'none';
  progressBarEl.style.width = '0%';
  setTimeout(() => {
    progressBarEl.style.transition = 'width 3000ms linear';
    progressBarEl.style.width = '100%';
  }, 50);
}

function updateProgressBar() {
  if (!progressBarEl || !galleryState.isPlaying) return;
  progressBarEl.style.transition = 'none';
  progressBarEl.style.width = '0%';
  setTimeout(() => {
    progressBarEl.style.transition = 'width 3000ms linear';
    progressBarEl.style.width = '100%';
  }, 50);
}

function resetProgressBar() {
  if (!progressBarEl) return;
  progressBarEl.style.transition = 'none';
  progressBarEl.style.width = '0%';
}

// === GRID VIEW ===

function showGrid() {
  if (galleryState.viewMode === 'grid') return;
  galleryState.viewMode = 'grid';

  // Build grid items
  gridContainerEl.innerHTML = galleryState.images.map((img, i) => `
    <div class="grid-item ${i === galleryState.currentIndex ? 'active' : ''} ${galleryState.selectedImages.has(i) ? 'selected' : ''}"
         onclick="goToImage(${i})"
         id="grid-item-${i}">
      <img src="${img.src}" alt="${img.title}" loading="lazy" />
      <div class="grid-item-overlay">
        <span class="grid-item-title">${img.title}</span>
        ${galleryState.selectedImages.has(i) ? '<div class="grid-check">✓</div>' : ''}
      </div>
      <div class="grid-item-num">${i + 1}</div>
    </div>
  `).join('');

  gridViewEl.classList.add('visible');
  gridViewEl.classList.remove('hidden');
}

function hideGrid() {
  if (galleryState.viewMode !== 'grid') return;
  galleryState.viewMode = 'single';
  gridViewEl.classList.remove('visible');
  gridViewEl.classList.add('hidden');
  setTimeout(() => {
    gridViewEl.classList.remove('hidden');
    gridViewEl.style.display = '';
  }, 400);
}

function toggleGrid() {
  if (galleryState.viewMode === 'grid') hideGrid();
  else showGrid();
}

// === ZOOM ===

function zoom(delta) {
  const MIN_ZOOM = 0.5;
  const MAX_ZOOM = 3.0;
  galleryState.zoomLevel = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM,
    galleryState.zoomLevel + delta
  ));
  mainImageEl.style.transition = 'transform 0.3s ease';
  mainImageEl.style.transform = `scale(${galleryState.zoomLevel})`;
}

function resetZoom() {
  galleryState.zoomLevel = 1;
  mainImageEl.style.transform = 'scale(1)';
}

// === SELECT IMAGE ===

function selectCurrentImage() {
  const idx = galleryState.currentIndex;
  if (galleryState.selectedImages.has(idx)) {
    galleryState.selectedImages.delete(idx);
  } else {
    galleryState.selectedImages.add(idx);
  }
  updateUI();
}

// === UPLOAD ===

function addImages(files) {
  Array.from(files).forEach(file => {
    if (!file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      const newImg = {
        src: e.target.result,
        title: file.name.replace(/\.[^.]+$/, '') || 'Custom Image',
      };
      galleryState.images.push(newImg);
      updateUI();
    };
    reader.readAsDataURL(file);
  });
}
