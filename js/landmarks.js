// landmarks.js - Vẽ skeleton tay lên canvas overlay

const HAND_CONNECTIONS = [
  [0,1],[1,2],[2,3],[3,4],       // Ngón cái
  [0,5],[5,6],[6,7],[7,8],       // Ngón trỏ
  [0,9],[9,10],[10,11],[11,12],  // Ngón giữa
  [0,13],[13,14],[14,15],[15,16],// Ngón áp út
  [0,17],[17,18],[18,19],[19,20],// Ngón út
  [5,9],[9,13],[13,17]           // Lòng bàn tay
];

const LANDMARK_COLORS = {
  wrist:     '#00f5ff',
  thumb:     '#ff6b9d',
  index:     '#a8ff78',
  middle:    '#78c5ff',
  ring:      '#ffdb4d',
  pinky:     '#ff9a3c'
};

function getFingerColor(index) {
  if (index === 0) return LANDMARK_COLORS.wrist;
  if (index <= 4) return LANDMARK_COLORS.thumb;
  if (index <= 8) return LANDMARK_COLORS.index;
  if (index <= 12) return LANDMARK_COLORS.middle;
  if (index <= 16) return LANDMARK_COLORS.ring;
  return LANDMARK_COLORS.pinky;
}

function drawLandmarks(ctx, landmarks, canvasWidth, canvasHeight) {
  if (!landmarks || landmarks.length === 0) return;

  // Vẽ đường nối (connections)
  ctx.lineWidth = 2.5;
  ctx.shadowBlur = 6;
  HAND_CONNECTIONS.forEach(([a, b]) => {
    const pa = landmarks[a];
    const pb = landmarks[b];
    if (!pa || !pb) return;

    const x1 = pa.x * canvasWidth;
    const y1 = pa.y * canvasHeight;
    const x2 = pb.x * canvasWidth;
    const y2 = pb.y * canvasHeight;

    const gradient = ctx.createLinearGradient(x1, y1, x2, y2);
    gradient.addColorStop(0, getFingerColor(a) + 'cc');
    gradient.addColorStop(1, getFingerColor(b) + 'cc');
    ctx.strokeStyle = gradient;
    ctx.shadowColor = getFingerColor(a);
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  });

  // Vẽ các điểm landmark
  ctx.shadowBlur = 10;
  landmarks.forEach((lm, i) => {
    const x = lm.x * canvasWidth;
    const y = lm.y * canvasHeight;
    const color = getFingerColor(i);

    ctx.shadowColor = color;
    ctx.fillStyle = color;
    ctx.beginPath();
    // Điểm đặc biệt: fingertips (4,8,12,16,20) to hơn
    const radius = [4, 8, 12, 16, 20].includes(i) ? 5 : 3;
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();

    // Vòng ngoài sáng
    ctx.strokeStyle = 'rgba(255,255,255,0.6)';
    ctx.lineWidth = 1;
    ctx.stroke();
  });

  ctx.shadowBlur = 0;
}

function clearLandmarkCanvas(ctx, width, height) {
  ctx.clearRect(0, 0, width, height);
}
