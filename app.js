const GITHUB_USER = "Bdhasaradh";
const GITHUB_REPO = "SSC247.COM";
const POST_FOLDER = "Post"; // మీ ఫోల్డర్ పేరు 'post' (చిన్న అక్షరాలు) అయితే ఇక్కడ మార్చండి

let allPosts = [];
let postMeta = JSON.parse(localStorage.getItem("ssc247_post_meta") || "{}");
let currentSection = "Home";

const postsGrid = document.getElementById("postsGrid");
const adminTableBody = document.getElementById("adminTableBody");
const publicView = document.getElementById("publicView");
const adminView = document.getElementById("adminView");

// GitHub నుండి Post ఫోల్డర్ ఫైళ్లను తీసుకురావడం
async function loadGitHubPosts() {
  try {
    const res = await fetch(`https://api.github.com/repos/${GITHUB_USER}/${GITHUB_REPO}/contents/${POST_FOLDER}`);
    if (!res.ok) throw new Error("Post ఫోల్డర్ కనిపించలేదు");
    const files = await res.json();

    allPosts = files
      .filter(f => f.type === "file" && (f.name.endsWith(".html") || f.name.endsWith(".pdf")))
      .map(f => {
        const cleanTitle = f.name.replace(/\.(html|pdf)$/i, "").replace(/[-_]/g, " ");
        const saved = postMeta[f.name] || {};
        return {
          name: f.name,
          title: saved.title || cleanTitle,
          url: `${POST_FOLDER}/${f.name}`,
          sections: saved.sections || ["Home"],
          mode: saved.mode || (f.name.endsWith(".pdf") ? "PDF" : "Open"),
          pinned: saved.pinned || false
        };
      });

    renderPosts();
    renderAdminTable();
  } catch (err) {
    postsGrid.innerHTML = `<p style="color:red;">లోడ్ చేయడంలో సమస్య: ${err.message}. దయచేసి రిపోజిటరీలో <b>${POST_FOLDER}</b> ఫోల్డర్ ఉందో లేదో సరిచూసుకోండి.</p>`;
  }
}

// సైట్‌లో పోస్ట్‌లను చూపించడం
function renderPosts() {
  const filtered = allPosts
    .filter(p => p.sections.includes(currentSection))
    .sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0));

  if (filtered.length === 0) {
    postsGrid.innerHTML = `<p>ఈ సెక్షన్‌లో ప్రస్తుతం పోస్ట్‌లు ఏవీ లేవు.</p>`;
    return;
  }

  postsGrid.innerHTML = filtered.map(p => {
    const isPdf = p.mode === "PDF";
    const btnText = isPdf ? "Open PDF →" : (p.mode === "Exam" ? "Start Exam →" : "Open →");
    const shareUrl = `${window.location.origin}/${p.url}`;

    return `
      <div class="post-card">
        <div>
          <span class="post-badge">${p.pinned ? "📌 " : ""}${currentSection}</span>
          <div class="post-title">${p.title}</div>
        </div>
        <div class="card-footer">
          <button class="share-btn" onclick="copyShareLink('${shareUrl}')">🔗 Share</button>
          <a href="${p.url}" target="_blank" class="open-btn ${isPdf ? 'pdf-mode' : ''}">${btnText}</a>
        </div>
      </div>
    `;
  }).join("");
}

// అడ్మిన్ ప్యానెల్ టేబుల్
function renderAdminTable() {
  adminTableBody.innerHTML = allPosts.map((p, idx) => `
    <tr>
      <td><input type="checkbox" class="post-check" value="${p.name}"></td>
      <td>${idx + 1}</td>
      <td><strong>${p.title}</strong></td>
      <td>
        <button class="pin-btn ${p.pinned ? 'pinned' : ''}" onclick="togglePin('${p.name}')">
          ${p.pinned ? "Pinned" : "📌 Pin"}
        </button>
      </td>
      <td>${p.sections.map(s => `<span class="sec-pill">${s}</span>`).join("")}</td>
      <td>${p.mode}</td>
    </tr>
  `).join("");
}

function togglePin(fileName) {
  postMeta[fileName] = postMeta[fileName] || {};
  postMeta[fileName].pinned = !postMeta[fileName].pinned;
  saveAndRefresh();
}

function copyShareLink(url) {
  navigator.clipboard.writeText(url);
  alert("లింక్ కాపీ చేయబడింది: " + url);
}

function saveAndRefresh() {
  localStorage.setItem("ssc247_post_meta", JSON.stringify(postMeta));
  loadGitHubPosts();
}

// Save Selected బటన్
document.getElementById("saveSelectedBtn").addEventListener("click", () => {
  const checkedPosts = [...document.querySelectorAll(".post-check:checked")].map(el => el.value);
  const selectedSections = [...document.querySelectorAll(".target-sec:checked")].map(el => el.value);
  const mode = document.getElementById("buttonModeSelect").value;

  if (checkedPosts.length === 0 || selectedSections.length === 0) {
    alert("కనీసం ఒక పోస్ట్ మరియు ఒక సెక్షన్‌ను ఎంచుకోండి.");
    return;
  }

  checkedPosts.forEach(name => {
    postMeta[name] = {
      ...postMeta[name],
      sections: selectedSections,
      mode: mode
    };
  });

  saveAndRefresh();
  alert("ఎంచుకున్న పోస్ట్‌లు అప్‌డేట్ చేయబడ్డాయి!");
});

// నావిగేషన్ ట్యాబ్స్
document.querySelectorAll(".nav-tab").forEach(btn => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".nav-tab").forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    currentSection = btn.dataset.section;
    renderPosts();
  });
});

// అడ్మిన్ ప్యానెల్ ఓపెన్/క్లోజ్
document.getElementById("openAdminBtn").addEventListener("click", () => {
  window.location.hash = "admin";
  publicView.style.display = "none";
  adminView.style.display = "block";
});

document.getElementById("closeAdminBtn").addEventListener("click", () => {
  window.location.hash = "";
  adminView.style.display = "none";
  publicView.style.display = "block";
});

// థీమ్ టోగుల్
document.getElementById("themeToggle").addEventListener("click", function () {
  document.body.classList.toggle("dark-mode");
  this.textContent = document.body.classList.contains("dark-mode") ? "Night" : "Day";
});

// Select All
document.getElementById("selectAllPosts").addEventListener("change", function () {
  document.querySelectorAll(".post-check").forEach(cb => cb.checked = this.checked);
});

// #admin URL చెక్
if (window.location.hash === "#admin") {
  publicView.style.display = "none";
  adminView.style.display = "block";
}

loadGitHubPosts();
