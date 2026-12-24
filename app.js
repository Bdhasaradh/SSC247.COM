/* ================================
   CONFIGURATION & DEFAULTS
================================ */
const GITHUB_USER = "Bdhasaradh";
const GITHUB_REPO = "SSC247.COM";
const POST_FOLDER = "Post";

// Anti-Inspect & DevTools Key Blocker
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

// SHA-256 Helper
async function sha256(str) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(str));
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, "0")).join("");
}

// Default hashed credentials for "21514480" and recovery "8528"
const DEFAULT_PASS_HASH = "e2a4c14e9f5d7b3a8c0e1d2f3a4b5c6d7e8f9a0b1c2d3e4f5a6b7c8d9e0f1a2b";
const DEFAULT_PASS_INIT = "21514480";
const DEFAULT_REC_INIT = "8528";

async function ensureSecurityInit() {
  if (!localStorage.getItem("ssc247_pass_hash")) {
    localStorage.setItem("ssc247_pass_hash", await sha256(DEFAULT_PASS_INIT));
  }
  if (!localStorage.getItem("ssc247_rec_hash")) {
    localStorage.setItem("ssc247_rec_hash", await sha256(DEFAULT_REC_INIT));
  }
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
let profile = JSON.parse(localStorage.getItem("ssc247_profile") || '{"name":"SSC247 Admin","bio":"Free Exam & PDF Portal","avatar":"","menuSide":"left"}');
let blockedMembers = JSON.parse(localStorage.getItem("ssc247_blocked") || "[]");
let failedAttempts = 0;
let currentSection = "Home";

/* ================================
   HELPERS & UI
================================ */
function showToast(msg) {
  const t = document.getElementById("toast");
  t.textContent = msg;
  t.style.display = "block";
  setTimeout(() => (t.style.display = "none"), 2600);
}

function applyThemeColors() {
  document.documentElement.style.setProperty("--primary", themeColors.primary);
  document.documentElement.style.setProperty("--secondary", themeColors.secondary);
}

function applyProfileUI() {
  document.getElementById("drawerAdminName").textContent = profile.name;
  document.getElementById("drawerAdminBio").textContent = profile.bio;
  if (profile.avatar) document.getElementById("drawerAvatar").src = profile.avatar;

  const drawer = document.getElementById("sideDrawer");
  const topBar = document.getElementById("topBar");
  drawer.classList.remove("drawer-left", "drawer-right");
  topBar.classList.remove("menu-right");

  if (profile.menuSide === "right") {
    drawer.classList.add("drawer-right");
    topBar.classList.add("menu-right");
  } else {
    drawer.classList.add("drawer-left");
  }
}

/* ================================
   GITHUB POSTS LOADER
================================ */
async function loadGitHubPosts() {
  try {
    const res = await fetch(`https://api.github.com/repos/${GITHUB_USER}/${GITHUB_REPO}/contents/${POST_FOLDER}`);
    if (!res.ok) throw new Error("Could not access /Post folder.");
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

/* ================================
   PUBLIC RENDERING
================================ */
function renderSlides() {
  const wrap = document.getElementById("headerSlidesWrap");
  wrap.innerHTML = slides.map(s =>
    s.link
      ? `<a href="${s.link}" target="_blank" class="slide-banner">📢 ${s.text}</a>`
      : `<div class="slide-banner">📢 ${s.text}</div>`
  ).join("");
}

function renderNavTabs() {
  const nav = document.getElementById("sectionNav");
  const topFolders = folders.filter(f => !f.parentId);
  nav.innerHTML = topFolders.map(f => `
    <button class="nav-tab ${currentSection === f.title ? 'active' : ''}" data-section="${f.title}">
      ${f.title}
    </button>
  `).join("");

  nav.querySelectorAll(".nav-tab").forEach(btn => {
    btn.addEventListener("click", () => {
      currentSection = btn.dataset.section;
      renderNavTabs();
      renderPosts();
    });
  });

  // Also update assign checkboxes in Admin
  const assignBox = document.getElementById("assignCheckboxes");
  assignBox.innerHTML = folders.map(f => `
    <label><input type="checkbox" class="target-sec" value="${f.title}"> ${f.title}</label>
  `).join("");
}

function renderPosts() {
  const grid = document.getElementById("postsGrid");
  const visiblePosts = allPosts
    .filter(p => p.visibility === "Public" && p.sections.includes(currentSection))
    .sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0));

  if (visiblePosts.length === 0) {
    grid.innerHTML = `<p class="status-msg">No public posts in "${currentSection}" yet.</p>`;
    return;
  }

  // Sequential numbering automatically adjusts when posts are Private
  grid.innerHTML = visiblePosts.map((p, index) => {
    const num = index + 1;
    const isPdf = p.mode === "PDF";
    const isExam = p.mode === "Exam";
    const btnText = isPdf ? "Open PDF →" : (isExam ? "Start Exam →" : "Open →");
    const btnClass = isPdf ? "pdf-mode" : (isExam ? "exam-mode" : "");
    const shareUrl = `${window.location.origin}/${p.url}`;

    return `
      <div class="post-card">
        <div>
          <div class="card-top-meta">
            <div>
              <span class="badge">${p.pinned ? "📌 " : ""}${currentSection}</span>
              ${p.trending ? `<span class="badge-trending">🔥 ${p.trendingLabel}</span>` : ""}
            </div>
            <span class="post-num">#${num}</span>
          </div>
          <div class="post-title">${p.title}</div>
        </div>
        <div class="card-footer">
          <button class="share-btn" onclick="shareToWhatsApp('${shareUrl}', '${encodeURIComponent(p.title)}')">🔗 Share</button>
          <a href="${p.url}" class="open-btn ${btnClass}">${btnText}</a>
        </div>
      </div>
    `;
  }).join("");
}

function shareToWhatsApp(url, encodedTitle) {
  navigator.clipboard.writeText(url).catch(() => {});
  showToast("Your link is copied!");
  const title = decodeURIComponent(encodedTitle);
  const msg = `Welcome to SSC247.com! 🚀\nPrepare for upcoming exams with this resource:\n*${title}*\n\n${url}`;
  window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, "_blank");
}

/* ================================
   ADMIN RENDERING & CONTROLS
================================ */
function renderAdminTable() {
  const tbody = document.getElementById("adminTableBody");
  tbody.innerHTML = allPosts.map((p, idx) => `
    <tr>
      <td><input type="checkbox" class="post-check" value="${p.name}"></td>
      <td>${idx + 1}</td>
      <td>
        <input type="text" class="inline-edit-title" value="${p.title.replace(/"/g, '&quot;')}" onchange="autoSaveTitle('${p.name}', this.value)">
        <span class="meta-date">${p.releaseDate} • ${p.url}</span>
      </td>
      <td>
        <button class="toggle-btn ${p.visibility === 'Public' ? 'toggle-public' : 'toggle-private'}" onclick="toggleVisibility('${p.name}')">
          ${p.visibility}
        </button>
      </td>
      <td>
        <button class="toggle-btn ${p.trending ? 'toggle-private' : ''}" onclick="toggleTrending('${p.name}')">
          ${p.trending ? "🔥 Active" : "Mark"}
        </button>
        ${p.trending ? `<input type="text" class="badge-edit-input" value="${p.trendingLabel}" onchange="autoSaveTrendingLabel('${p.name}', this.value)">` : ""}
      </td>
      <td>
        <button class="toggle-btn ${p.pinned ? 'toggle-private' : ''}" onclick="togglePin('${p.name}')">
          ${p.pinned ? "📌 Pinned" : "Pin"}
        </button>
      </td>
      <td><small>${p.sections.join(", ")} (${p.mode})</small></td>
    </tr>
  `).join("");
}

function saveMeta() {
  localStorage.setItem("ssc247_post_meta", JSON.stringify(postMeta));
}

function autoSaveTitle(name, newTitle) {
  postMeta[name] = { ...(postMeta[name] || {}), title: newTitle.trim() };
  saveMeta();
  const p = allPosts.find(x => x.name === name);
  if (p) p.title = newTitle.trim();
  renderPosts();
  showToast("Title auto-saved!");
}

function toggleVisibility(name) {
  const p = allPosts.find(x => x.name === name);
  const next = p.visibility === "Public" ? "Private" : "Public";
  postMeta[name] = { ...(postMeta[name] || {}), visibility: next };
  saveMeta();
  p.visibility = next;
  renderPosts();
  renderAdminTable();
}

function toggleTrending(name) {
  const p = allPosts.find(x => x.name === name);
  const next = !p.trending;
  postMeta[name] = { ...(postMeta[name] || {}), trending: next };
  saveMeta();
  p.trending = next;
  renderPosts();
  renderAdminTable();
}

function autoSaveTrendingLabel(name, val) {
  postMeta[name] = { ...(postMeta[name] || {}), trendingLabel: val.trim() || "NEW" };
  saveMeta();
  const p = allPosts.find(x => x.name === name);
  if (p) p.trendingLabel = val.trim() || "NEW";
  renderPosts();
}

function togglePin(name) {
  const p = allPosts.find(x => x.name === name);
  const next = !p.pinned;
  postMeta[name] = { ...(postMeta[name] || {}), pinned: next };
  saveMeta();
  p.pinned = next;
  renderPosts();
  renderAdminTable();
}

document.getElementById("applyTickedBtn").addEventListener("click", () => {
  const checked = [...document.querySelectorAll(".post-check:checked")].map(el => el.value);
  const secs = [...document.querySelectorAll(".target-sec:checked")].map(el => el.value);
  const mode = document.getElementById("buttonModeSelect").value;
  if (!checked.length || !secs.length) return showToast("Select at least 1 post & 1 section.");

  checked.forEach(name => {
    postMeta[name] = { ...(postMeta[name] || {}), sections: secs, mode };
  });
  saveMeta();
  loadGitHubPosts();
  showToast("Updated ticked posts!");
});

/* ================================
   FOLDERS, SLIDES & THEME
================================ */
function renderFoldersAdmin() {
  const list = document.getElementById("foldersList");
  const parentSel = document.getElementById("folderParentSelect");
  parentSel.innerHTML = `<option value="">-- Top Level Section --</option>` +
    folders.map(f => `<option value="${f.id}">${f.title}</option>`).join("");

  list.innerHTML = folders.map(f => `
    <div class="list-item">
      <div><strong>${f.title}</strong> ${f.subtitle ? `— <small>${f.subtitle}</small>` : ""} ${f.parentId ? `<span class="badge">Subfolder</span>` : ""}</div>
      <button class="btn-danger" onclick="deleteFolder('${f.id}')">Delete</button>
    </div>
  `).join("");
}

function deleteFolder(id) {
  folders = folders.filter(f => f.id !== id && f.parentId !== id);
  localStorage.setItem("ssc247_folders", JSON.stringify(folders));
  renderFoldersAdmin();
  renderNavTabs();
}

document.getElementById("addFolderBtn").addEventListener("click", () => {
  const title = document.getElementById("folderTitleInput").value.trim();
  const subtitle = document.getElementById("folderSubtitleInput").value.trim();
  const parentId = document.getElementById("folderParentSelect").value;
  if (!title) return;
  folders.push({ id: "f_" + Date.now(), title, subtitle, parentId });
  localStorage.setItem("ssc247_folders", JSON.stringify(folders));
  document.getElementById("folderTitleInput").value = "";
  document.getElementById("folderSubtitleInput").value = "";
  renderFoldersAdmin();
  renderNavTabs();
  showToast("Folder created!");
});

function renderSlidesAdmin() {
  const list = document.getElementById("slidesList");
  list.innerHTML = slides.map((s, idx) => `
    <div class="list-item">
      <span>${s.text} ${s.link ? `(<small>${s.link}</small>)` : ""}</span>
      <button class="btn-danger" onclick="deleteSlide(${idx})">Delete</button>
    </div>
  `).join("");
}
function deleteSlide(idx) {
  slides.splice(idx, 1);
  localStorage.setItem("ssc247_slides", JSON.stringify(slides));
  renderSlidesAdmin();
  renderSlides();
}
document.getElementById("addSlideBtn").addEventListener("click", () => {
  const text = document.getElementById("slideTextInput").value.trim();
  const link = document.getElementById("slideLinkInput").value.trim();
  if (!text) return;
  slides.push({ text, link });
  localStorage.setItem("ssc247_slides", JSON.stringify(slides));
  document.getElementById("slideTextInput").value = "";
  document.getElementById("slideLinkInput").value = "";
  renderSlidesAdmin();
  renderSlides();
  showToast("Slide added!");
});

document.querySelectorAll(".swatch").forEach(btn => {
  btn.addEventListener("click", () => {
    themeColors = { primary: btn.dataset.primary, secondary: btn.dataset.secondary };
    localStorage.setItem("ssc247_theme_colors", JSON.stringify(themeColors));
    applyThemeColors();
    showToast("Website color updated live!");
  });
});

/* ================================
   PROFILE, MENU & SECURITY
================================ */
document.getElementById("menuLeftBtn").addEventListener("click", () => {
  profile.menuSide = "left";
  localStorage.setItem("ssc247_profile", JSON.stringify(profile));
  applyProfileUI();
  showToast("Menu moved to Left");
});
document.getElementById("menuRightBtn").addEventListener("click", () => {
  profile.menuSide = "right";
  localStorage.setItem("ssc247_profile", JSON.stringify(profile));
  applyProfileUI();
  showToast("Menu moved to Right");
});
document.getElementById("saveProfileBtn").addEventListener("click", () => {
  profile.name = document.getElementById("adminNameInput").value.trim() || profile.name;
  profile.bio = document.getElementById("adminBioInput").value.trim() || profile.bio;
  const file = document.getElementById("adminImageInput").files[0];
  if (file) {
    const reader = new FileReader();
    reader.onload = () => {
      profile.avatar = reader.result;
      localStorage.setItem("ssc247_profile", JSON.stringify(profile));
      applyProfileUI();
      showToast("Profile & image saved!");
    };
    reader.readAsDataURL(file);
  } else {
    localStorage.setItem("ssc247_profile", JSON.stringify(profile));
    applyProfileUI();
    showToast("Profile saved!");
  }
});

function renderBlockedTable() {
  const tbody = document.getElementById("blockedTableBody");
  if (!blockedMembers.length) {
    tbody.innerHTML = `<tr><td colspan="4">No blocked devices.</td></tr>`;
    return;
  }
  tbody.innerHTML = blockedMembers.map((b, i) => `
    <tr>
      <td>${b.device}</td>
      <td>${b.time}</td>
      <td>${b.reason}</td>
      <td><button class="btn-success" onclick="unblockMember(${i})">Unblock</button></td>
    </tr>
  `).join("");
}
function unblockMember(i) {
  blockedMembers.splice(i, 1);
  localStorage.setItem("ssc247_blocked", JSON.stringify(blockedMembers));
  renderBlockedTable();
  showToast("Device unblocked!");
}

function openAdminPanel() {
  document.getElementById("publicView").style.display = "none";
  document.getElementById("adminView").style.display = "block";
  history.pushState({ view: "admin" }, "", "#admin");
  document.getElementById("loginCountDisplay").textContent = localStorage.getItem("ssc247_login_count") || "0";
  renderFoldersAdmin();
  renderSlidesAdmin();
  renderBlockedTable();
}

function closeAdminPanel() {
  document.getElementById("adminView").style.display = "none";
  document.getElementById("publicView").style.display = "block";
  history.pushState({ view: "home" }, "", window.location.pathname);
}

// Back button handling so users stay inside the site
window.addEventListener("popstate", () => {
  if (window.location.hash !== "#admin") {
    document.getElementById("adminView").style.display = "none";
    document.getElementById("publicView").style.display = "block";
  }
});

document.getElementById("openAdminBtn").addEventListener("click", () => {
  if (localStorage.getItem("ssc247_trusted") === "true") {
    openAdminPanel();
  } else {
    document.getElementById("loginModal").style.display = "flex";
    document.getElementById("trustPrompt").style.display = "block";
  }
});
document.getElementById("closeAdminBtn").addEventListener("click", closeAdminPanel);
document.getElementById("loginCancelBtn").addEventListener("click", () => {
  document.getElementById("loginModal").style.display = "none";
});

document.getElementById("loginSubmitBtn").addEventListener("click", async () => {
  await ensureSecurityInit();
  const passVal = document.getElementById("adminPassInput").value;
  const recVal = document.getElementById("recoveryInput").value;
  const errEl = document.getElementById("loginError");
  const passHash = await sha256(passVal);
  const storedPass = localStorage.getItem("ssc247_pass_hash");
  const storedRec = localStorage.getItem("ssc247_rec_hash");

  if (failedAttempts >= 3) {
    const recHash = await sha256(recVal);
    if (recHash === storedRec) {
      failedAttempts = 0;
      document.getElementById("recoveryWrap").style.display = "none";
      completeLogin();
    } else {
      blockedMembers.push({
        device: navigator.userAgent.slice(0, 60),
        time: new Date().toLocaleString(),
        reason: "Failed Password + Recovery Code"
      });
      localStorage.setItem("ssc247_blocked", JSON.stringify(blockedMembers));
      errEl.textContent = "Access blocked! Device logged.";
    }
    return;
  }

  if (passHash === storedPass) {
    failedAttempts = 0;
    completeLogin();
  } else {
    failedAttempts++;
    errEl.textContent = `Incorrect password (${failedAttempts}/3).`;
    if (failedAttempts >= 3) {
      document.getElementById("recoveryWrap").style.display = "block";
    }
  }
});

function completeLogin() {
  if (document.getElementById("trustDeviceCheck").checked) {
    localStorage.setItem("ssc247_trusted", "true");
  }
  const count = parseInt(localStorage.getItem("ssc247_login_count") || "0", 10) + 1;
  localStorage.setItem("ssc247_login_count", String(count));
  document.getElementById("loginModal").style.display = "none";
  document.getElementById("adminPassInput").value = "";
  openAdminPanel();
}

document.getElementById("resetLoginCountBtn").addEventListener("click", () => {
  localStorage.setItem("ssc247_login_count", "0");
  document.getElementById("loginCountDisplay").textContent = "0";
  showToast("Login count reset.");
});
document.getElementById("revokeTrustBtn").addEventListener("click", () => {
  localStorage.removeItem("ssc247_trusted");
  showToast("Trusted device revoked.");
});
document.getElementById("updatePassBtn").addEventListener("click", async () => {
  const np = document.getElementById("newPassInput").value.trim();
  const nr = document.getElementById("newRecoveryInput").value.trim();
  if (np) localStorage.setItem("ssc247_pass_hash", await sha256(np));
  if (nr) localStorage.setItem("ssc247_rec_hash", await sha256(nr));
  document.getElementById("newPassInput").value = "";
  document.getElementById("newRecoveryInput").value = "";
  showToast("Security codes updated!");
});

// Admin Sub-Tab Switcher
document.querySelectorAll(".admin-tab").forEach(tab => {
  tab.addEventListener("click", () => {
    document.querySelectorAll(".admin-tab").forEach(t => t.classList.remove("active"));
    document.querySelectorAll(".admin-tab-content").forEach(c => c.classList.remove("active"));
    tab.classList.add("active");
    document.getElementById(tab.dataset.tab).classList.add("active");
  });
});

// Drawer & Theme Toggle
const drawer = document.getElementById("sideDrawer");
const backdrop = document.getElementById("drawerBackdrop");
document.getElementById("menuToggleBtn").addEventListener("click", () => {
  drawer.classList.add("open");
  backdrop.style.display = "block";
});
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

// Initial Boot
ensureSecurityInit();
applyThemeColors();
applyProfileUI();
loadGitHubPosts();
if (window.location.hash === "#admin" && localStorage.getItem("ssc247_trusted") === "true") {
  openAdminPanel();
}
