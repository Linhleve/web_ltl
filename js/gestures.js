// gestures.js - Nhận diện tất cả cử chỉ tay

const COOLDOWNS = {
  swipeRight:    800,
  swipeLeft:     800,
  fist:          1000,
  openPalm:      1000,
  pinchIn:       600,
  pinchOut:      600,
  twoHandHeart:  2000,
  fingerHeart:   1500,
  thumbsUp:      1000,
  peace:         1000,
  okSign:        1000,
};

const lastGestureTime = {};
const swipeHistory = [];         // Theo dõi wrist X theo thời gian
const SWIPE_WINDOW_MS = 500;
const SWIPE_THRESHOLD_PX = 0.12; // Normalized units (~12% of frame width)

// === UTILITY FUNCTIONS ===

function dist2D(a, b) {
  return Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2);
}

function isFingerExtended(landmarks, fingerTipIdx, fingerPipIdx) {
  return landmarks[fingerTipIdx].y < landmarks[fingerPipIdx].y;
}

function isFingerCurled(landmarks, fingerTipIdx, fingerMcpIdx) {
  return landmarks[fingerTipIdx].y > landmarks[fingerMcpIdx].y;
}

function canTrigger(gestureName) {
  const now = Date.now();
  const last = lastGestureTime[gestureName] || 0;
  if (now - last >= (COOLDOWNS[gestureName] || 800)) {
    lastGestureTime[gestureName] = now;
    return true;
  }
  return false;
}

// === NHÓM 1: CỬ CHỈ ĐIỀU KHIỂN GALLERY ===

function detectFist(landmarks) {
  // Tất cả 4 ngón (trỏ, giữa, áp út, út) gập xuống dưới MCP
  const fingers = [
    [8, 5],   // Ngón trỏ: tip vs MCP
    [12, 9],  // Ngón giữa
    [16, 13], // Ngón áp út
    [20, 17], // Ngón út
  ];
  return fingers.every(([tip, mcp]) =>
    landmarks[tip].y > landmarks[mcp].y + 0.02
  );
}

function detectOpenPalm(landmarks) {
  // Tất cả 5 ngón duỗi ra
  const fingers = [
    [8, 6],   // Ngón trỏ: tip vs PIP
    [12, 10],
    [16, 14],
    [20, 18],
    [4, 3],   // Ngón cái: tip vs IP
  ];
  const allExtended = fingers.every(([tip, pip]) =>
    landmarks[tip].y < landmarks[pip].y
  );
  // Các đầu ngón cách xa nhau (tay xòe, không chụm)
  const spreadCheck = dist2D(landmarks[4], landmarks[20]) > 0.25;
  return allExtended && spreadCheck;
}

function detectPinch(landmarks) {
  const thumbTip  = landmarks[4];
  const indexTip  = landmarks[8];
  return dist2D(thumbTip, indexTip) < 0.06;
}

function getPinchDistance(landmarks) {
  return dist2D(landmarks[4], landmarks[8]);
}

// === NHÓM 2: CỬ CHỈ BIỂU CẢM ===

function detectThumbsUp(landmarks) {
  // Ngón cái duỗi lên cao, 4 ngón còn lại gập
  const thumbUp = landmarks[4].y < landmarks[3].y &&
                  landmarks[4].y < landmarks[0].y; // Thumb tip cao hơn wrist
  const fingers = [
    [8, 5],
    [12, 9],
    [16, 13],
    [20, 17],
  ];
  const othersCurled = fingers.every(([tip, mcp]) =>
    landmarks[tip].y > landmarks[mcp].y
  );
  // Ngón cái hướng lên rõ ràng (tip cao hơn MCP đủ nhiều)
  const clearUp = landmarks[3].y - landmarks[4].y > 0.06;
  return thumbUp && othersCurled && clearUp;
}

function detectPeaceV(landmarks) {
  // Ngón trỏ + giữa duỗi, ngón áp út + út gập
  const indexExt  = landmarks[8].y < landmarks[6].y;
  const middleExt = landmarks[12].y < landmarks[10].y;
  const ringCurled = landmarks[16].y > landmarks[14].y;
  const pinkyCurled = landmarks[20].y > landmarks[18].y;
  // Và ngón cái không duỗi thẳng
  const thumbCurled = dist2D(landmarks[4], landmarks[5]) < 0.12;
  return indexExt && middleExt && ringCurled && pinkyCurled;
}

function detectOKSign(landmarks) {
  // Ngón cái + ngón trỏ tạo vòng tròn, 3 ngón còn lại duỗi
  const pinchDist = dist2D(landmarks[4], landmarks[8]);
  const middleExt = landmarks[12].y < landmarks[10].y;
  const ringExt   = landmarks[16].y < landmarks[14].y;
  const pinkyExt  = landmarks[20].y < landmarks[18].y;
  return pinchDist < 0.07 && middleExt && ringExt && pinkyExt;
}

function detectFingerHeart(landmarks) {
  // Ngón cái + ngón trỏ chụm thành hình tim nhỏ (Hàn Quốc style)
  // Đặc trưng: thumb tip gần index middle joint, cả 2 giao nhau
  const thumbTip  = landmarks[4];
  const indexTip  = landmarks[8];
  const indexPip  = landmarks[7]; // Ngón trỏ PIP (giữa)

  // Thumb và index tip gần nhau
  const close = dist2D(thumbTip, indexPip) < 0.07;

  // Thumb tip và index tip tạo góc nhất định (không hoàn toàn giống OK)
  const thumbIndexClose = dist2D(thumbTip, indexTip) < 0.09;
  const thumbAboveIndex = thumbTip.y < indexTip.y; // Ngón cái ở trên

  // Ngón giữa, áp út, út có thể gập hoặc duỗi
  const notOK = !(detectOKSign(landmarks)); // Phân biệt với OK sign

  return (close || thumbIndexClose) && thumbAboveIndex;
}

// === SWIPE DETECTION ===

let prevWristX = null;
let swipeStartX = null;
let swipeStartTime = null;
let lastSwipeDir = null;

function detectSwipe(landmarks) {
  const wrist = landmarks[0];
  const now = Date.now();

  if (prevWristX === null) {
    prevWristX = wrist.x;
    swipeStartX = wrist.x;
    swipeStartTime = now;
    return null;
  }

  const delta = wrist.x - swipeStartX;
  const elapsed = now - swipeStartTime;

  if (elapsed > SWIPE_WINDOW_MS) {
    swipeStartX = wrist.x;
    swipeStartTime = now;
    prevWristX = wrist.x;
    return null;
  }

  // Phát hiện swipe khi delta đủ lớn trong cửa sổ thời gian
  if (Math.abs(delta) > SWIPE_THRESHOLD_PX && elapsed > 100) {
    const dir = delta > 0 ? 'right' : 'left';
    swipeStartX = wrist.x;
    swipeStartTime = now;
    prevWristX = wrist.x;
    return dir;
  }

  prevWristX = wrist.x;
  return null;
}

// === PINCH TRACKING ===
let lastPinchDist = null;

function detectPinchGesture(landmarks) {
  const isPinching = detectPinch(landmarks);
  const dist = getPinchDistance(landmarks);

  if (!isPinching) {
    lastPinchDist = null;
    return null;
  }

  if (lastPinchDist === null) {
    lastPinchDist = dist;
    return null;
  }

  const delta = dist - lastPinchDist;
  lastPinchDist = dist;

  if (Math.abs(delta) > 0.01) {
    return delta > 0 ? 'pinchOut' : 'pinchIn';
  }
  return null;
}

// === TWO HAND HEART ===
// Cần 2 bộ landmarks từ 2 tay

function detectTwoHandHeart(handsData) {
  if (!handsData || handsData.length < 2) return false;

  const [hand1, hand2] = handsData;
  const lm1 = hand1.landmarks;
  const lm2 = hand2.landmarks;

  // Ngón cái + ngón trỏ của 2 tay tiếp xúc/gần nhau
  // Hình tim 2 tay: 2 ngón cái chạm nhau ở đỉnh, 2 ngón trỏ cong thành 2 nửa tim
  const thumbDist = dist2D(lm1[4], lm2[4]);
  const indexDist = dist2D(lm1[8], lm2[8]);

  // Thumb tips gần nhau (đỉnh tim)
  const thumbsClose = thumbDist < 0.12;
  // Index tips cách nhau (2 nửa tim mở ra)
  const indexesApart = indexDist > 0.15;

  // Wrist của 2 tay ở dưới thumb
  const wrist1BelowThumb = lm1[0].y > lm1[4].y;
  const wrist2BelowThumb = lm2[0].y > lm2[4].y;

  return thumbsClose && indexesApart && wrist1BelowThumb && wrist2BelowThumb;
}

// === MAIN GESTURE PROCESSOR ===

function processGestures(handsData, onGesture) {
  if (!handsData || handsData.length === 0) {
    lastPinchDist = null;
    prevWristX = null;
    return;
  }

  // Xử lý tay đầu tiên
  const landmarks = handsData[0].landmarks;

  // --- Nhóm 1: Điều khiển gallery ---

  // Swipe (kiểm tra trước, vì ưu tiên cao)
  const swipeDir = detectSwipe(landmarks);
  if (swipeDir === 'right' && canTrigger('swipeRight')) {
    onGesture('swipeRight');
    return;
  }
  if (swipeDir === 'left' && canTrigger('swipeLeft')) {
    onGesture('swipeLeft');
    return;
  }

  // Fist
  if (detectFist(landmarks) && canTrigger('fist')) {
    onGesture('fist');
    return;
  }

  // Open palm
  if (detectOpenPalm(landmarks) && canTrigger('openPalm')) {
    onGesture('openPalm');
    return;
  }

  // Pinch zoom
  const pinchResult = detectPinchGesture(landmarks);
  if (pinchResult && canTrigger(pinchResult)) {
    onGesture(pinchResult);
    return;
  }

  // --- Nhóm 2: Biểu cảm ---

  // Two-hand heart (ưu tiên check 2 tay trước)
  if (detectTwoHandHeart(handsData) && canTrigger('twoHandHeart')) {
    onGesture('twoHandHeart');
    return;
  }

  // OK sign (kiểm tra trước finger heart để tránh nhầm)
  if (detectOKSign(landmarks) && canTrigger('okSign')) {
    onGesture('okSign');
    return;
  }

  // Thumbs up
  if (detectThumbsUp(landmarks) && canTrigger('thumbsUp')) {
    onGesture('thumbsUp');
    return;
  }

  // Peace/V
  if (detectPeaceV(landmarks) && canTrigger('peace')) {
    onGesture('peace');
    return;
  }

  // Finger heart (sau OK sign)
  if (detectFingerHeart(landmarks) && canTrigger('fingerHeart')) {
    const tip = landmarks[8]; // Ngón trỏ tip làm vị trí hiệu ứng
    onGesture('fingerHeart', { x: tip.x, y: tip.y });
    return;
  }
}
