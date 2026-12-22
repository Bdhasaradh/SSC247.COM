/* ==========================================================================
   SSC247.com — Core Application Engine (Separated JS)
   - Anti-Inspect Key Blocker + Ciphertext DevTools Shield + Encrypted Vault
   - Clean Path Routing (/folder/post-slug) & WhatsApp Auto-Open Share
   - Folder & Sub-Folder System with Instant Tick Auto-Save
   - Admin Red TRENDING Toggle + Password Update & Default Reset
   - Debounced Global GitHub Sync (One Click -> Live for ALL Users)
   ========================================================================== */

const GH_OWNER = "Bdhasaradh";
const GH_REPO = "SSC247.COM";
const SITE_ORIGIN = (window.location.origin && window.location.origin !== "null" && !window.location.origin.startsWith("file:"))
    ? window.location.origin
    : "https://ssc247.com";

/* ==========================================================================
   1. ANTI-INSPECT KEY BLOCKER & LIVE CIPHERTEXT SHIELD
   ========================================================================== */
(function initCipherProtection() {
    const glyphs = "sitarifotw⁹52⁹525#{(•306₹&(₹{°{×&!=&#{6×ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789§¥€£";

    function generateCipherBlock(len = 920) {
        let out = "CIPHER::AES-256-GCM::";
        for (let i = 0; i < len; i++) {
            out += glyphs.charAt(Math.floor(Math.random() * glyphs.length));
            if (i > 0 && i % 64 === 0) out += "\n";
        }
        return out;
    }

    // Block Right-Click (Allow inside input/textarea for admin editing)
    document.addEventListener("contextmenu", function (e) {
        const tag = e.target && e.target.tagName;
        if (tag === "INPUT" || tag === "TEXTAREA" || (e.target && e.target.isContentEditable)) return true;
        e.preventDefault();
        return false;
    });

    // Block All Inspect / DevTools / View-Source / Save Shortcuts
    document.addEventListener("keydown", function (e) {
        const k = (e.key || "").toUpperCase();
        const isMeta = e.ctrlKey || e.metaKey;
        const blocked =
            k === "F12" ||
            (isMeta && e.shiftKey && ["I", "J", "C", "K", "M"].includes(k)) ||
            (isMeta && e.altKey && ["I", "J", "C", "U"].includes(k)) ||
            (isMeta && ["U", "S"].includes(k));

        if (blocked) {
            e.preventDefault();
            e.stopPropagation();
            activateCipherShieldBriefly();
            return false;
        }
    }, true);

    let manualShieldUntil = 0;
    function activateCipherShieldBriefly() {
        manualShieldUntil = Date.now() + 2600;
        renderCipherShieldState(true);
    }

    function renderCipherShieldState(locked) {
        if (locked) {
            document.body.classList.add("cipher-locked");
            const mat = document.getElementById("cipherMatrixOutput");
            if (mat) mat.textContent = generateCipherBlock(960);
            try { console.clear(); } catch (e) {}
        } else {
            document.body.classList.remove("cipher-locked");
        }
    }

    // Live Cipher Stream + Desktop DevTools Detector (Safe on Mobile Browsers)
    setInterval(() => {
        const stream = generateCipherBlock(60).replace(/\n/g, "");
        const m = document.getElementById("cipherStream");
        if (m) m.setAttribute("content", stream);
        document.body.setAttribute("data-cipher-vault", stream.slice(0, 32));

        const isDesktop = window.matchMedia && window.matchMedia("(pointer: fine)").matches && window.innerWidth >= 768;
        const devToolsDocked = isDesktop && (
            Math.abs(window.outerWidth - window.innerWidth) > 180 ||
            Math.abs(window.outerHeight - window.innerHeight) > 220
        );
        const locked = devToolsDocked || Date.now() < manualShieldUntil;
        renderCipherShieldState(locked);
    }, 900);
})();

/* ==========================================================================
   2. SAFE STRING / HTML HELPERS & TOAST ENGINE
   ========================================================================== */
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

function showToast(msg, isError = false) {
    const mount = document.getElementById("toastMount");
    if (!mount) return;
    const el = document.createElement("div");
    el.className = "toast-item" + (isError ? " error" : "");
    el.textContent = msg;
    mount.appendChild(el);
    setTimeout(() => {
        el.style.opacity = "0";
        el.style.transition = "opacity 0.25s";
        setTimeout(() => el.remove(), 260);
    }, 2600);
}

/* ==========================================================================
   3. CRYPTOGRAPHIC SIGNATURES & ENCRYPTED VAULT STORAGE
   ========================================================================== */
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

const CIPHER_PREFIX = "ENC::SSC247::";
const VAULT_XOR_KEY = "SSC247#CIPHER@2026!";

function encryptVaultPayload(obj) {
    try {
        const json = JSON.stringify(obj);
        const bytes = new TextEncoder().encode(json);
        const keyBytes = new TextEncoder().encode(VAULT_XOR_KEY);
        const enc = new Uint8Array(bytes.length);
        for (let i = 0; i < bytes.length; i++) {
            enc[i] = bytes[i] ^ keyBytes[i % keyBytes.length];
        }
        let bin = "";
        for (let i = 0; i < enc.length; i++) bin += String.fromCharCode(enc[i]);
        return CIPHER_PREFIX + btoa(bin);
    } catch (e) {
        return JSON.stringify(obj);
    }
}

function decryptVaultPayload(raw) {
    if (!raw || typeof raw !== "string") return null;
    if (raw.startsWith(CIPHER_PREFIX)) {
        try {
            const bin = atob(raw.slice(CIPHER_PREFIX.length));
            const keyBytes = new TextEncoder().encode(VAULT_XOR_KEY);
            const dec = new Uint8Array(bin.length);
            for (let i = 0; i < bin.length; i++) {
                dec[i] = bin.charCodeAt(i) ^ keyBytes[i % keyBytes.length];
            }
            return JSON.parse(new TextDecoder().decode(dec));
        } catch (e) {
            return null;
        }
    }
    try {
        return JSON.parse(raw);
    } catch (e) {
        return null;
    }
}

/* ==========================================================================
   4. PERMANENT STATE & THEME SYSTEM
   ========================================================================== */
const PERMANENT_VAULT_KEY = "ssc247_permanent_vault_v1";

const TOP_12_THEMES = [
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
    { name: "Magenta Rose", p: "#db2777", d: "#9d174d", a: "#fde047" },
    { name: "Cyan Sky", p: "#0284c7", d: "#075985", a: "#f59e0b" }
];

const DEFAULT_FOOTER_PAGES = [
    { id: "about", title: "About Us", html: "<h2>About SSC247.com</h2><p>SSC247.com is a 100% Free Independent Education Platform providing free mock tests, study notes, and PDF resources for competitive exam preparation.</p>" },
    { id: "contact", title: "Contact Us", html: "<h2>Contact Us</h2><p>Have suggestions or study material requests? Reach out to the SSC247.com team anytime.</p>" },
    { id: "privacy", title: "Privacy Policy", html: "<h2>Privacy Policy</h2><p>SSC247.com respects student privacy. We do not sell personal data or collect unnecessary tracking information.</p>" },
    { id: "terms", title: "Terms & Conditions", html: "<h2>Terms & Conditions</h2><p>All materials published on SSC247.com are strictly for free educational practice and self-study.</p>" },
    { id: "disclaimer", title: "Disclaimer", html: "<h2>Disclaimer</h2><p>SSC247.com is an Independent Free Education Platform and is NOT affiliated with any Government organization or recruitment commission.</p>" }
];

const DEFAULT_STATE = {
    darkMode: false,
    themeIdx: 0,
    slides: [
        { name: "Home", customHtml: "" },
        { name: "Exams", customHtml: "" },
        { name: "PDFs", customHtml: "" },
        { name: "Jobs", customHtml: "" },
        { name: "Results", customHtml: "" },
        { name: "Guides", customHtml: "" }
    ],
    posts: [],
    ghPostMeta: {},
    privateFolders: [],
    footerPages: JSON.parse(JSON.stringify(DEFAULT_FOOTER_PAGES)),
    customSig: DEFAULT_MASTER_SIG,
    trustedDevices: [],
    adminLoginLogs: [],
    blockedIPs: [],
    failedAttempts: {}
};

function getItemTimestamp(item, fallbackIndex = 0) {
    if (item && typeof item.updatedAt === "number" && item.updatedAt > 0) return item.updatedAt;
    if (item && item.uid) {
        const m = String(item.uid).match(/(\d{13})/);
        if (m) return parseInt(m[1], 10);
    }
    return 1700000000000 + (fallbackIndex * 1000);
}

function mergePermanentState(saved) {
    if (!saved || typeof saved !== "object") return JSON.parse(JSON.stringify(DEFAULT_STATE));
    const merged = { ...DEFAULT_STATE, ...saved };

    // Remove legacy fake counters cleanly
    delete merged.totalRealVisitors;
    delete merged.liveMembersBase;
    delete merged.liveMembersAutoChange;
    delete merged.liveMembersIntervalSec;
    delete merged.visitorLogs;

    if (!Array.isArray(merged.footerPages) || merged.footerPages.length === 0) {
        merged.footerPages = JSON.parse(JSON.stringify(DEFAULT_FOOTER_PAGES));
    }
    if (!Array.isArray(merged.slides) || merged.slides.length === 0) {
        merged.slides = JSON.parse(JSON.stringify(DEFAULT_STATE.slides));
    }
    if (!Array.isArray(merged.adminLoginLogs)) merged.adminLoginLogs = [];
    if (!Array.isArray(merged.trustedDevices)) merged.trustedDevices = [];
    if (!Array.isArray(merged.privateFolders)) merged.privateFolders = [];
    if (!Array.isArray(merged.posts)) merged.posts = [];
    if (!merged.ghPostMeta || typeof merged.ghPostMeta !== "object") merged.ghPostMeta = {};
    if (!Array.isArray(merged.blockedIPs)) merged.blockedIPs = [];
    if (!merged.failedAttempts || typeof merged.failedAttempts !== "object") merged.failedAttempts = {};

    merged.posts.forEach((p, idx) => {
        if (!p.updatedAt) p.updatedAt = getItemTimestamp(p, idx);
        if (typeof p.pinned !== "boolean") p.pinned = false;
        if (typeof p.trending !== "boolean") p.trending = false;
    });

    merged.privateFolders.forEach((pf, idx) => {
        if (!pf.updatedAt) pf.updatedAt = getItemTimestamp(pf, idx);
        if (typeof pf.pinned !== "boolean") pf.pinned = false;
        if (typeof pf.trending !== "boolean") pf.trending = false;
        if (!pf.parentUid) pf.parentUid = "";
        if (typeof pf.enabled !== "boolean") pf.enabled = true;
        if (!Array.isArray(pf.assignedPosts)) pf.assignedPosts = [];
    });

    return merged;
}

let appState = (() => {
    const raw = localStorage.getItem(PERMANENT_VAULT_KEY);
    const parsed = decryptVaultPayload(raw);
    return mergePermanentState(parsed);
})();

let githubLivePosts = [];
let currentSlide = "Home";
let currentSearchQuery = "";
let selectedAdminFolderUid = "";
let adminFolderSearchQuery = "";
let activePdfFrameWindow = null;
let examTimerInterval = null;
let lastSubmittedExamData = null;
let hasInternalHistory = false;
let currentClient = { ip: "Local", deviceId: getDeviceFp() };

function getDeviceFp() {
    let id = localStorage.getItem("ssc247_fp_v5");
    if (!id) {
        id = "DEV-" + Math.random().toString(36).substring(2, 10).toUpperCase();
        localStorage.setItem("ssc247_fp_v5", id);
    }
    return id;
}

function isAdminAuthenticated() {
    const isLifetime = (appState.trustedDevices || []).some(d => d.deviceId === currentClient.deviceId);
    const isTempSession = sessionStorage.getItem("ssc247_temp_admin_session") === "1";
    return isLifetime || isTempSession;
}

/* ==========================================================================
   5. DEBOUNCED GITHUB GLOBAL AUTO-SYNC QUEUE (NO SHA CONFLICTS)
   ========================================================================== */
let ghSyncTimer = null;
let ghSyncInFlight = false;
let ghSyncPending = false;
let ghSyncStateLabel = localStorage.getItem("ssc247_gh_pat") ? "🟢 Live Sync Ready" : "⚪ Local Only";

function updateSyncBadgeUI(text) {
    ghSyncStateLabel = text;
    const el = document.getElementById("adminSyncBadge");
    if (el) el.textContent = text;
}

function saveState(autoPush = true) {
    try {
        localStorage.setItem(PERMANENT_VAULT_KEY, encryptVaultPayload(appState));
    } catch (e) {}
    if (autoPush) scheduleGitHubSync();
}

function scheduleGitHubSync() {
    const token = localStorage.getItem("ssc247_gh_pat");
    if (!token) {
        updateSyncBadgeUI("⚪ Saved Locally (Connect Token for All Users)");
        return;
    }
    updateSyncBadgeUI("🟡 Syncing Live...");
    clearTimeout(ghSyncTimer);
    ghSyncTimer = setTimeout(() => executeGitHubSync(), 800);
}

async function executeGitHubSync() {
    const token = localStorage.getItem("ssc247_gh_pat");
    if (!token) return;
    if (ghSyncInFlight) {
        ghSyncPending = true;
        return;
    }
    ghSyncInFlight = true;
    const url = `https://api.github.com/repos/${GH_OWNER}/${GH_REPO}/contents/ssc247_data.json`;

    try {
        let sha = null;
        const getRes = await fetch(`${url}?t=${Date.now()}`, {
            headers: { Authorization: `token ${token}` }
        });
        if (getRes.ok) {
            const d = await getRes.json();
            sha = d.sha;
        }
        const payload = JSON.stringify(appState);
        const contentB64 = btoa(unescape(encodeURIComponent(payload)));
        const putRes = await fetch(url, {
            method: "PUT",
            headers: {
                Authorization: `token ${token}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                message: "Live sync SSC247 portal data",
                content: contentB64,
                sha: sha || undefined
            })
        });
        if (putRes.ok) {
            updateSyncBadgeUI("🟢 Live Synced to All Users");
        } else {
            updateSyncBadgeUI("🔴 Sync Error (Check Token)");
        }
    } catch (e) {
        updateSyncBadgeUI("🔴 Offline / Sync Failed");
    } finally {
        ghSyncInFlight = false;
        if (ghSyncPending) {
            ghSyncPending = false;
            executeGitHubSync();
        }
    }
}

/* ==========================================================================
   6. CLEAN PATH ROUTING (https://ssc247.com/jobs/latest-notification-2026)
      & WHATSAPP AUTO-OPEN SHARE WITH WELCOME MESSAGE
   ========================================================================== */
function toCleanSlug(str) {
    return String(str || "")
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9\u0C00-\u0C7F]+/g, "-")
        .replace(/^-+|-+$/g, "") || "item";
}

function buildCleanShareUrl(sectionName, itemTitle = "") {
    const sSlug = toCleanSlug(sectionName || "home");
    if (!itemTitle) {
        return sSlug === "home" ? `${SITE_ORIGIN}/` : `${SITE_ORIGIN}/${sSlug}`;
    }
    const tSlug = toCleanSlug(itemTitle);
    return `${SITE_ORIGIN}/${sSlug}/${tSlug}`;
}

function updateCleanRouteAndTitle(sectionName, itemTitle = "", pushHistory = true) {
    const sName = sectionName || "Home";
    const pageTitle = itemTitle
        ? `${itemTitle} — ${sName} | SSC247.com`
        : (sName === "Home"
            ? "SSC247.com — Free Independent Education Platform | Mock Tests & PDFs"
            : `${sName} | SSC247.com — Free Independent Education Platform`);

    document.title = pageTitle;
    const ogTitle = document.querySelector('meta[property="og:title"]');
    if (ogTitle) ogTitle.setAttribute("content", pageTitle);

    const sSlug = toCleanSlug(sName);
    const tSlug = itemTitle ? toCleanSlug(itemTitle) : "";
    const targetPath = (sSlug === "home" && !tSlug)
        ? "/"
        : (tSlug ? `/${sSlug}/${tSlug}` : `/${sSlug}`);

    try {
        if (!window.location.origin.startsWith("file:")) {
            if (pushHistory && window.location.pathname !== targetPath) {
                history.pushState({ ssc247Slide: sName, ssc247Title: itemTitle }, pageTitle, targetPath);
                hasInternalHistory = true;
            } else {
                history.replaceState({ ssc247Slide: sName, ssc247Title: itemTitle }, pageTitle, targetPath);
            }
        }
    } catch (e) {}
}

// Auto-Open WhatsApp with Clean Link & Welcome Message
function shareToWhatsApp(sectionName, itemTitle = "", event = null) {
    if (event) event.stopPropagation();
    const cleanUrl = buildCleanShareUrl(sectionName, itemTitle);
    const label = itemTitle ? itemTitle : `${sectionName} Section`;

    const message =
        `🙏 Welcome to SSC247.com — Free Independent Education Platform!\n\n` +
        `📚 ${label}\n` +
        `📂 Category: ${sectionName || "Home"}\n\n` +
        `👉 Open Free Mock Test / PDF directly:\n${cleanUrl}`;

    const waUrl = `https://wa.me/?text=${encodeURIComponent(message)}`;
    window.open(waUrl, "_blank", "noopener,noreferrer");
}

function copyCleanShareLink(sectionName, itemTitle = "", event = null) {
    if (event) event.stopPropagation();
    const cleanUrl = buildCleanShareUrl(sectionName, itemTitle);
    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(cleanUrl).then(() => {
            showToast(`🔗 Link Copied: ${cleanUrl}`);
        }).catch(() => fallbackCopyText(cleanUrl));
    } else {
        fallbackCopyText(cleanUrl);
    }
}

function fallbackCopyText(text) {
    const ta = document.createElement("textarea");
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand("copy");
    document.body.removeChild(ta);
    showToast(`🔗 Link Copied: ${text}`);
}

function resolveRouteFromUrl() {
    const params = new URLSearchParams(window.location.search);
    let routeParam = params.get("route") || params.get("p") || params.get("folder") || "";

    if (!routeParam && window.location.pathname && window.location.pathname !== "/" && !window.location.pathname.endsWith(".html")) {
        routeParam = window.location.pathname.replace(/^\/+|\/+$/g, "");
    }
    if (!routeParam && window.location.hash && window.location.hash.startsWith("#/")) {
        routeParam = window.location.hash.slice(2);
    }
    if (!routeParam) return false;

    const parts = routeParam.replace(/^\/+|\/+$/g, "").split("/").filter(Boolean).map(p => decodeURIComponent(p).toLowerCase());
    if (parts.length === 0) return false;

    const firstSlug = parts[0];
    const secondSlug = parts[1] || "";

    const matchedSlide = appState.slides.find(s => toCleanSlug(s.name) === firstSlug);
    if (matchedSlide) {
        currentSlide = matchedSlide.name;
        renderSlides();
    }

    const targetSlug = secondSlug || firstSlug;

    // 1. Check Folders / Sub-Folders
    const pf = (appState.privateFolders || []).find(f => f.enabled !== false && toCleanSlug(f.publicTitle) === targetSlug);
    if (pf && (secondSlug || !matchedSlide)) {
        promptPrivateFolder(pf.uid, false);
        return true;
    }

    // 2. Check GitHub Posts
    const gh = githubLivePosts.find(p => p.visibility !== "private" && toCleanSlug(p.title) === targetSlug);
    if (gh && (secondSlug || !matchedSlide)) {
        openGitHubPost(gh.uid, false, matchedSlide ? matchedSlide.name : null);
        return true;
    }

    // 3. Check Local Posts
    const lp = appState.posts.find(p => p.visibility !== "private" && toCleanSlug(p.title) === targetSlug);
    if (lp && (secondSlug || !matchedSlide)) {
        openPost(lp.uid, false, matchedSlide ? matchedSlide.name : null);
        return true;
    }

    if (matchedSlide) {
        selectSlide(matchedSlide.name, false);
        return true;
    }
    return false;
}

/* ==========================================================================
   7. WINDOW MESSAGES & PRINT ENGINE
   ========================================================================== */
window.addEventListener("message", function (e) {
    if (!e.data || typeof e.data !== "object") return;
    if (e.data.type === "SSC247_GO_HOME") {
        goHomeSafely();
    } else if (e.data.type === "SSC247_PRINT_HTML") {
        triggerParentCleanPrint(e.data.title || "SSC247 Exam", e.data.html || "");
    } else if (e.data.type === "SSC247_GH_EXAM_SUBMIT") {
        clearActiveExamByIP();
    }
});

function triggerParentCleanPrint(title, rawHtml) {
    const pc = document.getElementById("printContainer");
    pc.innerHTML = `<div style="border-bottom:2px solid #000;padding-bottom:6px;margin-bottom:10px;">
        <h2 style="margin:0;font-size:16px;">${escHtml(title)} — SSC247.com (Free Independent Education Platform)</h2>
    </div>` + rawHtml;
    const origTitle = document.title;
    document.title = `${title} - SSC247.com`;
    setTimeout(() => {
        window.print();
        setTimeout(() => {
            document.title = origTitle;
            pc.innerHTML = "";
        }, 1200);
    }, 150);
}

window.addEventListener("popstate", function (e) {
    if (e.state && e.state.ssc247Slide && !e.state.ssc247Title) {
        selectSlide(e.state.ssc247Slide, false);
        return;
    }
    if (hasInternalHistory || document.body.classList.contains("fullscreen-app-mode") || currentSlide !== "Home" || document.getElementById("adminPanelRoot")) {
        hasInternalHistory = false;
        redirectHome();
    }
});

function pushInternalHistory(viewKey) {
    try {
        history.pushState({ ssc247View: viewKey }, "", window.location.pathname + "#" + viewKey);
        hasInternalHistory = true;
    } catch (e) {}
}

function goHomeSafely() {
    redirectHome();
}

function setFullscreenMode(enabled) {
    if (enabled) document.body.classList.add("fullscreen-app-mode");
    else document.body.classList.remove("fullscreen-app-mode");
}

/* ==========================================================================
   8. SORTING & DATE FORMATTERS
   ========================================================================== */
function formatDateTime(ts) {
    const d = new Date(ts || Date.now());
    if (isNaN(d.getTime())) return "Auto Recorded";
    return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) +
        " " + d.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: true });
}

function sortPinnedTrendingSerial(list) {
    return [...list].sort((a, b) => {
        const pinDiff = (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0);
        if (pinDiff !== 0) return pinDiff;
        const trendDiff = (b.trending ? 1 : 0) - (a.trending ? 1 : 0);
        if (trendDiff !== 0) return trendDiff;
        return getItemTimestamp(b, 0) - getItemTimestamp(a, 0);
    });
}

/* ==========================================================================
   9. GITHUB /Post LIVE LOADER & GLOBAL DATA FETCHER
   ========================================================================== */
async function loadGitHubFolderPosts() {
    const dirs = ["Post", "post"];
    let collected = [];

    for (const dir of dirs) {
        try {
            const res = await fetch(`https://api.github.com/repos/${GH_OWNER}/${GH_REPO}/contents/${dir}?t=${Date.now()}`);
            if (!res.ok) continue;
            const items = await res.json();
            if (Array.isArray(items)) {
                let metaUpdated = false;
                items.forEach((item, idx) => {
                    if (item.type === "file" && /\.(html|htm|md)$/i.test(item.name)) {
                        const cleanTitle = item.name.replace(/\.(html|htm|md)$/i, "").replace(/[-_]+/g, " ");
                        const meta = (appState.ghPostMeta && appState.ghPostMeta[item.path]) || {};
                        const assignedFolder = meta.folder || "Home";
                        const assignedType = meta.postType || (assignedFolder.toLowerCase().includes("pdf") ? "pdf" : "post");
                        const sections = Array.isArray(meta.sections) && meta.sections.length > 0 ? meta.sections : ["Home"];

                        let ts = meta.updatedAt;
                        if (!ts) {
                            ts = Date.now() + idx;
                            if (!appState.ghPostMeta) appState.ghPostMeta = {};
                            appState.ghPostMeta[item.path] = { ...meta, updatedAt: ts };
                            metaUpdated = true;
                        }

                        collected.push({
                            uid: "GH-" + btoa(unescape(encodeURIComponent(item.path))).replace(/=/g, ""),
                            postKey: "gh:" + item.path,
                            path: item.path,
                            title: meta.customTitle || (cleanTitle.charAt(0).toUpperCase() + cleanTitle.slice(1)),
                            folder: assignedFolder,
                            sections,
                            postType: assignedType,
                            visibility: meta.visibility || "public",
                            pinned: Boolean(meta.pinned),
                            trending: Boolean(meta.trending),
                            type: "github",
                            downloadUrl: item.download_url,
                            updatedAt: ts
                        });
                    }
                });
                if (metaUpdated) saveState(false);
                break;
            }
        } catch (e) {}
    }

    githubLivePosts = sortPinnedTrendingSerial(collected);

    if (!document.getElementById("adminPanelRoot") && !document.body.classList.contains("fullscreen-app-mode")) {
        renderPosts();
    }
}

async function loadGlobalDataFromGitHub() {
    try {
        const res = await fetch(`https://raw.githubusercontent.com/${GH_OWNER}/${GH_REPO}/main/ssc247_data.json?t=${Date.now()}`);
        if (res.ok) {
            const remote = await res.json();
            if (remote && typeof remote === "object") {
                appState = mergePermanentState({ ...appState, ...remote });
                saveState(false);
                applyUI();
                renderSlides();
                renderFooter();
                await loadGitHubFolderPosts();
                if (!document.getElementById("adminPanelRoot") && !document.body.classList.contains("fullscreen-app-mode")) {
                    const resolved = resolveRouteFromUrl();
                    if (!resolved) renderPosts();
                }
            }
        }
    } catch (e) {}
}

// Security IP check only (no visitor counting / no country display)
async function checkSecurityBlockOnly() {
    try {
        const res = await fetch("https://api.ipify.org?format=json");
        const d = await res.json();
        if (d && d.ip) currentClient.ip = d.ip;
    } catch (e) {
        currentClient.ip = "Offline";
    }
    const isAdmin = (appState.trustedDevices || []).some(x => x.deviceId === currentClient.deviceId || x.ip === currentClient.ip);
    if (!isAdmin && (appState.blockedIPs || []).includes(currentClient.ip)) {
        document.body.innerHTML = `<div style="text-align:center;padding:80px 20px;font-family:sans-serif;">
            <h1 style="color:#dc2626;">403 — Access Restricted</h1>
            <p>Access from this IP has been restricted by Admin.</p></div>`;
    }
}

/* ==========================================================================
   10. UI RENDERING, SEARCH & SLIDE NAVIGATION
   ========================================================================== */
function applyUI() {
    const t = TOP_12_THEMES[appState.themeIdx] || TOP_12_THEMES[0];
    document.documentElement.style.setProperty("--primary", t.p);
    document.documentElement.style.setProperty("--primary-dark", t.d);
    document.documentElement.style.setProperty("--accent", t.a);

    document.documentElement.setAttribute("data-theme", appState.darkMode ? "dark" : "light");
    const moon = document.getElementById("moonIcon");
    const txt = document.getElementById("modeText");
    if (moon) moon.textContent = appState.darkMode ? "🌙" : "🌕";
    if (txt) txt.textContent = appState.darkMode ? "Dark" : "Day";
}

function toggleDarkMode() {
    appState.darkMode = !appState.darkMode;
    saveState(false);
    applyUI();
}

function renderSlides() {
    const container = document.getElementById("slideTabsContainer");
    if (!container) return;
    container.innerHTML = appState.slides.map(s => `
        <button type="button" class="slide-pill ${currentSlide === s.name ? "active" : ""}" onclick="selectSlide('${escJs(s.name)}')">
            ${escHtml(s.name)}
        </button>
    `).join("");
}

function handleGlobalSearch(val) {
    currentSearchQuery = (val || "").trim().toLowerCase();
    const clearBtn = document.getElementById("clearSearchBtn");
    if (clearBtn) clearBtn.style.display = currentSearchQuery ? "block" : "none";
    if (!document.getElementById("adminPanelRoot") && !document.body.classList.contains("fullscreen-app-mode")) {
        renderPosts();
    }
}

function clearGlobalSearch() {
    const inp = document.getElementById("globalSearchInput");
    if (inp) inp.value = "";
    handleGlobalSearch("");
}

function clearPdfFloatNav() {
    activePdfFrameWindow = null;
    const m = document.getElementById("pdfFloatMount");
    if (m) m.innerHTML = "";
}

function selectSlide(name, pushHist = true) {
    setFullscreenMode(false);
    if (examTimerInterval) clearInterval(examTimerInterval);
    clearPdfFloatNav();
    currentSlide = name;
    renderSlides();
    updateCleanRouteAndTitle(name, "", pushHist);

    const slideObj = appState.slides.find(s => s.name === name);
    if (slideObj && slideObj.customHtml && slideObj.customHtml.trim() !== "") {
        document.getElementById("mainViewport").innerHTML = `
            <div class="viewer-box animate-in">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:14px;">
                    <button class="back-btn no-print" onclick="goHomeSafely()">← Back to Home</button>
                    <button class="wa-share-btn no-print" onclick="shareToWhatsApp('${escJs(name)}', '', event)">📲 Share on WhatsApp</button>
                </div>
                <div id="slideCustomMount">${slideObj.customHtml}</div>
            </div>`;
        runEmbeddedScripts("slideCustomMount");
    } else {
        renderPosts();
    }
}

function redirectHome() {
    hasInternalHistory = false;
    setFullscreenMode(false);
    if (examTimerInterval) clearInterval(examTimerInterval);
    clearPdfFloatNav();
    document.getElementById("modalMount").innerHTML = "";
    currentSlide = "Home";
    updateCleanRouteAndTitle("Home", "", false);
    renderSlides();
    renderPosts();
}

/* ==========================================================================
   11. FRONTEND POSTS & FOLDERS GRID (WITH TRENDING & WHATSAPP SHARE)
   ========================================================================== */
function getPostSections(p) {
    if (Array.isArray(p.sections) && p.sections.length > 0) return p.sections;
    return [p.folder || "Home"];
}

function getAllUnifiedPosts() {
    const ghList = githubLivePosts.map(p => ({ ...p, postKey: "gh:" + p.path }));
    const localList = (appState.posts || []).map(p => ({ ...p, postKey: "lp:" + p.uid }));
    return sortPinnedTrendingSerial([...ghList, ...localList]);
}

function renderPostCardHtml(p, contextSection) {
    const secs = getPostSections(p);
    const isPdf = p.postType === "pdf" || (p.folder && p.folder.toLowerCase().includes("pdf")) || (contextSection || "").toLowerCase().includes("pdf");
    const isExam = !isPdf && (p.postType === "exam" || p.type === "exam");
    const btnText = isPdf ? "Open PDF →" : (isExam ? "Start Exam →" : "Open →");
    const btnClass = isPdf ? "read-btn pdf-btn" : (isExam ? "read-btn exam-btn" : "read-btn");
    const badgeLabel = contextSection === "Home" ? (secs.find(s => s !== "Home") || "Home") : contextSection;
    const shareSec = contextSection === "Home" ? badgeLabel : contextSection;
    const openCall = p.type === "github"
        ? `openGitHubPost('${escJs(p.uid)}', true, '${escJs(shareSec)}')`
        : `openPost('${escJs(p.uid)}', true, '${escJs(shareSec)}')`;

    return `
    <article class="post-card ${p.pinned ? "is-pinned" : ""} ${p.trending ? "is-trending" : ""}" onclick="${openCall}">
        <div>
            <div class="card-badges-row">
                <span class="badge">${escHtml(badgeLabel)}</span>
                ${p.trending ? `<span class="trending-badge">🔥 TRENDING</span>` : ""}
                ${p.pinned ? `<span class="pin-punch-badge">📌 PINNED</span>` : ""}
            </div>
            <h2 class="post-title">${escHtml(p.title)}</h2>
        </div>
        <div class="post-footer">
            <button type="button" class="wa-share-btn" title="Share directly on WhatsApp" onclick="shareToWhatsApp('${escJs(shareSec)}', '${escJs(p.title)}', event)">📲 Share</button>
            <button type="button" class="${btnClass}">${btnText}</button>
        </div>
    </article>`;
}

function renderFolderCardHtml(pf, contextSection) {
    const subCount = (appState.privateFolders || []).filter(c => c.parentUid === pf.uid && c.enabled !== false).length;
    const postCount = Array.isArray(pf.assignedPosts) ? pf.assignedPosts.length : 0;
    const metaParts = [];
    if (subCount > 0) metaParts.push(`${subCount} Sub-Folder${subCount > 1 ? "s" : ""}`);
    if (postCount > 0) metaParts.push(`${postCount} Post${postCount > 1 ? "s" : ""}`);
    const metaText = metaParts.length ? metaParts.join(" • ") : "Open Folder";

    return `
    <article class="post-card folder-card ${pf.pinned ? "is-pinned" : ""} ${pf.trending ? "is-trending" : ""}" onclick="promptPrivateFolder('${escJs(pf.uid)}')">
        <div>
            <div class="card-badges-row">
                <span class="badge folder-badge">${pf.accessSig ? "🔒 Protected Folder" : "📁 Folder"}</span>
                ${pf.trending ? `<span class="trending-badge">🔥 TRENDING</span>` : ""}
                ${pf.pinned ? `<span class="pin-punch-badge">📌 PINNED</span>` : ""}
            </div>
            <h2 class="post-title">${escHtml(pf.publicTitle)}</h2>
            <div class="folder-meta">${escHtml(metaText)}</div>
        </div>
        <div class="post-footer">
            <button type="button" class="wa-share-btn" title="Share folder on WhatsApp" onclick="shareToWhatsApp('${escJs(contextSection)}', '${escJs(pf.publicTitle)}', event)">📲 Share</button>
            <button type="button" class="read-btn folder-btn">${pf.accessSig ? "🔑 Unlock →" : "Open Folder →"}</button>
        </div>
    </article>`;
}

function renderPosts() {
    setFullscreenMode(false);
    clearPdfFloatNav();
    const vp = document.getElementById("mainViewport");
    const combinedPosts = getAllUnifiedPosts();

    const visiblePosts = combinedPosts.filter(p => {
        if (p.visibility === "private") return false;
        if (currentSearchQuery) {
            return p.title.toLowerCase().includes(currentSearchQuery) ||
                getPostSections(p).some(s => s.toLowerCase().includes(currentSearchQuery));
        }
        return getPostSections(p).map(s => s.toLowerCase()).includes(currentSlide.toLowerCase());
    });

    const visibleFolders = sortPinnedTrendingSerial(
        (appState.privateFolders || []).filter(pf => !pf.parentUid && pf.enabled !== false)
    ).filter(pf => {
        if (currentSearchQuery) {
            return pf.publicTitle.toLowerCase().includes(currentSearchQuery);
        }
        const linked = Array.isArray(pf.linkedSlides) && pf.linkedSlides.length > 0 ? pf.linkedSlides : ["Home"];
        return linked.map(s => s.toLowerCase()).includes(currentSlide.toLowerCase());
    });

    const routeBanner = (currentSlide !== "Home" && !currentSearchQuery) ? `
        <div class="route-bar animate-in">
            <span class="route-path">📂 ${escHtml(currentSlide)} — ${escHtml(buildCleanShareUrl(currentSlide))}</span>
            <button type="button" class="wa-share-btn" onclick="shareToWhatsApp('${escJs(currentSlide)}', '', event)">📲 Share Section</button>
        </div>` : "";

    const searchBanner = currentSearchQuery ? `
        <div class="route-bar animate-in">
            <span class="route-path">🔍 Search Results for "${escHtml(currentSearchQuery)}" (${visibleFolders.length + visiblePosts.length})</span>
            <button type="button" class="share-mini-btn" onclick="clearGlobalSearch()">Clear Search</button>
        </div>` : "";

    if (visiblePosts.length === 0 && visibleFolders.length === 0) {
        vp.innerHTML = `${searchBanner}${routeBanner}
            <div class="viewer-box animate-in" style="text-align:center;padding:44px 20px;">
                <p style="font-size:15px;color:var(--muted);">No posts or folders available in <b>${escHtml(currentSearchQuery ? "Search" : currentSlide)}</b> yet.</p>
            </div>`;
        return;
    }

    const folderCardsHtml = visibleFolders.map(pf => renderFolderCardHtml(pf, currentSlide)).join("");
    const postCardsHtml = visiblePosts.map(p => renderPostCardHtml(p, currentSlide)).join("");

    vp.innerHTML = `${searchBanner}${routeBanner}<div class="posts-grid animate-in">${folderCardsHtml}${postCardsHtml}</div>`;
}

/* ==========================================================================
   12. PDF FLOATING NAVIGATION (TOP / MIDDLE / BOTTOM)
   ========================================================================== */
function scrollPdfTarget(pos) {
    if (activePdfFrameWindow) {
        try {
            const doc = activePdfFrameWindow.document;
            const totalH = Math.max(doc.body.scrollHeight, doc.documentElement.scrollHeight);
            const targetY = pos === "top" ? 0 : (pos === "middle" ? Math.floor(totalH / 2) : totalH);
            activePdfFrameWindow.scrollTo({ top: targetY, behavior: "smooth" });
            return;
        } catch (e) {}
    }
    const totalH = Math.max(document.body.scrollHeight, document.documentElement.scrollHeight);
    const targetY = pos === "top" ? 0 : (pos === "middle" ? Math.floor(totalH / 2) : totalH);
    window.scrollTo({ top: targetY, behavior: "smooth" });
}

function mountPdfNav(iframeWin = null) {
    activePdfFrameWindow = iframeWin;
    document.getElementById("pdfFloatMount").innerHTML = `
        <div class="pdf-nav-float no-print">
            <button class="pdf-nav-btn" onclick="scrollPdfTarget('top')">TOP</button>
            <button class="pdf-nav-btn" onclick="scrollPdfTarget('middle')">MIDDLE</button>
            <button class="pdf-nav-btn" onclick="scrollPdfTarget('bottom')">BOTTOM</button>
        </div>`;
}

/* ==========================================================================
   13. FULL-SCREEN GITHUB VIEWER & LOCAL POST VIEWER
   ========================================================================== */
function injectExamAndPdfBridge(rawHtml, postObj) {
    const safeTitle = escJs(postObj.title || "SSC247");
    const bridgeTag = `
        <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
        <style>
            html, body { max-width: 100vw !important; width: 100% !important; overflow-x: hidden !important; margin: 0 !important; padding: 0 !important; font-size: 13px !important; scroll-behavior: smooth !important; }
            header, .header, .top-bar, .exam-header, .ssc247-compact-header { width: 100% !important; max-width: 100vw !important; box-sizing: border-box !important; padding: 6px 8px !important; display: flex !important; flex-wrap: wrap !important; align-items: center !important; justify-content: space-between !important; gap: 4px 6px !important; height: auto !important; min-height: 0 !important; }
            .ssc247-compact-title { flex: 1 0 100% !important; width: 100% !important; font-size: 12.5px !important; font-weight: 800 !important; line-height: 1.2 !important; white-space: nowrap !important; overflow: hidden !important; text-overflow: ellipsis !important; margin: 0 0 2px 0 !important; text-align: left !important; }
            [id*="timer" i], [class*="timer" i], [id*="clock" i], [class*="clock" i] { white-space: nowrap !important; flex-shrink: 0 !important; padding: 3px 8px !important; font-size: 12.5px !important; }
            main, .container, .exam-container, .wrapper { padding: 6px 8px !important; margin: 0 auto !important; max-width: 100% !important; }
        </style>
        <script>
            document.addEventListener('contextmenu', e => e.preventDefault());
            document.addEventListener('keydown', e => {
                const k = (e.key || '').toUpperCase();
                if (k === 'F12' || ((e.ctrlKey || e.metaKey) && e.shiftKey && ['I','J','C','K'].includes(k)) || ((e.ctrlKey || e.metaKey) && ['U','S'].includes(k))) {
                    e.preventDefault();
                }
            });
            window.print = function() {
                try {
                    const clone = document.body.cloneNode(true);
                    clone.querySelectorAll('button, nav, header, footer, script, .no-print, select').forEach(el => el.remove());
                    window.parent.postMessage({ type: 'SSC247_PRINT_HTML', title: '${safeTitle}', html: clone.innerHTML }, '*');
                } catch (e) {}
            };
            window.addEventListener('DOMContentLoaded', function() {
                document.addEventListener('click', function(e) {
                    const btn = e.target.closest('button, a');
                    if (!btn) return;
                    const txt = (btn.textContent || '').toLowerCase().trim();
                    if (txt.includes('back to home') || txt === '← back' || txt === 'back') {
                        e.preventDefault();
                        window.parent.postMessage({ type: 'SSC247_GO_HOME' }, '*');
                    } else if (txt.includes('submit exam')) {
                        window.parent.postMessage({ type: 'SSC247_GH_EXAM_SUBMIT' }, '*');
                    }
                }, true);
            });
        <\/script>`;

    if (/<head[^>]*>/i.test(rawHtml)) {
        return rawHtml.replace(/<head[^>]*>/i, match => match + bridgeTag);
    }
    return bridgeTag + rawHtml;
}

async function openGitHubPost(uid, pushHist = true, customSection = null) {
    const p = githubLivePosts.find(x => x.uid === uid);
    if (!p) return redirectHome();

    const activeSection = customSection || (currentSlide === "Home" ? (getPostSections(p).find(s => s !== "Home") || "Home") : currentSlide);
    updateCleanRouteAndTitle(activeSection, p.title, pushHist);

    const isPdf = p.postType === "pdf" || (p.folder && p.folder.toLowerCase().includes("pdf")) || activeSection.toLowerCase().includes("pdf");
    clearPdfFloatNav();
    setFullscreenMode(true);

    document.getElementById("mainViewport").innerHTML = `
        <div class="tb-fullscreen-overlay">
            <div class="tb-iframe-wrap" id="ghFrameContainer">
                <div style="text-align:center;padding:48px 20px;color:#334155;font-weight:700;">Loading ${escHtml(p.title)}...</div>
            </div>
        </div>`;

    try {
        const res = await fetch(`${p.downloadUrl}?t=${Date.now()}`);
        const rawHtml = await res.text();
        const enhancedHtml = injectExamAndPdfBridge(rawHtml, p);

        document.getElementById("ghFrameContainer").innerHTML = `<iframe id="ghPostFrame" class="gh-post-frame" sandbox="allow-scripts allow-forms allow-popups allow-modals allow-same-origin"></iframe>`;
        const frame = document.getElementById("ghPostFrame");
        frame.onload = () => {
            if (isPdf) mountPdfNav(frame.contentWindow);
        };
        frame.srcdoc = enhancedHtml;
    } catch (e) {
        showToast("Failed to load content.", true);
        goHomeSafely();
    }
}

function openPost(uid, pushHist = true, customSection = null) {
    const p = appState.posts.find(x => x.uid === uid);
    if (!p) return redirectHome();

    const activeSection = customSection || (currentSlide === "Home" ? (getPostSections(p).find(s => s !== "Home") || "Home") : currentSlide);
    updateCleanRouteAndTitle(activeSection, p.title, pushHist);

    const isPdf = p.postType === "pdf" || (p.folder && p.folder.toLowerCase().includes("pdf")) || activeSection.toLowerCase().includes("pdf");
    if (!isPdf && (p.postType === "exam" || p.type === "exam")) {
        openExamPortal(p, activeSection);
        return;
    }

    setFullscreenMode(false);
    if (isPdf) mountPdfNav(null);
    else clearPdfFloatNav();

    document.getElementById("mainViewport").innerHTML = `
        <div class="viewer-box animate-in">
            <div class="no-print" style="display:flex;flex-wrap:wrap;gap:10px;justify-content:space-between;align-items:center;margin-bottom:16px;">
                <button class="back-btn" onclick="goHomeSafely()">← Back to Home</button>
                <div style="display:flex;gap:8px;flex-wrap:wrap;">
                    <button class="wa-share-btn" onclick="shareToWhatsApp('${escJs(activeSection)}', '${escJs(p.title)}', event)">📲 Share on WhatsApp</button>
                    <button class="btn-green" onclick="triggerParentCleanPrint('${escJs(p.title)}', document.getElementById('livePostContent').innerHTML)">⬇ Download PDF</button>
                </div>
            </div>
            <div class="card-badges-row no-print">
                <span class="badge">${escHtml(activeSection)}</span>
                ${p.trending ? `<span class="trending-badge">🔥 TRENDING</span>` : ""}
            </div>
            <h1 style="margin:6px 0 14px;font-size:22px;">${escHtml(p.title)}</h1>
            <div id="livePostContent">${p.htmlContent}</div>
        </div>`;
    runEmbeddedScripts("livePostContent");
}

/* ==========================================================================
   14. LOCAL TIMED EXAM ENGINE
   ========================================================================== */
function saveActiveExamByIP(session) {
    sessionStorage.setItem("ssc247_active_exam", JSON.stringify(session));
}
function getActiveExamByIP() {
    try { return JSON.parse(sessionStorage.getItem("ssc247_active_exam") || "null"); }
    catch (e) { return null; }
}
function clearActiveExamByIP() {
    sessionStorage.removeItem("ssc247_active_exam");
}

function openExamPortal(p, activeSection) {
    clearPdfFloatNav();
    clearActiveExamByIP();
    setFullscreenMode(false);

    document.getElementById("mainViewport").innerHTML = `
        <div class="viewer-box animate-in" style="max-width:500px;margin:0 auto;">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:14px;">
                <button class="back-btn" onclick="goHomeSafely()">← Back to Home</button>
                <button class="wa-share-btn" onclick="shareToWhatsApp('${escJs(activeSection)}', '${escJs(p.title)}', event)">📲 Share</button>
            </div>
            <span class="badge">${escHtml(activeSection)}</span>
            <h2 style="margin:8px 0 6px;">${escHtml(p.title)}</h2>
            <p style="font-size:13px;color:var(--muted);margin-bottom:16px;">Duration: <b>${p.durationMins || 15} Minutes</b></p>
            <input type="text" id="candName" class="input-ctrl" placeholder="Enter Your Full Name">
            <div style="display:flex;gap:16px;margin-bottom:16px;font-size:14px;font-weight:600;">
                <label style="cursor:pointer;"><input type="radio" name="candGender" value="Male" checked> Male</label>
                <label style="cursor:pointer;"><input type="radio" name="candGender" value="Female"> Female</label>
            </div>
            <button class="btn-primary" onclick="startFreshExam('${escJs(p.uid)}')">🚀 Start Exam</button>
        </div>`;
}

function startFreshExam(uid) {
    const p = appState.posts.find(x => x.uid === uid);
    const name = document.getElementById("candName").value.trim();
    const gender = document.querySelector('input[name="candGender"]:checked').value;
    if (!name) return showToast("Please enter your Name to start.", true);

    const examSession = {
        uid: p.uid,
        name,
        gender,
        endTime: Date.now() + (p.durationMins || 15) * 60 * 1000,
        answers: {}
    };
    saveActiveExamByIP(examSession);
    renderLiveExamScreen(p, examSession);
}

function parseExamQuestions(rawText) {
    const blocks = (rawText || "").trim().split(/\n\s*\n/);
    return blocks.map(blk => {
        const lines = blk.split("\n").map(l => l.trim()).filter(Boolean);
        return { q: lines[0] || "", opts: lines.slice(1) };
    }).filter(x => x.q);
}

function renderLiveExamScreen(p, session) {
    if (examTimerInterval) clearInterval(examTimerInterval);
    setFullscreenMode(true);

    let questionsHtml = "";
    if (p.type === "exam") {
        const parsed = parseExamQuestions(p.htmlContent);
        questionsHtml = parsed.map((item, i) => `
            <div class="exam-q-box">
                <div style="font-weight:700;margin-bottom:6px;font-size:14px;">Q${i + 1}. ${escHtml(item.q)}</div>
                ${item.opts.map((o, oi) => `
                    <label class="exam-opt">
                        <input type="radio" name="eq_${i}" ${session.answers[i] === oi ? "checked" : ""} onchange="recordExamAns(${i}, ${oi})">
                        <span>${escHtml(o)}</span>
                    </label>`).join("")}
            </div>`).join("");
    } else {
        questionsHtml = p.htmlContent;
    }

    document.getElementById("mainViewport").innerHTML = `
        <div class="tb-exam-shell">
            <div class="exam-header-bar">
                <div style="min-width:0;">
                    <div style="font-weight:700;font-size:13.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escHtml(p.title)}</div>
                    <div style="font-size:11px;opacity:0.85;">${escHtml(session.name)} (${escHtml(session.gender)})</div>
                </div>
                <div class="timer-badge" id="examTimerDisplay">--:--</div>
            </div>
            <div class="tb-exam-body" id="liveExamQuestions">${questionsHtml}</div>
            <div class="tb-exam-footer">
                <button class="back-btn" onclick="if(confirm('Exit exam and return Home?')) { clearActiveExamByIP(); goHomeSafely(); }">← Home</button>
                <button class="btn-green" onclick="if(confirm('Submit Exam now?')) submitActiveExam(false)">✅ Submit Exam</button>
            </div>
        </div>`;
    runEmbeddedScripts("liveExamQuestions");

    const updateTick = () => {
        const rem = Math.max(0, Math.floor((session.endTime - Date.now()) / 1000));
        const mins = String(Math.floor(rem / 60)).padStart(2, "0");
        const secs = String(rem % 60).padStart(2, "0");
        const el = document.getElementById("examTimerDisplay");
        if (el) el.textContent = `⏱ ${mins}:${secs}`;
        if (rem <= 0) {
            clearInterval(examTimerInterval);
            submitActiveExam(true);
        }
    };
    updateTick();
    examTimerInterval = setInterval(updateTick, 1000);
}

function recordExamAns(qIdx, optIdx) {
    const active = getActiveExamByIP();
    if (!active) return;
    active.answers[qIdx] = optIdx;
    saveActiveExamByIP(active);
}

function submitActiveExam(isAuto) {
    if (examTimerInterval) clearInterval(examTimerInterval);
    const active = getActiveExamByIP();
    if (!active) return goHomeSafely();

    const p = appState.posts.find(x => x.uid === active.uid);
    const answeredCount = Object.keys(active.answers || {}).length;
    lastSubmittedExamData = { post: p, session: active };
    clearActiveExamByIP();
    setFullscreenMode(false);

    document.getElementById("mainViewport").innerHTML = `
        <div class="viewer-box animate-in" style="max-width:540px;margin:0 auto;text-align:center;">
            <h2 style="color:#16a34a;margin-bottom:10px;">${isAuto ? "⏱ Time Up! Auto-Submitted" : "✅ Exam Submitted Successfully"}</h2>
            <p style="margin-bottom:6px;">Candidate: <b>${escHtml(active.name)} (${escHtml(active.gender)})</b></p>
            <p style="margin-bottom:20px;color:var(--muted);">Questions Attempted: <b>${answeredCount}</b></p>
            <div style="display:flex;flex-direction:column;gap:10px;margin-bottom:16px;">
                <button class="btn-primary" onclick="downloadSubmittedExam(false)">⬇ Download Question Paper (PDF)</button>
                <button class="btn-green" style="padding:11px;" onclick="downloadSubmittedExam(true)">✅ Download Answer Key (Green Tick PDF)</button>
            </div>
            <button class="back-btn" style="width:100%;" onclick="goHomeSafely()">← Back to Home</button>
        </div>`;
}

function downloadSubmittedExam(withGreenTick) {
    if (!lastSubmittedExamData || !lastSubmittedExamData.post) return;
    const { post, session } = lastSubmittedExamData;
    const parsed = parseExamQuestions(post.htmlContent);

    const qHtml = parsed.map((item, i) => `
        <div class="print-q">
            <div style="font-weight:700;margin-bottom:4px;">Q${i + 1}. ${escHtml(item.q)}</div>
            ${item.opts.map((o, oi) => {
                const isSelected = session.answers && session.answers[i] === oi;
                const mark = (withGreenTick && isSelected) ? " ✅" : "";
                const cls = (withGreenTick && isSelected) ? "print-opt green-tick" : "print-opt";
                return `<div class="${cls}">${String.fromCharCode(65 + oi)}) ${escHtml(o)}${mark}</div>`;
            }).join("")}
        </div>`).join("");

    triggerParentCleanPrint(
        `${post.title} (${withGreenTick ? "Answer Key" : "Question Paper"})`,
        `<div style="font-size:12px;margin-bottom:8px;">Candidate: ${escHtml(session.name)} (${escHtml(session.gender)})</div>` + qHtml
    );
}

/* ==========================================================================
   15. NESTED FOLDERS + SUB-FOLDERS + AUTO-ASSIGNED POSTS VIEWER
   ========================================================================== */
function getPrivateFolderTrail(pf) {
    const trail = [];
    let curr = pf;
    const visited = new Set();
    while (curr && !visited.has(curr.uid)) {
        visited.add(curr.uid);
        trail.unshift(curr);
        curr = curr.parentUid ? (appState.privateFolders || []).find(x => x.uid === curr.parentUid) : null;
    }
    return trail;
}

function promptPrivateFolder(uid, pushHist = true) {
    const pf = (appState.privateFolders || []).find(x => x.uid === uid);
    if (!pf || pf.enabled === false) return redirectHome();
    if (!pf.accessSig) {
        renderPrivateFolderContent(pf, pushHist);
        return;
    }
    document.getElementById("modalMount").innerHTML = `
        <div class="modal-overlay">
            <div class="modal-card animate-in">
                <h3 style="margin-bottom:6px;">🔒 ${escHtml(pf.publicTitle)}</h3>
                <p style="font-size:12.5px;color:var(--muted);margin-bottom:14px;">Enter password to unlock this folder.</p>
                <input type="password" id="pfUnlockPass" class="input-ctrl" placeholder="Enter Folder Password" onkeydown="if(event.key==='Enter') unlockPrivateFolder('${escJs(uid)}')">
                <button class="btn-primary" onclick="unlockPrivateFolder('${escJs(uid)}')">🔓 Unlock Folder</button>
                <button class="btn-primary" style="background:#64748b;margin-top:8px;" onclick="document.getElementById('modalMount').innerHTML=''">Cancel</button>
            </div>
        </div>`;
    setTimeout(() => { const inp = document.getElementById("pfUnlockPass"); if (inp) inp.focus(); }, 50);
}

function unlockPrivateFolder(uid) {
    const pf = (appState.privateFolders || []).find(x => x.uid === uid);
    const entered = document.getElementById("pfUnlockPass").value.trim();
    if (!pf || computeCipherSignature(entered) !== pf.accessSig) {
        return showToast("Wrong Password! Try again.", true);
    }
    document.getElementById("modalMount").innerHTML = "";
    renderPrivateFolderContent(pf, true);
}

function renderPrivateFolderContent(pf, pushHist = true) {
    if (!pf || pf.enabled === false) return redirectHome();
    clearPdfFloatNav();

    const trail = getPrivateFolderTrail(pf);
    const rootPf = trail[0] || pf;
    const activeSec = (rootPf.linkedSlides && rootPf.linkedSlides.length) ? rootPf.linkedSlides[0] : currentSlide;

    updateCleanRouteAndTitle(activeSec, pf.publicTitle, pushHist);

    // 1. Sub-Folders inside this Folder
    const childFolders = sortPinnedTrendingSerial(
        (appState.privateFolders || []).filter(c => c.parentUid === pf.uid && c.enabled !== false)
    );

    // 2. Auto-Assigned Posts inside this Folder (GitHub + Local)
    const allPosts = getAllUnifiedPosts();
    const assignedKeys = new Set(pf.assignedPosts || []);
    const folderPosts = allPosts.filter(p => p.visibility !== "private" && assignedKeys.has(p.postKey));

    const parentFolder = pf.parentUid ? (appState.privateFolders || []).find(x => x.uid === pf.parentUid) : null;
    const backAction = parentFolder ? `renderPrivateFolderContent(appState.privateFolders.find(x=>x.uid==='${escJs(parentFolder.uid)}'))` : `goHomeSafely()`;
    const backText = parentFolder ? `← Back to ${escHtml(parentFolder.publicTitle)}` : `← Back to Home`;

    const subFoldersHtml = childFolders.length ? `
        <div style="margin-bottom:22px;">
            <div style="font-size:13px;font-weight:800;color:var(--muted);margin-bottom:10px;">📁 Sub-Folders (${childFolders.length})</div>
            <div class="posts-grid">
                ${childFolders.map(cf => renderFolderCardHtml(cf, pf.publicTitle)).join("")}
            </div>
        </div>` : "";

    const assignedPostsHtml = folderPosts.length ? `
        <div style="margin-bottom:22px;">
            <div style="font-size:13px;font-weight:800;color:var(--muted);margin-bottom:10px;">📚 Files & Posts Inside "${escHtml(pf.publicTitle)}" (${folderPosts.length})</div>
            <div class="posts-grid">
                ${folderPosts.map(p => renderPostCardHtml(p, pf.publicTitle)).join("")}
            </div>
        </div>` : "";

    const emptyNotice = (!childFolders.length && !folderPosts.length && !(pf.htmlContent || "").trim())
        ? `<div style="text-align:center;padding:30px;color:var(--muted);">No files added inside this folder yet.</div>`
        : "";

    document.getElementById("mainViewport").innerHTML = `
        <div class="viewer-box animate-in">
            <div class="no-print" style="display:flex;flex-wrap:wrap;gap:10px;justify-content:space-between;align-items:center;margin-bottom:16px;">
                <button class="back-btn" onclick="${backAction}">${backText}</button>
                <div style="display:flex;gap:8px;flex-wrap:wrap;">
                    <button class="wa-share-btn" onclick="shareToWhatsApp('${escJs(activeSec)}', '${escJs(pf.publicTitle)}', event)">📲 Share on WhatsApp</button>
                    ${(pf.htmlContent || "").trim() ? `<button class="btn-green" onclick="triggerParentCleanPrint('${escJs(pf.publicTitle)}', document.getElementById('livePfContent').innerHTML)">⬇ Download PDF</button>` : ""}
                </div>
            </div>
            <div class="card-badges-row no-print">
                <span class="badge folder-badge">📂 ${escHtml(trail.map(t => t.publicTitle).join(" › "))}</span>
                ${pf.trending ? `<span class="trending-badge">🔥 TRENDING</span>` : ""}
            </div>
            <h2 style="margin:4px 0 18px;font-size:22px;">${escHtml(pf.publicTitle)}</h2>
            ${subFoldersHtml}
            ${assignedPostsHtml}
            <div id="livePfContent">${pf.htmlContent || ""}</div>
            ${emptyNotice}
        </div>`;

    if ((pf.htmlContent || "").trim()) {
        mountPdfNav(null);
        runEmbeddedScripts("livePfContent");
    }
}

/* ==========================================================================
   16. FOOTER & EMBEDDED SCRIPTS
   ========================================================================== */
function renderFooter() {
    const container = document.getElementById("footerLinksContainer");
    if (!container) return;
    container.innerHTML = appState.footerPages.map(fp => `
        <button type="button" class="footer-link" onclick="openFooterPage('${escJs(fp.id)}')">${escHtml(fp.title)}</button>
    `).join("");
}

function openFooterPage(id) {
    setFullscreenMode(false);
    clearPdfFloatNav();
    const fp = appState.footerPages.find(x => x.id === id);
    if (!fp) return;
    updateCleanRouteAndTitle("Info", fp.title, true);
    document.getElementById("mainViewport").innerHTML = `
        <div class="viewer-box animate-in">
            <button class="back-btn" style="margin-bottom:16px;" onclick="goHomeSafely()">← Back to Home</button>
            <div id="liveFooterMount">${fp.html}</div>
        </div>`;
    runEmbeddedScripts("liveFooterMount");
}

function runEmbeddedScripts(containerId) {
    const c = document.getElementById(containerId);
    if (!c) return;
    c.querySelectorAll("script").forEach(old => {
        const s = document.createElement("script");
        s.textContent = old.textContent;
        document.body.appendChild(s);
        old.remove();
    });
}

/* ==========================================================================
   17. ADMIN LOGIN, FORGOT/RESET PASSWORD & MASTER DASHBOARD
   ========================================================================== */
function recordAdminDeviceLogin(isConfirmedNow = false) {
    if (!Array.isArray(appState.adminLoginLogs)) appState.adminLoginLogs = [];
    const idx = appState.adminLoginLogs.findIndex(x => x.deviceId === currentClient.deviceId);
    const nowStr = new Date().toLocaleString();
    if (idx !== -1) {
        appState.adminLoginLogs[idx].ip = currentClient.ip;
        appState.adminLoginLogs[idx].lastLogin = nowStr;
        appState.adminLoginLogs[idx].loginCount = (appState.adminLoginLogs[idx].loginCount || 1) + (isConfirmedNow ? 0 : 1);
        if (isConfirmedNow) appState.adminLoginLogs[idx].lifetime = true;
    } else {
        appState.adminLoginLogs.unshift({
            deviceId: currentClient.deviceId,
            ip: currentClient.ip,
            loginCount: 1,
            lastLogin: nowStr,
            lifetime: isConfirmedNow
        });
    }
}

function initAdminAccess() {
    if (isAdminAuthenticated()) {
        pushInternalHistory("admin");
        renderAdminDashboard("folders");
        return;
    }
    openAdminLoginModal(false);
}

function openAdminLoginModal(showResetMode = false) {
    if (showResetMode) {
        document.getElementById("modalMount").innerHTML = `
            <div class="modal-overlay">
                <div class="modal-card animate-in">
                    <h3 style="margin-bottom:6px;">🔄 Reset Admin Password</h3>
                    <p style="font-size:12.5px;color:var(--muted);margin-bottom:14px;">Enter your 4-Digit Secret Code to reset the Admin Password back to default.</p>
                    <input type="password" id="modalResetPin" class="input-ctrl" placeholder="Enter 4-Digit Secret Code" onkeydown="if(event.key==='Enter') executeModalPasswordReset()">
                    <button class="btn-danger" style="width:100%;padding:11px;" onclick="executeModalPasswordReset()">🔄 Confirm Password Reset</button>
                    <button class="btn-primary" style="background:#64748b;margin-top:8px;" onclick="openAdminLoginModal(false)">← Back to Login</button>
                </div>
            </div>`;
        setTimeout(() => { const inp = document.getElementById("modalResetPin"); if (inp) inp.focus(); }, 50);
        return;
    }

    document.getElementById("modalMount").innerHTML = `
        <div class="modal-overlay">
            <div class="modal-card animate-in">
                <h3 style="margin-bottom:6px;">🔐 Admin Panel Login</h3>
                <p style="font-size:12px;color:var(--muted);margin-bottom:14px;">3 Wrong Attempts = Auto IP Block</p>
                <input type="password" id="adminPassInput" class="input-ctrl" placeholder="Enter Master Password" onkeydown="if(event.key==='Enter') verifyAdminLogin()">
                <button class="btn-primary" onclick="verifyAdminLogin()">Confirm Login</button>
                <div style="display:flex;justify-content:space-between;align-items:center;margin-top:12px;">
                    <button type="button" style="background:none;border:none;color:var(--primary);font-size:12.5px;font-weight:700;cursor:pointer;" onclick="openAdminLoginModal(true)">🔄 Reset Password?</button>
                    <button type="button" style="background:none;border:none;color:var(--muted);font-size:12.5px;font-weight:700;cursor:pointer;" onclick="document.getElementById('modalMount').innerHTML=''">Cancel</button>
                </div>
            </div>
        </div>`;
    setTimeout(() => { const inp = document.getElementById("adminPassInput"); if (inp) inp.focus(); }, 50);
}

function executeModalPasswordReset() {
    const pin = (document.getElementById("modalResetPin").value || "").trim();
    if (computeCipherSignature(pin) !== SECRET_PIN_SIG) {
        return showToast("Wrong 4-Digit Secret Code!", true);
    }
    appState.customSig = DEFAULT_MASTER_SIG;
    appState.failedAttempts[currentClient.ip] = 0;
    saveState(true);
    showToast("✅ Password Reset to Default! You can login now.");
    openAdminLoginModal(false);
}

function verifyAdminLogin() {
    const val = (document.getElementById("adminPassInput").value || "").trim();
    if (computeCipherSignature(val) === appState.customSig) {
        sessionStorage.setItem("ssc247_temp_admin_session", "1");
        appState.failedAttempts[currentClient.ip] = 0;
        recordAdminDeviceLogin(false);
        saveState(true);
        document.getElementById("modalMount").innerHTML = "";
        pushInternalHistory("admin");
        renderAdminDashboard("folders");
    } else {
        appState.failedAttempts[currentClient.ip] = (appState.failedAttempts[currentClient.ip] || 0) + 1;
        const tries = appState.failedAttempts[currentClient.ip];
        if (tries >= 3) {
            if (!appState.blockedIPs.includes(currentClient.ip)) appState.blockedIPs.push(currentClient.ip);
            saveState(false);
            alert("3 Wrong Attempts! IP Blocked.");
            location.reload();
        } else {
            saveState(false);
            showToast(`Wrong Password! Attempt ${tries} of 3.`, true);
        }
    }
}

function confirmLifetimeDevice() {
    if (!appState.trustedDevices.some(d => d.deviceId === currentClient.deviceId)) {
        appState.trustedDevices.push({ deviceId: currentClient.deviceId, ip: currentClient.ip, date: new Date().toLocaleString() });
        appState.blockedIPs = appState.blockedIPs.filter(ip => ip !== currentClient.ip);
    }
    recordAdminDeviceLogin(true);
    saveState(true);
    showToast("✅ Lifetime Access Confirmed for this Device!");
    renderAdminDashboard("folders");
}

function refreshTempDevices() {
    appState.adminLoginLogs = (appState.adminLoginLogs || []).filter(d => d.lifetime);
    saveState(true);
    renderAdminDashboard("security");
}

function resetAllLifetimeDevices() {
    if (!confirm("Remove Lifetime Access from ALL devices?")) return;
    appState.trustedDevices = [];
    appState.adminLoginLogs = [];
    sessionStorage.removeItem("ssc247_temp_admin_session");
    saveState(true);
    showToast("🔄 All devices logged out.");
    goHomeSafely();
}

function logoutAdminSession() {
    sessionStorage.removeItem("ssc247_temp_admin_session");
    goHomeSafely();
}

/* ==========================================================================
   18. ADMIN DASHBOARD TABS (FOLDERS AUTO-TICK, GITHUB POSTS, TRENDING, SECURITY)
   ========================================================================== */
function getFolderOptionLabel(pf) {
    const trail = getPrivateFolderTrail(pf);
    return (trail.length > 1 ? "↳ " : "📁 ") + trail.map(t => t.publicTitle).join(" › ");
}

function renderFolderAutoAssignBody() {
    const allFolders = appState.privateFolders || [];
    if (allFolders.length === 0) {
        return `<div style="padding:16px;text-align:center;color:var(--muted);font-size:13px;">Create a Folder below first (e.g., <b>SSC</b>), then select it here to auto-tick posts into it.</div>`;
    }

    if (!selectedAdminFolderUid || !allFolders.some(f => f.uid === selectedAdminFolderUid)) {
        selectedAdminFolderUid = allFolders[0].uid;
    }

    const activeFolder = allFolders.find(f => f.uid === selectedAdminFolderUid);
    const assignedSet = new Set(activeFolder.assignedPosts || []);
    const allPosts = getAllUnifiedPosts();
    const filteredPosts = adminFolderSearchQuery
        ? allPosts.filter(p => p.title.toLowerCase().includes(adminFolderSearchQuery))
        : allPosts;

    return `
        <div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin-bottom:12px;">
            <select id="autoAssignFolderSelect" class="input-ctrl" style="flex:1;min-width:220px;margin:0;font-weight:700;" onchange="onSelectAdminFolder(this.value)">
                ${allFolders.map(f => `
                    <option value="${escHtml(f.uid)}" ${f.uid === selectedAdminFolderUid ? "selected" : ""}>
                        ${escHtml(getFolderOptionLabel(f))} (${(f.assignedPosts || []).length} Posts)
                    </option>
                `).join("")}
            </select>
            <input type="text" class="input-ctrl" style="flex:1;min-width:180px;margin:0;" placeholder="Filter posts..." value="${escHtml(adminFolderSearchQuery)}" oninput="onFilterAutoAssignPosts(this.value)">
        </div>
        <div style="font-size:12px;color:var(--muted);margin-bottom:8px;">
            Showing <b>${filteredPosts.length}</b> posts • Selected in <b>${escHtml(activeFolder.publicTitle)}</b>: <b style="color:#16a34a;">${assignedSet.size}</b> (Just tick / untick — Auto-Saves Live!)
        </div>
        <div class="auto-assign-list">
            ${filteredPosts.length ? filteredPosts.map(p => {
                const isChecked = assignedSet.has(p.postKey);
                return `
                <label class="auto-assign-item ${isChecked ? "is-checked" : ""}">
                    <div class="auto-assign-left">
                        <input type="checkbox" ${isChecked ? "checked" : ""} onchange="togglePostInFolder('${escJs(activeFolder.uid)}', '${escJs(p.postKey)}', this.checked, this)">
                        <div style="min-width:0;">
                            <div style="font-weight:700;font-size:13px;word-break:break-word;">${escHtml(p.title)}</div>
                            <div style="font-size:11px;color:var(--muted);">${p.type === "github" ? "GitHub /Post" : "Local Post"} • ${escHtml(getPostSections(p).join(", "))}</div>
                        </div>
                    </div>
                    <span class="${isChecked ? "badge-safe" : "badge"}">${isChecked ? "✔ Inside Folder" : "Add"}</span>
                </label>`;
            }).join("") : `<div style="padding:18px;text-align:center;color:var(--muted);">No posts match your search.</div>`}
        </div>`;
}

function onSelectAdminFolder(uid) {
    selectedAdminFolderUid = uid;
    const mount = document.getElementById("autoAssignMount");
    if (mount) mount.innerHTML = renderFolderAutoAssignBody();
}

function onFilterAutoAssignPosts(val) {
    adminFolderSearchQuery = (val || "").trim().toLowerCase();
    const mount = document.getElementById("autoAssignMount");
    if (mount) mount.innerHTML = renderFolderAutoAssignBody();
}

function togglePostInFolder(folderUid, postKey, isChecked, checkboxEl) {
    const pf = (appState.privateFolders || []).find(f => f.uid === folderUid);
    if (!pf) return;
    if (!Array.isArray(pf.assignedPosts)) pf.assignedPosts = [];

    if (isChecked) {
        if (!pf.assignedPosts.includes(postKey)) pf.assignedPosts.push(postKey);
    } else {
        pf.assignedPosts = pf.assignedPosts.filter(k => k !== postKey);
    }

    saveState(true); // Instant local save + debounced GitHub global sync!
    showToast(isChecked
        ? `✅ Added & Auto-Saved to "${pf.publicTitle}"`
        : `🗑️ Removed & Auto-Saved from "${pf.publicTitle}"`
    );

    const mount = document.getElementById("autoAssignMount");
    if (mount) mount.innerHTML = renderFolderAutoAssignBody();
    const countCell = document.getElementById(`folderCount_${folderUid}`);
    if (countCell) countCell.textContent = `${pf.assignedPosts.length} Posts`;
}

function renderAdminDashboard(tab) {
    setFullscreenMode(false);
    clearPdfFloatNav();
    if (!isAdminAuthenticated()) return redirectHome();

    const isConfirmed = appState.trustedDevices.some(d => d.deviceId === currentClient.deviceId);
    const allSlideNames = appState.slides.map(s => s.name);
    let content = "";

    if (tab === "folders") {
        const sortedPfs = sortPinnedTrendingSerial(appState.privateFolders || []);
        content = `
            <!-- 1. Instant Auto-Tick Folder Post Assigner -->
            <div class="admin-card-box">
                <h4 style="margin-bottom:6px;">⚡ Folder Post Auto-Assigner (Select Folder → Tick Posts → Auto-Save Live)</h4>
                <p style="font-size:12.5px;color:var(--muted);margin-bottom:12px;">
                    Choose any Folder or Sub-Folder below. All GitHub & Local posts load automatically — ticking any checkbox saves & syncs live immediately.
                </p>
                <div id="autoAssignMount">${renderFolderAutoAssignBody()}</div>
            </div>

            <!-- 2. Create / Edit Folder or Sub-Folder -->
            <div class="admin-card-box">
                <h4 style="margin-bottom:10px;">📁 Create / Edit Folder or Sub-Folder (e.g., SSC → Sub-Posts / Mock Tests)</h4>
                <input type="hidden" id="editPfUid" value="">
                <label style="font-size:12px;font-weight:700;display:block;margin-bottom:4px;">Folder Hierarchy:</label>
                <select id="pfParentSelect" class="input-ctrl" onchange="togglePfSlidePicker()">
                    <option value="">🌐 Top-Level Folder (Shows on Slide Bar)</option>
                    ${(appState.privateFolders || []).map(rf => `<option value="${escHtml(rf.uid)}">📁 Inside: ${escHtml(getFolderOptionLabel(rf))}</option>`).join("")}
                </select>
                <input type="text" id="pfTitleInput" class="input-ctrl" placeholder="Folder / Sub-Folder Title (e.g., SSC, SSC CGL Mock Tests)">
                <input type="password" id="pfPassInput" class="input-ctrl" placeholder="Optional Password (Leave blank for Public Open Folder)">
                <div id="pfSlidePickerWrap">
                    <div style="font-size:12px;font-weight:700;margin-bottom:6px;">Show this Folder on Slide Sections:</div>
                    <div class="chk-group">
                        ${allSlideNames.map(n => `
                            <label class="chk-pill">
                                <input type="checkbox" class="pf-sec-chk" value="${escHtml(n)}" ${n === "Home" ? "checked" : ""}> ${escHtml(n)}
                            </label>
                        `).join("")}
                    </div>
                </div>
                <textarea id="pfHtmlInput" class="input-ctrl" rows="4" placeholder="Optional Sub-Post HTML / Notes inside this Folder..."></textarea>
                <button class="btn-primary" onclick="savePrivateFolder()">➕ Create / Save Folder Live</button>
            </div>

            <!-- 3. All Created Folders & Sub-Folders -->
            <h4 style="margin-bottom:8px;">All Folders & Sub-Folders</h4>
            <div style="overflow-x:auto;">
            <table>
                <tr>
                    <th>#</th>
                    <th>Folder / Sub-Folder</th>
                    <th>Files</th>
                    <th>ON / OFF</th>
                    <th>🔥 Trending</th>
                    <th>📌 Pin</th>
                    <th>Actions</th>
                </tr>
                ${sortedPfs.length ? sortedPfs.map((pf, idx) => {
                    const isOn = pf.enabled !== false;
                    const secForUrl = (pf.linkedSlides && pf.linkedSlides[0]) ? pf.linkedSlides[0] : "Home";
                    return `
                    <tr>
                        <td><b>${idx + 1}</b></td>
                        <td>
                            <b>${escHtml(getFolderOptionLabel(pf))}</b>
                            ${pf.accessSig ? `<span class="badge-danger" style="margin-left:4px;">🔒</span>` : ""}
                            <div style="margin-top:4px;display:flex;gap:5px;flex-wrap:wrap;">
                                <button class="wa-share-btn" style="padding:3px 7px;font-size:11px;" onclick="shareToWhatsApp('${escJs(secForUrl)}', '${escJs(pf.publicTitle)}', event)">📲 WA</button>
                                <button class="share-mini-btn" style="padding:3px 7px;font-size:11px;" onclick="copyCleanShareLink('${escJs(secForUrl)}', '${escJs(pf.publicTitle)}', event)">🔗 Link</button>
                            </div>
                        </td>
                        <td><span class="badge" id="folderCount_${escHtml(pf.uid)}">${(pf.assignedPosts || []).length} Posts</span></td>
                        <td>
                            <button class="switch-pill ${isOn ? "on" : "off"}" onclick="toggleSpecialFolderStatus('${escJs(pf.uid)}')">
                                ${isOn ? "🟢 ON" : "🔴 OFF"}
                            </button>
                        </td>
                        <td>
                            <button class="trending-toggle-btn ${pf.trending ? "trending-active" : ""}" onclick="togglePrivateFolderTrending('${escJs(pf.uid)}')">
                                ${pf.trending ? "🔥 TRENDING" : "🔥 Mark"}
                            </button>
                        </td>
                        <td>
                            <button class="pin-toggle-btn ${pf.pinned ? "pinned-active" : ""}" onclick="togglePrivateFolderPin('${escJs(pf.uid)}')">
                                ${pf.pinned ? "📌 Pinned" : "📌 Pin"}
                            </button>
                        </td>
                        <td style="white-space:nowrap;">
                            <button class="btn-edit" onclick="editPrivateFolder('${escJs(pf.uid)}')">Edit</button>
                            <button class="btn-del-sm" onclick="deletePrivateFolder('${escJs(pf.uid)}')">Del</button>
                        </td>
                    </tr>`;
                }).join("") : `<tr><td colspan="7" style="text-align:center;">No folders created yet.</td></tr>`}
            </table></div>`;

    } else if (tab === "ghPosts") {
        content = `
            <h4>📂 GitHub /Post Manager (Sections, Red Trending & Pin)</h4>
            <p style="font-size:12.5px;color:var(--muted);margin:6px 0 12px;">
                Tick posts, select target Slide Sections & Button Mode, and click <b>Save Selected</b>. Toggle <b>🔥 Trending</b> (Red) or <b>📌 Pin</b> anytime with instant auto-save.
            </p>
            <div class="admin-card-box">
                <div style="font-size:12px;font-weight:700;margin-bottom:6px;">Select Target Slide Sections:</div>
                <div class="chk-group" style="background:var(--card-bg);">
                    ${allSlideNames.map(n => `
                        <label class="chk-pill">
                            <input type="checkbox" class="gh-sec-chk" value="${escHtml(n)}" ${n === "Home" ? "checked" : ""}> ${escHtml(n)}
                        </label>
                    `).join("")}
                </div>
                <div style="display:flex;flex-wrap:wrap;gap:8px;">
                    <select id="bulkTypeSelect" class="input-ctrl" style="flex:1;margin:0;min-width:160px;">
                        <option value="post">Button: Open →</option>
                        <option value="pdf">Button: Open PDF →</option>
                        <option value="exam">Button: Start Exam →</option>
                    </select>
                    <button class="btn-green" onclick="applyBulkGitHubMapping()">💾 Save Selected Live</button>
                </div>
            </div>
            <div style="overflow-x:auto;">
            <table>
                <tr>
                    <th><input type="checkbox" onclick="document.querySelectorAll('.gh-chk').forEach(c=>c.checked=this.checked)"></th>
                    <th>#</th>
                    <th>Post Title & Quick Share</th>
                    <th>🔥 Trending</th>
                    <th>📌 Pin</th>
                    <th>Sections</th>
                    <th>Mode</th>
                </tr>
                ${githubLivePosts.length ? githubLivePosts.map((p, idx) => {
                    const secForUrl = getPostSections(p).find(s => s !== "Home") || "Home";
                    return `
                    <tr>
                        <td><input type="checkbox" class="gh-chk" value="${escHtml(p.path)}"></td>
                        <td><b>${idx + 1}</b></td>
                        <td>
                            <b>${escHtml(p.title)}</b>
                            <div style="margin-top:4px;display:flex;gap:5px;flex-wrap:wrap;">
                                <button class="btn-edit" style="padding:3px 7px;font-size:11px;" onclick="renameGitHubPost('${escJs(p.path)}')">✏ Title</button>
                                <button class="wa-share-btn" style="padding:3px 7px;font-size:11px;" onclick="shareToWhatsApp('${escJs(secForUrl)}', '${escJs(p.title)}', event)">📲 WA</button>
                                <button class="share-mini-btn" style="padding:3px 7px;font-size:11px;" onclick="copyCleanShareLink('${escJs(secForUrl)}', '${escJs(p.title)}', event)">🔗 Link</button>
                            </div>
                            <div style="font-size:11px;color:var(--muted);margin-top:3px;">🕒 ${formatDateTime(p.updatedAt)}</div>
                        </td>
                        <td>
                            <button class="trending-toggle-btn ${p.trending ? "trending-active" : ""}" onclick="toggleGitHubPostTrending('${escJs(p.path)}')">
                                ${p.trending ? "🔥 TRENDING" : "🔥 Mark"}
                            </button>
                        </td>
                        <td>
                            <button class="pin-toggle-btn ${p.pinned ? "pinned-active" : ""}" onclick="toggleGitHubPostPin('${escJs(p.path)}')">
                                ${p.pinned ? "📌 Pinned" : "📌 Pin"}
                            </button>
                        </td>
                        <td>${getPostSections(p).map(s => `<span class="badge-safe" style="margin-right:3px;display:inline-block;margin-bottom:3px;">${escHtml(s)}</span>`).join("")}</td>
                        <td>${p.postType === "exam" ? "📝 Exam" : (p.postType === "pdf" ? "📄 PDF" : "📌 Open")}</td>
                    </tr>`;
                }).join("") : `<tr><td colspan="7" style="text-align:center;">No files found in GitHub /Post yet.</td></tr>`}
            </table></div>`;

    } else if (tab === "posts") {
        const sortedPosts = sortPinnedTrendingSerial(appState.posts);
        content = `
            <div class="admin-card-box">
                <h4 style="margin-bottom:10px;">📝 Create / Edit Permanent Post</h4>
                <input type="hidden" id="editPostUid" value="">
                <input type="text" id="pTitle" class="input-ctrl" placeholder="Post Title (e.g., Latest Notification 2026)">
                <div style="font-size:12px;font-weight:700;margin-bottom:6px;">Show on Slide Sections:</div>
                <div class="chk-group" style="background:var(--card-bg);">
                    ${allSlideNames.map(n => `
                        <label class="chk-pill">
                            <input type="checkbox" class="lp-sec-chk" value="${escHtml(n)}" ${n === "Home" ? "checked" : ""}> ${escHtml(n)}
                        </label>
                    `).join("")}
                </div>
                <div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:12px;">
                    <select id="pType" class="input-ctrl" style="flex:1;margin:0;">
                        <option value="html">HTML / Guide / Article (Open →)</option>
                        <option value="pdf">PDF Mode (With Top/Mid/Bot Nav)</option>
                        <option value="exam">Smart Text → Timed Exam</option>
                    </select>
                    <select id="pVis" class="input-ctrl" style="flex:1;margin:0;">
                        <option value="public">Public (Live)</option>
                        <option value="private">Private (Hidden)</option>
                    </select>
                    <input type="number" id="pDuration" class="input-ctrl" style="margin:0;width:130px;" placeholder="Exam Mins" value="15">
                </div>
                <textarea id="pCode" class="input-ctrl" rows="6" placeholder="Paste HTML/CSS/JS code or Smart Exam questions..."></textarea>
                <button class="btn-primary" onclick="publishPost()">💾 Save & Publish Live</button>
            </div>
            <h4>All Permanent Local Posts</h4>
            <div style="overflow-x:auto;">
            <table>
                <tr><th>#</th><th>Title & Share</th><th>🔥 Trending</th><th>📌 Pin</th><th>Visibility</th><th>Actions</th></tr>
                ${sortedPosts.length ? sortedPosts.map((p, idx) => {
                    const isPub = (p.visibility || "public") === "public";
                    const secForUrl = getPostSections(p).find(s => s !== "Home") || "Home";
                    return `
                    <tr>
                        <td><b>${idx + 1}</b></td>
                        <td>
                            <b>${escHtml(p.title)}</b>
                            <div style="margin-top:4px;display:flex;gap:5px;flex-wrap:wrap;">
                                <button class="wa-share-btn" style="padding:3px 7px;font-size:11px;" onclick="shareToWhatsApp('${escJs(secForUrl)}', '${escJs(p.title)}', event)">📲 WA</button>
                                <button class="share-mini-btn" style="padding:3px 7px;font-size:11px;" onclick="copyCleanShareLink('${escJs(secForUrl)}', '${escJs(p.title)}', event)">🔗 Link</button>
                            </div>
                            <div style="font-size:11px;color:var(--muted);margin-top:3px;">🕒 ${formatDateTime(p.updatedAt)}</div>
                        </td>
                        <td>
                            <button class="trending-toggle-btn ${p.trending ? "trending-active" : ""}" onclick="toggleLocalPostTrending('${escJs(p.uid)}')">
                                ${p.trending ? "🔥 TRENDING" : "🔥 Mark"}
                            </button>
                        </td>
                        <td>
                            <button class="pin-toggle-btn ${p.pinned ? "pinned-active" : ""}" onclick="toggleLocalPostPin('${escJs(p.uid)}')">
                                ${p.pinned ? "📌 Pinned" : "📌 Pin"}
                            </button>
                        </td>
                        <td>
                            <button class="vis-toggle-btn ${isPub ? "pub" : "priv"}" onclick="togglePostVisibility('${escJs(p.uid)}')">
                                ${isPub ? "🌐 Public" : "🔒 Private"}
                            </button>
                        </td>
                        <td style="white-space:nowrap;">
                            <button class="btn-edit" onclick="editPost('${escJs(p.uid)}')">Edit</button>
                            <button class="btn-del-sm" onclick="deleteLocalPost('${escJs(p.uid)}')">Del</button>
                        </td>
                    </tr>`;
                }).join("") : `<tr><td colspan="6" style="text-align:center;">No local posts yet.</td></tr>`}
            </table></div>`;

    } else if (tab === "slides") {
        content = `
            <div class="admin-card-box">
                <h4 style="margin-bottom:10px;">📑 Manage Header Slide Bars (Clean URLs like /jobs, /results, /guides)</h4>
                <input type="text" id="sName" class="input-ctrl" placeholder="Slide Name (e.g., Jobs, Results, Guides, SSC)">
                <textarea id="sHtml" class="input-ctrl" rows="3" placeholder="Optional Custom HTML/CSS/JS Code for this Slide"></textarea>
                <button class="btn-primary" onclick="saveSlide()">➕ Add / Update Slide</button>
            </div>
            <div>
                ${appState.slides.map((s, idx) => `
                    <div class="drag-item" draggable="true" ondragstart="dragSlideStart(${idx})" ondragover="event.preventDefault()" ondrop="dropSlide(${idx})">
                        <span>☰ <b>${escHtml(s.name)}</b> <span style="font-size:11.5px;color:var(--muted);">(${escHtml(buildCleanShareUrl(s.name))})</span></span>
                        <div style="display:flex;gap:6px;">
                            <button class="wa-share-btn" style="padding:4px 9px;font-size:11px;" onclick="shareToWhatsApp('${escJs(s.name)}', '', event)">📲 Share</button>
                            ${idx > 0 ? `<button class="btn-del-sm" onclick="removeSlide(${idx})">Delete</button>` : `<span class="badge">Default</span>`}
                        </div>
                    </div>`).join("")}
            </div>`;

    } else if (tab === "footer") {
        content = `
            <div class="admin-card-box">
                <h4 style="margin-bottom:10px;">📄 Manage Permanent Footer Pages</h4>
                <input type="hidden" id="fId" value="">
                <input type="text" id="fTitle" class="input-ctrl" placeholder="Page Title">
                <textarea id="fHtml" class="input-ctrl" rows="5" placeholder="Paste HTML content..."></textarea>
                <button class="btn-primary" onclick="saveFooter()">💾 Save Footer Page</button>
            </div>
            <table>
                <tr><th>Title</th><th>Actions</th></tr>
                ${appState.footerPages.map(f => `<tr><td><b>${escHtml(f.title)}</b></td><td><button class="btn-edit" onclick="editFooter('${escJs(f.id)}')">Edit</button> <button class="btn-del-sm" onclick="deleteFooter('${escJs(f.id)}')">Delete</button></td></tr>`).join("")}
            </table>`;

    } else if (tab === "design") {
        content = `
            <div class="admin-card-box">
                <h4 style="margin-bottom:8px;">🎨 Select Premium Portal Theme Color</h4>
                <p style="font-size:12.5px;color:var(--muted);margin-bottom:12px;">Click any swatch to update the theme across all devices instantly.</p>
                <div>${TOP_12_THEMES.map((t, i) => `<span class="color-swatch" title="${escHtml(t.name)}" style="background:${t.p};" onclick="setTheme(${i})"></span>`).join("")}</div>
            </div>`;

    } else if (tab === "security") {
        const hasToken = Boolean(localStorage.getItem("ssc247_gh_pat"));
        content = `
            <div class="admin-card-box">
                <h4 style="margin-bottom:6px;">1. GitHub Global Auto-Sync (Submit Once → Live for ALL Users)</h4>
                <p style="font-size:12px;color:var(--muted);margin-bottom:10px;">
                    Status: ${hasToken ? `<span class="badge-safe">🟢 Connected & Auto-Syncing</span>` : `<span class="badge-danger">🔴 Token Not Set (Only Local Browser Sees Changes)</span>`}
                </p>
                <div style="display:flex;gap:8px;flex-wrap:wrap;">
                    <input type="password" id="ghTokenInput" class="input-ctrl" style="flex:1;min-width:220px;margin:0;" placeholder="Paste GitHub Personal Access Token (repo scope)">
                    <button class="btn-green" onclick="saveGitHubToken()">Connect Live Sync</button>
                </div>
            </div>

            <div class="admin-card-box">
                <h4 style="margin-bottom:8px;">2. Update Admin Master Password (Ciphertext Encrypted)</h4>
                <input type="password" id="secPin" class="input-ctrl" placeholder="Enter 4-Digit Secret Code">
                <input type="password" id="newPass" class="input-ctrl" placeholder="Enter New Master Password (Min 6 characters)">
                <input type="password" id="confirmNewPass" class="input-ctrl" placeholder="Confirm New Master Password">
                <button class="btn-primary" onclick="changeMasterPass()">🔒 Update Admin Password</button>
            </div>

            <div class="admin-card-box" style="border-color:rgba(220,38,38,0.35);">
                <h4 style="margin-bottom:6px;color:#dc2626;">3. Reset Admin Password to Default</h4>
                <p style="font-size:12px;color:var(--muted);margin-bottom:10px;">
                    Use your 4-Digit Secret Code to immediately reset the Admin Master Password back to default and sync globally.
                </p>
                <div style="display:flex;gap:8px;flex-wrap:wrap;">
                    <input type="password" id="resetPinInput" class="input-ctrl" style="flex:1;min-width:180px;margin:0;" placeholder="Enter 4-Digit Secret Code">
                    <button class="btn-danger" onclick="resetMasterPassToDefault()">🔄 Reset Password to Default</button>
                </div>
            </div>

            <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;margin-top:20px;">
                <h4>4. Admin Device Logins & Lifetime Access</h4>
                <div style="display:flex;gap:6px;">
                    <button class="btn-edit" onclick="refreshTempDevices()">🔄 Clean Temp</button>
                    <button class="btn-danger" onclick="resetAllLifetimeDevices()">🚫 Reset All Devices</button>
                </div>
            </div>
            <div style="overflow-x:auto;">
            <table>
                <tr><th>Device ID</th><th>Logins</th><th>Status</th></tr>
                ${(appState.adminLoginLogs && appState.adminLoginLogs.length) ? appState.adminLoginLogs.map(d => {
                    const isLife = appState.trustedDevices.some(t => t.deviceId === d.deviceId);
                    return `
                    <tr>
                        <td><b>${escHtml(d.deviceId)}</b><br><span style="font-size:10.5px;color:var(--muted);">${escHtml(d.lastLogin || "")}</span></td>
                        <td><b>${d.loginCount || 1}x</b></td>
                        <td>${isLife ? `<span class="badge-safe">✔ Lifetime Confirmed</span>` : `<span class="badge-danger">Temporary</span>`}</td>
                    </tr>`;
                }).join("") : `<tr><td colspan="3" style="text-align:center;">No device logs yet.</td></tr>`}
            </table></div>`;
    }

    document.getElementById("mainViewport").innerHTML = `
        <div class="admin-panel animate-in" id="adminPanelRoot">
            <div class="admin-header">
                <div>
                    <h3 style="color:var(--primary);font-size:20px;">🛡️ SSC247 Master Admin Panel</h3>
                    <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:4px;">
                        <span style="font-size:12px;color:var(--muted);">Device: ${escHtml(currentClient.deviceId)}</span>
                        <span class="sync-pill" id="adminSyncBadge">${escHtml(ghSyncStateLabel)}</span>
                    </div>
                </div>
                <div style="display:flex;flex-wrap:wrap;gap:8px;">
                    ${!isConfirmed ? `<button class="btn-green" onclick="confirmLifetimeDevice()">✅ Confirm Lifetime Device</button>` : `<span class="badge-safe" style="padding:7px 11px;">✔ Lifetime Confirmed</span>`}
                    <button class="read-btn" style="background:#0f172a;" onclick="goHomeSafely()">View Live Site</button>
                    <button class="btn-danger" onclick="logoutAdminSession()">Logout</button>
                </div>
            </div>

            <div class="admin-tabs-top">
                <button class="tab-btn ${tab === "folders" ? "active" : ""}" onclick="renderAdminDashboard('folders')">📁 Folders & Auto-Assign</button>
                <button class="tab-btn ${tab === "ghPosts" ? "active" : ""}" onclick="renderAdminDashboard('ghPosts')">📂 GitHub Posts</button>
                <button class="tab-btn ${tab === "posts" ? "active" : ""}" onclick="renderAdminDashboard('posts')">📝 Local Posts</button>
                <button class="tab-btn ${tab === "slides" ? "active" : ""}" onclick="renderAdminDashboard('slides')">📑 Header Slides</button>
                <button class="tab-btn ${tab === "footer" ? "active" : ""}" onclick="renderAdminDashboard('footer')">📄 Footer Pages</button>
                <button class="tab-btn ${tab === "design" ? "active" : ""}" onclick="renderAdminDashboard('design')">🎨 Theme</button>
                <button class="tab-btn ${tab === "security" ? "active" : ""}" onclick="renderAdminDashboard('security')">🔐 Password & Sync</button>
            </div>

            <div>${content}</div>
        </div>`;
}

/* ==========================================================================
   19. ADMIN CRUD HANDLERS (INSTANT AUTO-SAVE & GLOBAL SYNC)
   ========================================================================== */
function togglePfSlidePicker() {
    const parentVal = document.getElementById("pfParentSelect").value;
    const wrap = document.getElementById("pfSlidePickerWrap");
    if (wrap) wrap.style.display = parentVal ? "none" : "block";
}

function toggleSpecialFolderStatus(uid) {
    const pf = (appState.privateFolders || []).find(p => p.uid === uid);
    if (!pf) return;
    pf.enabled = pf.enabled === false ? true : false;
    saveState(true);
    showToast(`Folder "${pf.publicTitle}" turned ${pf.enabled ? "ON" : "OFF"}`);
    renderAdminDashboard("folders");
}

function togglePrivateFolderPin(uid) {
    const pf = (appState.privateFolders || []).find(p => p.uid === uid);
    if (!pf) return;
    pf.pinned = !pf.pinned;
    saveState(true);
    renderAdminDashboard("folders");
}

function togglePrivateFolderTrending(uid) {
    const pf = (appState.privateFolders || []).find(p => p.uid === uid);
    if (!pf) return;
    pf.trending = !pf.trending;
    saveState(true);
    showToast(pf.trending ? `🔥 "${pf.publicTitle}" marked TRENDING!` : `Removed Trending from "${pf.publicTitle}"`);
    renderAdminDashboard("folders");
}

function toggleGitHubPostPin(path) {
    if (!appState.ghPostMeta) appState.ghPostMeta = {};
    const existing = appState.ghPostMeta[path] || {};
    appState.ghPostMeta[path] = { ...existing, pinned: !existing.pinned };
    saveState(true);
    loadGitHubFolderPosts().then(() => renderAdminDashboard("ghPosts"));
}

function toggleGitHubPostTrending(path) {
    if (!appState.ghPostMeta) appState.ghPostMeta = {};
    const existing = appState.ghPostMeta[path] || {};
    const nextVal = !existing.trending;
    appState.ghPostMeta[path] = { ...existing, trending: nextVal };
    saveState(true);
    showToast(nextVal ? "🔥 Post marked TRENDING (Red)!" : "Removed Trending badge");
    loadGitHubFolderPosts().then(() => renderAdminDashboard("ghPosts"));
}

function toggleLocalPostPin(uid) {
    const p = appState.posts.find(x => x.uid === uid);
    if (!p) return;
    p.pinned = !p.pinned;
    saveState(true);
    renderAdminDashboard("posts");
}

function toggleLocalPostTrending(uid) {
    const p = appState.posts.find(x => x.uid === uid);
    if (!p) return;
    p.trending = !p.trending;
    saveState(true);
    showToast(p.trending ? `🔥 "${p.title}" marked TRENDING (Red)!` : "Removed Trending badge");
    renderAdminDashboard("posts");
}

function renameGitHubPost(path) {
    const post = githubLivePosts.find(p => p.path === path);
    if (!post) return;
    const newTitle = prompt("Enter new title for this post:", post.title);
    if (!newTitle || !newTitle.trim()) return;
    if (!appState.ghPostMeta) appState.ghPostMeta = {};
    appState.ghPostMeta[path] = {
        ...(appState.ghPostMeta[path] || {}),
        customTitle: newTitle.trim(),
        updatedAt: Date.now()
    };
    saveState(true);
    loadGitHubFolderPosts().then(() => {
        showToast("✅ Title Updated & Synced!");
        renderAdminDashboard("ghPosts");
    });
}

function applyBulkGitHubMapping() {
    const selected = Array.from(document.querySelectorAll(".gh-chk:checked")).map(c => c.value);
    if (selected.length === 0) return showToast("Tick at least one post.", true);
    const sections = Array.from(document.querySelectorAll(".gh-sec-chk:checked")).map(c => c.value);
    if (sections.length === 0) return showToast("Select at least one Slide Section.", true);
    const postType = document.getElementById("bulkTypeSelect").value;
    const primaryFolder = sections.find(s => s !== "Home") || sections[0];

    if (!appState.ghPostMeta) appState.ghPostMeta = {};
    selected.forEach(path => {
        const existing = appState.ghPostMeta[path] || {};
        appState.ghPostMeta[path] = {
            ...existing,
            folder: primaryFolder,
            sections,
            postType,
            updatedAt: existing.updatedAt || Date.now()
        };
    });
    saveState(true);
    loadGitHubFolderPosts().then(() => {
        showToast(`✅ Synced ${selected.length} post(s) to ${sections.join(", ")}`);
        renderAdminDashboard("ghPosts");
    });
}

function savePrivateFolder() {
    const uid = document.getElementById("editPfUid").value;
    const parentUid = document.getElementById("pfParentSelect").value || "";
    const publicTitle = document.getElementById("pfTitleInput").value.trim();
    const rawPass = document.getElementById("pfPassInput").value.trim();
    const linkedSlides = parentUid
        ? []
        : Array.from(document.querySelectorAll(".pf-sec-chk:checked")).map(c => c.value);
    const htmlContent = document.getElementById("pfHtmlInput").value;
    const nowTs = Date.now();

    if (!publicTitle) return showToast("Enter Folder / Sub-Folder Title.", true);
    if (!parentUid && linkedSlides.length === 0) return showToast("Tick at least one Slide Section.", true);
    if (!appState.privateFolders) appState.privateFolders = [];

    if (uid) {
        if (parentUid === uid) return showToast("Folder cannot be placed inside itself.", true);
        const idx = appState.privateFolders.findIndex(x => x.uid === uid);
        if (idx !== -1) {
            appState.privateFolders[idx].parentUid = parentUid;
            appState.privateFolders[idx].publicTitle = publicTitle;
            appState.privateFolders[idx].linkedSlides = linkedSlides;
            appState.privateFolders[idx].htmlContent = htmlContent;
            appState.privateFolders[idx].updatedAt = nowTs;
            if (rawPass) appState.privateFolders[idx].accessSig = computeCipherSignature(rawPass);
        }
        selectedAdminFolderUid = uid;
    } else {
        const newUid = "PF-" + nowTs;
        appState.privateFolders.push({
            uid: newUid,
            parentUid,
            publicTitle,
            linkedSlides,
            accessSig: rawPass ? computeCipherSignature(rawPass) : "",
            enabled: true,
            pinned: false,
            trending: false,
            assignedPosts: [],
            htmlContent,
            updatedAt: nowTs
        });
        selectedAdminFolderUid = newUid;
    }

    saveState(true);
    showToast(`✅ Folder "${publicTitle}" Saved & Synced Live!`);
    renderAdminDashboard("folders");
}

function editPrivateFolder(uid) {
    const pf = (appState.privateFolders || []).find(x => x.uid === uid);
    if (!pf) return;
    document.getElementById("editPfUid").value = pf.uid;
    document.getElementById("pfParentSelect").value = pf.parentUid || "";
    togglePfSlidePicker();
    document.getElementById("pfTitleInput").value = pf.publicTitle;
    document.getElementById("pfPassInput").value = "";
    document.getElementById("pfPassInput").placeholder = "Leave blank to keep current password, or type new";
    document.getElementById("pfHtmlInput").value = pf.htmlContent || "";
    const linked = pf.linkedSlides || ["Home"];
    document.querySelectorAll(".pf-sec-chk").forEach(chk => {
        chk.checked = linked.includes(chk.value);
    });
    document.getElementById("pfTitleInput").scrollIntoView({ behavior: "smooth", block: "center" });
}

function deletePrivateFolder(uid) {
    if (!confirm("Delete this Folder and any Sub-Folders inside it?")) return;
    appState.privateFolders = (appState.privateFolders || []).filter(x => x.uid !== uid && x.parentUid !== uid);
    if (selectedAdminFolderUid === uid) selectedAdminFolderUid = "";
    saveState(true);
    showToast("🗑️ Folder Deleted & Synced.");
    renderAdminDashboard("folders");
}

function publishPost() {
    const uid = document.getElementById("editPostUid").value;
    const title = document.getElementById("pTitle").value.trim();
    const sections = Array.from(document.querySelectorAll(".lp-sec-chk:checked")).map(c => c.value);
    const type = document.getElementById("pType").value;
    const visibility = document.getElementById("pVis").value;
    const durationMins = parseInt(document.getElementById("pDuration").value, 10) || 15;
    const htmlContent = document.getElementById("pCode").value;
    const nowTs = Date.now();

    if (!title) return showToast("Enter Post Title.", true);
    if (sections.length === 0) return showToast("Select at least one Slide Section.", true);
    const folder = sections.find(s => s !== "Home") || sections[0];
    const postType = type === "pdf" ? "pdf" : (type === "exam" ? "exam" : "post");

    if (uid) {
        const i = appState.posts.findIndex(p => p.uid === uid);
        if (i !== -1) appState.posts[i] = { ...appState.posts[i], title, folder, sections, type, postType, visibility, durationMins, htmlContent, updatedAt: nowTs };
    } else {
        appState.posts.push({
            uid: "SSC-" + nowTs + "-" + Math.floor(100 + Math.random() * 900),
            title, folder, sections, type, postType, visibility, pinned: false, trending: false, durationMins, htmlContent, updatedAt: nowTs
        });
    }
    saveState(true);
    showToast("✅ Post Published & Synced Live!");
    renderAdminDashboard("posts");
}

function togglePostVisibility(uid) {
    const p = appState.posts.find(x => x.uid === uid);
    if (!p) return;
    p.visibility = (p.visibility || "public") === "public" ? "private" : "public";
    saveState(true);
    renderAdminDashboard("posts");
}

function editPost(uid) {
    const p = appState.posts.find(x => x.uid === uid);
    if (!p) return;
    document.getElementById("editPostUid").value = p.uid;
    document.getElementById("pTitle").value = p.title;
    document.getElementById("pType").value = p.postType === "pdf" ? "pdf" : (p.type || "html");
    document.getElementById("pVis").value = p.visibility || "public";
    document.getElementById("pDuration").value = p.durationMins || 15;
    document.getElementById("pCode").value = p.htmlContent;
    const secs = getPostSections(p);
    document.querySelectorAll(".lp-sec-chk").forEach(chk => {
        chk.checked = secs.includes(chk.value);
    });
    document.getElementById("pTitle").scrollIntoView({ behavior: "smooth", block: "center" });
}

function deleteLocalPost(uid) {
    if (!confirm("Delete this post?")) return;
    appState.posts = appState.posts.filter(x => x.uid !== uid);
    saveState(true);
    showToast("🗑️ Post Deleted.");
    renderAdminDashboard("posts");
}

function saveSlide() {
    const n = document.getElementById("sName").value.trim();
    const h = document.getElementById("sHtml").value;
    if (!n) return showToast("Enter Slide Name.", true);
    const idx = appState.slides.findIndex(s => s.name.toLowerCase() === n.toLowerCase());
    if (idx !== -1) appState.slides[idx].customHtml = h;
    else appState.slides.push({ name: n, customHtml: h });
    saveState(true);
    renderSlides();
    showToast(`✅ Slide "${n}" Saved!`);
    renderAdminDashboard("slides");
}

function removeSlide(i) {
    if (!confirm("Delete this slide?")) return;
    appState.slides.splice(i, 1);
    saveState(true);
    renderSlides();
    renderAdminDashboard("slides");
}

let dragSlideIdx = null;
function dragSlideStart(i) { dragSlideIdx = i; }
function dropSlide(t) {
    if (dragSlideIdx === null || dragSlideIdx === t) return;
    appState.slides.splice(t, 0, appState.slides.splice(dragSlideIdx, 1)[0]);
    saveState(true);
    renderSlides();
    renderAdminDashboard("slides");
}

function saveFooter() {
    const id = document.getElementById("fId").value;
    const title = document.getElementById("fTitle").value.trim();
    const html = document.getElementById("fHtml").value;
    if (!title) return showToast("Enter Footer Page Title.", true);
    if (id) {
        const i = appState.footerPages.findIndex(f => f.id === id);
        if (i !== -1) appState.footerPages[i] = { id, title, html };
    } else {
        appState.footerPages.push({ id: "fp_" + Date.now(), title, html });
    }
    saveState(true);
    renderFooter();
    showToast("✅ Footer Page Saved!");
    renderAdminDashboard("footer");
}

function editFooter(id) {
    const f = appState.footerPages.find(x => x.id === id);
    if (!f) return;
    document.getElementById("fId").value = f.id;
    document.getElementById("fTitle").value = f.title;
    document.getElementById("fHtml").value = f.html;
}

function deleteFooter(id) {
    if (!confirm("Delete this footer page?")) return;
    appState.footerPages = appState.footerPages.filter(f => f.id !== id);
    saveState(true);
    renderFooter();
    renderAdminDashboard("footer");
}

function setTheme(i) {
    appState.themeIdx = i;
    saveState(true);
    applyUI();
    showToast(`🎨 Theme changed to ${TOP_12_THEMES[i].name}`);
}

function changeMasterPass() {
    const pin = (document.getElementById("secPin").value || "").trim();
    const np = (document.getElementById("newPass").value || "").trim();
    const cp = (document.getElementById("confirmNewPass").value || "").trim();

    if (computeCipherSignature(pin) !== SECRET_PIN_SIG) return showToast("Wrong 4-Digit Secret Code!", true);
    if (np.length < 6) return showToast("Password must be at least 6 characters.", true);
    if (np !== cp) return showToast("New Password & Confirm Password do not match.", true);

    appState.customSig = computeCipherSignature(np);
    saveState(true);
    document.getElementById("secPin").value = "";
    document.getElementById("newPass").value = "";
    document.getElementById("confirmNewPass").value = "";
    showToast("✅ Admin Master Password Updated & Encrypted!");
}

function resetMasterPassToDefault() {
    const pin = (document.getElementById("resetPinInput").value || "").trim();
    if (computeCipherSignature(pin) !== SECRET_PIN_SIG) return showToast("Wrong 4-Digit Secret Code!", true);
    if (!confirm("Reset Admin Master Password back to Default?")) return;

    appState.customSig = DEFAULT_MASTER_SIG;
    saveState(true);
    document.getElementById("resetPinInput").value = "";
    showToast("🔄 Admin Password Reset to Default & Synced Live!");
}

function saveGitHubToken() {
    const tok = (document.getElementById("ghTokenInput").value || "").trim();
    if (!tok) return showToast("Paste a valid GitHub Token.", true);
    localStorage.setItem("ssc247_gh_pat", tok);
    executeGitHubSync();
    showToast("✅ GitHub Global Auto-Sync Connected!");
    renderAdminDashboard("security");
}

/* ==========================================================================
   20. BOOT SEQUENCE
   ========================================================================== */
window.addEventListener("DOMContentLoaded", async () => {
    clearActiveExamByIP();
    setFullscreenMode(false);
    applyUI();
    currentSlide = "Home";
    renderSlides();
    renderFooter();
    renderPosts();
    await loadGitHubFolderPosts();
    resolveRouteFromUrl();
    checkSecurityBlockOnly();
    loadGlobalDataFromGitHub();
});
