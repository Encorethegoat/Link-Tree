const ADMIN_KEYS = {
  LOGS: "encore_live_v2_logs",
  DEVICE_VISITS: "encore_live_v2_device_visits",
  NOTES: "encore_live_v2_notes",
  PASSCODE: "encore_live_v2_pass_hash"
};

// Default passcode is encore123; stored as a simple hash in localStorage if customized.
function hashPass(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16);
}

const DEFAULT_PASS_HASH = hashPass("encore123");

function getCurrentPassHash() {
  return localStorage.getItem(ADMIN_KEYS.PASSCODE) || DEFAULT_PASS_HASH;
}

function esc(str) {
  return String(str ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function getLogs() {
  try {
    return JSON.parse(localStorage.getItem(ADMIN_KEYS.LOGS) || "[]");
  } catch (_) {
    return [];
  }
}

function setLogs(arr) {
  localStorage.setItem(ADMIN_KEYS.LOGS, JSON.stringify(arr));
}

function getNotes() {
  try {
    return JSON.parse(localStorage.getItem(ADMIN_KEYS.NOTES) || "[]");
  } catch (_) {
    return [];
  }
}

function setNotes(arr) {
  localStorage.setItem(ADMIN_KEYS.NOTES, JSON.stringify(arr));
}

function switchSection(name) {
  document.querySelectorAll(".tab-trigger").forEach((btn) => {
    btn.classList.toggle("is-active", btn.getAttribute("data-section") === name);
  });
  document.querySelectorAll(".sec-panel").forEach((panel) => {
    panel.classList.toggle("is-active", panel.id === `sec-${name}`);
  });
}

function renderAdmin() {
  const logs = getLogs();
  const notes = getNotes();
  const uniqueDevices = new Set(logs.map((item) => item.deviceId));

  const kpiVisits = document.getElementById("kpi-visits");
  const kpiDevices = document.getElementById("kpi-devices");
  const kpiNotes = document.getElementById("kpi-notes");

  if (kpiVisits) kpiVisits.textContent = String(logs.length);
  if (kpiDevices) kpiDevices.textContent = String(uniqueDevices.size);
  if (kpiNotes) kpiNotes.textContent = String(notes.length);

  const filterVal = (document.getElementById("log-filter")?.value || "").trim().toLowerCase();
  const tbody = document.getElementById("admin-logs-body");
  if (tbody) {
    const visibleRows = filterVal
      ? logs.filter((r) =>
          [r.visitedAtIST, r.deviceOs, r.browserScreen, r.ip, r.place, r.deviceId]
            .join(" ")
            .toLowerCase()
            .includes(filterVal)
        )
      : logs;

    if (visibleRows.length === 0) {
      tbody.innerHTML = '<tr><td colspan="6" class="empty-td">No visits logged yet.</td></tr>';
    } else {
      tbody.innerHTML = visibleRows
        .map(
          (r, i) => `
          <tr>
            <td>${visibleRows.length - i}</td>
            <td>${esc(r.visitedAtIST)}</td>
            <td>${esc(r.deviceOs)}</td>
            <td>${esc(r.browserScreen)}</td>
            <td>${esc(r.ip)}<br /><small>${esc(r.place)}</small></td>
            <td>${esc(r.deviceId)}<br /><small>Visit #${esc(r.visitCount)}</small></td>
          </tr>
        `
        )
        .join("");
    }
  }

  const notesList = document.getElementById("admin-notes-list");
  if (notesList) {
    if (notes.length === 0) {
      notesList.innerHTML = '<li class="empty-td">No notes yet.</li>';
    } else {
      notesList.innerHTML = notes
        .map(
          (n) => `
          <li class="note-row">
            <div>
              <span>${esc(n.text)}</span>
              <span class="note-stamp">${esc(n.time)}</span>
            </div>
            <button type="button" class="retro-btn retro-btn--sm retro-btn--berry rm-note" data-id="${esc(n.id)}">DEL</button>
          </li>
        `
        )
        .join("");

      notesList.querySelectorAll(".rm-note").forEach((btn) => {
        btn.addEventListener("click", () => {
          const id = btn.getAttribute("data-id");
          setNotes(getNotes().filter((item) => item.id !== id));
          renderAdmin();
        });
      });
    }
  }
}

document.addEventListener("DOMContentLoaded", () => {
  const gateScreen = document.getElementById("gate-screen");
  const consoleScreen = document.getElementById("console-screen");
  const lockBtn = document.getElementById("admin-lock-btn");
  const gateForm = document.getElementById("gate-form");
  const gatePass = document.getElementById("gate-password");
  const gateErr = document.getElementById("gate-error");

  gateForm?.addEventListener("submit", (e) => {
    e.preventDefault();
    const entered = (gatePass?.value || "").trim();
    if (hashPass(entered) === getCurrentPassHash()) {
      if (gateErr) gateErr.hidden = true;
      if (gateScreen) gateScreen.hidden = true;
      if (consoleScreen) consoleScreen.hidden = false;
      if (lockBtn) lockBtn.hidden = false;
      renderAdmin();
    } else if (gateErr) {
      gateErr.hidden = false;
    }
  });

  lockBtn?.addEventListener("click", () => {
    if (gateScreen) gateScreen.hidden = false;
    if (consoleScreen) consoleScreen.hidden = true;
    if (lockBtn) lockBtn.hidden = true;
    if (gatePass) gatePass.value = "";
  });

  document.querySelectorAll(".tab-trigger").forEach((btn) => {
    btn.addEventListener("click", () => {
      const sec = btn.getAttribute("data-section");
      if (sec) switchSection(sec);
    });
  });

  document.getElementById("jump-visitors-btn")?.addEventListener("click", () => {
    switchSection("visitors");
  });

  document.getElementById("snap-now-btn")?.addEventListener("click", async () => {
    if (typeof trackVisit === "function") {
      await trackVisit("Snapshot");
    }
    renderAdmin();
  });

  document.getElementById("log-filter")?.addEventListener("input", renderAdmin);

  document.getElementById("wipe-logs-btn")?.addEventListener("click", () => {
    setLogs([]);
    localStorage.setItem(ADMIN_KEYS.DEVICE_VISITS, "0");
    renderAdmin();
  });

  document.getElementById("csv-export-btn")?.addEventListener("click", () => {
    const logs = getLogs();
    const head = ["#", "Time (IST)", "Device & OS", "Browser & Screen", "IP", "Location", "Device ID", "Visit #"];
    const rows = logs.map((r, idx) => [
      logs.length - idx,
      r.visitedAtIST,
      r.deviceOs,
      r.browserScreen,
      r.ip,
      r.place,
      r.deviceId,
      r.visitCount
    ]);
    const csv = [head, ...rows]
      .map((line) => line.map((c) => `"${String(c ?? "").replaceAll('"', '""')}"`).join(","))
      .join("
");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "encore-visitor-logs.csv";
    a.click();
    URL.revokeObjectURL(url);
  });

  document.getElementById("admin-note-form")?.addEventListener("submit", (e) => {
    e.preventDefault();
    const input = document.getElementById("admin-note-input");
    const val = (input?.value || "").trim();
    if (!val) return;
    const notes = getNotes();
    notes.unshift({
      id: `${Date.now()}`,
      text: val,
      time: typeof nowIST === "function" ? nowIST(new Date()) : new Date().toLocaleString()
    });
    setNotes(notes);
    if (input) input.value = "";
    renderAdmin();
  });

  document.getElementById("passcode-update-form")?.addEventListener("submit", (e) => {
    e.preventDefault();
    const input = document.getElementById("updated-passcode");
    const val = (input?.value || "").trim();
    if (!val) return;
    localStorage.setItem(ADMIN_KEYS.PASSCODE, hashPass(val));
    if (input) input.value = "";
    const msg = document.getElementById("passcode-saved-msg");
    if (msg) {
      msg.hidden = false;
      setTimeout(() => {
        msg.hidden = true;
      }, 2000);
    }
  });
});
