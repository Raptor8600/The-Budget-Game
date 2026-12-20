/* The military: a career for you, a job for your parents, and a world that sometimes goes to war.
   - World news: tension drifts month to month; sometimes a war breaks out overseas (fictional names),
     lasts a few years and ends. Markets wobble when it starts. Everyone sees it in the news.
   - Your career (Work tab, 18+): six branches, each with its own ranks, life and risks. Enlist with a
     high-school diploma, or commission as an officer with a bachelor's. Four-year contract, promotions
     with time, a housing allowance, deployments (more and riskier in wartime), the GI Bill after 3 years
     (pays for training programs), and a pension for life after 20 years.
   - Parents (childhood): military parents deploy when there's a war: months away, letters home, a real
     chance they don't come back, and a homecoming when they do. Families move every few years.
     If they're killed in action: military life insurance (SGLI), the death gratuity, and a monthly
     survivor benefit (DIC), on top of Social Security. */
(function (BG) {
    const D = BG.data, U = BG.util, G = BG.game, R = BG.rules;
    const MIL = BG.military = {};
    const age = (s) => U.age(s.month, s);
    const adult = (s) => !s.stage || s.stage === 'adult';

    // ---- Branches ------------------------------------------------------------------------------------------
    // pay ladders are shared (real military pay is the same in every branch); titles differ.
    // deploy: monthly chance of a combat deployment while at war; risk: chance of being killed per month deployed in war.
    const ENL_PAY = [[2300, 10], [2800, 18], [3400, 30], [4100, 40], [4900, 52], [5800, 64], [7000, 0]];
    const OFF_PAY = [[4300, 24], [5200, 30], [6500, 48], [8000, 60], [9600, 72], [11500, 84], [17500, 0]];
    MIL.BRANCHES = {
        army: { icon: '🪖', name: 'Army', deploy: 0.09, risk: 0.0016, peace: 0.02, happy: 0, boot: 'Ten weeks of basic training at Fort Moore: ruck marches, the gas chamber, and a drill sergeant who knows your name too well.',
            enl: ['Private', 'Specialist', 'Sergeant', 'Staff Sergeant', 'Sergeant First Class', 'First Sergeant', 'Sergeant Major'],
            off: ['Second Lieutenant', 'First Lieutenant', 'Captain', 'Major', 'Lieutenant Colonel', 'Colonel', 'General'],
            stories: ['A 12-mile ruck march in the rain. Your feet will never forgive you.', 'Field exercise: two weeks in the woods eating MREs. The jalapeño cheese spread is currency.', 'Your squad pulled an all-nighter getting a truck running before inspection. It passed.', 'You trained a new private who reminded you of yourself on day one.', 'A range day where you finally qualified expert. You framed the scorecard.'] },
        marines: { icon: '🦅', name: 'Marine Corps', deploy: 0.12, risk: 0.0022, peace: 0.03, happy: -1, boot: 'Thirteen weeks at Parris Island: the Crucible, 54 hours of no sleep and little food. You earned the title. Marine.',
            enl: ['Private', 'Lance Corporal', 'Corporal', 'Sergeant', 'Staff Sergeant', 'Gunnery Sergeant', 'Sergeant Major'],
            off: ['Second Lieutenant', 'First Lieutenant', 'Captain', 'Major', 'Lieutenant Colonel', 'Colonel', 'General'],
            stories: ['The Marine Corps birthday ball. Dress blues, cake cut with a sword. Best night of the year.', 'Your unit ran a beach landing exercise at dawn. Salt water in places salt water shouldn\'t be.', 'A Marine you trained got meritoriously promoted. You were prouder than they were.', '"Improvise, adapt, overcome." You fixed a radio with a paperclip and gum.', 'Ten-mile unit run singing cadence. Somehow it was fun.'] },
        navy: { icon: '⚓', name: 'Navy', deploy: 0.07, risk: 0.0005, peace: 0.05, happy: 0, sea: true, boot: 'Eight weeks at Great Lakes boot camp: swim tests, ship drills, and Battle Stations, a 12-hour night you won\'t forget.',
            enl: ['Seaman Recruit', 'Seaman', 'Petty Officer 3rd Class', 'Petty Officer 2nd Class', 'Petty Officer 1st Class', 'Chief Petty Officer', 'Master Chief'],
            off: ['Ensign', 'Lieutenant (junior grade)', 'Lieutenant', 'Lieutenant Commander', 'Commander', 'Captain', 'Admiral'],
            stories: ['You crossed the equator and became a "shellback." The ceremony is classified. (It involved slime.)', 'Nine days at sea without seeing land. Then a port call in a city you\'d only seen in movies.', 'General quarters drill at 3 a.m. You were at your station in 90 seconds.', 'Steel beach picnic on the flight deck. Burgers in the middle of the ocean.', 'You watched a sunrise from the deck with nothing but water in every direction.'] },
        airforce: { icon: '✈️', name: 'Air Force', deploy: 0.05, risk: 0.0004, peace: 0.02, happy: 2, boot: 'Seven and a half weeks of basic at Lackland. The dorms are nicer than anyone else\'s. The other branches never let you forget it.',
            enl: ['Airman Basic', 'Airman First Class', 'Senior Airman', 'Staff Sergeant', 'Technical Sergeant', 'Master Sergeant', 'Chief Master Sergeant'],
            off: ['Second Lieutenant', 'First Lieutenant', 'Captain', 'Major', 'Lieutenant Colonel', 'Colonel', 'General'],
            stories: ['You watched a jet take off from the flight line at sunrise. Still gives you chills.', 'The base gym, the base pool, the base golf course. The other branches call it "Chair Force." You call it quality of life.', 'You aced your career-field certification. Civilian employers love that one.', 'Night shift on the flight line, fixing a jet so it could fly at dawn.', 'An exchange program put you on a base overseas for a month. You learned to order coffee in a new language.'] },
        coastguard: { icon: '🛟', name: 'Coast Guard', deploy: 0.015, risk: 0.0002, peace: 0.015, happy: 1, rescue: true, boot: 'Eight weeks at Cape May: water survival, knots, and learning that "Semper Paratus" means "always ready," even at 4 a.m.',
            enl: ['Seaman Recruit', 'Seaman', 'Petty Officer 3rd Class', 'Petty Officer 2nd Class', 'Petty Officer 1st Class', 'Chief Petty Officer', 'Master Chief'],
            off: ['Ensign', 'Lieutenant (junior grade)', 'Lieutenant', 'Lieutenant Commander', 'Commander', 'Captain', 'Admiral'],
            stories: ['You pulled a fisherman out of 8-foot seas. He hugged you and cried.', 'Hurricane season: three rescues in one night. You slept for 14 hours after.', 'You boarded a boat carrying 2 tons of smuggled cargo. It made the news.', 'A family\'s sailboat lost power at night. Your crew towed them home at dawn.', 'Ice rescue training in freezing water. You will never complain about cold showers again.'] },
        space: { icon: '🛰️', name: 'Space Force', deploy: 0.004, risk: 0.00005, peace: 0.005, happy: 1, boot: 'Basic training, then technical school: orbital mechanics, satellite operations, and a lot of screens.',
            enl: ['Specialist 1', 'Specialist 3', 'Specialist 4', 'Sergeant', 'Technical Sergeant', 'Master Sergeant', 'Chief Master Sergeant'],
            off: ['Second Lieutenant', 'First Lieutenant', 'Captain', 'Major', 'Lieutenant Colonel', 'Colonel', 'General'],
            stories: ['You tracked a piece of space junk the size of a refrigerator past a satellite with 200 meters to spare.', 'Your team kept the GPS satellites healthy. Millions of phones found their way home because of you.', 'Someone asked if you\'ve been to space. No. Your desk is in Colorado.', 'A launch you supported went up perfectly. The whole room cheered.', 'You briefed a general on orbital threats. Your hands only shook a little.'] }
    };
    MIL.CONTRACT = 48;      // months in a first enlistment
    MIL.HOUSING = 900;      // monthly housing allowance (tax-free in real life), included in pay
    MIL.HAZARD = 450;       // extra pay while deployed in a war zone
    MIL.GI_BILL = 150000;   // education benefit after 36 months of service
    MIL.SGLI = 500000;      // military life insurance
    MIL.GRATUITY = 100000;  // death gratuity paid to the family

    // ---- World news: tension and war ---------------------------------------------------------------------
    const PLACES = ['the Northern Straits', 'the Varan Peninsula', 'the Calder Gulf', 'the Ostrava Highlands', 'the Seraph Islands', 'the Talmar Basin', 'the Kestrel Coast'];
    MIL.world = (s) => (s.world = s.world || { tension: U.randInt(10, 35), war: null, wars: 0 });
    MIL.atWar = (s) => !!(MIL.world(s).war);
    MIL.newsLabel = (s) => { const w = MIL.world(s); return w.war ? `⚔️ At war in ${w.war.place}` : w.tension >= 65 ? '⚠️ Tensions rising overseas' : w.tension >= 40 ? '🗞️ Uneasy headlines' : '🕊️ Peacetime'; };
    MIL.worldTick = (s) => {
        const w = MIL.world(s);
        if (w.war) {
            w.war.months++;
            if (w.war.months >= w.war.length) {
                G.note('🕊️ The war is over', `After ${Math.round(w.war.months / 12 * 10) / 10} years, a ceasefire in ${w.war.place} holds. Troops start coming home.`, 'good');
                w.war = null; w.tension = U.randInt(15, 30);
            } else if (U.chance(0.04)) G.note('📺 War in the news', U.pick([`Heavy fighting in ${w.war.place} leads every newscast.`, `A memorial service for troops lost in ${w.war.place} was on every channel.`, `Protests at home over the war in ${w.war.place}. Everyone has an opinion.`, `The headlines say the war in ${w.war.place} is "turning a corner." They said that last year too.`]), 'info');
            return;
        }
        w.tension = U.clamp(w.tension + U.gauss() * 5 + (42 - w.tension) * 0.03, 0, 100); // wanders around a middle level
        if (w.tension >= 60 && U.chance(0.04)) G.note('🗞️ Trouble overseas', 'Tensions are rising abroad. Analysts on TV keep using the word "escalation."', 'info');
        if (w.tension >= 68 && U.chance(0.06)) {
            w.war = { place: U.pick(PLACES), months: 0, length: U.randInt(14, 60) }; w.wars++;
            if (typeof s.economy === 'number') s.economy = U.clamp(s.economy - 6, 0, 100);
            G.note('⚔️ War breaks out', `The country is at war in ${w.war.place}. Markets dropped on the news, and military units are getting deployment orders.`, 'bad');
        }
    };

    // ---- Your service --------------------------------------------------------------------------------------
    MIL.hasBachelor = (s) => !!(BG.professions && BG.professions.hasBachelor && BG.professions.hasBachelor(s));
    MIL.rankTitle = (m) => MIL.BRANCHES[m.branch][m.officer ? 'off' : 'enl'][m.rank];
    MIL.basePay = (m) => (m.officer ? OFF_PAY : ENL_PAY)[m.rank][0];
    MIL.pay = (m) => MIL.basePay(m) + MIL.HOUSING + (m.deployed > 0 && m.combat ? MIL.HAZARD : 0);
    MIL.serving = (s) => !!(s.military && s.military.active && s.job && s.job.title.endsWith(`, ${MIL.BRANCHES[s.military.branch].name}`));
    MIL.block = (s, officer) => {
        const a = age(s);
        if (!adult(s)) return 'You can enlist at 18';
        if (MIL.serving(s)) return 'Already serving';
        if (s.milPension) return 'You\'ve already retired from the military';
        if (s.venture) return 'You\'re running a startup';
        if (s.training && D.PROGRAMS[s.training.id] && !D.PROGRAMS[s.training.id].part) return 'Finish your training program first';
        if (officer && !MIL.hasBachelor(s)) return 'Officers need a bachelor\'s degree';
        if (a > (officer ? 41 : 39)) return `Too old to ${officer ? 'commission' : 'enlist'} (${officer ? 41 : 39} max)`;
        if (s.kid && s.kid.record >= 3) return 'Your criminal record disqualifies you';
        return '';
    };
    MIL.enlist = (s, key) => {
        const [branch, kind] = String(key).split(':'), B = MIL.BRANCHES[branch], officer = kind === 'off';
        if (!B) return false;
        const block = MIL.block(s, officer);
        if (block) { G.note('Can\'t sign up', block, 'bad'); return false; }
        if (BG.professions && s.profession) s.profession = null;
        if (s.creative && s.creative.fulltime) s.creative.fulltime = false;
        s.military = { active: true, branch, officer, rank: 0, months: 0, total: (s.military && s.military.total) || 0, rankMonths: 0, deployed: 0, combat: false, deployments: (s.military && s.military.deployments) || 0, contractEnd: MIL.CONTRACT };
        s.unemployedMonths = 0; s.jobOffers = [];
        s.job = { title: `${MIL.rankTitle(s.military)}, ${B.name}`, mode: 'onsite', happinessMod: B.happy || 0 };
        s.income = MIL.pay(s.military);
        G.adjust(s, 'happiness', -3);
        G.note(`${B.icon} You joined the ${B.name}`, `${B.boot} ${officer ? 'You commissioned as an officer.' : 'You enlisted.'} Pay: ${U.money(s.income)}/mo including a ${U.money(MIL.HOUSING)} housing allowance. Your contract is ${MIL.CONTRACT / 12} years.${MIL.atWar(s) ? ' The country is at war: deployment is likely.' : ''}`, 'good');
        return true;
    };
    MIL.canLeave = (s) => MIL.serving(s) && (s.military.months >= s.military.contractEnd || s.military.total >= 240) && !(s.military.deployed > 0); // 20 years: free to retire
    MIL.leave = (s) => {
        const m = s.military; if (!MIL.serving(s)) return false;
        if (m.deployed > 0) { G.note('Not while deployed', 'You can\'t leave in the middle of a deployment.', 'bad'); return false; }
        if (m.months < m.contractEnd && m.total < 240) { G.note('Under contract', `Your contract runs ${m.contractEnd - m.months} more months.`, 'bad'); return false; }
        const B = MIL.BRANCHES[m.branch], yrs = m.total / 12;
        m.active = false;
        if (yrs >= 20) {
            const pct = Math.min(0.75, 0.025 * Math.floor(yrs));
            s.milPension = Math.round(MIL.basePay(m) * pct / 10) * 10;
            G.note(`${B.icon} Retired from the ${B.name}`, `${Math.floor(yrs)} years of service, retiring as a ${MIL.rankTitle(m)}. Your pension: ${U.money(s.milPension)}/mo for life (${Math.round(pct * 100)}% of base pay).`, 'good');
        } else G.note(`${B.icon} Honorable discharge`, `You left the ${B.name} as a ${MIL.rankTitle(m)} after ${Math.round(yrs * 10) / 10} years.${m.total >= 36 ? ` The GI Bill (${U.money(s.giBill || 0)} left) pays for training programs.` : ''} Veterans get a leg up with many employers.`, 'good');
        s.previousIncome = s.income; s.income = 0; s.unemployedMonths = 1; s.job = { title: 'Job hunting', mode: 'onsite', happinessMod: 0 };
        return true;
    };
    MIL.reup = (s) => {
        const m = s.military; if (!MIL.serving(s) || m.months < m.contractEnd - 6) return false;
        const bonus = U.randInt(10, 30) * 1000;
        m.contractEnd = m.months + 48; s.cash += bonus;
        G.note('📝 Re-enlisted', `Four more years. Re-enlistment bonus: ${U.money(bonus)}.`, 'good');
        return true;
    };
    MIL.tick = (s) => {
        const m = s.military; if (!(m && m.active)) return;
        const B = MIL.BRANCHES[m.branch];
        // Took another job (or got pulled into something else): service is over.
        if (!MIL.serving(s)) { m.active = false; return; }
        m.months++; m.total++; m.rankMonths++;
        if (m.total === 36 && !s.giBillGiven) { s.giBillGiven = true; s.giBill = MIL.GI_BILL; G.note('🎓 GI Bill earned', `Three years of service: you've earned ${U.money(MIL.GI_BILL)} in education benefits. It pays for training programs (Work tab), even after you leave.`, 'good'); }
        if (m.total === 240) G.note(`${B.icon} 20 years of service`, 'You can retire now with a pension for life, or keep serving for a bigger one.', 'good');
        if (m.months === m.contractEnd - 6) G.note('📝 Your contract is almost up', 'Six months left. Re-enlist for a bonus, or get ready to leave (Work tab).', 'info');
        // Promotions
        const ladder = m.officer ? OFF_PAY : ENL_PAY, step = ladder[m.rank];
        if (step[1] && m.rankMonths >= step[1] && U.chance(0.15 + (m.deployments ? 0.04 : 0))) {
            m.rank++; m.rankMonths = 0; G.adjust(s, 'happiness', 7);
            G.note(`${B.icon} Promoted: ${MIL.rankTitle(m)}`, `New rank, new pay: ${U.money(MIL.basePay(m) + MIL.HOUSING)}/mo with housing.`, 'good');
        }
        // Deployments
        const war = MIL.atWar(s);
        if (m.deployed > 0) {
            m.deployed--;
            G.adjust(s, 'happiness', -2); G.adjust(s, 'stress', 2);
            if (s.partner && typeof s.partner.score === 'number') s.partner.score = U.clamp(s.partner.score - 0.8, 0, 100);
            if (m.combat && war) {
                if (U.chance(B.risk)) { s.dead = true; s.deathMonth = s.month; s.deathCause = `killed in action in ${MIL.world(s).war.place}`; G.note('🕯️ Killed in action', `${s.player.first} was killed in action in ${MIL.world(s).war.place}, serving in the ${B.name}. A flag was folded and handed to the family.`, 'bad'); return; }
                if (U.chance(B.risk * 3)) { G.adjust(s, 'happiness', -15); G.adjust(s, 'stress', 15); G.note('🎖️ Wounded in action', 'An explosion near your unit. You were wounded and evacuated, and you\'ll carry it with you. They gave you a Purple Heart.', 'bad'); m.deployed = 0; }
                else if (U.chance(0.05)) G.note(`${B.icon} Deployed`, U.pick(['A rocket attack at 2 a.m. Everyone made it to the bunker.', 'Mail call: a care package from home. You shared the cookies with the whole unit.', 'A video call home with a terrible connection. You still smiled for an hour after.', 'You lost a friend this month. You don\'t want to talk about it.']), 'info');
            } else if (U.chance(0.05)) G.note(`${B.icon} Away from home`, B.sea ? 'Month after month at sea. Email works on Tuesdays, sometimes.' : 'Training rotation overseas. Long days, strange food, good people.', 'info');
            if (m.deployed === 0) { m.combat = false; G.adjust(s, 'happiness', 10); G.note('🏡 Home again', 'Your deployment is over. Someone was holding a sign with your name at the airport.', 'good'); }
        } else if (war && U.chance(B.deploy)) {
            m.deployed = U.randInt(6, 12); m.combat = true; m.deployments++;
            G.note(`${B.icon} Deployment orders`, `You're deploying to ${MIL.world(s).war.place} for ${m.deployed} months. Hazard pay: +${U.money(MIL.HAZARD)}/mo.`, 'bad');
        } else if (U.chance(B.peace)) {
            m.deployed = B.sea ? U.randInt(6, 9) : U.randInt(3, 6); m.combat = false; m.deployments++;
            G.note(`${B.icon} ${B.sea ? 'Shipping out' : 'Training rotation'}`, `${m.deployed} months away from home.${B.sea ? ' A long cruise with port calls along the way.' : ''}`, 'info');
        } else if (U.chance(0.05)) G.note(`${B.icon} Life in the ${B.name}`, U.pick(B.stories), 'info');
        if (B.rescue && U.chance(0.0004)) { s.dead = true; s.deathMonth = s.month; s.deathCause = 'lost at sea during a rescue'; G.note('🕯️ Lost at sea', `${s.player.first} was lost at sea during a rescue in a storm. Everyone they pulled out of the water that night made it home.`, 'bad'); return; }
        m.rankMonths = Math.max(0, m.rankMonths);
        s.income = MIL.pay(m);
        s.job.title = `${MIL.rankTitle(m)}, ${B.name}`;
    };

    // ---- Money hooks: pension in the budget, GI Bill pays for training -------------------------------------
    if (R && R.budget) {
        const budget = R.budget;
        R.budget = (s, ...rest) => {
            const b = budget(s, ...rest);
            if (adult(s) && s.milPension && b && b.lines) { b.lines.push({ key: 'milpension', label: '🎖️ Military pension', amount: s.milPension, taxable: true }); if (typeof b.toCash === 'number') b.toCash += s.milPension; if (typeof b.net === 'number') b.net += s.milPension; }
            return b;
        };
    }
    if (BG.professions && BG.professions.enroll) {
        const enroll = BG.professions.enroll;
        BG.professions.enroll = (s, id, ...rest) => {
            const p = D.PROGRAMS[id];
            if (p && !p.part && MIL.serving(s) && !MIL.canLeave(s)) { G.note('You\'re still serving', `Full-time programs have to wait until your contract ends (${s.military.contractEnd - s.military.months} months). Part-time programs work.`, 'bad'); return false; }
            if (p && !p.part && MIL.serving(s)) MIL.leave(s);
            const covered = p && s.giBill > 0 ? Math.min(p.cost, s.giBill) : 0;
            if (covered) s.cash += covered;
            const ok = enroll(s, id, ...rest);
            if (covered && ok) { s.giBill -= covered; G.note('🎓 GI Bill', `Your GI Bill covered ${U.money(covered)} of tuition. ${U.money(s.giBill)} left.`, 'good'); }
            else if (covered) s.cash -= covered;
            return ok;
        };
    }

    // Quitting or taking a civilian offer while serving goes through the contract rules.
    if (BG.career) {
        const C = BG.career;
        if (C.quit) { const quit = C.quit; C.quit = (s, ...r) => MIL.serving(s) ? MIL.leave(s) : quit(s, ...r); }
        if (C.accept) { const accept = C.accept; C.accept = (s, ...r) => { if (MIL.serving(s)) { if (!MIL.leave(s)) return false; } return accept(s, ...r); }; }
    }

    // ---- Military parents ----------------------------------------------------------------------------------
    // Parent job titles and which branch they serve in. They appear in D.PARENT_JOBS (working and middle class).
    MIL.PARENT_JOBS = { 'Army sergeant': 'army', 'Marine': 'marines', 'Navy sailor': 'navy', 'Coast Guard petty officer': 'coastguard', 'Army officer': 'army', 'Air Force officer': 'airforce', 'Navy officer': 'navy', 'Space Force officer': 'space' };
    if (D.PARENT_JOBS) {
        D.PARENT_JOBS.working.push('Army sergeant', 'Marine', 'Navy sailor', 'Coast Guard petty officer');
        D.PARENT_JOBS.middle.push('Army officer', 'Air Force officer', 'Navy officer', 'Space Force officer');
    }
    const PJ = BG.parentjobs, KL = BG.kidlife, F = BG.family;
    if (PJ && PJ.JOBS) {
        const P = (branch, perk, stories, extra = {}) => ({ icon: MIL.BRANCHES[branch].icon, perk, skill: 'drive', warm: 0.45, away: 0.25, flag: 'military', branch, stories, ...extra });
        Object.assign(PJ.JOBS, {
            'Army sergeant': P('army', 'Disciplined, steady, and deploys when there\'s a war. The family moves every few years.', ['{p} taught you to make your bed so tight a coin bounces off it.', '{p} told you about the first soldier {they} ever trained. They\'re a sergeant now too.', '{p} did push-ups with you on {their} back. Then you did push-ups with the cat on yours.']),
            'Marine': P('marines', 'Tough, loyal, first to deploy in a war. "Once a Marine, always a Marine."', ['{p} woke up at 0500. On a Saturday. For fun.', '{p} told you what "Semper Fi" means. Always faithful. {They} meant it about you too.', '{p} took you to the Marine Corps birthday ball. You had cake cut with a sword.'], { warm: 0.4 }),
            'Navy sailor': P('navy', 'Away at sea for months at a time, even in peacetime. Brings souvenirs from every port.', ['{p} sent a postcard from a port you couldn\'t find on the map.', '{p} taught you to tie a bowline knot. You tied everything in the house.', '{p} described a storm at sea where the waves were taller than the ship.'], { away: 0.45 }),
            'Coast Guard petty officer': P('coastguard', 'Saves lives at sea and stays close to home. Dangerous on stormy nights.', ['{p} pulled a family out of the water during a storm last night. {They} {were} on the news.', '{p} taught you how to stay afloat for an hour. You hope you never need it.', '{p} came home soaked, exhausted, and smiling. Everyone made it.'], { warm: 0.55 }),
            'Army officer': P('army', 'A leader who brings work home: plans, briefings, and deployments when there\'s a war.', ['{p} explained how {they} plan a mission. It sounded like the world\'s hardest group project.', '{p} let you sit in {their} office on base. Everyone saluted {them}. It was so cool.', '{p} taught you that leaders eat last.'], { warm: 0.4, help: 0.6, skill: 'social' }),
            'Air Force officer': P('airforce', 'Good pay, nice bases, fewer deployments than the other branches.', ['{p} took you to an air show. A jet flew so low you felt it in your chest.', '{p} showed you the flight line at sunset. You want to fly someday.', '{p} brought you a patch from {their} squadron. It\'s on your backpack.'], { warm: 0.5, help: 0.8, skill: 'smarts' }),
            'Navy officer': P('navy', 'Commands sailors at sea. Long deployments, big responsibility.', ['{p} let you see the bridge of {their} ship. You pressed nothing. Mostly.', '{p} called from the middle of the Pacific. The connection was terrible. You didn\'t care.', '{p} taught you to navigate by the stars on the back porch.'], { away: 0.45, help: 0.6, skill: 'smarts' }),
            'Space Force officer': P('space', 'Tracks satellites from a base in Colorado. Almost never deploys.', ['{p} showed you a satellite crossing the night sky. "I talked to that one today."', '{p} explained orbits with a ball on a string. You get it now.', 'Someone asked if {p} is an astronaut. {They} sighed.'], { warm: 0.55, help: 1.2, skill: 'smarts' })
        });
        // Deployments and moves.
        const tick = PJ.tick;
        PJ.tick = (s, ...rest) => {
            const out = tick(s, ...rest);
            if (!(s.stage === 'child' && s.kid && s.family)) return out;
            const war = MIL.atWar(s);
            for (const p of s.family.parents) {
                const j = PJ.of(p); if (!j || j.flag !== 'military' || !p.alive || p.isFormerSelf) continue;
                const B = MIL.BRANCHES[j.branch];
                if (p.deployed > 0) {
                    p.deployed--;
                    if (U.chance(0.35)) F.adjustBond(s, -1, p.id);
                    G.adjust(s, 'happiness', -1);
                    if (p.combat && war && U.chance(B.risk)) { p._onJob = true; p._kia = true; G.note(`🕯️ ${p.role} was killed in action`, U.pf(p, `${p.name} was killed in ${MIL.world(s).war.place}. Two officers in dress uniform came to the door. You'll remember the knock forever.`), 'bad'); KL.parentDies(s, p); continue; }
                    if (U.chance(0.12)) G.note(`✉️ A letter from ${p.role}`, U.pf(p, U.pick(['{p} wrote that {they} look{s} at your picture every night.', '{p} sent a video message. {They} looked tired but smiled the whole time.', 'A package arrived with a drawing {p} made of you. It\'s terrible. You love it.', '{p} called on a crackly line for five minutes. You talked about nothing. It was perfect.']).replace(/\{p\}/g, p.role)), 'info');
                    if (p.deployed === 0) { p.combat = false; F.adjustBond(s, 3, p.id); G.adjust(s, 'happiness', 12); G.note(`🏡 ${p.role} came home!`, U.pf(p, `You ran across the whole airport. ${p.name} dropped {their} bag and caught you mid-air.`), 'good'); }
                } else if (war && U.chance(B.deploy)) {
                    p.deployed = U.randInt(6, 12); p.combat = true; G.adjust(s, 'happiness', -8);
                    G.note(`${B.icon} ${p.role} is deploying`, U.pf(p, `${p.name} got orders for ${MIL.world(s).war.place}: ${p.deployed} months. {They} hugged you for a long time at the door.`), 'bad');
                } else if (U.chance(B.peace)) {
                    p.deployed = B.sea ? U.randInt(6, 9) : U.randInt(3, 6); p.combat = false;
                    G.note(`${B.icon} ${p.role} ${B.sea ? 'shipped out' : 'left for a training rotation'}`, U.pf(p, `${p.name} will be gone ${p.deployed} months. {They} left a note under your pillow.`), 'info');
                } else if (U.chance(0.012) && s.kid) {
                    G.adjust(s, 'happiness', -6); if (s.kid.skills) s.kid.skills.social = U.clamp((s.kid.skills.social || 0) + 1, 0, 100);
                    G.note('📦 Moving again', U.pf(p, `${p.name} got orders to a new base. New house, new school, new friends. Again. You\'re getting good at first days.`), 'info');
                }
            }
            return out;
        };
        // Military life insurance and benefits for a parent killed in action.
        const cover = PJ.cover;
        PJ.cover = (s, p) => { if (!p.cover && MIL.PARENT_JOBS[p.job]) { const c = cover(s, p); c.group = MIL.SGLI; c.groupLabel = '🎖️ military life insurance (SGLI)'; return c; } return cover(s, p); };
        if (KL && KL.parentDies) {
            const dies = KL.parentDies;
            KL.parentDies = (s, p, ...rest) => {
                const kia = !!p._kia; delete p._kia;
                if (kia) p._onJob = false; // handled here instead of workers' comp
                const together = s.family && s.family.together && s.family.parents.some(x => x.alive && x !== p);
                const out = dies(s, p, ...rest);
                if (kia) {
                    const f = s.family, kids = 1 + (KL.bornSibs ? KL.bornSibs(s).filter(x => KL.sibAge(s, x) < 18).length : 0);
                    if (together) f.savings += MIL.GRATUITY; else KL.receive(s, Math.round(MIL.GRATUITY / (1 + (KL.bornSibs ? KL.bornSibs(s).length : 0))), 'The military death gratuity');
                    const dic = 1750 + 430 * kids;
                    (f.survivor = f.survivor || []).push({ kind: 'dic', amt: dic, from: p.name });
                    G.note('🎖️ Survivor benefits', `The military also paid a ${U.money(MIL.GRATUITY)} death gratuity, and Veterans Affairs will pay the family ${U.money(dic)} a month. ${p.name} was buried with full honors.`, 'info');
                }
                return out;
            };
        }
        const badge = PJ.badge;
        PJ.badge = (p) => { const b = badge(p), s = BG.state && BG.state.current; return MIL.PARENT_JOBS[p.job] && p.alive ? b.replace('</span>', `${p.deployed > 0 ? ` · ${p.combat ? '⚔️ deployed to a war zone' : '🌊 away on deployment'} (${p.deployed} mo left)` : ''}${s && MIL.atWar(s) ? '' : ''}</span>`) : b; };
    }

    // ---- Wiring: the world ticks every month for everyone; your service ticks with the professions ------
    if (BG.economy && BG.economy.tick) { const et = BG.economy.tick; BG.economy.tick = (s, ...r) => { const out = et(s, ...r); try { MIL.worldTick(s); } catch (e) { console.error('military world', e); } return out; }; }
    if (BG.professions && BG.professions.tick) { const pt = BG.professions.tick; BG.professions.tick = (s, ...r) => { const out = pt(s, ...r); try { MIL.tick(s); } catch (e) { console.error('military', e); } return out; }; }

    // ---- Work tab card ---------------------------------------------------------------------------------------
    const V = BG.views, add = (n, fn) => BG.actions && BG.actions.add && BG.actions.add(n, fn), S = () => BG.state.current;
    add('mil-enlist', (k) => MIL.enlist(S(), k));
    add('mil-leave', () => MIL.leave(S()));
    add('mil-reup', () => MIL.reup(S()));
    MIL.card = (s) => {
        if (!adult(s) || !V || !V.helpers) return '';
        const { btn, card, esc, meter } = V.helpers, $ = U.money, m = s.military;
        const news = `<p class="small">🌍 World news: <b>${MIL.newsLabel(s)}</b></p>`;
        if (MIL.serving(s)) {
            const B = MIL.BRANCHES[m.branch], left = m.contractEnd - m.months;
            const status = m.deployed > 0 ? `${m.combat ? `⚔️ Deployed to ${esc(MIL.world(s).war ? MIL.world(s).war.place : 'a war zone')}` : B.sea ? '🌊 At sea' : '✈️ On a training rotation'}: ${m.deployed} months left` : '🏠 Stateside';
            return card(`${B.icon} ${B.name}`, `${news}<div class="focus-box"><div>${B.icon} <b>${esc(MIL.rankTitle(m))}</b> · ${m.officer ? 'Officer' : 'Enlisted'}</div><small>${$(s.income)}/mo (includes ${$(MIL.HOUSING)} housing${m.deployed > 0 && m.combat ? ` + ${$(MIL.HAZARD)} hazard pay` : ''}) · ${Math.floor(m.total / 12)} yrs ${m.total % 12} mo of service · ${m.deployments} deployment${m.deployments === 1 ? '' : 's'}</small><small>${status}</small></div>
                <p class="small">${left > 0 ? `Contract: ${left} months left.` : 'Your contract is done: you can leave or keep serving.'} ${m.total >= 240 ? `Retire now for a pension of about ${$(Math.round(MIL.basePay(m) * Math.min(0.75, 0.025 * Math.floor(m.total / 12))))}/mo for life.` : `${Math.max(0, 240 - m.total)} more months until a 20-year pension.`}</p>
                ${s.giBill ? `<p class="small">🎓 GI Bill: ${$(s.giBill)} for training programs.</p>` : m.total < 36 ? `<p class="small">🎓 GI Bill unlocks after 3 years (${36 - m.total} months to go).</p>` : ''}
                <div class="row wrap">${left <= 6 ? btn('mil-reup', '📝 Re-enlist (bonus)', { small: true }) : ''}${btn('mil-leave', m.total >= 240 ? '🎖️ Retire with pension' : 'Leave the service', { small: true, kind: 'ghost', disabled: !MIL.canLeave(s) })}</div>`);
        }
        const offOk = !MIL.block(s, true), enlOk = !MIL.block(s, false);
        const rows = Object.entries(MIL.BRANCHES).map(([id, B]) => {
            const riskWord = B.risk >= 0.002 ? 'highest combat risk' : B.risk >= 0.0012 ? 'high combat risk' : B.risk >= 0.0005 ? 'some combat risk' : B.risk >= 0.0002 ? 'low risk' : 'very low risk';
            return `<div class="shop-item"><div class="shop-icon">${B.icon}</div><div class="shop-info"><strong>${B.name}</strong><small>${riskWord}${B.sea ? ' · long sea deployments' : ''}${B.rescue ? ' · rescues at home' : ''}${B.happy > 0 ? ' · best quality of life' : B.happy < 0 ? ' · toughest training' : ''}</small><small>Enlisted from ${$(ENL_PAY[0][0] + MIL.HOUSING)}/mo · Officer from ${$(OFF_PAY[0][0] + MIL.HOUSING)}/mo</small></div><div class="row">${btn('mil-enlist', 'Enlist', { arg: `${id}:enl`, small: true, disabled: !enlOk })}${btn('mil-enlist', 'Officer', { arg: `${id}:off`, small: true, kind: 'ghost', disabled: !offOk })}</div></div>`;
        }).join('');
        const why = MIL.block(s, false) || (MIL.block(s, true) ? `Officer: ${MIL.block(s, true)}` : '');
        return card('🎖️ Military service', `${news}<p class="muted small">Steady pay plus housing, promotions with time, the GI Bill after 3 years and a pension after 20. You sign a ${MIL.CONTRACT / 12}-year contract, and in wartime you'll likely deploy.${s.milPension ? ` You draw a ${$(s.milPension)}/mo military pension.` : ''}${why ? ` <b>${esc(why)}</b>` : ''}</p><div class="shop">${rows}</div>`);
    };
    if (V && V.work) { const work = V.work; V.work = (s) => work(s) + MIL.card(s); }
})(window.BG = window.BG || {});
