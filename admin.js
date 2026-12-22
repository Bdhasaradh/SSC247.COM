/* ==========================================================================
   SSC247.com — Dedicated Admin Console (admin.js) — Premium Edition
   - Default Royal Green & Gold theme + Admin Custom Color Picker
   - Public / Private toggle on every GitHub & Local post (auto-adjust order)
   - Upload Date & Time tracking & display across Admin + posts.json
   - Never pushes private IP/device logs to public GitHub ssc247_data.json
   - Auto-generates static /posts.json and /sitemap.xml straight to GitHub
   - Keeps existing default password (21514480) & reset PIN (8525) hashes
   ========================================================================== */

const GH_OWNER = "Bdhasaradh";
const GH_REPO = "SSC247.COM";
const SITE_ORIGIN = "https://ssc247.com";
const PUBLIC_VAULT_KEY = "ssc247_public_admin_cache";
const LOCAL_META_KEY = "ssc247_local_admin_meta";

function computeCipherSignature(str) {
    const map = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789@#$%&*!_-+=?";
    let h1 = 0x811c9dc5, h2 = 1709;
    for (let i = 0; i < str.length; i++) {
        const c = str.charCodeAt(i);
        const idx = map.indexOf(str[i]);
        const w = idx !== -1 ? (idx + 11) * 19 : (c * 23);
        h1 ^= (c + w);
        h1 = Math.imul(h1, 0x01000193);
        h2 = ((h2 << 5) - h2 + c + i) | 0;
    }
    return (h1 >>> 0).toString(16) + ":" + Math.abs(h2).toString(36);
}

const DEFAULT_MASTER_SIG = (function () {
    const _v = [19, 21, 28, 27, 33, 36, 43, 38];
    let _p = "";
    for (let i = 0; i < _v.length; i++) { _p += String(_v[i] - (i * 3 + 17)); }
    return computeCipherSignature(_p);
})();

const SECRET_PIN_SIG = (function () {
    const _k = [64, 64, 64, 70];
    let _s = "";
    for (let i = 0; i < _k.length; i++) { _s += String.fromCharCode(_k[i] - (i * 3 + 8)); }
    return computeCipherSignature(_s);
})();

const TOP_12_THEMES = [
    { name: "Royal Green & Gold", p: "#0b5d3b", d: "#074028", a: "#d4af37" },
    { name: "Royal Blue", p: "#1d4ed8", d: "#0f2970", a: "#f59e0b" },
    { name: "Emerald Green", p: "#059669", d: "#065f46", a: "#f59e0b" },
    { name: "Deep Indigo", p: "#4338ca", d: "#312e81", a: "#ec4899" },
    { name: "Crimson Red", p: "#dc2626", d: "#991b1b", a: "#facc15" },
    { name: "Teal Ocean", p: "#0d9488", d: "#115e59", a: "#f97316" },
    { name: "Royal Purple", p: "#7c3aed", d: "#5b21b6", a: "#fbbf24" },
    { name: "Slate Dark", p: "#334155", d: "#0f172a", a: "#38bdf8" },
    { name: "Sunset Orange", p: "#ea580c", d: "#9a3412", a: "#fde047" },
    { name: "Navy Gold", p: "#1e3a8a", d: "#172554", a: "#eab308" },
    { name: "Forest Olive", p: "#4d7c0f", d: "#365314", a: "#fb923c" },
    { name: "Magenta Rose", p: "#db2777", d: "#9d174d", a: "#fde047" }
];

const DEFAULT_PUBLIC_DATA = {
    themeIdx: 0,
    customTheme: { p: "#0b5d3b", d: "#074028", a: "#d4af37" },
    useCustomTheme: true,
    slides: [
        { name: "Home", customHtml: "" },
        { name: "Exams", customHtml: "" },
        { name: "Telangana Constable practice papers", customHtml: "" },
        { name: "PDFs", customHtml: "" }
    ],
    posts: [],
    ghPostMeta: {},
    privateFolders: [],
    customSig: DEFAULT_MASTER_SIG
};

let adminData = (() => {
    try {
        const cached = JSON.parse(localStorage.getItem(PUBLIC_VAULT_KEY));
        if (cached && typeof cached === "object") return { ...DEFAULT_PUBLIC_DATA, ...cached };
    } catch (e) {}
    return JSON.parse(JSON.stringify(DEFAULT_PUBLIC_DATA));
})();

let localMeta = (() => {
    try { return JSON.parse(localStorage.getItem(LOCAL_META_KEY)) || {}; }
    catch (e) { return {}; }
})();

let githubPosts = [];
let selectedFolderUid = "";
let folderSearchQuery = "";
let syncStatusLabel = localStorage.getItem("ssc247_gh_pat") ? "🟢 GitHub Connected" : "⚪ Token Not Set";
let syncTimer = null;

/* Utility Helpers */
function escHtml(s) {
    return String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}
function escJs(s) {
    return String(s || "").replace(/\\/g, "\\\\").replace(/'/g, "\\'").replace(/"/g, "&quot;").replace(/\n/g, " ");
}
function utf8ToBase64(str) {
    const bytes = new TextEncoder().encode(str);
    let bin = "";
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin);
}
function formatDateTime(ts) {
    if (!ts) return "Date N/A";
    const d = new Date(ts);
    if (isNaN(d.getTime())) return "Date N/A";
    return d.toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        hour12: true
    });
}
function showToast(msg, isError = false) {
    const mount = document.getElementById("toastMount");
    if (!mount) return;
    const el = document.createElement("div");
    el.className = "toast-item" + (isError ? " error" : "");
    el.textContent = msg;
    mount.appendChild(el);
    setTimeout(() => el.remove(), 3000);
}
function getActiveTheme() {
    if (adminData.useCustomTheme && adminData.customTheme && adminData.customTheme.p) {
        return adminData.customTheme;
    }
    return TOP_12_THEMES[adminData.themeIdx] || TOP_12_THEMES[0];
}
function applyAdminTheme() {
    const t = getActiveTheme();
    document.documentElement.style.setProperty("--primary", t.p);
    document.documentElement.style.setProperty("--primary-color", t.p);
    document.documentElement.style.setProperty("--primary-dark", t.d || "#074028");
    document.documentElement.style.setProperty("--accent", t.a || "#d4af37");
    document.documentElement.style.setProperty("--accent-color", t.a || "#d4af37");
    document.documentElement.setAttribute("data-theme", localStorage.getItem("ssc247_dark_mode") === "1" ? "dark" : "light");
}
function toggleAdminDark() {
    const isDark = localStorage.getItem("ssc247_dark_mode") === "1";
    localStorage.setItem("ssc247_dark_mode", isDark ? "0" : "1");
    applyAdminTheme();
}
function updateSyncLabel(txt) {
    syncStatusLabel = txt;
    const el = document.getElementById("adminSyncBadge");
    if (el) el.textContent = txt;
}
function isAuthenticated() {
    return sessionStorage.getItem("ssc247_admin_ok") === "1" || Boolean(localMeta.trusted);
}

/* GitHub File Writer */
async function putGitHubFile(filePath, contentStr, message) {
    const token = localStorage.getItem("ssc247_gh_pat");
    if (!token) throw new Error("GitHub token missing");
    const url = `https://api.github.com/repos/${GH_OWNER}/${GH_REPO}/contents/${filePath}`;
    let sha;
    const getRes = await fetch(`${url}?t=${Date.now()}`, { headers: { Authorization: `token ${token}` } });
    if (getRes.ok) {
        const d = await getRes.json();
        sha = d.sha;
    }
    const putRes = await fetch(url, {
        method: "PUT",
        headers: { Authorization: `token ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ message, content: utf8ToBase64(contentStr), sha })
    });
    if (!putRes.ok) throw new Error(`HTTP ${putRes.status}`);
}

function saveData(autoPush = true) {
    // Public payload ONLY — zero IPs, zero login logs, zero tokens
    const activeTheme = getActiveTheme();
    const cleanPublic = {
        themeIdx: adminData.themeIdx || 0,
        useCustomTheme: Boolean(adminData.useCustomTheme),
        customTheme: activeTheme,
        slides: (adminData.slides || []).filter(s => String(s.name || "").toLowerCase() !== "admin"),
        posts: adminData.posts || [],
        ghPostMeta: adminData.ghPostMeta || {},
        privateFolders: adminData.privateFolders || [],
        customSig: adminData.customSig || DEFAULT_MASTER_SIG,
        updatedAt: Date.now()
    };
    localStorage.setItem(PUBLIC_VAULT_KEY, JSON.stringify(cleanPublic));
    if (!autoPush) return;

    if (!localStorage.getItem("ssc247_gh_pat")) {
        updateSyncLabel("⚪ Saved Locally (Add GitHub Token)");
        return;
    }
    updateSyncLabel("🟡 Syncing Live...");
    clearTimeout(syncTimer);
    syncTimer = setTimeout(async () => {
        try {
            await putGitHubFile("ssc247_data.json", JSON.stringify(cleanPublic, null, 2), "Update SSC247 public config");
            updateSyncLabel("🟢 Synced Live");
        } catch (e) {
            updateSyncLabel("🔴 Sync Failed (Check Token)");
        }
    }, 700);
}

/* Scan /Post once with Admin token -> Save static /posts.json */
async function scanGitHubPostFolder(writeStaticJson = false) {
    const token = localStorage.getItem("ssc247_gh_pat");
    const headers = token ? { Authorization: `token ${token}` } : {};
    let collected = [];

    for (const dir of ["Post", "post"]) {
        try {
            const res = await fetch(`https://api.github.com/repos/${GH_OWNER}/${GH_REPO}/contents/${dir}?t=${Date.now()}`, { headers });
            if (!res.ok) continue;
            const items = await res.json();
            if (!Array.isArray(items)) continue;
            items.forEach((item, idx) => {
                if (item.type === "file" && /\.(html|htm|pdf)$/i.test(item.name)) {
                    const cleanTitle = item.name.replace(/\.(html|htm|pdf)$/i, "").replace(/[-_]+/g, " ");
                    const meta = adminData.ghPostMeta[item.path] || {};
                    const sections = Array.isArray(meta.sections) && meta.sections.length ? meta.sections : ["Home"];
                    const isPdf = /\.pdf$/i.test(item.name) || item.name.toLowerCase().includes("pdf");
                    const uploadedAt = meta.uploadedAt || meta.updatedAt || Date.now();
                    collected.push({
                        uid: "GH-" + btoa(unescape(encodeURIComponent(item.path))).replace(/=/g, ""),
                        path: item.path,
                        title: meta.customTitle || (cleanTitle.charAt(0).toUpperCase() + cleanTitle.slice(1)),
                        sections,
                        postType: meta.postType || (isPdf ? "pdf" : "post"),
                        visibility: meta.visibility || "public",
                        pinned: Boolean(meta.pinned),
                        trending: Boolean(meta.trending),
                        uploadedAt,
                        updatedAt: meta.updatedAt || uploadedAt
                    });
                }
            });
            break;
        } catch (e) {}
    }

    if (!collected.length) {
        try {
            const res = await fetch(`/posts.json?t=${Date.now()}`);
            if (res.ok) collected = await res.json();
        } catch (e) {}
    }

    // Sort: Pinned first, then newest uploadedAt first
    collected.sort((a, b) => {
        if (Boolean(b.pinned) !== Boolean(a.pinned)) return b.pinned ? 1 : -1;
        return (b.uploadedAt || 0) - (a.uploadedAt || 0);
    });

    githubPosts = collected;

    if (writeStaticJson) {
        if (!token) return showToast("Add GitHub Token first in Password & Sync tab.", true);
        try {
            await putGitHubFile("posts.json", JSON.stringify(collected, null, 2), "Update static posts.json index");
            showToast(`✅ Saved ${collected.length} posts to /posts.json!`);
        } catch (e) {
            showToast("Failed to save posts.json: " + e.message, true);
        }
    }
}

async function generateAndSaveSitemap() {
    const token = localStorage.getItem("ssc247_gh_pat");
    if (!token) return showToast("Add GitHub Token first.", true);
    await scanGitHubPostFolder(false);

    const staticPages = [
        `${SITE_ORIGIN}/`,
        `${SITE_ORIGIN}/about.html`,
        `${SITE_ORIGIN}/contact.html`,
        `${SITE_ORIGIN}/privacy-policy.html`,
        `${SITE_ORIGIN}/terms.html`,
        `${SITE_ORIGIN}/disclaimer.html`
    ];

    // Only include PUBLIC posts in sitemap
    const postUrls = githubPosts
        .filter(p => (p.visibility || "public") === "public")
        .map(p => {
            const encoded = p.path.split("/").map(encodeURIComponent).join("/");
            return `${SITE_ORIGIN}/${encoded}`;
        });

    const today = new Date().toISOString().split("T")[0];
    const xml =
        `<?xml version="1.0" encoding="UTF-8"?>\n` +
        `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
        [...staticPages, ...postUrls].map(u => `  <url><loc>${u}</loc><lastmod>${today}</lastmod></url>`).join("\n") +
        `\n</urlset>`;

    try {
        await putGitHubFile("sitemap.xml", xml, "Regenerate sitemap.xml");
        showToast(`✅ Saved sitemap.xml (${staticPages.length + postUrls.length} Public URLs)!`);
    } catch (e) {
        showToast("Failed to save sitemap.xml: " + e.message, true);
    }
}

async function fetchRemotePublicData() {
    try {
        const res = await fetch(`/ssc247_data.json?t=${Date.now()}`);
        if (res.ok) {
            const d = await res.json();
            if (d && typeof d === "object") {
                adminData = { ...DEFAULT_PUBLIC_DATA, ...d };
                localStorage.setItem(PUBLIC_VAULT_KEY, JSON.stringify(adminData));
                applyAdminTheme();
            }
        }
    } catch (e) {}
}

/* Auth UI */
function renderLoginScreen(resetMode = false) {
    const vp = document.getElementById("adminViewport");
    if (resetMode) {
        vp.innerHTML = `
        <div class="modal-card" style="margin:40px auto;">
            <h2 style="margin-bottom:6px;">🔄 Reset Admin Password</h2>
            <p style="font-size:13px;color:var(--muted);margin-bottom:14px;">Enter your 4-Digit Secret PIN to reset password back to default.</p>
            <input type="password" id="resetPin" class="input-ctrl" placeholder="4-Digit Secret PIN" onkeydown="if(event.key==='Enter') doModalReset()">
            <button type="button" class="btn-danger" style="width:100%;padding:11px;" onclick="doModalReset()">Confirm Reset</button>
            <button type="button" class="btn-primary" style="background:#64748b;margin-top:8px;" onclick="renderLoginScreen(false)">← Back to Login</button>
        </div>`;
        return;
    }

    vp.innerHTML = `
    <div class="modal-card" style="margin:40px auto;">
        <h2 style="margin-bottom:6px;">🔐 Admin Panel Login</h2>
        <p style="font-size:12.5px;color:var(--muted);margin-bottom:14px;">SSC247.com Dedicated Admin Console</p>
        <input type="password" id="loginPass" class="input-ctrl" placeholder="Enter Master Password" onkeydown="if(event.key==='Enter') doLogin()">
        <button type="button" class="btn-primary" onclick="doLogin()">Login</button>
        <div style="text-align:center;margin-top:12px;">
            <button type="button" style="background:none;border:none;color:var(--primary);font-weight:700;cursor:pointer;font-size:13px;" onclick="renderLoginScreen(true)">🔄 Reset Password?</button>
        </div>
    </div>`;
}

function doLogin() {
    const val = (document.getElementById("loginPass").value || "").trim();
    if (computeCipherSignature(val) === adminData.customSig) {
        sessionStorage.setItem("ssc247_admin_ok", "1");
        renderDashboard("folders");
    } else {
        showToast("Wrong Password!", true);
    }
}

function doModalReset() {
    const pin = (document.getElementById("resetPin").value || "").trim();
    if (computeCipherSignature(pin) !== SECRET_PIN_SIG) return showToast("Wrong 4-Digit PIN!", true);
    adminData.customSig = DEFAULT_MASTER_SIG;
    saveData(true);
    showToast("✅ Reset to default password!");
    renderLoginScreen(false);
}

function trustThisDevice() {
    localMeta.trusted = true;
    localStorage.setItem(LOCAL_META_KEY, JSON.stringify(localMeta));
    showToast("✅ Trusted on this browser only.");
    renderDashboard("folders");
}

function adminLogout() {
    sessionStorage.removeItem("ssc247_admin_ok");
    localMeta.trusted = false;
    localStorage.setItem(LOCAL_META_KEY, JSON.stringify(localMeta));
    renderLoginScreen(false);
}

/* Dashboard Helpers */
function getFolderTrail(pf) {
    const trail = [];
    let cur = pf;
    const seen = new Set();
    while (cur && !seen.has(cur.uid)) {
        seen.add(cur.uid);
        trail.unshift(cur);
        cur = cur.parentUid ? adminData.privateFolders.find(x => x.uid === cur.parentUid) : null;
    }
    return trail;
}
function getFolderLabel(pf) {
    const t = getFolderTrail(pf);
    return (t.length > 1 ? "↳ " : "📁 ") + t.map(x => x.publicTitle).join(" › ");
}
function getAllPostsUnified() {
    const gh = githubPosts.map(p => ({ ...p, postKey: "gh:" + p.path, type: "github" }));
    const lp = (adminData.posts || []).map(p => ({ ...p, postKey: "lp:" + p.uid, type: p.type || "html" }));
    return [...gh, ...lp];
}

function renderAutoAssignHtml() {
    const folders = adminData.privateFolders || [];
    if (!folders.length) return `<p style="color:var(--muted);padding:12px;">Create a folder below first (e.g., SSC), then tick posts into it.</p>`;
    if (!selectedFolderUid || !folders.some(f => f.uid === selectedFolderUid)) selectedFolderUid = folders[0].uid;

    const active = folders.find(f => f.uid === selectedFolderUid);
    const assigned = new Set(active.assignedPosts || []);
    const all = getAllPostsUnified();
    const list = folderSearchQuery ? all.filter(p => p.title.toLowerCase().includes(folderSearchQuery)) : all;

    return `
        <div style="display:flex;flex-wrap:wrap;gap:10px;margin-bottom:10px;">
            <select class="input-ctrl" style="flex:1;min-width:220px;margin:0;font-weight:700;" onchange="selectedFolderUid=this.value;document.getElementById('autoAssignMount').innerHTML=renderAutoAssignHtml()">
                ${folders.map(f => `<option value="${escHtml(f.uid)}" ${f.uid === selectedFolderUid ? "selected" : ""}>${escHtml(getFolderLabel(f))} (${(f.assignedPosts || []).length})</option>`).join("")}
            </select>
            <input type="text" class="input-ctrl" style="flex:1;min-width:180px;margin:0;" placeholder="Filter posts..." value="${escHtml(folderSearchQuery)}" oninput="folderSearchQuery=this.value.trim().toLowerCase();document.getElementById('autoAssignMount').innerHTML=renderAutoAssignHtml()">
        </div>
        <div style="font-size:12px;color:var(--muted);margin-bottom:8px;">Selected in <b>${escHtml(active.publicTitle)}</b>: <b style="color:#0b5d3b;">${assigned.size}</b> (Tick = Instant Auto-Save Live)</div>
        <div class="auto-assign-list">
            ${list.map(p => {
                const ck = assigned.has(p.postKey);
                return `
                <label class="auto-assign-item ${ck ? "is-checked" : ""}">
                    <div class="auto-assign-left">
                        <input type="checkbox" ${ck ? "checked" : ""} onchange="togglePostInFolder('${escJs(active.uid)}','${escJs(p.postKey)}',this.checked)">
                        <div><b>${escHtml(p.title)}</b><div style="font-size:11px;color:var(--muted);">${p.type === "github" ? "GitHub /Post" : "Local Post"} • ${formatDateTime(p.uploadedAt || p.updatedAt)}</div></div>
                    </div>
                    <span class="${ck ? "badge-safe" : "badge"}">${ck ? "✔ Added" : "Add"}</span>
                </label>`;
            }).join("")}
        </div>`;
}

function togglePostInFolder(folderUid, postKey, isChecked) {
    const pf = adminData.privateFolders.find(f => f.uid === folderUid);
    if (!pf) return;
    if (!Array.isArray(pf.assignedPosts)) pf.assignedPosts = [];
    pf.assignedPosts = isChecked
        ? [...new Set([...pf.assignedPosts, postKey])]
        : pf.assignedPosts.filter(k => k !== postKey);
    saveData(true);
    showToast(isChecked ? `✅ Added to "${pf.publicTitle}"` : `Removed from "${pf.publicTitle}"`);
    const mount = document.getElementById("autoAssignMount");
    if (mount) mount.innerHTML = renderAutoAssignHtml();
    const cnt = document.getElementById(`cnt_${folderUid}`);
    if (cnt) cnt.textContent = `${pf.assignedPosts.length} Posts`;
}

function renderDashboard(tab) {
    if (!isAuthenticated()) return renderLoginScreen(false);
    const slides = (adminData.slides || []).filter(s => String(s.name || "").toLowerCase() !== "admin");
    const slideNames = slides.map(s => s.name);
    let body = "";

    if (tab === "folders") {
        body = `
        <div class="admin-card-box">
            <h4 style="margin-bottom:8px;">⚡ Select Folder → Tick Posts → Auto-Save Live</h4>
            <div id="autoAssignMount">${renderAutoAssignHtml()}</div>
        </div>
        <div class="admin-card-box">
            <h4 style="margin-bottom:8px;">📁 Create / Edit Folder or Sub-Folder</h4>
            <input type="hidden" id="editPfUid" value="">
            <select id="pfParent" class="input-ctrl" onchange="document.getElementById('pfSlidesWrap').style.display=this.value?'none':'block'">
                <option value="">🌐 Top-Level Folder (Shows on Slide Bar)</option>
                ${(adminData.privateFolders || []).map(f => `<option value="${escHtml(f.uid)}">${escHtml(getFolderLabel(f))}</option>`).join("")}
            </select>
            <input type="text" id="pfTitle" class="input-ctrl" placeholder="Folder Name (e.g., SSC, TSLPRB SI, Current Affairs)">
            <input type="password" id="pfPass" class="input-ctrl" placeholder="Optional Password (Blank = Open Public Folder)">
            <div id="pfSlidesWrap">
                <div class="chk-group">${slideNames.map(n => `<label class="chk-pill"><input type="checkbox" class="pf-sec" value="${escHtml(n)}" ${n === "Home" ? "checked" : ""}> ${escHtml(n)}</label>`).join("")}</div>
            </div>
            <textarea id="pfHtml" class="input-ctrl" rows="3" placeholder="Optional HTML notes inside folder..."></textarea>
            <button type="button" class="btn-primary" onclick="saveFolder()">💾 Save Folder Live</button>
        </div>
        <div style="overflow-x:auto;">
            <table>
                <tr><th>Folder</th><th>Files</th><th>Status</th><th>🔥 Trending</th><th>📌 Pin</th><th>Action</th></tr>
                ${(adminData.privateFolders || []).map(pf => `
                <tr>
                    <td><b>${escHtml(getFolderLabel(pf))}</b><div style="font-size:11px;color:var(--muted);">🕒 ${formatDateTime(pf.updatedAt)}</div></td>
                    <td><span class="badge" id="cnt_${escHtml(pf.uid)}">${(pf.assignedPosts || []).length} Posts</span></td>
                    <td><button type="button" class="switch-pill ${pf.enabled !== false ? "on" : "off"}" onclick="toggleFolderOnOff('${escJs(pf.uid)}')">${pf.enabled !== false ? "ON" : "OFF"}</button></td>
                    <td><button type="button" class="trending-toggle-btn ${pf.trending ? "trending-active" : ""}" onclick="toggleFolderTrending('${escJs(pf.uid)}')">${pf.trending ? "🔥 TRENDING" : "🔥 Mark"}</button></td>
                    <td><button type="button" class="pin-toggle-btn ${pf.pinned ? "pinned-active" : ""}" onclick="toggleFolderPin('${escJs(pf.uid)}')">${pf.pinned ? "📌 Pinned" : "📌 Pin"}</button></td>
                    <td><button type="button" class="btn-del-sm" onclick="deleteFolder('${escJs(pf.uid)}')">Del</button></td>
                </tr>`).join("") || `<tr><td colspan="6" style="text-align:center;">No folders yet.</td></tr>`}
            </table>
        </div>`;
    } else if (tab === "ghPosts") {
        const pubCount = githubPosts.filter(p => ((adminData.ghPostMeta[p.path] || {}).visibility || "public") === "public").length;
        const privCount = githubPosts.length - pubCount;
        body = `
        <div class="admin-card-box">
            <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:10px;">
                <h4>📂 GitHub /Post Manager (${githubPosts.length} files — <span style="color:#0b5d3b;">${pubCount} Public</span> / <span style="color:#c62828;">${privCount} Private</span>)</h4>
                <button type="button" class="btn-green" onclick="scanGitHubPostFolder(true).then(()=>renderDashboard('ghPosts'))">🔄 Scan /Post → Save posts.json</button>
            </div>
            <div class="chk-group">${slideNames.map(n => `<label class="chk-pill"><input type="checkbox" class="gh-sec" value="${escHtml(n)}" ${n === "Home" ? "checked" : ""}> ${escHtml(n)}</label>`).join("")}</div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
                <select id="bulkType" class="input-ctrl" style="flex:1;min-width:140px;margin:0;">
                    <option value="post">Open →</option>
                    <option value="pdf">Open PDF →</option>
                    <option value="exam">Start Exam →</option>
                </select>
                <select id="bulkVis" class="input-ctrl" style="flex:1;min-width:130px;margin:0;">
                    <option value="">Keep Visibility</option>
                    <option value="public">Set Public</option>
                    <option value="private">Set Private</option>
                </select>
                <button type="button" class="btn-green" onclick="applyBulkMapping()">💾 Apply to Ticked</button>
            </div>
        </div>
        <div style="overflow-x:auto;">
            <table>
                <tr><th><input type="checkbox" onclick="document.querySelectorAll('.gh-chk').forEach(c=>c.checked=this.checked)"></th><th>Title & Upload Date/Time</th><th>Visibility</th><th>🔥 Trending</th><th>📌 Pin</th><th>Sections</th></tr>
                ${githubPosts.map(p => {
                    const meta = adminData.ghPostMeta[p.path] || {};
                    const secs = Array.isArray(meta.sections) && meta.sections.length ? meta.sections : ["Home"];
                    const vis = meta.visibility || "public";
                    const ts = meta.uploadedAt || meta.updatedAt || p.uploadedAt;
                    return `
                    <tr>
                        <td><input type="checkbox" class="gh-chk" value="${escHtml(p.path)}"></td>
                        <td>
                            <b>${escHtml(meta.customTitle || p.title)}</b>
                            <button type="button" class="btn-edit" style="padding:2px 6px;font-size:11px;" onclick="renameGhPost('${escJs(p.path)}')">✏</button>
                            <div style="font-size:11px;color:var(--muted);">${escHtml(p.path)} • 🕒 ${formatDateTime(ts)}</div>
                        </td>
                        <td>
                            <button type="button" class="${vis === "public" ? "status-public" : "status-private"}" style="border:none;cursor:pointer;" onclick="toggleGhVisibility('${escJs(p.path)}')">
                                ${vis === "public" ? "🌐 Public" : "🔒 Private"}
                            </button>
                        </td>
                        <td><button type="button" class="trending-toggle-btn ${meta.trending ? "trending-active" : ""}" onclick="toggleGhTrending('${escJs(p.path)}')">${meta.trending ? "🔥 TRENDING" : "🔥 Mark"}</button></td>
                        <td><button type="button" class="pin-toggle-btn ${meta.pinned ? "pinned-active" : ""}" onclick="toggleGhPin('${escJs(p.path)}')">${meta.pinned ? "📌 Pinned" : "📌 Pin"}</button></td>
                        <td>${secs.map(s => `<span class="badge-safe" style="margin-right:3px;">${escHtml(s)}</span>`).join("")}</td>
                    </tr>`;
                }).join("") || `<tr><td colspan="6" style="text-align:center;">Click "Scan /Post → Save posts.json" to load files.</td></tr>`}
            </table>
        </div>`;
    } else if (tab === "posts") {
        body = `
        <div class="admin-card-box">
            <h4 style="margin-bottom:8px;">📝 Create Local Post / Smart Timed Exam</h4>
            <input type="text" id="lpTitle" class="input-ctrl" placeholder="Post Title">
            <div class="chk-group">${slideNames.map(n => `<label class="chk-pill"><input type="checkbox" class="lp-sec" value="${escHtml(n)}" ${n === "Home" ? "checked" : ""}> ${escHtml(n)}</label>`).join("")}</div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px;">
                <select id="lpType" class="input-ctrl" style="flex:1;margin:0;"><option value="html">HTML / Notes</option><option value="exam">Timed Exam</option><option value="pdf">PDF Notes</option></select>
                <select id="lpVis" class="input-ctrl" style="width:140px;margin:0;"><option value="public">🌐 Public</option><option value="private">🔒 Private</option></select>
                <input type="number" id="lpDur" class="input-ctrl" style="width:110px;margin:0;" value="15" placeholder="Mins">
            </div>
            <textarea id="lpCode" class="input-ctrl" rows="5" placeholder="HTML content or Question/Options separated by blank lines..."></textarea>
            <button type="button" class="btn-primary" onclick="saveLocalPost()">Publish Post Live</button>
        </div>
        <div style="overflow-x:auto;">
            <table>
                <tr><th>Title & Upload Date/Time</th><th>Visibility</th><th>🔥 Trending</th><th>📌 Pin</th><th>Action</th></tr>
                ${(adminData.posts || []).map(p => {
                    const vis = p.visibility || "public";
                    return `
                    <tr>
                        <td>
                            <b>${escHtml(p.title)}</b>
                            <div style="font-size:11px;color:var(--muted);">🕒 ${formatDateTime(p.uploadedAt || p.updatedAt)}</div>
                        </td>
                        <td>
                            <button type="button" class="${vis === "public" ? "status-public" : "status-private"}" style="border:none;cursor:pointer;" onclick="toggleLpVisibility('${escJs(p.uid)}')">
                                ${vis === "public" ? "🌐 Public" : "🔒 Private"}
                            </button>
                        </td>
                        <td><button type="button" class="trending-toggle-btn ${p.trending ? "trending-active" : ""}" onclick="toggleLpTrending('${escJs(p.uid)}')">${p.trending ? "🔥 TRENDING" : "🔥 Mark"}</button></td>
                        <td><button type="button" class="pin-toggle-btn ${p.pinned ? "pinned-active" : ""}" onclick="toggleLpPin('${escJs(p.uid)}')">${p.pinned ? "📌 Pinned" : "📌 Pin"}</button></td>
                        <td><button type="button" class="btn-del-sm" onclick="deleteLp('${escJs(p.uid)}')">Del</button></td>
                    </tr>`;
                }).join("") || `<tr><td colspan="5" style="text-align:center;">No local posts yet.</td></tr>`}
            </table>
        </div>`;
    } else if (tab === "slides") {
        body = `
        <div class="admin-card-box">
            <h4 style="margin-bottom:8px;">📑 Header Slides (Categories)</h4>
            <input type="text" id="slName" class="input-ctrl" placeholder="New Category Name (Do NOT name it 'Admin')">
            <button type="button" class="btn-primary" onclick="addSlide()">Add Slide</button>
        </div>
        ${slides.map((s, i) => `<div class="drag-item"><b>${escHtml(s.name)}</b>${i > 0 ? `<button type="button" class="btn-del-sm" onclick="deleteSlide('${escJs(s.name)}')">Delete</button>` : `<span class="badge">Default</span>`}</div>`).join("")}`;
    } else if (tab === "design") {
        const curT = getActiveTheme();
        body = `
        <div class="admin-card-box">
            <h4>🎨 Custom Theme Color Picker (Live Site + Admin)</h4>
            <p style="font-size:12.5px;color:var(--muted);margin:6px 0 12px;">Default is <b>Royal Green & Gold</b>. Pick any colors you want below and click Save Custom Theme.</p>
            <div style="display:flex;flex-wrap:wrap;gap:14px;align-items:center;margin-bottom:14px;">
                <label style="display:flex;align-items:center;gap:8px;font-weight:600;font-size:13px;">
                    Primary Color: <input type="color" id="pickPrimary" value="${escHtml(curT.p)}">
                </label>
                <label style="display:flex;align-items:center;gap:8px;font-weight:600;font-size:13px;">
                    Dark Shade: <input type="color" id="pickDark" value="${escHtml(curT.d || "#074028")}">
                </label>
                <label style="display:flex;align-items:center;gap:8px;font-weight:600;font-size:13px;">
                    Gold / Accent: <input type="color" id="pickAccent" value="${escHtml(curT.a || "#d4af37")}">
                </label>
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
                <button type="button" class="btn-green" onclick="saveCustomTheme()">💾 Save Custom Theme</button>
                <button type="button" class="btn-edit" onclick="resetGreenGoldTheme()">Reset Green & Gold</button>
            </div>
        </div>
        <div class="admin-card-box">
            <h4>✨ Quick Preset Themes</h4>
            <div style="margin-top:10px;display:flex;flex-wrap:wrap;gap:8px;">
                ${TOP_12_THEMES.map((t, i) => `<button type="button" class="color-swatch" title="${escHtml(t.name)}" style="background:${t.p};border:2px solid ${t.a};cursor:pointer;width:36px;height:36px;border-radius:50%;" onclick="applyPresetTheme(${i})"></button>`).join("")}
            </div>
        </div>`;
    } else if (tab === "security") {
        const hasTok = Boolean(localStorage.getItem("ssc247_gh_pat"));
        body = `
        <div class="admin-card-box">
            <h4>1. GitHub Token & Static Index Generators</h4>
            <p style="font-size:12.5px;color:var(--muted);margin:6px 0 10px;">Status: ${hasTok ? `<span class="badge-safe">🟢 Token Connected</span>` : `<span class="badge-danger">🔴 Token Not Set</span>`}</p>
            <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px;">
                <input type="password" id="ghTok" class="input-ctrl" style="flex:1;min-width:220px;margin:0;" placeholder="GitHub Personal Access Token (repo scope)">
                <button type="button" class="btn-green" onclick="saveGhToken()">Save Token</button>
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
                <button type="button" class="btn-edit" onclick="scanGitHubPostFolder(true)">🔄 Scan /Post → Save posts.json</button>
                <button type="button" class="btn-edit" onclick="generateAndSaveSitemap()">🗺️ Generate & Save sitemap.xml</button>
            </div>
        </div>
        <div class="admin-card-box">
            <h4>2. Update Master Password</h4>
            <input type="password" id="secPin" class="input-ctrl" placeholder="4-Digit Secret PIN">
            <input type="password" id="newPw" class="input-ctrl" placeholder="New Password (min 6 chars)">
            <input type="password" id="cfPw" class="input-ctrl" placeholder="Confirm New Password">
            <button type="button" class="btn-primary" onclick="updateMasterPw()">Update Password</button>
        </div>
        <div class="admin-card-box" style="border-color:rgba(220,38,38,0.4);">
            <h4 style="color:#dc2626;margin-bottom:8px;">3. Reset Password to Default</h4>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
                <input type="password" id="rstPin" class="input-ctrl" style="flex:1;margin:0;" placeholder="4-Digit Secret PIN">
                <button type="button" class="btn-danger" onclick="resetPwDefault()">Reset Default</button>
            </div>
        </div>`;
    }

    document.getElementById("adminViewport").innerHTML = `
    <div class="admin-panel animate-in">
        <div class="admin-header">
            <div>
                <h3 style="color:var(--primary);font-size:20px;">🛡️ SSC247 Admin Console</h3>
                <span class="sync-pill" id="adminSyncBadge">${escHtml(syncStatusLabel)}</span>
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
                ${!localMeta.trusted ? `<button type="button" class="btn-green" onclick="trustThisDevice()">Trust Browser</button>` : `<span class="badge-safe" style="padding:7px 11px;">Trusted Browser</span>`}
                <button type="button" class="btn-danger" onclick="adminLogout()">Logout</button>
            </div>
        </div>
        <div class="admin-tabs-top">
            <button type="button" class="tab-btn ${tab === "folders" ? "active" : ""}" onclick="renderDashboard('folders')">📁 Folders & Auto-Assign</button>
            <button type="button" class="tab-btn ${tab === "ghPosts" ? "active" : ""}" onclick="renderDashboard('ghPosts')">📂 GitHub Posts</button>
            <button type="button" class="tab-btn ${tab === "posts" ? "active" : ""}" onclick="renderDashboard('posts')">📝 Local Posts</button>
            <button type="button" class="tab-btn ${tab === "slides" ? "active" : ""}" onclick="renderDashboard('slides')">📑 Header Slides</button>
            <button type="button" class="tab-btn ${tab === "design" ? "active" : ""}" onclick="renderDashboard('design')">🎨 Theme & Colors</button>
            <button type="button" class="tab-btn ${tab === "security" ? "active" : ""}" onclick="renderDashboard('security')">🔐 Password & Sync</button>
        </div>
        <div>${body}</div>
    </div>`;
}

/* Theme Actions */
function saveCustomTheme() {
    const p = document.getElementById("pickPrimary").value || "#0b5d3b";
    const d = document.getElementById("pickDark").value || "#074028";
    const a = document.getElementById("pickAccent").value || "#d4af37";
    adminData.customTheme = { p, d, a };
    adminData.useCustomTheme = true;
    applyAdminTheme();
    saveData(true);
    showToast("✅ Custom Theme Saved Live!");
}
function resetGreenGoldTheme() {
    adminData.themeIdx = 0;
    adminData.customTheme = { p: "#0b5d3b", d: "#074028", a: "#d4af37" };
    adminData.useCustomTheme = true;
    applyAdminTheme();
    saveData(true);
    showToast("🟢🟡 Reset to Royal Green & Gold!");
    renderDashboard("design");
}
function applyPresetTheme(idx) {
    const t = TOP_12_THEMES[idx] || TOP_12_THEMES[0];
    adminData.themeIdx = idx;
    adminData.customTheme = { p: t.p, d: t.d, a: t.a };
    adminData.useCustomTheme = false;
    applyAdminTheme();
    saveData(true);
    showToast(`Theme changed to ${t.name}!`);
    renderDashboard("design");
}

/* CRUD Actions */
function saveFolder() {
    const parentUid = document.getElementById("pfParent").value || "";
    const publicTitle = (document.getElementById("pfTitle").value || "").trim();
    const rawPass = (document.getElementById("pfPass").value || "").trim();
    const linkedSlides = parentUid ? [] : Array.from(document.querySelectorAll(".pf-sec:checked")).map(c => c.value);
    const htmlContent = document.getElementById("pfHtml").value || "";
    if (!publicTitle) return showToast("Enter Folder Name.", true);
    if (!parentUid && !linkedSlides.length) return showToast("Select at least one slide section.", true);

    const newUid = "PF-" + Date.now();
    adminData.privateFolders.push({
        uid: newUid, parentUid, publicTitle, linkedSlides,
        accessSig: rawPass ? computeCipherSignature(rawPass) : "",
        enabled: true, pinned: false, trending: false, assignedPosts: [], htmlContent, updatedAt: Date.now()
    });
    selectedFolderUid = newUid;
    saveData(true);
    showToast(`✅ Folder "${publicTitle}" Created!`);
    renderDashboard("folders");
}
function toggleFolderOnOff(uid) {
    const pf = adminData.privateFolders.find(x => x.uid === uid);
    if (pf) { pf.enabled = pf.enabled === false ? true : false; pf.updatedAt = Date.now(); saveData(true); renderDashboard("folders"); }
}
function toggleFolderTrending(uid) {
    const pf = adminData.privateFolders.find(x => x.uid === uid);
    if (pf) { pf.trending = !pf.trending; saveData(true); renderDashboard("folders"); }
}
function toggleFolderPin(uid) {
    const pf = adminData.privateFolders.find(x => x.uid === uid);
    if (pf) { pf.pinned = !pf.pinned; saveData(true); renderDashboard("folders"); }
}
function deleteFolder(uid) {
    if (!confirm("Delete folder & sub-folders?")) return;
    adminData.privateFolders = adminData.privateFolders.filter(x => x.uid !== uid && x.parentUid !== uid);
    saveData(true); renderDashboard("folders");
}
function renameGhPost(path) {
    const cur = (adminData.ghPostMeta[path] || {}).customTitle || "";
    const t = prompt("New post title:", cur);
    if (!t || !t.trim()) return;
    adminData.ghPostMeta[path] = { ...(adminData.ghPostMeta[path] || {}), customTitle: t.trim(), updatedAt: Date.now() };
    saveData(true); renderDashboard("ghPosts");
}
function toggleGhVisibility(path) {
    const m = adminData.ghPostMeta[path] || {};
    const nextVis = (m.visibility || "public") === "public" ? "private" : "public";
    adminData.ghPostMeta[path] = { ...m, visibility: nextVis, updatedAt: Date.now() };
    saveData(true);
    showToast(nextVis === "public" ? "🌐 Set to Public (Live)" : "🔒 Set to Private (Hidden — Order auto-adjusted)");
    renderDashboard("ghPosts");
}
function toggleGhTrending(path) {
    const m = adminData.ghPostMeta[path] || {};
    adminData.ghPostMeta[path] = { ...m, trending: !m.trending };
    saveData(true); renderDashboard("ghPosts");
}
function toggleGhPin(path) {
    const m = adminData.ghPostMeta[path] || {};
    adminData.ghPostMeta[path] = { ...m, pinned: !m.pinned };
    saveData(true); renderDashboard("ghPosts");
}
function applyBulkMapping() {
    const selected = Array.from(document.querySelectorAll(".gh-chk:checked")).map(c => c.value);
    const sections = Array.from(document.querySelectorAll(".gh-sec:checked")).map(c => c.value);
    const postType = document.getElementById("bulkType").value;
    const bulkVis = document.getElementById("bulkVis") ? document.getElementById("bulkVis").value : "";
    if (!selected.length || !sections.length) return showToast("Tick posts & target sections.", true);
    selected.forEach(path => {
        const cur = adminData.ghPostMeta[path] || {};
        adminData.ghPostMeta[path] = {
            ...cur,
            sections,
            folder: sections.find(s => s !== "Home") || sections[0],
            postType,
            visibility: bulkVis || cur.visibility || "public",
            uploadedAt: cur.uploadedAt || Date.now(),
            updatedAt: Date.now()
        };
    });
    saveData(true);
    showToast(`✅ Mapped ${selected.length} posts!`);
    renderDashboard("ghPosts");
}
function saveLocalPost() {
    const title = (document.getElementById("lpTitle").value || "").trim();
    const sections = Array.from(document.querySelectorAll(".lp-sec:checked")).map(c => c.value);
    const type = document.getElementById("lpType").value;
    const visibility = document.getElementById("lpVis").value || "public";
    const durationMins = parseInt(document.getElementById("lpDur").value, 10) || 15;
    const htmlContent = document.getElementById("lpCode").value || "";
    if (!title || !sections.length) return showToast("Enter title & select section.", true);
    const now = Date.now();
    adminData.posts.push({
        uid: "SSC-" + now,
        title,
        folder: sections.find(s => s !== "Home") || sections[0],
        sections,
        type,
        postType: type === "pdf" ? "pdf" : (type === "exam" ? "exam" : "post"),
        visibility,
        pinned: false,
        trending: false,
        durationMins,
        htmlContent,
        uploadedAt: now,
        updatedAt: now
    });
    saveData(true);
    showToast(`✅ Local post published (${visibility})!`);
    renderDashboard("posts");
}
function toggleLpVisibility(uid) {
    const p = adminData.posts.find(x => x.uid === uid);
    if (!p) return;
    p.visibility = (p.visibility || "public") === "public" ? "private" : "public";
    p.updatedAt = Date.now();
    saveData(true);
    showToast(p.visibility === "public" ? "🌐 Set to Public" : "🔒 Set to Private (Hidden)");
    renderDashboard("posts");
}
function toggleLpTrending(uid) { const p = adminData.posts.find(x => x.uid === uid); if (p) { p.trending = !p.trending; saveData(true); renderDashboard("posts"); } }
function toggleLpPin(uid) { const p = adminData.posts.find(x => x.uid === uid); if (p) { p.pinned = !p.pinned; saveData(true); renderDashboard("posts"); } }
function deleteLp(uid) { if (!confirm("Delete post?")) return; adminData.posts = adminData.posts.filter(x => x.uid !== uid); saveData(true); renderDashboard("posts"); }
function addSlide() {
    const n = (document.getElementById("slName").value || "").trim();
    if (!n || n.toLowerCase() === "admin") return showToast("Enter a valid public category name.", true);
    if (!adminData.slides.some(s => s.name.toLowerCase() === n.toLowerCase())) adminData.slides.push({ name: n, customHtml: "" });
    saveData(true); renderDashboard("slides");
}
function deleteSlide(name) {
    adminData.slides = adminData.slides.filter(s => s.name !== name);
    saveData(true); renderDashboard("slides");
}
function saveGhToken() {
    const tok = (document.getElementById("ghTok").value || "").trim();
    if (!tok) return;
    localStorage.setItem("ssc247_gh_pat", tok);
    updateSyncLabel("🟢 Token Connected");
    showToast("✅ Token saved on this browser.");
    renderDashboard("security");
}
function updateMasterPw() {
    const pin = (document.getElementById("secPin").value || "").trim();
    const np = (document.getElementById("newPw").value || "").trim();
    const cp = (document.getElementById("cfPw").value || "").trim();
    if (computeCipherSignature(pin) !== SECRET_PIN_SIG) return showToast("Wrong 4-Digit PIN!", true);
    if (np.length < 6 || np !== cp) return showToast("Passwords must match & be 6+ chars.", true);
    adminData.customSig = computeCipherSignature(np);
    saveData(true);
    showToast("✅ Password updated!");
}
function resetPwDefault() {
    const pin = (document.getElementById("rstPin").value || "").trim();
    if (computeCipherSignature(pin) !== SECRET_PIN_SIG) return showToast("Wrong 4-Digit PIN!", true);
    adminData.customSig = DEFAULT_MASTER_SIG;
    saveData(true);
    showToast("🔄 Reset to default password!");
}

window.addEventListener("DOMContentLoaded", async () => {
    applyAdminTheme();
    await fetchRemotePublicData();
    await scanGitHubPostFolder(false);
    if (isAuthenticated()) renderDashboard("folders");
    else renderLoginScreen(false);
});
