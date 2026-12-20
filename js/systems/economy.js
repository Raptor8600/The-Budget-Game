/* Banking, savings, stocks, bonds, loans, lottery, and the wider economy. */
(function (BG) {
    const D = BG.data, R = BG.rules, U = BG.util, G = BG.game;
    const E = BG.economy = {};

    const fail = (title, text) => { G.note(title, text, 'bad'); return false; };
    const afford = (s, cost, what) => s.cash >= cost || fail('Not enough cash', `${what} costs ${U.money(cost)}. You have ${U.money(s.cash)}.`);

    // ---- Savings & bank ------------------------------------------------------
    E.deposit = (s, amt) => {
        amt = Math.floor(amt);
        if (!(amt > 0)) return fail('Enter an amount', 'Type how much to move, or use a quick button.');
        if (amt > s.cash) return fail('Not enough cash', `You only have ${U.money(s.cash)} in checking.`);
        s.cash -= amt; s.savings += amt;
        G.note('Saved', `Moved ${U.money(amt)} into savings.`, 'good');
        return true;
    };
    E.withdraw = (s, amt) => {
        amt = Math.floor(amt);
        if (!(amt > 0)) return fail('Enter an amount', 'Type how much to move, or use a quick button.');
        if (amt > s.savings) return fail('Not enough savings', `You only have ${U.money(s.savings)} saved.`);
        s.savings -= amt; s.cash += amt;
        G.note('Withdrawn', `Moved ${U.money(amt)} into checking.`, 'info');
        return true;
    };
    E.switchBank = (s, id) => {
        if (!D.BANKS[id] || id === s.bank) return false;
        s.bank = id;
        const rate = s.bankRates[id];
        G.note('Bank switched', `You moved your savings to ${D.BANKS[id].name} (${U.pct(rate, 2)}/mo · ~${U.pct(R.bankApy(rate), 2)} APY).`, 'info');
        return true;
    };
    E.setLifestyle = (s, id) => {
        if (!D.LIFESTYLES[id]) return false;
        s.lifestyle = id;
        G.note('Lifestyle changed', `You're now living a ${D.LIFESTYLES[id].label.toLowerCase()} lifestyle. ${D.LIFESTYLES[id].desc}.`, 'info');
        return true;
    };

    // ---- Stocks ------------------------------------------------------------
    E.buyStock = (s, qty) => {
        qty = Math.floor(qty);
        if (!(qty > 0)) return fail('Enter a quantity', 'How many shares?');
        const cost = qty * s.stock.price;
        if (!afford(s, cost, `${qty} share${qty > 1 ? 's' : ''}`)) return false;
        const st = s.stock;
        st.avgCost = (st.shares * st.avgCost + cost) / (st.shares + qty);
        st.shares += qty;
        s.cash -= cost;
        G.note('Shares bought', `${qty} share${qty > 1 ? 's' : ''} at ${U.money(st.price)} each.`, 'info');
        return true;
    };
    E.sellStock = (s, qty) => {
        qty = Math.floor(qty);
        const st = s.stock;
        if (!(qty > 0)) return fail('Enter a quantity', 'How many shares?');
        if (qty > st.shares) return fail('Not enough shares', `You own ${st.shares}.`);
        const profit = (st.price - st.avgCost) * qty;
        s.taxYear.gains += profit;
        st.shares -= qty;
        s.cash += qty * st.price;
        if (st.shares === 0) st.avgCost = 0;
        if (profit >= 1000000) G.unlock(s, 'diamond-hands');
        G.note('Shares sold', `${qty} at ${U.money(st.price)}. Realized ${U.money(profit, { plus: true })}.`, profit >= 0 ? 'good' : 'bad');
        return true;
    };

    function tickStock(s) {
        const st = s.stock;
        const econBias = (s.economy - 50) / 4;
        const trend = (st.sentiment - 50) / 2 + econBias;
        const swing = { Low: 20, Medium: 30, High: 45 }[st.volume] || 30;
        const old = st.price;
        st.price = Math.max(10, Math.round((st.price + trend + (Math.random() - 0.5) * swing) * 100) / 100);
        st.history.push(st.price);
        if (st.history.length > 24) st.history.shift();
        const recent = st.history.slice(-6);
        const lo = Math.min(...recent), hi = Math.max(...recent);
        st.valuation = hi - lo ? ((st.price - lo) / (hi - lo)) * 100 : 50;
        st.sentiment = U.randInt(0, 100); // hint for next month
        st.volume = U.pick(['Low', 'Medium', 'High']);

        return (st.price - old) / old;
    }
    // Your whole portfolio's paper gains or losses nudge your mood.
    function portfolioMood(s) {
        const pl = BG.market.unrealized(s);
        const scale = Math.max(500, R.stockValue(s) * 0.02);
        const mood = U.clamp(Math.trunc(pl / scale), -15, 15);
        if (mood) G.adjust(s, 'happiness', mood);
    }

    // ---- Bonds -------------------------------------------------------------
    E.generateBonds = (s) => {
        const ratings = ['AAA', 'AA', 'A', 'BBB', 'CC'];
        const bump = { AAA: 0, AA: 0.01, A: 0.02, BBB: 0.04, CC: 0.10 };
        return Array.from({ length: 3 }, (_, i) => {
            const type = U.chance(0.5) ? 'Corp' : 'Gov';
            const rating = type === 'Gov' ? 'AAA' : U.pick(ratings);
            let rate = (type === 'Gov' ? 0.03 : 0.05) + bump[rating] + (s.economy < 50 ? 0.02 : 0) + Math.random() * 0.01;
            const duration = U.pick([1, 2, 3, 4, 6, 12, 24]);
            return {
                id: `b${U.uid()}${i}`, type, rating, faceValue: 1000, couponRate: Math.round(rate * 10000) / 10000,
                duration, monthsLeft: duration, name: `${type === 'Gov' ? 'Treasury' : 'Corporate'} ${rating}`
            };
        });
    };
    E.buyBond = (s, id) => {
        const bond = s.bonds.market.find(b => b.id === id);
        if (!bond || !afford(s, bond.faceValue, 'A bond')) return false;
        s.cash -= bond.faceValue;
        s.bonds.holdings.push({ ...bond, bought: s.month });
        s.bonds.market = s.bonds.market.filter(b => b.id !== id);
        G.note('Bond bought 📜', `${bond.name}, ${U.pct(bond.couponRate, 2)}/yr, matures in ${bond.duration} month${bond.duration > 1 ? 's' : ''}.`, 'info');
        return true;
    };
    E.sellBond = (s, id) => {
        const i = s.bonds.holdings.findIndex(b => b.id === id);
        if (i < 0) return false;
        const bond = s.bonds.holdings[i];
        const proceeds = Math.round(bond.faceValue * 0.9);
        s.cash += proceeds;
        s.bonds.holdings.splice(i, 1);
        G.note('Bond sold early', `Sold ${bond.name} for ${U.money(proceeds)} after the 10% early redemption fee.`, 'info');
        return true;
    };
    function tickBonds(s) {
        // Coupons are paid through the budget; here we handle maturity and defaults.
        const keep = [];
        for (const b of s.bonds.holdings) {
            b.monthsLeft--;
            if (b.type === 'Corp') {
                let risk = { BBB: 0.005, CC: 0.02 }[b.rating] || 0.001;
                if (s.economy < 50) risk *= 1 + (50 - s.economy) / 5;
                if (U.chance(risk)) { G.note('Bond default 📉', `${b.name} defaulted. You lost the ${U.money(b.faceValue)} principal.`, 'bad'); continue; }
            }
            if (b.monthsLeft <= 0) { s.cash += b.faceValue; G.note('Bond matured 💰', `${b.name} paid back its ${U.money(b.faceValue)} principal.`, 'good'); continue; }
            keep.push(b);
        }
        s.bonds.holdings = keep;
        s.bonds.market = E.generateBonds(s);
    }

    // ---- Loans -------------------------------------------------------------
    E.hasSharkLoan = (s) => s.loans.some(l => l.type === 'shark');
    E.loanShark = (s) => {
        const L = D.LOANS.shark;
        if (E.hasSharkLoan(s)) return fail('No more credit', "The shark won't lend again until you pay back what you owe.");
        s.cash += L.amount;
        s.loans.push({ id: U.uid(), type: 'shark', amount: L.amount, rate: L.rate, dueMonth: s.month + L.term });
        G.note('Shady deal 🦈', `You took ${U.money(L.amount)} from a loan shark at ${U.pct(L.rate)}/mo. It's due next month. Don't be late.`, 'bad');
        return true;
    };
    E.bankLoan = (s, amount, term) => {
        const allowed = R.bankLoanAllowed(s);
        if (!allowed.ok) return fail('Loan rejected', `The bank wants savings worth 30% of your net worth (${U.money(allowed.need)}) and a positive net worth.`);
        if (!D.LOANS.bankTerms[term] || !D.LOANS.bankAmounts.includes(amount)) return false;
        const rate = R.bankLoanRate(s, term);
        s.cash += amount;
        s.loans.push({ id: U.uid(), type: 'bank', amount, rate, dueMonth: s.month + term });
        G.note('Loan approved 🏦', `${U.money(amount)} at ${U.pct(rate, 1)}/mo, due in ${term} months.`, 'info');
        return true;
    };
    E.repayLoan = (s, id, amt) => {
        const loan = s.loans.find(l => l.id === id);
        if (!loan) return false;
        const pay = Math.min(loan.amount, Math.floor(amt ?? loan.amount));
        if (!(pay > 0)) return false;
        if (!afford(s, pay, 'That payment')) return false;
        s.cash -= pay;
        loan.amount -= pay;
        if (loan.amount <= 0) { s.loans = s.loans.filter(l => l !== loan); G.note('Loan repaid ✅', `Debt cleared with a ${U.money(pay)} payment.`, 'good'); }
        else G.note('Payment made', `Paid ${U.money(pay)}. ${U.money(loan.amount)} left on that loan.`, 'info');
        return true;
    };
    function tickLoans(s) {
        for (const loan of s.loans) {
            loan.amount += Math.floor(loan.amount * loan.rate);
            if (s.month >= loan.dueMonth) {
                if (loan.type === 'shark') {
                    const seized = Math.min(loan.amount, Math.max(0, Math.floor(s.cash * 0.5)));
                    s.cash -= seized;
                    loan.amount -= seized;
                    G.adjust(s, 'happiness', -30);
                    G.note('Shark collector 🦈', `The shark's thugs paid you a visit${seized ? ` and took ${U.money(seized)} of your cash` : ''}. (-30 happiness)`, 'bad');
                } else {
                    const garnish = Math.min(loan.amount, Math.max(500, Math.floor(loan.amount * 0.1)));
                    s.cash -= garnish;
                    loan.amount -= garnish;
                    G.note('Bank garnish', `Your overdue loan was garnished: ${U.money(-garnish)} from checking.`, 'bad');
                }
            }
        }
        s.loans = s.loans.filter(l => l.amount > 0);
    }

    // ---- Lottery -----------------------------------------------------------
    E.scratcher = (s) => {
        if (!afford(s, 1, 'A scratcher')) return false;
        s.cash -= 1;
        if (U.chance(0.2)) { s.cash += 5; G.note('Winner!', 'You won $5 on the scratcher!', 'good'); }
        else G.note('No luck', 'Better luck next time. It only cost $1.', 'info');
        return true;
    };
    E.megaMillions = (s) => {
        if (!afford(s, 10, 'Mega Millions')) return false;
        s.cash -= 10;
        if (U.randInt(1, 1000000) === 777) {
            s.cash += 10000000;
            G.note('IMPOSSIBLE LUCK! 🎰', 'JACKPOT! You won $10,000,000!', 'good');
            G.unlock(s, 'jackpot');
        } else G.note('Not this time', 'The 1-in-a-million dream remains a dream.', 'info');
        return true;
    };

    // ---- Monthly -----------------------------------------------------------
    E.tick = (s) => {
        tickLoans(s);
        tickBonds(s);

        // Economy drifts; job market follows it.
        // Booms and busts come and go: a gentle pull back toward normal (60%), plus random drift.
        s.economy = U.clamp(s.economy + (60 - s.economy) * 0.03 + U.rand(-3.5, 3.5), 0, 100);
        s.jobMarket = U.clamp(s.jobMarket + (s.economy - s.jobMarket) * 0.1 + U.rand(-8, 8), 0, 100);
        if (s.economy < 30) {
            s.inflation += 10;
            if (U.chance(0.15)) G.note('Recession 📉', 'The economy is struggling. Grocery prices keep rising.', 'bad');
        } else if (s.economy > 80) s.inflation = Math.max(0, s.inflation - 10);

        BG.market.tick(s, tickStock(s));
        portfolioMood(s);

        // Interest rates shift every 3 years.
        if (s.month % 36 === 0) {
            for (const k of Object.keys(s.bankRates)) s.bankRates[k] = U.clamp(s.bankRates[k] + U.rand(-0.002, 0.003), 0.0005, 0.015);
            G.note('Rates shifted', 'Global interest rates moved. Compare banks in the Money tab.', 'info');
        }
    };
})(window.BG = window.BG || {});
