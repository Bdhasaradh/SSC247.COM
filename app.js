const GITHUB_USER = "Bdhasaradh";
const GITHUB_REPO = "SSC247.COM";
const POST_FOLDER = "Post";

/* ================================
   SCREENSHOT & INSPECT PROTECTION
================================ */
const protectOverlay = document.getElementById("protectOverlay");
const showProtect = (ms = 2200) => {
  protectOverlay.classList.add("active");
  if (ms > 0) setTimeout(() => protectOverlay.classList.remove("active"), ms);
};

// Block right-click & shortcut keys (PrintScreen, DevTools, Print, Save)
document.addEventListener("contextmenu", e => e.preventDefault());
document.addEventListener("keydown", e => {
  const k = e.key.toUpperCase();
  if (
    k === "PRINTSCREEN" ||
    k === "F12" ||
    (e.ctrlKey && e.shiftKey && ["I", "J", "C", "S"].includes(k)) ||
    (e.ctrlKey && ["U", "S", "P"].includes(k))
  ) {
    e.preventDefault();
    navigator.clipboard.writeText("").catch(() => {});
    showProtect(2500);
  }
});

// Trigger black overlay when user switches away / opens screenshot tool
window.addEventListener("blur", () => protectOverlay.classList.add("active"));
window.addEventListener("focus", () => protectOverlay.classList.remove("active"));
document.addEventListener("visibilitychange", () => {
  if (document.hidden) protectOverlay.classList.add("active");
  else protectOverlay.classList.remove("active");
});

// SHA-256 Hash Helper
async function sha256(str) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(str));
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, "0")).join("");
}

async function initSecurity() {
  if (!localStorage.getItem("ssc247_pass_hash")) localStorage.setItem("ssc247_pass_hash", await sha256("21514480"));
  if (!localStorage.getItem("ssc247_rec_hash")) localStorage.setItem("ssc247_rec_hash", await sha256("8525"));
}

/* ================================
   STATE
================================ */
let allPosts = [];
let postMeta = JSON.parse(localStorage.getItem("ssc247_post_meta") || "{}");
let folders = JSON.parse(localStorage.getItem("ssc247_folders") || JSON.stringify([
  { id: "home", title: "Home", subtitle: "", parentId: "" },
  { id: "exams", title: "Exams", subtitle: "", parentId: "" },
  { id: "constable", title: "Telangana Constable practice papers", subtitle: "", parentId: "" },
  { id: "pdfs", title: "PDFs", subtitle: "", parentId: "" }
]));
let slides = JSON.parse(localStorage.getItem("ssc247_slides") || "[]");
let themeColors = JSON.parse(localStorage.getItem("ssc247_theme_colors") || '{"primary":"#0d47a1","secondary":"#1976d2"}');
let profile = JSON.parse(localStorage.getItem("ssc247_profile") || '{"name":"SSC247 Admin","bio":"Free Exam & PDF Portal","avatar":"","menuSide":"left","pagesLocation":"footer"}');
let socialLinks = JSON.parse(localStorage.getItem("ssc247_social") || "{}");
let blockedMembers = JSON.parse(localStorage.getItem("ssc247_blocked") || "[]");
let visitors = JSON.parse(localStorage.getItem("ssc247_visitors") || "{}");
let sessionLogs = JSON.parse(localStorage.getItem("ssc247_session_logs") || "[]");
let failedAttempts = 0;
let currentSection = "Home";

const showToast = msg => {
  const t = document.getElementById("toast");
  t.textContent = msg;
  t.style.display = "block";
  setTimeout(() => (t.style.display = "none"), 2200);
};

/* VISITOR IP LOGGER */
async function logVisitor() {
  try {
    const res = await fetch("https://api.ipify.org?format=json");
    const { ip } = await res.json();
    const now = new Date().toLocaleString();
    const dev = navigator.userAgent.slice(0, 50);
    if (!visitors[ip]) {
      visitors[ip] = { ip, device: dev, visits: 0, lastSeen: now, history: [] };
    }
    visitors[ip].visits++;
    visitors[ip].lastSeen = now;
    visitors[ip].history.unshift(`Visited at ${now}`);
    localStorage.setItem("ssc247_visitors", JSON.stringify(visitors));
  } catch (e) {}
}

/* UI APPLY */
function applyTheme() {
  document.documentElement.style.setProperty("--primary", themeColors.primary);
  document.documentElement.style.setProperty("--secondary", themeColors.secondary);
}

function applyProfileAndSocial() {
  document.getElementById("drawerAdminName").textContent = profile.name;
  document.getElementById("drawerAdminBio").textContent = profile.bio;
  if (profile.avatar) document.getElementById("drawerAvatar").src = profile.avatar;

  const drawer = document.getElementById("sideDrawer");
  const topBar = document.getElementById("topBar");
  drawer.classList.remove("drawer-left", "drawer-right");
  topBar.classList.remove("menu-right");
  drawer.classList.add(profile.menuSide === "right" ? "drawer-right" : "drawer-left");
  if (profile.menuSide === "right") topBar.classList.add("menu-right");

  document.getElementById("footerPagesNav").style.display = profile.pagesLocation === "drawer" ? "none" : "flex";
  document.getElementById("drawerPagesNav").style.display = profile.pagesLocation === "drawer" ? "flex" : "none";

  const socMap = [
    { key: "whatsapp", label: "WhatsApp", icon: "💬" },
    { key: "youtube", label: "YouTube", icon: "▶️" },
    { key: "facebook", label: "Facebook", icon: "📘" },
    { key: "twitter", label: "Twitter", icon: "🐦" },
    { key: "telegram", label: "Telegram", icon: "✈️" }
  ];
  document.getElementById("drawerSocialLinks").innerHTML = socMap
    .filter(s => socialLinks[s.key])
    .map(s => `<a href="${socialLinks[s.key]}" target="_blank" class="social-chip">${s.icon} ${s.label}</a>`)
    .join("");
}

/* LOAD GITHUB POSTS */
async function loadGitHubPosts() {
  try {
    const res = await fetch(`https://api.github.com/repos/${GITHUB_USER}/${GITHUB_REPO}/contents/${POST_FOLDER}`);
    if (!res.ok) throw new Error("Post folder not found.");
    const files = await res.json();

    allPosts = files
      .filter(f => f.type === "file" && (f.name.endsWith(".html") || f.name.endsWith(".pdf")))
      .map(f => {
        const cleanTitle = f.name.replace(/\.(html|pdf)$/i, "").replace(/[-_]/g, " ");
        const saved = postMeta[f.name] || {};
        return {
          name: f.name,
          title: saved.title !== undefined ? saved.title : cleanTitle,
          url: `${POST_FOLDER}/${f.name}`,
          releaseDate: saved.releaseDate || new Date().toLocaleDateString(),
          sections: saved.sections || ["Home"],
          mode: saved.mode || (f.name.endsWith(".pdf") ? "PDF" : "Open"),
          visibility: saved.visibility || "Public",
          trending: !!saved.trending,
          trendingLabel: saved.trendingLabel || "NEW",
          pinned: !!saved.pinned
        };
      });

    renderNavTabs();
    renderSlides();
    renderPosts();
    renderAdminTable();
  } catch (err) {
    document.getElementById("postsGrid").innerHTML = `<p class="error-text">${err.message}</p>`;
  }
}

/* NAVIGATION */
function jumpToSection(sectionName) {
  currentSection = sectionName;
  document.getElementById("adminView").style.display = "none";
  document.getElementById("publicView").style.display = "block";
  document.getElementById("globalBackBtn").style.display = sectionName === "Home" ? "none" : "inline-block";
  history.pushState({ section: sectionName }, "", "#" + encodeURIComponent(sectionName));
  renderNavTabs();
  renderPosts();
}
document.getElementById("globalBackBtn").addEventListener("click", () => jumpToSection("Home"));
window.addEventListener("popstate", () => {
  if (window.location.hash !== "#admin") {
    document.getElementById("adminView").style.display = "none";
    document.getElementById("publicView").style.display = "block";
  }
});

function renderNavTabs() {
  document.getElementById("sectionNav").innerHTML = folders.filter(f => !f.parentId).map(f => `
    <button class="nav-tab ${currentSection === f.title ? 'active' : ''}" onclick="jumpToSection('${f.title.replace(/'/g, "\\'")}')">${f.title}</button>
  `).join("");
  document.getElementById("assignCheckboxes").innerHTML = folders.map(f => `
    <label><input type="checkbox" class="target-sec" value="${f.title}"> ${f.title}</label>
  `).join("");
}

function renderSlides() {
  document.getElementById("headerSlidesWrap").innerHTML = slides.map(s =>
    s.link ? `<a href="${s.link}" target="_blank" class="slide-banner">📢 ${s.text}</a>` : `<div class="slide-banner">📢 ${s.text}</div>`
  ).join("");
}

/* PUBLIC POSTS WITH SEPARATE COPY LINK & SHARE BUTTONS */
function renderPosts() {
  const grid = document.getElementById("postsGrid");
  const list = allPosts
    .filter(p => p.visibility === "Public" && p.sections.includes(currentSection))
    .sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0));

  if (!list.length) {
    grid.innerHTML = `<p class="status-msg">No public posts in "${currentSection}".</p>`;
    return;
  }

  grid.innerHTML = list.map((p, i) => {
    const btnText = p.mode === "PDF" ? "Open PDF →" : (p.mode === "Exam" ? "Start Exam →" : "Open →");
    const btnCls = p.mode === "PDF" ? "pdf-mode" : (p.mode === "Exam" ? "exam-mode" : "");
    const shareUrl = `${window.location.origin}/${p.url}`;
    return `
      <div class="post-card">
        <div>
          <div class="card-top-meta">
            <div>
              <span class="badge">${p.pinned ? "📌 " : ""}${currentSection}</span>
              ${p.trending ? `<span class="badge-trending">🔥 ${p.trendingLabel}</span>` : ""}
            </div>
            <small>#${i + 1}</small>
          </div>
          <div class="post-title">${p.title}</div>
        </div>
        <div class="card-footer">
          <div class="card-actions-left">
            <button class="copy-btn" onclick="copyOnlyLink('${shareUrl}')">📋 Copy Link</button>
            <button class="share-btn" onclick="shareToWA('${shareUrl}', '${encodeURIComponent(p.title)}')">💬 Share</button>
          </div>
          <a href="${p.url}" class="open-btn ${btnCls}">${btnText}</a>
        </div>
      </div>`;
  }).join("");
}

// Copy ONLY the link
function copyOnlyLink(url) {
  navigator.clipboard.writeText(url).then(() => {
    showToast("Link copied!");
  }).catch(() => {
    showToast("Copy failed.");
  });
}

// Share directly to WhatsApp without copying to clipboard
function shareToWA(url, encTitle) {
  const msg = `Welcome to SSC247.com!\n*${decodeURIComponent(encTitle)}*\n${url}`;
  window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, "_blank");
}

/* ADMIN TABLE */
function renderAdminTable() {
  document.getElementById("adminTableBody").innerHTML = allPosts.map((p, i) => `
    <tr>
      <td><input type="checkbox" class="post-check" value="${p.name}"></td>
      <td>${i + 1}</td>
      <td>
        <input type="text" class="inline-edit-title" value="${p.title.replace(/"/g, '&quot;')}" onchange="saveTitle('${p.name}', this.value)">
        <span class="meta-date">${p.releaseDate} • ${p.url}</span>
      </td>
      <td><button class="toggle-btn ${p.visibility === 'Public' ? 'toggle-public' : 'toggle-private'}" onclick="toggleVis('${p.name}')">${p.visibility}</button></td>
      <td><button class="toggle-btn ${p.trending ? 'toggle-private' : ''}" onclick="toggleTrend('${p.name}')">${p.trending ? "🔥 On" : "Mark"}</button></td>
      <td><button class="toggle-btn ${p.pinned ? 'toggle-private' : ''}" onclick="togglePin('${p.name}')">${p.pinned ? "📌" : "Pin"}</button></td>
      <td><small>${p.sections.join(", ")} (${p.mode})</small></td>
    </tr>`).join("");
}

const saveMeta = () => localStorage.setItem("ssc247_post_meta", JSON.stringify(postMeta));
function saveTitle(name, val) {
  postMeta[name] = { ...(postMeta[name] || {}), title: val.trim() };
  saveMeta();
  const p = allPosts.find(x => x.name === name);
  if (p) p.title = val.trim();
  renderPosts(); showToast("Saved!");
}
function toggleVis(name) {
  const p = allPosts.find(x => x.name === name);
  p.visibility = p.visibility === "Public" ? "Private" : "Public";
  postMeta[name] = { ...(postMeta[name] || {}), visibility: p.visibility };
  saveMeta(); renderPosts(); renderAdminTable();
}
function toggleTrend(name) {
  const p = allPosts.find(x => x.name === name);
  p.trending = !p.trending;
  postMeta[name] = { ...(postMeta[name] || {}), trending: p.trending };
  saveMeta(); renderPosts(); renderAdminTable();
}
function togglePin(name) {
  const p = allPosts.find(x => x.name === name);
  p.pinned = !p.pinned;
  postMeta[name] = { ...(postMeta[name] || {}), pinned: p.pinned };
  saveMeta(); renderPosts(); renderAdminTable();
}

document.getElementById("applyTickedBtn").addEventListener("click", () => {
  const checked = [...document.querySelectorAll(".post-check:checked")].map(el => el.value);
  const secs = [...document.querySelectorAll(".target-sec:checked")].map(el => el.value);
  const mode = document.getElementById("buttonModeSelect").value;
  if (!checked.length || !secs.length) return showToast("Select posts & section.");
  checked.forEach(n => { postMeta[n] = { ...(postMeta[n] || {}), sections: secs, mode }; });
  saveMeta(); loadGitHubPosts(); showToast("Moved to selected section!");
});

/* FOLDERS & POST PICKER */
function renderFoldersAdmin() {
  document.getElementById("folderParentSelect").innerHTML = `<option value="">-- Top Level Section --</option>` +
    folders.map(f => `<option value="${f.id}">${f.title}</option>`).join("");
  document.getElementById("folderPostPicker").innerHTML = allPosts.map(p => `
    <label><input type="checkbox" class="folder-pick-post" value="${p.name}"> ${p.title}</label>
  `).join("");
  document.getElementById("foldersList").innerHTML = folders.map(f => `
    <div class="list-item">
      <button class="btn-primary" onclick="jumpToSection('${f.title.replace(/'/g, "\\'")}')">Open ${f.title}</button>
      <button class="btn-danger" onclick="deleteFolder('${f.id}')">Delete</button>
    </div>`).join("");
}
function deleteFolder(id) {
  folders = folders.filter(f => f.id !== id && f.parentId !== id);
  localStorage.setItem("ssc247_folders", JSON.stringify(folders));
  renderFoldersAdmin(); renderNavTabs();
}
document.getElementById("addFolderBtn").addEventListener("click", () => {
  const title = document.getElementById("folderTitleInput").value.trim();
  const subtitle = document.getElementById("folderSubtitleInput").value.trim();
  const parentId = document.getElementById("folderParentSelect").value;
  if (!title) return;
  folders.push({ id: "f_" + Date.now(), title, subtitle, parentId });
  localStorage.setItem("ssc247_folders", JSON.stringify(folders));
  const picked = [...document.querySelectorAll(".folder-pick-post:checked")].map(el => el.value);
  picked.forEach(name => { postMeta[name] = { ...(postMeta[name] || {}), sections: [title] }; });
  saveMeta();
  document.getElementById("folderTitleInput").value = "";
  loadGitHubPosts(); renderFoldersAdmin(); showToast("Folder & posts saved!");
});

/* SLIDES, THEME, PROFILE, SOCIAL */
function renderSlidesAdmin() {
  document.getElementById("slidesList").innerHTML = slides.map((s, i) => `
    <div class="list-item"><span>${s.text}</span><button class="btn-danger" onclick="slides.splice(${i},1);localStorage.setItem('ssc247_slides',JSON.stringify(slides));renderSlidesAdmin();renderSlides();">Delete</button></div>
  `).join("");
}
document.getElementById("addSlideBtn").addEventListener("click", () => {
  const text = document.getElementById("slideTextInput").value.trim();
  const link = document.getElementById("slideLinkInput").value.trim();
  if (!text) return;
  slides.push({ text, link });
  localStorage.setItem("ssc247_slides", JSON.stringify(slides));
  document.getElementById("slideTextInput").value = "";
  renderSlidesAdmin(); renderSlides();
});

document.querySelectorAll(".swatch").forEach(btn => btn.addEventListener("click", () => {
  themeColors = { primary: btn.dataset.primary, secondary: btn.dataset.secondary };
  localStorage.setItem("ssc247_theme_colors", JSON.stringify(themeColors));
  applyTheme(); showToast("Color updated live!");
}));

document.getElementById("menuLeftBtn").addEventListener("click", () => { profile.menuSide = "left"; localStorage.setItem("ssc247_profile", JSON.stringify(profile)); applyProfileAndSocial(); });
document.getElementById("menuRightBtn").addEventListener("click", () => { profile.menuSide = "right"; localStorage.setItem("ssc247_profile", JSON.stringify(profile)); applyProfileAndSocial(); });
document.getElementById("pagesFooterBtn").addEventListener("click", () => { profile.pagesLocation = "footer"; localStorage.setItem("ssc247_profile", JSON.stringify(profile)); applyProfileAndSocial(); });
document.getElementById("pagesDrawerBtn").addEventListener("click", () => { profile.pagesLocation = "drawer"; localStorage.setItem("ssc247_profile", JSON.stringify(profile)); applyProfileAndSocial(); });

document.getElementById("saveProfileBtn").addEventListener("click", () => {
  profile.name = document.getElementById("adminNameInput").value.trim() || profile.name;
  profile.bio = document.getElementById("adminBioInput").value.trim() || profile.bio;
  const f = document.getElementById("adminImageInput").files[0];
  if (f) {
    const r = new FileReader();
    r.onload = () => { profile.avatar = r.result; localStorage.setItem("ssc247_profile", JSON.stringify(profile)); applyProfileAndSocial(); showToast("Profile saved!"); };
    r.readAsDataURL(f);
  } else {
    localStorage.setItem("ssc247_profile", JSON.stringify(profile)); applyProfileAndSocial(); showToast("Profile saved!");
  }
});

document.getElementById("saveSocialBtn").addEventListener("click", () => {
  socialLinks = {
    whatsapp: document.getElementById("socWhatsapp").value.trim(),
    youtube: document.getElementById("socYoutube").value.trim(),
    facebook: document.getElementById("socFacebook").value.trim(),
    twitter: document.getElementById("socTwitter").value.trim(),
    telegram: document.getElementById("socTelegram").value.trim()
  };
  localStorage.setItem("ssc247_social", JSON.stringify(socialLinks));
  applyProfileAndSocial(); showToast("Social links updated!");
});

/* VISITORS & BLOCKED */
function renderVisitors() {
  const list = Object.values(visitors);
  document.getElementById("visitorsTableBody").innerHTML = list.length ? list.map(v => `
    <tr>
      <td><strong>${v.ip}</strong></td><td>${v.visits}</td><td>${v.lastSeen}</td>
      <td><small>${v.device}</small></td>
      <td><button class="btn-primary" onclick="viewVisitorHistory('${v.ip}')">History</button></td>
    </tr>`).join("") : `<tr><td colspan="5">No visitor logs yet.</td></tr>`;
}
function viewVisitorHistory(ip) {
  document.getElementById("historyContent").innerHTML = visitors[ip].history.map(h => `<div>• ${h}</div>`).join("");
  document.getElementById("historyModal").style.display = "flex";
}
document.getElementById("closeHistoryBtn").addEventListener("click", () => document.getElementById("historyModal").style.display = "none");
document.getElementById("resetVisitorsBtn").addEventListener("click", () => { visitors = {}; localStorage.setItem("ssc247_visitors", "{}"); renderVisitors(); });

function renderBlocked() {
  document.getElementById("blockedTableBody").innerHTML = blockedMembers.length ? blockedMembers.map((b, i) => `
    <tr><td>${b.device}</td><td>${b.time}</td><td>${b.reason}</td><td><button class="btn-success" onclick="blockedMembers.splice(${i},1);localStorage.setItem('ssc247_blocked',JSON.stringify(blockedMembers));renderBlocked();">Unblock</button></td></tr>
  `).join("") : `<tr><td colspan="4">No blocked devices.</td></tr>`;
}
document.getElementById("manualBlockBtn").addEventListener("click", () => {
  const val = document.getElementById("manualBlockInput").value.trim();
  if (!val) return;
  blockedMembers.push({ device: val, time: new Date().toLocaleString(), reason: "Manual Admin Block" });
  localStorage.setItem("ssc247_blocked", JSON.stringify(blockedMembers));
  document.getElementById("manualBlockInput").value = "";
  renderBlocked();
});

/* ================================
   AUTO-OPEN LOGIN & 3-STRIKE RECOVERY
================================ */
function updateTrustButtonUI() {
  const isTrusted = localStorage.getItem("ssc247_trusted") === "true";
  const btn = document.getElementById("confirmDeviceTopBtn");
  const chk = document.getElementById("adminTrustToggle");
  chk.checked = isTrusted;
  if (isTrusted) {
    btn.classList.add("trusted");
    btn.textContent = "✓ Device Confirmed";
  } else {
    btn.classList.remove("trusted");
    btn.textContent = "✅ Confirm This Device";
  }
}

document.getElementById("confirmDeviceTopBtn").addEventListener("click", () => {
  localStorage.setItem("ssc247_trusted", "true");
  updateTrustButtonUI();
  showToast("Device confirmed & trusted!");
});
document.getElementById("adminTrustToggle").addEventListener("change", function () {
  if (this.checked) localStorage.setItem("ssc247_trusted", "true");
  else localStorage.removeItem("ssc247_trusted");
  updateTrustButtonUI();
});

function renderSessionLogs() {
  document.getElementById("loginCountDisplay").textContent = localStorage.getItem("ssc247_login_count") || "0";
  document.getElementById("logoutCountDisplay").textContent = localStorage.getItem("ssc247_logout_count") || "0";
  document.getElementById("adminSessionLogs").innerHTML = sessionLogs.slice(0, 10).map(l => `<div class="list-item"><span>${l}</span></div>`).join("");
  updateTrustButtonUI();
}

function openAdminPanel() {
  document.getElementById("publicView").style.display = "none";
  document.getElementById("adminView").style.display = "block";
  document.getElementById("globalBackBtn").style.display = "inline-block";
  history.pushState({ view: "admin" }, "", "#admin");
  renderFoldersAdmin();
  renderSlidesAdmin();
  renderVisitors();
  renderBlocked();
  renderSessionLogs();
}

function completeAdminLogin() {
  failedAttempts = 0;
  const li = parseInt(localStorage.getItem("ssc247_login_count") || "0", 10) + 1;
  localStorage.setItem("ssc247_login_count", String(li));
  sessionLogs.unshift(`Login at ${new Date().toLocaleString()} (${navigator.userAgent.slice(0, 30)})`);
  localStorage.setItem("ssc247_session_logs", JSON.stringify(sessionLogs));
  document.getElementById("loginModal").style.display = "none";
  document.getElementById("adminPassInput").value = "";
  document.getElementById("recoveryInput").value = "";
  document.getElementById("recoveryWrap").style.display = "none";
  document.getElementById("loginError").textContent = "";
  openAdminPanel();
}

document.getElementById("openAdminBtn").addEventListener("click", () => {
  if (localStorage.getItem("ssc247_device_blocked") === "true") {
    return showToast("This device is blocked by Admin.");
  }
  if (localStorage.getItem("ssc247_trusted") === "true") {
    openAdminPanel();
  } else {
    document.getElementById("loginModal").style.display = "flex";
    document.getElementById("adminPassInput").value = "";
    document.getElementById("adminPassInput").focus();
  }
});

// Auto-open immediately as user types correct password (no Enter button needed, no length limit)
document.getElementById("adminPassInput").addEventListener("input", async function () {
  await initSecurity();
  const h = await sha256(this.value);
  if (h === localStorage.getItem("ssc247_pass_hash")) {
    completeAdminLogin();
  }
});

// Track failed attempts when user presses Enter/Return on keyboard
document.getElementById("adminPassInput").addEventListener("keydown", async function (e) {
  if (e.key !== "Enter") return;
  await initSecurity();
  const h = await sha256(this.value);
  if (h === localStorage.getItem("ssc247_pass_hash")) {
    completeAdminLogin();
  } else {
    failedAttempts++;
    this.value = "";
    document.getElementById("loginError").textContent = `Wrong PIN (${failedAttempts}/3).`;
    if (failedAttempts >= 3) {
      document.getElementById("recoveryWrap").style.display = "block";
      document.getElementById("recoveryInput").focus();
    }
  }
});

// Auto-open on correct recovery code; block device on wrong Enter
document.getElementById("recoveryInput").addEventListener("input", async function () {
  await initSecurity();
  if ((await sha256(this.value)) === localStorage.getItem("ssc247_rec_hash")) {
    completeAdminLogin();
  }
});
document.getElementById("recoveryInput").addEventListener("keydown", async function (e) {
  if (e.key !== "Enter") return;
  await initSecurity();
  if ((await sha256(this.value)) === localStorage.getItem("ssc247_rec_hash")) {
    completeAdminLogin();
  } else {
    blockedMembers.push({
      device: navigator.userAgent.slice(0, 50),
      time: new Date().toLocaleString(),
      reason: "3 Failed PINs + Wrong Recovery Code"
    });
    localStorage.setItem("ssc247_blocked", JSON.stringify(blockedMembers));
    localStorage.setItem("ssc247_device_blocked", "true");
    document.getElementById("loginModal").style.display = "none";
    showToast("Access blocked! Device logged.");
  }
});

document.getElementById("loginCancelBtn").addEventListener("click", () => {
  document.getElementById("loginModal").style.display = "none";
});
document.getElementById("closeAdminBtn").addEventListener("click", () => jumpToSection(currentSection));

document.getElementById("adminLogoutBtn").addEventListener("click", () => {
  localStorage.removeItem("ssc247_trusted");
  const lo = parseInt(localStorage.getItem("ssc247_logout_count") || "0", 10) + 1;
  localStorage.setItem("ssc247_logout_count", String(lo));
  sessionLogs.unshift(`Logout at ${new Date().toLocaleString()} (${navigator.userAgent.slice(0, 30)})`);
  localStorage.setItem("ssc247_session_logs", JSON.stringify(sessionLogs));
  jumpToSection("Home");
  showToast("Logged out securely.");
});

document.getElementById("resetLogsBtn").addEventListener("click", () => {
  localStorage.setItem("ssc247_login_count", "0");
  localStorage.setItem("ssc247_logout_count", "0");
  sessionLogs = [];
  localStorage.setItem("ssc247_session_logs", "[]");
  renderSessionLogs();
});

document.getElementById("updatePassBtn").addEventListener("click", async () => {
  const rec = document.getElementById("reqRecoveryInput").value;
  const np = document.getElementById("newPassInput").value;
  if (!rec || !np) return showToast("Enter Recovery Code & New Password.");
  if ((await sha256(rec)) !== localStorage.getItem("ssc247_rec_hash")) {
    return showToast("Invalid Recovery Code!");
  }
  localStorage.setItem("ssc247_pass_hash", await sha256(np));
  document.getElementById("reqRecoveryInput").value = "";
  document.getElementById("newPassInput").value = "";
  showToast("Password updated!");
});

/* TABS & DRAWER */
document.querySelectorAll(".admin-tab").forEach(tab => tab.addEventListener("click", () => {
  document.querySelectorAll(".admin-tab, .admin-tab-content").forEach(el => el.classList.remove("active"));
  tab.classList.add("active");
  document.getElementById(tab.dataset.tab).classList.add("active");
}));

const drawer = document.getElementById("sideDrawer");
const backdrop = document.getElementById("drawerBackdrop");
document.getElementById("menuToggleBtn").addEventListener("click", () => { drawer.classList.add("open"); backdrop.style.display = "block"; });
const closeDrawer = () => { drawer.classList.remove("open"); backdrop.style.display = "none"; };
document.getElementById("closeDrawerBtn").addEventListener("click", closeDrawer);
backdrop.addEventListener("click", closeDrawer);

document.getElementById("themeToggle").addEventListener("click", function () {
  document.body.classList.toggle("dark-mode");
  this.textContent = document.body.classList.contains("dark-mode") ? "🌙 Night" : "☀️ Day";
});
document.getElementById("selectAllPosts").addEventListener("change", function () {
  document.querySelectorAll(".post-check").forEach(cb => (cb.checked = this.checked));
});
document.getElementById("refreshGithubBtn").addEventListener("click", loadGitHubPosts);

/* BOOT */
initSecurity();
logVisitor();
applyTheme();
applyProfileAndSocial();
loadGitHubPosts();
document.getElementById("downloadSitemapBtn").addEventListener("click", () => {
  const baseUrl = "https://ssc247.com";
  const staticPages = ["", "about.html", "contact.html", "privacy-policy.html", "terms.html", "disclaimer.html"];
  const publicPosts = allPosts.filter(p => p.visibility === "Public");

  let xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n`;

  staticPages.forEach(page => {
    xml += `  <url>\n    <loc>${baseUrl}/${page}</loc>\n    <changefreq>${page === "" ? "daily" : "monthly"}</changefreq>\n    <priority>${page === "" ? "1.0" : "0.6"}</priority>\n  </url>\n`;
  });

  publicPosts.forEach(p => {
    const cleanUrl = `${baseUrl}/${encodeURI(p.url)}`;
    xml += `  <url>\n    <loc>${cleanUrl}</loc>\n    <changefreq>weekly</changefreq>\n    <priority>0.8</priority>\n  </url>\n`;
  });

  xml += `</urlset>`;

  const blob = new Blob([xml], { type: "application/xml" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "sitemap.xml";
  a.click();
  URL.revokeObjectURL(a.href);
  showToast("sitemap.xml downloaded! Upload it to GitHub root.");
});
