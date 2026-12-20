/* Your startup's team. Every hire has a role, and every role pays you back in its own way:
   - 🛠️ Engineer: "Build product" goes further, and traction rises on its own every month.
   - 📣 Salesperson: brings in new revenue every month (the core of "making more money").
   - 📈 Marketer: makes all your revenue grow faster, every month.
   - 🧾 Operations: cuts costs (burn and cost of sales), so more of your revenue is profit.
   Each person costs the same: they add to your monthly burn. A good hire pays for itself; the team card shows
   what each role is earning you right now. */
(function (BG) {
    const D = BG.data, U = BG.util, G = BG.game, V = BG.venture;
    const TM = BG.team = {};
    D.TEAM_ROLES = {
        eng: { icon: '🛠️', name: 'Engineer', plural: 'Engineers', what: '"Build product" gives +15% traction each, +0.6 traction a month on their own, and a better product keeps customers (+0.3% revenue growth a month each)' },
        sales: { icon: '📣', name: 'Salesperson', plural: 'Salespeople', what: 'Brings in new revenue every month: about $600 + 1.2% of current revenue each (until you saturate the market)' },
        mkt: { icon: '📈', name: 'Marketer', plural: 'Marketers', what: 'All your revenue grows +0.8% faster every month each (up to +4%)' },
        ops: { icon: '🧾', name: 'Operations', plural: 'Operations', what: 'Cuts burn and cost of sales by 8% each (up to 32%), so more revenue is profit. Only pays for itself once your monthly costs are big' }
    };
    TM.roles = (v) => (v.roles = v.roles || { eng: 0, sales: 0, mkt: 0, ops: 0 });
    TM.n = (v, r) => (TM.roles(v)[r] || 0);
    // Old saves: spread existing hires across engineering and sales.
    TM.fix = (v) => {
        if (!v || v.roles) return;
        const r = TM.roles(v), extra = Math.max(0, (v.team || 1) - 1);
        for (let i = 0; i < extra; i++) r[['eng', 'sales', 'mkt', 'ops'][i % 4]]++;
    };
    BG.state.fixups.push((s) => { TM.fix(s.venture); (s.holdings || []).forEach(TM.fix); });

    TM.hireCost = (v) => Math.round(5000 * (1 + v.stage * 0.5));
    TM.fit = (v) => (v.fit === undefined ? 1 : v.fit);
    TM.salesAdd = (v) => v.stage < 1 ? 0 : Math.round(TM.n(v, 'sales') * (600 + v.revenue * 0.012) * TM.fit(v) * Math.max(0, 1 - v.revenue / V.tam(v)));
    TM.mktRate = (v) => Math.min(0.04, TM.n(v, 'mkt') * 0.008 + TM.n(v, 'eng') * 0.003);
    TM.opsCut = (v) => Math.min(0.32, TM.n(v, 'ops') * 0.08);
    // What one more ops hire would save each month right now (vs. what they cost).
    TM.opsValue = (v) => { const cut = TM.opsCut(v), base = (V.burn(v) + (v.revenue - V.gross(v))) / Math.max(0.01, 1 - cut); return Math.round(base * Math.max(0, Math.min(0.32, cut + 0.08) - cut)); };
    TM.engDrift = (v) => Math.min(4, TM.n(v, 'eng') * 0.6);

    // Hire for a role (defaults to whichever role you have the fewest of).
    const hire = V.hire;
    V.hire = (s, role) => {
        const v = s.venture; if (!v) return false;
        TM.fix(v);
        role = D.TEAM_ROLES[role] ? role : Object.keys(D.TEAM_ROLES).sort((a, b) => TM.n(v, a) - TM.n(v, b))[0];
        const note = G.note; G.note = (t, ...a) => /New hire/.test(t) ? undefined : note(t, ...a); // swap the generic note for a specific one
        let ok; try { ok = hire(s); } finally { G.note = note; } // uses a move, +1 team, +3 traction
        if (!ok) return ok;
        TM.roles(v)[role]++;
        const R0 = D.TEAM_ROLES[role];
        G.note(`${R0.icon} Hired: ${R0.name.toLowerCase()}`, `${v.name} now has ${v.team} people. What they do for you: ${R0.what}. Cost: about ${U.money(TM.hireCost(v))}/mo more burn.${(BG.venture.TEAM_MOVES || []).some(([n]) => n === v.team) ? ` With a team this size you can do <b>${BG.venture.moves(s)} things a month</b> now (+1).` : ''}`, 'good');
        return true;
    };
    const layoff = V.layoff;
    V.layoff = (s, role) => {
        const v = s.venture; if (!v) return false;
        TM.fix(v);
        role = TM.n(v, role) > 0 ? role : Object.keys(D.TEAM_ROLES).sort((a, b) => TM.n(v, b) - TM.n(v, a))[0];
        const ok = layoff(s);
        if (ok && TM.n(v, role) > 0) TM.roles(v)[role]--;
        return ok;
    };
    // Engineers make building go further.
    const build = V.build;
    V.build = (s) => {
        const v = s.venture, before = v ? v.traction : 0, r = build(s);
        if (r && v && TM.n(v, 'eng')) { const extra = Math.round((v.traction - before) * Math.min(0.9, TM.n(v, 'eng') * 0.15)); if (extra) { v.traction = U.clamp(v.traction + extra, 0, 100); if (s.log[0]) s.log[0].text = s.log[0].text.replace(/\(\+(\d+) traction\)/, (m, n) => `(+${Number(n) + extra} traction, ${extra} thanks to your engineers)`); } }
        return r;
    };
    // Operations people cut costs.
    const burn = V.burn;
    V.burn = (v) => Math.round(burn(v) * (1 - TM.opsCut(v)));
    const gross = V.gross;
    V.gross = (v) => { const g = gross(v), cos = v.revenue - g; return Math.round(v.revenue - cos * (1 - TM.opsCut(v))); };
    // Monthly: salespeople bring in revenue, marketers compound it, engineers keep improving the product.
    const tick = V.tick;
    V.tick = (s, budget) => {
        const v = s.venture;
        if (v) TM.fix(v);
        const r = tick(s, budget);
        const w = s.venture;
        if (w && w === v && w.stage >= 1 && w.stage < 5) {
            const add = TM.salesAdd(w), m = TM.mktRate(w);
            w.revenue = Math.round(Math.min(V.tam(w), (w.revenue + add) * (1 + m)));
            w.teamLast = { sales: add, mkt: Math.round(w.revenue * m / (1 + m)) };
        }
        if (w && w === v && TM.engDrift(w)) w.traction = U.clamp(Math.round((w.traction + TM.engDrift(w)) * 10) / 10, 0, 100);
        return r;
    };

    // ---- Screen ----------------------------------------------------------------------------------------------
    TM.card = (s, v) => {
        TM.fix(v);
        const { btn } = BG.views.helpers, last = v.teamLast || {};
        const now = { eng: TM.n(v, 'eng') ? `+${TM.engDrift(v).toFixed(1)} traction/mo, builds +${Math.round(Math.min(0.9, TM.n(v, 'eng') * 0.15) * 100)}%` : '',
            sales: TM.n(v, 'sales') ? `+${U.money(TM.salesAdd(v))} new revenue/mo${last.sales ? ` (last month: +${U.money(last.sales)})` : ''}` : '',
            mkt: TM.n(v, 'mkt') ? `revenue grows +${(TM.n(v, 'mkt') * 0.8).toFixed(1)}%/mo faster` : '',
            ops: TM.n(v, 'ops') ? `costs −${Math.round(TM.opsCut(v) * 100)}%` : '' };
        const opsTip = TM.opsValue(v) > TM.hireCost(v) ? `<span class="pos">worth it now: another one would save ~${U.money(TM.opsValue(v))}/mo, costs ~${U.money(TM.hireCost(v))}</span>` : `<span class="muted">not worth it yet: another one would save ~${U.money(TM.opsValue(v))}/mo but costs ~${U.money(TM.hireCost(v))}</span>`;
        const rows = Object.entries(D.TEAM_ROLES).map(([k, R0]) => `<li><b>${R0.icon} ${R0.plural}: ${TM.n(v, k)}</b>${now[k] ? ` · <span class="pos">${now[k]}</span>` : ''}<br><small class="muted">${R0.what}</small>${k === 'ops' ? `<br><small>${opsTip}</small>` : ''}</li>`).join('');
        return `<details class="plain-help team-box" ${TM.open ? 'open' : ''}><summary>👥 Team of ${v.team}: who does what (each hire ≈ ${U.money(TM.hireCost(v))}/mo)</summary><ul class="perks">${rows}</ul></details>`;
    };
})(window.BG = window.BG || {});
