/* Professions with real requirements and ladders: police, firefighters, nurses, doctors, lawyers,
   accountants, designers, engineers. Each can be done as an employee, a freelancer (full time
   or as a side gig), by owning a practice, or as a consultant once you're senior enough.
   Adults without the right degree can go back to school (academies, programs, grad school). */
(function (BG) {
    const D = BG.data, R = BG.rules, U = BG.util, G = BG.game;
    const UB = BG.upbringing;
    const P = BG.professions = {};
    const fail = (t, x) => { G.note(t, x, 'bad'); return false; };

    P.hasBachelor = (s) => !!(s.education && D.COLLEGES[s.education.college] && D.COLLEGES[s.education.college].years !== 2) || (s.credentials || []).includes('online');
    P.qualified = (s, track) => {
        const T = D.PROFESSIONS[track], cr = s.credentials || [];
        if (cr.includes(T.need.program)) return true;
        return !!(T.need.majors && s.education && T.need.majors.includes(s.education.major));
    };
    P.programBlock = (s, id) => {
        const p = D.PROGRAMS[id];
        if ((s.credentials || []).includes(id)) return 'Done';
        if (s.training) return 'Already in a program';
        if (p.needs === 'bachelor' && !P.hasBachelor(s)) return 'Needs a bachelor\'s degree';
        if (s.venture) return 'You\'re running a startup';
        return '';
    };
    P.enroll = (s, id) => {
        const p = D.PROGRAMS[id];
        if (!p) return false;
        const block = P.programBlock(s, id);
        if (block) return fail('Can\'t enroll', block);
        if (p.cost > s.cash) s.loans.push({ id: U.uid(), type: 'student', amount: p.cost, rate: 0.0045, dueMonth: s.month + p.months + 121, payment: Math.round(p.cost * 0.0045 / (1 - Math.pow(1.0045, -120))) });
        else s.cash -= p.cost;
        s.training = { id, left: p.months, total: p.months };
        if (!p.part) {
            s.prevCareer = { income: s.income || s.previousIncome, job: s.job };
            s.previousIncome = s.income || s.previousIncome;
            s.income = p.pay; s.unemployedMonths = 0; s.jobOffers = [];
            s.job = { title: `${p.name} student`, mode: 'onsite', happinessMod: -1 };
            if (s.profession && s.profession.branch === 'job') s.profession = null;
        }
        G.note(`${p.icon} Enrolled: ${p.name}`, `${p.months} months.${p.cost ? ` ${U.money(p.cost)}${p.cost > s.cash ? ' in student loans' : ''}.` : ''}${p.part ? ' You keep your job.' : p.pay ? ` Paid ${U.money(p.pay)}/mo while you train.` : ' No salary while you study.'}`, 'info');
        return true;
    };

    // ---- Getting in ----------------------------------------------------------------------------
    const lawMult = (s, track) => (s.laws || []).reduce((m, id) => m * (((D.POLICIES[id] || {}).careers || {})[track] || 1), 1);
    P.salary = (s, track, level) => Math.round(D.PROFESSIONS[track].ladder[level][1] * (1 + UB.apt(s, D.PROFESSIONS[track].apt) / 400) * lawMult(s, track) / 50) * 50;
    P.peak = (s, track) => ((s.careerPeak || {})[track] ?? -1);
    P.branchBlock = (s, track, branch) => {
        const T = D.PROFESSIONS[track], B = T[branch];
        if (!P.qualified(s, track)) return `Needs ${T.need.majors ? `a ${T.need.majors.map(m => D.MAJORS[m].name).join(' / ')} degree or ` : ''}${D.PROGRAMS[T.need.program].name}`;
        if (s.training && !D.PROGRAMS[s.training.id].part) return 'Finish your training first';
        if (branch !== 'job' && B.level && P.peak(s, track) < B.level) return `Needs experience: reach ${T.ladder[B.level][0]} first`;
        if (branch === 'own' && s.cash < B.cost) return `Costs ${U.money(B.cost)} to set up`;
        return '';
    };
    P.enter = (s, track, branch, side) => {
        const T = D.PROFESSIONS[track];
        if (!T || !D.BRANCHES[branch]) return false;
        const block = P.branchBlock(s, track, branch);
        if (block) return fail('Not yet', block);
        if (s.venture && !side) return fail('One full-time thing', `You're running ${s.venture.name} full-time.`);
        const apt = UB.apt(s, T.apt);
        if (branch === 'job') {
            const odds = U.clamp(0.5 + apt / 200 + (UB.has(s, 'bookworm') ? 0.05 : 0) + (s.economy - 50) / 300, 0.15, 0.95);
            if (!U.chance(odds)) return fail('Not this time', `The ${T.name.toLowerCase()} job went to someone else. (Your odds were about ${Math.round(odds * 100)}%. Experience in ${D.APTITUDES[T.apt].name.toLowerCase()} helps.)`);
        }
        if (branch === 'own') s.cash -= T.own.cost;
        if (side) {
            if (branch !== 'freelance') return fail('Side gigs are freelance', 'Only freelancing works next to another job.');
            s.sideGig = { track, months: 0, pay: 0 };
            G.note(`${T.icon} Side gig: ${T.freelance.title}`, 'You\'ll take clients on nights and weekends. Pay swings month to month.', 'good');
            return true;
        }
        if (s.creative && s.creative.fulltime) s.creative.fulltime = false;
        s.unemployedMonths = 0; s.jobOffers = [];
        s.profession = { track, branch, level: 0, months: 0, pay: 0 };
        if (branch === 'job') { s.income = P.salary(s, track, 0); s.job = { title: T.ladder[0][0], mode: 'onsite', happinessMod: 0 }; }
        else { s.income = 0; s.job = { title: T[branch].title, mode: branch === 'freelance' ? 'remote' : 'hybrid', happinessMod: branch === 'own' ? -1 : 0 }; P.rollPay(s); }
        s.careerPeak = s.careerPeak || {};
        s.careerPeak[track] = Math.max(P.peak(s, track), 0);
        G.unlock(s, 'professional');
        G.note(`${T.icon} ${s.job.title}`, branch === 'job' ? `Hired at ${U.money(s.income)}/mo. Promotions come with time and experience.` : `${D.BRANCHES[branch].desc}`, 'good');
        return true;
    };
    P.leave = (s, side) => {
        if (side) { if (!s.sideGig) return false; G.note('Side gig closed', 'No more nights and weekends with clients.', 'info'); s.sideGig = null; return true; }
        if (!s.profession) return false;
        const T = D.PROFESSIONS[s.profession.track];
        if (s.profession.branch === 'own') { const back = Math.round(T.own.cost * 0.4); s.cash += back; G.note('Practice sold', `You sold the practice for ${U.money(back)}.`, 'info'); }
        s.profession = null; s.previousIncome = s.income || s.previousIncome; s.income = 0;
        s.unemployedMonths = 1; s.job = { title: 'Job hunting', mode: 'onsite', happinessMod: 0 };
        G.note('Left your profession', 'You started looking for something new.', 'info');
        return true;
    };
    // Variable income for freelancers, owners and consultants (paid next month through the budget).
    P.rollPay = (s) => {
        const p = s.profession;
        if (!p || p.branch === 'job') return;
        const T = D.PROFESSIONS[p.track], B = T[p.branch], apt = UB.apt(s, T.apt);
        const ramp = p.branch === 'own' ? Math.min(1, 0.25 + p.months / 36) : Math.min(1, 0.4 + p.months / 24);
        const skill = U.clamp(0.25 + apt / 140 + p.months / 240 + (s.wisdom || 0) / 400, 0, 1);
        const swing = p.branch === 'freelance' ? U.rand(0.5, 1.3) : p.branch === 'own' ? U.rand(0.6, 1.4) : U.rand(0.8, 1.15);
        p.pay = Math.round((B.pay[0] + (B.pay[1] - B.pay[0]) * skill * ramp) * swing * (s.economy / 100 + 0.5) * lawMult(s, p.track) / 50) * 50;
    };

    // ---- Monthly ----------------------------------------------------------------------------------
    P.tick = (s) => {
        // A layoff or a job found elsewhere ends the professional career quietly.
        if (s.profession) { const p = s.profession, T = D.PROFESSIONS[p.track], want = p.branch === 'job' ? T.ladder[p.level][0] : T[p.branch].title; if (!s.job || s.job.title !== want) s.profession = null; }
        if (s.training && --s.training.left <= 0) {
            const p = D.PROGRAMS[s.training.id];
            s.credentials = [...new Set([...(s.credentials || []), s.training.id])];
            s.training = null;
            if (!p.part) { s.income = 0; s.unemployedMonths = 1; s.job = { title: 'Job hunting', mode: 'onsite', happinessMod: 0 }; }
            UB.addWisdom(s, 2);
            G.note(`🎓 Finished: ${p.name}`, `You're qualified. ${s.training === null && !p.part ? 'Apply for a job in your new field (Work tab).' : ''}`, 'good');
        }
        const p = s.profession;
        if (p) {
            const T = D.PROFESSIONS[p.track], apt = UB.apt(s, T.apt);
            p.months++;
            UB.addApt(s, T.apt, 0.4);
            if (p.branch === 'job') {
                const step = T.ladder[p.level];
                if (step[2] && p.months >= step[2] * (1 - apt / 300) && U.chance(0.12 + apt / 500 + BG.legacy.jobHelp(s) / 2 + (UB.has(s, 'leader') && p.level >= 1 ? 0.05 : 0))) {
                    p.level++; p.months = 0;
                    s.careerPeak[p.track] = Math.max(P.peak(s, p.track), p.level);
                    s.income = P.salary(s, p.track, p.level); s.job.title = T.ladder[p.level][0];
                    G.adjust(s, 'happiness', 8);
                    G.note(`${T.icon} Promoted: ${T.ladder[p.level][0]}`, `${U.money(s.income)}/mo now. (+8 happiness)`, 'good');
                    if (p.level === T.ladder.length - 1) G.unlock(s, 'top-of-field');
                }
            } else {
                if (p.branch === 'own' && p.months < 18 && U.chance(0.012 * (1.5 - apt / 100))) {
                    G.adjust(s, 'happiness', -12);
                    G.note(`${T.icon} The practice closed`, `${T.own.title.replace(' owner', '')}: not enough clients to keep the lights on. (-12 happiness)`, 'bad');
                    s.profession = null; s.unemployedMonths = 1; s.job = { title: 'Job hunting', mode: 'onsite', happinessMod: 0 };
                    return;
                }
                P.rollPay(s);
            }
            // Dangerous jobs.
            if (['police', 'fire'].includes(p.track) && p.branch === 'job' && U.chance(0.006)) { s.health = 'Sick'; G.adjust(s, 'happiness', -12); G.note(p.track === 'fire' ? '🔥 Injured on the job' : '🚨 Injured on duty', p.track === 'fire' ? 'A ceiling came down in a house fire. You\'ll heal. (-12 happiness)' : 'A traffic stop went wrong. You\'ll heal. (-12 happiness)', 'bad'); }
        }
        if (s.sideGig) {
            const T = D.PROFESSIONS[s.sideGig.track], apt = UB.apt(s, T.apt);
            s.sideGig.months++;
            s.sideGig.pay = Math.round(T.freelance.pay[0] * 0.4 + T.freelance.pay[1] * 0.35 * U.clamp(0.2 + apt / 140 + s.sideGig.months / 120, 0, 1) * U.rand(0.4, 1.2));
            UB.addApt(s, T.apt, 0.15);
        }
    };
    const budget = R.budget;
    R.budget = (s) => {
        const b = budget(s);
        if (s.stage && s.stage !== 'adult') return b;
        const add = (key, label, amount) => { amount = Math.round(amount); if (!amount) return; b.lines.push({ key, label, amount, taxable: true }); b.toCash += amount; b.net += amount; };
        if (s.profession && s.profession.branch !== 'job') add('practice', `${D.PROFESSIONS[s.profession.track].icon} ${D.PROFESSIONS[s.profession.track][s.profession.branch].title}`, s.profession.pay);
        if (s.sideGig) add('sidegig', `${D.PROFESSIONS[s.sideGig.track].icon} Side gig: ${D.PROFESSIONS[s.sideGig.track].freelance.title.toLowerCase()}`, s.sideGig.pay);
        return b;
    };
    const stress = BG.legacy.stressSources;
    BG.legacy.stressSources = (s) => {
        const out = stress(s);
        if (s.profession && s.profession.branch === 'own') out.push(['🏪 Running a practice', 10]);
        if (s.sideGig) out.push(['🧑‍💻 Side gig', 5]);
        if (s.training) out.push([`🎓 ${D.PROGRAMS[s.training.id].name}`, D.PROGRAMS[s.training.id].part ? 8 : 6]);
        if (s.profession && ['doctor', 'nurse', 'police', 'fire'].includes(s.profession.track) && s.profession.branch === 'job') out.push(['🚑 High-pressure job', 6]);
        return out;
    };
    // A regular job offer or quitting replaces your profession.
    const accept = BG.career.accept, quit = BG.career.quit;
    BG.career.accept = (s, id) => { const ok = accept(s, id); if (ok) s.profession = null; return ok; };
    BG.career.quit = (s) => { const ok = quit(s); if (ok) s.profession = null; return ok; };
    // A college degree counts as a credential for professions.
    BG.state.fixups.push((s) => { if (!s.credentials) s.credentials = []; if (!s.careerPeak) s.careerPeak = {}; });
})(window.BG = window.BG || {});
