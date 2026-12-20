/* Persona: who your character is, apart from the money.
   - 3 personality traits you choose (or roll) at the start.
   - Up to 3 more discovered from how you play. Discovered traits stick unless you pay a lot to change.
   - 3 likes/dislikes for your current stage of life, re-chosen when you enter a new stage.
   - 1 core aspiration that follows you your whole life, with a real goal to reach.
   - Changing how you look: hair, contacts, cosmetic surgery, gender-affirming care, a new name. */
(function (BG) {
    const D = BG.data, R = BG.rules, U = BG.util, G = BG.game;
    const PS = BG.persona = {};
    const fail = (t, x) => { G.note(t, x, 'bad'); return false; };
    const age = (s) => U.age(s.month, s);
    const kidsHome = (s) => R.childrenHome ? R.childrenHome(s).filter(c => c.age < 18) : [];
    const track = (s) => s.profession && s.profession.track;

    // ---- Personality traits ---------------------------------------------------------------------------
    // happy: monthly happiness. stress: stress source. social: monthly social. Others are applied in hooks below.
    D.PERSONA = {
        optimist: { icon: '🌞', name: 'Optimist', desc: 'Bad months bounce off you faster.', happy: 1 },
        frugal: { icon: '🪙', name: 'Frugal', desc: 'You naturally spend less (+2% of your pay saved).', save: 0.02 },
        ambitious: { icon: '📈', name: 'Ambitious', desc: 'Better job offers, more stress.', offers: 0.04, stress: 3 },
        social: { icon: '🥳', name: 'Social butterfly', desc: 'Friends come easy. Hangouts give more.', social: 1, hang: 4 },
        homebody: { icon: '🛋️', name: 'Homebody', desc: 'You recharge at home. Social life fades slower; big nights out tire you.', social: 1.5, hang: -3 },
        romantic: { icon: '💘', name: 'Romantic', desc: 'Relationships grow faster.', love: 0.4 },
        family: { icon: '🏡', name: 'Family-first', desc: 'Your family feels it: they\'re happier.', fam: 1 },
        workaholic: { icon: '💼', name: 'Workaholic', desc: 'Extra pay from extra hours, extra stress.', save: 0.03, stress: 5 },
        creative: { icon: '🎨', name: 'Creative', desc: 'Creative work grows faster and pays a bit more.', create: 0.15 },
        nerdy: { icon: '🤓', name: 'Nerdy', desc: 'You love to learn: wisdom grows a little faster.', wise: 0.03 },
        adventurous: { icon: '🧗', name: 'Adventurous', desc: 'Random good adventures, a little more risk.', adv: true },
        kind: { icon: '🤲', name: 'Kind', desc: 'People like you. Public image and family both benefit.', image: 0.3, fam: 0.5 },
        hotheaded: { icon: '🌶️', name: 'Hot-headed', desc: 'Short fuse: more stress, the occasional blowup.', stress: 4, blowups: true },
        anxious: { icon: '😰', name: 'Anxious', desc: 'You worry, so you prepare: more stress, fewer nasty surprises.', stress: 6, careful: true },
        competitive: { icon: '🏆', name: 'Competitive', desc: 'You hate losing: startups and campaigns get a small edge.', edge: true },
        laidback: { icon: '😎', name: 'Laid-back', desc: 'Less stress, slightly worse job offers.', stress: -5, offers: -0.03 },
        charming: { icon: '😏', name: 'Charming', desc: 'Dates, interviews and elections go a little better.', love: 0.2, offers: 0.02, image: 0.2 },
        studious: { icon: '📚', name: 'Studious', desc: 'School and training come easier.', wise: 0.02 }
    };
    // Discovered from how you play. key: the habit counter that unlocks it.
    D.DISCOVER = {
        partyanimal: { icon: '🍻', name: 'Life of the party', desc: 'Discovered: you never miss a hangout. +2 social a month.', social: 2, hang: 2, test: (s) => (s.habits.hang || 0) >= 30, hint: 'Hang out a lot' },
        gymrat: { icon: '💪', name: 'Fitness buff', desc: 'Discovered: working out is who you are. Healthier, happier.', happy: 0.5, test: (s) => (s.habits.fit || 0) >= 36, hint: 'Stay fit for years' },
        moneyminded: { icon: '🧠', name: 'Money-minded', desc: 'Discovered: you think in compound interest. Better at saving.', save: 0.02, test: (s) => (s.habits.invested || 0) >= 36, hint: 'Keep most of your wealth invested' },
        nurturer: { icon: '🫶', name: 'Nurturer', desc: 'Discovered: kids gravitate to you. Your kids thrive.', fam: 1.5, test: (s) => (s.habits.parent || 0) >= 48, hint: 'Raise happy kids' },
        restless: { icon: '🌪️', name: 'Restless', desc: 'Discovered: you can\'t stay put. Job changes don\'t sting, staying does.', test: (s) => (s.jobChangeCount || 0) >= 6, hint: 'Change jobs a lot' },
        bighearted: { icon: '💝', name: 'Big-hearted', desc: 'Discovered: giving is a habit. Public image and happiness up.', happy: 0.5, image: 0.3, test: (s) => !!s.pledge || (s.habits.gave || 0) >= 6, hint: 'Give money away' },
        grinder: { icon: '⚙️', name: 'Grinder', desc: 'Discovered: you work through anything. More pay, more stress.', save: 0.02, stress: 3, test: (s) => (s.habits.stressed || 0) >= 24, hint: 'Live under high stress' },
        riskaddict: { icon: '🎲', name: 'Risk-taker', desc: 'Discovered: you live for the big bet.', edge: true, adv: true, test: (s) => (s.habits.founded || 0) >= 24, hint: 'Run a startup for years' },
        loner: { icon: '🌙', name: 'Lone wolf', desc: 'Discovered: you\'re fine on your own. Social life matters less.', social: 2, test: (s) => (s.habits.lonely || 0) >= 24, hint: 'Spend years with little social life' },
        caregiver: { icon: '🧸', name: 'Natural with kids', desc: 'Discovered: years working with kids made you a natural.', fam: 1, test: (s) => (s.kidCareerMonths || 0) >= 36, hint: 'Work with kids for years' }
    };
    PS.all = (s) => [...(s.persona || []).map(id => D.PERSONA[id]), ...(s.found || []).map(id => D.DISCOVER[id])].filter(Boolean);
    PS.sum = (s, k) => PS.all(s).reduce((a, t) => a + (typeof t[k] === 'number' ? t[k] : 0), 0);
    PS.has = (s, k) => PS.all(s).some(t => t[k]);
    // Opposites can't sit together.
    D.PERSONA_CLASH = [['ambitious', 'laidback'], ['social', 'homebody'], ['optimist', 'anxious'], ['workaholic', 'laidback'], ['frugal', 'workaholic'], ['hotheaded', 'laidback']];
    PS.clashes = (a, b) => D.PERSONA_CLASH.some(([x, y]) => (x === a && y === b) || (x === b && y === a));
    const fits = (list, id) => !list.includes(id) && !list.some(x => PS.clashes(x, id));
    PS.randomTraits = () => { const ids = Object.keys(D.PERSONA), out = []; while (out.length < 3) { const id = U.pick(ids); if (fits(out, id)) out.push(id); } return out; };
    PS.setTraits = (s, ids) => { const out = []; for (const id of ids) if (D.PERSONA[id] && out.length < 3 && fits(out, id)) out.push(id); while (out.length < 3) { const id = U.pick(Object.keys(D.PERSONA)); if (fits(out, id)) out.push(id); } s.persona = out; };
    PS.CHANGE_COST = 25000; PS.UNLOCK_COST = 75000;
    PS.swapTrait = (s, oldId, newId) => {
        if (!(s.persona || []).includes(oldId) || !D.PERSONA[newId] || s.persona.includes(newId)) return false;
        const clash = s.persona.find(x => x !== oldId && PS.clashes(x, newId));
        if (clash) return fail('That doesn\'t fit', `${D.PERSONA[newId].name} and ${D.PERSONA[clash].name} pull in opposite directions. Let go of ${D.PERSONA[clash].name.toLowerCase()} first.`);
        if (s.cash < PS.CHANGE_COST) return fail('Not enough cash', `A year of therapy, coaching and a retreat costs ${U.money(PS.CHANGE_COST)}.`);
        s.cash -= PS.CHANGE_COST; s.persona = s.persona.map(x => x === oldId ? newId : x);
        G.note(`${D.PERSONA[newId].icon} A new you`, `Therapy, a coach and a lot of journaling. You're less ${D.PERSONA[oldId].name.toLowerCase()} and more ${D.PERSONA[newId].name.toLowerCase()} now.`, 'good');
        return true;
    };
    PS.unlearn = (s, id) => {
        if (!(s.found || []).includes(id)) return false;
        if (s.cash < PS.UNLOCK_COST) return fail('Not enough cash', `Breaking a habit this deep takes intensive treatment: ${U.money(PS.UNLOCK_COST)}.`);
        s.cash -= PS.UNLOCK_COST; s.found = s.found.filter(x => x !== id); s.habitReset = { ...(s.habitReset || {}), [id]: s.month };
        G.note('🧘 Rewired', `Months of intensive work later, you're not "${D.DISCOVER[id].name.toLowerCase()}" anymore. The slot is open for whatever you become next.`, 'good');
        return true;
    };

    // ---- Stage likes & dislikes --------------------------------------------------------------------------
    D.LIFE_BUCKETS = [['kid', 'Kid', 0], ['teen', 'Teen', 13], ['young', 'Young adult', 18], ['adult', 'Adult', 30], ['older', 'Older adult', 50], ['elder', 'Elder', 65]];
    PS.bucket = (s) => { const a = age(s); let b = 'kid'; for (const [id, , min] of D.LIFE_BUCKETS) if (a >= min) b = id; if (s.endless && b === 'elder') b = 'older'; return b; };
    const club = (s, kind) => !!(s.kid && (s.kid.clubs || []).some(id => (D.CLUBS[id] || {}).kind === kind));
    const kidCareer = (s) => BG.heritage && BG.heritage.kidCareer(s);
    // like: true = a like (+ when it's true), false = a dislike (- when it's true).
    D.PREFS = {
        // Childhood
        sports: { icon: '⚽', name: 'Sports', like: true, b: ['kid', 'teen'], test: (s) => club(s, 'sport') },
        art: { icon: '🖍️', name: 'Making art', like: true, b: ['kid', 'teen', 'young', 'adult', 'older', 'elder'], test: (s) => s.stage === 'child' ? club(s, 'arts') : !!s.creative || (s.groups || []).includes('knitting') || (s.groups || []).includes('choir') },
        school: { icon: '📖', name: 'Getting good grades', like: true, b: ['kid', 'teen'], test: (s) => !!(s.kid && s.kid.gpa >= 3.3) },
        family: { icon: '🏡', name: 'Family time', like: true, b: ['kid', 'teen', 'adult', 'older', 'elder'], test: (s) => s.stage === 'child' ? !!(s.family && s.family.love >= 60) : kidsHome(s).length > 0 || (s.partner && s.partner.status === 'married') },
        gaming: { icon: '🎮', name: 'Video games', like: true, b: ['kid', 'teen', 'young'], test: (s) => s.stage === 'child' ? (s.kid && (s.kid.clubs || []).includes('esports')) : (s.groups || []).includes('dnd') || (s.creative && s.creative.path === 'streamer') },
        strict: { icon: '🚫', name: 'Strict rules', like: false, b: ['kid', 'teen'], test: (s) => !!(s.family && s.family.strictness >= 65) },
        cash: { icon: '💵', name: 'Having my own money', like: true, b: ['teen', 'young'], test: (s) => s.stage === 'child' ? !!(s.kid && (s.kid.job || (s.family && s.family.allowance))) : s.cash >= 5000 },
        // Adulthood
        kids: { icon: '🧒', name: 'Working with kids', like: true, b: ['young', 'adult', 'older'], test: kidCareer },
        helping: { icon: '🤲', name: 'Helping people', like: true, b: ['young', 'adult', 'older', 'elder'], test: (s) => kidCareer(s) || ['nurse', 'doctor', 'fire', 'police'].includes(track(s)) || !!s.pledge || (s.groups || []).includes('volunteer') },
        boss: { icon: '👔', name: 'Being in charge', like: true, b: ['young', 'adult', 'older'], test: (s) => !!s.venture || (s.businesses || []).length > 0 || (s.profession && s.profession.branch === 'own') || /Director|VP|Chief|CEO|Principal|Manager|Partner|Captain|Executive/.test((s.job || {}).title || '') },
        luxury: { icon: '💎', name: 'Nice things', like: true, b: ['young', 'adult', 'older', 'elder'], test: (s) => s.lifestyle === 'lavish' },
        pets: { icon: '🐾', name: 'Animals', like: true, b: ['kid', 'teen', 'young', 'adult', 'older', 'elder'], test: (s) => (s.pets || []).length > 0 || (s.stage === 'child' && !!(s.family && s.family.pet)) },
        romance: { icon: '💞', name: 'Being in love', like: true, b: ['teen', 'young', 'adult', 'older', 'elder'], test: (s) => !!s.partner && s.partner.status !== 'seeing' },
        outdoors: { icon: '🌲', name: 'The outdoors', like: true, b: ['kid', 'teen', 'young', 'adult', 'older', 'elder'], test: (s) => s.stage === 'child' ? club(s, 'sport') || club(s, 'service') : ['run', 'pickleball', 'regatta', 'golf'].some(g => (s.groups || []).includes(g)) },
        savings: { icon: '🏦', name: 'A safety net', like: true, b: ['young', 'adult', 'older', 'elder'], test: (s) => s.cash + s.savings >= 6 * Math.max(1500, -R.budget(s).lines.filter(l => l.amount < 0).reduce((a, l) => a + l.amount, 0)) },
        learning: { icon: '🎓', name: 'Learning new things', like: true, b: ['young', 'adult', 'older', 'elder'], test: (s) => !!s.training || s.stage === 'college' || (s.groups || []).includes('book') || (s.groups || []).includes('trivia') },
        cooking: { icon: '🍳', name: 'Cooking', like: true, b: ['young', 'adult', 'older', 'elder'], test: (s) => track(s) === 'chef' || (s.groups || []).includes('potluck') },
        grandkids: { icon: '👶', name: 'Grandkids', like: true, b: ['older', 'elder'], test: (s) => !!(BG.heritage && BG.heritage.grandkids(s)) },
        debt: { icon: '💳', name: 'Owing money', like: false, b: ['young', 'adult', 'older', 'elder'], test: (s) => R.debt(s) > 1000 },
        commute: { icon: '🚗', name: 'Commuting', like: false, b: ['young', 'adult', 'older'], test: (s) => s.income > 0 && (s.job || {}).mode === 'onsite' },
        alone: { icon: '🥀', name: 'Being alone', like: false, b: ['teen', 'young', 'adult', 'older', 'elder'], test: (s) => !s.partner && s.socialLife < 50 },
        chaos: { icon: '🌀', name: 'A noisy house', like: false, b: ['young', 'adult', 'older', 'elder'], test: (s) => kidsHome(s).filter(c => c.age < 10).length >= 2 },
        attention: { icon: '📸', name: 'Attention', like: false, b: ['teen', 'young', 'adult', 'older', 'elder'], test: (s) => (s.fame || 0) >= 40 },
        pressure: { icon: '🔥', name: 'Pressure', like: false, b: ['teen', 'young', 'adult', 'older', 'elder'], test: (s) => (s.stress || 0) >= 60 || (s.stage === 'child' && !!(s.kid && s.kid.gpa < 2.5)) },
        office: { icon: '🗂️', name: 'Office jobs', like: false, b: ['young', 'adult', 'older'], test: (s) => s.income > 0 && !s.profession && !s.creative && !s.venture },
        crowds: { icon: '👥', name: 'Crowds', like: false, b: ['young', 'adult', 'older', 'elder'], test: (s) => (s.groups || []).length >= 3 || (s.memberships || []).length >= 3 }
    };
    PS.prefsFor = (b) => Object.entries(D.PREFS).filter(([, p]) => p.b.includes(b));
    PS.randomPrefs = (b) => { const ids = PS.prefsFor(b).map(([id]) => id), out = []; while (out.length < 3 && out.length < ids.length) { const id = U.pick(ids); if (!out.includes(id)) out.push(id); } return out; };
    PS.setPrefs = (s, ids) => {
        const b = PS.bucket(s), ok = ids.filter(id => D.PREFS[id] && D.PREFS[id].b.includes(b));
        s.prefs = { bucket: b, ids: [...new Set(ok)].slice(0, 3) };
        while (s.prefs.ids.length < 3) { const id = U.pick(PS.prefsFor(b))[0]; if (!s.prefs.ids.includes(id)) s.prefs.ids.push(id); }
        s.prefsPending = false;
        return true;
    };
    PS.prefState = (s) => ((s.prefs && s.prefs.ids) || []).map(id => { const p = D.PREFS[id]; let on = false; try { on = !!p.test(s); } catch { } return { id, p, on, good: p.like ? on : !on }; });

    // ---- Core aspiration --------------------------------------------------------------------------------
    // Your character's own life goal (the money goal on the main menu is the player's challenge, not theirs).
    const yrs = (m) => Math.floor((m || 0) / 12);
    D.ASPIRATIONS = {
        rich: { icon: '💰', name: 'Get rich', goal: 'Reach $10 million net worth', prog: (s) => R.netWorth(s) / 10e6 },
        chef: { icon: '👩‍🍳', name: 'Become a chef', goal: 'Become a head chef or open your own restaurant', prog: (s) => track(s) === 'chef' ? (s.profession.branch === 'own' ? 1 : (s.profession.level + 1) / 3) : (s.credentials || []).includes('culinary') ? 0.25 : 0 },
        bigfamily: { icon: '👨‍👩‍👧‍👦', name: 'A big family', goal: 'Raise 4 kids', prog: (s) => s.children.filter(c => !c.relinquished).length / 4 },
        grandparent: { icon: '👵', name: 'Grandkids', goal: 'Have 3 grandkids', prog: (s) => (BG.heritage ? BG.heritage.grandkids(s) : 0) / 3 },
        famous: { icon: '🌟', name: 'Be famous', goal: 'Reach 80 fame', prog: (s) => (s.fame || 0) / 80 },
        kids: { icon: '🧒', name: 'Help kids', goal: '10 years working with kids (teaching, special ed, counseling, CPS, childcare)', prog: (s) => (s.kidCareerMonths || 0) / 120 },
        leader: { icon: '🏛️', name: 'Change the world', goal: 'Win statewide office or higher', prog: (s) => { const o = s.politics && s.politics.office; return !o ? (s.politics && s.politics.campaign ? 0.3 : 0) : ['council', 'mayor'].includes(o) ? 0.6 : 1; } },
        founder: { icon: '🚀', name: 'Build a company', goal: 'Sell a startup', prog: (s) => s.achievements.includes('founder-exit') || s.achievements.includes('unicorn-exit') ? 1 : s.venture ? 0.4 : 0 },
        love: { icon: '💍', name: 'True love', goal: '20 years married to the same person', prog: (s) => s.partner && s.partner.status === 'married' ? (s.partner.months || 0) / 240 : 0 },
        artist: { icon: '🎨', name: 'Make art people love', goal: 'A creative career with 50 fame', prog: (s) => s.creative ? (s.fame || 0) / 50 : 0 },
        healer: { icon: '🩺', name: 'Heal people', goal: 'Become an attending doctor or a nurse practitioner', prog: (s) => track(s) === 'doctor' ? Math.min(1, s.profession.level / 1) : track(s) === 'nurse' ? s.profession.level / 2 : (s.credentials || []).includes('medschool') ? 0.5 : 0 },
        free: { icon: '🏝️', name: 'Freedom', goal: 'Retire early: live off investments ($2M invested) before 50', prog: (s) => age(s) > 50 && !s.aspDone ? 0 : (R.netWorth(s) - s.cash) / 2e6 }
    };
    PS.setAspiration = (s, id) => { if (!D.ASPIRATIONS[id]) return false; s.aspiration = { id, done: null, since: s.month }; return true; };
    PS.progress = (s) => { const a = s.aspiration && D.ASPIRATIONS[s.aspiration.id]; if (!a) return 0; let p = 0; try { p = a.prog(s); } catch { } return U.clamp(p || 0, 0, 1); };

    // ---- Appearance & identity ---------------------------------------------------------------------------
    D.LOOKS = {
        hair: { icon: '💇', name: 'New hairstyle or dye', cost: 180, desc: 'Salon visit. (Your kids inherit your genes, not your dye job.)' },
        eyes: { icon: '👁️', name: 'Colored contacts', cost: 250, desc: 'Change your eye color for the world (not your genes).' },
        face: { icon: '💉', name: 'Cosmetic facial surgery', cost: 40000, desc: 'A new face. Fresh start, a confidence boost, and a few weeks of recovery.' },
        hrt: { icon: '💊', name: 'Hormone therapy', cost: 150, monthly: true, desc: 'Gender-affirming hormones. Over about 6 months, the mirror starts to match.' },
        top: { icon: '🏳️‍⚧️', name: 'Gender-affirming surgery', cost: 35000, desc: 'Surgery that matches your body to who you are.' },
        name: { icon: '🏷️', name: 'Legal name change', cost: 150, desc: 'Court filing and a new ID.' }
    };
    PS.restyle = (s, hair) => {
        if (!D.HAIR[hair]) return false;
        if (s.cash < D.LOOKS.hair.cost) return fail('Not enough cash', 'Salons are not free.');
        s.cash -= D.LOOKS.hair.cost; s.avatar.hair = hair; s.styled = true; G.adjust(s, 'happiness', 3);
        G.note('💇 New look', `${D.HAIR[hair]} it is. You keep catching yourself in windows. (+3 happiness)`, 'good');
        return true;
    };
    PS.naturalEyes = (s) => BG.heritage && BG.heritage.mine ? BG.heritage.eyePhen(BG.heritage.mine(s).eyes) : ((s.avatar.look || {}).eyes || 'brown');
    // Take your contacts out: back to the eye color you were born with. Free.
    PS.removeContacts = (s) => {
        if (!s.eyeLook && !(s.avatar.look || {}).contacts) return false;
        s.eyeLook = null; if (s.avatar.look) delete s.avatar.look.contacts;
        G.note('👁️ Contacts out', `Back to your natural ${PS.naturalEyes(s)} eyes.`, 'info');
        return true;
    };
    PS.contacts = (s, eyes) => {
        if (!D.EYES[eyes]) return false;
        if (eyes === PS.naturalEyes(s)) return s.eyeLook ? PS.removeContacts(s) : fail('That\'s already your eye color', `Your natural eyes are ${eyes}.`);
        if (eyes === s.eyeLook) return fail('Already wearing them', `You already have ${eyes} contacts in.`);
        if (s.cash < D.LOOKS.eyes.cost) return fail('Not enough cash', 'Contacts cost money.');
        s.cash -= D.LOOKS.eyes.cost; s.eyeLook = eyes; if (s.avatar.look) s.avatar.look.contacts = eyes;
        G.note('👁️ New eyes (sort of)', `You're rocking ${eyes} contacts. Your genes didn't get the memo.`, 'info');
        return true;
    };
    PS.face = (s) => {
        if (s.cash < D.LOOKS.face.cost) return fail('Not enough cash', `${U.money(D.LOOKS.face.cost)}.`);
        s.cash -= D.LOOKS.face.cost; s.faceWork = (s.faceWork || 0) + 1;
        G.adjust(s, 'happiness', U.chance(0.85) ? 10 : -10); G.adjust(s, 'stress', 6); if (s.publicImage !== undefined) s.publicImage = U.clamp(s.publicImage + (s.fame >= 40 ? -3 : 2), 0, 100);
        G.note('💉 New face', s.faceWork >= 3 ? 'Surgery number three. Your friends are starting to say "you look... different."' : 'A few weeks of swelling, and then: you. Updated.', 'info');
        return true;
    };
    PS.setIdentity = (s, gender, first) => {
        const changes = [];
        if (gender && D.GENDERS.includes(gender) && gender !== s.identity.gender) { s.identity.gender = gender; changes.push(`you're ${gender.toLowerCase()}`); }
        if (first && first.trim() && first.trim() !== s.player.first) {
            if (s.cash < D.LOOKS.name.cost) return fail('Not enough cash', 'The court fee is $150.');
            s.cash -= D.LOOKS.name.cost; s.player.first = first.trim().slice(0, 20); changes.push(`your name is ${s.player.first}`);
        }
        if (!changes.length) return false;
        G.adjust(s, 'happiness', 8);
        G.note('🏳️‍⚧️ This is me', `You told the world: ${changes.join(', and ')}. (+8 happiness)`, 'good');
        return true;
    };
    const presentAs = (g) => ['Female', 'Trans MTF'].includes(g) ? 'woman' : ['Male', 'Trans FTM'].includes(g) ? 'man' : 'person';
    PS.hrt = (s, on) => { s.hrt = on ? { since: s.month } : null; G.note(on ? '💊 Hormones started' : 'Hormones stopped', on ? `${U.money(D.LOOKS.hrt.cost)}/mo. Changes come slowly, then all at once.` : 'You stopped hormone therapy.', 'info'); return true; };
    PS.surgery = (s) => {
        if (s.cash < D.LOOKS.top.cost) return fail('Not enough cash', `${U.money(D.LOOKS.top.cost)}. Some insurance covers part of it, but not yours.`);
        s.cash -= D.LOOKS.top.cost; s.avatar.base = presentAs(s.identity.gender); s.affirmed = true;
        G.adjust(s, 'happiness', 20); G.adjust(s, 'stress', -10); G.unlock(s, 'true-self');
        G.note('🏳️‍⚧️ Home in your body', 'Recovery was rough. Waking up as yourself was worth every minute. (+20 happiness)', 'good');
        return true;
    };

    // ---- Effects -------------------------------------------------------------------------------------
    const budget = R.budget;
    R.budget = (s) => {
        const b = budget(s);
        if (s.stage && s.stage !== 'adult') return b;
        const save = PS.sum(s, 'save');
        if (save && s.income > 0) { const amt = Math.round(s.income * save); b.lines.push({ key: 'persona', label: '🪙 Your habits (spending less, working more)', amount: amt, taxable: false }); b.toCash += amt; b.net += amt; }
        if (s.hrt) { b.lines.push({ key: 'hrt', label: '💊 Hormone therapy', amount: -D.LOOKS.hrt.cost }); b.toCash -= D.LOOKS.hrt.cost; b.net -= D.LOOKS.hrt.cost; }
        return b;
    };
    const stress = BG.legacy.stressSources;
    BG.legacy.stressSources = (s) => { const out = stress(s); for (const t of PS.all(s)) if (t.stress) out.push([`${t.icon} ${t.name}`, t.stress]); return out; };
    const offers = BG.career.generateOffers;
    BG.career.generateOffers = (s) => { const o = offers(s), m = 1 + PS.sum(s, 'offers'); return m === 1 ? o : o.map(x => ({ ...x, salary: Math.round(x.salary * m) })); };
    const hang = BG.life.hangOut;
    BG.life.hangOut = (s) => { const before = s.socialLife, ok = hang(s); if (ok) { s.habits = s.habits || {}; s.habits.hang = (s.habits.hang || 0) + 1; if (s.socialLife > before) { const h = PS.sum(s, 'hang'); if (h) G.adjust(s, 'socialLife', h); } } return ok; };
    const passive = BG.creative.passive;
    if (passive) BG.creative.passive = (s) => Math.round(passive(s) * (1 + PS.sum(s, 'create')));

    PS.tick = (s) => {
        const h = s.habits = s.habits || {};
        // Traits
        const happy = PS.sum(s, 'happy'), social = PS.sum(s, 'social'), fam = PS.sum(s, 'fam'), love = PS.sum(s, 'love'), wise = PS.sum(s, 'wise'), img = PS.sum(s, 'image');
        if (happy) G.adjust(s, 'happiness', happy);
        if (social) G.adjust(s, 'socialLife', social);
        if (fam && s.stage === 'adult') G.adjust(s, 'familyHappiness', fam);
        if (love && s.partner) s.partner.score = U.clamp(Math.round(((s.partner.score || 50) + love) * 10) / 10, 0, 100);
        if (wise) BG.upbringing.addWisdom(s, wise);
        if (img && s.publicImage !== undefined) s.publicImage = U.clamp(s.publicImage + img * 0.3, 0, 100);
        if (PS.has(s, 'adv') && U.chance(0.03)) { G.adjust(s, 'happiness', 6); G.note('🧗 Adventure', U.pick(['You said yes to a last-minute trip and came back glowing.', 'You tried skydiving. You screamed the whole way and loved it.', 'A spontaneous road trip with no plan turned into a story you\'ll tell forever.']) + ' (+6 happiness)', 'good'); }
        if (PS.has(s, 'blowups') && U.chance(0.03)) { G.adjust(s, 'socialLife', -6); G.adjust(s, 'familyHappiness', -4); G.note('🌶️ You snapped', 'Someone said the wrong thing at the wrong time. You said worse. (-6 social, -4 family)', 'bad'); }
        if (PS.has(s, 'careful') && U.chance(0.02)) BG.upbringing.addWisdom(s, 0.5);
        // Habits that reveal who you are
        if (s.stage === 'adult') {
            if (BG.aging && BG.aging.health(s) >= 72) h.fit = (h.fit || 0) + 1;
            const nw = R.netWorth(s); if (nw > 50000 && nw - s.cash > nw * 0.6) h.invested = (h.invested || 0) + 1;
            if (kidsHome(s).length && s.familyHappiness >= 70) h.parent = (h.parent || 0) + 1;
            if ((s.stress || 0) >= 65) h.stressed = (h.stressed || 0) + 1;
            if (s.venture) h.founded = (h.founded || 0) + 1;
            if (s.socialLife < 30) h.lonely = (h.lonely || 0) + 1;
            if (s.pledge) h.gave = (h.gave || 0) + 1;
        }
        s.found = s.found || [];
        if (s.found.length < 3 && s.month % 3 === 0) for (const [id, t] of Object.entries(D.DISCOVER)) {
            if (s.found.includes(id) || s.found.length >= 3) continue;
            if ((s.habitReset || {})[id] && s.month - s.habitReset[id] < 60) continue;
            let ok = false; try { ok = t.test(s); } catch { }
            if (ok) { s.found.push(id); G.unlock(s, 'self-discovery'); G.note(`${t.icon} You discovered something about yourself: ${t.name}`, `${t.desc} This is part of you now (changing it later takes serious money).`, 'good'); }
        }
        // Likes & dislikes
        const b = PS.bucket(s);
        if (!s.prefs || s.prefs.bucket !== b) {
            if (s.prefs && s.prefs.bucket) { s.prefsPending = true; G.note('🌱 A new chapter', `You're ${D.LIFE_BUCKETS.find(x => x[0] === b)[1].toLowerCase()} now, and what you care about is shifting. Pick 3 new likes and dislikes on Home.`, 'info'); }
            s.prefs = { bucket: b, ids: PS.randomPrefs(b) };
        }
        for (const x of PS.prefState(s)) G.adjust(s, 'happiness', x.p.like ? (x.on ? 1 : 0) : (x.on ? -1 : 0));
        // Aspiration
        const a = s.aspiration;
        if (a && !a.done && PS.progress(s) >= 1) {
            a.done = s.month;
            G.adjust(s, 'happiness', 25); G.unlock(s, 'dream-come-true');
            G.note(`${D.ASPIRATIONS[a.id].icon} Dream come true`, `${D.ASPIRATIONS[a.id].goal}: done. This is what you always wanted. (+25 happiness, and you'll feel it every month from now on)`, 'good');
        }
        if (a && a.done) G.adjust(s, 'happiness', 1);
        // Hormone therapy: presentation shifts after ~6 months.
        if (s.hrt && s.month - s.hrt.since === 6) { s.avatar.base = presentAs(s.identity.gender); G.adjust(s, 'happiness', 10); G.note('🪞 There you are', 'Six months in, a stranger called you by the right pronoun without thinking. (+10 happiness)', 'good'); }
    };

    // Childhood counts too (likes/dislikes, aspiration).
    const chTick = BG.childhood.tick;
    BG.childhood.tick = (s, b) => { const r = chTick(s, b); try { if (s.stage === 'child' || s.stage === 'college') PS.tick(s); } catch (e) { console.warn(e); } return r; };

    BG.state.fixups.push((s) => {
        if (!s.persona) s.persona = PS.randomTraits();
        else if (s.persona.some((x, i) => s.persona.some((y, j) => j > i && PS.clashes(x, y)))) PS.setTraits(s, s.persona);
        s.found = s.found || []; s.habits = s.habits || {};
        if (!s.aspiration) PS.setAspiration(s, U.pick(Object.keys(D.ASPIRATIONS)));
        if (!s.prefs) s.prefs = { bucket: PS.bucket(s), ids: PS.randomPrefs(PS.bucket(s)) };
    });
})(window.BG = window.BG || {});
