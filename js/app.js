// app.js - Bootstrap, Camera, MediaPipe init

const APP_CONFIG = {
  TARGET_FPS: 18,
  FRAME_INTERVAL_MS: Math.floor(1000 / 18),
};

let cameraStream = null;
let isCameraActive = false;
let handsModel = null;
let lastFrameTime = 0;
let animFrameId = null;
let lastActivePinch = null;
let pinchZoomDebounce = null;

// === LOADING OVERLAY (defined early so available everywhere) ===

function hideLoadingOverlay(message = '') {
  const overlay = document.getElementById('loading-overlay');
  if (!overlay) return;
  if (message) {
    const txt = document.getElementById('loading-text');
    if (txt) txt.textContent = message;
  }
  setTimeout(() => {
    overlay.style.opacity = '0';
    overlay.style.pointerEvents = 'none';
    setTimeout(() => overlay.remove(), 700);
  }, 500);
}

function updateLoadingText(msg) {
  const el = document.getElementById('loading-text');
  if (el) el.textContent = msg;
}

// DOM elements
let videoEl, landmarkCanvasEl, landmarkCtx;
let cameraToggleBtn, uploadInput;

// === INIT ===

async function initApp() {
  // Init gallery
  initGallery();

  // DOM refs
  videoEl           = document.getElementById('camera-video');
  landmarkCanvasEl  = document.getElementById('landmark-canvas');
  landmarkCtx       = landmarkCanvasEl.getContext('2d');
  cameraToggleBtn   = document.getElementById('camera-toggle-btn');
  uploadInput       = document.getElementById('upload-input');

  // Event listeners
  cameraToggleBtn.addEventListener('click', toggleCamera);
  document.addEventListener('keydown', handleKeyboard);
  uploadInput.addEventListener('change', (e) => addImages(e.target.files));

  // Drop zone for drag & drop upload
  setupDragDrop();

  // Auto-start camera
  await startCamera();
}

// === CAMERA ===

async function startCamera() {
  try {
    cameraStream = await navigator.mediaDevices.getUserMedia({
      video: {
        width:  { ideal: 640 },
        height: { ideal: 480 },
        facingMode: 'user',
        frameRate: { ideal: 30, max: 30 },
      },
    });

    videoEl.srcObject = cameraStream;
    videoEl.play();

    videoEl.onloadedmetadata = () => {
      landmarkCanvasEl.width  = videoEl.videoWidth;
      landmarkCanvasEl.height = videoEl.videoHeight;
      isCameraActive = true;
      updateCameraButton();
      initMediaPipe();
    };

  } catch (err) {
    console.error('Camera error:', err);
    showCameraError(err);
    hideLoadingOverlay('⚠ Không có camera – dùng phím mũi tên');
  }
}

function stopCamera() {
  if (cameraStream) {
    cameraStream.getTracks().forEach(t => t.stop());
    cameraStream = null;
  }
  videoEl.srcObject = null;
  isCameraActive = false;
  clearLandmarkCanvas(landmarkCtx, landmarkCanvasEl.width, landmarkCanvasEl.height);
  updateCameraButton();

  if (animFrameId) {
    cancelAnimationFrame(animFrameId);
    animFrameId = null;
  }
}

async function toggleCamera() {
  if (isCameraActive) {
    stopCamera();
  } else {
    await startCamera();
  }
}

function updateCameraButton() {
  if (!cameraToggleBtn) return;
  if (isCameraActive) {
    cameraToggleBtn.innerHTML = '<span class="btn-icon">📷</span><span>Camera On</span>';
    cameraToggleBtn.classList.add('active');
  } else {
    cameraToggleBtn.innerHTML = '<span class="btn-icon">📵</span><span>Camera Off</span>';
    cameraToggleBtn.classList.remove('active');
  }
}

function showCameraError(err) {
  const errEl = document.getElementById('camera-error');
  if (errEl) {
    errEl.textContent = err.name === 'NotAllowedError'
      ? '⚠ Cần quyền truy cập camera. Dùng phím mũi tên thay thế.'
      : '⚠ Không thể kết nối camera.';
    errEl.style.display = 'block';
  }
  isCameraActive = false;
  updateCameraButton();
}

// === MEDIAPIPE HANDS ===

let modelReady = false;


function initMediaPipe() {
  if (!window.Hands) {
    console.error('MediaPipe Hands not loaded!');
    updateLoadingText('⚠ Không tải được MediaPipe. Kiểm tra kết nối mạng.');
    return;
  }

  updateLoadingText('Đang khởi tạo model nhận diện...');

  handsModel = new Hands({
    locateFile: (file) =>
      `https://cdn.jsdelivr.net/npm/@mediapipe/hands@0.4.1675469240/${file}`,
  });

  handsModel.setOptions({
    maxNumHands:      2,
    modelComplexity:  1,
    minDetectionConfidence: 0.7,
    minTrackingConfidence:  0.5,
  });

  handsModel.onResults((results) => {
    // Hide loading overlay on first result
    if (!modelReady) {
      modelReady = true;
      hideLoadingOverlay('✓ Sẵn sàng nhận diện cử chỉ!');
    }
    onHandsResults(results);
  });

  // Start processing loop
  startProcessingLoop();
}

// === PROCESSING LOOP ===

function startProcessingLoop() {
  function loop(timestamp) {
    animFrameId = requestAnimationFrame(loop);

    if (!isCameraActive || videoEl.readyState < 2) return;

    // FPS throttle
    const elapsed = timestamp - lastFrameTime;
    if (elapsed < APP_CONFIG.FRAME_INTERVAL_MS) return;
    lastFrameTime = timestamp;

    // Feed frame to MediaPipe
    if (handsModel) {
      handsModel.send({ image: videoEl }).catch(() => {});
    }
  }

  animFrameId = requestAnimationFrame(loop);
}

// === HAND RESULTS ===

function onHandsResults(results) {
  // Clear canvas
  clearLandmarkCanvas(landmarkCtx, landmarkCanvasEl.width, landmarkCanvasEl.height);

  if (!results.multiHandLandmarks || results.multiHandLandmarks.length === 0) {
    lastActivePinch = null;
    return;
  }

  // Vẽ landmarks cho mỗi tay
  results.multiHandLandmarks.forEach((landmarks) => {
    drawLandmarks(landmarkCtx, landmarks, landmarkCanvasEl.width, landmarkCanvasEl.height);
  });

  // Chuẩn bị dữ liệu cho gesture detector
  const handsData = results.multiHandLandmarks.map((landmarks, i) => ({
    landmarks,
    handedness: results.multiHandedness?.[i]?.label || 'unknown',
  }));

  // Xử lý cử chỉ
  processGestures(handsData, handleGesture);
}

// === GESTURE HANDLER ===

function handleGesture(gestureName, data = {}) {
  console.log(`[Gesture] ${gestureName}`, data);

  switch (gestureName) {
    // Nhóm 1: Điều khiển gallery
    case 'swipeRight':
      navigate('next');
      break;
    case 'swipeLeft':
      navigate('prev');
      break;
    case 'fist':
      toggleSlideshow();
      break;
    case 'openPalm':
      toggleGrid();
      break;
    case 'pinchIn':
      clearTimeout(pinchZoomDebounce);
      pinchZoomDebounce = setTimeout(() => zoom(-0.2), 50);
      break;
    case 'pinchOut':
      clearTimeout(pinchZoomDebounce);
      pinchZoomDebounce = setTimeout(() => zoom(0.2), 50);
      break;

    // Nhóm 2: Biểu cảm
    case 'twoHandHeart':
    case 'fingerHeart':
    case 'thumbsUp':
    case 'peace':
    case 'okSign':
      triggerEffect(gestureName, data);
      break;
  }

  // Hiển thị label
  if (gestureName !== 'pinchIn' && gestureName !== 'pinchOut') {
    showGestureLabel(gestureName);
  }
}

// === KEYBOARD FALLBACK ===

function handleKeyboard(e) {
  switch (e.key) {
    case 'ArrowRight':
      e.preventDefault();
      navigate('next');
      showGestureLabel('swipeRight');
      break;
    case 'ArrowLeft':
      e.preventDefault();
      navigate('prev');
      showGestureLabel('swipeLeft');
      break;
    case ' ':
      e.preventDefault();
      toggleSlideshow();
      showGestureLabel('fist');
      break;
    case 'g': case 'G':
      toggleGrid();
      showGestureLabel('openPalm');
      break;
    case '+': case '=':
      zoom(0.2);
      break;
    case '-': case '_':
      zoom(-0.2);
      break;
    case '0':
      resetZoom();
      break;
  }
}

// === DRAG & DROP UPLOAD ===

function setupDragDrop() {
  const dropZone = document.getElementById('drop-zone-overlay');
  if (!dropZone) return;

  document.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropZone.classList.add('active');
  });

  document.addEventListener('dragleave', (e) => {
    if (!e.relatedTarget || e.relatedTarget === document.documentElement) {
      dropZone.classList.remove('active');
    }
  });

  document.addEventListener('drop', (e) => {
    e.preventDefault();
    dropZone.classList.remove('active');
    if (e.dataTransfer.files.length > 0) {
      addImages(e.dataTransfer.files);
    }
  });
}

// === START ===

document.addEventListener('DOMContentLoaded', initApp);
