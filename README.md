# SSC247.com — Website Architecture & Development Blueprint

## 1. Project Overview
* **Site Name:** SSC247.com (Free Exam Portal, PDF Downloads & Daily Mock Tests)
* **Owner / Administrator:** Bhukya Dhasaradh
* **Contact Email:** bhukyadhasaradh143@gmail.com
* **Hosting:** GitHub Pages
* **GitHub Repository:** `https://github.com/Bdhasaradh/SSC247.COM`
* **Dynamic Content Source:** GitHub API fetching files from the `/Post` folder (`.html` and `.pdf` files).

---

## 2. File Structure (Separate & Properly Linked)
All core frontend files must be kept separate for caching and clean maintenance, while AdSense compliance pages use **internal CSS** so they work standalone:
1. `index.html` — Main public portal, slide-out navigation drawer, numeric login modal, and `#admin` console.
2. `style.css` — Complete styling using CSS variables (`--primary`, `--secondary`, `--accent`), responsive grid, dark/light mode, and admin UI.
3. `app.js` — GitHub API auto-loader, SPA-style section switching, admin CRUD controls, SHA-256 security, and `localStorage` persistence.
4. `about.html` — About Us (standalone with internal CSS).
5. `contact.html` — Contact Us with direct email & mailto form (standalone with internal CSS).
6. `privacy-policy.html` — Google AdSense-compliant Privacy Policy (DoubleClick DART cookie, log files, third-party policies).
7. `terms.html` — Terms & Conditions (standalone with internal CSS).
8. `disclaimer.html` — Disclaimer clearly stating the site is an independent educational portal, not a government website (standalone with internal CSS).
9. `robots.txt` — Search engine crawling rules.

---

## 3. UI/UX & Branding Rules
* **Header Branding:** Large, bold `SSC247.com` title (`SSC247` in white, `.com` in yellow `#facc15`).
* **Theme Support:** Day/Night mode toggle (`light-mode` / `dark-mode`) + live selectable color themes in Admin Panel (Royal Blue, Midnight Dark, Emerald Pro, Imperial Purple, Crimson Red) that apply immediately and persist via `localStorage`.
* **Top Bar & Navigation:**
  * 3-bar (`☰`) slide-out drawer containing admin profile photo, name, bio, custom info, optional social links, and policy page links (configurable Left or Right side from Admin).
  * Global `← Back` button in the top bar that returns users to `Home` instead of exiting the site.
  * Policy pages (About, Contact, Privacy, Terms, Disclaimer) can be toggled between the Footer and the 3-bar Drawer from Admin.
* **Post Cards:** Responsive CSS Grid showing sequential numbers (`#1`, `#2`, etc.) that automatically re-index when posts are set to `Private`.
* **Action Buttons & Modes:** `Open →` (blue default), `Open PDF →` (red), `Start Exam →` (green).
* **Trending / Badge Feature:** Off by default on every post. Clicking it in Admin activates a visible red `🔥` badge with an inline editable label (e.g., `NEW`, `LATEST`).
* **Share Logic:** Clicking `Share` copies the clean post URL to clipboard, displays `"Your link is copied!"` toast, and automatically redirects to WhatsApp (`https://wa.me/?text=...`) with a pre-formatted welcome message (`Welcome to SSC247.com!`) + post title + link.

---

## 4. Folder, Section & Post Rules
* **Strict Section Isolation:** Posts assigned to a specific section (e.g., `Exams`, `Telangana Constable practice papers`, `PDFs`) must appear **only** inside that section and **not** leak into `Home` unless explicitly assigned to `Home`.
* **Folders & Subfolders:** Admin can create top-level folders/slidebars or optional nested subfolders (title + subtitle + parent selector).
* **Folder Post Picker:** While creating a folder/slidebar, display checkboxes of all GitHub `/Post` files so the Admin can tick posts and save them directly into that folder.
* **Header Announcement Slides:** Optional banner announcements managed from Admin (text + optional URL).
* **Auto-Save Inline Title Editing:** Admin can edit any post title directly in the table; changes auto-save on `onchange` without needing a separate Save button.
* **Visibility & Pinning:** One-click toggle between `Public` and `Private`, plus a `Pin` toggle to keep pinned posts at the top.
* **Navigation from Admin:** Clicking any folder/section button inside Admin automatically closes the Admin Console and jumps straight to that live section.

---

## 5. Admin Panel Security & Login Rules
* **Clean Numeric Keypad Login:** Clicking `Admin Panel` opens a minimal modal with **only** a large numeric PIN input (`inputmode="numeric" pattern="[0-9]*"`), `Cancel`, and `Enter` buttons. No "Trust Device" checkbox on the login screen.
* **SHA-256 Hashing:** Passwords and recovery codes are never stored in plain text inside `app.js`. They are hashed using Web Crypto API (`crypto.subtle.digest("SHA-256", ...)`) and verified against `localStorage` hashes.
* **Password & Recovery Rules:**
  * Changing the Admin password inside the Security tab **requires** entering the correct hidden Recovery Code (never display the code in the UI).
  * Device Trust toggle (`Confirm & Trust This Device`) lives **inside** the Admin Security tab so trusted devices skip the PIN prompt, while `Logout` immediately revokes trust.
* **Anti-Inspect Deterrents:** Disable right-click (`contextmenu`) and block DevTools keyboard shortcuts (`F12`, `Ctrl+Shift+I/J/C`, `Ctrl+U`, `Ctrl+S`). *(Note: Static GitHub Pages cannot truly encrypt client-side source code.)*
* **Session & Activity Logs:** Track total Admin Logins, Logouts, timestamp + device info, with a Reset button.
* **Blocked Members:** Dedicated table showing blocked IP/device, timestamp, and reason, with both `Unblock` and manual `Block` controls.

---

## 6. Social Links & Visitor Tracking
* **Social Links:** Support WhatsApp, YouTube, Facebook, Twitter/X, and Telegram. Platforms remain hidden by default and only render inside the 3-bar drawer once a URL is saved in Admin.
* **Visitor IP Logs:** Fetch visitor IP (`api.ipify.org`) and group visits by IP address so repeat visits stay under a single row (IP, total visit count, last seen, device). Clicking `History` opens a modal showing individual timestamps. Include a `Reset Logs` button.

---

## 7. Google AdSense & Standalone Pages Requirements
All 5 policy/info pages must:
* Use **internal `<style>` CSS** (no external stylesheet dependency).
* Share the same Royal Blue header (`#0d47a1` to `#1976d2`), clean white card layout, dark footer (`#0b1120`), and mobile responsiveness.
* Clearly include **SSC247.com**, **Bhukya Dhasaradh**, and **`bhukyadhasaradh143@gmail.com`**.
* `privacy-policy.html` must cover log files, cookies, Google DoubleClick DART cookie, third-party privacy policies, and children's information.
* `disclaimer.html` must state that SSC247.com is an independent educational portal and **not** affiliated with any government board (SSC, TGPSC, TSLPRB, etc.).
