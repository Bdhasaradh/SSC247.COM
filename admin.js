(() => {
  const loginGate = document.getElementById("loginGate");
  const adminApp = document.getElementById("adminApp");
  const adminPasswordInput = document.getElementById("adminPasswordInput");
  const loginBtn = document.getElementById("loginBtn");
  const themeToggle = document.getElementById("themeToggle");

  const postCount = document.getElementById("postCount");
  const adminTableBody = document.getElementById("adminTableBody");
  const selectAll = document.getElementById("selectAll");
  const applyBulkBtn = document.getElementById("applyBulkBtn");
  const bulkButtonLabel = document.getElementById("bulkButtonLabel");
  const scanGithubBtn = document.getElementById("scanGithubBtn");
  const downloadJsonBtn = document.getElementById("downloadJsonBtn");

  const addPostBtn = document.getElementById("addPostBtn");
  const saveSettingsBtn = document.getElementById("saveSettingsBtn");

  let posts = [];

  // Theme
  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("ssc247_theme", theme);
  }
  applyTheme(localStorage.getItem("ssc247_theme") || "light");
  themeToggle.addEventListener("click", () => {
    const next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
    applyTheme(next);
  });

  // Auth
  function getPassword() {
    return localStorage.getItem("ssc247_admin_pass") || "admin123";
  }

  loginBtn.addEventListener("click", () => {
    if (adminPasswordInput.value === getPassword()) {
      loginGate.classList.add("hidden");
      adminApp.classList.remove("hidden");
      loadSettings();
      loadPosts();
    } else {
      alert("Incorrect password.");
    }
  });

  // Tab switching
  document.querySelectorAll(".admin-tab").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".admin-tab").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      const target = btn.dataset.tab;
      document.querySelectorAll("main > section").forEach((sec) => {
        sec.classList.toggle("hidden", sec.id !== `tab-${target}`);
      });
    });
  });

  // Load posts
  async function loadPosts() {
    try {
      const res = await fetch("post.json?v=" + Date.now(), { cache: "no-store" });
      if (!res.ok) throw new Error();
      const data = await res.json();
      posts = Array.isArray(data) ? data : (data.posts || []);
    } catch {
      posts = Array.isArray(window.CATALOG_FALLBACK) ? [...window.CATALOG_FALLBACK] : [];
    }
    renderTable();
  }

  function renderTable() {
    postCount.textContent = posts.length;
    adminTableBody.innerHTML = "";

    posts.forEach((post, index) => {
      const tr = document.createElement("tr");
      const sections = Array.isArray(post.sections) && post.sections.length ? post.sections : ["Home"];

      tr.innerHTML = `
        <td><input type="checkbox" class="row-check" data-index="${index}" /></td>
        <td>
          <strong>${escapeHtml(post.title)}</strong>
          <a href="${escapeHtml(post.url)}" target="_blank" style="margin-left:6px;text-decoration:none;">🔗</a>
          <span class="file-path">${escapeHtml(post.url)}</span>
        </td>
        <td>
          <button class="pill-toggle ${post.trending ? "active" : ""}" data-action="trending" data-index="${index}">
            🔥 ${post.trending ? "Trending" : "Mark"}
          </button>
        </td>
        <td>
          <button class="pill-toggle ${post.pinned ? "active" : ""}" data-action="pinned" data-index="${index}">
            📌 ${post.pinned ? "Pinned" : "Pin"}
          </button>
        </td>
        <td>
          ${sections.map((s) => `<span class="badge">${escapeHtml(s)}</span>`).join(" ")}
        </td>
      `;
      adminTableBody.appendChild(tr);
    });
  }

  adminTableBody.addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-action]");
    if (!btn) return;
    const idx = Number(btn.dataset.index);
    const action = btn.dataset.action;
    posts[idx][action] = !posts[idx][action];
    renderTable();
  });

  selectAll.addEventListener("change", () => {
    document.querySelectorAll(".row-check").forEach((cb) => {
      cb.checked = selectAll.checked;
    });
  });

  applyBulkBtn.addEventListener("click", () => {
    const selectedSections = Array.from(document.querySelectorAll(".bulk-section:checked")).map((c) => c.value);
    const label = bulkButtonLabel.value;
    const checkedRows = Array.from(document.querySelectorAll(".row-check:checked"));

    if (!checkedRows.length) {
      alert("Please tick at least one post.");
      return;
    }

    checkedRows.forEach((cb) => {
      const idx = Number(cb.dataset.index);
      if (selectedSections.length) posts[idx].sections = [...selectedSections];
      posts[idx].buttonLabel = label;
    });

    renderTable();
    alert("Updated ticked posts. Click 'Download post.json' or 'Scan /Post → Save post.json' to save.");
  });

  // Add new post
  addPostBtn.addEventListener("click", () => {
    const title = document.getElementById("newTitle").value.trim();
    const url = document.getElementById("newUrl").value.trim();
    const section = document.getElementById("newSection").value;
    const buttonLabel = document.getElementById("newBtnLabel").value;

    if (!title || !url) {
      alert("Please enter both Title and File Path/URL.");
      return;
    }

    posts.unshift({
      title,
      url,
      sections: [section],
      trending: false,
      pinned: false,
      buttonLabel
    });

    document.getElementById("newTitle").value = "";
    document.getElementById("newUrl").value = "";
    renderTable();
    alert("Post added! Don't forget to save or download post.json.");
  });

  // Download post.json
  downloadJsonBtn.addEventListener("click", () => {
    const blob = new Blob([JSON.stringify(posts, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "post.json";
    a.click();
    URL.revokeObjectURL(a.href);
  });

  // GitHub API Scan /Post & Save post.json
  scanGithubBtn.addEventListener("click", async () => {
    const cfg = getSettings();
    if (!cfg.owner || !cfg.repo || !cfg.token) {
      alert("Please configure GitHub Username, Repo, and Token in 'Password & Sync' first.");
      return;
    }

    try {
      const listRes = await fetch(`https://api.github.com/repos/${cfg.owner}/${cfg.repo}/contents/Post?ref=${cfg.branch}`, {
        headers: { Authorization: `token ${cfg.token}` }
      });

      if (listRes.ok) {
        const files = await listRes.json();
        const existingUrls = new Set(posts.map((p) => p.url));

        files.forEach((file) => {
          if (file.type === "file" && !existingUrls.has(file.path)) {
            const cleanTitle = file.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ");
            posts.push({
              title: cleanTitle,
              url: file.path,
              sections: [file.name.toLowerCase().endsWith(".pdf") ? "PDFs" : "Home"],
              trending: false,
              pinned: false,
              buttonLabel: file.name.toLowerCase().endsWith(".pdf") ? "Open PDF →" : "Open →"
            });
          }
        });
      }

      // Get current post.json SHA
      let sha;
      const fileRes = await fetch(`https://api.github.com/repos/${cfg.owner}/${cfg.repo}/contents/post.json?ref=${cfg.branch}`, {
        headers: { Authorization: `token ${cfg.token}` }
      });
      if (fileRes.ok) {
        const fileData = await fileRes.json();
        sha = fileData.sha;
      }

      const content = btoa(unescape(encodeURIComponent(JSON.stringify(posts, null, 2))));
      const saveRes = await fetch(`https://api.github.com/repos/${cfg.owner}/${cfg.repo}/contents/post.json`, {
        method: "PUT",
        headers: {
          Authorization: `token ${cfg.token}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          message: "Update post.json from SSC247 Admin Console",
          content,
          branch: cfg.branch,
          ...(sha ? { sha } : {})
        })
      });

      if (!saveRes.ok) throw new Error("GitHub save failed");
      renderTable();
      alert("Successfully scanned /Post and saved post.json to GitHub!");
    } catch (err) {
      alert("GitHub sync error: " + err.message);
    }
  });

  // Settings
  function getSettings() {
    return {
      owner: localStorage.getItem("ssc247_gh_owner") || "",
      repo: localStorage.getItem("ssc247_gh_repo") || "",
      branch: localStorage.getItem("ssc247_gh_branch") || "main",
      token: localStorage.getItem("ssc247_gh_token") || ""
    };
  }

  function loadSettings() {
    const cfg = getSettings();
    document.getElementById("ghOwner").value = cfg.owner;
    document.getElementById("ghRepo").value = cfg.repo;
    document.getElementById("ghBranch").value = cfg.branch;
    document.getElementById("ghToken").value = cfg.token;
  }

  saveSettingsBtn.addEventListener("click", () => {
    localStorage.setItem("ssc247_gh_owner", document.getElementById("ghOwner").value.trim());
    localStorage.setItem("ssc247_gh_repo", document.getElementById("ghRepo").value.trim());
    localStorage.setItem("ssc247_gh_branch", document.getElementById("ghBranch").value.trim() || "main");
    localStorage.setItem("ssc247_gh_token", document.getElementById("ghToken").value.trim());

    const newPass = document.getElementById("newAdminPass").value.trim();
    if (newPass) {
      localStorage.setItem("ssc247_admin_pass", newPass);
      document.getElementById("newAdminPass").value = "";
    }
    alert("Settings saved locally.");
  });

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }
})();
