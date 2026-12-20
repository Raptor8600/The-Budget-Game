/* Dating app, upgraded:
   - Filters: who you're looking for (genders you're into), age range, kids, and a shared interest.
     Narrow filters mean a smaller pool: fewer profiles per session.
   - Variety: every session shows a deliberately mixed set of people (different genders, ages, backgrounds,
     personalities, interests and jobs) instead of six random rolls.
   - Openers: you choose how to reach out. Reading the profile and picking what fits that person
     raises your odds of a match and makes them keener to say yes to a first date. */
(function (BG) {
    const D = BG.data, U = BG.util, G = BG.game, R = BG.rules, DT = BG.dating;
    const DP = BG.datingPlus = {};

    // Your own interests, from your personality traits (used for the "shares my interests" filter and openers).
    const TRAIT_INTERESTS = { nerdy: ['gamer', 'bookworm'], adventurous: ['outdoorsy', 'travel'], social: ['nightlife', 'music'], homebody: ['homebody'], creative: ['artsy', 'music'],
        studious: ['bookworm'], competitive: ['fitness'], laidback: ['homebody', 'gamer'], romantic: ['foodie', 'travel'], frugal: ['homebody', 'outdoorsy'], charming: ['nightlife', 'foodie'],
        optimist: ['travel'], family: ['homebody', 'foodie'], workaholic: ['bookworm'], kind: ['artsy'], ambitious: ['fitness'], hotheaded: ['fitness', 'nightlife'], anxious: ['homebody', 'bookworm'],
        partyanimal: ['nightlife'], gymrat: ['fitness'], restless: ['travel'], loner: ['homebody', 'gamer'] };
    DP.myInterests = (s) => [...new Set([...(s.persona || []), ...(s.found || [])].flatMap(id => TRAIT_INTERESTS[id] || []))];

    // ---- Filters --------------------------------------------------------------------------------------------
    DP.allowed = (s) => R.matchPronouns(s).filter((p, i, a) => a.indexOf(p) === i);
    DP.filter = (s) => {
        const age = U.age(s.month, s), f = s.datingFilter || {};
        const who = (f.who || DP.allowed(s)).filter(p => DP.allowed(s).includes(p));
        const lo = U.clamp(f.ageMin ?? Math.max(21, age - 5), 21, 99), hi = U.clamp(f.ageMax ?? Math.max(lo, age + 6), lo, 99);
        return { who: who.length ? who : DP.allowed(s), ageMin: lo, ageMax: hi, kids: ['yes', 'no'].includes(f.kids) ? f.kids : 'any', interest: D.INTERESTS[f.interest] || f.interest === 'mine' ? f.interest : 'any' };
    };
    DP.setFilter = (s, f) => {
        const age = U.age(s.month, s);
        let lo = Math.round(Number(f.ageMin) || Math.max(21, age - 5)), hi = Math.round(Number(f.ageMax) || age + 6);
        if (lo > hi) [lo, hi] = [hi, lo];
        s.datingFilter = { who: (f.who || []).filter(p => DP.allowed(s).includes(p)), ageMin: U.clamp(lo, 21, 99), ageMax: U.clamp(hi, 21, 99), kids: f.kids, interest: f.interest };
        if (!s.datingFilter.who.length) s.datingFilter.who = DP.allowed(s);
        const n = DP.poolSize(s);
        G.note('🔎 Filters saved', `${DP.describe(s)}. You'll see ${n} profile${n === 1 ? '' : 's'} per session.`, 'info');
        return true;
    };
    // Narrower filters, smaller pool.
    DP.narrowness = (s) => {
        const f = DP.filter(s), all = DP.allowed(s).length;
        let n = 0;
        if (f.who.length < all) n += 0.5;
        const span = f.ageMax - f.ageMin; if (span < 4) n += 1.5; else if (span < 8) n += 0.5;
        if (f.kids !== 'any') n += 1;
        if (f.interest !== 'any') n += 1;
        return n;
    };
    DP.poolSize = (s) => Math.max(3, Math.round(DT.PROFILES_PER_SWIPE - DP.narrowness(s)));
    DP.describe = (s) => {
        const f = DP.filter(s), P = { 'she/her': 'women', 'he/him': 'men', 'they/them': 'nonbinary people' };
        return `${f.who.map(p => P[p]).join(', ')} · ages ${f.ageMin}-${f.ageMax}${f.kids === 'yes' ? ' · wants kids' : f.kids === 'no' ? " · doesn't want kids" : ''}${f.interest === 'mine' ? ' · shares my interests' : f.interest !== 'any' ? ` · into ${D.INTERESTS[f.interest]}` : ''}`;
    };

    // ---- A varied set of people ---------------------------------------------------------------------------------
    const mp = R.matchPronouns;
    DP.generate = (s, n) => {
        const f = DP.filter(s), mine = DP.myInterests(s);
        const pool = [];
        R.matchPronouns = () => f.who;
        try { for (let i = 0; i < n * 6; i++) pool.push(DT.profile(s)); } finally { R.matchPronouns = mp; }
        for (const p of pool) {
            p.age = U.randInt(f.ageMin, f.ageMax);
            if (f.kids !== 'any') p.wantsKids = f.kids === 'yes' ? U.pick(['yes', 'yes', 'maybe']) : 'no';
            const want = f.interest === 'mine' ? (mine.length ? U.pick(mine) : null) : f.interest !== 'any' ? f.interest : null;
            if (want && !p.interests.includes(want)) p.interests[U.randInt(0, p.interests.length - 1)] = want;
            p.interests = [...new Set(p.interests)];
        }
        // Greedy pick: each new person should differ from the ones already chosen.
        const out = [], seen = { pro: new Set(), eth: new Set(), tr: new Set(), int: new Set(), field: new Set(), name: new Set(), ages: [] };
        while (out.length < n && pool.length) {
            let best = 0, bestScore = -1;
            pool.forEach((p, i) => {
                if (seen.name.has(p.name)) return;
                const ageGap = seen.ages.length ? Math.min(...seen.ages.map(a => Math.abs(a - p.age))) : 5;
                const sc = (seen.pro.has(p.pronouns) ? 0 : 2) + (seen.eth.has(p.ethnicity) ? 0 : 2) + (seen.tr.has(p.trait) ? 0 : 2) + (seen.int.has(p.interests[0]) ? 0 : 1) + (seen.field.has(p.job.field) ? 0 : 1) + Math.min(2, ageGap / 3) + Math.random();
                if (sc > bestScore) { bestScore = sc; best = i; }
            });
            const p = pool.splice(best, 1)[0];
            if (seen.name.has(p.name)) continue;
            out.push(p);
            seen.pro.add(p.pronouns); seen.eth.add(p.ethnicity); seen.tr.add(p.trait); seen.int.add(p.interests[0]); seen.field.add(p.job.field); seen.name.add(p.name); seen.ages.push(p.age);
        }
        return out;
    };
    DT.startSwipe = (s) => {
        if (!DT.canSwipe(s)) return null;
        s.cash -= DT.SWIPE_COST;
        s.monthly.swipes++;
        return DP.generate(s, DP.poolSize(s));
    };

    // ---- Openers -------------------------------------------------------------------------------------------------------
    // Each returns { bonus (to match odds), keen (to their interest in a first date), why (what happened) }.
    const has = (p, ...t) => t.some(x => (p.traits || [p.trait]).includes(x));
    DP.OPENERS = {
        hey: { icon: '👋', name: 'Just say hi', desc: 'Safe and forgettable.' },
        interest: { icon: '💬', name: 'Ask about something they love', desc: 'Pick one of their interests. Bonus if you share it.' },
        dream: { icon: '✨', name: 'Ask about their dream', desc: 'Big hearts and big plans love this.' },
        joke: { icon: '😂', name: 'Open with a joke', desc: 'Great with funny, chill people. Risky with proud or sensitive ones.' },
        compliment: { icon: '🌹', name: 'Pay them a compliment', desc: 'Some people love it. Practical people find it a bit much.' },
        wait: { icon: '⏳', name: 'Like, and let them message first', desc: 'Works with go-getters. Shy people may never write.' }
    };
    DP.openerEffect = (s, p, opener, about) => {
        const shared = about && DP.myInterests(s).includes(about);
        switch (opener) {
            case 'interest': return about && p.interests.includes(about)
                ? { bonus: shared ? 0.22 : 0.13, keen: shared ? 0.15 : 0.08, why: shared ? `You both love ${D.INTERESTS[about].replace(/^\S+ /, '').toLowerCase()}. Easy conversation.` : `{They} loved talking about ${D.INTERESTS[about].replace(/^\S+ /, '').toLowerCase()}.` }
                : { bonus: -0.05, keen: 0, why: "You asked about something that isn't on {their} profile. Did you even read it?" };
            case 'dream': return has(p, 'Ambitious', 'Creative', 'Kind', 'Sensitive') ? { bonus: 0.16, keen: 0.1, why: 'Asking about {their} dream really landed.' } : { bonus: 0.05, keen: 0.03, why: 'A thoughtful question.' };
            case 'joke': return has(p, 'Funny', 'Laid-back', 'Spontaneous') ? { bonus: 0.18, keen: 0.1, why: '{They} sent back three crying-laughing emojis.' }
                : has(p, 'Proud', 'Sensitive') ? { bonus: -0.08, keen: -0.05, why: "The joke didn't land." } : { bonus: U.chance(0.5) ? 0.08 : -0.03, keen: 0, why: 'The joke was hit or miss.' };
            case 'compliment': return has(p, 'Proud', 'Sensitive') ? { bonus: 0.12, keen: 0.06, why: '{They} appreciated the kind words.' } : has(p, 'Practical', 'Nerdy') ? { bonus: -0.04, keen: 0, why: 'A bit much for {them}.' } : { bonus: 0.03, keen: 0.02, why: 'Nice, if a little generic.' };
            case 'wait': return p.expects === 'them' ? { bonus: 0.12, keen: 0.08, why: '{They} love making the first move, and {they} did.' } : p.expects === 'you' ? { bonus: -0.15, keen: -0.05, why: '{They} were waiting for you to write. Nobody wrote.' } : { bonus: 0, keen: 0, why: '' };
            default: return { bonus: 0, keen: 0, why: '' };
        }
    };
    let pending = null;
    const chance = DT.matchChance;
    DT.matchChance = (s, p, superLike) => U.clamp(chance(s, p, superLike) + (pending ? pending.bonus : 0), 0.05, 0.92);
    const like = DT.like;
    // like(s, p, superLike, opener, about) -> { matched, why }
    DP.reachOut = (s, p, superLike, opener, about) => {
        const eff = DP.openerEffect(s, p, opener || 'hey', about);
        pending = eff;
        let matched;
        try { matched = like(s, p, superLike); } finally { pending = null; }
        if (matched) { p.interest = U.clamp((p.interest || 0.6) + eff.keen, 0.2, 0.98); p.opener = opener; }
        s.openerStats = s.openerStats || {};
        const st = s.openerStats[opener || 'hey'] = s.openerStats[opener || 'hey'] || { tried: 0, matched: 0 };
        st.tried++; if (matched) st.matched++;
        return { matched, why: U.pf(p, eff.why || '') };
    };
    DT.like = (s, p, superLike, opener, about) => DP.reachOut(s, p, superLike, opener, about).matched;

    BG.state.fixups.push((s) => { if (s.datingFilter && !Array.isArray(s.datingFilter.who)) delete s.datingFilter; });
})(window.BG = window.BG || {});

// ---- Screens ------------------------------------------------------------------------------------------------------------------
(function (BG) {
    const D = BG.data, U = BG.util, V = BG.views, DP = BG.datingPlus;
    const { btn, esc } = V.helpers;
    DP.filterForm = (s) => {
        const f = DP.filter(s), P = { 'she/her': 'Women', 'he/him': 'Men', 'they/them': 'Nonbinary people' };
        const who = DP.allowed(s).map(p => `<label class="trait-chip"><input type="checkbox" name="df-who" value="${p}" ${f.who.includes(p) ? 'checked' : ''}><span>${P[p]}</span></label>`).join('');
        const mine = DP.myInterests(s);
        return `<details class="club-details dating-filter"><summary>🔎 Looking for: <small>${esc(DP.describe(s))}</small></summary>
            <div class="field"><span>Show me</span><div class="trait-grid">${who}</div></div>
            <div class="row wrap"><label class="field"><span>Age from</span><input type="number" id="df-min" min="21" max="99" value="${f.ageMin}"></label><label class="field"><span>to</span><input type="number" id="df-max" min="21" max="99" value="${f.ageMax}"></label></div>
            <div class="row wrap"><label class="field"><span>Kids</span><select id="df-kids"><option value="any" ${f.kids === 'any' ? 'selected' : ''}>Doesn't matter</option><option value="yes" ${f.kids === 'yes' ? 'selected' : ''}>Wants kids</option><option value="no" ${f.kids === 'no' ? 'selected' : ''}>Doesn't want kids</option></select></label>
            <label class="field"><span>Interests</span><select id="df-int"><option value="any">Anything</option>${mine.length ? `<option value="mine" ${f.interest === 'mine' ? 'selected' : ''}>Shares my interests (${mine.map(i => D.INTERESTS[i].split(' ')[0]).join('')})</option>` : ''}${Object.entries(D.INTERESTS).map(([k, l]) => `<option value="${k}" ${f.interest === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label></div>
            <div class="row">${btn('dating-filter', 'Save filters', { small: true, kind: 'primary' })}<small class="muted">The pickier you are, the fewer profiles you see (${DP.poolSize(s)} per session now).</small></div></details>`;
    };
    // The opener picker shown under each profile.
    DP.openerForm = (s, p) => {
        const mine = DP.myInterests(s);
        const opts = Object.entries(DP.OPENERS).map(([id, o], i) => {
            const extra = id === 'interest' ? `<select name="about" aria-label="Which interest">${Object.entries(D.INTERESTS).map(([k, l]) => `<option value="${k}" ${k === p.interests[0] ? 'selected' : ''}>${l}${mine.includes(k) ? ' (you too!)' : ''}</option>`).join('')}</select>` : '';
            return `<label class="option"><input type="radio" name="opener" value="${id}" ${i ? '' : 'checked'}><span><strong>${o.icon} ${o.name}</strong><small>${o.desc}</small>${extra}</span></label>`;
        }).join('');
        return `<h4 class="sub">How do you reach out?</h4><div class="options openers">${opts}</div><label class="trait-chip"><input type="checkbox" name="super"><span>⭐ Super like (+$10, stand out)</span></label>`;
    };
})(window.BG = window.BG || {});
