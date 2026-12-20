/* Later life and meeting families.
   OLD AGE: from about 78 (or earlier if your health is failing) you need care.
   - If you can afford it, you choose: stay home, a home aide, or assisted living.
   - If you can't, your grown kids decide, and how you raised them shows. Close kids take you into their
     home (you live with them, their spouse and your grandkids). Lukewarm kids chip in for a decent place.
     Kids you drifted from (or no kids at all) mean a cheap, understaffed nursing home.
   MEET THE FAMILY:
   - As a teen you can ask your crush out, and then meeting each other's parents is not optional.
   - As an adult, a serious partner may ask you to meet their family (you can say not yet).
   - Grown kids sometimes want you to meet the person they're seeing (also optional). */
(function (BG) {
    const D = BG.data, U = BG.util, G = BG.game, R = BG.rules, AK = BG.adultKids, T = BG.promptTypes, V = BG.views;
    const EC = BG.elder = {};
    const esc = U.esc, $ = U.money;
    const fail = (title, text) => { G.note(title, text, 'bad'); return false; };
    const age = (s) => U.age(s.month, s);
    const health = (s) => (BG.aging ? BG.aging.health(s) : 70);
    const grown = (s) => (s.children || []).filter(c => c.adult && c.age >= 18 && !c.relinquished);

    // ---- Care options -------------------------------------------------------------------------------
    D.CARE = {
        home: { icon: '🏠', name: 'Stay in your own home', cost: 0, happy: 0, death: 1.1, desc: 'Independent, but nobody is there if you fall.' },
        aide: { icon: '🧑‍⚕️', name: 'Home aide', cost: 3500, happy: 1, death: 0.95, desc: 'Someone comes in every day to help. You keep your own place.' },
        assisted: { icon: '🌷', name: 'Assisted living', cost: 5500, happy: 2, social: 2, death: 0.85, desc: 'A nice apartment in a community with nurses, meals and activities.' },
        withKid: { icon: '🏡', name: 'Living with family', cost: 0, happy: 3, social: 3, death: 0.9, desc: 'You moved in with one of your kids.' },
        nursing: { icon: '🏚️', name: 'Low-cost nursing home', cost: 0, happy: -3, social: -2, death: 1.15, desc: 'Understaffed, crowded, and the food is always cold.' }
    };
    EC.needsCare = (s) => !s.endless && (!s.stage || s.stage === 'adult') && (age(s) >= 78 || (age(s) >= 70 && health(s) < 40));
    EC.mode = (s) => (s.care && s.care.mode) || 'home';
    const monthlyCosts = (s) => -R.budget(s).lines.filter(l => l.amount < 0 && !/^care/.test(l.key)).reduce((a, l) => a + l.amount, 0);
    // Can you pay for a home aide for a couple of years yourself?
    EC.canAfford = (s) => s.cash + s.savings + R.netWorth(s) * 0.2 >= D.CARE.aide.cost * 24 || (s.income || 0) > D.CARE.aide.cost * 1.5;

    EC.set = (s, mode, kidId, quiet) => {
        const C = D.CARE[mode];
        if (!C) return false;
        if (mode === 'withKid') {
            const c = grown(s).find(k => k.id === kidId);
            if (!c) return false;
            s.care = { mode, kidId, since: s.month };
            if (!quiet) G.note(`🏡 You moved in with ${c.name}`, `${c.name} cleared out the spare room.${c.spouse ? ` ${c.spouse.name} helped carry your boxes.` : ''}${(c.kids || []).length ? ` ${c.kids[0].name} drew you a welcome sign.` : ''} Your rent is gone; you chip in for groceries.`, 'good');
        } else {
            if (C.cost && s.cash < C.cost) return fail('Not enough cash', `${C.name} costs ${$(C.cost)}/mo.`);
            s.care = { mode, since: s.month, paidBy: null };
            if (!quiet) G.note(`${C.icon} ${C.name}`, C.desc + (C.cost ? ` ${$(C.cost)}/mo.` : ''), 'info');
        }
        return true;
    };

    // When you can't afford care, your kids decide. How close you are is how you raised them.
    EC.kidsDecide = (s) => {
        const kids = grown(s).map(c => ({ c, n: AK ? AK.close(c) : 50 })).sort((a, b) => b.n - a.n);
        const best = kids[0];
        if (best && best.n >= 60) {
            EC.set(s, 'withKid', best.c.id, true);
            G.note(`🏡 ${best.c.name} took you in`, `You couldn't afford care on your own, so ${best.c.name} insisted you move in with ${U.pro(best.c).them}${best.c.spouse ? ` and ${best.c.spouse.name}` : ''}. "You took care of me. My turn."`, 'good');
            G.unlock(s, 'took-in');
            return 'withKid';
        }
        const payer = kids.find(k => k.n >= 35 && k.c.adult.income >= 6000);
        if (payer) {
            s.care = { mode: 'assisted', since: s.month, paidBy: payer.c.id };
            G.note(`🌷 ${payer.c.name} found you a place`, `${payer.c.name} pays for a decent assisted-living apartment. ${U.pf(payer.c, '{They} visit{s} when {they} can.')} It's not home, but it's clean and kind.`, 'info');
            return 'assisted';
        }
        s.care = { mode: 'nursing', since: s.month, paidBy: kids.length ? 'kids' : 'state' };
        G.note('🏚️ A nursing home', kids.length ? `None of your kids would take you in. ${kids[0].c.name} signed the papers for the cheapest nursing home in the county and didn't stay long. You raised them; this is what they remember.` : 'With no money and no family to help, the state placed you in a crowded nursing home.', 'bad');
        return 'nursing';
    };

    // ---- Monthly ------------------------------------------------------------------------------------
    EC.tick = (s) => {
        if (!EC.needsCare(s)) return;
        const mode = EC.mode(s), C = D.CARE[mode];
        if (!s.care) {
            if (EC.canAfford(s)) G.prompt(s, 'care-choice', {}, 'care-choice');
            else EC.kidsDecide(s);
            return;
        }
        // Can't pay any more for a care plan you're paying for yourself.
        if (C.cost && !s.care.paidBy && s.cash < 0) { G.note('Care you can\'t afford', `You can't keep paying for ${C.name.toLowerCase()}.`, 'bad'); s.care = null; EC.kidsDecide(s); return; }
        if (C.happy) G.adjust(s, 'happiness', C.happy);
        if (C.social) G.adjust(s, 'socialLife', C.social);
        if (mode === 'home' && U.chance(0.03 + Math.max(0, 50 - health(s)) / 1000)) {
            s.cash -= 3000; G.adjust(s, 'happiness', -8);
            G.note('🩹 You fell', 'You fell at home and lay there for hours before a neighbor heard you. The ER bill was $3,000. Maybe it\'s time for help. (-8 happiness)', 'bad');
            if (EC.canAfford(s)) G.prompt(s, 'care-choice', {}, 'care-choice'); else EC.kidsDecide(s);
        }
        if (mode === 'withKid') {
            const c = grown(s).find(k => k.id === s.care.kidId);
            if (!c) { s.care = null; return; }
            if (AK) { c.lastTouch = s.month; if (U.chance(0.3)) c.close = Math.min(100, (c.close || 50) + 1); }
            if (U.chance(0.12)) { const m = U.pick(HOUSE_MOMENTS)(s, c); if (m) G.note(m[0], m[1], m[2]); }
        }
        if (mode === 'nursing' && U.chance(0.12)) G.note('🏚️ The nursing home', U.pick(['The food was cold again.', 'Nobody visited this month.', 'Your roommate snores like a leaf blower.', 'The TV only gets one channel, and it\'s infomercials.', 'An aide was kind to you today. You remembered her name.']), 'info');
        if (mode === 'assisted' && U.chance(0.08)) G.note('🌷 Assisted living', U.pick(['You won bingo. Twice.', 'There\'s a new resident who tells great stories.', 'You joined the garden club.', 'Movie night was a classic you loved.']), 'good');
    };
    const inLaw = (sp) => !sp ? '' : sp.pronouns === 'she/her' ? 'daughter-in-law' : sp.pronouns === 'he/him' ? 'son-in-law' : 'child-in-law';
    const HOUSE_MOMENTS = [
        (s, c) => c.spouse ? ['🍲 Family dinner', `${c.spouse.name}, your ${inLaw(c.spouse)}, made your favorite dish without being asked. (+3 happiness)`, 'good', G.adjust(s, 'happiness', 3)] : null,
        (s, c) => (c.kids || []).length ? ['🧸 Grandkid time', `${U.pick(c.kids).name} wanted to hear a story about when ${c.name} was little. You told the embarrassing one. (+4 happiness)`, 'good', G.adjust(s, 'happiness', 4)] : null,
        (s, c) => ['📺 Remote wars', `You and ${c.name} argued over the TV like it was 30 years ago. You both laughed about it after.`, 'info'],
        (s, c) => ['🛋️ Crowded house', `It's a full house. Some days you miss having your own space. (-2 happiness)`, 'info', G.adjust(s, 'happiness', -2)],
        (s, c) => c.spouse ? ['🙄 In-law moment', `${c.spouse.name} reorganized the kitchen "so it makes sense." You disagree.`, 'info'] : null,
        (s, c) => (c.kids || []).filter(g => g.age >= 6).length ? ['🎒 Homework help', ((g) => U.pf(g, `You helped ${g.name} with homework. {They} pretended you were helpful. (+3 happiness)`))(U.pick(c.kids.filter(g => g.age >= 6))), 'good', G.adjust(s, 'happiness', 3)] : null
    ];
    // Budget: care costs, and no rent when someone else houses you.
    const budget = R.budget;
    R.budget = (s) => {
        const b = budget(s);
        if (!s.care || (s.stage && s.stage !== 'adult')) return b;
        const mode = s.care.mode, C = D.CARE[mode];
        const add = (key, label, amt) => { amt = Math.round(amt); if (!amt) return; b.lines.push({ key, label, amount: amt }); b.toCash += amt; b.net += amt; };
        if (mode === 'withKid' || mode === 'nursing' || mode === 'assisted') {
            const rent = b.lines.find(l => l.key === 'rent');
            if (rent) { b.toCash -= rent.amount; b.net -= rent.amount; b.lines = b.lines.filter(l => l !== rent); }
        }
        if (mode === 'withKid') add('care-chip', '🏡 Chipping in for groceries at your kid\'s', -200);
        if (C.cost && !s.care.paidBy) add('care-' + mode, `${C.icon} ${C.name}`, -C.cost);
        return b;
    };
    const death = BG.dynasty.deathChance;
    BG.dynasty.deathChance = (s) => death(s) * (s.care ? D.CARE[EC.mode(s)].death : EC.needsCare(s) ? D.CARE.home.death : 1);
    D.ACHIEVEMENTS.push({ id: 'took-in', icon: '🏡', title: 'Full Circle', desc: 'One of your grown kids took you into their home.' });

    // Asking to move in (or moving out) yourself.
    EC.askMoveIn = (s, kidId) => {
        const c = grown(s).find(k => k.id === kidId);
        if (!c) return false;
        const n = AK ? AK.close(c) : 50;
        if (n < 50) return fail(`${c.name} said no`, n < 30 ? `${c.name} said it "wouldn't work." You both know why.` : U.pf(c, `${c.name} hesitated, then said {they} {don't} have the room right now.`));
        return EC.set(s, 'withKid', kidId);
    };

    T['care-choice'] = {
        show: (s) => EC.needsCare(s) && (!s.care || s.care.mode === 'home') ? {
            eyebrow: `Age ${age(s)} · health ${health(s)}`, title: '🧓 Time to think about care',
            body: `<p>Getting around isn't what it used to be. What would you like to do?</p>`,
            buttons: [{ label: '🏠 Stay home', value: 'home' }, { label: `🧑‍⚕️ Home aide (${$(D.CARE.aide.cost)}/mo)`, value: 'aide' }, { label: `🌷 Assisted living (${$(D.CARE.assisted.cost)}/mo)`, value: 'assisted', kind: 'primary' }]
        } : null,
        resolve: (s, p, v) => EC.set(s, v),
        expire: (s) => { if (!s.care) s.care = { mode: 'home', since: s.month }; }
    };

    // ---- Meet the family ----------------------------------------------------------------------------
    const VIBES = [
        { id: 'warm', text: 'warm and welcoming: they hugged you at the door', score: 8 },
        { id: 'strict', text: 'polite but stiff: lots of questions about your plans', score: 2 },
        { id: 'chaotic', text: 'loud and chaotic: three conversations at once and a dog on the table', score: 5 },
        { id: 'judgy', text: 'quietly judgmental: they kept glancing at each other', score: -3 }
    ];
    const meetOutcome = (approach, vibe) => {
        const base = vibe.score + ({ polite: 3, yourself: U.rand(-3, 7), gift: 4 }[approach] || 0) + U.rand(-3, 3);
        return Math.round(base);
    };
    // Teen: ask your crush out (a childhood move, ages 14-17).
    if (D.CHILD_ACTIONS) D.CHILD_ACTIONS.push({ id: 'crush', icon: '💌', label: 'Ask your crush out', age: [14, 17], kind: 'fun' });
    const CH = BG.childhood;
    if (CH) {
        const act = CH.act;
        CH.act = (s, id) => {
            if (id !== 'crush') return act(s, id);
            const k = s.kid;
            if (k.sweetheart) return fail('Already taken', `You're already with ${k.sweetheart.name}.`);
            if (CH.movesLeft(s) <= 0) return fail('That\'s enough for this month', 'Try again next month.');
            s.monthly.child = (s.monthly.child || 0) + 1;
            if (!U.chance(0.45)) { G.adjust(s, 'happiness', -5); G.note('💔 They said no', U.pick(['"I like you... as a friend."', 'They laughed, then realized you were serious.', 'They\'re "focusing on school."']) + ' (-5 happiness)', 'bad'); return true; }
            const idn = s.identity || {}, me = idn.gender === 'Male' ? 'm' : idn.gender === 'Female' ? 'f' : 'x';
            const sx = idn.sexuality || 'Straight';
            const them = sx === 'Gay' || sx === 'Lesbian' ? me : sx === 'Straight' ? (me === 'm' ? 'f' : me === 'f' ? 'm' : U.pick(['m', 'f'])) : U.pick(['m', 'f', 'x']);
            const pool = them === 'f' ? D.NAMES.fem : them === 'm' ? D.NAMES.masc : D.NAMES.nb;
            k.sweetheart = { name: U.pick(pool), sex: them === 'f' ? 'girl' : them === 'm' ? 'boy' : 'nb', since: s.month, met: false };
            G.adjust(s, 'happiness', 10);
            G.note('💕 They said yes!', `You and ${k.sweetheart.name} are going out. Your parents want to meet ${U.pro(k.sweetheart).them}. And ${U.pro(k.sweetheart).their} parents want to meet you. (+10 happiness)`, 'good');
            G.prompt(s, 'meet-teen', {}, 'meet-teen');
            return true;
        };
        const tick = CH.tick;
        CH.tick = (s, ...a) => {
            const r = tick(s, ...a);
            const k = s.kid;
            if (k && k.sweetheart && s.month - k.sweetheart.since > 1 && U.chance(0.06)) { G.adjust(s, 'happiness', -6); G.note('💔 It\'s over', `You and ${k.sweetheart.name} broke up. It felt like the end of the world for about a week. (-6 happiness)`, 'bad'); k.sweetheart = null; }
            return r;
        };
    }
    T['meet-teen'] = {
        show: (s) => s.kid && s.kid.sweetheart && !s.kid.sweetheart.met ? {
            eyebrow: 'Not optional', title: `👨‍👩‍👧 Meet the parents`,
            body: `<p>Your parents insist on meeting ${esc(s.kid.sweetheart.name)}, and ${esc(s.kid.sweetheart.name)}'s parents want to meet you. Dinner at their place Friday, yours on Sunday. How do you play it?</p>`,
            buttons: [{ label: '🙇 Be extra polite', value: 'polite' }, { label: '😎 Just be yourself', value: 'yourself' }, { label: '🍰 Bring dessert', value: 'gift', kind: 'primary' }]
        } : null,
        resolve: (s, p, v) => {
            const sw = s.kid.sweetheart, vibe = U.pick(VIBES), f = s.family;
            sw.met = true;
            const theirs = meetOutcome(v, vibe), strict = f ? f.strictness : 50;
            const yours = Math.round(U.rand(-4, 8) - (strict - 50) / 10);
            G.adjust(s, 'happiness', Math.round((theirs + yours) / 3));
            if (f) f.love = U.clamp(f.love + (yours > 0 ? 2 : -1), 0, 100);
            G.note('👨‍👩‍👧 Meet the parents', `${sw.name}'s parents were ${vibe.text}. ${theirs >= 6 ? 'They loved you.' : theirs >= 2 ? 'It went fine.' : 'It was awkward.'} At your place, ${strict >= 65 ? `your parents grilled ${U.pro(sw).them} like a job interview` : strict <= 35 ? 'your parents were so relaxed it was embarrassing' : 'your parents were nice about it'}${yours < 0 ? ', and later said they "have concerns."' : ', and later said they liked them.'}`, theirs + yours >= 6 ? 'good' : 'info');
        },
        expire: () => { }
    };
    // Adult: a serious partner asks you to meet their family (optional, random).
    const ADULT_MEET_ODDS = 0.04;
    EC.meetTick = (s) => {
        const p = s.partner;
        if (p && ['dating', 'engaged'].includes(p.status) && !p.metFamily && U.chance(ADULT_MEET_ODDS)) G.prompt(s, 'meet-family', {}, 'meet-family');
        for (const c of grown(s)) if (!c.spouse && c.age >= 21 && c.age <= 45 && !c.introduced && U.chance(0.006)) G.prompt(s, 'meet-kid-partner', { kidId: c.id }, 'meet-kid-' + c.id);
    };
    T['meet-family'] = {
        show: (s) => s.partner && !s.partner.metFamily ? {
            eyebrow: esc(s.partner.name), title: '👪 Meet my family?',
            body: `<p>"My family's having a big dinner next weekend. Would you come? No pressure."</p>`,
            buttons: [{ label: 'Not yet', value: 'no' }, { label: '🙇 Go, be extra polite', value: 'polite' }, { label: '🍷 Go, bring a gift', value: 'gift', kind: 'primary' }]
        } : null,
        resolve: (s, p, v) => {
            const pr = s.partner;
            if (v === 'no') { pr.metFamily = false; G.note('Maybe later', `${pr.name} said "totally fine," and mostly meant it.`, 'info'); return; }
            pr.metFamily = true;
            const vibe = U.pick(VIBES), score = meetOutcome(v, vibe);
            if (v === 'gift') s.cash -= 60;
            G.adjustPartner(s, Math.max(-6, Math.min(10, score)));
            G.adjust(s, 'happiness', score >= 4 ? 4 : score < 0 ? -3 : 1);
            G.note('👪 Meeting the family', `${pr.name}'s family was ${vibe.text}. ${score >= 6 ? `By dessert their mom was showing you baby pictures. ${pr.name} was beaming.` : score >= 2 ? 'Nobody cried, nobody fought. A solid first visit.' : `It was rough. ${pr.name} apologized for them on the drive home.`}`, score >= 2 ? 'good' : 'info');
        },
        expire: () => { }
    };
    T['meet-kid-partner'] = {
        show: (s, p) => { const c = grown(s).find(k => k.id === p.kidId); return c && !c.spouse ? {
            eyebrow: `${esc(c.name)}, ${c.age}`, title: `💑 ${esc(c.name)} wants you to meet someone`,
            body: `<p>"I've been seeing someone and it's getting serious. Can I bring them to dinner?"</p>`,
            buttons: [{ label: 'Not right now', value: 'no' }, { label: '🍝 Cook a big dinner', value: 'dinner', kind: 'primary' }]
        } : null; },
        resolve: (s, p, v) => {
            const c = grown(s).find(k => k.id === p.kidId);
            if (!c) return;
            c.introduced = true;
            if (v === 'no') { if (AK) c.close = Math.max(0, AK.close(c) - 4); G.note(`${c.name} was disappointed`, `"Oh. Okay. Another time." (closeness -4)`, 'info'); return; }
            s.cash -= 120;
            if (AK) { c.close = Math.min(100, AK.close(c) + 6); c.lastTouch = s.month; }
            G.adjust(s, 'happiness', 4); G.adjust(s, 'familyHappiness', 3);
            G.note('🍝 Dinner with the new partner', U.pick([`They were lovely, and clearly crazy about ${c.name}.`, `They brought wine and laughed at your jokes. ${c.name} kept watching your face for approval.`, `A little nervous, very sweet. You liked them.`]) + ' (+4 happiness, closeness +6)', 'good');
        },
        expire: () => { }
    };
    const label = BG.promptLabel;
    BG.promptLabel = (s, p) => ({ 'care-choice': '🧓 Time to think about care', 'meet-teen': '👨‍👩‍👧 Meet the parents', 'meet-family': `👪 ${s.partner ? s.partner.name : 'Your partner'} wants you to meet ${s.partner ? U.pro(s.partner).their : 'their'} family`, 'meet-kid-partner': '💑 Your kid wants you to meet someone' })[p.type] || label(s, p);

    // ---- Hook into the month ------------------------------------------------------------------------
    const tickAging = BG.aging && BG.aging.tick;
    if (tickAging) BG.aging.tick = (s, ...a) => { const r = tickAging(s, ...a); try { EC.tick(s); EC.meetTick(s); } catch (e) { console.error(e); } return r; };

    // ---- UI -----------------------------------------------------------------------------------------
    EC.card = (s) => {
        if ((s.stage && s.stage !== 'adult') || age(s) < 65) return '';
        const H = V.helpers, mode = EC.mode(s), C = D.CARE[mode];
        let body = `<p><b>${C.icon} ${C.name}</b>${C.cost && !(s.care && s.care.paidBy) ? ` · ${$(C.cost)}/mo` : s.care && s.care.paidBy && s.care.paidBy !== 'state' && s.care.paidBy !== 'kids' ? ` · paid by ${esc((grown(s).find(k => k.id === s.care.paidBy) || {}).name || 'family')}` : ''}<br><small class="muted">${C.desc}</small></p>`;
        if (mode === 'withKid') {
            const c = grown(s).find(k => k.id === s.care.kidId);
            if (c) {
                const mates = [[`${c.name}`, c.gender === 'girl' ? 'your daughter' : c.gender === 'boy' ? 'your son' : 'your child'], ...(c.spouse ? [[c.spouse.name, `your ${inLaw(c.spouse)}`]] : []), ...(c.kids || []).map(g => [g.name, `grandkid, ${g.age}`])];
                body += `<h4 class="sub">🏡 Your housemates</h4><ul class="housemates">${mates.map(([n, r]) => `<li><b>${esc(n)}</b> <small class="muted">${r}</small></li>`).join('')}</ul>`;
            }
        }
        const opts = [];
        if (EC.needsCare(s) || s.care) {
            for (const k of ['home', 'aide', 'assisted']) if (k !== mode) opts.push(H.btn('care-set', `${D.CARE[k].icon} ${D.CARE[k].name}${D.CARE[k].cost ? ` (${U.short(D.CARE[k].cost)}/mo)` : ''}`, { arg: k, small: true, kind: 'ghost', disabled: D.CARE[k].cost > Math.max(0, s.cash) }));
            for (const c of grown(s)) if (!(mode === 'withKid' && s.care.kidId === c.id)) opts.push(H.btn('care-movein', `🏡 Ask to move in with ${esc(c.name)}`, { arg: c.id, small: true, kind: 'ghost' }));
        }
        const note = EC.needsCare(s) ? '' : `<small class="muted">Around 78 (or sooner if your health fails) you'll need care. If you can't afford it, your kids decide where you go, and how close you are to them matters.</small>`;
        return H.card('🧓 Later life', `${body}${opts.length ? `<div class="row wrap">${opts.join('')}</div>` : ''}${note}`);
    };
    const life = V.life;
    V.life = (s) => life(s) + EC.card(s);
})(window.BG = window.BG || {});
