const PORT_KEYS = {
  LOGS: "encore_live_v2_logs",
  DEVICE_ID: "encore_live_v2_device_id",
  DEVICE_VISITS: "encore_live_v2_device_visits",
  THEME: "encore_live_v2_theme"
};

const PALETTE_LIST = ["day", "amber", "midnight"];
const GH_HANDLE = "Encorethegoat";

function nowIST(d = new Date()) {
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: true
  }).format(d);
}

function getDeviceTag() {
  let tag = localStorage.getItem(PORT_KEYS.DEVICE_ID);
  if (!tag) {
    tag = `DEV-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;
    localStorage.setItem(PORT_KEYS.DEVICE_ID, tag);
  }
  return tag;
}

function inspectDevice() {
  const ua = navigator.userAgent || "";
  const isTablet = /iPad|Tablet/i.test(ua);
  const isMobile = /Android|iPhone|iPod|Mobile/i.test(ua);
  const kind = isTablet ? "Tablet" : isMobile ? "Mobile" : "Desktop";

  let os = "Unknown OS";
  if (/Windows/i.test(ua)) os = "Windows";
  else if (/Android/i.test(ua)) os = "Android";
  else if (/iPhone|iPad|iPod/i.test(ua)) os = "iOS";
  else if (/Linux/i.test(ua)) os = "Linux";
  else if (/Mac OS X/i.test(ua)) os = "macOS";

  let browser = "Browser";
  if (/Edg\//i.test(ua)) browser = "Edge";
  else if (/OPR\//i.test(ua)) browser = "Opera";
  else if (/Chrome\//i.test(ua) && !/Chromium/i.test(ua)) browser = "Chrome";
  else if (/Firefox\//i.test(ua)) browser = "Firefox";
  else if (/Safari\//i.test(ua) && !/Chrome\//i.test(ua)) browser = "Safari";

  const screen = `${window.screen?.width || 0}x${window.screen?.height || 0}`;
  return {
    deviceOs: `${kind} / ${os}`,
    browserScreen: `${browser} (${screen})`
  };
}

async function lookupGeo() {
  try {
    const res = await fetch("https://ipapi.co/json/");
    if (!res.ok) return { ip: "N/A", place: "Local" };
    const data = await res.json();
    const place = [data.city, data.region].filter(Boolean).join(", ") || "Local";
    return { ip: data.ip || "N/A", place };
  } catch (_) {
    return { ip: "N/A", place: "Local" };
  }
}

async function trackVisit(noteTag = "") {
  const deviceId = getDeviceTag();
  const prev = Number(localStorage.getItem(PORT_KEYS.DEVICE_VISITS) || "0");
  const next = prev + 1;
  localStorage.setItem(PORT_KEYS.DEVICE_VISITS, String(next));

  const visitCounterEl = document.getElementById("local-visit-count");
  if (visitCounterEl) visitCounterEl.textContent = String(next);

  const dev = inspectDevice();
  const geo = await lookupGeo();

  const row = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    visitedAtIST: nowIST(new Date()),
    deviceOs: noteTag ? `${dev.deviceOs} (${noteTag})` : dev.deviceOs,
    browserScreen: dev.browserScreen,
    ip: geo.ip,
    place: geo.place,
    deviceId,
    visitCount: next
  };

  let logs = [];
  try {
    logs = JSON.parse(localStorage.getItem(PORT_KEYS.LOGS) || "[]");
  } catch (_) {
    logs = [];
  }
  logs.unshift(row);
  localStorage.setItem(PORT_KEYS.LOGS, JSON.stringify(logs));
}

function setupPalette() {
  const btn = document.getElementById("theme-cycle-btn");
  let idx = PALETTE_LIST.indexOf(localStorage.getItem(PORT_KEYS.THEME) || "day");
  if (idx < 0) idx = 0;

  const applyPalette = (mode) => {
    document.body.classList.remove("theme-amber", "theme-midnight");
    if (mode === "amber") document.body.classList.add("theme-amber");
    if (mode === "midnight") document.body.classList.add("theme-midnight");
    if (btn) btn.textContent = `PALETTE: ${mode.toUpperCase()}`;
    localStorage.setItem(PORT_KEYS.THEME, mode);
  };

  applyPalette(PALETTE_LIST[idx]);

  if (btn) {
    btn.addEventListener("click", () => {
      idx = (idx + 1) % PALETTE_LIST.length;
      applyPalette(PALETTE_LIST[idx]);
    });
  }
}

function setupClock() {
  const clockEl = document.getElementById("live-ist");
  const yearEl = document.getElementById("year-now");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  const tick = () => {
    if (clockEl) clockEl.textContent = `IST ${nowIST(new Date())}`;
  };
  tick();
  setInterval(tick, 1000);
}

async function loadGitHub() {
  const reposEl = document.getElementById("gh-repo-count");
  const followersEl = document.getElementById("gh-follower-count");
  if (!reposEl && !followersEl) return;

  try {
    const res = await fetch(`https://api.github.com/users/${encodeURIComponent(GH_HANDLE)}`);
    if (!res.ok) return;
    const data = await res.json();
    if (reposEl && typeof data.public_repos === "number") {
      reposEl.textContent = String(data.public_repos);
    }
    if (followersEl && typeof data.followers === "number") {
      followersEl.textContent = String(data.followers);
    }
  } catch (_) {
    // Keep defaults if offline or rate-limited
  }
}

document.addEventListener("DOMContentLoaded", () => {
  setupClock();
  setupPalette();
  loadGitHub();
  trackVisit("");
});
