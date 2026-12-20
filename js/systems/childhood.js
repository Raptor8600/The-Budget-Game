/* Playing a life from birth: needs and wants as a baby, school and grades, clubs and competitions,
   allowance, teen jobs, trouble, college applications with scholarships, then campus life
   (classes, clubs, Greek life, campus jobs, internships) until you graduate into adult life. */
(function (BG) {
    const D = BG.data, R = BG.rules, U = BG.util, G = BG.game;
    const F = BG.family;
    const CH = BG.childhood = {};
    const fail = (title, text) => { G.note(title, text, 'bad'); return false; };
    const age = (s) => U.age(s.month, s);
    // Diminishing returns: the higher a skill, the harder the next point.
    const sk = (s, k, n) => { const v = s.kid.skills[k]; s.kid.skills[k] = U.clamp(v + (n > 0 ? n * Math.pow(1 - v / 100, 1.6) : n), 0, 100); };
    const bondUp = (s, n) => F.adjustBond(s, n);

    CH.newKid = () => ({
        gpa: 0, skills: { smarts: 10, athletic: 10, creative: 10, social: 10, drive: 10, business: 5 },
        trouble: 0, clubs: [], extras: [], awards: [], milestones: {}, job: null, sat: 0, essay: 0, studied: 0,
        applied: [], decision: null, history: {}, grounded: 0, earned: 0, serviceHours: 0, leadership: false
    });

    // ---- Starting a life at birth (or any childhood age) --------------------------------------
    CH.start = (s, o = {}) => {
        s.stage = 'child';
        s.startAge = U.clamp(o.age ?? 0, 0, 17);
        s.kid = CH.newKid();
        const a = s.startAge;
        for (const k of Object.keys(s.kid.skills)) s.kid.skills[k] = Math.round(10 + a * 2.2 + Math.random() * 8);
        if (a >= 6) s.kid.gpa = 2.8;
        if (a >= 1) Object.assign(s.kid.milestones, { crawl: true, talk: true }); if (a >= 2) s.kid.milestones.walk = true; if (a >= 4) s.kid.milestones.potty = true; if (a >= 6) s.kid.milestones.letters = true;
        s.family = o.family || F.make(s, o.dev || {});
        if (!o.keepLast) s.player.last = s.family.last;
        s.cash = 0; s.savings = 0; s.income = 0; s.previousIncome = 0;
        s.job = { title: a < 5 ? 'Little one' : a < 13 ? 'Kid' : 'Teenager', mode: 'onsite', happinessMod: 0 };
        s.happiness = 80; s.socialLife = 50;
        CH.setAllowance(s);
        G.note(`👶 ${a ? `Age ${a}` : 'Born'} into the ${s.family.last} family`, `${F.names(s.family)}. ${D.FAMILY_BRACKETS[s.family.bracket].icon} ${D.FAMILY_BRACKETS[s.family.bracket].name}, living in ${s.family.home}. ${s.family.love >= 70 ? 'You are very loved.' : s.family.love < 35 ? 'Home is not a warm place.' : 'They do their best.'}`, 'info');
    };

    // ---- Allowance (kid side) ----------------------------------------------------------------
    const BASE_ALLOWANCE = { poverty: 5, working: 10, middle: 20, upper: 40, wealthy: 100, dynasty: 400 };
    CH.setAllowance = (s) => {
        const f = s.family, a = age(s);
        if (!f || a < 6 || a > 17) { if (f) f.allowance = 0; return; }
        if (f.givesAllowance && !f.allowance) {
            f.allowance = Math.round(BASE_ALLOWANCE[f.bracket] * (0.5 + f.generosity / 100) * (1 + (a - 6) * 0.08));
            G.note('🪙 An allowance!', `Your parents will give you ${U.money(f.allowance)}/mo. ${f.generosity < 30 ? '"Don\'t spend it all at once."' : 'Spend it, save it, it\'s yours.'}`, 'good');
        }
    };

    // ---- What you can do this month -----------------------------------------------------------
    CH.movesLeft = (s) => D.CHILD_MOVES - (s.monthly.child || 0) - (s.kid && s.kid.grounded > 0 ? 1 : 0);
    CH.actions = (s) => {
        const a = age(s), k = s.kid;
        return D.CHILD_ACTIONS.filter(x => a >= x.age[0] && a <= x.age[1]).filter(x => {
            if (x.kind === 'milestone' && k.milestones[x.milestone]) return false;
            if (x.needs && !k.milestones[x.needs]) return false;
            if (['allowance', 'raise', 'askmoney', 'homework', 'talk', 'cuddle', 'cry', 'read', 'playdate', 'snack', 'toy', 'sleepover', 'chores'].includes(x.id) && !s.family) return false;
            if (x.id === 'allowance' && s.family && s.family.allowance) return false;
            if (x.id === 'raise' && !(s.family && s.family.allowance)) return false;
            if (s.stage === 'college' && !['study', 'askmoney', 'talk', 'friends'].includes(x.id)) return false;
            return true;
        });
    };
    CH.act = (s, id) => {
        const x = D.CHILD_ACTIONS.find(a => a.id === id), k = s.kid;
        const f = s.family || { love: 30, generosity: 15, strictness: 50, hardship: 1, parents: [], asks: [], bracket: 'poverty', savings: 0, allowance: 0 }; // foster care / couch-surfing
        if (!x) return false;
        if (CH.movesLeft(s) <= 0) return fail('That\'s enough for this month', k.grounded > 0 ? 'You\'re grounded, so you have fewer chances to do things.' : 'Try again next month.');
        s.monthly.child = (s.monthly.child || 0) + 1;
        const love = f ? f.love : 30, gen = f ? f.generosity : 20, rich = f ? Object.keys(D.FAMILY_BRACKETS).indexOf(f.bracket) : 0;
        const responds = U.chance(0.25 + love / 140 - (f ? f.hardship * 0.1 : 0));
        const say = (t, x2, tone = 'good') => G.note(t, x2, tone);
        switch (id) {
            case 'crawl': case 'walk': case 'words': case 'potty': case 'abc': case 'bike': case 'permit': {
                const odds = { crawl: 0.5, walk: 0.45, words: 0.5, potty: 0.4, abc: 0.45, bike: 0.5, permit: 0.55 }[id] + (responds ? 0.2 : 0);
                if (id === 'permit' && f && f.strictness > 75 && k.trouble > 30) return say('🚗 Not a chance', '"Not with your track record." No license until you straighten up.', 'bad');
                if (U.chance(odds)) {
                    k.milestones[x.milestone] = true; G.adjust(s, 'happiness', 6); bondUp(s, 3);
                    if (id === 'words') sk(s, 'social', 3); if (id === 'abc') sk(s, 'smarts', 4); if (id === 'bike' || id === 'walk') sk(s, 'athletic', 3);
                    return say(`🎉 ${D.MILESTONES[x.milestone]}!`, { crawl: 'You crawled across the whole living room. Someone filmed it.', walk: 'Three wobbly steps and a faceplant into the couch. Everyone cheered.', words: `Your first word was "${U.pick(['mama', 'dada', 'no', 'dog', 'uh-oh', 'cookie'])}".`, potty: 'No more diapers! Huge day.', abc: 'You can count to 20 and sing the whole alphabet.', bike: 'Training wheels: gone.', permit: 'You passed your driving test. Freedom!' }[id]);
                }
                return say(`${x.icon} Almost`, responds ? 'Your parents cheered you on. Next month, for sure.' : 'Nobody was really watching. You\'ll try again.', 'info');
            }
            case 'cuddle': case 'cry': case 'read': {
                if (responds) { G.adjust(s, 'happiness', 6); bondUp(s, 3); if (id === 'read') sk(s, 'smarts', 2); return say(`${x.icon} ${id === 'cry' ? 'Snack time' : id === 'read' ? 'Story time' : 'Cuddles'}`, id === 'read' ? 'Your parent read you three books and did all the voices.' : 'Someone came right away. You felt safe.'); }
                G.adjust(s, 'happiness', -4); return say(`${x.icon} Nobody came`, 'You waited, and waited. Eventually you stopped asking.', 'bad');
            }
            case 'playdate': case 'sleepover': {
                const ok = U.chance(0.4 + love / 200 - (f.strictness - 50) / 200);
                if (ok) { G.adjust(s, 'happiness', 8); G.adjust(s, 'socialLife', 10); sk(s, 'social', 2); return say(`${x.icon} Fun!`, id === 'sleepover' ? 'Pillow forts, scary movies, nobody slept.' : 'You and your friend played until it got dark.'); }
                G.adjust(s, 'happiness', -3); return say(`${x.icon} No`, f.strictness > 65 ? '"Not on a school night." (It was a Saturday.)' : '"Maybe next week."', 'info');
            }
            case 'snack': { if (responds || U.chance(gen / 100)) { G.adjust(s, 'happiness', 3); return say('🍪 Snack secured', 'Goldfish crackers. The good kind.'); } return say('🍪 "Dinner\'s in an hour"', 'Denied.', 'info'); }
            case 'toy': {
                if (f.hardship >= 2) return say('🎈 "We can\'t right now"', 'Your parent looked tired. You didn\'t ask again.', 'info');
                if (U.chance(gen / 110 + rich * 0.05)) { G.adjust(s, 'happiness', 9); BG.family.spend(f, 30 * (1 + rich)); return say('🎈 New toy!', 'You got it! You\'ll play with it for a whole week.'); }
                G.adjust(s, 'happiness', -4); return say('🎈 No', '"You have plenty of toys."', 'info');
            }
            case 'tantrum': {
                k.trouble = U.clamp(k.trouble + 3, 0, 100);
                if (f.strictness > 60) { G.adjust(s, 'happiness', -3); return say('💢 Time-out', 'Four minutes on the step. It felt like four hours.', 'info'); }
                if (U.chance(0.5)) { G.adjust(s, 'happiness', 4); return say('💢 It worked', 'Your parent caved. You learned something dangerous.', 'info'); }
                return say('💢 Ignored', 'You screamed for 10 minutes. Nobody budged.', 'info');
            }
            case 'homework': {
                if (f.parents.some(p => p.degree) && responds) { k.studied += 1.5; sk(s, 'smarts', 1.5); bondUp(s, 2); return say('✏️ Homework help', 'Your parent sat with you until it clicked.'); }
                if (responds) { k.studied += 0.7; bondUp(s, 2); return say('✏️ They tried', '"We did this differently in my day." You figured it out together, mostly.', 'info'); }
                return say('✏️ On your own', '"Figure it out, that\'s what school\'s for."', 'info');
            }
            case 'study': { k.studied += 2; sk(s, 'smarts', 1.2); sk(s, 'drive', 0.6); G.adjust(s, 'happiness', -2); return say('📚 Studied', 'Flashcards, highlighters, and a lot of snacks. (+grades)', 'info'); }
            case 'chores': { const pay = Math.round(BASE_ALLOWANCE[f.bracket] * 0.4 + 5); s.cash += pay; k.earned += pay; sk(s, 'drive', 1); bondUp(s, 2); return say('🧹 Chores done', `Dishes, laundry and the dreaded bathroom: ${U.money(pay)}.`); }
            case 'allowance': case 'raise': {
                const recent = f.asks.filter(m => s.month - m < 12).length; f.asks.push(s.month);
                const odds = gen / 100 - recent * 0.12 - f.hardship * 0.25 + (k.trouble < 20 ? 0.1 : -0.1);
                if (U.chance(U.clamp(odds, 0.05, 0.9))) {
                    const old = f.allowance;
                    f.allowance = id === 'allowance' ? Math.round(BASE_ALLOWANCE[f.bracket] * (0.5 + gen / 100)) : Math.round(f.allowance * 1.25 + 2);
                    f.givesAllowance = true;
                    return say('🪙 Yes!', id === 'allowance' ? `You'll get ${U.money(f.allowance)} a month.` : `Your allowance went from ${U.money(old)} to ${U.money(f.allowance)}.`);
                }
                return say('🪙 No', recent >= 2 ? '"Stop asking."' : f.hardship ? '"Money is tight right now, kiddo."' : '"Show us you\'re responsible first."', 'info');
            }
            case 'askmoney': { s.monthly.child--; if (!F.askMoney(s)) return false; s.monthly.child++; return true; }
            case 'talk': {
                const n = 3 + love / 25; bondUp(s, n); k.trouble = U.clamp(k.trouble - 4, 0, 100); G.adjust(s, 'happiness', 3);
                return say('💬 A real conversation', love > 50 ? 'They listened. Actually listened.' : 'It was awkward, but you both tried.', 'good');
            }
            case 'friends': { G.adjust(s, 'happiness', 6); G.adjust(s, 'socialLife', 10); sk(s, 'social', 1.5); return say('🛹 Out with friends', U.pick(['Mall, food court, nothing bought. Perfect.', 'You drove around for hours listening to music.', 'Someone\'s basement, video games, too much pizza.'])); }
            case 'sneak': {
                G.adjust(s, 'happiness', 10); G.adjust(s, 'socialLife', 8); k.trouble = U.clamp(k.trouble + 12, 0, 100);
                if (U.chance(0.3 + f.strictness / 300)) { CH.caught(s, 'sneaking out to a party'); return true; }
                return say('🌙 Best night ever', 'Nobody found out. Yet. (+trouble)', 'info');
            }
            case 'skip': {
                G.adjust(s, 'happiness', 6); k.trouble = U.clamp(k.trouble + 10, 0, 100); k.studied -= 1.5;
                if (U.chance(0.35)) { CH.caught(s, 'skipping school'); return true; }
                return say('🏖️ Day off', 'Beach, boardwalk fries, and a forged note. (+trouble, -grades)', 'info');
            }
            case 'sat': { k.sat = Math.min(1600, Math.max(k.sat, 900) + U.randInt(20, 70) + Math.round(s.kid.skills.smarts / 10)); sk(s, 'smarts', 1); return say('📝 SAT prep', `Practice test score: ${k.sat}.`, 'info'); }
            case 'essay': { k.essay = U.clamp(k.essay + 10 + (k.skills.creative + k.skills.smarts) / 15 + (Object.values(k.history).some(Boolean) ? 5 : 0), 0, 100); return say('✒️ Essay draft', `Your college essay is coming along (${Math.round(k.essay)}/100).${Object.values(k.history).some(Boolean) ? ' Writing about what you\'ve been through makes it powerful.' : ''}`, 'info'); }
        }
        return true;
    };
    // Getting caught: parents respond based on strictness and love.
    CH.caught = (s, what) => {
        const f = s.family, k = s.kid;
        if (!f) return;
        bondUp(s, -6);
        if (f.strictness > 55) { k.grounded = 2; G.adjust(s, 'happiness', -10); G.note('🔒 Grounded', `Your parents caught you ${what}. Grounded for two months: no phone, fewer things you can do. (-10 happiness)`, 'bad'); }
        else if (f.love < 35) { G.adjust(s, 'happiness', -8); G.note('😶 They didn\'t even yell', `Your parents found out about ${what}. They just shrugged. Somehow that was worse.`, 'bad'); }
        else { G.note('💬 "We need to talk"', `Your parents caught you ${what}. A long talk at the kitchen table.`, 'info'); k.trouble = U.clamp(k.trouble - 5, 0, 100); }
    };

    // ---- Clubs & extracurriculars (your parents pay for clubs) -----------------------------------
    CH.joinClub = (s, id) => {
        const cl = D.CLUBS[id], f = s.family, k = s.kid;
        if (!cl || age(s) < cl.minAge || k.clubs.includes(id)) return false;
        if (k.clubs.length >= D.MAX_CLUBS) return fail('Schedule full', `You already do ${D.MAX_CLUBS} activities.`);
        if (!f) return fail('No one to pay', 'You need a family to cover club fees.');
        if (CH.movesLeft(s) <= 0) return fail('Not this month', 'Ask next month.');
        s.monthly.child = (s.monthly.child || 0) + 1;
        const afford = F.income(f) - F.costs(f) > cl.fee || f.savings > cl.fee * 12;
        if (!afford || f.hardship >= 2) return fail('"We can\'t afford it"', `${cl.name} is ${U.money(cl.fee)}/mo. Your parents shook their heads.`);
        if (!U.chance(0.35 + f.generosity / 150 + f.love / 300)) return fail('"Maybe next year"', `Your parents said no to ${cl.name}.`);
        k.clubs.push(id);
        G.note(`${cl.icon} You joined ${cl.name}!`, `Your parents will pay ${U.money(cl.fee)}/mo.`, 'good');
        return true;
    };
    CH.quitClub = (s, id) => { s.kid.clubs = s.kid.clubs.filter(x => x !== id); G.note('Quit ' + D.CLUBS[id].name, 'You hung up the jersey (or the recorder).', 'info'); return true; };
    CH.joinExtra = (s, id) => {
        const e = D.EXTRAS[id], k = s.kid;
        if (!e || age(s) < e.age || k.extras.includes(id)) return false;
        if (k.extras.length >= D.MAX_EXTRAS) return fail('Spread thin', `You already do ${D.MAX_EXTRAS} extracurriculars.`);
        k.extras.push(id);
        if (e.leadership) k.leadership = true;
        G.note(`${e.icon} Signed up: ${e.name}`, 'It\'ll take time, but it looks great on a college application. Competitions happen once a year.', 'good');
        return true;
    };
    CH.quitExtra = (s, id) => { s.kid.extras = s.kid.extras.filter(x => x !== id); return true; };
    const LEVELS = ['school', 'regional', 'state', 'national'];
    function compete(s) {
        const k = s.kid, yr = Math.floor((s.month - 1) / 12);
        for (const id of k.extras) {
            const e = D.EXTRAS[id];
            if (e.service) { k.serviceHours += 8; continue; }
            if (U.chance(1 / 12)) {
                const power = k.skills[e.skill] + k.skills.drive / 3 + U.gauss() * 15;
                const lvl = power > 112 ? 3 : power > 95 ? 2 : power > 78 ? 1 : power > 58 ? 0 : -1;
                if (lvl < 0) { G.note(`${e.icon} ${e.name}`, 'You didn\'t place this year. Next year.', 'info'); continue; }
                k.awards.push({ id, level: lvl, year: yr });
                G.adjust(s, 'happiness', 5 + lvl * 4); bondUp(s, 2);
                if (s.family) s.family.reputation = U.clamp(s.family.reputation + lvl, -100, 100);
                if (lvl === 3) G.unlock(s, 'national-champ');
                G.note(`${e.icon} ${['🥉 Placed at school', '🥈 Won regionals', '🥇 Won state', '🏆 NATIONAL CHAMPION'][lvl]}`, `${e.name}: ${['a ribbon and a handshake from the principal', 'a trophy and your name in the local paper', 'a giant trophy and a ceremony at the capitol', 'a national title. Colleges are going to notice.'][lvl]}.`, 'good');
            }
        }
    }

    // ---- Teen jobs ------------------------------------------------------------------------------
    CH.jobBlock = (s, id) => {
        const j = D.TEEN_JOBS[id];
        if (age(s) < j.minAge) return `Ages ${j.minAge}+`;
        for (const [k2, n] of Object.entries(j.needs || {})) if (s.kid.skills[k2] < n) return `Needs ${D.SKILLS[k2]} ${n}+`;
        if (j.intern && !(s.family && ['upper', 'wealthy', 'dynasty'].includes(s.family.bracket)) && s.kid.skills.business < 60) return 'Needs family connections or a strong business skill';
        return '';
    };
    CH.takeJob = (s, id) => {
        const j = D.TEEN_JOBS[id];
        if (!j) return false;
        const block = CH.jobBlock(s, id);
        if (block) return fail('Can\'t get that job yet', block);
        if (s.family && s.family.strictness > 80 && s.kid.gpa < 2.5) return fail('"Grades first"', 'Your parents won\'t let you work until your grades come up.');
        if (U.chance(0.2) && !j.intern) return fail('Didn\'t get it', `The manager hired someone else for ${j.name.toLowerCase()}. Try again.`);
        s.kid.job = id; s.job.title = j.name;
        G.note(`${j.icon} Hired!`, `${j.name}: about ${U.money(j.pay)}/mo for ${j.hours} hours a week. ${j.desc}`, 'good');
        return true;
    };
    CH.quitJob = (s) => { if (!s.kid.job) return false; G.note('👋 You quit', `No more ${D.TEEN_JOBS[s.kid.job].name.toLowerCase()}.`, 'info'); s.kid.job = null; s.job.title = 'Teenager'; return true; };

    // ---- Budget (replaces the adult budget while you're a kid or in college) -------------------------
    CH.budget = (s) => {
        const lines = [], add = (key, label, amount, extra = {}) => { if (amount) lines.push({ key, label, amount: Math.round(amount), ...extra }); };
        const f = s.family, k = s.kid;
        if (s.stage === 'child') {
            if (f && f.allowance && age(s) >= 6) add('allowance', 'Allowance', f.allowance);
            if (k.job) add('teenjob', D.TEEN_JOBS[k.job].name, D.TEEN_JOBS[k.job].pay, { taxable: true });
            if (s.trustFund) add('trust', 'Trust fund (locked until 18)', 0);
        } else if (s.stage === 'college') {
            const c = s.college;
            if (c.job) add('campusjob', D.CAMPUS_JOBS[c.job].name, D.CAMPUS_JOBS[c.job].pay, { taxable: true });
            if (c.parentMonthly) add('parents', 'From your parents', c.parentMonthly);
            add('living', 'Food, books & rent', -(c.job === 'ra' ? 350 : 900));
            if (c.greek) add('greek', `${D.GREEK[c.greek].name} dues`, -D.GREEK[c.greek].cost);
        }
        const toCash = lines.reduce((a, l) => a + l.amount, 0);
        return { lines, toCash, toSavings: 0, net: toCash };
    };

    // ---- Monthly ----------------------------------------------------------------------------------
    CH.decay = (s) => {
        const f = s.family;
        let d = 4 + (f ? f.hardship * 2 - Math.round(f.love / 30) : 4) + (s.homeless ? 6 : 0) + (s.stage === 'college' ? 2 : 0);
        d = Math.max(1, d);
        G.adjust(s, 'happiness', -d);
        return d;
    };
    CH.tick = (s, budget) => {
        const k = s.kid, a = age(s);
        if (!s.family && s.stage === 'child' && !s.homeless) F.fosterTick(s);
        if (s.family) F.tick(s);
        if (s.stage === 'college') return CH.collegeTick(s);
        // Skills grow with clubs, personality of home, and just growing up.
        for (const id of k.clubs) { const g = D.CLUB_SKILLS[id] || {}; for (const [n, v] of Object.entries(g)) sk(s, n, v * 0.9); }
        for (const n of Object.keys(k.skills)) sk(s, n, 0.12);
        if (k.job) { const j = D.TEEN_JOBS[k.job]; sk(s, j.skill, 0.8); sk(s, 'drive', 0.4); k.earned += j.pay; }
        if (s.family && s.family.love > 70) G.adjust(s, 'happiness', 2);
        // Grades (from age 6)
        if (a >= 6) {
            const target = U.clamp(1.3 + k.skills.smarts / 50 + Math.min(0.8, k.studied * 0.1) + (s.family ? (s.family.strictness - 50) / 250 : 0) - k.trouble / 70 - (k.job ? D.TEEN_JOBS[k.job].hours / 50 : 0) + (s.happiness - 50) / 200 - (s.neuro.adhd && !s.neuro.medicated ? 0.25 : 0), 0, 4);
            k.gpa = Math.round((k.gpa ? k.gpa + (target - k.gpa) * 0.15 : target) * 100) / 100;
            k.studied = Math.max(0, k.studied * 0.6);
        }
        if (k.grounded > 0) k.grounded--;
        k.trouble = U.clamp(k.trouble - (s.family && s.family.strictness > 60 ? 1.5 : 0.7), 0, 100);
        // Unloved, unsupervised teens drift into trouble on their own.
        if (a >= 12 && s.family && s.family.love < 35 && U.chance(0.08)) { k.trouble = U.clamp(k.trouble + 6, 0, 100); G.note('🚬 Bad influences', U.pick(['You started hanging out with older kids who don\'t go to school.', 'Someone dared you to shoplift. You did.', 'You got into a fight behind the gym.']) + ' (+trouble)', 'bad'); if (U.chance(0.4)) CH.caught(s, 'getting into trouble'); }
        if (k.extras.length) compete(s);
        // Report card at the end of each school year.
        if (a >= 6 && s.month % 12 === 6) {
            const gpa = k.gpa.toFixed(2);
            const reaction = !s.family ? '' : k.gpa >= 3.5 ? (s.family.generosity > 60 ? ' Your parents took you out for a celebration dinner.' : ' Your parents put it on the fridge.') : k.gpa < 2 ? (s.family.strictness > 60 ? ' Your parents took away your phone for the summer.' : ' Your parents sighed.') : '';
            if (s.family && k.gpa >= 3.5) bondUp(s, 3); if (s.family && k.gpa < 2 && s.family.strictness > 60) k.grounded = 1;
            G.note('📄 Report card', `School year over. GPA: ${gpa}.${reaction}`, k.gpa >= 3 ? 'good' : k.gpa < 2 ? 'bad' : 'info');
        }
        // Being kicked out: couch surfing.
        if (s.homeless) { s.cash -= 0; G.adjust(s, 'happiness', -3); }
    };

    // Birthdays: allowance starts/stops, college season, adulthood.
    CH.birthday = (s) => {
        const a = age(s), f = s.family, k = s.kid;
        if (s.stage !== 'child') return;
        // Kids grow up whether or not anyone practiced with them: skipped milestones happen on their own.
        for (const x of D.CHILD_ACTIONS) if (x.milestone && !k.milestones[x.milestone] && a > x.age[1] && x.milestone !== 'license') { k.milestones[x.milestone] = true; }
        if (a === 6 || (f && f.givesAllowance && !f.allowance && a < 18)) CH.setAllowance(s);
        if (f && f.allowance && a < 18 && U.chance(0.4)) { f.allowance = Math.round(f.allowance * 1.1 + 1); }
        if (a === 5) s.job.title = 'Kid';
        if (a === 13) s.job.title = 'Teenager';
        if (a === 17) G.note('🎓 Senior year', 'College applications are open (School tab). Apply to up to 5 schools. Decisions come on your 18th birthday.', 'info');
        if (a === 18) { if (f) f.allowance = 0; G.prompt(s, 'college-decision', {}, 'college-decision'); }
        // Safety net: a decision that never got made (dismissed, or an old save) still ends childhood.
        if (a >= 19 && s.stage === 'child') CH.startAdult(s, 'work');
    };

    // ---- College applications --------------------------------------------------------------------
    CH.apply = (s, id) => {
        const c = D.COLLEGES[id], k = s.kid;
        if (!c || k.applied.includes(id)) return false;
        if (k.applied.length >= D.MAX_APPLICATIONS) return fail('That\'s the max', `You can apply to ${D.MAX_APPLICATIONS} schools.`);
        if (s.cash < D.APP_FEE && !(s.family && s.family.savings > 500)) return fail('Application fee', `It costs ${U.money(D.APP_FEE)}. Ask your parents or earn it.`);
        if (s.cash >= D.APP_FEE) s.cash -= D.APP_FEE; else BG.family.spend(s.family, D.APP_FEE);
        k.applied.push(id);
        G.note(`${c.icon} Applied to ${c.name}`, `Decisions arrive on your 18th birthday.${s.kid.essay < 40 ? ' Your essay could use more work.' : ''}`, 'info');
        return true;
    };
    // Application strength (0-100) and the parts that went into it.
    CH.strength = (s) => {
        const k = s.kid, best = Math.max(...k.awards.map(a => a.level), -1);
        const parts = {
            grades: k.gpa / 4 * 35,
            tests: Math.max(0, (k.sat || 900) - 800) / 800 * 20,
            essay: k.essay / 100 * 12,
            activities: Math.min(10, k.extras.length * 2.5 + k.clubs.length * 1.5),
            awards: best >= 0 ? [3, 6, 10, 15][best] : 0,
            leadership: k.leadership ? 4 : 0,
            story: Math.min(6, (k.history.adopted ? 2 : 0) + (k.history.foster ? 3 : 0) + (k.history.abandoned ? 2 : 0) + (CH.firstGen(s) ? 2 : 0)),
            trouble: -Math.round(k.trouble / 8)
        };
        return { parts, total: Math.round(U.clamp(Object.values(parts).reduce((a, b) => a + b, 0), 0, 100)) };
    };
    CH.firstGen = (s) => !!s.family && !s.family.parents.some(p => p.degree);
    CH.admitChance = (s, id) => {
        const c = D.COLLEGES[id], st = CH.strength(s).total;
        if (!c.selectivity) return 1;
        // Need a strength near the school's bar; even perfect applicants aren't guaranteed a top school.
        const need = c.selectivity * 95 - 15, ceiling = 0.97 - c.selectivity * 0.6;
        let p = Math.min(ceiling, 0.5 + (st - need) / 40);
        if (c.needs) p += (s.kid.skills[c.needs] - 60) / 150;
        if (id === 'elite' && s.family && s.family.bracket === 'dynasty') p += 0.25; // the legacy donor wing
        return U.clamp(p, 0.02, 0.97);
    };
    CH.scholarships = (s, id) => {
        const k = s.kid, f = s.family, c = D.COLLEGES[id], won = [];
        const best = Math.max(...k.awards.map(a => a.level), -1);
        const income = f ? F.income(f) : 0;
        const q = (key, ok, chance = 0.8) => { if (ok && U.chance(chance)) won.push(key); };
        q('presidential', k.gpa >= 3.9 && k.sat >= 1450 && k.essay >= 75, 0.4);
        if (!won.includes('presidential')) q('merit', k.gpa >= 3.7);
        q('athletic', k.skills.athletic >= 70 && (k.extras.includes('sports') || k.clubs.some(x => D.CLUBS[x] && D.CLUBS[x].kind === 'sport')), 0.6);
        q('arts', k.skills.creative >= 70 && k.awards.some(a => ['artshow', 'music'].includes(a.id)), 0.6);
        q('need', !f || income < 6000, 0.95);
        q('firstgen', CH.firstGen(s), 0.7);
        q('heritage', s.identity.ethnicity && !['none', 'white'].includes(s.identity.ethnicity), 0.5);
        q('foster', k.history.foster || k.history.adopted, 0.8);
        q('lgbtq', R.isQueer(s), 0.4);
        q('competition', best >= 2, 0.8);
        q('essay', k.essay >= 85, 0.5);
        q('service', k.serviceHours >= 100, 0.7);
        q('leadership', k.leadership, 0.5);
        const total = Math.min(c.tuition, won.reduce((a, w) => a + D.SCHOLARSHIPS[w].amount, 0));
        return { won, total };
    };
    CH.decide = (s) => {
        const k = s.kid;
        k.decision = k.applied.map(id => {
            const admitted = U.chance(CH.admitChance(s, id));
            return { id, admitted, ...(admitted ? CH.scholarships(s, id) : { won: [], total: 0 }) };
        });
        return k.decision;
    };
    // What your parents will chip in per year (wealth × generosity × love).
    CH.parentOffer = (s, id) => {
        const f = s.family;
        if (!f || f.fallingOut) return 0;
        const cap = Math.max(0, f.savings * 0.2 + (F.income(f) - F.costs(f)) * 12 * 0.5);
        return Math.round(Math.min(D.COLLEGES[id].tuition + 10800, cap) * U.clamp((f.generosity + f.love) / 160, 0, 1) / 100) * 100;
    };

    // ---- College life -------------------------------------------------------------------------------
    CH.enroll = (s, id, major) => {
        const c = D.COLLEGES[id], dec = (s.kid.decision || []).find(d => d.id === id) || { total: 0, won: [] };
        const parentYear = CH.parentOffer(s, id);
        const gap = Math.max(0, c.tuition - dec.total - parentYear);
        s.stage = 'college';
        s.college = { id, major: D.MAJORS[major] ? major : 'business', year: 1, months: 0, gpa: Math.min(4, Math.max(2, s.kid.gpa)), clubs: [], greek: null, job: null, internships: 0, loans: 0, scholarship: dec.total, scholarships: dec.won, gapPerYear: gap, parentMonthly: Math.round(Math.max(0, parentYear - Math.max(0, c.tuition - dec.total)) / 12), years: c.years || 4 };
        if (s.family && parentYear) BG.family.spend(s.family, Math.min(parentYear, c.tuition));
        CH.billTuition(s);
        s.job.title = `${D.MAJORS[s.college.major].name} student`;
        G.unlock(s, 'college-bound');
        G.note(`${c.icon} Off to ${c.name}!`, `Tuition ${U.money(c.tuition)}/yr. Scholarships: ${U.money(dec.total)}/yr. Your parents: ${U.money(parentYear)}/yr. Student loans cover ${U.money(gap)}/yr.`, 'good');
    };
    CH.billTuition = (s) => {
        const c = s.college;
        if (c.gapPerYear > 0) { c.loans += c.gapPerYear; G.note('🎓 Tuition due', `${U.money(c.gapPerYear)} added to your student loans this year (total ${U.money(c.loans)}).`, 'info'); }
    };
    CH.collegeAct = (s, what, id) => {
        const c = s.college, k = s.kid;
        const use = () => { if (CH.movesLeft(s) <= 0) return fail('Out of time', 'Between class and sleep, there\'s no time left this month.'); s.monthly.child = (s.monthly.child || 0) + 1; return true; };
        if ({ club: D.CAMPUS_CLUBS, greek: D.GREEK, job: D.CAMPUS_JOBS, major: D.MAJORS }[what] && !{ club: D.CAMPUS_CLUBS, greek: D.GREEK, job: D.CAMPUS_JOBS, major: D.MAJORS }[what][id]) return false;
        if (what === 'club') { if (c.clubs.includes(id) || c.clubs.length >= 3) return false; c.clubs.push(id); G.note(`${D.CAMPUS_CLUBS[id].icon} Joined ${D.CAMPUS_CLUBS[id].name}`, 'New people, new group chat.', 'good'); return true; }
        if (what === 'leaveclub') { c.clubs = c.clubs.filter(x => x !== id); return true; }
        if (what === 'greek') {
            if (c.greek) { c.greek = null; G.note('Deactivated', 'You left Greek life.', 'info'); return true; }
            if (!use()) return false;
            if (U.chance(0.45 + k.skills.social / 200 + (s.family && ['wealthy', 'dynasty'].includes(s.family.bracket) ? 0.15 : 0))) { c.greek = id; G.adjust(s, 'socialLife', 15); G.note(`${D.GREEK[id].icon} Bid accepted!`, `You're in: ${D.GREEK[id].name}. ${D.GREEK[id].desc}`, 'good'); }
            else G.note('Rush week', 'No bid this time. You can rush again next month.', 'info');
            return true;
        }
        if (what === 'job') {
            if (c.job === id) { c.job = null; G.note('Quit', 'You left your campus job.', 'info'); return true; }
            const j = D.CAMPUS_JOBS[id];
            for (const [k2, n] of Object.entries(j.needs || {})) if (k.skills[k2] < n) return fail('Not qualified yet', `Needs ${D.SKILLS[k2]} ${n}+.`);
            c.job = id; G.note(`${j.icon} Hired: ${j.name}`, `${U.money(j.pay)}/mo, ${j.hours} hrs/week.`, 'good'); return true;
        }
        if (what === 'intern') {
            if (!use()) return false;
            const odds = U.clamp(0.15 + (c.gpa - 2.5) / 3 + k.skills.business / 300 + c.clubs.reduce((a, x) => a + (D.CAMPUS_CLUBS[x].jobs || 0), 0) + (c.greek ? 0.1 : 0) + (c.job && D.CAMPUS_JOBS[c.job].jobs ? 0.08 : 0) + D.COLLEGES[c.id].prestige * 0.06, 0.05, 0.9);
            if (U.chance(odds)) { c.internships++; c.internPay = 2500 + Math.round(D.MAJORS[c.major].salary * 0.3); s.cash += c.internPay * 3; sk(s, 'business', 6); sk(s, D.MAJORS[c.major].skill, 5); G.unlock(s, 'intern'); G.note('💼 Summer internship!', `You landed a summer internship. Three months at ${U.money(c.internPay)}/mo (paid now) and a line on your résumé that recruiters love.`, 'good'); }
            else G.note('💼 Rejected', `"We had many strong applicants." (Odds were about ${Math.round(odds * 100)}%.)`, 'info');
            return true;
        }
        if (what === 'party') { if (!use()) return false; G.adjust(s, 'happiness', 10); G.adjust(s, 'socialLife', 10); c.gpa = Math.max(0, c.gpa - 0.04); return G.note('🎉 Party', U.pick(['A themed party nobody understood the theme of.', 'Dancing until 3 a.m. Class at 9 a.m.', 'You met half your future friends at this party.']), 'good') || true; }
        if (what === 'major') { c.major = id; c.gpa = Math.max(0, c.gpa - 0.1); G.note(`${D.MAJORS[id].icon} Changed major`, `You're now studying ${D.MAJORS[id].name.toLowerCase()}. Some credits didn't transfer.`, 'info'); return true; }
        return false;
    };
    CH.collegeTick = (s) => {
        const c = s.college, k = s.kid;
        c.months++;
        const M = D.MAJORS[c.major];
        c.clubs = c.clubs.filter(id => D.CAMPUS_CLUBS[id]);
        for (const id of c.clubs) { const cl = D.CAMPUS_CLUBS[id]; sk(s, cl.skill, 0.6); G.adjust(s, 'socialLife', cl.social / 3); }
        if (c.greek) { G.adjust(s, 'socialLife', 3); G.adjust(s, 'happiness', 2); }
        if (c.job) sk(s, 'drive', 0.4);
        const target = U.clamp(1.5 + k.skills.smarts / 55 + Math.min(0.8, k.studied * 0.1) - M.hard - (c.job ? D.CAMPUS_JOBS[c.job].hours / 60 : 0) - (c.greek ? 0.15 : 0) + (s.happiness - 50) / 250, 0, 4);
        c.gpa = Math.round((c.gpa + (target - c.gpa) * 0.12) * 100) / 100;
        k.studied = Math.max(0, k.studied * 0.6);
        sk(s, M.skill, 0.5);
        if (U.chance(0.05)) G.note('🎓 Campus life', U.pick(['Your roommate labeled every item in the fridge.', 'A professor asked you to stay after class: "Have you considered grad school?"', 'You pulled an all-nighter in the library and saw the sunrise.', 'The dining hall had a new waffle station. Life-changing.']), 'info');
        if (c.months % 12 === 0) {
            c.year++;
            if (c.year > c.years) return CH.graduate(s);
            CH.billTuition(s);
            G.note(`🎓 Year ${c.year}`, `Back to campus. GPA so far: ${c.gpa.toFixed(2)}.`, 'info');
        }
        if (c.gpa < 1.5 && U.chance(0.1)) { G.note('⚠️ Academic probation', 'Your GPA dropped below 1.5. Study, or you could be dismissed.', 'bad'); if (c.gpa < 1.1) return CH.startAdult(s, 'dropout'); }
    };

    // ---- Into adulthood --------------------------------------------------------------------------------
    CH.graduate = (s) => {
        const c = s.college, M = D.MAJORS[c.major], col = D.COLLEGES[c.id];
        const salary = Math.round(M.salary * (0.75 + c.gpa / 8) * (1 + col.prestige * 0.12) * (1 + c.internships * 0.08) * (c.greek ? 1.04 : 1) * (c.years === 2 ? 0.75 : 1) / 50) * 50;
        G.unlock(s, 'graduate');
        s.education = { college: c.id, major: c.major, gpa: c.gpa, greek: c.greek, internships: c.internships };
        G.note(`🎓 You graduated from ${col.name}!`, `${M.name}, GPA ${c.gpa.toFixed(2)}${c.internships ? `, ${c.internships} internship${c.internships > 1 ? 's' : ''}` : ''}. First job offer: ${U.money(salary)}/mo.${c.loans ? ` Student loans: ${U.money(c.loans)}.` : ' No student debt!'}`, 'good');
        CH.becomeAdult(s, { income: salary, title: `Junior ${M.name.toLowerCase()} grad`, loans: c.loans, degree: `${M.name}, ${col.name}` });
    };
    CH.startAdult = (s, why) => {
        const k = s.kid, best = Math.max(k.skills.business, k.skills.social, k.skills.drive);
        const income = why === 'dropout' ? 2400 : why === 'early' ? 1600 : Math.round((2200 + best * 12 + (k.gpa || 2) * 150) / 50) * 50;
        const title = why === 'early' ? 'Dishwasher' : why === 'dropout' ? 'College dropout, now a barista' : best === k.skills.business ? 'Sales associate' : best === k.skills.social ? 'Customer service rep' : 'Warehouse lead';
        G.note(why === 'early' ? '🎒 On your own, early' : why === 'dropout' ? '🎓 Left college' : '💼 Straight into work', why === 'early' ? 'No diploma, no safety net. You found a room to rent and a job that pays cash.' : why === 'dropout' ? `You left college with ${U.money(s.college ? s.college.loans : 0)} in loans and no degree.` : `You skipped college and got a job as a ${title.toLowerCase()}.`, why === 'work' ? 'info' : 'bad');
        CH.becomeAdult(s, { income, title, loans: s.college ? s.college.loans : 0 });
    };
    CH.becomeAdult = (s, o) => {
        s.stage = 'adult';
        s.income = o.income; s.previousIncome = o.income;
        s.job = { title: o.title, mode: 'onsite', happinessMod: 0 };
        s.degree = o.degree || null;
        if (o.loans > 0) s.loans.push({ id: U.uid(), type: 'student', amount: Math.round(o.loans), rate: 0.0045, dueMonth: s.month + 121, payment: Math.round(o.loans * 0.0045 / (1 - Math.pow(1.0045, -120))) });
        if (s.trustFund) { s.cash += s.trustFund; G.note('🔓 Trust fund unlocked', `${U.money(s.trustFund)} from your inheritance is yours now.`, 'good'); s.trustFund = 0; }
        if (s.family) { s.family.allowance = 0; F.adjustBond(s, 5); }
        s.homeless = false;
        G.adjust(s, 'happiness', 10);
        if (s.goal && !s.noGoal) G.note('🎯 Your adult life begins', `Goal: ${U.money(s.goal)} net worth with ${D.WIN_HAPPINESS}% happiness. Everything you built as a kid came with you.`, 'info');
    };
    // Student loans: a 10-year payment while you're an adult.
    CH.studentPayment = (s) => s.loans.filter(l => l.type === 'student').reduce((a, l) => a + Math.min(Math.round(l.amount * 1.0045), l.payment || Math.round(Math.max(50, l.amount * 0.0045 / (1 - Math.pow(1.0045, -120))))), 0);

    BG.state.fixups.push((s) => { if (s.stage !== 'adult' && !s.kid) s.kid = CH.newKid(); });
})(window.BG = window.BG || {});
