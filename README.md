SSC247.COM — preview redesign overlay
This is an overlay, not a full repository backup. Apply only to a new preview branch made from main. Do not delete existing repository files or replace the Post directory. Do not change GitHub Pages publishing source or CNAME during preview.
Install
Create a branch named preview/ssc247-redesign from main on GitHub.
Download and extract this ZIP. Upload the files inside the ssc247-preview directory to the root of that branch, preserving all other files.
Confirm the branch selector says preview/ssc247-redesign before committing. If your GitHub UI cannot upload replacement files, open each existing file and paste the matching content using Edit; create catalog-fallback.js separately.
Do not merge until the site has been tested. A GitHub branch URL shows code, not a deployed site; for local review open index.html or serve the whole cloned branch with python -m http.server 8000.
Files in this overlay
index.html: responsive homepage and SEO metadata
style.css: shared Navy Blue/Gold style, responsive policy styles
app.js: existing catalog merge, filters, search, safe link rendering, native PDF preview, sample scored quiz
catalog-fallback.js: 25 paths from the existing sitemap for offline catalog preview only; if opened from file:// the old article links point to the live site
admin.html / admin.js: local editorial studio; export posts.json, sitemap.xml, new plain-text HTML articles; no access token or real authentication
404.html / robots.txt: real not-found page, crawl instructions
README.md: instructions
Keep these existing files unchanged
Post/, posts.json, post.json, ssc247_data.json, sitemap.xml, CNAME, .nojekyll, about.html, contact.html, privacy-policy.html, terms.html, disclaimer.html, and any other files not included in this overlay. The current posts.json contains the real catalog, post.json is a legacy empty list, and ssc247_data.json has metadata overrides. The homepage reads all three. The sitemap already contains the old articles; do not replace it with a partial one. Existing policy text is preserved rather than inventing contact, legal or advertising claims. The new shared CSS styles their existing classes.
Editorial workflow
Visit admin.html. Import the COMPLETE existing posts.json if the browser cannot load it. Edit metadata, export posts.json and commit the exported index manually. If a post also appears in legacy post.json, remove/update that matching legacy entry separately; metadata overrides in ssc247_data.json also take precedence and need manual edits for conflicting title/sections. For a new HTML post, export the HTML first (before saving the catalog entry), then save/export the index, and upload HTML under Post/. To publish a PDF, upload the actual PDF under Post/ and add its real path. The editor never deletes original article files. Exporting sitemap.xml rebuilds the list from the imported index, so review against existing sitemap before replacing. No automatic publishing is implemented. Never put a GitHub PAT, password, private content or API secret into a public static repository. Client-side noindex and hidden folders are not access controls.
Known scope and limitations
The catalog categories are heuristics based on title/path/section and should be reviewed. The new built-in quiz is a three-question demo, not a new full exam bank; existing test HTML files remain separate. No PDF is bundled. PDF text search and zoom depend on the native browser PDF viewer and the PDF having a text layer. Old standalone articles are untouched and their own styles/scripts are not audited. Legacy inline posts are displayed as plain text; custom HTML slides, private folder controls and old custom themes are not migrated because they are not safe access control and the current settings show no local posts/private folders/custom slide content. The old 12 themes are replaced with the approved Navy/Gold light and dark design. No AdSense code, ads.txt publisher ID, analytics or consent banner is fabricated. Verify privacy-policy claims against actual integrations before enabling advertising. No changes have been applied to GitHub by this ZIP.
