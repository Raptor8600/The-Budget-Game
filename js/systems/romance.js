/* Romance, part 3.
   - Dates who take initiative plan dates too: while you're seeing someone who likes to lead, they sometimes
     invite you out (their idea, often their treat).
   - ATTRACTIVENESS (0-100): mostly your health (gym, stress, healthcare...), plus genetic luck (inherited from
     your parents, passed to your kids), style and a little age. It helps on every app.
   - COMPATIBILITY (0-100) with each profile: kids, lifestyle, shared interests and personality.
   - THE GILDED LIST: a members-only dating app for the wealthy. Everyone on it is in your wealth bracket or
     above. Getting matched is about attractiveness, compatibility and status, not luck. */
(function (BG) {
    const D = BG.data, U = BG.util, G = BG.game, R = BG.rules, DT = BG.dating, DP = BG.datingPlus, AG = BG.aging;
    const RO = BG.romance = {};
    const $ = U.money, esc = U.esc;
    const fail = (t, x) => { G.note(t, x, 'bad'); return false; };
    const age = (s) => U.age(s.month, s);

    // ---- Genetic luck: looks ----------------------------------------------------------------------------
    const makeGenes = AG.makeGenes;
    AG.makeGenes = (a, b) => {
        const g = makeGenes(a, b);
        const la = a && a.looks !== undefined ? a.looks : null, lb = b && b.looks !== undefined ? b.looks : null;
        g.looks = Math.round(U.clamp(la !== null && lb !== null ? (la + lb) / 2 + U.gauss() * 0.3 : U.gauss() * 0.45, -1, 1) * 100) / 100;
        return g;
    };
    RO.looks = (s) => { const g = AG.genes(s); if (g.looks === undefined) g.looks = Math.round(U.clamp(U.gauss() * 0.45, -1, 1) * 100) / 100; return g.looks; };
    RO.looksLabel = (l) => l >= 0.6 ? 'blessed' : l >= 0.2 ? 'lucky' : l > -0.2 ? 'average' : l > -0.6 ? 'below average' : 'unlucky';

    // ---- Attractiveness -----------------------------------------------------------------------------------
    RO.attractParts = (s) => {
        const h = AG.health(s), parts = [['💪 Health', Math.round((h - 60) * 0.6)], ['🧬 Genes (' + RO.looksLabel(RO.looks(s)) + ')', Math.round(RO.looks(s) * 14)]];
        if (s.lifestyle === 'lavish') parts.push(['👔 Polished style', 3]);
        if (s.lifestyle === 'budget') parts.push(['🧥 Budget wardrobe', -2]);
        if ((s.persona || []).includes('gymrat')) parts.push(['🏋️ Gym rat', 3]);
        if (s.happiness >= 80) parts.push(['😄 Glowing', 3]); else if (s.happiness < 35) parts.push(['😞 Worn down', -4]);
        const a = age(s), hc = { elite: 4, longevity: 8 }[s.healthcare] || 0;
        if (a > 45) parts.push(['🎂 Age', -Math.max(0, Math.round((a - 45) * 0.45) - hc)]);
        return parts.filter(p => p[1]);
    };
    RO.attract = (s) => Math.round(U.clamp(55 + RO.attractParts(s).reduce((x, p) => x + p[1], 0), 5, 100));
    RO.attractLabel = (n) => n >= 85 ? 'Stunning' : n >= 70 ? 'Very attractive' : n >= 55 ? 'Attractive' : n >= 40 ? 'Average' : 'Plain';

    // ---- Compatibility -----------------------------------------------------------------------------------------
    const TRAIT_MATCH = { ambitious: ['Ambitious'], workaholic: ['Ambitious', 'Practical'], competitive: ['Ambitious', 'Adventurous'], laidback: ['Laid-back', 'Funny'], frugal: ['Practical', 'Homebody'],
        restless: ['Adventurous', 'Spontaneous'], studious: ['Nerdy'], loner: ['Homebody', 'Nerdy'], kind: ['Kind', 'Sensitive'], romantic: ['Sensitive', 'Creative'], optimist: ['Funny', 'Kind'],
        partyanimal: ['Spontaneous', 'Funny'], family: ['Kind', 'Homebody'], gymrat: ['Adventurous'], hotheaded: ['Proud'] };
    RO.myKids = (s) => { const f = DP ? DP.filter(s) : {}; return f.kids && f.kids !== 'any' ? f.kids : (s.children || []).length ? 'yes' : 'maybe'; };
    RO.compat = (s, p) => {
        const why = [];
        let c = 15;
        const mk = RO.myKids(s), pk = p.wantsKids || 'maybe';
        if (mk === pk && mk !== 'maybe') { c += 25; why.push(mk === 'yes' ? 'you both want kids' : 'neither of you wants kids'); }
        else if (mk === 'maybe' || pk === 'maybe') c += 12;
        else why.push('you disagree about kids');
        const mine = DP ? DP.myInterests(s) : [], shared = (p.interests || []).filter(i => mine.includes(i));
        c += Math.min(30, shared.length * 15); if (shared.length) why.push(`you both love ${shared.map(i => D.INTERESTS[i].replace(/^\S+ /, '').toLowerCase()).join(' and ')}`);
        const order = ['budget', 'balanced', 'lavish'], gap = Math.abs(order.indexOf(s.lifestyle || 'balanced') - order.indexOf(p.lifestyle || 'balanced'));
        c += [20, 10, 0][gap]; if (gap === 0 && p.lifestyle) why.push(`same ${p.lifestyle} lifestyle`); if (gap === 2) why.push('very different lifestyles');
        const mt = new Set((s.persona || []).flatMap(t => TRAIT_MATCH[t] || [])), hit = (p.traits || [p.trait]).filter(t => mt.has(t));
        c += Math.min(15, hit.length * 8); if (hit.length) why.push(`your personalities click (${hit.join(', ').toLowerCase()})`);
        return { score: Math.round(U.clamp(c, 0, 100)), why };
    };

    // Attractiveness and compatibility move the odds everywhere.
    const chance = DT.matchChance;
    DT.matchChance = (s, p, superLike) => U.clamp(chance(s, p, superLike) + (RO.attract(s) - 50) / 250 + (RO.compat(s, p).score - 50) / 300 + (RO.eliteBoost && RO.eliteBoost(s, p) || 0), 0.03, 0.95);
    const rate = DT.rateDate;
    // Compatibility counts like mood does (rateDate adds (happiness - 50) / 12), so the text matches the outcome.
    DT.rateDate = (s, person, ideaId) => { const h = s.happiness; s.happiness = h + (RO.compat(s, person).score - 50) * 1.2; try { return rate(s, person, ideaId); } finally { s.happiness = h; } };

    // ---- The Gilded List ----------------------------------------------------------------------------------------
    RO.ELITE_COST = 2000;
    RO.eliteBlock = (s) => R.netWorth(s) >= 1e6 || (s.income || 0) >= 25000 ? '' : 'Members need $1M+ net worth or $25k+/month income';
    RO.floor = (s) => Math.max(1e6, R.netWorth(s));
    let elite = false;
    RO.eliteBoost = (s, p) => {
        if (!p.gilded) return 0;
        // The rich are picky: base odds drop, then looks, fit and status decide.
        return -0.2 + (RO.attract(s) - 50) / 160 + (RO.compat(s, p).score - 50) / 160 + (s.prestige || 0) / 500 + (s.fame || 0) / 600 + U.clamp(Math.log10(R.netWorth(s) / p.wealth) * 0.08, -0.1, 0.1);
    };
    RO.openElite = (s) => {
        const b = RO.eliteBlock(s);
        if (b) return fail('Members only', b);
        if (s.cash < RO.ELITE_COST) return fail('Not enough cash', `A Gilded List session costs ${$(RO.ELITE_COST)}.`);
        elite = true; return true;
    };
    const start = DT.startSwipe;
    DT.startSwipe = (s) => {
        if (!elite) return start(s);
        elite = false;
        if (s.cash < RO.ELITE_COST) return fail('Not enough cash', `A Gilded List session costs ${$(RO.ELITE_COST)}.`), null;
        const out = start(s);
        if (!out) return out;
        s.cash -= RO.ELITE_COST - DT.SWIPE_COST;
        const floor = RO.floor(s);
        for (const p of out) {
            p.gilded = true; p.wealthSet = true;
            p.wealth = Math.round(floor * Math.exp(U.rand(Math.log(0.9), Math.log(8))) / 1000) * 1000;
            p.lifestyle = U.weighted([['lavish', 65], ['balanced', 30], ['budget', 5]]);
            p.expects = U.weighted([['them', 45], ['either', 40], ['you', 15]]);
            if (p.job && !p.job.retired && p.wealth >= 2e6) p.job = { ...p.job, level: 2, title: U.pick(p.age < 30 ? ['Founder', 'Heir & philanthropist', 'Startup founder', 'Creative director', 'Pro athlete', 'Influencer'] : ['Founder', 'Managing partner', 'Investor', 'Heir & philanthropist', 'Surgeon', 'Creative director', 'Hedge fund PM', 'Real estate developer']), salary: Math.max(p.job.salary || 0, Math.round(p.wealth * 0.004 / 50) * 50) };
        }
        return out;
    };
    // Normal profiles get a lifestyle too (for compatibility).
    const gen = DP.generate;
    DP.generate = (s, n) => gen(s, n).map(p => { if (!p.lifestyle) p.lifestyle = U.weighted([['budget', 30], ['balanced', 55], ['lavish', 15]]); return p; });

    // Profile card: compatibility (and the Gilded badge).
    const card = BG.views.profileCard;
    BG.views.profileCard = (p, o) => {
        const html = card(p, o), s = BG.state.current;
        if (!s || !p || !p.interests) return html;
        const c = RO.compat(s, p);
        const line = `<div class="profile-line">🧩 <span>Compatibility <b>${c.score}%</b>${c.why.length ? `: ${esc(c.why.join(', '))}` : ''}</span></div>${p.lifestyle ? `<div class="profile-line">${{ lavish: '🥂', balanced: '🏡', budget: '🧺' }[p.lifestyle]} <span>${{ lavish: 'Lives lavishly', balanced: 'Balanced lifestyle', budget: 'Lives simply' }[p.lifestyle]}</span></div>` : ''}${p.gilded ? '<div class="profile-line">💎 <span>On the Gilded List</span></div>' : ''}`;
        return html.includes('<div class="pills">') ? html.replace('<div class="pills">', `${line}<div class="pills">`) : html + line;
    };

    // ---- They plan dates too ---------------------------------------------------------------------------------------
    const tick = DT.tick;
    DT.tick = (s) => {
        const r = tick(s), p = s.partner;
        if (p && p.status === 'seeing' && !s.prompts.some(x => x.type === 'npc-plan')) {
            const odds = p.expects === 'them' ? 0.45 : p.expects === 'either' ? 0.22 : 0.05;
            if (U.chance(odds)) {
                const ideas = DT.ideasFor(p.dates + 1).filter(([id, i]) => i.likes.some(l => p.interests.includes(l)) && id !== p.lastIdea && (!p.gilded || i.cost >= 50 || U.chance(0.3)));
                const pool = ideas.length ? ideas : DT.ideasFor(p.dates + 1).filter(([id]) => id !== p.lastIdea);
                const [ideaId] = U.pick(pool);
                const treat = p.expects === 'them' ? U.chance(0.75) : U.chance(0.4) || (p.wealth || 0) > R.netWorth(s);
                G.prompt(s, 'npc-plan', { ideaId, treat }, 'npc-plan');
            }
        }
        return r;
    };
    RO.theirDate = (s, ideaId, treat) => {
        const p = s.partner, idea = D.DATE_IDEAS[ideaId];
        if (!p || p.status !== 'seeing' || !idea) return false;
        const cost = treat ? 0 : Math.round(idea.cost / 2);
        if (s.cash < cost) return fail('Not enough cash', `Your half is ${$(cost)}.`);
        s.cash -= cost; s.monthly.experiences = (s.monthly.experiences || 0) + 1;
        const r = DT.rateDate(s, p, ideaId);
        r.pts += 4; // they picked something they love
        p.dates++; p.lastIdea = ideaId;
        const delta = Math.round(r.pts * 0.6) + 2, happy = { amazing: 10, great: 6, fine: 3, bad: -3 }[r.cat] ?? 3;
        G.adjustPartner(s, delta); G.adjust(s, 'happiness', happy);
        G.note(`Date #${p.dates}, ${p.name}'s idea ${r.cat === 'bad' ? '😬' : '💞'}`, `${r.text} ${treat ? `${p.name} paid.` : `You split it (${$(cost)}).`} (${delta >= 0 ? '+' : ''}${delta} chemistry, ${happy >= 0 ? '+' : ''}${happy} happiness)`, r.cat === 'bad' ? 'bad' : 'good');
        return true;
    };
    BG.promptTypes['npc-plan'] = {
        show: (s, x) => {
            const p = s.partner, idea = D.DATE_IDEAS[x.ideaId];
            if (!p || p.status !== 'seeing' || !idea) return null;
            return {
                eyebrow: `Date #${p.dates + 1}`, title: `${esc(p.name)} planned a date 💌`,
                body: `${BG.views.profileCard(p, { compact: true })}<p>"I planned something for us: ${idea.icon} <b>${esc(idea.name)}</b>. ${x.treat ? 'My treat this time.' : 'Split it?'}"${x.treat ? '' : ` (Your half: ${$(Math.round(idea.cost / 2))}.)`}</p><p class="muted small">They took the lead. Saying yes counts as this month's date.</p>`,
                buttons: [{ label: "Can't make it", value: 'no' }, { label: 'Decide later', value: 'later' }, { label: "I'm in!", value: 'yes', kind: 'primary' }]
            };
        },
        resolve: (s, x, v) => {
            if (v === 'yes') return RO.theirDate(s, x.ideaId, x.treat);
            if (s.partner) { G.adjustPartner(s, -4); G.note('Rain check', `${s.partner.name} was a little disappointed. (-4 chemistry)`, 'info'); }
        },
        expire: (s) => { if (s.partner) G.adjustPartner(s, -3); }
    };
    const plabel = BG.promptLabel;
    BG.promptLabel = (s, p) => p.type === 'npc-plan' ? `💌 ${s.partner ? s.partner.name : 'Your date'} planned a date` : plabel(s, p);

    D.ACHIEVEMENTS.push({ id: 'gilded', icon: '💎', title: 'Gilded', desc: 'Match with someone on the Gilded List.' });
    const like = DT.like;
    DT.like = (s, p, ...a) => { const m = like(s, p, ...a); if (m && p.gilded) G.unlock(s, 'gilded'); return m; };

    // ---- UI: attractiveness + Gilded button (above the filters) ---------------------------------------------------------
    const form = DP.filterForm;
    DP.filterForm = (s) => {
        const H = BG.views.helpers, a = RO.attract(s), b = RO.eliteBlock(s);
        const parts = RO.attractParts(s).map(([l, v]) => `${l} ${v > 0 ? '+' : ''}${v}`).join(' · ');
        const left = DT.SWIPES_PER_MONTH - (s.monthly.swipes || 0);
        return `<div class="romance-box"><small>✨ <b>Attractiveness ${a}</b> (${RO.attractLabel(a)}) <span class="muted">${parts}</span></small>${H.meter(a, { tone: 'accent' })}
            <small class="muted">Health matters most: the gym, low stress and good healthcare all show. Higher attractiveness and better compatibility mean more matches.</small>
            ${BG.aro && BG.aro.is(s) ? '' : `<div class="row wrap">${H.btn('dating-elite', `💎 The Gilded List (${U.short(RO.ELITE_COST)})`, { kind: 'ghost', disabled: !!b || left <= 0, title: b || `Members only: everyone is worth ${U.short(RO.floor(s))}+` })}<small class="muted">${b ? b + '.' : `Everyone on it is worth ${U.short(RO.floor(s))} or more. Uses one of your swipe sessions.`}</small></div>`}</div>` + form(s);
    };
})(window.BG = window.BG || {});
