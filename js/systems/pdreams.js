/* Partner dreams that come true, then grow.
   Each dream has a way to come true:
   - top:    reach the top of that career (Make partner at the firm = Law Firm Partner)
   - own:    once at the top, strike out on their own (a new title and more pay)
   - level:  reach a given rung (Teach and change lives = become a Teacher)
   - kids:   a big family (3+ kids)
   - retire: retire early, if the household can afford it
   - life:   a personal goal that comes true in its own time (a marathon, 30 countries, a novel)
   While chasing a career dream in its field, they slowly get promoted on their own (faster if Ambitious).
   When a dream comes true, they celebrate, and pick a NEW dream that fits what they just did and who they
   are: overachievers aim higher, laid-back partners pick life goals. */
(function (BG) {
    const D = BG.data, U = BG.util, G = BG.game, R = BG.rules, DT = BG.dating;
    const PD = BG.partnerDreams = {};
    const $ = U.money, esc = U.esc;

    // How each starting dream comes true, and what it can lead to.
    PD.INFO = {
        'Open a little bakery': { goal: 'own', field: 'food', title: 'Bakery Owner', pay: 1.3, next: ['Open a second location', 'Write a cookbook', 'Win a baking competition'] },
        'Write a bestselling novel': { goal: 'life', rate: 0.015, next: ['Write a sequel', 'See their book become a movie', 'Teach a writing workshop'] },
        'Visit 30 countries': { goal: 'life', rate: 0.02, travel: true, next: ['Live abroad for a year', 'Visit every continent', 'Own a farm with goats'] },
        'Become a CEO someday': { goal: 'top', field: 'finance', next: ['Sit on corporate boards', 'Retire by 50', 'Start a nonprofit'] },
        'Start a nonprofit': { goal: 'top', field: 'social', next: ['Grow the nonprofit nationwide', 'Write a memoir', 'Teach and change lives'] },
        'Own a farm with goats': { goal: 'life', rate: 0.012, money: 300000, next: ['Win a ribbon at the county fair', 'Make goat cheese people love', 'Have a big, loud family'] },
        'Retire by 45': { goal: 'retire', age: 45, next: ['Visit 30 countries', 'Run a marathon', 'Own a farm with goats'] },
        'Run a marathon': { goal: 'life', rate: 0.03, next: ['Run an ultramarathon', 'Qualify for the Boston Marathon', 'Climb a famous mountain'] },
        'Headline a music festival': { goal: 'top', field: 'music', next: ['Win a Grammy', 'Tour the world', 'Open a recording studio'] },
        'Have a big, loud family': { goal: 'kids', kids: 3, next: ["Coach their kids' team", 'Host every holiday', 'Own a farm with goats'] },
        'Build an app millions use': { goal: 'top', field: 'tech', next: ['Found their own startup', 'Retire by 50', 'Mentor young engineers'] },
        'Become a head nurse': { goal: 'top', field: 'health', next: ['Open a community clinic', 'Teach at a nursing school', 'Travel as a volunteer nurse'] },
        'Teach and change lives': { goal: 'level', field: 'edu', level: 1, next: ['Become a principal', "Write a children's book", 'Start a nonprofit'] },
        'Open a gallery': { goal: 'own', field: 'art', title: 'Gallery Owner', pay: 1.3, next: ['Show in a big museum', 'Open a second gallery', 'Teach art to kids'] },
        'Make partner at the firm': { goal: 'top', field: 'law', next: ['Found their own law firm', 'Become a judge', 'Retire by 50'] },
        // Follow-up dreams
        'Found their own law firm': { goal: 'own', field: 'law', title: 'Founding Partner', pay: 1.4, next: ['Become a judge', 'Retire by 50', 'Start a nonprofit'] },
        'Become a judge': { goal: 'own', field: 'law', title: 'Judge', pay: 0.9, prestige: true, next: ['Retire by 50', 'Write a memoir', 'Teach and change lives'] },
        'Retire by 50': { goal: 'retire', age: 50, next: ['Visit every continent', 'Own a farm with goats', 'Write a memoir'] },
        'Sit on corporate boards': { goal: 'own', field: 'finance', title: 'Board Director', pay: 1.3, next: ['Retire by 50', 'Start a nonprofit', 'Write a memoir'] },
        'Open a second location': { goal: 'own', field: 'food', title: 'Restaurant Group Owner', pay: 1.4, next: ['Write a cookbook', 'Win a baking competition', 'Retire by 50'] },
        'Write a cookbook': { goal: 'life', rate: 0.02, next: ['Win a baking competition', 'Open a second location', 'Teach a writing workshop'] },
        'Win a baking competition': { goal: 'life', rate: 0.02, next: ['Write a cookbook', 'Open a second location', 'Have a big, loud family'] },
        'Write a sequel': { goal: 'life', rate: 0.02, next: ['See their book become a movie', 'Teach a writing workshop', 'Visit 30 countries'] },
        'See their book become a movie': { goal: 'life', rate: 0.008, next: ['Write a sequel', 'Write a memoir', 'Live abroad for a year'] },
        'Teach a writing workshop': { goal: 'life', rate: 0.03, next: ['Write a bestselling novel', 'Write a memoir', 'Teach and change lives'] },
        'Live abroad for a year': { goal: 'life', rate: 0.015, travel: true, next: ['Visit every continent', 'Write a memoir', 'Own a farm with goats'] },
        'Visit every continent': { goal: 'life', rate: 0.012, travel: true, next: ['Climb a famous mountain', 'Write a memoir', 'Live abroad for a year'] },
        'Grow the nonprofit nationwide': { goal: 'own', field: 'social', title: 'Executive Director', pay: 1.3, next: ['Write a memoir', 'Retire by 50', 'Teach and change lives'] },
        'Write a memoir': { goal: 'life', rate: 0.02, next: ['Teach a writing workshop', 'Visit every continent', 'Host every holiday'] },
        'Win a ribbon at the county fair': { goal: 'life', rate: 0.04, next: ['Make goat cheese people love', 'Host every holiday', 'Run a marathon'] },
        'Make goat cheese people love': { goal: 'life', rate: 0.02, next: ['Win a ribbon at the county fair', 'Open a little bakery', 'Write a cookbook'] },
        'Run an ultramarathon': { goal: 'life', rate: 0.015, next: ['Climb a famous mountain', 'Qualify for the Boston Marathon', 'Coach their kids\' team'] },
        'Qualify for the Boston Marathon': { goal: 'life', rate: 0.015, next: ['Run an ultramarathon', 'Climb a famous mountain', 'Visit every continent'] },
        'Climb a famous mountain': { goal: 'life', rate: 0.012, travel: true, next: ['Visit every continent', 'Run an ultramarathon', 'Write a memoir'] },
        'Win a Grammy': { goal: 'life', rate: 0.006, next: ['Tour the world', 'Open a recording studio', 'Write a memoir'] },
        'Tour the world': { goal: 'life', rate: 0.015, travel: true, next: ['Win a Grammy', 'Open a recording studio', 'Retire by 50'] },
        'Open a recording studio': { goal: 'own', field: 'music', title: 'Studio Owner', pay: 1.3, next: ['Win a Grammy', 'Teach art to kids', 'Retire by 50'] },
        "Coach their kids' team": { goal: 'life', rate: 0.04, needKids: true, next: ['Host every holiday', 'Run a marathon', 'Visit 30 countries'] },
        'Host every holiday': { goal: 'life', rate: 0.04, next: ['Own a farm with goats', 'Write a cookbook', 'Visit 30 countries'] },
        'Found their own startup': { goal: 'own', field: 'tech', title: 'Startup Founder', pay: 1.5, next: ['Retire by 50', 'Mentor young engineers', 'Start a nonprofit'] },
        'Mentor young engineers': { goal: 'life', rate: 0.03, next: ['Found their own startup', 'Teach and change lives', 'Retire by 50'] },
        'Open a community clinic': { goal: 'own', field: 'health', title: 'Clinic Director', pay: 1.2, next: ['Teach at a nursing school', 'Start a nonprofit', 'Retire by 50'] },
        'Teach at a nursing school': { goal: 'life', rate: 0.03, next: ['Open a community clinic', 'Write a memoir', 'Retire by 50'] },
        'Travel as a volunteer nurse': { goal: 'life', rate: 0.02, travel: true, next: ['Open a community clinic', 'Visit 30 countries', 'Write a memoir'] },
        'Become a principal': { goal: 'top', field: 'edu', next: ["Write a children's book", 'Start a nonprofit', 'Retire by 50'] },
        "Write a children's book": { goal: 'life', rate: 0.02, next: ['Teach and change lives', 'Write a bestselling novel', 'Have a big, loud family'] },
        'Show in a big museum': { goal: 'life', rate: 0.01, next: ['Open a second gallery', 'Teach art to kids', 'Live abroad for a year'] },
        'Open a second gallery': { goal: 'own', field: 'art', title: 'Gallery Group Owner', pay: 1.4, next: ['Show in a big museum', 'Teach art to kids', 'Retire by 50'] },
        'Teach art to kids': { goal: 'life', rate: 0.03, next: ['Open a gallery', 'Write a children\'s book', 'Host every holiday'] }
    };
    const CAREER = ['top', 'own', 'level'];
    PD.info = (text) => PD.INFO[text] || null;
    // Follow-up dreams count as dreams everywhere (the dating code looks them up for their field).
    const dreamOf = DT.dreamOf;
    DT.dreamOf = (text) => dreamOf(text) || (PD.INFO[text] ? { text, field: PD.INFO[text].field || null } : null);

    const top = (field) => (D.PARTNER_FIELDS[field] || []).length - 1;
    const age = (s, p) => BG.spouse && BG.spouse.age ? BG.spouse.age(s, p) : p.age || 30;
    // How far along they are, in words (shown on the partner card).
    PD.progress = (s, p) => {
        const i = PD.info(p.dream);
        if (!i) return '';
        if (CAREER.includes(i.goal)) {
            if (p.job.field !== i.field) return 'not in that line of work yet';
            const need = i.goal === 'level' ? i.level : top(i.field);
            if (p.job.level < need) return `${p.job.title}, ${need - p.job.level} step${need - p.job.level > 1 ? 's' : ''} to go`;
            return i.goal === 'own' ? U.pf(p, 'at the top, ready to strike out on {their} own') : 'almost there';
        }
        if (i.goal === 'kids') return `${s.children.length} of ${i.kids} kids`;
        if (i.goal === 'retire') return U.pf(p, `retiring by ${i.age} ({they're} ${age(s, p)})`);
        return 'working on it';
    };
    // Did it come true this month?
    PD.check = (s, p) => {
        const i = PD.info(p.dream);
        if (!i) return false;
        const lifestyle = s.lifestyle === 'lavish' ? 1.5 : s.lifestyle === 'budget' ? 0.7 : 1;
        switch (i.goal) {
            case 'top': return p.job.field === i.field && p.job.level >= top(i.field);
            case 'level': return p.job.field === i.field && p.job.level >= i.level;
            case 'own': return p.job.field === i.field && p.job.level >= top(i.field) && U.chance(0.04);
            case 'kids': return s.children.length >= i.kids;
            case 'retire': return !p.job.retired && age(s, p) <= i.age && age(s, p) >= 35 && R.netWorth(s) + (p.wealth || 0) >= 1.5e6 && U.chance(0.1);
            default:
                if (i.money && R.netWorth(s) + (p.wealth || 0) < i.money) return false;
                if (i.needKids && !s.children.length) return false;
                return U.chance(i.rate * (i.travel ? lifestyle : 1));
        }
    };
    // What it does when it comes true.
    PD.fulfil = (s, p) => {
        const i = PD.info(p.dream), done = p.dream, bits = [];
        p.dreamsDone = [...(p.dreamsDone || []), done];
        if (i.goal === 'own') { p.job = { ...p.job, title: i.title, salary: Math.round(p.job.salary * i.pay / 50) * 50 }; bits.push(`They're now ${/^[AEIOU]/.test(i.title) ? 'an' : 'a'} ${i.title} (${$(p.job.salary)}/mo).`); if (i.prestige) G.adjust(s, 'prestige', 3); }
        if (i.goal === 'retire') { p.job = { ...p.job, title: 'Retired', salary: 0, retired: true }; bits.push('They retired: no more paycheck, but a lot more time with you.'); }
        if (i.goal === 'top') bits.push(`They're ${/^[AEIOU]/.test(p.job.title) ? 'an' : 'a'} ${p.job.title} now.`);
        G.adjustPartner(s, 10); G.adjust(s, 'happiness', 8);
        p.chasing = false;
        const next = PD.pickNext(s, p, i);
        p.dream = next;
        G.unlock(s, 'dream-come-true');
        G.note(`🌟 ${p.name}'s dream came true!`, U.pw(p, `"${done}": done. ${bits.join(' ')} You were there for it. (+10 relationship, +8 happiness) Their next dream: "${next}".`), 'good');
        return next;
    };
    // The next dream: follows from what they just did, and from who they are.
    PD.pickNext = (s, p, i) => {
        const done = new Set(p.dreamsDone || []), tr = p.traits || [p.trait];
        let opts = (i && i.next || []).filter(t => !done.has(t) && t !== p.dream);
        if (!opts.length) opts = [...D.DREAMS.map(d => d.text), ...Object.keys(PD.INFO)].filter(t => !done.has(t) && PD.INFO[t]);
        const weight = (t) => {
            const x = PD.INFO[t] || {}, career = CAREER.includes(x.goal);
            let w = 1;
            if (tr.includes('Ambitious')) w *= career ? 3 : 0.6;               // overachievers aim higher
            if (tr.some(t2 => ['Laid-back', 'Homebody', 'Kind'].includes(t2))) w *= career ? 0.5 : 1.8;
            if (tr.some(t2 => ['Adventurous', 'Spontaneous'].includes(t2)) && x.travel) w *= 2.5;
            if (tr.includes('Creative') && /write|book|gallery|museum|art|studio|grammy/i.test(t)) w *= 2;
            if (x.goal === 'retire' && age(s, p) >= (x.age || 50)) w = 0;       // too late for that one
            if (x.goal === 'kids' && s.children.length >= (x.kids || 3)) w = 0;
            if (x.needKids && !s.children.length) w *= 0.2;
            return w;
        };
        const pool = opts.map(t => [t, weight(t)]).filter(([, w]) => w > 0);
        return pool.length ? U.weighted(pool) : U.pick(opts.length ? opts : D.DREAMS.map(d => d.text));
    };

    // Monthly: slow promotions while chasing a career dream, and dreams coming true.
    const tick = DT.tick;
    DT.tick = (s) => {
        const r = tick(s), p = s.partner;
        if (!p || p.status === 'seeing' || p.platonic || !p.job) return r;
        const i = PD.info(p.dream);
        if (i && CAREER.includes(i.goal) && p.job.field === i.field && !p.job.retired) {
            const need = i.goal === 'level' ? i.level : top(i.field);
            const tr = p.traits || [p.trait];
            if (p.job.level < need && !p.jobHunt && U.chance(tr.includes('Ambitious') ? 0.06 : 0.035)) {
                const old = p.job.title; DT.promote(p);
                G.note(`📈 ${p.name} got promoted`, `${old} → ${p.job.title} (${$(p.job.salary)}/mo). One step closer to "${p.dream}".`, 'good');
            }
        }
        if (i && PD.check(s, p)) PD.fulfil(s, p);
        return r;
    };
    D.ACHIEVEMENTS.push({ id: 'dream-come-true', icon: '🌟', title: 'Dream Team', desc: "Be there when your partner's dream comes true." });

    // Partner card: progress and past dreams.
    const SP = BG.spouse;
    if (SP && SP.box) {
        const box = SP.box;
        SP.box = (s, p) => {
            const h = box(s, p);
            if (!p || p.platonic || p.status === 'seeing') return h;
            const prog = PD.progress(s, p), past = (p.dreamsDone || []);
            if (!prog && !past.length) return h;
            const line = `<small>${prog ? `🎯 Dream progress: ${esc(prog)}` : ''}${prog && past.length ? ' · ' : ''}${past.length ? `🌟 Dreams achieved: ${past.map(esc).join(', ')}` : ''}</small>`;
            return h ? h.replace(/<\/div>\s*$/, `${line}</div>`) : `<div class="spouse-box">${line}</div>`;
        };
    }
})(window.BG = window.BG || {});
