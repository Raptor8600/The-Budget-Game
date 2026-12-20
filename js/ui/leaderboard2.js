/* Local leaderboard, part 2: only the lives in your save files.
   Every life gets a LIFE RECEIPT: a set of titles earned by how it went (Billionaire, American Dream,
   Bachelor, Rags to riches, Born lucky...), its tax bracket, and a LUCK score (genes + the family you
   were born into + any inheritance). Boards rank your saved lives: richest, luckiest, unluckiest, most
   kids, most divorces, highest income, happiest, and more. Deleting a save takes it off the board. */
(function (BG) {
    const D = BG.data, U = BG.util, R = BG.rules, V = BG.views, LB = BG.leaderboard;
    const { card, esc } = V.helpers;
    const age = (s) => U.age(s.month, s);

    // ---- Luck (0-100) ---------------------------------------------------------------------------------
    const ORIGIN = { poverty: -12, working: -6, middle: 0, upper: 5, wealthy: 10, dynasty: 15 };
    LB.luckParts = (s) => {
        const g = s.genes || {}, out = [];
        const risks = Object.values(g.risk || {}), avg = risks.length ? risks.reduce((a, b) => a + b, 0) / risks.length : 1;
        if (g.looks) out.push(['🧬 Looks', Math.round(g.looks * 15)]);
        if (g.longevity) out.push(['🧬 Longevity', Math.round(g.longevity * 12)]);
        if (risks.length) out.push(['🧬 Health risks', Math.round((1 - avg) * 20)]);
        const o = s.family && s.family.bracket || s.originBracket;
        if (o && ORIGIN[o]) out.push([`${D.FAMILY_BRACKETS[o] ? D.FAMILY_BRACKETS[o].icon : '🏠'} Born ${D.FAMILY_BRACKETS[o] ? D.FAMILY_BRACKETS[o].name.toLowerCase() : o}`, ORIGIN[o]]);
        if (s.perks && s.perks.heir) out.push(['🗝️ Inheritance', 8]);
        return out.filter(p => p[1]);
    };
    LB.luck = (s) => Math.round(U.clamp(50 + LB.luckParts(s).reduce((a, p) => a + p[1], 0), 0, 100));

    // ---- Titles (the life receipt) ---------------------------------------------------------------------
    LB.titles = (s) => {
        const t = [], nw = safeNW(s), a = age(s), kids = (s.children || []).filter(c => !c.relinquished).length;
        const married = s.partner && s.partner.status === 'married', everMarried = married || (s.divorceCount || 0) > 0 || s.widowed;
        const g = s.identity && s.identity.gender, origin = s.family && s.family.bracket, luck = LB.luck(s);
        const P = s.politics || {}, held = P.office ? [P.office, ...(P.history || [])] : (P.history || []);
        if (nw >= 1e9) t.push(['💎', 'Billionaire']); else if (nw >= 1e8) t.push(['🤑', 'Super rich']); else if (nw >= 1e7) t.push(['🛥️', 'Decamillionaire']); else if (nw >= 1e6) t.push(['💰', 'Millionaire']); else if (nw < 0) t.push(['📉', 'In the red']);
        if (married && kids >= 2 && nw >= 250000 && (s.happiness || 0) >= 60) t.push(['🏡', 'American Dream (white picket fence)']);
        if (!everMarried && a >= 40 && s.stage === 'adult') t.push(['🥂', ['Male', 'Trans FTM'].includes(g) ? 'Lifelong bachelor' : ['Female', 'Trans MTF'].includes(g) ? 'Lifelong bachelorette' : 'Happily unattached']);
        if ((s.divorceCount || 0) >= 3) t.push(['💔', `Serial divorcé (${s.divorceCount} divorces)`]);
        if (kids >= 5) t.push(['👨‍👩‍👧‍👦', `Big family (${kids} kids)`]); else if (!kids && a >= 50) t.push(['🧳', 'Child-free']);
        if (['poverty', 'working'].includes(origin) && nw >= 1e6) t.push(['🚀', 'Rags to riches']);
        if (['wealthy', 'dynasty'].includes(origin) && nw < 50000 && s.stage === 'adult' && a >= 30) t.push(['🫗', 'Blew the family fortune']);
        if (luck >= 75) t.push(['🍀', 'Born lucky']); else if (luck <= 25) t.push(['🌧️', 'Dealt a rough hand']);
        if ((s.fame || 0) >= 70) t.push(['🌟', 'Celebrity']);
        if (held.includes('president')) t.push(['🇺🇸', 'President']); else if (held.length) t.push(['🏛️', 'Politician']);
        if (P.banned) t.push(['🚨', 'Convicted']);
        if ((s.totalDonated || 0) >= 1e6) t.push(['🎗️', 'Philanthropist']);
        if ((s.venture && s.venture.stage >= 5) || (s.holdings || []).length) t.push(['🏢', 'Built a company']);
        if (s.upgrades && s.upgrades.phd) t.push(['🎓', 'Doctorate']);
        if (a >= 100) t.push(['🎂', 'Centenarian']); else if (s.dead && a < 40) t.push(['🕯️', 'Gone too soon']);
        if (s.dynasty && s.dynasty.generation >= 3) t.push(['👑', `Dynasty (generation ${s.dynasty.generation})`]);
        if ((s.happiness || 0) >= 85) t.push(['😄', 'Lived happily']);
        if ((s.trophies || []).some(x => x.id === 'yacht')) t.push(['🛥️', 'Yacht owner']);
        return t;
    };
    function safeNW(s) { try { return Math.round(R.netWorth(s)); } catch { return 0; } }
    LB.bracket = (s) => {
        const income = Math.max(0, (s.income || 0) * 12 + (s.lastTax && s.lastTax.ordinary > 0 ? s.lastTax.ordinary : 0));
        return { income, rate: income > 0 ? R.marginalRate(income) : 0 };
    };

    // ---- Stats for one life -------------------------------------------------------------------------------
    LB.stats = (s) => {
        const b = LB.bracket(s);
        return {
            v: 2, name: `${s.player.first} ${s.player.last}`, family: s.dynasty ? s.dynasty.name : s.player.last, avatar: s.avatar,
            age: age(s), nw: safeNW(s), kids: (s.children || []).filter(c => !c.relinquished).length, grand: BG.heritage ? BG.heritage.grandkids(s) : 0,
            fame: Math.round(s.fame || 0), dead: !!s.dead, luck: LB.luck(s), luckParts: LB.luckParts(s), titles: LB.titles(s), income: b.income, rate: b.rate,
            divorces: s.divorceCount || 0, happiness: Math.round(s.happiness || 0), gen: s.dynasty ? s.dynasty.generation : 1, stage: s.stage || 'adult'
        };
    };
    const record = LB.record;
    LB.record = (s) => {
        record(s);
        if (!s || !s.started || !s.slotId) return;
        const meta = BG.state.meta(), rec = meta.records = meta.records || { trees: {}, lives: {} };
        const prev = rec.lives[s.slotId] || {}, st = LB.stats(s);
        rec.lives[s.slotId] = { ...prev, ...st, nw: Math.max(prev.nw ?? -Infinity, st.nw), age: Math.max(prev.age || 0, st.age), kids: Math.max(prev.kids || 0, st.kids), grand: Math.max(prev.grand || 0, st.grand), fame: Math.max(prev.fame || 0, st.fame), updated: Date.now() };
        BG.state.saveMeta(meta);
    };
    // Lives saved before this update: read their saves once to fill in the new stats.
    LB.backfill = () => {
        const meta = BG.state.meta(), rec = meta.records = meta.records || { trees: {}, lives: {} };
        let changed = false;
        for (const x of BG.state.slots().list) {
            if (rec.lives[x.id] && rec.lives[x.id].v === 2) continue;
            const s = BG.state.readSlot(x.id);
            if (!s) continue;
            rec.lives[x.id] = { ...(rec.lives[x.id] || {}), ...LB.stats(s), updated: x.updated || Date.now() };
            changed = true;
        }
        if (changed) BG.state.saveMeta(meta);
        return rec;
    };

    // ---- Boards ---------------------------------------------------------------------------------------------
    LB.saved = () => {
        const rec = LB.backfill(), ids = new Set(BG.state.slots().list.map(x => x.id));
        return Object.entries(rec.lives).filter(([id, x]) => ids.has(id) && x.v === 2).map(([id, x]) => ({ id, ...x }));
    };
    LB.localBoards = () => {
        const L = LB.saved(), top = (key, n = 5, dir = -1, min = -Infinity) => L.filter(x => (x[key] ?? -Infinity) > min).sort((a, b) => dir * ((a[key] ?? 0) - (b[key] ?? 0))).slice(0, n);
        return {
            lives: L, rich: top('nw', 5, -1, 0), luck: top('luck').filter(x => x.luck >= 50), unlucky: top('luck', 5, 1).filter(x => x.luck < 50), kids: top('kids', 5, -1, 0), divorce: top('divorces', 5, -1, 0),
            income: top('income', 5, -1, 0), happy: top('happiness'), old: top('age'), fame: top('fame', 5, -1, 0), grand: top('grand', 5, -1, 0)
        };
    };
    const medal = (i) => ['🥇', '🥈', '🥉', '4.', '5.'][i];
    const row = (i, x, value, sub) => `<li class="lb-row"><span class="lb-rank">${medal(i)}</span>${x.avatar ? U.avatar(x.avatar, { age: x.age }) : ''}<span class="lb-name">${esc(x.name)}${sub ? `<small>${sub}</small>` : ''}</span><b>${value}</b></li>`;
    const list = (title, items, fmt) => `<div class="lb-board"><h4 class="sub">${title}</h4>${items.length ? `<ol class="lb">${items.map(fmt).join('')}</ol>` : '<p class="muted small">Nobody yet.</p>'}</div>`;
    LB.receipt = (x) => `<div class="receipt"><div class="receipt-head">${x.avatar ? U.avatar(x.avatar, { age: x.age }) : ''}<div><strong>${esc(x.name)}</strong><small>${x.dead ? '🕊️ ' : ''}Age ${x.age} · ${U.short(x.nw)} · ${x.kids} kid${x.kids === 1 ? '' : 's'}${x.gen > 1 ? ` · gen ${x.gen}` : ''}</small></div></div>
        <div class="receipt-lines"><span>🧾 ${x.rate ? `${Math.round(x.rate * 100)}% tax bracket (${U.short(x.income)}/yr)` : 'No taxable income'}</span><span>🍀 Luck ${x.luck}/100${x.luckParts && x.luckParts.length ? ` <small class="muted">(${x.luckParts.map(([l, v]) => `${l} ${v > 0 ? '+' : ''}${v}`).join(', ')})</small>` : ''}</span></div>
        <div class="receipt-titles">${(x.titles || []).map(([i, l]) => `<span class="pill">${i} ${esc(l)}</span>`).join('') || '<small class="muted">No titles yet. Keep living.</small>'}</div></div>`;
    V.localBoard = (s) => {
        const b = LB.localBoards();
        if (!b.lives.length) return '';
        const recent = b.lives.slice().sort((a, c) => (c.updated || 0) - (a.updated || 0));
        const receipts = recent.slice(0, 4).map(LB.receipt).join(''), more = recent.slice(4).map(LB.receipt).join('');
        return card('🏆 Your saved lives', `<p class="muted small">Only the ${b.lives.length} li${b.lives.length === 1 ? 'fe' : 'ves'} in your save files. Delete a save and it leaves the board.</p>
            <div class="lb-grid">
            ${list('🌳 Longest family tree', LB.boards().trees.filter(t => b.lives.some(x => x.family === t.name)), (t, i) => `<li class="lb-row"><span class="lb-rank">${medal(i)}</span>${t.avatar ? U.avatar(t.avatar) : ''}<span class="lb-name">The ${esc(t.name)} family<small>${t.members.length} played · founded by ${esc(t.founder)}</small></span><b>${t.gens} gen${t.gens > 1 ? 's' : ''}</b></li>`)}
            ${list('💰 Richest', b.rich, (x, i) => row(i, x, U.short(x.nw)))}
            ${list('🍀 Luckiest', b.luck, (x, i) => row(i, x, x.luck, x.luckParts && x.luckParts[0] ? x.luckParts.slice().sort((p, q) => q[1] - p[1])[0][0] : ''))}
            ${list('🌧️ Least lucky', b.unlucky, (x, i) => row(i, x, x.luck, x.luckParts && x.luckParts[0] ? x.luckParts.slice().sort((p, q) => p[1] - q[1])[0][0] : ''))}
            ${list('👨‍👩‍👧‍👦 Most kids', b.kids, (x, i) => row(i, x, x.kids))}
            ${list('🧾 Highest income', b.income, (x, i) => row(i, x, `${U.short(x.income)}/yr`, `${Math.round(x.rate * 100)}% bracket`))}
            ${list('😄 Happiest', b.happy, (x, i) => row(i, x, `${x.happiness}%`))}
            ${list('🎂 Longest life', b.old, (x, i) => row(i, x, x.age, x.dead ? 'passed away' : 'still going'))}
            ${list('💔 Most divorces', b.divorce, (x, i) => row(i, x, x.divorces))}
            ${list('🌟 Most famous', b.fame, (x, i) => row(i, x, x.fame))}
            </div>
            <h4 class="sub">🧾 Life receipts</h4><div class="receipts">${receipts}</div>${more ? `<details class="club-details"><summary>Show ${recent.length - 4} more</summary><div class="receipts">${more}</div></details>` : ''}`);
    };
    // Replaces the old all-time board (V.trophies calls V.leaderboard).
    V.leaderboard = (s) => V.localBoard(s);
})(window.BG = window.BG || {});
