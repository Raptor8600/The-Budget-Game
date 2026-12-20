/* Boot, rendering, tabs, theme, play timer and input wiring. Loaded last. */
(function (BG) {
    const D = BG.data, U = BG.util, V = BG.views, ui = BG.ui;
    const TABS = [
        { id: 'home', label: 'Home', icon: '🏡' },
        { id: 'money', label: 'Money', icon: '🏦' },
        { id: 'invest', label: 'Invest', icon: '📈' },
        { id: 'work', label: 'Work', icon: '💼' },
        { id: 'hustle', label: 'Hustle', icon: '🚀' },
        { id: 'life', label: 'Life', icon: '❤️' },
        { id: 'society', label: 'Society', icon: '🥂' },
        { id: 'trophies', label: 'Trophies', icon: '🏆' },
        { id: 'settings', label: 'Settings', icon: '⚙️' }
    ];
    const KID_TABS = [
        { id: 'home', label: 'Home', icon: '🧸' },
        { id: 'family', label: 'Family', icon: '👪' },
        { id: 'school', label: 'School', icon: '📚' },
        { id: 'jobs', label: 'Jobs & shop', icon: '💼', minAge: 6 },
        { id: 'trophies', label: 'Trophies', icon: '🏆' },
        { id: 'settings', label: 'Settings', icon: '⚙️' }
    ];
    const COLLEGE_TABS = [
        { id: 'home', label: 'Home', icon: '🏡' },
        { id: 'college', label: 'College', icon: '🎓' },
        { id: 'family', label: 'Family', icon: '👪' },
        { id: 'money', label: 'Money', icon: '🏦' },
        { id: 'trophies', label: 'Trophies', icon: '🏆' },
        { id: 'settings', label: 'Settings', icon: '⚙️' }
    ];
    // Which buttons you have depends on your age: babies don't see adult tabs, adults lose the kid ones.
    const tabsFor0 = (s) => (s.stage === 'child' ? KID_TABS.filter(t => !t.minAge || U.age(s.month, s) >= t.minAge) : s.stage === 'college' ? COLLEGE_TABS : TABS);
    // Dev mode adds its own tab.
    const tabsFor = (s) => BG.dynasty.isDev() && V.dev ? [...tabsFor0(s), { id: 'dev', label: 'Dev', icon: '🛠️' }] : tabsFor0(s);
    let tab = 'home';
    const el = (id) => document.getElementById(id);

    // Keep typed values in inputs across re-renders (amount boxes, cheat box).
    function snapshotInputs() {
        const vals = {};
        document.querySelectorAll('#view input[id], #view select[id]').forEach(i => { if (!i.dataset.cleared) vals[i.id] = i.value; });
        return vals;
    }
    function restoreInputs(vals) {
        for (const [id, v] of Object.entries(vals)) { const i = el(id); if (i && v !== '' && i.type !== 'radio') i.value = v; }
    }

    // Collapsible sections (<details>) stay the way you left them when the screen redraws after a click.
    // Each one is identified by its tab, its card's title and its own title (numbers like "(3 on)" ignored).
    const detailsKey = (d, n) => {
        const norm = (x) => (x || '').replace(/\([^)]*\)/g, '').replace(/[\d$,.%]+/g, '').replace(/\s+/g, ' ').trim();
        const sum = d.querySelector(':scope > summary'), card = d.closest('.card'), head = card && card.querySelector('h2, h3, .card-title');
        return `${tab}|${norm(head && head.textContent)}|${norm(sum && sum.textContent)}|${n}`;
    };
    const keyedDetails = () => {
        const seen = {}, out = [];
        document.querySelectorAll('#view details, #side details').forEach(d => { if (d.hasAttribute('data-ns-how')) return; const k = detailsKey(d, 0); seen[k] = (seen[k] || 0) + 1; out.push([d, k + seen[k]]); });
        return out;
    };
    let drawnTab = null; // the tab currently on screen (only its sections are carried over)
    function snapshotDetails() { const m = {}; if (drawnTab !== tab) return m; for (const [d, k] of keyedDetails()) m[k] = d.open; return m; }
    function restoreDetails(m) { for (const [d, k] of keyedDetails()) if (k in m && d.open !== m[k]) d.open = m[k]; }

    ui.render = () => {
        const s = BG.state.current;
        document.body.classList.toggle('setup-mode', !s.started);
        if (!s.started) {
            el('view').innerHTML = V.setup();
            el('statbar').innerHTML = '';
            el('side').innerHTML = '';
            el('tabs').innerHTML = '';
            el('top-meta').innerHTML = '';
            el('mobile-next').innerHTML = '';
            return;
        }
        const keep = snapshotInputs(), openNow = snapshotDetails();
        const m = D.MODES[s.mode];
        el('top-meta').innerHTML = `<span class="chip-mode" style="--mode:${m.color}">${m.label}</span>${BG.lifelog ? BG.lifelog.button(s) : ''}<span class="meta-month">Month ${s.month} · Age ${U.age(s.month, s)}</span><span class="meta-time" id="play-timer" title="Time played this life">⏱ ${U.time(s.playTime)}</span>`;
        el('statbar').innerHTML = V.statbar(s);
        const badges = { work: s.jobOffers.length + s.bizDeals.length, life: (s.pendingVet ? 1 : 0) + s.prompts.length, hustle: s.venture && (s.venture.termSheet || s.venture.offer || s.venture.cash < 0) ? 1 : 0 };
        const tabs = tabsFor(s);
        if (!tabs.some(t => t.id === tab)) tab = 'home';
        el('tabs').innerHTML = tabs.map(t => `<button type="button" role="tab" class="tab ${t.id === tab ? 'on' : ''}" aria-selected="${t.id === tab}" data-action="tab" data-arg="${t.id}"><span aria-hidden="true">${t.icon}</span> ${t.label}${badges[t.id] ? `<i class="badge">${badges[t.id]}</i>` : ''}</button>`).join('');
        V.noFold = tab === 'settings';
        el('view').innerHTML = (V.foldBar && !V.noFold ? V.foldBar() : '') + V[tab](s);
        V.noFold = false;
        el('side').innerHTML = V.side(s);
        const blocked = BG.month.blocker(s);
        el('mobile-next').innerHTML = `<button type="button" class="btn primary lg block" data-action="next-month" ${blocked ? 'disabled' : ''}>Next month → <small>${U.money(BG.rules.budget(s).net, { plus: true })}</small></button>`;
        restoreInputs(keep);
        restoreDetails(openNow);
        drawnTab = tab;
        if (V.refreshFolds) V.refreshFolds();
    };

    // Live preview for avatar pickers (setup screen and hair salon).
    ui.updateAvatarPreview = (root, prefix = '') => {
        const get = (n) => { const i = root.querySelector(`input[name="${prefix}${n}"]:checked`); return i ? i.value : undefined; };
        const prev = root.querySelector(`#${prefix}avatar-preview`);
        const av = { base: get('base'), hair: get('hair'), tone: Number(get('tone')) || 0 };
        if (prev) prev.textContent = U.avatar(av);
        // Each chip previews itself with your other choices applied.
        root.querySelectorAll('.avatar-picker i.em').forEach(el => { el.textContent = U.avatar({ ...av, [el.dataset.k]: el.dataset.k === 'tone' ? Number(el.dataset.v) : el.dataset.v, hair: el.dataset.k === 'tone' ? undefined : el.dataset.k === 'hair' ? el.dataset.v : av.hair }); });
    };

    ui.setTab = (id) => {
        if (!V[id] || id === 'setup') return;
        tab = id;
        ui.render();
        const top = el('view').getBoundingClientRect().top;
        if (top < 0) window.scrollBy({ top: top - 72 });
    };

    ui.toggleTheme = () => {
        const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
        document.documentElement.dataset.theme = next;
        document.documentElement.style.colorScheme = next;
        document.documentElement.style.backgroundColor = next === 'dark' ? '#0e0c18' : '';
        BG.state.setTheme(next);
        el('theme-toggle').textContent = next === 'dark' ? '☀️' : '🌙';
    };

    ui.showVictory = () => {
        const s = BG.state.current;
        const inf = s.mode === 'infinite';
        ui.dialog({
            tone: 'victory', eyebrow: inf ? 'Infinite mode' : `${D.MODES[s.mode].label} mode`,
            title: inf ? '🌟 The Immortal Legend' : '🏆 Financial freedom!',
            body: inf
                ? "<p>You reached age 99 in Infinite Mode. You've conquered the game's greatest challenge. Go brag about it!</p>"
                : `<p>You reached ${U.money(s.goal)} in net worth while staying happy, at age ${U.age(s.month)}. You win!</p><p class="muted">Keep playing this life as long as you like, or start a fresh one.</p>`,
            dismissValue: 'continue',
            buttons: [{ label: 'Start a new life', value: 'new' }, { label: 'Keep playing', value: 'continue', kind: 'primary' }]
        }).then(r => {
            if (r.value === 'new') { BG.state.resetLife(); ui.render(); }
        });
    };

    function boot() {
        const theme = BG.state.theme();
        document.documentElement.dataset.theme = theme;
        el('theme-toggle').textContent = theme === 'dark' ? '☀️' : '🌙';

        BG.state.load();
        ui.render();
        // Questions left open when the page was closed.
        if (BG.state.current.started && BG.state.current.prompts.length) setTimeout(() => ui.showAllPrompts(), 400);

        // One click handler for the whole app.
        document.addEventListener('click', (e) => {
            const fill = e.target.closest('[data-fill]');
            if (fill) { const input = el(fill.dataset.fill); if (input) { input.value = fill.dataset.value; input.focus(); } return; }
            const b = e.target.closest('[data-action]');
            if (!b || b.disabled) return;
            if (b.closest('dialog') && b.dataset.action !== 'look-random') return;
            BG.actions.run(b.dataset.action, b.dataset.arg);
        });

        document.addEventListener('change', (e) => {
            const f = e.target.closest('#setup-form');
            if (f) ui.updateAvatarPreview(f);
        });

        document.addEventListener('submit', (e) => {
            if (e.target.id !== 'setup-form') return;
            e.preventDefault();
            BG.actions.startLife(Object.fromEntries(new FormData(e.target)));
        });

        // Enter in an amount box triggers the obvious button.
        document.addEventListener('keydown', (e) => {
            if (ui.isDialogOpen()) return;
            if (e.key === 'Enter' && e.target.matches('#transfer-amt')) { e.preventDefault(); BG.actions.run('deposit'); }
            if (e.key === 'Enter' && e.target.matches('#cheat-input')) { e.preventDefault(); BG.actions.run('cheat'); }
            if (e.key === 'Enter' && e.target.matches('#give-amt')) { e.preventDefault(); BG.actions.run('donate'); }
            if ((e.key === 'n' || e.key === 'N') && !e.target.matches('input, select, textarea') && !e.ctrlKey && !e.metaKey && !e.altKey && !e.repeat) {
                e.preventDefault();
                if (BG.state.current.started) BG.actions.run('next-month');
            }
        });

        // Play timer: counts only while the tab is visible and a life is running.
        setInterval(() => {
            const s = BG.state.current;
            if (!s.started || document.hidden) return;
            s.playTime++;
            const t = el('play-timer');
            if (t) t.textContent = `⏱ ${U.time(s.playTime)}`;
            if (s.playTime % 30 === 0) BG.state.save();
            if (s.playTime === 8 * 3600) BG.game.commit();
        }, 1000);
        window.addEventListener('beforeunload', () => BG.state.save());
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();
})(window.BG = window.BG || {});
