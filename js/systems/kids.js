/* Children: traits rolled at birth from real-world rates (see data/people.js), revealed at
   realistic ages; coming out; clubs and sports; giving up custody. */
(function (BG) {
    const D = BG.data, R = BG.rules, U = BG.util, G = BG.game;
    const K = BG.kids = {};
    const fail = (title, text) => { G.note(title, text, 'bad'); return false; };

    K.pronouns = (c) => c.gender === 'girl' ? 'she/her' : c.gender === 'boy' ? 'he/him' : 'they/them';
    const baseFor = (gender) => gender === 'girl' ? 'woman' : gender === 'boy' ? 'man' : 'person';

    function rollHidden(s, sex) {
        const KR = D.KID_RATES, n = s.neuro;
        const adhd = Math.min(0.5, KR.adhd[sex] * (n.adhd ? KR.ndParentMult : 1));
        const autism = Math.min(0.4, KR.autism[sex] * (n.autism ? KR.ndParentMult * 1.5 : 1));
        const r = Math.random();
        return {
            adhd: U.chance(adhd), autism: U.chance(autism), dyslexia: U.chance(KR.dyslexia),
            sexuality: U.weighted(KR.sexuality),
            trans: r < KR.trans, nonbinary: r >= KR.trans && r < KR.trans + KR.nonbinary,
            reveal: { autism: U.randInt(3, 6), adhd: U.randInt(6, 10), dyslexia: U.randInt(6, 8), gender: U.randInt(11, 16), sexuality: U.randInt(13, 17) }
        };
    }

    K.make = (s, o) => {
        const sex = o.sex === 'girl' || o.sex === 'boy' ? o.sex : U.pick(['girl', 'boy']);
        const hidden = rollHidden(s, sex);
        // Adopted kids may already be past a reveal age; shift those reveals a little later.
        for (const k of Object.keys(hidden.reveal)) if (hidden.reveal[k] <= o.age) hidden.reveal[k] = o.age + U.randInt(1, 2);
        const p = s.partner;
        const tones = o.adopted ? [1, 2, 3, 4, 5] : [s.avatar.tone || 3, (p && p.avatar ? p.avatar.tone : s.avatar.tone) || 3];
        return {
            id: U.uid(), name: o.name || U.pick(D.NAMES[sex]), sex, gender: sex, age: o.age, months: 0,
            personality: U.pick(D.KID_PERSONALITIES), happiness: o.adopted ? 70 : 80,
            parent: o.parent, withPlayer: true, sick: false, sickMonths: 0, adopted: !!o.adopted,
            avatar: { base: baseFor(sex), hair: U.weighted({ classic: 60, curly: 25, red: 5, blond: 10 }), tone: U.pick(tones) },
            hidden, dx: {}, out: {}, sexuality: null, clubs: [], reluctant: {}, rejected: false
        };
    };

    // Kids from v2.0 saves get the new fields.
    BG.state.fixups.push((s) => {
        for (const c of s.children) {
            if (c.hidden) continue;
            const sex = D.NAMES.boy.includes(c.name) ? 'boy' : D.NAMES.girl.includes(c.name) ? 'girl' : U.pick(['girl', 'boy']);
            Object.assign(c, { ...K.make(s, { name: c.name, sex, age: c.age, parent: c.parent, adopted: false }), ...c, sex, gender: sex });
            c.avatar.base = baseFor(sex);
        }
    });

    // ---- Reveals ------------------------------------------------------------------
    const DX = {
        autism: (n) => `After an evaluation, ${n} was diagnosed as autistic. {Their} deep interests and need for routine suddenly make a lot of sense.`,
        adhd: (n) => `${n}'s teacher suggested an evaluation, and ${n} was diagnosed with ADHD. Bright, fast, and bored by worksheets.`,
        dyslexia: (n) => `${n} was diagnosed with dyslexia. Reading has been frustrating for {them}, and now there's a plan.`
    };
    K.birthday = (s, c) => {
        const h = c.hidden;
        if (!h) return;
        for (const k of ['autism', 'adhd', 'dyslexia']) {
            if (h[k] && !c.dx[k] && c.age >= h.reveal[k]) {
                c.dx[k] = true;
                G.prompt(s, 'kid-nd', { kidId: c.id, cond: k, text: DX[k](c.name) }, `kid-nd-${c.id}-${k}`);
            }
        }
        if ((h.trans || h.nonbinary) && !c.out.gender && c.age >= h.reveal.gender) {
            const to = h.nonbinary ? 'nonbinary' : (c.sex === 'girl' ? 'boy' : 'girl');
            const pool = to === 'nonbinary' ? D.NAMES.nb : D.NAMES[to];
            G.prompt(s, 'kid-out', { kidId: c.id, kind: 'gender', to, newName: U.pick(pool) }, `kid-out-g-${c.id}`);
        }
        if (!c.sexuality && c.age >= h.reveal.sexuality) {
            if (h.sexuality === 'Straight') c.sexuality = 'Straight';
            else G.prompt(s, 'kid-out', { kidId: c.id, kind: 'sexuality', to: h.sexuality }, `kid-out-s-${c.id}`);
        }
        if (c.age >= 18) c.clubs = [];
    };

    K.support = (s, c, cond) => {
        if (s.cash < 600) return fail('Not enough cash', 'Support services cost $600.');
        s.cash -= 600;
        G.unlock(s, 'village');
        c.happiness = U.clamp(c.happiness + 15, 0, 100);
        G.adjust(s, 'familyHappiness', 6);
        const what = { autism: 'occupational therapy and a sensory-friendly room', adhd: 'a coach, a fidget kit and classroom accommodations', dyslexia: 'a reading specialist and audiobooks' }[cond];
        G.noteAs(c, 'Support in place 🧩', `You set ${c.name} up with ${what}. {They're} already less stressed. (-$600, +15 kid happiness)`, 'good');
        return true;
    };

    K.comeOut = (s, c, d, supportive, useName) => {
        if (d.kind === 'gender') {
            c.out.gender = true;
            if (supportive) {
                const old = c.name;
                c.gender = d.to;
                c.avatar.base = baseFor(d.to);
                if (useName) c.name = d.newName;
                c.happiness = U.clamp(c.happiness + 20, 0, 100);
                G.adjust(s, 'familyHappiness', 10);
                G.adjust(s, 'happiness', 5);
                G.unlock(s, 'proud-parent');
                G.noteAs(c, 'Proud parent 🏳️‍⚧️', `You hugged ${old} and told {them} you love {them}, no matter what. ${useName ? `${c.name} (${K.pronouns(c)}) beamed the first time you used {their} new name.` : `{They} go by ${K.pronouns(c)} now.`} (+20 kid happiness)`, 'good');
            } else rejected(s, c);
        } else {
            c.sexuality = d.to;
            c.out.sexuality = true;
            if (supportive) {
                c.happiness = U.clamp(c.happiness + 15, 0, 100);
                G.adjust(s, 'familyHappiness', 8);
                G.unlock(s, 'proud-parent');
                G.noteAs(c, 'Proud parent 🏳️‍🌈', `${c.name} came out to you as ${d.to.toLowerCase()}. You told {them} you're proud of {them}, and {they} finally relaxed. (+15 kid happiness)`, 'good');
            } else rejected(s, c);
        }
        if (supportive && s.partner && s.partner.status !== 'seeing' && s.partner.trait === 'Proud' && U.chance(0.3)) {
            G.adjustPartner(s, -5);
            G.note('Partner needs time', `${s.partner.name} is supportive, but needs some time to adjust.`, 'info');
        }
    };
    function rejected(s, c) {
        c.rejected = true;
        c.happiness = U.clamp(c.happiness - 30, 0, 100);
        G.adjust(s, 'familyHappiness', -15);
        G.adjust(s, 'happiness', -5);
        G.noteAs(c, 'A hard conversation 💔', `You told ${c.name} you needed time. {They} heard something worse. Family therapy could help you two reconnect. (-30 kid happiness, -15 family)`, 'bad');
    }
    K.healRifts = (s) => {
        const hurt = s.children.filter(c => c.rejected);
        hurt.forEach(c => { c.rejected = false; c.happiness = U.clamp(c.happiness + 20, 0, 100); });
        return hurt.map(c => c.name);
    };

    // ---- Clubs & sports -------------------------------------------------------------
    K.eligibleClubs = (c) => Object.entries(D.CLUBS).filter(([id, cl]) => c.age >= cl.minAge && c.age < 18 && !c.clubs.includes(id));
    K.likes = (c, id) => {
        const cl = D.CLUBS[id];
        if (id === 'gsa') return c.out && (c.out.gender || (c.out.sexuality && c.sexuality !== 'Straight'));
        const kinds = D.CLUB_AFFINITY[c.personality] || [];
        if (c.dx.autism && cl.kind === 'brainy') return true;
        if (c.dx.adhd && ['sport', 'arts'].includes(cl.kind) && U.chance(0.5)) return true;
        return kinds.includes(cl.kind);
    };
    K.join = (s, c, id, reluctant) => {
        c.clubs.push(id);
        if (reluctant) c.reluctant[id] = true; else delete c.reluctant[id];
        c.happiness = U.clamp(c.happiness + (reluctant ? -3 : 10), 0, 100);
        if (!reluctant) G.adjust(s, 'familyHappiness', 4);
    };
    K.encourage = (s, kidId, id) => {
        const c = s.children.find(k => k.id === kidId), cl = D.CLUBS[id];
        if (!c || !cl) return false;
        if (c.age < cl.minAge) return fail('Too young', `${cl.name} starts at age ${cl.minAge}.`);
        if (c.clubs.length >= D.MAX_CLUBS) return fail('Schedule full', `${c.name} already does ${D.MAX_CLUBS} activities. Kids need downtime too.`);
        const likes = K.likes(c, id);
        if (U.chance(likes ? 0.9 : 0.45)) {
            K.join(s, c, id, !likes);
            G.noteAs(c, `${cl.icon} Joined ${cl.name}`, likes ? `${c.name} loved the idea and signed up right away! (+${U.money(cl.fee)}/mo)` : `${c.name} agreed to try ${cl.name}... reluctantly. Keep an eye on how {they} feel about it. (+${U.money(cl.fee)}/mo)`, likes ? 'good' : 'info');
        } else {
            c.happiness = U.clamp(c.happiness - 3, 0, 100);
            G.noteAs(c, 'Hard pass', `${c.name} rolled {their} eyes. "${cl.name}? No thanks." (-3 kid happiness)`, 'bad');
        }
        return true;
    };
    K.quit = (s, kidId, id) => {
        const c = s.children.find(k => k.id === kidId);
        if (!c || !c.clubs.includes(id)) return false;
        c.clubs = c.clubs.filter(x => x !== id);
        const was = c.reluctant[id];
        delete c.reluctant[id];
        c.happiness = U.clamp(c.happiness + (was ? 8 : -8), 0, 100);
        G.note('Quit ' + D.CLUBS[id].name, was ? `${c.name} is relieved to be done with it.` : `${c.name} is bummed to stop.`, was ? 'good' : 'bad');
        return true;
    };

    // ---- Giving up custody ------------------------------------------------------------
    K.canRelinquish = (s, c) => c.age < 18 && (c.parent === 'single' || (s.partner && c.parent === s.partner.name));
    K.relinquish = (s, kidId) => {
        const c = s.children.find(k => k.id === kidId);
        if (!c || !K.canRelinquish(s, c)) return fail('Not possible', 'You can only give up custody of minors who live with you full-time.');
        s.children = s.children.filter(k => k !== c);
        s.relinquished++;
        G.adjust(s, 'happiness', -30);
        G.adjust(s, 'familyHappiness', -30);
        R.childrenHome(s).forEach(k => { k.happiness = U.clamp(k.happiness - 25, 0, 100); });
        const p = s.partner;
        let text = `${c.name} went to live with a new family through the agency. The house is very quiet. (-30 happiness, -30 family)`;
        if (p && p.status !== 'seeing') {
            const theirs = c.parent === p.name;
            G.adjustPartner(s, theirs ? -40 : -20);
            text += theirs ? ` ${p.name} is devastated. (-40 relationship)` : ` ${p.name} can't believe you did this. (-20 relationship)`;
        }
        G.note('Custody given up', text, 'bad');
        if (p && p.status !== 'seeing' && c.parent === p.name && p.score < 25 && U.chance(0.6)) {
            G.noteAs(p, "{They} can't forgive it", `${p.name} packed a bag.`, 'bad');
            BG.life.endRelationship(s, false);
        }
        return true;
    };

    // ---- Monthly --------------------------------------------------------------------------
    const WINS = ['won a trophy', 'nailed {their} recital', 'scored the winning goal', 'got a standing ovation', 'won a ribbon', 'made the regional team'];
    K.tick = (s) => {
        for (const c of s.children) {
            if (c.age >= 18) continue;
            for (const id of c.clubs) {
                const cl = D.CLUBS[id];
                if (!cl) continue;
                if (c.reluctant[id]) {
                    c.happiness = U.clamp(c.happiness - 2, 0, 100);
                    if (U.chance(0.12)) G.prompt(s, 'kid-quit', { kidId: c.id, clubId: id }, `kid-quit-${c.id}-${id}`);
                } else c.happiness = U.clamp(c.happiness + 2, 0, 100);
                if (U.chance(0.05)) {
                    G.adjust(s, 'happiness', 6); G.adjust(s, 'familyHappiness', 8);
                    G.noteAs(c, `${cl.icon} Proud moment`, `${c.name} ${U.pick(WINS)} at ${cl.name}! (+6 happiness, +8 family)`, 'good');
                } else if (cl.kind === 'sport' && U.chance(0.02)) {
                    s.cash -= 250;
                    G.note('Sprained ankle 🩹', `${c.name} got hurt at ${cl.name}. Urgent care: ${U.money(-250)}.`, 'bad');
                }
            }
            if (c.age >= 5 && c.clubs.length < D.MAX_CLUBS && U.chance(0.05)) {
                const wants = K.eligibleClubs(c).filter(([id]) => K.likes(c, id));
                if (wants.length) G.prompt(s, 'kid-club', { kidId: c.id, clubId: U.pick(wants)[0] }, `kid-club-${c.id}`);
            }
        }
    };
})(window.BG = window.BG || {});
