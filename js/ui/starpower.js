/* Star power: what your fame and skill are actually worth.
   Fame and skill both stop at 100, but the money doesn't: two people at fame 100 can earn $10k or $2M
   a month depending on how big their audience is and how many ways they cash in. This shows:
   - Fame with a tier (Unknown ... Icon) and your real reach (total fans across your careers).
   - Earning power: what fame and your creative work pay each month, on a money scale from $1k to $10M,
     broken down by source, plus a tip when fame and money don't match.
   - Skill with a tier and what it does to each move. */
(function (BG) {
    const U = BG.util, R = BG.rules, D = BG.data;
    const SP = BG.starPower = {};
    const $ = U.money, esc = U.esc;
    const bar = (v, tone) => `<div class="meter" role="meter" aria-valuenow="${Math.round(v)}" aria-valuemin="0" aria-valuemax="100"><div class="meter-fill tone-${tone}" style="width:${U.clamp(Math.round(v), 0, 100)}%"></div></div>`;
    const tier = (list, v) => list.reduce((a, t) => (v >= t[0] ? t : a), list[0]);

    SP.FAME_TIERS = [[0, 'Unknown', 'Nobody recognizes you yet'], [10, 'Locally known', 'Recognized around town'], [25, 'Rising', 'People are starting to talk'], [45, 'Known', 'Strangers recognize you'],
        [65, 'Celebrity', 'Paparazzi know your car'], [85, 'A-list', 'A household name'], [97, 'Icon', 'One name is enough']];
    SP.MONEY_TIERS = [[0, 'Pocket money'], [2000, 'Side income'], [10000, 'Day-job money'], [50000, 'Rich-person money'], [250000, 'Very rich'], [1000000, 'Mogul money'], [5000000, 'Empire']];
    SP.SKILL_TIERS = [[0, 'Beginner'], [20, 'Amateur'], [40, 'Skilled'], [60, 'Pro'], [80, 'Expert'], [95, 'Master']];
    SP.fameTier = (f) => tier(SP.FAME_TIERS, f || 0);
    SP.skillTier = (k) => tier(SP.SKILL_TIERS, k || 0)[1];
    SP.moneyTier = (m) => tier(SP.MONEY_TIERS, m)[1];
    // $1k/mo = empty bar, $10M/mo = full (each step of 10x is a quarter of the bar).
    SP.moneyPct = (m) => m <= 1000 ? Math.max(0, m / 1000 * 3) : U.clamp((Math.log10(m) - 3) / 4 * 100, 0, 100);

    // Fans across every creative career (the agency lets you have several).
    SP.reach = (s) => {
        const cs = BG.fameplus ? BG.fameplus.careers(s) : [s.creative].filter(Boolean);
        return cs.reduce((a, c) => a + (c.followers || 0), 0);
    };
    const MINE = /^(creative|fame|creator-|agency-)/;
    // Monthly pay from fame and creative work (what arrives with Next month), by source.
    SP.sources = (s) => {
        let lines = [];
        try { lines = R.budget(s).lines.filter(l => MINE.test(l.key) && l.amount); } catch (e) { lines = []; }
        return lines.map(l => ({ label: l.label, amount: l.amount }));
    };
    SP.monthly = (s) => SP.sources(s).reduce((a, l) => a + l.amount, 0);
    SP.tip = (s, m) => {
        const f = s.fame || 0, c = s.creative;
        if (f >= 60 && m < 100000) return `💡 You're famous, but it isn't paying much yet. Money comes from your <b>audience size</b> and how many ways you cash in: grow your fans${c && BG.creatorBiz && BG.creatorBiz.is(s) ? ', set up the revenue streams below' : ''}, sign with a talent agency for more careers, or start a company that sells to your fans.`;
        if (f < 40 && m >= 250000) return '💡 Quietly rich: your work earns far more than your fame suggests.';
        if (f >= 20 && m >= 1000000) return '💡 Fame alone pays at most about $50k/mo in appearances. The rest comes from your audience and businesses.';
        return '';
    };

    // The fame + earnings block on the Hustle tab.
    SP.box = (s) => {
        const f = s.fame || 0, [, name, desc] = SP.fameTier(f), reach = SP.reach(s);
        const src = SP.sources(s), m = src.reduce((a, l) => a + l.amount, 0);
        const ce = s.creativeEarnings || { history: [] }, year = (ce.history || []).reduce((a, b) => a + b, 0);
        const bits = src.filter(l => l.amount > 0).sort((a, b) => b.amount - a.amount).slice(0, 4).map(l => `${l.label.replace(/\s*\(.*\)$/, '').replace(/^Fame: /, '')} ${U.short(l.amount)}`);
        const tip = SP.tip(s, m);
        return `<div class="star-power">
            <label>Fame <b>${Math.round(f)}</b> · ⭐ ${name} <small class="muted">${desc}${reach ? ` · reach ${U.compact(reach)} fans` : ''}</small></label>${bar(f, 'pink')}
            <label>💰 Earning power <b>${$(m)}/mo</b> · ${SP.moneyTier(m)} <small class="muted">${bits.length ? bits.join(' · ') : 'no steady income from fame yet'}${year ? ` · last 12 months ${U.short(year)}` : ''}</small></label>${bar(SP.moneyPct(m), 'good')}
            <div class="star-scale muted"><small>$1k</small><small>$10k</small><small>$100k</small><small>$1M</small><small>$10M/mo</small></div>
            ${tip ? `<small class="star-tip">${tip}</small>` : ''}
        </div>`;
    };
    // Skill line: tier and what it does.
    SP.skillLine = (c) => {
        const k = Math.round(c.skill || 0);
        return `<label class="star-skill">Skill <b>${k}</b> · ${SP.skillTier(k)} <small class="muted">your moves gain about ×${(1 + k / 100).toFixed(1)} what a beginner's do${c.path === 'painter' ? ', and your paintings sell for more' : ''}</small></label>`;
    };
    // Short form for the Home tab.
    SP.short = (s) => `${SP.fameTier(s.fame)[1]} · earning ${U.short(SP.monthly(s))}/mo`;
})(window.BG = window.BG || {});
