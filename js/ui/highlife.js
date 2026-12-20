/* The high life: household staff for very rich kids, being born to a celebrity, and being born royal
   (titles, a line of succession, public approval, royal duties, the throne and everything after).
   All names, realms and houses are made up. */
(function (BG) {
    const D = BG.data, U = BG.util, G = BG.game, R = BG.rules, V = BG.views, ui = BG.ui;
    const KL = BG.kidlife, CH = BG.childhood, F = BG.family;
    const HL = BG.highlife = {};
    const { btn, card, meter, pill, esc } = V.helpers;
    const $ = U.money;
    const S = () => BG.state.current;
    const age = (s) => U.age(s.month, s);
    const say = (t, x, tone = 'good') => { G.note(t, x, tone); return true; };
    const fail = (t, x) => { G.note(t, x, 'bad'); return false; };
    const sk = (s, k, n) => { if (!s.kid) return; const v = s.kid.skills[k]; s.kid.skills[k] = U.clamp(v + (n > 0 ? n * Math.pow(1 - v / 100, 1.6) : n), 0, 100); };
    const alive = (f) => f ? f.parents.filter(p => p.alive) : [];
    const kidStage = (s) => s.stage && s.stage !== 'adult' && !!s.kid;
    const useMove = (s) => { if (CH.movesLeft(s) <= 0) return fail('Out of time', 'You\'ve used all your moves this month. Try next month.'); s.monthly.child = (s.monthly.child || 0) + 1; return true; };
    const gender = (s) => { const g = (s.identity || {}).gender; return ['Female', 'Trans MTF'].includes(g) ? 'f' : ['Male', 'Trans FTM'].includes(g) ? 'm' : 'n'; };
    const pop = (s, n) => { if (s.kid) s.kid.popularity = U.clamp(s.kid.popularity + n, 0, 100); };

    // ======================================================================================================
    // Celebrity parents
    // ======================================================================================================
    HL.FIELDS = {
        actor: { icon: '🎬', job: 'Movie star', gig: 'a cameo in {p}\'s new movie', award: 'won a Golden Reel for best performance' },
        pop: { icon: '🎤', job: 'Pop star', gig: 'singing a verse on {p}\'s new album', award: 'swept the music awards' },
        rock: { icon: '🎸', job: 'Rock legend', gig: 'playing tambourine on {p}\'s world tour', award: 'got into the Rock Hall of Legends' },
        athlete: { icon: '🏀', job: 'Pro basketball star', gig: 'a sneaker ad with {p}', award: 'won the championship ring' },
        host: { icon: '📺', job: 'Talk show host', gig: 'a guest spot on {p}\'s show', award: 'won a Daytime Star award' },
        chef: { icon: '👨‍🍳', job: 'Celebrity chef', gig: 'a kids\' episode of {p}\'s cooking show', award: 'earned a third golden whisk' },
        model: { icon: '📸', job: 'Supermodel', gig: 'a kids\' campaign for a fashion house, next to {p}', award: 'closed the biggest show of fashion week' },
        director: { icon: '🎥', job: 'Film director', gig: 'a small part in {p}\'s next film', award: 'won best director at the Silver Lion festival' }
    };
    const STAGE_F = ['Sienna', 'Aurora', 'Valentina', 'Juniper', 'Delphine', 'Saffron', 'Bianca', 'Marlowe', 'Phoenix', 'Lux', 'Celeste', 'Indigo'];
    const STAGE_M = ['Rex', 'Dex', 'Jax', 'Cassius', 'Orion', 'Ace', 'Dante', 'Ford', 'Lennox', 'Zane', 'Bodhi', 'Maverick'];
    const STAGE_L = ['Vale', 'Montclair', 'Steele', 'Belle', 'Blaze', 'Starling', 'Rivers', 'Sterling', 'Kingsley', 'Voss', 'Delacroix', 'Fontaine', 'Wilde', 'Ashby', 'Monroe-Hart', 'Lazaro'];
    HL.makeCeleb = (s) => {
        const f = s.family; if (!f) return;
        if (!['wealthy', 'dynasty'].includes(f.bracket)) { F.setBracket(s, U.chance(0.6) ? 'wealthy' : 'dynasty'); KL.makeEstate(f, false); }
        const p = U.pick(alive(f)); if (!p) return;
        const field = U.pick(Object.keys(HL.FIELDS)), fem = ['Mom', 'Mama'].includes(p.role);
        p.name = U.pick(fem ? STAGE_F : STAGE_M);
        f.celeb = { pid: p.id, field, stage: `${p.name} ${U.pick(STAGE_L)}`, fame: U.randInt(60, 98), awards: 0 };
        p.job = HL.FIELDS[field].job; p.income = Math.max(p.income, Math.round(U.rand(80e3, 900e3) / 1e3) * 1e3);
        f.savings += Math.round(U.rand(5e6, 60e6) / 1e5) * 1e5;
        f.reputation = U.clamp(f.reputation + 25, -100, 100);
        s.fame = Math.max(s.fame || 0, Math.round(10 + f.celeb.fame / 5));
    };
    HL.celebParent = (s) => { const f = s.family; return f && f.celeb ? f.parents.find(p => p.id === f.celeb.pid) : null; };
    HL.SPOT = {
        red: { icon: '🌟', name: 'Walk a red carpet with {p}', min: 4 },
        gig: { icon: '🎬', name: 'Take a gig: {gig}', min: 6 },
        post: { icon: '📱', name: 'Post on social media', min: 11 },
        quiet: { icon: '🌳', name: 'Ask for a normal day, no cameras', min: 3 }
    };
    HL.spotName = (s, id) => { const f = s.family, p = HL.celebParent(s), fld = HL.FIELDS[f.celeb.field]; return HL.SPOT[id].name.replace('{gig}', fld.gig).replace(/\{p\}/g, p ? p.role : 'your parent'); };
    HL.spot = (s, id) => {
        const f = s.family, x = HL.SPOT[id], k = s.kid; if (!f || !f.celeb || !x || !k) return false;
        if (age(s) < x.min) return fail('Not yet', `Ages ${x.min}+.`);
        if (id === 'gig' && s.month - (k.lastGig || -99) < 3) return fail('Too soon', 'One gig every 3 months. You still have school.');
        if (!useMove(s)) return false;
        const p = HL.celebParent(s), who = p ? p.role : 'your parent';
        if (id === 'red') { G.adjust(s, 'fame', 3); G.adjust(s, 'happiness', 5); pop(s, 3); F.adjustBond(s, 2); return say('🌟 The red carpet', U.pick([`You held ${who}'s hand while a hundred cameras flashed. Someone asked who you were wearing.`, `A movie star crouched down to say hi. ${who} winked at you.`, 'You did the pose. Tomorrow you\'re in every magazine.'])); }
        if (id === 'gig') {
            k.lastGig = s.month;
            const pay = Math.round(U.rand(5000, 60000) * (f.celeb.fame / 80) / 100) * 100, trust = Math.round(pay * 0.15);
            s.cash += pay - trust; s.trustFund = (s.trustFund || 0) + trust;
            G.adjust(s, 'fame', 5); sk(s, 'creative', 1.5); G.adjust(s, 'happiness', 4);
            return say(`${HL.FIELDS[f.celeb.field].icon} Your first credit`, `${HL.spotName(s, 'gig').replace('Take a gig: ', '')[0].toUpperCase() + HL.spotName(s, 'gig').replace('Take a gig: ', '').slice(1)}. You earned ${$(pay)}. By law, 15% (${$(trust)}) goes into a locked trust until you're 18. (+fame)`);
        }
        if (id === 'post') {
            if (U.chance(0.22)) { G.adjust(s, 'fame', 1); G.adjust(s, 'happiness', -6); return say('📱 The comments', 'Strangers had a lot of opinions about your face, your outfit and your famous parent. You turned your phone off.', 'bad'); }
            G.adjust(s, 'fame', 2); pop(s, 3); G.adjust(s, 'happiness', 3);
            return say('📱 It went viral', U.pick(['A video of you dancing in the kitchen got 4 million views.', 'You posted a throwback with your parent. The internet loved it.', 'A brand slid into your DMs.']));
        }
        G.adjust(s, 'fame', -2); G.adjust(s, 'happiness', 4); F.adjustBond(s, 3);
        return say('🌳 Just a kid', `A whole day with no cameras. ${who} wore a hat and sunglasses and you got ice cream like normal people.`);
    };
    HL.celebTick = (s) => {
        const f = s.family; if (!f || !f.celeb) return;
        const p = HL.celebParent(s);
        if (!p || !p.alive) return;
        f.celeb.fame = U.clamp(f.celeb.fame + U.gauss() * 1.2 - 0.1, 20, 100);
        if (!kidStage(s)) return;
        if (U.chance(0.07)) { G.adjust(s, 'fame', 1); G.adjust(s, 'happiness', -2); G.note('📸 Paparazzi', U.pick(['Photographers followed you to school.', 'A long lens caught you picking your nose. It\'s on a gossip site.', 'Someone sold a photo of your birthday party.']), 'info'); }
        if (U.chance(0.04)) {
            if (U.chance(0.6)) { f.celeb.awards++; f.celeb.fame = U.clamp(f.celeb.fame + 6, 0, 100); G.adjust(s, 'happiness', 4); G.note(`🏆 ${p.role} ${HL.FIELDS[f.celeb.field].award}`, `You watched from the front row. ${f.celeb.stage} thanked you in the speech.`, 'good'); }
            else { f.celeb.fame = U.clamp(f.celeb.fame - 4, 0, 100); G.adjust(s, 'happiness', -4); G.note(`📰 Tabloid storm`, `The tabloids printed a story about ${f.celeb.stage}. Kids at school kept asking you if it was true.`, 'bad'); }
        }
    };

    // ======================================================================================================
    // Royalty
    // ======================================================================================================
    HL.REALMS = [
        { name: 'Kingdom of Valmora', kind: 'kingdom' }, { name: 'Kingdom of Eskaria', kind: 'kingdom' }, { name: 'Kingdom of Morvenna', kind: 'kingdom' },
        { name: 'Kingdom of the Caldera Isles', kind: 'kingdom' }, { name: 'Grand Duchy of Lindenmark', kind: 'duchy' }, { name: 'Principality of Saint Aurel', kind: 'principality' }
    ];
    HL.HOUSES = ['Ardent', 'Valcourt', 'Rosenholm', 'Delamere', 'Thorne-Aubry', 'Ostrava', 'Halloway', 'Bellacourt'];
    const RULER = { kingdom: { m: 'King', f: 'Queen', n: 'Monarch' }, duchy: { m: 'Grand Duke', f: 'Grand Duchess', n: 'Sovereign' }, principality: { m: 'Sovereign Prince', f: 'Sovereign Princess', n: 'Sovereign' } };
    const PALACES = [['Summer palace on the coast', 40e6, 160e6], ['Highland hunting lodge', 15e6, 60e6], ['Castle (privately owned)', 30e6, 140e6], ['Royal stud farm', 10e6, 45e6], ['Alpine retreat', 20e6, 70e6], ['Island villa', 25e6, 90e6]];
    HL.RULER = RULER;
    const roleSex = (role) => { const k = U.proKey(role); return k === 'she' ? 'f' : k === 'he' ? 'm' : 'n'; };
    HL.makeRoyal = (s) => {
        const f = s.family; if (!f) return;
        if (f.bracket !== 'dynasty') F.setBracket(s, 'dynasty');
        const realm = U.pick(HL.REALMS), house = U.pick(HL.HOUSES), ps = alive(f);
        f.properties = [...PALACES].sort(() => Math.random() - 0.5).slice(0, U.randInt(2, 4)).map(([name, lo, hi]) => ({ name, value: Math.round(U.rand(lo, hi) / 1e5) * 1e5 }));
        f.savings = Math.round(U.rand(250e6, 3e9) / 1e6) * 1e6; f.billionaire = f.savings >= 1e9;
        f.reputation = U.clamp(f.reputation + 40, -100, 100);
        const blood = U.pick(ps);
        f.royal = { realm: realm.name, kind: realm.kind, house, blood: blood.id, monarch: null };
        if (U.chance(0.55)) { // your parent reigns
            blood.monarch = true; f.royal.monarch = { pid: blood.id };
        } else { // your grandparent reigns; your parent is the heir
            blood.heir = true;
            const gsex = U.pick(['f', 'm']);
            f.royal.monarch = { name: U.pick(D.NAMES[gsex === 'f' ? 'girl' : 'boy'] || D.NAMES.child), role: gsex === 'f' ? 'Grandma' : 'Grandpa', sex: gsex, born: (blood.born ?? s.month - 30 * 12) - U.randInt(24, 34) * 12, alive: true };
        }
        for (const p of ps) { p.job = p.monarch ? `${RULER[realm.kind][roleSex(p.role)]} of ${realm.name.replace(/^.* of /, '')}` : p.heir ? 'Heir to the throne' : 'Royal consort'; p.income = p.monarch ? 400000 : 60000; }
        s.royalty = { approval: 66, training: 0, scandals: 0, duties: 0, monarch: false, regent: false, stepped: false, abolished: false, abdicated: false, lastTour: -99, low: 0 };
        s.prestige = Math.max(s.prestige || 0, 40);
    };
    HL.isRoyal = (s) => !!(s.family && s.family.royal && s.royalty && !s.royalty.abolished);
    HL.realmShort = (s) => s.family.royal.realm.replace(/^.* of (the )?/, '');
    HL.monarchName = (s) => {
        const r = s.family.royal, m = r.monarch; if (!m) return '';
        if (m.self) return 'You';
        if (m.pid) { const p = s.family.parents.find(x => x.id === m.pid) || (s.siblings || []).find(x => x.id === m.pid); if (!p) return ''; return `${RULER[r.kind][p.sex ? (p.sex === 'girl' ? 'f' : 'm') : roleSex(p.role)]} ${p.name}${p.role ? ` (your ${p.role.toLowerCase()})` : ' (your sibling)'}`; }
        return `${RULER[r.kind][m.sex]} ${m.name} (your ${m.role.toLowerCase()})`;
    };
    // Line of succession: eldest first (absolute primogeniture). Your heir parent comes before all the kids.
    HL.line = (s) => {
        const f = s.family, r = f.royal, out = [];
        if (r.monarch && r.monarch.self) { for (const c of (s.children || []).slice().sort((a, b) => (a.born || 0) - (b.born || 0))) out.push({ kind: 'child', id: c.id, name: c.name }); return out; }
        const heir = f.parents.find(p => p.heir && p.alive); if (heir) out.push({ kind: 'parent', id: heir.id, name: heir.name, role: heir.role });
        const kids = [{ kind: 'me', id: 'me', name: s.player.first, gap: 0 }, ...(s.siblings || []).filter(x => !x.renounced && !x.dead && !x.monarch && KL.sibAge(s, x) >= 0).map(x => ({ kind: 'sib', id: x.id, name: x.name, gap: x.gap, sex: x.sex }))]
;
        kids.sort((a, b) => b.gap - a.gap);
        return out.concat(kids);
    };
    // Titles, the way real monarchies do it: the heir is the Crown Prince/Princess (Hereditary Grand Duke/Duchess
    // in a grand duchy, Hereditary Prince/Princess in a principality); the monarch's children and grandchildren
    // are Princes and Princesses; dukedoms are granted later (usually on marriage), not born into.
    HL.HEIR_TITLE = { kingdom: { f: 'Crown Princess', m: 'Crown Prince', n: 'Crown Heir' }, duchy: { f: 'Hereditary Grand Duchess', m: 'Hereditary Grand Duke', n: 'Hereditary Grand Heir' }, principality: { f: 'Hereditary Princess', m: 'Hereditary Prince', n: 'Hereditary Heir' } };
    HL.ROYAL_TITLE = { f: 'Princess', m: 'Prince', n: 'Royal Highness' };
    HL.sexOf = (s, x) => {
        if (x.kind === 'me') return gender(s);
        if (x.kind === 'parent') { const p = s.family.parents.find(y => y.id === x.id); return p && p.sex ? (p.sex === 'girl' ? 'f' : 'm') : roleSex(x.role); }
        if (x.kind === 'child') { const c = (s.children || []).find(y => y.id === x.id); const k = c ? U.proKey(c) : 'they'; return k === 'she' ? 'f' : k === 'he' ? 'm' : 'n'; }
        return x.sex === 'girl' ? 'f' : x.sex === 'boy' ? 'm' : 'n';
    };
    HL.lineTitle = (s, x, i) => { const sx = HL.sexOf(s, x); return i === 0 ? HL.HEIR_TITLE[s.family.royal.kind || 'kingdom'][sx] : HL.ROYAL_TITLE[sx]; };
    HL.lineText = (s, x, i) => `${HL.lineTitle(s, x, i)} ${x.name}${x.kind === 'me' && s.royalty && s.royalty.dukedom && HL.dukeTitle ? `, ${HL.dukeTitle(s)}` : ''}`;
    HL.position = (s) => { if (s.royalty.monarch) return 0; const i = HL.line(s).findIndex(x => x.kind === 'me'); return i < 0 ? null : i + 1; };
    HL.title = (s) => {
        const r = s.family.royal, sx = gender(s), ry = s.royalty;
        if (ry.abolished) return 'Former royal';
        if (ry.monarch) return RULER[r.kind][sx];
        if (ry.abdicated) return sx === 'f' ? 'Princess (abdicated)' : sx === 'm' ? 'Prince (abdicated)' : 'Royal (abdicated)';
        const pos = HL.position(s);
        if (pos === 1) return HL.HEIR_TITLE[r.kind || 'kingdom'][sx];
        return sx === 'f' ? 'Princess' : sx === 'm' ? 'Prince' : 'Royal Highness';
    };
    HL.style = (s) => { const ry = s.royalty; if (ry.abolished) return `${s.player.first} ${s.player.last}`; const maj = { f: 'Her Majesty', m: 'His Majesty', n: 'Their Majesty' }[gender(s)]; return `${ry.monarch ? maj + ' ' : ''}${HL.title(s)} ${s.player.first} of ${HL.realmShort(s)}`; };
    HL.approve = (s, n) => { s.royalty.approval = U.clamp(Math.round((s.royalty.approval + n) * 10) / 10, 0, 100); };
    HL.approvalLabel = (v) => v >= 80 ? 'Adored' : v >= 60 ? 'Popular' : v >= 40 ? 'Mixed' : v >= 20 ? 'Unpopular' : 'Despised';

    // Kid royal duties (each uses a move).
    HL.ROYAL_KID = {
        balcony: { icon: '👋', name: 'Wave from the palace balcony', min: 1 },
        engage: { icon: '🎗️', name: 'Royal engagement (ribbons, hospitals, schools)', min: 5 },
        lessons: { icon: '📜', name: 'Heir lessons: protocol, history, languages', min: 6 },
        riding: { icon: '🐎', name: 'Riding, polo and fencing', min: 6 },
        tour: { icon: '🌍', name: 'Royal tour abroad (once a year)', min: 8 },
        sneak: { icon: '🕶️', name: 'Sneak out of the palace in disguise', min: 12 }
    };
    HL.royalKid = (s, id) => {
        const x = HL.ROYAL_KID[id], ry = s.royalty; if (!x || !HL.isRoyal(s) || !kidStage(s)) return false;
        if (age(s) < x.min) return fail('Not yet', `Ages ${x.min}+.`);
        if (id === 'tour' && s.month - ry.lastTour < 12) return fail('Not this year', 'One royal tour a year.');
        if (!useMove(s)) return false;
        if (id === 'balcony') { HL.approve(s, 2); G.adjust(s, 'happiness', 2); return say('👋 The balcony', `Thousands of people in the square cheered when you waved. ${age(s) < 5 ? 'You waved at a pigeon. They cheered harder.' : ''}`); }
        if (id === 'engage') { ry.duties++; HL.approve(s, U.rand(3, 6)); G.adjust(s, 'happiness', -1); sk(s, 'social', 1.2); return say('🎗️ Royal engagement', `${U.pick(['You cut the ribbon on a children\'s hospital wing.', 'You planted a tree with the mayor and shook 200 hands.', 'You launched a ship. The bottle didn\'t break the first time.', 'You visited a school and answered the kids\' questions.'])} (+approval)`); }
        if (id === 'lessons') { ry.training = U.clamp(ry.training + 5, 0, 100); sk(s, 'smarts', 1.5); sk(s, 'drive', 1); G.adjust(s, 'happiness', -1); return say('📜 Heir lessons', `${U.pick(['Which fork. Which title. Which country\'s ambassador never to seat next to which.', 'Three hours of constitutional history with a very old tutor.', 'Your fourth language is coming along.'])} (Training ${Math.round(ry.training)}/100: it helps you when you reign.)`, 'info'); }
        if (id === 'riding') { sk(s, 'athletic', 1.5); G.adjust(s, 'happiness', 4); return say('🐎 The royal stables', U.pick(['You and your pony cleared the big jump.', 'Polo: you scored and nearly fell off.', 'Fencing with the palace master-at-arms. En garde.'])); }
        if (id === 'tour') { ry.lastTour = s.month; HL.approve(s, 6); G.adjust(s, 'happiness', 4); sk(s, 'smarts', 1); return say('🌍 Royal tour', `${U.pick(['Six countries in twelve days.', 'A state dinner, a rainforest and a children\'s choir.', 'You met a president and a baby elephant on the same day.'])} The crowds loved you. (+approval)`); }
        G.adjust(s, 'happiness', 8);
        if (U.chance(0.3)) { ry.scandals++; HL.approve(s, -8); F.adjustBond(s, -3); return say('📰 Royal caught incognito', 'A photographer spotted you at a burger place in a hoodie. "PRINCE(SS) ON THE LOOSE" was on every front page. The palace was not amused.', 'bad'); }
        return say('🕶️ A normal night out', 'Hoodie, sunglasses, a bus. You ate fries and nobody knew who you were. Best night ever.');
    };

    // Succession.
    HL.crown = (s, why) => {
        const r = s.family.royal, ry = s.royalty;
        r.monarch = { self: true }; ry.monarch = true; ry.since = s.month;
        ry.regent = kidStage(s) && age(s) < 18;
        HL.approve(s, 10); s.prestige = Math.max(s.prestige || 0, 70);
        G.adjust(s, 'happiness', 6);
        G.note(`👑 Long live the ${HL.title(s)}!`, `${why} You are now ${HL.title(s)} ${s.player.first} of ${HL.realmShort(s)}.${ry.regent ? ' Until you turn 18, a regent from the royal council rules in your name.' : ' The coronation is in the cathedral, the whole nation watching.'}`, 'good');
        G.unlock(s, 'crowned');
    };
    HL.monarchDied = (s, why) => {
        const f = s.family, r = f.royal, line = HL.line(s), next = line[0];
        if (!next) { r.monarch = null; return; }
        if (next.kind === 'me') return HL.crown(s, why);
        if (next.kind === 'parent') { const p = f.parents.find(x => x.id === next.id); p.heir = false; p.monarch = true; p.job = `${RULER[r.kind][roleSex(p.role)]} of ${HL.realmShort(s)}`; p.income = 400000; r.monarch = { pid: p.id }; G.note(`👑 Long live the ${RULER[r.kind][roleSex(p.role)]}`, `${why} Your ${p.role.toLowerCase()} is now on the throne, and you moved up in the line of succession (you're ${HL.position(s) === 1 ? 'the heir' : '#' + HL.position(s)}).`, 'info'); return; }
        const x = (s.siblings || []).find(y => y.id === next.id); if (!x) return;
        x.monarch = true; r.monarch = { pid: x.id };
        G.note(`👑 Your ${x.sex === 'girl' ? 'sister' : 'brother'} takes the throne`, `${why} ${x.name} is now ${RULER[r.kind][x.sex === 'girl' ? 'f' : 'm']} of ${HL.realmShort(s)}. You're #${HL.position(s)} in line.`, 'info');
    };
    HL.royalTick = (s) => {
        if (!HL.isRoyal(s)) return;
        const r = s.family.royal, ry = s.royalty, m = r.monarch;
        // A grandparent on the throne grows old.
        if (m && m.name && m.alive) { const a = Math.floor((s.month - m.born) / 12); if (U.chance(KL.deathChance(a))) { m.alive = false; G.adjust(s, 'happiness', -6); HL.monarchDied(s, `${RULER[r.kind][m.sex]} ${m.name}, your ${m.role.toLowerCase()}, died at ${a} after a long reign. The nation is in mourning.`); } }
        // Older siblings sometimes give up their place (love abroad, a quiet life).
        for (const x of s.siblings || []) if (!x.renounced && !x.monarch && x.gap > 0 && KL.sibAge(s, x) >= 18 && U.chance(0.003)) { x.renounced = true; G.note('💌 A royal steps back', U.pf(x, `${x.name} fell in love abroad and gave up {their} place in the line of succession. You're now #${HL.position(s) || '?'} in line.`), 'info'); }
        if (ry.regent && age(s) >= 18) { ry.regent = false; G.note('👑 You reign in your own right', 'The regency is over. The crown, and every decision, is yours now.', 'good'); }
        // Approval drifts toward a resting point; reigning well needs training.
        const rest = ry.monarch ? 45 + ry.training / 3 : 60;
        HL.approve(s, (rest - ry.approval) * 0.03 - (!kidStage(s) && !ry.stepped && !s.monthly.royal ? 0.3 : 0));
        if (ry.monarch && !ry.regent) {
            ry.low = ry.approval < 15 ? ry.low + 1 : 0;
            if (ry.low >= 6 && U.chance(0.2)) {
                ry.abolished = true; ry.monarch = false; r.monarch = null;
                G.adjust(s, 'happiness', -20);
                G.note('🗳️ The monarchy is abolished', `The people voted in a referendum: ${HL.realmShort(s)} is a republic now. You keep your private fortune, but no crown, no title and no royal grant.`, 'bad');
            }
        }
    };
    // Parent deaths: a monarch parent's death passes the crown; orphaned royals stay in the palace.
    const parentDies = KL.parentDies;
    KL.parentDies = (s, p) => {
        const wasMonarch = p.monarch, royal = HL.isRoyal(s);
        if (royal && p.heir) p.heir = false;
        parentDies(s, p);
        if (royal && wasMonarch) { p.monarch = false; HL.monarchDied(s, `${RULER[s.family.royal.kind][roleSex(p.role)]} ${p.name}, your ${p.role.toLowerCase()}, has died.`); }
    };
    const guardian = KL.guardian;
    KL.guardian = (s) => {
        if (s.family && s.family.royal) { G.note('🏰 Raised by the palace', 'You stay at the palace. Your nanny, your tutors and the royal household raise you, with an aunt keeping an eye on things.', 'info'); return; }
        return guardian(s);
    };
    D.ACHIEVEMENTS.push({ id: 'crowned', icon: '👑', title: 'Long Live the Crown', desc: 'Inherit the throne.' });

    // Adult royals: the Crown card. Working royals get a grant; the monarch gets the big one.
    HL.ADULT = {
        engage: { icon: '🎗️', name: 'Royal engagement', who: 'all' },
        patron: { icon: '🤝', name: 'Become patron of a charity ($50k)', who: 'all' },
        address: { icon: '🎙️', name: 'Address the nation', who: 'monarch' },
        state: { icon: '🍽️', name: 'Host a state visit', who: 'monarch' },
        knight: { icon: '⚔️', name: 'Knight a national hero', who: 'monarch' },
        pardon: { icon: '📜', name: 'Grant a royal pardon', who: 'monarch' }
    };
    HL.adultAct = (s, id) => {
        const x = HL.ADULT[id], ry = s.royalty; if (!x || !HL.isRoyal(s) || kidStage(s)) return false;
        if (x.who === 'monarch' && (!ry.monarch || ry.regent)) return fail('Only the monarch', 'That\'s for whoever wears the crown.');
        if (ry.stepped) return fail('You stepped back', 'You gave up royal duties.');
        if ((s.monthly.royal || 0) >= 3) return fail('Busy month', 'Three royal duties a month is plenty.');
        s.monthly.royal = (s.monthly.royal || 0) + 1; ry.duties++;
        if (id === 'engage') { HL.approve(s, U.rand(2, 4)); return say('🎗️ Royal engagement', U.pick(['You opened a new bridge. You were very good at scissors.', 'Hospital visit. A little boy asked if you\'d met a dragon.', 'You toured a factory in a hard hat.'])); }
        if (id === 'patron') { if (s.cash < 50000) return fail('Not enough cash', 'It costs $50,000.'); s.cash -= 50000; HL.approve(s, 5); G.adjust(s, 'happiness', 4); return say('🤝 Royal patron', 'Your name on the letterhead doubled the charity\'s donations overnight.'); }
        if (id === 'address') { const good = U.chance(0.55 + ry.training / 250); HL.approve(s, good ? U.rand(4, 9) : -U.rand(3, 7)); return say('🎙️ Address to the nation', good ? 'Calm, warm and short. People were quoting it the next day.' : 'You lost your place, read the wrong page and a joke fell flat. The clip is everywhere.', good ? 'good' : 'bad'); }
        if (id === 'state') { HL.approve(s, 4); s.prestige = U.clamp((s.prestige || 0) + 2, 0, 100); return say('🍽️ State visit', 'Gilded carriages, a 21-gun salute and a banquet for 300. The visiting president gave you a very strange vase.'); }
        if (id === 'knight') { HL.approve(s, 3); return say('⚔️ Arise, Sir...', U.pick(['You knighted a nurse who saved hundreds of lives. The whole hall stood.', 'You knighted an Olympic champion. The sword was heavier than expected.', 'You knighted a beloved old actor. He cried. You cried.'])); }
        const ok = U.chance(0.5); HL.approve(s, ok ? 5 : -8);
        return say('📜 Royal pardon', ok ? 'You pardoned someone wrongly convicted decades ago. The country agreed.' : 'You pardoned a rich donor\'s son. The country very much did not agree.', ok ? 'good' : 'bad');
    };
    HL.stepBack = (s) => { const ry = s.royalty; ry.stepped = !ry.stepped; HL.approve(s, ry.stepped ? -10 : 3); G.adjust(s, 'happiness', ry.stepped ? 10 : -2); return say(ry.stepped ? '🚪 You stepped back' : '🎗️ Back on duty', ry.stepped ? 'No more ribbons, no more royal grant. You keep your title and your place in line, and finally some privacy.' : 'You\'re a working royal again.', 'info'); };
    HL.abdicate = (s) => {
        const ry = s.royalty, r = s.family.royal; if (!ry.monarch) return false;
        ry.monarch = false; ry.abdicated = true;
        const kids = (s.children || []).slice().sort((a, b) => (a.born || 0) - (b.born || 0));
        r.monarch = kids[0] ? { name: kids[0].name, role: 'child', sex: kids[0].sex === 'girl' ? 'f' : 'm', born: kids[0].born || s.month, alive: true, kid: true } : null;
        G.adjust(s, 'happiness', 8); HL.approve(s, -5);
        return say('👑 You abdicated', kids[0] ? `You handed the crown to ${kids[0].name}. The nation cried at the ceremony; you slept for twelve hours.` : 'With no children, the crown passes to a cousin. You are free.', 'info');
    };
    HL.grant = (s) => { if (!HL.isRoyal(s) || kidStage(s)) return 0; const ry = s.royalty; if (ry.stepped || ry.abdicated) return 0; return ry.monarch ? 400000 : ry.approval >= 25 ? 45000 : 0; };
    const budget = R.budget;
    R.budget = (s) => { const b = budget(s), g = HL.grant(s); if (g) { b.lines.push({ key: 'royal', label: s.royalty.monarch ? '👑 Sovereign grant' : '👑 Royal grant', amount: g }); b.toCash += g; b.net += g; } return b; };

    // ======================================================================================================
    // Household staff: a butler (a nanny when you're little) at your beck and call
    // ======================================================================================================
    HL.hasStaff = (s) => kidStage(s) && !!s.family && (KL.privilege(s) >= 2 || !!s.family.royal || !!(s.family.celeb && s.family.bracket === 'dynasty'));
    const STAFF_NAMES = ['Mr. Pemberton', 'Mrs. Alcott', 'Hollis', 'Marguerite', 'Mr. Okafor', 'Ms. Varga', 'Mr. Thistlewood', 'Mrs. Delgado'];
    // Staff pronouns: Mr. = he, Mrs./Ms. = she; Hollis is a he, Marguerite a she.
    HL.staffPro = (name) => /^(Mrs|Ms)\.|Marguerite/.test(name || '') ? 'she' : 'he';
    HL.staff = (s) => { const k = s.kid; if (!k.staff) k.staff = { name: U.pick(STAFF_NAMES), loyalty: 70, manner: 'polite', since: s.month, gone: 0 }; return k.staff; };
    HL.staffRole = (s) => age(s) < 8 ? 'nanny' : s.family.royal ? 'footman' : 'butler';
    HL.ORDERS = {
        treat: { icon: '🍪', name: 'Bring me a treat', min: 3 },
        room: { icon: '🧹', name: 'Clean my room', min: 3 },
        toy: { icon: '🎁', name: 'Buy me something', min: 4 },
        talk: { icon: '🫖', name: 'Just talk with them', min: 4 },
        drive: { icon: '🚗', name: 'Drive me anywhere I want', min: 6 },
        homework: { icon: '📝', name: 'Do my homework', min: 7 },
        party: { icon: '🎉', name: 'Throw me a party', min: 8 },
        cover: { icon: '🤫', name: 'Cover for me tonight', min: 10 }
    };
    HL.staffLeft = (s) => 3 - (s.monthly.staff || 0);
    HL.order = (s, id) => {
        const x = HL.ORDERS[id], k = s.kid; if (!x || !HL.hasStaff(s)) return false;
        const st = HL.staff(s), who = st.name, role = HL.staffRole(s);
        if (st.gone && s.month < st.gone) return fail('Nobody\'s here', `${who} quit. The agency is sending someone new soon.`);
        if (age(s) < x.min) return fail('Not yet', `Ages ${x.min}+.`);
        if (HL.staffLeft(s) <= 0) return fail('Day off', `${who} is off duty until next month.`);
        s.monthly.staff = (s.monthly.staff || 0) + 1;
        const bossy = st.manner === 'bossy', boost = bossy ? 1.3 : 1;
        if (id === 'talk') { st.loyalty = U.clamp(st.loyalty + 6, 0, 100); G.adjust(s, 'happiness', 3); return say(`🫖 Tea with ${who}`, U.pick([`${who} has worked for the family for 30 years. ${U.pf(HL.staffPro(who), '{They}')} told you what your ${alive(s.family)[0] ? alive(s.family)[0].role.toLowerCase() : 'parent'} was like at your age.`, `${who} taught you to fold a napkin into a swan and asked how you were really doing.`, U.pf(HL.staffPro(who), `You asked ${who} about {their} own kids. {Their} face lit up.`)])); }
        st.loyalty = U.clamp(st.loyalty + (bossy ? -4 : 1), 0, 100);
        if (st.loyalty < 25 && U.chance(0.3)) { F.adjustBond(s, -3); return say(`😤 ${who} had enough`, `${who} told your parents how you've been treating the staff. (-bond; try asking nicely, or just talking with ${U.pf(HL.staffPro(who), '{them}')}.)`, 'bad'); }
        if (st.loyalty <= 5) { st.gone = s.month + 2; st.loyalty = 70; const old = who; st.name = U.pick(STAFF_NAMES.filter(n => n !== old)); return say(`🚪 ${old} quit`, `${old} handed in ${U.pf(HL.staffPro(old), '{their}')} notice. "I've served three generations of this family. I won't be spoken to like that." A new ${role} arrives in 2 months.`, 'bad'); }
        const sir = bossy ? '' : ' (you said please)';
        if (id === 'treat') { G.adjust(s, 'happiness', Math.round(4 * boost)); return say(`🍪 Right away`, `${who} appeared with warm cookies on a silver tray${sir}.`); }
        if (id === 'room') { G.adjust(s, 'happiness', 1); F.adjustBond(s, 1); return say('🧹 Spotless', `Your room has never been cleaner. Your parents think you did it.`); }
        if (id === 'toy') {
            const opts = Object.keys(KL.KID_SHOP).filter(g => !KL.buyBlock(s, g) && !KL.KID_SHOP[g].repeat);
            if (!opts.length) return say('🎁 You have everything', `${who} looked around your room and gently pointed out that you have everything.`, 'info');
            const g = U.pick(opts), item = KL.KID_SHOP[g]; k.gear.push(g); BG.family.spend(s.family, item.cost); G.adjust(s, 'happiness', Math.round((item.happy || 5) * boost)); if (item.pop) pop(s, item.pop);
            return say(`${item.icon} Delivered`, `A ${item.name.toLowerCase()} arrived by courier that afternoon. Your parents' card paid ${$(item.cost)} and nobody noticed.`);
        }
        if (id === 'drive') { pop(s, Math.round(2 * boost)); G.adjust(s, 'happiness', 3); return say('🚗 The chauffeur', U.pick(['You arrived at school in the Rolls. Everyone stared.', 'Drive-thru, the beach, the mall, then home. In that order.', 'You and your friends in the back of the town car, music up.'])); }
        if (id === 'homework') {
            if (U.chance(0.15)) { if (k.gpa) k.gpa = U.clamp(k.gpa - 0.2, 0, 4); CH.caught(s, 'having the butler do your homework'); return say('📝 The handwriting', `Your teacher noticed the homework was in beautiful fountain-pen cursive. Busted.`, 'bad'); }
            if (k.gpa) k.gpa = U.clamp(k.gpa + 0.06, 0, 4); sk(s, 'smarts', -0.4);
            return say('📝 Done', `${who} finished your homework in twenty minutes. Your grades went up. You didn't learn anything.`, 'info');
        }
        if (id === 'party') { const cost = Math.round(U.rand(10000, 80000) / 1000) * 1000; BG.family.spend(s.family, cost); pop(s, Math.round(7 * boost)); G.adjust(s, 'happiness', 6); return say('🎉 The party of the year', `A DJ, a chocolate fountain and a petting zoo (${$(cost)}, on the family). Your whole grade came.`); }
        k.alibi = true;
        return say('🤫 Covered', `${who} nodded. If anyone asks, you were home all night. (Your next getting-caught is likely covered.)`, 'info');
    };
    HL.toggleManner = (s) => { const st = HL.staff(s); st.manner = st.manner === 'bossy' ? 'polite' : 'bossy'; return true; };
    // The butler's alibi, and royal scandals, when you get busted.
    const busted = KL.busted;
    KL.busted = (s, c, extra = '') => {
        const k = s.kid;
        if (k && k.alibi) { k.alibi = false; if (U.chance(0.7)) return say('🤫 Covered for', `${extra} ${HL.staff(s).name} swore to the police and your parents that you were home all evening. Nobody questioned it.`, 'info'); }
        const out = busted(s, c, extra);
        if (HL.isRoyal(s)) { s.royalty.scandals++; HL.approve(s, -8); G.note('📰 Palace scandal', 'The palace "does not comment on private matters." Every newspaper did. (-approval)', 'bad'); }
        return out;
    };
    // Royals and celebrities count as very privileged.
    const privilege = KL.privilege;
    KL.privilege = (s) => { const p = privilege(s); if (!s.family || s.stage === 'adult') return p; return s.family.royal ? 3 : s.family.celeb ? Math.max(p, 2) : p; };
    const privText = KL.privilegeText;
    KL.privilegeText = (s) => s.family && s.family.royal && s.stage !== 'adult' ? '👑 You\'re royal: the palace lawyers and the royal physicians are always on call. You are basically untouchable, but the press sees everything (scandals cost approval).' : privText(s);

    // ---- Birth: a small chance (or the dev setting) of a famous or royal family ----------------------
    const initFamily = KL.initFamily;
    KL.initFamily = (s, o = {}) => {
        initFamily(s, o);
        if (!s.family) return;
        // Random: only families that are already rich (so the story you were just told still fits).
        const br = s.family.bracket;
        const sp = o.special && o.special !== 'none' ? o.special : o.special === 'none' ? '' : br === 'dynasty' && U.chance(0.04) ? 'royal' : ['wealthy', 'dynasty'].includes(br) && U.chance(0.06) ? 'celeb' : '';
        if (sp === 'royal') HL.makeRoyal(s);
        else if (sp === 'celeb') HL.makeCeleb(s);
        if (s.kid && HL.superstar(s)) s.kid.popularity = Math.max(s.kid.popularity, 85);
        if (sp && s.family.allowance) s.family.allowance = Math.max(2, Math.round(KL.kidMoneyBase(s)));
        if (sp && s.family.royal) G.note(`👑 Born royal`, `You were born ${HL.style(s)}, of the House of ${s.family.royal.house}. ${HL.position(s) === 1 ? 'You are first in line to the throne.' : `You're #${HL.position(s)} in line to the throne.`}`, 'good');
        if (sp === 'celeb') { const p = HL.celebParent(s); G.note(`🌟 Born famous`, `Your ${p.role.toLowerCase()} is ${s.family.celeb.stage}, the ${HL.FIELDS[s.family.celeb.field].job.toLowerCase()}. The first photo of you sold for six figures.`, 'good'); }
    };

    // A dev-picked famous or royal family is rich from the start (so the opening story matches).
    const make = F.make;
    F.make = (s, o = {}) => make(s, o.special === 'royal' ? { ...o, bracket: 'dynasty' } : o.special === 'celeb' && !['wealthy', 'dynasty'].includes(o.bracket) ? { ...o, bracket: U.chance(0.6) ? 'wealthy' : 'dynasty' } : o);

    // ---- Status at school: who your family is follows you into the hallway --------------------------------
    // School type: public, private, elite (old-money academies), or palace tutors.
    HL.SCHOOL_TYPES = { public: 'Public school', private: 'Private school', elite: 'Elite private academy', palace: 'Palace tutors' };
    HL.schoolType = (s) => {
        const k = s.kid, f = s.family; if (!k) return 'public';
        if (!k.schoolType) { const b = f ? f.bracket : 'working'; k.schoolType = f && (f.royal || f.billionaire) ? 'elite' : b === 'dynasty' ? (U.chance(0.85) ? 'elite' : 'private') : b === 'wealthy' ? U.pick(['elite', 'elite', 'private', 'public']) : b === 'upper' ? U.pick(['private', 'public', 'public']) : 'public'; }
        return k.schoolType;
    };
    HL.superstar = (s) => !!(s.family && (s.family.royal || s.family.celeb || s.family.billionaire));
    // How much your family's status lifts (or sinks) you, compared with the other kids' families.
    HL.statusBonus = (s) => {
        const f = s.family; if (!f || !s.kid) return 0;
        if (HL.superstar(s)) return 30;
        const st = HL.schoolType(s), b = f.bracket;
        if (b === 'dynasty') return { public: 22, private: 16, elite: 8, palace: 0 }[st];
        if (b === 'wealthy') return { public: 16, private: 9, elite: -4, palace: 0 }[st];   // at an elite academy you're "new money"
        if (b === 'upper') return { public: 5, private: 0, elite: -8, palace: 0 }[st];
        return st === 'elite' ? -10 : st === 'private' ? -4 : 0;                         // scholarship kids among the rich
    };
    HL.statusText = (s) => {
        const f = s.family, st = HL.schoolType(s), b = f ? f.bracket : '';
        if (f && f.royal) return 'You\'re royalty. Everyone wants to sit with you; nobody knows how to act normal around you.';
        if (f && f.celeb) return 'Your parent is famous. Everyone wants to be your friend (and get a selfie with your parent).';
        if (f && f.billionaire) return 'Your family is billionaire-rich, the top of every ladder. Kids at any school know your last name.';
        if (st === 'elite') return b === 'dynasty' ? 'Old money at an old-money academy: you\'re in the inner circle, but so is everyone at your table.' : b === 'wealthy' ? 'Everyone here is rich, and they rank by whose family is richer and older. You\'re "new money" to the inner circle.' : 'You\'re one of the few kids here who isn\'t rich, and the cliques make sure you know it.';
        if (st === 'private') return ['wealthy', 'dynasty'].includes(b) ? 'At a regular private school, your family\'s money puts you near the top.' : 'A private school with a mix of families.';
        return ['wealthy', 'dynasty'].includes(b) ? 'At a public school, being a millionaire\'s kid makes you stand out. Most kids are impressed, a few resent it.' : ['upper'].includes(b) ? 'Comfortable family at a public school: no one cares much.' : 'An ordinary school, where nobody\'s family is a big deal.';
    };
    const chTick = CH.tick;
    CH.tick = (s, ...r) => { const out = chTick(s, ...r); try { if (s.kid && KL.schoolStage(age(s))) { const b = HL.statusBonus(s); s.kid.popularity = U.clamp(s.kid.popularity + b * 0.08, 0, 100); if (HL.superstar(s) && s.kid.popularity < 90) s.kid.popularity += (90 - s.kid.popularity) * 0.5; } HL.parentJobTick(s); } catch (e) { console.warn('status', e); } return out; };
    const school = V.school;
    V.school = (s) => { const h = school(s); if (!s.kid || !KL.schoolStage(age(s))) return h; return h + card('🏫 Your school\'s social ladder', `<p><b>${HL.SCHOOL_TYPES[HL.schoolType(s)]}</b>. ${esc(HL.statusText(s))}</p><small>Family status ${HL.statusBonus(s) >= 0 ? 'boosts' : 'costs'} your popularity (${HL.statusBonus(s) >= 0 ? '+' : ''}${HL.statusBonus(s)} on where it settles).</small>`); };

    // ---- Your parents' jobs show up in your life -------------------------------------------------------
    // [keywords, lines]: each line [text, happiness, bond, skill?]
    HL.JOB_STORIES = [
        [/surgeon|doctor|dentist|pharmac|nurs|health aide/i, [['{p} came home after a 14-hour shift and fell asleep at dinner.', -1, 1], ['{p} let you try on real scrubs and a stethoscope. You heard your own heart.', 4, 3, 'smarts'], ['{p} saved someone\'s life today. You could tell from {their} face.', 3, 2], ['{p} got called in on your birthday. Again.', -4, -2]]],
        [/teacher|professor/i, [['{p} graded papers at the kitchen table while you did homework. Solidarity.', 2, 2, 'smarts'], ['A kid at school said {p} is their favorite teacher. You felt weirdly proud.', 3, 2], ['{p} is a teacher, so summer means family road trips.', 5, 3]]],
        [/lawyer|law firm|judge/i, [['{p} won a big case and took everyone out for steak.', 4, 2], ['{p} cross-examined you about who ate the last cookie. You cracked.', 2, 1], ['{p} worked through the whole weekend on a trial.', -2, -1]]],
        [/police|officer/i, [['{p} came to school career day in uniform. Everyone thought it was cool.', 4, 2], ['{p} had a scary night at work. Everyone hugged a little longer.', -2, 3]]],
        [/electric|mechanic|construction|plumb|truck|driver|warehouse/i, [['{p} let you help fix the car. You passed the wrenches like a pro.', 3, 3, 'drive'], ['{p} came home sore and quiet. You brought {them} an ice pack.', -1, 3], ['{p} pointed at a building downtown: "I helped build that."', 3, 2]]],
        [/cook|chef|dishwasher/i, [['{p} brought home leftovers from the restaurant. Best dinner of the week.', 4, 2], ['{p} taught you to flip a pancake one-handed.', 3, 3, 'creative']]],
        [/engineer|software|it support|developer/i, [['{p} showed you how to make a website. It said "HELLO" in giant letters.', 3, 2, 'smarts'], ['{p} was on call all weekend because "the servers are down."', -2, -1]]],
        [/cashier|retail|sales|marketing/i, [['{p} got employee of the month. You made {them} a card.', 3, 3], ['{p} worked a double shift on the holiday.', -2, -1]]],
        [/accountant|hedge fund|private equity|banker|vp|founder|chair|developer|fortune|philanthrop|magnate|empire/i, [['{p} was on a call with Tokyo at breakfast. And London at dinner.', -1, -1], ['{p} took you to the office. People stood up when you walked in.', 3, 2, 'business'], ['{p} explained compound interest with a jar of jelly beans.', 2, 2, 'business'], ['{p} closed a huge deal and the family flew somewhere sunny.', 6, 2]]],
        [/between jobs/i, [['{p} has been looking for work all month. Dinner is quieter.', -3, 1], ['{p} got a callback for an interview! Everyone held their breath.', 2, 2]]]
    ];
    HL.CELEB_STORIES = {
        actor: ['You visited {p} on set and the director let you yell "Action!"', '{p}\'s new movie opened at number one. Your classmates saw it twice.', '{p} was filming abroad for three months. Video calls aren\'t the same.', 'A fan cried when they met {p} at the grocery store. {p} hugged them.'],
        director: ['You sat in {p}\'s chair on set. Everyone pretended to take orders from you.', '{p}\'s film got booed at a festival. Home was quiet for a week.', 'A famous actor came over for dinner to talk about {p}\'s next script.'],
        pop: ['You watched {p}\'s stadium show from side-stage. 60,000 people sang along.', '{p} wrote a song about you. It\'s on the radio. You\'re mortified and thrilled.', '{p} left for a world tour. Eight months.', 'Fans camped outside your gate after {p}\'s new single dropped.'],
        rock: ['{p} let you play the drums at soundcheck. Loud.', '{p}\'s old band reunited. Your house is full of aging rockers.', '{p} came home from tour with a tattoo of your name.'],
        athlete: ['Courtside seats for {p}\'s game. {p} pointed at you after a dunk.', '{p} got injured in the playoffs. The whole city was worried.', 'Kids at school wear jerseys with your last name on them.', '{p} lost the final. You hugged {them} in the locker room.'],
        host: ['{p} had you on the show for "bring your kid to work day." You froze on live TV.', '{p} interviewed a president today and came home and did the dishes.', 'Your face was on {p}\'s show for 3 seconds. Everyone at school saw.'],
        chef: ['{p} let you plate dishes in the restaurant kitchen. A critic ate your sauce.', '{p}\'s new restaurant got a terrible review. Ouch.', '{p} cooked for a famous singer and you got to taste-test.'],
        model: ['You went to fashion week with {p}. You sat front row in sneakers.', '{p}\'s face is on a billboard downtown. Your friends take selfies with it.', '{p} jetted off to a shoot in Paris. Again.']
    };
    HL.ROYAL_STORIES = ['{p} opened parliament in a crown that weighs as much as a bowling ball. You watched from the gallery.', '{p} hosted a state banquet. You sat next to a foreign president who loved dinosaurs.', '{p} gave a speech on TV. Your whole class watched it at school.', 'Protesters outside the palace shouted about {p}\'s budget. You watched from the window.', '{p} came home from a royal tour with presents from twelve countries.', 'You stood next to {p} on the balcony for the national parade. Fighter jets flew over.', '{p} had to miss your school play for a state funeral. You understood. Mostly.'];
    HL.parentJobTick = (s) => {
        const f = s.family; if (!f || !s.kid || age(s) < 3) return;
        const ps = alive(f).filter(p => p.job); if (!ps.length) return;
        const special = f.royal || f.celeb;
        if (!U.chance(special ? 0.12 : 0.05)) return;
        const pick = (arr) => U.pick(arr);
        if (f.royal && U.chance(0.6)) { const p = ps.find(x => x.monarch || x.heir) || ps[0]; const t = U.pf(p, pick(HL.ROYAL_STORIES).replace(/\{p\}/g, `${p.role}`)); G.adjust(s, 'happiness', t.includes('miss') || t.includes('Protesters') ? -2 : 3); F.adjustBond(s, 1); return G.note('👑 Your parent\'s job', t, 'info'); }
        if (f.celeb && U.chance(0.7)) { const p = HL.celebParent(s); if (p && p.alive) { const t = U.pf(p, pick(HL.CELEB_STORIES[f.celeb.field] || HL.CELEB_STORIES.actor).replace(/\{p\}/g, p.role)), sad = /tour\.|abroad|Eight months|Again\.|terrible|booed|injured|lost|Ouch/.test(t); G.adjust(s, 'happiness', sad ? -3 : 4); F.adjustBond(s, sad ? -1 : 2); if (/class|school|Kids/.test(t)) pop(s, 2); return G.note(`${HL.FIELDS[f.celeb.field].icon} ${p.role}'s world`, t, sad ? 'bad' : 'good'); } }
        const p = pick(ps), set = HL.JOB_STORIES.find(([re]) => re.test(p.job));
        const [text, h, b, skill] = set ? pick(set[1]) : pick([['{p} told funny stories about a coworker at dinner.', 2, 2], ['{p} had a rough day at work and needed a quiet evening.', -1, 1], ['{p} got a small raise! Pizza night.', 4, 2]]);
        G.adjust(s, 'happiness', h); F.adjustBond(s, b); if (skill) sk(s, skill, 0.8);
        G.note(`💼 ${p.role} at work (${p.job.toLowerCase()})`, U.pf(p, text.replace(/\{p\}/g, p.role)), h < 0 ? 'bad' : 'info');
    };

    // ---- Monthly hooks -----------------------------------------------------------------------------------
    const ftick = F.tick;
    F.tick = (s, ...r) => { const out = ftick(s, ...r); try { HL.royalTick(s); HL.celebTick(s); } catch (e) { console.warn('highlife tick', e); } return out; };
    const becomeAdult = CH.becomeAdult;
    CH.becomeAdult = (s, o) => {
        const out = becomeAdult(s, o);
        if (HL.isRoyal(s)) G.note('🎆 Coming of age', `A royal ball for your 18th: 600 guests, fireworks over ${HL.realmShort(s)}. You're a working royal now (Home tab).`, 'good');
        else if (s.family && s.family.celeb) G.note('🌟 Nepo baby', `Every agent in town wants to sign ${s.family.celeb.stage}'s kid. Your fame comes with you.`, 'info');
        return out;
    };

    // ======================================================================================================
    // Screens
    // ======================================================================================================
    const rows = (list) => `<div class="shop">${list.join('')}</div>`;
    const row = (icon, name, sub, button) => `<div class="shop-item"><div class="shop-icon">${icon}</div><div class="shop-info"><strong>${name}</strong>${sub ? `<small>${sub}</small>` : ''}</div><div class="col">${button}</div></div>`;
    HL.staffCard = (s) => {
        if (!HL.hasStaff(s) || age(s) < 3) return '';
        const st = HL.staff(s), role = HL.staffRole(s), away = st.gone && s.month < st.gone;
        const list = Object.entries(HL.ORDERS).filter(([, x]) => age(s) >= x.min).map(([id, x]) => row(x.icon, esc(x.name), '', btn('hl-order', 'Ask', { arg: id, small: true, disabled: away || HL.staffLeft(s) <= 0 })));
        return card(`🛎️ Your ${role}, ${esc(st.name)}`, away ? `<p class="muted">${esc(st.name)} quit. A new ${role} starts next month or the one after.</p>` : `<p>At your beck and call: ${HL.staffLeft(s)} request${HL.staffLeft(s) === 1 ? '' : 's'} left this month (they don't use your moves).</p>
            <label>Loyalty <b>${Math.round(st.loyalty)}</b></label>${meter(st.loyalty, { tone: st.loyalty < 30 ? 'bad' : 'good' })}
            <div class="row">${btn('hl-manner', st.manner === 'bossy' ? '😤 Bossy (bigger results, loyalty drops)' : '🙏 Asking nicely (loyalty grows)', { small: true, kind: 'ghost' })}</div>
            ${rows(list)}<small>Treat them badly and they'll tell your parents, or quit.</small>`);
    };
    HL.spotCard = (s) => {
        const f = s.family; if (!f || !f.celeb || !kidStage(s)) return '';
        const p = HL.celebParent(s), fld = HL.FIELDS[f.celeb.field];
        const list = Object.entries(HL.SPOT).filter(([, x]) => age(s) >= x.min).map(([id, x]) => row(x.icon, esc(HL.spotName(s, id)), id === 'gig' ? (s.month - (s.kid.lastGig || -99) < 3 ? 'Next gig in a few months' : 'Paid; 15% is locked in a trust until 18') : '', btn('hl-spot', 'Go', { arg: id, small: true })));
        return card('🌟 Life in the spotlight', `<p>${p ? `Your ${esc(p.role.toLowerCase())} is <b>${esc(f.celeb.stage)}</b>, ${fld.icon} ${esc(fld.job.toLowerCase())}.` : ''} Your fame: <b>${Math.round(s.fame || 0)}</b>/100.</p>${rows(list)}`);
    };
    HL.royalKidCard = (s) => {
        if (!HL.isRoyal(s) || !kidStage(s)) return '';
        const ry = s.royalty, pos = HL.position(s);
        const list = Object.entries(HL.ROYAL_KID).filter(([, x]) => age(s) >= x.min).map(([id, x]) => row(x.icon, esc(x.name), id === 'tour' && s.month - ry.lastTour < 12 ? 'Done this year' : id === 'sneak' ? 'Big fun; the press might catch you' : '', btn('hl-royal', 'Go', { arg: id, small: true })));
        return card(`👑 ${esc(HL.style(s))}`, `<p>House of ${esc(s.family.royal.house)} · ${ry.monarch ? `<b>You reign</b>${ry.regent ? ' (a regent rules until you turn 18)' : ''}` : `<b>#${pos}</b> in line to the throne`} · Monarch: ${esc(HL.monarchName(s))}</p>
            <label>Public approval <b>${Math.round(ry.approval)}</b> (${HL.approvalLabel(ry.approval)})</label>${meter(ry.approval, { tone: ry.approval < 30 ? 'bad' : 'good' })}${rows(list)}`);
    };
    HL.crownCard = (s) => {
        if (!s.royalty || kidStage(s) || !s.family || !s.family.royal) return '';
        const ry = s.royalty;
        if (ry.abolished) return card('🏛️ Former royal', `<p>${esc(HL.realmShort(s))} is a republic now. You're just ${esc(s.player.first)} ${esc(s.player.last)} (with a very large private fortune).</p>`);
        const pos = HL.position(s), g = HL.grant(s);
        const acts = Object.entries(HL.ADULT).filter(([, x]) => x.who === 'all' || (ry.monarch && !ry.regent)).map(([id, x]) => row(x.icon, esc(x.name), '', btn('hl-crown', 'Do it', { arg: id, small: true, disabled: ry.stepped || (s.monthly.royal || 0) >= 3 })));
        const line = HL.line(s).slice(0, 4).map((x, i) => `${i + 1}. ${esc(HL.lineText(s, x, i))}${x.kind === 'me' ? ' (you)' : ''}`).join(' · ');
        return card(`👑 ${esc(HL.style(s))}`, `<p>House of ${esc(s.family.royal.house)} · ${ry.monarch ? '<b>You reign.</b>' : ry.abdicated ? 'You abdicated.' : `<b>#${pos}</b> in line · Monarch: ${esc(HL.monarchName(s))}`}${g ? ` · ${ry.monarch ? 'Sovereign' : 'Royal'} grant: <b>${$(g)}/mo</b>` : ry.stepped ? ' · No grant (stepped back)' : ' · No grant (approval under 25)'}</p>
            <label>Public approval <b>${Math.round(ry.approval)}</b> (${HL.approvalLabel(ry.approval)})</label>${meter(ry.approval, { tone: ry.approval < 30 ? 'bad' : 'good' })}
            ${ry.monarch && ry.approval < 20 ? '<p class="neg">Approval this low for 6 months can bring a referendum on abolishing the monarchy.</p>' : ''}
            ${line ? `<small>Line of succession: ${line}</small>` : ''}${rows(acts)}
            <div class="row wrap">${ry.monarch ? btn('hl-abdicate', '👑 Abdicate', { kind: 'ghost', small: true }) : ry.abdicated ? '' : btn('hl-step', ry.stepped ? '🎗️ Return to royal duties' : '🚪 Step back from royal life', { kind: 'ghost', small: true })}</div>
            <small>Up to 3 duties a month. Working royals lose a little approval in months with no duties. Heir lessons as a kid make your speeches land.</small>`);
    };
    HL.familyCard = (s) => {
        const f = s.family; if (!f) return '';
        if (f.royal) {
            const line = HL.line(s).map((x, i) => `<li>${i + 1}. ${esc(HL.lineText(s, x, i))}${x.kind === 'me' ? ' <b>(you)</b>' : x.kind === 'parent' ? ` (your ${esc(x.role.toLowerCase())})` : x.kind === 'child' ? ' (your child)' : ''}</li>`).join('');
            return card(`🏰 The House of ${esc(f.royal.house)}`, `<p>${esc(f.royal.realm)}. Monarch: <b>${esc(HL.monarchName(s))}</b>.</p>${line ? `<h4 class="sub">Line of succession</h4><ol class="plain">${line}</ol>` : ''}${(s.siblings || []).some(x => x.renounced) ? `<small>Stepped back: ${(s.siblings || []).filter(x => x.renounced).map(x => esc(x.name)).join(', ')}.</small>` : ''}`);
        }
        if (f.celeb) { const p = HL.celebParent(s), fld = HL.FIELDS[f.celeb.field]; return card('🌟 A famous family', `<p>${p ? `Your ${esc(p.role.toLowerCase())}` : 'Your parent'} is <b>${esc(f.celeb.stage)}</b>, ${fld.icon} ${esc(fld.job.toLowerCase())}. Fame ${Math.round(f.celeb.fame)}/100${f.celeb.awards ? ` · ${f.celeb.awards} major award${f.celeb.awards > 1 ? 's' : ''} since you were born` : ''}.</p>`); }
        return '';
    };
    const afterFirst = (html, extra) => { if (!extra) return html; const i = html.indexOf('</section>'); return i < 0 ? html + extra : html.slice(0, i + 10) + extra + html.slice(i + 10); };
    const childHome = V.childHome;
    V.childHome = (s) => { const h = childHome(s); if (s.dead) return h; return afterFirst(h, HL.royalKidCard(s) + HL.spotCard(s) + HL.staffCard(s)); };
    const home = V.home;
    V.home = (s) => { const h = home(s); return !s.stage || s.stage === 'adult' ? afterFirst(h, HL.crownCard(s)) : h; };
    const family = V.family;
    V.family = (s) => { const fav = KL.favText ? KL.favText(s) : '', f = s.family, extra = [BG.parentmood && f ? `How your parents treat you: <b>${BG.parentmood.text(s)}</b>` : '', BG.parentmood && BG.parentmood.standing(s) === 'fav' ? '' : fav, f && f.solid && f.together ? '💍 Your parents\' marriage is rock solid.' : '', f && f.futureSibs === 'none' && s.stage !== 'adult' ? 'No more babies planned.' : ''].filter(Boolean); return family(s) + (extra.length && s.stage !== 'adult' ? card('🏡 Your place in the family', `<p>${extra.join(' ')}</p>`) : '') + HL.familyCard(s); };

    if (BG.actions && BG.actions.add) {
        const add = BG.actions.add;
        add('hl-order', (id) => HL.order(S(), id));
        add('hl-manner', () => HL.toggleManner(S()));
        add('hl-spot', (id) => HL.spot(S(), id));
        add('hl-royal', (id) => HL.royalKid(S(), id));
        add('hl-crown', (id) => HL.adultAct(S(), id));
        add('hl-step', async () => { const s = S(); if (s.royalty.stepped || await ui.confirm('Step back from royal life?', 'No more duties and no more royal grant. You keep your title and your place in line.', 'Step back')) HL.stepBack(s); });
        add('hl-abdicate', async () => { if (await ui.confirm('Abdicate the throne?', 'You give up the crown for good (your eldest child, if any, takes it) and the Sovereign grant with it. You keep your private fortune.', 'Abdicate', 'danger')) HL.abdicate(S()); });
    }
})(window.BG = window.BG || {});
