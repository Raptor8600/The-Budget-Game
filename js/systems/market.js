/* Sector funds and individual stocks (on top of the total-market index in economy.js), private funds
   for the wealthy, and securities-backed loans ("buy, borrow, die"). */
(function (BG) {
    const D = BG.data, R = BG.rules, U = BG.util, G = BG.game;
    const MK = BG.market = {};
    const fail = (title, text) => { G.note(title, text, 'bad'); return false; };

    MK.list = () => [
        ...Object.entries(D.SECTORS).map(([id, x]) => ({ sym: x.sym, name: `${x.name} sector fund`, icon: x.icon, kind: 'sector', sector: id, vol: x.vol })),
        ...D.COMPANIES.map(c => ({ sym: c.sym, name: c.name, icon: D.SECTORS[c.sector].icon, kind: 'stock', sector: c.sector, vol: c.vol }))
    ];
    MK.info = (sym) => MK.list().find(x => x.sym === sym);
    MK.risk = (vol) => vol >= 0.12 ? 'Very high' : vol >= 0.07 ? 'High' : vol >= 0.045 ? 'Medium' : 'Low';

    MK.init = (s) => {
        s.assets = s.assets || {};
        const seed = (sym, start) => { if (!s.assets[sym]) s.assets[sym] = { price: start, history: Array(6).fill(start), shares: 0, avgCost: 0 }; };
        Object.values(D.SECTORS).forEach(x => seed(x.sym, x.start));
        D.COMPANIES.forEach(c => seed(c.sym, c.start));
    };
    BG.state.fixups.push(MK.init);

    const move = (a, pct) => {
        a.price = Math.max(1, Math.round(a.price * (1 + pct) * 100) / 100);
        a.history.push(a.price);
        if (a.history.length > 24) a.history.shift();
    };

    MK.tick = (s, idxPct) => {
        MK.init(s);
        const secPct = {};
        for (const [id, x] of Object.entries(D.SECTORS)) {
            let pct = idxPct * x.beta + (s.sectorMomentum[id] || 0) + U.gauss() * x.vol;
            s.sectorMomentum[id] = (s.sectorMomentum[id] || 0) * 0.4;
            if (U.chance(0.04)) {
                const shock = (U.chance(0.5) ? 1 : -1) * U.rand(0.08, 0.15);
                pct += shock;
                G.note(`${x.icon} ${x.name} ${shock > 0 ? 'rally' : 'selloff'}`, shock > 0 ? `Big news lifted the whole ${x.name.toLowerCase()} sector.` : `Bad news dragged the whole ${x.name.toLowerCase()} sector down.`, 'info');
            }
            secPct[id] = pct;
            move(s.assets[x.sym], pct);
        }
        for (const c of D.COMPANIES) {
            const a = s.assets[c.sym];
            let pct = secPct[c.sector] * c.beta + U.gauss() * c.vol;
            if (U.chance(0.08)) {
                const beat = U.chance(0.55), size = U.rand(0.08, 0.22);
                pct += beat ? size : -size;
                if (a.shares) G.note(`${c.name} earnings`, beat ? `${c.sym} beat expectations and jumped.` : `${c.sym} missed expectations and slid.`, beat ? 'good' : 'bad');
            } else if (U.chance(0.008)) {
                pct -= U.rand(0.3, 0.5);
                G.note(`Scandal at ${c.name} 📰`, `${c.sym} cratered after a messy headline.`, a.shares ? 'bad' : 'info');
            }
            move(a, Math.max(-0.8, pct));
        }
        tickPrivate(s);
        tickManaged(s, idxPct);
        marginCall(s);
    };

    // ---- Trading ---------------------------------------------------------------------
    MK.buy = (s, sym, qty) => {
        qty = Math.floor(qty);
        const a = s.assets[sym], info = MK.info(sym);
        if (!a || !info) return false;
        if (!(qty > 0)) return fail('Enter a quantity', 'How many shares?');
        const cost = qty * a.price;
        if (s.cash < cost) return fail('Not enough cash', `${qty} ${sym} costs ${U.money(cost)}. You have ${U.money(s.cash)}.`);
        a.avgCost = (a.shares * a.avgCost + cost) / (a.shares + qty);
        a.shares += qty;
        s.cash -= cost;
        G.note('Bought ' + sym, `${qty} share${qty > 1 ? 's' : ''} of ${info.name} at ${U.money(a.price)}.`, 'info');
        return true;
    };
    MK.sell = (s, sym, qty) => {
        qty = Math.floor(qty);
        const a = s.assets[sym], info = MK.info(sym);
        if (!a || !info) return false;
        if (!(qty > 0)) return fail('Enter a quantity', 'How many shares?');
        if (qty > a.shares) return fail('Not enough shares', `You own ${a.shares} ${sym}.`);
        const profit = (a.price - a.avgCost) * qty;
        a.shares -= qty;
        s.cash += qty * a.price;
        s.taxYear.gains += profit;
        if (!a.shares) a.avgCost = 0;
        if (profit >= 1000000) G.unlock(s, 'diamond-hands');
        G.note('Sold ' + sym, `${qty} at ${U.money(a.price)}. Realized ${U.money(profit, { plus: true })} (taxed at tax season).`, profit >= 0 ? 'good' : 'bad');
        return true;
    };
    MK.unrealized = (s) => {
        let pl = s.stock.shares ? (s.stock.price - s.stock.avgCost) * s.stock.shares : 0;
        for (const a of Object.values(s.assets)) if (a.shares) pl += (a.price - a.avgCost) * a.shares;
        return pl;
    };

    // ---- Private funds (accredited investors) -----------------------------------------
    MK.invest = (s, type, amount) => {
        const d = D.PRIVATE_DEALS[type];
        amount = Math.floor(amount);
        if (!d) return false;
        if (R.netWorth(s) < d.minNW) return fail('Accredited only', `${d.name} is open to investors worth ${U.money(d.minNW)}+.`);
        if (!(amount >= d.min)) return fail('Minimum check', `The minimum is ${U.money(d.min)}.`);
        if (s.cash < amount) return fail('Not enough cash', `You have ${U.money(s.cash)}.`);
        s.cash -= amount;
        G.unlock(s, 'accredited');
        s.privateHoldings.push({ id: U.uid(), type, amount, invested: amount, months: 0 });
        G.note(`${d.icon} Committed to ${d.name}`, `${U.money(amount)} is locked for ${d.lock} months.`, 'info');
        return true;
    };
    MK.redeem = (s, id) => {
        const h = s.privateHoldings.find(x => x.id === id);
        if (!h) return false;
        const d = D.PRIVATE_DEALS[h.type];
        const early = h.months < d.lock;
        const out = Math.round(h.amount * (early ? 0.85 : 1));
        s.cash += out;
        s.taxYear.gains += out - h.invested;
        s.privateHoldings = s.privateHoldings.filter(x => x !== h);
        G.note(`${d.icon} Redeemed`, `${d.name} paid out ${U.money(out)}${early ? ' after a 15% early-exit penalty' : ''} (${U.money(out - h.invested, { plus: true })} on ${U.money(h.invested)}).`, out >= h.invested ? 'good' : 'bad');
        return true;
    };
    function tickPrivate(s) {
        for (const h of s.privateHoldings) {
            const d = D.PRIVATE_DEALS[h.type];
            h.months++;
            if (U.chance(d.lossRisk)) {
                h.amount = Math.round(h.amount * 0.5);
                G.note(`${d.icon} Bad bet`, `${d.name} wrote down a big position. Your stake halved.`, 'bad');
            } else h.amount = Math.round(h.amount * (1 + U.rand(...d.ret)));
            if (h.months === d.lock) G.note(`${d.icon} Unlocked`, `${d.name} has finished its lock-up. You can redeem without a penalty.`, 'good');
        }
    }

    // ---- Wealth manager: a separate portfolio someone else runs ------------------------------
    MK.hireManager = (s, strategy, amount) => {
        const W = D.WEALTH_MANAGER, st = D.STRATEGIES[strategy];
        amount = Math.floor(amount);
        if (!st) return false;
        if (R.netWorth(s) < W.minNW) return fail('Not yet', `Wealth managers take clients worth ${U.money(W.minNW)}+.`);
        if (s.managed) return fail('Already hired', 'Add money to your managed portfolio instead.');
        if (!(amount >= W.min)) return fail('Minimum account', `The minimum account is ${U.money(W.min)}.`);
        if (s.cash < amount) return fail('Not enough cash', `You have ${U.money(s.cash)}.`);
        s.cash -= amount;
        s.managed = { amount, invested: amount, strategy, manager: U.pick(D.MANAGER_NAMES), skill: U.rand(-0.001, 0.0015), months: 0, lastReturn: 0 };
        G.unlock(s, 'delegated-wealth');
        G.note('🧑‍💼 Wealth manager hired', `${s.managed.manager} will run ${U.money(amount)} in a ${st.name.toLowerCase()} portfolio for ${U.pct(W.fee)}/yr. Your own trading account is untouched.`, 'good');
        return true;
    };
    MK.managedDeposit = (s, amount) => {
        amount = Math.floor(amount);
        if (!s.managed || !(amount > 0)) return false;
        if (s.cash < amount) return fail('Not enough cash', `You have ${U.money(s.cash)}.`);
        s.cash -= amount; s.managed.amount += amount; s.managed.invested += amount;
        G.note('Added to managed portfolio', `${U.money(amount)} handed to ${s.managed.manager}.`, 'info');
        return true;
    };
    MK.managedWithdraw = (s, amount) => {
        const m = s.managed;
        amount = Math.floor(amount);
        if (!m || !(amount > 0)) return false;
        amount = Math.min(amount, m.amount);
        const basis = m.invested * (amount / m.amount);
        s.taxYear.gains += amount - basis;
        m.invested -= basis; m.amount -= amount; s.cash += amount;
        G.note('Withdrew from managed portfolio', `${U.money(amount)} back in checking. Gains are taxed at tax season.`, 'info');
        if (m.amount < 1) s.managed = null;
        return true;
    };
    MK.setStrategy = (s, strategy) => {
        if (!s.managed || !D.STRATEGIES[strategy]) return false;
        s.managed.strategy = strategy;
        G.note('Strategy changed', `${s.managed.manager} moved you to ${D.STRATEGIES[strategy].name.toLowerCase()}.`, 'info');
        return true;
    };
    MK.fireManager = (s) => {
        const m = s.managed;
        if (!m) return false;
        MK.managedWithdraw(s, m.amount);
        s.managed = null;
        G.note('Manager let go', `You closed your account with ${m.manager}.`, 'info');
        return true;
    };
    function tickManaged(s, idxPct) {
        const m = s.managed;
        if (!m) return;
        const st = D.STRATEGIES[m.strategy];
        const pct = idxPct * st.beta + st.drift + m.skill + U.gauss() * st.vol - D.WEALTH_MANAGER.fee / 12;
        const before = m.amount;
        m.amount = Math.max(0, Math.round(m.amount * (1 + pct)));
        m.months++;
        m.lastReturn = pct;
        if (m.months % 3 === 0) G.note(`🧑‍💼 Quarterly report: ${m.manager}`, `Your managed portfolio is worth ${U.money(m.amount)} (${U.money(m.amount - m.invested, { plus: true })} since you started, after fees).`, m.amount >= m.invested ? 'good' : 'bad');
        else if (Math.abs(m.amount - before) > before * 0.06) G.note('Managed portfolio', `Big month: ${U.pct(pct, 1)}.`, pct > 0 ? 'good' : 'bad');
    }

    // ---- Borrowing against your shares ------------------------------------------------------
    MK.pledgeRate = (s) => R.bankTier(s).id === 'family' ? 0.0025 : R.netWorth(s) >= 5000000 ? 0.003 : 0.004;
    MK.pledgeLimit = (s) => Math.max(0, Math.floor(R.collateral(s) * 0.4 - R.pledgedDebt(s)));
    MK.borrow = (s, amount) => {
        amount = Math.floor(amount);
        const limit = MK.pledgeLimit(s);
        if (R.collateral(s) < 50000) return fail('Not enough collateral', 'You need at least $50,000 in stocks or startup equity to borrow against.');
        if (!(amount > 0) || amount > limit) return fail('Over the limit', `You can borrow up to ${U.money(limit)} (40% of your pledged shares).`);
        const rate = MK.pledgeRate(s);
        s.cash += amount;
        G.unlock(s, 'buy-borrow-die');
        s.loans.push({ id: U.uid(), type: 'pledge', amount, rate, dueMonth: s.month + 600 });
        G.note('Borrowed against shares 🏦', `${U.money(amount)} at ${U.pct(rate, 1)}/mo. Loans aren't income, so there's no tax on this cash. If your shares fall too far, the bank will sell some.`, 'info');
        return true;
    };
    // If the loan is more than 65% of collateral, the bank sells shares to get back to 50%.
    function marginCall(s) {
        if (BG.corp) return BG.corp.marginCall(s);
        const debt = R.pledgedDebt(s), col = R.collateral(s);
        if (!debt || debt <= col * 0.65) return;
        let need = Math.ceil(2 * debt - col); // proceeds x such that debt - x <= 0.5 * (col - x)
        let raised = 0;
        const sellAll = (getter) => {
            for (const pos of getter()) {
                if (need <= 0) break;
                const qty = Math.min(pos.shares, Math.ceil(need / pos.price));
                pos.shares -= qty;
                const cash = qty * pos.price;
                raised += cash; need -= cash;
                s.taxYear.gains += (pos.price - pos.avgCost) * qty;
            }
        };
        sellAll(() => [s.stock, ...Object.values(s.assets)].filter(p => p.shares > 0));
        if (need > 0 && s.venture && s.venture.stage >= 2) {
            const eq = R.ventureEquity(s), frac = Math.min(1, need / Math.max(1, eq));
            s.venture.ownership *= (1 - frac);
            raised += need; need = 0;
        }
        for (const l of s.loans.filter(l => l.type === 'pledge')) { const pay = Math.min(l.amount, raised); l.amount -= pay; raised -= pay; }
        s.loans = s.loans.filter(l => l.amount > 0);
        s.cash += Math.max(0, raised);
        G.adjust(s, 'happiness', -15);
        G.note('Margin call 📉', 'Your shares fell too far below your loan, so the bank sold some to pay it down. (-15 happiness)', 'bad');
    }
})(window.BG = window.BG || {});
