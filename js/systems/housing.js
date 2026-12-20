/* Housing: you actually live somewhere.
   - A ladder of places: the street, your car, a friend's couch, your parents' house, rentals, homes you own
     (and the crown castle, for royals). Each has its own monthly cost, comfort and things to do there.
   - A market: listings to rent or buy, prices that drift with the economy, mortgages, closing costs,
     selling (takes 1-3 months, 6% fees) or renting out a place you've moved out of.
   - Fall behind on rent and you get evicted; fall behind on a mortgage and the bank forecloses. Where you
     land depends on who you have: your parents, a friend, a car, or nothing.
   - The Home menu: a few things to do at home each month, different for each kind of place. */
(function (BG) {
    const D = BG.data, R = BG.rules, U = BG.util, G = BG.game, V = BG.views;
    const H = BG.housing = {};
    const $ = U.money;
    const fail = (t, x) => { G.note(t, x, 'bad'); return false; };
    const adult = (s) => !s.stage || s.stage === 'adult';
    const age = (s) => U.age(s.month, s);
    const hap = (s, n) => G.adjust(s, 'happiness', n);
    const stress = (s, n) => G.adjust(s, 'stress', n);
    const alivePar = (s) => (s.family && s.family.parents || []).filter(p => p.alive);
    H.ACTS_PER_MONTH = 3;
    H.actsMax = (s) => H.ACTS_PER_MONTH; // energy.js adds your energy bonus

    // ---- Places ----------------------------------------------------------------------------------------------
    // comfort 0-10 decides the monthly mood; beds = bedrooms (kids want their own room).
    H.KINDS = {
        street: { icon: '🚫', name: 'No fixed address', comfort: 0, beds: 0 },
        car: { icon: '🚐', name: 'Living in your car', comfort: 1, beds: 0 },
        couch: { icon: '🛋️', name: "A friend's couch", comfort: 2, beds: 0 },
        parents: { icon: '🏠', name: "Your parents' place", comfort: 5, beds: 1 },
        castle: { icon: '🏰', name: 'The royal castle', comfort: 10, beds: 40 },
        program: { icon: '🏘️', name: 'Supportive housing apartment', comfort: 4, beds: 1 }
    };
    // Property types: [icon, label, beds range, rent range, price range, comfort]
    H.TYPES = {
        room: { icon: '🚪', name: 'Room in a shared house', beds: [1, 1], rent: [450, 750], price: null, comfort: 3 },
        studio: { icon: '🛏️', name: 'Studio apartment', beds: [1, 1], rent: [750, 1250], price: [110e3, 220e3], comfort: 4 },
        apartment: { icon: '🏢', name: 'Apartment', beds: [1, 3], rent: [1100, 2400], price: [180e3, 420e3], comfort: 5 },
        townhouse: { icon: '🏘️', name: 'Townhouse', beds: [2, 3], rent: [1800, 3200], price: [280e3, 600e3], comfort: 6 },
        house: { icon: '🏡', name: 'House with a yard', beds: [2, 4], rent: [2000, 4200], price: [300e3, 850e3], comfort: 7, yard: true },
        cabin: { icon: '🛖', name: 'Cabin in the woods', beds: [1, 2], rent: [900, 1600], price: [120e3, 340e3], comfort: 6, yard: true },
        farmhouse: { icon: '🌾', name: 'Farmhouse with land', beds: [3, 5], rent: [1800, 3500], price: [350e3, 1.2e6], comfort: 7, yard: true, farm: true },
        loft: { icon: '🏙️', name: 'Luxury loft', beds: [1, 3], rent: [4000, 9000], price: [900e3, 3e6], comfort: 8 },
        bighouse: { icon: '🏠', name: 'Big house in a nice area', beds: [4, 6], rent: [5000, 11000], price: [1e6, 3.5e6], comfort: 8, yard: true },
        penthouse: { icon: '🌆', name: 'Penthouse', beds: [3, 5], rent: [15000, 45000], price: [5e6, 40e6], comfort: 9 },
        mansion: { icon: '🏛️', name: 'Mansion', beds: [6, 12], rent: [25000, 80000], price: [6e6, 45e6], comfort: 10, yard: true },
        estate: { icon: '🏰', name: 'Country estate', beds: [10, 25], rent: null, price: [30e6, 150e6], comfort: 10, yard: true, farm: true }
    };
    // Neighborhoods: price multiplier, commute change ($/mo), safety (break-ins), vibe.
    H.HOODS = {
        rough: { name: 'a rough part of town', mult: 0.65, commute: 0, safety: 0.35, vibe: 'Cheap, loud, and the corner store knows your name.' },
        downtown: { name: 'downtown', mult: 1.25, commute: -60, safety: 0.75, vibe: 'Walk everywhere. Sirens at 2 a.m.' },
        midtown: { name: 'a quiet neighborhood', mult: 1, commute: 0, safety: 0.85, vibe: 'Trees, a corner bakery, people who wave.' },
        suburbs: { name: 'the suburbs', mult: 0.95, commute: 80, safety: 0.92, vibe: 'Good schools, cul-de-sacs, long drives.' },
        waterfront: { name: 'the waterfront', mult: 1.6, commute: 20, safety: 0.9, vibe: 'You can hear the water from bed.' },
        historic: { name: 'the historic district', mult: 1.35, commute: 0, safety: 0.88, vibe: 'Old brick, crooked floors, so much charm.' },
        gated: { name: 'a gated community', mult: 1.8, commute: 60, safety: 0.98, vibe: 'A guard at the gate who knows your car.' },
        rural: { name: 'the countryside', mult: 0.6, commute: 140, safety: 0.95, vibe: 'Stars. Actual stars. And no takeout for 30 miles.' }
    };
    const TYPE_HOODS = { room: ['rough', 'midtown', 'downtown'], studio: ['rough', 'downtown', 'midtown'], apartment: ['rough', 'downtown', 'midtown', 'suburbs', 'waterfront'], townhouse: ['midtown', 'suburbs', 'historic'], house: ['midtown', 'suburbs', 'historic', 'rough'], cabin: ['rural'], farmhouse: ['rural'], loft: ['downtown', 'historic', 'waterfront'], bighouse: ['suburbs', 'historic', 'waterfront', 'gated'], penthouse: ['downtown', 'waterfront'], mansion: ['gated', 'waterfront', 'historic'], estate: ['rural', 'gated'] };
    const STREETS = ['Maple', 'Juniper', 'Harbor', 'Linden', 'Orchard', 'Crescent', 'Willow', 'Ridge', 'Foundry', 'Bellweather', 'Lantern', 'Copper', 'Heron', 'Ashgrove', 'Kestrel', 'Millbrook'];
    const SUFFIX = ['St', 'Ave', 'Ln', 'Ct', 'Way', 'Rd', 'Pl'];

    // ---- State -----------------------------------------------------------------------------------------------
    H.state = (s) => {
        if (!s.housing) s.housing = { cur: null, owned: [], index: 1, listings: [], listMonth: -99, late: 0, history: [], program: 0 };
        const h = s.housing;
        h.owned = h.owned || []; h.history = h.history || [];
        return h;
    };
    H.cur = (s) => H.state(s).cur;
    H.ownedCur = (s) => { const h = H.state(s); return h.cur && h.cur.kind === 'owned' ? h.owned.find(p => p.id === h.cur.id) : null; };
    H.hasCar = (s) => !!((s.upgrades && s.upgrades.car) || (s.stuff || []).some(x => x.kind === 'car'));
    H.mortgageRate = (s) => U.clamp(0.062 + ((s.economy ?? 60) - 60) * 0.0003 + (s.housing && s.housing.owned.filter(p => p.loan > 0).length ? 0.004 : 0), 0.035, 0.09);
    H.payment = (loan, rate, years = 30) => loan <= 0 ? 0 : Math.round(loan * (rate / 12) / (1 - Math.pow(1 + rate / 12, -years * 12)));
    H.householdIncome = (s) => Math.max(0, s.income || 0) + (s.venture ? R.founderPay(s) : 0) + (s.partner && s.partner.status === 'married' && s.partner.job ? s.partner.job.salary : 0);

    const label = (x) => {
        if (!x) return 'Nowhere yet';
        if (x.kind === 'rent' || x.kind === 'owned') return `${H.TYPES[x.type].icon} ${x.beds}-bed ${H.TYPES[x.type].name.toLowerCase()}, ${H.HOODS[x.hood].name}`;
        return `${H.KINDS[x.kind].icon} ${H.KINDS[x.kind].name}`;
    };
    H.label = label;
    H.where = (s) => { const c = H.cur(s); if (!c) return null; return c.kind === 'owned' ? { ...H.ownedCur(s), kind: 'owned' } : c; };

    // ---- Listings ----------------------------------------------------------------------------------------------
    const makePlace = (s, type, forSale) => {
        const T = H.TYPES[type], hood = U.pick(TYPE_HOODS[type]), Hd = H.HOODS[hood], idx = H.state(s).index;
        const beds = U.randInt(T.beds[0], T.beds[1]);
        const bedMult = 1 + (beds - T.beds[0]) * 0.12;
        const condition = U.randInt(35, 100);
        const condMult = 0.85 + condition / 100 * 0.25;
        const p = { id: U.uid(), type, hood, beds, condition, addr: `${U.randInt(2, 990)} ${U.pick(STREETS)} ${U.pick(SUFFIX)}`, forSale };
        if (forSale) p.price = Math.round(U.rand(T.price[0], T.price[1]) * Hd.mult * bedMult * condMult * idx / 1000) * 1000;
        else p.rent = Math.round(U.rand(T.rent[0], T.rent[1]) * Hd.mult * bedMult * condMult * (1 + (s.inflation || 0) / 2000) / 10) * 10;
        p.pets = U.chance(0.55); // rentals: pets allowed?
        return p;
    };
    // What's on the market this season: always some cheap places, plus places that fit your money.
    H.listings = (s, refresh) => {
        const h = H.state(s);
        if (!refresh && h.listings.length && s.month - h.listMonth < 3) return h.listings;
        const nw = R.netWorth(s), inc = H.householdIncome(s);
        const rentTypes = Object.keys(H.TYPES).filter(t => H.TYPES[t].rent);
        const buyTypes = Object.keys(H.TYPES).filter(t => H.TYPES[t].price);
        const fitsRent = (t) => H.TYPES[t].rent[0] <= Math.max(1500, inc * 0.6);
        const fitsBuy = (t) => H.TYPES[t].price[0] <= Math.max(400e3, nw * 1.5, inc * 60);
        const list = [];
        ['room', 'studio', 'apartment'].forEach(t => list.push(makePlace(s, t, false)));
        for (let i = 0; i < 4; i++) list.push(makePlace(s, U.pick(rentTypes.filter(fitsRent).concat(['apartment', 'house'])), false));
        ['studio', 'apartment', 'house'].forEach(t => list.push(makePlace(s, t, true)));
        for (let i = 0; i < 4; i++) list.push(makePlace(s, U.pick(buyTypes.filter(fitsBuy).concat(['townhouse', 'cabin'])), true));
        h.listings = list; h.listMonth = s.month;
        return list;
    };

    // ---- Costs ----------------------------------------------------------------------------------------------
    H.ownCosts = (p) => ({ mortgage: p.loan > 0 ? p.payment : 0, tax: Math.round(p.value * 0.011 / 12), upkeep: Math.round(p.value * (p.condition < 50 ? 0.014 : 0.009) / 12) });
    H.utilities = (x) => x ? Math.round(90 + x.beds * 45) : 0;
    H.monthlyLines = (s) => {
        const c = H.where(s), out = [];
        if (!c) return out;
        const add = (key, lab, amt, extra) => { if (amt) out.push({ key, label: lab, amount: Math.round(amt), ...(extra || {}) }); };
        const inCare = s.care && ['withKid', 'nursing', 'assisted'].includes(s.care.mode);
        if (c.kind === 'rent' && !inCare) { add('h-rent', `🔑 Rent: ${H.TYPES[c.type].name.toLowerCase()}`, -c.rent); add('h-util', '💡 Utilities', -H.utilities(c)); }
        else if (c.kind === 'parents') add('h-parents', '🏠 Chipping in at your parents\'', -(c.chip || 0));
        else if (c.kind === 'couch') add('h-couch', '🛋️ Groceries for your friend (couch rent)', -150);
        else if (c.kind === 'car') add('h-car', '🚐 Gas, gym pass for showers, laundromat', -(c.vanLevel >= 2 ? 120 : 180));
        else if (c.kind === 'program') add('h-prog', '🏘️ Supportive housing (30% of income, capped)', -Math.min(450, Math.round(Math.max(0, s.income) * 0.3)));
        else if (c.kind === 'street') add('h-street', '🎒 Laundromat, lockers, phone minutes', -40);
        // Every home you own costs money, lived-in or not.
        for (const p of H.state(s).owned) {
            const k = H.ownCosts(p), nm = `${H.TYPES[p.type].icon} ${p.addr}`;
            add('h-mort-' + p.id, `${nm}: mortgage`, -k.mortgage);
            add('h-tax-' + p.id, `${nm}: property tax & upkeep`, -(k.tax + k.upkeep));
            if (c.kind === 'owned' && c.id === p.id && !inCare) add('h-util', '💡 Utilities', -H.utilities(p));
            if (p.tenant) add('h-tenant-' + p.id, `${nm}: rent from tenants`, Math.round(p.tenant.rent * 0.9), { taxable: true });
        }
        return out;
    };
    const budget = R.budget;
    R.budget = (s) => {
        const b = budget(s);
        if (!adult(s)) return b;
        H.ensure(s);
        const old = b.lines.filter(l => l.key === 'rent');
        for (const l of old) { b.toCash -= l.amount; b.net -= l.amount; }
        b.lines = b.lines.filter(l => l.key !== 'rent');
        for (const l of H.monthlyLines(s)) { b.lines.push(l); b.toCash += l.amount; b.net += l.amount; }
        return b;
    };
    // Equity counts toward net worth.
    H.equity = (s) => (s.housing ? s.housing.owned : []).reduce((a, p) => a + p.value - (p.loan || 0), 0);
    const nw = R.netWorth;
    R.netWorth = (s) => nw(s) + H.equity(s);
    // Where you live changes your commute.
    const commute = R.commute;
    R.commute = (s) => {
        const base = commute(s), c = H.where(s);
        if (!base || !c) return base;
        if (c.kind === 'car') return Math.round(base * 0.5);
        if (c.hood) return Math.max(0, base + H.HOODS[c.hood].commute);
        return base;
    };

    // ---- Where you start ------------------------------------------------------------------------------------
    H.ensure = (s) => {
        const h = H.state(s);
        if (h.cur) return h.cur;
        if (BG.highlife && BG.highlife.castle && BG.highlife.castle(s) && !(s.royalty && (s.royalty.stripped || s.royalty.exiled))) return (h.cur = { kind: 'castle', since: s.month });
        if (alivePar(s).length && age(s) < 24 && !(s.family && s.family.fallingOut)) return (h.cur = { kind: 'parents', since: s.month, chip: 0 });
        const p = makePlace(s, U.pick(['studio', 'apartment']), false);
        p.rent = Math.min(p.rent, 1100);
        return (h.cur = { kind: 'rent', ...p, since: s.month, lastRaise: s.month });
    };
    // Turning 18 (or finishing college): most kids stay home; rich kids may get a condo from their parents.
    const DY = BG.dynasty, adultHook = DY.adultHook;
    DY.adultHook = (s, ...rest) => {
        const r = adultHook(s, ...rest);
        if (adult(s) && !s.dead && !H.state(s).started) {
            H.state(s).started = true;
            H.ensure(s);
            const f = s.family, rich = f && ['upper', 'wealthy', 'dynasty'].includes(f.bracket) && (f.bracket !== 'upper' || U.chance(0.4));
            const PM = BG.parentmood, st = PM && PM.standing ? PM.standing(s) : null;
            if (rich && age(s) <= 23 && alivePar(s).length && st !== 'bad' && U.chance(st === 'fav' ? 0.8 : 0.45) && H.cur(s).kind !== 'castle') {
                const p = makePlace(s, U.pick(['apartment', 'loft', 'townhouse']), true);
                if (BG.family && BG.family.spend) BG.family.spend(f, p.price);
                H.state(s).owned.push({ ...p, value: p.price, paid: p.price, loan: 0, rate: 0, payment: 0, bought: s.month, gift: true });
                H.state(s).cur = { kind: 'owned', id: H.state(s).owned[H.state(s).owned.length - 1].id, since: s.month };
                G.unlock(s, 'homeowner');
                G.note('🗝️ A graduation present', `${alivePar(s)[0].role} handed you a set of keys: a ${p.beds}-bed ${H.TYPES[p.type].name.toLowerCase()} in ${H.HOODS[p.hood].name}, paid off. "Every kid needs a place of their own." (${$(p.price)} of equity on day one)`, 'good');
            } else if (H.cur(s).kind === 'parents') G.note('🏠 Still at home', 'You\'re an adult, and you still live with your parents. Free rent, some rules. Move out whenever you\'re ready (Home tab).', 'info');
        }
        return r;
    };

    // ---- Moving -----------------------------------------------------------------------------------------------
    const moveOut = (s) => {
        const h = H.state(s), c = h.cur;
        if (c) h.history = [...h.history, { label: label(H.where(s)), from: c.since, to: s.month }].slice(-20);
        if (c && c.kind === 'parents') G.adjust(s, 'familyHappiness', 2);
    };
    H.canRent = (s, p) => {
        const inc = H.householdIncome(s), liquid = s.cash + (s.savings || 0);
        if (inc >= p.rent * 2.5) return { ok: true, how: 'income' };
        if (liquid >= p.rent * 12) return { ok: true, how: 'savings' };
        const f = s.family, par = alivePar(s);
        if (par.length && f && !f.fallingOut && KLworth(f) >= p.rent * 60) return { ok: true, how: 'cosigner', who: par[0] };
        return { ok: false, why: `Landlords want income of 2.5× the rent (${$(p.rent * 2.5)}/mo) or a year of rent saved (${$(p.rent * 12)}).` };
    };
    const KLworth = (f) => BG.kidlife && BG.kidlife.familyWorth ? BG.kidlife.familyWorth(f) : (f.savings || 0);
    H.rent = (s, id) => {
        const p = H.listings(s).find(x => x.id === id && !x.forSale);
        if (!p) return false;
        const ok = H.canRent(s, p);
        if (!ok.ok) return fail('🔑 Application denied', ok.why);
        const deposit = p.rent;
        if (s.cash < deposit) return fail('Not enough cash', `You need ${$(deposit)} for the security deposit.`);
        s.cash -= deposit;
        moveOut(s);
        H.state(s).cur = { kind: 'rent', ...p, since: s.month, lastRaise: s.month, deposit };
        H.state(s).listings = H.state(s).listings.filter(x => x !== p);
        hap(s, 4);
        const was = (s.housing.history.slice(-1)[0] || {}).label || '';
        if (/No fixed address|car|couch|Supportive/.test(was)) { G.unlock(s, 'back-on-feet'); hap(s, 10); }
        G.note('🔑 New place', `You signed a lease: ${p.beds}-bed ${H.TYPES[p.type].name.toLowerCase()} at ${p.addr}, ${H.HOODS[p.hood].name}. ${$(p.rent)}/mo.${ok.how === 'cosigner' ? ` ${ok.who.role} co-signed.` : ''} ${H.HOODS[p.hood].vibe}`, 'good');
        return true;
    };
    H.buyQuote = (s, p, down) => {
        const cash = down === 'cash', pct = cash ? 1 : Number(down) || 0.2;
        const closing = Math.round(p.price * 0.03), dp = Math.round(p.price * pct), loan = p.price - dp, rate = H.mortgageRate(s) + (pct < 0.2 && !cash ? 0.005 : 0);
        const payment = H.payment(loan, rate), k = H.ownCosts({ value: p.price, condition: p.condition, loan, payment });
        const monthly = payment + k.tax + k.upkeep + H.utilities(p);
        return { closing, dp, loan, rate, payment, monthly, due: dp + closing };
    };
    H.buy = (s, id, down) => {
        const p = H.listings(s).find(x => x.id === id && x.forSale);
        if (!p) return false;
        const q = H.buyQuote(s, p, down);
        if (s.cash < q.due) return fail('Not enough cash', `You need ${$(q.due)} in cash: ${$(q.dp)} down plus ${$(q.closing)} in closing costs.`);
        if (q.loan > 0) {
            const inc = H.householdIncome(s), other = H.state(s).owned.reduce((a, x) => a + (x.loan > 0 ? x.payment : 0), 0);
            if (q.payment + other > inc * 0.4) return fail('🏦 Mortgage denied', `The bank caps housing debt at 40% of your income. This payment would be ${$(q.payment)}/mo on ${$(inc)}/mo of income. Put more down, or earn more first.`);
        }
        s.cash -= q.due;
        moveOut(s);
        const h = H.state(s);
        const own = { ...p, forSale: false, value: p.price, paid: p.price, loan: q.loan, rate: q.rate, payment: q.payment, bought: s.month };
        h.owned.push(own);
        h.cur = { kind: 'owned', id: own.id, since: s.month };
        h.listings = h.listings.filter(x => x !== p);
        hap(s, 10);
        const T = H.TYPES[p.type];
        if (T.comfort >= 9) G.adjust(s, 'prestige', 4); else if (T.comfort >= 8) G.adjust(s, 'prestige', 2);
        G.unlock(s, 'homeowner');
        G.note('🏡 You bought a home!', `${p.addr}: a ${p.beds}-bed ${T.name.toLowerCase()} in ${H.HOODS[p.hood].name} for ${$(p.price)}.${q.loan ? ` ${$(q.dp)} down, a ${$(q.loan)} mortgage at ${(q.rate * 100).toFixed(2)}% (${$(q.payment)}/mo for 30 years).` : ' Paid in cash.'} ${H.HOODS[p.hood].vibe}`, 'good');
        return true;
    };
    H.moveTo = (s, kind) => {
        const c = H.cur(s);
        if (c && c.kind === kind) return false;
        if (kind === 'parents') {
            const par = alivePar(s);
            if (!par.length) return fail('Nobody to go home to', 'Your parents are gone.');
            if (s.family && s.family.fallingOut) return fail('The door is shut', 'You and your parents aren\'t speaking.');
            const PM = BG.parentmood, st = PM && PM.standing ? PM.standing(s) : null;
            if (st === 'bad' && !U.chance(0.35)) return fail(`🏠 ${par[0].role} said no`, U.pf(par[0], `"You're an adult. Figure it out." {They} hung up.`));
            moveOut(s);
            H.state(s).cur = { kind: 'parents', since: s.month, chip: H.householdIncome(s) > 4000 ? 300 : 0 };
            G.note('🏠 Back home', st === 'fav' ? `Your old room looks exactly the same. ${par[0].role} already made up the bed and stocked your favorite cereal.` : 'Your old room is a home gym now. There\'s an air mattress between the treadmill and the bike.', 'info');
            return true;
        }
        if (kind === 'couch') {
            if ((s.socialLife || 0) < 35) return fail('Nobody offered', 'You texted around. Everyone had a reason. (Needs some social life.)');
            moveOut(s);
            H.state(s).cur = { kind: 'couch', since: s.month, until: s.month + 6, host: U.pick(D.NAMES ? [...(D.NAMES.fem || []), ...(D.NAMES.masc || [])] : ['Sam']) };
            G.note('🛋️ Crashing with a friend', `${H.state(s).cur.host} said you can stay "a few months, tops." You have six.`, 'info');
            return true;
        }
        if (kind === 'car') {
            if (!H.hasCar(s)) return fail('No car', 'You need a car or van to live in.');
            moveOut(s);
            H.state(s).cur = { kind: 'car', since: s.month, vanLevel: 0 };
            G.note('🚐 Van life', 'You folded the back seats down, hung a towel over the window, and called it home. Some nights it even feels free.', 'info');
            return true;
        }
        if (kind === 'street') {
            moveOut(s);
            H.state(s).cur = { kind: 'street', since: s.month };
            G.note('🎒 No fixed address', 'Everything you own fits in a backpack now. It is cold, and it is loud, and nobody looks at you.', 'bad');
            return true;
        }
        if (kind === 'castle') {
            if (!(BG.highlife && BG.highlife.castle && BG.highlife.castle(s)) || (s.royalty && (s.royalty.stripped || s.royalty.exiled))) return false;
            moveOut(s); H.state(s).cur = { kind: 'castle', since: s.month };
            G.note('🏰 Home to the castle', 'The staff lined up in the courtyard. Somebody had polished the door knocker.', 'good');
            return true;
        }
        if (kind.startsWith('own:')) {
            const p = H.state(s).owned.find(x => x.id === kind.slice(4));
            if (!p) return false;
            if (p.tenant) { G.note('🧾 Tenants moved out', `You gave your tenants notice at ${p.addr} so you could move back in.`, 'info'); p.tenant = null; }
            p.listed = null;
            moveOut(s); H.state(s).cur = { kind: 'owned', id: p.id, since: s.month };
            G.note('🏡 Moved back in', `You're back at ${p.addr}.`, 'good');
            return true;
        }
        return false;
    };
    // Where you land when you lose your place.
    H.fallback = (s, why) => {
        const par = alivePar(s), PM = BG.parentmood, st = PM && PM.standing ? PM.standing(s) : null;
        const will = { fav: 1, good: 0.85, null: 0.55, bad: 0.15 }[st] ?? 0.5;
        moveOut(s);
        const h = H.state(s);
        if (par.length && !(s.family && s.family.fallingOut) && U.chance(will)) { h.cur = { kind: 'parents', since: s.month, chip: 0 }; G.note('🏠 Your parents took you in', `${why} ${par[0].role} drove over the same day. ${st === 'fav' ? '"Come home. Your room is ready."' : '"Just until you get back on your feet."'}`, 'info'); return; }
        if ((s.socialLife || 0) >= 45 && U.chance(0.7)) { h.cur = { kind: 'couch', since: s.month, until: s.month + 4, host: 'a friend' }; G.note('🛋️ A friend took you in', `${why} A friend has a couch and said you can stay a few months.`, 'bad'); return; }
        if (H.hasCar(s)) { h.cur = { kind: 'car', since: s.month, vanLevel: 0 }; G.note('🚐 Living in your car', `${why} You have your car. It will have to do.`, 'bad'); return; }
        h.cur = { kind: 'street', since: s.month };
        G.note('🎒 Nowhere to go', `${why} You have no place to stay. Shelters, the library, a bench. (Home tab has ways out.)`, 'bad');
    };

    // ---- Owning: sell, rent out --------------------------------------------------------------------------------
    H.list = (s, id) => {
        const p = H.state(s).owned.find(x => x.id === id);
        if (!p) return false;
        if (H.cur(s) && H.cur(s).id === id && H.cur(s).kind === 'owned') return fail('You live there', 'Move somewhere else first, then sell it.');
        if (p.gift && alivePar(s).length && !p.giftWarned) { p.giftWarned = true; G.note('😬 It was a gift', `${alivePar(s)[0].role} heard you're selling the place they bought you. They didn't say anything. They didn't have to.`, 'info'); }
        p.tenant = null;
        p.listed = { since: s.month, months: U.randInt(1, 3) };
        G.note('🪧 Listed for sale', `${p.addr} is on the market. Homes usually sell in 1-3 months (agents take 6%).`, 'info');
        return true;
    };
    H.unlist = (s, id) => { const p = H.state(s).owned.find(x => x.id === id); if (!p || !p.listed) return false; p.listed = null; G.note('🪧 Taken off the market', p.addr, 'info'); return true; };
    H.marketRent = (p) => Math.round((H.TYPES[p.type].rent ? (H.TYPES[p.type].rent[0] + H.TYPES[p.type].rent[1]) / 2 : p.value * 0.004) * H.HOODS[p.hood].mult * (1 + (p.beds - H.TYPES[p.type].beds[0]) * 0.12) / 10) * 10;
    H.rentOut = (s, id) => {
        const p = H.state(s).owned.find(x => x.id === id);
        if (!p) return false;
        if (H.cur(s) && H.cur(s).kind === 'owned' && H.cur(s).id === id) return fail('You live there', 'Move out first, then you can rent it to tenants.');
        p.listed = null;
        p.tenant = { rent: H.marketRent(p), since: s.month, name: U.pick(['the Okafors', 'a grad student', 'a young couple', 'a retired teacher', 'two nurses', 'a family of five', 'a quiet musician']) };
        G.unlock(s, 'landlord');
        G.note('🔑 You\'re a landlord', `${p.tenant.name} moved into ${p.addr} at ${$(p.tenant.rent)}/mo (a property manager keeps 10%).`, 'good');
        return true;
    };
    H.evictTenant = (s, id) => { const p = H.state(s).owned.find(x => x.id === id); if (!p || !p.tenant) return false; G.note('🧾 Lease ended', `${p.tenant.name} moved out of ${p.addr}.`, 'info'); p.tenant = null; return true; };
    const sell = (s, p, mult = 1, why = '') => {
        const price = Math.round(p.value * U.rand(0.94, 1.06) * mult / 1000) * 1000, fees = Math.round(price * 0.06), net = price - fees - (p.loan || 0);
        s.cash += net;
        const gain = price - fees - (p.paid || p.value) - 250000;
        if (gain > 0 && s.taxYear) s.taxYear.gains = (s.taxYear.gains || 0) + gain;
        const h = H.state(s);
        h.owned = h.owned.filter(x => x !== p);
        G.note(why ? '🏚️ Foreclosed' : '🤝 Sold!', `${why}${p.addr} sold for ${$(price)}. After the agents' 6% and paying off the mortgage, you walked away with ${$(net)}.${gain > 0 ? ' (Profit over $250k is taxed as a capital gain.)' : ''}`, net >= 0 ? (why ? 'bad' : 'good') : 'bad');
        return net;
    };

    // ---- Monthly ------------------------------------------------------------------------------------------------
    H.tick = (s) => {
        if (!adult(s) || s.dead) return;
        const h = H.state(s); H.ensure(s);
        // The market drifts with the economy.
        h.index = U.clamp(h.index * (1 + ((s.economy ?? 60) - 50) / 50 * 0.003 + 0.0015 + U.gauss() * 0.004), 0.5, 3);
        for (const p of h.owned) {
            p.value = Math.round(p.value * (1 + ((s.economy ?? 60) - 50) / 50 * 0.003 + 0.0015 + U.gauss() * 0.005) * (p.condition < 40 ? 0.999 : 1));
            if (s.month % 12 === 0) p.condition = Math.max(10, p.condition - U.randInt(1, 4));
            if (p.loan > 0) { const interest = p.loan * p.rate / 12; p.loan = Math.max(0, Math.round(p.loan - (p.payment - interest))); if (!p.loan) G.note('🎉 Mortgage paid off', `${p.addr} is yours, free and clear.`, 'good'); }
            if (p.listed && s.month - p.listed.since >= p.listed.months) sell(s, p);
            else if (p.tenant && U.chance(0.02)) { const ev = U.pick([[`🚿 ${p.addr}: a burst pipe`, 'Your tenants called at 3 a.m. The plumber was not cheap.', -U.randInt(600, 3000)], [`🧾 ${p.addr}: tenants moved out`, `${p.tenant.name} found a bigger place. New tenants moved in a month later.`, -Math.round(p.tenant.rent)], [`🍪 ${p.addr}: nice tenants`, `${p.tenant.name} left cookies with the rent check.`, 0], [`📈 ${p.addr}: lease renewed`, 'Renewed at a higher rent.', 0]]); s.cash += ev[2]; if (/renewed/.test(ev[0])) p.tenant.rent = Math.round(p.tenant.rent * 1.04); G.note(ev[0], ev[1] + (ev[2] ? ` (${$(ev[2])})` : ''), ev[2] < 0 ? 'bad' : 'info'); }
        }
        const c = h.cur;
        if (!c) return;
        // Paying (or not).
        if (c.kind === 'rent') {
            if (s.month - (c.lastRaise || c.since) >= 12) { const old = c.rent; c.rent = Math.round(c.rent * U.rand(1.02, 1.07) / 10) * 10; c.lastRaise = s.month; G.note('📈 Rent went up', `Your landlord raised the rent from ${$(old)} to ${$(c.rent)}/mo. Lease renewal season.`, 'info'); }
            h.late = s.cash < 0 ? (h.late || 0) + 1 : 0;
            if (h.late === 1) G.note('⚠️ Rent is late', 'Your account is overdrawn and the rent bounced. The landlord sent a polite email. The next one won\'t be polite.', 'bad');
            else if (h.late === 2) G.note('📨 Eviction notice', 'A notice is taped to your door: pay up within a month or you\'re out.', 'bad');
            else if (h.late >= 3) { h.late = 0; H.fallback(s, 'You were evicted.'); stress(s, 15); hap(s, -15); }
        } else if (c.kind === 'owned') {
            const p = H.ownedCur(s);
            h.late = s.cash < 0 && p && p.loan > 0 ? (h.late || 0) + 1 : 0;
            if (h.late === 2) G.note('🏦 Missed mortgage payments', 'The bank sent a letter in red ink. Two more months and they foreclose.', 'bad');
            if (h.late >= 4 && p) { h.late = 0; moveOut(s); h.cur = null; sell(s, p, 0.85, 'The bank took your home. '); H.fallback(s, 'You lost your home.'); stress(s, 20); hap(s, -20); }
        } else if (c.kind === 'couch' && c.until) {
            if (s.month === c.until - 1) G.note('🛋️ Wearing out your welcome', `${c.host} asked, gently, how the apartment hunt is going. You have a month.`, 'info');
            if (s.month >= c.until) H.fallback(s, `${c.host === 'a friend' ? 'Your friend' : c.host} needs the couch back.`);
        } else if (c.kind === 'parents') {
            if (age(s) >= 30 && U.chance(0.03)) G.note('🏠 "So... any plans?"', U.pick(['Your dad left a real estate flyer on your pillow.', 'Your mom introduced you to a friend as "between apartments." For four years.', 'You had to tell your date you live with your parents. They were nice about it.']), 'info');
            if (!alivePar(s).length) H.fallback(s, 'Without your parents, the house was sold.');
        } else if (c.kind === 'castle') {
            if (!(BG.highlife && BG.highlife.castle && BG.highlife.castle(s)) || (s.royalty && (s.royalty.stripped || s.royalty.exiled))) H.fallback(s, 'You had to leave the castle.');
        } else if (c.kind === 'car') {
            if (!H.hasCar(s)) H.fallback(s, 'You don\'t have a car anymore.');
        }
        const now = h.cur;
        if (!now) return;
        // Comfort sets the mood; crowded homes strain the family.
        const comfort = now.kind === 'rent' || now.kind === 'owned' ? H.TYPES[(H.where(s) || now).type].comfort + ((H.where(s) || now).condition < 45 ? -1 : 0) + ((H.where(s) || now).redone || 0) : H.KINDS[now.kind].comfort + (now.kind === 'car' ? Math.min(2, now.vanLevel || 0) : 0);
        if (comfort <= 0) { hap(s, -4); stress(s, 5); G.adjust(s, 'socialLife', -2); }
        else if (comfort <= 2) { hap(s, -2); stress(s, 2); }
        else if (comfort >= 9) hap(s, 2);
        else if (comfort >= 7 && s.month % 2 === 0) hap(s, 1);
        const home = R.childrenHome ? R.childrenHome(s).length : 0, beds = (H.where(s) || {}).beds ?? H.KINDS[now.kind].beds;
        if (home && ['street', 'car', 'couch'].includes(now.kind)) { G.adjust(s, 'familyHappiness', -5); if (U.chance(0.15)) G.note('🧸 The kids', 'Your kids are staying with family while you find a place. You call every night.', 'bad'); }
        else if (home && beds < 1 + Math.ceil(home / 2)) { G.adjust(s, 'familyHappiness', -1); if (U.chance(0.04)) G.note('📦 Bursting at the seams', `${home} kid${home > 1 ? 's' : ''} and ${beds} bedroom${beds === 1 ? '' : 's'}. Somebody is always in the bathroom.`, 'info'); }
        // Rough living: sickness and theft.
        if (now.kind === 'street') {
            if (U.chance(0.07)) { s.health = 'Sick'; G.note('🤒 Cold nights', 'Sleeping outside caught up with you. You\'re sick.', 'bad'); }
            if (U.chance(0.05 * (1 - (BG.defense ? BG.defense.level(s) : 0) * 0.7)) && s.cash > 0) { const lost = Math.min(s.cash, U.randInt(40, 250)); s.cash -= lost; G.note('🎒 Your bag was stolen', `While you slept. ${$(lost)} and your phone charger.`, 'bad'); }
            if (U.chance(0.06)) { h.program = (h.program || 0) + 1; G.note('🤝 An outreach worker', 'Someone from a housing program found you at the library and took your name for the waitlist. (Housing program progress +1)', 'info'); }
        }
        if (now.kind === 'car' && U.chance(0.08)) {
            const ev = U.pick([
                ['🔦 A knock on the window', 'A flashlight and a police officer at 1 a.m.: "You can\'t sleep here." You moved to a different lot.', () => stress(s, 4)],
                ['🌅 Sunrise over the lake', 'You parked somewhere beautiful last night and woke up to this. Some mornings, it\'s worth it.', () => hap(s, 5)],
                ['🔧 Car trouble', 'The transmission groaned and quit. $900 to fix, or you lose your home and your ride.', () => { s.cash -= 900; }],
                ['🥶 A cold snap', 'Ice on the inside of the windshield. You didn\'t sleep.', () => { stress(s, 5); if (U.chance(0.3)) s.health = 'Sick'; }],
                ['🅿️ A friendly lot', 'A church lets you and a few others park overnight. Coffee at 6 a.m.', () => stress(s, -4)]
            ]);
            ev[2](); G.note(ev[0], ev[1], /Sunrise|friendly/.test(ev[0]) ? 'good' : 'bad');
        }
        if ((now.kind === 'rent' || now.kind === 'owned') && U.chance(0.035)) {
            const p = H.where(s), safe = H.HOODS[p.hood].safety;
            const pool = [
                ['🎉 Your neighbors threw a block party', 'You met half the street and ate too much potato salad.', () => G.adjust(s, 'socialLife', 4), 'good'],
                ['🔊 Loud neighbors', 'Drums. At midnight. Again.', () => stress(s, 3), 'info'],
                ['📦 A package went missing', 'Porch pirates.', () => { s.cash -= 60; }, 'bad'],
                ['🌳 A perfect evening', 'You sat outside with something cold and watched the sky go orange.', () => hap(s, 3), 'good']
            ];
            if (now.kind === 'owned') pool.push(['🏚️ The roof is leaking', 'A bucket in the hallway and a roofer\'s quote.', () => { s.cash -= Math.round(p.value * 0.006); }, 'bad'], ['🧾 Home value update', `A neighbor sold for a surprising price. Your place is worth about ${$(p.value)} now.`, () => { }, 'info']);
            if (now.kind === 'rent') pool.push(['🥶 The heat is broken', 'Your landlord says "next week." It has been two weeks.', () => { stress(s, 4); hap(s, -3); }, 'bad'], ['🧰 A great landlord', 'Your landlord fixed the sink the same day and brought a plant.', () => hap(s, 2), 'good']);
            if (!U.chance(safe)) pool.push(['🚨 Break-in', 'Somebody got in while you were out.', () => { s.cash -= U.randInt(300, 2500); stress(s, 8); }, 'bad']);
            const ev = U.pick(pool); ev[2](); G.note(ev[0], ev[1], ev[3]);
        }
        // A housing program spot opens up.
        if (['street', 'car', 'couch'].includes(now.kind) && (h.program || 0) >= 3 && U.chance(0.25)) {
            h.program = 0;
            G.prompt(s, 'housing-program', {}, 'housing-program');
        }
        // Parents swoop in when you're struggling.
        if (['street', 'car'].includes(now.kind) && alivePar(s).length && !(s.family && s.family.fallingOut) && U.chance(0.12)) {
            const PM = BG.parentmood, st = PM && PM.standing ? PM.standing(s) : null;
            if (st !== 'bad' || U.chance(0.2)) G.prompt(s, 'housing-rescue', { pid: alivePar(s)[0].id, st }, 'housing-rescue');
        }
    };
    const persona = BG.persona.tick;
    BG.persona.tick = (s, ...rest) => { const r = persona(s, ...rest); try { H.tick(s); } catch (e) { console.error('housing', e); } return r; };
    // No fixed address makes job hunting much harder.
    const offers = BG.career.generateOffers;
    BG.career.generateOffers = (s, ...rest) => {
        const list = offers(s, ...rest), c = adult(s) && H.cur(s);
        if (!c || !Array.isArray(list)) return list;
        if (c.kind === 'street') return list.filter(() => U.chance(0.35));
        if (c.kind === 'car') return list.filter(() => U.chance(0.8));
        return list;
    };

    // ---- Prompts ------------------------------------------------------------------------------------------------
    BG.promptTypes['housing-rescue'] = {
        show: (s, p) => {
            const par = alivePar(s).find(x => x.id === p.pid) || alivePar(s)[0];
            if (!par || !['street', 'car'].includes((H.cur(s) || {}).kind)) return null;
            const fav = p.st === 'fav';
            return {
                eyebrow: `${U.esc(par.role)} ${U.esc(par.name)}`, title: fav ? '📞 "Come home. Now."' : '📞 Your parent called',
                body: `<p>${fav ? `${U.esc(par.role)} found out where you've been sleeping and is already in the car. "You are not doing this alone. Your room is ready."` : `${U.esc(par.role)} heard you've been having a hard time. "You can stay with us until you're back on your feet. No questions."`}</p>`,
                buttons: [{ label: 'I\'m okay, thanks', value: 'no' }, { label: '🏠 Go home', value: 'yes', kind: 'primary' }]
            };
        },
        expire: () => { },
        resolve: (s, p, v) => {
            if (v !== 'yes') { G.note('📞 Not yet', 'You said you\'re fine. You could hear that they didn\'t believe you.', 'info'); return; }
            moveOut(s); H.state(s).cur = { kind: 'parents', since: s.month, chip: 0 };
            hap(s, 12); stress(s, -15); G.adjust(s, 'familyHappiness', 6);
            G.note('🏠 Home', p.st === 'fav' ? 'Clean sheets, a hot shower, and your favorite dinner on the table. You slept 14 hours.' : 'A real bed. A locked door. You cried a little in the shower and felt better.', 'good');
        }
    };
    BG.promptTypes['housing-program'] = {
        show: (s) => ['street', 'car', 'couch'].includes((H.cur(s) || {}).kind) ? {
            eyebrow: 'Housing program', title: '🏘️ A spot opened up',
            body: '<p>Your caseworker called: a supportive housing apartment is available. A small one-bedroom, rent capped at 30% of your income (no more than $450/mo), and help finding work.</p>',
            buttons: [{ label: 'Not now', value: 'no' }, { label: '🔑 Take it', value: 'yes', kind: 'primary' }]
        } : null,
        expire: () => { },
        resolve: (s, p, v) => {
            if (v !== 'yes') return;
            moveOut(s); H.state(s).cur = { kind: 'program', since: s.month, beds: 1 };
            hap(s, 15); stress(s, -15); G.unlock(s, 'back-on-feet');
            G.note('🏘️ Keys', 'A door that locks. A bed. A kitchen. You stood in the middle of the room for a long time.', 'good');
        }
    };
    const pl = BG.promptLabel;
    BG.promptLabel = (s, p) => ({ 'housing-rescue': '📞 Your parent wants you home', 'housing-program': '🏘️ A housing spot opened up' })[p.type] || pl(s, p);

    // ---- The Home menu: things to do where you live -------------------------------------------------------------
    const left = (s) => H.actsMax(s) - ((s.monthly && s.monthly.homeActs) || 0);
    const cost = (s, n) => { if (s.cash < n) return false; s.cash -= n; return true; };
    // { icon, name, where: fn(kind, place) -> bool, run: fn(s, c) -> [title, text, tone] | false }
    H.ACTS = {
        cook: { icon: '🍳', name: 'Cook a real dinner', where: (k) => !['street', 'car', 'couch'].includes(k), run: (s) => { hap(s, 3); s.cash += 30; return ['🍳 Home cooking', U.pick(['Pasta from scratch. The sauce took two hours and it was worth it.', 'You finally used the spice rack. (Saved about $30 on takeout.)', 'Sheet-pan chicken, a candle, music. A small, perfect night.']), 'good']; } },
        clean: { icon: '🧽', name: 'Deep clean', where: (k) => !['street', 'car', 'castle'].includes(k), run: (s) => { stress(s, -6); return ['🧽 Spotless', 'You found three lost socks, a birthday card, and your sense of calm. (-6 stress)', 'good']; } },
        sleep: { icon: '😴', name: 'Sleep in', where: (k) => k !== 'street', run: (s) => { stress(s, -5); hap(s, 2); return ['😴 Slept in', 'Noon. No alarm. You feel like a new person.', 'good']; } },
        party: { icon: '🎉', name: 'Throw a party', where: (k) => ['rent', 'owned', 'castle'].includes(k), run: (s, c) => {
            const big = c.kind === 'castle' ? 3 : H.TYPES[c.type].comfort >= 9 ? 2 : H.TYPES[c.type].comfort >= 7 ? 1 : 0, price = [200, 800, 6000, 40000][big];
            if (!cost(s, price)) return fail('Can\'t afford it', `A party here runs about ${$(price)}.`);
            G.adjust(s, 'socialLife', 6 + big * 3); hap(s, 5); if (big >= 2) G.adjust(s, 'prestige', 1);
            if (c.kind === 'rent' && ['apartment', 'studio', 'loft', 'room'].includes(c.type) && U.chance(0.3)) { stress(s, 4); return ['🎉 Great party (noise complaint)', 'Everyone came. So did a note from the downstairs neighbor. (-$' + price + ')', 'info']; }
            return ['🎉 You threw a party', [`Pizza and a playlist. Your place was packed. (-${$(price)})`, `A real dinner party: candles, a cheese board, a toast. (-${$(price)})`, `Valet parking, a string quartet on the lawn. People will talk about it for weeks. (-${$(price)})`, `A ball. In a ballroom. With an orchestra. (-${$(price)})`][big], 'good'];
        } },
        family: { icon: '🍽️', name: 'Host family dinner', where: (k) => ['rent', 'owned', 'castle', 'program'].includes(k), run: (s) => { G.adjust(s, 'familyHappiness', 6); hap(s, 3); if (!cost(s, 120)) return fail('Not enough cash', 'Dinner for everyone costs about $120.'); return ['🍽️ Family dinner at yours', U.pick(['Everyone brought a dish. Someone brought a second dessert "just in case."', 'Your mom inspected your fridge. Your dad fixed a cabinet hinge without asking. It was lovely.', 'Three generations around one table. Nobody fought (much).']), 'good']; } },
        movie: { icon: '🍿', name: 'Movie night in', where: (k) => k !== 'street', run: (s) => { hap(s, 3); if (s.partner) G.adjustPartner(s, 3); return ['🍿 Movie night', s.partner ? `You and ${s.partner.name} under one blanket. You both fell asleep before the end.` : 'Blanket, popcorn, a three-hour epic. Zero regrets.', 'good']; } },
        garden: { icon: '🌱', name: 'Work in the garden', where: (k, p) => k === 'castle' || (k === 'owned' && H.TYPES[p.type].yard) || (k === 'rent' && H.TYPES[p.type].yard), run: (s) => { stress(s, -5); hap(s, 3); return ['🌱 Dirt under your nails', U.pick(['The tomatoes are finally coming in.', 'You pulled weeds for two hours and thought about absolutely nothing.', 'A rabbit ate your lettuce. You let it.']), 'good']; } },
        fix: { icon: '🔧', name: 'Fix something yourself', where: (k) => k === 'owned', run: (s, c) => { const p = H.ownedCur(s); if (U.chance(0.7)) { p.condition = Math.min(100, p.condition + 4); return ['🔧 Fixed it', 'Three YouTube videos and one trip to the hardware store later: it works. (+condition)', 'good']; } s.cash -= 250; stress(s, 3); return ['🔧 Made it worse', 'You called a professional. They laughed, kindly. (-$250)', 'bad']; } },
        redo: { icon: '🛋️', name: 'Redecorate a room', where: (k) => ['rent', 'owned'].includes(k), run: (s, c) => { const p = c.kind === 'owned' ? H.ownedCur(s) : H.cur(s); if ((p.redone || 0) >= 1) return fail('Already cozy', 'This place is as nice as decor can make it. A bigger change means a renovation or a move.'); if (!cost(s, 1500)) return fail('Not enough cash', 'New rug, lamps, paint: about $1,500.'); p.redone = 1; hap(s, 4); return ['🛋️ It finally feels like yours', 'Paint, plants, a rug that ties the room together. (+1 comfort for good, -$1,500)', 'good']; } },
        renovate: { icon: '🏗️', name: 'Renovate (kitchen, bath...)', where: (k) => k === 'owned', run: (s) => { const p = H.ownedCur(s), price = Math.round(p.value * 0.06 / 1000) * 1000; if (!cost(s, price)) return fail('Not enough cash', `A real renovation here costs about ${$(price)}.`); p.condition = Math.min(100, p.condition + 30); p.value = Math.round(p.value * U.rand(1.05, 1.11)); stress(s, 8); return ['🏗️ Renovated', `Three months of dust and a contractor who stopped answering texts, but it's done. Worth about ${$(p.value)} now. (-${$(price)})`, 'good']; } },
        wfh: { icon: '💻', name: 'Set up a home office', where: (k) => ['rent', 'owned', 'castle', 'parents'].includes(k), run: (s) => { const c = H.where(s); if (c.wfh) return fail('Already set up', 'Your desk is perfect. Stop fiddling with it.'); if (!cost(s, 700)) return fail('Not enough cash', 'A desk, a chair and a decent monitor: about $700.'); c.wfh = true; if (c.kind === 'owned') H.ownedCur(s).wfh = true; s.income = Math.round(s.income * (s.job && s.job.mode !== 'onsite' ? 1.03 : 1.01)); return ['💻 Home office', 'A real chair. Your back sends its thanks. (Small productivity boost to your pay.)', 'good']; } },
        // Parents' place
        chores: { icon: '🧺', name: 'Help around the house', where: (k) => k === 'parents', run: (s) => { if (BG.family && BG.family.adjustBond) BG.family.adjustBond(s, 2); G.adjust(s, 'familyHappiness', 4); return ['🧺 Pulling your weight', 'You did the dishes before anyone asked. Your parent noticed and said nothing, which means a lot.', 'good']; } },
        catchup: { icon: '☕', name: 'Late-night talk with your parent', where: (k) => k === 'parents', run: (s) => { const p = alivePar(s)[0]; if (BG.family && BG.family.adjustBond) BG.family.adjustBond(s, 3); hap(s, 3); return ['☕ Kitchen table at midnight', U.pf(p, `${p.role} made tea and you talked until 1 a.m. {They} told you a story about {their} twenties you'd never heard.`), 'good']; } },
        // Car
        spot: { icon: '🅿️', name: 'Scout a safe place to park', where: (k) => k === 'car', run: (s) => { stress(s, -4); return ['🅿️ A good spot', 'Quiet, lit, nobody bothers you. You\'ll sleep tonight.', 'good']; } },
        build: { icon: '🛠️', name: 'Build out the van', where: (k) => k === 'car', run: (s, c) => { const lv = c.vanLevel || 0; const step = [['a real mattress and blackout curtains', 600], ['a solar panel, a fan and a tiny fridge', 2500], ['a fold-down desk and a camp stove', 1200]][lv]; if (!step) return fail('Fully built', 'Your van is honestly kind of amazing now.'); if (!cost(s, step[1])) return fail('Not enough cash', `${step[0]} costs ${$(step[1])}.`); c.vanLevel = lv + 1; if (c.vanLevel >= 3) G.unlock(s, 'van-life'); hap(s, 4); return ['🛠️ Upgraded the van', `You added ${step[0]}. (+comfort, -${$(step[1])})`, 'good']; } },
        roadtrip: { icon: '🛣️', name: 'Drive somewhere beautiful', where: (k) => k === 'car', run: (s) => { if (!cost(s, 80)) return fail('No gas money', 'You need about $80 for gas.'); hap(s, 7); stress(s, -5); return ['🛣️ Somewhere new', U.pick(['You fell asleep to the sound of the ocean.', 'Mountains in the windshield all morning.', 'A tiny town with the best diner pie you\'ve ever had.']) + ' (-$80)', 'good']; } },
        // Street
        shelter: { icon: '🛏️', name: 'Get a shelter bed tonight', where: (k) => k === 'street', run: (s) => { stress(s, -5); hap(s, 1); if (U.chance(0.15) && s.cash > 0) { const lost = Math.min(s.cash, 60); s.cash -= lost; return ['🛏️ A bed, mostly', `A cot, a blanket, a locker that didn't lock. ${$(lost)} went missing.`, 'info']; } return ['🛏️ A bed tonight', 'A cot, a blanket, a hot meal. You slept with your shoes on.', 'info']; } },
        meal: { icon: '🍲', name: 'Community meal', where: (k) => ['street', 'car', 'couch'].includes(k), run: (s) => { s.cash += 20; G.adjust(s, 'socialLife', 2); return ['🍲 Community meal', 'Soup, bread, and a volunteer who remembered your name. (Saved about $20.)', 'good']; } },
        library: { icon: '📚', name: 'Job search at the library', where: (k) => ['street', 'car', 'couch', 'program'].includes(k), run: (s) => { s.monthly.libraryHunt = true; if (U.chance(0.35)) { H.state(s).program = (H.state(s).program || 0) + 1; return ['📚 The library', 'Free wifi, a printer, and a librarian who helped with your resume. She also gave you a housing program number. (+housing program progress)', 'good']; } return ['📚 The library', 'Warm, quiet, free wifi. You sent eleven applications.', 'info']; } },
        daywork: { icon: '🧱', name: 'Day labor', where: (k) => ['street', 'car', 'couch'].includes(k), run: (s) => { const pay = U.randInt(80, 160); s.cash += pay; stress(s, 3); return ['🧱 A day\'s work', `Moving furniture from 6 a.m. Paid in cash: ${$(pay)}.`, 'good']; } },
        program: { icon: '🏘️', name: 'Visit a housing program', where: (k) => ['street', 'car', 'couch'].includes(k), run: (s) => { const h = H.state(s); h.program = (h.program || 0) + 1; return ['🏘️ On the waitlist', `You filled out forms for two hours. Your caseworker says it's moving. (Progress: ${h.program}/3; a spot can open any month after that.)`, 'info']; } },
        // Castle
        ball: { icon: '💃', name: 'Host a state banquet', where: (k) => k === 'castle', run: (s) => { G.adjust(s, 'socialLife', 6); G.adjust(s, 'prestige', 1); if (s.royalty && BG.highlife.approve) BG.highlife.approve(s, 2); return ['💃 State banquet', 'Three ambassadors, a visiting president and 200 candles. The crown paid. (+approval)', 'good']; } },
        walls: { icon: '🗝️', name: 'Explore the castle', where: (k) => k === 'castle', run: (s) => { hap(s, 3); return ['🗝️ Exploring', U.pick(['You found a portrait of an ancestor who looks exactly like you.', 'A staircase that goes nowhere. The housekeeper says it\'s always been there.', 'A love letter from 1742 tucked behind a loose stone.']), 'good']; } }
    };
    H.actsFor = (s) => { const c = H.where(s); if (!c) return []; return Object.entries(H.ACTS).filter(([, a]) => a.where(c.kind, c)).map(([id, a]) => ({ id, ...a })); };
    H.act = (s, id) => {
        const a = H.ACTS[id], c = H.where(s);
        if (!a || !c || !a.where(c.kind, c)) return false;
        if (left(s) <= 0) return fail('That\'s enough for this month', `You can do ${H.actsMax(s)} things at home each month.${BG.energy && BG.energy.bonus(s) < 0 ? ' Low energy cuts into that.' : ''}`);
        const r = a.run(s, c);
        if (!r) return false;
        s.monthly.homeActs = ((s.monthly && s.monthly.homeActs) || 0) + 1;
        G.note(r[0], r[1], r[2]);
        return true;
    };

    // Library job hunting helps.
    const offers2 = BG.career.generateOffers;
    BG.career.generateOffers = (s, ...rest) => { const l = offers2(s, ...rest); if (s.monthly && s.monthly.libraryHunt && Array.isArray(l) && !l.length) return offers(s, ...rest).slice(0, 1); return l; };

    // ---- Achievements --------------------------------------------------------------------------------------------
    D.ACHIEVEMENTS.push(
        { id: 'homeowner', icon: '🏡', title: 'Homeowner', desc: 'Own the place you live in.' },
        { id: 'landlord', icon: '🔑', title: 'Landlord', desc: 'Rent a home you own to tenants.' },
        { id: 'van-life', icon: '🚐', title: 'Van Life', desc: 'Fully build out the car you live in.' },
        { id: 'back-on-feet', icon: '🌤️', title: 'Back on Your Feet', desc: 'Get a place of your own after having nowhere to live.' }
    );
})(window.BG = window.BG || {});
