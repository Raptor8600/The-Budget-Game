/* The dating app minigame, early dating (1st, 2nd, 3rd date...), going steady, who asks whom,
   and encouraging a partner to find a better job. Partner stages:
   seeing (casual dates) -> dating (going steady) -> engaged -> married. */
(function (BG) {
    const D = BG.data, R = BG.rules, U = BG.util, G = BG.game;
    const DT = BG.dating = {};

    const fail = (title, text) => { G.note(title, text, 'bad'); return false; };
    const pay = (s, cost, what) => {
        if (s.cash < cost) return fail('Not enough cash', `${what} costs ${U.money(cost)}. You have ${U.money(s.cash)}.`);
        s.cash -= cost;
        return true;
    };
    DT.SWIPE_COST = 40;
    DT.SWIPES_PER_MONTH = 3;
    DT.PROFILES_PER_SWIPE = 6;
    const MAX_MATCHES = 5;

    // ---- People ------------------------------------------------------------------
    DT.makeAvatar = (pronouns, ethnicity) => {
        const tones = (D.ETHNICITIES[ethnicity] || D.ETHNICITIES.none).tones;
        const base = pronouns === 'she/her' ? 'woman' : pronouns === 'he/him' ? 'man' : 'person';
        const hairW = { classic: 40, curly: ['black', 'latino', 'mixed', 'pacific'].includes(ethnicity) ? 30 : 12, red: ethnicity === 'white' ? 6 : 1, blond: ethnicity === 'white' ? 14 : 2, bald: base === 'man' ? 8 : 1, beard: base === 'man' ? 14 : 1, scarf: ['mena', 'southasian'].includes(ethnicity) && base === 'woman' ? 10 : 0 };
        return { base, hair: U.weighted(hairW), tone: U.pick(tones) };
    };
    DT.makeJob = (field, level) => {
        field = field || U.pick(Object.keys(D.PARTNER_FIELDS));
        const ladder = D.PARTNER_FIELDS[field];
        level = level ?? Number(U.weighted([[0, 45], [1, 45], [2, 10]]));
        level = Math.min(level, ladder.length - 1);
        const [title, base] = ladder[level];
        return { field, level, title, salary: Math.round(base * U.rand(0.9, 1.12) / 50) * 50 };
    };

    // Who is expected to ask (to go steady, to propose)? Some people follow gender norms,
    // some love to lead, some hope you will.
    function initiative(s, pronouns, trait) {
        const youMasc = ['Male', 'Trans FTM'].includes(s.identity.gender), youFem = R.isFemme(s);
        const r = Math.random();
        if (trait === 'Proud' || r < 0.35) {
            if (pronouns === 'he/him' && youFem) return { expects: 'them', style: 'Old-fashioned: plans to be the one who asks' };
            if (pronouns === 'she/her' && youMasc) return { expects: 'you', style: 'Old-fashioned: expects you to do the asking' };
            return U.chance(0.5) ? { expects: 'you', style: 'Traditional romantic: wants to be asked' } : { expects: 'them', style: 'Traditional romantic: likes to lead' };
        }
        if (r < 0.6) return { expects: 'them', style: 'Go-getter: loves making the first move' };
        if (r < 0.78 || trait === 'Sensitive') return { expects: 'you', style: 'Shy: hopes you will make the move' };
        return { expects: 'either', style: 'Go with the flow: either of you can ask' };
    }

    DT.profile = (s) => {
        const pronouns = U.pick(R.matchPronouns(s));
        const ethnicity = U.weighted(D.ETHNICITY_WEIGHTS);
        const pool = pronouns === 'she/her' && U.chance(0.6) ? D.NAMES.fem
            : pronouns === 'he/him' && U.chance(0.6) ? D.NAMES.masc
                : pronouns === 'they/them' && U.chance(0.5) ? D.NAMES.nb : D.NAMES.partner;
        const taken = new Set([...s.exes, ...s.matches.map(m => m.name), s.partner && s.partner.name]);
        const fresh = pool.filter(n => !taken.has(n));
        const trait = U.pick(D.PARTNER_TRAITS);
        const second = U.pick(D.PARTNER_TRAITS.filter(t => t !== trait));
        const job = DT.makeJob();
        const dream = U.chance(0.45) ? (D.DREAMS.find(d => d.field === job.field) || U.pick(D.DREAMS)) : U.pick(D.DREAMS);
        const keys = Object.keys(D.INTERESTS);
        const interests = [];
        while (interests.length < U.randInt(2, 3)) { const k = U.pick(keys); if (!interests.includes(k)) interests.push(k); }
        return {
            id: U.uid(), name: U.pick(fresh.length ? fresh : pool), age: Math.max(21, U.age(s.month) + U.randInt(-4, 5)),
            pronouns, ethnicity, avatar: DT.makeAvatar(pronouns, ethnicity), job, dream: dream.text,
            trait, traits: [trait, second], interests, wantsKids: U.weighted({ yes: 45, maybe: 30, no: 25 }),
            ...initiative(s, pronouns, trait)
        };
    };

    // Old saves: partners from v2.0 only had name/pronouns/trait.
    DT.normalize = (s, p) => {
        if (!p) return p;
        const fill = DT.profile(s);
        for (const k of ['ethnicity', 'avatar', 'job', 'dream', 'traits', 'interests', 'wantsKids', 'expects', 'style', 'age']) if (p[k] === undefined) p[k] = fill[k];
        if (p.avatar && p.pronouns) p.avatar.base = p.pronouns === 'she/her' ? 'woman' : p.pronouns === 'he/him' ? 'man' : 'person';
        if (!p.traits.includes(p.trait)) p.traits = [p.trait, ...p.traits].slice(0, 2);
        if (p.trait === 'Ambitious' && p.job.salary < 4500) p.job.salary = 4500; // keep v2.0 Ambitious bonus
        p.nudges = p.nudges || []; p.jobHunt = p.jobHunt || 0;
        p.dates = p.dates ?? 5; p.stageMonths = p.stageMonths ?? p.months ?? 0; p.readyMonths = p.readyMonths || 0;
        return p;
    };
    BG.state.fixups.push((s) => { if (s.partner) DT.normalize(s, s.partner); });

    // ---- Swiping ------------------------------------------------------------------
    DT.canSwipe = (s) => {
        if (s.partner) return fail('Already taken', s.partner.status === 'seeing' ? `You're seeing ${s.partner.name}. End things first if you want to keep swiping.` : 'Break up first if you want to look elsewhere.');
        if (s.monthly.swipes >= DT.SWIPES_PER_MONTH) return fail('Swiped out', `You've used all ${DT.SWIPES_PER_MONTH} swipe sessions this month. Your thumb needs a break.`);
        if (s.cash < DT.SWIPE_COST) return fail('Not enough cash', `A swipe session (boost) costs ${U.money(DT.SWIPE_COST)}.`);
        return true;
    };
    DT.startSwipe = (s) => {
        if (!DT.canSwipe(s)) return null;
        s.cash -= DT.SWIPE_COST;
        s.monthly.swipes++;
        return Array.from({ length: DT.PROFILES_PER_SWIPE }, () => DT.profile(s));
    };
    DT.matchChance = (s, p, superLike) => {
        let c = 0.45 - s.breakupCount * 0.03 + (s.happiness - 60) / 200 + s.fame / 400 + s.prestige / 500;
        if (p.trait === 'Ambitious' && s.income + R.founderPay(s) >= 5000) c += 0.1;
        if (p.trait === 'Proud') c -= 0.05;
        if (superLike) c += 0.12;
        return U.clamp(c, 0.12, 0.88);
    };
    // Returns true if they liked you back.
    DT.like = (s, p, superLike) => {
        if (!U.chance(DT.matchChance(s, p, superLike))) return false;
        p.interest = U.clamp(U.rand(0.45, 0.95) + (superLike ? 0.05 : 0), 0, 0.98);
        p.matchedMonth = s.month;
        s.matches.push(p);
        s.totalMatches = (s.totalMatches || 0) + 1;
        if (s.totalMatches >= 10) G.unlock(s, 'swipe-king');
        while (s.matches.length > MAX_MATCHES) s.matches.shift();
        return true;
    };
    DT.unmatch = (s, id) => { s.matches = s.matches.filter(m => m.id !== id); return true; };

    // ---- Dates ------------------------------------------------------------------------
    DT.ideasFor = (dateNo) => Object.entries(D.DATE_IDEAS).filter(([, i]) => !i.minDate || dateNo >= i.minDate);

    DT.rateDate = (s, person, ideaId) => {
        const idea = D.DATE_IDEAS[ideaId], n = person.name, tr = person.traits || [person.trait];
        let pts = U.rand(-6, 14);
        const liked = idea.likes.filter(i => person.interests.includes(i)).length;
        const disliked = idea.dislikes.filter(i => person.interests.includes(i)).length;
        pts += liked * 12 - disliked * 12;
        if (tr.includes('Practical') && idea.cost >= 300) pts -= 8;
        if (tr.includes('Adventurous') && ['hike', 'climbing', 'getaway'].includes(ideaId)) pts += 6;
        if (tr.includes('Homebody') && ['club', 'concert'].includes(ideaId)) pts -= 6;
        if (tr.includes('Nerdy') && ['arcade', 'museum'].includes(ideaId)) pts += 6;
        if (tr.includes('Funny')) pts += 2;
        if (person.lastIdea === ideaId) pts -= 6;
        pts += (s.happiness - 50) / 12;
        const bits = [];
        if (liked) bits.push(U.pf(person, `${n} lit up. This is exactly {their} kind of thing.`));
        if (disliked) bits.push(U.pf(person, `${n} looked like {they'd} rather be anywhere else.`));
        if (person.lastIdea === ideaId) bits.push('Same plan as last time, though.');
        if (U.chance(0.07)) { pts -= 22; bits.push(U.pf(person, U.pick(D.DATE_DISASTERS))); }
        const cat = pts >= 24 ? 'amazing' : pts >= 12 ? 'great' : pts >= 3 ? 'fine' : 'bad';
        const lead = {
            amazing: `${idea.icon} ${idea.name} with ${n} was magic. You talked until they stacked the chairs.`,
            great: `${idea.icon} ${idea.name} with ${n} went really well. Lots of laughing.`,
            fine: `${idea.icon} ${idea.name} with ${n} was... nice. Pleasant. A little awkward in places.`,
            bad: `${idea.icon} ${idea.name} with ${n} was rough. Long silences.`
        }[cat];
        return { pts: Math.round(pts), cat, text: [lead, ...bits].join(' ') };
    };

    // Who pays? Returns what it costs you.
    function billFor(s, person, cost) {
        const r = Math.random();
        if ((person.expects === 'them' && r < 0.45) || r < 0.15) return { cost: 0, note: `${person.name} insisted on paying.` };
        if (r < 0.4) return { cost: Math.round(cost / 2), note: 'You split the bill.' };
        return { cost, note: '' };
    }

    DT.askOut = (s, matchId, ideaId, theyAsked = false) => {
        const m = s.matches.find(x => x.id === matchId), idea = D.DATE_IDEAS[ideaId];
        if (!m || !idea) return false;
        if (s.partner) return fail('Already seeing someone', 'One person at a time in this game.');
        if (!theyAsked && !U.chance(m.interest)) {
            G.unlock(s, 'ghosted');
            if (U.chance(0.5)) { DT.unmatch(s, m.id); G.adjust(s, 'happiness', -4); G.note('Left on read 📵', `${m.name} never answered and quietly unmatched you. Ouch. (-4 happiness)`, 'bad'); }
            else { m.interest = Math.max(0.2, m.interest - 0.1); G.note('Rain check', `${m.name}: "This week is crazy, maybe another time?" Try again later.`, 'info'); }
            return true;
        }
        const bill = theyAsked ? { cost: Math.round(idea.cost / 2), note: `${m.name} asked, so you split it.` } : billFor(s, m, idea.cost);
        if (!pay(s, bill.cost, 'Your half of the date')) return false;
        const r = DT.rateDate(s, m, ideaId);
        DT.unmatch(s, m.id);
        if (r.cat === 'bad') {
            G.adjust(s, 'happiness', -6);
            G.note('Bad first date 😬', `${r.text} ${bill.note} Afterwards ${m.name} texted: "You seem great, but I didn't feel a spark." (-6 happiness)`, 'bad');
            return true;
        }
        s.partner = {
            ...m, status: 'seeing', score: U.clamp(38 + r.pts, 25, 90), dates: 1, lastIdea: ideaId, stageMonths: 0, readyMonths: 0,
            finances: 'separate', sick: false, sickMonths: 0, months: 0, nudges: [], jobHunt: 0
        };
        s.matches = [];
        s.everDated = true;
        G.unlock(s, 'first-love');
        G.adjust(s, 'happiness', r.cat === 'amazing' ? 12 : 7);
        G.note('First date 💕', `${r.text} ${bill.note} You're seeing each other now! (Paused the app.)`, 'good');
        return true;
    };

    DT.planDate = (s, ideaId) => {
        const p = s.partner, idea = D.DATE_IDEAS[ideaId];
        if (!p || p.status !== 'seeing' || !idea) return false;
        if (idea.minDate && p.dates + 1 < idea.minDate) return fail('Too soon', `${idea.name} is a lot for date #${p.dates + 1}.`);
        if (s.monthly.experiences >= 3) return fail('Give it a rest', 'Three dates a month is plenty this early on.');
        const bill = billFor(s, p, idea.cost);
        if (!pay(s, bill.cost, idea.name)) return false;
        s.monthly.experiences++;
        const r = DT.rateDate(s, p, ideaId);
        p.dates++;
        p.lastIdea = ideaId;
        const delta = Math.round(r.pts * 0.6);
        G.adjustPartner(s, delta);
        const happy = { amazing: 10, great: 6, fine: 2, bad: -4 }[r.cat];
        G.adjust(s, 'happiness', happy);
        G.note(`Date #${p.dates} ${r.cat === 'bad' ? '😬' : '💞'}`, `${r.text} ${bill.note} (${delta >= 0 ? '+' : ''}${delta} chemistry, ${happy >= 0 ? '+' : ''}${happy} happiness)`, r.cat === 'bad' ? 'bad' : 'good');
        if (r.cat === 'bad' && p.score < 35 && U.chance(0.5)) {
            G.note('Fizzled out', `${p.name} stopped replying after that one.`, 'bad');
            BG.life.endRelationship(s, false);
        }
        return true;
    };

    DT.makeSteady = (s, theyAsked) => {
        const p = s.partner;
        p.status = 'dating';
        p.stageMonths = 0; p.readyMonths = 0;
        G.adjustPartner(s, 10);
        G.adjust(s, 'happiness', 15);
        G.unlock(s, 'going-steady');
        G.noteAs(p, "It's official 💑", theyAsked ? `${p.name} asked you to go steady and you said yes! You're a couple now.` : `You asked ${p.name} to go steady and {they} said yes! You're a couple now.`, 'good');
    };
    DT.askSteady = (s) => {
        const p = s.partner;
        if (!p || p.status !== 'seeing') return false;
        if (p.dates < 2) return fail('Too soon', `You've only been on ${p.dates} date. Maybe a couple more first?`);
        const chance = U.clamp(0.15 + (p.score - 50) / 45 + (p.dates >= 3 ? 0.15 : 0), 0.05, 0.95);
        if (U.chance(chance)) {
            if (p.dates === 2) G.unlock(s, 'bold-move');
            DT.makeSteady(s, false);
            if (p.expects === 'them') G.note('A little surprised', `${p.name} laughs: "I was literally about to ask YOU." No harm done.`, 'info');
            return true;
        }
        G.adjustPartner(s, -8);
        G.adjust(s, 'happiness', -8);
        G.note('Not yet', `${p.name}: "I like you, I just want to take it slow." (-8 chemistry, -8 happiness)`, 'bad');
        if (p.score < 30) { G.note('Spooked', `Asking so soon scared ${p.name} off.`, 'bad'); BG.life.endRelationship(s, false); }
        return true;
    };

    // Player proposes. The ring is only bought if they say yes.
    DT.propose = (s) => {
        const p = s.partner;
        if (!p || p.status !== 'dating') return false;
        if (p.score < 50) return fail('Not yet', `${p.name} isn't anywhere near ready. Get your relationship over 50% first.`);
        if (s.cash < 2000) return fail('No ring', 'You need $2,000 for a ring before you can ask.');
        const chance = U.clamp((p.score - 45) / 45 + (p.stageMonths >= 6 ? 0.1 : -0.25), 0.03, 0.97);
        if (U.chance(chance)) {
            s.cash -= 2000;
            p.status = 'engaged'; p.stageMonths = 0; p.readyMonths = 0;
            G.adjust(s, 'happiness', 20);
            G.noteAs(p, '{They} said yes! 💍', `You and ${p.name} are engaged. Time to plan the wedding. (-$2,000 ring)`, 'good');
            return true;
        }
        G.adjustPartner(s, -15);
        G.adjust(s, 'happiness', -20);
        G.noteAs(p, '{They} said no 💔', `${p.name} looked at the ring for a long time. "I'm not ready." You returned the ring. (-15 relationship, -20 happiness)`, 'bad');
        if (p.score < 40 && U.chance(0.5)) { G.note('The end', `The proposal made ${p.name} realize you want different things.`, 'bad'); BG.life.endRelationship(s, false); }
        return true;
    };

    // ---- "You should look for a better job" ---------------------------------------------
    const FIGHT_LINES = {
        Proud: '"I don\'t need you managing my career."',
        Sensitive: '"Do you think I\'m not good enough?" {They} went quiet for the rest of the night.',
        Kind: '"I know you mean well, but it really hurts when you keep bringing it up."',
        'Laid-back': '"Dude. I like my job. Can we drop it?"',
        Creative: '"Not everything is about money, you know."',
        Spontaneous: '"You sound like my parents."',
        Homebody: '"I like my life. Why isn\'t that enough?"'
    };
    DT.dreamOf = (text) => D.DREAMS.find(d => d.text === text) || null; // systems/pdreams.js adds follow-up dreams
    DT.nudge = (s) => {
        const p = s.partner;
        if (!p || p.status === 'seeing') return false;
        if (p.jobHunt > 0) return fail('Already looking', `${p.name} is already job hunting. Give it time.`);
        const recent = p.nudges.filter(m => s.month - m < 12).length;
        const sameMonth = p.nudges.includes(s.month);
        const tol = D.NUDGE_TOLERANCE[p.trait] ?? 2;
        p.nudges.push(s.month);
        if (sameMonth || recent > tol) {
            const hit = 8 + 4 * Math.max(0, recent - tol) + (sameMonth ? 5 : 0);
            G.adjustPartner(s, -hit);
            G.adjust(s, 'happiness', -5);
            s.jobFights = (s.jobFights || 0) + 1;
            if (s.jobFights >= 3) G.unlock(s, 'nagger');
            G.noteAs(p, 'That started a fight 😤', `${sameMonth ? '"You LITERALLY just said this." ' : ''}${FIGHT_LINES[p.trait] || '"Can you please stop pushing me about this?"'} (-${hit} relationship, -5 happiness)`, 'bad');
            return true;
        }
        if (recent === tol) {
            G.adjustPartner(s, -4);
            if (!U.chance(0.3)) { G.note('Eye roll', `${p.name} sighs. "I heard you the first time." (-4 relationship)`, 'bad'); return true; }
        }
        const dreamer = ['Creative', 'Spontaneous', 'Adventurous'].includes(p.trait);
        // Dreamers may switch careers to chase their dream, but only to a career dream in a field they're not in yet.
        const dream = DT.dreamOf(p.dream), dreamField = dream && dream.field && D.PARTNER_FIELDS[dream.field] ? dream.field : null;
        if (dreamer && dreamField && dreamField !== p.job.field && U.chance(0.18)) {
            const field = dreamField;
            p.job = DT.makeJob(field, 0);
            p.chasing = true;
            G.adjustPartner(s, 12);
            G.adjust(s, 'happiness', 5);
            G.noteAs(p, 'Chasing the dream ✨', `Your pep talk worked a little too well: ${p.name} is going for {their} dream ("${U.pw(p, p.dream)}") and took a job as a ${p.job.title} (${U.money(p.job.salary)}/mo). {They've} never looked happier. (+12 relationship)`, 'good');
            return true;
        }
        const willTry = { Ambitious: 0.85, Practical: 0.7, Proud: 0.4 }[p.trait] ?? 0.55;
        if (U.chance(willTry)) {
            p.jobHunt = U.randInt(1, 3);
            G.adjustPartner(s, p.trait === 'Ambitious' ? 5 : 1);
            G.note('Job hunt begins 🔎', `${p.name} ${p.trait === 'Ambitious' ? 'has been thinking the same thing!' : 'agreed to start looking.'} Results in ${p.jobHunt} month${p.jobHunt > 1 ? 's' : ''}.`, 'good');
        } else {
            G.noteAs(p, "{They'll} think about it", `${p.name}: "Maybe. I'll think about it." It's not a no.`, 'info');
        }
        return true;
    };
    function promote(p) {
        const ladder = D.PARTNER_FIELDS[p.job.field] || D.PARTNER_FIELDS.retail;
        if (p.job.level < ladder.length - 1) {
            p.job.level++;
            p.job.title = ladder[p.job.level][0];
            p.job.salary = Math.max(Math.round(p.job.salary * 1.1), Math.round(ladder[p.job.level][1] * U.rand(0.95, 1.15) / 50) * 50);
        } else {
            p.job.salary = Math.round(p.job.salary * 1.15 / 50) * 50;
            if (!p.job.title.startsWith('Senior') && p.job.title === ladder[p.job.level][0]) p.job.title = `Senior ${p.job.title}`; // keep custom titles (Founding Partner, Judge...)
        }
    }
    DT.promote = promote;

    // ---- Monthly ---------------------------------------------------------------------
    DT.tick = (s) => {
        // Matches go stale; some message you first.
        for (const m of [...s.matches]) {
            m.stale = (m.stale || 0) + 1;
            if (m.stale > 3 || U.chance(0.08)) { DT.unmatch(s, m.id); G.note('Unmatched', `${m.name} unmatched you. The app moves fast.`, 'info'); }
        }
        if (!s.partner && s.matches.length) {
            const eager = s.matches.filter(m => m.expects === 'them' ? U.chance(0.3) : m.expects === 'either' ? U.chance(0.12) : false);
            if (eager.length) {
                const m = eager[0];
                const ideas = Object.entries(D.DATE_IDEAS).filter(([, i]) => !i.minDate && i.likes.some(l => m.interests.includes(l)));
                const [ideaId] = U.pick(ideas.length ? ideas : [['coffee']]);
                G.prompt(s, 'npc-date', { matchId: m.id, ideaId }, 'npc-date');
            }
        }

        const p = s.partner;
        if (!p) return;
        p.stageMonths = (p.stageMonths || 0) + 1;

        if (p.jobHunt > 0 && --p.jobHunt === 0) {
            const chance = 0.45 + s.jobMarket / 250 + (p.trait === 'Ambitious' ? 0.15 : 0);
            if (U.chance(chance)) {
                const old = p.job.salary;
                promote(p);
                G.adjustPartner(s, 6);
                G.unlock(s, 'job-coach');
                G.noteAs(p, 'Partner got the job! 🎉', `${p.name} is now a ${p.job.title}: ${U.money(old)} → ${U.money(p.job.salary)}/mo. {They're} thankful you believed in {them}.`, 'good');
            } else G.note('No luck yet', `${p.name}'s job hunt came up empty this time.`, 'info');
        }

        if (p.status === 'seeing' && s.monthly.experiences === 0) {
            G.adjustPartner(s, -6);
            if (p.score > 0) G.note('Crickets', `No dates this month. ${p.name} is wondering if you're still interested. (-6 chemistry)`, 'bad');
        }

        // Readiness for the next step, and who is going to ask.
        const ready = p.status === 'seeing' ? (p.dates >= 3 && p.score >= 60) : p.status === 'dating' ? (p.stageMonths >= 6 && p.score >= 78) : false;
        p.readyMonths = ready ? (p.readyMonths || 0) + 1 : 0;
        if (!ready) return;
        const type = p.status === 'seeing' ? 'npc-steady' : 'npc-propose';
        if (p.expects === 'them' ? U.chance(0.5) : p.expects === 'either' ? U.chance(0.2) : false) {
            G.prompt(s, type, {}, type);
            return;
        }
        if (p.expects !== 'you') return;
        const step = p.status === 'seeing' ? 'ask you to make it official' : 'propose';
        const hintAt = p.status === 'seeing' ? 2 : 4, leaveAt = p.status === 'seeing' ? 6 : 12;
        if (p.readyMonths >= leaveAt && U.chance(0.4)) {
            G.unlock(s, 'waited-too-long');
            G.noteAs(p, 'Tired of waiting 💔', `${p.name}: "I waited for you to ${p.status === 'seeing' ? 'ask me to be yours' : 'propose'}. You never did." {They're} done.`, 'bad');
            BG.life.endRelationship(s, false);
        } else if (p.readyMonths >= hintAt) {
            G.adjustPartner(s, -5);
            G.noteAs(p, 'Dropping hints', `${p.name} keeps bringing up friends who just ${p.status === 'seeing' ? 'got together' : 'got engaged'}. {They're} hoping you'll ${step === 'propose' ? 'propose' : 'ask'}. (-5 relationship)`, 'bad');
        }
    };
})(window.BG = window.BG || {});
