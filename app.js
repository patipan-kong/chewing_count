const video = document.getElementById('video');
const countEl = document.getElementById('count');
const startBtn = document.getElementById('start');
const stopBtn = document.getElementById('stop');

let camera = null;
let faceMesh = null;
let chewCount = 0;
let mouthOpen = false;
let running = false;

function updateCount() { countEl.textContent = 'นับ: ' + chewCount; }

function setupFaceMesh() {
  faceMesh = new FaceMesh({locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/face_mesh/${file}`});
  faceMesh.setOptions({maxNumFaces:1, refineLandmarks:true, minDetectionConfidence:0.5, minTrackingConfidence:0.5});
  faceMesh.onResults(onResults);
}

function startCamera() {
  if (!faceMesh) setupFaceMesh();
  camera = new Camera(video, {
    onFrame: async () => { if (running) await faceMesh.send({image: video}); },
    width: 640,
    height: 480,
    facingMode: 'user'
  });
  camera.start();
}

function stopCamera() {
  running = false;
  if (camera && camera.stop) camera.stop();
}

function onResults(results) {
  if (!results.multiFaceLandmarks || results.multiFaceLandmarks.length === 0) return;
  const lm = results.multiFaceLandmarks[0];
  const u = lm[13];
  const l = lm[14];
  const chin = lm[152];
  const faceTop = lm[10];
  const faceHeight = Math.abs(chin.y - faceTop.y) || 0.001;
  const mouthDist = Math.abs(l.y - u.y);
  const norm = mouthDist / faceHeight;
  const openThreshold = 0.035;
  const closeThreshold = 0.02;
  if (!mouthOpen && norm > openThreshold) mouthOpen = true;
  if (mouthOpen && norm < closeThreshold) {
    chewCount += 1;
    updateCount();
    mouthOpen = false;
  }
}

startBtn.addEventListener('click', async () => {
  if (running) return;
  try {
    running = true;
    chewCount = 0;
    updateCount();
    startBtn.disabled = true;
    stopBtn.disabled = false;
    startCamera();
  } catch (e) {
    alert('ไม่สามารถเปิดกล้องได้: ' + (e.message || e));
  }
});

stopBtn.addEventListener('click', () => {
  stopCamera();
  startBtn.disabled = false;
  stopBtn.disabled = true;
});
