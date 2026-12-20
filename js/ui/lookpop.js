/* Looks, part 2:
   - A new life stage brings a pop-up to pick your new look (it shows right after the monthly recap, and
     again before the next month if you skipped it), so it can't be missed.
   - The salon knows your hair is aging: covering the gray, letting it show, and a hair transplant if
     it's thinning.
   - Dev mode: set personality traits, discovered traits, upbringing traits, perks, neurodivergence,
     health conditions and stats by hand. */
(function (BG) {
    const D = BG.data, U = BG.util, G = BG.game, AV = BG.av, V = BG.views;
    const $ = U.money, esc = U.esc;
    const btn = (...a) => V.helpers.btn(...a);
    D.LOOKS.transplant = { icon: '🌱', name: 'Hair transplant', cost: 12000 };

    // ---- New-stage pop-up ----------------------------------------------------------------------------
    AV.stagePopup = async (s) => {
        if (!s || !s.lookPending || BG.ui.isDialogOpen()) return false;
        const ctx = AV.ctxFor(s), look = AV.ensure(s.avatar, ctx.age);
        const now = ctx.stage === 'elder' ? 'an elder' : `a${['adult', 'elder'].includes(ctx.stage) ? 'n' : ''} ${AV.STAGES[ctx.stage].toLowerCase()}`;
        const r = await BG.ui.dialog({
            eyebrow: `Age ${ctx.age} · new stage`, title: `🪞 You're ${now} now. New look?`, wide: true,
            body: `<p class="muted small">Pick a hairstyle and style for this stage of your life. It's free right now. Skin, eyes, natural hair color and natural hair texture come from your genes.</p>${AV.editor(look, ctx, 'stage')}`,
            buttons: [{ label: 'Keep my look', value: 'keep' }, { label: '✨ This is me', value: 'save', kind: 'primary' }]
        });
        const root = document.querySelector('#dialog .look-editor');
        if (r.value === 'save' && root) AV.save(s, root, 'stage');
        else { s.lookPending = false; G.note('🪞 Same you', 'You kept your look. You can change it later at the salon.', 'info'); }
        G.commit(); BG.ui.render();
        return true;
    };

    // ---- Aging hair at the salon ---------------------------------------------------------------------
    AV.agingNote = (s) => {
        if (s.stage && s.stage !== 'adult') return '';
        const ctx = AV.ctxFor(s), look = AV.ensure(s.avatar, ctx.age), g = look.grayAge || 60, out = [];
        if (ctx.age >= g) {
            const word = ctx.age >= g + 18 ? 'white' : 'gray';
            out.push(look.dye ? `🎨 Your dye is covering the ${word}. Choose "Natural" under Hair color to let it show.` : `🩶 You're going ${word}. To cover it, choose <b>your original color</b> under Hair color (${$(D.LOOKS.hair.cost)}), or lean in with silver.`);
        } else if (g - ctx.age <= 3) out.push('🩶 You spotted your first gray hair. More are coming.');
        if (look.balding && ctx.age >= 30) {
            if (look.transplant) out.push('🌱 Thanks to your hair transplant, every style works again.');
            else out.push(`🧑‍🦲 Your hair is thinning, so the salon can only do short styles (buzz, shaved or bald). ${btn('hair-transplant', `🌱 Hair transplant (${$(D.LOOKS.transplant.cost)})`, { small: true, kind: 'ghost' })}`);
        }
        return out.length ? `<div class="aging-hair">${out.map(x => `<p><small>${x}</small></p>`).join('')}</div>` : '';
    };
    AV.transplant = (s) => {
        const look = AV.ensure(s.avatar, AV.ctxFor(s).age), c = D.LOOKS.transplant.cost;
        if (!look.balding || look.transplant) return false;
        if (s.cash < c) { G.note('Not enough cash', `A hair transplant costs ${$(c)}.`, 'bad'); return false; }
        s.cash -= c; look.transplant = true; G.adjust(s, 'happiness', 6);
        G.note('🌱 Hair transplant', `Three months of looking like a doll's head, and then: hair. Every style is open to you again. (+6 happiness)`, 'good');
        return true;
    };

    // ---- Dev: traits, perks, conditions, stats -------------------------------------------------------
    const DEV = BG.dev = {};
    DEV.lists = (s) => [
        ['persona', '🎭 Personality traits', D.PERSONA, (id) => (s.persona || []).includes(id)],
        ['found', '🔍 Discovered traits', D.DISCOVER, (id) => (s.found || []).includes(id)],
        ['traits', '🌱 Upbringing traits', D.TRAITS, (id) => (s.traits || []).includes(id)],
        ['upgrades', '✨ Perks & upgrades', D.UPGRADES, (id) => !!(s.upgrades || {})[id]],
        ['neuro', '🧠 Neurodivergence', { adhd: { icon: '⚡', name: 'ADHD (diagnosed)' }, autism: { icon: '🧩', name: 'Autistic (diagnosed)' }, medicated: { icon: '💊', name: 'Medicated' } }, (id) => !!(s.neuro || {})[id === 'medicated' ? 'medicated' : id]],
        ['symptoms', '🩹 Health conditions', D.SYMPTOMS, (id) => (s.symptoms || []).some(x => x.id === id)]
    ];
    DEV.toggle = (s, arg) => {
        if (!BG.dynasty.isDev()) return false;
        const [kind, id] = String(arg).split('|');
        const flip = (arr) => arr.includes(id) ? arr.filter(x => x !== id) : [...arr, id];
        if (kind === 'persona') s.persona = flip(s.persona || []);
        else if (kind === 'found') s.found = flip(s.found || []);
        else if (kind === 'traits') s.traits = flip(s.traits || []);
        else if (kind === 'upgrades') { s.upgrades = s.upgrades || {}; if (s.upgrades[id]) delete s.upgrades[id]; else s.upgrades[id] = true; }
        else if (kind === 'neuro') {
            const n = s.neuro;
            if (id === 'adhd') { n.adhd = n.dxADHD = !n.dxADHD; }
            else if (id === 'autism') { n.autism = n.dxAutism = !n.dxAutism; }
            else n.medicated = !n.medicated;
        } else if (kind === 'symptoms') {
            s.symptoms = s.symptoms || [];
            if (s.symptoms.some(x => x.id === id)) s.symptoms = s.symptoms.filter(x => x.id !== id);
            else s.symptoms.push({ id, sev: 1, since: s.month });
        } else return false;
        return true;
    };
    DEV.STATS = { happiness: 'Happiness', stress: 'Stress', socialLife: 'Social', familyHappiness: 'Family happiness', fame: 'Fame', prestige: 'Prestige', publicImage: 'Public image' };
    DEV.stat = (s, key, v) => {
        if (!BG.dynasty.isDev() || !DEV.STATS[key] || isNaN(v)) return false;
        s[key] = U.clamp(Math.round(v), 0, 100);
        G.note('🛠️ Stat set', `${DEV.STATS[key]}: ${s[key]}`, 'info');
        return true;
    };
    const devPanel = V.devPanel;
    V.devPanel = (s) => {
        const base = devPanel(s);
        if (!base) return base;
        const groups = DEV.lists(s).map(([kind, title, list, on]) => `<details class="club-details"><summary>${title} <small>(${Object.keys(list || {}).filter(on).length} on)</small></summary>
            <div class="row wrap dev-toggles">${Object.entries(list || {}).map(([id, x]) => btn('dev-toggle', `${on(id) ? '✅' : '⬜'} ${x.icon || ''} ${esc(x.name || id)}`, { arg: `${kind}|${id}`, small: true, kind: on(id) ? 'good' : 'ghost', title: x.desc || '' })).join('')}</div></details>`).join('');
        const stats = `<div class="row wrap"><select id="dev-stat" aria-label="Stat">${Object.entries(DEV.STATS).map(([k, l]) => `<option value="${k}">${l}</option>`).join('')}</select><input type="number" id="dev-stat-val" placeholder="0-100" aria-label="Value">${btn('dev-stat', 'Set stat')}</div>`;
        return base + V.helpers.card('🛠️ Dev: traits, perks & conditions', `<p class="muted small">Click to turn things on or off. Normal limits (like 3 personality traits) don't apply here.</p>${stats}${groups}`);
    };
})(window.BG = window.BG || {});
