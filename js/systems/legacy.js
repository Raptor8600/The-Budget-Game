/* Legacy: kids helping out (teens at your job or hustle, adults in the family business), established
   startups becoming family businesses, holding companies so you can start again, mergers &
   acquisitions (cheaper with your own bank), and the stress meter. */
(function (BG) {
    const D = BG.data, R = BG.rules, U = BG.util, G = BG.game;
    const V = BG.venture, K = BG.kids;
    const LG = BG.legacy = {};
    const fail = (title, text) => { G.note(title, text, 'bad'); return false; };

    // ---- Banking & finance: a startup type of its own (owning one makes deals cheaper) ------------
    D.INDUSTRIES.finance = { icon: '🏦', name: 'Bank & finance', seed: 50000, multiple: 3, growth: 0.06, risk: 0.4, tam: 20000000 };
    D.FOCUS.finance = {
        neobank: { icon: '💳', name: 'Neobank (app-only bank)', margin: 0.8, growth: 0.02, tam: 1, multiple: 1.5, cyclical: 0.6,
            how: 'A bank that lives in an app. Cheap to run, fast to grow, but you earn little per customer until you\'re huge, and you rent a partner bank\'s charter.' },
        bank: { icon: '🏛️', name: 'Community & commercial bank', margin: 1.3, growth: -0.02, tam: 1, multiple: 1.1, cyclical: 1.2, needsLicense: true, licenseName: 'bank charter', licenseHow: 'Use "📜 Get a bank charter" once you launch',
            how: 'Take deposits, make loans, keep the difference ("net interest margin"). Needs a bank charter. Slow and regulated, but very profitable, and owning a bank makes financing your own acquisitions much cheaper.' },
        wealth: { icon: '📊', name: 'Investment & wealth firm', margin: 1.4, growth: 0, tam: 0.7, multiple: 1.2, cyclical: 1.4,
            how: 'Manage rich people\'s money for about 1% a year. Clients come through connections (your clubs help), and revenue swings with the stock market.' }
    };
    V.IND_ACTIONS.finance = [
        { id: 'charter', icon: '📜', label: 'Get a bank charter', cost: 250000, once: 'licensed', focus: ['bank', 'neobank'], need: (v) => v.stage >= 1 ? '' : 'Launch first',
            run: (s, v) => { if (v.focus === 'neobank') { v.focus = 'bank'; return 'You\'re a real, chartered bank now. You keep the whole interest margin instead of renting a partner\'s. (Now a commercial bank)'; } return 'Regulators approved your charter. You can take deposits and lend. Margins jump.'; } },
        { id: 'deposits', icon: '🐷', label: 'High-yield savings promo', cost: 10000, cool: 2,
            run: (s, v) => { v.traction = U.clamp(v.traction + 6, 0, 100); v.revenue = Math.round(v.revenue * 1.06 + 500); return 'A 5% savings rate pulled in deposits. Expensive, but the money comes in. (+6 traction, +6% revenue)'; } },
        { id: 'lend', icon: '🏠', label: 'Grow the loan book', cost: 0, cool: 3, focus: ['bank', 'neobank'], need: (v) => v.stage >= 1 ? '' : 'Launch first',
            run: (s, v) => { const risky = s.economy < 40; v.revenue = Math.round(v.revenue * (risky ? 0.95 : 1.12)); return risky ? 'You lent into a weak economy. Some loans already went bad. (-5% revenue)' : 'Mortgages and small-business loans are earning interest. (+12% revenue)'; } },
        { id: 'clients', icon: '🤝', label: 'Court wealthy clients', cost: 5000, cool: 2, focus: ['wealth'],
            run: (s, v) => { const c = BG.creative.connections(s); const add = Math.round(2000 + c * 300); v.revenue += add; return `You worked the room${c >= 10 ? ' at the club' : ''} and signed new clients: ${U.money(add)}/mo in fees.`; } }
    ];
    Object.assign(V.FOCUS_EVENTS, {
        bank: [[0.02, (s, v) => { if (s.economy > 35) return null; v.revenue = Math.round(v.revenue * 0.85); return ['🏦 Loans going bad', 'The recession hit your borrowers. Defaults are up. (-15% revenue)', 'bad']; }]],
        neobank: [[0.02, (s, v) => { v.cash -= 50000; return ['⚖️ Regulators fined you', 'Your fraud checks weren\'t strict enough. (-$50,000)', 'bad']; }]],
        wealth: [[0.03, (s, v) => { const up = s.economy > 55; v.revenue = Math.round(v.revenue * (up ? 1.1 : 0.9)); return up ? ['📈 Bull market', 'Clients\' portfolios grew and so did your fees. (+10% revenue)', 'good'] : ['📉 Market dip', 'Portfolios shrank, and so did your 1%. (-10% revenue)', 'bad']; }]]
    });
    LG.ownsBank = (s) => [s.venture, ...(s.holdings || [])].some(v => v && v.industry === 'finance' && v.stage >= 5 && (v.focus !== 'bank' || v.licensed));

    // ---- Kids helping out ------------------------------------------------------------------------
    // Roles: teens (14-17) can assist at your job, help at your startup, or help with your small businesses.
    // Adults can join your startup or a family company full-time, at a family discount.
    const INTEREST_FIT = LG.INTEREST_FIT = { app: ['smarts', 'business'], brand: ['creative', 'business'], food: ['social', 'creative'], biotech: ['smarts'], clean: ['smarts', 'drive'], media: ['creative', 'social'], finance: ['business', 'smarts'] };
    LG.ROLES = {
        job: { icon: '🗂️', label: 'Assist you at work', teen: true, desc: 'Paperwork, filing, answering phones. Great experience, and your boss notices the extra help (+raise odds).' },
        venture: { icon: '🚀', label: 'Help at your startup', teen: true, adult: true, desc: 'Teens help part-time (+traction). Adults join the team at half the usual pay.' },
        biz: { icon: '🏪', label: 'Help run your businesses', teen: true, adult: true, desc: 'They check in on your small businesses so they stay healthier, and you stress less.' }
    };
    LG.familyHelpers = (s, role) => s.children.filter(c => c.role === role || (c.adult && c.adult.role === role));
    LG.roleOf = (c) => (c.adult ? c.adult.role : c.role) || null;
    LG.likesRole = (c, role, s) => {
        const i = K.interest(c);
        if (i === 'business' || i === 'drive') return true;
        if (role === 'venture' && s.venture) return (INTEREST_FIT[s.venture.industry] || []).includes(i);
        return false;
    };
    LG.canRole = (s, c, role) => {
        if (!LG.ROLES[role]) return 'Unknown';
        if (c.age >= 18) { if (!LG.ROLES[role].adult) return 'Only for teens'; }
        else if (c.age < 14) return 'Ages 14+';
        else if (!c.withPlayer) return U.pf(c, '{They} live{s} with {their} other parent right now');
        if (role === 'job' && !(s.income > 0 && !s.venture)) return 'You need a regular job';
        if (role === 'venture' && !s.venture) return 'You need a startup';
        if (role === 'biz' && !s.businesses.length) return 'You need small businesses';
        return '';
    };
    LG.setRole = (s, kidId, role) => {
        const c = s.children.find(k => k.id === kidId);
        if (!c) return false;
        const cur = LG.roleOf(c);
        if (role === 'none' || role === cur) {
            if (!cur) return false;
            if (c.adult) { c.adult.role = null; if (cur === 'venture' && s.venture) { s.venture.team = Math.max(1, s.venture.team - 1); s.venture.familyStaff = Math.max(0, (s.venture.familyStaff || 1) - 1); } }
            else c.role = null;
            G.noteAs(c, 'Back to {their} own life', `${c.name} stopped ${LG.ROLES[cur].label.toLowerCase()}.`, 'info');
            return true;
        }
        const block = LG.canRole(s, c, role);
        if (block) return fail('Not possible', block);
        const likes = LG.likesRole(c, role, s);
        if (c.adult) {
            if (!likes && !U.chance(0.4)) return fail(`${c.name} said no`, `${c.name} is happy as a ${c.adult.career.toLowerCase()}. It's not ${U.pro(c).their} thing.`);
            if (cur === 'venture' && s.venture) { s.venture.team = Math.max(1, s.venture.team - 1); s.venture.familyStaff = Math.max(0, (s.venture.familyStaff || 1) - 1); }
            c.adult.role = role;
            if (role === 'venture') { s.venture.team++; s.venture.familyStaff = (s.venture.familyStaff || 0) + 1; }
        } else c.role = role;
        G.noteAs(c, `${LG.ROLES[role].icon} ${c.name} is in`, `${c.name} will ${LG.ROLES[role].label.toLowerCase()}.${likes ? ' {They}\'re genuinely excited.' : ' {They} agreed, but it isn\'t really {their} thing. Watch how {they} feel.'}`, likes ? 'good' : 'info');
        if (c.adult && role === 'venture') G.unlock(s, 'family-firm');
        return true;
    };
    // Each family member on the startup payroll saves half a normal salary.
    V.familyDiscount = (v) => (v.familyStaff || 0) * 2500 * (1 + v.stage * 0.5);
    LG.jobHelp = (s) => LG.familyHelpers(s, 'job').length ? 0.06 : 0;

    function tickRoles(s) {
        for (const c of s.children) {
            const role = LG.roleOf(c);
            if (!role) {
                // Teens who love business sometimes ask to help.
                if (c.age >= 14 && c.age < 18 && c.withPlayer && ['business', 'drive'].includes(K.interest(c)) && U.chance(0.03)) {
                    const opts = Object.keys(LG.ROLES).filter(r => LG.ROLES[r].teen && !LG.canRole(s, c, r));
                    if (opts.length) G.prompt(s, 'kid-help', { kidId: c.id, roles: opts }, `kid-help-${c.id}`);
                }
                continue;
            }
            if (LG.canRole(s, c, role)) { // the job/startup/business is gone
                if (c.adult) c.adult.role = null; else c.role = null;
                continue;
            }
            const likes = LG.likesRole(c, role, s), add = (k, n) => { if (c.skills) c.skills[k] = U.clamp(c.skills[k] + n, 0, 100); };
            add('business', 0.8); add('drive', 0.4);
            if (!c.adult) c.happiness = U.clamp(c.happiness + (likes ? 1 : -2), 0, 100);
            if (role === 'venture' && s.venture) s.venture.traction = U.clamp(s.venture.traction + (c.adult ? 1 : 0.5), 0, 100);
            if (role === 'biz') s.businesses.forEach(b => { b.health = Math.min(100, b.health + (c.adult ? 4 : 2)); });
            // They may leave for their own path.
            if (!likes && U.chance(c.adult ? 0.03 : 0.05)) {
                if (c.adult) { c.adult.role = null; if (role === 'venture' && s.venture) { s.venture.team = Math.max(1, s.venture.team - 1); s.venture.familyStaff = Math.max(0, (s.venture.familyStaff || 1) - 1); } }
                else c.role = null;
                G.noteAs(c, `👋 ${c.name} moved on`, `${c.name} told you, kindly, that ${LG.ROLES[role].label.toLowerCase()} isn't {their} path. {They} want to ${c.adult ? `focus on being a ${c.adult.career.toLowerCase()}` : 'spend {their} time on {their} own interests'}.`, 'info');
            }
        }
    }

    // ---- Family business & holdings ---------------------------------------------------------------
    LG.familyBusiness = (s) => [s.venture, ...(s.holdings || [])].some(v => v && v.familyBiz);
    LG.makeFamily = (s, which) => {
        const v = LG.company(s, which);
        if (!v || v.stage < 5) return fail('Not yet', 'Only an established company (the last startup stage) can become a family business.');
        v.familyBiz = !v.familyBiz;
        if (v.familyBiz) { G.adjust(s, 'prestige', 3); G.unlock(s, 'family-business'); }
        G.note(v.familyBiz ? '🏡 A family business' : 'No longer a family business', v.familyBiz ? `${v.name} is now officially a family business. The plan: keep it in the family for generations. Your kids grow up hearing about it (+business skills), and family members work there for half pay.` : `${v.name} will be run like any other company.`, 'good');
        return true;
    };
    LG.company = (s, which) => which === 'venture' || !which ? s.venture : (s.holdings || []).find(h => h.uid === which);

    // Move an established startup into your holdings so you can start something new.
    LG.graduate = (s, ceo) => {
        const v = s.venture;
        if (!v || v.stage < 5) return fail('Not yet', 'Only an established company can run without you.');
        let heir = null;
        if (ceo && ceo !== 'hire') {
            heir = s.children.find(c => c.id === ceo && c.adult);
            if (!heir) return false;
        }
        const h = { ...v, uid: U.uid(), held: true, ceo: heir ? heir.id : 'hire', termSheet: null, offer: null, seeking: 0 };
        s.holdings = s.holdings || [];
        s.holdings.push(h);
        s.venture = null;
        s.job = { title: 'Chair of the board', mode: 'remote', happinessMod: 0 };
        for (const c of s.children) if (c.adult && c.adult.role === 'venture') c.adult.role = 'holding:' + h.uid;
        if (heir) { heir.adult.role = 'heir:' + h.uid; G.unlock(s, 'heir'); }
        if (s.holdings.length >= 3) G.unlock(s, 'empire');
        G.note('🏛️ You stepped back', `${h.name} now runs ${heir ? `under ${heir.name}, your heir` : 'under a hired CEO'}. You keep your ${U.pct(h.ownership, 1)} stake and get dividends every month. You're free to start something new.`, 'good');
        return true;
    };
    LG.ceoPay = (h) => h.ceo === 'hire' ? Math.max(15000, Math.round(h.revenue * 0.02)) : Math.round(Math.max(8000, h.revenue * 0.01));
    LG.profit = (h) => Math.round(V.gross(h) * 0.4 - LG.ceoPay(h) - (h.loans || []).reduce((a, l) => a + l.payment, 0));
    LG.dividend = (h) => Math.max(0, Math.round(LG.profit(h) * 0.5 * h.ownership));
    LG.dividends = (s) => (s.holdings || []).reduce((a, h) => a + LG.dividend(h), 0);
    LG.holdingsValue = (s) => (s.holdings || []).reduce((a, h) => a + Math.max(0, Math.round(h.valuation * h.ownership)), 0);
    LG.sellHolding = (s, uid) => {
        const h = LG.company(s, uid);
        if (!h) return false;
        const price = Math.round(h.valuation * U.rand(0.9, 1.1));
        const proceeds = Math.round(Math.max(0, price - V.loanBalance(h)) * h.ownership);
        s.cash += proceeds;
        s.taxYear.exitGains += Math.max(0, proceeds - h.invested);
        s.holdings = s.holdings.filter(x => x !== h);
        for (const c of s.children) if (c.adult && c.adult.role && c.adult.role.endsWith(uid)) c.adult.role = null;
        G.adjust(s, 'happiness', 10);
        if (h.familyBiz) { G.adjust(s, 'familyHappiness', -10); G.note('Selling the family business', 'Some of the family hoped it would stay in the family forever. (-10 family)', 'info'); }
        G.note('🤝 Sold', `You sold ${h.name} for ${U.money(price)}. Your stake paid ${U.money(proceeds)}.`, 'good');
        return true;
    };
    function tickHoldings(s) {
        for (const h of s.holdings || []) {
            h.months++;
            const f = V.focusOf(h);
            let g = 0.002 + (s.economy - 50) / 3000 * (f && f.cyclical ? f.cyclical : 1) + U.gauss() * 0.02 + (h.ceo !== 'hire' ? 0.001 : 0);
            if (g > 0) g *= Math.max(0, 1 - h.revenue / V.tam(h));
            h.revenue = Math.max(0, Math.round(Math.min(V.tam(h), h.revenue * (1 + g))));
            const profit = LG.profit(h);
            h.cash += profit - (profit > 0 ? Math.round(profit * 0.5) : 0); // half paid out to owners
            for (const l of h.loans || []) { const pay = Math.min(l.balance, l.payment); l.balance -= pay; }
            h.loans = (h.loans || []).filter(l => l.balance > 0);
            V.revalue(h);
            if (h.familyBiz && h.months % 12 === 0) { s.legacy = (s.legacy || 0) + 1; G.adjust(s, 'prestige', 1); }
            if (h.cash < -LG.ceoPay(h) * 6) { G.note(`⚠️ ${h.name} is struggling`, `${h.name} keeps losing money. Consider selling it before it's worth nothing.`, 'bad'); h.cash = -LG.ceoPay(h) * 3; h.revenue = Math.round(h.revenue * 0.9); }
        }
        if (s.venture && s.venture.familyBiz && s.venture.months % 12 === 0) { s.legacy = (s.legacy || 0) + 1; G.adjust(s, 'prestige', 1); }
    }

    // ---- Mergers & acquisitions (established companies only) ------------------------------------
    LG.DEALS = {
        small: { label: 'Buy a small competitor', share: 0.15, icon: '🐟' },
        medium: { label: 'Buy a mid-size rival', share: 0.4, icon: '🐬' },
        large: { label: 'Buy a major player', share: 0.9, icon: '🐋' }
    };
    LG.dealPrice = (s, v, size) => {
        const d = LG.DEALS[size], rev = Math.round(v.revenue * d.share);
        const premium = LG.ownsBank(s) ? 1.15 : 1.3; // your own bankers find better deals
        return { rev, price: Math.round(rev * 12 * D.INDUSTRIES[v.industry].multiple * V.focusMultiple(v) * premium / 1000) * 1000 };
    };
    LG.acquire = (s, which, size) => {
        const v = LG.company(s, which);
        if (!v || v.stage < 5) return fail('Not yet', 'Mergers and acquisitions open up once a company is established (the last startup stage).');
        if (v.lastDeal !== undefined && v.months - v.lastDeal < 6) return fail('Still integrating', `${v.name} is still digesting its last deal. Try again in ${6 - (v.months - v.lastDeal)} months.`);
        const { rev, price } = LG.dealPrice(s, v, size), bank = LG.ownsBank(s);
        const fromCash = Math.max(0, Math.min(v.cash, price)), borrow = price - fromCash;
        const limit = V.gross(v) * 12 * (bank ? 5 : 3);
        if (borrow > limit) return fail('Lenders said no', `${v.name} would need to borrow ${U.money(borrow)}; lenders will go up to ${U.money(limit)}.${bank ? '' : ' Owning your own bank would stretch that further.'}`);
        v.cash -= fromCash;
        if (borrow > 0) {
            const r = bank ? 0.004 : 0.008, n = 84, payment = Math.round(borrow * r / (1 - Math.pow(1 + r, -n)));
            (v.loans = v.loans || []).push({ balance: borrow, payment, rate: r });
        }
        v.lastDeal = v.months;
        const smooth = U.chance(bank ? 0.8 : 0.7);
        const gained = Math.round(rev * (smooth ? 1.1 : 0.75));
        v.revenue += gained;
        v.tamBoost = (v.tamBoost || 0) + rev / V.tam(v) * (1 + (v.tamBoost || 0));
        v.team += Math.max(2, Math.round(10 * LG.DEALS[size].share));
        V.revalue(v);
        s.dealsDone = (s.dealsDone || 0) + 1;
        G.unlock(s, 'dealmaker');
        G.adjust(s, 'prestige', size === 'large' ? 6 : size === 'medium' ? 3 : 1);
        LG.addStress(s, size === 'large' ? 15 : 8);
        G.note(`${LG.DEALS[size].icon} ${v.name} acquired a rival`, `Price: ${U.money(price)}${borrow ? ` (${U.money(borrow)} borrowed${bank ? ' cheaply through your own bank' : ''})` : ''}. ${smooth ? `The integration went smoothly: +${U.money(gained)}/mo revenue.` : `Integration was messy: culture clashes and lost customers. Only +${U.money(gained)}/mo.`}`, smooth ? 'good' : 'info');
        return true;
    };
    LG.merge = (s, which) => {
        const v = LG.company(s, which);
        if (!v || v.stage < 5) return fail('Not yet', 'Only established companies can merge.');
        if (v.merged) return fail('Already merged', `${v.name} already did a merger of equals.`);
        const synergy = U.chance(0.65);
        v.revenue = Math.round(v.revenue * (synergy ? 2.1 : 1.7));
        v.tamBoost = (v.tamBoost || 0) + 1;
        v.ownership *= 0.5;
        v.merged = true; v.lastDeal = v.months;
        v.team *= 2;
        V.revalue(v);
        G.adjust(s, 'prestige', 5);
        LG.addStress(s, 15);
        G.unlock(s, 'dealmaker');
        G.note('🤝 Merger of equals', `${v.name} merged with its biggest rival. You now own ${U.pct(v.ownership, 1)} of a company twice the size.${synergy ? ' The combined company is more than the sum of its parts.' : ' Two cultures, one office: it\'s been rocky.'}`, synergy ? 'good' : 'info');
        return true;
    };
    // Acquisitions buy market share: the company's market grows with each deal.
    const tam = V.tam;
    V.tam = (v) => tam(v) * (1 + (v.tamBoost || 0));

    // ---- Stress ------------------------------------------------------------------------------------
    // Everything you take on adds load, even what's automated or fun. Relief comes from rest and help.
    LG.stressSources = (s) => {
        const out = [], add = (label, n) => { if (n) out.push([label, Math.round(n * 10) / 10]); };
        add('🧘 Baseline life', 5);
        if (s.unemployedMonths > 0) add('🔎 Job hunting', 15);
        else if (s.income > 0 && !s.venture && !(s.creative && s.creative.fulltime)) add('💼 Your job', s.job && s.job.mode === 'remote' ? 9 : 12);
        const v = s.venture;
        if (v) add(`🚀 Running ${v.name}`, (v.stage >= 5 ? 12 : 15 + v.stage * 3) - Math.min(6, (v.familyStaff || 0) * 2));
        for (const h of s.holdings || []) add(`🏛️ ${h.name} (board seat)`, h.ceo === 'hire' ? 5 : 2);
        if (s.businesses.length) {
            const ceoRun = s.businesses.filter(b => s.ceos && s.ceos[R.bizTier(b.id).id]).length;
            add(`🏪 ${s.businesses.length} small business${s.businesses.length > 1 ? 'es' : ''}`, (s.businesses.length - ceoRun) * 1.5 + ceoRun * 0.6);
        }
        if (s.memberships.length) add(`🥂 ${s.memberships.length} club membership${s.memberships.length > 1 ? 's' : ''} (galas, dinners, obligations)`, s.memberships.length * 3);
        if (s.groups.length) add(`🎲 ${s.groups.length} group${s.groups.length > 1 ? 's' : ''} on your calendar`, s.groups.length * 1.5);
        const kidsHome = R.childrenHome(s).filter(c => c.age < 18).length;
        if (kidsHome) add(`🧒 ${kidsHome} kid${kidsHome > 1 ? 's' : ''} at home`, kidsHome * 4 * (s.staff && s.staff.nanny ? 0.5 : 1));
        if (s.creative) add('🎬 Creative career', s.creative.fulltime ? 10 : 6);
        if (s.fame > 50) add('📸 Being famous', (s.fame - 50) / 5);
        if (s.hateGroup || s.cult) add('🚩 A toxic group', 12);
        if (s.cash < 0 || R.debt(s) > s.cash + s.savings) add('💳 Money worries', 12);
        if (s.partner && s.partner.status !== 'seeing' && s.partner.score < 40) add('💔 Relationship strain', 8);
        // Relief
        const gym = { basic: 5, studio: 8, luxury: 12 }[s.gym];
        if (gym) add('🏋️ Working out', -gym);
        if (s.staff && s.staff.butler) add('🤵 Your butler', -(3 + s.staff.butler.level * 2));
        if (s.partnerHelps && s.partner) add(`🏡 ${s.partner.name} helps run the house`, -5);
        if (s.pets.length) add('🐾 Pets', -Math.min(6, s.pets.length * 2));
        if (LG.familyHelpers(s, 'biz').length) add('🏪 Family helping with the businesses', -3);
        if (s.groups.includes('run') || s.groups.includes('choir') || s.groups.includes('knitting')) add('🧶 A calming hobby', -3);
        return out;
    };
    LG.stressTarget = (s) => U.clamp(Math.round(LG.stressSources(s).reduce((a, x) => a + x[1], 0)), 0, 100);
    LG.addStress = (s, n) => { s.stress = U.clamp(Math.round((s.stress || 0) + n), 0, 100); };
    LG.relieve = (s, n) => LG.addStress(s, -n);
    LG.stressLabel = (n) => n < 20 ? 'Calm' : n < 40 ? 'Manageable' : n < 60 ? 'Stretched thin' : n < 80 ? 'Overwhelmed' : 'Near burnout';

    function tickStress(s) {
        if (s.stress === undefined) s.stress = 20;
        const target = LG.stressTarget(s);
        s.stress = U.clamp(Math.round(s.stress + (target - s.stress) * 0.35), 0, 100);
        if (s.stress < 20) G.adjust(s, 'happiness', 1);
        if (s.stress > 50) G.adjust(s, 'happiness', -Math.round((s.stress - 50) / 6));
        if (s.stress > 70 && s.partner && s.partner.status !== 'seeing') G.adjustPartner(s, -1);
        if (s.stress >= 85 && U.chance(0.3)) {
            s.burnout = 1;
            s.stress -= 25;
            G.adjust(s, 'happiness', -12);
            G.unlock(s, 'burnout');
            G.note('🔥 Burnout', 'You hit a wall. You slept for most of a weekend and can\'t focus. Next month you can only do one big thing for your startup. (-12 happiness) Cut back, get help (staff, CEOs), or build in rest.', 'bad');
        }
        if (s.stress <= 15 && R.netWorth(s) >= 1000000) G.unlock(s, 'zen');
    }
    // Called after the new month's counters reset.
    LG.newMonth = (s) => { if (s.burnout) { s.monthly.founder = V.moves(s) - 1; s.burnout = 0; } };

    LG.tick = (s) => {
        tickRoles(s);
        tickHoldings(s);
        tickStress(s);
    };

    BG.state.fixups.push((s) => {
        if (s.stress === undefined) s.stress = 20;
        if (!s.holdings) s.holdings = [];
        if (s.legacy === undefined) s.legacy = 0;
    });
})(window.BG = window.BG || {});
