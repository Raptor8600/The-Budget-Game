/* Full-time founder path: quit your job, start a company, grow it through stages
   (Idea -> Startup -> Seed -> Series A -> Scale-up -> Established), set your own salary,
   raise money (and get diluted), borrow against your shares, and sell. */
(function (BG) {
    const D = BG.data, R = BG.rules, U = BG.util, G = BG.game;
    const V = BG.venture = {};
    const fail = (title, text) => { G.note(title, text, 'bad'); return false; };
    V.ACTIONS_PER_MONTH = 3;
    // More people, more you can get done: a bigger team gives the founder extra moves each month.
    V.TEAM_MOVES = [[5, 1], [15, 2], [40, 3], [100, 4], [250, 5]];
    V.teamMoves = (v) => v ? V.TEAM_MOVES.reduce((a, [n, m]) => ((v.team || 1) >= n ? m : a), 0) : 0;
    V.moves = (s) => V.ACTIONS_PER_MONTH + V.teamMoves(s && s.venture);
    V.nextTeamMoves = (v) => V.TEAM_MOVES.find(([n]) => (v.team || 1) < n) || null;

    // Hooks filled in by venture-industry.js (defaults keep things working without it).
    const margin = (v) => (V.margin ? V.margin(v) : 1);
    V.tam = (v) => { const f = V.focusOf ? V.focusOf(v) : null; return D.INDUSTRIES[v.industry].tam * (f && f.tam ? f.tam : 1); };
    V.gross = (v) => Math.round(v.revenue * margin(v)); // revenue left after the cost of what you sell
    V.burn = (v) => (v.stage >= 5 ? Math.round(V.gross(v) * 0.6) : D.VENTURE_STAGES[v.stage].burn + (v.team - 1) * 5000 * (1 + v.stage * 0.5)) + (V.focusBurn ? V.focusBurn(v) : 0) - (V.familyDiscount ? V.familyDiscount(v) : 0);
    V.runway = (v) => { const net = V.gross(v) - V.burn(v) - v.salary - (v.loans || []).reduce((a, l) => a + l.payment, 0); return net >= 0 ? Infinity : Math.floor(v.cash / -net); };
    V.revalue = (v) => {
        const ind = D.INDUSTRIES[v.industry];
        const byRevenue = v.revenue * 12 * ind.multiple * (V.focusMultiple ? V.focusMultiple(v) : 1) * Math.min(1.3, margin(v)) * (v.hype || 1) * (v.stage >= 4 ? 1 : 1 + (5 - v.stage) * 0.15);
        v.valuation = Math.round(Math.max(v.cash, byRevenue, v.lastPost * (v.stage >= 2 ? 0.8 : 0.5)));
    };

    V.entity = (v) => D.ENTITIES[v.entity || 'ccorp'];
    V.found = (s, name, industry, entity = 'llc', focus) => {
        const ind = D.INDUSTRIES[industry];
        const E = D.ENTITIES[entity] || D.ENTITIES.llc;
        name = String(name || '').trim().slice(0, 30) || `${U.pick(['Nova', 'Bright', 'Kindred', 'Atlas', 'Bloom', 'Echo', 'Pioneer'])} ${U.pick(['Labs', 'Co.', 'Works', 'Studio', 'Group'])}`;
        if (!ind) return false;
        if (s.venture) return fail('Already founding', 'One company at a time.');
        if (s.cash < ind.seed + E.fee) return fail('Not enough savings', `Starting a ${ind.name.toLowerCase()} company takes ${U.money(ind.seed)} of your own money${E.fee ? ` plus ${U.money(E.fee)} to file as ${(/^(LLC|S-)/.test(E.name) ? 'an' : 'a')} ${E.name}` : ''}.`);
        const hadJob = BG.rules.hasJob(s);
        s.cash -= ind.seed + E.fee;
        s.prevCareer = { income: s.income || s.previousIncome, job: s.job };
        s.previousIncome = s.income || s.previousIncome;
        s.income = 0; s.unemployedMonths = 0; s.jobOffers = [];
        s.job = { title: 'Founder & CEO', mode: 'remote', happinessMod: 2 };
        if (s.creative) s.creative.fulltime = false;
        s.venture = {
            name, industry, stage: 0, months: 0, cash: ind.seed, invested: ind.seed, revenue: 0, growthBoost: 0,
            traction: 5, team: 1, ownership: 1, salary: 0, lastPost: ind.seed, valuation: ind.seed,
            offer: null, termSheet: null, seeking: 0, broke: 0, rounds: [],
            entity: D.ENTITIES[entity] ? entity : 'llc', loans: [],
            focus: D.FOCUS && D.FOCUS[industry] ? (D.FOCUS[industry][focus] ? focus : Object.keys(D.FOCUS[industry])[0]) : null
        };
        G.note(`${ind.icon} ${name} is born`, `${hadJob ? 'You quit your job to go all in. ' : 'You\'re all in. '}${U.money(ind.seed)} of your money is now the company's. Build until you have traction, launch, then raise. You pay yourself whatever you choose. Registered as ${E.icon} ${(/^(LLC|S-)/.test(E.name) ? 'an' : 'a')} ${E.name}.`, 'good');
        return true;
    };

    // ---- Company debt & investors (under the company's name) ------------------------------
    V.loanBalance = (v) => (v.loans || []).reduce((a, l) => a + l.balance, 0);
    V.loanLimit = (v) => {
        const E = V.entity(v);
        const cap = E.shield ? Math.max(25000, v.revenue * 12) * (v.stage >= 2 ? 2 : 1) : Math.min(50000, 10000 + v.revenue * 6);
        return Math.max(0, Math.floor((cap - V.loanBalance(v)) / 1000) * 1000);
    };
    V.takeLoan = (s, amount) => {
        const v = s.venture;
        if (!v) return false;
        amount = Math.floor(amount);
        const lim = V.loanLimit(v), E = V.entity(v);
        if (!(amount > 0)) return false;
        if (amount > lim) return fail('Bank says no', `The most ${v.name} can borrow right now is ${U.money(lim)}. More revenue means bigger loans.`);
        const r = E.loanRate, n = 60, payment = Math.round(amount * r / (1 - Math.pow(1 + r, -n)));
        v.loans = v.loans || [];
        v.loans.push({ balance: amount, payment, rate: r });
        v.cash += amount;
        G.note('🏦 Business loan', `${v.name} borrowed ${U.money(amount)} at ${U.pct(r, 1)}/mo over 5 years: ${U.money(payment)}/mo, paid from company cash. ${E.shield ? `It's in the company's name: if ${v.name} fails, the lender can't come after your personal money.` : "As a sole proprietor, this is legally your personal debt."}`, 'good');
        return true;
    };
    V.findAngel = (s) => {
        const v = s.venture;
        if (!v) return false;
        const E = V.entity(v);
        if (!E.angels) return fail('No investors allowed', 'A sole proprietorship has no shares to sell. Convert to an LLC or corporation first.');
        if (v.termSheet) return fail('Offer waiting', 'You already have an offer on the table.');
        if (v.rounds.filter(r => r.round === 'Angel').length >= 2) return fail('Angels tapped out', 'You\'ve already taken two angel rounds. Time for bigger investors, or profits.');
        if (!useAction(s)) return false;
        if (!U.chance(0.3 + v.traction / 200 + CRconn(s) / 150 + (BG.society.hasPerk(s, 'deals') ? 0.25 : 0) + (BG.groups.has(s, 'salon') ? 0.2 : 0))) { G.adjust(s, 'happiness', -2); G.note('No angel this time', 'You pitched a few wealthy people over coffee. Polite smiles, no checks. (-2 happiness)', 'bad'); return true; }
        const amount = Math.round(U.randInt(25, 150) * 1000 * (1 + v.stage * 0.5) / 1000) * 1000;
        const pre = Math.round(Math.max(v.valuation * U.rand(0.8, 1.2), 100000 + v.traction * 5000) / 1000) * 1000;
        v.termSheet = { amount, pre, stage: v.stage, round: 'Angel' };
        G.note('👼 An angel investor', `A wealthy investor offers ${U.money(amount)} for ${U.pct(amount / (pre + amount), 1)} of ${v.name}${E.vc ? '' : ' (as membership units)'}.`, 'good');
        return true;
    };
    const CRconn = (s) => (BG.creative && BG.creative.connections ? BG.creative.connections(s) : 0);
    V.convert = (s) => {
        const v = s.venture;
        if (!v || V.entity(v).vc) return false;
        if (v.cash < D.CONVERT_FEE && s.cash < D.CONVERT_FEE) return fail('Lawyers cost money', `Converting to a C-Corp costs ${U.money(D.CONVERT_FEE)}.`);
        if (v.cash >= D.CONVERT_FEE) v.cash -= D.CONVERT_FEE; else s.cash -= D.CONVERT_FEE;
        const from = V.entity(v).name;
        v.entity = 'ccorp';
        v.convertedMonth = v.months;
        G.note('🏛️ Converted to a C-Corp', `${v.name} went from ${from} to a Delaware C-Corp. VC funds can invest now. (The QSBS clock starts today.)`, 'good');
        return true;
    };

    const useAction = (s) => {
        if (!s.venture) return false;
        if (s.monthly.founder >= V.moves(s)) return fail('Out of hours', `You've done ${V.moves(s)} big things for ${s.venture.name} this month. Sleep is a feature too.`);
        s.monthly.founder++;
        return true;
    };
    const launchCheck = V.launchCheck = (s, v) => {
        if (v.stage === 0 && v.traction >= D.VENTURE_STAGES[1].need) {
            v.stage = 1; v.revenue = Math.max(v.revenue, 300);
            G.note('🚀 Launched!', `${v.name} shipped its first version. Real customers, real (tiny) revenue. You're a startup now.`, 'good');
        }
    };

    V.build = (s) => {
        const v = s.venture;
        if (!useAction(s)) return false;
        const gain = Math.round(U.rand(4, 9) * (1 + (v.team - 1) * 0.05));
        v.traction = U.clamp(v.traction + gain, 0, 100);
        G.note('🛠️ Built product', `Long nights shipping features. (+${gain} traction)`, 'good');
        launchCheck(s, v);
        return true;
    };
    V.sell = (s) => {
        const v = s.venture;
        if (!useAction(s)) return false;
        if (v.stage === 0) { v.traction += 2; G.note('📣 Talked to customers', 'Nothing to sell yet, but you learned a lot. (+2 traction)', 'info'); launchCheck(s, v); return true; }
        v.growthBoost = Math.min(0.06, v.growthBoost + 0.015);
        const fit = v.fit === undefined ? 1 : v.fit;
        v.revenue = Math.round(Math.min(V.tam(v), v.revenue + (v.revenue * 0.02 + 200) * fit * fit * Math.max(0, 1 - v.revenue / V.tam(v))));
        v.traction = U.clamp(v.traction + U.randInt(2, 4), 0, 100);
        G.note('📣 Sales push', `You closed deals and ran campaigns. Revenue is now ${U.money(v.revenue)}/mo and growth got a boost.`, 'good');
        return true;
    };
    V.hire = (s) => {
        const v = s.venture;
        if (!useAction(s)) return false;
        v.team++;
        v.traction = U.clamp(v.traction + 3, 0, 100);
        const mv = V.TEAM_MOVES.find(([n]) => n === v.team);
        G.note('🤝 New hire', `${v.name} now has ${v.team} people. Faster progress, higher burn (${U.money(V.burn(v))}/mo).${mv ? ` With a team this size you can do <b>${V.moves(s)} things a month</b> now (+1).` : ''}`, mv ? 'good' : 'info');
        return true;
    };
    V.layoff = (s) => {
        const v = s.venture;
        if (!v || v.team <= 1) return false;
        v.team--;
        v.traction = U.clamp(v.traction - 4, 0, 100);
        G.adjust(s, 'happiness', -6);
        G.note('Layoff', `You let someone go to extend runway. It was awful. (-4 traction, -6 happiness)`, 'bad');
        return true;
    };
    V.pitch = (s) => {
        const v = s.venture;
        if (!v) return false;
        if (v.stage === 0) return fail('Launch first', 'Investors want to see a product. Build until you launch.');
        if (v.stage >= 4) return fail('No more rounds', v.stage >= 5 ? `${v.name} is established. It funds itself now.` : 'Get to profitability to become established.');
        if (v.termSheet) return fail('Term sheet waiting', 'You already have an offer on the table.');
        if (!V.entity(v).vc) return fail('VCs only fund C-Corps', `Venture capital funds won't invest in ${(/^(LLC|S-)/.test(V.entity(v).name) ? 'an' : 'a')} ${V.entity(v).name}. Find an angel instead, or convert to a C-Corp (${U.money(D.CONVERT_FEE)}).`);
        const next = D.VENTURE_STAGES[v.stage + 1];
        const minMonths = [0, 0, 6, 18, 36][v.stage + 1] || 0;
        if (v.months < minMonths) return fail('Too soon', `Investors want to see more history before a ${next.name} round. Come back around month ${minMonths} of ${v.name} (it's month ${v.months}).`);
        if (!useAction(s)) return false;
        // Investors dig into the numbers: a weak idea shows through, however hard you hustle.
        const chance = U.clamp(0.25 + ((v.fit === undefined ? 1 : v.fit) - 1) * 0.5 + (v.traction - next.need) / 50 + (s.economy - 50) / 250 + s.prestige / 300 + (BG.groups.has(s, 'salon') ? 0.15 : 0) + (BG.groups.has(s, 'regatta') ? 0.07 : 0), 0.03, 0.92);
        if (!U.chance(chance)) {
            v.traction = U.clamp(v.traction - 1, 0, 100);
            G.adjust(s, 'happiness', -4);
            G.note('Investors passed', `"Love the vision, too early for us." ${v.traction < next.need ? `They want traction of ${next.need}+ (you're at ${v.traction}).` : 'Try again.'} (-4 happiness)`, 'bad');
            return true;
        }
        const ind = D.INDUSTRIES[v.industry];
        const amount = Math.round(next.raise * U.rand(0.7, 1.3) * (ind.multiple >= 8 ? 1.4 : ind.multiple <= 2 ? 0.5 : 1) / 1000) * 1000;
        const pre = Math.round(Math.max(next.preMoney * U.rand(0.6, 1.3) * Math.min(1.6, v.traction / next.need) * (ind.multiple / 5), v.revenue * 12 * ind.multiple) / 1000) * 1000;
        v.termSheet = { amount, pre, stage: v.stage + 1, round: next.name };
        G.note('📝 Term sheet!', `Investors offer ${U.money(amount)} at a ${U.money(pre)} pre-money valuation for a ${next.name} round. In plain terms: they put ${U.money(amount)} into the company and get ${U.pct(amount / (pre + amount), 1)} of it. Details on the Hustle tab.`, 'good');
        return true;
    };
    V.acceptTerms = (s) => {
        const v = s.venture, t = v && v.termSheet;
        if (!t) return false;
        const dil = t.amount / (t.pre + t.amount);
        v.cash += t.amount;
        v.ownership *= 1 - dil;
        v.stage = t.stage;
        v.lastPost = t.pre + t.amount;
        v.rounds.push({ round: t.round, amount: t.amount, post: v.lastPost });
        v.termSheet = null;
        if (t.round === 'Series A') G.unlock(s, 'series-a');
        V.revalue(v);
        G.adjust(s, 'prestige', 2 + v.stage);
        G.note(`💸 Closed the ${t.round}`, `${U.money(t.amount)} in the bank. You now own ${U.pct(v.ownership, 1)} of a company valued at ${U.money(v.lastPost)}. On paper your stake is ${U.money(v.lastPost * v.ownership)}.`, 'good');
        return true;
    };
    V.declineTerms = (s) => { if (s.venture) { s.venture.termSheet = null; G.note('Passed on the round', 'You walked away from the term sheet.', 'info'); } return true; };

    V.setSalary = (s, amt) => {
        const v = s.venture;
        amt = Math.max(0, Math.floor(amt));
        if (!v || !Number.isFinite(amt)) return false;
        v.salary = amt;
        let text = `You now pay yourself ${U.money(amt)}/mo. Founder pay isn't withheld: it's taxed as income at tax season.`;
        if (v.stage >= 2 && amt > 25000) { v.traction = U.clamp(v.traction - 5, 0, 100); text += ' Your board raised an eyebrow. (-5 traction)'; }
        G.note('Salary set 💼', text, 'info');
        return true;
    };
    V.inject = (s, amt) => {
        const v = s.venture;
        amt = Math.floor(amt);
        if (!v || !(amt > 0)) return false;
        if (s.cash < amt) return fail('Not enough cash', `You have ${U.money(s.cash)}.`);
        s.cash -= amt; v.cash += amt; v.invested += amt;
        if (v.stage < 2) v.lastPost += amt;
        G.note('Funded it yourself', `You moved ${U.money(amt)} of personal money into ${v.name}.`, 'info');
        return true;
    };
    V.seekBuyer = (s) => {
        const v = s.venture;
        if (!v || v.stage < 1) return fail('Nothing to sell yet', 'Launch first. Nobody buys an idea.');
        if (!useAction(s)) return false;
        v.seeking = 2;
        G.note('Banker hired 🤵', `You quietly let it be known ${v.name} is for sale. Offers may come in over the next couple of months.`, 'info');
        return true;
    };

    // Exit: pay off share-backed loans first, then capital gains with the small-business stock exclusion.
    V.sellCompany = (s) => {
        const v = s.venture, o = v && v.offer;
        if (!o) return false;
        const debt = V.loanBalance(v);
        const proceeds = Math.round(Math.max(0, o.price - debt) * v.ownership);
        const gain = Math.max(0, proceeds - v.invested);
        const E = V.entity(v);
        const yrs = E.qsbs ? (v.months - (v.convertedMonth || 0)) / 12 : 0;
        const excl = !E.qsbs ? 0 : yrs >= 5 ? 1 : yrs >= 4 ? 0.75 : yrs >= 3 ? 0.5 : 0;
        const excluded = Math.min(gain * excl, 15000000);
        s.taxYear.exitGains += gain - excluded;
        s.cash += proceeds;
        let text = `${o.buyer} bought ${v.name} for ${U.money(o.price)}. Your ${U.pct(v.ownership, 1)} stake paid ${U.money(proceeds)}.`;
        const pledged = R.pledgedDebt(s);
        if (pledged) {
            const repay = Math.min(pledged, s.cash);
            s.cash -= repay;
            let left = repay;
            for (const l of s.loans.filter(l => l.type === 'pledge')) { const p = Math.min(l.amount, left); l.amount -= p; left -= p; }
            s.loans = s.loans.filter(l => l.amount > 0);
            text += ` ${U.money(repay)} went to pay off loans against your shares.`;
        }
        if (excluded) text += ` Because you held it ${Math.floor(yrs)}+ years, ${U.money(excluded)} of the gain is tax-free (qualified small business stock).`;
        s.venture = null;
        s.founderExits++;
        s.job = { title: 'Exited founder', mode: 'remote', happinessMod: -2 };
        G.unlock(s, 'founder-exit');
        if (proceeds >= 100000000) G.unlock(s, 'unicorn-exit');
        G.adjust(s, 'happiness', 30);
        G.adjust(s, 'prestige', Math.min(30, SOpr(proceeds)));
        G.note('🦄 Exit!', text, 'good');
        return true;
    };
    const SOpr = (n) => BG.society.giftPrestige(n) * 2;
    V.declineOffer = (s) => { if (s.venture) { s.venture.offer = null; G.note('Offer declined', 'You decided to keep building.', 'info'); } return true; };
    // Sell a slice of your stake to investors without selling the company.
    V.secondary = (s) => {
        const v = s.venture;
        if (!v || v.stage < 3) return fail('Too early', 'Secondary sales open up at Series A.');
        const slice = v.ownership * 0.1, price = Math.round(v.valuation * slice * 0.9);
        v.ownership -= slice;
        s.cash += price;
        s.taxYear.gains += Math.max(0, price - v.invested * 0.1);
        G.note('Secondary sale', `You sold a tenth of your stake for ${U.money(price)}. You still own ${U.pct(v.ownership, 1)}.`, 'good');
        return true;
    };
    V.shutDown = (s, quiet) => {
        const v = s.venture;
        if (!v) return false;
        const owed = V.loanBalance(v), E = V.entity(v);
        const repaid = Math.min(Math.max(0, v.cash), owed);
        v.cash -= repaid;
        const back = Math.max(0, Math.round(v.cash * v.ownership));
        s.cash += back;
        s.venture = null;
        if (owed > repaid) {
            if (E.shield) G.note('🛡️ Shielded', `${v.name} still owed ${U.money(owed - repaid)} on its loans. Because it's ${(/^(LLC|S-)/.test(E.name) ? 'an' : 'a')} ${E.name}, the lender wrote it off. Your personal money was protected.`, 'good');
            else { s.cash -= owed - repaid; G.note('💸 Personally liable', `${v.name} still owed ${U.money(owed - repaid)}. As a sole proprietor, that debt was yours, and it came out of your account.`, 'bad'); }
        }
        s.unemployedMonths = 1;
        s.previousIncome = (s.prevCareer && s.prevCareer.income) || s.previousIncome || 2500;
        G.adjust(s, 'happiness', -25);
        G.note('Company closed 🪦', `${v.name} is no more.${back ? ` You got ${U.money(back)} back from what was left.` : ''} You're job hunting again. (-25 happiness)`, 'bad');
        return true;
    };

    // ---- Monthly ----------------------------------------------------------------------
    V.tick = (s, budget) => {
        const v = s.venture;
        if (!v) return;
        const paid = (budget.lines.find(l => l.key === 'founder') || {}).amount || 0;
        v.cash -= paid;
        v.months++;
        const ind = D.INDUSTRIES[v.industry];
        if (v.stage >= 1) {
            // fit = how well this idea fits its market. Hidden, random per company: some ideas just don't work.
            if (v.fit === undefined) v.fit = U.clamp(1 + U.gauss() * 0.4, 0.2, 1.8);
            let g = (ind.growth * (1 - v.stage * 0.12)) * v.fit - 0.03 + v.growthBoost + (s.economy - 50) / 2500 + (v.traction - 50) / 2500 + Math.min(0.02, (v.team - 1) * 0.003) + (V.focusGrowth ? V.focusGrowth(s, v) : 0) + U.gauss() * 0.04;
            const tam = V.tam(v);
            // Young companies can grow fast; mature ones slow down (growth halves by year 2, quarters by year 6).
            if (g > 0) g *= Math.max(0, 1 - v.revenue / tam) / (1 + v.months / 24);
            v.revenue = Math.min(tam, Math.max(0, Math.round(v.revenue * (1 + g))));
            v.growthBoost *= 0.5;
            v.traction = U.clamp(v.traction + (g > 0.05 ? 1 : g < 0 ? -1 : 0) - (v.traction > 70 ? 1 : 0), 0, 100);
        }
        if (s.monthly.founder === 0) v.traction = U.clamp(v.traction - 3, 0, 100);
        v.revenue = Math.min(v.revenue, V.tam(v)); // flat additions (contracts, approvals) can't exceed the market either
        v.cash += V.gross(v) - V.burn(v);
        if (V.focusEvent) V.focusEvent(s, v);
        for (const l of v.loans || []) {
            const interest = l.balance * l.rate, pay = Math.min(l.payment, Math.round(l.balance + interest));
            l.balance = Math.max(0, Math.round(l.balance + interest - pay));
            v.cash -= pay;
        }
        v.loans = (v.loans || []).filter(l => l.balance > 0);
        // A sole proprietor's company can't go broke on its own: the owner covers it.
        if (!V.entity(v).shield && v.cash < 0) {
            const gap = -v.cash;
            s.cash -= gap; v.cash = 0; v.invested += gap;
            G.note('🧍 Your company, your bills', `${v.name} came up ${U.money(gap)} short, and as a sole proprietor you covered it from your own account.`, 'bad');
        }

        // Random company life
        if (U.chance(0.05)) {
            const r = Math.random();
            if (r < 0.35) { v.traction = U.clamp(v.traction - 8, 0, 100); G.note('Key hire quit', `Your best engineer left ${v.name} for a competitor. (-8 traction)`, 'bad'); }
            else if (r < 0.7) { v.traction = U.clamp(v.traction + 10, 0, 100); v.revenue = Math.round(v.revenue * 1.2); G.note('Press hit 📰', `${v.name} got written up in a big outlet. Sign-ups surged. (+10 traction, +20% revenue)`, 'good'); }
            else { v.cash -= Math.round(V.burn(v) * 0.5); G.note('Lawsuit', `A patent troll sued ${v.name}. Settling cost ${U.money(Math.round(V.burn(v) * 0.5))}.`, 'bad'); }
        }

        if (v.stage === 4 && V.gross(v) >= V.burn(v)) {
            v.stage = 5;
            G.adjust(s, 'prestige', 8);
            G.note('🏛️ Established', `${v.name} is profitable at scale. No more fundraising treadmill.`, 'good');
        }
        V.revalue(v);

        // Buyers
        if (v.stage >= 1 && !v.offer && (v.seeking > 0 ? U.chance(0.55) : v.stage >= 2 && v.months >= 18 && U.chance(0.04 + v.traction / 2000))) {
            const proven = v.stage >= 3 && v.revenue > 0;
            const price = Math.round(v.valuation * (proven ? U.rand(0.8, v.seeking > 0 ? 1.2 : 1.5) : U.rand(0.4, 0.9)) / 1000) * 1000;
            v.offer = { price, buyer: U.pick(['MegaCorp', 'a private equity firm', 'a big tech company', 'a strategic rival', 'a family office']), month: s.month };
            G.prompt(s, 'venture-offer', {}, 'venture-offer');
        }
        if (v.seeking > 0) v.seeking--;
        if (v.offer && s.month - v.offer.month > 1) v.offer = null;

        // Running out of money
        if (v.cash < 0) {
            v.broke++;
            if (v.broke >= 3 || v.cash < -3 * Math.max(1000, V.burn(v))) { G.note('Out of runway', `${v.name} couldn't make payroll.`, 'bad'); V.shutDown(s); return; }
            G.note('⚠️ Out of runway', `${v.name} is ${U.money(-v.cash)} in the hole. Raise money, cut costs, lower your salary or put in your own cash, fast. (${3 - v.broke} month${3 - v.broke > 1 ? 's' : ''} left)`, 'bad');
        } else v.broke = 0;
    };
})(window.BG = window.BG || {});
