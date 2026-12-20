/* Part-time degrees for working adults: evening/online bachelor's and master's programs.
   You keep your job, pay tuition monthly (or with a grad loan, or partly with your employer's help),
   carry extra stress for a couple of years, and get a raise and better offers when you finish. */
(function (BG) {
    const D = BG.data, R = BG.rules, U = BG.util, G = BG.game, V = BG.views, ui = BG.ui;
    const GS = BG.grad = {};
    const { btn, card, meter, pill, esc } = V.helpers;
    const $ = U.money;
    const S = () => BG.state.current;
    const say = (t, x, tone = 'good') => { G.note(t, x, tone); return true; };
    const fail = (t, x) => { G.note(t, x, 'bad'); return false; };

    // months: part-time length. tuition: per month. mult: salary multiplier when you finish (flat: + $/mo).
    D.GRAD = {
        ba: { icon: '🎓', name: 'Online bachelor\'s degree', months: 48, tuition: 450, mult: 1.15, bachelor: true, desc: 'Evenings and weekends. Opens the door to master\'s programs.' },
        mba: { icon: '📊', name: 'Part-time MBA', months: 36, tuition: 1600, mult: 1.22, needs: true, skill: 'business', desc: 'The classic. A big network and a big raise.' },
        mscs: { icon: '💻', name: 'MS in Computer Science (online)', months: 30, tuition: 950, mult: 1.17, needs: true, desc: 'Hard, nights-only, very well paid after.' },
        msf: { icon: '📈', name: 'MS in Finance', months: 24, tuition: 1300, mult: 1.15, needs: true, desc: 'Valuation, markets, and a line recruiters love.' },
        msn: { icon: '🩺', name: 'MS in Nursing (NP track)', months: 30, tuition: 900, mult: 1.2, needs: true, desc: 'Become a nurse practitioner.' },
        med: { icon: '🍎', name: 'Master of Education', months: 24, tuition: 550, flat: 650, needs: true, desc: 'Teachers get a pay bump on the salary schedule.' },
        mpa: { icon: '🏛️', name: 'Master of Public Administration', months: 24, tuition: 800, mult: 1.1, needs: true, politics: true, desc: 'Policy, budgets, and a head start in politics.' },
        mfa: { icon: '✍️', name: 'Low-residency MFA', months: 24, tuition: 700, mult: 1.04, needs: true, creative: true, desc: 'Write or make art seriously. Small raise, big craft.' }
    };
    D.ACHIEVEMENTS.push({ id: 'night-school', icon: '🌙', title: 'Night Owl Scholar', desc: 'Finish a part-time degree while working.' });

    GS.hasBachelor = (s) => !!(s.degree || s.education || (s.gradDone || []).some(id => D.GRAD[id] && D.GRAD[id].bachelor));
    GS.block = (s, id) => {
        const p = D.GRAD[id];
        if (s.stage && s.stage !== 'adult') return 'For working adults';
        if ((s.gradDone || []).includes(id)) return 'Already finished';
        if (s.grad) return 'One program at a time';
        if (p.needs && !GS.hasBachelor(s)) return 'Needs a bachelor\'s degree first';
        if (p.bachelor && GS.hasBachelor(s)) return 'You already have one';
        return '';
    };
    GS.employerHelp = (s) => (R.hasJob(s) && s.income >= 3000 ? Math.min(437, Math.round(D.GRAD.mba.tuition)) : 0); // up to $5,250/yr is tax-free
    GS.enroll = (s, id, how) => {
        const p = D.GRAD[id]; if (!p) return false;
        const b = GS.block(s, id); if (b) return fail('Can\'t enroll', b);
        const help = how !== 'loan' && GS.employerHelp(s) && U.chance(0.45) ? Math.min(p.tuition, GS.employerHelp(s)) : 0;
        s.grad = { id, month: 0, gpa: 3.3, loan: 0, how: how === 'loan' ? 'loan' : 'pay', help, paused: false, started: s.month };
        G.adjust(s, 'happiness', 3);
        return say(`${p.icon} Enrolled: ${p.name}`, `${p.months} months part-time, ${$(p.tuition)}/mo.${help ? ` Good news: your employer's tuition assistance covers ${$(help)}/mo.` : ''}${how === 'loan' ? ' Paid with a grad loan: nothing now, but it becomes student debt when you finish.' : ''} Expect less free time and more stress.`);
    };
    GS.cost = (s) => { const g = s.grad; if (!g || g.paused) return 0; return Math.max(0, D.GRAD[g.id].tuition - g.help); };
    GS.study = (s) => {
        const g = s.grad; if (!g || g.paused) return false;
        if (s.monthly.gradStudy) return fail('Already studied', 'One study push a month.');
        s.monthly.gradStudy = true; g.gpa = Math.min(4, g.gpa + 0.08); g.month += 0.25; s.stress = U.clamp((s.stress || 0) + 2, 0, 100);
        return say('📚 Weekend in the library', 'You got ahead on readings and nailed a project. (+GPA, a little faster to finish)', 'info');
    };
    GS.pause = (s) => { const g = s.grad; if (!g) return false; g.paused = !g.paused; return say(g.paused ? '⏸️ Taking a term off' : '▶️ Back in class', g.paused ? 'No tuition and no progress while you\'re paused.' : 'Welcome back.', 'info'); };
    const toLoan = (s, amt) => { if (amt <= 0) return; s.loans.push({ id: U.uid(), type: 'student', amount: Math.round(amt), rate: 0.0055, dueMonth: s.month + 121, payment: Math.round(amt * 0.0055 / (1 - Math.pow(1.0055, -120))) }); };
    GS.drop = (s) => {
        const g = s.grad; if (!g) return false; const p = D.GRAD[g.id];
        toLoan(s, g.loan); s.grad = null; G.adjust(s, 'happiness', -4);
        return say(`${p.icon} Dropped out`, `You left the ${p.name.toLowerCase()} after ${Math.floor(g.month)} months.${g.loan ? ` ${$(g.loan)} in grad loans is now student debt.` : ''}`, 'info');
    };
    GS.finish = (s) => {
        const g = s.grad, p = D.GRAD[g.id];
        toLoan(s, g.loan);
        s.gradDone = [...(s.gradDone || []), g.id]; s.grad = null;
        const working = R.hasJob(s) && !s.unemployedMonths;
        const gpaBoost = 1 + (g.gpa - 3) * 0.03;
        if (p.mult) { const m = 1 + (p.mult - 1) * gpaBoost; if (working) s.income = Math.round(s.income * m); s.previousIncome = Math.round(s.previousIncome * m); }
        if (p.flat) { if (working) s.income += p.flat; s.previousIncome += p.flat; }
        if (p.bachelor) s.degree = s.degree || 'Bachelor\'s (online)';
        if (p.politics) s.wisdom = (s.wisdom || 0) + 3;
        if (p.creative && s.creative) s.creative.skill = Math.min(100, (s.creative.skill || 0) + 10);
        s.upgrades.network = s.upgrades.network || g.id === 'mba';
        G.adjust(s, 'happiness', 15); G.unlock(s, 'night-school');
        return say(`🎓 You graduated: ${p.name}!`, `GPA ${g.gpa.toFixed(2)}. ${p.mult ? `Your pay goes up about ${Math.round((p.mult - 1) * gpaBoost * 100)}%` : `Your pay goes up ${$(p.flat)}/mo`}${working ? ` (now ${$(s.income)}/mo)` : ' once you\'re working again'}.${g.loan ? ` Grad loans: ${$(g.loan)}.` : ''} You did it at night, after work. That counts double.`);
    };
    GS.tick = (s) => {
        const g = s.grad; if (!g || (s.stage && s.stage !== 'adult')) return;
        if (g.paused) return;
        const p = D.GRAD[g.id];
        if (g.how === 'loan') g.loan += p.tuition - g.help;
        g.month++;
        s.stress = U.clamp((s.stress || 0) + 3, 0, 100);
        G.adjust(s, 'happiness', -1); G.adjust(s, 'socialLife', -1);
        // Grades drift with stress and how much life is going on.
        g.gpa = U.clamp(g.gpa + (U.gauss() * 0.04) - ((s.stress || 0) > 75 ? 0.04 : 0) + (s.monthly.gradStudy ? 0 : -0.005), 1.5, 4);
        if (U.chance(0.05)) G.note(`${p.icon} Night class`, U.pick(['Group project: one person did all the work. It was you.', 'A professor who works in the industry offered you an intro.', 'You wrote a paper on your lunch break.', 'Midterms, a work deadline and a sick kid in the same week. You survived.']), 'info');
        if ((s.stress || 0) > 90 && U.chance(0.08)) G.note('😵 Burning out', 'Work plus school is a lot. You could pause a term (no tuition, no progress).', 'bad');
        if (g.month >= p.months) GS.finish(s);
    };
    // Budget: tuition (adults only; nothing if paid by loan).
    const budget = R.budget;
    R.budget = (s) => {
        const b = budget(s);
        const g = s.grad; if (!g || (s.stage && s.stage !== 'adult') || g.how === 'loan' || g.paused) return b;
        const amt = GS.cost(s); if (!amt) return b;
        b.lines.push({ key: 'grad', label: `${D.GRAD[g.id].icon} ${D.GRAD[g.id].name} tuition`, amount: -amt }); b.toCash -= amt; b.net -= amt;
        return b;
    };
    const ptick = BG.persona.tick;
    BG.persona.tick = (s, ...r) => { const out = ptick(s, ...r); GS.tick(s); return out; };

    // ---- Work tab card --------------------------------------------------------------------------------
    GS.card = (s) => {
        if (s.stage && s.stage !== 'adult') return '';
        const g = s.grad;
        if (g) {
            const p = D.GRAD[g.id];
            return card(`${p.icon} ${p.name} <small>(part-time)</small>`, `<label>Progress <b>${Math.floor(g.month)} of ${p.months} months</b>${g.paused ? ' ' + pill('Paused', 'info') : ''}</label>${meter(g.month / p.months * 100, { tone: 'accent' })}
                <div class="kv-grid"><div class="kv"><span>GPA</span><strong>${g.gpa.toFixed(2)}</strong></div><div class="kv"><span>${g.how === 'loan' ? 'Grad loan so far' : 'You pay'}</span><strong>${g.how === 'loan' ? $(g.loan) : `${$(GS.cost(s))}/mo`}</strong></div>${g.help ? `<div class="kv"><span>Employer pays</span><strong>${$(g.help)}/mo</strong></div>` : ''}</div>
                <div class="row wrap">${btn('grad-study', '📚 Study extra this month', { disabled: g.paused || !!s.monthly.gradStudy })}${btn('grad-pause', g.paused ? '▶️ Resume' : '⏸️ Take a term off', { kind: 'ghost' })}${btn('grad-drop', 'Drop out', { kind: 'ghost' })}</div>
                <small>Each month: +3 stress, a little less happiness and free time. A higher GPA means a slightly bigger raise when you finish.</small>`);
        }
        const list = Object.entries(D.GRAD).map(([id, p]) => { const b = GS.block(s, id), done = (s.gradDone || []).includes(id);
            return `<div class="shop-item ${done ? 'owned' : b ? 'locked' : ''}"><div class="shop-icon">${p.icon}</div><div class="shop-info"><strong>${esc(p.name)}</strong><small>${p.months / 12} years part-time · ${$(p.tuition)}/mo · ${p.mult ? `about +${Math.round((p.mult - 1) * 100)}% pay` : `+${$(p.flat)}/mo pay`} · ${esc(p.desc)}${b && !done ? ` · ${b}` : ''}</small></div>
                <div class="col">${done ? pill('Done', 'good') : `${btn('grad-enroll', 'Enroll', { arg: `${id}|pay`, small: true, disabled: !!b })}${btn('grad-enroll', 'With a grad loan', { arg: `${id}|loan`, small: true, kind: 'ghost', disabled: !!b })}`}</div></div>`; }).join('');
        return card('🌙 Part-time degrees <small>(keep your job)</small>', `<div class="shop">${list}</div><small>Classes at night and online. Many employers cover part of tuition (up to $5,250 a year, tax-free). Without a bachelor's, start with the online one.${(s.gradDone || []).length ? ` Finished: ${s.gradDone.map(id => D.GRAD[id].name).join(', ')}.` : ''}</small>`);
    };
    const work = V.work;
    V.work = (s) => work(s) + GS.card(s);

    if (BG.actions && BG.actions.add) {
        BG.actions.add('grad-enroll', (arg) => { const [id, how] = String(arg).split('|'); GS.enroll(S(), id, how); });
        BG.actions.add('grad-study', () => GS.study(S()));
        BG.actions.add('grad-pause', () => GS.pause(S()));
        BG.actions.add('grad-drop', async () => { if (await ui.confirm('Drop out?', 'You keep nothing but the memories (and any grad loans).', 'Drop out', 'danger')) GS.drop(S()); });
    }
})(window.BG = window.BG || {});
