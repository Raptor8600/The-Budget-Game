/* Your parents and siblings, once you're grown up.
   Family isn't only something you manage. Parents who love you (or who are just warm and generous people)
   reach out on their own: dinner on them, holidays at their place, and if they're rich, a day on the
   family yacht or a week at the lake house. Warm parents also keep the bond from fading as fast.
   Siblings have their own lives and sometimes call, invite you over, or need a favor. */
(function (BG) {
    const D = BG.data, U = BG.util, G = BG.game, F = BG.family, T = BG.promptTypes;
    const KF = BG.kinfolk = {};
    const $ = U.money, esc = U.esc;
    const fail = (title, text) => { G.note(title, text, 'bad'); return false; };
    const age = (s) => U.age(s.month, s);
    const adult = (s) => !s.stage || s.stage === 'adult';
    const alive = (f) => f ? f.parents.filter(p => p.alive) : [];
    const RICH = ['wealthy', 'dynasty'], COMFY = ['upper', 'wealthy', 'dynasty'];

    // ---- Parents take the initiative -----------------------------------------------------------------
    // How warm your parents are toward you: your bond, plus their own love and generosity.
    KF.warmth = (s) => {
        const f = s.family;
        if (!f || f.fallingOut || !alive(f).length) return 0;
        return U.clamp(Math.round(F.bond(s) * 0.6 + f.love * 0.25 + f.generosity * 0.15), 0, 100);
    };
    KF.warmLabel = (w) => w >= 75 ? 'They reach out a lot' : w >= 60 ? 'They reach out sometimes' : w >= 45 ? 'Now and then' : 'Rarely: it\'s on you';
    KF.odds = (s) => { const w = KF.warmth(s); return w < 40 ? 0 : Math.min(0.3, (w - 40) / 150); };

    const MOMENTS = [
        { id: 'dinner', w: () => 5, run: (s, f, who) => { G.adjust(s, 'happiness', 4); return ['🍽️ Dinner on them', `${who} took you out to dinner and wouldn't let you see the check. "We just wanted to see you." (+4 happiness)`, 4]; } },
        { id: 'call', w: () => 4, run: (s, f, who) => ['📞 Just checking in', `${who} called to see how you're doing. Twenty minutes turned into an hour.`, 3] },
        { id: 'holiday', w: (s) => s.month % 12 === 11 || s.month % 12 === 10 ? 6 : 1, run: (s, f, who) => { G.adjust(s, 'happiness', 5); G.adjust(s, 'socialLife', 3); return ['🦃 Holiday at your parents\'', `${who} hosted the holidays and saved you the good seat. Everyone was there.${(s.siblings || []).length ? ' Even your siblings showed up on time.' : ''} (+5 happiness)`, 5]; } },
        { id: 'grandkids', w: (s) => s.children.some(c => c.age < 13) ? 4 : 0, run: (s, f, who) => { const c = U.pick(s.children.filter(k => k.age < 13)); G.adjust(s, 'familyHappiness', 5); G.adjust(s, 'happiness', 3); return ['🧸 Free babysitting', `${who} offered to watch ${c.name} for the weekend. You slept in. ${c.name} came back spoiled and very happy. (+5 family)`, 4]; } },
        { id: 'help', w: (s, f) => f.generosity >= 55 && f.savings > 5000 && s.cash < 5000 && s.month - (f.lastHelp ?? -99) >= 12 ? 3 : 0, run: (s, f, who) => { f.lastHelp = s.month; const g = Math.round(Math.min(f.savings * 0.05, 2500) / 50) * 50; f.savings -= g; s.cash += g; return ['💌 A little help', `${who} "happened" to notice money was tight and slipped you ${$(g)}. No strings.`, 3]; } },
        { id: 'brunch', w: (s, f) => COMFY.includes(f.bracket) ? 3 : 0, run: (s, f, who) => { G.adjust(s, 'happiness', 4); return ['🥂 Club brunch', `${who} brought you to brunch at their club and introduced you around. (+4 happiness)`, 3]; } },
        { id: 'yacht', w: (s, f) => RICH.includes(f.bracket) ? 4 : 0, run: (s, f, who) => { G.adjust(s, 'happiness', 8); G.adjust(s, 'socialLife', 5); G.adjust(s, 'prestige', 1); return ['🛥️ A day on the family yacht', `${who} invited you out on the yacht. Champagne, a swim off the stern, and their friends who all "run something." (+8 happiness, +5 social, +1 prestige)`, 5]; } },
        { id: 'lakehouse', w: (s, f) => RICH.includes(f.bracket) ? 3 : 0, run: (s, f, who) => { G.adjust(s, 'happiness', 10); G.adjust(s, 'stress', -8); return ['🏡 A week at the lake house', `${who} flew everyone out to the family's lake house for a week, on them.${s.partner ? ` ${s.partner.name} came too.` : ''} (+10 happiness, -8 stress)`, 5]; } },
        { id: 'gala', w: (s, f) => RICH.includes(f.bracket) ? 2 : 0, run: (s, f, who) => { G.adjust(s, 'prestige', 2); G.adjust(s, 'socialLife', 3); return ['🎟️ Charity gala', `${who} had an extra seat at their table at the charity gala. You met three people worth knowing. (+2 prestige)`, 3]; } },
        { id: 'intro', w: (s, f) => COMFY.includes(f.bracket) && s.venture ? 2 : 0, run: (s, f, who) => { s.venture.traction = Math.min(100, s.venture.traction + 3); return ['🤝 Dad-network (or Mom-network)', `${who} introduced you to an old friend who might be a customer for ${s.venture.name}. (+3 traction)`, 2]; } }
    ];
    KF.reachOut = (s, force) => {
        const f = s.family, ps = alive(f);
        if (!ps.length) return false;
        const who = ps.length > 1 && U.chance(0.6) ? `${ps[0].role} and ${ps[1].role}` : (U.pick(ps)).role;
        const opts = MOMENTS.map(m => [m, m.w(s, f)]).filter(([, w]) => w > 0);
        const id = force || U.weighted(Object.fromEntries(opts.map(([x, w]) => [x.id, w])));
        const pick = MOMENTS.find(x => x.id === id);
        const [title, text, bond] = pick.run(s, f, who);
        F.adjustBond(s, bond);
        s.familyReach = { month: s.month, id: pick.id };
        G.note(title, text + ` (+${bond} bond)`, 'good');
        return true;
    };

    // ---- Siblings ------------------------------------------------------------------------------------
    const SIB_JOBS = ['Nurse', 'Teacher', 'Software engineer', 'Electrician', 'Chef', 'Accountant', 'Firefighter', 'Graphic designer', 'Lawyer', 'Real estate agent', 'Barista (and band member)', 'Physical therapist', 'Still figuring it out'];
    KF.ensureSiblings = (s) => {
        if (s.siblings && s.siblings.every(x => x.id)) return s.siblings;
        if (s.siblings) { // heirs: siblings carried over from the last generation
            s.siblings = s.siblings.map(x => ({ id: U.uid(), name: x.name, gap: (x.age || age(s)) - age(s), job: x.career || U.pick(SIB_JOBS), close: 60, sex: U.pick(['girl', 'boy']) }));
            return s.siblings;
        }
        if (!s.family) { s.siblings = []; return s.siblings; }
        const n = Number(U.weighted([[0, 25], [1, 40], [2, 25], [3, 10]]));
        s.siblings = Array.from({ length: n }, () => {
            const sex = U.pick(['girl', 'boy']);
            return { id: U.uid(), name: U.pick(sex === 'girl' ? D.NAMES.fem : D.NAMES.masc), sex, gap: U.pick([-6, -4, -3, -2, -1, 1, 2, 3, 5, 7]), job: U.pick(SIB_JOBS), close: U.randInt(35, 75) };
        });
        return s.siblings;
    };
    KF.sibAge = (s, x) => Math.max(0, age(s) + x.gap);
    KF.sibWord = (x) => x.sex === 'girl' ? 'sister' : x.sex === 'boy' ? 'brother' : 'sibling';
    KF.call = (s, id) => {
        const x = (s.siblings || []).find(y => y.id === id);
        if (!x) return false;
        if (x.calledMonth === s.month) return fail('Already talked', `You already caught up with ${x.name} this month.`);
        x.calledMonth = s.month; x.close = Math.min(100, x.close + 5);
        G.adjust(s, 'happiness', 2);
        G.note(`📞 Called ${x.name}`, U.pick([`You and your ${KF.sibWord(x)} ${x.name} roasted each other like old times.`, `${x.name} filled you in on everything. You mostly listened.`, `You talked about your parents for an hour. Only you two get it.`]) + ' (+5 closeness)', 'good');
        return true;
    };
    const SIB_MOMENTS = [
        (s, x) => ['📱 Your ' + KF.sibWord(x) + ' texted', `${x.name} sent you a photo from when you were kids. "LOOK AT YOUR HAIR."`, 'info', 3],
        (s, x) => { G.adjust(s, 'happiness', 4); return ['🎂 Family birthday', U.pf(x, `${x.name} invited you to {their} place for a birthday. Cake, chaos, and someone cried (happily). (+4 happiness)`), 'good', 4]; },
        (s, x) => { G.adjust(s, 'happiness', 6); G.adjust(s, 'stress', -5); return ['🏕️ Sibling trip', `${x.name} talked you into a weekend away, just the two of you. Best idea ${U.pro(x)["they've"]} had in years. (+6 happiness)`, 'good', 6]; },
        (s, x) => ['💬 Group chat drama', `${x.name} started a group chat about the holidays. It got heated over whose turn it is to host.`, 'info', 1],
        (s, x) => s.children.length ? ['🎁 Cool aunt/uncle', `${x.name} sent ${U.pick(s.children).name} a present that was way too loud. Thanks a lot.`, 'info', 3] : null
    ];
    KF.sibTick = (s) => {
        for (const x of KF.ensureSiblings(s)) {
            if (s.month - (x.calledMonth ?? s.month) > 6 && U.chance(0.15)) x.close = Math.max(0, x.close - 1);
            if (x.owes && s.month >= x.repayAt) {
                if (U.chance(0.7)) { s.cash += x.owes; x.close = Math.min(100, x.close + 4); G.note(`💸 ${x.name} paid you back`, `${x.name} paid back the ${$(x.owes)}, with a thank-you card.`, 'good'); }
                else G.note(`💸 ${x.name}'s loan`, `${x.name} still can't pay back the ${$(x.owes)}. You decided to call it a gift.`, 'info');
                x.owes = 0;
            }
            if (KF.sibAge(s, x) < 18) continue;
            if (U.chance(0.025 + x.close / 2500)) {
                if (x.close >= 40 && !x.owes && U.chance(0.15)) { G.prompt(s, 'sib-favor', { sibId: x.id, amount: U.pick([500, 1000, 2000, 3500]) }, 'sib-favor-' + x.id); continue; }
                const r = U.pick(SIB_MOMENTS)(s, x);
                if (!r) continue;
                x.close = Math.min(100, x.close + r[3]);
                G.note(r[0], r[1], r[2]);
            }
        }
    };
    T['sib-favor'] = {
        show: (s, p) => { const x = (s.siblings || []).find(y => y.id === p.sibId); return x && !x.owes ? {
            eyebrow: `Your ${KF.sibWord(x)}, ${KF.sibAge(s, x)}`, title: `🙏 ${esc(x.name)} needs a favor`,
            body: `<p>"I hate asking, but my car died and payday's not for two weeks. Could you spot me ${$(p.amount)}? I'll pay you back."</p>`,
            buttons: [{ label: 'Sorry, can\'t', value: 'no' }, { label: `Lend ${$(p.amount)}`, value: 'yes', kind: 'primary' }]
        } : null; },
        resolve: (s, p, v) => {
            const x = (s.siblings || []).find(y => y.id === p.sibId);
            if (!x) return;
            if (v === 'yes' && s.cash >= p.amount) { s.cash -= p.amount; x.owes = p.amount; x.repayAt = s.month + U.randInt(4, 14); x.close = Math.min(100, x.close + 8); G.note('🙏 You helped out', `${x.name} owes you one. (+8 closeness)`, 'good'); }
            else { x.close = Math.max(0, x.close - 4); G.note('🙏 You said no', `${x.name} said "no worries" in the voice that means worries. (-4 closeness)`, 'info'); }
        },
        expire: () => { }
    };
    const label = BG.promptLabel;
    BG.promptLabel = (s, p) => p.type === 'sib-favor' ? '🙏 A sibling needs a favor' : label(s, p);

    // ---- Monthly -------------------------------------------------------------------------------------
    const adultTick = F.adultTick;
    F.adultTick = (s, ...a) => {
        const bond0 = F.bond(s), warm = KF.warmth(s);
        const r = adultTick(s, ...a);
        try {
            // Warm parents don't drift away: they keep in touch themselves.
            if (warm >= 60 && F.bond(s) < bond0 && F.bond(s) >= bond0 - 1) F.adjustBond(s, bond0 - F.bond(s));
            if (adult(s) && s.family && !s.family.fallingOut && U.chance(KF.odds(s))) KF.reachOut(s);
            if (adult(s)) KF.sibTick(s);
        } catch (e) { console.error(e); }
        return r;
    };

    // ---- UI ------------------------------------------------------------------------------------------
    KF.card = (s) => {
        if (!adult(s) || !s.family) return '';
        const H = BG.views.helpers, sibs = KF.ensureSiblings(s), w = KF.warmth(s);
        const last = s.familyReach && s.month - s.familyReach.month < 3 ? (MOMENTS.find(m => m.id === s.familyReach.id) || {}).id : null;
        const parentLine = alive(s.family).length ? `<p><small>👪 Your parents' warmth: <b>${w}</b> · ${KF.warmLabel(w)}${w >= 60 ? '. Because they keep in touch, your bond doesn\'t fade.' : ''}${RICH.includes(s.family.bracket) ? ' (Rich family: invites can include the yacht, the lake house and galas.)' : ''}</small></p>` : '';
        const rows = sibs.map(x => `<li><b>${esc(x.name)}</b> <small class="muted">your ${KF.sibWord(x)}, ${KF.sibAge(s, x)} · ${esc(KF.sibAge(s, x) < 18 ? 'In school' : x.job)} · closeness ${Math.round(x.close)}${x.owes ? ` · owes you ${$(x.owes)}` : ''}</small> ${KF.sibAge(s, x) >= 12 ? H.btn('sib-call', '📞 Call', { arg: x.id, small: true, kind: 'ghost', disabled: x.calledMonth === s.month }) : ''}</li>`).join('');
        return H.card('👫 Family keeping in touch', `${parentLine}${sibs.length ? `<ul class="sib-list">${rows}</ul><small class="muted">Siblings reach out more when you're close.</small>` : '<small class="muted">You\'re an only child.</small>'}`);
    };
    const life = BG.views.life;
    BG.views.life = (s) => life(s) + KF.card(s);
})(window.BG = window.BG || {});
