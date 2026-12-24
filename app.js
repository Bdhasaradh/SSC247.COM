/* ================================
   CLEAN URL (REMOVE index.html)
================================ */
if (window.location.pathname.endsWith("/index.html")) {
  const cleanUrl =
    window.location.pathname.replace(/index\.html$/, "") +
    window.location.search +
    window.location.hash;
  window.history.replaceState(null, "", cleanUrl || "/");
}

/* ================================
   CONFIG & SECURITY
================================ */
const GITHUB_USER = "Bdhasaradh";
const GITHUB_REPO = "SSC247.COM";
let POST_FOLDER = "Post"; // Auto-checks "Post" and "post"

// Block right-click & DevTools shortcuts
document.addEventListener("contextmenu", e => e.preventDefault());
document.addEventListener("keydown", e => {
  if (
    e.key === "F12" ||
    (e.ctrlKey && e.shiftKey && ["I", "J", "C"].includes(e.key.toUpperCase())) ||
    (e.ctrlKey && ["U", "S"].includes(e.key.toUpperCase()))
  ) e.preventDefault();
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

/* ================================
   STATE
================================ */
let allPosts = [];
let postMeta = JSON.parse(localStorage.getItem("ssc247_post_meta") || "{}");
let folders = JSON.parse(
  localStorage.getItem("ssc247_folders") ||
    JSON.stringify([
      { id: "home", title: "Home", subtitle: "", parentId: "" },
      { id: "exams", title: "Exams", subtitle: "", parentId: "" },
      { id: "constable", title: "Telangana Constable practice papers", subtitle: "", parentId: "" },
      { id: "pdfs", title: "PDFs", subtitle: "", parentId: "" }
    ])
);
let slides = JSON.parse(localStorage.getItem("ssc247_slides") || "[]");
let themeColors = JSON.parse(
  localStorage.getItem("ssc247_theme_colors") || '{"primary":"#0d47a1","secondary":"#1976d2"}'
);
let profile = JSON.parse(
  localStorage.getItem("ssc247_profile") ||
    '{"name":"SSC247 Admin","bio":"Free Exam & PDF Portal","customInfo":"","avatar":"","menuSide":"left","pagesPlace":"both"}'
);
let socials = JSON.parse(localStorage.getItem("ssc247_socials") || "{}");
let visitors = JSON.parse(localStorage.getItem("ssc247_visitors") || "{}");
let blockedIPs = JSON.parse(localStorage.getItem("ssc247_blocked_ips") || "[]");
let loginLogs = JSON.parse(localStorage.getItem("ssc247_login_logs") || "[]");

let currentIP = "Unknown";
let currentSection = "Home";
let activeAssignFolder = "";
let isAdminOpen = false;

function showToast(msg) {
  const t = document.getElementById("toast");
  if (!t) return;
  t.textContent = msg;
  t.style.display = "block";
  setTimeout(() => (t.style.display = "none"), 2400);
}

/* ================================
   VISITOR IP TRACKING & BLOCKING
================================ */
async function trackVisitorIP() {
  try {
    const res = await fetch("https://api.ipify.org?format=json");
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

  const now = new Date().toLocaleString();
  if (!visitors[currentIP]) {
    visitors[currentIP] = {
      ip: currentIP,
      device: navigator.userAgent.slice(0, 55),
      count: 1,
      lastSeen: now,
      history: [now]
    };
  } else {
    visitors[currentIP].count += 1;
    visitors[currentIP].lastSeen = now;
    visitors[currentIP].history.unshift(now);
    visitors[currentIP].history = visitors[currentIP].history.slice(0, 20);
  }
  localStorage.setItem("ssc247_visitors", JSON.stringify(visitors));
}

/* ================================
   UI APPLICATION
================================ */
function applyThemeColors() {
  document.documentElement.style.setProperty("--primary", themeColors.primary);
  document.documentElement.style.setProperty("--secondary", themeColors.secondary);
}

function applyProfileUI() {
  document.getElementById("drawerAdminName").textContent = profile.name;
  document.getElementById("drawerAdminBio").textContent = profile.bio;
  document.getElementById("drawerCustomInfo").textContent = profile.customInfo || "";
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

  const footerNav = document.getElementById("footerPagesNav");
  const drawerNav = document.getElementById("drawerPagesNav");
  if (footerNav) footerNav.style.display = profile.pagesPlace === "drawer" ? "none" : "flex";
  if (drawerNav) drawerNav.style.display = profile.pagesPlace === "footer" ? "none" : "flex";
  const placeSel = document.getElementById("pagesPlacementSelect");
  if (placeSel) placeSel.value = profile.pagesPlace || "both";

  const socBox = document.getElementById("drawerSocialLinks");
  const icons = {
    whatsapp: "WhatsApp",
    youtube: "YouTube",
    facebook: "Facebook",
    twitter: "Twitter",
    telegram: "Telegram"
  };
  if (socBox) {
    socBox.innerHTML = Object.entries(socials)
      .filter(([, url]) => url && url.trim())
      .map(([key, url]) => `<a href="${url}" target="_blank" class="soc-pill">${icons[key]}</a>`)
      .join("");
  }
}

/* ================================
   GITHUB POSTS LOADER (AUTO-DETECTS Post / post)
================================ */
async function loadGitHubPosts() {
  const grid = document.getElementById("postsGrid");
  try {
    let res = await fetch(`https://api.github.com/repos/${GITHUB_USER}/${GITHUB_REPO}/contents/Post`);
    if (res.ok) {
      POST_FOLDER = "Post";
    } else {
      res = await fetch(`https://api.github.com/repos/${GITHUB_USER}/${GITHUB_REPO}/contents/post`);
      if (!res.ok) throw new Error("Could not find 'Post' or 'post' folder in GitHub repo.");
      POST_FOLDER = "post";
    }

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
          sections: Array.isArray(saved.sections) ? saved.sections : ["Home"],
          mode: saved.mode || (f.name.endsWith(".pdf") ? "PDF" : "Open"),
          visibility: saved.visibility || "Public",
          trending: !!saved.trending,
          pinned: !!saved.pinned
        };
      });

    renderNavTabs();
    renderSlides();
    renderPosts();
    renderAdminTable();
  } catch (err) {
    if (grid) {
      grid.innerHTML = `<p class="error-text">Error loading posts: ${err.message}</p>`;
    }
  }
}

/* ================================
   NAVIGATION & STRICT FOLDER VIEW
================================ */
function renderSlides() {
  const wrap = document.getElementById("headerSlidesWrap");
  if (!wrap) return;
  wrap.innerHTML = slides
    .map(s =>
      s.link
        ? `<a href="${s.link}" target="_blank" class="slide-banner">${s.text}</a>`
        : `<div class="slide-banner">${s.text}</div>`
    )
    .join("");
}

function renderNavTabs() {
  const nav = document.getElementById("sectionNav");
  if (!nav) return;
  const topFolders = folders.filter(f => !f.parentId);
  nav.innerHTML = topFolders
    .map(
      f => `
    <button class="nav-tab ${currentSection === f.title && !isAdminOpen ? "active" : ""}" data-section="${f.title}">${f.title}</button>
  `
    )
    .join("");

  nav.querySelectorAll(".nav-tab").forEach(btn => {
    btn.addEventListener("click", () => {
      currentSection = btn.dataset.section;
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
      <label><input type="checkbox" class="target-sec" value="${f.title}"> ${f.title}</label>
    `
      )
      .join("");
  }
}

function updateBackButton() {
  const backBtn = document.getElementById("globalBackBtn");
  if (backBtn) backBtn.style.display = isAdminOpen || currentSection !== "Home" ? "inline-block" : "none";
}

document.getElementById("globalBackBtn").addEventListener("click", () => {
  if (isAdminOpen) {
    closeAdminPanel();
  } else {
    currentSection = "Home";
    renderNavTabs();
    renderPosts();
    updateBackButton();
  }
});

/* ================================
   RENDER POSTS (FIXED: Copy Link + WhatsApp | Space | Open)
================================ */
function renderPosts() {
  const grid = document.getElementById("postsGrid");
  if (!grid) return;
  const visible = allPosts
    .filter(p => p.visibility === "Public" && p.sections.includes(currentSection))
    .sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0));

  if (!visible.length) {
    grid.innerHTML = `<p class="status-msg">No posts assigned to "${currentSection}" yet.</p>`;
    return;
  }

  grid.innerHTML = visible
    .map(p => {
      const isPdf = p.mode === "PDF";
      const isExam = p.mode === "Exam";
      const btnText = isPdf ? "Open PDF →" : isExam ? "Start Exam →" : "Open →";
      const shareUrl = `${window.location.origin}/${p.url}`;
      return `
      <div class="post-card">
        <div>
          <div class="card-top-meta">
            <div>
              <span class="badge">${p.pinned ? "PIN • " : ""}${currentSection}</span>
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

function copyPostLink(url) {
  if (navigator.clipboard) {
    navigator.clipboard.writeText(url).then(() => {
      showToast("Link copied to clipboard!");
    }).catch(() => {
      showToast("Failed to copy link.");
    });
  } else {
    const temp = document.createElement("input");
    temp.value = url;
    document.body.appendChild(temp);
    temp.select();
    document.execCommand("copy");
    document.body.removeChild(temp);
    showToast("Link copied to clipboard!");
  }
}

function shareToWhatsApp(url, encodedTitle) {
  const msg = `Welcome to SSC247.com!\nPrepare for upcoming exams:\n*${decodeURIComponent(encodedTitle)}*\n\n${url}`;
  window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, "_blank");
}

/* ================================
   ADMIN TABLES & CONTROLS (TITLE EDIT ENABLED)
================================ */
function renderAdminTable() {
  const tbody = document.getElementById("adminTableBody");
  if (!tbody) return;
  tbody.innerHTML = allPosts
    .map(
      (p, idx) => `
    <tr>
      <td><input type="checkbox" class="post-check" value="${p.name}"></td>
      <td>${idx + 1}</td>
      <td>
        <input type="text" class="inline-edit-title" value="${p.title.replace(/"/g, "&quot;")}" onchange="autoSaveTitle('${p.name}', this.value)" style="width:100%; padding:5px; border:1px solid #ccc; border-radius:4px;">
        <span class="meta-date">${p.releaseDate} • ${p.url}</span>
      </td>
      <td><button class="toggle-btn ${p.visibility === "Public" ? "toggle-public" : "toggle-private"}" onclick="toggleVisibility('${p.name}')">${p.visibility}</button></td>
      <td><button class="toggle-btn ${p.trending ? "toggle-private" : ""}" onclick="toggleTrending('${p.name}')">${p.trending ? "ON" : "Mark"}</button></td>
      <td><button class="toggle-btn ${p.pinned ? "toggle-private" : ""}" onclick="togglePin('${p.name}')">${p.pinned ? "Pinned" : "Pin"}</button></td>
      <td><small>${p.sections.join(", ")}</small></td>
    </tr>
  `
    )
    .join("");
}

function saveMeta() {
  localStorage.setItem("ssc247_post_meta", JSON.stringify(postMeta));
}
function autoSaveTitle(name, val) {
  postMeta[name] = { ...(postMeta[name] || {}), title: val.trim() };
  saveMeta();
  const p = allPosts.find(x => x.name === name);
  if (p) p.title = val.trim();
  renderPosts();
  showToast("Title saved!");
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
  postMeta[name] = { ...(postMeta[name] || {}), trending: !p.trending };
  saveMeta();
  p.trending = !p.trending;
  renderPosts();
  renderAdminTable();
}
function togglePin(name) {
  const p = allPosts.find(x => x.name === name);
  postMeta[name] = { ...(postMeta[name] || {}), pinned: !p.pinned };
  saveMeta();
  p.pinned = !p.pinned;
  renderPosts();
  renderAdminTable();
}

document.getElementById("applyTickedBtn").addEventListener("click", () => {
  const checked = [...document.querySelectorAll(".post-check:checked")].map(el => el.value);
  const secs = [...document.querySelectorAll(".target-sec:checked")].map(el => el.value);
  const mode = document.getElementById("buttonModeSelect").value;
  if (!checked.length || !secs.length) return showToast("Select posts & section.");
  checked.forEach(name => {
    postMeta[name] = { ...(postMeta[name] || {}), sections: secs, mode };
  });
  saveMeta();
  loadGitHubPosts();
  showToast("Saved strictly to selected section(s)!");
});

/* Folders & Direct Post Checklist */
function renderFoldersAdmin() {
  const parentSel = document.getElementById("folderParentSelect");
  parentSel.innerHTML =
    `<option value="">-- Top Level Section --</option>` +
    folders.map(f => `<option value="${f.id}">${f.title}</option>`).join("");
  document.getElementById("foldersList").innerHTML = folders
    .map(
      f => `
    <div class="list-item">
      <span><strong>${f.title}</strong> ${f.subtitle ? `<small>(${f.subtitle})</small>` : ""}</span>
      <div>
        <button class="btn-primary" onclick="openFolderChecklist('${f.title}')">+ Manage Posts</button>
        <button class="btn-danger" onclick="deleteFolder('${f.id}')">Delete</button>
      </div>
    </div>
  `
    )
    .join("");
}

function openFolderChecklist(folderTitle) {
  activeAssignFolder = folderTitle;
  document.getElementById("assignFolderName").textContent = folderTitle;
  document.getElementById("folderPostAssignPanel").style.display = "block";
  document.getElementById("folderPostChecklist").innerHTML = allPosts
    .map(
      p => `
    <label><input type="checkbox" class="folder-post-cb" value="${p.name}" ${p.sections.includes(folderTitle) ? "checked" : ""}> ${p.title}</label>
  `
    )
    .join("");
}

document.getElementById("saveFolderPostsBtn").addEventListener("click", () => {
  if (!activeAssignFolder) return;
  document.querySelectorAll(".folder-post-cb").forEach(cb => {
    const p = allPosts.find(x => x.name === cb.value);
    if (!p) return;
    let secs = p.sections.filter(s => s !== activeAssignFolder);
    if (cb.checked) secs.push(activeAssignFolder);
    postMeta[p.name] = { ...(postMeta[p.name] || {}), sections: secs };
  });
  saveMeta();
  loadGitHubPosts();
  showToast(`Posts updated for ${activeAssignFolder}!`);
});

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
  renderFoldersAdmin();
  renderNavTabs();
  showToast("Folder created!");
});

/* Slides */
function renderSlidesAdmin() {
  document.getElementById("slidesList").innerHTML = slides
    .map(
      (s, i) => `
    <div class="list-item"><span>${s.text}</span><button class="btn-danger" onclick="deleteSlide(${i})">Delete</button></div>
  `
    )
    .join("");
}
function deleteSlide(i) {
  slides.splice(i, 1);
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
});

/* Theme Colors */
document.querySelectorAll(".swatch").forEach(btn => {
  btn.addEventListener("click", () => {
    themeColors = { primary: btn.dataset.primary, secondary: btn.dataset.secondary };
    localStorage.setItem("ssc247_theme_colors", JSON.stringify(themeColors));
    applyThemeColors();
    showToast("Color theme updated!");
  });
});

/* Profile, Pages Placement & Socials */
document.getElementById("menuLeftBtn").addEventListener("click", () => {
  profile.menuSide = "left";
  localStorage.setItem("ssc247_profile", JSON.stringify(profile));
  applyProfileUI();
});
document.getElementById("menuRightBtn").addEventListener("click", () => {
  profile.menuSide = "right";
  localStorage.setItem("ssc247_profile", JSON.stringify(profile));
  applyProfileUI();
});
document.getElementById("pagesPlacementSelect").addEventListener("change", e => {
  profile.pagesPlace = e.target.value;
  localStorage.setItem("ssc247_profile", JSON.stringify(profile));
  applyProfileUI();
});
document.getElementById("saveProfileBtn").addEventListener("click", () => {
  profile.name = document.getElementById("adminNameInput").value.trim() || profile.name;
  profile.bio = document.getElementById("adminBioInput").value.trim() || profile.bio;
  profile.customInfo = document.getElementById("adminCustomInfoInput").value.trim();
  const file = document.getElementById("adminImageInput").files[0];
  if (file) {
    const r = new FileReader();
    r.onload = () => {
      profile.avatar = r.result;
      localStorage.setItem("ssc247_profile", JSON.stringify(profile));
      applyProfileUI();
      showToast("Profile saved!");
    };
    r.readAsDataURL(file);
  } else {
    localStorage.setItem("ssc247_profile", JSON.stringify(profile));
    applyProfileUI();
    showToast("Profile saved!");
  }
});
document.getElementById("saveSocialBtn").addEventListener("click", () => {
  socials = {
    whatsapp: document.getElementById("socWhatsapp").value.trim(),
    youtube: document.getElementById("socYoutube").value.trim(),
    facebook: document.getElementById("socFacebook").value.trim(),
    twitter: document.getElementById("socTwitter").value.trim(),
    telegram: document.getElementById("socTelegram").value.trim()
  };
  localStorage.setItem("ssc247_socials", JSON.stringify(socials));
  applyProfileUI();
  showToast("Social links updated!");
});

/* Visitors & Blocked IPs */
function viewVisitorHistory(ip) {
  const v = visitors[ip];
  if (!v) return;
  alert("Visit History for " + v.ip + ":\n" + v.history.join("\n"));
}

function renderVisitors() {
  const list = Object.values(visitors);
  document.getElementById("visitorsTableBody").innerHTML =
    list
      .map(
        v => `
    <tr>
      <td><strong onclick="viewVisitorHistory('${v.ip}')" style="cursor:pointer;text-decoration:underline;">${v.ip}</strong></td>
      <td><small>${v.device}</small></td>
      <td>${v.count}</td>
      <td>${v.lastSeen}</td>
      <td><button class="btn-danger" onclick="blockIP('${v.ip}','Manual Block')">Block</button></td>
    </tr>
  `
      )
      .join("") || `<tr><td colspan="5">No visitors recorded yet.</td></tr>`;
}

document.getElementById("resetVisitorsBtn").addEventListener("click", () => {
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
    blockedIPs.push({ ip, time: new Date().toLocaleString(), reason: reason || "Manual" });
    localStorage.setItem("ssc247_blocked_ips", JSON.stringify(blockedIPs));
  }
  renderBlockedTable();
  showToast(`Blocked IP: ${ip}`);
}
function renderBlockedTable() {
  document.getElementById("blockedTableBody").innerHTML =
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
document.getElementById("manualBlockBtn").addEventListener("click", () => {
  blockIP(
    document.getElementById("manualBlockIpInput").value.trim(),
    document.getElementById("manualBlockReasonInput").value.trim()
  );
});

/* ================================
   AUTO-LOGIN KEYPAD & ADMIN VIEW
================================ */
function openAdminPanel() {
  isAdminOpen = true;
  document.getElementById("publicView").style.display = "none";
  document.getElementById("adminView").style.display = "block";
  document.getElementById("loginCountDisplay").textContent = loginLogs.length;
  document.getElementById("loginHistoryBox").innerHTML = loginLogs
    .slice(0, 8)
    .map(l => `<div class="list-item"><small>${l}</small></div>`)
    .join("");
  renderFoldersAdmin();
  renderSlidesAdmin();
  renderVisitors();
  renderBlockedTable();
  renderNavTabs();
  updateBackButton();
}
function closeAdminPanel() {
  isAdminOpen = false;
  document.getElementById("adminView").style.display = "none";
  document.getElementById("publicView").style.display = "block";
  renderNavTabs();
  updateBackButton();
}

document.getElementById("openAdminBtn").addEventListener("click", () => {
  const adminIP = localStorage.getItem("ssc247_admin_ip");
  if (adminIP && adminIP === currentIP) {
    openAdminPanel();
  } else {
    document.getElementById("loginModal").style.display = "flex";
    const inp = document.getElementById("adminPassInput");
    inp.value = "";
    setTimeout(() => inp.focus(), 100);
  }
});

document.getElementById("loginCancelBtn").addEventListener("click", () => {
  document.getElementById("loginModal").style.display = "none";
});

document.getElementById("adminPassInput").addEventListener("input", async function () {
  const val = this.value.trim();
  if (val.length === 8) {
    await initSecurityHashes();
    const h = await sha256(val);
    if (h === localStorage.getItem("ssc247_pass_hash")) {
      document.getElementById("loginModal").style.display = "none";
      document.getElementById("loginError").textContent = "";
      loginLogs.unshift(`Login: ${new Date().toLocaleString()} | IP: ${currentIP}`);
      localStorage.setItem("ssc247_login_logs", JSON.stringify(loginLogs));
      openAdminPanel();
    } else {
      document.getElementById("loginError").textContent = "Incorrect passcode.";
      this.value = "";
    }
  }
});

document.getElementById("adminLogoutBtn").addEventListener("click", () => {
  loginLogs.unshift(`Logout: ${new Date().toLocaleString()} | IP: ${currentIP}`);
  localStorage.setItem("ssc247_login_logs", JSON.stringify(loginLogs));
  closeAdminPanel();
  showToast("Logged out securely.");
});

document.getElementById("whitelistMyIpBtn").addEventListener("click", () => {
  localStorage.setItem("ssc247_admin_ip", currentIP);
  showToast(`Admin IP whitelisted: ${currentIP}`);
});
document.getElementById("revokeTrustBtn").addEventListener("click", () => {
  localStorage.removeItem("ssc247_admin_ip");
  showToast("Admin IP whitelist removed.");
});
document.getElementById("resetLoginCountBtn").addEventListener("click", () => {
  loginLogs = [];
  localStorage.setItem("ssc247_login_logs", "[]");
  document.getElementById("loginCountDisplay").textContent = "0";
  document.getElementById("loginHistoryBox").innerHTML = "";
});

document.getElementById("updatePassBtn").addEventListener("click", async () => {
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

// Admin Sub-Tab Switcher
document.querySelectorAll(".admin-tab").forEach(tab => {
  tab.addEventListener("click", () => {
    document.querySelectorAll(".admin-tab").forEach(t => t.classList.remove("active"));
    document.querySelectorAll(".admin-tab-content").forEach(c => c.classList.remove("active"));
    tab.classList.add("active");
    document.getElementById(tab.dataset.tab).classList.add("active");
  });
});

// Drawer & Day/Night
const drawer = document.getElementById("sideDrawer");
const backdrop = document.getElementById("drawerBackdrop");
document.getElementById("menuToggleBtn").addEventListener("click", () => {
  drawer.classList.add("open");
  backdrop.style.display = "block";
});
const closeDrawer = () => {
  drawer.classList.remove("open");
  backdrop.style.display = "none";
};
document.getElementById("closeDrawerBtn").addEventListener("click", closeDrawer);
backdrop.addEventListener("click", closeDrawer);
document.getElementById("themeToggle").addEventListener("click", function () {
  document.body.classList.toggle("dark-mode");
  this.textContent = document.body.classList.contains("dark-mode") ? "Night" : "Day";
});
document.getElementById("selectAllPosts").addEventListener("change", function () {
  document.querySelectorAll(".post-check").forEach(cb => (cb.checked = this.checked));
});
document.getElementById("refreshGithubBtn").addEventListener("click", loadGitHubPosts);

// Boot
initSecurityHashes();
applyThemeColors();
applyProfileUI();
trackVisitorIP();
loadGitHubPosts();
