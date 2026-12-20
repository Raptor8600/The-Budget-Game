/* Sports as a career. Five sports, and each one climbs differently:
   - 🏀 Basketball: your scoring (points per game) over a season decides your role: G League → bench → rotation →
     starter → All-Star → MVP. Highlights can go viral. Pros usually leave college after one year.
   - ⚾ Baseball: a long minor-league ladder (Rookie ball → A → AA → AAA → the Majors). Every few months your batting
     average gets you called up or sent down, and slumps happen. Top high-school players can get drafted at 18.
   - 🏈 Football: the depth chart (practice squad → backup → starter → Pro Bowl → All-Pro) moves once a season.
     Injuries are common and careers are short. You need three years of college before the draft.
   - ⚽ Soccer: the academy route (try out at 13-16; no college needed), then transfers. Twice a year, in the
     transfer windows, good form brings offers from bigger clubs (reserve team → lower division → top flight →
     elite club). Bad form gets you sold down.
   - 🎾 Tennis: no team. You enter tournaments (entry fees and travel), earn ranking points and prize money, and
     your world ranking decides which tournaments you can play, up to the Grand Slams.
   Getting there: pick a sport from 10. In high school (14-17) make varsity, play, train, go to camps and make
   highlight tapes; that earns recruiting stars (0-5), and at 17 college offers (athletic scholarships). In
   college, play for your school and declare for the draft when you're eligible. As an adult (18-29) there are
   open tryouts, but they're very hard. Sports bring fame, endorsements for stars, and an early retirement. */
(function (BG) {
    const D = BG.data, U = BG.util, G = BG.game, V = BG.views, CH = BG.childhood, R = BG.rules;
    const SP = BG.sports = {};
    const $ = U.money, esc = U.esc;
    const age = (s) => U.age(s.month, s);
    const say = (t, x, tone = 'good') => { G.note(t, x, tone); return true; };
    const fail = (t, x) => { G.note(t, x, 'bad'); return false; };
    const moy = (s) => ((s.month % 12) + 12) % 12; // 0 = January

    SP.SPORTS = {
        basketball: {
            icon: '🏀', name: 'Basketball', pos: ['Point guard', 'Shooting guard', 'Small forward', 'Power forward', 'Center'],
            season: [9, 10, 11, 0, 1, 2, 3], ladder: ['🏟️ G League', '🪑 Bench', '🔁 Rotation player', '🏀 Starter', '⭐ All-Star', '👑 MVP'],
            pay: [4000, 90000, 180000, 600000, 1800000, 3500000], peak: 31, max: 39, draftYear: 1,
            drills: [['shoot', '🎯 Shooting drills'], ['handles', '🏀 Ball-handling'], ['jump', '🦘 Vertical training']],
            stat: (p) => `${(p * 0.3).toFixed(1)} PPG`, how: 'Your scoring over the season decides your role. Strong seasons move you up; weak ones send you to the bench.',
            special: ['bb-highlight', '🎥 Post a highlight reel', 'Fame and exposure. Could go viral.']
        },
        baseball: {
            icon: '⚾', name: 'Baseball', pos: ['Pitcher', 'Catcher', 'Shortstop', 'Center fielder', 'First baseman', 'Third baseman'],
            season: [3, 4, 5, 6, 7, 8], ladder: ['🧢 Rookie ball', '🅰️ Single-A', '🅰️ Double-A', '🅰️ Triple-A', '⚾ The Majors', '⭐ All-Star'],
            pay: [1500, 2200, 3000, 6000, 60000, 1500000], peak: 33, max: 41, draftYear: 3,
            drills: [['cage', '🎯 Batting cage reps'], ['film', '📹 Study pitchers on film'], ['field', '🧤 Fielding practice']],
            stat: (p) => `.${String(Math.round(180 + p * 1.6)).padStart(3, '0')} avg`, how: 'Every few months, your batting average gets you called up a level or sent down. Slumps happen to everyone.',
            special: ['bb-cage', '🌙 Extra cage work at night', 'Shakes off a slump (form up).']
        },
        football: {
            icon: '🏈', name: 'Football', pos: ['Quarterback', 'Running back', 'Wide receiver', 'Linebacker', 'Cornerback', 'Offensive lineman'],
            season: [8, 9, 10, 11, 0], ladder: ['📋 Practice squad', '🔁 Backup', '🏈 Starter', '🏅 Pro Bowl', '👑 All-Pro'],
            pay: [18000, 70000, 250000, 900000, 2000000], peak: 28, max: 36, draftYear: 3, injury: 0.06,
            drills: [['weights', '🏋️ Weight room'], ['playbook', '📋 Study the playbook'], ['speed', '💨 Speed work']],
            stat: (p) => `${Math.round(p * 1.2)} yds/game`, how: 'The depth chart changes once a season, based on how you played. Injuries are common; careers are short.',
            special: ['fb-recover', '🧊 Recovery & ice baths', 'Lower injury risk this month.']
        },
        soccer: {
            icon: '⚽', name: 'Soccer', pos: ['Goalkeeper', 'Center back', 'Fullback', 'Midfielder', 'Winger', 'Striker'],
            season: [7, 8, 9, 10, 11, 0, 1, 2, 3, 4], ladder: ['🎓 Academy', '🧢 Reserve team', '🏟️ Lower-division club', '⚽ Top-flight club', '🌍 Elite club'],
            pay: [1200, 3500, 15000, 150000, 1200000], peak: 31, max: 38, draftYear: 0,
            drills: [['freekick', '🎯 Free-kick practice'], ['touch', '⚽ First-touch drills'], ['fitness', '🏃 Fitness work']],
            stat: (p) => `form ${Math.round(p)}/100`, how: 'In the transfer windows (January and August), good form brings offers from bigger clubs. Bad form gets you sold down.',
            special: ['sc-agent', '🗣️ Agent: push for a move ($2,000)', 'Better odds of an offer next window.']
        },
        tennis: {
            icon: '🎾', name: 'Tennis', pos: ['Singles player'],
            season: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], ladder: ['🎾 Futures circuit', '🎾 Challenger tour', '🌐 The Tour', '🔝 Top 30', '🏆 Top 10', '👑 World #1'],
            pay: [800, 2500, 12000, 60000, 250000, 800000], peak: 30, max: 37, draftYear: 0,
            drills: [['serve', '🎯 Serve practice'], ['footwork', '👟 Footwork'], ['coach', '🧑‍🏫 A session with a top coach ($500)']],
            stat: (p) => `form ${Math.round(p)}/100`, how: 'Enter tournaments to earn ranking points and prize money. Your ranking decides which tournaments let you in. Points fade over time.',
            special: null
        }
    };
    SP.TOURNEYS = [
        { id: 'futures', name: 'Futures event', icon: '🎾', rank: 9999, fee: 300, pts: [5, 60], prize: [0, 3000], field: 35 },
        { id: 'challenger', name: 'Challenger', icon: '🎾', rank: 600, fee: 900, pts: [30, 200], prize: [1500, 20000], field: 55 },
        { id: 'tour', name: 'Tour event', icon: '🌐', rank: 150, fee: 2500, pts: [80, 600], prize: [10000, 300000], field: 70 },
        { id: 'slam', name: 'Grand Slam', icon: '🏆', rank: 100, fee: 5000, pts: [150, 2000], prize: [60000, 3000000], field: 80 }
    ];
    const CITIES = ['Bay City', 'Riverside', 'Lakeport', 'Summit', 'Harbor', 'Metro', 'Capital', 'Desert', 'Northfield', 'Granite'];
    const MASCOTS = { basketball: ['Hawks', 'Comets', 'Kings', 'Storm', 'Wolves'], baseball: ['Sox', 'Pilots', 'Grizzlies', 'Mariners', 'Barons'], football: ['Titans', 'Rams', 'Steel', 'Thunder', 'Outlaws'], soccer: ['FC', 'United', 'Athletic', 'City', 'Rovers'], tennis: [''] };
    SP.team = (id) => id === 'tennis' ? '' : id === 'soccer' ? `${U.pick(CITIES)} ${U.pick(MASCOTS.soccer)}` : `${U.pick(CITIES)} ${U.pick(MASCOTS[id])}`;
    SP.get = (s) => s.sport || null;
    SP.def = (s) => s.sport ? SP.SPORTS[s.sport.id] : null;
    SP.inSeason = (s) => { const d = SP.def(s); return d && d.season.includes(moy(s)); };
    SP.rankFromPts = (pts) => Math.max(1, Math.round(1500 * Math.exp(-pts / 900)));
    SP.tennisTier = (rank) => rank <= 1 ? 5 : rank <= 10 ? 4 : rank <= 30 ? 3 : rank <= 150 ? 2 : rank <= 600 ? 1 : 0;
    SP.athletic = (s) => (s.kid && s.kid.skills && s.kid.skills.athletic) || 30;

    // ---- Picking a sport ----
    SP.pick = (s, id) => {
        const d = SP.SPORTS[id]; if (!d) return false;
        if (s.sport && s.sport.id === id) return false;
        if (s.sport && ['pro'].includes(s.sport.stage)) return fail('You\'re a pro', 'Retire first.');
        const club = s.kid && s.kid.clubs && s.kid.clubs.includes(id) ? 10 : 0;
        const base = Math.round(SP.athletic(s) * 0.45 + club + U.randInt(0, 8));
        // Natural ceiling: most people top out somewhere solid; elite talent (90+) is about 1 in 50.
        const talent = s.sport && s.sport.talent ? s.sport.talent : Math.round(U.clamp(68 + U.gauss() * 10 + (SP.athletic(s) - 40) / 8, 40, 99));
        s.sport = { id, talent, pos: U.pick(d.pos), skill: U.clamp(base, 5, Math.min(70, talent)), form: 50, stage: age(s) >= 18 ? 'amateur' : 'youth', tier: 0, stars: 0, exposure: 0, perfs: [], seasonPerf: [], games: 0, fameAcc: 0, injured: 0, pts: 0, junior: 0, offers: null, best: 0 };
        G.adjust(s, 'happiness', 3);
        return say(`${d.icon} You picked ${d.name.toLowerCase()}`, `${d.how} Position: ${s.sport.pos.toLowerCase()}.`);
    };
    // Kid/college moves, or an adult's training sessions (3 a month, more with energy).
    SP.actsMax = (s) => 3 + (BG.energy ? BG.energy.half(s) : 0);
    const spend = (s) => {
        if (s.stage !== 'adult') { if (CH.movesLeft(s) <= 0) return fail('Out of time', 'Next month!'); s.monthly.child = (s.monthly.child || 0) + 1; return true; }
        if ((s.monthly.sportActs || 0) >= SP.actsMax(s)) return fail('Worn out', 'You\'ve trained as much as your body allows this month.');
        s.monthly.sportActs = (s.monthly.sportActs || 0) + 1; return true;
    };
    const skillUp = (sp, n, cap = 100) => { sp.skill = U.clamp(sp.skill + n * Math.pow(1 - sp.skill / 105, 1.3), 0, cap); };
    SP.cap = (s) => { const sp = s.sport; if (!sp) return 100; sp.talent = sp.talent || 75; return Math.min(sp.talent + 2, sp.stage === 'amateur' && !sp.everPro ? 82 : 100); };
    SP.ceiling = (sp) => sp.talent >= 90 ? '🌟 generational' : sp.talent >= 82 ? '⭐ high' : sp.talent >= 70 ? '👍 solid' : '🙂 limited'; // adults starting late top out lower
    SP.train = (s, drill) => {
        const sp = s.sport, d = SP.def(s); if (!sp || sp.stage === 'retired') return false;
        const dr = d.drills.find(x => x[0] === drill); if (!dr) return false;
        if (sp.injured > 0) return fail('Injured', 'Rest and rehab first.');
        if (drill === 'coach' && s.cash < 500) return fail('Not enough cash', 'A top coach costs $500 a session.');
        if (!spend(s)) return false;
        if (drill === 'coach') s.cash -= 500;
        const a = age(s), young = a < 22 ? 1.4 : a < 28 ? 1 : 0.6;
        skillUp(sp, (drill === 'coach' ? 3.2 : 2) * young, SP.cap(s));
        if (['film', 'playbook', 'touch'].includes(drill)) sp.form = U.clamp(sp.form + 6, 0, 100);
        if (s.kid && s.kid.skills && s.stage !== 'adult') s.kid.skills.athletic = U.clamp(s.kid.skills.athletic + 0.6, 0, 100);
        G.adjust(s, 'stress', -1);
        return say(`${dr[1]}`, `${U.pick(['You stayed after everyone else left.', 'Sore everywhere. Worth it.', 'Coach noticed. Coach notices everything.', 'Something clicked today.'])} (${d.name} skill ${Math.round(sp.skill)}/100)`);
    };

    // ---- One game/month of play ----
    const perf = (s) => { const sp = s.sport; return U.clamp(sp.skill * 0.8 + sp.form * 0.2 + U.gauss() * 11 - (sp.injured > 0 ? 25 : 0), 0, 100); };
    SP.playMonth = (s) => {
        const sp = s.sport, d = SP.def(s);
        if (sp.injured > 0) { sp.injured--; if (!sp.injured) G.note(`${d.icon} Cleared to play`, 'The doctors signed off. Back on the field.', 'good'); return; }
        const p = perf(s);
        sp.form = Math.round(sp.form * 0.65 + p * 0.35);
        sp.seasonPerf.push(p); sp.games++;
        if (d.injury && sp.stage !== 'youth' && U.chance(d.injury * (s.monthly.recover ? 0.4 : 1))) { sp.injured = U.randInt(1, 6); G.adjust(s, 'happiness', -6); G.note('🩹 Injured', `${U.pick(['A torn hamstring', 'A sprained knee', 'A concussion', 'A broken hand', 'A high ankle sprain'])}. Out about ${sp.injured} month${sp.injured > 1 ? 's' : ''}.`, 'bad'); }
        return p;
    };
    const avg = (a) => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0;
    // Promotions/demotions by sport.
    const moveTier = (s, to, why) => {
        const sp = s.sport, d = SP.def(s), up = to > sp.tier;
        to = U.clamp(to, 0, d.ladder.length - 1); if (to === sp.tier) return;
        sp.tier = to; sp.best = Math.max(sp.best, to);
        if (sp.stage === 'pro') SP.setJob(s);
        G.adjust(s, 'happiness', up ? 10 : -8);
        G.note(`${d.icon} ${up ? 'Moving up' : 'Moving down'}: ${d.ladder[to]}`, `${why}${sp.stage === 'pro' && d.pay[to] ? ` New contract: ${$(d.pay[to])}/mo.` : ''}`, up ? 'good' : 'bad');
        if (up && to === d.ladder.length - 1) G.unlock(s, 'top-of-sport');
    };
    SP.proTick = (s) => {
        const sp = s.sport, d = SP.def(s), m = moy(s), a = age(s);
        // Job changed elsewhere (you quit for a regular job): your career is over.
        if (s.job && sp.jobTitle && s.job.title !== sp.jobTitle) { sp.stage = 'retired'; sp.retiredAt = a; G.note(`${d.icon} Walked away`, 'You took a regular job. Your playing days are over.', 'info'); return; }
        // You're paid by contract: random layoffs elsewhere in the game don't apply to athletes.
        if (d.pay[sp.tier] && s.income !== d.pay[sp.tier]) { s.income = d.pay[sp.tier]; s.unemployedMonths = 0; }
        if (SP.inSeason(s) && sp.id !== 'tennis') SP.playMonth(s);
        if (sp.id === 'basketball' && SP.inSeason(s) && U.chance(0.04 + sp.skill / 2000)) { G.adjust(s, 'fame', 2); G.note('🏀 Posterized someone', 'Your dunk is the top highlight on every channel tonight. (+2 fame)', 'good'); }
        if (sp.id === 'baseball' && SP.inSeason(s) && U.chance(0.1)) { sp.form = U.clamp(sp.form - 15, 0, 100); G.note('⚾ In a slump', 'Nothing is falling in. 0 for your last 20. Everyone has a theory.', 'bad'); }
        // Season end / checkpoints.
        const endBB = m === 4, endFB = m === 1;
        if (sp.id === 'basketball' && endBB && sp.seasonPerf.length) { const v = avg(sp.seasonPerf); sp.seasonPerf = []; const need = [45, 55, 65, 75, 85]; moveTier(s, v >= (need[sp.tier] || 99) ? sp.tier + 1 : v < (need[sp.tier - 1] || 0) - 12 ? sp.tier - 1 : sp.tier, `You averaged ${d.stat(v)} this season.`); }
        if (sp.id === 'football' && endFB && sp.seasonPerf.length) { const v = avg(sp.seasonPerf); sp.seasonPerf = []; const need = [50, 62, 74, 85]; moveTier(s, v >= (need[sp.tier] || 99) ? sp.tier + 1 : v < (need[sp.tier - 1] || 0) - 12 ? sp.tier - 1 : sp.tier, `The coaches redid the depth chart after a season of ${d.stat(v)}.`); }
        if (sp.id === 'baseball' && SP.inSeason(s) && m % 3 === 2 && sp.seasonPerf.length >= 2) { const v = avg(sp.seasonPerf.slice(-3)); const need = [52, 58, 64, 70, 84]; if (v >= (need[sp.tier] || 99)) moveTier(s, sp.tier + 1, `Hitting ${d.stat(v)}: you got the call.`); else if (sp.tier > 0 && v < (need[sp.tier - 1] || 0) - 10) moveTier(s, sp.tier - 1, `Hitting ${d.stat(v)}: they sent you down to work on your swing.`); if (m === 8) sp.seasonPerf = []; }
        if (sp.id === 'soccer' && (m === 0 || m === 7)) {
            const need = 58 + sp.tier * 7 - (sp.agent ? 8 : 0);
            if (sp.form >= need && sp.tier < d.ladder.length - 1) { sp.offer = { tier: sp.tier + 1, club: SP.team('soccer'), month: s.month }; G.note('⚽ Transfer offer', `${sp.offer.club} (${d.ladder[sp.offer.tier]}) wants you: ${$(d.pay[sp.offer.tier])}/mo. Accept it on the Work tab before the window closes.`, 'good'); }
            else if (sp.form < 38 && sp.tier > 1) { sp.team = SP.team('soccer'); moveTier(s, sp.tier - 1, `Your club sold you to ${sp.team}. Your form had dropped to ${sp.form}.`); }
            sp.agent = false;
        }
        if (sp.offer && s.month - sp.offer.month > 1) sp.offer = null;
        if (sp.id === 'tennis') { sp.pts = Math.round(sp.pts * 0.97); const t = SP.tennisTier(SP.rankFromPts(sp.pts)); if (t !== sp.tier) moveTier(s, t, `You're ranked #${SP.rankFromPts(sp.pts)} in the world.`); }
        // Fame and endorsements.
        // Fame: each level has a floor you climb toward (fans know who you are while you play there).
        const floor = SP.fameFloor(s);
        if ((s.fame || 0) < floor) G.adjust(s, 'fame', Math.min(3, floor - (s.fame || 0)));
        if (sp.tier >= 3 && (s.fame || 0) >= 30) { const e = Math.round((s.fame || 0) * (s.fame || 0) * 4); s.cash += e; sp.endorse = (sp.endorse || 0) + e; }
        // Age.
        if (a > d.peak) sp.skill = Math.max(0, sp.skill - 0.45);
        if (a >= d.max || (sp.skill < 40 && a > d.peak)) SP.retire(s, a >= d.max ? 'Your body made the decision for you.' : 'The offers stopped coming.');
    };
    // Minor leagues and the bottom of a ladder: barely known. Stars: household names.
    SP.fameFloor = (s) => { const sp = s.sport, d = SP.def(s), top = d.ladder.length - 1, t = sp.tier; const pos = t / top; const base = pos >= 1 ? 85 : pos >= 0.8 ? 65 : pos >= 0.6 ? 40 : pos >= 0.4 ? 20 : pos >= 0.2 ? 8 : 2; return Math.round(base * (sp.id === 'tennis' && t < 2 ? 0.5 : 1)); };
    SP.setJob = (s) => {
        const sp = s.sport, d = SP.def(s);
        const title = sp.id === 'tennis' ? 'Pro tennis player' : `${d.ladder[sp.tier].replace(/^\S+ /, '')} ${sp.pos.toLowerCase()}, ${sp.team}`;
        s.job = { title, mode: 'onsite', happinessMod: 2 };
        s.income = d.pay[sp.tier]; s.previousIncome = s.income; s.unemployedMonths = 0;
        sp.jobTitle = title;
    };
    SP.goPro = (s, tier, how) => {
        const sp = s.sport, d = SP.def(s);
        sp.stage = 'pro'; sp.everPro = true; sp.tier = U.clamp(tier, 0, d.ladder.length - 1); sp.best = Math.max(sp.best, sp.tier); sp.team = SP.team(sp.id); sp.seasonPerf = []; sp.proSince = s.month;
        if (sp.id === 'tennis') sp.pts = Math.max(sp.pts, 120);
        if (s.stage === 'adult') SP.setJob(s);
        G.unlock(s, 'pro-athlete');
        G.adjust(s, 'happiness', 20); G.adjust(s, 'fame', 3);
        G.note(`${d.icon} You're a pro!`, `${how} ${sp.id === 'tennis' ? 'You\'re on the Futures circuit: enter tournaments to climb.' : `${sp.team}: ${d.ladder[sp.tier]}, ${$(d.pay[sp.tier])}/mo.`}`, 'good');
    };
    SP.retire = (s, why) => {
        const sp = s.sport, d = SP.def(s); if (!sp || sp.stage !== 'pro') return false;
        sp.stage = 'retired'; sp.retiredAt = age(s);
        const famous = (s.fame || 0) >= 40;
        s.job = { title: famous ? `${d.name} analyst on TV` : `${d.name} coach`, mode: 'onsite', happinessMod: 1 };
        s.income = famous ? 25000 : 6000; sp.jobTitle = null;
        if (sp.best >= d.ladder.length - 2) G.unlock(s, 'hall-of-fame');
        G.adjust(s, 'happiness', -5);
        return say(`${d.icon} Retired`, `${why || 'You hung it up on your own terms.'} Best level: ${d.ladder[sp.best]}. Now: ${s.job.title.toLowerCase()} (${$(s.income)}/mo).`, 'info');
    };

    // ---- Youth / high school ----
    SP.tryout = (s) => {
        const sp = s.sport, a = age(s), d = SP.def(s); if (!sp) return false;
        if (sp.id === 'soccer' && a >= 13 && a <= 16 && sp.stage !== 'academy') {
            if (!spend(s)) return false;
            const p = U.clamp((sp.skill - 45) / 40, 0.03, 0.85);
            if (U.chance(p)) { sp.stage = 'academy'; return say('⚽ Into the academy', `A pro club\'s youth academy took you (odds were about ${Math.round(p * 100)}%). Train hard: at 17, the best get a pro contract.`); }
            return fail('⚽ Not this time', `The academy passed (odds were about ${Math.round(p * 100)}%). Keep training and try again.`);
        }
        if (a < 14) return fail('Too young', 'Varsity tryouts start in high school (14).');
        if (sp.stage === 'varsity') return false;
        if (!spend(s)) return false;
        const p = U.clamp((sp.skill + SP.athletic(s) * 0.4 - 30) / 70, 0.05, 0.92);
        if (U.chance(p)) { sp.stage = 'varsity'; G.adjust(s, 'happiness', 8); if (s.kid) s.kid.popularity = U.clamp(s.kid.popularity + 4, 0, 100); return say(`${d.icon} You made varsity!`, `Your name was on the list (odds were about ${Math.round(p * 100)}%). Games count toward recruiting now. (+8 happiness)`); }
        return fail(`${d.icon} Cut`, `You didn't make the team (odds were about ${Math.round(p * 100)}%). Train and try again next month.`);
    };
    SP.camp = (s) => {
        const sp = s.sport; if (!sp || age(s) < 13) return false;
        const fam = s.family && BG.homestuff && BG.homestuff.parentPays(s, 250);
        if (!fam && s.cash < 250) return fail('Not enough cash', 'Showcase camps cost $250.');
        if (!spend(s)) return false;
        if (fam) BG.family.spend(s.family, 250); else s.cash -= 250;
        const p = perf(s); sp.exposure += Math.round(4 + p / 10); skillUp(sp, 1, SP.cap(s));
        return say('🏕️ Showcase camp', `${p >= 70 ? 'You stood out. Two scouts asked for your number.' : p >= 50 ? 'Solid. A scout wrote something down.' : 'Rough weekend. Everyone there was good.'} (+exposure)${fam ? ' Your family paid.' : ''}`);
    };
    SP.tape = (s) => {
        const sp = s.sport; if (!sp || age(s) < 13) return false;
        if (!spend(s)) return false;
        const best = sp.seasonPerf.length ? Math.max(...sp.seasonPerf) : perf(s);
        sp.exposure += Math.round(best / 12);
        return say('🎬 Highlight tape', `You cut your best plays to music and sent it to ${U.randInt(12, 60)} coaches. ${best >= 75 ? 'Three wrote back.' : 'One wrote back. It was a form letter, but still.'} (+exposure)`);
    };
    SP.junior = (s) => {
        const sp = s.sport; if (!sp || sp.id !== 'tennis' || age(s) < 12) return false;
        const fam = s.family && BG.homestuff && BG.homestuff.parentPays(s, 150);
        if (!fam && s.cash < 150) return fail('Not enough cash', 'Junior tournaments cost $150.');
        if (!spend(s)) return false;
        if (fam) BG.family.spend(s.family, 150); else s.cash -= 150;
        const p = perf(s), rounds = p >= 85 ? 5 : p >= 72 ? 4 : p >= 60 ? 3 : p >= 45 ? 2 : 1;
        sp.junior += rounds * 15; sp.exposure += rounds * 2; sp.form = Math.round(sp.form * 0.6 + p * 0.4);
        return say('🎾 Junior tournament', rounds === 5 ? 'You won the whole thing! A trophy taller than your little cousin.' : `You made it ${['', 'out in the first round', 'to the second round', 'to the quarterfinals', 'to the final'][rounds]}.`, rounds >= 4 ? 'good' : 'info');
    };
    SP.starsNow = (s) => { const sp = s.sport; return U.clamp(Math.round((sp.skill - 45) / 10 + Math.min(1.2, sp.exposure / 60) + (sp.stage === 'varsity' ? 0.5 : 0)), 0, 5); };
    SP.kidTick = (s) => {
        const sp = s.sport, a = age(s), d = SP.def(s);
        if (['varsity', 'academy', 'youth'].includes(sp.stage) && SP.inSeason(s) && sp.id !== 'tennis') {
            const p = SP.playMonth(s);
            if (p !== undefined && sp.stage !== 'youth') { sp.exposure += p >= 80 ? 3 : p >= 65 ? 1 : 0; if (s.kid) s.kid.popularity = U.clamp(s.kid.popularity + (p >= 75 ? 1 : 0), 0, 100); }
            if (p !== undefined && p >= 88 && U.chance(0.3)) G.note(`${d.icon} Game of your life`, `${d.stat(p)}. The local paper ran your photo.`, 'good');
        }
        skillUp(sp, 0.25, SP.cap(s));
        sp.stars = SP.starsNow(s);
        // Senior year (17): offers.
        if (a === 17 && !sp.offers && ['varsity', 'academy'].includes(sp.stage) || (a === 17 && !sp.offers && sp.id === 'tennis' && sp.junior >= 200)) SP.makeOffers(s);
    };
    SP.makeOffers = (s) => {
        const sp = s.sport, d = SP.def(s), st = sp.stars;
        const o = { college: st >= 5 ? 'power' : st >= 4 ? 'd1full' : st >= 3 ? 'd1part' : st >= 2 ? 'd2' : st >= 1 ? 'walkon' : null, pro: null };
        if (sp.id === 'baseball' && st >= 5) o.pro = { tier: 0, bonus: Math.round(U.rand(200000, 2500000) / 1000) * 1000, how: 'drafted out of high school' };
        if (sp.id === 'soccer' && sp.stage === 'academy' && sp.skill >= 62) o.pro = { tier: 1, bonus: 0, how: 'your academy offered you a pro contract' };
        if (sp.id === 'tennis' && sp.skill >= 68 && sp.junior >= 300) o.pro = { tier: 0, bonus: 0, how: 'you turned pro after a strong junior career' };
        sp.offers = o;
        const L = { power: 'a full athletic scholarship from a powerhouse program', d1full: 'a full Division I scholarship', d1part: 'a partial Division I scholarship', d2: 'a partial Division II scholarship', walkon: 'a preferred walk-on spot (no money)' };
        G.note(`${d.icon} Recruiting: ${'★'.repeat(st)}${'☆'.repeat(5 - st)}`, `${o.college ? `You got ${L[o.college]}. It applies at whichever college you go to.` : 'No college offers came. You can still walk on or try out as an adult.'}${o.pro ? ` And a pro offer: ${o.pro.how}${o.pro.bonus ? ` (${$(o.pro.bonus)} signing bonus)` : ''}. Accept it on the School tab.` : ''}`, o.college || o.pro ? 'good' : 'info');
        if (st >= 4) G.unlock(s, 'blue-chip');
    };
    // Sign with a pro team out of high school (skips college).
    SP.signOutOfHS = (s) => {
        const sp = s.sport; if (!sp || !sp.offers || !sp.offers.pro || s.stage !== 'child' || age(s) < 17) return false;
        const o = sp.offers.pro; if (o.bonus) s.cash += o.bonus;
        CH.becomeAdult(s, { income: 0, title: 'Pro athlete', loans: 0 });
        SP.goPro(s, o.tier, `You signed: ${o.how}.${o.bonus ? ` Signing bonus: ${$(o.bonus)}.` : ''}`);
        return true;
    };
    // Athletic scholarships at college.
    if (CH.enroll) {
        const en = CH.enroll;
        CH.enroll = (s, id, major) => {
            const out = en(s, id, major), sp = s.sport;
            try {
                if (sp && s.college && sp.offers && sp.offers.college && sp.stage !== 'pro') {
                    const tu = D.COLLEGES[id].tuition, share = { power: 1, d1full: 1, d1part: 0.5, d2: 0.35, walkon: 0 }[sp.offers.college];
                    const add = Math.round(tu * share);
                    s.college.scholarship = (s.college.scholarship || 0) + add;
                    sp.stage = 'college'; sp.program = { power: 3, d1full: 2, d1part: 2, d2: 1, walkon: 1 }[sp.offers.college]; sp.seasonPerf = [];
                    if (add) G.note(`${SP.def(s).icon} Athletic scholarship`, `${$(add)}/yr off tuition. You're on the team.`, 'good');
                }
            } catch (e) { console.error('sports enroll', e); }
            return out;
        };
    }
    SP.walkOn = (s) => {
        const sp = s.sport; if (!sp || s.stage !== 'college' || sp.stage === 'college') return false;
        if (!spend(s)) return false;
        const p = U.clamp((sp.skill - 45) / 50, 0.03, 0.7);
        if (U.chance(p)) { sp.stage = 'college'; sp.program = 1; sp.seasonPerf = []; return say(`${SP.def(s).icon} Walked on`, `You made the college team as a walk-on (odds were about ${Math.round(p * 100)}%). No scholarship, all heart.`); }
        return fail('Didn\'t make it', `Odds were about ${Math.round(p * 100)}%. Next month.`);
    };
    SP.stock = (s) => { const sp = s.sport; return Math.round(U.clamp(sp.skill * 0.75 + avg(sp.perfs.slice(-8)) * 0.2 + (sp.program || 1) * 3 + sp.exposure / 20, 0, 100)); };
    SP.collegeTick = (s) => {
        const sp = s.sport;
        if (sp.stage === 'college' && SP.inSeason(s)) { const p = SP.playMonth(s); if (p !== undefined) { sp.perfs.push(p); sp.perfs = sp.perfs.slice(-24); if (p >= 85 && U.chance(0.25)) { G.adjust(s, 'fame', 1); G.note(`${SP.def(s).icon} On national TV`, `${SP.def(s).stat(p)} in a nationally televised game. (+1 fame)`, 'good'); } } }
        skillUp(sp, 0.3, SP.cap(s));
    };
    SP.canDeclare = (s) => { const sp = s.sport, c = s.college, d = SP.def(s); return sp && c && sp.stage === 'college' && c.year >= Math.max(1, d.draftYear) && age(s) >= 19; };
    SP.draft = (s, fromCollege) => {
        const sp = s.sport, d = SP.def(s), st = SP.stock(s);
        const r = st + U.gauss() * 6;
        let tier = null, how = '';
        if (sp.id === 'tennis') { if (r >= 55) { tier = 0; how = 'You left college to turn pro.'; } }
        else if (r >= 85) { tier = sp.id === 'baseball' ? 2 : sp.id === 'soccer' ? 3 : 2; how = 'A first-round pick, near the top. Your family screamed.'; }
        else if (r >= 72) { tier = sp.id === 'baseball' ? 1 : sp.id === 'soccer' ? 2 : 1; how = 'Picked in the first round.'; }
        else if (r >= 60) { tier = sp.id === 'soccer' ? 1 : sp.id === 'baseball' ? 0 : sp.id === 'basketball' ? 1 : 0; how = 'Picked in a later round.'; }
        else if (r >= 50) { tier = 0; how = sp.id === 'basketball' ? 'Undrafted, but a G League team signed you.' : sp.id === 'football' ? 'Undrafted: a practice-squad deal.' : 'Undrafted, but a team took a chance on you.'; }
        if (tier === null) { G.note(`${d.icon} Not drafted`, `Draft stock ${st}/100 wasn't enough. ${fromCollege ? 'You can still try out as an adult (hard).' : ''}`, 'bad'); sp.stage = 'amateur'; return false; }
        SP.goPro(s, tier, how);
        return true;
    };
    SP.declare = (s) => {
        if (!SP.canDeclare(s)) return false;
        const c = s.college;
        CH.becomeAdult(s, { income: 0, title: 'Pro prospect', loans: c ? c.loans : 0 });
        if (!SP.draft(s, true)) { s.income = 1800; s.job = { title: 'Gym staff, chasing a tryout', mode: 'onsite', happinessMod: 0 }; }
        return true;
    };
    // Graduating with a sport: the draft happens anyway.
    if (CH.graduate) { const gr = CH.graduate; CH.graduate = (s) => { const sp = s.sport, was = sp && sp.stage === 'college'; const out = gr(s); try { if (was && SP.stock(s) >= 50) SP.draft(s, true); else if (was) sp.stage = 'amateur'; } catch (e) { console.error('sports draft', e); } return out; }; }

    // ---- Adults: open tryouts (very hard) and tennis on your own ----
    SP.openTryout = (s) => {
        const sp = s.sport, a = age(s); if (!sp || s.stage !== 'adult' || sp.stage === 'pro') return false;
        if (a > 29) return fail('Too old for tryouts', 'Teams don\'t hold tryouts for 30-year-old rookies.');
        if (s.monthly.tryout) return fail('One a month', 'Tryouts are once a month.');
        if (s.cash < 300) return fail('Not enough cash', 'Travel to a tryout costs $300.');
        s.monthly.tryout = true; s.cash -= 300;
        const p = sp.skill < 60 ? 0.002 : U.clamp(0.015 + (sp.skill - 60) * 0.006 - Math.max(0, a - 23) * 0.004, 0.003, 0.2);
        if (U.chance(p)) { SP.goPro(s, 0, `Against all odds, an open tryout turned into a contract (odds were about ${(p * 100).toFixed(1)}%).`); G.unlock(s, 'walk-on-pro'); return true; }
        return fail(`${SP.def(s).icon} No call back`, `${U.pick(['Two hundred people showed up. They kept six.', 'You ran your best time ever. The scout was on their phone.', 'Close. "Keep at it," a coach said. You will.'])} (Odds were about ${(p * 100).toFixed(1)}%.)`);
    };
    SP.tourney = (s, id) => {
        const sp = s.sport, T = SP.TOURNEYS.find(x => x.id === id); if (!sp || sp.id !== 'tennis' || !T || s.stage !== 'adult') return false;
        const rank = SP.rankFromPts(sp.pts);
        if (rank > T.rank) return fail('Ranked too low', `You need to be ranked #${T.rank} or better.`);
        if (sp.stage !== 'pro' && sp.skill < 55) return fail('Not good enough yet', 'You need 55+ tennis skill to enter pro events.');
        if (s.cash < T.fee) return fail('Not enough cash', `Entry and travel: ${$(T.fee)}.`);
        if (sp.injured > 0) return fail('Injured', 'Heal first.');
        if (!spend(s)) return false;
        s.cash -= T.fee;
        if (sp.stage !== 'pro') { SP.goPro(s, 0, 'You entered your first pro event.'); }
        const p = perf(s), margin = p - T.field, rounds = U.clamp(Math.round(2 + margin / 6 + U.gauss()), 0, 6);
        const pts = Math.round(T.pts[0] + (T.pts[1] - T.pts[0]) * rounds / 6), prize = Math.round((T.prize[0] + (T.prize[1] - T.prize[0]) * Math.pow(rounds / 6, 2)) / 100) * 100;
        sp.pts += pts; sp.form = Math.round(sp.form * 0.6 + p * 0.4); s.cash += prize; sp.prize = (sp.prize || 0) + prize;
        const t = SP.tennisTier(SP.rankFromPts(sp.pts)); if (t !== sp.tier) moveTier(s, t, `New ranking: #${SP.rankFromPts(sp.pts)}.`);
        if (rounds === 6 && T.id === 'slam') { G.adjust(s, 'fame', 10); G.unlock(s, 'grand-slam'); }
        else if (rounds === 6) G.adjust(s, 'fame', T.id === 'tour' ? 3 : 1);
        if (U.chance(0.03)) { sp.injured = U.randInt(1, 3); G.note('🩹 Injured', `Your wrist. Out ${sp.injured} month${sp.injured > 1 ? 's' : ''}.`, 'bad'); }
        return say(`${T.icon} ${T.name}`, `${rounds === 6 ? 'You won the title!' : ['Out in the first round.', 'Won a round.', 'Made the round of 16.', 'Quarterfinalist.', 'Semifinalist.', 'Runner-up.'][rounds]} +${pts} ranking points, ${prize ? $(prize) : 'no'} prize money. Now ranked #${SP.rankFromPts(sp.pts)}. (Entry ${$(T.fee)})`, rounds >= 3 ? 'good' : 'info');
    };
    SP.special = (s) => {
        const sp = s.sport, d = SP.def(s); if (!sp || sp.stage !== 'pro' || !d.special) return false;
        if (sp.id === 'soccer' && s.cash < 2000) return fail('Not enough cash', 'Your agent wants $2,000.');
        if (!spend(s)) return false;
        if (sp.id === 'basketball') { const v = U.chance(0.15 + sp.skill / 400); G.adjust(s, 'fame', v ? 3 : 1); return say('🎥 Highlight reel', v ? 'It went viral. 20 million views by morning. (+3 fame)' : 'Solid numbers. Your fans loved it. (+1 fame)'); }
        if (sp.id === 'baseball') { sp.form = U.clamp(sp.form + 12, 0, 100); return say('🌙 Late-night cage work', 'Just you, the machine and a thousand swings. Something came back. (+form)'); }
        if (sp.id === 'football') { s.monthly.recover = true; G.adjust(s, 'stress', -3); return say('🧊 Recovery day', 'Ice bath, massage, stretching, sleep. Your body thanks you. (Lower injury risk this month)'); }
        if (sp.id === 'soccer') { s.cash -= 2000; sp.agent = true; return say('🗣️ Your agent made calls', 'Clubs will be watching you closely next transfer window. (Better odds of an offer)'); }
        return false;
    };
    SP.acceptTransfer = (s) => {
        const sp = s.sport; if (!sp || !sp.offer) return false;
        sp.team = sp.offer.club; const to = sp.offer.tier; sp.offer = null;
        sp.tier = to - 1; moveTier(s, to, `You signed with ${sp.team}.`);
        if (sp.tier >= 3) G.unlock(s, 'big-transfer');
        return true;
    };

    // ---- Monthly hook ----
    SP.tick = (s) => {
        const sp = s.sport; if (!sp || s.dead) return;
        if (sp.stage === 'pro' && s.stage === 'adult') return SP.proTick(s);
        if (s.stage === 'child') return SP.kidTick(s);
        if (s.stage === 'college') return SP.collegeTick(s);
        if (sp.stage === 'amateur' && age(s) > 30) sp.skill = Math.max(0, sp.skill - 0.2);
    };
    const wrap = (obj, key) => { const fn = obj[key]; obj[key] = (s, ...r) => { const out = fn(s, ...r); try { if (s && s.monthly && !s.monthly.sportDone) { s.monthly.sportDone = 1; SP.tick(s); } } catch (e) { console.error('sports', e); } return out; }; };
    wrap(BG.family, 'tick'); wrap(BG.persona, 'tick');

    // ---- Politics brings a little fame too ----
    const OFFICE_FAME = { council: 2, mayor: 5, state: 4, congress: 10, governor: 15, president: 35 };
    const pt = BG.persona.tick;
    BG.persona.tick = (s, ...r) => {
        const out = pt(s, ...r);
        // A little name recognition while in office (climbs slowly to a small floor).
        try { const o = s.politics && s.politics.office; if (o && !s.monthly.polFame) { s.monthly.polFame = 1; const floor = OFFICE_FAME[o] || 2; if ((s.fame || 0) < floor) G.adjust(s, 'fame', 2); } } catch (e) { console.error('politics fame', e); }
        return out;
    };

    D.ACHIEVEMENTS.push(
        { id: 'pro-athlete', icon: '🏟️', title: 'Going Pro', desc: 'Sign a professional contract in any sport.' },
        { id: 'blue-chip', icon: '⭐', title: 'Blue-Chip Recruit', desc: 'Become a 4- or 5-star high-school recruit.' },
        { id: 'top-of-sport', icon: '👑', title: 'Top of the Game', desc: 'Reach the top level of your sport (MVP, All-Star, All-Pro, elite club, World #1).' },
        { id: 'hall-of-fame', icon: '🏛️', title: 'Hall of Famer', desc: 'Retire after reaching one of the top two levels of your sport.' },
        { id: 'grand-slam', icon: '🏆', title: 'Grand Slam Champion', desc: 'Win a tennis Grand Slam.' },
        { id: 'big-transfer', icon: '⚽', title: 'The Big Move', desc: 'Transfer to a top-flight or elite soccer club.' },
        { id: 'walk-on-pro', icon: '🎟️', title: 'Against All Odds', desc: 'Go pro through an open tryout as an adult.', cat: 'hard' }
    );

    // ---- UI ----
    const H = () => V.helpers;
    const stars = (n) => `${'★'.repeat(n)}${'☆'.repeat(5 - n)}`;
    SP.pickRow = (s) => Object.entries(SP.SPORTS).map(([id, d]) => H().btn('sp-pick', `${d.icon} ${d.name}`, { arg: id, small: true, title: d.how })).join('');
    SP.drillRow = (s, off) => SP.def(s).drills.map(([id, label]) => H().btn('sp-train', label, { arg: id, small: true, disabled: off || s.sport.injured > 0 })).join('');
    SP.header = (s) => {
        const sp = s.sport, d = SP.def(s);
        const extra = sp.id === 'tennis' && (sp.stage === 'pro' || sp.pts) ? ` · World #${SP.rankFromPts(sp.pts)} (${sp.pts} pts)` : sp.seasonPerf.length ? ` · this season ${d.stat(avg(sp.seasonPerf))}` : '';
        return `<p class="small"><b>${d.icon} ${d.name}</b> · ${esc(sp.pos)} · skill <b>${Math.round(sp.skill)}</b>/100 · coaches see a ${SP.ceiling(sp)} ceiling · form ${Math.round(sp.form)}${extra}${sp.injured ? ` · 🩹 injured (${sp.injured} mo)` : ''}${!SP.inSeason(s) && sp.id !== 'tennis' ? ' · off-season' : ''}</p>${H().meter(sp.skill, { tone: 'accent' })}<p class="small muted">${d.how}</p>`;
    };
    SP.kidCard = (s) => {
        const a = age(s); if (a < 10 || !H()) return '';
        const { btn, card } = H(), sp = s.sport, off = CH.movesLeft(s) <= 0;
        if (!sp) return card('🏅 Sports', `<p class="small">Pick a sport to take seriously. High school teams start at 14; colleges recruit at 17. Each sport climbs differently.</p><div class="row wrap">${SP.pickRow(s)}</div>`);
        const d = SP.def(s), stage = { youth: 'Youth league', varsity: 'Varsity', academy: 'Pro club academy' }[sp.stage] || sp.stage;
        const offers = sp.offers ? `<p class="small">📬 Offers: ${sp.offers.college ? { power: 'powerhouse full ride', d1full: 'D1 full scholarship', d1part: 'D1 partial', d2: 'D2 partial', walkon: 'preferred walk-on' }[sp.offers.college] : 'no college offers'}${sp.offers.pro ? ` · <b>pro offer</b> (${esc(sp.offers.pro.how)})` : ''}</p>${sp.offers.pro ? `<div class="row">${btn('sp-sign', '✍️ Sign the pro contract (skip college)', { kind: 'primary', small: true })}</div>` : ''}` : '';
        const tryBtn = sp.id === 'soccer' && a >= 13 && a <= 16 && sp.stage !== 'academy' ? btn('sp-tryout', '⚽ Try out for a pro academy', { small: true, disabled: off }) : a >= 14 && !['varsity', 'academy'].includes(sp.stage) && sp.id !== 'tennis' ? btn('sp-tryout', `${d.icon} Try out for varsity`, { small: true, disabled: off }) : '';
        return card(`🏅 ${d.name} <small>(${stage}${a >= 13 ? ` · recruiting ${stars(SP.starsNow(s))}` : ''})</small>`, `${SP.header(s)}
            <div class="row wrap">${SP.drillRow(s, off)}</div>
            <div class="row wrap">${tryBtn}${a >= 13 ? btn('sp-camp', `🏕️ Showcase camp (${BG.homestuff && BG.homestuff.parentPays(s, 250) ? 'family pays' : '$250'})`, { small: true, disabled: off }) + btn('sp-tape', '🎬 Make a highlight tape', { small: true, disabled: off }) : ''}${sp.id === 'tennis' && a >= 12 ? btn('sp-junior', `🎾 Junior tournament (${BG.homestuff && BG.homestuff.parentPays(s, 150) ? 'family pays' : '$150'})`, { small: true, disabled: off }) : ''}</div>
            ${offers}<small class="muted">Recruiting stars come from your skill, varsity games and exposure (camps, tapes${sp.id === 'tennis' ? ', junior results' : ''}). Offers arrive at 17. Each action uses a move.</small>
            <details class="club-details"><summary>Switch sports</summary><div class="row wrap">${SP.pickRow(s)}</div></details>`);
    };
    SP.collegeCard = (s) => {
        if (!H()) return '';
        const { btn, card } = H(), sp = s.sport, off = CH.movesLeft(s) <= 0;
        if (!sp) return card('🏅 College sports', `<p class="small">Want to play? Pick a sport, then try to walk on.</p><div class="row wrap">${SP.pickRow(s)}</div>`);
        const d = SP.def(s);
        if (sp.stage !== 'college') return card(`🏅 ${d.name}`, `${SP.header(s)}<div class="row wrap">${btn('sp-walkon', '🎟️ Try to walk on to the team', { small: true, disabled: off })}${SP.drillRow(s, off)}</div>`);
        const el = SP.canDeclare(s);
        return card(`🏅 College ${d.name.toLowerCase()} <small>(draft stock ${SP.stock(s)}/100)</small>`, `${SP.header(s)}
            <div class="row wrap">${SP.drillRow(s, off)}</div>
            <div class="row wrap">${btn('sp-declare', '📣 Declare for the draft', { kind: el ? 'primary' : '', small: true, disabled: !el, title: el ? 'Leave college and enter the draft.' : `Eligible after year ${Math.max(1, d.draftYear)} (19+).` })}</div>
            <small class="muted">${d.name === 'Basketball' ? 'Top players leave after one year.' : d.name === 'Football' || d.name === 'Baseball' ? 'You can enter the draft after your third year.' : 'You can leave for the pros any time.'} If you graduate instead, the draft happens anyway (stock 50+).</small>`);
    };
    SP.workCard = (s) => {
        if (!H() || s.stage !== 'adult') return '';
        const { btn, card, pill } = H(), sp = s.sport, a = age(s);
        if (!sp) return a <= 29 ? card('🏅 Sports', `<p class="small">Never played seriously? Going pro as an adult is very hard, but not impossible. Pick a sport, train, and go to open tryouts (18-29).</p><details class="club-details"><summary>Pick a sport</summary><div class="row wrap">${SP.pickRow(s)}</div></details>`) : '';
        const d = SP.def(s), left = SP.actsMax(s) - (s.monthly.sportActs || 0), off = left <= 0;
        if (sp.stage === 'retired') return card(`${d.icon} Retired ${d.name.toLowerCase()} player`, `<p class="small">Best level: <b>${d.ladder[sp.best]}</b>. Retired at ${sp.retiredAt}.${sp.endorse ? ` Endorsements earned: ${$(sp.endorse)}.` : ''}${sp.prize ? ` Prize money: ${$(sp.prize)}.` : ''}</p>`);
        if (sp.stage === 'pro') {
            const ladder = d.ladder.map((l, i) => `<span class="pill ${i === sp.tier ? 'good' : i < sp.tier ? '' : 'muted'}">${l}</span>`).join(' ');
            const tennis = sp.id === 'tennis' ? `<h4 class="sub">🎾 Tournaments</h4><div class="shop">${SP.TOURNEYS.map(T => { const ok = SP.rankFromPts(sp.pts) <= T.rank; return `<div class="shop-item ${ok ? '' : 'locked'}"><div class="shop-icon">${T.icon}</div><div class="shop-info"><strong>${T.name}</strong><small>${$(T.fee)} entry · ${T.pts[0]}-${T.pts[1]} pts · prize up to ${U.short(T.prize[1])}${T.rank < 9999 ? ` · needs #${T.rank}` : ''}</small></div><div class="col">${btn('sp-tourney', 'Enter', { arg: T.id, small: true, disabled: !ok || off || s.cash < T.fee || sp.injured > 0 })}</div></div>`; }).join('')}</div>` : '';
            const offer = sp.offer ? `<div class="row">${btn('sp-transfer', `✍️ Accept transfer to ${esc(sp.offer.club)} (${d.ladder[sp.offer.tier]}, ${$(d.pay[sp.offer.tier])}/mo)`, { kind: 'primary', small: true })}</div>` : '';
            return card(`${d.icon} Pro ${d.name.toLowerCase()} <small>(${left} training session${left === 1 ? '' : 's'} left)</small>`, `${SP.header(s)}<div class="row wrap small">${ladder}</div>
                <p class="small">${sp.team ? `${esc(sp.team)} · ` : ''}${d.pay[sp.tier] ? `${$(d.pay[sp.tier])}/mo${sp.id === 'tennis' ? ' from sponsors, plus prize money' : ''}` : ''}${sp.endorse ? ` · endorsements so far ${$(sp.endorse)}` : ''} · peak years until about ${d.peak}</p>
                ${offer}<div class="row wrap">${SP.drillRow(s, off)}${d.special ? btn('sp-special', d.special[1], { small: true, disabled: off, title: d.special[2] }) : ''}</div>${tennis}
                <details class="club-details"><summary>Retire</summary>${btn('sp-retire', 'Retire from playing', { small: true, kind: 'danger' })}</details>`);
        }
        const odds = sp.skill < 60 ? '0.2%' : `${(U.clamp(0.015 + (sp.skill - 60) * 0.006 - Math.max(0, a - 23) * 0.004, 0.003, 0.2) * 100).toFixed(1)}%`;
        return card(`${d.icon} Chasing ${d.name.toLowerCase()} <small>(${left} session${left === 1 ? '' : 's'} left)</small>`, `${SP.header(s)}
            <div class="row wrap">${SP.drillRow(s, off)}</div>
            <div class="row wrap">${sp.id === 'tennis' ? btn('sp-tourney', '🎾 Enter a Futures event ($300)', { arg: 'futures', small: true, disabled: off || s.cash < 300 || sp.skill < 55, title: 'Needs 55+ skill. This is how you turn pro in tennis.' }) : btn('sp-open', `🏟️ Open tryout ($300 · about ${odds})`, { small: true, disabled: a > 29 || !!s.monthly.tryout || s.cash < 300 })}</div>
            <small class="muted">Very hard: you need 60+ skill for a real chance, and the odds drop every year after 23. Late starters top out around 82 skill.</small>
            <details class="club-details"><summary>Switch sports</summary><div class="row wrap">${SP.pickRow(s)}</div></details>`);
    };
    const school = V.school; V.school = (s) => school(s) + (s.kid && s.stage === 'child' ? SP.kidCard(s) : '');
    const college = V.college; V.college = (s) => college(s) + (s.college ? SP.collegeCard(s) : '');
    const work = V.work; V.work = (s) => { const w = work(s), c = SP.workCard(s); return s.sport && s.sport.stage === 'pro' ? c + w : w + c; };

    if (BG.actions && BG.actions.add) {
        const A = (n, f) => BG.actions.add(n, (arg) => f(BG.state.current, arg));
        A('sp-pick', SP.pick); A('sp-train', SP.train); A('sp-tryout', SP.tryout); A('sp-camp', SP.camp); A('sp-tape', SP.tape); A('sp-junior', SP.junior);
        A('sp-sign', SP.signOutOfHS); A('sp-walkon', SP.walkOn); A('sp-declare', SP.declare); A('sp-open', SP.openTryout); A('sp-tourney', SP.tourney);
        A('sp-special', SP.special); A('sp-transfer', SP.acceptTransfer); A('sp-retire', (s) => SP.retire(s));
    }
})(window.BG);
