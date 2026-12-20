/* Security: the richer, more famous, more powerful you are, the more people want something from
   you. Surveillance stops burglars; bodyguards, security teams and private armies stop worse.
   Once you're prominent, your public image matters: a hated public figure is a target. */
(function (BG) {
    const D = BG.data, R = BG.rules, U = BG.util, G = BG.game;
    const SE = BG.security = {};
    const fail = (t, x) => { G.note(t, x, 'bad'); return false; };
    const OFFICE_THREAT = { council: 5, mayor: 18, state: 10, governor: 30, congress: 22, senator: 32, president: 65 };

    SE.threatParts = (s) => {
        const nw = R.netWorth(s), out = [];
        if (nw >= 5e6) out.push(['💰 Your wealth', Math.round((Math.log10(nw) - 6.7) * 12)]);
        if (s.prestige >= 40) out.push(['🎩 Prestige', Math.round((s.prestige - 40) / 3)]);
        if (s.fame >= 30) out.push(['🌟 Fame', Math.round((s.fame - 30) / 2.5)]);
        const off = s.politics && s.politics.office; if (off) out.push(['🏛️ Public office', OFFICE_THREAT[off] || 10]);
        if (s.profession && s.profession.track === 'police') out.push(['🚓 Police work', 6]);
        return out.filter(x => x[1] > 0);
    };
    SE.threat = (s) => Math.round(U.clamp(SE.threatParts(s).reduce((a, x) => a + x[1], 0), 0, 100));
    SE.prominent = (s) => s.prestige >= 60 || s.fame >= 50 || !!(s.politics && s.politics.office);
    SE.protection = (s) => D.PROTECTION[s.protection || 'none'];
    SE.label = (t) => t >= 70 ? 'Extreme' : t >= 45 ? 'High' : t >= 25 ? 'Elevated' : t >= 10 ? 'Some' : 'Low';

    SE.setSurveillance = (s, id) => { if (!D.SURVEILLANCE[id]) return false; s.surveillance = id; G.note(`${D.SURVEILLANCE[id].icon} ${D.SURVEILLANCE[id].name}`, id === 'none' ? 'Back to just a lock.' : `Installed. ${U.money(D.SURVEILLANCE[id].cost)}/mo.`, 'info'); return true; };
    SE.setProtection = (s, id) => {
        const p = D.PROTECTION[id];
        if (!p) return false;
        if (p.minNW && R.netWorth(s) < p.minNW) return fail('Out of reach', `${p.name} needs ${U.short(p.minNW)}+ net worth.`);
        s.protection = id;
        if (id === 'army') G.unlock(s, 'private-army');
        G.note(`${p.icon} ${p.name}`, id === 'none' ? 'You let your protection go.' : `${p.desc} ${U.money(p.cost)}/mo.`, 'info');
        return true;
    };
    // Public image actions: once each per month.
    SE.image = (s, id) => {
        const a = D.IMAGE_ACTIONS[id];
        if (!a) return false;
        s.monthly.image = s.monthly.image || [];
        if (s.monthly.image.includes(id)) return fail('Already this month', 'Twice in a month looks like a PR campaign. (It is, but still.)');
        if (s.cash < a.cost) return fail('Not enough cash', `${a.name} costs ${U.money(a.cost)}.`);
        s.cash -= a.cost; s.monthly.image.push(id);
        if (a.risk && U.chance(a.risk - (s.wisdom || 0) / 500)) { s.publicImage = U.clamp((s.publicImage ?? 60) - 6, 0, 100); G.note(`${a.icon} That went badly`, 'You said something that sounded fine in your head. The clip is everywhere. (-6 image)', 'bad'); return true; }
        const gain = a.image + (BG.upbringing.has(s, 'charmer') ? 2 : 0);
        s.publicImage = U.clamp((s.publicImage ?? 60) + gain, 0, 100);
        G.note(`${a.icon} ${a.name}`, `${a.desc} (+${gain} public image)`, 'good');
        return true;
    };

    // ---- Monthly --------------------------------------------------------------------------------
    SE.tick = (s) => {
        const threat = SE.threat(s), prom = SE.prominent(s);
        if (prom) {
            s.publicImage = U.clamp((s.publicImage ?? 60) - 0.6 + (s.pledge ? 0.4 : 0) + (s.publicist ? 0.5 : 0) + ((s.namedThings || []).length ? 0.3 : 0), 0, 100);
            if (!s.imageIntro) { s.imageIntro = true; G.note('📸 You\'re a public figure now', 'People know your name. Keep your public image up (Society tab): a disliked public figure attracts trouble. Security helps too.', 'info'); }
        }
        // Burglary: surveillance is the difference.
        const nw = R.netWorth(s);
        let rob = (0.006 + (nw > 1e6 ? 0.008 : 0) + (nw > 20e6 ? 0.008 : 0)) * D.SURVEILLANCE[s.surveillance || 'none'].rob * (BG.upbringing.has(s, 'streetwise') ? 0.5 : 1) * (BG.background ? BG.background.robMult(s) : 1);
        if (U.chance(rob)) {
            const loss = Math.round(Math.min(Math.max(0, s.cash) * 0.25, 800 + nw * 0.0006));
            if (s.surveillance && s.surveillance !== 'none' && U.chance(0.5)) G.note('📷 Burglars caught on camera', 'Someone tried to break in. Your system recorded everything and police recovered what they took.', 'good');
            else { s.cash -= loss; G.adjust(s, 'happiness', -10); G.note('🥷 Robbed', `Someone broke in while you were out and took ${U.money(loss)} in cash and valuables. (-10 happiness)${s.surveillance === 'none' || !s.surveillance ? ' Cameras would have helped.' : ''}`, 'bad'); }
        }
        // Threats against prominent people. A good public image keeps most of them away.
        if (threat >= 20) {
            const image = prom ? s.publicImage ?? 60 : 70;
            const p = Math.pow(threat / 100, 2) * 0.05 * (1.3 - image / 100);
            if (U.chance(p)) {
                const prot = SE.protection(s);
                if (!U.chance(prot.protect) && BG.defense && BG.defense.level(s) >= 0.3 && U.chance(BG.defense.odds(s, 0) * 0.8)) { G.adjust(s, 'stress', 6); G.note('🥋 You fought them off', `${U.pick(['Someone rushed you at an event.', 'A man lunged at you outside your building.', 'A stranger grabbed you in a parking lot.'])} Years of training kicked in: you broke free, put them on the ground and held them until police arrived. The video went everywhere. (+6 stress)`, 'good'); if (s.publicImage !== undefined) G.adjust(s, 'publicImage', 3); }
                else if (U.chance(prot.protect)) { G.adjust(s, 'stress', 8); G.note(`${prot.icon} Threat stopped`, `${U.pick(['Someone rushed you at an event.', 'A man was found waiting outside your home with a weapon.', 'Your car was being followed for days.'])} Your ${prot.name.toLowerCase()} handled it before you even knew. (+8 stress)`, 'info'); }
                else if (!s.endless && threat >= 55 && U.chance(0.12)) { s.dead = true; s.deathMonth = s.month; s.deathCause = 'attack'; G.note('🕯️ An attack', `${s.player.first} was attacked in public and did not survive. With ${prot.protect ? 'too little' : 'no'} protection, there was nobody to step in.`, 'bad'); }
                else { s.health = 'Sick'; s.cash -= 25000; G.adjust(s, 'happiness', -25); G.adjust(s, 'stress', 15); G.note('🚑 Attacked', `${U.pick(['Someone who hated what you stand for', 'An obsessed stranger', 'A man who blamed you for losing his job'])} attacked you. You'll recover, but you're shaken. ($25,000 in hospital bills, -25 happiness, +15 stress)${prot.protect ? '' : ' A bodyguard would have stopped it.'}`, 'bad'); }
            }
        }
        if (prom && s.fame >= 40 && U.chance(0.03)) G.note('📷 Paparazzi', U.pick(['A photo of you squinting at a parking meter made the gossip sites.', 'Photographers camped outside your gym.', 'A tabloid "revealed" your coffee order. It was wrong.']), 'info');
    };
    const budget = R.budget;
    R.budget = (s) => {
        const b = budget(s);
        if (s.stage && s.stage !== 'adult') return b;
        const add = (key, label, amount) => { if (!amount) return; b.lines.push({ key, label, amount }); b.toCash += amount; b.net += amount; };
        const sv = D.SURVEILLANCE[s.surveillance || 'none'], pr = D.PROTECTION[s.protection || 'none'];
        add('surveillance', `${sv.icon} ${sv.name}`, -sv.cost);
        add('protection', `${pr.icon} ${pr.name}`, -pr.cost);
        return b;
    };
    const stress = BG.legacy.stressSources;
    BG.legacy.stressSources = (s) => {
        const out = stress(s), t = SE.threat(s), p = SE.protection(s).protect;
        const n = Math.round(t / 8 * (1 - p));
        if (n >= 2) out.push(['🛡️ Feeling unsafe', n]);
        return out;
    };
    BG.state.fixups.push((s) => { if (!s.surveillance) s.surveillance = 'none'; if (!s.protection) s.protection = 'none'; if (s.publicImage === undefined) s.publicImage = 60; });
})(window.BG = window.BG || {});
