/* "Next Month": runs every system once, in a fixed order, and returns a recap. */
(function (BG) {
    const D = BG.data, R = BG.rules, U = BG.util, G = BG.game;
    const M = BG.month = {};

    // Anything that must be settled before time moves on.
    M.blocker = (s) => {
        if (s.dead) return 'This character has passed away. Choose an heir or start a new life.';
        if (s.pendingVet) {
            const pet = s.pets.find(p => p.id === s.pendingVet);
            if (pet) return `${pet.name} needs the vet. Pay or decline first (Life tab).`;
            s.pendingVet = null;
        }
        return null;
    };

    function randomEvents(s) {
        // Life events: 0-2 per month, more likely on harder modes and when unhappy.
        let chance = 0.2 * s.difficulty + (s.happiness < 40 ? 0.15 : 0);
        let pool = D.LIFE_EVENTS(s);
        let count = 0;
        while (count < 2 && pool.length && U.chance(chance)) {
            const ev = U.pick(pool);
            pool = pool.filter(e => e !== ev);
            G.applyEvent(s, ev);
            count++;
            chance *= 0.5;
        }
        if (U.chance(0.2)) G.applyEvent(s, U.pick(D.WACKY_EVENTS));
        if (R.isQueer(s) && U.chance(0.12)) {
            const q = D.QUEER_EVENTS(s);
            if (q.length) G.applyEvent(s, U.pick(q));
        }
        if (R.isFemme(s) && U.chance(0.06)) {
            const f = D.FEM_EVENTS.filter(e => !e.when || e.when(s));
            G.applyEvent(s, U.pick(f));
        }
        const eth = s.identity.ethnicity;
        if (eth && eth !== 'none' && U.chance(0.06)) {
            const c = D.CULTURE_EVENTS(s)[eth];
            if (c && c.length) G.applyEvent(s, U.pick(c));
        }
        if (R.bias(s) < 1 && U.chance(0.06)) {
            const b = D.BIAS_EVENTS(s);
            if (b.length) G.applyEvent(s, U.pick(b));
        }
    }

    // Tax season every 12 months. Job pay was withheld (the old random bill/refund stays for that),
    // everything else is settled from s.taxYear. Loans are never income.
    function taxes(s) {
        if (s.month % 12 !== 0) return;
        const est = R.taxEstimate(s);
        const parts = [];
        let total = 0;
        if (s.income > 0 && !s.unemployedMonths) {
            const base = s.income;
            const w2 = U.chance(0.35) ? Math.floor(base * U.rand(0.05, 0.3)) : -Math.floor(base * U.rand(0.05, 0.4));
            total += w2;
            parts.push(w2 >= 0 ? `owed ${U.money(w2)} on your paycheck withholding` : `got ${U.money(-w2)} back on your paycheck withholding`);
        }
        if (est.ordTax) parts.push(`${U.money(est.ordTax)} on ${U.money(est.ordinary)} of other income (business, founder pay, interest, creative work)`);
        if (est.gainsTax) parts.push(`${U.money(est.gainsTax)} on investment gains`);
        if (est.prepaid) parts.push(`${U.money(est.prepaid)} already paid during the year (the monthly "taxes set aside")`);
        if (est.deductible) parts.push(`${U.money(est.deductible)} of donations deducted${est.credit ? ` (${U.money(est.credit)} back)` : ''}`);
        total += est.due;
        s.cash -= total;
        s.lastTax = { month: s.month, total, ...est };
        if (total <= 0 && R.netWorth(s) >= 1000000) G.unlock(s, 'loophole');
        s.taxYear = { ordinary: 0, gains: 0, donations: 0, exitGains: 0 };
        G.note(total > 0 ? 'Tax season 💸' : 'Tax refund 💰', `${total > 0 ? `You paid ${U.money(total)}` : `You got ${U.money(-total)} back`}. ${parts.join('; ')}.`, total > 0 ? 'bad' : 'good');
    }

    function happinessDecay(s) {
        if (s.weddingGlow > 0) { s.weddingGlow--; return 0; }
        let decay = 8 + s.difficulty * 2 + (s.job.happinessMod || 0) + D.LIFESTYLES[s.lifestyle].decay;
        for (const [k, u] of Object.entries(D.UPGRADES)) if (s.upgrades[k] && u.decay) decay += u.decay;
        if (s.health === 'Sick') decay += 10;
        if (s.partner && s.partner.sick) decay += 5;
        decay += s.children.filter(c => c.sick).length * 3;
        const drain = Math.max(1, decay);
        G.adjust(s, 'happiness', -drain);

        if (s.health === 'Sick' && s.income > 0) {
            const docked = Math.round(Math.min(s.income, 200 + s.income * 0.1));
            s.cash -= docked;
            G.note('Sick at work 🤒', `You performed poorly while sick. Pay docked by ${U.money(docked)}.`, 'bad');
        }
        return drain;
    }

    M.advance = () => {
        const s = BG.state.current;
        const blocked = M.blocker(s);
        if (blocked) { G.note('Hold on', blocked, 'bad'); return null; }

        const before = { cash: s.cash, nw: R.netWorth(s), happiness: s.happiness, month: s.month };
        G.beginRecap();
        BG.expirePrompts(s);

        // 1. Get paid and pay the bills: exactly the lines shown in "This Month".
        const budget = R.budget(s);
        s.cash += budget.toCash;
        s.savings += budget.toSavings;
        s.taxYear.ordinary += budget.lines.filter(l => l.taxable).reduce((sum, l) => sum + l.amount, 0);
        if (BG.estTax) BG.estTax.record(s, budget);

        // 2. The world moves.
        const adult = !s.stage || s.stage === 'adult';
        BG.economy.tick(s);
        let drain;
        if (adult) {
            BG.career.tick(s);
            BG.venture.tick(s, budget);
            BG.creative.tick(s, budget);
            BG.life.tick(s);
            BG.society.tick(s);
            BG.groups.tick(s);
            BG.legacy.tick(s);
            BG.family.tick(s);
            BG.dynasty.tick(s);
            BG.upbringing.tick(s);
            BG.aging.tick(s);
            BG.security.tick(s);
            BG.professions.tick(s);
            BG.politics.tick(s);
            BG.luxury.tick(s);
            BG.neuro.tick(s);
            BG.heritage.tick(s);
            BG.persona.tick(s);
            // Student loan payments (the budget line) come off the balance.
            let pay = -((budget.lines.find(l => l.key === 'student') || {}).amount || 0);
            for (const l of s.loans.filter(l => l.type === 'student')) { const p = Math.min(l.amount, pay); l.amount -= p; pay -= p; }
            s.loans = s.loans.filter(l => l.amount > 0);
            randomEvents(s);
            taxes(s);
            drain = happinessDecay(s);
        } else {
            BG.childhood.tick(s, budget);
            taxes(s);
            drain = BG.childhood.decay(s);
        }

        // Negative net worth caps happiness.
        const nw = R.netWorth(s);
        if (nw < 0 && s.happiness > 20) {
            s.happiness = 20;
            G.note('Money stress', 'Your negative net worth caps happiness at 20% until you are solvent.', 'bad');
        }

        // 3. New month (and maybe a birthday: endless mode stretches the years).
        const ageBefore = U.age(s.month, s);
        s.month++;
        BG.upbringing.ageTick(s);
        if (U.age(s.month, s) > ageBefore) { if (s.stage === 'child') BG.childhood.birthday(s); BG.upbringing.birthday(s); }
        BG.dynasty.adultHook(s);
        s.monthly = BG.state.newMonthly();
        BG.legacy.newMonth(s);
        s.netWorthHistory.push(Math.round(R.netWorth(s)));
        if (s.netWorthHistory.length > 120) s.netWorthHistory.shift();

        G.checkAchievements(s); // so unlocks land in the recap, not as stray toasts
        const notes = G.endRecap();
        const recap = {
            month: before.month,
            budget,
            notes,
            cashDelta: s.cash - before.cash,
            nwDelta: R.netWorth(s) - before.nw,
            happinessDelta: s.happiness - before.happiness,
            drain
        };
        return recap; // caller shows the recap, then calls G.commit() (victory dialog queues after it)
    };
})(window.BG = window.BG || {});
