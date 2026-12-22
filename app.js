JavaScript

'use strict';

(() => {
    const $ = id => document.getElementById(id);

    const node = (tag, cls, text) => {
        const e = document.createElement(tag);
        if (cls) e.className = cls;
        if (text !== undefined) e.textContent = String(text);
        return e;
    };

    const defaults = [
        'All', 'Police', 'TGPSC', 'SSC',
        'RRB', 'PDFs', 'Mock Tests', 'Current Affairs'
    ];

    const icons = {
        'All': '📚',
        'Police': '👮',
        'TGPSC': '🏛️',
        'SSC': '🎓',
        'RRB': '🚆',
        'PDFs': '📕',
        'Mock Tests': '📝',
        'Current Affairs': '📰'
    };

    let data = [];
    let filters = [...defaults];
    let category = 'All';
    let limit = 12;
    let source = 'repository';
    let timer = null;
    let practiceStarted = false;

    const normalize = s => String(s ?? '')
        .normalize('NFC')
        .toLocaleLowerCase()
        .trim();

    // THEME SETTINGS

    function storage(k, v) {
        try {
            if (v !== undefined) {
                localStorage.setItem(k, v);
            } else {
                return localStorage.getItem(k);
            }
        } catch {}
        return null;
    }

    function theme() {
        let dark = storage('ssc247_dark_mode') === '1';

        document.documentElement.dataset.theme =
            dark ? 'dark' : 'light';

        $('theme').textContent =
            dark ? '☀ Light' : '☾ Dark';
    }

    $('theme').addEventListener('click', () => {
        storage(
            'ssc247_dark_mode',
            document.documentElement.dataset.theme === 'dark'
                ? '0' : '1'
        );
        theme();
    });

    theme();

    // SAFE PATH VALIDATION

    function safePath(path) {
        if (
            typeof path !== 'string' ||
            !/^Post\//i.test(path) ||
            /[\\?#\u0000-\u001f]/.test(path) ||
            path.split('/').some(
                s => !s || s === '.' || s === '..'
            ) ||
            !/\.(?:html?|pdf)$/i.test(path)
        ) return null;

        return path.split('/')
            .map(encodeURIComponent)
            .join('/');
    }

    // JSON DATA LOADER

    async function readJson(name) {
        try {
            const r = await fetch(name, {
                cache: 'no-cache'
            });

            if (!r.ok) return null;

            return await r.json();
        } catch {
            return null;
        }
    }

    // AUTOMATIC CATEGORY DETECTION

    function categories(p) {
        const set = new Set(
            Array.isArray(p.sections)
                ? p.sections.filter(s => typeof s === 'string')
                : []
        );

        const s = normalize([
            p.title, p.path, p.folder, ...set
        ].join(' '));

        if (/police|constable|tslprb|tgslprb|\bsi\b|పోలీస్/.test(s))
            set.add('Police');

        if (/tgpsc|\baso\b|mpso|telangana history|తెలంగాణ చరిత్ర/.test(s))
            set.add('TGPSC');

        if (/\bssc\b|\bcgl\b|\bchsl\b/.test(s))
            set.add('SSC');

        if (/\brrb\b|\bntpc\b|railway/.test(s))
            set.add('RRB');

        if (
            p.postType === 'pdf' ||
            /\.pdf$/i.test(p.path || '') ||
            /\bpdfs?\b/.test(s)
        ) set.add('PDFs');

        if (
            p.postType === 'exam' ||
            /mock|model paper|practice paper|cbt portal/.test(s)
        ) set.add('Mock Tests');

        if (/current.affairs|కరెంట్ అఫైర్స్/.test(s))
            set.add('Current Affairs');

        return [...set].filter(
            s => normalize(s) !== 'admin' &&
                 normalize(s) !== 'home'
        );
    }

    // LOAD EXISTING POSTS

    async function load() {
        let [old, extra, settings] = await Promise.all(
            [
                'posts.json',
                'post.json',
                'ssc247_data.json'
            ].map(readJson)
        );

        settings = settings && typeof settings === 'object'
            ? settings : {};

        if (!Array.isArray(old)) {
            old = window.SSC247_FALLBACK || [];
            source = 'fallback';
        }

        let map = new Map();

        for (
            const p of [
                ...old,
                ...(Array.isArray(extra) ? extra : [])
            ]
        ) {
            if (!p || !safePath(p.path)) continue;

            let m = settings.ghPostMeta?.[p.path] || {};

            let item = {
                ...p,
                ...m,
                path: p.path,
                title: m.customTitle ||
                    p.title ||
                    p.path.split('/').pop(),
                link: safePath(p.path)
            };

            if (item.visibility === 'private') continue;

            item.categories = categories(item);

            map.set(item.path, item);
        }

        for (
            const p of Array.isArray(settings.posts)
                ? settings.posts : []
        ) {
            if (
                !p ||
                p.visibility === 'private' ||
                !p.title
            ) continue;

            let item = {
                ...p,
                local: true
            };

            item.categories = categories(item);

            map.set(
                'local:' + String(p.uid || p.title),
                item
            );
        }

        data = [...map.values()];

        filters = [...new Set([
            ...defaults,
            ...(Array.isArray(settings.slides)
                ? settings.slides
                    .map(s => s.name)
                    .filter(s =>
                        typeof s === 'string' &&
                        !['home', 'admin', 'all']
                            .includes(normalize(s))
                    )
                : []),
            ...data.flatMap(p => p.categories)
        ])];

        $('count').textContent = data.length;

        const q = new URLSearchParams(location.search);
        let legacy = q.get('s');

        let requested = q.get('category') || (
            legacy
                ? filters.find(f =>
                    normalize(f)
                        .replace(/[^\p{L}\p{N}]+/gu, '-') === legacy
                )
                : null
        );

        if (filters.includes(requested)) {
            category = requested;
        }

        render();

        if (q.get('practice') === '1') {
            openPractice();
        } else if (q.has('item')) {
            const p = data.find(p =>
                p.local &&
                normalize(p.title)
                    .replace(/[^\p{L}\p{N}]+/gu, '-') === q.get('item')
            );

            if (p) openLocal(p);
        }
    }

    // CATEGORY BUTTONS

    function renderCategories() {
        let box = $('categories');

        box.replaceChildren();

        for (const c of filters) {
            let b = node('button', 'category');

            b.type = 'button';

            b.setAttribute(
                'aria-pressed',
                String(c === category)
            );

            b.append(
                node('span', '', icons[c] || '📂'),
                document.createTextNode(c)
            );

            b.onclick = () => choose(c);

            box.append(b);
        }

        document.querySelectorAll('[data-filter]')
            .forEach(a => {
                let active = a.dataset.filter === category;

                a.classList.toggle('active', active);

                if (active)
                    a.setAttribute('aria-current', 'page');
                else
                    a.removeAttribute('aria-current');
            });
    }

    function showBrowse() {
        if (timer) {
            clearInterval(timer);
            timer = null;
        }

        practiceStarted = false;

        $('browse').hidden = false;
        $('reader').hidden = true;
        $('practice').hidden = true;
    }

    function choose(c) {
        category = c;
        limit = 12;

        showBrowse();

        try {
            const u = new URL(location.href);
            u.search = '';

            if (c !== 'All') {
                u.searchParams.set('category', c);
            }

            history.replaceState(null, '', u);
        } catch {}

        render();
    }

    // SEARCH AND POST CARDS

    function render() {
        renderCategories();

        let q = normalize($('search').value);

        let rows = data.filter(p =>
            (
                category === 'All' ||
                p.categories.includes(category)
            ) &&
            (
                !q ||
                normalize([
                    p.title,
                    p.path,
                    p.description,
                    ...p.categories
                ].join(' ')).includes(q)
            )
        );

        rows.sort((a, b) =>
            $('sort').value === 'az'
                ? String(a.title).localeCompare(String(b.title))
                : Number(!!b.pinned) - Number(!!a.pinned) ||
                  Number(!!b.trending) - Number(!!a.trending) ||
                  Number(b.updatedAt || 0) - Number(a.updatedAt || 0)
        );

        $('section-title').textContent =
            category === 'All'
                ? 'Latest Study Materials'
                : category;

        $('status').textContent =
            `${rows.length} results` +
            (
                source === 'fallback'
                    ? ' · Offline catalog preview'
                    : ''
            );

        $('posts').replaceChildren();

        for (const p of rows.slice(0, limit)) {
            let card = node('article', 'post-card');

            card.append(
                node(
                    'span',
                    'badge',
                    p.categories.slice(0, 2).join(' · ') ||
                    'Study Material'
                ),
                node('h3', '', p.title)
            );

            if (p.description) {
                card.append(
                    node('p', 'muted', p.description)
                );
            }

            let footer = node('div', 'post-footer');
            let link;

            if (p.local || /\.pdf$/i.test(p.path || '')) {
                link = node(
                    'button',
                    'primary',
                    p.local ? 'Read now →' : 'PDF preview →'
                );

                link.type = 'button';

                link.onclick = () =>
                    p.local ? openLocal(p) : openPDF(p);

            } else {
                link = node(
                    'a',
                    'primary',
                    p.categories.includes('Mock Tests')
                        ? 'Open practice →'
                        : 'Read now →'
                );

                link.href =
                    source === 'fallback' &&
                    location.protocol === 'file:'
                        ? 'https://ssc247.com/' + p.link
                        : p.link;
            }

            footer.append(link);
            card.append(footer);

            $('posts').append(card);
        }

        $('more').hidden = rows.length <= limit;

        if (!rows.length) {
            $('posts').append(
                node(
                    'p',
                    'muted',
                    'No matching materials. Try another keyword or category.'
                )
            );
        }
    }

    // CONTENT VIEWER

    function view(section, title) {
        showBrowse();

        $('browse').hidden = true;

        section.hidden = false;
        section.replaceChildren();

        let back = node(
            'button',
            'outline',
            '← Back to materials'
        );

        back.type = 'button';
        back.onclick = () => choose(category);

        section.append(
            back,
            node('h2', '', title)
        );

        section.scrollIntoView({
            block: 'start'
        });
    }

    // PDF READER

    function openPDF(p) {
        let v = $('reader');

        view(v, p.title);

        let link = node(
            'a',
            'primary',
            'Open / download original PDF'
        );

        link.href = p.link;
        link.target = '_blank';
        link.rel = 'noopener';

        v.append(
            node(
                'p',
                'muted',
                'Your browser controls PDF zoom, page navigation and text search. Scanned PDFs may not have searchable text.'
            ),
            link
        );

        let frame = node('iframe');

        frame.title = p.title;
        frame.src = p.link;

        v.append(frame);
    }

    // LOCAL ARTICLE READER

    function openLocal(p) {
        let v = $('reader');

        view(v, p.title);

        if (p.postType === 'exam' || p.type === 'exam') {
            v.append(
                node(
                    'p',
                    'notice',
                    'Legacy exam content is shown below. Use the original question paper for its answer key.'
                )
            );
        }

        let pre = node('div', 'panel');

        const parsed = new DOMParser().parseFromString(
            String(p.htmlContent || p.content || ''),
            'text/html'
        );

        parsed.querySelectorAll(
            'script,style,iframe,object,embed'
        ).forEach(e => e.remove());

        pre.textContent = parsed.body.textContent || '';
        pre.style.whiteSpace = 'pre-wrap';

        v.append(pre);
    }

    // SAMPLE MOCK TEST QUESTIONS

    const questions = [
        {
            q: 'భారత రాజ్యాంగం అమలులోకి వచ్చిన తేదీ?',
            o: [
                '26 జనవరి 1950',
                '15 ఆగస్టు 1947',
                '26 నవంబర్ 1949',
                '2 అక్టోబర్ 1950'
            ],
            a: 0,
            e: '1950 జనవరి 26న రాజ్యాంగం అమలులోకి వచ్చింది.'
        },
        {
            q: '200లో 25% ఎంత?',
            o: ['25', '40', '50', '75'],
            a: 2,
            e: '200 ÷ 4 = 50.'
        },
        {
            q: 'భారతదేశ రాజధాని ఏది?',
            o: [
                'ముంబై',
                'న్యూఢిల్లీ',
                'హైదరాబాద్',
                'చెన్నై'
            ],
            a: 1,
            e: 'న్యూఢిల్లీ భారతదేశ రాజధాని.'
        }
    ];

    // MOCK TEST ENGINE

    function openPractice() {
        let v = $('practice');

        view(v, 'Free Practice — 3 sample questions');

        v.append(
            node(
                'p',
                'muted',
                'This is a sample test, not an official exam. +1 for correct, −0.25 for wrong.'
            )
        );

        const start = node(
            'button',
            'primary',
            'Start 3-minute test'
        );

        start.type = 'button';
        v.append(start);

        start.onclick = () => {
            start.remove();

            practiceStarted = true;

            let clock = node('p', 'timer', '03:00');
            v.append(clock);

            let form = node('form');

            questions.forEach((q, i) => {
                let field = node('fieldset', 'exam-q-box');

                field.append(
                    node('legend', '', `${i + 1}. ${q.q}`)
                );

                q.o.forEach((o, j) => {
                    let l = node('label', 'exam-opt');
                    let input = node('input');

                    input.type = 'radio';
                    input.name = 'q' + i;
                    input.value = j;

                    l.append(
                        input,
                        document.createTextNode(o)
                    );

                    field.append(l);
                });

                form.append(field);
            });

            let submit = node(
                'button',
                'primary',
                'Submit test'
            );

            submit.type = 'submit';

            form.append(submit);
            v.append(form);

            const deadline = Date.now() + 180000;

            function finish() {
                if (!practiceStarted) return;

                practiceStarted = false;

                clearInterval(timer);
                timer = null;

                let fd = new FormData(form);
                let right = 0;
                let wrong = 0;
                let blank = 0;

                questions.forEach((q, i) => {
                    let a = fd.get('q' + i);

                    if (a === null) blank++;
                    else if (Number(a) === q.a) right++;
                    else wrong++;
                });

                form.remove();
                clock.remove();

                v.append(
                    node(
                        'h3',
                        '',
                        `Score: ${right - .25 * wrong} / ${questions.length}`
                    ),
                    node(
                        'p',
                        '',
                        `Correct: ${right} · Wrong: ${wrong} · Unanswered: ${blank}`
                    )
                );

                questions.forEach((q, i) => {
                    v.append(
                        node(
                            'p',
                            Number(fd.get('q' + i)) === q.a &&
                            fd.has('q' + i)
                                ? 'correct'
                                : 'incorrect',
                            `${i + 1}. ${q.o[q.a]} — ${q.e}`
                        )
                    );
                });

                let print = node(
                    'button',
                    'outline',
                    'Print / Save PDF'
                );

                print.onclick = () => window.print();

                v.append(print);
            }

            form.addEventListener('submit', e => {
                e.preventDefault();
                finish();
            });

            timer = setInterval(() => {
                let seconds = Math.max(
                    0,
                    Math.ceil((deadline - Date.now()) / 1000)
                );

                clock.textContent =
                    String(Math.floor(seconds / 60)).padStart(2, '0') +
                    ':' +
                    String(seconds % 60).padStart(2, '0');

                if (seconds === 0) finish();
            }, 250);
        };
    }

    // EVENT LISTENERS

    $('search').addEventListener('input', () => {
        limit = 12;
        showBrowse();
        render();
    });

    $('clear-search').onclick = () => {
        $('search').value = '';
        choose('All');
        $('search').focus();
    };

    $('sort').onchange = () => {
        limit = 12;
        render();
    };

    $('more').onclick = () => {
        limit += 12;
        render();
    };

    document.querySelectorAll('[data-filter]')
        .forEach(a => {
            a.onclick = e => {
                e.preventDefault();
                choose(a.dataset.filter);
            };
        });

    for (const id of ['practice-link', 'hero-practice']) {
        $(id).onclick = e => {
            e.preventDefault();
            openPractice();
        };
    }

    load().catch(() => {
        $('status').textContent =
            'Unable to load materials. Please reload.';
    });

})();
