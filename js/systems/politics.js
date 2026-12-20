/* Politics: run for office (council up to president), campaign for months (polls, door-knocking,
   town halls, ads, fundraisers, debates, endorsements), win or lose, then govern: approval,
   outreach, press conferences that steer the news, and laws that ripple through the economy,
   your businesses, and your family's careers. Part-time offices fit next to a job. */
(function (BG) {
    const D = BG.data, R = BG.rules, U = BG.util, G = BG.game;
    const UB = BG.upbringing;
    const PO = BG.politics = {};
    const fail = (t, x) => { G.note(t, x, 'bad'); return false; };
    const age = (s) => U.age(s.month, s);
    PO.MOVES = 3;
    const SCALE = { council: 1, mayor: 5, state: 2, governor: 25, congress: 8, senator: 35, president: 250 };
    const POWER = { council: 0.5, mayor: 0.7, state: 0.35, governor: 0.7, congress: 0.3, senator: 0.4, president: 0.75 };
    PO.office = (id) => D.OFFICES.find(o => o.id === id);
    PO.state = (s) => (s.politics = s.politics || { office: null, history: [], approval: 50, campaign: null, lastLaw: -99 });

    // ---- Running ---------------------------------------------------------------------------------
    PO.canRun = (s, id) => {
        const o = PO.office(id), p = PO.state(s);
        if (p.campaign) return 'Already campaigning';
        if (p.office === id) return 'You hold this office';
        if (age(s) < o.minAge) return `Must be ${o.minAge}+`;
        const need = o.need ? [].concat(o.need) : [];
        const outsider = s.fame >= 70 || s.prestige >= 80;
        if (need.length && !need.some(n => p.history.includes(n) || p.office === n) && !outsider) return `Needs experience as ${need.map(n => PO.office(n).name.toLowerCase()).join(' or ')} (or huge fame or prestige)`;
        if (s.stage !== 'adult') return 'Adults only';
        return '';
    };
    PO.fee = (id) => 500 * SCALE[id];
    PO.run = (s, id) => {
        const o = PO.office(id), p = PO.state(s);
        const block = PO.canRun(s, id);
        if (block) return fail('Can\'t run', block);
        if (s.cash < PO.fee(id)) return fail('Filing fee', `Getting on the ballot costs ${U.money(PO.fee(id))}.`);
        s.cash -= PO.fee(id);
        const base = 28 + UB.apt(s, 'politics') / 5 + s.fame / 6 + s.prestige / 10 + (UB.has(s, 'charmer') ? 4 : 0) + (UB.has(s, 'leader') ? 3 : 0) + (p.office ? p.approval / 10 : 0);
        p.campaign = { office: id, months: id === 'president' ? 12 : id === 'council' ? 4 : 6, poll: Math.round(U.clamp(base, 15, 55)), opp: U.randInt(40, 50), funds: 0, opponent: U.pick(D.NAMES.last) };
        G.note(`${o.icon} You're running for ${o.name.toLowerCase()}!`, `Election in ${p.campaign.months} months. Polls: you ${p.campaign.poll}% vs. ${p.campaign.opponent} ${p.campaign.opp}%. Campaign moves are in the Work tab (${PO.MOVES} a month).`, 'good');
        return true;
    };
    PO.drop = (s) => { const p = PO.state(s); if (!p.campaign) return false; G.note('Campaign suspended', 'You dropped out of the race. Your volunteers took it hard.', 'info'); p.campaign = null; return true; };
    PO.adCost = (s) => 5000 * SCALE[PO.state(s).campaign.office];
    PO.campaign = (s, move) => {
        const p = PO.state(s), c = p.campaign, M = D.CAMPAIGN_MOVES[move];
        if (!c || !M) return false;
        if ((s.monthly.campaign || 0) >= PO.MOVES) return fail('Exhausted', `You've done ${PO.MOVES} campaign events this month.`);
        let cost = M.cost === 'scale' ? PO.adCost(s) : M.cost;
        if (cost) {
            const fromFunds = Math.min(c.funds, cost); c.funds -= fromFunds; cost -= fromFunds;
            if (cost > s.cash) { c.funds += fromFunds; return fail('Not enough money', `This costs ${U.money(cost + fromFunds)}. Hold a fundraiser.`); }
            s.cash -= cost;
        }
        s.monthly.campaign = (s.monthly.campaign || 0) + 1;
        const big = SCALE[c.office] >= 25 ? 0.7 : 1; // big races move slower
        let gain = M.poll ? U.rand(M.poll[0], M.poll[1]) * big : 0;
        let text = M.desc;
        if (move === 'fundraise') {
            const raised = Math.round(2500 * SCALE[c.office] * (1 + s.prestige / 40 + BG.creative.connections(s) / 30) * U.rand(0.6, 1.4) / 100) * 100;
            c.funds += raised; text = `Donors chipped in ${U.money(raised)} (campaign funds: ${U.money(c.funds)}).`;
        }
        if (move === 'debate') {
            const skill = UB.apt(s, 'politics') + (s.wisdom || 0) / 2 + (UB.has(s, 'charmer') ? 15 : 0) + U.gauss() * 25;
            gain = U.clamp(skill / 12 - 2, -4, 7) * big;
            text = gain > 3 ? 'You owned the stage. Your best line is everywhere.' : gain > 0 ? 'A solid night. No knockouts, no disasters.' : `${c.opponent} landed a zinger you'll hear in your sleep.`;
        }
        if (move === 'endorse') gain = U.rand(0, 2 + s.prestige / 20) * big;
        if (move === 'townhall' && U.chance(M.risk - (s.wisdom || 0) / 600)) { gain = -3; text = 'A heckler got under your skin on camera. The clip is not flattering.'; }
        if (move === 'doors') { G.adjust(s, 'socialLife', 4); UB.addApt(s, 'politics', 0.5); }
        c.poll = Math.round(U.clamp(c.poll + gain, 1, 90) * 10) / 10;
        G.note(`${M.icon} ${M.name}`, `${text}${gain ? ` (${gain > 0 ? '+' : ''}${gain.toFixed(1)} in the polls)` : ''}`, gain < 0 ? 'bad' : 'good');
        return true;
    };
    function election(s) {
        const p = PO.state(s), c = p.campaign, o = PO.office(c.office);
        const share = c.poll / (c.poll + c.opp) + U.gauss() * 0.035;
        p.campaign = null;
        const pct = Math.round(share * 1000) / 10;
        if (share > 0.5) {
            if (p.office && p.office !== o.id) p.history.push(p.office);
            const wasFull = p.office && !PO.office(p.office).part;
            p.office = o.id; p.termEnd = s.month + o.term; p.approval = 55 + Math.round((share - 0.5) * 60);
            if (!o.part) {
                if (!wasFull) s.prevCareer = { income: s.income, job: s.job };
                if (s.profession) s.profession = null;
                s.income = o.pay; s.previousIncome = o.pay; s.unemployedMonths = 0; s.jobOffers = [];
                s.job = { title: o.name, mode: 'onsite', happinessMod: -1 };
            }
            UB.addApt(s, 'politics', 6);
            G.adjust(s, 'happiness', 15); G.adjust(s, 'prestige', 5);
            G.unlock(s, 'elected'); if (o.id === 'president') G.unlock(s, 'president');
            G.note(`🎉 ${o.icon} You won! ${pct}%`, `You're the new ${o.name.toLowerCase()} for ${o.voters}. ${o.part ? `Part-time: ${U.money(o.pay)}/mo on top of your job.` : `Full-time: ${U.money(o.pay)}/mo.`} Govern from the Work tab. Watch your security: public office makes you a target.`, 'good');
        } else {
            G.adjust(s, 'happiness', -12);
            UB.addWisdom(s, 2);
            G.note(`🗳️ You lost: ${pct}%`, `${c.opponent} won the race for ${o.name.toLowerCase()}. Concession speeches are character-building. (-12 happiness)`, 'bad');
            if (p.office && PO.office(p.office) && !PO.office(p.office).part && p.office === o.id) PO.leaveOffice(s, true);
        }
    }

    // ---- Governing ---------------------------------------------------------------------------------
    PO.leaveOffice = (s, lost) => {
        const p = PO.state(s);
        if (!p.office) return false;
        const o = PO.office(p.office);
        p.history.push(p.office); p.office = null;
        if (!o.part) { s.income = 0; s.unemployedMonths = 1; s.job = { title: 'Job hunting', mode: 'onsite', happinessMod: 0 }; }
        G.note(`${o.icon} Out of office`, lost ? 'Your term is over. You\'re a private citizen again.' : `You stepped down as ${o.name.toLowerCase()}.`, 'info');
        return true;
    };
    PO.govern = (s, move, arg) => {
        const p = PO.state(s);
        if (!p.office) return false;
        if ((s.monthly.campaign || 0) >= PO.MOVES) return fail('Busy month', `You've used your ${PO.MOVES} moves in office this month.`);
        if (move === 'outreach') {
            s.monthly.campaign = (s.monthly.campaign || 0) + 1;
            const g = Math.round(U.rand(1, 4) + UB.apt(s, 'politics') / 40 + (UB.has(s, 'charmer') ? 1 : 0));
            p.approval = U.clamp(p.approval + g, 0, 100);
            return G.note('🤝 Constituent outreach', `${U.pick(['You fixed a pothole problem that was 6 years old.', 'You visited every senior center in the district.', 'You held office hours until the last person was heard.'])} (+${g} approval)`, 'good') || true;
        }
        if (move === 'press') {
            // Steer the news toward (or against) a sector: your businesses, your stocks, everyone's jobs feel it.
            const [dir, sector] = (arg || '').split(':');
            const bs = D.BIZ_SECTORS[sector], ms = D.SECTORS[sector];
            if (!bs && !ms) return false;
            s.monthly.campaign = (s.monthly.campaign || 0) + 1;
            const up = dir === 'up', w = POWER[p.office];
            if (bs) s.bizNews.push({ sector, title: `${up ? '📈' : '📉'} ${PO.office(p.office).name} ${up ? 'champions' : 'blasts'} ${bs.name.toLowerCase()}`, mult: up ? 1 + 0.12 * w : 1 - 0.12 * w, months: 4 });
            if (ms) s.sectorMomentum[sector] = (s.sectorMomentum[sector] || 0) + (up ? 0.05 : -0.05) * w;
            const conflict = up && ((bs && s.businesses.some(b => D.BUSINESSES[b.id].sector === sector)) || (ms && R.stockValue(s) > 0));
            if (conflict && U.chance(0.15)) { p.approval = U.clamp(p.approval - 8, 0, 100); G.note('🗞️ Conflict of interest?', 'Reporters noticed you own a piece of the industry you just praised. (-8 approval)', 'bad'); }
            return G.note('🎙️ Press conference', `The news cycle followed your lead: ${(bs || ms).name.toLowerCase()} ${up ? 'got a boost' : 'took a hit'}.`, 'info') || true;
        }
        if (move === 'law') {
            const L = D.POLICIES[arg];
            if (!L) return false;
            if ((s.laws || []).includes(arg)) return fail('Already law', `${L.name} already passed.`);
            if (s.month - p.lastLaw < 6) return fail('Too soon', 'Building a coalition takes time: one bill every 6 months.');
            s.monthly.campaign = (s.monthly.campaign || 0) + 1;
            p.lastLaw = s.month;
            const odds = U.clamp(POWER[p.office] * (p.approval / 70) + UB.apt(s, 'politics') / 300 + (UB.has(s, 'leader') ? 0.05 : 0), 0.05, 0.92);
            if (!U.chance(odds)) { p.approval = U.clamp(p.approval - 2, 0, 100); return G.note(`${L.icon} ${L.name}: failed`, `It didn't get the votes. (Odds were ~${Math.round(odds * 100)}%. Higher approval and more powerful offices pass more.)`, 'bad') || true; }
            PO.enact(s, arg);
            return true;
        }
        return false;
    };
    PO.enact = (s, id) => {
        const L = D.POLICIES[id], p = PO.state(s);
        s.laws = [...(s.laws || []), id];
        p.approval = U.clamp(p.approval + L.approval, 0, 100);
        for (const [sec, v] of Object.entries(L.market || {})) s.sectorMomentum[sec] = (s.sectorMomentum[sec] || 0) + v;
        const ripple = [];
        // Your family's careers feel it.
        for (const c of s.children.filter(c => c.adult)) {
            const job = (c.adult.career || '').toLowerCase();
            let m = 1;
            if (L.lowPay && c.adult.income < 4000) m *= L.lowPay;
            if (id === 'health' && /nurs|doctor|medic|health/.test(job)) m *= 1.06;
            if (id === 'safety' && /police|officer|fire/.test(job)) m *= 1.08;
            if (id === 'techreg' && /develop|engineer|tech|software/.test(job)) m *= 0.97;
            if (id === 'arts' && /art|music|writ|design|actor/.test(job)) m *= 1.1;
            if (m !== 1) { c.adult.income = Math.round(c.adult.income * m); ripple.push(`${c.name} ${m > 1 ? 'got a raise' : 'took a pay cut'}`); }
        }
        const pj = s.partner && s.partner.job;
        if (pj && ((L.lowPay && pj.salary < 4000) || (id === 'health' && pj.field === 'health'))) { pj.salary = Math.round(pj.salary * 1.06); ripple.push(`${s.partner.name} got a raise`); }
        if (L.queer && R.isQueer(s)) { G.adjust(s, 'happiness', 12); ripple.push('it means a lot to you personally (+12 happiness)'); }
        G.unlock(s, 'lawmaker');
        G.note(`${L.icon} Signed into law: ${L.name}`, `${L.desc}${ripple.length ? ` Ripple effects: ${ripple.join(', ')}.` : ''} (+${L.approval} approval)`, 'good');
    };

    // ---- Laws in the economy ---------------------------------------------------------------------------
    const sectorMult = R.sectorMult;
    R.sectorMult = (s, sector) => (s.laws || []).reduce((m, id) => { const L = D.POLICIES[id]; return L.sector && L.sector.includes(sector) ? m * L.biz : m; }, sectorMult(s, sector));
    if (BG.venture && BG.venture.gross) {
        const gross = BG.venture.gross;
        BG.venture.gross = (v) => { const s = BG.state.current; let g = gross(v); for (const id of (s && s.laws) || []) { const L = D.POLICIES[id]; if (L.industry === v.industry) g *= L.industryMult || 1.12; } return Math.round(g); };
    }
    const passive = BG.creative.passive;
    BG.creative.passive = (s) => Math.round(passive(s) * ((s.laws || []).includes('arts') ? D.POLICIES.arts.creative : 1));
    const bias = R.bias;
    R.bias = (s) => Math.min(1, bias(s) + ((s.laws || []).includes('equality') ? 0.03 : 0));

    // ---- Monthly ----------------------------------------------------------------------------------------
    PO.tick = (s) => {
        const p = s.politics;
        if (!p) return;
        const c = p.campaign;
        if (c) {
            c.opp = Math.round(U.clamp(c.opp + U.rand(-0.5, 1.6), 20, 80) * 10) / 10;
            if (U.chance(0.08)) { const good = U.chance(0.5); c.poll = U.clamp(c.poll + (good ? 3 : -3), 1, 90); G.note(good ? '📰 Good press' : '📰 Bad press', good ? `A local paper endorsed you over ${c.opponent}. (+3)` : `An old post of yours resurfaced. (-3)`, good ? 'good' : 'bad'); }
            if (--c.months <= 0) election(s);
        }
        if (p.office) {
            const o = PO.office(p.office);
            p.approval = U.clamp(p.approval + (50 - p.approval) * 0.03 - 0.3, 0, 100);
            if (U.chance(0.015 * (1.2 - (s.wisdom || 0) / 120))) { p.approval = U.clamp(p.approval - 10, 0, 100); G.note('🗞️ Scandal', U.pick(['A staffer leaked your group chat.', 'Your expense report included a very expensive dinner.', 'You were caught on a hot mic.']) + ' (-10 approval)', 'bad'); }
            if (s.economy < 35 && U.chance(0.2)) p.approval = U.clamp(p.approval - 1, 0, 100); // voters blame whoever is in charge
            if (p.approval < 18 && U.chance(0.1)) { G.note('📉 Pressured to resign', `With ${Math.round(p.approval)}% approval, your own allies asked you to step down. You did.`, 'bad'); PO.leaveOffice(s); return; }
            if (o.part) s.cash += 0; // paid through the budget
            if (s.month >= p.termEnd && !p.campaign) {
                p.campaign = { office: o.id, months: 3, poll: Math.round(p.approval * 0.9), opp: U.randInt(38, 48), funds: 0, opponent: U.pick(D.NAMES.last), reelect: true };
                G.note(`${o.icon} Re-election`, `Your term is ending. Election in 3 months. Polls start near your approval (${Math.round(p.approval)}%).`, 'info');
            }
        }
    };
    const budget = R.budget;
    R.budget = (s) => {
        const b = budget(s);
        const p = s.politics;
        if (p && p.office && PO.office(p.office).part && s.stage === 'adult') { const pay = PO.office(p.office).pay; b.lines.push({ key: 'office', label: `${PO.office(p.office).icon} ${PO.office(p.office).name} stipend`, amount: pay, taxable: true }); b.toCash += pay; b.net += pay; }
        return b;
    };
    const stress = BG.legacy.stressSources;
    BG.legacy.stressSources = (s) => { const out = stress(s), p = s.politics; if (p && p.campaign) out.push(['🗳️ Campaigning', 12]); if (p && p.office) out.push([`🏛️ ${PO.office(p.office).name}`, PO.office(p.office).part ? 6 : 14]); return out; };
    const status = R.statusSources;
    R.statusSources = (s) => { const out = status(s), p = s.politics; if (p && p.office) out.push([`🏛️ ${PO.office(p.office).name}`, { council: 2, state: 4, mayor: 6, congress: 8, governor: 12, senator: 12, president: 25 }[p.office]]); return out; };
})(window.BG = window.BG || {});
