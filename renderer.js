// 1) DOM
const el = {
  video: document.getElementById("video"),
  startBtn: document.getElementById("startBtn"),
  snapBtn: document.getElementById("snapBtn"),
  saveBtn: document.getElementById("saveBtn"),
  status: document.getElementById("status"),
  canvases: [
    document.getElementById("canvas1"),
    document.getElementById("canvas2"),
    document.getElementById("canvas3"),
  ],
  countdownOverlay: document.getElementById("countdownOverlay"),
  countdownText: document.getElementById("countdownText"),
  minBtn: document.getElementById("minBtn"),
  closeBtn: document.getElementById("closeBtn"),
  filterSelect: document.getElementById("filterSelect"),
};

el.filterSelect?.addEventListener("change", (e) => {
  currentFilter = e.target.value;
  applyPreviewFilter();
  setStatus(`Filter selected: ${currentFilter}`);
});


let stream = null;
let photos = [];
let currentFilter = "none";


const fs = require("fs");
const path = require("path");
const { ipcRenderer } = require("electron");

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const setStatus = (msg) => (el.status.textContent = msg);

// 2) Camera
async function startCamera() {
  if (stream) {
    stream.getTracks().forEach((track) => track.stop());
  }

  stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
  el.video.srcObject = stream;
  applyPreviewFilter();
  el.snapBtn.disabled = false;
  setStatus("Camera started");
}

// 3) Countdown overlay
async function runCountdown(seconds = 3) {
  el.countdownOverlay.classList.remove("hidden");
  for (let i = seconds; i >= 1; i--) {
    el.countdownText.textContent = String(i);
    await sleep(1000);
  }
  el.countdownOverlay.classList.add("hidden");
  el.countdownText.textContent = "";
}

function applyPreviewFilter() {
  el.video.style.filter = getFilterStyle(currentFilter);
}

function getFilterStyle(filterName) {
  switch (filterName) {
    case "grayscale":
      return "grayscale(100%)";
    case "sepia":
      return "sepia(100%)";
    case "vintage":
      return "sepia(45%) contrast(110%) brightness(95%) saturate(85%)";
    case "cool":
      return "contrast(105%) saturate(110%) hue-rotate(8deg)";
    case "warm":
      return "sepia(25%) saturate(120%) brightness(102%)";
    case "contrast":
      return "contrast(140%) saturate(115%)";
    case "none":
    default:
      return "none";
  }
}
// 4) Capture (square crop into a target canvas)
function captureSquareFrame(targetCanvas) {
  const ctx = targetCanvas.getContext("2d");

  const vw = el.video.videoWidth;
  const vh = el.video.videoHeight;

  if (!vw || !vh) {
    setStatus("Camera is not ready yet.");
    return null;
  }

  const size = Math.min(vw, vh);
  const sx = (vw - size) / 2;
  const sy = (vh - size) / 2;

  targetCanvas.width = size;
  targetCanvas.height = size;

  ctx.save();

  ctx.filter = getFilterStyle(currentFilter);

  ctx.translate(size, 0);
  ctx.scale(-1, 1);
  ctx.drawImage(el.video, sx, sy, size, size, 0, 0, size, size);

  ctx.restore();

  return targetCanvas.toDataURL("image/png");
}


// 5) Compose strip
function buildPhotoStripDataURL(canvases, opts = {}) {
  const { gap = 22, pad = 26, footer = 120, bg = "#fff" } = opts;

  const w = canvases[0].width;
  const h = canvases[0].height;

  const stripW = w + pad * 2;
  const stripH = (h * 3) + (gap * 2) + (pad * 2) + footer;

  const strip = document.createElement("canvas");
  strip.width = stripW;
  strip.height = stripH;

  const ctx = strip.getContext("2d");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, stripW, stripH);

  let y = pad;
  canvases.forEach((c) => {
    ctx.drawImage(c, pad, y, w, h);
    y += h + gap;
  });

  ctx.fillStyle = "#111";
  ctx.font = "28px Arial";
  ctx.fillText("⋆｡𖦹°⭒˚｡⋆", pad, stripH - 55);

  return strip.toDataURL("image/png");
}

// 6) Save
function saveStrip() {
  const allCaptured = el.canvases.every((c) => c.width > 0 && c.height > 0);
  if (!allCaptured) return setStatus("Take 3 photos first.");

  const stripDataUrl = buildPhotoStripDataURL(el.canvases);

  const photosDir = path.join(__dirname, "photos");
  if (!fs.existsSync(photosDir)) fs.mkdirSync(photosDir);

  const base64 = stripDataUrl.replace(/^data:image\/png;base64,/, "");
  fs.writeFileSync(path.join(photosDir, `photostrip-${Date.now()}.png`), Buffer.from(base64, "base64"));

  setStatus("Saved photo strip ✅");
}

// 7) Burst
async function take3Photos() {
  if (!stream) return setStatus("Start the camera first.");

  el.snapBtn.disabled = true;
  el.saveBtn.disabled = true;
  photos = [];

  for (let shot = 0; shot < 3; shot++) {
    await runCountdown(3);
    photos.push(captureSquareFrame(el.canvases[shot]));
    setStatus(`Captured photo ${shot + 1}/3`);
    await sleep(500);
  }

  el.saveBtn.disabled = false;
  el.snapBtn.disabled = false;
  setStatus("Done! You can now save ✅");
}

// 8) Events
el.startBtn.addEventListener("click", () => startCamera().catch((e) => (console.error(e), setStatus("Camera failed"))));
el.snapBtn.addEventListener("click", () => take3Photos());
el.saveBtn.addEventListener("click", () => saveStrip());

window.addEventListener("DOMContentLoaded", () => {
  el.minBtn?.addEventListener("click", () => ipcRenderer.send("window:minimize"));
  el.closeBtn?.addEventListener("click", () => ipcRenderer.send("window:close"));
});
