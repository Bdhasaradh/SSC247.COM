/* ==========================================================================
   SSC247.com — Public Portal Script (app.js) — Premium Edition
   - Default Royal Green & Gold theme + reads Admin Custom Color Picker live
   - Displays Upload Date & Time on every Post & Folder card
   - Filters out Private posts & auto-adjusts grid order with zero gaps
   - Reads static /posts.json and /ssc247_data.json (No anonymous GitHub API calls)
   - Direct crawlable links to static /Post/*.html pages (No full-screen iframe traps)
   - Zero DevTools / Right-click / Ciphertext blocking
   ========================================================================== */

const SITE_ORIGIN = "https://ssc247.com";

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

const DEFAULT_PUBLIC_STATE = {
    themeIdx: 0,
    useCustomTheme: true,
    customTheme: { p: "#0b5d3b", d: "#074028", a: "#d4af37" },
    slides: [
        { name: "Home", customHtml: "" },
        { name: "Exams", customHtml: "" },
        { name: "Telangana Constable practice papers", customHtml: "" },
        { name: "PDFs", customHtml: "" }
    ],
    posts: [],
    ghPostMeta: {},
    privateFolders: []
};

let publicState = JSON.parse(JSON.stringify(DEFAULT_PUBLIC_STATE));
let staticPostIndex = [];
let currentSlide = "Home";
let currentSearchQuery = "";
let examTimerInterval = null;
let lastSubmittedExamData = null;

function escHtml(str) {
    return String(str || "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

function escJs(str) {
    return String(str || "")
        .replace(/\\/g, "\\\\")
        .replace(/'/g, "\\'")
        .replace(/"/g, "&quot;")
        .replace(/\n/g, " ");
}

function formatDateTime(ts) {
    if (!ts) return "";
    const d = new Date(ts);
    if (isNaN(d.getTime())) return "";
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
    setTimeout(() => el.remove(), 2600);
}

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

function toCleanSlug(str) {
    return String(str || "")
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9\u0C00-\u0C7F]+/g, "-")
        .replace(/^-+|-+$/g, "") || "item";
}

function encodeStaticPath(path) {
    return "/" + String(path || "").replace(/^\/+/, "").split("/").map(encodeURIComponent).join("/");
}

/* Theme (Admin Custom Color + Default Royal Green & Gold + Local Dark Mode) */
function getActiveTheme() {
    if (publicState.useCustomTheme && publicState.customTheme && publicState.customTheme.p) {
        return publicState.customTheme;
    }
    return TOP_12_THEMES[publicState.themeIdx] || TOP_12_THEMES[0];
}

function applyTheme() {
    const t = getActiveTheme();
    document.documentElement.style.setProperty("--primary", t.p);
    document.documentElement.style.setProperty("--primary-color", t.p);
    document.documentElement.style.setProperty("--primary-dark", t.d || "#074028");
    document.documentElement.style.setProperty("--accent", t.a || "#d4af37");
    document.documentElement.style.setProperty("--accent-color", t.a || "#d4af37");

    const isDark = localStorage.getItem("ssc247_dark_mode") === "1";
    document.documentElement.setAttribute("data-theme", isDark ? "dark" : "light");
    document.body.classList.toggle("dark-mode", isDark);
    const moon = document.getElementById("moonIcon");
    const txt = document.getElementById("modeText");
    if (moon) moon.textContent = isDark ? "🌙" : "🌕";
    if (txt) txt.textContent = isDark ? "Dark" : "Day";
}

function toggleDarkMode() {
    const isDark = localStorage.getItem("ssc247_dark_mode") === "1";
    localStorage.setItem("ssc247_dark_mode", isDark ? "0" : "1");
    applyTheme();
}

/* Data Loaders (100% Static Same-Origin Files — No Rate Limits) */
async function loadPortalData() {
    try {
        const res = await fetch(`/ssc247_data.json?v=${Math.floor(Date.now() / 60000)}`);
        if (res.ok) {
            const remote = await res.json();
            if (remote && typeof remote === "object") {
                publicState.themeIdx = typeof remote.themeIdx === "number" ? remote.themeIdx : 0;
                publicState.useCustomTheme = typeof remote.useCustomTheme === "boolean" ? remote.useCustomTheme : true;
                publicState.customTheme = remote.customTheme && remote.customTheme.p
                    ? remote.customTheme
                    : DEFAULT_PUBLIC_STATE.customTheme;
                publicState.slides = Array.isArray(remote.slides) && remote.slides.length
                    ? remote.slides.filter(s => String(s.name || "").toLowerCase() !== "admin")
                    : DEFAULT_PUBLIC_STATE.slides;
                publicState.posts = Array.isArray(remote.posts) ? remote.posts : [];
                publicState.ghPostMeta = remote.ghPostMeta && typeof remote.ghPostMeta === "object" ? remote.ghPostMeta : {};
                publicState.privateFolders = Array.isArray(remote.privateFolders) ? remote.privateFolders : [];
            }
        }
    } catch (e) {}

    try {
        const res = await fetch(`/posts.json?v=${Math.floor(Date.now() / 60000)}`);
        if (res.ok) {
            const list = await res.json();
            if (Array.isArray(list)) staticPostIndex = list;
        }
    } catch (e) {}
}

function getUnifiedPosts() {
    const ghPosts = staticPostIndex.map((item, idx) => {
        const meta = publicState.ghPostMeta[item.path] || {};
        const sections = Array.isArray(meta.sections) && meta.sections.length > 0 ? meta.sections : (item.sections || ["Home"]);
        const assignedFolder = meta.folder || sections.find(s => s !== "Home") || "Home";
        const ts = meta.uploadedAt || meta.updatedAt || item.uploadedAt || item.updatedAt || (1700000000000 + idx);
        return {
            uid: item.uid || ("GH-" + idx),
            postKey: "gh:" + item.path,
            path: item.path,
            title: meta.customTitle || item.title,
            url: encodeStaticPath(item.path),
            folder: assignedFolder,
            sections,
            postType: meta.postType || item.postType || "post",
            visibility: meta.visibility || item.visibility || "public",
            pinned: Boolean(meta.pinned),
            trending: Boolean(meta.trending),
            uploadedAt: ts,
            updatedAt: meta.updatedAt || ts,
            type: "github"
        };
    });

    const localPosts = publicState.posts.map((p, idx) => {
        const ts = p.uploadedAt || p.updatedAt || (1700000000000 + idx);
        return {
            ...p,
            postKey: "lp:" + p.uid,
            url: `/?s=${encodeURIComponent(toCleanSlug(p.folder || "home"))}&item=${encodeURIComponent(toCleanSlug(p.title))}`,
            visibility: p.visibility || "public",
            uploadedAt: ts,
            updatedAt: p.updatedAt || ts
        };
    });

    return [...ghPosts, ...localPosts].sort((a, b) => {
        const pinDiff = (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0);
        if (pinDiff !== 0) return pinDiff;
        const trendDiff = (b.trending ? 1 : 0) - (a.trending ? 1 : 0);
        if (trendDiff !== 0) return trendDiff;
        return (b.uploadedAt || b.updatedAt || 0) - (a.uploadedAt || a.updatedAt || 0);
    });
}

function getPostSections(p) {
    if (Array.isArray(p.sections) && p.sections.length > 0) return p.sections;
    return [p.folder || "Home"];
}

/* Sharing */
function shareToWhatsApp(sectionName, itemTitle, directUrl, event) {
    if (event) {
        event.preventDefault();
        event.stopPropagation();
    }
    const shareUrl = directUrl.startsWith("http") ? directUrl : (SITE_ORIGIN + directUrl);
    const msg =
        `🙏 Welcome to SSC247.com — Free Independent Education Platform!\n\n` +
        `📚 ${itemTitle || sectionName}\n` +
        `📂 Category: ${sectionName || "Home"}\n\n` +
        `👉 Open directly:\n${shareUrl}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, "_blank", "noopener,noreferrer");
}

function copyLink(url, event) {
    if (event) {
        event.preventDefault();
        event.stopPropagation();
    }
    const full = url.startsWith("http") ? url : (SITE_ORIGIN + url);
    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(full).then(() => showToast("Link copied!")).catch(() => showToast(full));
    }
}

/* Slides & Search */
function renderSlides() {
    const container = document.getElementById("slideTabsContainer");
    if (!container) return;
    const slides = publicState.slides.filter(s => String(s.name || "").toLowerCase() !== "admin");
    container.innerHTML = slides.map(s => `
        <button type="button" class="slide-pill ${currentSlide === s.name ? "active" : ""}" onclick="selectSlide('${escJs(s.name)}')">
            ${escHtml(s.name)}
        </button>
    `).join("");
}

function selectSlide(name, pushHist = true) {
    if (examTimerInterval) clearInterval(examTimerInterval);
    currentSlide = name;
    renderSlides();

    const slug = toCleanSlug(name);
    const nextUrl = slug === "home" ? "/" : `/?s=${encodeURIComponent(slug)}`;
    if (pushHist) {
        try { history.pushState({ slide: name }, name, nextUrl); } catch (e) {}
    }

    const slideObj = publicState.slides.find(s => s.name === name);
    if (slideObj && slideObj.customHtml && slideObj.customHtml.trim() !== "") {
        document.getElementById("mainViewport").innerHTML = `
            <div class="viewer-box animate-in">
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
                    <button type="button" class="back-btn" onclick="selectSlide('Home')">← Back to Home</button>
                    <button type="button" class="wa-share-btn" onclick="shareToWhatsApp('${escJs(name)}', '${escJs(name)}', '${escJs(nextUrl)}', event)">📲 Share</button>
                </div>
                <div id="slideCustomMount">${slideObj.customHtml}</div>
            </div>`;
        return;
    }
    renderPosts();
}

function handleGlobalSearch(val) {
    currentSearchQuery = (val || "").trim().toLowerCase();
    const btn = document.getElementById("clearSearchBtn");
    if (btn) btn.style.display = currentSearchQuery ? "block" : "none";
    renderPosts();
}

function clearGlobalSearch() {
    const inp = document.getElementById("globalSearchInput");
    if (inp) inp.value = "";
    handleGlobalSearch("");
}

/* Cards */
function renderPostCard(p, contextSection) {
    const secs = getPostSections(p);
    const isPdf = p.postType === "pdf" || (p.folder && p.folder.toLowerCase().includes("pdf"));
    const isExam = !isPdf && (p.postType === "exam" || p.type === "exam");
    const btnText = isPdf ? "Open PDF →" : (isExam ? "Start Exam →" : "Open →");
    const btnClass = isPdf ? "read-btn pdf-btn" : (isExam ? "read-btn exam-btn" : "read-btn");
    const badgeLabel = contextSection === "Home" ? (secs.find(s => s !== "Home") || "Home") : contextSection;
    const dateLabel = formatDateTime(p.uploadedAt || p.updatedAt);

    if (p.type === "github") {
        // Real crawlable <a> link straight to static HTML page (HTTP 200)
        return `
        <article class="post-card ${p.pinned ? "is-pinned" : ""} ${p.trending ? "is-trending" : ""}">
            <a href="${escHtml(p.url)}" class="post-open-link" style="display:block;flex:1;text-decoration:none;color:inherit;">
                <div class="post-meta">
                    <div class="card-badges-row" style="margin:0;">
                        <span class="badge post-badge">${escHtml(badgeLabel)}</span>
                        ${p.trending ? `<span class="trending-badge badge-trending">🔥 TRENDING</span>` : ""}
                        ${p.pinned ? `<span class="pin-punch-badge">📌 PINNED</span>` : ""}
                    </div>
                    ${dateLabel ? `<span class="post-date">🕒 ${escHtml(dateLabel)}</span>` : ""}
                </div>
                <h2 class="post-title">${escHtml(p.title)}</h2>
            </a>
            <div class="post-footer post-actions">
                <button type="button" class="wa-share-btn btn-share" onclick="shareToWhatsApp('${escJs(badgeLabel)}', '${escJs(p.title)}', '${escJs(p.url)}', event)">📲 Share</button>
                <a href="${escHtml(p.url)}" class="${btnClass} btn-open ${isPdf ? "btn-pdf" : ""}">${btnText}</a>
            </div>
        </article>`;
    }

    return `
    <article class="post-card ${p.pinned ? "is-pinned" : ""} ${p.trending ? "is-trending" : ""}" onclick="openLocalPost('${escJs(p.uid)}')" style="cursor:pointer;">
        <div>
            <div class="post-meta">
                <div class="card-badges-row" style="margin:0;">
                    <span class="badge post-badge">${escHtml(badgeLabel)}</span>
                    ${p.trending ? `<span class="trending-badge badge-trending">🔥 TRENDING</span>` : ""}
                    ${p.pinned ? `<span class="pin-punch-badge">📌 PINNED</span>` : ""}
                </div>
                ${dateLabel ? `<span class="post-date">🕒 ${escHtml(dateLabel)}</span>` : ""}
            </div>
            <h2 class="post-title">${escHtml(p.title)}</h2>
        </div>
        <div class="post-footer post-actions">
            <button type="button" class="wa-share-btn btn-share" onclick="shareToWhatsApp('${escJs(badgeLabel)}', '${escJs(p.title)}', '${escJs(p.url)}', event)">📲 Share</button>
            <button type="button" class="${btnClass} btn-open ${isPdf ? "btn-pdf" : ""}">${btnText}</button>
        </div>
    </article>`;
}

function renderFolderCard(pf, contextSection) {
    const subCount = publicState.privateFolders.filter(c => c.parentUid === pf.uid && c.enabled !== false).length;
    const postCount = Array.isArray(pf.assignedPosts) ? pf.assignedPosts.length : 0;
    const meta = [subCount ? `${subCount} Sub-Folder(s)` : "", postCount ? `${postCount} Post(s)` : ""].filter(Boolean).join(" • ") || "Open Folder";
    const folderUrl = `/?f=${encodeURIComponent(toCleanSlug(pf.publicTitle))}`;
    const dateLabel = formatDateTime(pf.updatedAt);

    return `
    <article class="post-card folder-card ${pf.pinned ? "is-pinned" : ""} ${pf.trending ? "is-trending" : ""}" onclick="promptFolder('${escJs(pf.uid)}')" style="cursor:pointer;">
        <div>
            <div class="post-meta">
                <div class="card-badges-row" style="margin:0;">
                    <span class="badge folder-badge post-badge">${pf.accessSig ? "🔒 Protected Folder" : "📁 Folder"}</span>
                    ${pf.trending ? `<span class="trending-badge badge-trending">🔥 TRENDING</span>` : ""}
                    ${pf.pinned ? `<span class="pin-punch-badge">📌 PINNED</span>` : ""}
                </div>
                ${dateLabel ? `<span class="post-date">🕒 ${escHtml(dateLabel)}</span>` : ""}
            </div>
            <h2 class="post-title">${escHtml(pf.publicTitle)}</h2>
            <div class="folder-meta" style="font-size:12px;color:var(--text-muted, #52635b);margin-bottom:10px;">${escHtml(meta)}</div>
        </div>
        <div class="post-footer post-actions">
            <button type="button" class="wa-share-btn btn-share" onclick="shareToWhatsApp('${escJs(contextSection)}', '${escJs(pf.publicTitle)}', '${escJs(folderUrl)}', event)">📲 Share</button>
            <button type="button" class="read-btn folder-btn btn-open">${pf.accessSig ? "Unlock →" : "Open →"}</button>
        </div>
    </article>`;
}

function renderPosts() {
    const vp = document.getElementById("mainViewport");
    // Strictly show ONLY Public posts — Private posts are hidden & grid auto-adjusts cleanly
    const allPosts = getUnifiedPosts().filter(p => (p.visibility || "public") === "public");

    const visiblePosts = allPosts.filter(p => {
        if (currentSearchQuery) {
            return p.title.toLowerCase().includes(currentSearchQuery) ||
                getPostSections(p).some(s => s.toLowerCase().includes(currentSearchQuery));
        }
        return getPostSections(p).map(s => s.toLowerCase()).includes(currentSlide.toLowerCase());
    });

    const visibleFolders = publicState.privateFolders
        .filter(pf => !pf.parentUid && pf.enabled !== false)
        .filter(pf => {
            if (currentSearchQuery) return pf.publicTitle.toLowerCase().includes(currentSearchQuery);
            const linked = Array.isArray(pf.linkedSlides) && pf.linkedSlides.length ? pf.linkedSlides : ["Home"];
            return linked.map(s => s.toLowerCase()).includes(currentSlide.toLowerCase());
        })
        .sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0) || (b.trending ? 1 : 0) - (a.trending ? 1 : 0));

    const banner = currentSearchQuery
        ? `<div class="route-bar"><span class="route-path">🔍 Results for "${escHtml(currentSearchQuery)}" (${visibleFolders.length + visiblePosts.length})</span><button type="button" class="share-mini-btn" onclick="clearGlobalSearch()">Clear</button></div>`
        : (currentSlide !== "Home" ? `<div class="route-bar"><span class="route-path">📂 ${escHtml(currentSlide)}</span><button type="button" class="wa-share-btn" onclick="shareToWhatsApp('${escJs(currentSlide)}', '${escJs(currentSlide)}', '/?s=${encodeURIComponent(toCleanSlug(currentSlide))}', event)">📲 Share Section</button></div>` : "");

    if (!visiblePosts.length && !visibleFolders.length) {
        vp.innerHTML = `${banner}<div class="viewer-box" style="text-align:center;padding:42px 20px;"><p style="color:var(--muted);">No posts or folders available in <b>${escHtml(currentSearchQuery ? "Search" : currentSlide)}</b> yet.</p></div>`;
        return;
    }

    vp.innerHTML = `${banner}<div class="posts-grid animate-in">${visibleFolders.map(pf => renderFolderCard(pf, currentSlide)).join("")}${visiblePosts.map(p => renderPostCard(p, currentSlide)).join("")}</div>`;
}

/* Folder Viewer */
function getFolderTrail(pf) {
    const trail = [];
    let cur = pf;
    const seen = new Set();
    while (cur && !seen.has(cur.uid)) {
        seen.add(cur.uid);
        trail.unshift(cur);
        cur = cur.parentUid ? publicState.privateFolders.find(x => x.uid === cur.parentUid) : null;
    }
    return trail;
}

function promptFolder(uid) {
    const pf = publicState.privateFolders.find(x => x.uid === uid && x.enabled !== false);
    if (!pf) return;
    if (!pf.accessSig) return renderFolderView(pf);

    document.getElementById("modalMount").innerHTML = `
        <div class="modal-overlay">
            <div class="modal-card animate-in">
                <h3 style="margin-bottom:6px;">🔒 ${escHtml(pf.publicTitle)}</h3>
                <p style="font-size:13px;color:var(--muted);margin-bottom:14px;">Enter password to open this folder.</p>
                <input type="password" id="pfUnlockPass" class="input-ctrl" placeholder="Folder Password" onkeydown="if(event.key==='Enter') unlockFolder('${escJs(uid)}')">
                <button type="button" class="btn-primary" onclick="unlockFolder('${escJs(uid)}')">Unlock Folder</button>
                <button type="button" class="btn-primary" style="background:#64748b;margin-top:8px;" onclick="document.getElementById('modalMount').innerHTML=''">Cancel</button>
            </div>
        </div>`;
}

function unlockFolder(uid) {
    const pf = publicState.privateFolders.find(x => x.uid === uid);
    const val = (document.getElementById("pfUnlockPass").value || "").trim();
    if (!pf || computeCipherSignature(val) !== pf.accessSig) return showToast("Wrong Password!", true);
    document.getElementById("modalMount").innerHTML = "";
    renderFolderView(pf);
}

function renderFolderView(pf) {
    const trail = getFolderTrail(pf);
    const childFolders = publicState.privateFolders.filter(c => c.parentUid === pf.uid && c.enabled !== false);
    const assignedSet = new Set(pf.assignedPosts || []);
    const assignedPosts = getUnifiedPosts().filter(p => (p.visibility || "public") === "public" && assignedSet.has(p.postKey));
    const parent = pf.parentUid ? publicState.privateFolders.find(x => x.uid === pf.parentUid) : null;
    const backAction = parent ? `renderFolderView(publicState.privateFolders.find(x=>x.uid==='${escJs(parent.uid)}'))` : `selectSlide('Home')`;

    document.getElementById("mainViewport").innerHTML = `
        <div class="viewer-box animate-in">
            <div style="display:flex;flex-wrap:wrap;gap:10px;justify-content:space-between;align-items:center;margin-bottom:16px;">
                <button type="button" class="back-btn" onclick="${backAction}">← Back</button>
                <button type="button" class="wa-share-btn" onclick="shareToWhatsApp('Folder', '${escJs(pf.publicTitle)}', '/?f=${encodeURIComponent(toCleanSlug(pf.publicTitle))}', event)">📲 Share Folder</button>
            </div>
            <div class="card-badges-row">
                <span class="badge folder-badge">📂 ${escHtml(trail.map(t => t.publicTitle).join(" › "))}</span>
                ${pf.trending ? `<span class="trending-badge">🔥 TRENDING</span>` : ""}
            </div>
            <h1 style="font-size:22px;margin:4px 0 18px;">${escHtml(pf.publicTitle)}</h1>
            ${childFolders.length ? `<div class="posts-grid" style="margin-bottom:20px;">${childFolders.map(cf => renderFolderCard(cf, pf.publicTitle)).join("")}</div>` : ""}
            ${assignedPosts.length ? `<div class="posts-grid" style="margin-bottom:20px;">${assignedPosts.map(p => renderPostCard(p, pf.publicTitle)).join("")}</div>` : ""}
            <div>${pf.htmlContent || ""}</div>
            ${(!childFolders.length && !assignedPosts.length && !(pf.htmlContent || "").trim()) ? `<p style="text-align:center;color:var(--muted);padding:24px;">No items inside this folder yet.</p>` : ""}
        </div>`;
}

/* Local Inline Post & Exam Viewer (No full-screen iframe traps) */
function openLocalPost(uid) {
    const p = publicState.posts.find(x => x.uid === uid);
    if (!p || (p.visibility || "public") === "private") return;
    if (p.postType === "exam" || p.type === "exam") return openExamPortal(p);

    const dateLabel = formatDateTime(p.uploadedAt || p.updatedAt);
    document.getElementById("mainViewport").innerHTML = `
        <div class="viewer-box animate-in">
            <div style="display:flex;flex-wrap:wrap;gap:10px;justify-content:space-between;align-items:center;margin-bottom:16px;">
                <button type="button" class="back-btn" onclick="selectSlide(currentSlide)">← Back</button>
                <div style="display:flex;gap:8px;flex-wrap:wrap;">
                    <button type="button" class="wa-share-btn" onclick="shareToWhatsApp('${escJs(p.folder || "Home")}', '${escJs(p.title)}', '/?item=${encodeURIComponent(toCleanSlug(p.title))}', event)">📲 Share</button>
                    <button type="button" class="btn-green" onclick="printCurrentContent('${escJs(p.title)}', document.getElementById('livePostContent').innerHTML)">⬇ Download PDF</button>
                </div>
            </div>
            <h1 style="font-size:22px;margin-bottom:6px;">${escHtml(p.title)}</h1>
            ${dateLabel ? `<div style="font-size:12px;color:var(--text-muted, #52635b);margin-bottom:14px;">🕒 Published: ${escHtml(dateLabel)}</div>` : ""}
            <div id="livePostContent">${p.htmlContent || ""}</div>
        </div>`;
}

function printCurrentContent(title, html) {
    const pc = document.getElementById("printContainer");
    pc.innerHTML = `<h2 style="border-bottom:2px solid #000;padding-bottom:6px;margin-bottom:12px;">${escHtml(title)} — SSC247.com</h2>` + html;
    setTimeout(() => { window.print(); setTimeout(() => { pc.innerHTML = ""; }, 1000); }, 100);
}

function openExamPortal(p) {
    document.getElementById("mainViewport").innerHTML = `
        <div class="viewer-box animate-in" style="max-width:520px;margin:0 auto;">
            <button type="button" class="back-btn" style="margin-bottom:14px;" onclick="selectSlide(currentSlide)">← Back</button>
            <h2 style="margin-bottom:6px;">${escHtml(p.title)}</h2>
            <p style="font-size:13px;color:var(--muted);margin-bottom:16px;">Duration: <b>${p.durationMins || 15} Minutes</b></p>
            <input type="text" id="candName" class="input-ctrl" placeholder="Enter Your Full Name">
            <button type="button" class="btn-primary" onclick="startExam('${escJs(p.uid)}')">Start Exam</button>
        </div>`;
}

function parseQuestions(raw) {
    return (raw || "").trim().split(/\n\s*\n/).map(blk => {
        const lines = blk.split("\n").map(l => l.trim()).filter(Boolean);
        return { q: lines[0] || "", opts: lines.slice(1) };
    }).filter(x => x.q);
}

function startExam(uid) {
    const p = publicState.posts.find(x => x.uid === uid);
    const name = (document.getElementById("candName").value || "").trim();
    if (!name) return showToast("Enter your name first.", true);
    const endTime = Date.now() + (p.durationMins || 15) * 60 * 1000;
    const answers = {};
    const parsed = parseQuestions(p.htmlContent);

    document.getElementById("mainViewport").innerHTML = `
        <div class="viewer-box animate-in">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:16px;flex-wrap:wrap;">
                <div><b>${escHtml(p.title)}</b><div style="font-size:12px;color:var(--muted);">Candidate: ${escHtml(name)}</div></div>
                <div class="timer-badge" id="examTimer">--:--</div>
            </div>
            ${parsed.map((item, i) => `
                <div class="exam-q-box">
                    <div style="font-weight:700;margin-bottom:6px;">Q${i + 1}. ${escHtml(item.q)}</div>
                    ${item.opts.map((o, oi) => `
                        <label class="exam-opt">
                            <input type="radio" name="eq_${i}" value="${oi}">
                            <span>${escHtml(o)}</span>
                        </label>`).join("")}
                </div>`).join("")}
            <button type="button" class="btn-green" style="width:100%;padding:12px;margin-top:8px;" id="submitExamBtn">Submit Exam</button>
        </div>`;

    document.getElementById("submitExamBtn").onclick = () => {
        if (examTimerInterval) clearInterval(examTimerInterval);
        parsed.forEach((_, i) => {
            const checked = document.querySelector(`input[name="eq_${i}"]:checked`);
            if (checked) answers[i] = parseInt(checked.value, 10);
        });
        lastSubmittedExamData = { post: p, name, answers, parsed };
        document.getElementById("mainViewport").innerHTML = `
            <div class="viewer-box animate-in" style="max-width:520px;margin:0 auto;text-align:center;">
                <h2 style="color:#0b5d3b;margin-bottom:8px;">Exam Submitted</h2>
                <p style="margin-bottom:16px;">Candidate: <b>${escHtml(name)}</b> • Attempted: <b>${Object.keys(answers).length}/${parsed.length}</b></p>
                <button type="button" class="btn-primary" onclick="downloadExamSheet()">Download Marked Sheet (PDF)</button>
                <button type="button" class="back-btn" style="margin-top:12px;" onclick="selectSlide('Home')">← Back to Home</button>
            </div>`;
    };

    const tick = () => {
        const rem = Math.max(0, Math.floor((endTime - Date.now()) / 1000));
        const el = document.getElementById("examTimer");
        if (el) el.textContent = `${String(Math.floor(rem / 60)).padStart(2, "0")}:${String(rem % 60).padStart(2, "0")}`;
        if (rem <= 0) document.getElementById("submitExamBtn")?.click();
    };
    tick();
    examTimerInterval = setInterval(tick, 1000);
}

function downloadExamSheet() {
    if (!lastSubmittedExamData) return;
    const { post, name, answers, parsed } = lastSubmittedExamData;
    const html = parsed.map((item, i) => `
        <div style="margin-bottom:10px;border-bottom:1px solid #ddd;padding-bottom:6px;">
            <div><b>Q${i + 1}. ${escHtml(item.q)}</b></div>
            ${item.opts.map((o, oi) => `<div class="${answers[i] === oi ? "print-opt green-tick" : "print-opt"}">${String.fromCharCode(65 + oi)}) ${escHtml(o)}${answers[i] === oi ? " ✓" : ""}</div>`).join("")}
        </div>`).join("");
    printCurrentContent(`${post.title} — ${name}`, html);
}

function resolveInitialQuery() {
    const params = new URLSearchParams(window.location.search);
    const s = params.get("s");
    const f = params.get("f");
    const item = params.get("item");

    if (f) {
        const pf = publicState.privateFolders.find(x => x.enabled !== false && toCleanSlug(x.publicTitle) === f);
        if (pf) return promptFolder(pf.uid);
    }
    if (item) {
        const lp = publicState.posts.find(x => (x.visibility || "public") !== "private" && toCleanSlug(x.title) === item);
        if (lp) return openLocalPost(lp.uid);
    }
    if (s) {
        const matched = publicState.slides.find(x => toCleanSlug(x.name) === s);
        if (matched) return selectSlide(matched.name, false);
    }
    renderPosts();
}

window.addEventListener("DOMContentLoaded", async () => {
    applyTheme();
    await loadPortalData();
    applyTheme();
    renderSlides();
    resolveInitialQuery();
});
