/* Politics, part 2.
   EARN YOUR SPOT: parties don't put just anyone on the ballot. You build STANDING (0-100) by doing the work:
   volunteering on other campaigns, organizing your neighborhood, speaking at party meetings, showing up at
   party dinners. Each office needs a certain standing; fame and prestige help a little but can't replace it.
   Open seats start with a PRIMARY against a rival from your own party halfway through the campaign.
   Ads hit diminishing returns: money alone can't buy a seat.
   OFF THE RECORD: once in office, you can quietly cash in. Trade on what you're about to say or pass, tip off
   donors, or bury a bad economic report. Every move builds HEAT. Heat brings investigations; your lawyer
   decides how they end. A shell company hides your trail (but makes it worse if you're caught). */
(function (BG) {
    const D = BG.data, U = BG.util, G = BG.game, R = BG.rules, PO = BG.politics, UB = BG.upbringing;
    const P2 = BG.politics2 = {};
    const $ = U.money, esc = U.esc;
    const fail = (t, x) => { G.note(t, x, 'bad'); return false; };
    const st = (s) => PO.state(s);
    const SCALE = { council: 1, mayor: 5, state: 2, governor: 25, congress: 8, senator: 35, president: 250 };
    const POWER = { council: 0.5, mayor: 0.7, state: 0.35, governor: 0.7, congress: 0.3, senator: 0.4, president: 0.75 };

    // ---- Standing -------------------------------------------------------------------------------------
    P2.NEED = { council: 10, state: 25, mayor: 30, congress: 45, governor: 60, senator: 70, president: 85 };
    P2.standing = (s) => Math.round(st(s).standing || 0);
    P2.effective = (s) => Math.round(P2.standing(s) + (s.fame || 0) / 5 + (s.prestige || 0) / 10);
    P2.addStanding = (s, n) => { const p = st(s); p.standing = U.clamp((p.standing || 0) + n, 0, 100); };
    P2.GROUND = {
        volunteer: { icon: '🙋', name: 'Volunteer on a campaign', cost: 0, desc: 'Phone banks and yard signs for someone else. The party notices who shows up.' },
        organize: { icon: '🏘️', name: 'Organize your neighborhood', cost: 0, desc: 'Run the block association, fight for a crosswalk, become the person people call.' },
        speak: { icon: '📣', name: 'Speak at a party meeting', cost: 0, desc: 'A few minutes at the mic. Your politics experience and charm decide how it lands.' },
        dinner: { icon: '🍝', name: 'Party fundraiser dinner', cost: 1000, desc: 'Buy a seat, shake hands, write a check. Prestige helps.' }
    };
    P2.ground = (s, id) => {
        const M = P2.GROUND[id];
        if (!M) return false;
        if (s.stage && s.stage !== 'adult') return fail('Adults only', 'Party politics starts at 18.');
        if ((s.monthly.campaign || 0) >= PO.MOVES) return fail('Busy month', `You've used your ${PO.MOVES} political moves this month.`);
        const cost = id === 'dinner' ? Math.max(1000, Math.round(R.netWorth(s) * 0.0005 / 100) * 100) : M.cost;
        if (cost && s.cash < cost) return fail('Not enough cash', `${M.name}: ${$(cost)}.`);
        s.cash -= cost; s.monthly.campaign = (s.monthly.campaign || 0) + 1;
        let g = 0, text = '';
        if (id === 'volunteer') { g = U.rand(2.5, 4.5); UB.addApt(s, 'politics', 1); text = U.pick(['You knocked on 300 doors for a candidate who lost by 40 votes. The party chair remembered your name.', 'You ran the phone bank on a Tuesday night. Nobody else showed up. That got noticed.']); }
        if (id === 'organize') { g = U.rand(2, 4); G.adjust(s, 'socialLife', 3); text = U.pick(['You got the city to fix the playground. Twenty families now know who you are.', 'Your petition got a stop sign installed. Small, but people talk.']); }
        if (id === 'speak') { const sk = UB.apt(s, 'politics') + (UB.has(s, 'charmer') ? 15 : 0) + (s.wisdom || 0) / 2 + U.gauss() * 20; g = U.clamp(sk / 10, -2, 7); text = g >= 4 ? 'You brought the room to its feet. People asked who you were.' : g > 0 ? 'A decent speech. A few nods.' : 'You rambled. Someone checked their phone. Twice.'; UB.addApt(s, 'politics', 0.5); }
        if (id === 'dinner') { g = U.rand(1, 2.5) + (s.prestige || 0) / 30; text = `You wrote a ${$(cost)} check and worked the room.`; }
        P2.addStanding(s, g);
        G.note(`${M.icon} ${M.name}`, `${text} (${g >= 0 ? '+' : ''}${g.toFixed(1)} party standing → ${P2.standing(s)})`, g >= 0 ? 'good' : 'bad');
        return true;
    };
    const canRun = PO.canRun;
    PO.canRun = (s, id) => {
        const b = canRun(s, id);
        if (b) return b;
        const p = st(s), need = P2.NEED[id] || 0;
        if (p.banned) return 'Banned from office after your conviction';
        if (p.office !== id && P2.effective(s) < need) return `The party won't back you yet: standing ${P2.effective(s)}/${need}. Volunteer, organize and speak at meetings.`;
        return '';
    };
    // A primary halfway through any race for a seat you don't hold.
    const run = PO.run;
    PO.run = (s, id) => {
        const ok = run(s, id), c = st(s).campaign;
        if (ok && c && !c.reelect) { c.poll = Math.round(Math.min(60, c.poll + Math.min(8, P2.standing(s) / 6)) * 10) / 10; c.primaryAt = Math.floor(c.months / 2); c.rival = U.pick(D.NAMES.last); c.ads = 0; G.note('🗳️ Primary first', `Before the general election, you face ${c.rival} in your party's primary in ${c.months - c.primaryAt} months. Party standing matters most there.`, 'info'); }
        return ok;
    };
    // Ads: diminishing returns.
    const campaign = PO.campaign;
    PO.campaign = (s, move) => {
        const c = st(s).campaign, before = c ? c.poll : 0;
        const ok = campaign(s, move);
        if (ok && c && move === 'ads') {
            const gain = c.poll - before, mult = 1 / (1 + (c.ads || 0) * 0.6);
            c.ads = (c.ads || 0) + 1;
            c.poll = Math.round((before + gain * mult) * 10) / 10;
            if (c.ads >= 3) G.note('📺 Ad fatigue', 'Voters are tuning out your ads. Each one moves the needle less: get out and meet people.', 'info');
        }
        if (ok && c && ['doors', 'townhall', 'endorse'].includes(move)) P2.addStanding(s, 0.5);
        return ok;
    };

    // ---- Off the record ---------------------------------------------------------------------------------
    P2.heat = (s) => Math.round(st(s).heat || 0);
    const addHeat = (s, n) => { const p = st(s); p.heat = U.clamp((p.heat || 0) + n * (p.shell ? 0.4 : 1), 0, 100); };
    const useMove = (s) => { if ((s.monthly.campaign || 0) >= PO.MOVES) { fail('Busy month', `You've used your ${PO.MOVES} moves this month.`); return false; } s.monthly.campaign = (s.monthly.campaign || 0) + 1; return true; };
    P2.secretBlock = (s) => { const p = st(s); return !p.office ? 'Only while you hold office.' : ''; };
    // 1) Trade on what you know: bet on a sector, then move it yourself (press conference or a law).
    P2.trade = (s, sector, dir, amount) => {
        const p = st(s), b = P2.secretBlock(s);
        amount = Math.round(amount);
        if (b) return fail('Not now', b);
        if (!D.SECTORS[sector] || !['up', 'down'].includes(dir)) return false;
        if (!(amount > 0) || s.cash < amount) return fail('Not enough cash', `You have ${$(s.cash)}.`);
        if (!useMove(s)) return false;
        s.cash -= amount;
        p.positions = [...(p.positions || []), { sector, dir, amount, month: s.month, hit: false }];
        addHeat(s, 6 + Math.log10(Math.max(10, amount)) * 2);
        G.note('🕶️ Position placed', `Through a friend's brokerage account, you quietly bet ${$(amount)} that ${D.SECTORS[sector].name.toLowerCase()} goes ${dir}. Now make it happen: a press conference or a law that moves it, within 3 months.`, 'info');
        return true;
    };
    // Your official acts settle matching bets.
    P2.settle = (s, sector, dir, why) => {
        const p = st(s), w = POWER[p.office] || 0.4;
        for (const x of (p.positions || []).filter(y => !y.hit && y.sector === sector && y.dir === dir)) {
            x.hit = true;
            const profit = Math.round(x.amount * (0.15 + 0.5 * w) * U.rand(0.7, 1.3));
            s.cash += x.amount + profit; p.dirty = (p.dirty || 0) + profit; s.taxYear.gains = (s.taxYear.gains || 0) + profit;
            addHeat(s, 4);
            G.note('💸 The trade paid off', `${why} and ${D.SECTORS[sector].name.toLowerCase()} moved right on cue. Your ${$(x.amount)} position came back with ${$(profit)} profit. Nobody connected the dots. Yet.`, 'good');
        }
        p.positions = (p.positions || []).filter(y => !y.hit);
    };
    // 2) Tip off donors before you announce something.
    P2.leak = (s) => {
        const p = st(s), b = P2.secretBlock(s);
        if (b) return fail('Not now', b);
        if (!useMove(s)) return false;
        const cash = Math.round(3000 * SCALE[p.office] * U.rand(0.6, 1.6) / 100) * 100;
        s.cash += cash; p.dirty = (p.dirty || 0) + cash; addHeat(s, 12);
        G.note('🤫 A word to your donors', `You gave a few big donors an early look at next month's agenda. A "consulting fee" of ${$(cash)} landed in your account.`, 'info');
        return true;
    };
    // 3) Bury a bad report.
    P2.bury = (s) => {
        const p = st(s), b = P2.secretBlock(s);
        if (b) return fail('Not now', b);
        if (s.economy >= 55) return fail('Nothing to bury', 'The numbers are fine right now.');
        if (!useMove(s)) return false;
        s.economy = Math.min(100, s.economy + 4 * (POWER[p.office] || 0.4) * 2);
        for (const k of Object.keys(D.SECTORS)) s.sectorMomentum[k] = (s.sectorMomentum[k] || 0) + 0.015;
        p.approval = U.clamp(p.approval + 2, 0, 100); addHeat(s, 9);
        G.note('🗂️ Report delayed', 'A bad economic report got "delayed for review." Markets rallied on the silence. (+2 approval)', 'info');
        return true;
    };
    // 4) A shell company hides your trail.
    P2.SHELL_COST = 50000;
    P2.shell = (s) => {
        const p = st(s);
        if (p.shell) return fail('Already set up', 'Your Delaware LLC is already doing its job.');
        if (s.cash < P2.SHELL_COST) return fail('Not enough cash', `Setting up the shell costs ${$(P2.SHELL_COST)}.`);
        s.cash -= P2.SHELL_COST; p.shell = true;
        G.note('🏢 Shell company', 'A Delaware LLC owned by a Wyoming LLC owned by a trust. Future moves build 60% less heat. (If you\'re ever caught, it counts as hiding evidence.)', 'info');
        return true;
    };
    // Investigations.
    P2.investigate = (s) => {
        const p = st(s), AD = BG.advisors, l = BG.legal ? BG.legal.power(s) : AD ? AD.level(s, 'lawyer') : -1;
        const convict = U.clamp(0.75 - 0.12 * (l + 1) + (p.shell ? 0.1 : 0), 0.04, 0.85);
        if (!U.chance(convict)) {
            p.heat = Math.round((p.heat || 0) * 0.4); p.approval = U.clamp(p.approval - 6, 0, 100);
            G.note('⚖️ Investigation closed', `Federal investigators looked into your trading and came up short.${l >= 5 ? ' Your legal team made sure of it.' : l >= 0 ? ' Your lawyer earned every penny.' : ''} The headlines still hurt. (-6 approval)`, 'info');
            return false;
        }
        const back = Math.round((p.dirty || 0) * (p.shell ? 2 : 1.5));
        s.cash -= back; p.dirty = 0; p.heat = 0; p.positions = []; p.banned = true;
        G.adjust(s, 'happiness', -30); G.adjust(s, 'prestige', -10); s.publicImage = U.clamp((s.publicImage ?? 60) - 25, 0, 100);
        G.note('🚨 Convicted', `Investigators traced the trades${p.shell ? ' through the shell company' : ''}. You paid back ${$(back)} in profits and fines, resigned, and are banned from holding office again. (-30 happiness, -10 prestige)`, 'bad');
        G.unlock(s, 'indicted');
        PO.leaveOffice(s);
        return true;
    };

    // ---- Monthly ----------------------------------------------------------------------------------------
    const tick = PO.tick;
    PO.tick = (s) => {
        const p = s.politics;
        const c = p && p.campaign;
        // The primary.
        if (c && c.primaryAt !== undefined && c.months - 1 === c.primaryAt) {
            const need = P2.NEED[c.office] || 10, me = P2.effective(s) * 0.7 + c.poll * 0.5 + U.gauss() * 8, them = need * 0.7 + 14 + U.rand(0, 16);
            delete c.primaryAt;
            if (me < them) {
                p.campaign = null; P2.addStanding(s, -5); G.adjust(s, 'happiness', -8);
                G.note('🗳️ Lost the primary', `${c.rival} won your party's nomination. Build more standing and try again. (-8 happiness)`, 'bad');
                return tick(s);
            }
            c.poll = Math.min(90, c.poll + 3);
            G.note('🗳️ You won the primary!', `You beat ${c.rival} for the nomination. Your party is behind you now. (+3 in the polls)`, 'good');
        }
        const hadOffice = p && p.office, lost = p && p.campaign && p.campaign.months === 1;
        const r = tick(s);
        if (!p) return r;
        if (lost && !p.campaign && !(p.office && p.office === hadOffice)) P2.addStanding(s, -4);
        if (p.office) P2.addStanding(s, p.approval > 50 ? 0.6 : -0.3);
        // Unsettled bets expire.
        for (const x of (p.positions || []).filter(y => s.month - y.month >= 3)) {
            const back = Math.round(x.amount * (1 + U.rand(-0.1, 0.08))); s.cash += back;
            G.note('🕶️ Position closed', `Your bet on ${D.SECTORS[x.sector].name.toLowerCase()} expired without you moving it. You got back ${$(back)}.`, 'info');
        }
        p.positions = (p.positions || []).filter(y => s.month - y.month < 3);
        // Heat.
        if (p.heat) {
            if (p.heat >= 50 && p.office && U.chance(0.3)) { p.approval = U.clamp(p.approval - 1, 0, 100); if (U.chance(0.3)) G.note('📰 Reporters are digging', 'A journalist asked your office about some well-timed trades. (-1 approval)', 'bad'); }
            if (U.chance(Math.min(0.25, Math.pow(p.heat, 1.3) / 2500))) P2.investigate(s);
            else p.heat = Math.max(0, p.heat * 0.97 - 0.3);
        }
        return r;
    };
    // Official acts settle bets.
    const govern = PO.govern;
    PO.govern = (s, move, arg) => {
        const lawsBefore = (s.laws || []).length, used = s.monthly.campaign || 0;
        const r = govern(s, move, arg);
        if (move === 'press' && (s.monthly.campaign || 0) > used) { const [dir, sector] = (arg || '').split(':'); if (D.SECTORS[sector]) P2.settle(s, sector, dir, 'You held a press conference'); }
        if (move === 'law' && (s.laws || []).length > lawsBefore) { const L = D.POLICIES[arg]; for (const [sec, v] of Object.entries(L.market || {})) if (D.SECTORS[sec]) P2.settle(s, sec, v > 0 ? 'up' : 'down', `${L.name} became law`); }
        return r;
    };
    D.ACHIEVEMENTS.push({ id: 'indicted', icon: '🚨', title: 'Lock Them Up', desc: 'Get convicted for trading on what you knew in office.' });

    // ---- UI ---------------------------------------------------------------------------------------------
    const card = BG.views.politicsCard;
    BG.views.politicsCard = (s) => {
        const base = card(s);
        if (s.stage && s.stage !== 'adult') return base;
        const H = BG.views.helpers, p = st(s), left = PO.MOVES - (s.monthly.campaign || 0);
        const next = Object.entries(P2.NEED).find(([id, n]) => P2.effective(s) < n && !p.history.includes(id) && p.office !== id);
        const ground = `<h4 class="sub">🙋 Earn your spot <small>(party standing ${P2.standing(s)}${P2.effective(s) > P2.standing(s) ? `, ${P2.effective(s)} with your fame & prestige` : ''})</small></h4>
            ${H.meter(P2.standing(s), { tone: 'accent' })}
            <small class="muted">${next ? `${PO.office(next[0]).icon} ${PO.office(next[0]).name} needs ${next[1]}.` : 'The party would back you for anything.'} Standing grows with grassroots work and good approval in office; losing races costs some.</small>
            <div class="row wrap">${Object.entries(P2.GROUND).map(([id, M]) => H.btn('pol-ground', `${M.icon} ${M.name}${id === 'dinner' ? ` (${U.short(Math.max(1000, Math.round(R.netWorth(s) * 0.0005 / 100) * 100))})` : ''}`, { arg: id, small: true, disabled: left <= 0, title: M.desc })).join('')}</div>`;
        let secret = '';
        if (p.office) {
            const opts = Object.entries(D.SECTORS).map(([k, x]) => `<option value="${k}">${x.icon} ${x.name}</option>`).join('');
            const pos = (p.positions || []).map(x => `<li>${D.SECTORS[x.sector].icon} ${$(x.amount)} on ${D.SECTORS[x.sector].name.toLowerCase()} going <b>${x.dir}</b> · ${3 - (s.month - x.month)} mo left</li>`).join('');
            secret = `<details class="club-details secret-box"><summary>🕶️ Off the record <small>(heat ${P2.heat(s)}${p.shell ? ' · 🏢 shell company' : ''})</small></summary>
                <p class="muted small">Illegal, and it works. Every move builds heat; heat brings investigations. Your lawyer decides how they end: conviction means paying it all back with fines, resigning, and a lifetime ban.</p>
                ${H.meter(P2.heat(s), { tone: P2.heat(s) >= 50 ? 'bad' : 'warm' })}
                <div class="row wrap"><select id="secret-sector" aria-label="Sector">${opts}</select><input type="number" id="secret-amt" placeholder="Amount" step="any" min="1" aria-label="Amount">${H.btn('pol-trade', '📈 Bet it goes up', { arg: 'up', small: true, disabled: left <= 0 })}${H.btn('pol-trade', '📉 Bet it goes down', { arg: 'down', small: true, disabled: left <= 0 })}</div>
                <small class="muted">Then move that sector yourself with a press conference or a law within 3 months.</small>${pos ? `<ul>${pos}</ul>` : ''}
                <div class="row wrap">${H.btn('pol-leak', '🤫 Tip off donors', { small: true, kind: 'ghost', disabled: left <= 0 })}${H.btn('pol-bury', '🗂️ Bury a bad report', { small: true, kind: 'ghost', disabled: left <= 0 || s.economy >= 55, title: s.economy >= 55 ? 'Only when the economy is weak' : '' })}${p.shell ? '' : H.btn('pol-shell', `🏢 Set up a shell company (${U.short(P2.SHELL_COST)})`, { small: true, kind: 'ghost' })}</div></details>`;
        }
        return base.replace(/<\/div><\/section>\s*$/, '') + `<div class="pol-extra">${ground}${secret}</div></div></section>`;
    };
})(window.BG = window.BG || {});
