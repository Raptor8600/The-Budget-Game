/* Fertility and age. Having a baby gets harder with age, and at some point a method stops working:
   - Together (with your spouse): uses the younger spouse's age. Easy until 34, harder each year to 44.
   - IVF with a donor: works until about 50 (odds fall after 40).
   - Surrogate: works until about 55.
   Better healthcare buys time: elite care adds 3 years, and a private longevity clinic (ovarian
   rejuvenation, embryo banking, a team of reproductive specialists) adds 15 years and better odds.
   Adoption: agencies place children with parents up to 60 (the younger spouse's age counts), no matter the healthcare.
   Trying when you're past every limit says so right away, with the ages that apply. */
(function (BG) {
    const D = BG.data, U = BG.util, G = BG.game, HG = BG.heritage;
    const FT = BG.fertility = {};
    const fail = (title, text) => { G.note(title, text, 'bad'); return false; };
    // [age where odds start falling, last age it works]
    FT.LIMITS = { together: [34, 44], donor: [40, 50], surrogate: [45, 55] };
    FT.bonus = (s) => s.healthcare === 'longevity' ? 15 : s.healthcare === 'elite' ? 3 : 0;
    FT.ageFor = (s, method) => {
        const me = U.age(s.month, s);
        if (method !== 'together' || !s.partner) return me;
        const p = BG.spouse ? BG.spouse.age(s, s.partner) : (s.partner.age || me);
        return Math.min(me, p);
    };
    // Odds a try works this time (0 = not possible at this age).
    FT.odds = (s, method) => {
        const L = FT.LIMITS[method];
        if (!L) return 1;
        const b = FT.bonus(s), a = FT.ageFor(s, method), soft = L[0] + b, hard = L[1] + b;
        if (a > hard) return 0;
        const base = method === 'together' ? 0.85 : method === 'donor' ? 0.7 : 0.8;
        const odds = a <= soft ? base : base * (1 - 0.85 * (a - soft) / Math.max(1, hard - soft));
        return Math.round(Math.min(0.95, odds + (s.healthcare === 'longevity' ? 0.1 : 0)) * 100) / 100;
    };
    FT.block = (s, method) => {
        if (FT.odds(s, method) > 0) return '';
        const L = FT.LIMITS[method], hard = L[1] + FT.bonus(s), who = method === 'together' && s.partner ? 'the younger of you is' : 'you\'re';
        const fix = s.healthcare === 'longevity' ? '' : ` A private longevity clinic${s.healthcare === 'elite' ? '' : ' (or elite care, a little)'} can push this later.`;
        return `Past the age for this: ${who} ${FT.ageFor(s, method)} (works until about ${hard}).${fix}`;
    };
    FT.label = (s, method) => {
        const o = FT.odds(s, method);
        if (!FT.LIMITS[method]) return '';
        if (!o) return `<small class="neg">${FT.block(s, method)}</small>`;
        return `<small class="muted">Odds each try at ${FT.ageFor(s, method)}: about ${Math.round(o * 100)}%${s.healthcare === 'longevity' ? ' (🧪 longevity clinic)' : ''}</small>`;
    };
    // ---- Adoption age, and "too old for everything" -----------------------------------------------
    FT.ADOPT_MAX = 60;
    FT.adoptAge = (s) => { const me = U.age(s.month, s), p = s.partner; if (!p || p.status !== 'married') return me; return Math.min(me, BG.spouse ? BG.spouse.age(s, p) : (p.age || me)); };
    FT.canAdopt = (s) => FT.adoptAge(s) <= FT.ADOPT_MAX;
    FT.adoptBlock = (s) => FT.canAdopt(s) ? '' : `Adoption agencies don't place children with parents over ${FT.ADOPT_MAX}${s.partner && s.partner.status === 'married' ? ' (the younger of you counts)' : ''}, and ${s.partner && s.partner.status === 'married' ? 'the younger of you is' : 'you\'re'} ${FT.adoptAge(s)}.`;
    FT.tooOldForBaby = (s) => Object.keys(FT.LIMITS).every(m => !FT.odds(s, m));
    FT.babyBlock = (s) => {
        const b = FT.bonus(s), age = U.age(s.month, s);
        return `At ${age} you're past the age for every way to have a baby: together with a spouse until about ${FT.LIMITS.together[1] + b}, IVF with a donor until about ${FT.LIMITS.donor[1] + b}, a surrogate until about ${FT.LIMITS.surrogate[1] + b}.${s.healthcare === 'longevity' ? '' : ' A private longevity clinic would push these back about 15 years.'} ${FT.canAdopt(s) ? `You can still adopt (until ${FT.ADOPT_MAX}).` : 'You\'re also past the age to adopt.'}`;
    };
    const adopt = BG.life.adoptChild;
    BG.life.adoptChild = (s, ...a) => FT.canAdopt(s) ? adopt(s, ...a) : fail('Too old to adopt', FT.adoptBlock(s));

    // Wrap the outermost baby function.
    const have = HG.haveBaby;
    HG.haveBaby = (s, name, sex, method, donorId) => {
        const o = FT.odds(s, method);
        if (!o) return fail('Not possible at this age', FT.tooOldForBaby(s) ? FT.babyBlock(s) : `${FT.block(s, method)} Try another method above.`);
        // A failed try: "together" costs nothing but time; IVF and surrogacy failures are handled (and charged) inside.
        if (method === 'together' && !U.chance(o)) {
            G.adjust(s, 'happiness', -3);
            G.note('🍼 Not this time', `You've been trying, but no luck yet. At ${FT.ageFor(s, method)}, the odds are about ${Math.round(o * 100)}% each try.${FT.bonus(s) ? '' : ' Fertility doctors and better healthcare can help.'} (-3 happiness)`, 'info');
            return true;
        }
        // IVF/surrogate: age makes the built-in failure chance worse.
        if (method !== 'together' && D.BABY_METHODS[method] && !U.chance(Math.min(1, o / (method === 'donor' ? 0.7 : 0.8)))) {
            const M = D.BABY_METHODS[method], cost = Math.round(M.cost * 0.6);
            if (s.cash < cost) return fail('Not enough cash', `${M.name} costs ${U.money(M.cost)}.`);
            s.cash -= cost; G.adjust(s, 'happiness', -8);
            G.note(`${M.icon} Not this time`, `The cycle didn't take. At ${FT.ageFor(s, method)} it's harder (about ${Math.round(o * 100)}% a try). (${U.money(cost)} spent, -8 happiness)`, 'bad');
            return true;
        }
        const r = have(s, name, sex, method, donorId);
        if (r && FT.ageFor(s, method) >= 50 && s.children.at(-1) && s.children.at(-1).age === 0) G.unlock(s, 'late-bloomer-parent');
        return r;
    };
    D.ACHIEVEMENTS.push({ id: 'late-bloomer-parent', icon: '🧪', title: 'Never Too Late', desc: 'Have a baby at 50 or older.' });
})(window.BG = window.BG || {});
