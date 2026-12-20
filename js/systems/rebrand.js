/* Rebranding: rename a company you own (your startup or a holding).
   Early on it's just paperwork. Once the company has customers, a rebrand means agencies, lawyers, new signs and
   a new logo, priced off revenue, and the market reacts: most land fine, some are a hit, a few flop. A public
   company also gets a new ticker. One rebrand per company per year. */
(function (BG) {
    const D = BG.data, U = BG.util, G = BG.game;
    const RB = BG.rebrand = {};
    const fail = (t, x) => { G.note(t, x, 'bad'); return false; };
    RB.company = (s, which) => which === 'venture' ? s.venture : (s.holdings || []).find(h => h.uid === which);
    RB.cost = (v) => {
        if (!v) return 0;
        if (v.stage <= 1 && !(v.revenue > 0)) return 500; // just filing a name change
        const base = Math.min(25e6, Math.max(10000, Math.round((v.revenue || 0) * 2 / 1000) * 1000));
        return base + (v.public ? 500000 : 0);
    };
    RB.cooldown = (s, v) => v && v.rebrandedAt !== undefined ? Math.max(0, v.rebrandedAt + 12 - s.month) : 0;
    RB.suggest = () => `${U.pick(['Nova', 'Bright', 'Kindred', 'Atlas', 'Bloom', 'Echo', 'Pioneer', 'Summit', 'Lumen', 'Harbor', 'Vela', 'Cobalt'])} ${U.pick(['Labs', 'Co.', 'Works', 'Studio', 'Group', 'Collective', 'Systems', 'Brands'])}`;
    RB.ticker = (name) => (name.replace(/[^A-Za-z]/g, '').toUpperCase() + 'XXXX').slice(0, 4);
    RB.rename = (s, which, name) => {
        const v = RB.company(s, which);
        if (!v) return false;
        name = String(name || '').replace(/\s+/g, ' ').trim().slice(0, 30);
        if (name.length < 2) return fail('Pick a name', 'A company name needs at least 2 characters.');
        if (name.toLowerCase() === v.name.toLowerCase()) return fail('Same name', `${v.name} is already called that.`);
        const wait = RB.cooldown(s, v);
        if (wait) return fail('Too soon', `${v.name} just rebranded. Customers need time: try again in ${wait} month${wait > 1 ? 's' : ''}.`);
        const cost = RB.cost(v);
        if (v.cash >= cost) v.cash -= cost;
        else if (s.cash >= cost) s.cash -= cost;
        else return fail('Not enough cash', `The rebrand costs ${U.money(cost)} (agency, legal, new signs). Neither ${v.name} nor you have that much on hand.`);
        const old = v.name;
        v.formerNames = [...(v.formerNames || []), old].slice(-5);
        v.name = name; v.rebrandedAt = s.month;
        let effect = '';
        if (cost > 500) {
            const r = Math.random();
            if (r < 0.25) { v.traction = U.clamp((v.traction || 0) + 10, 0, 100); v.hype = Math.min(1.5, (v.hype || 1) + 0.05); effect = ' The new brand is a hit: people are talking about it. (+10 traction)'; }
            else if (r < 0.85) { v.traction = U.clamp((v.traction || 0) - 3, 0, 100); effect = ' A few customers got confused, but it settled in quickly. (-3 traction)'; }
            else { v.traction = U.clamp((v.traction || 0) - 10, 0, 100); effect = ' The internet hates it. Memes about the logo. It\'ll blow over. (-10 traction)'; }
        }
        let tick = '';
        if (v.public) { const t = RB.ticker(name); tick = ` It now trades as $${t} (was $${v.public.ticker}).`; v.public.ticker = t; }
        if (BG.venture.revalue && !v.public) BG.venture.revalue(v);
        G.note(`🏷️ ${old} is now ${name}`, `Rebrand done for ${U.money(cost)}.${tick}${effect}`, 'info');
        G.unlock(s, 'rebrand');
        return true;
    };
    D.ACHIEVEMENTS.push({ id: 'rebrand', icon: '🏷️', title: 'New Name, Who Dis', desc: 'Rebrand one of your companies.' });

    RB.button = (s, which) => {
        const v = RB.company(s, which), { btn } = BG.views.helpers;
        if (!v) return '';
        const wait = RB.cooldown(s, v);
        return btn('rebrand', wait ? `🏷️ Rebrand (in ${wait} mo)` : `🏷️ Rename / rebrand (${U.short(RB.cost(v))})`, { arg: which, kind: 'ghost', disabled: !!wait, title: v.formerNames ? `Formerly ${v.formerNames.join(', ')}` : 'Give the company a new name' });
    };
})(window.BG = window.BG || {});
