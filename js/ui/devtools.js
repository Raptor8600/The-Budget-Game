/* Dev tools, reorganized: their own tab (only in dev mode) with time skips, money, every stat in one form,
   family switches, fame & royalty controls, quick fixes, and the trait/perk toggles. */
(function (BG) {
    const D = BG.data, U = BG.util, G = BG.game, V = BG.views, R = BG.rules;
    const { card, btn, esc } = V.helpers;
    const $ = U.money;
    const dev = () => BG.dynasty.isDev();
    const S = () => BG.state.current;
    const age = (s) => U.age(s.month, s);
    const val = (id) => { const e = typeof document !== 'undefined' && document.getElementById(id); return e ? e.value : undefined; };
    const num = (id) => { const v = val(id); return v === undefined || v === '' ? NaN : Number(v); };
    const DT = BG.devtools = {};

    // ---- Stats: one form for everything ----------------------------------------------------------------
    DT.STATS = [['happiness', '😊 Happiness'], ['stress', '😰 Stress'], ['socialLife', '🫂 Social life'], ['familyHappiness', '🏡 Family happiness'], ['fame', '🌟 Fame'], ['prestige', '🎩 Prestige'], ['publicImage', '📰 Public image'], ['wisdom', '🦉 Wisdom']];
    DT.KID = [['popularity', '🔥 Popularity', 0, 100], ['gpa', '📚 GPA', 0, 4], ['trouble', '😈 Trouble', 0, 100]];
    DT.applyStats = (s, get) => {
        let n = 0;
        for (const [k] of DT.STATS) { const v = get('dev-s-' + k); if (!isNaN(v)) { s[k] = U.clamp(Math.round(v), 0, k === 'wisdom' ? 999 : 100); n++; } }
        if (s.kid) {
            for (const [k, , lo, hi] of DT.KID) { const v = get('dev-k-' + k); if (!isNaN(v)) { s.kid[k] = U.clamp(k === 'gpa' ? Math.round(v * 100) / 100 : Math.round(v), lo, hi); n++; } }
            for (const k of Object.keys(s.kid.skills || {})) { const v = get('dev-sk-' + k); if (!isNaN(v)) { s.kid.skills[k] = U.clamp(Math.round(v), 0, 100); n++; } }
        }
        // Looks: "natural looks" is what your looks drift back to (genes, aging), so set both or it slides back.
        if (BG.kidlife && BG.kidlife.initLooks) {
            BG.kidlife.initLooks(s);
            const base = get('dev-l-base'), cur = get('dev-l-looks');
            if (!isNaN(base)) { s.looksBase = U.clamp(Math.round(base), 5, 95); n++; }
            if (!isNaN(cur)) { s.looks = U.clamp(Math.round(cur), 0, 100); n++; }
        }
        if (s.royalty) { const v = get('dev-r-approval'); if (!isNaN(v)) { s.royalty.approval = U.clamp(Math.round(v), 0, 100); n++; } }
        G.note('🛠️ Stats applied', `${n} value${n === 1 ? '' : 's'} set.`, 'info');
    };

    // ---- Time -------------------------------------------------------------------------------------------
    // Skip ahead: decisions that pop up along the way take their default answer.
    DT.skip = (s0, months) => {
        let done = 0;
        for (let i = 0; i < months; i++) {
            let s = S(); if (!s || s.dead) break;
            for (const p of [...(s.prompts || [])]) { const h = BG.promptTypes && BG.promptTypes[p.type]; try { if (h && h.expire) h.expire(s, p); } catch { } s.prompts = s.prompts.filter(x => x !== p); }
            s.lookPending = false;
            if (BG.month.blocker && BG.month.blocker(s)) { G.note('🛠️ Skip stopped', `Something needs you first: ${BG.month.blocker(s)}`, 'bad'); break; }
            BG.month.advance(); done++;
        }
        const s = S(); if (s) G.note('⏩ Skipped ahead', `${done} month${done === 1 ? '' : 's'} passed. You're ${age(s)} now.`, 'info');
    };
    DT.refill = (s) => { s.monthly = BG.state.newMonthly(); G.note('🛠️ Moves refilled', 'Every monthly limit is reset.', 'info'); };

    // ---- Family -----------------------------------------------------------------------------------------
    DT.family = (s, what) => {
        const f = s.family, KL = BG.kidlife; if (!f) return false;
        if (what === 'fav') { f.forceFav = !f.forceFav; if (f.forceFav) f.favorite = 'me'; G.note('🛠️ Favorite child', f.forceFav ? 'You are now (and will stay) the favorite.' : 'Back to normal.', 'info'); }
        if (what === 'solid') { f.solid = !f.solid; if (f.solid) { f.together = f.parents.filter(p => p.alive).length > 1; f.stability = 100; } G.note('🛠️ Parents\' marriage', f.solid ? 'Rock solid.' : 'Back to normal.', 'info'); }
        if (what === 'nobabies') { f.futureSibs = f.futureSibs === 'none' ? undefined : 'none'; G.note('🛠️ Future siblings', f.futureSibs === 'none' ? 'No more babies.' : 'Babies can happen again.', 'info'); }
        if (what === 'morebabies') { f.futureSibs = f.futureSibs === 'more' ? undefined : 'more'; G.note('🛠️ Future siblings', f.futureSibs === 'more' ? 'More babies likely.' : 'Normal odds.', 'info'); }
        if (what === 'sibling') { const sex = U.pick(['girl', 'boy']); (s.siblings = s.siblings || []).push({ id: U.uid(), name: KL.sibName(s, sex), sex, gap: -age(s), job: 'Student', close: U.randInt(55, 80), last: f.last }); G.note('🍼 A new sibling', 'A baby joined the family.', 'good'); }
        if (what === 'pet') { KL.addPet(f); G.note('🐾 A new pet', 'The family has a new pet.', 'good'); }
        if (what === 'money') { const c = num('dev-f-cash'), sv = num('dev-f-savings'); BG.family.ensureCash(f); if (!isNaN(c)) f.cash = Math.max(0, c); if (!isNaN(sv)) f.savings = Math.max(0, sv); G.note('🛠️ Family money set', `Checking ${$(f.cash)}, savings ${$(f.savings)}.`, 'info'); }
        return true;
    };

    // ---- Fame & royalty ---------------------------------------------------------------------------------
    DT.special = (s, what) => {
        const HL = BG.highlife, f = s.family;
        if (what === 'royal' || what === 'celeb') {
            if (!f) { G.note('No family', 'You need a living family to be born into royalty or fame.', 'bad'); return false; }
            if (f.royal || f.celeb) { G.note('Already special', 'This family is already royal or famous.', 'bad'); return false; }
            if (what === 'royal') { HL.makeRoyal(s); G.note('👑 Royal now', `You are ${HL.style(s)}.`, 'good'); }
            else { if (!['wealthy', 'dynasty'].includes(f.bracket)) BG.family.setBracket(s, 'wealthy'); HL.makeCeleb(s); G.note('🌟 Famous now', `Your parent is ${f.celeb.stage}.`, 'good'); }
            if (s.kid && HL.superstar(s)) s.kid.popularity = Math.max(s.kid.popularity, 85);
        }
        if (what === 'crown') { if (!s.royalty) return false; if (s.royalty.monarch) { G.note('Already reigning', '', 'bad'); return false; } HL.crown(s, '🛠️ By dev decree.'); }
        if (what === 'dukedom' && s.royalty) { s.royalty.dukedom = U.pick(['Ashmoor', 'Wrenfield', 'Calloway', 'Brightwater', 'Larkhaven']); G.note('🏰 Dukedom granted', HL.dukeTitle(s), 'good'); }
        if (what === 'restore' && s.royalty) { Object.assign(s.royalty, { stripped: false, forfeit: false, abolished: false, exiled: false, consent: s.royalty.consent === 'refused' ? null : s.royalty.consent }); G.note('🛠️ Titles restored', 'Back in the line of succession.', 'info'); }
        if (what === 'event' && s.royalty) { const id = val('dev-r-event'); if (HL.EVENTS[id]) { s.royalty.seen = (s.royalty.seen || []).filter(x => x !== id); if (s.royalty.last) delete s.royalty.last[id]; HL.fireEvent(s, id); G.note('🛠️ Event queued', 'Open it from the decision banner.', 'info'); } }
        return true;
    };

    // ---- Quick fixes --------------------------------------------------------------------------------------
    DT.fix = (s, what) => {
        const k = s.kid;
        if (what === 'heal') { if (k) k.injured = 0; s.symptoms = []; s.health = 100; G.note('🩹 Healed', 'All injuries and conditions cleared.', 'good'); }
        if (what === 'clean') { if (k) Object.assign(k, { record: 0, juvie: 0, grounded: 0, trouble: 0 }); G.note('🧼 Clean slate', 'Record, juvie, grounding and trouble cleared.', 'good'); }
        if (what === 'prompts') { const n = (s.prompts || []).length; s.prompts = []; s.lookPending = false; G.note('🛠️ Decisions cleared', `${n} pending decision${n === 1 ? '' : 's'} removed.`, 'info'); }
        if (what === 'clothes') { s.wardrobe = Object.keys(BG.av.WEAR); G.note('🛍️ Every top unlocked', 'Your wardrobe has everything in the store.', 'good'); }
        if (what === 'happy') { Object.assign(s, { happiness: 100, stress: 0 }); if (s.family) { for (const p of s.family.parents) if (p.alive) p.bond = 100; } G.note('🌈 All good', 'Happiness 100, stress 0, parents adore you.', 'good'); }
        return true;
    };

    // ---- The page ------------------------------------------------------------------------------------------
    const field = (id, label, v, o = {}) => `<label class="field dev-field"><span>${label}</span><input type="number" id="${id}" value="${v ?? ''}" ${o.min !== undefined ? `min="${o.min}"` : ''} ${o.max !== undefined ? `max="${o.max}"` : ''} ${o.step ? `step="${o.step}"` : ''}></label>`;
    const toggle = (action, arg, label, on) => btn(action, `${on ? '✅' : '⬜'} ${label}`, { arg, small: true, kind: on ? 'good' : 'ghost' });
    V.dev = (s) => {
        if (!dev()) return card('🛠️ Dev tools', '<p class="empty">Dev mode is off.</p>');
        const f = s.family, HL = BG.highlife, k = s.kid;
        if (f && BG.family.ensureCash) BG.family.ensureCash(f);
        const time = card('⏩ Time', `<div class="row wrap">${btn('dev-skip', '+1 month', { arg: 1, small: true })}${btn('dev-skip', '+6 months', { arg: 6, small: true })}${btn('dev-skip', '+1 year', { arg: 12, small: true })}${btn('dev-skip', '+5 years', { arg: 60, small: true })}${btn('dev-refill', '🔄 Refill this month\'s moves', { small: true, kind: 'ghost' })}</div><small>Pending decisions take their default answer while skipping. You're ${age(s)} (month ${s.month}).</small>`);
        const money = card('💵 Money', `<div class="row wrap"><input type="number" id="dev-cash" placeholder="Amount" aria-label="Cash amount" min="0">${btn('dev-cash', '➕ Add', { arg: 'add', kind: 'primary', small: true })}${btn('dev-cash', '➖ Remove', { arg: 'remove', kind: 'ghost', small: true })}</div>
            <div class="row wrap"><input type="number" id="dev-nw" placeholder="Target net worth" aria-label="Net worth">${btn('dev-nw', 'Set net worth', { small: true })}</div>
            <small>Cash ${$(s.cash)} · net worth ${$(R.netWorth(s))}</small>
            ${f ? `<h4 class="sub">Family money</h4><div class="row wrap">${field('dev-f-cash', 'Checking', f.cash, { min: 0 })}${field('dev-f-savings', 'Savings & investments', f.savings, { min: 0 })}</div>${btn('dev-fam', 'Set family money', { arg: 'money', small: true })}` : ''}`);
        const stats = card('📊 Stats', `<div class="dev-grid">${DT.STATS.map(([key, l]) => field('dev-s-' + key, l, Math.round(s[key] || 0), { min: 0, max: key === 'wisdom' ? 999 : 100 })).join('')}
            ${BG.kidlife && BG.kidlife.initLooks ? (BG.kidlife.initLooks(s), field('dev-l-looks', `✨ Looks (${BG.kidlife.looksLabel(BG.kidlife.looks(s))})`, BG.kidlife.looks(s), { min: 0, max: 100 }) + field('dev-l-base', '🧬 Natural looks (drifts back to this)', BG.kidlife.looksBase(s), { min: 5, max: 95 })) : ''}
            ${s.royalty ? field('dev-r-approval', '👑 Royal approval', Math.round(s.royalty.approval), { min: 0, max: 100 }) : ''}
            ${k ? DT.KID.map(([key, l, lo, hi]) => field('dev-k-' + key, l, key === 'gpa' ? k[key] : Math.round(k[key] || 0), { min: lo, max: hi, step: key === 'gpa' ? 0.01 : undefined })).join('') + Object.entries(k.skills || {}).map(([key, v]) => field('dev-sk-' + key, `🎯 ${key[0].toUpperCase() + key.slice(1)}`, Math.round(v), { min: 0, max: 100 })).join('') : ''}</div>
            ${btn('dev-stats', 'Apply all stats', { kind: 'primary', small: true })}`);
        const family = f ? card('👪 Family', `<div class="dev-grid">${Object.keys(D.GAUGES).map(g => field('dev-g-' + g, `${D.GAUGES[g].icon} ${D.GAUGES[g].name}`, f[g], { min: g === 'reputation' ? -100 : 0, max: 100 })).join('')}<label class="field dev-field"><span>Bracket</span><select id="dev-bracket">${Object.entries(D.FAMILY_BRACKETS).map(([key, b]) => `<option value="${key}" ${key === f.bracket ? 'selected' : ''}>${b.icon} ${b.name}</option>`).join('')}</select></label></div>${btn('dev-family', 'Apply family settings', { small: true })}
            <div class="row wrap">${toggle('dev-fam', 'fav', 'Always the favorite', f.forceFav)}${toggle('dev-fam', 'solid', 'Rock-solid marriage', f.solid)}${toggle('dev-fam', 'nobabies', 'No more babies', f.futureSibs === 'none')}${toggle('dev-fam', 'morebabies', 'More babies likely', f.futureSibs === 'more')}</div>
            <div class="row wrap">${s.stage !== 'adult' ? btn('dev-fam', '🍼 Add a baby sibling now', { arg: 'sibling', small: true, kind: 'ghost' }) : ''}${btn('dev-fam', '🐾 Add a pet', { arg: 'pet', small: true, kind: 'ghost' })}</div>`) : '';
        const fame = HL ? card('👑 Fame & royalty', `${s.royalty ? `<p class="small"><b>${esc(HL.style(s))}</b> · #${HL.position(s) || '–'} in line · approval ${Math.round(s.royalty.approval)}</p>` : f && f.celeb ? `<p class="small">Your parent is <b>${esc(f.celeb.stage)}</b>.</p>` : '<p class="small muted">An ordinary family.</p>'}
            <div class="row wrap">${!s.royalty && f && !f.celeb ? btn('dev-special', '👑 Make my family royal', { arg: 'royal', small: true }) + btn('dev-special', '🌟 Make a parent famous', { arg: 'celeb', small: true }) : ''}${s.royalty && !s.royalty.monarch ? btn('dev-special', '👑 Crown me now', { arg: 'crown', small: true, kind: 'primary' }) : ''}${s.royalty && !s.royalty.dukedom && !s.royalty.monarch ? btn('dev-special', '🏰 Grant a dukedom', { arg: 'dukedom', small: true }) : ''}${s.royalty && (s.royalty.stripped || s.royalty.forfeit || s.royalty.abolished) ? btn('dev-special', '♻️ Restore titles', { arg: 'restore', small: true }) : ''}</div>
            ${s.royalty && HL.EVENTS ? `<div class="row wrap"><select id="dev-r-event" aria-label="Royal event">${Object.entries(HL.EVENTS).map(([id, e]) => `<option value="${id}">${e.icon} ${id}</option>`).join('')}</select>${btn('dev-special', 'Trigger royal event', { arg: 'event', small: true })}</div>` : ''}`) : '';
        const fixes = card('🩹 Quick fixes', `<div class="row wrap">${btn('dev-fix', '🩹 Heal everything', { arg: 'heal', small: true })}${k ? btn('dev-fix', '🧼 Clear record & grounding', { arg: 'clean', small: true }) : ''}${btn('dev-fix', '🌈 Max happiness', { arg: 'happy', small: true })}${btn('dev-fix', '📭 Clear pending decisions', { arg: 'prompts', small: true })}${btn('dev-fix', '🛍️ Unlock every top', { arg: 'clothes', small: true })}</div>`);
        // The trait/perk toggles from the old panel (lookpop's extension), without its first card.
        const extra = V.devPanel ? V.devPanel(s) : '', i = extra.indexOf('</section>');
        return `<div class="grid two">${time}${money}</div><div class="grid two">${stats}${family || fixes}</div>${family ? `<div class="grid two">${fame}${fixes}</div>` : fame}${i >= 0 ? extra.slice(i + '</section>'.length) : ''}<p class="muted small">Dev mode is on. Type the dev code in the cheat console again to turn it off.</p>`;
    };

    if (BG.actions && BG.actions.add) {
        const add = (n, fn) => BG.actions.add(n, (...a) => dev() ? fn(...a) : false);
        add('dev-skip', (n) => DT.skip(S(), Number(n) || 1));
        add('dev-refill', () => DT.refill(S()));
        add('dev-stats', () => DT.applyStats(S(), num));
        add('dev-fam', (w) => DT.family(S(), w));
        add('dev-special', (w) => DT.special(S(), w));
        add('dev-fix', (w) => DT.fix(S(), w));
    }
})(window.BG = window.BG || {});
(function (BG) {
    /* Dev trait toggles never take away what your character really has: turning off something you added in dev
       mode removes it, and negative traits and conditions can always be removed, but a positive trait your
       character was born or raised with stays. */
    const DEV = BG.dev, G = BG.game;
    if (!DEV || !DEV.toggle) return;
    const NEG = { persona: ['hotheaded', 'anxious'], found: ['restless', 'riskaddict'], symptoms: 'all' };
    DEV.isNegative = (kind, id) => NEG[kind] === 'all' || (NEG[kind] || []).includes(id);
    const toggle = DEV.toggle;
    DEV.toggle = (s, arg) => {
        const [kind, id] = String(arg).split('|');
        const entry = DEV.lists(s).find(([k]) => k === kind);
        if (!entry) return toggle(s, arg);
        const on = entry[3](id), key = `${kind}|${id}`;
        s.devAdded = s.devAdded || {};
        if (on && !s.devAdded[key] && !DEV.isNegative(kind, id)) {
            const x = (entry[2] || {})[id] || {};
            G.note('🔒 Kept', `${x.icon || ''} ${x.name || id} is part of who your character really is, and positive traits they earned or were born with can't be removed here. (Ones you added in dev mode can.)`, 'info');
            return false;
        }
        const r = toggle(s, arg);
        if (r) { if (on) delete s.devAdded[key]; else s.devAdded[key] = true; }
        return r;
    };
})(window.BG = window.BG || {});
