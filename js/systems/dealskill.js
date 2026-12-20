/* Deal skill: a business education makes mergers & acquisitions go better.
   Business major = full bonus, economics major = half, an Executive MBA adds half (capped at 1.5).
   - Cheaper deals: you negotiate the price down (up to 12%).
   - Smoother integrations: acquisitions go smoothly more often (70% → up to 94%), and a messy one keeps more
     of the revenue.
   - Mergers of equals find synergy more often (65% → up to 92%). */
(function (BG) {
    const D = BG.data, U = BG.util, G = BG.game, LG = BG.legacy;
    const DS = BG.dealskill = {};
    DS.bonus = (s) => {
        const ed = s.education || (s.college && s.stage !== 'college' ? s.college : null);
        const major = ed && ed.major;
        const b = (major === 'business' ? 1 : major === 'econ' ? 0.5 : 0) + (s.upgrades && s.upgrades.mba ? 0.5 : 0);
        return Math.min(1.5, b);
    };
    DS.source = (s) => {
        const ed = s.education || {}, bits = [];
        if (ed.major === 'business') bits.push('business degree'); else if (ed.major === 'econ') bits.push('economics degree');
        if (s.upgrades && s.upgrades.mba) bits.push('MBA');
        return bits.join(' + ');
    };
    if (!LG || !LG.acquire) return;

    // Price: you know where the value is and how to negotiate.
    const price = LG.dealPrice;
    LG.dealPrice = (s, v, size) => {
        const p = price(s, v, size), b = DS.bonus(s);
        return b ? { ...p, price: Math.round(p.price * (1 - 0.08 * b) / 1000) * 1000, listed: p.price } : p;
    };
    // The first roll of the deal (smooth integration / synergy) gets better odds.
    const withLuck = (s, add, fn) => {
        const chance = U.chance;
        let first = true;
        U.chance = (p) => { if (first) { first = false; return chance(Math.min(0.97, p + add)); } return chance(p); };
        try { return fn(); } finally { U.chance = chance; }
    };
    const acquire = LG.acquire;
    LG.acquire = (s, which, size) => {
        const b = DS.bonus(s);
        if (!b) return acquire(s, which, size);
        const v = LG.company(s, which), rev0 = v ? v.revenue : 0;
        const ok = withLuck(s, 0.16 * b, () => acquire(s, which, size));
        if (ok && v) {
            const n = s.log[0], messy = n && /messy/.test(n.text);
            if (messy) { const extra = Math.round((v.revenue - rev0) * 0.2); v.revenue += extra; BG.venture.revalue(v); }
            if (n) n.text += ` 📊 Your ${DS.source(s)} paid off: you negotiated a lower price${messy ? ' and saved more of the customers in a rough integration' : ' and ran a clean integration'}.`;
        }
        return ok;
    };
    const merge = LG.merge;
    LG.merge = (s, which) => {
        const b = DS.bonus(s);
        if (!b) return merge(s, which);
        const ok = withLuck(s, 0.18 * b, () => merge(s, which));
        if (ok && s.log[0]) s.log[0].text += ` 📊 Your ${DS.source(s)} helped you structure the deal.`;
        return ok;
    };
    DS.line = (s) => DS.bonus(s) ? `<small class="muted">📊 Your ${DS.source(s)}: deals cost ~${Math.round(8 * DS.bonus(s))}% less, integrations go smoothly ${Math.round(Math.min(0.97, 0.7 + 0.16 * DS.bonus(s)) * 100)}% of the time (vs 70%), mergers find synergy ${Math.round(Math.min(0.97, 0.65 + 0.18 * DS.bonus(s)) * 100)}% (vs 65%).</small>` : '';
})(window.BG = window.BG || {});
