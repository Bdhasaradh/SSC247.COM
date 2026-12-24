/* ================================ CLEAN URL (REMOVE index.html) ================================ */
if (window.location.pathname.endsWith("/index.html")) {
  const cleanUrl =
    window.location.pathname.replace(/index\.html$/, "") +
    window.location.search +
    window.location.hash;
  window.history.replaceState(null, "", cleanUrl || "/");
}

/* ================================ CONFIG & SECURITY ================================ */
const GITHUB_USER = "Bdhasaradh";
const GITHUB_REPO = "SSC247.COM";
const SITE_DATA_FILE = "site-data.json";
let GITHUB_BRANCH = localStorage.getItem("ssc247_gh_branch") || "main";
let GITHUB_TOKEN = localStorage.getItem("ssc247_gh_token") || "";
let POST_FOLDER = localStorage.getItem("ssc247_post_folder") || "Post";

// Block right-click & DevTools shortcuts
document.addEventListener("contextmenu", e => e.preventDefault());
document.addEventListener("keydown", e => {
  if (
    e.key === "F12" ||
    (e.ctrlKey && e.shiftKey && ["I", "J", "C"].includes(e.key.toUpperCase())) ||
    (e.ctrlKey && ["U", "S"].includes(e.key.toUpperCase()))
  ) {
    e.preventDefault();
  }
});

async function sha256(str) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(str));
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, "0")).join("");
}

async function initSecurityHashes() {
  try {
    if (!localStorage.getItem("ssc247_pass_hash")) {
      localStorage.setItem("ssc247_pass_hash", await sha256("21514480"));
    }
    if (!localStorage.getItem("ssc247_rec_hash")) {
      localStorage.setItem("ssc247_rec_hash", await sha256("8525"));
    }
  } catch (e) {
    console.warn("Hash init skipped:", e);
  }
}

/* ================================ UTF-8 SAFE BASE64 HELPERS ================================ */
function utf8ToBase64(str) {
  const bytes = new TextEncoder().encode(str);
  let binary = "";
  bytes.forEach(b => (binary += String.fromCharCode(b)));
  return btoa(binary);
}

function base64ToUtf8(b64) {
  const binary = atob(b64.replace(/\s/g, ""));
  const bytes = Uint8Array.from(binary, c => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

/* ================================ STATE ================================ */
const DEFAULT_FOLDERS = [
  { id: "home", title: "Home", subtitle: "", parentId: "" },
  { id: "exams", title: "Exams", subtitle: "", parentId: "" },
  { id: "pdfs", title: "PDFs", subtitle: "", parentId: "" }
];

let allPosts = [];
let postMeta = JSON.parse(localStorage.getItem("ssc247_post_meta") || "{}");
let knownPosts = JSON.parse(localStorage.getItem("ssc247_known_posts") || "[]");
let folders = JSON.parse(localStorage.getItem("ssc247_folders") || JSON.stringify(DEFAULT_FOLDERS));
let themeColors = JSON.parse(
  localStorage.getItem("ssc247_theme_colors") || '{"primary":"#0d47a1","secondary":"#1976d2"}'
);
let profile = JSON.parse(
  localStorage.getItem("ssc247_profile") ||
    '{"name":"SSC247 Admin","bio":"Free Exam & PDF Portal","customInfo":"","avatar":"","menuSide":"left","pagesPlace":"both"}'
);
let socials = JSON.parse(localStorage.getItem("ssc247_socials") || "{}");
let customWidgets = JSON.parse(localStorage.getItem("ssc247_custom_widgets") || "[]");
let visitors = JSON.parse(localStorage.getItem("ssc247_visitors") || "{}");
let blockedIPs = JSON.parse(localStorage.getItem("ssc247_blocked_ips") || "[]");
let loginLogs = JSON.parse(localStorage.getItem("ssc247_login_logs") || "[]");

let currentIP = "Unknown";
let currentFolderId = "home";
let activeAssignFolderId = "";
let isAdminOpen = false;
let isSyncing = false;
const sessionStartTime = Date.now();

/* ================================ TOAST & UI HELPERS ================================ */
function showToast(msg) {
  const t = document.getElementById("toast");
  if (!t) return;
  t.textContent = msg;
  t.style.display = "block";
  clearTimeout(window._toastTimer);
  window._toastTimer = setTimeout(() => (t.style.display = "none"), 2800);
}

function hideRemovedFeatures() {
  const slidesWrap = document.getElementById("headerSlidesWrap");
  if (slidesWrap) slidesWrap.style.display = "none";

  document.querySelectorAll(".admin-tab").forEach(tab => {
    if (
      tab.textContent.toLowerCase().includes("slide") ||
      (tab.dataset.tab || "").toLowerCase().includes("slide")
    ) {
      tab.style.display = "none";
      const content = document.getElementById(tab.dataset.tab);
      if (content) content.style.display = "none";
    }
  });

  const revokeBtn = document.getElementById("revokeTrustBtn");
  if (revokeBtn) revokeBtn.style.display = "none";
}

function securePasswordInput() {
  const inp = document.getElementById("adminPassInput");
  if (!inp) return;
  inp.setAttribute("autocomplete", "new-password");
  inp.setAttribute("autocorrect", "off");
  inp.setAttribute("autocapitalize", "off");
  inp.setAttribute("spellcheck", "false");
  inp.setAttribute("name", "pass_" + Math.random().toString(36).slice(2));
  inp.readOnly = true;
  inp.addEventListener("focus", () => {
    inp.readOnly = false;
  });
}

/* ================================ INJECT GITHUB SYNC & CUSTOM CODE TABS ================================ */
function injectAdminExtensions() {
  const tabBar = document.querySelector(".admin-tabs") || document.querySelector(".admin-tab")?.parentElement;
  const adminView = document.getElementById("adminView");
  if (!tabBar || !adminView) return;

  // 1. GitHub Token Access & Live Sync Tab
  if (!document.getElementById("tabGithubSync")) {
    const ghBtn = document.createElement("button");
    ghBtn.className = "admin-tab";
    ghBtn.dataset.tab = "tabGithubSync";
    ghBtn.textContent = "GitHub Sync";
    tabBar.appendChild(ghBtn);

    const ghDiv = document.createElement("div");
    ghDiv.id = "tabGithubSync";
    ghDiv.className = "admin-tab-content";
    ghDiv.innerHTML = `
      <div style="padding:14px; border:1px solid #ddd; border-radius:10px; margin-bottom:14px;">
        <h3 style="margin-top:0;">GitHub Token Access & Live Sync</h3>
        <p style="font-size:13px; opacity:0.85; margin-bottom:10px;">
          Verify your GitHub Token once to sync all folders, posts, profile photos, and custom code live to all users via <strong>site-data.json</strong>.
        </p>
        <div id="ghTokenStatus" style="padding:8px 12px; border-radius:6px; font-size:13px; font-weight:bold; margin-bottom:10px; background:rgba(0,0,0,0.06);">
          Status: Checking...
        </div>
        <label style="display:block; font-size:13px; font-weight:bold; margin-bottom:4px;">GitHub Personal Access Token (PAT):</label>
        <input type="password" id="ghTokenInput" autocomplete="new-password" placeholder="ghp_xxxxxxxxxxxx or github_pat_xxxx" style="width:100%; padding:9px; border:1px solid #ccc; border-radius:6px; margin-bottom:10px; box-sizing:border-box;">
        <label style="display:block; font-size:13px; font-weight:bold; margin-bottom:4px;">Branch Name (Default: main):</label>
        <input type="text" id="ghBranchInput" value="${GITHUB_BRANCH}" placeholder="main" style="width:100%; padding:9px; border:1px solid #ccc; border-radius:6px; margin-bottom:12px; box-sizing:border-box;">
        <div style="display:flex; flex-wrap:wrap; gap:8px;">
          <button id="saveVerifyGhTokenBtn" class="btn-primary" style="padding:9px 14px;">Verify & Save Token</button>
          <button id="scanPostsGhBtn" class="btn-success" style="padding:9px 14px;">Scan Posts (GitHub)</button>
          <button id="publishLiveBtn" class="btn-primary" style="padding:9px 14px; background:#2e7d32;">Sync Live to All Users</button>
          <button id="clearGhTokenBtn" class="btn-danger" style="padding:9px 14px;">Remove Token</button>
        </div>
      </div>
    `;
    adminView.appendChild(ghDiv);

    document.getElementById("saveVerifyGhTokenBtn").addEventListener("click", verifyAndSaveGitHubToken);
    document.getElementById("scanPostsGhBtn").addEventListener("click", () => loadGitHubPosts(true));
    document.getElementById("publishLiveBtn").addEventListener("click", () => pushSiteDataToGitHub(true));
    document.getElementById("clearGhTokenBtn").addEventListener("click", () => {
      GITHUB_TOKEN = "";
      localStorage.removeItem("ssc247_gh_token");
      document.getElementById("ghTokenInput").value = "";
      updateGitHubStatusUI(false, "Token removed.");
      showToast("GitHub Token removed.");
    });
  }

  // 2. Side Drawer Custom Code / Feature Creator Tab
  if (!document.getElementById("tabCustomCode")) {
    const codeBtn = document.createElement("button");
    codeBtn.className = "admin-tab";
    codeBtn.dataset.tab = "tabCustomCode";
    codeBtn.textContent = "Sidebar Code";
    tabBar.appendChild(codeBtn);

    const codeDiv = document.createElement("div");
    codeDiv.id = "tabCustomCode";
    codeDiv.className = "admin-tab-content";
    codeDiv.innerHTML = `
      <div style="padding:14px; border:1px solid #ddd; border-radius:10px; margin-bottom:14px;">
        <h3 style="margin-top:0;">Create Sidebar Feature / Custom Code</h3>
        <p style="font-size:13px; opacity:0.85;">Add custom HTML, CSS, or JavaScript widgets directly to the side drawer for all users.</p>
        <input type="text" id="widgetTitleInput" placeholder="Feature Title (e.g., Daily Notice / Calculator)" style="width:100%; padding:9px; border:1px solid #ccc; border-radius:6px; margin-bottom:8px; box-sizing:border-box;">
        <textarea id="widgetCodeInput" rows="6" placeholder="Paste your HTML / CSS / JS code here..." style="width:100%; padding:9px; border:1px solid #ccc; border-radius:6px; margin-bottom:10px; font-family:monospace; box-sizing:border-box;"></textarea>
        <button id="addCustomWidgetBtn" class="btn-primary" style="padding:9px 14px;">+ Create & Publish Feature</button>
      </div>
      <div id="customWidgetsList"></div>
    `;
    adminView.appendChild(codeDiv);

    document.getElementById("addCustomWidgetBtn").addEventListener("click", () => {
      const title = document.getElementById("widgetTitleInput").value.trim();
      const code = document.getElementById("widgetCodeInput").value.trim();
      if (!title || !code) return showToast("Please enter both Title and Code!");
      customWidgets.push({ id: "w_" + Date.now(), title, code });
      saveLocalState();
      document.getElementById("widgetTitleInput").value = "";
      document.getElementById("widgetCodeInput").value = "";
      renderCustomWidgetsAdmin();
      renderCustomWidgetsInDrawer();
      showToast("Custom feature added!");
      autoSyncIfConnected();
    });
  }

  // Re-bind tab switcher for all tabs including newly injected ones
  document.querySelectorAll(".admin-tab").forEach(tab => {
    tab.onclick = () => {
      document.querySelectorAll(".admin-tab").forEach(t => t.classList.remove("active"));
      document.querySelectorAll(".admin-tab-content").forEach(c => c.classList.remove("active"));
      tab.classList.add("active");
      const target = document.getElementById(tab.dataset.tab);
      if (target) target.classList.add("active");
    };
  });

  if (GITHUB_TOKEN) {
    const inp = document.getElementById("ghTokenInput");
    if (inp) inp.value = GITHUB_TOKEN;
    updateGitHubStatusUI(true, "Token Saved & Ready for Live Sync");
  } else {
    updateGitHubStatusUI(false, "No Token Connected (Changes stay local until connected)");
  }
}

function updateGitHubStatusUI(ok, msg) {
  const el = document.getElementById("ghTokenStatus");
  if (!el) return;
  el.textContent = (ok ? "OK: " : "Warning: ") + msg;
  el.style.background = ok ? "rgba(46, 125, 50, 0.15)" : "rgba(230, 81, 0, 0.14)";
  el.style.color = ok ? "#1b5e20" : "#bf360c";
}

/* ================================ GITHUB LIVE SYNC (SAFE READ & WRITE site-data.json) ================================ */
function saveLocalState() {
  localStorage.setItem("ssc247_post_meta", JSON.stringify(postMeta));
  localStorage.setItem("ssc247_folders", JSON.stringify(folders));
  localStorage.setItem("ssc247_theme_colors", JSON.stringify(themeColors));
  localStorage.setItem("ssc247_profile", JSON.stringify(profile));
  localStorage.setItem("ssc247_socials", JSON.stringify(socials));
  localStorage.setItem("ssc247_custom_widgets", JSON.stringify(customWidgets));
}

async function verifyAndSaveGitHubToken() {
  const token = document.getElementById("ghTokenInput")?.value.trim();
  const branch = document.getElementById("ghBranchInput")?.value.trim() || "main";
  if (!token) return showToast("Please enter a GitHub Token.");

  updateGitHubStatusUI(false, "Verifying token with GitHub...");
  try {
    const res = await fetch(`https://api.github.com/repos/${GITHUB_USER}/${GITHUB_REPO}`, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/vnd.github+json"
      }
    });
    if (!res.ok) throw new Error("Invalid Token or Repository access denied.");
    const repoData = await res.json();
    if (repoData.permissions && !repoData.permissions.push) {
      throw new Error("Token does not have Write/Contents permission.");
    }

    GITHUB_TOKEN = token;
    GITHUB_BRANCH = branch || repoData.default_branch || "main";
    localStorage.setItem("ssc247_gh_token", GITHUB_TOKEN);
    localStorage.setItem("ssc247_gh_branch", GITHUB_BRANCH);

    // Pull existing live data first so nothing on GitHub gets erased
    const hasExistingData = await fetchLiveSiteData();
    if (!hasExistingData) {
      await pushSiteDataToGitHub(true);
    }

    updateGitHubStatusUI(true, `Connected to ${GITHUB_USER}/${GITHUB_REPO} (${GITHUB_BRANCH})`);
    showToast("GitHub Token Verified & Existing Data Preserved!");
  } catch (err) {
    updateGitHubStatusUI(false, err.message);
    showToast("Verification failed: " + err.message);
  }
}

async function fetchLiveSiteData() {
  const cacheBust = `?t=${Date.now()}`;
  try {
    let data = null;

    // Prefer authenticated GitHub API (zero CDN cache delay) if token is available
    if (GITHUB_TOKEN) {
      const apiUrl = `https://api.github.com/repos/${GITHUB_USER}/${GITHUB_REPO}/contents/${SITE_DATA_FILE}?ref=${GITHUB_BRANCH}&t=${Date.now()}`;
      const apiRes = await fetch(apiUrl, {
        cache: "no-store",
        headers: {
          Authorization: `Bearer ${GITHUB_TOKEN}`,
          Accept: "application/vnd.github+json"
        }
      });
      if (apiRes.ok) {
        const fileObj = await apiRes.json();
        if (fileObj.content) {
          data = JSON.parse(base64ToUtf8(fileObj.content));
        }
      }
    }

    // Fallback to public raw URL for visitors
    if (!data) {
      const rawUrl = `https://raw.githubusercontent.com/${GITHUB_USER}/${GITHUB_REPO}/${GITHUB_BRANCH}/${SITE_DATA_FILE}${cacheBust}`;
      const res = await fetch(rawUrl, { cache: "no-store" });
      if (!res.ok) return false;
      data = await res.json();
    }

    if (Array.isArray(data.folders) && data.folders.length) folders = data.folders;
    if (data.postMeta && typeof data.postMeta === "object") postMeta = data.postMeta;
    if (data.themeColors && typeof data.themeColors === "object") themeColors = data.themeColors;
    if (data.profile && typeof data.profile === "object") profile = { ...profile, ...data.profile };
    if (data.socials && typeof data.socials === "object") socials = data.socials;
    if (Array.isArray(data.customWidgets)) customWidgets = data.customWidgets;

    saveLocalState();
    applyThemeColors();
    applyProfileUI();
    renderCustomWidgetsInDrawer();
    renderNavTabs();
    renderPosts();
    if (isAdminOpen) {
      renderAdminTable();
      renderFoldersAdmin();
      renderCustomWidgetsAdmin();
    }
    return true;
  } catch (e) {
    console.warn("Live site-data.json fetch skipped:", e);
    return false;
  }
}

async function pushSiteDataToGitHub(showFeedback = false) {
  if (!GITHUB_TOKEN) {
    if (showFeedback) showToast("First add & verify your GitHub Token in the GitHub Sync tab.");
    return false;
  }
  if (isSyncing) return false;
  isSyncing = true;

  try {
    const apiUrl = `https://api.github.com/repos/${GITHUB_USER}/${GITHUB_REPO}/contents/${SITE_DATA_FILE}`;
    let sha = null;

    // Fetch existing file SHA to update safely without conflicts
    const getRes = await fetch(`${apiUrl}?ref=${GITHUB_BRANCH}&t=${Date.now()}`, {
      cache: "no-store",
      headers: {
        Authorization: `Bearer ${GITHUB_TOKEN}`,
        Accept: "application/vnd.github+json"
      }
    });
    if (getRes.ok) {
      const existing = await getRes.json();
      sha = existing.sha;
    }

    const payloadObj = {
      updatedAt: new Date().toISOString(),
      folders: folders.length ? folders : DEFAULT_FOLDERS,
      postMeta,
      themeColors,
      profile,
      socials,
      customWidgets
    };

    const body = {
      message: `Live site sync (${new Date().toLocaleString("en-IN")})`,
      content: utf8ToBase64(JSON.stringify(payloadObj, null, 2)),
      branch: GITHUB_BRANCH
    };
    if (sha) body.sha = sha;

    const putRes = await fetch(apiUrl, {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${GITHUB_TOKEN}`,
        Accept: "application/vnd.github+json",
        "Content-Type": "application/json"
      },
      body: JSON.stringify(body)
    });

    if (!putRes.ok) {
      const errData = await putRes.json().catch(() => ({}));
      throw new Error(errData.message || "GitHub sync failed.");
    }

    updateGitHubStatusUI(true, `Synced Live at ${formatDate12Hr().timePart}`);
    if (showFeedback) showToast("Live data synced to all users!");
    return true;
  } catch (err) {
    updateGitHubStatusUI(false, "Sync Error: " + err.message);
    if (showFeedback) showToast("Sync Error: " + err.message);
    return false;
  } finally {
    isSyncing = false;
  }
}

function autoSyncIfConnected() {
  if (GITHUB_TOKEN) {
    clearTimeout(window._autoSyncTimer);
    window._autoSyncTimer = setTimeout(() => pushSiteDataToGitHub(true), 800);
  }
}

/* ================================ CUSTOM WIDGETS RENDERER ================================ */
function renderCustomWidgetsInDrawer() {
  const drawer = document.getElementById("sideDrawer");
  if (!drawer) return;

  let container = document.getElementById("drawerCustomWidgetsBox");
  if (!container) {
    container = document.createElement("div");
    container.id = "drawerCustomWidgetsBox";
    container.style.cssText = "padding:10px 14px; display:flex; flex-direction:column; gap:10px;";
    drawer.appendChild(container);
  }

  container.innerHTML = "";
  customWidgets.forEach(w => {
    const wrap = document.createElement("div");
    wrap.style.cssText = "border:1px solid rgba(0,0,0,0.12); border-radius:8px; padding:10px; background:rgba(0,0,0,0.03);";
    wrap.innerHTML = `<div style="font-weight:bold; font-size:13px; margin-bottom:6px;">${w.title}</div><div class="cw-body">${w.code}</div>`;
    container.appendChild(wrap);

    // Execute any <script> tags inside custom code
    wrap.querySelectorAll("script").forEach(oldScript => {
      const newScript = document.createElement("script");
      [...oldScript.attributes].forEach(attr => newScript.setAttribute(attr.name, attr.value));
      newScript.textContent = oldScript.textContent;
      oldScript.parentNode.replaceChild(newScript, oldScript);
    });
  });
}

function renderCustomWidgetsAdmin() {
  const listEl = document.getElementById("customWidgetsList");
  if (!listEl) return;
  listEl.innerHTML =
    customWidgets
      .map(
        (w, i) => `
      <div class="list-item">
        <span><strong>${w.title}</strong></span>
        <button class="btn-danger" onclick="deleteCustomWidget(${i})">Delete</button>
      </div>
    `
      )
      .join("") || `<p style="font-size:13px; opacity:0.7;">No custom sidebar features added yet.</p>`;
}

function deleteCustomWidget(index) {
  customWidgets.splice(index, 1);
  saveLocalState();
  renderCustomWidgetsAdmin();
  renderCustomWidgetsInDrawer();
  showToast("Feature deleted.");
  autoSyncIfConnected();
}

/* ================================ DATE, 12-HR TIME & DURATION HELPERS ================================ */
function formatDate12Hr(dateObj = new Date()) {
  const datePart = dateObj.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric"
  });
  const timePart = dateObj.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: true
  });
  return { datePart, timePart, full: `${datePart}, ${timePart}` };
}

function formatDuration(ms) {
  const totalSec = Math.max(1, Math.floor(ms / 1000));
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  if (hrs > 0) return `${hrs}h ${mins}m ${secs}s`;
  if (mins > 0) return `${mins}m ${secs}s`;
  return `${secs}s`;
}

/* ================================ VISITOR IP TRACKING & DURATION ================================ */
function updateSessionDuration() {
  if (!currentIP || currentIP === "Unknown" || !visitors[currentIP]) return;
  const durStr = formatDuration(Date.now() - sessionStartTime);
  visitors[currentIP].lastDuration = durStr;
  if (visitors[currentIP].history && visitors[currentIP].history.length > 0) {
    const first = visitors[currentIP].history[0];
    if (typeof first === "object") first.duration = durStr;
  }
  localStorage.setItem("ssc247_visitors", JSON.stringify(visitors));
}

async function trackVisitorIP() {
  try {
    const controller = new AbortController();
    setTimeout(() => controller.abort(), 3000);
    const res = await fetch("https://api.ipify.org?format=json", { signal: controller.signal });
    const data = await res.json();
    currentIP = data.ip || "Unknown";
  } catch {
    currentIP = "Local/Offline";
  }

  const ipEl = document.getElementById("currentIpDisplay");
  if (ipEl) ipEl.textContent = currentIP;

  const adminIP = localStorage.getItem("ssc247_admin_ip");
  if (currentIP !== adminIP && blockedIPs.some(b => b.ip === currentIP)) {
    document.body.innerHTML = `<div style="padding:40px;text-align:center;font-family:sans-serif;"><h1>Access Restricted</h1><p>Your IP (${currentIP}) has been blocked by the administrator.</p></div>`;
    return;
  }

  const now = formatDate12Hr(new Date());
  const visitEntry = { date: now.datePart, time: now.timePart, duration: "1s" };

  if (!visitors[currentIP]) {
    visitors[currentIP] = {
      ip: currentIP,
      device: navigator.userAgent.slice(0, 55),
      count: 1,
      lastDate: now.datePart,
      lastTime: now.timePart,
      lastDuration: "1s",
      history: [visitEntry]
    };
  } else {
    visitors[currentIP].count += 1;
    visitors[currentIP].lastDate = now.datePart;
    visitors[currentIP].lastTime = now.timePart;
    visitors[currentIP].lastDuration = "1s";
    if (!Array.isArray(visitors[currentIP].history)) visitors[currentIP].history = [];
    visitors[currentIP].history.unshift(visitEntry);
    visitors[currentIP].history = visitors[currentIP].history.slice(0, 25);
  }
  localStorage.setItem("ssc247_visitors", JSON.stringify(visitors));

  setInterval(updateSessionDuration, 5000);
  window.addEventListener("beforeunload", updateSessionDuration);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") updateSessionDuration();
  });
}

/* ================================ UI APPLICATION ================================ */
function applyThemeColors() {
  document.documentElement.style.setProperty("--primary", themeColors.primary);
  document.documentElement.style.setProperty("--secondary", themeColors.secondary);
}

function applyProfileUI() {
  const nameEl = document.getElementById("drawerAdminName");
  const bioEl = document.getElementById("drawerAdminBio");
  const infoEl = document.getElementById("drawerCustomInfo");
  if (nameEl) nameEl.textContent = profile.name;
  if (bioEl) bioEl.textContent = profile.bio;
  if (infoEl) infoEl.textContent = profile.customInfo || "";
  if (profile.avatar && document.getElementById("drawerAvatar")) {
    document.getElementById("drawerAvatar").src = profile.avatar;
  }

  const drawer = document.getElementById("sideDrawer");
  const topBar = document.getElementById("topBar");
  if (drawer && topBar) {
    drawer.classList.remove("drawer-left", "drawer-right");
    topBar.classList.remove("menu-right");
    if (profile.menuSide === "right") {
      drawer.classList.add("drawer-right");
      topBar.classList.add("menu-right");
    } else {
      drawer.classList.add("drawer-left");
    }
  }

  const footerNav = document.getElementById("footerPagesNav");
  const drawerNav = document.getElementById("drawerPagesNav");
  if (footerNav) footerNav.style.display = profile.pagesPlace === "drawer" ? "none" : "flex";
  if (drawerNav) drawerNav.style.display = profile.pagesPlace === "footer" ? "none" : "flex";
  const placeSel = document.getElementById("pagesPlacementSelect");
  if (placeSel) placeSel.value = profile.pagesPlace || "both";

  const socBox = document.getElementById("drawerSocialLinks");
  const icons = { whatsapp: "WhatsApp", youtube: "YouTube", facebook: "Facebook", twitter: "Twitter", telegram: "Telegram" };
  if (socBox) {
    socBox.innerHTML = Object.entries(socials)
      .filter(([, url]) => url && url.trim())
      .map(([key, url]) => `<a href="${url}" target="_blank" class="soc-pill">${icons[key]}</a>`)
      .join("");
  }
}

/* ================================ NESTED FOLDER HELPERS ================================ */
function getFolderById(id) {
  return folders.find(f => f.id === id);
}

function getFolderPath(folderId) {
  const path = [];
  let curr = getFolderById(folderId);
  let guard = 0;
  while (curr && guard < 15) {
    path.unshift(curr);
    curr = curr.parentId ? getFolderById(curr.parentId) : null;
    guard++;
  }
  return path;
}

function getFolderPathString(folderId) {
  const path = getFolderPath(folderId);
  return path.length ? path.map(f => f.title).join(" > ") : folderId;
}

function getTopParentId(folderId) {
  const path = getFolderPath(folderId);
  return path.length ? path[0].id : "home";
}

function postBelongsToFolder(post, folder) {
  if (!folder) return false;
  return post.sections.includes(folder.id) || post.sections.includes(folder.title);
}

/* ================================ GITHUB POSTS LOADER ================================ */
function mapFilesToPosts(files) {
  const isFirstRun = knownPosts.length === 0;
  const newlyDetected = [];

  const mapped = files
    .filter(f => f.type === "file" && (f.name.endsWith(".html") || f.name.endsWith(".pdf")))
    .map(f => {
      const cleanTitle = f.name.replace(/\.(html|pdf)$/i, "").replace(/[-_]/g, " ");
      const saved = postMeta[f.name] || {};
      const isNew = !isFirstRun && !knownPosts.includes(f.name);
      if (isNew) newlyDetected.push(f.name);

      return {
        name: f.name,
        title: saved.title !== undefined ? saved.title : cleanTitle,
        url: `${POST_FOLDER}/${f.name}`,
        releaseDate: saved.releaseDate || formatDate12Hr().datePart,
        sections: Array.isArray(saved.sections) ? saved.sections : ["home"],
        mode: saved.mode || (f.name.endsWith(".pdf") ? "PDF" : "Open"),
        visibility: saved.visibility || "Public",
        trending: !!saved.trending,
        pinned: !!saved.pinned,
        isNewlyAdded: isNew || !!saved.isNewlyAdded
      };
    });

  if (isFirstRun && mapped.length) {
    knownPosts = mapped.map(p => p.name);
    localStorage.setItem("ssc247_known_posts", JSON.stringify(knownPosts));
  } else if (newlyDetected.length) {
    newlyDetected.forEach(name => {
      postMeta[name] = { ...(postMeta[name] || {}), isNewlyAdded: true };
      if (!knownPosts.includes(name)) knownPosts.push(name);
    });
    saveLocalState();
    localStorage.setItem("ssc247_known_posts", JSON.stringify(knownPosts));
  }

  return mapped;
}

function loadCachedPostsInstantly() {
  const cached = localStorage.getItem("ssc247_github_cache");
  if (!cached) return false;
  try {
    const files = JSON.parse(cached);
    allPosts = mapFilesToPosts(files);
    renderNavTabs();
    renderPosts();
    if (isAdminOpen) renderAdminTable();
    return true;
  } catch {
    return false;
  }
}

async function loadGitHubPosts(showFeedback = false) {
  const grid = document.getElementById("postsGrid");
  const cacheBust = `?t=${Date.now()}`;
  const headers = GITHUB_TOKEN ? { Authorization: `Bearer ${GITHUB_TOKEN}` } : {};

  try {
    let res = await fetch(
      `https://api.github.com/repos/${GITHUB_USER}/${GITHUB_REPO}/contents/${POST_FOLDER}${cacheBust}`,
      { cache: "no-store", headers }
    );

    if (!res.ok) {
      const altFolder = POST_FOLDER === "Post" ? "post" : "Post";
      res = await fetch(
        `https://api.github.com/repos/${GITHUB_USER}/${GITHUB_REPO}/contents/${altFolder}${cacheBust}`,
        { cache: "no-store", headers }
      );
      if (!res.ok) throw new Error("Could not find 'Post' or 'post' folder in GitHub repo.");
      POST_FOLDER = altFolder;
      localStorage.setItem("ssc247_post_folder", POST_FOLDER);
    }

    const files = await res.json();
    localStorage.setItem("ssc247_github_cache", JSON.stringify(files));
    allPosts = mapFilesToPosts(files);

    renderNavTabs();
    renderPosts();
    renderAdminTable();
    if (showFeedback) showToast("GitHub posts scanned & synced!");
  } catch (err) {
    if (!allPosts.length && grid) {
      grid.innerHTML = `<p class="error-text">Error loading posts: ${err.message}</p>`;
    }
  }
}

/* ================================ NAVIGATION & NESTED FOLDER VIEW ================================ */
function renderNavTabs() {
  const nav = document.getElementById("sectionNav");
  if (!nav) return;

  const topFolders = folders.filter(f => !f.parentId);
  const activeTopId = getTopParentId(currentFolderId);

  nav.innerHTML = topFolders
    .map(
      f => `
      <button class="nav-tab ${activeTopId === f.id && !isAdminOpen ? "active" : ""}" data-folder-id="${f.id}">
        ${f.title}
      </button>
    `
    )
    .join("");

  nav.querySelectorAll(".nav-tab").forEach(btn => {
    btn.addEventListener("click", () => {
      currentFolderId = btn.dataset.folderId;
      if (isAdminOpen) closeAdminPanel();
      renderNavTabs();
      renderPosts();
      updateBackButton();
    });
  });

  const assignBox = document.getElementById("assignCheckboxes");
  if (assignBox) {
    assignBox.innerHTML = folders
      .map(
        f => `
        <label style="display:inline-flex;align-items:center;gap:5px;margin:4px 8px 4px 0;">
          <input type="checkbox" class="target-sec" value="${f.id}"> ${getFolderPathString(f.id)}
        </label>
      `
      )
      .join("");
  }
}

function openFolder(folderId) {
  currentFolderId = folderId;
  renderNavTabs();
  renderPosts();
  updateBackButton();
}

function updateBackButton() {
  const backBtn = document.getElementById("globalBackBtn");
  if (backBtn) {
    backBtn.style.display = isAdminOpen || currentFolderId !== "home" ? "inline-block" : "none";
  }
}

document.getElementById("globalBackBtn")?.addEventListener("click", () => {
  if (isAdminOpen) {
    closeAdminPanel();
  } else {
    const curr = getFolderById(currentFolderId);
    currentFolderId = curr && curr.parentId ? curr.parentId : "home";
    renderNavTabs();
    renderPosts();
    updateBackButton();
  }
});

/* ================================ RENDER SUB-FOLDERS & POSTS ================================ */
function renderPosts() {
  const grid = document.getElementById("postsGrid");
  if (!grid) return;

  const currentFolder = getFolderById(currentFolderId) || { id: "home", title: "Home" };
  const subFolders = folders.filter(f => f.parentId === currentFolder.id);
  const path = getFolderPath(currentFolder.id);

  const visiblePosts = allPosts
    .filter(p => p.visibility === "Public" && postBelongsToFolder(p, currentFolder))
    .sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0));

  let html = "";

  if (path.length > 1) {
    html += `
      <div style="grid-column:1/-1; display:flex; flex-wrap:wrap; align-items:center; gap:6px; padding:8px 12px; background:rgba(13,71,161,0.08); border-radius:8px; font-size:14px; margin-bottom:6px;">
        ${path
          .map((f, i) =>
            i === path.length - 1
              ? `<strong>${f.title}</strong>`
              : `<span onclick="openFolder('${f.id}')" style="cursor:pointer; color:var(--primary); text-decoration:underline;">${f.title}</span> <span>&rsaquo;</span>`
          )
          .join(" ")}
      </div>
    `;
  }

  if (subFolders.length) {
    html += subFolders
      .map(sf => {
        const count = allPosts.filter(p => p.visibility === "Public" && postBelongsToFolder(p, sf)).length;
        const childCount = folders.filter(x => x.parentId === sf.id).length;
        return `
          <div class="post-card" onclick="openFolder('${sf.id}')" style="cursor:pointer; border-left:4px solid var(--primary);">
            <div>
              <div class="card-top-meta">
                <span class="badge">FOLDER</span>
                ${childCount ? `<small style="opacity:0.75;">${childCount} Sub-folders</small>` : ""}
              </div>
              <div class="post-title">${sf.title}</div>
              ${sf.subtitle ? `<div style="font-size:13px; opacity:0.8; margin-top:4px;">${sf.subtitle}</div>` : ""}
            </div>
            <div class="card-footer" style="display:flex; justify-content:space-between; align-items:center; margin-top:10px;">
              <small style="opacity:0.75;">${count} Post(s)</small>
              <span class="open-btn" style="padding:6px 12px; font-size:13px;">Open Folder &rarr;</span>
            </div>
          </div>
        `;
      })
      .join("");
  }

  if (visiblePosts.length) {
    html += visiblePosts
      .map(p => {
        const isPdf = p.mode === "PDF";
        const isExam = p.mode === "Exam";
        const btnText = isPdf ? "Open PDF &rarr;" : isExam ? "Start Exam &rarr;" : "Open &rarr;";
        const shareUrl = `${window.location.origin}/${p.url}`;

        return `
          <div class="post-card">
            <div>
              <div class="card-top-meta">
                <div>
                  <span class="badge">${p.pinned ? "PIN - " : ""}${currentFolder.title}</span>
                  ${p.trending ? `<span class="badge-trending">NEW</span>` : ""}
                </div>
              </div>
              <div class="post-title">${p.title}</div>
            </div>
            <div class="card-footer" style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
              <div style="display:flex; gap:6px; align-items:center;">
                <button class="share-btn" onclick="copyPostLink('${shareUrl}')">Copy Link</button>
                <button class="wa-btn" onclick="shareToWhatsApp('${shareUrl}', '${encodeURIComponent(p.title)}')" title="Share on WhatsApp">WhatsApp</button>
              </div>
              <a href="${p.url}" class="open-btn ${isPdf ? "pdf-mode" : isExam ? "exam-mode" : ""}">${btnText}</a>
            </div>
          </div>
        `;
      })
      .join("");
  }

  if (!subFolders.length && !visiblePosts.length) {
    html += `<p class="status-msg">No posts or sub-folders in "${currentFolder.title}" yet.</p>`;
  }

  grid.innerHTML = html;
}

function copyPostLink(url) {
  if (navigator.clipboard) {
    navigator.clipboard.writeText(url).then(() => showToast("Link copied!")).catch(() => showToast("Copy failed."));
  } else {
    const temp = document.createElement("input");
    temp.value = url;
    document.body.appendChild(temp);
    temp.select();
    document.execCommand("copy");
    document.body.removeChild(temp);
    showToast("Link copied!");
  }
}

function shareToWhatsApp(url, encodedTitle) {
  const msg = `Welcome to SSC247.com!\nPrepare for upcoming exams:\n*${decodeURIComponent(encodedTitle)}*\n\n${url}`;
  window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, "_blank");
}

/* ================================ ADMIN TABLES ================================ */
function renderAdminTable() {
  const tbody = document.getElementById("adminTableBody");
  if (!tbody) return;

  const sorted = [...allPosts].sort((a, b) => (b.isNewlyAdded ? 1 : 0) - (a.isNewlyAdded ? 1 : 0));

  tbody.innerHTML = sorted
    .map(
      (p, idx) => `
      <tr style="${p.isNewlyAdded ? "background:rgba(255, 193, 7, 0.14);" : ""}">
        <td><input type="checkbox" class="post-check" value="${p.name}"></td>
        <td>${idx + 1}</td>
        <td>
          ${
            p.isNewlyAdded
              ? `<span onclick="dismissNewBadge('${p.name}')" title="Click to dismiss" style="display:inline-block; background:#e65100; color:#fff; font-size:10px; font-weight:bold; padding:2px 6px; border-radius:4px; margin-bottom:4px; cursor:pointer;">NEWLY ADDED</span><br>`
              : ""
          }
          <input type="text" class="inline-edit-title" value="${p.title.replace(/"/g, "&quot;")}" onchange="autoSaveTitle('${p.name}', this.value)" style="width:100%; padding:5px; border:1px solid #ccc; border-radius:4px;">
          <span class="meta-date">${p.releaseDate} | ${p.url}</span>
        </td>
        <td><button class="toggle-btn ${p.visibility === "Public" ? "toggle-public" : "toggle-private"}" onclick="toggleVisibility('${p.name}')">${p.visibility}</button></td>
        <td><button class="toggle-btn ${p.trending ? "toggle-private" : ""}" onclick="toggleTrending('${p.name}')">${p.trending ? "ON" : "Mark"}</button></td>
        <td><button class="toggle-btn ${p.pinned ? "toggle-private" : ""}" onclick="togglePin('${p.name}')">${p.pinned ? "Pinned" : "Pin"}</button></td>
        <td><small>${p.sections.map(s => getFolderPathString(s)).join(", ")}</small></td>
      </tr>
    `
    )
    .join("");
}

function dismissNewBadge(name) {
  postMeta[name] = { ...(postMeta[name] || {}), isNewlyAdded: false };
  saveLocalState();
  const p = allPosts.find(x => x.name === name);
  if (p) p.isNewlyAdded = false;
  renderAdminTable();
  autoSyncIfConnected();
}

function autoSaveTitle(name, val) {
  postMeta[name] = { ...(postMeta[name] || {}), title: val.trim(), isNewlyAdded: false };
  saveLocalState();
  const p = allPosts.find(x => x.name === name);
  if (p) {
    p.title = val.trim();
    p.isNewlyAdded = false;
  }
  renderPosts();
  renderAdminTable();
  showToast("Title saved!");
  autoSyncIfConnected();
}

function toggleVisibility(name) {
  const p = allPosts.find(x => x.name === name);
  const next = p.visibility === "Public" ? "Private" : "Public";
  postMeta[name] = { ...(postMeta[name] || {}), visibility: next, isNewlyAdded: false };
  saveLocalState();
  p.visibility = next;
  p.isNewlyAdded = false;
  renderPosts();
  renderAdminTable();
  autoSyncIfConnected();
}

function toggleTrending(name) {
  const p = allPosts.find(x => x.name === name);
  postMeta[name] = { ...(postMeta[name] || {}), trending: !p.trending };
  saveLocalState();
  p.trending = !p.trending;
  renderPosts();
  renderAdminTable();
  autoSyncIfConnected();
}

function togglePin(name) {
  const p = allPosts.find(x => x.name === name);
  postMeta[name] = { ...(postMeta[name] || {}), pinned: !p.pinned };
  saveLocalState();
  p.pinned = !p.pinned;
  renderPosts();
  renderAdminTable();
  autoSyncIfConnected();
}

document.getElementById("applyTickedBtn")?.addEventListener("click", () => {
  const checked = [...document.querySelectorAll(".post-check:checked")].map(el => el.value);
  const secs = [...document.querySelectorAll(".target-sec:checked")].map(el => el.value);
  const mode = document.getElementById("buttonModeSelect")?.value || "Open";
  if (!checked.length || !secs.length) return showToast("Select posts & folder(s).");

  checked.forEach(name => {
    postMeta[name] = { ...(postMeta[name] || {}), sections: secs, mode, isNewlyAdded: false };
    const p = allPosts.find(x => x.name === name);
    if (p) {
      p.sections = secs;
      p.mode = mode;
      p.isNewlyAdded = false;
    }
  });
  saveLocalState();
  renderPosts();
  renderAdminTable();
  showToast("Saved strictly to selected folder(s)!");
  autoSyncIfConnected();
});

/* ================================ NESTED FOLDERS ADMIN ================================ */
function renderFoldersAdmin() {
  const parentSel = document.getElementById("folderParentSelect");
  if (parentSel) {
    parentSel.innerHTML =
      `<option value="">-- Top Level Section (Main Bar) --</option>` +
      folders.map(f => `<option value="${f.id}">${getFolderPathString(f.id)}</option>`).join("");
  }

  const listEl = document.getElementById("foldersList");
  if (listEl) {
    listEl.innerHTML = folders
      .map(
        f => `
        <div class="list-item">
          <span>
            <strong>${getFolderPathString(f.id)}</strong>
            ${f.subtitle ? `<small> (${f.subtitle})</small>` : ""}
          </span>
          <div style="display:flex; gap:5px; flex-wrap:wrap;">
            <button class="btn-primary" onclick="openFolderChecklist('${f.id}')">+ Posts</button>
            <button class="btn-success" onclick="quickAddSubFolder('${f.id}')">+ Sub-Folder</button>
            <button class="btn-danger" onclick="deleteFolder('${f.id}')">Delete</button>
          </div>
        </div>
      `
      )
      .join("");
  }
}

function quickAddSubFolder(parentId) {
  const parent = getFolderById(parentId);
  if (!parent) return;
  const title = prompt(`Enter new Sub-Folder name inside "${getFolderPathString(parentId)}":`);
  if (!title || !title.trim()) return;
  const subtitle = prompt("Subtitle / Description (Optional):") || "";
  folders.push({ id: "f_" + Date.now(), title: title.trim(), subtitle: subtitle.trim(), parentId });
  saveLocalState();
  renderFoldersAdmin();
  renderNavTabs();
  renderPosts();
  showToast("Sub-folder created!");
  autoSyncIfConnected();
}

function openFolderChecklist(folderId) {
  const folder = getFolderById(folderId);
  if (!folder) return;
  activeAssignFolderId = folder.id;
  document.getElementById("assignFolderName").textContent = getFolderPathString(folder.id);
  document.getElementById("folderPostAssignPanel").style.display = "block";
  document.getElementById("folderPostChecklist").innerHTML = allPosts
    .map(
      p => `
      <label style="display:block; margin:6px 0;">
        <input type="checkbox" class="folder-post-cb" value="${p.name}" ${postBelongsToFolder(p, folder) ? "checked" : ""}>
        ${p.isNewlyAdded ? `<span style="background:#e65100;color:#fff;font-size:10px;padding:1px 4px;border-radius:3px;">NEW</span> ` : ""}
        ${p.title}
      </label>
    `
    )
    .join("");
}

document.getElementById("saveFolderPostsBtn")?.addEventListener("click", () => {
  if (!activeAssignFolderId) return;
  const folder = getFolderById(activeAssignFolderId);
  if (!folder) return;

  document.querySelectorAll(".folder-post-cb").forEach(cb => {
    const p = allPosts.find(x => x.name === cb.value);
    if (!p) return;
    let secs = p.sections.filter(s => s !== folder.id && s !== folder.title);
    if (cb.checked) secs.push(folder.id);
    p.sections = secs;
    p.isNewlyAdded = false;
    postMeta[p.name] = { ...(postMeta[p.name] || {}), sections: secs, isNewlyAdded: false };
  });

  saveLocalState();
  renderPosts();
  renderAdminTable();
  showToast(`Posts saved to ${getFolderPathString(folder.id)}!`);
  autoSyncIfConnected();
});

function deleteFolder(id) {
  const toDelete = new Set([id]);
  let added = true;
  while (added) {
    added = false;
    folders.forEach(f => {
      if (toDelete.has(f.parentId) && !toDelete.has(f.id)) {
        toDelete.add(f.id);
        added = true;
      }
    });
  }
  folders = folders.filter(f => !toDelete.has(f.id));
  saveLocalState();
  if (toDelete.has(currentFolderId)) currentFolderId = "home";
  renderFoldersAdmin();
  renderNavTabs();
  renderPosts();
  autoSyncIfConnected();
}

document.getElementById("addFolderBtn")?.addEventListener("click", () => {
  const title = document.getElementById("folderTitleInput").value.trim();
  const subtitle = document.getElementById("folderSubtitleInput").value.trim();
  const parentId = document.getElementById("folderParentSelect").value;
  if (!title) return showToast("Enter folder name!");

  folders.push({ id: "f_" + Date.now(), title, subtitle, parentId });
  saveLocalState();
  document.getElementById("folderTitleInput").value = "";
  document.getElementById("folderSubtitleInput").value = "";
  renderFoldersAdmin();
  renderNavTabs();
  renderPosts();
  showToast("Folder created!");
  autoSyncIfConnected();
});

/* ================================ THEME, PROFILE & SOCIALS ================================ */
document.querySelectorAll(".swatch").forEach(btn => {
  btn.addEventListener("click", () => {
    themeColors = { primary: btn.dataset.primary, secondary: btn.dataset.secondary };
    saveLocalState();
    applyThemeColors();
    showToast("Color theme updated!");
    autoSyncIfConnected();
  });
});

document.getElementById("menuLeftBtn")?.addEventListener("click", () => {
  profile.menuSide = "left";
  saveLocalState();
  applyProfileUI();
  autoSyncIfConnected();
});

document.getElementById("menuRightBtn")?.addEventListener("click", () => {
  profile.menuSide = "right";
  saveLocalState();
  applyProfileUI();
  autoSyncIfConnected();
});

document.getElementById("pagesPlacementSelect")?.addEventListener("change", e => {
  profile.pagesPlace = e.target.value;
  saveLocalState();
  applyProfileUI();
  autoSyncIfConnected();
});

document.getElementById("saveProfileBtn")?.addEventListener("click", () => {
  profile.name = document.getElementById("adminNameInput").value.trim() || profile.name;
  profile.bio = document.getElementById("adminBioInput").value.trim() || profile.bio;
  profile.customInfo = document.getElementById("adminCustomInfoInput").value.trim();
  const file = document.getElementById("adminImageInput")?.files[0];
  if (file) {
    const r = new FileReader();
    r.onload = () => {
      profile.avatar = r.result;
      saveLocalState();
      applyProfileUI();
      showToast("Profile & Photo saved!");
      autoSyncIfConnected();
    };
    r.readAsDataURL(file);
  } else {
    saveLocalState();
    applyProfileUI();
    showToast("Profile saved!");
    autoSyncIfConnected();
  }
});

document.getElementById("saveSocialBtn")?.addEventListener("click", () => {
  socials = {
    whatsapp: document.getElementById("socWhatsapp").value.trim(),
    youtube: document.getElementById("socYoutube").value.trim(),
    facebook: document.getElementById("socFacebook").value.trim(),
    twitter: document.getElementById("socTwitter").value.trim(),
    telegram: document.getElementById("socTelegram").value.trim()
  };
  saveLocalState();
  applyProfileUI();
  showToast("Social links updated!");
  autoSyncIfConnected();
});

/* ================================ VISITORS & BLOCKED IPS ================================ */
function viewVisitorHistory(ip) {
  const v = visitors[ip];
  if (!v) return;
  const lines = (v.history || []).map(h =>
    typeof h === "object" ? `Date: ${h.date} | Time: ${h.time} | Stayed: ${h.duration || "1s"}` : h
  );
  alert(`Visit History for ${v.ip}:\n\n` + lines.join("\n"));
}

function renderVisitors() {
  updateSessionDuration();
  const tbody = document.getElementById("visitorsTableBody");
  if (!tbody) return;
  const list = Object.values(visitors);
  tbody.innerHTML =
    list
      .map(
        v => `
      <tr>
        <td><strong onclick="viewVisitorHistory('${v.ip}')" style="cursor:pointer;text-decoration:underline;">${v.ip}</strong></td>
        <td><small>${v.device}</small></td>
        <td>${v.count}</td>
        <td>
          <strong>${v.lastDate || ""}</strong><br>
          <small>${v.lastTime || v.lastSeen || ""}</small><br>
          <span style="font-size:11px; color:var(--primary); font-weight:bold;">Time: ${v.lastDuration || "1s"}</span>
        </td>
        <td><button class="btn-danger" onclick="blockIP('${v.ip}','Manual Block')">Block</button></td>
      </tr>
    `
      )
      .join("") || `<tr><td colspan="5">No visitors recorded yet.</td></tr>`;
}

document.getElementById("resetVisitorsBtn")?.addEventListener("click", () => {
  visitors = {};
  localStorage.setItem("ssc247_visitors", "{}");
  renderVisitors();
});

function blockIP(ip, reason) {
  if (!ip) return;
  if (ip === localStorage.getItem("ssc247_admin_ip")) {
    return showToast("Admin IP is whitelisted and cannot be blocked!");
  }
  if (!blockedIPs.some(b => b.ip === ip)) {
    blockedIPs.push({ ip, time: formatDate12Hr().full, reason: reason || "Manual" });
    localStorage.setItem("ssc247_blocked_ips", JSON.stringify(blockedIPs));
  }
  renderBlockedTable();
  showToast(`Blocked IP: ${ip}`);
}

function renderBlockedTable() {
  const tbody = document.getElementById("blockedTableBody");
  if (!tbody) return;
  tbody.innerHTML =
    blockedIPs
      .map(
        (b, i) => `
      <tr>
        <td>${b.ip}</td><td>${b.time}</td><td>${b.reason}</td>
        <td><button class="btn-success" onclick="unblockIP(${i})">Unblock</button></td>
      </tr>
    `
      )
      .join("") || `<tr><td colspan="4">No blocked IPs.</td></tr>`;
}

function unblockIP(i) {
  blockedIPs.splice(i, 1);
  localStorage.setItem("ssc247_blocked_ips", JSON.stringify(blockedIPs));
  renderBlockedTable();
}

document.getElementById("manualBlockBtn")?.addEventListener("click", () => {
  blockIP(
    document.getElementById("manualBlockIpInput").value.trim(),
    document.getElementById("manualBlockReasonInput").value.trim()
  );
});

/* ================================ ADMIN LOGIN & VIEW ================================ */
function openAdminPanel() {
  isAdminOpen = true;
  document.getElementById("publicView").style.display = "none";
  document.getElementById("adminView").style.display = "block";
  document.getElementById("loginCountDisplay").textContent = loginLogs.length;
  document.getElementById("loginHistoryBox").innerHTML = loginLogs
    .slice(0, 8)
    .map(l => `<div class="list-item"><small>${l}</small></div>`)
    .join("");

  injectAdminExtensions();
  hideRemovedFeatures();
  renderAdminTable();
  renderFoldersAdmin();
  renderCustomWidgetsAdmin();
  renderVisitors();
  renderBlockedTable();
  renderNavTabs();
  updateBackButton();

  const newCount = allPosts.filter(p => p.isNewlyAdded).length;
  if (newCount > 0) showToast(`${newCount} Newly Added post(s) from GitHub!`);
}

function closeAdminPanel() {
  isAdminOpen = false;
  document.getElementById("adminView").style.display = "none";
  document.getElementById("publicView").style.display = "block";
  renderNavTabs();
  renderPosts();
  updateBackButton();
}

document.getElementById("openAdminBtn")?.addEventListener("click", () => {
  const adminIP = localStorage.getItem("ssc247_admin_ip");
  if (adminIP && adminIP === currentIP) {
    openAdminPanel();
  } else {
    document.getElementById("loginModal").style.display = "flex";
    const inp = document.getElementById("adminPassInput");
    if (inp) {
      inp.value = "";
      inp.readOnly = true;
      setTimeout(() => inp.focus(), 100);
    }
  }
});

document.getElementById("loginCancelBtn")?.addEventListener("click", () => {
  document.getElementById("loginModal").style.display = "none";
});

document.getElementById("adminPassInput")?.addEventListener("input", async function () {
  const val = this.value.trim();
  if (val.length === 8) {
    await initSecurityHashes();
    const h = await sha256(val);
    if (h === localStorage.getItem("ssc247_pass_hash")) {
      document.getElementById("loginModal").style.display = "none";
      document.getElementById("loginError").textContent = "";
      this.value = "";
      loginLogs.unshift(`Login: ${formatDate12Hr().full} | IP: ${currentIP}`);
      localStorage.setItem("ssc247_login_logs", JSON.stringify(loginLogs));
      openAdminPanel();
    } else {
      document.getElementById("loginError").textContent = "Incorrect passcode.";
      this.value = "";
    }
  }
});

document.getElementById("adminLogoutBtn")?.addEventListener("click", () => {
  loginLogs.unshift(`Logout: ${formatDate12Hr().full} | IP: ${currentIP}`);
  localStorage.setItem("ssc247_login_logs", JSON.stringify(loginLogs));
  closeAdminPanel();
  showToast("Logged out securely.");
});

document.getElementById("whitelistMyIpBtn")?.addEventListener("click", () => {
  if (!currentIP || currentIP === "Unknown") return showToast("IP not detected yet.");
  if (confirm(`Confirm whitelisting your Admin IP: ${currentIP}?`)) {
    localStorage.setItem("ssc247_admin_ip", currentIP);
    showToast(`Admin IP whitelisted: ${currentIP}`);
  }
});

document.getElementById("resetLoginCountBtn")?.addEventListener("click", () => {
  loginLogs = [];
  localStorage.setItem("ssc247_login_logs", "[]");
  document.getElementById("loginCountDisplay").textContent = "0";
  document.getElementById("loginHistoryBox").innerHTML = "";
});

document.getElementById("updatePassBtn")?.addEventListener("click", async () => {
  await initSecurityHashes();
  const np = document.getElementById("newPassInput").value.trim();
  const rec = document.getElementById("confirmRecInput").value.trim();
  if (!np || !rec) return showToast("Enter both new password and recovery code.");
  if ((await sha256(rec)) !== localStorage.getItem("ssc247_rec_hash")) {
    return showToast("Invalid recovery code!");
  }
  localStorage.setItem("ssc247_pass_hash", await sha256(np));
  document.getElementById("newPassInput").value = "";
  document.getElementById("confirmRecInput").value = "";
  showToast("Admin password updated!");
});

// Drawer & Day/Night
const drawer = document.getElementById("sideDrawer");
const backdrop = document.getElementById("drawerBackdrop");
document.getElementById("menuToggleBtn")?.addEventListener("click", () => {
  drawer?.classList.add("open");
  if (backdrop) backdrop.style.display = "block";
});
const closeDrawer = () => {
  drawer?.classList.remove("open");
  if (backdrop) backdrop.style.display = "none";
};
document.getElementById("closeDrawerBtn")?.addEventListener("click", closeDrawer);
backdrop?.addEventListener("click", closeDrawer);

document.getElementById("themeToggle")?.addEventListener("click", function () {
  document.body.classList.toggle("dark-mode");
  this.textContent = document.body.classList.contains("dark-mode") ? "Night" : "Day";
});

document.getElementById("selectAllPosts")?.addEventListener("change", function () {
  document.querySelectorAll(".post-check").forEach(cb => (cb.checked = this.checked));
});

document.getElementById("refreshGithubBtn")?.addEventListener("click", () => loadGitHubPosts(true));

document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible") {
    fetchLiveSiteData();
    loadGitHubPosts(false);
  }
});

/* ================================ FAST BOOT ================================ */
(async function bootApp() {
  securePasswordInput();
  hideRemovedFeatures();
  initSecurityHashes();
  applyThemeColors();
  applyProfileUI();
  renderCustomWidgetsInDrawer();
  loadCachedPostsInstantly();
  trackVisitorIP();

  // Fetch live shared data first so all users see latest folders/posts/profile
  await fetchLiveSiteData();
  await loadGitHubPosts(false);
})();
