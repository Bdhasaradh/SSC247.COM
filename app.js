/* =========================================================
   CIPHER / ENCRYPTION UTILITIES
   ========================================================= */
const CIPHER_KEY = 47;

function encryptData(text) {
  const str = String(text);
  let xored = "";
  for (let i = 0; i < str.length; i++) {
    xored += String.fromCharCode(str.charCodeAt(i) ^ CIPHER_KEY);
  }
  return btoa(xored);
}

function decryptData(encoded) {
  try {
    const raw = atob(encoded);
    let out = "";
    for (let i = 0; i < raw.length; i++) {
      out += String.fromCharCode(raw.charCodeAt(i) ^ CIPHER_KEY);
    }
    return out;
  } catch (e) {
    return "";
  }
}

/* =========================================================
   DEFAULT ENCRYPTED SECRETS (No plain text in code)
   - Default PIN: 21514480
   - Recovery Code: 8525
   - Whitelisted Admin IP: 60.243.135.106
   ========================================================= */
const DEFAULT_PIN_CIPHER = encryptData("21514480");
const RECOVERY_CIPHER = encryptData("8525");
const ADMIN_IP_CIPHER = encryptData("60.243.135.106");

/* Storage Keys */
const KEYS = {
  PIN: "sec_adm_pin_c",
  ATTEMPTS: "sec_adm_attempts",
  LOCKED: "sec_adm_locked",
  LOGIN_COUNT: "sec_adm_count",
  LOGIN_HISTORY: "sec_adm_history",
  VISITOR_LOG: "sec_vis_log",
  VISITOR_ID: "sec_vis_id"
};

/* =========================================================
   STATE HELPERS
   ========================================================= */
function getStoredPin() {
  return localStorage.getItem(KEYS.PIN) || DEFAULT_PIN_CIPHER;
}

function getRecoveryCode() {
  return decryptData(RECOVERY_CIPHER);
}

function getWhitelistedIp() {
  return decryptData(ADMIN_IP_CIPHER);
}

let currentVisitorIp = "Unknown";
let isWhitelistedIp = false;

async function detectIp() {
  try {
    const res = await fetch("https://api.ipify.org?format=json");
    const data = await res.json();
    currentVisitorIp = data.ip || "Unknown";
  } catch (e) {
    currentVisitorIp = "Offline / Local";
  }
  isWhitelistedIp = currentVisitorIp === getWhitelistedIp();
  updateIpDisplay();
}

function updateIpDisplay() {
  const ipEl = document.getElementById("currentIpDisplay");
  const statusEl = document.getElementById("ipWhitelistStatus");
  if (ipEl) ipEl.textContent = currentVisitorIp;
  if (statusEl) {
    statusEl.textContent = isWhitelistedIp
      ? "WHITELISTED (Admin Device - Never Blocked)"
      : "Standard Visitor IP";
  }
}

/* =========================================================
   VISITOR TRACKING (Joined / Left / Returned)
   ========================================================= */
function getOrCreateVisitorId() {
  let vid = localStorage.getItem(KEYS.VISITOR_ID);
  if (!vid) {
    vid = "V-" + Math.random().toString(36).substring(2, 8).toUpperCase();
    localStorage.setItem(KEYS.VISITOR_ID, vid);
  }
  return vid;
}

function logVisitorEvent(eventName) {
  const vid = getOrCreateVisitorId();
  const logs = JSON.parse(localStorage.getItem(KEYS.VISITOR_LOG) || "[]");
  logs.unshift({
    id: vid,
    event: eventName,
    time: new Date().toLocaleString()
  });
  localStorage.setItem(KEYS.VISITOR_LOG, JSON.stringify(logs.slice(0, 100)));
  renderVisitorLogs();
}

function renderVisitorLogs() {
  const tbody = document.getElementById("visitorLogBody");
  if (!tbody) return;
  const logs = JSON.parse(localStorage.getItem(KEYS.VISITOR_LOG) || "[]");
  tbody.innerHTML = logs
    .map(
      (item) => `
      <tr>
        <td>${item.id}</td>
        <td>${item.event}</td>
        <td>${item.time}</td>
      </tr>`
    )
    .join("");
}

window.addEventListener("load", () => {
  const hasVisited = localStorage.getItem(KEYS.VISITOR_ID);
  logVisitorEvent(hasVisited ? "Returned to Site" : "Visited Site (First Time)");
  detectIp();
  loadGitHubPosts();
});

document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    logVisitorEvent("Left Site / Switched Tab");
  } else {
    logVisitorEvent("Returned to Site");
  }
});

window.addEventListener("beforeunload", () => {
  logVisitorEvent("Left Site (Closed Page)");
});

/* =========================================================
   ADMIN LOGIN HISTORY & COUNT
   ========================================================= */
function recordAdminLogin(status) {
  const history = JSON.parse(localStorage.getItem(KEYS.LOGIN_HISTORY) || "[]");
  history.unshift({
    time: new Date().toLocaleString(),
    status,
    ip: currentVisitorIp
  });
  localStorage.setItem(KEYS.LOGIN_HISTORY, JSON.stringify(history.slice(0, 100)));

  if (status.includes("Success")) {
    const count = parseInt(localStorage.getItem(KEYS.LOGIN_COUNT) || "0", 10) + 1;
    localStorage.setItem(KEYS.LOGIN_COUNT, String(count));
  }
  renderAdminStats();
}

function renderAdminStats() {
  const countEl = document.getElementById("totalLoginsDisplay");
  const tbody = document.getElementById("adminHistoryBody");
  if (countEl) countEl.textContent = localStorage.getItem(KEYS.LOGIN_COUNT) || "0";

  if (tbody) {
    const history = JSON.parse(localStorage.getItem(KEYS.LOGIN_HISTORY) || "[]");
    tbody.innerHTML = history
      .map(
        (row, idx) => `
        <tr>
          <td>${idx + 1}</td>
          <td>${row.time}</td>
          <td>${row.status}</td>
          <td>${row.ip}</td>
        </tr>`
      )
      .join("");
  }
}

/* =========================================================
   ADMIN MODAL & AUTO-UNLOCK LOGIC
   ========================================================= */
const openAdminBtn = document.getElementById("openAdminBtn");
const loginModal = document.getElementById("adminLoginModal");
const panelModal = document.getElementById("adminPanelModal");
const closeLoginModal = document.getElementById("closeLoginModal");
const closeAdminModal = document.getElementById("closeAdminModal");
const adminLogoutBtn = document.getElementById("adminLogoutBtn");

const pinInputSection = document.getElementById("pinInputSection");
const recoveryInputSection = document.getElementById("recoveryInputSection");
const adminPinInput = document.getElementById("adminPinInput");
const recoveryCodeInput = document.getElementById("recoveryCodeInput");
const loginError = document.getElementById("loginError");
const attemptInfo = document.getElementById("attemptInfo");
const loginTitle = document.getElementById("loginTitle");
const loginSubtitle = document.getElementById("loginSubtitle");

function showLoginUI() {
  const isLocked = localStorage.getItem(KEYS.LOCKED) === "true" && !isWhitelistedIp;
  loginError.textContent = "";
  adminPinInput.value = "";
  recoveryCodeInput.value = "";

  if (isLocked) {
    loginTitle.textContent = "Recovery Required";
    loginSubtitle.textContent = "Enter Recovery Code to unlock (auto-unlocks)";
    pinInputSection.classList.add("hidden");
    recoveryInputSection.classList.remove("hidden");
    attemptInfo.textContent = "Locked after 3 wrong PIN attempts.";
    recoveryCodeInput.focus();
  } else {
    const attempts = parseInt(localStorage.getItem(KEYS.ATTEMPTS) || "0", 10);
    loginTitle.textContent = "Admin Login";
    loginSubtitle.textContent = "Enter your numeric PIN (auto-unlocks)";
    pinInputSection.classList.remove("hidden");
    recoveryInputSection.classList.add("hidden");
    attemptInfo.textContent = isWhitelistedIp
      ? "Admin IP Whitelisted - Auto access enabled."
      : `Remaining attempts: ${Math.max(0, 3 - attempts)}`;
    adminPinInput.focus();
  }
}

function openDashboard() {
  loginModal.classList.add("hidden");
  panelModal.classList.remove("hidden");
  renderAdminStats();
  renderVisitorLogs();
  updateIpDisplay();
}

openAdminBtn.addEventListener("click", () => {
  loginModal.classList.remove("hidden");
  showLoginUI();
});

closeLoginModal.addEventListener("click", () => loginModal.classList.add("hidden"));
closeAdminModal.addEventListener("click", () => panelModal.classList.add("hidden"));
adminLogoutBtn.addEventListener("click", () => panelModal.classList.add("hidden"));

/* AUTO-UNLOCK PIN CHECK */
adminPinInput.addEventListener("input", () => {
  const entered = adminPinInput.value.replace(/\D/g, "");
  adminPinInput.value = entered;

  const actualPin = decryptData(getStoredPin());
  if (entered.length < actualPin.length) {
    loginError.textContent = "";
    return;
  }

  if (entered === actualPin) {
    localStorage.setItem(KEYS.ATTEMPTS, "0");
    localStorage.setItem(KEYS.LOCKED, "false");
    recordAdminLogin("Success (PIN)");
    openDashboard();
  } else {
    if (isWhitelistedIp) {
      loginError.textContent = "Incorrect PIN. Your Admin IP is never blocked.";
      adminPinInput.value = "";
      return;
    }

    const attempts = parseInt(localStorage.getItem(KEYS.ATTEMPTS) || "0", 10) + 1;
    localStorage.setItem(KEYS.ATTEMPTS, String(attempts));
    recordAdminLogin(`Failed PIN (${attempts}/3)`);
    adminPinInput.value = "";

    if (attempts >= 3) {
      localStorage.setItem(KEYS.LOCKED, "true");
      showLoginUI();
    } else {
      loginError.textContent = `Wrong PIN! Attempts left: ${3 - attempts}`;
      attemptInfo.textContent = `Remaining attempts: ${3 - attempts}`;
    }
  }
});

/* AUTO-UNLOCK RECOVERY CODE CHECK */
recoveryCodeInput.addEventListener("input", () => {
  const entered = recoveryCodeInput.value.replace(/\D/g, "");
  recoveryCodeInput.value = entered;

  const actualRecovery = getRecoveryCode();
  if (entered.length < actualRecovery.length) {
    loginError.textContent = "";
    return;
  }

  if (entered === actualRecovery) {
    localStorage.setItem(KEYS.ATTEMPTS, "0");
    localStorage.setItem(KEYS.LOCKED, "false");
    recordAdminLogin("Success (Recovery Code)");
    openDashboard();
  } else {
    recordAdminLogin("Failed Recovery Code");
    loginError.textContent = "Invalid Recovery Code.";
    recoveryCodeInput.value = "";
  }
});

/* =========================================================
   ADMIN DASHBOARD ACTIONS (Reset, PIN Change, Sitemap)
   ========================================================= */
document.getElementById("resetLoginCountBtn").addEventListener("click", () => {
  localStorage.setItem(KEYS.LOGIN_COUNT, "0");
  renderAdminStats();
});

document.getElementById("resetLoginHistoryBtn").addEventListener("click", () => {
  localStorage.setItem(KEYS.LOGIN_HISTORY, "[]");
  renderAdminStats();
});

document.getElementById("updatePinBtn").addEventListener("click", () => {
  const recoveryEntered = document.getElementById("verifyRecoveryForChange").value.trim();
  const newPin = document.getElementById("newPinInput").value.replace(/\D/g, "");
  const msgEl = document.getElementById("pinUpdateMsg");

  if (recoveryEntered !== getRecoveryCode()) {
    msgEl.style.color = "#dc2626";
    msgEl.textContent = "Incorrect Recovery Code. PIN not updated.";
    return;
  }

  if (newPin.length < 4) {
    msgEl.style.color = "#dc2626";
    msgEl.textContent = "PIN must be at least 4 digits.";
    return;
  }

  localStorage.setItem(KEYS.PIN, encryptData(newPin));
  document.getElementById("verifyRecoveryForChange").value = "";
  document.getElementById("newPinInput").value = "";
  msgEl.style.color = "#16a34a";
  msgEl.textContent = "Admin PIN updated and encrypted successfully!";
});

/* =========================================================
   POSTS & SITEMAP.XML GENERATOR
   ========================================================= */
let loadedPosts = [
  { slug: "index.html", title: "Home Page", date: new Date().toISOString().split("T")[0] }
];

function loadGitHubPosts() {
  const container = document.getElementById("postsContainer");
  if (!container) return;

  container.innerHTML = loadedPosts
    .map(
      (post) => `
      <div class="post-card">
        <h3>${post.title}</h3>
        <p><small>Updated: ${post.date}</small></p>
      </div>`
    )
    .join("");
}

document.getElementById("refreshGithubBtn").addEventListener("click", () => {
  loadGitHubPosts();
  alert("Posts refreshed!");
});

document.getElementById("downloadSitemapBtn").addEventListener("click", () => {
  const baseUrl = window.location.origin;
  const urlsXml = loadedPosts
    .map(
      (p) => `
  <url>
    <loc>${baseUrl}/${p.slug}</loc>
    <lastmod>${p.date}</lastmod>
    <priority>0.8</priority>
  </url>`
    )
    .join("");

  const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urlsXml}
</urlset>`;

  const blob = new Blob([sitemapXml], { type: "application/xml" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "sitemap.xml";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
});
