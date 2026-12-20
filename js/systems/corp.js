/* Corporate finance for founders and owners.
   - Borrowing against shares is only for owners of a company. You choose which company to pledge, and the
     limit comes from that company's real value times your stake, at a loan-to-value that depends on how
     mature (and how easy to sell) the shares are. Each loan is tied to the company it's pledged on, and a
     margin call sells shares of that company.
   - IPO: a Scale-up or Established company (yours, or one in your holdings) can go public. You pick how much
     of the company to sell; underwriters take a fee; the company gets the cash; your stake is diluted.
   - Public companies have a share price that moves every month with the market and the business. You can
     buy back shares with company cash, pay a dividend, sell or buy your own shares on the open market,
     and borrow against public shares at a better rate. */
(function (BG) {
    const D = BG.data, U = BG.util, G = BG.game, R = BG.rules, MK = BG.market, V = BG.venture, LG = BG.legacy;
    const CO = BG.corp = {};
    const fail = (t, x) => { G.note(t, x, 'bad'); return false; };

    // ---- Which companies do you own? --------------------------------------------------------------------------
    // key: 'venture' | holding uid | 'biz:<index>' (small businesses, 100% owned)
    CO.list = (s) => {
        const out = [];
        const add = (key, v) => out.push({ key, kind: 'startup', name: v.name, icon: (V.focusOf && V.focusOf(v) || D.INDUSTRIES[v.industry]).icon, value: Math.max(0, Math.round(v.valuation)), ownership: v.ownership, stake: Math.max(0, Math.round(v.valuation * v.ownership)), stage: v.stage, pub: !!v.public, ref: v });
        if (s.venture) add('venture', s.venture);
        for (const h of s.holdings || []) add(h.uid, h);
        (s.businesses || []).forEach((b, i) => { const B = D.BUSINESSES[b.id], val = R.businessValue(s, b); out.push({ key: 'biz:' + i, kind: 'business', name: B.name, icon: B.icon || '🏪', value: val, ownership: 1, stake: val, stage: 5, pub: false, ref: b }); });
        return out;
    };
    CO.get = (s, key) => CO.list(s).find(c => c.key === key);
    // Loan-to-value: how much a lender will advance against your stake.
    CO.ltv = (c) => c.pub ? 0.5 : c.kind === 'business' ? 0.3 : c.stage >= 5 ? 0.35 : c.stage >= 4 ? 0.3 : c.stage >= 3 ? 0.25 : c.stage >= 2 ? 0.15 : 0;
    CO.ltvWhy = (c) => c.pub ? 'public shares: easy to sell' : c.kind === 'business' ? 'small business: backed by real assets' : c.stage >= 4 ? 'mature private company' : c.stage >= 2 ? 'young startup: risky, hard to sell' : 'too early: no lender will take it';
    CO.debtOn = (s, key) => s.loans.filter(l => l.type === 'pledge' && l.company === key).reduce((a, l) => a + l.amount, 0);
    CO.limit = (s, key) => { const c = CO.get(s, key); return c ? Math.max(0, Math.floor(c.stake * CO.ltv(c) - CO.debtOn(s, key))) : 0; };
    CO.rate = (s, key) => { const c = CO.get(s, key); const base = MK.pledgeRate(s); return c && !c.pub ? base + (c.kind === 'business' ? 0.001 : c.stage >= 4 ? 0.0005 : 0.0015) : base; };
    CO.eligible = (s) => CO.list(s).filter(c => CO.ltv(c) > 0 && c.stake * CO.ltv(c) >= 20000);

    // Replace the old stock-portfolio version: only companies are collateral now.
    R.collateral = (s) => CO.list(s).filter(c => CO.ltv(c) > 0).reduce((a, c) => a + c.stake, 0);
    MK.pledgeLimit = (s) => CO.list(s).reduce((a, c) => a + CO.limit(s, c.key), 0);
    MK.borrow = (s, amount, key) => {
        const list = CO.eligible(s);
        if (!list.length) return fail('No company to borrow against', 'You can only borrow against shares of a company you own (a startup from Seed on, a holding, a small business, or a public company).');
        key = key || list[0].key;
        const c = CO.get(s, key);
        if (!c || !CO.ltv(c)) return fail('Not eligible', c ? `${c.name}: ${CO.ltvWhy(c)}.` : 'Pick a company.');
        amount = Math.floor(amount);
        const lim = CO.limit(s, key);
        if (!(amount > 0) || amount > lim) return fail('Over the limit', `Against ${c.name} you can borrow up to ${U.money(lim)}: ${Math.round(CO.ltv(c) * 100)}% of your ${U.pct(c.ownership, 1)} stake (${U.money(c.stake)}), minus what's already borrowed on it.`);
        const rate = CO.rate(s, key);
        s.cash += amount;
        G.unlock(s, 'buy-borrow-die');
        s.loans.push({ id: U.uid(), type: 'pledge', company: key, amount, rate, dueMonth: s.month + 600 });
        G.note('Borrowed against shares 🏦', `${U.money(amount)} against your ${c.name} stake at ${U.pct(rate, 2)}/mo. Loans aren't income, so there's no tax. If ${c.name} loses value and the loan tops 65% of your stake, the lender sells some of your shares.`, 'info');
        return true;
    };
    // Lender sells part of the pledged stake when the loan tops 65% of it.
    CO.marginCall = (s) => {
        for (const c of CO.list(s)) {
            const debt = CO.debtOn(s, c.key);
            if (!debt || debt <= c.stake * 0.65) continue;
            const need = Math.min(c.stake, Math.ceil(2 * debt - c.stake)); // sell x so debt - x <= 0.5 (stake - x)
            let raised = 0;
            if (c.kind === 'business') {
                const i = Number(c.key.split(':')[1]);
                s.businesses.splice(i, 1); raised = c.stake * 0.85; // forced sale at a discount
                s.loans.filter(l => l.type === 'pledge' && l.company && l.company.startsWith('biz:')).forEach(l => { const j = Number(l.company.split(':')[1]); if (j > i) l.company = 'biz:' + (j - 1); });
            } else {
                const v = c.ref, frac = Math.min(1, need / Math.max(1, c.stake));
                if (v.public) { const sh = Math.floor(v.public.mine * frac); v.public.mine -= sh; CO.sync(v); raised = sh * v.public.price * 0.97; }
                else { v.ownership *= 1 - frac; raised = need * 0.9; }
            }
            s.taxYear.gains += Math.max(0, raised * 0.5);
            for (const l of s.loans.filter(l => l.type === 'pledge' && (l.company === c.key || c.kind === 'business' && l.company === c.key))) { const p = Math.min(l.amount, raised); l.amount -= p; raised -= p; }
            s.loans = s.loans.filter(l => l.amount > 0);
            s.cash += Math.max(0, Math.round(raised));
            G.adjust(s, 'happiness', -15);
            G.note('Margin call 📉', `${c.name} fell too far below your loan, so the lender sold part of your stake to pay it down. (-15 happiness)`, 'bad');
        }
        // Old loans pledged on stocks (from before this change) still answer to your portfolio.
        const old = s.loans.filter(l => l.type === 'pledge' && !l.company);
        if (old.length) {
            const debt = old.reduce((a, l) => a + l.amount, 0), col = R.stockValue(s);
            if (debt > col * 0.65) {
                let need = Math.ceil(2 * debt - col), raised = 0;
                for (const pos of [s.stock, ...Object.values(s.assets)].filter(p => p.shares > 0)) { if (need <= 0) break; const q = Math.min(pos.shares, Math.ceil(need / pos.price)); pos.shares -= q; raised += q * pos.price; need -= q * pos.price; s.taxYear.gains += (pos.price - pos.avgCost) * q; }
                for (const l of old) { const p = Math.min(l.amount, raised); l.amount -= p; raised -= p; }
                s.loans = s.loans.filter(l => l.amount > 0); s.cash += Math.max(0, raised);
                G.note('Margin call 📉', 'Your stocks fell too far below your old portfolio loan, so the bank sold some.', 'bad');
            }
        }
    };

    // ---- IPO -------------------------------------------------------------------------------------------------------
    CO.company = (s, which) => which === 'venture' ? s.venture : (s.holdings || []).find(h => h.uid === which);
    CO.canIPO = (v) => !!v && !v.public && v.stage >= 4 && v.revenue > 0;
    CO.ipoBlock = (v) => !v ? 'No company.' : v.public ? 'Already public.' : v.stage < 4 ? 'Reach Scale-up first: public investors want a mature business.' : v.revenue <= 0 ? 'Needs revenue.' : '';
    CO.FEE = 0.07; // underwriting spread
    // Preview: float = share of the company sold to the public as new shares.
    CO.ipoQuote = (s, v, float) => {
        float = U.clamp(Number(float) || 0.15, 0.1, 0.35);
        V.revalue(v);
        const pre = Math.max(v.valuation, 1), price = Math.max(5, Math.round(U.clamp(pre / 40000000, 8, 60))); // pick a friendly share price
        const before = Math.max(1000000, Math.round(pre / price));
        const issued = Math.round(before * float / (1 - float));
        const offer = Math.round(price * 0.92 * 100) / 100; // IPOs price a little under fair value
        const gross = Math.round(issued * offer), fee = Math.round(gross * CO.FEE);
        return { float, pre, price, offer, before, issued, total: before + issued, gross, fee, net: gross - fee, mine: Math.round(before * v.ownership), myAfter: v.ownership * (1 - float) };
    };
    CO.ipo = (s, which, float) => {
        const v = CO.company(s, which);
        const why = CO.ipoBlock(v); if (why) return fail('Not ready to go public', why);
        if (s.cash < 250000) return fail('Not enough cash', 'Lawyers, auditors and roadshow costs: you need $250,000 on hand.');
        const q = CO.ipoQuote(s, v, float);
        s.cash -= 250000;
        const pop = U.clamp(U.gauss() * 0.15 + 0.12 + ((s.economy || 50) - 50) / 300 + ((v.hype || 1) - 1) * 0.5, -0.25, 0.8);
        const open = Math.round(q.offer * (1 + pop) * 100) / 100;
        v.cash += q.net;
        v.public = { shares: q.total, mine: q.mine, price: open, ipoPrice: q.offer, history: [q.offer, open], since: s.month, buybacks: 0, dividends: 0, ticker: (v.name.replace(/[^A-Za-z]/g, '').toUpperCase() + 'XXXX').slice(0, 4), soldMonth: -1, soldPct: 0 };
        CO.sync(v);
        G.adjust(s, 'prestige', 12); G.adjust(s, 'happiness', 25);
        G.unlock(s, 'ipo');
        G.note(`🔔 ${v.name} is public: $${v.public.ticker}`, `You rang the opening bell. ${U.pct(q.float, 0)} of the company sold at ${U.money(q.offer)} a share, raising ${U.money(q.gross)} (${U.money(q.fee)} to the underwriters, ${U.money(q.net)} to the company). Day one: ${pop >= 0 ? 'up' : 'down'} ${U.pct(Math.abs(pop), 0)} to ${U.money(open)}. You own ${q.mine.toLocaleString()} shares (${U.pct(v.ownership, 1)}), worth ${U.money(q.mine * open)}.`, 'good');
        return true;
    };
    // Keep ownership and valuation in step with the share register.
    CO.sync = (v) => { const p = v.public; if (!p) return; v.ownership = p.mine / p.shares; v.valuation = Math.round(p.price * p.shares); };

    // ---- Being public -------------------------------------------------------------------------------------------------
    CO.fair = (v) => { const p = v.public; const keep = v.valuation; V.revalue(v); const f = v.valuation / p.shares; v.valuation = keep; return f; };
    CO.tickPublic = (s, v) => {
        const p = v.public, idx = s.stock && s.stock.history ? s.stock.history : [100, 100], last = idx[idx.length - 1], prev = idx[idx.length - 2] || last;
        const mkt = prev ? last / prev - 1 : 0, fair = CO.fair(v);
        let pct = mkt * 1.2 + U.gauss() * 0.05 + (fair / p.price - 1) * 0.15;
        if (s.month % 3 === 0) { // quarterly earnings
            const beat = U.chance(0.55 + (v.revenue > (v.lastRev || 0) ? 0.1 : -0.1)), size = U.rand(0.04, 0.15);
            pct += beat ? size : -size;
            G.note(`📊 $${p.ticker} earnings`, `${v.name} ${beat ? 'beat' : 'missed'} expectations. Shares ${beat ? 'jumped' : 'slid'} about ${U.pct(size, 0)}.`, beat ? 'good' : 'bad');
            v.lastRev = v.revenue;
        }
        p.price = Math.max(0.5, Math.round(p.price * (1 + U.clamp(pct, -0.45, 0.6)) * 100) / 100);
        p.history.push(p.price); if (p.history.length > 36) p.history.shift();
        CO.sync(v);
    };
    // Company uses its own cash to buy back shares: fewer shares, so your slice grows.
    CO.buyback = (s, which, amount) => {
        const v = CO.company(s, which); if (!v || !v.public) return false;
        amount = Math.floor(Number(amount) || 0);
        if (amount <= 0 || amount > v.cash) return fail('Not enough company cash', `${v.name} has ${U.money(Math.max(0, v.cash))} to spend.`);
        const p = v.public, px = p.price * 1.02, n = Math.min(Math.floor(amount / px), p.shares - p.mine - 1);
        if (n <= 0) return fail('Nothing to buy', 'There are no outside shares left to buy back.');
        v.cash -= Math.round(n * px); p.shares -= n; p.buybacks += n;
        p.price = Math.round(p.price * (1 + Math.min(0.08, n / p.shares * 0.5)) * 100) / 100;
        const before = v.ownership; CO.sync(v);
        G.note(`🔁 $${p.ticker} buyback`, `${v.name} bought back ${n.toLocaleString()} shares for ${U.money(Math.round(n * px))}. Fewer shares out there: your stake went from ${U.pct(before, 2)} to ${U.pct(v.ownership, 2)} without you buying anything.`, 'good');
        return true;
    };
    // Dividend: company cash out to every shareholder (you get your slice; taxed like other dividends).
    CO.dividend = (s, which, perShare) => {
        const v = CO.company(s, which); if (!v || !v.public) return false;
        const p = v.public, d = Math.round((Number(perShare) || 0) * 100) / 100, cost = Math.round(d * p.shares);
        if (d <= 0 || cost > v.cash) return fail('Not enough company cash', `A ${U.money(d)}/share dividend costs ${U.money(cost)}; ${v.name} has ${U.money(Math.max(0, v.cash))}.`);
        v.cash -= cost; p.dividends += cost;
        const mine = Math.round(d * p.mine);
        s.cash += mine; s.taxYear.gains += mine;
        p.price = Math.max(0.5, Math.round((p.price - d * 0.8) * 100) / 100); CO.sync(v);
        G.note(`💵 $${p.ticker} dividend`, `${v.name} paid ${U.money(d)} a share (${U.money(cost)} total). Your cut: ${U.money(mine)} (taxed at tax season).`, 'good');
        return true;
    };
    // Sell your own shares on the open market. Insiders can sell at most 5% of the company a month, and big sales spook the market.
    CO.sellShares = (s, which, n) => {
        const v = CO.company(s, which); if (!v || !v.public) return false;
        const p = v.public; n = Math.floor(Number(n) || 0);
        if (p.soldMonth !== s.month) { p.soldMonth = s.month; p.soldPct = 0; }
        const cap = Math.floor(p.shares * (0.05 - p.soldPct));
        if (n <= 0 || n > p.mine) return fail('Not that many shares', `You own ${p.mine.toLocaleString()} shares.`);
        if (n > cap) return fail('Too much at once', `Insiders can sell up to 5% of the company a month (${Math.max(0, cap).toLocaleString()} more shares this month).`);
        const impact = n / p.shares * 2, px = p.price * (1 - impact / 2), cash = Math.round(n * px);
        p.mine -= n; p.soldPct += n / p.shares;
        p.price = Math.max(0.5, Math.round(p.price * (1 - impact) * 100) / 100);
        const basis = v.invested * (n / Math.max(1, p.mine + n)) * (v.ownership);
        s.cash += cash; s.taxYear.gains += Math.max(0, cash - basis);
        CO.sync(v);
        G.note(`📉 Sold $${p.ticker}`, `You sold ${n.toLocaleString()} shares for ${U.money(cash)}. The price dipped ${U.pct(impact, 1)} on the news. You still own ${U.pct(v.ownership, 2)}.`, 'info');
        return true;
    };
    CO.buyShares = (s, which, n) => {
        const v = CO.company(s, which); if (!v || !v.public) return false;
        const p = v.public; n = Math.floor(Number(n) || 0);
        const out = p.shares - p.mine, px = p.price * 1.01, cost = Math.round(n * px);
        if (n <= 0 || n > out) return fail('Not available', `Only ${out.toLocaleString()} shares are held by others.`);
        if (cost > s.cash) return fail('Not enough cash', `${n.toLocaleString()} shares cost about ${U.money(cost)}.`);
        s.cash -= cost; p.mine += n; v.invested += cost;
        p.price = Math.round(p.price * (1 + Math.min(0.05, n / p.shares)) * 100) / 100; CO.sync(v);
        G.note(`📈 Bought $${p.ticker}`, `You bought ${n.toLocaleString()} more shares for ${U.money(cost)}. Insider buying signals confidence. You own ${U.pct(v.ownership, 2)}.`, 'good');
        return true;
    };

    // ---- Hooks ------------------------------------------------------------------------------------------------------
    // Public companies get their value from the share price, not private revaluation.
    const lt = LG.tick;
    LG.tick = (s) => { lt(s); for (const v of [s.venture, ...(s.holdings || [])]) if (v && v.public) CO.tickPublic(s, v); };
    // Things that only make sense for private companies.
    const blockPublic = (obj, name, msg) => { const f = obj[name]; if (!f) return; obj[name] = (s, ...a) => s.venture && s.venture.public ? fail('Public company', msg) : f(s, ...a); };
    blockPublic(V, 'secondary', 'Your company is public: sell shares on the open market instead.');
    blockPublic(V, 'pitch', 'Public companies raise money from the stock market, not VCs.');
    blockPublic(V, 'findAngel', 'Public companies raise money from the stock market, not angels.');
    // Selling a public company to a buyer: they pay a premium over the share price.
    const sell = V.sellCompany;
    V.sellCompany = (s) => { const v = s.venture; if (v && v.public && v.offer) v.offer.price = Math.max(v.offer.price, Math.round(v.public.price * v.public.shares * 1.3)); return sell(s); };
    D.ACHIEVEMENTS.push({ id: 'ipo', icon: '🔔', title: 'Ring the Bell', desc: 'Take a company public.' });
    BG.state.fixups.push((s) => {
        // Old share-backed loans: tie them to your biggest company if you have one.
        const big = CO.list(s).filter(c => CO.ltv(c) > 0).sort((a, b) => b.stake - a.stake)[0];
        for (const l of s.loans || []) if (l.type === 'pledge' && !l.company && big) l.company = big.key;
    });
})(window.BG = window.BG || {});

// ---- Screens --------------------------------------------------------------------------------------------------------
(function (BG) {
    const D = BG.data, U = BG.util, V = BG.views, R = BG.rules, CO = BG.corp;
    const { btn, card, pill, esc } = V.helpers;
    const $ = U.money;
    CO.borrowCard = (s) => {
        const list = CO.list(s), debt = R.pledgedDebt(s);
        if (!list.length && !debt) return '';
        const rows = list.map(c => {
            const l = CO.ltv(c), lim = CO.limit(s, c.key), on = CO.debtOn(s, c.key);
            return `<div class="list-row"><div><strong>${c.icon} ${esc(c.name)}${c.pub ? ` ${pill('$' + esc(c.ref.public.ticker), 'info')}` : ''}</strong>
                <small>Company ${U.short(c.value)} × your ${U.pct(c.ownership, 1)} = <b>${U.short(c.stake)}</b> stake · ${l ? `lends ${Math.round(l * 100)}% (${CO.ltvWhy(c)})` : CO.ltvWhy(c)}${on ? ` · owes ${U.short(on)}` : ''}</small></div>
                ${btn('pledge-borrow', lim > 0 ? `Borrow up to ${U.short(lim)}` : 'Maxed', { arg: c.key, small: true, kind: 'primary', disabled: lim < 1000 })}</div>`;
        }).join('');
        return card('📜 Borrow against your company', `${list.length ? rows : '<p class="muted">You no longer own a company, so you can\'t take new share-backed loans.</p>'}
            <div class="kv-grid">${(() => { const tot = list.reduce((a, c) => a + CO.limit(s, c.key), 0); return `<div class="stat-tile"><span class="stat-label">Borrowed</span><strong class="stat-value">${$(debt)}</strong></div><div class="stat-tile"><span class="stat-label">Can still borrow</span><strong class="stat-value">${$(tot)}</strong></div>`; })()}</div>
            <small>Founders and owners rarely sell: they borrow against their shares. Loans aren't income, so there's no tax. The limit is the company's value × your share of it × what lenders will advance (public shares 50%, mature private 30-35%, young startups 15%). If the loan tops 65% of your stake, the lender sells some.</small>`);
    };
    CO.publicBox = (s, v, which) => {
        if (!v) return '';
        if (!v.public) {
            if (v.stage < 4) return `<small class="muted">🔔 Reach <b>Scale-up</b> to be able to take ${esc(v.name)} public (IPO).</small>`;
            const q = CO.ipoQuote(s, v, 0.2);
            return `<h4 class="sub">🔔 Go public</h4><p class="muted small">Sell part of ${esc(v.name)} to the public on the stock market. At ~${U.short(q.pre)} you'd list around ${$(q.offer)} a share. Costs $250k up front plus a ${Math.round(CO.FEE * 100)}% underwriting fee.</p>
                <div class="row">${btn('ipo', '🔔 Plan an IPO', { arg: which, kind: 'accent', disabled: !CO.canIPO(v) })}</div>`;
        }
        const p = v.public, chg = p.history.length > 1 ? p.price / p.history[p.history.length - 2] - 1 : 0;
        return `<h4 class="sub">📈 $${esc(p.ticker)} · public since month ${p.since}</h4>
            <div class="kv-grid"><div class="stat-tile"><span class="stat-label">Share price</span><strong class="stat-value">${$(p.price)}</strong><span class="stat-sub ${chg >= 0 ? 'pos' : 'neg'}">${chg >= 0 ? '▲' : '▼'} ${U.pct(Math.abs(chg), 1)} · IPO ${$(p.ipoPrice)}</span></div>
            <div class="stat-tile"><span class="stat-label">Market cap</span><strong class="stat-value">${U.short(p.price * p.shares)}</strong><span class="stat-sub">${p.shares.toLocaleString()} shares</span></div>
            <div class="stat-tile"><span class="stat-label">You own</span><strong class="stat-value">${p.mine.toLocaleString()}</strong><span class="stat-sub">${U.pct(v.ownership, 2)} · ${U.short(p.mine * p.price)}</span></div>
            <div class="stat-tile"><span class="stat-label">Company cash</span><strong class="stat-value">${U.short(Math.max(0, v.cash))}</strong><span class="stat-sub">bought back ${p.buybacks.toLocaleString()}</span></div></div>
            ${V.spark ? V.spark(p.history) : ''}
            <div class="row wrap">${btn('corp-buyback', '🔁 Share buyback', { arg: which, disabled: v.cash <= p.price })}${btn('corp-dividend', '💵 Pay a dividend', { arg: which, disabled: v.cash <= p.shares * 0.01 })}${btn('corp-sell', '📉 Sell some of your shares', { arg: which })}${btn('corp-buy', '📈 Buy more shares', { arg: which, disabled: s.cash < p.price })}</div>
            <small>Buybacks use company cash to retire shares, so your slice grows without you spending a cent. Insiders can sell up to 5% of the company a month, and big sales push the price down.</small>`;
    };
})(window.BG = window.BG || {});
