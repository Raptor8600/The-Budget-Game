/* Jobs, job hunting, career upgrades and businesses. */
(function (BG) {
    const D = BG.data, R = BG.rules, U = BG.util, G = BG.game;
    const owned = (s, field) => Object.entries(D.UPGRADES).reduce((sum, [k, u]) => sum + (s.upgrades[k] && u[field] ? u[field] : 0), 0);
    const C = BG.career = {};

    const fail = (title, text) => { G.note(title, text, 'bad'); return false; };

    const TITLES = {
        low: ['Junior Analyst', 'Entry-Level Coordinator', 'Assistant Manager', 'Support Specialist'],
        mid: ['Project Manager', 'Senior Analyst', 'Operations Lead', 'Account Manager'],
        high: ['Director of Operations', 'VP of Strategy', 'Senior Manager', 'Executive Consultant']
    };

    C.quit = (s) => {
        if (s.unemployedMonths > 0) return fail('Already job hunting', "You're already looking for work.");
        s.previousIncome = s.income;
        s.income = 0;
        s.unemployedMonths = 1;
        s.jobOffers = [];
        s.jobChangeCount++;
        G.unlock(s, 'risk-taker');
        if (s.jobChangeCount > 5) G.unlock(s, 'job-hopper');
        G.note('You quit', `You left your ${U.money(s.previousIncome)}/mo job. Offers will show up in the Work tab as months pass.`, 'info');
        return true;
    };

    C.generateOffers = (s) => {
        const m = s.jobMarket;
        const clubs = BG.society.hasPerk(s, 'jobs');
        const n = (m > 70 ? U.randInt(2, 3) : m > 30 ? U.randInt(1, 2) : 1) + owned(s, 'offers') + (clubs ? 1 : 0);
        const tierBoost = owned(s, 'tier') + (clubs ? 0.15 : 0) - (1 - R.bias(s));
        return Array.from({ length: n }, () => {
            const r = U.clamp(Math.random() - tierBoost, 0, 1);
            const tier = m > 70 ? (r < 0.6 ? 'high' : r < 0.9 ? 'mid' : 'low')
                : m > 30 ? (r < 0.2 ? 'high' : r < 0.7 ? 'mid' : 'low')
                    : (r < 0.1 ? 'high' : r < 0.4 ? 'mid' : 'low');
            let mult = tier === 'high' ? U.rand(1.2, 1.4) : tier === 'mid' ? U.rand(0.9, 1.1) : U.rand(0.7, 0.85);
            if (s.upgrades.course) mult *= 1.15;
            mult *= 0.97 + 0.03 * R.bias(s); // the pay gap, small but real
            // Raises shrink as salaries climb, so repeated job hops can't snowball forever.
            if (mult > 1) mult = 1 + (mult - 1) * Math.min(1, 12000 / Math.max(1, s.previousIncome));
            return {
                id: U.uid(), tier,
                title: U.pick(TITLES[tier]),
                salary: Math.floor(s.previousIncome * mult),
                happinessMod: tier === 'high' ? 2 : tier === 'low' ? -2 : 0, // extra happiness decay per month
                mode: U.pick(['onsite', 'hybrid', 'remote'])
            };
        });
    };

    C.accept = (s, id) => {
        const offer = s.jobOffers.find(o => o.id === id);
        if (!offer) return false;
        s.income = offer.salary;
        s.job = { title: offer.title, mode: offer.mode, happinessMod: offer.happinessMod };
        s.unemployedMonths = 0;
        s.jobOffers = [];
        G.note('New job! 💼', `You're now a ${offer.title} (${offer.mode}) at ${U.money(offer.salary)}/mo.`, 'good');
        return true;
    };

    C.buyUpgrade = (s, id) => {
        const up = D.UPGRADES[id];
        if (!up || s.upgrades[id]) return false;
        if (up.requires && !s.upgrades[up.requires]) return fail('Not yet', `${up.name} needs ${D.UPGRADES[up.requires].name} first.`);
        if (s.cash < up.cost) return fail('Not enough cash', `${up.name} costs ${U.money(up.cost)}.`);
        s.cash -= up.cost;
        s.upgrades[id] = true;
        const working = s.income > 0 && !s.unemployedMonths;
        if (up.flat) { if (working) s.income += up.flat; s.previousIncome += up.flat; }
        if (up.mult) { if (working) s.income = Math.floor(s.income * up.mult); s.previousIncome = Math.floor(s.previousIncome * up.mult); }
        if (up.happyNow) G.adjust(s, 'happiness', up.happyNow);
        G.note(`${up.icon} ${up.name}`, `Purchased! ${up.desc}.`, 'good');
        return true;
    };

    // Someone wants to retire or cash out: a business at a discount, this month only.
    C.makeDeals = (s) => {
        const chance = 0.25 + (BG.society.hasPerk(s, 'biz') ? 0.35 : 0);
        s.bizDeals = [];
        if (!U.chance(chance)) return;
        const nw = Math.max(5000, R.netWorth(s));
        const options = Object.entries(D.BUSINESSES).filter(([id, b]) => !s.businesses.some(x => x.id === id) && b.cost <= nw * 1.5);
        const n = Math.min(options.length, U.randInt(1, 2));
        for (let i = 0; i < n; i++) {
            const [id, b] = options.splice(Math.floor(Math.random() * options.length), 1)[0];
            const disc = U.rand(0.55, 0.85) - (BG.society.hasPerk(s, 'biz') ? 0.1 : 0);
            s.bizDeals.push({ id, price: Math.round(b.cost * disc / 50) * 50, health: U.randInt(45, 90), reason: U.pick(['The owner is retiring.', 'The founders are moving abroad.', 'A messy partner split.', 'The owner wants to sail around the world.', 'An estate sale.']) });
        }
        if (s.bizDeals.length) G.note('🔥 Business for sale', `${s.bizDeals.length === 1 ? 'A business is' : 'Businesses are'} on the market at a discount this month (Work tab).`, 'info');
    };
    C.buyDeal = (s, id) => {
        const d = s.bizDeals.find(x => x.id === id), b = D.BUSINESSES[id];
        if (!d || !b) return false;
        if (s.businesses.some(x => x.id === id)) return fail('Already own one', `You already own a ${b.name}.`);
        if (s.cash < d.price) return fail('Not enough cash', `The asking price is ${U.money(d.price)}.`);
        s.cash -= d.price;
        s.businesses.push({ id, health: d.health });
        s.bizDeals = s.bizDeals.filter(x => x !== d);
        G.unlock(s, 'bargain');
        G.note(`${b.icon} Bought a ${b.name}`, `${U.money(d.price)} instead of ${U.money(b.cost)}. It needs some love: ${d.health}% health.`, 'good');
        return true;
    };
    C.findJob = (s) => {
        if (s.income > 0 || s.unemployedMonths || s.venture || (s.creative && s.creative.fulltime)) return false;
        s.unemployedMonths = 1;
        s.job = { title: 'Job hunting', mode: 'onsite', happinessMod: 0 };
        G.note('Back on the market', 'You started looking for a regular job. Offers arrive as months pass.', 'info');
        return true;
    };

    C.buyBusiness = (s, id) => {
        const b = D.BUSINESSES[id];
        if (!b || s.businesses.some(x => x.id === id)) return false;
        if (s.cash < b.cost) return fail('Funding denied', `${b.name} costs ${U.money(b.cost)}.`);
        s.cash -= b.cost;
        s.businesses.push({ id, health: 100 });
        G.note(`${b.icon} Business launched`, `${b.name} is open! Up to ${U.money(b.rev)}/mo at full health.`, 'good');
        return true;
    };
    C.maintain = (s, id) => {
        const biz = s.businesses.find(x => x.id === id);
        if (!biz) return false;
        const cost = D.BUSINESSES[id].maint;
        if (biz.health >= 100) return fail('Already at 100%', 'This business is in perfect shape.');
        if (s.cash < cost) return fail('Not enough cash', `Maintenance costs ${U.money(cost)}.`);
        s.cash -= cost;
        biz.health = Math.min(100, biz.health + 20);
        G.note('Maintenance done', `${D.BUSINESSES[id].name} is at ${biz.health}% health.`, 'info');
        return true;
    };
    C.sellBusiness = (s, id) => {
        const i = s.businesses.findIndex(x => x.id === id);
        if (i < 0) return false;
        const b = D.BUSINESSES[id], biz = s.businesses[i];
        const price = Math.round(R.businessValue(s, biz) * 0.9);
        s.cash += price;
        s.taxYear.gains += Math.max(0, price - b.cost);
        s.businesses.splice(i, 1);
        G.note('Business sold', `You sold ${b.name} for ${U.money(price)}.`, 'info');
        return true;
    };
    // One CEO per size tier. Skill decides how fast they repair and how well they absorb bad news.
    C.toggleCeo = (s, tierId) => {
        const t = D.BIZ_TIERS.find(x => x.id === tierId);
        if (!t) return false;
        if (s.ceos[tierId]) {
            const name = s.ceos[tierId].name;
            delete s.ceos[tierId];
            G.note('CEO let go', `${name} cleaned out their office. You're running the ${t.name.split(' (')[0].toLowerCase()} businesses yourself again.`, 'info');
            return true;
        }
        if (s.cash < t.hire) return fail('Recruiting costs', `A headhunter charges ${U.money(t.hire)} to find a ${t.name.split(' (')[0].toLowerCase()}-tier CEO.`);
        s.cash -= t.hire;
        const skill = U.rand(0.55, 1);
        s.ceos[tierId] = { name: U.pick(D.CEO_NAMES), skill, months: 0 };
        G.unlock(s, 'delegator');
        if (D.BIZ_TIERS.filter(x => s.ceos[x.id]).length >= 3) G.unlock(s, 'c-suite');
        G.note('CEO hired 👔', `${s.ceos[tierId].name} (${C.ceoStars(skill)}) now runs your ${t.name.split(' (')[0].toLowerCase()} businesses. They fix things every month and soften bad news, but nobody is immune to a bad economy.`, 'good');
        return true;
    };
    C.ceoStars = (skill) => '★'.repeat(Math.max(1, Math.round(skill * 5) - 2)).padEnd(3, '☆');

    function closeBusiness(s, biz, why) {
        const b = D.BUSINESSES[biz.id], salvage = Math.round(b.cost * 0.1);
        s.businesses = s.businesses.filter(x => x !== biz);
        s.cash += salvage;
        G.adjust(s, 'happiness', -8);
        G.unlock(s, 'went-under');
        G.note(`🪦 ${b.name} went under`, `${why} You sold off the equipment for ${U.money(salvage)}. (-8 happiness)`, 'bad');
    }

    function tickBusinesses(s) {
        // Old news fades.
        s.bizNews = s.bizNews.filter(n => --n.months > 0);
        // Fresh news: more likely, and worse, in a weak economy.
        const weak = s.economy < 40;
        if (U.chance(weak ? 0.35 : 0.2)) {
            const pool = D.BIZ_NEWS.filter(n => !weak || n.hit < 0 || U.chance(0.4));
            const n = U.pick(pool);
            s.bizNews.push({ sector: n.sector, title: n.title, mult: n.mult, months: n.months });
            if (n.econ) s.economy = U.clamp(s.economy + n.econ * 5, 0, 100);
            const hitList = s.businesses.filter(b => n.sector === 'all' || D.BUSINESSES[b.id].sector === n.sector);
            for (const biz of hitList) {
                const ceo = s.ceos[R.bizTier(biz.id).id];
                const hit = n.hit < 0 ? Math.round(n.hit * (ceo ? 1 - ceo.skill * 0.5 : 1) * (weak ? 1.3 : 1)) : n.hit;
                biz.health = U.clamp(biz.health + hit, 0, 100);
                if (n.hit <= -30 && biz.health < 25 && U.chance(ceo ? 0.1 : 0.3)) closeBusiness(s, biz, `${n.title.slice(2).trim()} was the last straw.`);
            }
            const sec = n.sector === 'all' ? 'every sector' : D.BIZ_SECTORS[n.sector].name.toLowerCase();
            const mine = hitList.length ? ` Your ${hitList.map(b => D.BUSINESSES[b.id].name).join(', ')} ${hitList.length > 1 ? 'are' : 'is'} affected.` : '';
            G.note(`📰 ${n.title}`, `${n.text} (${sec}, ${n.mult < 1 ? '-' : '+'}${Math.round(Math.abs(1 - n.mult) * 100)}% revenue for ${n.months} months)${mine}`, n.hit < 0 ? (hitList.length ? 'bad' : 'info') : 'good');
        }
        // Monthly wear, CEO repairs, and failures.
        for (const biz of [...s.businesses]) {
            const ceo = s.ceos[R.bizTier(biz.id).id];
            biz.health = ceo ? Math.min(100, biz.health + Math.round(10 + ceo.skill * 25)) : Math.max(0, biz.health - 10);
            if (biz.health <= 0 && U.chance(0.4)) closeBusiness(s, biz, 'Months of neglect left nothing to save.');
            else if (biz.health < 20 && U.chance(ceo ? 0.01 : 0.04)) closeBusiness(s, biz, 'Cash ran dry before things could turn around.');
        }
        for (const c of Object.values(s.ceos)) c.months++;
        // CEOs of tiers you no longer own anything in quietly leave.
        for (const t of D.BIZ_TIERS) if (s.ceos[t.id] && !s.businesses.some(b => R.bizTier(b.id).id === t.id)) { G.note('CEO moved on', `${s.ceos[t.id].name} left: there's nothing in that tier for them to run.`, 'info'); delete s.ceos[t.id]; }
    }

    C.tick = (s) => {
        // Business health (revenue was already paid through the budget at the old health).
        tickBusinesses(s);

        // Old offers expire each month.
        if (s.unemployedMonths > 0) {
            s.unemployedMonths++;
            G.adjust(s, 'happiness', -10);
            let chance = s.jobMarket > 70 ? 0.8 : s.jobMarket > 30 ? 0.5 : 0.25;
            if (s.upgrades.course) chance += 0.2;
            if (BG.society.hasPerk(s, 'jobs')) chance += 0.15;
            if ((BG.groups && BG.groups.has(s, 'trivia'))) chance += 0.1; // quick thinking in interviews
            if ((BG.groups && BG.groups.has(s, 'volunteer'))) chance += 0.1; // glowing references
            chance *= R.bias(s);
            if (U.chance(Math.min(0.95, chance))) {
                s.jobOffers = C.generateOffers(s);
                G.note('Job offers! 💼', `You have ${s.jobOffers.length} offer${s.jobOffers.length > 1 ? 's' : ''} waiting in the Work tab.`, 'good');
            } else {
                s.jobOffers = [];
                G.note('Job search', `No offers this month (${s.unemployedMonths - 1} month${s.unemployedMonths > 2 ? 's' : ''} unemployed). (-10 happiness)`, 'bad');
            }
            if (s.unemployedMonths > 6) {
                s.income = Math.floor(s.previousIncome * 0.6);
                s.job = { title: 'Temp Worker', mode: 'onsite', happinessMod: 0 };
                s.unemployedMonths = 0;
                s.jobOffers = [];
                G.note('Forced employment', `After 6 months you had to take a low-paying job at ${U.money(s.income)}/mo.`, 'bad');
            }
        } else if (s.income > 0 && s.happiness >= 80 && U.chance((0.2 + owned(s, 'raise') + BG.legacy.jobHelp(s) + ((BG.groups && BG.groups.has(s, 'choir')) ? 0.08 : 0) + ((BG.groups && BG.groups.has(s, 'golf')) ? 0.05 : 0)) * R.bias(s))) {
            const raise = Math.max(100, Math.round(s.income * 0.03 / 50) * 50);
            s.income += raise;
            G.note('Raise! 📈', `Your great attitude at work earned you a ${U.money(raise)}/mo raise.`, 'good');
        }
        C.makeDeals(s);
    };
})(window.BG = window.BG || {});
