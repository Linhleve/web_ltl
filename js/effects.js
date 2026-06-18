// effects.js - Hiệu ứng overlay animation

// === HEART EXPLOSION (2 tay) ===

function showHeartExplosion() {
  const container = document.getElementById('effects-layer');

  // Tạo SVG trái tim lớn
  const heart = document.createElement('div');
  heart.className = 'effect-heart-explosion';
  heart.innerHTML = `
    <div class="big-heart">
      <svg viewBox="0 0 100 90" xmlns="http://www.w3.org/2000/svg">
        <path d="M50 85 C50 85 5 55 5 30 C5 15 15 5 30 5 C40 5 50 12 50 12 C50 12 60 5 70 5 C85 5 95 15 95 30 C95 55 50 85 50 85Z"
              fill="url(#heartGrad)" />
        <defs>
          <linearGradient id="heartGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" style="stop-color:#ff6b9d"/>
            <stop offset="100%" style="stop-color:#ff1744"/>
          </linearGradient>
        </defs>
      </svg>
    </div>
  `;
  container.appendChild(heart);

  // Confetti màu hồng/đỏ
  if (window.confetti) {
    confetti({
      particleCount: 120,
      spread: 80,
      origin: { y: 0.5, x: 0.5 },
      colors: ['#ff6b9d', '#ff1744', '#ff80ab', '#f50057', '#ff4081', '#ffcdd2'],
      shapes: ['circle', 'square'],
      scalar: 0.9,
    });
  }

  // Tạo thêm tim nhỏ bay lên
  for (let i = 0; i < 8; i++) {
    setTimeout(() => {
      const miniHeart = document.createElement('div');
      miniHeart.className = 'mini-heart-float';
      miniHeart.textContent = '❤️';
      miniHeart.style.left = `${20 + Math.random() * 60}%`;
      miniHeart.style.fontSize = `${16 + Math.random() * 20}px`;
      miniHeart.style.animationDelay = `${Math.random() * 0.5}s`;
      container.appendChild(miniHeart);
      setTimeout(() => miniHeart.remove(), 2000);
    }, i * 100);
  }

  // Xóa sau 2.5 giây
  setTimeout(() => heart.remove(), 2500);
}

// === FINGER HEART (TikTok style) ===

function showFingerHeart(normalizedX, normalizedY) {
  const container = document.getElementById('effects-layer');

  // Chuyển từ tọa độ camera (0-1) sang tọa độ màn hình
  // Camera là ảnh nhỏ ở góc dưới phải
  const cameraEl = document.getElementById('camera-container');
  const camRect = cameraEl.getBoundingClientRect();

  // Vị trí trong camera container
  const screenX = camRect.left + (1 - normalizedX) * camRect.width;
  const screenY = camRect.top + normalizedY * camRect.height;

  // Tạo nhiều tim nhỏ bay lên từ vị trí bàn tay
  for (let i = 0; i < 5; i++) {
    const heart = document.createElement('div');
    heart.className = 'tiktok-heart';
    heart.textContent = '🩷';
    heart.style.left = `${screenX + (Math.random() - 0.5) * 30}px`;
    heart.style.top = `${screenY}px`;
    heart.style.fontSize = `${18 + Math.random() * 14}px`;
    heart.style.animationDelay = `${i * 120}ms`;
    document.body.appendChild(heart);
    setTimeout(() => heart.remove(), 2000);
  }
}

// === THUMBS UP ===

function showThumbsUp() {
  const container = document.getElementById('effects-layer');

  const el = document.createElement('div');
  el.className = 'effect-thumbsup';
  el.textContent = '👍';
  container.appendChild(el);

  // Haptic feedback nếu có
  if (navigator.vibrate) navigator.vibrate([50, 30, 50]);

  setTimeout(() => el.remove(), 1800);
}

// === PEACE / CONFETTI ===

function showPeaceConfetti() {
  if (!window.confetti) return;

  // Bắn từ 2 bên
  const leftConfetti = confetti({
    particleCount: 80,
    angle: 60,
    spread: 55,
    origin: { x: 0, y: 0.6 },
    colors: ['#a8edea', '#fed6e3', '#a18cd1', '#fbc2eb', '#96fbc4', '#f6d365'],
  });

  const rightConfetti = confetti({
    particleCount: 80,
    angle: 120,
    spread: 55,
    origin: { x: 1, y: 0.6 },
    colors: ['#a8edea', '#fed6e3', '#a18cd1', '#fbc2eb', '#96fbc4', '#f6d365'],
  });

  // Icon Peace
  const container = document.getElementById('effects-layer');
  const el = document.createElement('div');
  el.className = 'effect-peace';
  el.innerHTML = '<span class="peace-icon">✌️</span><span class="peace-text">PEACE!</span>';
  container.appendChild(el);
  setTimeout(() => el.remove(), 2000);
}

// === OK / CHECKMARK ===

function showCheckmark() {
  const container = document.getElementById('effects-layer');

  const el = document.createElement('div');
  el.className = 'effect-checkmark';
  el.innerHTML = `
    <div class="check-circle">
      <span class="check-icon">✓</span>
    </div>
    <span class="check-text">Đã chọn!</span>
  `;
  container.appendChild(el);

  setTimeout(() => el.remove(), 2000);
}

// === GESTURE INDICATOR ===

const GESTURE_LABELS = {
  swipeRight:   '→ Ảnh tiếp theo',
  swipeLeft:    '← Ảnh trước',
  fist:         '✊ Dừng/Tiếp tục',
  openPalm:     '🖐 Xem lưới ảnh',
  pinchIn:      '🤏 Thu nhỏ',
  pinchOut:     '🤏 Phóng to',
  twoHandHeart: '🫶 Tim 2 tay',
  fingerHeart:  '🤏❤ Tim ngón tay',
  thumbsUp:     '👍 Tuyệt vời!',
  peace:        '✌ Peace!',
  okSign:       '👌 Đã chọn!',
};

function showGestureLabel(gestureName) {
  const el = document.getElementById('gesture-label');
  if (!el) return;

  el.textContent = GESTURE_LABELS[gestureName] || gestureName;
  el.classList.remove('hidden');
  el.classList.add('visible');

  clearTimeout(el._hideTimer);
  el._hideTimer = setTimeout(() => {
    el.classList.remove('visible');
    el.classList.add('hidden');
  }, 1500);
}

// === DISPATCH ALL EFFECTS ===

function triggerEffect(gestureName, data = {}) {
  showGestureLabel(gestureName);

  switch (gestureName) {
    case 'twoHandHeart':  showHeartExplosion(); break;
    case 'fingerHeart':   showFingerHeart(data.x || 0.5, data.y || 0.5); break;
    case 'thumbsUp':      showThumbsUp(); break;
    case 'peace':         showPeaceConfetti(); break;
    case 'okSign':
      selectCurrentImage();
      showCheckmark();
      break;
  }
}
