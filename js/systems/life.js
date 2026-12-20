/* Relationships, children, pets, health, social life, identity and neurodivergence. */
(function (BG) {
    const D = BG.data, R = BG.rules, U = BG.util, G = BG.game;
    const L = BG.life = {};

    const fail = (title, text) => { G.note(title, text, 'bad'); return false; };
    const pay = (s, cost, what) => {
        if (s.cash < cost) return fail('Not enough cash', `${what} costs ${U.money(cost)}. You have ${U.money(s.cash)}.`);
        s.cash -= cost;
        return true;
    };
    const fill = (text, s) => U.pf(s.partner, U.fill(text, { name: s.partner ? s.partner.name : 'your partner' }));
    const MAX_EXPERIENCES = 3;
    const useExperience = (s) => {
        if (s.monthly.experiences >= MAX_EXPERIENCES) return fail('Give it a rest', `You've already done ${MAX_EXPERIENCES} things with ${s.partner.name} this month. Give your wallet (and ${U.pro(s.partner).them}) a breather.`);
        s.monthly.experiences++;
        return true;
    };

    // ---- Dating ------------------------------------------------------------
    L.dateNight = (s) => {
        if (!s.partner || s.partner.status === 'seeing') return false;
        const r = Math.random();
        const merged = s.partner.finances === 'merged';
        let cat, cost, happy, score;
        if (!merged && r < 0.25) [cat, cost, happy, score] = ['partnerPays', 0, 15, 5];
        else if (r < (merged ? 0.2 : 0.5)) [cat, cost, happy, score] = ['cheap', 20, 5, 2];
        else if (r < (merged ? 0.6 : 0.8)) [cat, cost, happy, score] = ['standard', 100, 10, 5];
        else[cat, cost, happy, score] = ['expensive', 250, 25, 12];
        if (s.cash < cost) return fail('Date declined', "You can't afford tonight's plan. Try again when you have $250 on hand.");
        if (!useExperience(s)) return false;
        s.cash -= cost;
        const pool = (R.isSapphic(s) ? D.SAPPHIC_DATE_SCENARIOS : D.DATE_SCENARIOS)[cat];
        let text = fill(U.pick(pool), s);
        if (s.identity.gender.startsWith('Trans')) { text += ' You felt especially affirmed being seen as your true self tonight.'; happy += 5; }
        else if (s.identity.gender === 'Nonbinary') { text += ` ${s.partner.name} was careful to use your correct pronouns all night, which meant a lot.`; happy += 5; }
        G.adjust(s, 'happiness', happy);
        G.adjustPartner(s, score);
        G.note('Date night 🍷', `${text} (+${happy} happiness, +${score} relationship)`, 'good');
        return true;
    };

    L.gift = (s, size) => {
        if (!s.partner) return false;
        const big = size === 'large';
        if (!pay(s, big ? 500 : 50, 'That gift')) return false;
        G.adjustPartner(s, big ? 15 : 5);
        G.note('Gift given 🎁', `You gave ${s.partner.name} ${big ? 'a beautiful piece of jewelry' : 'a small, thoughtful gift'}. (+${big ? 15 : 5} relationship)`, 'good');
        return true;
    };

    const DATING_TIME = [
        "${name} showed you {their} favorite record store.",
        "You went to a karaoke bar with ${name}. {They} surprisingly can't sing at all.",
        'Coffee date with ${name}. You talked for 4 hours about nothing and everything.',
        'You and ${name} went thrift shopping. Found a weird porcelain clown.',
        'Casual walk in the city with ${name}. It started raining, cinematic moment ensues.',
        'You helped ${name} fix {their} printer. True romance.',
        'Late night drive with ${name} to get fast food.',
        'You went to an arcade with ${name}. {They} destroyed you at Air Hockey.',
        '{They} set up a candlelit picnic on your balcony.',
        'You drove to the outskirts of town just to watch the stars.',
        'You shared a quiet moment watching the rain with a single umbrella.'
    ];
    const SPOOKY = [
        "The house felt strangely cold while you were talking. {They} didn't notice...",
        "{They} whispered something in {their} sleep about 'the basement' that {they} won't admit to later.",
        'A shadow passed the window while you were eating. You were both home alone.',
        '{They} stare{s} at a corner of the room for a long time, then claim{s} {they} saw nothing.',
        'You found a bunch of old, scratched-out photos in {their} drawer. Lore?',
        'The radio turned itself on to a static channel while you were cuddling.'
    ];

    L.spendTime = (s) => {
        const p = s.partner;
        if (!p || p.status === 'seeing' || !useExperience(s)) return false;
        if (!pay(s, 100, 'A day off together')) { s.monthly.experiences--; return false; }
        const r = Math.random();
        // Milestones that can only happen during quality time.
        if (p.finances === 'separate' && p.score > 85 && (p.status === 'engaged' || p.status === 'married') && r < 0.25) {
            p.finances = 'merged';
            s.savings += 2000;
            G.adjustPartner(s, 10);
            G.note('Merging finances 💍', `${p.name} suggests merging finances and adds $2,000 to your savings. Once married, ${U.pro(p)["they'll"]} chip in to the household every month.`, 'good');
            return true;
        }
        if (r < 0.05) {
            G.adjust(s, 'happiness', -5);
            G.adjustPartner(s, 2);
            G.note('Something odd 👻', `${U.pf(s.partner, U.pick(SPOOKY))} (-5 happiness, +2 relationship)`, 'info');
            return true;
        }
        if (p.status === 'married') {
            const rr = Math.random();
            const cat = rr < 0.15 ? 'conflict' : rr < 0.3 ? 'resolution' : 'joy';
            const happy = cat === 'joy' ? U.randInt(10, 15) : cat === 'conflict' ? -U.randInt(15, 20) : U.randInt(2, 5);
            const score = cat === 'joy' ? U.randInt(5, 10) : cat === 'conflict' ? -U.randInt(5, 10) : U.randInt(8, 12);
            G.adjust(s, 'happiness', happy);
            G.adjustPartner(s, score);
            G.adjust(s, 'familyHappiness', 5);
            const pool = (R.isSapphic(s) ? D.SAPPHIC_MARRIAGE_SCENARIOS : D.MARRIAGE_SCENARIOS)[cat];
            G.note(`Time with ${p.name}`, `${fill(U.pick(pool), s)} (${happy > 0 ? '+' : ''}${happy} happiness, ${score > 0 ? '+' : ''}${score} relationship)`, cat === 'conflict' ? 'bad' : 'good');
        } else {
            G.adjust(s, 'happiness', 5);
            G.adjustPartner(s, 10);
            G.note(`Time with ${p.name} 🕰️`, `${fill(U.pick(DATING_TIME), s)} (+5 happiness, +10 relationship)`, 'good');
        }
        return true;
    };

    L.propose = (s) => BG.dating.propose(s);

    L.wedding = (s, style) => {
        const p = s.partner;
        if (!p || p.status !== 'engaged') return false;
        const lavish = style === 'lavish';
        if (!pay(s, lavish ? 5000 : 500, lavish ? 'A lavish wedding' : 'Eloping')) return false;
        p.status = 'married';
        p.stageMonths = 0;
        p.finances = 'merged';
        s.happiness = 100;
        if (lavish) s.weddingGlow = 6;
        G.note('Just married! 💒', lavish
            ? `An incredible, lavish wedding with ${p.name}! Finances merged. Happiness maxed, and the wedding glow means no happiness decay for 6 months.`
            : `A lovely, intimate elopement with ${p.name}. Finances merged. Happiness maxed.`, 'good');
        return true;
    };

    // One path for every way a relationship ends. `initiated` = the player chose it.
    L.endRelationship = (s, initiated) => {
        const p = s.partner;
        if (!p) return false;
        if (p.status === 'married') {
            const cashSplit = Math.max(0, Math.floor(s.cash * 0.5));
            const saveSplit = Math.max(0, Math.floor(s.savings * 0.5));
            s.cash -= cashSplit;
            s.savings -= saveSplit;
            s.divorceCount++;
            G.unlock(s, 'forever');
            if (s.divorceCount >= 5) G.unlock(s, 'divorce');
            if (s.children.some(c => c.parent === p.name)) G.unlock(s, 'co-parenting');
            G.note('Divorce finalized ⚖️', `Asset division cost you ${U.money(cashSplit + saveSplit)}. Any children you share with ${p.name} now split time between your homes.`, 'bad');
        } else if (p.status === 'seeing') {
            G.note(initiated ? 'Ended things' : 'It fizzled out', initiated ? `You told ${p.name} you weren't feeling it.` : `${p.name} decided it wasn't a match.`, 'info');
            s.partner = null;
            G.adjust(s, 'happiness', initiated ? -3 : -8);
            return true;
        } else {
            s.breakupCount++;
            if (s.breakupCount >= 2) G.unlock(s, 'heartbreaker');
            G.note(initiated ? "It's over 💔" : `${p.name} left 💔`, initiated ? `You broke up with ${p.name}.` : `${p.name} ended things.`, 'bad');
        }
        if (!s.exes.includes(p.name)) s.exes.push(p.name);
        s.partner = null;
        G.adjust(s, 'happiness', initiated ? -20 : -35);
        return true;
    };
    L.breakUp = (s) => {
        const p = s.partner;
        if (!p) return false;
        if (p.status === 'married' && p.score > 40 && U.chance(0.5)) {
            G.note('Divorce contested ⚖️', `${p.name} refuses to sign the papers and wants to work on things. Try again later.`, 'info');
            return true;
        }
        return L.endRelationship(s, true);
    };

    // ---- Family ------------------------------------------------------------
    L.canAddChild = (s) => s.children.length < D.MAX_CHILDREN;

    L.haveBaby = (s, name, sex) => {
        if (!s.partner || s.partner.status !== 'married') return fail('Not yet', 'You need to be married to have a baby in this game.');
        if (!L.canAddChild(s)) return fail('Family full', `You already have ${D.MAX_CHILDREN} children, the most for one life.`);
        if (!pay(s, 2000, 'Hospital bills and baby gear')) return false;
        s.children.push(BG.kids.make(s, { name, sex, age: 0, parent: s.partner.name }));
        G.adjust(s, 'familyHappiness', 10);
        kidWish(s);
        G.note('Congratulations! 🍼', `Welcome to the world, ${s.children.at(-1).name}! Monthly costs went up by ${U.money(D.COSTS.child)}.`, 'good');
        return true;
    };

    L.adoptChild = (s, name, sex) => {
        if (s.barredFromAdoption) return fail('Application denied', 'After your financial collapse, agencies won\'t approve you right now.');
        if (!L.canAddChild(s)) return fail('Family full', `You already have ${D.MAX_CHILDREN} children, the most for one life.`);
        if (s.relinquished && U.chance(Math.min(0.8, 0.3 * s.relinquished))) {
            G.note('Application denied', 'The agency reviewed your history of giving up custody and turned you down this time.', 'bad');
            return true;
        }
        if (!pay(s, 1000, 'The adoption fee')) return false;
        const single = !s.partner || s.partner.status === 'seeing';
        s.children.push(BG.kids.make(s, { name, sex, age: U.randInt(1, 6), parent: single ? 'single' : s.partner.name, adopted: true }));
        if (single) G.unlock(s, 'single-parent');
        else kidWish(s);
        G.adjust(s, 'familyHappiness', 10);
        G.note('Welcome home! 🏠', `${s.children.at(-1).name} joined your family. Monthly costs went up by ${U.money(D.COSTS.child)}.`, 'good');
        return true;
    };

    // Partners who said "no kids" on their profile mean it.
    function kidWish(s) {
        const p = s.partner;
        if (!p || !p.wantsKids) return;
        if (p.wantsKids === 'no') { G.adjustPartner(s, -18); G.note(U.pf(p, 'Not what {they} wanted'), `${p.name} never wanted kids, and it shows. (-18 relationship)`, 'bad'); }
        else if (p.wantsKids === 'yes') { G.adjustPartner(s, 10); G.note('Dream come true', `${p.name} always wanted a family. (+10 relationship)`, 'good'); }
    }

    // ---- Pets ----------------------------------------------------------------------
    L.renamePet = (s, id, name) => {
        const pet = s.pets.find(p => p.id === id);
        name = String(name || '').trim().slice(0, 24);
        if (!pet || !name || name === pet.name) return false;
        const old = pet.name;
        pet.name = name;
        G.unlock(s, 'new-name');
        G.note('New name 🏷️', `${old} is now ${name}. They seem to approve (they came when called, anyway).`, 'good');
        return true;
    };
    // Rehoming a pet: the household feels it.
    L.rehomePet = (s, id) => {
        const pet = s.pets.find(p => p.id === id);
        if (!pet) return false;
        s.pets = s.pets.filter(p => p !== pet);
        if (s.pendingVet === id) s.pendingVet = null;
        G.adjust(s, 'happiness', -15);
        G.adjust(s, 'familyHappiness', -10);
        const bits = ['-15 happiness'];
        const p = s.partner;
        if (p && p.status !== 'seeing') {
            const hit = ['Kind', 'Sensitive', 'Homebody'].includes(p.trait) ? 22 : 10;
            G.adjustPartner(s, -hit);
            bits.push(`-${hit} relationship`);
        }
        const kids = R.childrenHome(s);
        kids.forEach(c => { c.happiness = U.clamp(c.happiness - 15, 0, 100); });
        G.note('Rehomed 🏡', `${pet.name} went to a new family through a rescue. ${p && p.status !== 'seeing' ? `${p.name} is upset with you.` : ''}${kids.length ? ' The kids cried at the door.' : ''} (${bits.join(', ')})`, 'bad');
        return true;
    };

    L.adoptPet = (s, name, kind) => {
        if (!pay(s, 300, 'The adoption fee')) return false;
        s.pets.push({ id: U.uid(), name: name || U.pick(D.NAMES.pet), kind: D.PET_KINDS[kind] ? kind : 'dog', months: 0, sick: false, sickMonths: 0, bandana: false });
        s.totalPetsAdopted++;
        G.adjust(s, 'happiness', 15);
        G.note('New best friend! 🐾', `You adopted ${s.pets.at(-1).name}! (+15 happiness, +${U.money(D.COSTS.petFood)}/mo food)`, 'good');
        return true;
    };
    L.toggleVetAuto = (s) => {
        s.vetAuto = !s.vetAuto;
        G.note('Vet visits', s.vetAuto ? 'You\'ll always pay the vet automatically when a pet gets very sick (if you have $450).' : 'You\'ll be asked each time a pet needs the vet.', 'info');
        return true;
    };
    L.togglePetInsurance = (s) => {
        s.petInsurance = !s.petInsurance;
        G.note('Pet insurance', s.petInsurance ? `Covered! ${U.money(D.COSTS.petInsurance)}/pet/mo, and vet visits are free.` : 'Coverage cancelled. Vet visits are $450 again.', 'info');
        return true;
    };
    L.payVet = (s) => {
        const pet = s.pets.find(p => p.id === s.pendingVet);
        if (!pet) { s.pendingVet = null; return false; }
        if (!pay(s, 450, 'The vet')) return false;
        pet.sick = false; pet.sickMonths = 0;
        s.pendingVet = null;
        G.note('Pet saved 🩺', `${pet.name} is feeling much better. Crisis averted!`, 'good');
        return true;
    };
    L.declineVet = (s) => {
        const pet = s.pets.find(p => p.id === s.pendingVet);
        s.pendingVet = null;
        if (!pet) return false;
        s.pets = s.pets.filter(p => p !== pet);
        G.adjust(s, 'happiness', -40);
        G.unlock(s, 'bad-pet-owner');
        G.note('A sad farewell 🌈', `${pet.name} passed away without treatment. The house feels empty. (-40 happiness)`, 'bad');
        return true;
    };

    L.familyOuting = (s) => {
        if (!s.partner && !s.children.length && !s.pets.length) return fail('No one to bring', 'Family outings need a partner, kids or pets.');
        if (!pay(s, 50, 'A family outing')) return false;
        G.adjust(s, 'happiness', 10);
        G.adjust(s, 'familyHappiness', 15);
        G.adjustPartner(s, 5);
        s.children.forEach(c => { c.happiness = U.clamp(c.happiness + 10, 0, 100); });
        G.note('Family memories 📸', `${familyScenario(s)} (+10 happiness, +15 family)`, 'good');
        return true;
    };
    L.familyTherapy = (s) => {
        if (!pay(s, 500, 'Family therapy')) return false;
        BG.legacy.relieve(s, 6);
        G.adjust(s, 'happiness', 15);
        G.adjust(s, 'familyHappiness', 20);
        s.children.forEach(c => { c.happiness = U.clamp(c.happiness + 10, 0, 100); });
        const healed = BG.kids.healRifts(s);
        G.note('Family therapy 🛋️', `You worked through some issues together. Everyone feels lighter.${healed.length ? ` You and ${healed.join(' and ')} finally talked it through. You're okay now.` : ''} (+15 happiness, +20 family)`, 'good');
        return true;
    };

    // Bigger family experiences, priced per person, once a month.
    L.householdSize = (s) => 1 + (s.partner && s.partner.status !== 'seeing' ? 1 : 0) + R.childrenHome(s).length;
    L.familyExperience = (s, id) => {
        const x = D.FAMILY_EXPERIENCES[id];
        if (!x) return false;
        if ((s.partner && s.partner.status !== 'seeing') || s.children.length) { /* ok */ } else return fail('No one to bring', 'Family experiences need a partner or kids.');
        if (s.monthly.familyTrip) return fail('Already went', 'One big family experience a month. Everyone needs to recover.');
        const n = L.householdSize(s), cost = x.per * n;
        if (!pay(s, cost, `${x.name} for ${n}`)) return false;
        s.monthly.familyTrip = 1;
        if (id === 'abroad') G.unlock(s, 'jet-set');
        G.adjust(s, 'happiness', x.happy);
        G.adjust(s, 'familyHappiness', x.fam);
        BG.legacy.relieve(s, 12);
        if (s.partner && s.partner.status !== 'seeing') G.adjustPartner(s, x.partner);
        const kids = R.childrenHome(s);
        kids.forEach(c => { c.happiness = U.clamp(c.happiness + Math.round(x.fam * 0.6), 0, 100); });
        const extra = [];
        const sensory = kids.find(c => c.dx && c.dx.autism);
        if (sensory && ['themepark', 'abroad'].includes(id)) extra.push(`It got loud, but ${sensory.name}'s noise-cancelling headphones saved the day.`);
        const adhd = kids.find(c => c.dx && c.dx.adhd);
        if (adhd && U.chance(0.5)) extra.push(`${adhd.name} had more energy than everyone else combined.`);
        const lines = {
            museum: 'Everyone pretended to read the plaques, then sprinted to the dinosaurs.',
            camping: 'The tent leaked, the marshmallows burned, and it was perfect.',
            themepark: 'Screaming on roller coasters, sticky hands, a souvenir photo where everyone looks terrified.',
            beach: 'Sandcastles, sunburns and one seagull that stole an entire sandwich.',
            abroad: 'New food, new places, and a lifetime of "remember when we got lost in..." stories.'
        };
        G.note(`${x.icon} ${x.name}`, `${lines[id]} ${extra.join(' ')} (${U.money(-cost)} for ${n}, +${x.happy} happiness, +${x.fam} family)`, 'good');
        return true;
    };

    // ---- Gym -----------------------------------------------------------------------
    L.setGym = (s, id) => {
        if (id === 'none' || id === s.gym) {
            if (!s.gym) return false;
            G.note('Gym cancelled', `You cancelled your ${D.GYMS[s.gym].name.toLowerCase()} membership. (It only took 40 minutes on the phone.)`, 'info');
            s.gym = null; s.gymMonths = 0;
            return true;
        }
        const g = D.GYMS[id];
        if (!g) return false;
        s.gym = id; s.gymMonths = 0;
        G.note(`${g.icon} Joined: ${g.name}`, `${g.desc} ${U.money(g.fee)}/mo. You'll go on your own each month.`, 'good');
        return true;
    };
    function tickGym(s) {
        const g = s.gym && D.GYMS[s.gym];
        if (!g) return;
        s.gymMonths++;
        if (s.gymMonths >= 12) G.unlock(s, 'gym-rat');
        // Attendance varies. Low happiness makes it harder to go; ADHD makes it streaky.
        let visits = U.randInt(4, 14) - (s.happiness < 30 ? 4 : 0) + (s.neuro.adhd ? U.randInt(-4, 4) : 0);
        if (s.health === 'Sick') visits = Math.min(visits, 2);
        visits = U.clamp(visits, 0, 16);
        s.gymVisits = visits;
        const share = Math.min(1, visits / 12);
        const happy = Math.round(g.happy * share), social = Math.round(g.social * share);
        G.adjust(s, 'happiness', happy);
        if (social) G.adjust(s, 'socialLife', social);
        if (visits >= 8 && s.immunityMonths < 1 && U.chance(0.25)) s.immunityMonths = 1; // regular exercise wards off the odd cold
        if (visits <= 2) G.note(`${g.icon} Gym guilt`, `You went ${visits} time${visits === 1 ? '' : 's'} this month and still paid ${U.money(g.fee)}. Classic.`, 'info');
        else if (U.chance(0.15)) G.note(`${g.icon} Gym`, U.pick([`${visits} workouts this month. You feel strong.`, 'Someone asked you for a spot. You felt very legit.', 'New personal best on the rowing machine.']) + ` (+${happy} happiness)`, 'good');
    }

    // ---- Self-care ------------------------------------------------------------------
    // Each extra visit in the same month gives a bit less.
    L.selfCare = (s, id, newHair) => {
        const x = D.SELF_CARE[id];
        if (!x || !pay(s, x.cost, x.name)) return false;
        const n = s.monthly.selfCare++;
        s.monthly.careKinds = [...new Set([...(s.monthly.careKinds || []), id])];
        if (['hair', 'nails', 'massage'].every(k => s.monthly.careKinds.includes(k))) G.unlock(s, 'glow-up');
        const happy = Math.max(1, Math.round(x.happy / (1 + n * 0.5)));
        G.adjust(s, 'happiness', happy);
        BG.legacy.relieve(s, Math.ceil(happy / 2));
        let text = {
            hair: 'Fresh cut, fresh you.', nails: 'Your nails look incredible. You keep catching them in the light.',
            massage: 'Every knot in your shoulders: gone.', spa: 'Steam room, face mask, cucumber water. You are a new person.'
        }[id];
        if (id === 'hair' && newHair && D.HAIR[newHair] && newHair !== s.avatar.hair) {
            s.avatar.hair = newHair;
            text = `New look: ${D.HAIR[newHair].toLowerCase()}! You keep checking the mirror.`;
        }
        G.note(`${x.icon} ${x.name}`, `${text} (+${happy} happiness${n ? ', a little less than the first visit this month' : ''})`, 'good');
        return true;
    };

    function familyScenario(s) {
        const p = s.partner, pName = p ? p.name : 'your partner';
        const kids = s.children, pets = s.pets;
        const t = [];
        if (p) {
            t.push(`You and ${pName} tried a new recipe. It involved fire, but tasted okay.`,
                `${pName} challenged you to a dance-off in the living room. You lost.`,
                `Late night walk with ${pName}. The stars were actually visible for once.`,
                `You and ${pName} people-watched at the mall and made up backstories for strangers.`,
                `Reviewing old photos with ${pName}. You both laughed at your tragic haircuts.`);
            if (R.isSapphic(s)) t.push(`A cozy evening with ${pName} discussing your favorite queer authors.`,
                `You and ${pName} spent hours in a plant shop, adding to your jungle.`,
                `Sharing a soft, domestic moment with ${pName} while the sun set.`);
            const step = kids.filter(c => c.parent !== p.name && c.parent !== 'single' && c.withPlayer);
            if (step.length) {
                const skc = U.pick(step), sk = skc.name;
                t.push(`${pName} spent the afternoon helping ${sk} with ${U.pro(skc).their} homework. It's nice seeing them bond as a step-parent.`,
                    `${sk} asked ${pName} for advice on something. A real breakthrough for your blended family.`);
            }
        }
        if (kids.length) {
            const k = U.pick(kids);
            if (k.age >= 18) t.push(`${k.name}, now an adult, took YOU out for coffee today. How the tables have turned!`,
                `${k.name} stopped by to visit and talked about ${U.pro(k).their} new apartment.`);
            else t.push(`${k.name} found a 'treasure' in the backyard. It was a rusty spoon.`,
                `You taught ${k.name} how to skip stones at the lake.`,
                `${k.name} asked 400 questions in 10 minutes. You answered 3 of them.`,
                `You built a blanket fort with ${k.name}. It has structural integrity issues.`,
                `${k.name} drew a portrait of you. It focuses heavily on your nose.`);
            if (p) t.push(`Family picnic! ${pName} forgot the forks, so you all ate salad with your hands.`,
                `${pName} and ${k.name} teamed up against you in a water balloon fight.`,
                `Family Board Game Night. ${pName} is winning and ${k.name} is accusing ${U.pro(p).them} of cheating.`);
        }
        if (pets.length) {
            const pet = U.pick(pets).name;
            t.push(`${pet} chased a laser pointer until they ran into a wall.`,
                `You took ${pet} to the park. Everyone wanted to pet them.`,
                `${pet} stole a sock and refused to give it back. Negotiating with terrorists.`,
                `You had a serious conversation with ${pet} about economic policy.`);
            if (pets.length >= 5) t.push('Pet chaos! A synchronized zoomies session broke out in the hallway.');
        }
        return t.length ? U.pick(t) : 'You all dragged out a board game. It ended in a draw.';
    }

    // ---- Health & social ---------------------------------------------------
    L.doctor = (s) => {
        if (!pay(s, 1500, 'A household checkup')) return null;
        s.immunityMonths = 6;
        s.health = 'Healthy'; s.sickMonths = 0;
        if (s.partner) { s.partner.sick = false; s.partner.sickMonths = 0; }
        s.children.forEach(c => { c.sick = false; c.sickMonths = 0; });
        G.adjust(s, 'happiness', 15);
        const n = s.neuro;
        const found = [];
        if (n.adhd && !n.dxADHD) { n.dxADHD = true; found.push('ADHD'); }
        if (n.autism && !n.dxAutism) { n.dxAutism = true; found.push('Autism'); }
        let text = 'Everyone in the household got a clean bill of health. Sickness immunity for 6 months. (+15 happiness)';
        if (found.length) {
            G.adjust(s, 'happiness', 10);
            text += ` The doctor also noticed some patterns: you've been diagnosed with ${found.join(' and ')}. A lot of things suddenly make sense. (+10 happiness)`;
        }
        G.note('Checkup complete 🩺', text, 'good');
        return { offerMeds: (n.dxADHD || n.dxAutism) && !n.medicated };
    };
    L.setMedication = (s, on) => {
        s.neuro.medicated = on;
        G.note(on ? 'Medication started 💊' : 'Medication stopped', on ? `${U.money(D.COSTS.medication)}/mo. Executive dysfunction won't stop you from going out anymore.` : 'You stopped your medication.', 'info');
        return true;
    };

    const isND = (s) => s.neuro.adhd || s.neuro.autism;
    L.hangOut = (s) => {
        const max = R.socialMovesMax(s);
        if (s.monthly.socialMoves >= max) return fail('No hangouts left', isND(s) ? 'It was fun, but you need to recharge alone for the rest of the month.' : 'Your friends are all busy. Try again next month.');
        if (s.cash < 40) return fail('Too broke', 'Hanging out costs $40.');
        const dysfunction = isND(s) && !s.neuro.medicated ? (s.neuro.dxADHD || s.neuro.dxAutism ? 0.1 : 0.2) : 0;
        s.monthly.socialMoves++;
        if (U.chance(dysfunction)) {
            G.adjust(s, 'happiness', -5);
            G.note('Executive dysfunction', "You planned to go out, but you just... couldn't leave the house. You scrolled on your phone instead. (-5 happiness)", 'bad');
            return true;
        }
        s.cash -= 40;
        G.adjust(s, 'socialLife', 15);
        G.adjust(s, 'happiness', 8);
        G.note('Hung out 🍻', `${isND(s) ? 'That was fun, even if it took some energy.' : 'You hung out with friends and felt connected!'} (+15 social, +8 happiness, ${max - s.monthly.socialMoves} hangouts left)`, 'good');
        return true;
    };
    L.walk = (s) => {
        if (s.monthly.walks >= 2) return fail('Legs are tired', "You've walked enough this month.");
        s.monthly.walks++;
        const fit = BG.groups && BG.groups.has(s, 'run');
        G.adjust(s, 'happiness', fit ? 9 : 5);
        BG.legacy.relieve(s, fit ? 6 : 4);
        G.adjust(s, 'socialLife', 3);
        G.note('Fresh air 🚶', fit ? 'Your legs barely noticed the miles. Run club made walks pure relaxation. (+9 happiness)' : 'You took a long walk and cleared your head. (+5 happiness)', 'good');
        return true;
    };
    L.treat = (s) => {
        if (!pay(s, 200, 'Treating yourself')) return false;
        G.adjust(s, 'happiness', 20);
        G.note('Treat yourself 🎮', 'You bought a new video game! (+20 happiness)', 'good');
        return true;
    };

    // ---- Identity ----------------------------------------------------------
    L.transition = (s, gender) => {
        if (!D.GENDERS.includes(gender) || gender === s.identity.gender) return false;
        if (!pay(s, 5000, 'Gender-affirming care')) return false;
        s.identity.gender = gender;
        s.transitionStarted = true;
        s.upgrades.transition = true;
        G.adjust(s, 'happiness', 30);
        const p = s.partner;
        if (p) {
            if (Math.random() < p.score / 100) {
                G.adjustPartner(s, 10);
                G.note('Deep acceptance 🏳️‍⚧️', `${p.name} holds your hand. "I love you for who you are." Your relationship is stronger than ever. (+30 happiness)`, 'good');
            } else {
                G.note('The end of us 💔', `${p.name} is visibly shaken. "I'm sorry... I can't do this."`, 'bad');
                L.endRelationship(s, false);
            }
        } else {
            G.note('A new chapter 🏳️‍⚧️', 'You took a major step in your transition. You feel a profound sense of relief and joy. (+30 happiness)', 'good');
        }
        return true;
    };
    L.changeSexuality = (s, sexuality) => {
        if (!D.SEXUALITIES.includes(sexuality) || sexuality === s.identity.sexuality) return false;
        if (!pay(s, 500, 'Self-discovery and reflection')) return false;
        s.identity.sexuality = sexuality;
        if (s.partner && s.partner.status === 'married') s.monthsSinceSexualityChange = 1;
        if (U.chance(0.5)) {
            G.adjust(s, 'happiness', 10);
            G.note('Coming out: acceptance 🏳️‍🌈', 'You told your family. They were surprisingly supportive! You feel a weight lifted. (+10 happiness)', 'good');
        } else {
            G.adjust(s, 'happiness', -40);
            G.note('Coming out: family rift 💔', "The conversation didn't go well. There's a lot of tension now. (-40 happiness)", 'bad');
        }
        return true;
    };

    // ---- Monthly -----------------------------------------------------------
    function tickPartner(s, nw) {
        const p = s.partner;
        if (!p) return;
        p.months++;
        G.adjustPartner(s, p.status === 'married' ? -1 : p.status === 'seeing' ? -3 : -5);
        if (nw < 0) G.adjustPartner(s, -Math.min(10, Math.floor(-nw / 2000)));
        if (s.monthsSinceSexualityChange > 0) {
            G.adjustPartner(s, -15);
            if (++s.monthsSinceSexualityChange > 3) {
                s.monthsSinceSexualityChange = 0;
                G.note('Understanding', `After some difficult months, you and ${p.name} reached a new understanding about your identity.`, 'info');
            }
        }
        if (p.score <= 0) { G.note('Relationship collapsed', `The strain and neglect were too much for ${p.name}.`, 'bad'); L.endRelationship(s, false); return; }
        if (U.chance(0.002)) { G.note("It's not you, it's me", U.pf(p, `${p.name} decided {they} need{s} some space... forever.`), 'bad'); L.endRelationship(s, false); return; }
        if (p.status === 'seeing') return;

        if (U.chance(0.3)) {
            const pl = BG.aro && BG.aro.platonic(s);
            const sc = pl ? BG.aro.HOME : R.isSapphic(s) ? D.SAPPHIC_MARRIAGE_SCENARIOS : D.MARRIAGE_SCENARIOS;
            const title = pl ? 'Home life 🏡' : 'Relationship moment ❤️';
            const r = Math.random();
            if (r < 0.6) { G.adjust(s, 'happiness', 10); G.adjustPartner(s, 5); G.note(title, fill(U.pick(sc.joy), s), 'good'); }
            else if (r < 0.85) { G.adjust(s, 'happiness', pl ? -8 : -15); G.adjustPartner(s, pl ? -6 : -10); G.note(pl ? 'Home life' : 'Relationship moment', fill(U.pick(sc.conflict), s), 'bad'); }
            else { G.adjust(s, 'happiness', 5); G.adjustPartner(s, 10); G.note(title, fill(U.pick(sc.resolution), s), 'good'); }
        }
    }

    function tickFamily(s) {
        // Custody: children of exes alternate months with you.
        s.custodyWeek = !s.custodyWeek;
        for (const c of s.children) {
            if (c.age >= 18) { c.withPlayer = false; continue; }
            if (c.relinquished) { c.withPlayer = false; continue; }
            const isCurrent = s.partner && c.parent === s.partner.name;
            c.withPlayer = c.parent === 'single' || isCurrent || s.custodyWeek;
        }
        // Aging
        for (const c of s.children) {
            if (BG.heritage && BG.heritage.frozen(s, c)) c.months = 0; // endless: kids can't outgrow you
            else if (++c.months >= 12) {
                c.months = 0;
                c.age++;
                BG.kids.birthday(s, c);
                if (c.age === 18) G.note('All grown up 🎓', U.pf(c, `${c.name} turned 18 and moved out. {They'll} always be family, but {they're} on {their} own budget now.`), 'good');
                else G.note('Happy birthday! 🎂', `${c.name} is now ${c.age}.`, 'good');
            }
            c.happiness = U.clamp(Math.round(c.happiness + (s.familyHappiness - c.happiness) * 0.2), 0, 100);
        }
        const L2 = D.LIFESTYLES[s.lifestyle];
        G.adjust(s, 'familyHappiness', -(5 + L2.famDecay));

        // Pets age
        for (const pet of [...s.pets]) {
            pet.months++;
            if (pet.months >= 130 && U.chance(0.02 + ((pet.months - 130) / 30) * 0.15)) {
                s.pets = s.pets.filter(p => p !== pet);
                G.adjust(s, 'happiness', -30);
                G.unlock(s, 'rainbow-bridge'); // a full, loved life: not the "How could you?" for giving one up
                G.note('A heavy heart 🌈', `${pet.name} passed away of old age after ${Math.floor(pet.months / 12)} years with you. (-30 happiness)`, 'bad');
            }
        }

        // Family moments
        const kidsHome = s.children.filter(c => c.withPlayer);
        if ((kidsHome.length || s.pets.length) && U.chance(0.25)) {
            const pool = [];
            if (kidsHome.length && s.pets.length) {
                const k = U.pick(kidsHome), pet = U.pick(s.pets);
                pool.push({ msg: `${k.name} was caught feeding ${U.pro(k).their} broccoli to ${pet.name}. They both look guilty but happy.`, happy: 5 },
                    { msg: `${k.name} and ${pet.name} are napping together in a sunbeam. It's a peaceful afternoon.`, happy: 15 });
            }
            if (kidsHome.length > 1) {
                const [k1, k2] = kidsHome;
                pool.push({ msg: `${k1.name} and ${k2.name} are fighting over the red crayon. You have four other red crayons.`, happy: -5 },
                    { msg: `You caught ${k1.name} actually helping ${k2.name} with ${U.pro(k2).their} homework. A rare moment of sibling solidarity!`, happy: 15 });
            }
            if (s.pets.length > 1) {
                const [p1, p2] = s.pets;
                pool.push({ msg: `${p1.name} and ${p2.name} had a massive wrestling match in the living room and knocked over a lamp!`, happy: 5, cost: 50 },
                    { msg: `You found ${p1.name} grooming ${p2.name}. They really are best friends.`, happy: 10 });
            }
            if (pool.length) {
                const ev = U.pick(pool);
                G.adjust(s, 'happiness', ev.happy);
                if (ev.cost) s.cash -= ev.cost;
                G.note('Family moment', `${ev.msg} (${ev.happy > 0 ? '+' : ''}${ev.happy} happiness${ev.cost ? `, ${U.money(-ev.cost)}` : ''})`, ev.happy >= 0 ? 'good' : 'bad');
            }
        }
    }

    function tickHealth(s) {
        // Recoveries first
        if (s.health === 'Sick' && ++s.sickMonths >= 2) { s.health = 'Healthy'; s.sickMonths = 0; G.note('Feeling better', 'You recovered from being sick.', 'good'); }
        if (s.partner && s.partner.sick && ++s.partner.sickMonths >= 2) { s.partner.sick = false; s.partner.sickMonths = 0; }
        for (const c of s.children) if (c.sick && ++c.sickMonths >= 2) { c.sick = false; c.sickMonths = 0; }
        for (const p of s.pets) if (p.sick && s.petInsurance && ++p.sickMonths >= 1) { p.sick = false; p.sickMonths = 0; }

        let chance = 0.05 + (s.familyHappiness < 40 ? 0.15 : s.familyHappiness < 70 ? 0.05 : 0) + D.LIFESTYLES[s.lifestyle].sick;
        if (BG.groups && (BG.groups.has(s, 'run') || BG.groups.has(s, 'pickleball'))) chance *= 0.7; // staying active
        if (BG.background) chance *= BG.background.sickMult(s); // grew up around medicine
        if (s.stress > 70) chance += (s.stress - 70) / 300; // stress wears down your immune system
        if (s.immunityMonths > 0) { s.immunityMonths--; chance = 0; }

        if (s.partner && !s.partner.sick && U.chance(chance)) { s.partner.sick = true; s.partner.sickMonths = 0; G.note('Partner sick 🤒', `${s.partner.name} came down with something.`, 'bad'); }
        if (s.partner && s.partner.sick && s.partner.status === 'married') { s.cash -= 300; G.note('Spousal care', `${s.partner.name} is sick: ${U.money(-300)} in medical costs, and no household contribution this month.`, 'bad'); }

        for (const c of s.children.filter(c => c.withPlayer)) {
            if (!c.sick && U.chance(chance)) { c.sick = true; c.sickMonths = 0; G.note('Child sick 🤒', `${c.name} has fallen ill.`, 'bad'); }
            if (c.sick) { s.cash -= 200; G.note('Medicine', `${U.money(-200)} on medicine and care for ${c.name}.`, 'bad'); }
        }
        for (const pet of s.pets) {
            if (!pet.sick && U.chance(chance)) {
                pet.sick = true; pet.sickMonths = 0;
                if (s.petInsurance) G.note('Vet visit 🐾', `${pet.name} got sick, but insurance covered the vet. They'll be fine.`, 'info');
                else if (s.vetAuto && s.cash >= 450) { s.cash -= 450; pet.sick = false; G.note('Vet visit 🩺', `${pet.name} got very sick. You always pay the vet, so ${U.money(450)} later they're on the mend.`, 'info'); }
                else if (!s.pendingVet) { s.pendingVet = pet.id; G.note('Pet emergency 🚑', `${pet.name} is very sick and needs a $450 vet visit. Decide before next month.`, 'bad'); }
            }
        }
    }

    function tickSocial(s) {
        G.adjust(s, 'socialLife', -(5 + (s.neuro.autism ? 3 : 0)));
        if (s.socialLife < 20) { G.adjust(s, 'happiness', -10); G.note('Lonely', 'Your social satisfaction is very low. Hang out with someone soon. (-10 happiness)', 'bad'); }
        if (s.neuro.adhd && s.month > 1 && U.chance(0.2)) {
            if (s.businesses.length) {
                s.businesses.forEach(b => { b.health = 100; });
                G.note('Hyperfixation! 🌀', 'You hyperfixated on your businesses and fixed everything. All businesses at 100% health. (-25 social)', 'good');
            } else {
                const boost = Math.max(300, Math.floor(s.income * 0.3));
                s.cash += boost;
                G.note('Hyperfixation! 🌀', `You got hyperfocused on a side project and made an extra ${U.money(boost)}. (-25 social)`, 'good');
            }
            G.adjust(s, 'socialLife', -25);
        }
    }

    function tickDebtCrisis(s, nw) {
        if (nw >= -20000) { s.debtMonths = 0; return; }
        s.debtMonths++;
        if (s.debtMonths >= 4) {
            // Chapter 11: everything is liquidated, debts are wiped, and the family is gone.
            s.loans = [];
            s.cash = 0;
            s.savings = 0;
            s.stock.shares = 0;
            s.stock.avgCost = 0;
            Object.values(s.assets).forEach(a => { a.shares = 0; a.avgCost = 0; });
            s.privateHoldings = [];
            s.memberships = [];
            s.venture = null;
            s.bonds.holdings = [];
            s.businesses = [];
            s.hasManager = false;
            s.ceos = {};
            s.groups = [];
            s.income = Math.floor(s.income * 0.8);
            s.previousIncome = Math.floor(s.previousIncome * 0.8);
            s.partner = null;
            // Grown kids have their own lives: they stay in yours (a bit shaken). Minors are relocated.
            s.children = s.children.filter(c => c.adult && c.age >= 18);
            for (const c of s.children) c.close = Math.max(0, (c.close ?? c.happiness ?? 50) - 15);
            s.pets = [];
            s.pendingVet = null;
            s.barredFromAdoption = true;
            s.debtMonths = 0;
            s.happiness = 0;
            G.note('Chapter 11: Bankrupt ⛓️', `Your debt became unmanageable. Your assets were liquidated and your debts wiped, but your partner left and your children at home and pets were relocated${s.children.length ? ' (your grown kids are still in your life, though shaken)' : ''}. You are barred from adoption. Time to rebuild.`, 'bad');
        } else {
            G.note('DEBT WARNING ⚠️', `You're ${U.money(-nw)} underwater. If this lasts ${4 - s.debtMonths} more month${4 - s.debtMonths > 1 ? 's' : ''}, you'll lose your family.`, 'bad');
        }
    }

    // ---- Partner pitching in ---------------------------------------------------------
    // Engaged or married partners take initiative around the house, in ways that fit who they are.
    L.togglePartnerHelp = (s) => {
        s.partnerHelps = !s.partnerHelps;
        G.note('Household roles', s.partnerHelps ? `${s.partner ? s.partner.name : 'Your partner'} will take the lead on things around the house when ${s.partner ? U.pro(s.partner).they : 'they'} can.` : "You'll handle the household yourself.", 'info');
        return true;
    };
    function partnerInitiative(s) {
        const p = s.partner;
        if (!p || !s.partnerHelps || p.sick || !['engaged', 'married'].includes(p.status) || !U.chance(0.45)) return;
        const kids = R.childrenHome(s), t = p.traits || [p.trait], has = (x) => t.includes(x);
        const pool = [];
        const add = (w, f) => { for (let i = 0; i < w; i++) pool.push(f); };
        add(has('Practical') ? 4 : 1, () => {
            if (s.extraBills >= 10) { const cut = Math.min(s.extraBills, U.pick([10, 20, 30])); s.extraBills -= cut; return [`${p.name} called every subscription company and negotiated. Bills down ${U.money(cut)}/mo for good.`]; }
            s.cash += 120; return [`${p.name} audited the household budget and found ${U.money(120)} in refunds and forgotten credits.`];
        });
        add(has('Homebody') || has('Kind') ? 3 : 1, () => { s.cash += 150; G.adjust(s, 'happiness', 3); return [`${p.name} meal-prepped for the whole week. Groceries came in ${U.money(150)} under budget. (+3 happiness)`]; });
        add(has('Creative') || has('Nerdy') ? 3 : 1, () => { s.cash += 200; return [`Something broke and ${p.name} fixed it ${U.pro(p).themself} with a video tutorial. Saved a ${U.money(200)} repair bill.`]; });
        add(has('Ambitious') ? 3 : 1, () => { const g = U.randInt(200, 600); s.cash += g; return [`${p.name} picked up extra hours and put ${U.money(g)} toward the household.`]; });
        add(has('Spontaneous') || has('Funny') || p.expects === 'them' ? 3 : 1, () => { G.adjust(s, 'happiness', 8); G.adjustPartner(s, 4); return [BG.aro && BG.aro.platonic(s) ? `${p.name} planned a surprise movie night with all your favorite snacks. (+8 happiness)` : `${p.name} planned a surprise date night: free, at home, and really sweet. (+8 happiness)`]; });
        if (kids.length) add(has('Kind') ? 4 : 2, () => { kids.forEach(c => { c.happiness = U.clamp(c.happiness + 8, 0, 100); }); G.adjust(s, 'familyHappiness', 8); return [`${p.name} handled school pickups, homework and club drop-offs all month. (+8 family)`]; });
        if (s.pets.length) add(2, () => { G.adjust(s, 'happiness', 3); return [`${p.name} took over walks and vet scheduling for ${U.pick(s.pets).name}. (+3 happiness)`]; });
        if (s.businesses.some(b => b.health < 80)) add(has('Practical') || has('Ambitious') ? 3 : 1, () => { const b = s.businesses.filter(x => x.health < 80).sort((a, c) => a.health - c.health)[0]; b.health = Math.min(100, b.health + 20); return [`${p.name} spent a Saturday sorting out your ${D.BUSINESSES[b.id].name}. (+20% health)`]; });
        if (s.cash > 3000 && (has('Practical') || has('Nerdy'))) add(2, () => { const amt = Math.round(s.cash * 0.1 / 100) * 100; s.cash -= amt; s.savings += amt; return [`${p.name} moved ${U.money(amt)} of idle cash into savings "before we spend it on nonsense."`]; });
        const [text] = U.pick(pool)();
        G.adjustPartner(s, 2);
        G.note('Teamwork 🏡', text, 'good');
    }

    L.tick = (s) => {
        const nw = R.netWorth(s);
        tickPartner(s, nw);
        BG.dating.tick(s);
        partnerInitiative(s);
        tickGym(s);
        tickFamily(s);
        BG.kids.tick(s);
        tickHealth(s);
        tickSocial(s);
        tickDebtCrisis(s, nw);
    };
})(window.BG = window.BG || {});
