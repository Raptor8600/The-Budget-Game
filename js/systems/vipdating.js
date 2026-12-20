/* Dating up. Three tiers of dating apps:
   1. The normal app: an extremely rare (0.001% per profile, for each kind) chance that a royal, a celebrity
      or someone very rich turns up.
   2. Aspire ($150 a session, anyone can join): the try-hard app. Status-chasers, high earners, a few rich
      people, and the rare celebrity. They care what you have: your income, prestige and fame move the odds.
   3. Velvet (invite only, $500 a session): celebrities, royals and the ultra-wealthy. You're in by default if
      you're the child of a celebrity or of royalty, royal yourself, worth $50M+, from a billionaire family, or
      famous (60+ fame). Otherwise, ask a friend who's rich, royal or a celebrity's kid for an invite.
   (The Gilded List, for $1M+ net worth, is still there.) Dating someone famous makes you a bit famous; dating
   royalty brings prestige and cameras. Friends now sometimes come from rich, famous or royal families. */
(function (BG) {
    const D = BG.data, U = BG.util, G = BG.game, R = BG.rules, DT = BG.dating, DP = BG.datingPlus, V = BG.views;
    const VD = BG.vipdating = {};
    const $ = U.money, esc = U.esc;
    const age = (s) => U.age(s.month, s);
    const fail = (t, x) => { G.note(t, x, 'bad'); return false; };

    VD.ASPIRE_COST = 150; VD.VELVET_COST = 500;
    const REALMS = ['Valdoria', 'Ostrevia', 'Kelmark', 'San Aurelio', 'Brenhaven', 'Lusia', 'Thornvale', 'Eldmere'];
    const CELEB = [['actor', 'Movie star', '🎬'], ['musician', 'Pop star', '🎤'], ['athlete', 'Pro athlete', '🏆'], ['influencer', 'Influencer (40M followers)', '📱'], ['tv', 'TV host', '📺'], ['model', 'Supermodel', '📸']];
    const RICH = ['Heir to a shipping fortune', 'Tech founder (exited)', 'Hedge fund partner', 'Real estate heir', 'Venture capitalist', 'Hotel dynasty heir', 'Private equity founder'];
    const logW = (lo, hi) => Math.round(Math.exp(U.rand(Math.log(lo), Math.log(hi))) / 1000) * 1000;

    VD.make = (s, p, kind) => {
        if (!p || p.vip) return p;
        const fem = p.pronouns === 'she/her', masc = p.pronouns === 'he/him';
        if (kind === 'royal') {
            const realm = U.pick(REALMS), rank = U.weighted([['heir', 8], ['royal', 62], ['noble', 30]]);
            const title = rank === 'noble' ? `${fem ? 'Countess' : masc ? 'Count' : 'Noble'} of ${realm}` : `${fem ? 'Princess' : masc ? 'Prince' : 'Royal Highness'} of ${realm}${rank === 'heir' ? ' (heir to the throne)' : ''}`;
            p.vip = { kind, icon: '👑', label: title, realm, rank };
            p.job = { field: p.job.field, level: 2, title: rank === 'noble' ? 'Landed noble' : 'Working royal', salary: rank === 'noble' ? 15000 : 40000 };
            p.wealth = logW(rank === 'noble' ? 5e6 : 30e6, rank === 'noble' ? 60e6 : 400e6);
        } else if (kind === 'celeb') {
            const [field, title, icon] = U.pick(CELEB);
            p.vip = { kind, icon: '🌟', label: `${icon} ${title}`, field, fame: U.randInt(55, 95) };
            p.job = { field: p.job.field, level: 2, title, salary: Math.round(U.rand(60000, 400000) / 1000) * 1000 };
            p.wealth = logW(3e6, 120e6);
        } else {
            p.vip = { kind: 'rich', icon: '💎', label: U.pick(RICH) };
            p.job = { field: p.job.field, level: 2, title: p.vip.label, salary: Math.round(U.rand(40000, 250000) / 1000) * 1000 };
            p.wealth = logW(10e6, 800e6);
        }
        p.wealthSet = true;
        p.lifestyle = U.weighted([['lavish', 70], ['balanced', 28], ['budget', 2]]);
        return p;
    };
    // How hard VIPs are to win over (added to the match odds).
    VD.pull = (s) => (BG.romance && BG.romance.attract ? (BG.romance.attract(s) - 50) / 180 : 0) + (s.fame || 0) / 260 + (s.prestige || 0) / 320 + (s.family && (s.family.royal || s.family.celeb) ? 0.08 : 0) + U.clamp(Math.log10(Math.max(1, R.netWorth(s)) / 1e6) * 0.05, -0.12, 0.12);
    VD.boost = (s, p) => {
        if (p.vip) return -0.5 + VD.pull(s) * 1.3;
        if (p.aspire) return -0.12 + (s.income || 0) / 60000 + (s.prestige || 0) / 400 + (s.fame || 0) / 400;
        return 0;
    };
    const mc = DT.matchChance;
    DT.matchChance = (s, p, sup) => U.clamp(mc(s, p, sup) + VD.boost(s, p), 0.02, p.vip ? 0.7 : 0.95);

    // ---- Who shows up on which app ----
    let mode = null;
    const gen = DP.generate;
    DP.generate = (s, n) => {
        const out = gen(s, n), m = mode;
        for (const p of out) {
            if (m === 'velvet') { VD.make(s, p, U.weighted([['celeb', 45], ['royal', 15], ['rich', 40]])); p.velvet = true; continue; }
            if (m === 'aspire') {
                p.aspire = true;
                const r = Math.random();
                if (r < 0.0002) VD.make(s, p, 'royal'); else if (r < 0.0012) VD.make(s, p, 'celeb'); else if (r < 0.05) VD.make(s, p, 'rich');
                else { p.job = DT.makeJob(p.job.field, 2); p.job.salary = Math.round(p.job.salary * U.rand(1.2, 2) / 50) * 50; p.trait = U.chance(0.5) ? 'Ambitious' : p.trait; if (!p.traits.includes(p.trait)) p.traits = [p.trait, p.traits[0]]; }
                continue;
            }
            // The normal app: 0.001% each.
            if (!p.gilded) { if (U.chance(0.00001)) VD.make(s, p, 'royal'); else if (U.chance(0.00001)) VD.make(s, p, 'celeb'); else if (U.chance(0.00001)) VD.make(s, p, 'rich'); }
        }
        return out;
    };
    const start = DT.startSwipe;
    DT.startSwipe = (s) => {
        const m = mode;
        if (!m) return start(s);
        const cost = m === 'velvet' ? VD.VELVET_COST : VD.ASPIRE_COST;
        if (s.cash < cost) { mode = null; return fail('Not enough cash', `A session costs ${$(cost)}.`), null; }
        let out;
        try { out = start(s); } finally { mode = null; }
        if (out) s.cash -= cost - DT.SWIPE_COST;
        return out;
    };
    // The mode must be set while profiles are generated, so it's cleared in startSwipe (above).
    VD.open = (s, m) => {
        if (s.partner) return fail('Already taken', 'End things first if you want to look elsewhere.');
        if (m === 'velvet' && !VD.member(s)) return fail('Invite only', VD.inviteHint(s));
        const cost = m === 'velvet' ? VD.VELVET_COST : VD.ASPIRE_COST;
        if (s.cash < cost) return fail('Not enough cash', `A session costs ${$(cost)}.`);
        mode = m; return true;
    };

    // ---- Velvet membership ----
    VD.autoIn = (s) => {
        const f = s.family;
        if (f && f.celeb) return 'child of a celebrity';
        if ((f && f.royal) || s.royalty) return 'royal';
        if (f && f.billionaire) return 'billionaire family';
        if (R.netWorth(s) >= 50e6) return 'worth $50M+';
        if ((s.fame || 0) >= 60) return 'famous';
        if (s.sport && s.sport.tier >= 3 && s.sport.stage === 'pro') return 'star athlete';
        return '';
    };
    VD.member = (s) => !!(VD.autoIn(s) || s.velvetInvite);
    VD.statusFriends = (s) => [...((s.kid && s.kid.friends) || []), ...(s.oldFriends || [])].filter(f => f.status && f.alive !== false);
    VD.inviteHint = (s) => VD.statusFriends(s).length ? 'Ask a friend with connections for an invite.' : 'Members get in by being famous, royal, worth $50M+ or from a celebrity or billionaire family, or with an invite from a friend who is.';
    VD.askInvite = (s) => {
        if (VD.member(s)) return fail('Already in', 'You already have Velvet.');
        if (s.monthly.velvetAsk) return fail('Already asked', 'Don\'t be pushy. Try again next month.');
        const fr = VD.statusFriends(s).sort((a, b) => (b.close || 0) - (a.close || 0))[0];
        if (!fr) return fail('No connections', 'None of your friends are rich, royal or a celebrity\'s kid.');
        s.monthly.velvetAsk = true;
        const odds = U.clamp((fr.close || 40) / 120 + (s.fame || 0) / 300, 0.08, 0.85);
        if (!U.chance(odds)) { fr.close = U.clamp((fr.close || 40) - 2, 0, 100); return fail(`${fr.name} hesitated`, `"I'll see what I can do." (Odds were about ${Math.round(odds * 100)}%. Closer friends say yes more.)`); }
        s.velvetInvite = fr.name;
        G.unlock(s, 'velvet');
        G.note('🥂 You\'re in', `${esc(fr.name)} put your name forward. Velvet approved you. Don't embarrass them.`, 'good');
        return true;
    };

    // ---- Friends from rich, famous and royal families ----
    if (BG.friends && BG.friends.ensure) {
        const fe = BG.friends.ensure;
        BG.friends.ensure = (s, f) => {
            const out = fe(s, f);
            if (f && f.status === undefined) {
                const br = s.family && s.family.bracket;
                const richOdds = br === 'dynasty' ? 0.35 : br === 'wealthy' ? 0.25 : br === 'upper' ? 0.07 : 0.02;
                f.status = U.chance(0.003 + (s.family && s.family.royal ? 0.1 : 0)) ? 'royal' : U.chance(0.015 + (s.family && s.family.celeb ? 0.15 : 0)) ? 'celeb' : U.chance(richOdds) ? 'rich' : null;
            }
            return out;
        };
        const sub = BG.friends.sub;
        BG.friends.sub = (s, f) => { const t = sub(s, f); const tag = { royal: '👑 royal family', celeb: '🌟 celebrity parent', rich: '💎 rich family' }[f.status]; return tag ? `${t} · ${tag}` : t; };
    }

    // ---- Profile badge ----
    const pc = V.profileCard;
    V.profileCard = (p, o) => {
        const h = pc(p, o);
        if (!p.vip) return p.aspire ? h.replace('<div class="who-sub">', '<div class="who-sub">🚀 Aspire · ') : h;
        return h.replace('<div class="who-sub">', `<div class="who-sub"><b>${p.vip.icon} ${esc(p.vip.label)}</b></div><div class="who-sub">`);
    };

    // ---- Dating a VIP ----
    const like = DT.like;
    DT.like = (s, p, ...a) => {
        const m = like(s, p, ...a);
        if (m && p.vip && !p.velvet && !p.aspire) G.note(`${p.vip.icon} Wait, is that...?`, `You matched with ${esc(p.name)}. On the normal app. The odds of that were about one in a hundred thousand.`, 'good');
        return m;
    };
    VD.tick = (s) => {
        const p = s.partner; if (!p || !p.vip || s.stage !== 'adult') return;
        const steady = ['dating', 'engaged', 'married'].includes(p.status);
        if (p.vip.kind === 'celeb' || p.vip.kind === 'royal') { s.vipFame = (s.vipFame || 0) + (steady ? 0.5 : 0.2); if (s.vipFame >= 1) { G.adjust(s, 'fame', Math.floor(s.vipFame)); s.vipFame %= 1; } }
        if (p.vip.kind === 'royal' && steady && U.chance(0.25)) G.adjust(s, 'prestige', 1);
        if (p.vip.kind !== 'rich' && U.chance(0.06)) G.note('📸 Spotted', U.pick([`A photo of you and ${esc(p.name)} leaving a restaurant is all over the internet.`, `Strangers know your name now. Some of them have opinions about your shoes.`, `A tabloid called you "${esc(p.name)}'s mystery date." You framed it.`]), 'info');
        if (p.vip.kind === 'royal') G.unlock(s, 'dated-royal'); else if (p.vip.kind === 'celeb') G.unlock(s, 'dated-celeb'); else G.unlock(s, 'dated-rich');
        if (p.status === 'married' && p.vip.kind === 'royal' && !s.royalSpouse) { s.royalSpouse = p.vip.realm; G.unlock(s, 'married-royal'); G.adjust(s, 'prestige', 10); G.note('👑 Married into royalty', `You married ${esc(p.name)}, ${esc(p.vip.label)}. The palace issued a statement. Your relatives bought commemorative mugs.`, 'good'); }
    };
    D.ACHIEVEMENTS.push(
        { id: 'velvet', icon: '🥂', title: 'Velvet Rope', desc: 'Get invited onto Velvet by a friend.', cat: 'luck' },
        { id: 'dated-royal', icon: '👑', title: 'A Real Prince(ss)', desc: 'Date royalty.', cat: 'luck' },
        { id: 'dated-celeb', icon: '🌟', title: 'Plus-One', desc: 'Date a celebrity.', cat: 'luck' },
        { id: 'dated-rich', icon: '💎', title: 'Dating Up', desc: 'Date someone ultra-wealthy.', cat: 'luck' },
        { id: 'married-royal', icon: '💍', title: 'Royal Wedding', desc: 'Marry into a royal family.', cat: 'luck' }
    );
    const pt = BG.persona.tick;
    BG.persona.tick = (s, ...r) => { const out = pt(s, ...r); try { if (!s.monthly.vipDone) { s.monthly.vipDone = 1; VD.tick(s); } } catch (e) { console.error('vipdating', e); } return out; };

    // ---- UI: two more apps under the dating box ----
    const ff = DP.filterForm;
    DP.filterForm = (s) => {
        const h = ff(s); if (BG.aro && BG.aro.is(s)) return h;
        const { btn } = V.helpers, left = DT.SWIPES_PER_MONTH - (s.monthly.swipes || 0), mem = VD.member(s), auto = VD.autoIn(s), sf = VD.statusFriends(s);
        return h + `<div class="row wrap">${btn('dating-aspire', `🚀 Aspire (${$(VD.ASPIRE_COST)})`, { kind: 'ghost', disabled: left <= 0 || s.cash < VD.ASPIRE_COST, title: 'The try-hard app: high earners, status-chasers, a few rich people. Your income, prestige and fame matter here.' })}
            ${btn('dating-velvet', `🥂 Velvet (${$(VD.VELVET_COST)})`, { kind: mem ? 'accent' : 'ghost', disabled: !mem || left <= 0 || s.cash < VD.VELVET_COST, title: mem ? 'Celebrities, royals and the ultra-wealthy. Very picky.' : VD.inviteHint(s) })}
            ${!mem && sf.length ? btn('velvet-ask', '💌 Ask a friend for a Velvet invite', { small: true, disabled: !!s.monthly.velvetAsk }) : ''}</div>
            <small class="muted">🚀 Aspire: anyone can join; people there care about income and status. 🥂 Velvet: invite only${mem ? ` (you're in: ${esc(auto || `invited by ${s.velvetInvite}`)})` : sf.length ? `. Your friend${sf.length > 1 ? 's' : ''} ${sf.slice(0, 2).map(f => esc(f.name)).join(' and ')} could get you in.` : ': for the famous, royal and very rich, or friends of them.'} On the normal app, a celebrity or royal turns up about once in 100,000 profiles.</small>`;
    };
    if (BG.actions && BG.actions.add) {
        BG.actions.add('dating-aspire', () => { if (VD.open(BG.state.current, 'aspire')) return BG.actions.run('dating-app'); });
        BG.actions.add('dating-velvet', () => { if (VD.open(BG.state.current, 'velvet')) return BG.actions.run('dating-app'); });
        BG.actions.add('velvet-ask', () => VD.askInvite(BG.state.current));
    }
})(window.BG);
