/* High society: exclusive clubs that invite you as your net worth climbs, philanthropy
   (donations, naming gifts, donor-advised funds, charitable trusts, pledges) and the prestige meter. */
(function (BG) {
    const D = BG.data, R = BG.rules, U = BG.util, G = BG.game;
    const SO = BG.society = {};
    const fail = (title, text) => { G.note(title, text, 'bad'); return false; };

    // ---- Household staff ---------------------------------------------------------------
    // Your highest club decides the best staff you can hire. Leave the club and they stay, at 150% pay.
    SO.clubRank = (id) => Object.keys(D.ELITE_CLUBS).indexOf(id);
    SO.topLevel = (s) => {
        const ranks = s.memberships.map(SO.clubRank).filter(r => r >= 0);
        if (!ranks.length) return -1;
        const n = Object.keys(D.ELITE_CLUBS).length;
        return Math.min(4, Math.floor(Math.max(...ranks) * 5 / n));
    };
    // Tutors are found by reputation and money, not only club referrals: the ultra-wealthy get the best.
    SO.wealthLevel = (s) => {
        const nw = R.netWorth(s), p = s.prestige || 0;
        const byNW = nw >= 500e6 ? 4 : nw >= 100e6 ? 3 : nw >= 20e6 ? 2 : nw >= 5e6 ? 1 : nw >= 1e6 ? 0 : -1;
        const byP = p >= 85 ? 4 : p >= 70 ? 3 : p >= 55 ? 2 : p >= 40 ? 1 : p >= 25 ? 0 : -1;
        return Math.max(byNW, byP);
    };
    SO.staffLevel = (s, kind) => (kind === 'tutor' ? Math.max(SO.topLevel(s), SO.wealthLevel(s)) : SO.topLevel(s));
    SO.tutorKids = (s) => R.childrenHome(s).filter(c => c.age >= 5 && c.age <= 17);
    SO.staffCost = (s, kind) => {
        const st = s.staff && s.staff[kind];
        if (!st) return 0;
        const base = D.STAFF[kind].cost[st.level];
        return SO.staffLevel(s, kind) >= st.level ? base : Math.round(base * 1.5);
    };
    SO.hireStaff = (s, kind) => {
        const S = D.STAFF[kind], lvl = SO.staffLevel(s, kind);
        if (!S) return false;
        if (lvl < 0) return fail('Members only', kind === 'tutor' ? 'Elite tutors work by referral. Join a high-society club, or build your net worth ($1M+) or prestige (25%+).' : 'Agencies for household staff work by referral. Join any high-society club first.');
        if (S.kidsOnly && !SO.tutorKids(s).length) return fail('No students', 'A tutor needs a school-age kid (5-17) living with you.');
        s.staff = s.staff || {};
        const cur = s.staff[kind];
        if (cur && cur.level >= lvl) return fail('Already the best you can get', `${cur.name} is as good as your ${kind === 'tutor' ? 'money and reputation' : 'club connections'} can find.`);
        s.staff[kind] = { name: U.pick(D.STAFF_NAMES), level: lvl, months: 0 };
        G.note(`${S.icon} ${cur ? 'Upgraded your' : 'Hired a'} ${S.name.toLowerCase()}`, `${s.staff[kind].name}, a ${D.STAFF_LEVELS[lvl].toLowerCase()} ${S.name.toLowerCase()}, starts Monday. ${U.money(S.cost[lvl])}/mo.`, 'good');
        return true;
    };
    SO.fireStaff = (s, kind) => {
        if (!s.staff || !s.staff[kind]) return false;
        G.note(`${D.STAFF[kind].icon} Goodbye`, `${s.staff[kind].name} packed up. The house feels a little more chaotic already.`, 'info');
        delete s.staff[kind];
        return true;
    };
    function tickStaff(s) {
        const st = s.staff || {};
        const b = st.butler, n = st.nanny;
        if (b) {
            b.months++;
            G.adjust(s, 'happiness', D.STAFF.butler.happy[b.level]);
            G.adjust(s, 'socialLife', D.STAFF.butler.social[b.level]);
            if (s.partner && s.partner.status !== 'seeing') G.adjustPartner(s, D.STAFF.butler.partner[b.level]);
            if (U.chance(0.06)) G.note('🤵 ' + b.name, U.pick(['Your dinner party went flawlessly. Guests are still talking about the dessert.', 'Somehow your dry cleaning is always ready before you need it.', 'They remembered your partner\'s birthday before you did.', 'A surprise guest arrived and the house was spotless within ten minutes.']), 'good');
        }
        if (st.tutor) {
            st.tutor.months++;
            if (!SO.tutorKids(s).length) { G.note('👩‍🏫 Tutor', `${st.tutor.name} has no school-age students left, so you let them go with a glowing reference.`, 'info'); delete st.tutor; }
            else if (U.chance(0.06)) G.note('👩‍🏫 ' + st.tutor.name, `${U.pick(SO.tutorKids(s)).name} ${U.pick(['finally gets fractions.', 'aced the science test.', 'wrote an essay the teacher read to the class.', 'jumped two reading levels.'])}`, 'good');
        }
        if (n) {
            n.months++;
            const kids = R.childrenHome(s).filter(c => c.age < 18);
            if (kids.length) {
                G.adjust(s, 'happiness', D.STAFF.nanny.happy[n.level]);
                G.adjust(s, 'familyHappiness', D.STAFF.nanny.family[n.level]);
                kids.forEach(c => { c.happiness = U.clamp(c.happiness + D.STAFF.nanny.kids[n.level], 0, 100); });
                if (s.partner && s.partner.status !== 'seeing') G.adjustPartner(s, D.STAFF.nanny.partner[n.level]);
                if (U.chance(0.06)) G.note('🧑‍🍼 ' + n.name, U.pick([`${U.pick(kids).name} aced a test after a month of homework help.`, 'The kids begged to stay up "just five more minutes" with the nanny. Rude.', 'Bedtime took 10 minutes instead of 90. Miracle.']), 'good');
            } else if (n.months % 6 === 1) G.note('🧑‍🍼 Nanny', `${n.name} is on payroll with no kids at home to look after.`, 'info');
        }
    }

    SO.lastName = (s) => (s.player && s.player.last) || 'Rivera';
    // Prestige from a gift grows with the log of its size: $5k = 3, $50k = 6, $1M = 10, $100M = 16.
    SO.giftPrestige = (amount) => Math.max(1, Math.round(3 * Math.log10(Math.max(500, amount) / 500)));
    SO.hasPerk = (s, perk) => s.memberships.some(id => D.ELITE_CLUBS[id] && D.ELITE_CLUBS[id].perks.includes(perk));

    // ---- Clubs ---------------------------------------------------------------------
    SO.join = (s, id) => {
        const c = D.ELITE_CLUBS[id];
        if (!c || s.memberships.includes(id)) return false;
        if (!s.eliteInvites.includes(id)) return fail('Members only', 'You need an invitation first.');
        if (s.cash < c.join) return fail('Initiation fee', `${c.name} asks for a ${U.money(c.join)} initiation fee.`);
        s.cash -= c.join;
        s.memberships.push(id);
        G.adjust(s, 'prestige', c.prestige);
        G.adjust(s, 'happiness', 8);
        G.note(`${c.icon} Welcome to ${c.name}`, `You're a member. ${U.money(c.monthly)}/mo dues. (+${c.prestige} prestige)`, 'good');
        return true;
    };
    // Leaving a club you've outgrown (you're far richer than its members, or you belong to a fancier club)
    // costs little or nothing: people assume you moved up. Leaving one at your level makes people talk.
    SO.leaveCost = (s, id) => {
        const c = D.ELITE_CLUBS[id], full = Math.ceil(c.prestige / 2);
        const higher = s.memberships.some(x => x !== id && D.ELITE_CLUBS[x] && D.ELITE_CLUBS[x].minNW > c.minNW);
        const outgrown = U.clamp(Math.log10(Math.max(1, R.netWorth(s)) / c.minNW), 0, 1); // 0 at the club's level, 1 at 10x
        const mult = higher ? 0 : 1 - outgrown;
        return { cost: Math.round(full * mult), full, higher, outgrown: mult < 0.5 };
    };
    SO.leave = (s, id) => {
        if (!s.memberships.includes(id)) return false;
        const lc = SO.leaveCost(s, id), c = D.ELITE_CLUBS[id];
        s.memberships = s.memberships.filter(x => x !== id);
        if (lc.cost) G.adjust(s, 'prestige', -lc.cost);
        // Clubs you outgrew still count a little toward your standing ("a former member of...").
        if (lc.outgrown) { s.clubAlumni = s.clubAlumni || []; if (!s.clubAlumni.includes(id)) s.clubAlumni.push(id); }
        G.note('Membership cancelled', lc.cost ? `You left ${c.name}. People talked. (-${lc.cost} prestige)` : `You left ${c.name}. Nobody blinked: everyone assumes you've moved on to bigger things.`, 'info');
        return true;
    };

    // ---- Giving --------------------------------------------------------------------
    function give(s, amount, cause, fromDaf) {
        if (fromDaf) s.daf -= amount;
        else { s.cash -= amount; s.taxYear.donations += amount; }
        s.totalDonated += amount;
        if (cause === 'lgbtq' && BG.rules.isQueer(s)) G.adjust(s, 'happiness', 5);
    }
    SO.donate = (s, amount, cause) => {
        amount = Math.floor(amount);
        if (!(amount >= 10)) return fail('Enter an amount', 'Donations start at $10.');
        if (!D.CAUSES[cause]) return false;
        const useDaf = s.daf >= amount;
        if (!useDaf && s.cash < amount) return fail('Not enough cash', `You have ${U.money(s.cash)}.`);
        give(s, amount, cause, useDaf);
        const pr = amount >= 1000 ? SO.giftPrestige(amount) : 0;
        G.adjust(s, 'prestige', pr);
        G.adjust(s, 'happiness', Math.min(15, 3 + pr));
        G.note('Donation 💝', `You gave ${U.money(amount)} to ${D.CAUSES[cause]}${useDaf ? ' from your donor-advised fund' : ' (tax-deductible)'}.${pr ? ` (+${pr} prestige)` : ''}`, 'good');
        return true;
    };
    SO.nameGift = (s, id, cause) => {
        const n = D.NAMING[id];
        if (!n || !D.CAUSES[cause]) return false;
        const fromDaf = Math.min(s.daf, n.cost), fromCash = n.cost - fromDaf;
        if (s.cash < fromCash) return fail('Not enough cash', `${n.name} costs ${U.money(n.cost)}${s.daf ? ` (${U.money(s.daf)} can come from your donor-advised fund)` : ''}.`);
        s.daf -= fromDaf;
        s.cash -= fromCash;
        s.taxYear.donations += fromCash;
        s.totalDonated += n.cost;
        const label = n.label(SO.lastName(s));
        s.namedThings.push({ id: U.uid(), kind: id, label, cause, month: s.month, expires: s.month + n.years * 12 });
        if (id === 'bench') G.unlock(s, 'bench');
        if (id === 'stadium') G.unlock(s, 'stadium');
        G.adjust(s, 'prestige', n.prestige);
        G.adjust(s, 'happiness', Math.min(25, 5 + n.prestige));
        G.note(`${n.icon} ${label}`, `Your name is on it for the next ${n.years} years, supporting ${D.CAUSES[cause]}. A ribbon was cut. Someone gave a speech about you. (+${n.prestige} prestige)`, 'good');
        return true;
    };
    // Renewing costs the full gift again, and can be done in the last 2 years.
    SO.renewName = (s, uid) => {
        const t = s.namedThings.find(x => x.id === uid);
        if (!t) return false;
        const n = D.NAMING[t.kind];
        if (t.expires - s.month > 24) return fail('Not yet', 'Renewals open in the last 2 years of the naming term.');
        const fromDaf = Math.min(s.daf, n.cost), fromCash = n.cost - fromDaf;
        if (s.cash < fromCash) return fail('Not enough cash', `Renewing costs ${U.money(n.cost)}.`);
        s.daf -= fromDaf; s.cash -= fromCash;
        s.taxYear.donations += fromCash; s.totalDonated += n.cost;
        t.expires += n.years * 12;
        G.adjust(s, 'prestige', Math.ceil(n.prestige / 2));
        G.note(`${n.icon} Renewed`, `"${t.label}" stays up for another ${n.years} years. (+${Math.ceil(n.prestige / 2)} prestige)`, 'good');
        return true;
    };
    function tickNames(s) {
        for (const t of [...s.namedThings]) {
            const n = (BG.giving && BG.giving.specOf(s, t)) || D.NAMING[t.kind], left = t.expires - s.month, pr = t.prestige || n.prestige;
            if (left === 12) G.note(`${n.icon} Naming term ending`, `"${t.label}" comes down in a year unless you renew it (from ${U.money(BG.giving ? BG.giving.renewQuote(s, t).cost : n.cost)}, Society tab).`, 'info');
            if (left <= 0) {
                s.namedThings = s.namedThings.filter(x => x !== t);
                G.adjust(s, 'prestige', -Math.ceil(pr / 2));
                G.adjust(s, 'happiness', -3);
                G.note(`${n.icon} Your name came down`, `After ${t.years || n.years} years, "${t.label}" was taken down${t.kind === 'stadium' ? ' and the naming rights went to a phone company' : t.kind === 'bench' ? ' and a new plaque went up for someone else' : ''}. Nothing lasts forever. (-${Math.ceil(pr / 2)} prestige)`, 'bad');
            }
        }
    }
    // Donor-advised fund: the deduction happens now, the giving happens whenever you like.
    SO.fundDaf = (s, amount) => {
        amount = Math.floor(amount);
        if (!(amount >= 5000)) return fail('Minimum $5,000', 'Donor-advised funds start at $5,000.');
        if (s.cash < amount) return fail('Not enough cash', `You have ${U.money(s.cash)}.`);
        s.cash -= amount; s.daf += amount; s.taxYear.donations += amount;
        G.note('Donor-advised fund 🗂️', `${U.money(amount)} moved into your DAF. You get the tax deduction this year and can grant it to causes later. The money is no longer yours to spend.`, 'info');
        return true;
    };
    // Charitable remainder trust: pays you 5% a year for life; the rest goes to charity when you die.
    SO.trust = (s, amount) => {
        amount = Math.floor(amount);
        if (!(amount >= 100000)) return fail('Minimum $100,000', 'Charitable remainder trusts start at $100,000.');
        if (s.cash < amount) return fail('Not enough cash', `You have ${U.money(s.cash)}.`);
        s.cash -= amount;
        const payout = Math.round(amount * 0.05 / 12);
        const deduction = Math.round(amount * 0.3);
        s.trusts.push({ amount, payout, month: s.month });
        s.taxYear.donations += deduction;
        G.adjust(s, 'prestige', 3);
        G.note('Charitable trust 🏛️', `${U.money(amount)} went into a charitable remainder trust. It pays you ${U.money(payout)}/mo for life, you deduct ${U.money(deduction)} now, and charity gets the rest at the end. (+3 prestige)`, 'good');
        return true;
    };
    // A pledge to give at death: no deduction now, money stays yours, prestige now.
    // Pledged % of your estate today, in dollars (it moves with your net worth).
    SO.pledgeValue = (s) => s.pledge ? Math.max(0, Math.round(R.netWorth(s) * D.PLEDGES[s.pledge].pct)) : 0;
    SO.pledgeCooldown = (s) => s.pledgeMonth !== undefined && s.month - s.pledgeMonth < 12 ? 12 - (s.month - s.pledgeMonth) : 0;
    // How the family takes it: kids old enough to understand, and grown kids most of all.
    function familyReaction(s, from, to) {
        const lines = [];
        if (to - from >= 0.4) {
            const upset = s.children.filter(c => c.age >= 12 && (!c.adult || c.adult.tier <= 1) && U.chance(c.adult && c.adult.tier === 0 ? 0.7 : 0.3));
            if (upset.length) { G.adjust(s, 'familyHappiness', -6 * upset.length); upset.forEach(c => { if (c.age < 18) c.happiness = U.clamp(c.happiness - 8, 0, 100); }); lines.push(`${upset.map(c => c.name).join(' and ')} ${upset.length > 1 ? 'were' : 'was'} hurt: "So we get nothing?" (-${6 * upset.length} family)`); }
            else if (s.children.length) lines.push('Your kids took it well. They\'re proud of you.');
            if (s.partner && s.partner.status === 'married' && ['Practical', 'Ambitious'].includes(s.partner.trait) && U.chance(0.5)) { G.adjustPartner(s, -6); lines.push(`${s.partner.name} wishes you'd talked to them first. (-6 relationship)`); }
        }
        return lines;
    }
    SO.pledge = (s, id) => {
        const p = D.PLEDGES[id];
        if (!p) return false;
        if (p.minNW && R.netWorth(s) < p.minNW) return fail('Not yet', `This pledge is for people worth ${U.money(p.minNW)}+.`);
        const prev = s.pledge && D.PLEDGES[s.pledge];
        if (s.pledge === id) return false;
        const wait = SO.pledgeCooldown(s);
        if (wait && prev && p.pct < prev.pct) return fail('Too soon', `Changing your pledge again so soon would look flaky. Wait ${wait} more month${wait > 1 ? 's' : ''} before lowering it.`);
        const from = prev ? prev.pct : 0;
        s.pledge = id; s.pledgeMonth = s.month; s.pledgeNW = R.netWorth(s);
        if (p.pct >= 0.5) G.unlock(s, 'pledger');
        if (prev && p.pct < prev.pct) {
            // Scaling back: keep the new pledge's prestige, lose some face.
            const drop = prev.prestige - p.prestige + 5;
            G.adjust(s, 'prestige', -drop);
            G.note('Pledge scaled back', `You lowered your pledge from ${Math.round(prev.pct * 100)}% to ${Math.round(p.pct * 100)}% (about ${U.money(SO.pledgeValue(s))} today). People noticed, but it beats backing out entirely. (-${drop} prestige)`, 'info');
            return true;
        }
        G.adjust(s, 'prestige', p.prestige - (prev ? prev.prestige : 0));
        const lines = familyReaction(s, from, p.pct);
        G.note('Pledge signed ✍️', `You publicly pledged ${Math.round(p.pct * 100)}% of your estate. At today's net worth that's about ${U.money(SO.pledgeValue(s))}, but it's a percentage, so it grows and shrinks with your fortune. The money stays yours while you live. ${lines.join(' ')}`, 'good');
        return true;
    };
    SO.revokePledge = (s) => {
        if (!s.pledge) return false;
        const big = D.PLEDGES[s.pledge].pct >= 0.5;
        s.pledge = null; s.pledgeMonth = s.month;
        G.adjust(s, 'prestige', big ? -25 : -12);
        G.adjust(s, 'happiness', -5);
        G.note('Pledge withdrawn', big ? 'The papers noticed. "Billionaire backs out." (-25 prestige)' : 'A few people noticed. (-12 prestige)', 'bad');
        return true;
    };
    // Monthly: ongoing effects, and a nudge when your fortune has changed a lot since you pledged.
    function tickPledge(s) {
        const p = s.pledge && D.PLEDGES[s.pledge];
        if (!p) return;
        if (p.pct >= 0.5) G.adjust(s, 'socialLife', 2);
        if (p.pct >= 0.99) G.adjust(s, 'happiness', 2);
        if (p.pct >= 0.5) R.childrenHome(s).forEach(c => { if (c.skills) c.skills.drive = U.clamp(c.skills.drive + 0.15, 0, 100); });
        const nw = R.netWorth(s), base = s.pledgeNW || nw;
        if (s.month % 12 === 0 && base > 0 && (nw > base * 2 || nw < base * 0.5)) {
            G.note('✍️ Your pledge has changed size', `When you pledged, ${Math.round(p.pct * 100)}% of your estate was about ${U.money(base * p.pct)}. Now it's about ${U.money(nw * p.pct)}. You can raise or lower it on the Society tab (once a year).`, 'info');
            s.pledgeNW = nw;
        }
    }

    // ---- Monthly ------------------------------------------------------------------
    SO.tip = (s, title = 'Overheard at the club 🤫', right = 0.8) => {
        const sector = U.pick(Object.keys(D.SECTORS)), up = U.chance(0.5), correct = U.chance(right);
        s.sectorMomentum[sector] = (up === correct ? 1 : -1) * U.rand(0.03, 0.06);
        G.note(title, `Someone with very good shoes said ${D.SECTORS[sector].name.toLowerCase()} is about to ${up ? 'take off' : 'tank'}. Rumor or real?`, 'info');
    };
    SO.tick = (s) => {
        tickNames(s);
        tickPledge(s);
        tickStaff(s);
        if (SO.hasPerk(s, 'fame')) G.adjust(s, 'fame', 1);
        const nw = R.netWorth(s);
        for (const [id, c] of Object.entries(D.ELITE_CLUBS)) {
            if (nw >= c.minNW && !s.eliteInvites.includes(id)) {
                s.eliteInvites.push(id);
                G.prompt(s, 'elite-invite', { clubId: id, host: U.pick(D.HOSTS) }, `elite-${id}`);
                break; // one invitation a month
            }
        }
        let happy = 0, social = 0;
        for (const id of s.memberships) { const c = D.ELITE_CLUBS[id]; if (c) { happy += c.happy; social += c.social; } }
        happy += R.bankTier(s).concierge || 0;
        if (happy) G.adjust(s, 'happiness', happy);
        if (social) G.adjust(s, 'socialLife', social);

        // Tips overheard at the club are right about 80% of the time.
        if ((SO.hasPerk(s, 'tips') || (BG.groups.has(s, 'tasting') && U.chance(0.3))) && U.chance(0.3)) SO.tip(s, 'Overheard at the club 🤫');
        if (SO.hasPerk(s, 'jobs') && s.income > 0 && !s.venture && U.chance(0.04)) {
            const salary = Math.round(s.income * U.rand(1.15, 1.4) / 50) * 50;
            G.prompt(s, 'job-offer', { title: U.pick(['Director of Strategy', 'VP of Operations', 'Managing Director', 'Chief of Staff']), salary, mode: U.pick(['hybrid', 'onsite', 'remote']) }, 'job-offer');
        }
        if (s.memberships.length && U.chance(0.1)) {
            const r = Math.random();
            if (r < 0.4) {
                const ask = Math.round(Math.max(500, nw * 0.002) / 100) * 100;
                if (s.cash >= ask) {
                    s.cash -= ask; s.taxYear.donations += ask; s.totalDonated += ask;
                    G.adjust(s, 'prestige', 2);
                    G.note('Charity gala 🎟️', `Black-tie gala at the club. Everyone was watching who gave what. You gave ${U.money(ask)} (deductible). (+2 prestige)`, 'info');
                }
            } else if (r < 0.65 && s.identity.ethnicity && !['none', 'white'].includes(s.identity.ethnicity)) {
                G.adjust(s, 'happiness', -6);
                G.note('Mistaken for staff 🍽️', 'At the club, a member handed you their empty glass. You are a member. (-6 happiness)', 'bad');
            } else {
                G.adjust(s, 'socialLife', 5);
                G.note('Club gossip 🍸', 'You spent the evening hearing who is divorcing whom and who lost money on a yacht. (+5 social)', 'info');
            }
        }

        // Prestige drifts down unless you keep showing up; it lifts your mood a little.
        const floor = s.memberships.reduce((a, id) => a + D.ELITE_CLUBS[id].prestige, 0) + (s.clubAlumni || []).filter(id => !s.memberships.includes(id) && D.ELITE_CLUBS[id]).reduce((a, id) => a + Math.ceil(D.ELITE_CLUBS[id].prestige / 2), 0) + s.namedThings.reduce((a, n) => a + Math.ceil((n.prestige || (D.NAMING[n.kind] || { prestige: 2 }).prestige) / 2), 0) + (s.pledge ? D.PLEDGES[s.pledge].prestige : 0);
        if (s.prestige > Math.min(100, floor)) G.adjust(s, 'prestige', -1);
        if (s.prestige > R.prestigeCap(s)) G.adjust(s, 'prestige', -2); // lost wealth, lost standing (slowly)
        else if (s.prestige < R.statusBonus(s)) s.prestige = Math.min(R.statusBonus(s), s.prestige + 1); // your title, companies and school earn respect over time
        if (s.prestige >= 25) G.adjust(s, 'happiness', Math.floor(s.prestige / 25));
    };
})(window.BG = window.BG || {});
