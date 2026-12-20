/* Dynasty: dying of old age, your estate, choosing an heir (or passing the torch early),
   and carrying the family across saves. Heirs of a character who DIED get a legacy perk. */
(function (BG) {
    const D = BG.data, R = BG.rules, U = BG.util, G = BG.game;
    const DY = BG.dynasty = {};
    const F = BG.family, CH = BG.childhood;

    // ---- Dev mode (unlocked with a secret code in the cheat console) --------------------------------
    const DEV_KEY = 'budgetGame.v2.dev';
    DY.isDev = () => { try { return localStorage.getItem(DEV_KEY) === '1'; } catch { return false; } };
    DY.toggleDev = () => { try { localStorage.setItem(DEV_KEY, DY.isDev() ? '0' : '1'); } catch { } return DY.isDev(); };

    // Dev: set your net worth to an exact figure (adds or removes cash to get there).
    DY.devWealth = (s, target) => { const diff = Math.round(target - R.netWorth(s)); s.cash += diff; G.note('🛠️ Net worth set', `Net worth is now ${U.money(R.netWorth(s))}.`, 'info'); };

    // ---- Old age ----------------------------------------------------------------------------------
    DY.deathChance = (s) => {
        const a = U.age(s.month, s);
        if (a < 65) return 0;
        let p = 0.0009 * Math.pow(1.095, a - 65);
        p *= 1 + Math.max(0, (s.stress || 0) - 40) / 100;
        if (s.health === 'Sick') p *= 2;
        if (s.gym) p *= 0.75;
        if (D.LIFESTYLES[s.lifestyle] && s.lifestyle === 'frugal') p *= 1.1;
        return Math.min(0.5, p);
    };
    DY.tick = (s) => {
        if (s.stage !== 'adult' || s.dead) return;
        const a = U.age(s.month, s);
        if (a >= 75 && s.month % 12 === 0 && U.chance(0.3)) G.note('👵 Getting older', U.pick(['Your knees predict the weather now.', 'You told a story at dinner. Your kids mouthed along; they\'ve heard it before.', 'The doctor said "for your age, very good." You chose to hear "very good."']), 'info');
        if (U.chance(DY.deathChance(s))) { s.dead = true; s.deathMonth = s.month; }
        if (s.perks && s.perks.heir && s.perks.months > 0) { s.perks.months--; G.adjust(s, 'happiness', 2); }
    };

    // ---- The estate ------------------------------------------------------------------------------
    D.ESTATE_EXEMPTION = 13990000; // federal estate tax exemption (2025)
    DY.estate = (s) => {
        const gross = Math.max(0, R.netWorth(s));
        const pledge = s.pledge ? Math.round(gross * D.PLEDGES[s.pledge].pct) : 0;
        const taxable = Math.max(0, gross - pledge - D.ESTATE_EXEMPTION);
        const tax = Math.round(taxable * 0.4);
        const net = Math.max(0, gross - pledge - tax);
        const heirs = s.children.filter(c => !c.relinquished);
        return { gross, pledge, tax, net, heirs, share: heirs.length ? Math.round(net / heirs.length) : 0 };
    };

    // ---- Becoming your kid ---------------------------------------------------------------------------
    const GENDER = { girl: 'Female', boy: 'Male', nonbinary: 'Nonbinary' };
    DY.continueAs = (kidId, died) => {
        const s = BG.state.current, c = s.children.find(k => k.id === kidId);
        if (!c) return false;
        const est = DY.estate(s);
        const dyn = s.dynasty || { id: U.uid(), name: s.player.last, generation: 1, ancestors: [] };
        const me = { name: `${s.player.first} ${s.player.last}`, born: s.month - (U.age(s.month, s) * 12), age: U.age(s.month, s), nw: Math.round(R.netWorth(s)), fate: died ? 'died' : 'retired', slot: s.slotId };

        // Freeze the old character's save.
        if (died) s.dead = true; else s.retired = true;
        s.heirSlotPending = true;
        BG.state.save();

        const n = BG.state.newLife();
        Object.assign(n, { started: true, mode: s.mode, difficulty: s.difficulty, goal: s.goal, noGoal: s.noGoal, endless: s.endless, economy: s.economy, inflation: s.inflation });
        n.dynasty = { id: dyn.id, name: dyn.name, generation: dyn.generation + 1, ancestors: [...dyn.ancestors, me] };
        n.parentSlot = s.slotId;
        n.identity = { gender: GENDER[c.gender] || 'Nonbinary', sexuality: ['Gay', 'Bi'].includes(c.sexuality) ? c.sexuality : ['Ace', 'Aro/Ace'].includes(c.sexuality) ? 'Aro/Ace' : 'Straight', ethnicity: s.identity.ethnicity };
        n.player = { first: c.name, last: s.player.last };
        n.avatar = { ...c.avatar };
        n.neuro = { adhd: !!(c.hidden && c.hidden.adhd), autism: !!(c.hidden && c.hidden.autism), dxADHD: !!(c.dx && c.dx.adhd), dxAutism: !!(c.dx && c.dx.autism), medicated: false };
        BG.market.init(n);
        n.bonds.market = BG.economy.generateBonds(n);

        // Your new family: the surviving partner, and (if you retired) your old self as a parent.
        const parents = [];
        if (!died) parents.push({ id: U.uid(), role: ['Female', 'Trans MTF'].includes(s.identity.gender) ? 'Mom' : ['Male', 'Trans FTM'].includes(s.identity.gender) ? 'Dad' : 'Parent', name: s.player.first, job: s.job.title, income: Math.round(Math.max(s.income, R.budget(s).net)), bond: Math.round((c.happiness + s.familyHappiness) / 2), alive: true, degree: !!s.degree, isFormerSelf: true });
        if (s.partner && s.partner.status === 'married' && (c.parent === s.partner.name || c.parent === 'single')) parents.push({ id: U.uid(), role: s.partner.pronouns === 'he/him' ? 'Dad' : s.partner.pronouns === 'she/her' ? 'Mom' : 'Parent', name: s.partner.name, job: s.partner.job ? s.partner.job.title : 'Retired', income: s.partner.job ? s.partner.job.salary || 0 : 0, bond: s.partner.score, alive: true, degree: false });
        const nw = R.netWorth(s);
        const bracket = nw > 20e6 ? 'dynasty' : nw > 2e6 ? 'wealthy' : nw > 400000 ? 'upper' : nw > 60000 ? 'middle' : nw > 0 ? 'working' : 'poverty';
        const fam = F.make(n, { bracket, last: s.player.last, love: Math.round(U.clamp(s.familyHappiness, 10, 100)), generosity: 60, reputation: Math.round(U.clamp(s.prestige - 20, -50, 90)) });
        if (!parents.length && c.age < 18) {
            // No parent left: a relative becomes your guardian.
            const g = fam.parents[0];
            parents.push({ ...g, role: ['Mom', 'Mama'].includes(g.role) ? 'Aunt' : 'Uncle', bond: 50, guardian: true });
        }
        const lost = died ? [{ id: U.uid(), role: ['Female', 'Trans MTF'].includes(s.identity.gender) ? 'Mom' : ['Male', 'Trans FTM'].includes(s.identity.gender) ? 'Dad' : 'Parent', name: s.player.first, job: s.job.title, income: 0, bond: c.happiness, alive: false, degree: !!s.education, isFormerSelf: true }] : [];
        fam.parents = [...parents, ...lost]; fam.together = parents.length > 1; fam.stability = parents.length > 1 ? 70 : 0;
        fam.savings = died ? Math.max(0, (s.partner ? Math.round(est.net * 0.3) : 0)) : Math.max(0, Math.round(nw * 0.8));

        const inherit = died ? est.share : 0;
        if (c.age >= 18) {
            n.stage = 'adult';
            n.startAge = c.age;
            const a = c.adult || { career: 'Office associate', income: 3200 };
            n.income = n.previousIncome = a.income;
            n.job = { title: a.career, mode: 'onsite', happinessMod: 0 };
            n.cash = 2000 + inherit;
            n.family = parents.length ? fam : null; // an adult orphan has no parents to call
        } else {
            CH.start(n, { age: c.age, family: fam, keepLast: true });
            if (c.skills) n.kid.skills = { ...n.kid.skills, ...c.skills };
            n.kid.clubs = [...(c.clubs || [])].filter(id => D.CLUBS[id]);
            n.trustFund = inherit;
            n.happiness = c.happiness;
        }
        // An heir of someone who died inherits the companies and the legacy.
        if (died) {
            const heirHoldings = [...(s.holdings || [])];
            if (s.venture && s.venture.stage >= 5) heirHoldings.push({ ...s.venture, uid: U.uid(), held: true, ceo: 'hire', termSheet: null, offer: null });
            if (c.age >= 18) { n.holdings = heirHoldings; n.legacy = s.legacy || 0; }
            else if (heirHoldings.length) { n.pendingHoldings = heirHoldings; }
            n.perks = { heir: true, from: me.name, months: 24 };
            n.prestige = Math.round((s.prestige || 0) * 0.5);
            n.familyPrestigeBonus = Math.round(nw * 0.5); // the family name opens doors
            n.eliteInvites = [...new Set([...(s.memberships || []), ...(s.eliteInvites || []).slice(0, 2)])];
            G.unlock(n, 'next-generation');
        }
        if (c.genes) n.genes = c.genes;
        if (c.age >= 18 && BG.upbringing) BG.upbringing.fromChild(n, c);
        if (s.endless) n.endless = true;
        n.netWorthHistory = [Math.round(R.netWorth(n))];
        BG.state.current = n;
        const text = died
            ? `${me.name} passed away at ${me.age}. The estate was ${U.money(est.gross)}: ${est.pledge ? `${U.money(est.pledge)} went to charity as pledged, ` : ''}${est.tax ? `${U.money(est.tax)} in estate tax, ` : ''}and ${U.money(est.net)} ${s.will && s.will.mode !== 'equal' && est.heirs.length > 1 ? 'was divided as the will said' : `was split among ${est.heirs.length} child${est.heirs.length === 1 ? '' : 'ren'}`}. You received ${U.money(inherit)}${c.age < 18 ? ' (held in trust until you turn 18)' : ''}.`
            : `${me.name} stepped back and handed you the story. They're still around as your ${parents[0] ? parents[0].role.toLowerCase() : 'parent'}.`;
        G.note(`🌳 Generation ${n.dynasty.generation}: ${c.name} ${s.player.last}`, text, 'info');
        if (died) G.note('✨ Legacy perk: heir', 'Growing up with a legend has its perks: a respected family name (higher prestige ceiling, invitations to your parent\'s clubs), half their prestige, any family companies, less stress, and two years of "they\'d be proud of you" (+2 happiness a month).', 'good');
        BG.state.save();
        return true;
    };
    // When a minor heir grows up, the family companies become theirs.
    DY.adultHook = (s) => { if (s.pendingHoldings && s.stage === 'adult') { s.holdings = [...(s.holdings || []), ...s.pendingHoldings]; G.note('🏛️ The family companies', `At 18 the companies left to you came out of trust: ${s.pendingHoldings.map(h => h.name).join(', ')}.`, 'good'); s.pendingHoldings = null; } };

    // ---- Stress relief from the heir perk ----------------------------------------------------------
    if (BG.legacy) {
        const src = BG.legacy.stressSources;
        BG.legacy.stressSources = (s) => { const out = src(s); if (s.perks && s.perks.heir) out.push(['👑 Family safety net (heir perk)', -5]); return out; };
    }
})(window.BG = window.BG || {});
