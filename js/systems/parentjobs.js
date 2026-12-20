/* Parent jobs: what your parents do for a living shapes your childhood, not just the family's income.
   Every job in D.PARENT_JOBS has an entry here:
     perk     one line shown on the Family tab
     skill    the skill their stories and lessons build (smarts, athletic, creative, social, drive, business)
     help     extra homework help when you ask (teachers best): +grades and +skill
     warm     how often they have a good parenting moment (patient, caring jobs are higher)
     away     how often long hours or travel cost you time with them (small bond drain)
     risk     extra chance per month of dying on the job while they work (police, truckers, electricians...)
     scare    chance per month of a close call that scares the family
     stories  things they tell you about their day at dinner
     flag     a special perk: lawyer (gets you out of trouble), cop (you can't hide anything), interest
              (pays interest on your savings), discount, fixer, doctor (you heal and feel better faster)
   Only during childhood (and risk while they're still working, under 65). */
(function (BG) {
    const U = BG.util, G = BG.game, D = BG.data, F = BG.family, CH = BG.childhood, KL = BG.kidlife;
    const PJ = BG.parentjobs = {};
    const sk = (s, k, n) => { if (!s.kid || !s.kid.skills) return; const v = s.kid.skills[k] || 0; s.kid.skills[k] = U.clamp(v + (n > 0 ? n * Math.pow(1 - v / 100, 1.6) : n), 0, 100); };
    const age = (s) => U.age(s.month, s);
    const kid = (s) => s.stage === 'child' && s.kid && s.family;
    const working = (s, p) => p.alive && !p.isFormerSelf && KL && KL.parentAge(s, p) < 65 && !(p.between > 0);

    PJ.JOBS = {
        // ---- Poverty ----
        'Cashier': { icon: '🛒', perk: 'Knows every coupon trick. Teaches you to make a dollar stretch.', skill: 'business', warm: 0.3, away: 0.2, flag: 'discount',
            stories: ['{p} told you about a customer who paid for a $3 coffee entirely in pennies. {They} counted all 300.', '{p} showed you how {they} stack coupons. You saved $11 on groceries together.', 'A lady yelled at {p} about a price {they} don\'t set. {p} smiled the whole time. You learned something about patience.'] },
        'Home health aide': { icon: '🩺', perk: 'Gentle and patient: spends all day caring for people, and it shows at home.', skill: 'social', warm: 0.75, away: 0.25,
            stories: ['{p} told you about Mr. Alvarez, 94, who still flirts with every nurse. You laughed so hard.', '{p} came home sad. One of {their} clients passed away. {They} hugged you extra long.', '{p} brought home a crossword from Mrs. Kim, who wanted "the smart grandkid" to try it.'] },
        'Dishwasher': { icon: '🍽️', perk: 'Brings home leftovers from the restaurant. Long, late shifts.', skill: 'drive', warm: 0.3, away: 0.4,
            stories: ['{p} brought home a whole tray of leftover tiramisu. Best night of the month.', '{p}\'s hands were red and cracked from the hot water. You rubbed lotion on them.', '{p} told you the head chef threw a pan today. Restaurant kitchens are wild.'] },
        'Warehouse picker': { icon: '📦', perk: 'Night shifts and sore feet. Hard physical work, with some risk of injury.', skill: 'athletic', warm: 0.3, away: 0.45, risk: 0.00008, scare: 0.008, scareText: '{p} got hurt when a shelf of boxes came down. A few stitches and a week off unpaid. Everyone was rattled.',
            stories: ['{p} walked 14 miles on the warehouse floor today. {They} fell asleep on the couch in {their} work boots.', '{p} told you the robots at work are getting smarter. {They} sounded worried.', '{p} hit {their} pick rate record and got a $25 gift card. {They} spent it on you.'] },
        'Between jobs': { icon: '🔎', perk: 'Home more than most parents, but money is tight and the job hunt is stressful.', skill: 'drive', warm: 0.55, away: 0,
            stories: ['{p} had three interviews this week. You helped {them} practice in the kitchen.', '{p} walked you to school every day this month. You liked that.', '{p} got a "no" letter and pretended it didn\'t matter. You could tell it did.'] },
        // ---- Working class ----
        'Truck driver': { icon: '🚚', perk: 'Gone for weeks at a time, but every trip home comes with a souvenir. Long hours on the road carry real risk.', skill: 'drive', warm: 0.35, away: 0.6, risk: 0.00022, scare: 0.01, scareText: '{p} was in a jackknife accident on the interstate. {They} walked away, but the truck didn\'t. You couldn\'t sleep that night.',
            stories: ['{p} called from Nevada and described a sunset so pretty {they} pulled over.', '{p} brought you a snow globe from Tennessee. Your shelf is filling up.', '{p} taught you trucker CB slang. You are now a "good buddy."', '{p} drove 11 hours straight to make it home for your birthday.'] },
        'Electrician': { icon: '⚡', perk: 'Can fix anything in the house and teaches you how. Live wires are dangerous work.', skill: 'drive', warm: 0.45, away: 0.3, risk: 0.00012, scare: 0.008, flag: 'fixer', scareText: '{p} got a bad shock on a job site and spent a night in the hospital. {They} said "occupational hazard" like it was nothing.',
            stories: ['{p} taught you to wire a light switch. You flipped it on and off 40 times.', '{p} rewired the whole garage on a Saturday and let you hold the flashlight.', '{p} told you about a house where every outlet was wired backwards. "People," {they} sighed.'] },
        'Nursing assistant': { icon: '🧑‍⚕️', perk: 'Caring and calm in a crisis. When you\'re sick, you\'re in good hands.', skill: 'social', warm: 0.65, away: 0.3, flag: 'doctor',
            stories: ['{p} worked a double and still made you pancakes.', '{p} told you about a patient who remembered {their} name after a month of not remembering anything.', '{p} taught you how to take your own pulse. You checked it all day.'] },
        'Mechanic': { icon: '🔧', perk: 'Teaches you engines and keeps the family car alive forever.', skill: 'drive', warm: 0.45, away: 0.25, risk: 0.00004, flag: 'fixer',
            stories: ['{p} let you change the oil on the family car. You got more on yourself than in the car.', '{p} told you a customer\'s "weird noise" was a squirrel living in the engine.', '{p} can tell what\'s wrong with a car just by listening to it. You\'re trying to learn.'] },
        'Retail manager': { icon: '🏷️', perk: 'Employee discount! But holidays mean long hours at the store.', skill: 'business', warm: 0.4, away: 0.35, flag: 'discount',
            stories: ['{p} survived Black Friday. {They} came home and lay face-down on the floor for an hour.', '{p} hired a teenager today and told you what made {them} stand out. Taking notes.', '{p} used {their} employee discount to get you the shoes you wanted.'] },
        'Line cook': { icon: '🍳', perk: 'The best food in the neighborhood, every night. Late shifts and kitchen burns.', skill: 'creative', warm: 0.45, away: 0.4,
            stories: ['{p} taught you to flip an egg in the pan without a spatula. You dropped four.', '{p} made restaurant-quality pasta at home on {their} night off. Everyone was quiet while eating.', '{p} came home smelling like garlic and fryer oil, as usual. You love that smell now.', '{p} showed you {their} burn scars and told you the story of each one.'] },
        // ---- Middle class ----
        'Teacher': { icon: '🍎', perk: 'Great at homework help and patient at home. Summers off together.', skill: 'smarts', help: 2.2, warm: 0.8, away: 0.15,
            stories: ['{p} graded papers at the kitchen table and let you use the red pen on one (with permission).', '{p} told you about a kid in class who finally learned to read this month. {They} teared up.', '{p} knew exactly how to explain fractions so they made sense. Finally.', '{p} turned dinner into a trivia game. You won three rounds.'] },
        'Nurse': { icon: '💉', perk: 'Calm, caring and knows medicine. You heal faster and worry less.', skill: 'smarts', help: 0.6, warm: 0.65, away: 0.35, flag: 'doctor',
            stories: ['{p} worked three 12-hour shifts in a row and still came to your recital.', '{p} told you the ER was "a full moon kind of night." You didn\'t ask what that meant.', '{p} taught you how to clean and bandage a cut properly. You practiced on your stuffed animals.'] },
        'Accountant': { icon: '🧮', perk: 'Teaches you money early and pays "interest" on your piggy bank. Tax season, they vanish.', skill: 'business', help: 1.0, warm: 0.45, away: 0.3, flag: 'interest',
            stories: ['{p} explained compound interest with a jar of jellybeans. You get it now.', 'Tax season: {p} left before you woke up and got home after you fell asleep. For six weeks.', '{p} helped you make a budget for your allowance. You have three envelopes now.'] },
        'Police officer': { icon: '🚓', perk: 'Tells you stories from the beat, and knows when you\'re lying. It\'s a dangerous job.', skill: 'social', warm: 0.4, away: 0.35, risk: 0.0004, scare: 0.012, flag: 'cop', scareText: 'A call came in that {p} had been hurt on duty. {They} came home with a cast and a long silence. The family stayed close to the radio all month.',
            stories: ['{p} told you about chasing a guy who escaped by hiding in a playground slide. {They} still caught him.', '{p} helped return a lost little kid to their parents today. {They} {were} smiling all through dinner.', '{p} came home quiet and just wanted to hold you for a while. {They} didn\'t say why.', '{p} let you sit in the cruiser and turn the lights on (not the siren). Best day ever.', '{p} explained what to do if you\'re ever lost or scared. You listened to every word.'] },
        'IT support': { icon: '🖥️', perk: 'Gets you a computer early and teaches you tech.', skill: 'smarts', help: 0.9, warm: 0.45, away: 0.2,
            stories: ['{p} told you someone at work called because the computer wasn\'t working. It wasn\'t plugged in.', '{p} built you a computer from spare parts. It sounds like a jet engine. You love it.', '{p} taught you to type without looking. You\'re getting fast.'] },
        'Pharmacist': { icon: '💊', perk: 'Steady hours and a home medicine cabinet run like a hospital. You get better faster.', skill: 'smarts', help: 1.0, warm: 0.5, away: 0.2, flag: 'doctor',
            stories: ['{p} read the tiny print on every bottle in the cabinet and threw out half of it.', '{p} told you how many people try to argue about their prescriptions. A lot.', '{p} explained why you have to finish your antibiotics. You will never forget.'] },
        // ---- Upper ----
        'Software engineer': { icon: '💻', perk: 'Teaches you to code and helps with math homework. Sometimes "on call" at dinner.', skill: 'smarts', help: 1.4, warm: 0.45, away: 0.3,
            stories: ['{p} helped you code a little game where a cat chases a mouse. You played it for hours.', '{p}\'s phone buzzed at dinner: "the site is down." {They} left the table. Again.', '{p} explained what an algorithm is using a sandwich recipe. Weirdly, it worked.'] },
        'Dentist': { icon: '🦷', perk: 'Perfect teeth, free braces, and zero candy on Halloween (almost).', skill: 'smarts', help: 0.8, warm: 0.5, away: 0.2, flag: 'doctor',
            stories: ['{p} checked your teeth at the dinner table. Again.', 'Halloween: {p} traded your candy for "something better." It was a toothbrush. And then candy, because {they} {are} not a monster.', '{p} told you about a patient who hadn\'t flossed in 20 years. You flossed twice tonight.'] },
        'Engineer': { icon: '📐', perk: 'Your science fair projects are legendary. Great help with math and science.', skill: 'smarts', help: 1.5, warm: 0.45, away: 0.25,
            stories: ['{p} helped you build a bridge out of popsicle sticks that held 40 pounds. You won first place.', '{p} explained why buildings don\'t fall over. Some of them, anyway.', '{p} took you to see the project {they} worked on. You stood under it and felt proud.'] },
        'Marketing director': { icon: '📣', perk: 'Teaches you to pitch anything to anyone. Creative, social, always on the phone.', skill: 'creative', warm: 0.4, away: 0.4,
            stories: ['{p} showed you a commercial {their} team made. You\'ve seen it on TV like 50 times.', '{p} helped you design a poster for class election. It was the best one by far.', '{p} taught you that how you say something matters as much as what you say.'] },
        'Lawyer': { icon: '⚖️', perk: 'Wins every argument at home, and gets you out of trouble when you mess up.', skill: 'social', help: 1.0, warm: 0.35, away: 0.45, flag: 'lawyer',
            stories: ['{p} cross-examined you about the missing cookies. You confessed in under a minute.', '{p} won a big case and took the whole family out to dinner.', '{p} taught you to never sign anything you haven\'t read. You read the terms on a cereal box.'] },
        // ---- Wealthy ----
        'Surgeon': { icon: '🏥', perk: 'Brilliant, rarely home. When you\'re sick, the best care money can buy.', skill: 'smarts', help: 1.0, warm: 0.3, away: 0.6, flag: 'doctor',
            stories: ['{p} missed dinner again. Emergency surgery. Someone else\'s kid is alive because of it.', '{p} told you about a 9-hour operation like it was a normal Tuesday.', '{p} let you practice stitches on a banana. Your stitches are very neat.'] },
        'Partner at a law firm': { icon: '🏛️', perk: 'Powerful and connected. Trouble tends to disappear. Works 80-hour weeks.', skill: 'social', help: 0.8, warm: 0.25, away: 0.65, flag: 'lawyer',
            stories: ['{p} took a client call during your soccer game. {They} still cheered when you scored. Late.', '{p} taught you to negotiate. You got your bedtime moved 30 minutes.', '{p}\'s firm won a case that was in the news. Your teacher mentioned it.'] },
        'Company VP': { icon: '📈', perk: 'Teaches you business and leadership. Lots of travel.', skill: 'business', warm: 0.3, away: 0.6,
            stories: ['{p} flew to three countries this month. You have a lot of airport keychains.', '{p} explained what a quarterly earnings report is. You pretended to get it. You sort of got it.', '{p} let you sit in on a video call. You learned that grown-ups also say "can you hear me now?"'] },
        'Real estate developer': { icon: '🏗️', perk: 'Teaches you property and deals. Your family always knows where to buy.', skill: 'business', warm: 0.35, away: 0.45,
            stories: ['{p} drove you past a building going up and said "that one\'s ours." Wow.', '{p} explained why "location, location, location" is the whole game.', '{p} lost a big deal and was grumpy all week. Then won a bigger one.'] },
        'Hedge fund manager': { icon: '💹', perk: 'Teaches you investing early and pays interest on your savings. Stress follows {them} home.', skill: 'business', help: 0.8, warm: 0.25, away: 0.55, flag: 'interest', scare: 0.004, scareText: 'The market crashed this week and {p} barely slept. {They} had chest pains and went to the ER. Just stress, the doctor said. This time.',
            stories: ['{p} bought you one share of a company you like. You check the price every day.', '{p} explained short selling with your sibling\'s Halloween candy. Chaos followed.', '{p} watched four screens at once at breakfast. You counted.'] },
        // ---- Dynasty ----
        'Heir to the family fortune': { icon: '💎', perk: 'Never had to work, so has all the time in the world. Teaches you manners and old-money rules.', skill: 'social', warm: 0.45, away: 0.2,
            stories: ['{p} taught you which fork is for what. There are seven forks.', '{p} told you stories about great-great-grandpa who started it all with one shop.', '{p} took you sailing on a Tuesday. Because {they} could.'] },
        'Chair of the family company': { icon: '🏢', perk: 'Grooming you to run the company someday. High expectations.', skill: 'business', warm: 0.3, away: 0.55,
            stories: ['{p} brought you to a board meeting. You sat very still for two hours.', '{p} said "someday all of this will be yours." You weren\'t sure if that was good.', '{p} made you shake hands with everyone at the company party. Firm grip, eye contact.'] },
        'Philanthropist': { icon: '🤲', perk: 'Shows you the world beyond your bubble. You grow up kind.', skill: 'social', warm: 0.6, away: 0.35,
            stories: ['{p} took you to the opening of a school {their} foundation built. The kids made you a card.', '{p} said "money is only good for what it does for people."', 'You and {p} served dinner at a shelter. You thought about it for a long time after.'] },
        'Private equity founder': { icon: '🦈', perk: 'Teaches you deals and leverage. Rarely home, always on the phone.', skill: 'business', help: 0.6, warm: 0.2, away: 0.65, flag: 'interest',
            stories: ['{p} bought a company this month. And sold two others. Before lunch, {they} said.', '{p} taught you "always know your walk-away number."', '{p} missed your birthday dinner for a closing. The gift was huge, though.'] }
    };
    PJ.of = (p) => p && PJ.JOBS[p.job];
    PJ.parentsWith = (s, test) => (s.family ? s.family.parents : []).filter(p => p.alive && PJ.of(p) && test(PJ.of(p), p));
    const fill = (p, text) => U.pf(p, String(text).replace(/\{p\}/g, `${p.role}`));
    // The Family tab shows each parent's perk under their job.
    PJ.badge = (p) => {
        const j = PJ.of(p), s = BG.state && BG.state.current; if (!p.alive) return '';
        const total = s && s.family && s.family.parents.includes(p) ? PJ.coverTotal(s, p) : null;
        const ins = total === null ? '' : total ? ` · 🛡️ ${U.money(total)} life insurance` : ' · 🛡️ no life insurance';
        return `<br><span class="muted small">${j ? `${j.icon} ${U.pf(p, j.perk)}${j.risk ? ' ⚠️' : ''}` : ''}${ins}</span>`;
    };

    // ---- Monthly: stories, good parenting moments, time away, close calls, perks -------------------------------
    PJ.tick = (s) => {
        const sf = s.family;
        if (sf && sf.survivor && sf.survivor.some(x => x.kind === 'ss') && age(s) >= 18) {
            sf.survivor = sf.survivor.filter(x => x.kind !== 'ss');
            G.note('🏛️ Survivor benefits ended', 'You turned 18, so the Social Security survivor checks stopped.', 'info');
        }
        if (!kid(s)) return;
        const a = age(s), k = s.kid;
        for (const p of s.family.parents) {
            const j = PJ.of(p); if (!j || !p.alive) continue;
            if (a >= 4 && U.chance(0.05)) { sk(s, j.skill, 1.2); G.adjust(s, 'happiness', 2); G.note(`${j.icon} ${p.role}'s day at work`, fill(p, U.pick(j.stories)), 'info'); continue; }
            if (U.chance((j.warm || 0) * 0.05)) { F.adjustBond(s, 2, p.id); G.adjust(s, 'happiness', 3); G.note(`${j.icon} ${p.role} was there for you`, fill(p, U.pick(['{p} noticed you were off today and sat with you until you talked about it.', '{p} knew exactly what to say. {They} always do.', '{p} was patient even when you weren\'t.'])), 'good'); continue; }
            if (U.chance((j.away || 0) * 0.04)) { F.adjustBond(s, -2, p.id); G.note(`${j.icon} ${p.role} was working late`, fill(p, U.pick(['{p} missed dinner every night this week.', '{p} was gone before you woke up and home after you fell asleep.', '{p} promised to come to your thing. Work came first. Again.'])), 'info'); continue; }
            if (working(s, p) && j.scare && U.chance(j.scare)) { G.adjust(s, 'happiness', -6); k.history = k.history || {}; G.note(`😨 A scare`, fill(p, j.scareText), 'bad'); continue; }
            if (j.flag === 'interest' && s.cash > 0 && U.chance(0.5)) { const i = Math.max(1, Math.min(25, Math.round(s.cash * 0.01))); s.cash += i; k.earned = (k.earned || 0) + i; sk(s, 'business', 0.2); }
            if (j.flag === 'discount' && a >= 4 && U.chance(0.03)) { G.adjust(s, 'happiness', 4); G.note(`${j.icon} Employee discount`, fill(p, '{p} brought home something you\'d been wanting, half off with {their} discount.'), 'good'); }
            if (j.flag === 'fixer' && a >= 6 && U.chance(0.03)) { sk(s, 'drive', 1.5); G.note(`${j.icon} Fix-it day`, fill(p, '{p} taught you to fix something yourself instead of buying a new one. You feel capable.'), 'good'); }
            if (j.flag === 'doctor' && s.health === 'Sick' && U.chance(0.45)) { s.health = 'Healthy'; s.sickMonths = 0; G.adjust(s, 'happiness', 3); G.note(`${j.icon} Home care`, fill(p, '{p} knew exactly what you needed when you felt sick. You bounced back faster.'), 'good'); }
        }
    };

    // ---- Homework help: teachers (and other book-smart jobs) help most --------------------------------------
    if (CH && CH.act) {
        const act = CH.act;
        CH.act = (s, id, ...rest) => {
            const before = s.kid ? s.kid.studied : 0, out = act(s, id, ...rest);
            if (id === 'homework' && kid(s) && out !== false) {
                const helpers = PJ.parentsWith(s, (j) => j.help).sort((x, y) => PJ.of(y).help - PJ.of(x).help);
                const p = helpers[0], j = PJ.of(p);
                if (p && U.chance(Math.min(0.95, 0.35 + j.help * 0.25))) {
                    s.kid.studied += j.help; sk(s, j.skill === 'smarts' ? 'smarts' : j.skill, j.help * 0.8); F.adjustBond(s, 1, p.id);
                    G.note(`${j.icon} Help from a ${p.job.toLowerCase()}`, fill(p, j.help >= 2 ? '{p} teaches this for a living. {They} explained it three different ways until it clicked, then quizzed you. (+grades)' : '{p} knew this stuff cold and walked you through it. (+grades)'), 'good');
                }
            }
            return out;
        };
    }

    // ---- Trouble with the law: a lawyer parent gets you out; a cop parent always finds out -----------------
    if (KL && KL.busted) {
        const busted = KL.busted;
        KL.busted = (s, c, extra = '', ...rest) => {
            const lawyer = kid(s) && !KL.privilege(s) ? PJ.parentsWith(s, (j) => j.flag === 'lawyer')[0] : null;
            if (lawyer && U.chance(0.75)) {
                const k = s.kid; k.trouble = U.clamp(k.trouble + 4, 0, 100); G.adjust(s, 'happiness', -4); F.adjustBond(s, -3, lawyer.id);
                return G.note('⚖️ Your parent is a lawyer', fill(lawyer, `${extra} You were arrested, and {p} was at the station within the hour. {They} talked to the right people and the charges were dropped, nothing on your record. Then came the silent car ride home.`), 'info');
            }
            const out = busted(s, c, extra, ...rest);
            const cop = kid(s) ? PJ.parentsWith(s, (j) => j.flag === 'cop')[0] : null;
            if (cop) { F.adjustBond(s, -3, cop.id); G.note('🚓 Everyone at the station knew', fill(cop, '{p} heard about it from three coworkers before you even got home. {They} {were}n\'t angry. {They} {were} disappointed. Much worse.'), 'bad'); }
            return out;
        };
    }

    // ---- Dangerous jobs: a small extra chance of dying on the job while they work --------------------------
    if (KL && KL.parentTick) {
        const ptick = KL.parentTick;
        KL.parentTick = (s, ...rest) => {
            const out = ptick(s, ...rest);
            const f = s.family; if (!f || s.dead) return out;
            for (const p of f.parents) {
                const j = PJ.of(p);
                if (!j || !j.risk || !working(s, p)) continue;
                if (s.endless && s.stage !== 'adult') continue;
                if (U.chance(j.risk)) {
                    G.note(`🕯️ ${p.role} died on the job`, fill(p, { 'Police officer': '{p} was killed in the line of duty. Officers in dress uniform filled the church. They folded a flag and gave it to your family.', 'Truck driver': '{p} died in a crash on the highway, hundreds of miles from home.', 'Electrician': '{p} was killed in an accident on a job site.', 'Warehouse picker': '{p} died in an accident at the warehouse. The company sent flowers and a form letter.', 'Mechanic': '{p} died when a car slipped off a lift at the shop.' }[p.job] || '{p} died in an accident at work.'), 'bad');
                    p._onJob = true; KL.parentDies(s, p);
                }
            }
            return out;
        };
    }

    // ---- When a parent dies: what keeps the family afloat ------------------------------------------------
    // Real safety nets, so a death is a blow but not always a financial collapse:
    //   🏢 group life insurance through work (most jobs with benefits; 1-2x salary)
    //   🛡️ a private life policy (more common the better off the family is; about 10x salary)
    //   🎖️ line-of-duty benefit + survivor pension (police killed on duty)
    //   🦺 workers' comp death benefit (anyone killed at work)
    //   🏛️ Social Security survivor benefits: a monthly check for each kid under 18
    // A cashier with no benefits and no policy leaves the family with almost nothing: that's the lesson.
    const BR = ['poverty', 'working', 'middle', 'upper', 'wealthy', 'dynasty'];
    const NO_BENEFITS = new Set(['Between jobs', 'Dishwasher', 'Cashier', 'Warehouse picker', 'Heir to the family fortune', 'Philanthropist']);
    PJ.LOD_BENEFIT = 480000; // federal public-safety officers' death benefit, roughly
    PJ.cover = (s, p) => {
        if (p.cover) return p.cover;
        const f = s.family || {}, r = Math.max(0, BR.indexOf(f.bracket)), yr = Math.max(0, p.income || 0) * 12;
        const groupX = NO_BENEFITS.has(p.job) ? (U.chance(0.15) ? 1 : 0) : U.chance([0.35, 0.75, 0.92, 0.96, 0.98, 0.5][r]) ? [1, 1, 1.5, 2, 2, 1][r] : 0;
        const priv = U.chance([0.08, 0.3, 0.55, 0.7, 0.8, 0.5][r]) ? Math.round(yr * U.rand(8, 12) / 5000) * 5000 : 0;
        return (p.cover = { group: Math.round(yr * groupX / 1000) * 1000, priv });
    };
    PJ.coverTotal = (s, p) => { const c = PJ.cover(s, p); return c.group + c.priv; };
    // Survivor checks and pensions add to the household's monthly income.
    const fincome = F.income;
    F.income = (f) => fincome(f) + (f && f.survivor ? f.survivor.reduce((a, x) => a + x.amt, 0) : 0);
    if (KL && KL.parentDies) {
        const dies = KL.parentDies;
        KL.parentDies = (s, p, ...rest) => {
            const f0 = s.family, onJob = !!p._onJob; delete p._onJob;
            const c = PJ.cover(s, p), mo = Math.max(0, p.income || 0), yr = mo * 12;
            const kids = s.stage !== 'adult' ? 1 + (KL.bornSibs ? KL.bornSibs(s).filter(x => KL.sibAge(s, x) < 18).length : 0) : 0;
            const lines = [];
            let lump = 0;
            if (c.group) { lump += c.group; lines.push(`${c.groupLabel || '🏢 work life insurance'} ${U.money(c.group)}`); }
            if (c.priv) { lump += c.priv; lines.push(`🛡️ ${p.name}'s life insurance policy ${U.money(c.priv)}`); }
            if (onJob && p.job === 'Police officer') { lump += PJ.LOD_BENEFIT; lines.push(`🎖️ line-of-duty death benefit ${U.money(PJ.LOD_BENEFIT)}`); }
            else if (onJob) { const wc = Math.round(yr * 3 / 1000) * 1000; lump += wc; lines.push(`🦺 workers' comp death benefit ${U.money(wc)}`); }
            const together = f0 && f0.together && f0.parents.some(x => x.alive && x !== p);
            const out = dies(s, p, ...rest);
            const f = s.family; // may be a guardian's household now
            if (lump > 0) {
                if (together) { f.savings += lump; G.note('💐 The family will be okay', `${lines.join(' + ')}. ${U.money(lump)} went to the family. It doesn't fill the empty chair, but the bills are covered.`, 'info'); }
                else { const heirs = 1 + (KL.bornSibs ? KL.bornSibs(s).length : 0); KL.receive(s, Math.round(lump / heirs), `${lines.join(' + ')} paid out to ${p.name}'s children`); }
            } else if (together) G.note('🧾 No life insurance', `${p.name} had no life insurance and no benefits through work. With ${U.pro(p).their} paycheck gone, money at home is about to get very tight.`, 'bad');
            // Monthly support for the household that's raising you. Police killed on duty get the department pension
            // instead: many police departments don't pay into Social Security.
            const lodPension = together && onJob && p.job === 'Police officer';
            if (f && kids && mo > 0 && !lodPension) {
                // Social Security's own formula (roughly): the benefit base (PIA) from the parent's earnings, 75% of it
                // per child, plus 75% for a surviving parent raising them, capped at the family maximum (~175%).
                const pia = 0.9 * Math.min(mo, 1230) + 0.32 * Math.max(0, Math.min(mo, 7400) - 1230) + 0.15 * Math.max(0, Math.min(mo, 14000) - 7400);
                const ss = Math.round(Math.min(0.75 * pia * (kids + (together ? 1 : 0)), 1.75 * pia, mo * 0.85) / 10) * 10; // never more than the paycheck it replaces
                (f.survivor = f.survivor || []).push({ kind: 'ss', amt: ss, from: p.name });
                G.note('🏛️ Survivor benefits', `Social Security will send ${U.money(ss)} a month for ${kids > 1 ? `you and your ${kids - 1 === 1 ? 'sibling' : 'siblings'}` : 'you'} until you turn 18, to help replace ${p.name}'s income.`, 'info');
            }
            if (f && lodPension && mo > 0) {
                const pen = Math.round(mo * 0.5 / 10) * 10;
                (f.survivor = f.survivor || []).push({ kind: 'pension', amt: pen, from: p.name });
                G.note('🎖️ Survivor pension', `The department will pay ${U.money(pen)} a month to the family for life. (Like many police departments, it doesn't pay into Social Security, so this pension is the family's monthly support.)`, 'info');
            }
            return out;
        };
    }

    // Run the monthly part with the family's month.
    if (F && F.tick) {
        const ftick = F.tick;
        F.tick = (s, ...rest) => { const out = ftick(s, ...rest); try { PJ.tick(s); } catch (e) { console.error('parentjobs', e); } return out; };
    }
})(window.BG = window.BG || {});
