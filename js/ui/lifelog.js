/* The life log lives behind a button in the top bar (on every tab) and opens in a popup:
   every remembered event, grouped by age, with good/bad filters and a search box. */
(function (BG) {
    const U = BG.util, V = BG.views;
    const esc = U.esc;
    const LL = BG.lifelog = {};
    const ageAt = (s, month) => Math.max(0, Math.floor(U.age(s.month, s) - (s.month - month) / 12));
    LL.body = (s) => {
        const log = s.log || [];
        if (!log.length) return '<p class="empty">Nothing has happened yet. Press <strong>Next month</strong> to begin.</p>';
        const groups = [];
        for (const l of log) { const a = ageAt(s, l.month); let g = groups[groups.length - 1]; if (!g || g.age !== a) groups.push(g = { age: a, items: [] }); g.items.push(l); }
        const count = (t) => log.filter(l => l.tone === t).length;
        return `<div class="ll-tools"><div class="radio-row ll-filters">${[['all', `All (${log.length})`], ['good', `😊 Good (${count('good')})`], ['bad', `😟 Bad (${count('bad')})`], ['info', `ℹ️ Other (${log.length - count('good') - count('bad')})`]].map(([v, l], i) => `<label class="radio-chip"><input type="radio" name="ll-filter" value="${v}" ${i ? '' : 'checked'}><span>${l}</span></label>`).join('')}</div>
            <input type="search" class="ll-search" placeholder="Search the log…" aria-label="Search the log"></div>
            <div class="ll-list">${groups.map(g => `<section class="ll-group"><h4 class="sub">Age ${g.age}</h4><ul class="log">${g.items.map(l => `<li class="tone-${l.tone || 'info'}" data-tone="${l.tone === 'good' || l.tone === 'bad' ? l.tone : 'info'}"><span class="log-m">M${l.month}</span><div><strong>${esc(l.title)}</strong>${l.text ? ` <span>${esc(l.text)}</span>` : ''}</div></li>`).join('')}</ul></section>`).join('')}</div>
            <p class="ll-none empty" hidden>Nothing matches.</p><small class="muted">The log keeps your last ${log.length >= 80 ? 80 : log.length} events.</small>`;
    };
    LL.open = (s) => BG.ui.dialog({
        title: '📰 Life log', eyebrow: `${s.player.first} ${s.player.last} · age ${U.age(s.month, s)}`, wide: true, dismissValue: 'close',
        body: LL.body(s), buttons: [{ label: 'Close', value: 'close', kind: 'primary' }],
        onOpen: (dlg) => {
            const apply = () => {
                const tone = (dlg.querySelector('input[name="ll-filter"]:checked') || {}).value || 'all', q = ((dlg.querySelector('.ll-search') || {}).value || '').trim().toLowerCase();
                let shown = 0;
                dlg.querySelectorAll('.ll-group').forEach(g => { let n = 0; g.querySelectorAll('li').forEach(li => { const ok = (tone === 'all' || li.dataset.tone === tone) && (!q || li.textContent.toLowerCase().includes(q)); li.hidden = !ok; if (ok) n++; }); g.hidden = !n; shown += n; });
                const none = dlg.querySelector('.ll-none'); if (none) none.hidden = shown > 0;
            };
            dlg.addEventListener('change', apply); dlg.addEventListener('input', apply);
            // Enter in the search box shouldn't close the popup.
            const q = dlg.querySelector('.ll-search'); if (q) q.addEventListener('keydown', (e) => { if (e.key === 'Enter') e.preventDefault(); });
        }
    });
    LL.button = (s) => `<button type="button" class="btn sm ghost ll-btn" data-action="life-log" title="Open your life log" aria-label="Open your life log">📰<span class="ll-label"> Life log</span>${s.log && s.log.length ? ` <small>${s.log.length}</small>` : ''}</button>`;
    if (BG.actions && BG.actions.add) BG.actions.add('life-log', () => { const s = BG.state.current; if (s) LL.open(s); });
})(window.BG = window.BG || {});
