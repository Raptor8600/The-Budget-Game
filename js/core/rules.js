/* The money rules. Everything that shows a number and everything that charges
   a number goes through here, so the screen and the bank account always agree. */
(function (BG) {
    const D = BG.data;
    const R = BG.rules = {};

    R.indexValue = (s) => s.stock.shares * s.stock.price;
    R.assetValue = (s) => Object.values(s.assets || {}).reduce((sum, a) => sum + a.shares * a.price, 0);
    R.stockValue = (s) => R.indexValue(s) + R.assetValue(s);
    R.privateValue = (s) => (s.privateHoldings || []).reduce((sum, h) => sum + h.amount, 0);
    R.bondValue = (s) => s.bonds.holdings.reduce((sum, b) => sum + b.faceValue, 0);
    R.managedValue = (s) => s.managed ? s.managed.amount : 0;
    R.ventureEquity = (s) => s.venture ? Math.max(0, Math.round(s.venture.valuation * s.venture.ownership)) : 0;
    R.debt = (s) => s.loans.reduce((sum, l) => sum + l.amount, 0);
    // Prestige is relative to the richest: your wealth caps it. $100k ≈ 20, $1M ≈ 40, $10M ≈ 60, $100M ≈ 80, $1B = 100.
    // Status that doesn't come from money: your title, the companies you run, where you went to school.
    const BIG_TITLES = /chief|ceo|president|partner|director|vp|vice|surgeon|judge|professor|attending|principal|managing/i;
    R.statusSources = (s) => {
        const out = [];
        if (s.stage && s.stage !== 'adult') {
            if (s.family && s.family.reputation > 0 && ['wealthy', 'dynasty'].includes(s.family.bracket)) out.push(['🏛️ Your family name', Math.round(s.family.reputation / 15)]);
            if (s.college) out.push([`🎓 Student at ${D.COLLEGES[s.college.id].name}`, Math.round(D.COLLEGES[s.college.id].prestige * 1.5)]);
            return out;
        }
        // A job title: a tiny nudge (2 points at most).
        const t = (s.job && s.job.title) || '';
        const job = !s.venture && t && !/job hunting|unemployed|temp/i.test(t) ? Math.min(2, (BIG_TITLES.test(t) ? 1 : 0) + (s.income >= 15000 ? 1 : s.income >= 7000 ? 0.5 : 0)) : 0;
        if (job) out.push([`💼 ${t}`, job]);
        // Running a company full time is a big deal; owning several is a bigger one.
        const v = s.venture;
        if (v) out.push([`🚀 Founder & CEO of ${v.name}`, Math.round(Math.min(20, v.stage * 2.5 + Math.max(0, Math.log10(Math.max(1, v.valuation)) - 6) * 3))]);
        const held = (s.holdings || []);
        if (held.length) out.push([`🏢 ${held.length} company holding${held.length > 1 ? 's' : ''}`, Math.round(Math.min(18, held.length * 5 + held.reduce((a, h) => a + Math.max(0, Math.log10(Math.max(1, h.valuation || 1)) - 7) * 2, 0)))]);
        const biz = (s.businesses || []).length;
        if (biz) out.push([`🏪 ${biz} business${biz > 1 ? 'es' : ''}`, Math.min(5, biz)]);
        if (v && (held.length || biz)) out.push(['🧩 Running several ventures at once', Math.min(6, 2 * (held.length + Math.min(2, biz)))]);
        // Education.
        if (s.education) {
            const c = D.COLLEGES[s.education.college];
            const pts = Math.round((c ? c.prestige * 3 : 0) + (s.education.gpa >= 3.7 ? 1 : 0) + (s.education.greek ? 1 : 0));
            if (pts) out.push([`🎓 ${c ? c.name : 'College'} alum`, pts]);
        }
        return out;
    };
    R.statusBonus = (s) => Math.min(45, R.statusSources(s).reduce((a, x) => a + x[1], 0));
    R.prestigeCap = (s) => Math.round(Math.min(100, Math.max(5, (Math.log10(Math.max(10000, R.netWorth(s) + (s.familyPrestigeBonus || 0))) - 4) * 20) + R.statusBonus(s)));
    R.netWorth = (s) => s.cash + s.savings + R.stockValue(s) + R.bondValue(s) + R.privateValue(s) + R.managedValue(s) + R.ventureEquity(s) + R.bizValue(s) + (BG.legacy ? BG.legacy.holdingsValue(s) : 0) - R.debt(s);
    // What your businesses would fetch: purchase price, scaled by health and current sector news.
    R.businessValue = (s, biz) => { const b = D.BUSINESSES[biz.id]; return Math.round(b.cost * (0.4 + 0.6 * biz.health / 100) * Math.min(1.2, Math.max(0.6, R.sectorMult(s, b.sector)))); };
    R.bizValue = (s) => s.businesses.reduce((a, b) => a + R.businessValue(s, b), 0);
    // What a lender will accept as collateral for a securities-backed loan.
    // Do you have a paying job right now? (Not job hunting, not already full-time on something unpaid.)
    R.hasJob = (s) => !(s.unemployedMonths > 0) && (s.income || 0) > 0 && !(s.creative && s.creative.fulltime) && !s.venture;
    R.collateral = (s) => R.stockValue(s) + (s.venture && s.venture.stage >= 2 ? R.ventureEquity(s) : 0);
    R.pledgedDebt = (s) => s.loans.filter(l => l.type === 'pledge').reduce((sum, l) => sum + l.amount, 0);

    // ---- Money makes money -------------------------------------------------------
    // Wealth bonus grows with net worth; private banking and private funds unlock as you climb.
    R.wealthBonus = (s) => {
        const nw = R.netWorth(s);
        return nw >= D.COSTS.passiveThreshold ? D.COSTS.passiveIncome + Math.floor((nw - D.COSTS.passiveThreshold) * 0.0008) : 0;
    };
    R.bankTier = (s) => { const nw = R.netWorth(s); return [...D.BANK_TIERS].reverse().find(t => nw >= t.minNW) || D.BANK_TIERS[0]; };
    R.bias = (s) => (D.ETHNICITIES[s.identity.ethnicity] || D.ETHNICITIES.none).bias;

    // Monthly periodic bank rate (not annual APR/APY); savings interest compounds monthly into s.savings.
    R.bankRate = (s) => s.bankRates[s.bank] + R.bankTier(s).bonus;
    R.bankApy = (rate) => Math.pow(1 + rate, 12) - 1;
    R.savingsInterest = (s) => s.savings >= D.BANKS[s.bank].min ? Math.floor(s.savings * R.bankRate(s)) : 0;

    R.bizTier = (id) => D.BIZ_TIERS.find(t => D.BUSINESSES[id].cost <= t.max);
    R.sectorMult = (s, sector) => (s.bizNews || []).filter(n => n.sector === sector || n.sector === 'all').reduce((m, n) => m * n.mult, 1);
    R.bizRevenue = (s, biz) => Math.floor(D.BUSINESSES[biz.id].rev * (biz.health / 100) * R.sectorMult(s, D.BUSINESSES[biz.id].sector));
    R.tierRevenue = (s, tier) => s.businesses.filter(b => R.bizTier(b.id).id === tier).reduce((a, b) => a + R.bizRevenue(s, b), 0);
    R.ceoPay = (s) => D.BIZ_TIERS.filter(t => s.ceos && s.ceos[t.id]).reduce((a, t) => a + t.salary + Math.round(R.tierRevenue(s, t.id) * t.cut), 0);
    R.couponIncome = (s) => s.bonds.holdings.reduce((sum, b) => sum + Math.floor(b.faceValue * b.couponRate / 12), 0);

    R.isPartnered = (s) => !!s.partner;
    R.childrenHome = (s) => s.children.filter(c => c.withPlayer);

    R.partnerContribution = (s) => {
        const p = s.partner;
        if (!p || p.status !== 'married' || p.finances !== 'merged' || p.sick) return 0;
        return Math.round((p.job ? p.job.salary : 3000) * 0.2);
    };

    R.founderPay = (s) => s.venture ? Math.max(0, Math.min(s.venture.salary, Math.floor(s.venture.cash))) : 0;
    R.clubFees = (s) => s.children.filter(c => c.age < 18).reduce((sum, c) => sum + (c.clubs || []).reduce((a, id) => a + (D.CLUBS[id] ? D.CLUBS[id].fee : 0), 0), 0);
    R.membershipFees = (s) => s.memberships.reduce((sum, id) => sum + (D.ELITE_CLUBS[id] ? D.ELITE_CLUBS[id].monthly : 0), 0);
    R.trustPayout = (s) => s.trusts.reduce((sum, t) => sum + t.payout, 0);

    R.commute = (s) => {
        if (s.unemployedMonths > 0 || s.income <= 0) return 0;
        const pair = D.COSTS.commute[s.job.mode] || D.COSTS.commute.onsite;
        return pair[s.upgrades.car ? 1 : 0];
    };

    // One list of monthly lines. `to: 'savings'` lines land in savings instead of cash.
    R.budget = (s) => {
        if (s.stage && s.stage !== 'adult' && BG.childhood) return BG.childhood.budget(s);
        const C = D.COSTS, L = D.LIFESTYLES[s.lifestyle];
        const lines = [];
        const add = (key, label, amount, extra = {}) => { if (amount) lines.push({ key, label, amount: Math.round(amount), ...extra }); };
        if (BG.childhood) add('student', 'Student loan payment', -BG.childhood.studentPayment(s));
        add('allowances', 'Kids\' allowances', -R.childrenHome(s).filter(c => c.age >= 6 && c.age < 18).reduce((a, c) => a + (c.allowance || 0), 0));

        add('salary', s.unemployedMonths > 0 ? 'Salary (unemployed)' : 'Salary', s.income);
        add('partner', `${s.partner ? s.partner.name : 'Partner'}'s contribution`, R.partnerContribution(s));
        const ent = s.venture && D.ENTITIES[s.venture.entity || 'ccorp'];
        if (ent && ent.salaryTaxed < 1) {
            const pay = R.founderPay(s), taxed = Math.round(pay * ent.salaryTaxed);
            add('founder', 'Founder salary (taxed at tax season)', taxed, { taxable: true });
            add('founderDist', 'S-Corp distribution (not taxed)', pay - taxed);
        } else add('founder', 'Founder salary (taxed at tax season)', R.founderPay(s), { taxable: true });
        add('passive', 'Wealth bonus (money makes money)', R.wealthBonus(s));
        if (s.creative) add('creative', `Creative income (${BG.creative.PASSIVE_LABEL[s.creative.path]})`, BG.creative.passive(s), { taxable: true });
        add('fame', 'Fame: appearances & endorsements', BG.creative.famePay(s), { taxable: true });
        add('cashback', `${R.bankTier(s).name} card cashback`, R.bankTier(s).cashback);
        add('trust', 'Charitable trust payout', R.trustPayout(s), { taxable: true });
        add('biz', 'Business revenue', s.businesses.reduce((sum, b) => sum + R.bizRevenue(s, b), 0), { taxable: true });
        add('coupons', 'Bond coupons', R.couponIncome(s), { taxable: true });
        add('interest', 'Savings interest', R.savingsInterest(s), { to: 'savings', taxable: true });

        add('rent', 'Rent & utilities', -C.rent * L.costMult);
        add('food', 'Groceries', -(C.food * L.costMult + s.inflation));
        add('fun', 'Fun & personal', -C.fun);
        add('bills', 'Subscriptions', -s.extraBills);
        add('commute', 'Commute', -R.commute(s));
        const kids = R.childrenHome(s).length;
        add('kids', `Children (${kids} at home)`, -kids * C.child);
        add('petfood', `Pet food (${s.pets.length})`, -s.pets.length * C.petFood);
        add('petins', 'Pet insurance', s.petInsurance ? -s.pets.length * C.petInsurance : 0);
        add('clubs', "Kids' clubs & sports", -R.clubFees(s));
        add('meds', 'Medication', s.neuro.medicated ? -C.medication : 0);
        add('members', 'Club memberships', -R.membershipFees(s));
        add('groups', 'Groups & clubs', -BG.groups.fees(s));
        if (BG.legacy && BG.legacy.dividends(s)) add('dividends', 'Company dividends (your holdings)', BG.legacy.dividends(s), { taxable: true });
        add('staff', 'Household staff', -(BG.society.staffCost(s, 'butler') + BG.society.staffCost(s, 'nanny')));
        add('publicist', 'Publicist retainer', s.publicist ? -BG.creative.FAME_BUYS.publicist.cost : 0);
        add('gym', 'Gym membership', s.gym && D.GYMS[s.gym] ? -D.GYMS[s.gym].fee : 0);
        add('tithe', `${D.CULT.name} tithe`, -BG.groups.tithe(s));
        add('manager', 'CEO pay (salary + revenue cut)', -R.ceoPay(s), { taxable: true });
        add('maint', 'Upkeep (CEO-run businesses)', -s.businesses.filter(b => s.ceos && s.ceos[R.bizTier(b.id).id]).reduce((sum, b) => sum + D.BUSINESSES[b.id].maint, 0), { taxable: true });

        const toCash = lines.filter(l => l.to !== 'savings').reduce((sum, l) => sum + l.amount, 0);
        const toSavings = lines.filter(l => l.to === 'savings').reduce((sum, l) => sum + l.amount, 0);
        return { lines, toCash, toSavings, net: toCash + toSavings };
    };

    // ---- Taxes -------------------------------------------------------------------
    // Salary from a job is treated as take-home (already withheld). Everything else is settled
    // each tax season: business income, founder salary, interest, gains. Donations are deductible
    // up to 60% of income. Loans are never income, which is why the rich borrow against their stock.
    const BRACKETS = [[11925, 0.10], [48475, 0.12], [103350, 0.22], [197300, 0.24], [250525, 0.32], [626350, 0.35], [Infinity, 0.37]];
    R.incomeTax = (taxable) => {
        let tax = 0, lo = 0;
        for (const [hi, rate] of BRACKETS) {
            if (taxable <= lo) break;
            tax += (Math.min(taxable, hi) - lo) * rate;
            lo = hi;
        }
        return Math.max(0, Math.round(tax));
    };
    R.marginalRate = (taxable) => (BRACKETS.find(([hi]) => taxable <= hi) || BRACKETS.at(-1))[1];
    R.taxEstimate = (s) => {
        const ty = s.taxYear, monthsIn = (s.month - 1) % 12 + 1;
        const wages = (s.income > 0 && !s.unemployedMonths ? s.income : 0) * 12;
        const ordinary = Math.max(0, ty.ordinary);
        const deductible = Math.min(ty.donations, 0.6 * (ordinary + wages));
        const ordTax = R.incomeTax(Math.max(0, ordinary - deductible) + wages) - R.incomeTax(wages);
        const total = wages + ordinary - deductible + Math.max(0, ty.gains);
        const gRate = total < 48350 ? 0 : total < 533400 ? 0.15 : 0.20;
        const gainsTax = Math.round(Math.max(0, ty.gains + ty.exitGains) * gRate);
        const credit = Math.max(0, deductible - ordinary) * R.marginalRate(wages); // deductions beyond side income come back from withholding
        return { wages, ordinary, deductible, ordTax, gainsTax, credit: Math.round(credit), due: Math.round(ordTax + gainsTax - credit), monthsIn };
    };

    R.goalProgress = (s) => s.noGoal ? 0 : s.goal ? BG.util.clamp(R.netWorth(s) / s.goal, 0, 1) : BG.util.clamp(s.month / D.LEGEND_MONTH, 0, 1);

    // The single victory rule (see README): net worth after debt >= goal AND happiness >= 75.
    // Infinite mode: reach age 99.
    R.hasMetGoal = (s) => s.noGoal ? false : s.goal ? (R.netWorth(s) >= s.goal && s.happiness >= D.WIN_HAPPINESS) : s.month >= D.LEGEND_MONTH;

    R.bankLoanAllowed = (s) => {
        const nw = R.netWorth(s);
        const need = Math.max(0, nw * 0.3);
        if (R.bankTier(s).noSavingsTest) return { ok: nw > 0, need: 0 };
        return { ok: nw > 0 && s.savings >= need, need };
    };
    R.bankLoanRate = (s, term) => Math.max(0.003, D.LOANS.bankTerms[term] + s.loans.filter(l => l.type === 'bank').length * D.LOANS.bankStepUp - (R.bankTier(s).loanDiscount || 0));

    R.socialMovesMax = (s) => {
        let max = 5;
        if (s.neuro.adhd) max--;
        if (s.neuro.autism) max--;
        return Math.max(3, max);
    };

    R.isQueer = (s) => {
        const cis = s.identity.gender === 'Male' || s.identity.gender === 'Female';
        return !cis || s.identity.sexuality !== 'Straight';
    };
    R.isFemme = (s) => ['Female', 'Trans MTF'].includes(s.identity.gender);
    R.isSapphic = (s) => R.isFemme(s) && s.partner && s.partner.pronouns === 'she/her';

    // Which pronouns a dating-app match can have, given who you are and who you like.
    R.matchPronouns = (s) => {
        const { gender, sexuality } = s.identity;
        const man = ['Male', 'Trans FTM'].includes(gender), woman = R.isFemme(s);
        if (sexuality === 'Bi' || (!man && !woman)) return D.PRONOUNS;
        const same = man ? 'he/him' : 'she/her', other = man ? 'she/her' : 'he/him';
        return sexuality === 'Gay' ? [same, same, 'they/them'] : [other, other, 'they/them'];
    };
})(window.BG = window.BG || {});
