/* Buy back shares from your investors (angels, seed and later rounds, secondary buyers).
   Private companies only (public ones: buy on the market). Investors sell at a premium over today's value,
   because they're giving up future upside, and only after they've held for a year.
   You can pay yourself (your stake grows, and it counts as money you put in) or have the company pay
   (the shares are retired, so everyone left owns a bigger slice). */
(function (BG) {
    const D = BG.data, U = BG.util, G = BG.game, V = BG.venture, LG = BG.legacy;
    const BO = BG.buyout = {};
    const fail = (title, text) => { G.note(title, text, 'bad'); return false; };
    const LOCK = 12;
    const label = (round) => round === 'Angel' ? '👼 Angel investor' : `🏦 ${round} investors`;

    // The other shareholders, as fractions of the company. Rebuilt from the funding history for older saves,
    // then kept up to date. Anything we can't trace (mergers, IPO raises) shows as "Other shareholders".
    BO.cap = (s, v) => {
        if (!v.cap) {
            v.cap = [];
            for (const r of v.rounds || []) {
                const dil = r.post ? Math.min(0.9, r.amount / r.post) : 0;
                for (const h of v.cap) h.pct *= 1 - dil;
                v.cap.push({ id: U.uid(), label: label(r.round), round: r.round, pct: dil, month: 0, paid: r.amount });
            }
        }
        const others = Math.max(0, 1 - v.ownership), sum = v.cap.reduce((a, h) => a + h.pct, 0);
        if (sum > others + 1e-6 && sum > 0) for (const h of v.cap) h.pct *= others / sum;
        else if (others - sum > 0.001) {
            let o = v.cap.find(h => h.round === 'other');
            if (!o) { o = { id: U.uid(), label: '👥 Other shareholders', round: 'other', pct: 0, month: 0 }; v.cap.push(o); }
            o.pct += others - sum;
        }
        v.cap = v.cap.filter(h => h.pct > 0.0005);
        return v.cap;
    };
    const accept = V.acceptTerms;
    V.acceptTerms = (s, ...a) => {
        const v = s.venture, t = v && v.termSheet;
        if (v && t) BO.cap(s, v);
        const ok = accept(s, ...a);
        if (ok && v && t) {
            const dil = t.amount / (t.pre + t.amount);
            for (const h of v.cap) h.pct *= 1 - dil;
            v.cap.push({ id: U.uid(), label: label(t.round), round: t.round, pct: dil, month: s.month, paid: t.amount });
        }
        return ok;
    };
    const secondary = V.secondary;
    V.secondary = (s, ...a) => {
        const v = s.venture;
        if (v) BO.cap(s, v);
        const before = v ? v.ownership : 0;
        const ok = secondary(s, ...a);
        if (ok && v && before > v.ownership) {
            let h = v.cap.find(x => x.round === 'secondary');
            if (!h) { h = { id: U.uid(), label: '🤝 Secondary buyers', round: 'secondary', pct: 0, month: s.month }; v.cap.push(h); }
            h.pct += before - v.ownership; h.month = s.month;
        }
        return ok;
    };

    BO.premium = (v, h) => (h.round === 'Angel' || h.round === 'Seed' ? 1.3 : 1.2) - (v.stage >= 5 ? 0.1 : 0);
    BO.quote = (s, v, h, part = 1) => {
        const pct = h.pct * part, price = Math.round(v.valuation * pct * BO.premium(v, h));
        return { pct, price, mineAfterSelf: v.ownership + pct, mineAfterCo: v.ownership / (1 - pct) };
    };
    BO.block = (s, v, h) => {
        if (!v) return 'No company.';
        if (v.public) return 'It\'s public now: buy shares on the market instead.';
        if (h && h.month && s.month - h.month < LOCK) return `They invested ${s.month - h.month} month${s.month - h.month === 1 ? '' : 's'} ago and won't sell this soon (${LOCK - (s.month - h.month)} more months).`;
        return '';
    };
    // who: 'me' (your own cash) or 'co' (the company's cash). part: 1 or 0.5.
    BO.buy = (s, which, id, who, part) => {
        const v = LG.company(s, which);
        if (!v) return false;
        const h = BO.cap(s, v).find(x => x.id === id);
        if (!h) return false;
        const block = BO.block(s, v, h);
        if (block) return fail('Not possible', block);
        const q = BO.quote(s, v, h, part);
        if (who === 'co') {
            if (v.cash < q.price) return fail('Not enough company cash', `${v.name} has ${U.money(v.cash)}; this costs ${U.money(q.price)}.`);
            v.cash -= q.price;
            // Retired shares: everyone left owns a bigger slice.
            const keep = 1 - q.pct;
            h.pct -= q.pct;
            v.ownership /= keep;
            for (const x of v.cap) x.pct /= keep;
        } else {
            if (s.cash < q.price) return fail('Not enough cash', `This costs ${U.money(q.price)}; you have ${U.money(s.cash)}.`);
            s.cash -= q.price;
            h.pct -= q.pct;
            v.ownership += q.pct;
            v.invested = (v.invested || 0) + q.price;
        }
        v.ownership = Math.min(1, v.ownership);
        BO.cap(s, v);
        G.adjust(s, 'happiness', 3);
        if (v.ownership >= 0.999) G.unlock(s, 'all-mine');
        G.note('🤝 Bought back', `${who === 'co' ? `${v.name} paid` : 'You paid'} ${U.money(q.price)} for ${part < 1 ? 'half of ' : ''}the ${((n) => n + (n.endsWith('s') ? "'" : "'s"))(h.label.replace(/^\S+ /, '').toLowerCase())} shares (${U.pct(q.pct, 1)} of the company). You now own ${U.pct(v.ownership, 1)}.`, 'good');
        return true;
    };
    D.ACHIEVEMENTS.push({ id: 'all-mine', icon: '🔑', title: 'All mine', desc: 'Buy out every investor and own 100% of a company.' });

    BO.button = (s, which) => {
        const v = LG.company(s, which);
        if (!v || v.public || v.ownership >= 0.999 || !BO.cap(s, v).length) return '';
        return BG.views.helpers.btn('buyout', '🤝 Buy back shares', { arg: which, small: true, kind: 'ghost', title: 'Buy out your investors, at a premium' });
    };
})(window.BG = window.BG || {});
