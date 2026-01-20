const video = document.getElementById("video");
const canvas = document.getElementById("canvas");
const startBtn = document.getElementById("startBtn");
const snapBtn = document.getElementById("snapBtn");
const saveBtn = document.getElementById("saveBtn");
const statusEl = document.getElementById("status");
const countdownEl = document.getElementById("countdown");

let photos = [];

const canvases = [
  document.getElementById("canvas1"),
  document.getElementById("canvas2"),
  document.getElementById("canvas3"),
];


const fs = require("fs");
const path = require("path");

let stream = null;
let lastImageDataURL = null;

function setStatus(msg) {
  statusEl.textContent = msg;
}
startBtn.addEventListener("click", async () => {
  try {
    stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
    video.srcObject = stream;
    snapBtn.disabled = false;
    setStatus("Camera started");
  } catch (err) {
    console.error(err);
    setStatus("Failed to access camera. Check permissions.");
  }
});

snapBtn.addEventListener("click", async () => {
  if (!stream) {
    setStatus("Start the camera first.");
    return;
  }

  snapBtn.disabled = true;
  saveBtn.disabled = true;
  photos = [];

  setStatus("Get ready... Taking 3 photos 📸");

  for (let shot = 0; shot < 3; shot++) {
    await runCountdown(3);

    const imgData = captureSquareFrame(canvases[shot]); // ✅ draw to canvas1/2/3
    photos.push(imgData);

    setStatus(`Captured photo ${shot + 1}/3`);
    await sleep(500);
  }

  setStatus("Done! You can now save the photo strip ✅");
  saveBtn.disabled = false;
  snapBtn.disabled = false;
});



saveBtn.addEventListener("click", () => {
  // Ensure all 3 canvases have content
  const allCaptured = canvases.every((c) => c.width > 0 && c.height > 0);
  if (!allCaptured) {
    setStatus("Take 3 photos first.");
    return;
  }

  const stripDataUrl = buildPhotoStripDataURL(canvases, {
    gap: 22,
    pad: 26,
    footer: 120,
    bg: "#ffffff",
    // maxWidth: 900, // optional: set if you want consistent final width
  });

  const photosDir = path.join(__dirname, "photos");
  if (!fs.existsSync(photosDir)) fs.mkdirSync(photosDir);

  const base64Data = stripDataUrl.replace(/^data:image\/png;base64,/, "");
  const buffer = Buffer.from(base64Data, "base64");

  const filename = `photostrip-${Date.now()}.png`;
  const filepath = path.join(photosDir, filename);

  fs.writeFileSync(filepath, buffer);

  setStatus(`Saved photo strip ✅ ${filepath}`);
});



const { ipcRenderer } = require("electron");

window.addEventListener("DOMContentLoaded", () => {
  const closeBtn = document.getElementById("closeBtn");
  const minBtn = document.getElementById("minBtn");

  if (minBtn) {
    minBtn.addEventListener("click", () => ipcRenderer.send("window:minimize"));
  }

  if (closeBtn) {
    closeBtn.addEventListener("click", () => ipcRenderer.send("window:close"));
  }
});

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function runCountdown(seconds = 3) {
  for (let i = seconds; i >= 1; i--) {
    countdownEl.textContent = i;
    await sleep(1000);
  }
  countdownEl.textContent = "";
}

function captureSquareFrame(targetCanvas) {
  const ctx = targetCanvas.getContext("2d");

  const videoWidth = video.videoWidth;
  const videoHeight = video.videoHeight;

  // square center-crop
  const size = Math.min(videoWidth, videoHeight);
  const sx = (videoWidth - size) / 2;
  const sy = (videoHeight - size) / 2;

  // set actual canvas resolution to square
  targetCanvas.width = size;
  targetCanvas.height = size;

  // draw frame into THAT canvas
  ctx.drawImage(video, sx, sy, size, size, 0, 0, size, size);

  return targetCanvas.toDataURL("image/png");
}

function buildPhotoStripDataURL(canvases, opts = {}) {
  const {
    gap = 24,          // spacing between photos
    pad = 28,          // white padding around strip
    footer = 110,      // extra white space at bottom (polaroid feel)
    bg = "#ffffff",    // background color
    maxWidth = null,   // optionally scale output width (e.g. 900)
  } = opts;

  // Use the first canvas as base size (all shots should match)
  const w = canvases[0].width;
  const h = canvases[0].height;

  // Total strip size (3 photos stacked)
  const stripW = w + pad * 2;
  const stripH = (h * 3) + (gap * 2) + (pad * 2) + footer;

  // Offscreen canvas (not shown in UI)
  const stripCanvas = document.createElement("canvas");
  stripCanvas.width = stripW;
  stripCanvas.height = stripH;

  const ctx = stripCanvas.getContext("2d");

  // Background
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, stripW, stripH);

  // Draw the 3 captured canvases
  let y = pad;
  for (let i = 0; i < 3; i++) {
    // Draw image area
    ctx.drawImage(canvases[i], pad, y, w, h);
    y += h + gap;
  }

  // Optional: add a tiny caption (comment out if you don’t want)
  ctx.fillStyle = "#111";
  ctx.font = "28px Arial";
  ctx.fillText("Photobooth", pad, stripH - 55);

  // Optional: scale output down/up to maxWidth
  if (maxWidth && stripW !== maxWidth) {
    const scale = maxWidth / stripW;
    const scaled = document.createElement("canvas");
    scaled.width = Math.round(stripW * scale);
    scaled.height = Math.round(stripH * scale);

    const sctx = scaled.getContext("2d");
    sctx.drawImage(stripCanvas, 0, 0, scaled.width, scaled.height);

    return scaled.toDataURL("image/png");
  }

  return stripCanvas.toDataURL("image/png");
}

