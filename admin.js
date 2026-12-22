
'use strict';

(() => {

    const $ = id => document.getElementById(id);

    const el = (t, c, s) => {
        let n = document.createElement(t);
        if (c) n.className = c;
        if (s !== undefined) n.textContent = s;
        return n;
    };

    let rows = new Map();
    let ready = false;
    let edits = 0;
    let selected = null;
    let loadGeneration = 0;

    // SAFE FILE PATH

    const validPath = p =>
        typeof p === 'string' &&
        /^Post\//.test(p) &&
        !/[\\?#\u0000-\u001f]/.test(p) &&
        !p.split('/').some(
            s => !s || s === '.' || s === '..'
        ) &&
        /\.(html?|pdf)$/i.test(p);

    // MERGE EXISTING POSTS

    function merge(list) {
        if (
            !Array.isArray(list) ||
            list.some(p => !p || !validPath(p.path))
        ) {
            throw Error(
                'Invalid index: expected an array of valid Post/ paths.'
            );
        }

        for (const p of list) {
            rows.set(p.path, {
                ...rows.get(p.path),
                ...p
            });
        }
    }

    // JSON LOADER

    async function get(name) {
        let r = await fetch(name, {
            cache: 'no-cache'
        });

        if (!r.ok) {
            throw Error(name + ' unavailable');
        }

        return r.json();
    }

    async function reload() {
        let g = ++loadGeneration;

        if (
            edits &&
            !confirm('Discard unsaved local edits and reload?')
        ) return;

        try {
            let [old, extra] = await Promise.all([
                get('posts.json'),
                get('post.json').catch(() => [])
            ]);

            if (g !== loadGeneration) return;

            const saved = rows;
            rows = new Map();

            try {
                merge(old);
                merge(extra);
            } catch (e) {
                rows = saved;
                throw e;
            }

            ready = true;
            edits = 0;

            reset();
            status('Repository catalog loaded.');

        } catch (e) {
            status(
                'Repository catalog unavailable. Import the complete existing posts.json to enable exports.'
            );
        }

        render();
    }

    function status(s) {
        $('status').textContent = s;
    }

    // ADMIN DASHBOARD

    function render() {
        $('count').textContent = rows.size;

        $('pdf-count').textContent =
            [...rows.values()].filter(
                p => p.postType === 'pdf' ||
                     /\.pdf$/i.test(p.path)
            ).length;

        $('draft-count').textContent = edits;

        $('export').disabled = !ready;
        $('sitemap').disabled = !ready;

        let q = $('filter').value.toLowerCase();

        $('list').replaceChildren();

        for (
            let p of [...rows.values()].filter(
                p => String(p.title + ' ' + p.path)
                    .toLowerCase()
                    .includes(q)
            )
        ) {
            let r = el('div', 'admin-row');
            let label = el('span');

            label.append(
                el('strong', '', p.title || p.path),
                el('small', 'muted', ' — ' + p.path)
            );

            let edit = el('button', 'outline', 'Edit');

            edit.onclick = () => editEntry(p);

            let remove = el(
                'button',
                'outline',
                'Remove from index'
            );

            remove.onclick = () => {
                if (!ready) return;

                if (
                    !confirm(
                        'Remove only this catalog entry? The original file will NOT be deleted.'
                    )
                ) return;

                rows.delete(p.path);
                edits++;

                if (selected === p.path) reset();

                render();
            };

            r.append(label, edit, remove);

            $('list').append(r);
        }
    }

    // RESET FORM

    function reset() {
        selected = null;

        HTMLFormElement.prototype.reset.call(
            $('editor')
        );

        $('path').readOnly = false;

        $('form-title').textContent =
            'Add or edit entry';

        $('editor-msg').textContent = '';
    }

    // EDIT EXISTING POST

    function editEntry(p) {
        selected = p.path;

        $('title').value = p.title || '';
        $('path').value = p.path;
        $('path').readOnly = true;

        $('sections').value =
            (p.sections || ['Home']).join(', ');

        $('type').value =
            ['post', 'pdf', 'exam'].includes(p.postType)
                ? p.postType
                : 'post';

        $('description').value =
            p.description || '';

        $('body').value = '';

        $('form-title').textContent =
            'Edit catalog entry';

        $('editor-msg').textContent =
            'Editing metadata only. Existing article file is unchanged.';

        $('title').focus();
    }

    // SAVE POST METADATA

    $('editor').onsubmit = e => {
        e.preventDefault();

        if (!ready) {
            $('editor-msg').textContent =
                'Import the existing catalog first to protect old posts.';
            return;
        }

        let path = $('path').value.trim();
        let title = $('title').value.trim();

        if (!validPath(path) || !title) {
            $('editor-msg').textContent =
                'Enter a valid Post/ path and title.';
            return;
        }

        if (!selected && rows.has(path)) {
            $('editor-msg').textContent =
                'This path exists. Select Edit from the catalog.';
            return;
        }

        rows.set(path, {
            ...rows.get(path),
            path,
            title,

            sections: [...new Set(
                $('sections').value
                    .split(',')
                    .map(s => s.trim())
                    .filter(Boolean)
            )],

            postType: $('type').value,

            description:
                $('description').value.trim(),

            updatedAt: Date.now()
        });

        edits++;

        reset();

        $('editor-msg').textContent =
            'Entry saved locally. Export the catalog to retain changes.';

        render();
    };

    // DOWNLOAD FILE FUNCTION

    function download(name, content, type) {
        const url = URL.createObjectURL(
            new Blob([content], { type })
        );

        let a = el('a');

        a.href = url;
        a.download = name;

        document.body.append(a);

        a.click();
        a.remove();

        setTimeout(
            () => URL.revokeObjectURL(url),
            1000
        );
    }

    // HTML ESCAPE

    const escape = s => String(s).replace(
        /[&<>"']/g,
        c => ({
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#39;'
        })[c]
    );

    // EXPORT POSTS.JSON

    $('export').onclick = () => {
        if (ready) {
            download(
                'posts.json',
                JSON.stringify(
                    [...rows.values()],
                    null,
                    2
                ) + '\n',
                'application/json'
            );
        }
    };

    // AUTOMATIC SITEMAP GENERATOR

    $('sitemap').onclick = () => {
        if (!ready) return;

        let paths = [
            '',
            'about.html',
            'contact.html',
            'privacy-policy.html',
            'terms.html',
            'disclaimer.html',

            ...[...rows.values()]
                .filter(p => p.visibility !== 'private')
                .map(p => p.path
                    .split('/')
                    .map(encodeURIComponent)
                    .join('/')
                )
        ];

        download(
            'sitemap.xml',

            '<?xml version="1.0" encoding="UTF-8"?>\n' +

            '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +

            [...new Set(paths)].map(
                p => '  <url><loc>' +
                     escape('https://ssc247.com/' + p) +
                     '</loc></url>'
            ).join('\n') +

            '\n</urlset>\n',

            'application/xml'
        );
    };

    // GENERATE NEW HTML ARTICLE

    $('download-article').onclick = () => {
        let path = $('path').value.trim();
        let title = $('title').value.trim();
        let body = $('body').value.trim();

        if (
            !/^Post\/[^/]+\.html$/i.test(path) ||
            !validPath(path) ||
            !title ||
            !body ||
            rows.has(path)
        ) {
            $('editor-msg').textContent =
                'Use a new Post/name.html path, title and article text. Existing files cannot be overwritten here.';
            return;
        }

        let canonical =
            'https://ssc247.com/' +
            path.split('/')
                .map(encodeURIComponent)
                .join('/');

        let html =
            '<!doctype html>' +
            '<html lang="te">' +
            '<head>' +
            '<meta charset="utf-8">' +

            '<meta name="viewport" content="width=device-width,initial-scale=1">' +

            '<title>' +
                escape(title) +
                ' | SSC247.COM' +
            '</title>' +

            '<meta name="description" content="' +
                escape($('description').value || title) +
            '">' +

            '<link rel="canonical" href="' +
                escape(canonical) +
            '">' +

            '<link rel="stylesheet" href="../style.css">' +

            '</head>' +
            '<body>' +

            '<main class="page">' +

            '<a href="../">← SSC247.COM</a>' +

            '<article class="viewer-box">' +

            '<h1>' +
                escape(title) +
            '</h1>' +

            body.split(/\n\s*\n/).map(
                p => '<p style="white-space:pre-wrap">' +
                    escape(p) +
                    '</p>'
            ).join('') +

            '</article>' +
            '</main>' +
            '</body>' +
            '</html>';

        download(
            path.split('/').pop(),
            html,
            'text/html;charset=utf-8'
        );

        $('editor-msg').textContent =
            'HTML exported. Save entry locally, then export posts.json and upload both to preview branch.';
    };

    // IMPORT EXISTING JSON

    $('import').onchange = async e => {
        let f = e.target.files[0];

        if (!f) return;

        try {
            let list = JSON.parse(await f.text());

            merge(list);

            ready = true;
            edits++;

            status(
                'Index imported and merged. Verify this is the full catalog before export.'
            );

            render();

        } catch (err) {
            status(err.message);
        }

        e.target.value = '';
    };

    // EVENT LISTENERS

    $('filter').oninput = render;
    $('reset').onclick = reset;
    $('reload').onclick = reload;

    reload();

})();
