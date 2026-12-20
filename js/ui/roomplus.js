/* Your room and your stuff, as one inventory.
   - The kid shop (Work tab: bike, console, phone, instruments, cars...) and "Your room" are the same stuff now:
     what you buy in one shows up in the other, and the game console counts once.
   - When you grow up, your kid things come with you: instruments and cars join "Your stuff", the console
     becomes a home comfort.
   - Every object says what it does (happiness, stress, skills, looks...) or that it's just for fun.
   - A game console unlocks its own activities: play your games (and beat them), play with a friend or sibling,
     ranked matches online, streaming, tournaments, and buying new games. */
(function (BG) {
    const D = BG.data, U = BG.util, G = BG.game, V = BG.views, HS = BG.homestuff, KL = BG.kidlife, CH = BG.childhood, F = BG.family;
    const RP = BG.roomplus = {};
    const $ = U.money, esc = U.esc;
    const kid = (s) => s.stage && s.stage !== 'adult';
    const age = (s) => U.age(s.month, s);
    const say = (t, x, tone = 'good') => { G.note(t, x, tone); return true; };
    const fail = (t, x) => { G.note(t, x, 'bad'); return false; };
    const num = (n) => (n > 0 ? '+' : '') + (Math.round(n * 10) / 10);
    const row = (icon, name, sub, act = '', cls = '') => `<div class="shop-item ${cls}"><div class="shop-icon">${icon}</div><div class="shop-info"><strong>${name}</strong>${sub ? `<small>${sub}</small>` : ''}</div><div class="col">${act}</div></div>`;
    const join = (parts, fun) => parts.length ? parts.join(' · ') + (fun ? ' · 🎨 mostly for fun' : '') : '🎨 Just for fun (cosmetic)';

    // An adult version of the console, so a kid's console has somewhere to go.
    HS.COMFORTS.console = { icon: '🎮', name: 'Game console', cost: 400, hap: 0.3, stress: -0.2, lines: ['You played "one quick match" before bed. It was not quick.', 'Couch, controller, snacks. A perfect Saturday.', 'You finally finished that game everyone talked about two years ago.'] };

    // ---- What things do ------------------------------------------------------------------------------------
    const CONSOLE_FX = 'unlocks 🎮 console activities';
    RP.fx = {
        room: (id, x) => join([
            '+4 happiness when you get it', '+0.2 happiness a month',
            x.smart && 'slowly raises smarts',
            id === 'console' && CONSOLE_FX
        ].filter(Boolean), !x.smart && id !== 'console'),
        kidbed: () => join(['+6 happiness when you get it', '+0.4 happiness a month (only your bed counts)'], true),
        gear: (id, x) => join([
            x.happy && `+${x.happy} happiness when you get it`,
            x.skill && `+${x.skill[1]} ${x.skill[0]} skill`,
            x.pop && `+${x.pop} popularity`,
            x.looks && `+${x.looks} looks`,
            x.social && `+${x.social} social`,
            id === 'phone' && 'a little more popular every month',
            x.instrument && 'unlocks 🎸 Practice (creative skill)',
            x.car && 'drive yourself (needs a license); comes with you as an adult',
            id === 'console' && CONSOLE_FX,
            x.instrument && 'comes with you as an adult',
            x.repeat && 'can buy again'
        ].filter(Boolean)),
        comfort: (id, c) => join([
            c.hap && `${num(c.hap)} happiness a month`,
            c.stress && `${num(c.stress)} stress a month`,
            c.wisdom && `${num(c.wisdom)} wisdom a month`,
            c.looks && 'slowly improves looks',
            c.defense && 'builds self-defense',
            'use it: +4 happiness, -3 stress (one home move)',
            c.social && 'using it: +3 social',
            c.music && 'using it: practice music',
            (id === 'console' || id === 'gaming') && CONSOLE_FX
        ].filter(Boolean)),
        bed: (b) => join([
            b.hap && `${num(b.hap)} happiness a month`,
            b.stress && `${num(b.stress)} stress a month`,
            b.upgrade && '+10 happiness now, slower happiness drain',
            b.prestige && 'sometimes +1 prestige'
        ].filter(Boolean)),
        stuff: (x) => {
            if (x.kind === 'art') return join(['value goes up and down with the art market', 'use it: +3 happiness, -2 stress']);
            const d = D.STUFF[x.type] || {};
            return join([
                d.happy && `${num(d.happy * 0.5)} happiness a month (first 2 years)`,
                d.image && `slowly raises public image`,
                d.looks && `+${d.looks} looks when bought`,
                d.upkeep && `${$(d.upkeep)}/mo upkeep`,
                x.kind === 'car' && 'cheaper commute; use it: a drive',
                x.kind === 'instrument' && 'use it: play (+happiness, -stress)',
                x.kind === 'jewelry' && 'use it: dress up',
                d.dep < 0 ? 'gains value over time' : d.dep ? 'loses value over time' : '',
                `worth about ${$(x.value || 0)}`
            ].filter(Boolean));
        }
    };

    // ---- One inventory ----------------------------------------------------------------------------------------
    const SHARED = ['console'];   // in both the kid shop and the room
    RP.sync = (s) => {
        if (!s || !s.kid || !Array.isArray(s.kid.gear)) return;
        s.room = s.room || [];
        for (const id of SHARED) {
            if (s.kid.gear.includes(id) && !s.room.includes(id)) s.room.push(id);
            if (s.room.includes(id) && !s.kid.gear.includes(id)) s.kid.gear.push(id);
        }
    };
    // Grown up: kid things move into adult life (once).
    const CARRY = {
        guitar: { type: 'guitar', kind: 'instrument', icon: '🎸', name: 'Guitar', value: 120 },
        keyboard: { type: 'keyboard', kind: 'instrument', icon: '🎹', name: 'Keyboard', value: 150 },
        drums: { type: 'drums', kind: 'instrument', icon: '🥁', name: 'Drum kit', value: 300 },
        violin: { type: 'violin', kind: 'instrument', icon: '🎻', name: 'Violin', value: 180 },
        beater: { type: 'usedcar', kind: 'car', icon: '🚙', name: 'Your first car (a beater)', value: 2200 },
        newcar: { type: 'usedcar', kind: 'car', icon: '🚗', name: 'The car your parents got you', value: 17000 }
    };
    RP.carry = (s) => {
        if (!s || kid(s) || s.gearMoved || !s.kid || !Array.isArray(s.kid.gear)) return;
        s.gearMoved = true;
        const moved = [];
        s.stuff = s.stuff || []; s.comforts = s.comforts || [];
        for (const id of new Set(s.kid.gear)) {
            const c = CARRY[id];
            if (c && !s.stuff.some(x => x.fromKid === id)) { s.stuff.push({ id: U.uid(), type: c.type, kind: c.kind, name: c.name, icon: c.icon, cost: c.value, value: c.value, bought: s.month, fromKid: id }); moved.push(c.name.toLowerCase()); if (c.kind === 'car') s.upgrades.car = true; }
        }
        if ((s.kid.gear.includes('console') || (s.room || []).includes('console')) && !s.comforts.includes('console') && !s.comforts.includes('gaming')) { s.comforts.push('console'); moved.push('your game console'); }
        if (moved.length && s.started) G.note('📦 Packed up your old room', `You took ${moved.length > 1 ? moved.slice(0, -1).join(', ') + ' and ' + moved[moved.length - 1] : moved[0]} with you. They're in "Your stuff" on the Home tab.`, 'info');
    };

    // ---- The game console ---------------------------------------------------------------------------------------
    RP.GAMES = {
        adventure: { icon: '🗡️', name: 'Open-world adventure', len: 6, hap: 5, stress: -4, lines: ['You climbed a mountain just because you could see it. The view was worth it.', 'You got lost in a side quest for three hours. The main story can wait.'] },
        farm: { icon: '🌾', name: 'Cozy farming sim', len: 8, hap: 4, stress: -7, lines: ['You harvested pumpkins and married the blacksmith. A full life.', 'You reorganized your whole farm. Very soothing.'] },
        party: { icon: '🎉', name: 'Party game', len: 3, hap: 4, stress: -3, social: true, lines: ['A mini-game about penguins on ice. Everyone was screaming.', 'You won a round by pure luck. You claimed it was skill.'] },
        puzzle: { icon: '🧩', name: 'Puzzle game', len: 4, hap: 3, stress: -3, skill: 'smarts', lines: ['That one puzzle made sense at 1 a.m. and you yelled.', 'You solved a level in a way the designers definitely didn\'t intend.'] },
        rhythm: { icon: '🎵', name: 'Rhythm game', len: 4, hap: 4, stress: -3, skill: 'creative', lines: ['You full-comboed a song on hard. Your thumbs are tired.', 'You tapped along so long you started hearing beats in the dishwasher.'] },
        racing: { icon: '🏎️', name: 'Racing game', len: 4, hap: 4, stress: -2, ranked: true, lines: ['You took the last corner on two wheels and won by a bumper.', 'You drifted the whole mountain pass. Clean.'] },
        sports: { icon: '⚽', name: 'Sports game', len: 4, hap: 4, stress: -2, ranked: true, lines: ['You scored in the last minute with your favorite player.', 'You built a dynasty in career mode. Ten titles.'] },
        shooter: { icon: '🎯', name: 'Online shooter', len: 3, hap: 3, stress: 1, ranked: true, min: 13, lines: ['You clutched a 1-versus-3. Your team lost their minds.', 'A twelve-year-old destroyed you and said something rude.'] },
        rpg: { icon: '🐉', name: 'Epic fantasy RPG', len: 12, hap: 6, stress: -4, lines: ['You spent an hour on character creation. Worth it.', 'A side character died and you had to pause the game for a minute.'] },
        horror: { icon: '👻', name: 'Horror game', len: 4, hap: 3, stress: 2, min: 13, lines: ['You played with the lights off. You regret it. You will do it again.', 'Something moved in the corner of the screen and you threw the controller.'] }
    };
    RP.RANKS = ['🥉 Bronze', '🥈 Silver', '🥇 Gold', '💠 Platinum', '💎 Diamond', '👑 Champion', '🌟 Legend'];
    RP.GAME_COST = 60;
    RP.hasConsole = (s) => kid(s) ? !!(s.kid && ((s.kid.gear || []).includes('console') || (s.room || []).includes('console'))) : (s.comforts || []).some(c => c === 'console' || c === 'gaming');
    RP.gamer = (s) => {
        const g = s.gamer = s.gamer || { skill: 10, pts: 0, rank: 0, wins: 0, losses: 0, library: ['adventure', 'party'], progress: {}, beaten: [], followers: 0, earned: 0, streams: 0, best: 0 };
        g.progress = g.progress || {}; g.beaten = g.beaten || []; g.library = g.library || ['adventure', 'party'];
        return g;
    };
    const skillUp = (g, n) => { g.skill = U.clamp(g.skill + n * (1 - g.skill / 110), 0, 100); };
    // Uses a kid move, or one of an adult's home moves.
    const spend = (s) => {
        if (kid(s)) { if (CH.movesLeft(s) <= 0) return fail('Out of time', 'You\'ve used this month\'s moves. Next month!'); s.monthly.child = (s.monthly.child || 0) + 1; }
        else { const H = BG.housing; const max = H ? H.actsMax(s) : 3; if (((s.monthly && s.monthly.homeActs) || 0) >= max) return fail('⏳ That\'s enough for this month', 'You\'ve used your home moves this month.'); s.monthly.homeActs = (s.monthly.homeActs || 0) + 1; }
        s.monthly.gamed = (s.monthly.gamed || 0) + 1;
        return true;
    };
    const ksk = (s, k, n) => { if (s.kid && s.kid.skills && s.kid.skills[k] !== undefined && kid(s)) s.kid.skills[k] = U.clamp(s.kid.skills[k] + n * Math.pow(1 - s.kid.skills[k] / 100, 1.6), 0, 100); };
    // Kids who game a lot: parents notice.
    const overplay = (s) => {
        if (!kid(s) || (s.monthly.gamed || 0) < 3) return '';
        ksk(s, 'smarts', -0.6);
        if (!s.monthly.screenTalk && s.family && U.chance(0.4)) { s.monthly.screenTalk = 1; return ' Your parent came in and said the words: "screen time." (A little less homework got done this month.)'; }
        return ' (Homework is piling up.)';
    };

    RP.play = (s, id) => {
        if (!RP.hasConsole(s)) return false;
        const g = RP.gamer(s), x = RP.GAMES[id]; if (!x || !g.library.includes(id)) return false;
        if (!spend(s)) return false;
        skillUp(g, 0.8);
        G.adjust(s, 'happiness', x.hap); G.adjust(s, 'stress', x.stress);
        if (x.skill) ksk(s, x.skill, 1);
        let text = U.pick(x.lines);
        if (!g.beaten.includes(id)) {
            g.progress[id] = (g.progress[id] || 0) + 1;
            if (g.progress[id] >= x.len) { g.beaten.push(id); G.adjust(s, 'happiness', 8); text += ` 🏁 You beat the ${x.name.toLowerCase()}! The credits rolled and you just sat there. (+8 happiness)`; }
            else text += ` (${Math.round(g.progress[id] / x.len * 100)}% through)`;
        }
        return say(`${x.icon} ${x.name}`, `${text} (+${x.hap} happiness${x.stress ? `, ${num(x.stress)} stress` : ''}${x.skill ? `, +${x.skill}` : ''})${overplay(s)}`);
    };
    // Co-op with a friend or sibling.
    RP.coop = (s) => {
        if (!RP.hasConsole(s)) return false;
        const friends = (kid(s) ? (s.kid.friends || []) : (s.oldFriends || [])).filter(f => f.alive !== false && !f.away);
        const sibs = (s.siblings || []).filter(x => (KL.sibAge ? KL.sibAge(s, x) : 8) >= 4 && x.alive !== false);
        const pool = [...friends.map(f => ['friend', f]), ...sibs.map(x => ['sib', x])];
        if (!pool.length) return fail('Nobody to play with', kid(s) ? 'Make a friend first (Friends card), or wait for a sibling to be old enough.' : 'Reconnect with an old friend first.');
        if (!spend(s)) return false;
        const g = RP.gamer(s), [kind, p] = U.pick(pool), party = g.library.includes('party');
        p.close = U.clamp((p.close || 50) + (party ? 7 : 5), 0, 100);
        G.adjust(s, 'happiness', 6); G.adjust(s, 'socialLife', 5); G.adjust(s, 'stress', -3); skillUp(g, 1);
        const name = esc(p.name);
        const lines = kind === 'sib'
            ? [`You and ${name} played until your parent yelled "LIGHTS OUT" twice.`, `${name} kept losing and accused you of cheating. You were not cheating. (Mostly.)`, `A co-op level took you and ${name} two hours. You high-fived when it was done.`]
            : [`${name} came over and you played ${party ? 'party games' : 'co-op'} all afternoon. You laughed so hard you cried.`, `You and ${name} stayed up way too late on a co-op game.`, `${name} brought snacks. You brought the trash talk.`];
        return say(`🎮 Gaming with ${name}`, `${U.pick(lines)} (+6 happiness, +5 social, closer with ${name})${overplay(s)}`);
    };
    // Ranked online.
    RP.ranked = (s) => {
        if (!RP.hasConsole(s)) return false;
        if (age(s) < 10) return fail('Too young for online', 'Ranked play starts at 10.');
        const g = RP.gamer(s), games = g.library.filter(id => RP.GAMES[id].ranked && age(s) >= (RP.GAMES[id].min || 0));
        if (!games.length) return fail('No competitive games', 'Buy a racing, sports or shooter game first.');
        if (!spend(s)) return false;
        const x = RP.GAMES[U.pick(games)];
        const p = U.clamp(0.25 + g.skill / 200 - g.rank * 0.07 + ((s.persona || []).includes('competitive') ? 0.05 : 0), 0.12, 0.85);
        const win = U.chance(p);
        skillUp(g, win ? 0.8 : 1.2);
        let extra = '';
        if (win) { g.wins++; g.pts++; G.adjust(s, 'happiness', 5); if (g.pts >= 3 && g.rank < RP.RANKS.length - 1) { g.rank++; g.pts = 0; g.best = Math.max(g.best, g.rank); G.adjust(s, 'happiness', 6); extra = ` ⬆️ Ranked up to <b>${RP.RANKS[g.rank]}</b>! (+6 happiness)`; } }
        else { g.losses++; g.pts--; G.adjust(s, 'happiness', -2); G.adjust(s, 'stress', 3); if (g.pts <= -3 && g.rank > 0) { g.rank--; g.pts = 0; extra = ` ⬇️ Dropped to ${RP.RANKS[g.rank]}. Ouch.`; } }
        const line = win ? U.pick(['You carried your team. MVP.', 'A clean win. You didn\'t even sweat.', 'Won by a hair. Your heart is pounding.']) : U.pick(['Your teammate went AFK and you lost.', 'You got outplayed. You watched the replay three times.', 'So close. One more. (One more turned into four.)']);
        return say(`${x.icon} Ranked: ${win ? 'Victory' : 'Defeat'}`, `${line} ${RP.RANKS[g.rank]}, ${g.wins}-${g.losses}. (${win ? '+5 happiness' : '-2 happiness, +3 stress'}; odds were about ${Math.round(p * 100)}%)${extra}${overplay(s)}`, win ? 'good' : 'info');
    };
    // Streaming (13+). Followers grow with skill and rank; enough of them pays a little.
    RP.stream = (s) => {
        if (!RP.hasConsole(s)) return false;
        if (age(s) < 13) return fail('Too young to stream', 'Streaming starts at 13.');
        if (!spend(s)) return false;
        const g = RP.gamer(s); g.streams++;
        const gain = Math.max(0, Math.round((g.skill / 10 + g.rank * 4 + Math.sqrt(g.followers)) * U.rand(0.5, 1.8) * ((s.persona || []).includes('charismatic') ? 1.3 : 1)));
        g.followers += gain;
        const pay = g.followers >= 1000 ? Math.round(g.followers / 150 * U.rand(0.6, 1.4)) : 0;
        s.cash += pay; g.earned += pay;
        G.adjust(s, 'happiness', 3); skillUp(g, 0.6);
        const line = g.followers < 50 ? U.pick(['Three people watched. One of them was your aunt.', 'You talked to an empty chat for an hour. Still fun.']) : g.followers < 1000 ? U.pick(['Chat spammed emotes when you clutched a round.', 'Someone subscribed! You thanked them for five minutes.']) : U.pick(['A raid brought in hundreds of people mid-stream.', 'Your clip went around. New faces in chat all night.']);
        return say('📺 Streamed your gameplay', `${line} +${gain} followers (${U.compact ? U.compact(g.followers) : g.followers} total).${pay ? ` Tips and subs: ${$(pay)}.` : ' Money starts at 1,000 followers.'}${overplay(s)}`);
    };
    // Tournaments (13+, Gold or better).
    RP.tourney = (s) => {
        if (!RP.hasConsole(s)) return false;
        const g = RP.gamer(s);
        if (age(s) < 13) return fail('Too young', 'Tournaments start at 13.');
        if (g.rank < 2) return fail('Not ranked high enough', 'Reach 🥇 Gold in ranked to get invited.');
        if (s.cash < 20) return fail('Entry fee', 'Tournaments cost $20 to enter.');
        if (!spend(s)) return false;
        s.cash -= 20;
        const p = U.clamp(0.08 + g.skill / 300 + (g.rank - 2) * 0.07, 0.05, 0.6), prize = [0, 0, 100, 300, 800, 2500, 8000][g.rank];
        if (U.chance(p)) { s.cash += prize; g.earned += prize; g.followers += 50 * g.rank; G.adjust(s, 'happiness', 15); if (kid(s) && s.kid) s.kid.popularity = U.clamp(s.kid.popularity + 3, 0, 100); return say('🏆 Tournament champion!', `You won the whole bracket. Prize: ${$(prize)}, a trophy and a lot of new followers. (+15 happiness; odds were about ${Math.round(p * 100)}%)`); }
        const place = U.pick(['the quarterfinals', 'the semifinals', 'the first round', 'the grand final']);
        G.adjust(s, 'happiness', place === 'the grand final' ? 4 : -1); skillUp(g, 2);
        return say('🏟️ Tournament', `You went out in ${place}. ${place === 'the grand final' ? 'Second place! So close.' : 'You learned a lot.'} ($20 entry; win odds were about ${Math.round(p * 100)}%)`, 'info');
    };
    RP.buyGame = (s, id) => {
        const x = RP.GAMES[id], g = RP.gamer(s); if (!x || g.library.includes(id)) return false;
        if (x.min && age(s) < x.min) return fail('Rated for older players', `Ages ${x.min}+.`);
        const fam = HS.parentPays(s, RP.GAME_COST);
        if (!fam && s.cash < RP.GAME_COST) return fail('Not enough cash', `Games cost ${$(RP.GAME_COST)}.`);
        if (fam) F.spend(s.family, RP.GAME_COST); else s.cash -= RP.GAME_COST;
        g.library.push(id); G.adjust(s, 'happiness', 3);
        return say(`${x.icon} New game: ${x.name}`, `${fam ? 'Your family got it for you. ' : `${$(RP.GAME_COST)}. `}You read the case on the way home. (+3 happiness)`);
    };

    RP.consoleBox = (s) => {
        if (!RP.hasConsole(s)) return '';
        const { btn } = V.helpers, g = RP.gamer(s), a = age(s);
        const left = kid(s) ? CH.movesLeft(s) : (BG.housing ? BG.housing.actsMax(s) : 3) - ((s.monthly && s.monthly.homeActs) || 0), off = left <= 0;
        const lib = g.library.map(id => { const x = RP.GAMES[id]; const done = g.beaten.includes(id); return btn('rp-play', `${x.icon} ${x.name}${done ? ' ✓' : ` ${Math.round((g.progress[id] || 0) / x.len * 100)}%`}`, { arg: id, small: true, disabled: off || (x.min && a < x.min), title: `+${x.hap} happiness, ${num(x.stress)} stress${x.skill ? `, builds ${x.skill}` : ''}. ${done ? 'Beaten!' : `About ${x.len} sessions to beat (+8 happiness when you do).`}` }); }).join('');
        const store = Object.entries(RP.GAMES).filter(([id, x]) => !g.library.includes(id) && a >= (x.min || 0) - 2).map(([id, x]) => row(x.icon, esc(x.name), `${HS.parentPays(s, RP.GAME_COST) ? `${$(RP.GAME_COST)} · family pays` : $(RP.GAME_COST)} · +${x.hap} happiness when played${x.stress ? `, ${num(x.stress)} stress` : ''}${x.skill ? ` · builds ${x.skill}` : ''}${x.ranked ? ' · lets you play ranked' : ''}${x.social ? ' · better with friends' : ''}${x.min && a < x.min ? ` · ages ${x.min}+` : ''}`, btn('rp-buygame', 'Buy', { arg: id, small: true, disabled: (x.min && a < x.min) || (!HS.parentPays(s, RP.GAME_COST) && s.cash < RP.GAME_COST) }))).join('');
        const stats = `Skill ${Math.round(g.skill)}/100 · ${a >= 10 ? `${RP.RANKS[g.rank]} (${g.wins}-${g.losses})` : 'ranked at 10+'} · ${g.beaten.length} game${g.beaten.length === 1 ? '' : 's'} beaten${g.followers ? ` · 📺 ${U.compact ? U.compact(g.followers) : g.followers} followers` : ''}${g.earned ? ` · earned ${$(g.earned)}` : ''}`;
        return `<h4 class="sub">🎮 Your console <small>(each uses a ${kid(s) ? 'move' : 'home move'}; ${Math.max(0, left)} left)</small></h4>
            <p class="small muted">${stats}</p>
            <div class="row wrap">${lib}</div>
            <div class="row wrap">${btn('rp-coop', '👫 Play with a friend or sibling', { small: true, disabled: off, title: '+6 happiness, +5 social, closer to them (more with a party game)' })}
                ${btn('rp-ranked', '🏆 Ranked match', { small: true, disabled: off || a < 10, title: 'Win to climb ranks. Needs a racing, sports or shooter game. 10+' })}
                ${btn('rp-stream', '📺 Stream', { small: true, disabled: off || a < 13, title: 'Gain followers; tips and subs from 1,000 followers. 13+' })}
                ${btn('rp-tourney', '🏟️ Tournament ($20)', { small: true, disabled: off || a < 13 || g.rank < 2 || s.cash < 20, title: 'Prize money by rank. Needs Gold rank, 13+' })}</div>
            ${kid(s) ? '<small class="muted">Three or more console sessions in a month and homework starts slipping.</small>' : ''}
            ${store ? `<details class="club-details"><summary>🛒 Buy games</summary><div class="shop">${store}</div></details>` : ''}`;
    };

    // ---- Kid room card (replaces the old one: shows your shop things too, and what everything does) ----
    const kidRoom = (s) => {
        const { btn, card } = V.helpers, a = age(s), k = s.kid;
        if (a < 2) return '';
        RP.sync(s);
        const tag = (cost) => cost ? (HS.parentPays(s, cost) ? `${$(cost)} · family pays` : $(cost)) : '';
        const can = (cost) => HS.parentPays(s, cost) || s.cash >= cost;
        const bed = s.kidBed ? HS.KIDBEDS[s.kidBed] : null;
        const room = s.room || [];
        const ownedRoom = room.filter(id => HS.ROOM[id]).map(id => row(HS.ROOM[id].icon, esc(HS.ROOM[id].name), RP.fx.room(id, HS.ROOM[id]), '', 'owned')).join('');
        const gear = [...new Set((k.gear || []))].filter(id => KL.KID_SHOP[id] && !(SHARED.includes(id) && room.includes(id))).map(id => row(KL.KID_SHOP[id].icon, esc(KL.KID_SHOP[id].name), RP.fx.gear(id, KL.KID_SHOP[id]), '', 'owned')).join('');
        const bedRow = row(bed ? bed.icon : '🛏️', bed ? esc(bed.name) : 'A plain old bed', bed ? RP.fx.kidbed() : '🎨 Just a bed. A fun one adds a little happiness.', '', 'owned');
        const shop = Object.entries(HS.ROOM).filter(([id, x]) => a >= x.min && !room.includes(id)).map(([id, x]) => row(x.icon, esc(x.name), `${tag(x.cost)} · ${RP.fx.room(id, x)}`, btn('hs-buy', 'Get it', { arg: `room:${id}`, small: true, disabled: !can(x.cost) }))).join('');
        const beds = Object.entries(HS.KIDBEDS).filter(([id]) => id !== s.kidBed).map(([id, b]) => row(b.icon, esc(b.name), `${tag(b.cost)} · ${RP.fx.kidbed()}`, btn('hs-buy', 'Get it', { arg: `kidbed:${id}`, small: true, disabled: !can(b.cost) }))).join('');
        return card('🛏️ Your room', `<div class="shop">${bedRow}${ownedRoom}${gear}</div>
            ${!ownedRoom && !gear ? '<p class="small muted">Nothing on the walls yet.</p>' : ''}
            ${RP.consoleBox(s)}
            ${shop ? `<h4 class="sub">🛍️ For your room</h4><div class="shop">${shop}</div>` : ''}
            <details class="club-details"><summary>A new bed</summary><div class="shop">${beds}</div></details>
            <small class="muted">Bikes, phones, instruments and more are in the Work tab's "Stuff to buy". What you buy there shows up here.</small>`);
    };

    // ---- Adult card: shop rows with effects, a "what your things do" list, and the console ----
    const adultExtras = (s, html) => {
        const { btn } = V.helpers;
        const comfy = s.comforts || [];
        const shopRows = Object.entries(HS.COMFORTS).filter(([id]) => !comfy.includes(id) && !(id === 'console' && comfy.includes('gaming'))).map(([id, c]) => row(c.icon, esc(c.name), `${$(c.cost)} · ${RP.fx.comfort(id, c)}`, btn('hs-buy', 'Buy', { arg: `comfort:${id}`, small: true, disabled: s.cash < c.cost }))).join('');
        const sells = comfy.length ? `<div class="row wrap">${comfy.filter(id => HS.COMFORTS[id]).map(id => btn('hs-sell', `Sell ${HS.COMFORTS[id].name.toLowerCase()}`, { arg: id, small: true, kind: 'ghost' })).join('')}</div>` : '';
        html = html.replace(/<details class="club-details"><summary>Shop for your home<\/summary>[\s\S]*?<\/details>/, () => `<details class="club-details"><summary>Shop for your home</summary><div class="shop">${shopRows}</div>${sells}</details>`);
        const b = HS.bed(s), bd = HS.BEDS[b] || HS.BEDS.basic;
        // Bed upgrades as rows with what they do.
        const ups = Object.entries(HS.BEDS).filter(([, x]) => x.cost > (bd.cost || 0)).map(([id, x]) => row(x.icon, esc(x.name), `${$(x.cost)} · ${RP.fx.bed(x)}`, btn('hs-buy', 'Buy', { arg: `bed:${id}`, small: true, disabled: s.cash < x.cost }))).join('');
        html = html.replace(/(<h4 class="sub">🛏️ Bed<\/h4><p class="small">[\s\S]*?<\/p>)<div class="row wrap">[\s\S]*?<\/div>/, (m, head) => ups ? `${head}<details class="club-details"><summary>Upgrade your bed</summary><div class="shop">${ups}</div></details>` : head);
        const list = [row(bd.icon, esc(bd.name), RP.fx.bed(bd))]
            .concat(comfy.filter(id => HS.COMFORTS[id]).map(id => row(HS.COMFORTS[id].icon, esc(HS.COMFORTS[id].name), RP.fx.comfort(id, HS.COMFORTS[id]))))
            .concat((s.stuff || []).map(x => row(x.icon, esc(x.name), RP.fx.stuff(x))))
            .concat(['remote', 'mansion'].filter(id => s.upgrades && s.upgrades[id]).map(id => row(D.UPGRADES[id].icon, esc(D.UPGRADES[id].name), esc(D.UPGRADES[id].desc)))).join('');
        const extra = `<details class="club-details" open><summary>📋 What your things do</summary><div class="shop">${list}</div></details>${RP.consoleBox(s)}`;
        const i = html.lastIndexOf('</div></section>');
        return i < 0 ? html + extra : html.slice(0, i) + extra + html.slice(i);
    };
    const hsCard = HS.card;
    HS.card = (s) => {
        if (kid(s)) return kidRoom(s);
        RP.carry(s);
        const h = hsCard(s);
        return h ? adultExtras(s, h) : h;
    };
    // Keep both lists in step whenever something is bought.
    const hsBuy = HS.buy; HS.buy = (s, kind, id) => { const ok = hsBuy(s, kind, id); RP.sync(s); return ok; };
    if (KL) {
        const kb = KL.buy; KL.buy = (s, id) => { RP.sync(s); const ok = kb(s, id); RP.sync(s); return ok; };
        const ka = KL.askBuy; KL.askBuy = (s, id) => { RP.sync(s); const ok = ka(s, id); RP.sync(s); return ok; };
        KL.gearFx = (id) => KL.KID_SHOP[id] ? RP.fx.gear(id, KL.KID_SHOP[id]) : '';
    }
    if (CH && CH.becomeAdult) { const ba = CH.becomeAdult; CH.becomeAdult = (s, o) => { const out = ba(s, o); try { RP.sync(s); RP.carry(s); } catch (e) { console.error('roomplus', e); } return out; }; }
    if (BG.state && BG.state.fixups) BG.state.fixups.push((s) => { try { RP.sync(s); } catch (e) { } });

    if (BG.actions && BG.actions.add) {
        BG.actions.add('rp-play', (id) => RP.play(BG.state.current, id));
        BG.actions.add('rp-coop', () => RP.coop(BG.state.current));
        BG.actions.add('rp-ranked', () => RP.ranked(BG.state.current));
        BG.actions.add('rp-stream', () => RP.stream(BG.state.current));
        BG.actions.add('rp-tourney', () => RP.tourney(BG.state.current));
        BG.actions.add('rp-buygame', (id) => RP.buyGame(BG.state.current, id));
    }
})(window.BG);
