/* Neurodivergence as people, not penalties. Autistic and ADHD people (your kids, and you) each
   get a profile: how it actually shows up for them. Some are studious from day one; some
   struggle early and take off later; some have one consuming interest that turns into a
   career. Support (diagnosis, accommodations, the right clubs) changes the trajectory a lot. */
(function (BG) {
    const D = BG.data, U = BG.util, G = BG.game;
    const K = BG.kids;
    const ND = BG.neuro = {};
    const skillName = (k) => (D.SKILLS[k] || k).split(' ').slice(1).join(' ').toLowerCase() || k;

    // skills: monthly growth bonus while a kid. grades: GPA drift per month. early/later: before 13 / from 15.
    D.ND_PROFILES = {
        deep: { cond: 'autism', icon: '🔭', name: 'Deep diver', desc: 'One consuming special interest they know more about than most adults. Given room to dig, it can become a remarkable career.', interest: 0.45, grades: 0, social: -1, star: 0.3 },
        systemizer: { cond: 'autism', icon: '🧮', name: 'Systemizer', desc: 'Loves rules, patterns and getting it exactly right. Often the most studious kid in class.', skills: { smarts: 0.25, drive: 0.1 }, grades: 0.012, social: -1, star: 0.2, apt: ['accounting', 'tech'] },
        sensory: { cond: 'autism', icon: '🎧', name: 'Sensory-sensitive', desc: 'Loud rooms and scratchy tags are genuinely painful. In a calm space they focus beautifully.', skills: { creative: 0.15 }, grades: -0.006, social: -2, supportFix: true, star: 0.12 },
        masker: { cond: 'autism', icon: '🎭', name: 'Masker', desc: 'Looks "fine" at school and falls apart at home. Exhausting, and easy to miss without support.', skills: { social: 0.15 }, grades: 0.004, stress: 8, supportFix: true, star: 0.1 },
        bloomer: { cond: 'both', icon: '🌱', name: 'Late bloomer', desc: 'Struggles early (grades, friends, frustration), then something clicks in the teen years. Often surprisingly successful adults.', early: -0.012, later: 0.02, star: 0.25 },
        hyperfocus: { cond: 'adhd', icon: '⚡', name: 'Hyperfocuser', desc: 'Can\'t do the boring worksheet, can do 9 hours straight on what fascinates them. Inconsistent grades, brilliant bursts.', interest: 0.3, grades: -0.004, star: 0.3, burst: true },
        restless: { cond: 'adhd', icon: '🏃', name: 'Restless engine', desc: 'Endless energy, risk-taking and charm. Hard in a classroom, great on a field, a stage, or running a business.', skills: { athletic: 0.2, business: 0.15, social: 0.1 }, grades: -0.008, star: 0.25, apt: ['business'] },
        firehose: { cond: 'adhd', icon: '🎨', name: 'Creative firehose', desc: 'Ideas faster than they can write them down. Unfinished projects everywhere, and some brilliant finished ones.', skills: { creative: 0.3 }, grades: -0.006, star: 0.2, apt: ['art', 'writing', 'music'] },
        scattered: { cond: 'adhd', icon: '🌀', name: 'Scattered', desc: 'Lost homework, missed deadlines, real frustration. With support (meds, coaching, accommodations) it gets much easier.', grades: -0.015, supportFix: true, star: 0.08 }
    };
    const INTEREST_APT = { smarts: 'tech', creative: 'art', business: 'business', athletic: 'service', social: 'politics', drive: 'business' };
    ND.roll = (cond) => {
        const pool = Object.entries(D.ND_PROFILES).filter(([, p]) => p.cond === cond || p.cond === 'both');
        return U.pick(pool)[0];
    };
    ND.profilesOf = (x) => Object.values(x.ndProfile || {}).filter(Boolean).map(id => D.ND_PROFILES[id]);

    // ---- Kids (your children) ------------------------------------------------------------------
    const make = K.make;
    K.make = (s, o) => {
        const c = make(s, o), h = c.hidden || {};
        c.ndProfile = { autism: h.autism ? ND.roll('autism') : null, adhd: h.adhd ? ND.roll('adhd') : null };
        c.ndInterest = U.pick(['smarts', 'creative', 'business', 'athletic', 'social']);
        // Systemizers lean studious, restless kids lean active: personality follows the brain, not the other way round.
        if (c.ndProfile.autism === 'systemizer' && U.chance(0.5)) c.personality = 'Studious';
        if (c.ndProfile.adhd === 'restless' && U.chance(0.5)) c.personality = U.pick(['Active', 'Rambunctious']);
        if (c.ndProfile.autism === 'deep' && U.chance(0.4)) c.personality = U.pick(['Curious', 'Quiet']);
        return c;
    };
    const supported = (s, c) => !!(c.supported || (s.staff && s.staff.tutor) || (s.staff && s.staff.nanny));
    const grow = K.growSkills;
    K.growSkills = (s, c) => {
        grow(s, c);
        const add = (k, n) => { c.skills[k] = U.clamp(c.skills[k] + n, 0, 100); };
        const sup = supported(s, c), fit = (c.clubs || []).some(id => (D.CLUB_SKILLS[id] || {})[c.ndInterest]);
        for (const p of ND.profilesOf(c)) {
            for (const [k, n] of Object.entries(p.skills || {})) add(k, n);
            if (p.interest) add(c.ndInterest, p.interest * (fit ? 1.6 : 1) * (sup ? 1.2 : 1));
            if (p.early && c.age < 13) { c.happiness = U.clamp(c.happiness - (sup ? 0.2 : 0.6), 0, 100); add('drive', -0.05); }
            if (p.later && c.age >= 15) for (const k of Object.keys(c.skills)) add(k, p.later * 5);
            if (p.supportFix && !sup && c.age >= 5) c.happiness = U.clamp(c.happiness - 0.5, 0, 100);
        }
    };
    const parts = K.successParts;
    K.successParts = (s, c) => {
        const out = parts(s, c);
        const ps = ND.profilesOf(c);
        if (!ps.length) return out;
        const sup = supported(s, c), dx = c.dx && (c.dx.autism || c.dx.adhd);
        let adj = 0;
        for (const p of ps) {
            if (p.supportFix) adj += sup || dx ? 2 : -6;
            if (p.early && c.age < 13) adj -= 4;
            if (p.later && c.age >= 15) adj += 5;
            if (p.interest && (c.skills || {})[c.ndInterest] >= 70) adj += 6;
        }
        out.nd = adj; out.total = Math.round(U.clamp(out.total + adj, 0, 100));
        return out;
    };
    // Some neurodivergent kids become exceptional adults: the special interest pays off.
    const STAR = { smarts: ['Renowned research scientist', 'Founder of a deep-tech company'], creative: ['Award-winning artist', 'Celebrated game designer'], business: ['Serial entrepreneur', 'Founder of a fast-growing company'], athletic: ['Olympic athlete', 'Pro athlete'], social: ['Beloved public figure', 'Bestselling author and speaker'], drive: ['Self-made executive', 'Founder & CEO'] };
    const launch = K.launch;
    K.launch = (s, c) => {
        launch(s, c);
        const a = c.adult, ps = ND.profilesOf(c);
        if (!a || !ps.length) return;
        const p = Math.max(...ps.map(x => x.star)) * (supported(s, c) || (c.dx && Object.values(c.dx).some(Boolean)) ? 1.3 : 0.7) * ((c.skills || {})[c.ndInterest] >= 65 ? 1.5 : 0.6);
        if (U.chance(p)) {
            a.career = U.pick(STAR[c.ndInterest] || STAR.smarts);
            a.income = Math.round(Math.max(a.income * 2.5, 18000) / 50) * 50; a.tier = 3; a.exceptional = true;
            G.unlock(s, 'star-kid');
            G.noteAs(c, `🌟 ${c.name} found {their} thing`, `The ${skillName(c.ndInterest)} obsession everyone worried about became the whole story. ${c.name} is now a ${a.career.toLowerCase()} (${U.money(a.income)}/mo).`, 'good');
        }
    };
    const support = K.support;
    K.support = (s, c, cond) => { const ok = support(s, c, cond); if (ok) c.supported = true; return ok; };
    // When a kid is diagnosed, tell the parent what it looks like for THIS kid.
    const birthday = K.birthday;
    K.birthday = (s, c) => {
        const before = { ...(c.dx || {}) };
        birthday(s, c);
        for (const k of ['autism', 'adhd']) if (c.dx && c.dx[k] && !before[k] && c.ndProfile && c.ndProfile[k]) {
            const p = D.ND_PROFILES[c.ndProfile[k]];
            G.noteAs(c, `${p.icon} What it looks like for ${c.name}: ${p.name}`, `${p.desc}${p.interest ? ` {Their} big interest: ${skillName(c.ndInterest)}. Clubs in that area will make {them} light up.` : ''}`, 'info');
        }
    };

    // ---- You ----------------------------------------------------------------------------------------
    ND.ensure = (s) => {
        const n = s.neuro;
        if (!n) return;
        n.profile = n.profile || {};
        if (n.autism && !n.profile.autism) n.profile.autism = ND.roll('autism');
        if (n.adhd && !n.profile.adhd) n.profile.adhd = ND.roll('adhd');
        if (!n.interest) n.interest = U.pick(['smarts', 'creative', 'business', 'athletic', 'social']);
    };
    ND.mine = (s) => { ND.ensure(s); return Object.values(s.neuro.profile || {}).filter(Boolean).map(id => D.ND_PROFILES[id]); };
    ND.supported = (s) => !!(s.neuro.dxADHD || s.neuro.dxAutism || s.neuro.medicated);
    // Growing up neurodivergent (when you play from childhood).
    const chTick = BG.childhood.tick;
    BG.childhood.tick = (s, b) => {
        const r = chTick(s, b);
        const k = s.kid; if (!k || s.stage !== 'child') return r;
        const a = U.age(s.month, s), f = s.family;
        const sup = ND.supported(s) || (f && f.love >= 70 && f.generosity >= 50);
        for (const p of ND.mine(s)) {
            for (const [n, v] of Object.entries(p.skills || {})) k.skills[n] = U.clamp(k.skills[n] + v * 0.8, 0, 100);
            if (p.interest) k.skills[s.neuro.interest] = U.clamp(k.skills[s.neuro.interest] + p.interest * (k.clubs.some(id => (D.CLUB_SKILLS[id] || {})[s.neuro.interest]) ? 1.5 : 1), 0, 100);
            if (a >= 6) k.gpa = U.clamp(Math.round((k.gpa + (p.grades || 0) * (p.supportFix && sup ? 0.3 : 1) + (p.early && a < 13 ? p.early : 0) + (p.later && a >= 15 ? p.later : 0)) * 1000) / 1000, 0, 4);
            if (p.supportFix && !sup && U.chance(0.04)) G.adjust(s, 'happiness', -4);
        }
        // Families notice eventually (sooner if they're paying attention).
        if (a >= 5 && f && U.chance(0.015 + f.love / 4000)) {
            if (s.neuro.autism && !s.neuro.dxAutism) { s.neuro.dxAutism = true; G.note('🧩 A diagnosis', `Your parents took you for an evaluation: you're autistic. ${f.love >= 60 ? 'They read everything they could find and changed a lot at home.' : 'They weren\'t sure what to do with it.'}`, 'info'); }
            else if (s.neuro.adhd && !s.neuro.dxADHD && a >= 6) { s.neuro.dxADHD = true; G.note('⚡ A diagnosis', `A teacher suggested an evaluation: you have ADHD. ${f.generosity >= 50 ? 'Your parents set up a coach and classroom accommodations.' : 'It explained a lot.'}`, 'info'); }
        }
        return r;
    };
    // Adult life: strengths, and the cost of masking without support.
    ND.tick = (s) => {
        for (const p of ND.mine(s)) {
            if (p.burst && U.chance(0.05)) {
                const c = s.creative, v = s.venture;
                if (c) c.skill = Math.min(100, c.skill + 4); else if (v) v.traction = Math.min(100, v.traction + 3); else BG.upbringing.addApt(s, INTEREST_APT[s.neuro.interest] || 'tech', 2);
                G.adjust(s, 'happiness', 4);
                G.note('⚡ Hyperfocus', `You lost a whole weekend to ${c ? 'your craft' : v ? 'the company' : `${skillName(s.neuro.interest)}`} and came out the other side with something great. (+4 happiness)`, 'good');
            }
            if (p.interest && U.chance(0.2)) BG.upbringing.addApt(s, INTEREST_APT[s.neuro.interest] || 'tech', 0.3);
        }
    };
    const stress = BG.legacy.stressSources;
    BG.legacy.stressSources = (s) => {
        const out = stress(s);
        if (s.stage && s.stage !== 'adult') return out;
        for (const p of ND.mine(s)) if (p.stress) out.push([`${p.icon} ${p.name}${ND.supported(s) ? ' (supported)' : ''}`, ND.supported(s) ? Math.round(p.stress / 3) : p.stress]);
        return out;
    };
    // Into adulthood: your profile feeds your experience.
    const fin = BG.upbringing.finalize;
    BG.upbringing.finalize = (s) => {
        fin(s);
        for (const p of ND.mine(s)) {
            for (const a of p.apt || []) BG.upbringing.addApt(s, a, 12);
            if (p.interest) BG.upbringing.addApt(s, INTEREST_APT[s.neuro.interest] || 'tech', 18);
            if (p.later) BG.upbringing.addWisdom(s, 5);
        }
    };
    BG.state.fixups.push((s) => { ND.ensure(s); for (const c of s.children) if (!c.ndProfile) { const h = c.hidden || {}; c.ndProfile = { autism: h.autism ? ND.roll('autism') : null, adhd: h.adhd ? ND.roll('adhd') : null }; c.ndInterest = c.ndInterest || U.pick(['smarts', 'creative', 'business', 'athletic', 'social']); } });
})(window.BG = window.BG || {});
