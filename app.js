(() => {
  const postsGrid = document.getElementById("postsGrid");
  const emptyState = document.getElementById("emptyState");
  const searchInput = document.getElementById("searchInput");
  const categoryTabs = document.getElementById("categoryTabs");
  const themeToggle = document.getElementById("themeToggle");
  const yearEl = document.getElementById("year");

  const infoModal = document.getElementById("infoModal");
  const modalTitle = document.getElementById("modalTitle");
  const modalBody = document.getElementById("modalBody");
  const closeModal = document.getElementById("closeModal");
  const aboutLink = document.getElementById("aboutLink");
  const contactLink = document.getElementById("contactLink");

  let allPosts = [];
  let activeCategory = "Home";

  if (yearEl) {
    yearEl.textContent = new Date().getFullYear();
  }

  // Theme handling
  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("ssc247_theme", theme);
    if (themeToggle) {
      themeToggle.textContent = theme === "dark" ? "🌙 Night" : "☀️ Day";
    }
  }

  applyTheme(localStorage.getItem("ssc247_theme") || "light");

  if (themeToggle) {
    themeToggle.addEventListener("click", () => {
      const current = document.documentElement.getAttribute("data-theme");
      applyTheme(current === "dark" ? "light" : "dark");
    });
  }

  // Load posts from post.json with fallback to catalog-fallback.js
  async function loadPosts() {
    try {
      const response = await fetch("post.json?v=" + Date.now(), { cache: "no-store" });
      if (!response.ok) throw new Error("Failed to load post.json");
      const data = await response.json();
      allPosts = Array.isArray(data) ? data : (data.posts || []);
    } catch (err) {
      allPosts = Array.isArray(window.CATALOG_FALLBACK) ? window.CATALOG_FALLBACK : [];
    }

    // Merge any locally saved admin posts
    try {
      const localPosts = JSON.parse(localStorage.getItem("ssc247_local_posts") || "[]");
      if (Array.isArray(localPosts) && localPosts.length) {
        allPosts = [...localPosts, ...allPosts];
      }
    } catch (_) {}

    renderPosts();
  }

  function renderPosts() {
    const query = (searchInput ? searchInput.value : "").trim().toLowerCase();

    const filtered = allPosts
      .filter((post) => {
        const sections = Array.isArray(post.sections) && post.sections.length ? post.sections : ["Home"];
        const matchesCategory = activeCategory === "Home" || sections.includes(activeCategory);
        const matchesQuery =
          !query ||
          (post.title && post.title.toLowerCase().includes(query)) ||
          (post.url && post.url.toLowerCase().includes(query)) ||
          sections.some((s) => s.toLowerCase().includes(query));
        return matchesCategory && matchesQuery;
      })
      .sort((a, b) => {
        if (Boolean(b.pinned) !== Boolean(a.pinned)) return b.pinned ? 1 : -1;
        if (Boolean(b.trending) !== Boolean(a.trending)) return b.trending ? 1 : -1;
        return 0;
      });

    postsGrid.innerHTML = "";

    if (!filtered.length) {
      emptyState.classList.remove("hidden");
      return;
    }

    emptyState.classList.add("hidden");

    const fragment = document.createDocumentFragment();

    filtered.forEach((post) => {
      const card = document.createElement("article");
      card.className = "post-card" + (post.trending ? " trending" : "");

      const sections = Array.isArray(post.sections) && post.sections.length ? post.sections : ["Home"];
      const isPdf = post.buttonLabel === "Open PDF →" || (post.url && post.url.toLowerCase().endsWith(".pdf"));
      const btnText = post.buttonLabel || (isPdf ? "Open PDF →" : "Open →");

      card.innerHTML = `
        <div>
          <div class="card-badges">
            <span class="badge">${escapeHtml(sections[0])}</span>
            ${post.trending ? '<span class="badge badge-trending">🔥 TRENDING</span>' : ""}
            ${post.pinned ? '<span class="badge badge-pin">📌 PINNED</span>' : ""}
          </div>
          <h2 class="card-title">${escapeHtml(post.title || "Untitled")}</h2>
        </div>
        <div class="card-actions">
          <button type="button" class="btn-share">Share</button>
          <a class="btn-open ${isPdf ? "pdf" : ""}" href="${escapeAttr(post.url || "#")}">${escapeHtml(btnText)}</a>
        </div>
      `;

      const shareBtn = card.querySelector(".btn-share");
      shareBtn.addEventListener("click", () => sharePost(post));

      fragment.appendChild(card);
    });

    postsGrid.appendChild(fragment);
  }

  function sharePost(post) {
    const shareUrl = new URL(post.url || "", window.location.href).href;
    const shareData = {
      title: post.title || "SSC247.com",
      text: `${post.title} — Free Study Material on SSC247.com`,
      url: shareUrl
    };

    if (navigator.share) {
      navigator.share(shareData).catch(() => {});
    } else if (navigator.clipboard) {
      navigator.clipboard.writeText(shareUrl).then(() => {
        alert("Link copied to clipboard!");
      });
    }
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function escapeAttr(str) {
    return escapeHtml(str).replace(/'/g, "&#39;");
  }

  // Category tab clicks
  if (categoryTabs) {
    categoryTabs.addEventListener("click", (e) => {
      const btn = e.target.closest(".tab-btn");
      if (!btn) return;
      categoryTabs.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      activeCategory = btn.dataset.category || "Home";
      renderPosts();
    });
  }

  // Search input
  if (searchInput) {
    searchInput.addEventListener("input", renderPosts);
  }

  // Modals
  function openModal(title, body) {
    modalTitle.textContent = title;
    modalBody.textContent = body;
    infoModal.classList.remove("hidden");
  }

  if (aboutLink) {
    aboutLink.addEventListener("click", (e) => {
      e.preventDefault();
      openModal(
        "About SSC247.com",
        "SSC247.com is a free, independent education platform offering mock tests, revision tables, practice papers, and PDFs for Telangana Police, TGPSC, TSLPRB, and SSC aspirants."
      );
    });
  }

  if (contactLink) {
    contactLink.addEventListener("click", (e) => {
      e.preventDefault();
      openModal(
        "Contact SSC247.com",
        "For corrections, study material requests, or feedback, please reach out via our official website SSC247.com."
      );
    });
  }

  if (closeModal) {
    closeModal.addEventListener("click", () => infoModal.classList.add("hidden"));
  }

  if (infoModal) {
    infoModal.addEventListener("click", (e) => {
      if (e.target === infoModal) infoModal.classList.add("hidden");
    });
  }

  loadPosts();
})();
