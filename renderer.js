const video = document.getElementById("video");
const canvas = document.getElementById("canvas");
const startBtn = document.getElementById("startBtn");
const snapBtn = document.getElementById("snapBtn");
const saveBtn = document.getElementById("saveBtn");
const statusEl = document.getElementById("status");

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
    setStatus("Camera started ✅");
  } catch (err) {
    console.error(err);
    setStatus("Failed to access camera. Check permissions.");
  }
});

snapBtn.addEventListener("click", () => {
  const ctx = canvas.getContext("2d");

  // match canvas size to actual video frame
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;

  ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
  lastImageDataURL = canvas.toDataURL("image/png");
  saveBtn.disabled = false;

  setStatus("Photo captured 📸");
});

saveBtn.addEventListener("click", () => {
  if (!lastImageDataURL) return;

  // Convert base64 dataURL to Buffer
  const base64Data = lastImageDataURL.replace(/^data:image\/png;base64,/, "");
  const buffer = Buffer.from(base64Data, "base64");

  // Save in a local "photos" folder next to your app
  const photosDir = path.join(__dirname, "photos");
  if (!fs.existsSync(photosDir)) fs.mkdirSync(photosDir);

  const filename = `photo-${Date.now()}.png`;
  const filepath = path.join(photosDir, filename);

  fs.writeFileSync(filepath, buffer);

  setStatus(`Saved ✅ ${filepath}`);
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


