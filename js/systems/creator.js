/* The creator business: more ways for influencers, streamers and TokTik creators to make money than one
   brand deal a month. Real creators stack income streams:
   - set up once, then paid every month: affiliate links, a paid membership, a merch store
   - moves: go live for tips, drop new merch
   - a talent manager who lands brand deals for you every month (for a 15% cut), no moves needed
   Monthly streams pay half when you didn't post that month: audiences drift when you go quiet. */
(function (BG) {
    const D = BG.data, U = BG.util, G = BG.game, R = BG.rules, CR = BG.creative;
    const CB = BG.creatorBiz = {};
    const PATHS = ['influencer', 'streamer', 'shortform'];
    const fail = (title, text) => { G.note(title, text, 'bad'); return false; };
    CB.is = (s) => !!(s.creative && PATHS.includes(s.creative.path));
    const st = (c) => (c.biz = c.biz || {});

    // ---- Income streams you set up once ----------------------------------------------------------
    D.CREATOR_STREAMS = {
        affiliate: { icon: '🔗', name: 'Affiliate links', min: 1000, setup: 0,
            what: 'Link the stuff you use; you get a cut when followers buy it. Small but steady.',
            pay: (s, c) => c.followers * 0.003 * (1 + c.skill / 100) },
        members: { icon: '💎', name: 'Paid membership', min: 10000, setup: 500,
            what: 'Your biggest fans pay $5/mo for extras (about 1 in 300 followers join; the platform keeps 30%).',
            pay: (s, c) => c.followers * 0.003 * 5 * 0.7 },
        merch: { icon: '👕', name: 'Merch store', min: 25000, setup: 3000,
            what: 'Hoodies, mugs, stickers. Sells every month, and new drops sell a lot more.',
            pay: (s, c) => c.followers * 0.006 * (1 + s.fame / 100) }
    };
    CB.streamPay = (s, id) => {
        const c = s.creative, S = D.CREATOR_STREAMS[id];
        if (!CB.is(s) || !st(c)[id]) return 0;
        const quiet = c.active ? 1 : 0.5;
        return Math.round(S.pay(s, c) * quiet);
    };
    CB.setup = (s, id) => {
        const c = s.creative, S = D.CREATOR_STREAMS[id];
        if (!CB.is(s) || !S) return false;
        if (st(c)[id]) return fail('Already set up', `${S.name} is already running.`);
        if (c.followers < S.min) return fail('Not yet', `${S.name} needs ${U.compact(S.min)} followers.`);
        if (!CB.useMove(s)) return false;
        if (S.setup) { if (s.cash < S.setup) { s.monthly.creative--; return fail('Not enough cash', `Setting up costs ${U.money(S.setup)}.`); } s.cash -= S.setup; }
        st(c)[id] = s.month;
        G.note(`${S.icon} ${S.name} is live`, `${S.what} Right now it should pay about ${U.money(Math.round(S.pay(s, c)))}/mo, more as you grow.`, 'good');
        return true;
    };
    CB.useMove = (s) => {
        if (s.monthly.creative >= CR.moves(s)) return fail('Creatively spent', `You've used your ${CR.moves(s)} creative moves this month.`);
        s.monthly.creative++; s.creative.active = true; return true;
    };
    const earn = (s, amt) => {
        amt = Math.round(amt); s.cash += amt; s.taxYear.ordinary += amt;
        s.creativeEarnings = s.creativeEarnings || { current: 0, history: [] };
        s.creativeEarnings.current += amt; return amt;
    };

    // ---- New moves ----------------------------------------------------------------------------------
    const LIVE = { id: 'tips', label: '🎥 Go live (tips & gifts)', cost: 0, need: (c) => c.followers >= 500, why: 'Needs 500 followers' };
    const DROP = { id: 'drop', label: '🧢 Drop new merch', cost: 0, costFn: (s) => Math.max(1000, Math.round((s.creative ? s.creative.followers : 0) * 0.01 / 100) * 100), need: (c) => !!(c.biz && c.biz.merch), why: 'Set up a merch store first' };
    CR.ACTIONS.influencer.push(LIVE, DROP);
    CR.ACTIONS.shortform.push(LIVE, DROP);
    CR.ACTIONS.streamer.push(DROP);
    const act = CR.act;
    CR.act = (s, id) => {
        const c = s.creative;
        if (!CB.is(s) || !['tips', 'drop'].includes(id)) return act(s, id);
        const a = CR.ACTIONS[c.path].find(x => x.id === id);
        if (!a) return false;
        if (a.need && !a.need(c)) return fail('Not yet', a.why);
        const cost = a.costFn ? a.costFn(s) : a.cost;
        if (cost && s.cash < cost) return fail('Not enough cash', `${a.label} costs ${U.money(cost)} up front.`);
        if (!CB.useMove(s)) return false;
        if (cost) s.cash -= cost;
        const f = s.fame;
        if (id === 'tips') {
            const viewers = Math.round(c.followers * U.rand(0.003, 0.01) + 10);
            const pay = earn(s, viewers * U.rand(0.15, 0.45) * (1 + c.skill / 150) * (1 + f / 100));
            const gain = Math.round(viewers * U.rand(0.05, 0.2));
            c.followers += gain; c.skill = U.clamp(c.skill + 1, 0, 100);
            G.adjust(s, 'socialLife', 3);
            G.note('🎥 You went live', `${U.compact(viewers)} people watched. Tips and gifts: ${U.money(pay)}. +${U.compact(gain)} followers.`, 'good');
        } else {
            // Inventory up front; a good drop sells out at about 2.5-4x what it cost.
            const flop = U.chance(0.12);
            const sales = Math.round(cost * (flop ? U.rand(0.5, 0.9) : U.rand(2.5, 4)) * (1 + f / 150));
            earn(s, sales);
            G.adjust(s, 'fame', flop ? 0 : 1);
            G.note(flop ? '📦 Merch flopped' : '🧢 Sold out!', flop ? `The new design didn't land. You spent ${U.money(cost)} and sold ${U.money(sales)}.` : `You spent ${U.money(cost)} on inventory and sold ${U.money(sales)} (${U.money(sales - cost)} profit). (+1 fame)`, flop ? 'bad' : 'good');
        }
        return true;
    };

    // ---- Talent manager ------------------------------------------------------------------------------
    CB.MANAGER = { min: 20000, cut: 0.15 };
    CB.toggleManager = (s) => {
        const c = s.creative;
        if (!CB.is(s)) return false;
        if (!st(c).manager && c.followers < CB.MANAGER.min) return fail('Not yet', `Managers only sign creators with ${U.compact(CB.MANAGER.min)}+ followers.`);
        st(c).manager = !st(c).manager;
        G.note(st(c).manager ? '💼 You signed a manager' : 'You let your manager go', st(c).manager ? 'They pitch brands for you and land deals every month, without using your moves. They keep 15% of everything you earn as a creator.' : 'No more 15% cut, but no more deals landing on their own.', 'info');
        return true;
    };
    // Each month a manager lands 0-3 deals, depending on your size and fame.
    function managerDeals(s) {
        const c = s.creative;
        const n = Math.min(3, Math.floor(U.rand(0, 1.5) + Math.log10(Math.max(10, c.followers)) / 2.5 + s.fame / 60));
        let total = 0;
        for (let i = 0; i < n; i++) total += c.followers * U.rand(0.004, 0.012) * (1 + s.fame / 200);
        return { n, total: Math.round(total) };
    }
    CB.cut = (s) => (CB.is(s) && s.creative.biz && s.creative.biz.manager ? CB.MANAGER.cut : 0);

    // ---- Budget lines (paid with Next month, taxed like other creator income) -----------------------
    const budget = R.budget;
    R.budget = (s) => {
        const b = budget(s);
        if (!CB.is(s)) return b;
        const add = (key, label, amt) => { amt = Math.round(amt); if (!amt) return; b.lines.push({ key, label, amount: amt, taxable: true }); b.toCash += amt; b.net += amt; };
        let gross = 0;
        for (const id of Object.keys(D.CREATOR_STREAMS)) { const p = CB.streamPay(s, id); if (p) { const S = D.CREATOR_STREAMS[id]; add('creator-' + id, `${S.icon} ${S.name}`, p); gross += p; } }
        const cut = CB.cut(s);
        if (cut) {
            const passive = b.lines.filter(l => l.key === 'creative').reduce((a, l) => a + l.amount, 0);
            add('creator-mgr', '💼 Manager\'s 15% cut (of streams & ad revenue)', -(gross + passive) * cut);
        }
        return b;
    };

    // ---- Monthly: manager deals, and count streams in "Earned last month" -----------------------------
    const tick = CR.tick;
    CR.tick = (s, budgetObj) => {
        let extra = 0;
        if (budgetObj) extra = budgetObj.lines.filter(l => /^creator-/.test(l.key)).reduce((a, l) => a + l.amount, 0);
        // Manager deals land at the end of the month (counted in this month's earnings).
        if (CB.is(s) && s.creative.biz && s.creative.biz.manager) {
            const d = managerDeals(s);
            if (d.n) {
                const net = earn(s, d.total * (1 - CB.MANAGER.cut));
                G.note('💼 Your manager closed deals', `${d.n} sponsored post${d.n > 1 ? 's' : ''} this month: ${U.money(d.total)}, ${U.money(net)} after their 15%.`, 'good');
            }
        }
        tick(s, budgetObj);
        const E = s.creativeEarnings;
        if (E && extra) { E.last = (E.last || 0) + extra; if (E.history.length) E.history[E.history.length - 1] += extra; }
    };

    // ---- UI -----------------------------------------------------------------------------------------
    CB.box = (s) => {
        if (!CB.is(s)) return '';
        const c = s.creative, H = BG.views.helpers, $ = U.money;
        const rows = Object.entries(D.CREATOR_STREAMS).map(([id, S]) => {
            const on = st(c)[id];
            const right = on ? `<b>${$(CB.streamPay(s, id))}/mo</b>${c.active ? '' : ' <small class="muted">(half: no posts yet this month)</small>'}`
                : c.followers < S.min ? `<small class="muted">at ${U.compact(S.min)} followers</small>`
                    : H.btn('creator-setup', `Set up${S.setup ? ` (${$(S.setup)})` : ''} · 1 move`, { arg: id, small: true });
            return `<li><span>${S.icon} <b>${S.name}</b><br><small class="muted">${S.what}</small></span><span class="cs-right">${right}</span></li>`;
        }).join('');
        const mgr = st(c).manager;
        return `<h4 class="sub">💼 Creator business <small>(income that doesn't need a move every time)</small></h4>
            <ul class="creator-streams">${rows}
            ${CB.brandRow ? CB.brandRow(s) : ''}
            <li><span>💼 <b>Talent manager</b><br><small class="muted">Lands brand deals for you every month without using moves. Keeps 15% of your creator income.</small></span><span class="cs-right">${c.followers < CB.MANAGER.min && !mgr ? `<small class="muted">at ${U.compact(CB.MANAGER.min)} followers</small>` : H.btn('creator-manager', mgr ? '💼 Manager: ON' : 'Sign a manager', { small: true, kind: mgr ? 'good' : '' })}</span></li></ul>
            <small class="muted">Monthly streams pay half in a month you don't post or go live: audiences drift when you go quiet.</small>`;
    };
})(window.BG = window.BG || {});

/* Your own brand: creators (and anyone famous) can launch a consumer brand built on their audience.
   - "What do you sell?" product lines with real trade-offs
   - fans become launch customers (a head start in traction and first sales)
   - a creator move to plug your brand in a post */
(function (BG) {
    const D = BG.data, U = BG.util, G = BG.game, V = BG.venture, CR = BG.creative, CB = BG.creatorBiz;
    const fail = (title, text) => { G.note(title, text, 'bad'); return false; };
    D.BRAND_LINES = {
        beauty: { icon: '💄', name: 'Beauty & skincare', margin: 0.15, growth: 0.005, desc: 'Fat margins and loyal repeat buyers. Crowded shelves.' },
        apparel: { icon: '👟', name: 'Apparel & streetwear', margin: 0, growth: 0.01, desc: 'Drops and hype. Grows fast when your fans wear it.' },
        snacks: { icon: '🥤', name: 'Snacks & drinks', margin: -0.1, growth: 0.015, desc: 'Thin margins, but everyone buys snacks: the fastest growth if it gets into stores.' },
        fitness: { icon: '💪', name: 'Fitness & supplements', margin: 0.1, growth: 0.005, desc: 'Subscriptions keep customers coming back.' },
        home: { icon: '🕯️', name: 'Home & lifestyle', margin: 0.05, growth: 0, desc: 'Candles, cookware, decor. Steady and slow.' },
        tech: { icon: '🎧', name: 'Gadgets & accessories', margin: -0.05, growth: 0.012, desc: 'Big launches, returns and supply-chain headaches.' }
    };
    CB.line = (v) => (v && v.industry === 'brand' && v.line ? D.BRAND_LINES[v.line] : null);
    const margin = V.margin;
    V.margin = (v) => margin(v) + ((CB.line(v) || {}).margin || 0);
    const fg = V.focusGrowth;
    V.focusGrowth = (s, v) => fg(s, v) + ((CB.line(v) || {}).growth || 0);

    // Fans as launch customers: how much of a head start your audience gives a fame-driven company.
    CB.fanBoost = (s) => {
        const fol = s.creative ? s.creative.followers || 0 : 0;
        const traction = Math.min(40, Math.round(fol / 25000 + s.fame / 4));
        const sales = Math.round(Math.min(fol, 5000000) * 0.004 * 30 / 10) * 10; // ~0.4% of followers buy a $30 item
        return { traction, sales, followers: fol };
    };
    const found = V.found;
    V.found = (s, name, industry, entity, focus, line) => {
        const ok = found(s, name, industry, entity, focus);
        const v = s.venture;
        if (!ok || !v) return ok;
        if (industry === 'brand') v.line = D.BRAND_LINES[line] ? line : 'apparel';
        const F = V.focusOf(v);
        if (F && F.fameDriven) {
            const b = CB.fanBoost(s);
            if (b.traction || b.sales) {
                v.traction = U.clamp(v.traction + b.traction, 0, 100);
                if (b.sales) { v.cash += b.sales; }
                G.note('📣 Your fans showed up', `You announced ${v.name} to ${U.compact(b.followers)} followers. Preorders brought in ${U.money(b.sales)}, and the buzz is worth +${b.traction} traction.`, 'good');
                if (V.launchCheck) V.launchCheck(s, v);
            }
        }
        return ok;
    };

    // A creator move: plug your brand.
    const fameCo = (s) => s.venture && (V.focusOf(s.venture) || {}).fameDriven ? s.venture : null;
    const PLUG = { id: 'plug', label: '📣 Plug your brand', cost: 0, need: () => true, why: '', hidden: (s) => !fameCo(s) };
    for (const p of ['influencer', 'streamer', 'shortform']) CR.ACTIONS[p].push(PLUG);
    const act = CR.act;
    CR.act = (s, id) => {
        if (id !== 'plug') return act(s, id);
        const v = fameCo(s), c = s.creative;
        if (!v) return fail('No brand yet', 'Launch a creator-led brand first (Hustle → Your startup → Consumer brand → Creator-led brand).');
        if (!CB.useMove(s)) return false;
        const fol = c.followers;
        const lift = Math.round(Math.min(fol, 5000000) * U.rand(0.001, 0.004) * 30);
        const pre = v.stage === 0;
        v.cash += lift; if (!pre) v.revenue += Math.round(lift * 0.1);
        v.traction = U.clamp(v.traction + (pre ? 3 : 2), 0, 100);
        if (pre && V.launchCheck) V.launchCheck(s, v);
        if (U.chance(0.05)) { c.followers = Math.round(fol * 0.97); G.note('😬 "Not another ad"', `Your post moved ${U.money(lift)} of product, but some followers unfollowed over too many ads.`, 'info'); }
        else G.note('📣 Plugged it', pre ? `You teased ${v.name} to your followers: ${U.money(lift)} in preorders. (+3 traction toward launch)` : `Your post sent fans to ${v.name}: ${U.money(lift)} in sales, and a little more every month after. (+2 traction)`, 'good');
        return true;
    };
    // Hide the plug button unless you have a creator-led brand.
    PLUG.need = (c) => !!fameCo(BG.state.current);
    PLUG.why = 'Launch a creator-led brand first';

    // The "your own brand" row in the creator box.
    CB.brandRow = (s) => {
        const H = BG.views.helpers, v = s.venture, F = v && V.focusOf(v);
        let right;
        if (F && F.fameDriven) right = `<small>Running <b>${U.esc ? U.esc(v.name) : v.name}</b>. Use "📣 Plug your brand" to send fans there.</small>`;
        else if (v) right = `<small class="muted">You're running ${v.name}. One company at a time.</small>`;
        else { const b = CB.fanBoost(s); right = H.btn('venture-found', '🚀 Launch your brand', { arg: 'brand|creator', small: true, kind: 'primary', disabled: s.cash < D.INDUSTRIES.brand.seed, title: `${U.money(D.INDUSTRIES.brand.seed)} to start` }) + `<br><small class="muted">fans now: +${b.traction} traction, ~${U.money(b.sales)} preorders</small>`; }
        return `<li><span>🛍️ <b>Your own brand</b><br><small class="muted">Beauty, apparel, snacks, supplements... Your followers are your first customers and your free marketing.</small></span><span class="cs-right">${right}</span></li>`;
    };
})(window.BG = window.BG || {});
