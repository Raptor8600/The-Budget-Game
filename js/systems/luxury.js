/* Billionaire toys: assets only the very richest can buy. Some hold value, some sink money,
   all of them change how the world sees you. */
(function (BG) {
    const D = BG.data, R = BG.rules, U = BG.util, G = BG.game;
    const LX = BG.luxury = {};
    const fail = (t, x) => { G.note(t, x, 'bad'); return false; };
    D.TROPHIES = {
        island: { icon: '🏝️', name: 'Private island', cost: 150e6, minNW: 500e6, upkeep: 400000, growth: 0.003, happy: 3, desc: 'Your own beach, your own dock, no neighbors. Holds its value.' },
        yacht: { icon: '🛥️', name: 'Superyacht', cost: 300e6, minNW: 1e9, upkeep: 2500000, growth: -0.004, happy: 4, social: 3, prestige: 5, desc: 'A crew of 40, a helipad, and a submarine. Loses value every month.' },
        media: { icon: '📰', name: 'Media empire (a newspaper and a TV network)', cost: 800e6, minNW: 2e9, upkeep: 0, growth: 0.001, profit: [-3e6, 4e6], image: 1.5, desc: 'Your public image improves every month, and once a month you can steer a headline.' },
        team: { icon: '🏟️', name: 'Pro sports franchise', cost: 2.5e9, minNW: 5e9, upkeep: 0, growth: 0.006, profit: [-2e6, 8e6], fame: 1, prestige: 15, desc: 'A team, a stadium, and a city that loves you (when you win).' },
        space: { icon: '🛰️', name: 'Private spaceflight', cost: 60e6, minNW: 1e9, once: true, desc: 'A week in orbit. You will talk about it forever.' }
    };
    LX.value = (s) => (s.trophies || []).reduce((a, t) => a + (t.value || 0), 0);
    LX.buy = (s, id) => {
        const T = D.TROPHIES[id];
        if (!T) return false;
        if (R.netWorth(s) < T.minNW) return fail('Not yet', `${T.name} is for people worth ${U.short(T.minNW)}+.`);
        if (s.cash < T.cost) return fail('Not enough cash', `${T.name} costs ${U.money(T.cost)} in cash.`);
        s.trophies = s.trophies || [];
        if (!T.once && s.trophies.some(t => t.id === id)) return fail('Already yours', `You already own a ${T.name.toLowerCase()}.`);
        s.cash -= T.cost;
        if (T.once) {
            G.adjust(s, 'happiness', 25); G.adjust(s, 'fame', 8); BG.upbringing.addWisdom(s, 3);
            G.unlock(s, 'astronaut');
            G.note('🛰️ You went to space', 'You saw the whole planet at once. Every problem you ever had fit inside your thumb. (+25 happiness, +8 fame)', 'good');
            return true;
        }
        s.trophies.push({ id, value: T.cost, since: s.month });
        if (T.prestige) G.adjust(s, 'prestige', T.prestige);
        G.unlock(s, 'trophy-asset');
        G.note(`${T.icon} You bought a ${T.name.toLowerCase()}`, T.desc, 'good');
        return true;
    };
    LX.sell = (s, id) => {
        const t = (s.trophies || []).find(x => x.id === id);
        if (!t) return false;
        const price = Math.round(t.value * 0.9);
        s.cash += price; s.taxYear.gains += Math.max(0, price - D.TROPHIES[id].cost);
        s.trophies = s.trophies.filter(x => x !== t);
        G.note(`${D.TROPHIES[id].icon} Sold`, `${D.TROPHIES[id].name} sold for ${U.money(price)}.`, 'info');
        return true;
    };
    // Media owners can push one headline a month.
    LX.headline = (s, arg) => {
        if (!(s.trophies || []).some(t => t.id === 'media')) return false;
        if (s.monthly.headline) return fail('One a month', 'Your editors push back if you meddle more than once a month.');
        const [dir, sector] = (arg || '').split(':');
        const ms = D.SECTORS[sector], bs = D.BIZ_SECTORS[sector];
        if (!ms && !bs) return false;
        s.monthly.headline = true;
        const up = dir === 'up';
        if (bs) s.bizNews.push({ sector, title: `${up ? '📈' : '📉'} Your network ${up ? 'hypes' : 'trashes'} ${bs.name.toLowerCase()}`, mult: up ? 1.08 : 0.92, months: 3 });
        if (ms) s.sectorMomentum[sector] = (s.sectorMomentum[sector] || 0) + (up ? 0.03 : -0.03);
        if (U.chance(0.12)) { s.publicImage = U.clamp((s.publicImage ?? 60) - 8, 0, 100); G.note('🗞️ Caught meddling', 'A leaked memo shows you told your newsroom what to cover. (-8 public image)', 'bad'); }
        else G.note('📰 Headline placed', `Your outlets ran with it: ${(ms || bs).name.toLowerCase()} ${up ? 'looks great' : 'looks shaky'} this month.`, 'info');
        return true;
    };
    LX.tick = (s) => {
        for (const t of s.trophies || []) {
            const T = D.TROPHIES[t.id];
            t.value = Math.round(t.value * (1 + T.growth + U.gauss() * 0.004));
            if (T.happy) G.adjust(s, 'happiness', T.happy);
            if (T.social) G.adjust(s, 'socialLife', T.social);
            if (T.fame) G.adjust(s, 'fame', T.fame);
            if (T.image) s.publicImage = U.clamp((s.publicImage ?? 60) + T.image, 0, 100);
            if (t.id === 'team' && U.chance(1 / 12)) { const win = U.chance(0.3); G.note(win ? '🏆 Your team won the championship!' : '🏟️ Season over', win ? 'Parade downtown. You held the trophy over your head. (+20 happiness, +5 fame)' : 'Not this year. The fans have opinions about your coach.', win ? 'good' : 'info'); if (win) { G.adjust(s, 'happiness', 20); G.adjust(s, 'fame', 5); t.value = Math.round(t.value * 1.05); } }
        }
    };
    const budget = R.budget;
    R.budget = (s) => {
        const b = budget(s);
        if (s.stage && s.stage !== 'adult') return b;
        for (const t of s.trophies || []) {
            const T = D.TROPHIES[t.id];
            const amt = -(T.upkeep || 0) + (T.profit ? Math.round((T.profit[0] + T.profit[1]) / 2) : 0); // average month (the budget must be the same every time it's shown)
            if (amt) { b.lines.push({ key: 'trophy-' + t.id, label: `${T.icon} ${T.name}`, amount: amt, taxable: amt > 0 }); b.toCash += amt; b.net += amt; }
        }
        return b;
    };
    const nw = R.netWorth;
    R.netWorth = (s) => nw(s) + LX.value(s);
    const status = R.statusSources;
    R.statusSources = (s) => { const out = status(s); for (const t of s.trophies || []) { const p = D.TROPHIES[t.id].prestige; if (p) out.push([`${D.TROPHIES[t.id].icon} ${D.TROPHIES[t.id].name}`, Math.round(p / 2)]); } return out; };
})(window.BG = window.BG || {});
