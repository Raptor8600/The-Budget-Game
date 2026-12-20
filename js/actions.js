/* Every button in the game maps to one entry here (data-action="..."). Handlers read
   any inputs they need, ask questions through dialogs, then call a system. */
(function (BG) {
    const D = BG.data, R = BG.rules, U = BG.util, G = BG.game, E = BG.economy, C = BG.career, L = BG.life;
    const ui = BG.ui;
    const S = () => BG.state.current;
    const num = (id) => Number((document.getElementById(id) || {}).value);
    const esc = U.esc;
    const clearInput = (id) => { const i = document.getElementById(id); if (i) { i.value = ''; i.dataset.cleared = '1'; } };

    // Check the price before asking for a name, so nobody names a pet they can't afford.
    const canPay = (cost, what) => S().cash >= cost || (G.note('Not enough cash', `${what} costs ${U.money(cost)}. You have ${U.money(S().cash)}.`, 'bad'), false);

    // Generic dialogs ---------------------------------------------------------------
    async function askAmount(title, text, o = {}) {
        const r = await ui.dialog({
            title, dismissValue: 'cancel',
            body: `<p>${text}</p><label class="field"><span>${o.label || 'Amount'}</span><input name="amt" type="number" min="${o.min || 0}" ${o.max !== undefined ? `max="${o.max}"` : ''} step="any" value="${o.value ?? ''}" inputmode="decimal"></label>${quickRow(o.quick)}`,
            buttons: [{ label: 'Cancel', value: 'cancel' }, { label: o.ok || 'OK', value: 'ok', kind: 'primary' }]
        });
        if (r.value !== 'ok' || r.form.amt === '') return null;
        const n = Number(r.form.amt);
        return o.step && o.step < 1 ? n : Math.round(n);
    }
    // Quick-pick amounts under an amount box: one click fills it in.
    function quickRow(quick) {
        if (!quick || !quick.length) return '';
        return `<div class="row wrap amt-quick">${quick.filter(([, v]) => v > 0).map(([l, v]) => `<button type="button" class="btn sm ghost" data-amt-fill="${Math.round(v)}">${l}</button>`).join('')}</div>`;
    }
    if (typeof document !== 'undefined' && document.addEventListener) document.addEventListener('click', (e) => {
        const b = e.target.closest && e.target.closest('[data-amt-fill]');
        if (!b) return;
        const box = b.closest('form, .dialog, dialog, [role="dialog"]') || document;
        const input = box.querySelector('input[name="amt"]');
        if (input) { input.value = b.dataset.amtFill; input.dispatchEvent(new Event('input', { bubbles: true })); input.focus(); }
    });
    // The 3 save points of a life, shown inside its slot pop-up.
    function pointsBox(x, cur) {
        const rows = [1, 2, 3].map(n => {
            const p = BG.state.point(x.id, n);
            const info = p ? `<strong>Age ${p.age}</strong> · ${U.short(p.nw)}${p.job ? ` · ${esc(p.job)}` : ''}<small>${new Date(p.updated).toLocaleString()}</small>` : '<span class="muted">Empty</span>';
            const btns = `${cur ? `<button type="submit" class="btn small ${p ? 'ghost' : 'primary'}" value="p-save-${n}">${p ? 'Overwrite' : 'Save here'}</button>` : ''}${p ? `<button type="submit" class="btn small primary" value="p-load-${n}">Load</button><button type="submit" class="btn small ghost" value="p-del-${n}" title="Delete">🗑️</button>` : ''}`;
            return `<div class="point-row"><span class="point-n">📍 ${n}</span><span class="point-info">${info}</span><span class="row">${btns}</span></div>`;
        }).join('');
        const a = BG.state.autoInfo ? BG.state.autoInfo(x.id) : null;
        const why = a ? { month: 'from the start of last month', point: 'from just before you loaded a save point', swap: 'the save you swapped out' }[a.why] || '' : '';
        const auto = `<div class="point-row"><span class="point-n">🔄 Auto</span><span class="point-info">${a ? `<strong>Age ${a.age}</strong> · ${U.short(a.nw)}${a.job ? ` · ${esc(a.job)}` : ''}<small>${why} · ${new Date(a.updated).toLocaleString()}</small>` : '<span class="muted">Nothing yet (made every month)</span>'}</span><span class="row">${a ? '<button type="submit" class="btn small primary" value="p-auto">Load autosave</button>' : ''}</span></div>`;
        return `<h4 class="sub">Save points <small>(${BG.state.POINTS} per life, plus an autosave)</small></h4><div class="point-list">${rows}${auto}</div><small class="muted">${cur ? 'Save this moment, then load it later to try a different path.' : 'Load a save point to jump back into this life at that moment.'}</small>`;
    }
    async function askChoice(title, text, options, ok = 'Choose', extra = '') {
        const radios = options.map(([v, label, desc, disabled], i) => `<label class="option ${disabled ? 'disabled' : ''}"><input type="radio" name="pick" value="${esc(v)}" ${i === options.findIndex(o => !o[3]) ? 'checked' : ''} ${disabled ? 'disabled' : ''}><span><strong>${label}</strong>${desc ? `<small>${desc}</small>` : ''}</span></label>`).join('');
        const r = await ui.dialog({ title, dismissValue: 'cancel', body: `${text ? `<p>${text}</p>` : ''}${extra}<div class="options">${radios}</div>`, buttons: [{ label: 'Cancel', value: 'cancel' }, { label: ok, value: 'ok', kind: 'primary' }] });
        return r.value === 'ok' ? r.form.pick || null : null;
    }
    async function pickDateIdea(person, dateNo, title) {
        const ideas = BG.dating.ideasFor(dateNo).map(([id, i]) => [id, `${i.icon} ${i.name} (${U.money(i.cost)})`, '', S().cash < i.cost / 2]);
        const extra = `<div class="pills">${person.interests.map(i => `<span class="pill tone-good">${D.INTERESTS[i]}</span>`).join('')}${(person.traits || [person.trait]).map(x => `<span class="pill tone-info">${esc(x)}</span>`).join('')}</div>`;
        return askChoice(title, `What would ${esc(person.name)} enjoy? Last time: ${person.lastIdea ? esc(D.DATE_IDEAS[person.lastIdea].name) : 'nothing yet'}.`, ideas, 'Ask', extra);
    }
    const sexPicker = `<div class="field"><span>Child</span><div class="radio-row">${[['random', '🎲 Surprise me'], ['girl', '👧 Girl'], ['boy', '👦 Boy']].map(([v, l], i) => `<label class="radio-chip"><input type="radio" name="sex" value="${v}" ${i ? '' : 'checked'}><span>${l}</span></label>`).join('')}</div></div>`;

    async function askName(title, kind, extra = '') {
        const r = await ui.dialog({
            title,
            body: `<label class="field"><span>Name (leave blank for a random one)</span><input name="name" maxlength="24" autocomplete="off" placeholder="${esc(U.pick(D.NAMES[kind]))}"></label>${extra}`,
            dismissValue: 'cancel',
            buttons: [{ label: 'Cancel', value: 'cancel' }, { label: 'Welcome them', value: 'ok', kind: 'primary' }]
        });
        return r.value === 'ok' ? { name: (r.form.name || '').trim().slice(0, 24), form: r.form } : null;
    }
    const kidName = (sex) => U.pick(D.NAMES[sex === 'girl' || sex === 'boy' ? sex : U.pick(['girl', 'boy'])]);

    const gaugeNum = (v, lo = 0) => (v === undefined || v === '' ? undefined : U.clamp(Number(v), lo, 100));
    function startLife(form) {
        const mode = D.MODES[form.mode] ? form.mode : 'medium';
        const m = D.MODES[mode];
        const s = BG.state.newLife();
        Object.assign(s, { started: true, mode, difficulty: m.difficulty, goal: m.goal, cash: m.cash, income: m.income, previousIncome: m.income });
        s.identity = { gender: D.GENDERS.includes(form.gender) ? form.gender : 'Female', sexuality: D.SEXUALITIES.includes(form.sexuality) ? form.sexuality : 'Straight', ethnicity: D.ETHNICITIES[form.ethnicity] ? form.ethnicity : 'none' };
        s.player = { first: (form.first || '').trim().slice(0, 20) || 'Sam', last: (form.last || '').trim().slice(0, 20) || U.pick(D.NAMES.last) };
        s.avatar = { base: D.FACE_BASES[form.base] ? form.base : 'person', hair: D.HAIR[form.hair] ? form.hair : 'classic', tone: U.clamp(Number(form.tone) || 0, 0, 5) };
        // "Randomize" ethnicity: roll one, weighted like the real population.
        if (s.identity.ethnicity === 'none') s.identity.ethnicity = U.weighted(D.ETHNICITY_WEIGHTS);
        BG.market.init(s);
        const ndChance = R.isQueer(s) ? 0.3 : 0.1;
        s.neuro.adhd = U.chance(ndChance);
        s.neuro.autism = U.chance(ndChance);
        s.bonds.market = E.generateBonds(s);
        // Personality, aspiration and eye color.
        const P = BG.persona;
        const picked = Object.keys(D.PERSONA).filter(id => form['trait_' + id] === 'on');
        if (form.traits_random === 'on' || !picked.length) s.persona = P.randomTraits(); else P.setTraits(s, picked);
        s.found = []; s.habits = {};
        P.setAspiration(s, D.ASPIRATIONS[form.aspiration] ? form.aspiration : U.pick(Object.keys(D.ASPIRATIONS)));
        if (D.EYES[form.eyes]) s.eyes = form.eyes;
        // Where you come from: a playable childhood, or straight into adult life (with a family either way).
        // Goal and age are separate settings. A money goal always means normal aging.
        if (form.goal_amt === 'none') { s.goal = null; s.noGoal = true; }
        else if (Number(form.goal_amt) > 0) s.goal = Number(form.goal_amt);
        s.endless = form.age_mode === 'endless' && !!s.noGoal;
        const devOn = BG.dynasty.isDev() && ['dev_bracket', 'dev_love', 'dev_generosity', 'dev_strictness', 'dev_stability', 'dev_reputation', 'dev_siblings', 'dev_pet', 'dev_single', 'dev_special', 'dev_order', 'dev_future', 'dev_fav', 'dev_solid', 'dev_record'].some(k => form[k] !== undefined && form[k] !== '');
        const dev = devOn ? { record: form.dev_record || undefined, special: form.dev_special || undefined, order: form.dev_order || undefined, future: form.dev_future || undefined, favorite: form.dev_fav || undefined, solid: form.dev_solid || undefined, bracket: form.dev_bracket === 'billion' ? 'dynasty' : form.dev_bracket || undefined, billion: form.dev_bracket === 'billion' || undefined, siblings: form.dev_siblings !== undefined && form.dev_siblings !== '' ? U.clamp(Number(form.dev_siblings) || 0, 0, 8) : undefined, pet: form.dev_pet || undefined, love: gaugeNum(form.dev_love), generosity: gaugeNum(form.dev_generosity), strictness: gaugeNum(form.dev_strictness), stability: gaugeNum(form.dev_stability), reputation: gaugeNum(form.dev_reputation, -100), single: ['yes', 'mom', 'dad'].includes(form.dev_single) ? true : ['no', 'mf', 'ff', 'mm'].includes(form.dev_single) ? false : undefined, sameSex: form.dev_single === 'mf' ? false : ['ff', 'mm'].includes(form.dev_single) ? form.dev_single : undefined, singleRole: form.dev_single === 'mom' ? 'Mom' : form.dev_single === 'dad' ? 'Dad' : undefined } : {};
        const st0 = D.START_STAGES[form.stage] || {};
        const minorAge = form.minor_age !== undefined && form.minor_age !== '' && st0.kid ? U.clamp(Math.round(Number(form.minor_age) || 0), ...(st0.range || [0, 17])) : BG.dynasty.isDev() && form.dev_age ? U.clamp(Number(form.dev_age), 0, 17) : undefined;
        const stageId = minorAge !== undefined && !(D.START_STAGES[form.stage] || {}).kid ? 'baby' : form.stage;
        const stage = D.START_STAGES[stageId] ? stageId : 'young';
        BG.upbringing.startAt(s, stage, { age: D.START_STAGES[stage].kid ? minorAge ?? D.START_STAGES[stage].age : undefined, dev, keepLast: !!(form.last || '').trim(), major: form.major });
        BG.heritage.mine(s); if (form.look_skin !== undefined) BG.av.applySetup(s, form); s.prefs = { bucket: P.bucket(s), ids: P.randomPrefs(P.bucket(s)) }; s.prefsPending = true; // pick your likes on Home
        BG.state.current = s; // before the family setup, so its notes (born royal, born famous) land in this life's log
        if (BG.kidlife) BG.kidlife.initFamily(s, dev);
        s.netWorthHistory = [Math.round(R.netWorth(s))];
        if (BG.aro) { BG.aro.fixTraits(s); BG.aro.fixPrefs(s); }
        G.note('A new life begins', `${m.label} mode${s.endless ? ' · endless (no dying of old age, longer stages, skip ahead anytime)' : ''}. ${s.noGoal ? 'No goal: just live your life.' : s.goal ? `Reach ${U.money(s.goal)} net worth with ${D.WIN_HAPPINESS}% happiness.` : 'Live to 99.'}`, 'info');
        BG.ui.setTab('home');
        G.commit();
    }

    const A = {
        // ---- Navigation & meta ----
        'tab': (arg) => BG.ui.setTab(arg),
        'theme': () => BG.ui.toggleTheme(),

        'next-month': async () => {
            if (ui.isDialogOpen()) return;
            if (S().lookPending) await BG.av.stagePopup(S()); // pick your new-stage look before the month goes on
            if (BG.state.autosave && !BG.month.blocker(S())) BG.state.autosave('month');
            const recap = BG.month.advance();
            if (!recap) { BG.ui.render(); return; }
            const s = S();
            G.commit();
            await ui.dialog({
                eyebrow: `Month ${recap.month} → ${s.month} · age ${U.age(s.month)}`,
                title: 'Monthly recap', wide: true, dismissValue: 'ok',
                body: BG.views.recap(recap),
                buttons: [{ label: 'Continue', value: 'ok', kind: 'primary' }]
            });
            await ui.showAllPrompts();
            if (S().dead) await A['heir-choose']();
            else if (S().lookPending) await BG.av.stagePopup(S());
        },

        // ---- Money ----
        'deposit': () => { if (E.deposit(S(), num('transfer-amt'))) clearInput('transfer-amt'); },
        'withdraw': () => { if (E.withdraw(S(), num('transfer-amt'))) clearInput('transfer-amt'); },
        'bank': (id) => E.switchBank(S(), id),
        'lifestyle': (id) => E.setLifestyle(S(), id),
        'loan-shark': async () => {
            const ok = await ui.confirm('Borrow from a loan shark?', `You'll get ${U.money(D.LOANS.shark.amount)} now. It grows ${U.pct(D.LOANS.shark.rate)} a month and is due next month. Late payment means threatening visits.`, 'Take the money', 'danger');
            if (ok) E.loanShark(S());
        },
        'loan-bank': () => E.bankLoan(S(), num('loan-amt'), num('loan-term')),
        'loan-pay': (id) => E.repayLoan(S(), id),
        'loan-pay-max': (id) => { const l = S().loans.find(x => x.id === id); return l ? E.repayLoan(S(), id, Math.min(l.amount, Math.floor(S().cash))) : false; },
        'loan-pay-all': async () => {
            const s = S(), ls = [...s.loans].sort((a, b) => b.rate - a.rate), total = ls.reduce((a, l) => a + l.amount, 0);
            if (!(await ui.confirm('Pay off all your loans?', `${U.money(total)} total, highest interest first. You have ${U.money(s.cash)}.${s.cash < total ? ' You can\'t cover all of it: this pays what you can, starting with the most expensive.' : ''}`, 'Pay them off'))) return false;
            for (const l of ls) { const amt = Math.min(l.amount, Math.floor(S().cash)); if (amt <= 0) break; E.repayLoan(S(), l.id, amt); }
            return true;
        },
        'loan-pay-part': async (id) => {
            const loan = S().loans.find(l => l.id === id);
            if (!loan) return;
            const r = await ui.dialog({
                title: 'Partial payment', dismissValue: 'cancel',
                body: `<p>You owe ${U.money(loan.amount)} on this loan and have ${U.money(S().cash)} in checking.</p><label class="field"><span>Amount</span><input name="amt" type="number" min="1" max="${Math.floor(loan.amount)}" step="any" inputmode="decimal"></label>${quickRow([[`All of it (${U.money(loan.amount)})`, S().cash >= loan.amount ? loan.amount : 0], [`Half (${U.money(loan.amount / 2)})`, Math.min(S().cash, loan.amount / 2)], [`All I can (${U.money(Math.min(S().cash, loan.amount))})`, S().cash < loan.amount ? Math.floor(S().cash) : 0]])}`,
                buttons: [{ label: 'Cancel', value: 'cancel' }, { label: 'Pay', value: 'ok', kind: 'primary' }]
            });
            if (r.value === 'ok') E.repayLoan(S(), id, Number(r.form.amt));
        },
        'scratcher': () => E.scratcher(S()),
        'mega': () => E.megaMillions(S()),

        // ---- Invest ----
        'stock-buy': () => E.buyStock(S(), num('stock-qty')),
        'stock-sell': () => E.sellStock(S(), num('stock-qty')),
        'stock-quick': (how) => {
            const s = S(), st = s.stock, max = Math.floor(s.cash / st.price);
            const n = { 'sell-all': st.shares, 'sell-half': Math.floor(st.shares / 2), 'buy-half': Math.floor(max / 2), 'buy-max': max }[how];
            if (!(n > 0)) return false;
            return how.startsWith('buy') ? E.buyStock(s, n) : E.sellStock(s, n);
        },
        'bond-buy': (id) => E.buyBond(S(), id),
        'bond-sell': async (id) => {
            if (await ui.confirm('Sell this bond early?', 'Early redemption costs a 10% fee. You will get $900 back for this $1,000 bond.', 'Sell for $900')) E.sellBond(S(), id);
        },

        // ---- Work ----
        'job-quit': async () => {
            if (await ui.confirm('Quit your job?', `You'll earn $0 while you hunt. Offers come in over the next months based on the job market (currently ${Math.round(S().jobMarket)}%).`, 'Quit', 'danger')) C.quit(S());
        },
        'job-accept': (id) => C.accept(S(), id),
        'upgrade': (id) => C.buyUpgrade(S(), id),
        'biz-buy': (id) => C.buyBusiness(S(), id),
        'biz-maintain': (id) => C.maintain(S(), id),
        'biz-sell': async (id) => {
            const biz = S().businesses.find(b => b.id === id);
            if (!biz) return;
            const price = Math.round(R.businessValue(S(), biz) * 0.9);
            if (await ui.confirm(`Sell ${D.BUSINESSES[id].name}?`, `A buyer offers ${U.money(price)}: its ${U.money(R.businessValue(S(), biz))} value, minus a 10% broker fee. Health and sector news move the price.`, 'Sell')) C.sellBusiness(S(), id);
        },
        'ceo': async (tier) => {
            const s = S(), t = D.BIZ_TIERS.find(x => x.id === tier);
            if (s.ceos[tier] && !(await ui.confirm(`Let ${esc(s.ceos[tier].name)} go?`, 'Those businesses will start losing 10% health a month again.', 'Let go', 'danger'))) return;
            C.toggleCeo(s, tier);
        },

        'prompt': (id) => ui.showPrompt(id),

        // ---- Dating ----
        'dating-elite': () => { if (BG.romance.openElite(S())) return BG.actions.run('dating-app'); },
        'dating-app': async () => {
            const profiles = BG.dating.startSwipe(S());
            if (!profiles) return;
            G.commit();
            const DP = BG.datingPlus, aro = BG.aro.is(S()), yes = [], no = [], lessons = [];
            for (let i = 0; i < profiles.length; i++) {
                const p = profiles[i];
                const r = await ui.dialog({
                    eyebrow: `Profile ${i + 1} of ${profiles.length} · ${esc(DP.describe(S()))}`, title: aro ? '🤝 Find your person' : '💘 Swipe', dismissValue: 'stop', wide: true,
                    body: BG.views.profileCard(p) + DP.openerForm(S(), p),
                    buttons: [{ label: 'Done', value: 'stop' }, { label: '✕ Pass', value: 'pass', kind: 'danger' }, { label: aro ? '🤝 Reach out' : '♥ Reach out', value: 'like', kind: 'good' }]
                });
                if (r.value === 'stop') break;
                if (r.value !== 'like') continue;
                const sup = !!r.form.super && S().cash >= 10;
                if (sup) S().cash -= 10;
                const res = DP.reachOut(S(), p, sup, r.form.opener || 'hey', r.form.about);
                (res.matched ? yes : no).push(p.name);
                if (res.why) lessons.push(`${esc(p.name)}: ${res.why}`);
            }
            const tips = lessons.length ? ` ${lessons.join(' ')}` : '';
            if (yes.length) G.note(aro ? "New connection! 🤝" : "It's a match! 💕", `${yes.map(esc).join(', ')} ${yes.length > 1 ? 'are' : 'is'} keen! Check your matches.${no.length ? ` (${no.length} didn't reply.)` : ''}${tips}`, 'good');
            else if (no.length) G.note('No matches', `None of the ${no.length} people you reached out to replied.${tips}`, 'bad');
        },
        'dating-filter': () => {
            const who = [...document.querySelectorAll('input[name="df-who"]:checked')].map(x => x.value);
            BG.datingPlus.setFilter(S(), { who, ageMin: num('df-min'), ageMax: num('df-max'), kids: (document.getElementById('df-kids') || {}).value, interest: (document.getElementById('df-int') || {}).value });
        },
        'match-view': (id) => { const m = S().matches.find(x => x.id === id); if (m) ui.dialog({ title: esc(m.name), body: BG.views.profileCard(m) }); },
        'partner-view': () => { const p = S().partner; if (p) ui.dialog({ title: esc(p.name), body: BG.views.profileCard(p, { salary: true }) }); },
        'match-ask': async (id) => {
            const m = S().matches.find(x => x.id === id);
            if (!m) return;
            const idea = await pickDateIdea(m, 1, BG.aro.is(S()) ? `Hang out with ${esc(m.name)}` : `Ask ${esc(m.name)} out`);
            if (idea) BG.dating.askOut(S(), id, idea);
        },
        'match-unmatch': (id) => BG.dating.unmatch(S(), id),
        'date-plan': async () => {
            const p = S().partner;
            if (!p) return;
            const idea = await pickDateIdea(p, p.dates + 1, `${BG.aro.platonic(S()) ? 'Hangout' : 'Date'} #${p.dates + 1} with ${esc(p.name)}`);
            if (idea) BG.dating.planDate(S(), idea);
        },
        'ask-steady': () => BG.dating.askSteady(S()),
        'partner-nudge': async () => {
            const p = S().partner;
            if (p && await ui.confirm(`Encourage ${esc(p.name)} to find a better job?`, `They're a ${esc(p.job.title)} making ${U.money(p.job.salary)}/mo. How they take it depends on their personality (${esc(p.trait)}) and how often you bring it up.`, 'Bring it up')) BG.dating.nudge(S());
        },
        'partner-help': () => L.togglePartnerHelp(S()),

        // ---- Relationships ----
        'date-night': () => L.dateNight(S()),
        'spend-time': () => L.spendTime(S()),
        'gift': (size) => L.gift(S(), size),
        'propose': () => L.propose(S()),
        'wedding': (style) => L.wedding(S(), style),
        'break-up': async () => {
            const p = S().partner;
            if (!p) return;
            const married = p.status === 'married';
            const pl = BG.aro.platonic(S());
            if (await ui.confirm(pl ? (married ? `Move out from ${esc(p.name)}'s home?` : `Part ways with ${esc(p.name)}?`) : married ? `Divorce ${esc(p.name)}?` : `Break up with ${esc(p.name)}?`, married ? (pl ? 'Splitting the household divides your shared cash and savings 50/50. Shared children alternate months between homes.' : 'Divorce splits your cash and savings 50/50. Shared children alternate months between homes.') : 'This will end the relationship.', married ? 'File for divorce' : 'Break up', 'danger')) L.breakUp(S());
        },

        // ---- Family ----
        'have-baby': async () => {
            const s = S(), HG = BG.heritage;
            if (!L.canAddChild(s)) return L.haveBaby(s);
            if (BG.fertility && BG.fertility.tooOldForBaby(s)) return ui.dialog({ title: '👶 Too old for a baby', body: `<p>${BG.fertility.babyBlock(s)}</p>`, dismissValue: 'ok' });
            const married = s.partner && s.partner.status === 'married', me = HG.mine(s);
            const methods = Object.entries(D.BABY_METHODS).map(([id, m]) => {
                const off = (id === 'together' && (!married || BG.aro.platonic(s))) || s.cash < m.cost || (BG.fertility && !BG.fertility.odds(s, id));
                return `<label class="option ${off ? 'disabled' : ''}"><input type="radio" name="method" value="${id}" ${off ? 'disabled' : ''} ${id === (married && !BG.aro.platonic(s) ? 'together' : 'donor') && !off ? 'checked' : ''}><span><strong>${m.icon} ${m.name} · ${U.money(m.cost)}</strong><small>${m.desc}${id === 'together' && married ? `<br>${HG.oddsText(me, HG.partnerDna(s.partner))}` : ''}</small>${BG.fertility ? `<br>${BG.fertility.label(s, id)}` : ''}</span></label>`;
            }).join('');
            const donors = HG.donors(s).map((d, i) => `<label class="option"><input type="radio" name="donor" value="${d.id}" ${i ? '' : 'checked'}><span><strong>Donor #${100 + i * 37}: ${esc(D.ETHNICITIES[d.eth].label)}, ${d.height}, ${d.edu}</strong><small>${HG.describe(d.dna, 30)}<br>Your baby's odds: ${HG.oddsText(me, d.dna)}</small></span></label>`).join('');
            const r = await ui.dialog({ title: 'A new baby 🍼', dismissValue: 'cancel',
                body: `<div class="options">${methods}</div><h4 class="sub">If you use a donor</h4><div class="options">${donors}</div><p class="muted small">Odds come from a Punnett square: each parent passes one of their two copies of every gene. Dominant traits (brown eyes, dark hair) show up with one copy; recessive ones (blue eyes, red hair) need two.</p>
                    <label class="field"><span>Name (leave blank for a random one)</span><input name="name" maxlength="24" autocomplete="off"></label>${sexPicker}`,
                buttons: [{ label: 'Cancel', value: 'cancel' }, { label: 'Go for it', value: 'ok', kind: 'primary' }] });
            if (r.value !== 'ok') return;
            const method = r.form.method || (married && !BG.aro.platonic(S()) ? 'together' : 'donor');
            const name = (r.form.name || '').trim().slice(0, 24) || kidName(r.form.sex);
            HG.haveBaby(S(), name, r.form.sex, method, method === 'together' || (method === 'surrogate' && married) ? null : r.form.donor);
        },
        'adopt-child': async () => {
            const s = S();
            if (s.barredFromAdoption || !L.canAddChild(s)) return L.adoptChild(s);
            if (BG.fertility && !BG.fertility.canAdopt(s)) return ui.dialog({ title: '🏠 Too old to adopt', body: `<p>${BG.fertility.adoptBlock(s)}</p>`, dismissValue: 'ok' });
            if (!canPay(1000, 'The adoption fee')) return;
            const r = await askName('Adoption approved! 🏠', 'child', sexPicker);
            if (r) L.adoptChild(S(), r.name || kidName(r.form.sex), r.form.sex);
        },
        'adopt-pet': async () => {
            if (!canPay(300, 'The adoption fee')) return;
            const kinds = Object.entries(D.PET_KINDS).map(([k, icon], i) => `<label class="radio-chip"><input type="radio" name="kind" value="${k}" ${i === 0 ? 'checked' : ''}><span>${icon} ${k}</span></label>`).join('');
            const r = await askName('Adopt a pet 🐾', 'pet', `<div class="field"><span>Kind</span><div class="radio-row">${kinds}</div></div>`);
            if (r && L.adoptPet(S(), r.name, r.form.kind) && S().vetAuto === null) {
                const v = await ui.dialog({
                    title: '🩺 Vet visits', dismissValue: 'ask',
                    body: `<p>When a pet gets seriously sick, the vet costs $450${S().petInsurance ? ' (free with your pet insurance)' : ''}. Skipping it can cost you your pet.</p><p>Should the game always pay the vet automatically, or ask you each time? You can change this anytime in the Life tab.</p>`,
                    buttons: [{ label: 'Ask me each time', value: 'ask' }, { label: 'Always pay the vet', value: 'auto', kind: 'primary' }]
                });
                S().vetAuto = v.value === 'auto';
                G.commit();
            }
        },
        'pet-insurance': () => L.togglePetInsurance(S()),
        'vet-pay': () => L.payVet(S()),
        'vet-decline': async () => {
            const pet = S().pets.find(p => p.id === S().pendingVet);
            if (pet && await ui.confirm(`Decline care for ${esc(pet.name)}?`, `Without the vet, ${esc(pet.name)} won't make it.`, 'Decline care', 'danger')) L.declineVet(S());
        },
        'family-outing': () => L.familyOuting(S()),
        'family-therapy': () => L.familyTherapy(S()),
        'family-experience': async () => {
            const n = L.householdSize(S());
            const id = await askChoice('Family experience 🎢', `Priced per person. Your household: ${n}.`, Object.entries(D.FAMILY_EXPERIENCES).map(([k, x]) => [k, `${x.icon} ${x.name}: ${U.money(x.per * n)}`, `+${x.happy} happiness, +${x.fam} family`, S().cash < x.per * n]), 'Go!');
            if (id) L.familyExperience(S(), id);
        },
        'self-care': async (id) => {
            if (id !== 'hair') return L.selfCare(S(), id);
            const s = S();
            // A salon only does hair: the same editor as "Change your style" (skin, eyes and genes stay yours).
            if (s.cash < D.SELF_CARE.hair.cost) return L.selfCare(s, 'hair');
            const AV = BG.av, look = AV.ensure(s.avatar, U.age(s.month, s));
            const r = await ui.dialog({
                title: '💇 Hair salon', dismissValue: 'cancel', wide: true,
                body: `<p>${U.money(D.SELF_CARE.hair.cost)}. Keep your cut or try something new: a new style or a dye job. (A salon does hair, not skin or eyes.)</p>${AV.editor(look, AV.ctxFor(s), 'salon')}`,
                buttons: [{ label: 'Cancel', value: 'cancel' }, { label: 'Book it', value: 'ok', kind: 'primary' }]
            });
            if (r.value !== 'ok') return;
            const root = document.querySelector('#dialog .look-editor');
            if (!L.selfCare(s, 'hair')) return;
            if (root) AV.save(s, root, 'salon'); // already paid for the visit above
        },
        'pet-rename': async (id) => {
            const pet = S().pets.find(p => p.id === id);
            if (!pet) return;
            const r = await ui.dialog({ title: `Rename ${esc(pet.name)}`, dismissValue: 'cancel', body: `<label class="field"><span>New name</span><input name="name" maxlength="24" autocomplete="off" value="${esc(pet.name)}"></label>`, buttons: [{ label: 'Cancel', value: 'cancel' }, { label: 'Rename', value: 'ok', kind: 'primary' }] });
            if (r.value === 'ok') L.renamePet(S(), id, r.form.name);
        },
        'pet-rehome': async (id) => {
            const pet = S().pets.find(p => p.id === id), p = S().partner;
            if (pet && await ui.confirm(`Rehome ${esc(pet.name)}?`, `A rescue will find them a new family. You'll feel it${p && p.status !== 'seeing' ? `, and ${esc(p.name)} will be upset` : ''}${R.childrenHome(S()).length ? ', and so will the kids' : ''}.`, 'Rehome', 'danger')) L.rehomePet(S(), id);
        },
        'kid-club': async (id) => {
            const c = S().children.find(k => k.id === id);
            if (!c) return;
            const opts = BG.kids.eligibleClubs(c).map(([k, cl]) => [k, `${cl.icon} ${cl.name} (${U.money(cl.fee)}/mo)`, '']);
            if (!opts.length) return G.note('Nothing open', `No clubs fit ${c.name} right now.`, 'info');
            const pick = await askChoice(`Encourage ${esc(c.name)} to join...`, `${esc(c.name)} is ${c.age} and ${esc(c.personality.toLowerCase())}. They might say no if it isn't their thing.`, opts, 'Suggest it');
            if (pick) BG.kids.encourage(S(), id, pick);
        },
        'kid-quit-club': (arg) => { const [kid, club] = String(arg).split('|'); BG.kids.quit(S(), kid, club); },
        'kid-give-up': async (id) => {
            const c = S().children.find(k => k.id === id), p = S().partner;
            if (!c) return;
            const ok = await ui.confirm(`Give up custody of ${esc(c.name)}?`, `${esc(c.name)} would go to a new family through an agency. This is permanent. It will devastate the household${p && p.status !== 'seeing' ? ` and seriously damage things with ${esc(p.name)}` : ''}, and future adoptions may be denied.`, 'Give up custody', 'danger');
            if (ok) BG.kids.relinquish(S(), id);
        },

        // ---- Wellbeing ----
        'hang-out': () => L.hangOut(S()),
        'walk': () => L.walk(S()),
        'treat': () => L.treat(S()),
        'doctor': async () => {
            const res = L.doctor(S());
            if (res && res.offerMeds) {
                G.commit();
                const yes = await ui.confirm('Medication?', `The doctor suggests medication to manage symptoms. It costs ${U.money(D.COSTS.medication)}/mo and stops executive dysfunction from cancelling your plans. You can stop any time.`, 'Start medication');
                if (yes) L.setMedication(S(), true);
            }
        },
        'meds': () => L.setMedication(S(), !S().neuro.medicated),

        // ---- Identity ----
        'transition': async () => {
            const s = S();
            const opts = D.GENDERS.filter(g => g !== s.identity.gender).map(g => `<option>${g}</option>`).join('');
            const r = await ui.dialog({
                title: 'Gender-affirming care 🏳️‍⚧️', dismissValue: 'cancel',
                body: `<p>Costs ${U.money(5000)}. If you have a partner, how they react depends on how strong your relationship is.</p><label class="field"><span>Your gender</span><select name="gender">${opts}</select></label>`,
                buttons: [{ label: 'Cancel', value: 'cancel' }, { label: 'Begin ($5,000)', value: 'ok', kind: 'primary' }]
            });
            if (r.value === 'ok') L.transition(S(), r.form.gender);
        },
        'sexuality': async () => {
            const s = S();
            const opts = D.SEXUALITIES.filter(x => x !== s.identity.sexuality).map(x => `<option>${x}</option>`).join('');
            const r = await ui.dialog({
                title: 'Explore your sexuality 🏳️‍🌈', dismissValue: 'cancel',
                body: `<p>Costs ${U.money(500)} in reflection and therapy. Coming out to family can go either way${s.partner && s.partner.status === 'married' ? ', and your marriage will need a few months to adjust' : ''}.</p><label class="field"><span>Your sexuality</span><select name="sexuality">${opts}</select></label>`,
                buttons: [{ label: 'Cancel', value: 'cancel' }, { label: 'Come out ($500)', value: 'ok', kind: 'primary' }]
            });
            if (r.value === 'ok') L.changeSexuality(S(), r.form.sexuality);
        },

        // ---- Hustle: startup ----
        'venture-found': async (arg) => {
            const [industry, preFocus] = String(arg).split('|');
            const ind = D.INDUSTRIES[industry];
            if (!ind || !canPay(ind.seed, 'Starting up')) return;
            const fociList = Object.keys(D.FOCUS[industry] || {}), pick = fociList.includes(preFocus) ? preFocus : fociList[0];
            const lines = industry === "brand" && D.BRAND_LINES ? `<h4 class="sub">What do you sell?</h4><div class="options">${Object.entries(D.BRAND_LINES).map(([k, l], i) => `<label class="option"><input type="radio" name="line" value="${k}" ${i ? '' : 'checked'}><span><strong>${l.icon} ${l.name}</strong><small>${l.desc}</small></span></label>`).join('')}</div>` : '';
            const foci = Object.entries(D.FOCUS[industry] || {}).map(([k, f]) => `<label class="option"><input type="radio" name="focus" value="${k}" ${k === pick ? 'checked' : ''}><span><strong>${f.icon} ${f.name}</strong><small>${f.how}</small></span></label>`).join('');
            const ents = Object.entries(D.ENTITIES).map(([k, e]) => `<label class="option"><input type="radio" name="entity" value="${k}" ${k === 'llc' ? 'checked' : ''}><span><strong>${e.icon} ${e.name} · ${e.fee ? U.money(e.fee) : 'free'}</strong><small>${e.desc}</small>${e.legal ? `<small>⚖️ <b>Personal liability:</b> ${e.legal}</small>` : ''}</span></label>`).join('');
            const r = await ui.dialog({
                title: `${ind.icon} Found a ${esc(ind.name.toLowerCase())} company`, dismissValue: 'cancel', wide: true,
                body: `<p>${BG.rules.hasJob(S()) ? `You'll <strong>quit your job</strong> and put ${U.money(ind.seed)}` : `You'll put ${U.money(ind.seed)}`} of your own money in. Your salary will come from the company, and you set it.</p><label class="field"><span>Company name</span><input name="name" maxlength="30" autocomplete="off" placeholder="Leave blank for a random one"></label>${foci ? `<h4 class="sub">What kind of ${esc(ind.name.toLowerCase())} company?</h4><div class="options">${foci}</div><small>You can pivot later, but it costs momentum.</small>${lines}` : ''}<h4 class="sub">Legal structure</h4><div class="options">${ents}</div><small>You can convert to a C-Corp later for ${U.money(D.CONVERT_FEE)} if you want VC money.</small>`,
                buttons: [{ label: 'Cancel', value: 'cancel' }, { label: BG.rules.hasJob(S()) ? 'Quit & found it' : '🚀 Start the startup', value: 'ok', kind: 'primary' }]
            });
            if (r.value === 'ok') BG.venture.found(S(), r.form.name, industry, r.form.entity, r.form.focus, r.form.line);
        },
        'venture-act': (what) => {
            const Vn = BG.venture, s = S();
            ({ build: Vn.build, sell: Vn.sell, hire: Vn.hire, pitch: Vn.pitch, seek: Vn.seekBuyer, layoff: Vn.layoff, angel: Vn.findAngel }[what] || (() => false))(s);
        },
        'venture-terms': (v) => v === 'yes' ? BG.venture.acceptTerms(S()) : BG.venture.declineTerms(S()),
        'venture-sell': async () => {
            const v = S().venture;
            if (!v || !v.offer) return;
            const q = BG.venture.sellQuote(S()), law = S().staff && S().staff.lawyer;
            const r = await ui.dialog({ title: `🤝 Sell ${esc(v.name)}?`, body: `<p>${esc(v.offer.buyer)} offers to buy the whole company.</p>${BG.legacy.quoteHtml(q, { note: law && !v.offer.lawyered ? `${esc(law.name)}, your lawyer, will try to push the price up a bit more when you sign.` : '' })}`, dismissValue: 'no', buttons: [{ label: 'Not now', value: 'no' }, { label: "💰 Sell it", value: "yes", kind: "primary" }] });
            if (r.value === 'yes') BG.venture.sellCompany(S());
        },
        'venture-ind': async (id) => {
            const v = S().venture, a = v && BG.venture.indActions(v).find(x => x.id === id);
            if (!a) return;
            const cost = BG.venture.actionCost(v, a);
            if (cost >= 100000 && !(await ui.confirm(`${a.icon} ${a.label}?`, `${U.money(cost)} from ${esc(v.name)}'s cash (it has ${U.money(v.cash)}).`, 'Do it'))) return;
            BG.venture.industryAct(S(), id);
        },
        'venture-pivot': async () => {
            const v = S().venture;
            if (!v) return;
            const pick = await askChoice(`🔄 Pivot ${esc(v.name)}`, 'Pivoting costs 15 traction, 20% of revenue, and all your moves this month.', Object.entries(D.FOCUS[v.industry]).filter(([k]) => k !== v.focus).map(([k, f]) => [k, `${f.icon} ${f.name}`, f.how]), 'Pivot');
            if (pick) BG.venture.pivot(S(), pick);
        },
        'venture-loan': async () => {
            const v = S().venture;
            if (!v) return;
            const E = BG.venture.entity(v), lim = BG.venture.loanLimit(v);
            if (lim <= 0) return G.note('Bank says no', `${esc(v.name)} has borrowed all it can for now. Grow revenue to qualify for more.`, 'bad');
            const amt = await askAmount(`🏦 Business loan for ${esc(v.name)}`, `Up to ${U.money(lim)} at ${U.pct(E.loanRate, 1)}/mo, repaid over 5 years from company cash. ${BG.liability && BG.liability.needsGuarantee(v) ? '<strong>Heads up: the bank wants your personal guarantee</strong> because the company is so young (before Seed). That makes this loan yours if the company fails, shield or not. ' : ''}${E.shield ? `In the company's name: your ${E.name} shields your personal money if it fails.` : '<strong>As a sole proprietor, this is your personal debt.</strong>'}`, { min: 1000, max: lim, step: 1000, ok: 'Borrow' });
            if (amt) BG.venture.takeLoan(S(), amt);
        },
        'bizloan-payoff': async (which) => {
            const BL = BG.bizLoans, s = S(), v = BL.company(s, which);
            if (!v) return;
            const bal = BL.balance(v), all = BL.quote(s, v, bal), young = (v.loans || []).some(l => BL.young(s, l));
            const amt = await askAmount(`💸 Pay off ${esc(v.name)}'s loans early`, `${esc(v.name)} owes ${U.money(bal)} (company cash: ${U.money(Math.max(0, v.cash))}). Paying early saves the interest you'd otherwise pay later: all of it would save roughly ${U.money(all.interestSaved)}.${young ? ` Loans under 2 years old carry a ${Math.round(BL.FEE * 100)}% prepayment fee (paying everything now: ${U.money(all.fee)}).` : ' No prepayment fee: the loans are over 2 years old.'} The company pays first; you cover anything it can't. Extra goes to the highest-rate loan first.`, { min: 1, max: bal, step: 1000, ok: 'Pay it', quick: [[`Everything (${U.money(bal)})`, bal], [`Half (${U.money(bal / 2)})`, bal / 2], [`What company cash covers (${U.money(Math.min(bal, Math.max(0, v.cash)))})`, Math.min(bal, Math.max(0, v.cash))]] });
            if (amt) BL.payoff(S(), which, amt);
        },
        'venture-hire': async () => {
            const TM = BG.team, v = S().venture; if (!v) return;
            const role = await askChoice(`🤝 Hire for ${esc(v.name)}`, `Each hire adds about ${U.money(TM.hireCost(v))}/mo to your burn and uses one of this month's moves. Pick the job: each role pays you back differently.`, Object.entries(D.TEAM_ROLES).map(([k, r]) => [k, `${r.icon} ${r.name} (you have ${TM.n(v, k)})`, r.what]), 'Hire');
            if (role) BG.venture.hire(S(), role);
        },
        'venture-fire': async () => {
            const TM = BG.team, v = S().venture; if (!v) return;
            const role = await askChoice('✂️ Lay someone off', 'It extends your runway but hurts: -4 traction, -6 happiness. You lose what that person was doing for you.', Object.entries(D.TEAM_ROLES).filter(([k]) => TM.n(v, k) > 0).map(([k, r]) => [k, `${r.icon} A ${r.name.toLowerCase()} (you have ${TM.n(v, k)})`, r.what]), 'Lay off');
            if (role) BG.venture.layoff(S(), role);
        },
        'rebrand': async (which) => {
            const RB = BG.rebrand, s = S(), v = RB.company(s, which);
            if (!v) return;
            const cost = RB.cost(v), idea = RB.suggest();
            const r = await ui.dialog({
                title: `🏷️ Rename ${esc(v.name)}`, dismissValue: 'cancel',
                body: `<p>${cost <= 500 ? `It's early, so this is just paperwork: ${U.money(cost)}.` : `A real rebrand: agency, lawyers, new logo and signs. ${U.money(cost)}, paid from company cash (or yours if the company is short). Customers react: most rebrands settle in fine, some are a hit, a few flop.`}${v.public ? ` As a public company you'll also get a new ticker (now $${esc(v.public.ticker)}).` : ''}</p>
                    ${v.formerNames ? `<p class="muted small">Formerly: ${v.formerNames.map(esc).join(', ')}</p>` : ''}
                    <label class="field"><span>New name</span><input name="name" maxlength="30" autocomplete="off" placeholder="${esc(idea)}"></label>
                    <small>Leave it blank to use "${esc(idea)}".</small>`,
                buttons: [{ label: 'Cancel', value: 'cancel' }, { label: `Rebrand (${U.short(cost)})`, value: 'ok', kind: 'primary' }]
            });
            if (r.value === 'ok') RB.rename(S(), which, String(r.form.name || '').trim() || idea);
        },
        'venture-insure': () => BG.liability.toggleInsurance(S()),
        'venture-reinstate': () => BG.liability.reinstate(S()),
        'venture-convert': async () => { if (await ui.confirm('Convert to a Delaware C-Corp?', `${U.money(D.CONVERT_FEE)} in legal fees. VC funds can invest after this, and your QSBS tax-break clock starts now.`, 'Convert')) BG.venture.convert(S()); },
        'venture-decline': () => BG.venture.declineOffer(S()),
        'venture-salary': async () => {
            const v = S().venture;
            if (!v) return;
            const amt = await askAmount('Your founder salary', `Paid from company cash (${U.money(v.cash)}). Every dollar you take shortens runway and is taxed as income at tax season. A tiny salary plus borrowing against your shares is the classic rich-founder move.`, { value: v.salary, step: 500, label: 'Monthly salary', ok: 'Set salary' });
            if (amt !== null) BG.venture.setSalary(S(), amt);
        },
        'venture-inject': async () => {
            const v = S().venture;
            const amt = v && await askAmount(`Fund ${esc(v.name)}`, `Move personal money into the company. You have ${U.money(S().cash)}.`, { min: 1, step: 1000, ok: 'Transfer' });
            if (amt) BG.venture.inject(S(), amt);
        },
        'venture-secondary': async () => {
            const v = S().venture;
            if (v && await ui.confirm('Sell 10% of your stake?', `Investors buy a tenth of your shares at a small discount: about ${U.money(v.valuation * v.ownership * 0.1 * 0.9)}. Taxed as a capital gain.`, 'Sell')) BG.venture.secondary(S());
        },
        'venture-close': async () => {
            const v = S().venture;
            if (v && await ui.confirm(`Shut down ${esc(v.name)}?`, 'The company closes. You get back your share of whatever cash is left, and go job hunting.', 'Shut it down', 'danger')) BG.venture.shutDown(S());
        },

        // ---- Hustle: creative ----
        'creative-start': async (arg) => {
            const [path, mode] = String(arg).split('|');
            if (mode === 'full' && !(await ui.confirm(`Go full-time as a ${esc(D.CREATIVE_PATHS[path].name.toLowerCase())}?`, `${BG.rules.hasJob(S()) ? 'You quit your job. ' : ''}No salary: you live off what your work earns. You get 5 creative moves a month instead of 2.`, BG.rules.hasJob(S()) ? 'Quit & go all in' : '🚀 Go all in'))) return;
            BG.creative.start(S(), path, mode === 'full');
        },
        'creative-act': (id) => BG.creative.act(S(), id),
        'creator-setup': (id) => BG.creatorBiz.setup(S(), id),
        'creator-manager': async () => {
            const c = S().creative;
            if (c && c.biz && c.biz.manager && !(await ui.confirm('Let your manager go?', 'You stop paying their 15%, but deals stop landing on their own.', 'Let them go'))) return false;
            return BG.creatorBiz.toggleManager(S());
        },
        'buy-fame': async (id) => {
            const b = BG.creative.FAME_BUYS[id];
            if (b.cost >= 50000 && !(await ui.confirm(`${b.icon} ${b.name}?`, `${U.money(b.cost)}. ${b.desc}`, 'Buy it'))) return;
            BG.creative.buyFame(S(), id);
        },
        'gym': (id) => L.setGym(S(), id),
        'creative-switch': async () => {
            const c = S().creative;
            const pick = await askChoice('Try something else', 'A new path starts with about 30% of your current skill and audience. A path you did before picks up from where you left it (less the longer you\'ve been away). Your current path is remembered too, if you come back.', Object.entries(D.CREATIVE_PATHS).filter(([k]) => !c || k !== c.path).map(([k, x]) => [k, `${x.icon} ${x.name}`, esc(BG.comeback.creativeHint(S(), k))]), 'Switch');
            if (pick) BG.creative.start(S(), pick, c && c.fulltime);
        },
        'creative-quit': async () => { if (await ui.confirm('Stop creating?', 'Your fame will slowly fade.', 'Stop')) BG.creative.quit(S()); },

        // ---- Society ----
        'club-join': (id) => BG.society.join(S(), id),
        'kid-role': (arg) => { const [id, role] = arg.split('|'); BG.legacy.setRole(S(), id, role); },
        'care-set': async (mode) => {
            const C = D.CARE[mode];
            if (C.cost && !(await ui.confirm(`${C.icon} ${C.name}?`, `${C.desc} ${U.money(C.cost)}/mo from your budget.`, 'Do it'))) return false;
            return BG.elder.set(S(), mode);
        },
        'self-fund': async () => {
            const s = S(), v = s.venture, SF = BG.selfFund;
            if (!v) return false;
            const next = D.VENTURE_STAGES[v.stage + 1], amt = SF.amount(v);
            if (!(await ui.confirm(`💰 Fund ${esc(next.name)} yourself?`, `You put ${U.money(amt)} of your own money into ${esc(v.name)} and it moves up to ${esc(next.name)}. You keep your whole stake (${U.pct(v.ownership, 1)}): no investors and no board. The trade-off: VC-backed companies grow a little faster thanks to their network and hiring help.`, 'Fund it'))) return false;
            return SF.fund(s);
        },
        'agency-sign': () => BG.fameplus.sign(S()),
        'agency-add': (p) => BG.fameplus.add(S(), p),
        'agency-focus': (p) => BG.fameplus.focus(S(), p),
        'agency-drop': async (p) => { if (await ui.confirm(`Drop ${esc(D.CREATIVE_PATHS[p].name.toLowerCase())}?`, 'You can pick it back up later, but your audience fades while you\'re away.', 'Drop it')) return BG.fameplus.drop(S(), p); return false; },
        'agency-leave': async () => { if (await ui.confirm('Leave your agency?', 'Careers you aren\'t focused on go on hold.', 'Leave')) return BG.fameplus.leave(S()); return false; },
        'hair-transplant': async () => { if (await ui.confirm('🌱 Hair transplant?', `${U.money(D.LOOKS.transplant.cost)}. Brings back every hairstyle.`, 'Book it')) return BG.av.transplant(S()); return false; },
        'dev-toggle': (arg) => BG.dev.toggle(S(), arg),
        'dev-stat': () => BG.dev.stat(S(), (document.getElementById('dev-stat') || {}).value, num('dev-stat-val')),
        'estate-tool': async (id) => { const T = BG.estatePlan.TOOLS[id]; if (await ui.confirm(`${T.icon} ${T.name}?`, `${T.desc} Legal fees: ${U.money(T.fee)}.`, 'Set it up')) return BG.estatePlan.setup(S(), id); return false; },
        'estate-cancel': (id) => BG.estatePlan.cancel(S(), id),
        'estate-gift': () => BG.estatePlan.gift(S()),
        'will-set': async (mode) => {
            const s = S(), EP = BG.estatePlan, kids = EP.heirs(s);
            if (mode === 'equal' || mode === 'heir') return EP.setWill(s, { mode });
            if (mode === 'one') { const id = await askChoice('📜 Leave everything to…', 'Your other kids get no cash (companies still go to whoever carries on the family). Kids old enough to notice may take it hard.', kids.map(k => [k.id, `${k.name}, ${k.age}`, k.adult ? k.adult.career : ''])); if (id) EP.setWill(s, { mode: 'one', kid: id }); return; }
            const cur = s.will && s.will.mode === 'custom' ? s.will.pct : {};
            const r = await ui.dialog({ title: '✏️ Split your estate', dismissValue: 'cancel', body: `<p class="muted">Give each kid a share. They don't have to add up to 100: the game scales them.</p>${kids.map(k => `<label class="row" style="justify-content:space-between">${esc(k.name)}, ${k.age} <span><input type="number" name="k_${k.id}" min="0" max="100" step="1" value="${cur[k.id] ?? Math.round(100 / kids.length)}" style="width:70px"> %</span></label>`).join('')}`, buttons: [{ label: 'Cancel', value: 'cancel' }, { label: 'Save will', value: 'ok', kind: 'primary' }] });
            if (r.value !== 'ok') return;
            const pct = {}; for (const k of kids) pct[k.id] = Math.max(0, Number(r.form['k_' + k.id]) || 0);
            if (!Object.values(pct).some(v => v > 0)) return G.note('Nobody inherits?', 'Give at least one kid a share.', 'bad');
            EP.setWill(s, { mode: 'custom', pct });
        },
        'estate-trust': async () => { const amt = await askAmount('🏦 Fund a dynasty trust', 'Money in the trust leaves your estate now and grows tax-free for your heirs. It uses up part of your lifetime exemption.', { min: 1, max: Math.floor(S().cash), ok: 'Move it in', quick: [['$1M', 1e6], ['$5M', 5e6], ['All cash', Math.floor(S().cash)]] }); if (amt) return BG.estatePlan.fundTrust(S(), amt); return false; },
        'sib-call': (id) => BG.kinfolk.call(S(), id),
        'spouse-will': () => BG.spouse.askWill(S()),
        'care-movein': (id) => BG.elder.askMoveIn(S(), id),
        'kid-touch': (arg) => { const [id, how] = String(arg).split('|'); return BG.adultKids.touch(S(), id, how); },
        'kid-send': async (id) => {
            const s = S(), c = s.children.find(k => k.id === id);
            if (!c) return false;
            const amt = await askAmount(`💸 Send ${esc(c.name)} money`, `${esc(c.name)} earns about ${U.money(c.adult.income)}/mo as a ${esc(c.adult.career.toLowerCase())}. You have ${U.money(s.cash)}.`, { min: 1, max: Math.max(1, Math.floor(s.cash)), ok: 'Send it', quick: [['$500', 500], ['$2,000', 2000], [`A month of their pay (${U.money(c.adult.income)})`, c.adult.income]].filter(([, v]) => v <= s.cash) });
            return amt ? BG.adultKids.sendMoney(S(), id, amt) : false;
        },
        'kid-ask': async (id) => {
            const s = S(), c = s.children.find(k => k.id === id), AK = BG.adultKids;
            if (!c) return false;
            const needs = AK.needs(s);
            const pick = await askChoice(`🙏 Ask ${esc(c.name)} for help`, `${esc(c.name)} earns about ${U.money(c.adult.income)}/mo, and you're <b>${AK.label(AK.close(c)).toLowerCase()}</b>. Closer, better-off kids say yes more often. They could spare roughly ${U.money(AK.capacity(c))}.`, needs.map(n => [n.id, `${n.icon} ${n.label}`, n.monthly ? `About ${U.money(n.monthly)}/mo` : `You need about ${U.money(n.amount)}`]), 'Ask');
            return pick ? AK.ask(S(), id, pick) : false;
        },
        'kid-gift': async (kidId) => {
            const c = S().children.find(k => k.id === kidId);
            if (!c) return;
            const sibs = S().children.filter(k => k.age < 18 && k.id !== kidId).length;
            const gifts = Object.entries(D.KID_GIFTS).filter(([, g]) => c.age >= g.minAge);
            const r = await ui.dialog({
                title: `🎁 A gift for ${esc(c.name)}`, dismissValue: 'cancel',
                body: `<p>Gifts make kids happy, and some help them grow. Too many big ones and they get spoiled (less drive). ${sibs ? 'Siblings who don\'t get anything might get jealous, depending on their personality, unless you get one for everyone.' : ''}</p>
                    <div class="options">${gifts.map(([id, g], i) => `<label class="option"><input type="radio" name="gift" value="${id}" ${i ? '' : 'checked'}><span><strong>${g.icon} ${g.name}</strong><small>${U.money(g.cost)}${g.fund ? ' · adds to how set up for success they are' : ` · +${g.happy} happiness`}${g.skill ? ` · +${g.skill[0]}` : ''}</small></span></label>`).join('')}</div>`,
                buttons: [{ label: 'Cancel', value: 'cancel' }, ...(sibs ? [{ label: 'Get one for every kid', value: 'all' }] : []), { label: `Just for ${esc(c.name)}`, value: 'one', kind: 'primary' }]
            });
            if (r.value === 'one' || r.value === 'all') BG.kids.gift(S(), kidId, r.form.gift, r.value === 'all');
        },
        'family-biz': async (which) => {
            const v = BG.legacy.company(S(), which);
            if (v && v.familyBiz && !(await ui.confirm(`Stop running ${esc(v.name)} as a family business?`, 'It keeps running as a normal company. Kids who pictured themselves running it one day may be a bit let down, and you can\'t switch it back for a year.', 'Turn it off'))) return false;
            return BG.legacy.makeFamily(S(), which);
        },
        'buyout': async (which) => {
            const s = S(), BO = BG.buyout, v = BG.legacy.company(s, which);
            if (!v) return false;
            const cap = BO.cap(s, v);
            const rows = cap.map((h, i) => {
                const q = BO.quote(s, v, h, 1), block = BO.block(s, v, h);
                return `<label class="option"><input type="radio" name="holder" value="${h.id}" ${block ? 'disabled' : ''} ${!block && !cap.slice(0, i).some(x => !BO.block(s, v, x)) ? 'checked' : ''}><span><strong>${esc(h.label)} · ${U.pct(h.pct, 1)}</strong><small>${block ? esc(block) : `All of it: ${U.money(q.price)} (today's value plus a ${Math.round((BO.premium(v, h) - 1) * 100)}% premium, since they give up future upside)${h.paid ? `. They put in ${U.money(h.paid)}.` : ''}`}</small></span></label>`;
            }).join('');
            if (!cap.some(h => !BO.block(s, v, h))) return ui.confirm('Nobody is selling yet', `<div class="options">${rows}</div>`, 'OK');
            const r = await ui.dialog({ title: `🤝 Buy back shares of ${esc(v.name)}`, wide: true, dismissValue: 'cancel',
                body: `<p>You own <b>${U.pct(v.ownership, 1)}</b>. ${esc(v.name)} is valued at ${U.money(v.valuation)}.</p><h4 class="sub">From whom?</h4><div class="options">${rows}</div>
                    <h4 class="sub">How much?</h4><div class="options"><label class="option"><input type="radio" name="part" value="1" checked><span><strong>All of their shares</strong></span></label><label class="option"><input type="radio" name="part" value="0.5"><span><strong>Half</strong></span></label></div>
                    <h4 class="sub">Who pays?</h4><div class="options"><label class="option"><input type="radio" name="who" value="me" checked><span><strong>🧍 You, with your own money</strong><small>Their shares become yours. Counts as money you put in. You have ${U.money(s.cash)}.</small></span></label><label class="option"><input type="radio" name="who" value="co"><span><strong>🏢 The company</strong><small>The shares are retired, so your slice grows a little less, but it's company money (${U.money(v.cash)} on hand).</small></span></label></div>`,
                buttons: [{ label: 'Cancel', value: 'cancel' }, { label: 'Make the offer', value: 'ok', kind: 'primary' }] });
            if (r.value !== 'ok' || !r.form.holder) return false;
            return BO.buy(s, which, r.form.holder, r.form.who, Number(r.form.part) || 1);
        },
        'holding-retake': async (uid) => {
            const h = BG.legacy.company(S(), uid);
            if (!h) return false;
            const job = BG.rules.hasJob(S());
            if (!(await ui.confirm(`🔁 Take back the reins of ${esc(h.name)}?`, `It becomes your startup again: you run it day to day, pick its focus, and its money goes through the company instead of paying you dividends.${job ? ' <b>You\'ll leave your current job</b> to do it.' : ''} You can step back again later.`, 'Take it back'))) return false;
            return BG.legacy.retake(S(), uid);
        },
        'holding-ceo': async (uid) => {
            const s = S(), h = BG.legacy.company(s, uid);
            if (!h) return false;
            const opts = [['hire', '🧑‍💼 A hired professional CEO', `✅ 100%: always works · about ${U.money(Math.max(15000, Math.round(h.revenue * 0.02)))}/mo${h.ceo === 'hire' ? ' (current)' : ''}`, h.ceo === 'hire'],
                ...s.children.filter(c => c.adult).map(c => [c.id, `👑 Ask ${esc(c.name)}`, `${esc(c.adult.career)}${h.ceo === c.id ? ' (current)' : ''} · ${esc(BG.legacy.ceoOddsText(BG.legacy.ceoOdds(s, c, h)))}`, h.ceo === c.id])];
            const pick = await askChoice(`👔 Who runs ${esc(h.name)}?`, 'Family CEOs cost less and grow it a bit faster, but <b>your kid can say no</b>. If they do, nothing changes and you can ask again later. Hiring a professional always works.', opts, 'Make the change');
            return pick ? BG.legacy.setCeo(s, uid, pick) : false;
        },
        'acquire': async (arg) => {
            const [which, size] = arg.split('|'), v = BG.legacy.company(S(), which);
            if (!v) return;
            const p = BG.legacy.dealPrice(S(), v, size);
            if (await ui.confirm(`${BG.legacy.DEALS[size].icon} ${BG.legacy.DEALS[size].label}?`, `Price: ${U.money(p.price)} for about ${U.money(p.rev)}/mo of revenue. ${esc(v.name)} has ${U.money(v.cash)} in cash; the rest would be borrowed in the company's name. Deals sometimes go messy. It will also add stress.`, 'Make the deal')) BG.legacy.acquire(S(), which, size);
        },
        'merge': async (which) => { const v = BG.legacy.company(S(), which); if (v && await ui.confirm('🤝 Merger of equals?', `${esc(v.name)} combines with its biggest rival. The company roughly doubles, and your stake is cut in half (${U.pct(v.ownership, 1)} → ${U.pct(v.ownership / 2, 1)}). You can only do this once.`, 'Merge')) BG.legacy.merge(S(), which); },
        'graduate': async () => {
            const v = S().venture, heirs = S().children.filter(c => c.adult);
            if (!v) return;
            const pick = await askChoice(`🪑 Step back from ${esc(v.name)}`, 'It keeps running and pays you dividends. You can found a new startup right away. Family CEOs cost less and grow it a bit faster, but <b>your kid can say no</b> (then you stay in charge and can ask again). Hiring a professional always works.', [['hire', '🧑‍💼 Hire a professional CEO', `✅ 100%: always works · about ${U.money(Math.max(15000, Math.round(v.revenue * 0.02)))}/mo`], ...heirs.map(c => [c.id, `👑 Ask ${esc(c.name)} to take over`, `${esc(c.adult.career)}, ${Math.round(c.skills ? c.skills.business : 0)} business skill · ${esc(BG.legacy.ceoOddsText(BG.legacy.ceoOdds(S(), c, v)))}`])], 'Step back');
            if (pick) BG.legacy.graduate(S(), pick);
        },
        'holding-sell': async (uid) => {
            const s = S(), h = BG.legacy.company(s, uid);
            if (!h) return false;
            const q = BG.legacy.sellQuote(s, uid), div = BG.legacy.dividend(h);
            const r = await ui.dialog({ title: `💰 Sell ${esc(h.name)}?`, body: `${BG.legacy.quoteHtml(q, { note: `A buyer pays what it's worth today. You'd give up its ${U.money(div)}/mo dividend.${h.familyBiz ? ' It\'s a family business: some of the family won\'t like this.' : ''}` })}`, dismissValue: 'no', buttons: [{ label: 'Keep it', value: 'no' }, { label: "💰 Sell it", value: "yes", kind: "primary" }] });
            if (r.value === 'yes') BG.legacy.sellHolding(s, uid);
        },
        'staff-hire': (kind) => BG.society.hireStaff(S(), kind),
        'staff-fire': async (kind) => { const st = S().staff[kind]; if (st && await ui.confirm(`Let ${esc(st.name)} go?`, 'If you rehire later, you\'ll get whoever your current club can refer.', 'Let go')) BG.society.fireStaff(S(), kind); },
        'vet-auto': () => L.toggleVetAuto(S()),
        'club-leave': async (id) => {
            const lc = BG.society.leaveCost(S(), id);
            const why = lc.cost ? `You lose the perks and <b>${lc.cost} prestige</b>${lc.cost < lc.full ? ` (less than the usual ${lc.full}, since you've partly outgrown it)` : ''}.` : `You lose the perks, but <b>no prestige</b>: ${lc.higher ? 'you already belong to a fancier club' : "you've clearly outgrown it"}, so people assume you moved up.`;
            if (await ui.confirm(`Leave ${esc(D.ELITE_CLUBS[id].name)}?`, why, 'Leave')) BG.society.leave(S(), id);
        },
        'donate': () => { if (BG.society.donate(S(), num('give-amt'), (document.getElementById('give-cause') || {}).value)) clearInput('give-amt'); },
        'daf-fund': () => { if (BG.society.fundDaf(S(), num('give-amt'))) clearInput('give-amt'); },
        'crt-fund': async () => {
            const amt = num('give-amt');
            if (await ui.confirm('Create a charitable remainder trust?', `${U.money(amt)} leaves your net worth for good. It pays you 5% a year for life, you deduct 30% now, and charity gets the rest.`, 'Create trust') && BG.society.trust(S(), amt)) clearInput('give-amt');
        },
        'name-gift': async (id) => {
            const s = S(), n = D.NAMING[id], GV = BG.giving;
            const causes = Object.entries(D.CAUSES).map(([k, l], i) => `<label class="option"><input type="radio" name="cause" value="${k}" ${i ? '' : 'checked'}><span>${l}</span></label>`).join('');
            const r = await ui.dialog({ title: `${n.icon} ${n.name}`, dismissValue: 'cancel',
                body: `<p>"${esc(n.label(BG.society.lastName(s)))}"${s.daf ? ` · your donor-advised fund pays first (${U.money(s.daf)})` : ''}</p>${GV.termPicker(s, id, null)}<h4 class="sub">Which cause?</h4><div class="options">${causes}</div>`,
                buttons: [{ label: 'Cancel', value: 'cancel' }, { label: 'Make the gift', value: 'ok', kind: 'primary' }] });
            if (r.value === 'ok') BG.society.nameGift(S(), id, r.form.cause, Number(r.form.years));
        },
        'uni-name': async (arg) => {
            const [school, gift] = String(arg).split(':'), s = S(), GV = BG.giving, q = GV.quote(s, gift, school);
            if (!q) return;
            const r = await ui.dialog({ title: `${q.n.icon} ${q.n.name}`, dismissValue: 'cancel',
                body: `<p>"${esc(q.n.label(BG.society.lastName(s)))}"${s.daf ? ` · your donor-advised fund pays first (${U.money(s.daf)})` : ''}</p>${GV.termPicker(s, gift, school)}<p class="muted small">The full amount counts toward your donor level at ${esc(D.COLLEGES[school].name)}.</p>`,
                buttons: [{ label: 'Cancel', value: 'cancel' }, { label: 'Make the gift', value: 'ok', kind: 'primary' }] });
            if (r.value === 'ok') BG.society.nameGift(S(), gift, 'education', Number(r.form.years), school);
        },
        'uni-mega': async (arg) => {
            const [id, g] = String(arg).split(':'), M = D.MEGA_GIFTS[g], c = D.COLLEGES[id], cost = BG.giving.megaMin(id, g);
            if (await ui.confirm(`${M.icon} ${M.name}?`, `${U.money(cost)} to ${esc(c.name)}. ${M.desc} Tax-deductible, and it counts toward your donor level there.`, 'Make the gift')) BG.giving.mega(S(), id, g);
        },
        'uni-annual': async (id) => {
            const c = D.COLLEGES[id], GV = BG.giving, t = GV.tierOf(S(), id), next = D.DONOR_TIERS[t];
            const r = await ui.dialog({ title: `${c.icon} ${esc(c.name)} annual fund`, dismissValue: 'cancel',
                body: `<p>An unrestricted gift. No name goes on anything, but it counts toward your donor level${next ? ` (${next.name} at ${U.money(GV.tierMin(id, t + 1))}; you've given ${U.money(GV.given(S(), id))})` : ''}.</p><label class="field"><span>Amount (min $1,000)</span><input type="number" name="amount" min="1000" step="any" value="${next ? Math.max(1000, GV.tierMin(id, t + 1) - GV.given(S(), id)) : 10000}" inputmode="numeric"></label>`,
                buttons: [{ label: 'Cancel', value: 'cancel' }, { label: 'Give', value: 'ok', kind: 'primary' }] });
            if (r.value === 'ok') GV.annual(S(), id, Math.round(Number(r.form.amount)));
        },
        'pledge': async (id) => {
            const p = D.PLEDGES[id], cur = S().pledge && D.PLEDGES[S().pledge], nw = R.netWorth(S());
            const lower = cur && p.pct < cur.pct;
            if (await ui.confirm(`${p.name}?`, `${lower ? `You'd lower your public pledge from ${Math.round(cur.pct * 100)}% to ${Math.round(p.pct * 100)}%. You keep this pledge's prestige but lose some face (-${cur.prestige - p.prestige + 5}).` : `You publicly promise ${Math.round(p.pct * 100)}% of your estate to charity when you die: about ${U.money(nw * p.pct)} today, more or less as your net worth changes.`} ${lower ? 'You can\'t lower it again for a year.' : 'You can raise it anytime.'}`, lower ? 'Lower it' : 'Sign the pledge')) BG.society.pledge(S(), id);
        },
        'group-join': (id) => BG.groups.join(S(), id),
        'group-leave': (id) => BG.groups.leave(S(), id),
        'hate-join': async () => { if (await ui.confirm(`Join ${D.HATE_GROUP.name}?`, 'It\'s a hate group. Every chapter tells its members their own people are better than everyone else. It will cost you happiness every month, can cost you your job and friends if anyone finds out, and hurts your family.', 'Join anyway', 'danger')) BG.groups.joinHate(S()); },
        'hate-leave': () => BG.groups.leaveHate(S()),
        'cult-join': async () => { if (await ui.confirm(`Join ${D.CULT.name}?`, 'They take 10% of your income, sell courses that get 3× pricier each level, and pull you away from people who love you. It feels good at first.', 'Join', 'danger')) BG.groups.joinCult(S()); },
        'cult-course': () => BG.groups.course(S()),
        'cult-leave': async () => { if (await ui.confirm(`Leave ${D.CULT.name}?`, 'They will not make it easy for a few months. The money you spent is gone.', 'Get out')) BG.groups.leaveCult(S()); },
        'name-renew': async (id) => {
            const s = S(), t = s.namedThings.find(x => x.id === id), GV = BG.giving;
            if (!t) return;
            const r = await ui.dialog({ title: `Renew "${esc(t.label)}"`, dismissValue: 'cancel', body: GV.termPicker(s, null, null, t.years, t),
                buttons: [{ label: 'Cancel', value: 'cancel' }, { label: 'Renew', value: 'ok', kind: 'primary' }] });
            if (r.value === 'ok') BG.society.renewName(S(), id, Number(r.form.years));
        },
        'pledge-revoke': async () => { if (await ui.confirm('Withdraw your pledge?', 'People will notice. (-20 prestige)', 'Withdraw', 'danger')) BG.society.revokePledge(S()); },

        // ---- Invest: sectors, stocks, private, manager, borrowing ----
        'asset-trade': async (sym) => {
            const s = S(), a = s.assets[sym], info = BG.market.info(sym);
            if (!a || !info) return;
            const max = Math.floor(s.cash / a.price);
            const r = await ui.dialog({
                title: `${info.icon} ${sym}: ${esc(info.name)}`, dismissValue: 'cancel',
                body: `<div class="kv-grid"><div class="kv"><span>Price</span><strong>${U.money(a.price)}</strong></div><div class="kv"><span>You own</span><strong>${a.shares}</strong></div><div class="kv"><span>Avg cost</span><strong>${a.shares ? U.money(a.avgCost) : '—'}</strong></div><div class="kv"><span>Risk</span><strong>${BG.market.risk(info.vol)}</strong></div></div>
                    ${BG.views.spark(a.history)}
                    <label class="field"><span>Shares (you can afford ${max})</span><input name="qty" type="number" min="1" value="1" inputmode="numeric"></label>`,
                buttons: [{ label: 'Cancel', value: 'cancel' },
                    ...(a.shares ? [{ label: `Sell all (${a.shares})`, value: 'sell-all', kind: 'danger' }, ...(a.shares > 1 ? [{ label: `Sell half (${Math.floor(a.shares / 2)})`, value: 'sell-half', kind: 'danger' }] : []), { label: 'Sell', value: 'sell', kind: 'danger' }] : []),
                    ...(max ? [{ label: 'Buy', value: 'buy', kind: 'good' }, ...(max > 1 ? [{ label: `Buy half (${Math.floor(max / 2)})`, value: 'buy-half', kind: 'good' }] : []), { label: `Buy max (${max})`, value: 'buy-max', kind: 'good' }] : [])]
            });
            const q = Math.floor(Number(r.form.qty));
            const n = { 'sell-all': a.shares, 'sell-half': Math.floor(a.shares / 2), 'buy-half': Math.floor(max / 2), 'buy-max': max }[r.value] ?? q;
            if (/^buy/.test(r.value) && n > 0) BG.market.buy(S(), sym, n);
            if (/^sell/.test(r.value) && n > 0) BG.market.sell(S(), sym, n);
        },
        'private-invest': async (type) => {
            const d = D.PRIVATE_DEALS[type];
            const amt = await askAmount(`${d.icon} ${d.name}`, `Minimum ${U.money(d.min)}. Locked for ${d.lock} months (15% penalty to leave early).`, { min: d.min, step: 10000, value: d.min, ok: 'Commit' });
            if (amt) BG.market.invest(S(), type, amt);
        },
        'private-redeem': (id) => BG.market.redeem(S(), id),
        'pledge-borrow': async (key) => {
            const CO = BG.corp, s = S(), list = CO.eligible(s);
            if (!list.length) return BG.market.borrow(s, 0);
            if (!key || !CO.get(s, key)) key = list.length === 1 ? list[0].key : await askChoice('Borrow against which company?', 'Each company is valued separately: its value × your stake × what lenders advance.', list.map(c => [c.key, `${c.icon} ${esc(c.name)}: up to ${U.money(CO.limit(s, c.key))}`, `${U.short(c.value)} × ${U.pct(c.ownership, 1)} = ${U.short(c.stake)} stake · ${Math.round(CO.ltv(c) * 100)}% advance`, CO.limit(s, c.key) < 1000]), 'Next');
            if (!key) return;
            const c = CO.get(s, key), lim = CO.limit(s, key);
            const amt = await askAmount(`Borrow against ${esc(c.name)}`, `Your ${U.pct(c.ownership, 1)} of ${esc(c.name)} is worth ${U.money(c.stake)}. Lenders advance ${Math.round(CO.ltv(c) * 100)}% of it, so you can borrow up to ${U.money(lim)} at ${U.pct(CO.rate(s, key), 2)}/mo. Not taxed: it's a loan, not income.`, { min: 1, max: lim, step: 1000, ok: 'Borrow' });
            if (amt) BG.market.borrow(S(), amt, key);
        },
        'ipo': async (which) => {
            const CO = BG.corp, s = S(), v = CO.company(s, which);
            if (!v) return;
            const rows = [0.1, 0.15, 0.2, 0.25, 0.35].map(f => { const q = CO.ipoQuote(s, v, f); return [String(f), `Sell ${Math.round(f * 100)}% of the company`, `${q.issued.toLocaleString()} new shares at ~${U.money(q.offer)} · raises ${U.money(q.gross)} (fee ${U.money(q.fee)}) · you keep ${U.pct(q.myAfter, 1)}`]; });
            const f = await askChoice(`🔔 Take ${esc(v.name)} public`, `Upfront cost $250,000 (lawyers, auditors, roadshow). The new money goes to the company; your stake gets diluted. The first-day price can pop or drop.`, rows, 'Ring the bell');
            if (f) CO.ipo(S(), which, Number(f));
        },
        'corp-buyback': async (which) => {
            const v = BG.corp.company(S(), which); if (!v || !v.public) return;
            const amt = await askAmount(`🔁 ${esc(v.name)} share buyback`, `Spend company cash (${U.money(v.cash)}) to buy back shares at about ${U.money(v.public.price * 1.02)} each.`, { min: 1, max: Math.max(1, Math.floor(v.cash)), step: 10000, ok: 'Buy back' });
            if (amt) BG.corp.buyback(S(), which, amt);
        },
        'corp-dividend': async (which) => {
            const v = BG.corp.company(S(), which); if (!v || !v.public) return;
            const max = Math.floor(v.cash / v.public.shares * 100) / 100;
            const amt = await askAmount(`💵 ${esc(v.name)} dividend`, `Dollars per share. The company can afford up to ${U.money(max)} a share. You own ${v.public.mine.toLocaleString()} shares.`, { min: 0.01, max, step: 0.01, ok: 'Declare dividend' });
            if (amt) BG.corp.dividend(S(), which, amt);
        },
        'corp-sell': async (which) => {
            const v = BG.corp.company(S(), which); if (!v || !v.public) return;
            const amt = await askAmount(`📉 Sell $${esc(v.public.ticker)}`, `You own ${v.public.mine.toLocaleString()} shares at ${U.money(v.public.price)}. Insiders can sell up to 5% of the company a month (${Math.floor(v.public.shares * 0.05).toLocaleString()} shares).`, { min: 1, max: v.public.mine, step: 1000, ok: 'Sell' });
            if (amt) BG.corp.sellShares(S(), which, amt);
        },
        'corp-buy': async (which) => {
            const v = BG.corp.company(S(), which); if (!v || !v.public) return;
            const amt = await askAmount(`📈 Buy $${esc(v.public.ticker)}`, `About ${U.money(v.public.price * 1.01)} a share. You have ${U.money(S().cash)}.`, { min: 1, max: Math.max(1, Math.floor(S().cash / (v.public.price * 1.01))), step: 100, ok: 'Buy' });
            if (amt) BG.corp.buyShares(S(), which, amt);
        },
        'managed-hire': async () => {
            const s = S();
            const r = await ui.dialog({
                title: '🧑‍💼 Hire a wealth manager', dismissValue: 'cancel',
                body: `<div class="options">${Object.entries(D.STRATEGIES).map(([k, x], i) => `<label class="option"><input type="radio" name="strategy" value="${k}" ${i === 1 ? 'checked' : ''}><span><strong>${x.name}</strong><small>${x.desc}</small></span></label>`).join('')}</div>
                    <label class="field"><span>Starting amount (min ${U.money(D.WEALTH_MANAGER.min)})</span><input name="amt" type="number" min="${D.WEALTH_MANAGER.min}" step="any" value="${D.WEALTH_MANAGER.min}" inputmode="numeric"></label>`,
                buttons: [{ label: 'Cancel', value: 'cancel' }, { label: 'Hire', value: 'ok', kind: 'primary' }]
            });
            if (r.value === 'ok') BG.market.hireManager(s, r.form.strategy, Number(r.form.amt));
        },
        'managed-add': async () => { const amt = await askAmount('Add to managed portfolio', `You have ${U.money(S().cash)} in checking.`, { min: 1, step: 1000, ok: 'Add' }); if (amt) BG.market.managedDeposit(S(), amt); },
        'managed-take': async () => { const m = S().managed; const amt = m && await askAmount('Withdraw', `Portfolio value ${U.money(m.amount)}. Gains are taxed at tax season.`, { min: 1, max: m.amount, step: 1000, ok: 'Withdraw' }); if (amt) BG.market.managedWithdraw(S(), amt); },
        'managed-strategy': async () => { const pick = await askChoice('Change strategy', '', Object.entries(D.STRATEGIES).map(([k, x]) => [k, x.name, x.desc]), 'Switch'); if (pick) BG.market.setStrategy(S(), pick); },
        'managed-fire': async () => { if (await ui.confirm('Fire your wealth manager?', 'Everything is sold and returned to checking. Gains are taxed at tax season.', 'Fire')) BG.market.fireManager(S()); },

        // ---- Work extras ----
        'biz-deal': (id) => C.buyDeal(S(), id),
        'find-job': () => C.findJob(S()),

        // ---- Settings ----
        'save-export': async () => {
            const code = BG.state.exportCode();
            let copied = false;
            try { await navigator.clipboard.writeText(code); copied = true; } catch { }
            ui.dialog({ title: 'Your save code', body: `<p>${copied ? 'Copied to your clipboard! ' : ''}Keep it somewhere safe.</p><textarea class="code" readonly rows="5">${esc(code)}</textarea>` });
        },
        'save-import': async () => {
            const r = await ui.dialog({
                title: 'Load a save code', dismissValue: 'cancel',
                body: '<p>This replaces your current life.</p><textarea name="code" class="code" rows="5" placeholder="Paste your code here"></textarea>',
                buttons: [{ label: 'Cancel', value: 'cancel' }, { label: 'Load', value: 'ok', kind: 'primary' }]
            });
            if (r.value !== 'ok' || !r.form.code) return;
            try { BG.state.importCode(r.form.code); G.note('Save loaded', 'Welcome back!', 'good'); }
            catch { G.note('Invalid save code', 'Make sure you copied the whole v2 code.', 'bad'); }
        },
        'cheat': () => {
            const s = S();
            const input = document.getElementById('cheat-input');
            const code = (input ? input.value : '').trim();
            if (!code) return;
            if (code === 'IAmTheDev') { const on = BG.dynasty.toggleDev(); G.note(on ? '🛠️ Dev mode ON' : 'Dev mode off', on ? 'Dev tools are in Settings, and the new-life screen lets you pick your birth family.' : 'Dev tools hidden.', 'info'); if (input) input.value = ''; return; }
            G.unlock(s, 'cheat-used');
            if (code === 'money200k') { s.cash += 200000; G.note('CHEAT ACTIVATED', 'You just received $200,000. You absolute legend.', 'good'); }
            else if (code === 'BudgetGameIsTheBest') {
                if (s.cheatsUsed.includes(code)) G.note('Already used', 'That code only works once per life!', 'bad');
                else { s.cash += 15000; s.cheatsUsed.push(code); G.note('CHEAT ACTIVATED', 'The Budget Game truly is the best! You received $15,000.', 'good'); }
            } else G.note('Invalid code', 'Keep searching the forums...', 'bad');
            if (input) input.value = '';
        },
        // ---- Childhood ----
        'child-act': (id) => BG.childhood.act(S(), id),
        'child-club': (id) => BG.childhood.joinClub(S(), id),
        'child-quit-club': (id) => BG.childhood.quitClub(S(), id),
        'extra-join': (id) => BG.childhood.joinExtra(S(), id),
        'extra-quit': (id) => BG.childhood.quitExtra(S(), id),
        'teen-job': (id) => BG.childhood.takeJob(S(), id),
        'teen-quit': () => BG.childhood.quitJob(S()),
        'college-apply': (id) => BG.childhood.apply(S(), id),
        'college-act': (arg) => { const [what, id] = arg.split('|'); BG.childhood.collegeAct(S(), what, id); },
        'change-major': () => { const v = (document.getElementById('major-pick') || {}).value; if (v) BG.childhood.collegeAct(S(), 'major', v); },
        'family-visit': () => BG.family.visit(S()),
        'family-ask': () => BG.family.askMoney(S()),
        'kid-allowance': async (kidId) => {
            const c = S().children.find(k => k.id === kidId);
            if (!c) return;
            const r = await ui.dialog({ title: `🪙 ${esc(c.name)}'s allowance`, dismissValue: 'cancel', body: `<p>Allowances run from age 6 to 17. ${esc(c.name)} won't hold it against you if they never get one, but they'll react to raises and cuts.</p><label class="field"><span>Monthly allowance ($0 for none)</span><input name="amt" type="number" min="0" step="any" value="${c.allowance || 0}"></label>`, buttons: [{ label: 'Cancel', value: 'cancel' }, { label: 'Set', value: 'ok', kind: 'primary' }] });
            if (r.value === 'ok') BG.kids.setAllowance(S(), kidId, Number(r.form.amt));
        },

        // ---- Dynasty ----
        'heir-choose': async () => {
            const s = S();
            const est = BG.dynasty.estate(s);
            const heirs = est.heirs;
            const intro = `<p>${esc(s.player.first)} ${esc(s.player.last)} passed away at ${U.age(s.month, s)}. Estate: ${U.money(est.gross)}${est.pledge ? ` · pledged to charity ${U.money(est.pledge)}` : ''}${est.tax ? ` · estate tax ${U.money(est.tax)}` : ''} · to heirs ${U.money(est.net)} (${U.money(est.share)} each).</p>`;
            if (!heirs.length) { await ui.dialog({ title: '🕊️ The end of the line', body: intro + '<p>No children to carry on. Start a new life from Settings.</p>', buttons: [{ label: 'Okay', value: 'ok', kind: 'primary' }], dismissValue: 'ok' }); return; }
            const pick = await askChoice('🕊️ Who carries on the family?', '', heirs.map(c => [c.id, `${esc(c.name)}, ${c.age}`, `${c.age < 18 ? 'grow up from here, inheritance held in trust' : c.adult ? esc(c.adult.career) : 'adult'} · ${'★'.repeat(BG.kids.stars ? BG.kids.stars(s, c) : 3)}`]), 'Play as them', intro + '<p>Your heir gets the legacy perk: family name, connections, companies, a safety net.</p>');
            if (pick) BG.dynasty.continueAs(pick, true);
            BG.ui.render();
        },
        'pass-torch': async (kidId) => {
            const s = S(), c = s.children.find(k => k.id === kidId);
            if (!c) return;
            if (await ui.confirm(`Play as ${esc(c.name)}?`, `${esc(s.player.first)} stays alive in the background as ${esc(c.name)}'s parent, and this save stays in Characters. Because nobody died, ${esc(c.name)} gets <b>no</b> heir perk or inheritance.`, 'Pass the torch')) { BG.dynasty.continueAs(kidId, false); BG.ui.render(); }
        },
        'slot-switch': async (id) => { if (await ui.confirm('Switch character?', 'Your current life is saved first.', 'Switch')) { BG.state.save(); BG.state.loadSlot(id); BG.ui.render(); } },
        'slot-delete': async (id) => { if (await ui.confirm('Delete this character?', 'Their save is gone for good. This cannot be undone.', 'Delete', 'danger')) BG.state.deleteSlot(id); },
        'dev-cash': (dir) => { if (!BG.dynasty.isDev()) return; const v = Math.abs(num('dev-cash')); if (!isNaN(v) && v) { S().cash += dir === 'remove' ? -v : v; G.note(dir === 'remove' ? '🛠️ Cash removed' : '🛠️ Cash added', `${dir === 'remove' ? '-' : '+'}${U.money(v)} in your checking account (now ${U.money(S().cash)}).`, 'info'); clearInput('dev-cash'); } },
        'dev-nw': () => { if (!BG.dynasty.isDev()) return; const v = num('dev-nw'); if (!isNaN(v)) { BG.dynasty.devWealth(S(), v); clearInput('dev-nw'); } },
        'dev-prestige': () => { if (!BG.dynasty.isDev()) return; const v = num('dev-prestige'); if (!isNaN(v)) { S().prestige = U.clamp(v, 0, 100); clearInput('dev-prestige'); } },
        'dev-family': () => {
            const s = S(); if (!BG.dynasty.isDev() || !s.family) return;
            for (const g of Object.keys(D.GAUGES)) { const v = num('dev-g-' + g); if (!isNaN(v)) s.family[g] = U.clamp(v, g === 'reputation' ? -100 : 0, 100); }
            const b = (document.getElementById('dev-bracket') || {}).value;
            if (b && b !== s.family.bracket) BG.family.setBracket(s, b);
            G.note('🛠️ Family updated', 'Done.', 'info');
        },
        // ---- Persona, looks, grandkids ----
        'persona-unlearn': async (id) => { const t = D.DISCOVER[id]; if (await ui.confirm(`Change "${t.name}"?`, `Discovered traits are part of you. Rewiring one takes intensive therapy and coaching: ${U.money(BG.persona.UNLOCK_COST)}.`, 'Do it', 'danger')) BG.persona.unlearn(S(), id); },
        'persona-swap': async () => {
            const s = S(), P = BG.persona;
            const r = await ui.dialog({ title: 'Reinvent a trait', dismissValue: 'cancel', body: `<p>A year of therapy, a life coach and a retreat: ${U.money(P.CHANGE_COST)}.</p>
                <label class="field"><span>Let go of</span><select name="old">${s.persona.map(id => `<option value="${id}">${D.PERSONA[id].icon} ${D.PERSONA[id].name}</option>`).join('')}</select></label>
                <label class="field"><span>Become</span><select name="nu">${Object.entries(D.PERSONA).filter(([id]) => !s.persona.includes(id)).map(([id, t]) => `<option value="${id}">${t.icon} ${t.name}: ${esc(t.desc)}</option>`).join('')}</select></label>`,
                buttons: [{ label: 'Cancel', value: 'cancel' }, { label: 'Reinvent', value: 'ok', kind: 'primary' }] });
            if (r.value === 'ok') P.swapTrait(S(), r.form.old, r.form.nu);
        },
        'aspiration': async () => {
            const pick = await askChoice('A new dream', 'You did it. What do you want next?', Object.entries(D.ASPIRATIONS).filter(([id]) => id !== S().aspiration.id).map(([id, a]) => [id, `${a.icon} ${a.name}`, a.goal]), 'Chase it');
            if (pick) { BG.persona.setAspiration(S(), pick); G.note('🌠 A new dream', `${D.ASPIRATIONS[pick].goal}.`, 'info'); }
        },
        'prefs-save': () => { const ids = [...document.querySelectorAll('input[name="pref"]:checked')].map(x => x.value); if (ids.length !== 3) return G.note('Pick exactly 3', `You picked ${ids.length}.`, 'bad'); BG.persona.setPrefs(S(), ids); G.note('🌱 Noted', 'Those are what matter to you right now.', 'good'); },
        'prefs-random': () => { const s = S(); BG.persona.setPrefs(s, BG.persona.randomPrefs(BG.persona.bucket(s))); },
        // Re-roll everything you're allowed to choose. Genes (skin, eyes, natural hair, texture, freckles) never change,
        // except on the start screen where you're still choosing your genes.
        'look-random': (mode) => {
            const root = document.querySelector(`#dialog .look-editor[data-mode="${mode}"]`) || document.querySelector(`.look-editor[data-mode="${mode}"]`);
            if (!root) return;
            const s = S(), AV = BG.av, setup = mode === 'setup';
            const ctx = setup ? { age: 30, stage: 'adult', setup: true, masc: true } : AV.ctxFor(s);
            const look = AV.randomize(setup ? AV.read(root, AV.setupBase()) : AV.read(root, AV.ensure(s.avatar, ctx.age)), ctx, { genes: setup, locked: mode === 'restyle' && !['teen', 'adult', 'elder'].includes(ctx.stage) });
            root.outerHTML = AV.editor(look, ctx, mode);
        },
        'look-save': (mode) => { const root = document.querySelector(`.look-editor[data-mode="${mode}"]`); if (root) BG.av.save(S(), root, mode); },
        'look-eyes-off': () => BG.persona.removeContacts(S()),
        'look-eyes': () => BG.persona.contacts(S(), (document.getElementById('look-eyes') || {}).value),
        'look-face': async () => { if (await ui.confirm('Cosmetic facial surgery?', `${U.money(D.LOOKS.face.cost)}. Most people love the result. Some don't.`, 'Book it')) BG.persona.face(S()); },
        'identity': () => BG.persona.setIdentity(S(), (document.getElementById('id-gender') || {}).value, (document.getElementById('id-name') || {}).value),
        'hrt': () => BG.persona.hrt(S(), !S().hrt),
        'affirm-surgery': async () => { if (await ui.confirm('Gender-affirming surgery?', `${U.money(D.LOOKS.top.cost)}, and a few weeks of recovery.`, 'Schedule it')) BG.persona.surgery(S()); },
        'grand-visit': () => BG.heritage.visit(S()),
        'grand-spoil': () => BG.heritage.spoil(S()),
        // ---- Upbringing, health, security, careers, politics, luxury ----
        'skip-stage': async () => { if (await ui.confirm('Skip ahead?', 'Skipped years only bring ordinary growth: no clubs, awards, money moves or big moments.', 'Skip')) BG.upbringing.skip(S()); },
        'healthcare': (id) => BG.aging.setHealthcare(S(), id),
        'gene-buy': async () => { if (await ui.confirm('Buy a genetics company?', `${U.money(D.GENE_LAB.cost)} in cash, plus ${U.money(400000)}/mo to run it.`, 'Buy it')) BG.aging.buyLab(S()); },
        'gene-edit': (id) => BG.aging.editSelf(S(), id),
        'embryo': (id) => BG.aging.planEmbryo(S(), id),
        'surveil': (id) => BG.security.setSurveillance(S(), id),
        'protect': (id) => BG.security.setProtection(S(), id),
        'image': (id) => BG.security.image(S(), id),
        'trophy-buy': async (id) => { const T = D.TROPHIES[id]; if (await ui.confirm(`Buy: ${T.name}?`, `${U.money(T.cost)}. ${T.desc}`, 'Buy')) BG.luxury.buy(S(), id); },
        'art-lend': () => BG.luxury.lendArt(S()),
        'therapy-session': () => BG.prestigeLife.session(S()),
        'therapy-plan': () => BG.prestigeLife.togglePlan(S()),
        'trophy-sell': async (id) => { if (await ui.confirm('Sell it?', 'You get 90% of its current value.', 'Sell', 'danger')) BG.luxury.sell(S(), id); },
        'headline': (dir) => BG.luxury.headline(S(), `${dir}:${(document.getElementById('headline-sector') || {}).value}`),
        'program': async (id) => { const p = D.PROGRAMS[id]; if (await ui.confirm(`Enroll: ${p.name}?`, `${p.desc} ${p.months} months${p.cost ? `, ${U.money(p.cost)} (loans cover what your cash can't)` : ''}.${p.part ? ' You keep your job.' : ' You leave your current job while you train.'}`, 'Enroll')) BG.professions.enroll(S(), id); },
        'prof-enter': async (arg) => { const [t, b] = arg.split('|'); const T = D.PROFESSIONS[t]; if (await ui.confirm(`${T.icon} ${b === 'job' ? T.ladder[0][0] : T[b].title}?`, `${D.BRANCHES[b].desc}${b === 'own' ? ` Setup costs ${U.money(T.own.cost)}.` : ''} This replaces your current job.`, 'Go for it')) BG.professions.enter(S(), t, b); },
        'prof-side': (t) => BG.professions.enter(S(), t, 'freelance', true),
        'prof-leave': () => BG.professions.leave(S()),
        'side-leave': () => BG.professions.leave(S(), true),
        'run-office': async (id) => { const o = BG.politics.office(id); if (await ui.confirm(`Run for ${o.name.toLowerCase()}?`, `Filing fee ${U.money(BG.politics.fee(id))}. ${o.part ? 'Part-time: you keep your job if you win.' : 'Full-time: winning replaces your job.'}`, 'Announce')) BG.politics.run(S(), id); },
        'campaign': (m) => BG.politics.campaign(S(), m),
        'pol-ground': (id) => BG.politics2.ground(S(), id),
        'my-prenup': async () => { const p = S().partner; if (p && await ui.confirm(`Ask ${p.name} to sign a ${p.status === 'married' ? 'postnup' : 'prenup'}?`, 'It protects your money in a divorce. They might be hurt, or refuse.', 'Ask')) BG.legal.askPrenup(S()); },
        'legal-team': async () => { if (await ui.confirm('Put a legal team on retainer?', `${U.money(BG.legal.TEAM_COST)}/month. Full divorce protection, more lawsuits thrown out, smaller fines, rare convictions.`, 'Hire them')) BG.legal.hireTeam(S()); },
        'legal-team-drop': async () => { if (await ui.confirm('Release your legal team?', 'Your personal lawyer stays.', 'Release')) BG.legal.dropTeam(S()); },
        'pol-trade': async (dir) => { const sec = (document.getElementById('secret-sector') || {}).value, amt = Number((document.getElementById('secret-amt') || {}).value); if (!(amt > 0)) return G.note('Enter an amount', 'Type how much to bet first.', 'info'); if (await ui.confirm('Trade on inside knowledge?', `Bet ${U.money(amt)} that ${BG.data.SECTORS[sec].name.toLowerCase()} goes ${dir}. This is illegal and builds heat.`, 'Place it', 'danger')) BG.politics2.trade(S(), sec, dir, amt); },
        'pol-leak': async () => { if (await ui.confirm('Tip off your donors?', 'Illegal. Pays well, builds a lot of heat.', 'Do it', 'danger')) BG.politics2.leak(S()); },
        'pol-bury': async () => { if (await ui.confirm('Bury the report?', 'Markets rally, approval ticks up. Builds heat.', 'Bury it', 'danger')) BG.politics2.bury(S()); },
        'pol-shell': async () => { if (await ui.confirm('Set up a shell company?', `${U.money(BG.politics2.SHELL_COST)}. Future secret moves build 60% less heat, but getting caught is worse.`, 'Set it up')) BG.politics2.shell(S()); },
        'drop-campaign': () => BG.politics.drop(S()),
        'govern': (arg) => { const [m, x] = arg.split('|'); BG.politics.govern(S(), m, x); },
        'press': (dir) => BG.politics.govern(S(), 'press', `${dir}:${(document.getElementById('press-sector') || {}).value}`),
        'leave-office': async () => { if (await ui.confirm('Resign?', 'You give up your office.', 'Resign', 'danger')) BG.politics.leaveOffice(S()); },
        'slot-save-new': () => { const id = BG.state.saveCopy(); if (id) G.note('💾 Saved', 'A copy of this life is in a new slot.', 'good'); },
        'slot-open': async (id) => {
            const x = BG.state.slots().list.find(y => y.id === id);
            if (!x) return;
            const s = S(), cur = s.started && x.id === s.slotId;
            const r = await ui.dialog({ title: `${U.avatar(x.avatar || {}, { age: x.age })} ${esc(x.name)}${x.label ? ` <small>${esc(x.label)}</small>` : ''}`, dismissValue: 'cancel',
                body: `<div class="kv-grid">${[['Age', x.age], ['Stage', x.stage], ['Status', x.status], ['Job', esc(x.job || '-')], ['Net worth', U.money(x.nw)], ['Cash', U.money(x.cash || 0)], ['Happiness', `${x.happiness ?? '?'}%`], ['Prestige', `${x.prestige ?? 0}%`], ['Month', x.month ?? '?'], ['Goal', x.goal === 'none' ? 'None' : x.goal ? U.short(x.goal) : 'Age 99'], ['Age setting', x.endless ? 'Endless' : 'Normal'], ['Family', `${esc(x.family)} line, gen ${x.generation}`]].map(([k, v]) => `<div class="kv"><span>${k}</span><strong>${v}</strong></div>`).join('')}</div><p class="muted small">Last saved ${new Date(x.updated || Date.now()).toLocaleString()}.</p>${pointsBox(x, cur)}`,
                buttons: [{ label: 'Delete', value: 'delete', kind: 'danger' }, ...(s.started && !cur ? [{ label: 'Overwrite with current life', value: 'over' }] : []), { label: cur ? 'Playing now' : 'Load', value: cur ? 'cancel' : 'load', kind: 'primary' }] });
            if (r.value === 'p-auto') {
                const a = BG.state.autoInfo(id);
                if (a && await ui.confirm('Load the autosave?', `${esc(x.name)} goes to age ${a.age} (month ${a.month}). Your current save becomes the new autosave, so you can switch back.`, 'Load autosave')) { BG.state.loadAuto(id); BG.ui.setTab('home'); }
                return BG.ui.render();
            }
            const pm = /^p-(save|load|del)-(\d)$/.exec(r.value || '');
            if (pm) {
                const n = +pm[2], pt = BG.state.point(id, n);
                if (pm[1] === 'save') {
                    if (pt && !await ui.confirm(`Overwrite save point ${n}?`, `It holds ${esc(x.name)} at age ${pt.age}. This cannot be undone.`, 'Overwrite', 'danger')) return BG.actions.run('slot-open', id);
                    if (BG.state.savePoint(n)) G.note('📍 Save point ' + n, `Saved ${esc(x.name)} at age ${U.age(S().month, S())}. Come back to this moment any time.`, 'good');
                    else G.note('💾 Storage full', 'Not enough room. Delete an old life or save point first.', 'bad');
                    return BG.actions.run('slot-open', id);
                }
                if (pm[1] === 'load' && pt && await ui.confirm(`Load save point ${n}?`, `${esc(x.name)} goes back to age ${pt.age}${pt.label ? ` (${esc(pt.label)})` : ''}. Anything that happened since then in this life is lost (unless it's in another save point).`, 'Load it', 'danger')) { BG.state.loadPoint(id, n); BG.ui.setTab('home'); G.note('📍 Loaded save point ' + n, `Back to age ${pt.age}.`, 'info'); }
                else if (pm[1] === 'del' && pt && await ui.confirm(`Delete save point ${n}?`, 'It will be gone for good.', 'Delete', 'danger')) { BG.state.deletePoint(id, n); return BG.actions.run('slot-open', id); }
                return BG.ui.render();
            }
            if (r.value === 'load') { if (s.started) BG.state.save(); BG.state.loadSlot(id); BG.ui.setTab('home'); }
            else if (r.value === 'over' && await ui.confirm('Overwrite this slot?', `${esc(x.name)}'s save will be replaced with your current life. This cannot be undone.`, 'Overwrite', 'danger')) BG.state.overwriteSlot(id);
            else if (r.value === 'delete' && await ui.confirm('Delete this save?', `${esc(x.name)}${x.label ? ` (${esc(x.label)})` : ''} will be gone for good.${cur ? ' You\'ll go back to the start screen.' : ''}`, 'Delete', 'danger')) { BG.state.deleteSlot(id); if (cur) BG.state.resetLife(); }
            BG.ui.render();
        },
        'life-restart': async () => {
            const s = S(), id = s.slotId;
            if (!id || !BG.state.hasStart(id)) return ui.dialog({ title: 'Can\'t replay this one', body: '<p>This life began before replays existed, so its starting point wasn\'t saved. Lives you start from now on can be replayed.</p>', buttons: [{ label: 'Okay', value: 'ok', kind: 'primary' }], dismissValue: 'ok' });
            if (!await ui.confirm(`Replay ${esc(s.player.first)}'s life?`, 'Go back to the moment this life began: same family, same starting age, same money. Everything after that is replaced, so this ending is gone. Save points and achievements stay.', 'Replay from the start', 'danger')) return;
            if (BG.state.restartSlot(id)) { BG.ui.setTab('home'); G.note('↺ A second chance', `${S().player.first}'s life starts over from the beginning. What happens next is up to you (and luck).`, 'info'); BG.state.save(); BG.ui.render(); }
        },
        'reset-life': async () => {
            if (await ui.confirm('Start a new life?', 'This character is saved, and you can switch back from Settings → Characters. Achievements stay unlocked.', 'New life', 'danger')) {
                BG.state.resetLife();
                BG.ui.render();
            }
        },
        'factory-reset': async () => {
            if (await ui.confirm('Factory reset?', 'This wipes your life <strong>and every achievement</strong>. It cannot be undone.', 'Wipe everything', 'danger')) {
                BG.state.factoryReset();
                BG.ui.render();
            }
        }
    };

    // Actions that don't change the game (no save/redraw needed).
    const NO_COMMIT = new Set(['look-random', 'tab', 'life-log', 'theme', 'next-month', 'reset-life', 'life-restart', 'factory-reset', 'prompt', 'heir-choose', 'pass-torch', 'slot-switch', 'match-view', 'partner-view']);

    BG.actions = {
        startLife,
        add: (name, fn) => { A[name] = fn; },
        async run(name, arg) {
            const fn = A[name];
            if (!fn) { console.warn('Unknown action', name); return; }
            const s = S();
            if (!s.started && !['theme', 'factory-reset', 'slot-open', 'look-random', 'setup-cheat'].includes(name)) return;
            try {
                await fn(arg);
            } catch (err) {
                console.error(`Action "${name}" failed`, err);
                G.note('Something went wrong', `That action hit an error and was skipped. Your save is safe. (${err.message})`, 'bad');
            }
            if (!NO_COMMIT.has(name)) G.commit();
        }
    };
})(window.BG = window.BG || {});
