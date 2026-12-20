/* Royal life in depth (builds on BG.highlife): choice events from the nursery to the throne, dukedoms,
   marrying with (or without) the Crown's consent, losing your place in line, being stripped of your titles,
   jubilees, constitutional crises, republican movements, royal babies, and the crown passing down the
   generations. Every realm, house and person is made up. */
(function (BG) {
    const D = BG.data, U = BG.util, G = BG.game, R = BG.rules, V = BG.views;
    const HL = BG.highlife, KL = BG.kidlife, F = BG.family;
    const { card, esc } = V.helpers;
    const $ = U.money;
    const age = (s) => U.age(s.month, s);
    const kid = (s) => s.stage && s.stage !== 'adult' && !!s.kid;
    const sx = (s) => { const g = (s.identity || {}).gender; return ['Female', 'Trans MTF'].includes(g) ? 'f' : ['Male', 'Trans FTM'].includes(g) ? 'm' : 'n'; };
    const word = (s, f, m, n) => ({ f, m, n })[sx(s)];
    const ap = (s, n) => HL.approve(s, n);
    const hap = (s, n) => G.adjust(s, 'happiness', n);
    const ry = (s) => s.royalty;
    const realm = (s) => HL.realmShort(s);
    const pos = (s) => HL.position(s);
    const pick = U.pick;
    const DUCHIES = ['Ashmoor', 'Wrenfield', 'Calloway', 'Brightwater', 'Elderglen', 'Harrowgate', 'Marlowe Isles', 'Stonebridge', 'Larkhaven', 'Fennick'];
    const RIVALS = ['Kingdom of Vastria', 'Principality of Monterre', 'Kingdom of Sölvhavn', 'Grand Duchy of Belcastro', 'Kingdom of Tarvessa'];

    // ---- Titles: dukedoms, losing your place, being stripped of everything ----------------------------
    const line = HL.line;
    HL.line = (s) => line(s).filter(x => !(x.kind === 'me' && s.royalty && (s.royalty.forfeit || s.royalty.stripped)));
    const title = HL.title;
    HL.title = (s) => { const r = ry(s); if (r.stripped) return 'Former royal'; return title(s); };
    HL.dukeTitle = (s) => `${word(s, 'Duchess', 'Duke', 'Royal Duke')} of ${ry(s).dukedom}`;
    const style = HL.style;
    HL.style = (s) => { const r = ry(s); if (r.stripped || r.abolished) return `${s.player.first} ${s.player.last}`; const st = style(s); return r.dukedom && !r.monarch ? `${st.replace(/ of [^,]+$/, '')}, ${HL.dukeTitle(s)}` : st; };
    const grant = HL.grant;
    HL.grant = (s) => { const r = ry(s); if (!r || r.stripped || r.exiled) return 0; let g = grant(s) * (r.levy || 1); if (r.monarch && r.curbed) g *= 0.6; if (r.dukedom && !r.monarch) g *= 1.5; return Math.round(g / 100) * 100; };
    const style0 = HL.style;
    HL.style = (s) => s.royalty ? style0(s) : `${s.player.first} ${s.player.last}`;

    // ---- Taxes and decrees: the royal family lives on a levy the monarch can raise (and the public notices) ----
    HL.DECREES = {
        holiday: { icon: '🎆', name: 'Declare a new national holiday', desc: 'Everyone gets a day off in your name.' },
        levyUp: { icon: '📈', name: 'Raise the royal levy (+25% grant)', desc: 'More money for the Crown, from taxes. People notice every month.' },
        levyDown: { icon: '📉', name: 'Cut the royal levy (-25% grant)', desc: 'Less for you, more for them.' },
        hospitals: { icon: '🏥', name: 'Build hospitals with Crown money ($20M)', desc: 'Your money, their health.', cost: 20e6 },
        scholars: { icon: '🎓', name: 'Royal scholarships for poor students ($10M)', desc: 'A thousand kids go to university.', cost: 10e6 },
        festival: { icon: '🎪', name: 'Found a royal summer festival ($5M)', desc: 'Music, fireworks, your face on the posters.', cost: 5e6 },
        palaces: { icon: '🏰', name: 'Open the palaces to the public', desc: 'Tourists in the throne room; good for your image.' },
        amnesty: { icon: '🕊️', name: 'Grant amnesty to minor offenders', desc: 'Merciful, or soft on crime? The country will decide.' },
        avenue: { icon: '🪧', name: 'Rename the grand avenue after yourself', desc: 'Pure vanity. Feels amazing.' },
        hunt: { icon: '🦌', name: 'Ban trophy hunting on royal land', desc: 'Animal lovers cheer; old aristocrats sulk.' }
    };
    HL.decree = (s, id) => {
        const r = ry(s), x = HL.DECREES[id]; if (!x || !r.monarch || r.regent || kid(s)) return false;
        if (s.monthly.decree) { G.note('One decree a month', 'Even monarchs need to pace themselves.', 'bad'); return false; }
        const last = (r.decreed || {})[id]; if (last !== undefined && s.month - last < 12 && !['levyUp', 'levyDown'].includes(id)) { G.note('Too soon', 'You decreed that this year already.', 'bad'); return false; }
        if (x.cost && s.cash < x.cost) { G.note('Not enough cash', `That costs ${$(x.cost)}.`, 'bad'); return false; }
        s.monthly.decree = true; r.decreed = { ...(r.decreed || {}), [id]: s.month }; if (x.cost) s.cash -= x.cost;
        const before = r.approval; let text = '';
        if (id === 'holiday') { ap(s, 6); text = '"' + s.player.first + ' Day" is now a public holiday. Barbecues everywhere.'; }
        if (id === 'levyUp') { r.levy = Math.min(2, Math.round(((r.levy || 1) + 0.25) * 100) / 100); ap(s, -8); text = `The royal levy is now ${Math.round(r.levy * 100)}%. Your grant is ${$(HL.grant(s))}/mo. Newspapers printed what a nurse earns next to it.`; }
        if (id === 'levyDown') { r.levy = Math.max(0.5, Math.round(((r.levy || 1) - 0.25) * 100) / 100); ap(s, 6); text = `The royal levy is now ${Math.round(r.levy * 100)}%. Your grant is ${$(HL.grant(s))}/mo. "A monarch who tightens their own belt."`; }
        if (id === 'hospitals') { ap(s, 10); text = 'Three new hospitals, with your name over the doors.'; }
        if (id === 'scholars') { ap(s, 8); text = 'The first royal scholars wrote you a thousand thank-you letters.'; }
        if (id === 'festival') { ap(s, 5); hap(s, 4); text = 'A hundred thousand people came. You danced. Badly. They loved it.'; }
        if (id === 'palaces') { ap(s, 5); r.levy = Math.max(0.5, (r.levy || 1) - 0.1); text = 'Tours of the palace sell out for a year. Ticket money trims the levy.'; }
        if (id === 'amnesty') { const ok = U.chance(0.5); ap(s, ok ? 7 : -6); text = ok ? 'Thousands of fines and minor convictions wiped. Families reunited.' : 'Opposition leaders called it reckless. Talk radio was furious.'; }
        if (id === 'avenue') { ap(s, -5); hap(s, 6); text = `${s.player.first} Avenue. You drove down it three times.`; }
        if (id === 'hunt') { ap(s, U.chance(0.7) ? 4 : -2); text = 'The deer on royal land can relax.'; }
        const d = Math.round(r.approval - before);
        G.note(`${x.icon} Royal decree`, `${text} (Approval ${d >= 0 ? '+' : ''}${d})`, d < 0 ? 'bad' : 'good');
        return true;
    };

    // ---- The events --------------------------------------------------------------------------------------
    // when(s): can it happen now. once: only once per life. force: happens as soon as it's possible.
    // choices: [label, effect(s, p) -> result text, tone?]. The first choice is what happens if you ignore it.
    const E = HL.EVENTS = {
        school: { once: true, force: true, when: (s) => kid(s) && age(s) === 11, icon: '🏫', title: 'Where will the royal child go to school?',
            body: () => 'The palace, the government and the newspapers all have opinions. Your parents let you choose.',
            choices: [
                ['Palace tutors', (s) => { s.kid.schoolType = 'palace'; ry(s).training += 15; KL && s.kid && (s.kid.popularity -= 8); hap(s, -2); return 'Latin at 7am, fencing at noon, a history tutor who knew your great-grandmother. Lonely, but you\'ll be ready to reign. (+training)'; }],
                ['An elite boarding school abroad', (s) => { s.kid.schoolType = 'elite'; ap(s, 3); s.kid.skills.smarts = Math.min(100, s.kid.skills.smarts + 6); hap(s, -3); return 'Uniforms, cold dorms and kids from six royal families. You learned three languages and how to keep a secret. (+approval, +smarts)'; }],
                ['The local state school, like everyone else', (s) => { s.kid.schoolType = 'public'; ap(s, 9); s.kid.popularity = Math.min(100, s.kid.popularity + 6); hap(s, 4); return 'The first royal ever at an ordinary school. The country loved it; your classmates got used to the bodyguard. (+approval)'; }]
            ] },
        nanny: { once: true, when: (s) => kid(s) && age(s) >= 7, w: 1, icon: '📚', title: 'Your old nanny is writing a tell-all',
            body: () => 'A publisher paid your former nanny a fortune for a book about your childhood. Bath times, tantrums, family arguments.',
            choices: [
                ['Let it be published', (s) => { ap(s, U.chance(0.5) ? 3 : -5); hap(s, -4); return 'It came out. Half the country thought you were adorable; the other half thought your family was cold.'; }],
                ['The palace lawyers stop it', (s) => { ap(s, -3); BG.family.spend(s.family, 400000); return 'An injunction. The book is pulped. Headline: "WHAT ARE THEY HIDING?"'; }],
                ['Write her a letter yourself', (s) => { const ok = U.chance(0.55); if (ok) { hap(s, 4); ap(s, 2); } return ok ? 'She cried reading it and cancelled the book. She sends you birthday cards to this day.' : 'She wrote back kindly, and published anyway. At least the last chapter is about how much she loves you.'; }]
            ] },
        chase: { when: (s) => kid(s) && age(s) >= 12, w: 1.2, icon: '📸', title: 'Photographers are chasing your car',
            body: () => 'Motorbikes on both sides, cameras against the windows. Your driver looks at you in the mirror.',
            choices: [
                ['Stop and let them take the picture', (s) => { ap(s, 2); G.adjust(s, 'fame', 1); return 'You smiled, waved, and they left. The photo is on every front page: "Gracious."'; }],
                ['Tell the driver to lose them', (s) => { if (U.chance(0.08)) { KL.injure(s, 2, '🚗 The car spun out on a wet corner'); ap(s, 4); return 'The car crashed. The country was furious with the photographers. (+approval)'; } hap(s, 3); return 'Three red lights, a tunnel, gone. Your driver was grinning.'; }],
                ['Post about it: "Leave me alone"', (s) => { const good = U.chance(0.55); ap(s, good ? 5 : -4); return good ? 'People agreed: let the kid be a kid. Two newspapers apologized.' : '"Spoiled royal whines about the press" was the headline.'; }]
            ] },
        foreign: { once: true, when: (s) => kid(s) && age(s) >= 15, w: 0.8, icon: '💃', title: (s) => `A royal from the ${s._rival || 'abroad'} is clearly into you`,
            prep: (s) => { s._rival = pick(RIVALS); }, body: (s) => `At the state ball, the ${s._rival}'s heir asked you to dance twice. The press noticed.`,
            choices: [
                ['Politely say goodnight', () => 'Diplomatic and dull. The ambassador sighed with relief.'],
                ['Dance all night', (s) => { ap(s, 4); hap(s, 8); ry(s).suitor = s._rival; return 'A fairy tale on every front page. Your parents exchanged a look: an alliance marriage? (+approval)'; }],
                ['Sneak out to the garden together', (s) => { hap(s, 10); if (U.chance(0.45)) { ap(s, -7); ry(s).scandals++; return 'A long lens caught the kiss. "ROYAL ROMANCE SCANDAL." Two foreign ministries are not amused.'; } return 'Nobody saw. Best night of your life.'; }]
            ] },
        rivalry: { when: (s) => kid(s) && age(s) >= 10 && KL.bornSibs(s).length > 0, w: 0.8, icon: '⚔️', title: (s) => `Trouble with ${s._sib || 'your sibling'}`,
            prep: (s) => { const x = pick(KL.bornSibs(s)); s._sib = x.name; }, body: (s) => `${s._sib} said you only get attention because of where you are in the line of succession. Then accused you of being jealous. It's getting nasty.`,
            choices: [
                ['Let it blow over', () => 'You stopped talking for a month, then had to stand next to each other on the balcony.'],
                ['Talk it out properly', (s) => { const x = (s.siblings || []).find(y => y.name === s._sib); if (x) x.close = Math.min(100, x.close + 12); hap(s, 3); return 'A long walk on the palace grounds. You both admitted the crown makes everything weird. Closer now.'; }],
                ['Leak a story to the press', (s) => { const x = (s.siblings || []).find(y => y.name === s._sib); if (x) x.close = Math.max(0, x.close - 25); if (U.chance(0.4)) { ap(s, -8); return 'The press figured out who leaked it. Now YOU are the story.'; } ap(s, 2); return `It worked. ${s._sib} looks bad, you look good, and you feel terrible.`; }]
            ] },
        military: { once: true, force: true, when: (s) => !kid(s) && age(s) >= 18 && age(s) <= 20 && !ry(s).monarch, icon: '🎖️', title: 'Royals traditionally serve',
            body: () => 'For generations, every royal has done two years of military service. You can choose a branch, or break with tradition.',
            choices: [
                ['Break with tradition', (s) => { ap(s, -6); hap(s, 4); return 'You went to university instead. Old generals grumbled; young people cheered.'; }],
                ['Join the navy', (s) => { ap(s, 7); hap(s, -3); s.wisdom = (s.wisdom || 0) + 3; return 'Two years at sea. You came back browner, tougher and quieter. (+approval)'; }],
                ['Join the army', (s) => { ap(s, 8); hap(s, -4); s.wisdom = (s.wisdom || 0) + 3; return 'Mud, marches and a medal for something you\'ll never talk about. (+approval)'; }],
                ['Train as a rescue helicopter pilot', (s) => { ap(s, 10); hap(s, -2); s.wisdom = (s.wisdom || 0) + 4; return 'You flew mountain rescues. A hiker you saved named their baby after you. (+approval)'; }]
            ] },
        dukedom: { once: true, when: (s) => !kid(s) && age(s) >= 21 && !ry(s).monarch && !ry(s).dukedom && ry(s).approval >= 40 && pos(s) !== 1 && !ry(s).stripped, w: 2, icon: '🏰', title: 'The Crown offers you a dukedom',
            prep: (s) => { s._duchy = pick(DUCHIES); }, body: (s) => `The monarch wants to make you ${word(s, 'Duchess', 'Duke', 'Royal Duke')} of ${s._duchy}: a grand title, an estate, and a bigger royal grant.`,
            choices: [
                ['Accept with thanks', (s) => { ry(s).dukedom = s._duchy; ap(s, 2); s.prestige = Math.min(100, (s.prestige || 0) + 8); return `You are now ${HL.dukeTitle(s)}. (Royal grant ×1.5)`; }],
                ['Decline: you want to earn your own way', (s) => { ap(s, 4); hap(s, 2); return 'The papers called you "the humble royal." Your grandmother called you an idiot.'; }]
            ] },
        consent: { when: (s) => !kid(s) && s.partner && ['engaged'].includes(s.partner.status) && !ry(s).consent && !ry(s).monarch && !ry(s).forfeit, force: true, icon: '💍', title: (s) => `The Crown must approve your marriage to ${s.partner.name}`,
            body: (s) => `Under ${realm(s)}'s royal marriage law, anyone in the line of succession needs the monarch's consent to marry. ${esc(s.partner.name)} is a commoner.`,
            choices: [
                ['Ask the monarch formally', (s) => { const yes = U.chance(U.clamp(0.35 + ry(s).approval / 200 + (s.partner.score || 50) / 300, 0.2, 0.92)); if (yes) { ry(s).consent = 'yes'; hap(s, 8); return 'Consent granted, in writing, with a royal seal. The wedding will be a national event.'; } ry(s).consent = 'refused'; hap(s, -10); return 'Refused. "Not suitable." You can break it off, or marry anyway and lose your place in line (ask again from the Home tab).'; }],
                ['Marry without asking (give up your place in line)', (s) => { ry(s).consent = 'forfeit'; ry(s).forfeit = true; const pub = U.chance(0.5); ap(s, pub ? 6 : -8); hap(s, 6); return `You chose love over the crown. You keep your title as a courtesy, but you're out of the line of succession. ${pub ? 'The public adores the romance.' : 'The palace is furious and the press is brutal.'}`; }],
                ['Break off the engagement', (s) => { if (BG.life && BG.life.breakUp) { try { BG.life.breakUp(s); } catch { } } else s.partner = null; hap(s, -15); ap(s, 2); return 'Duty first. You gave the ring back. You didn\'t eat for a week.'; }]
            ] },
        tellall: { when: (s) => !kid(s) && ry(s).scandals >= 1, w: 0.7, icon: '📰', title: 'A former aide is selling your secrets',
            body: () => 'A tabloid has your old aide\'s diaries: your temper, your spending, a private comment about the prime minister.',
            choices: [
                ['Stay silent', (s) => { ap(s, -5); return '"Never complain, never explain." It blew over in a month, mostly.'; }],
                ['Sue the tabloid', (s) => { s.cash -= 300000; const win = U.chance(0.6); ap(s, win ? 3 : -6); return win ? `You won. ${$(300000)} in legal fees, a front-page apology, and the diaries are destroyed.` : 'You lost, and the trial printed even more of it. ($300,000 in fees.)'; }],
                ['Give a candid TV interview', (s) => { const good = U.chance(0.45 + ry(s).training / 300); ap(s, good ? 9 : -12); return good ? 'You owned it, with humor and tears. The clip went viral for the right reasons.' : 'You came across as bitter and entitled. Your family is livid.'; }]
            ] },
        charity: { when: (s) => !kid(s) && ry(s).duties >= 6, w: 0.6, icon: '🏥', title: 'Your charity\'s director stole donations',
            body: () => 'Auditors found $2 million missing from the children\'s hospital charity you\'re patron of. The press doesn\'t know yet.',
            choices: [
                ['Fire them and apologize publicly', (s) => { ap(s, -2); return 'Honest and painful. People respected it.'; }],
                ['Repay the donors from your own money', (s) => { s.cash -= 2000000; ap(s, 8); return 'You repaid every cent ($2 million). "A royal who does the right thing" ran for a week. (+approval)'; }],
                ['Keep it quiet', (s) => { if (U.chance(0.55)) { ap(s, -16); ry(s).scandals++; return 'A whistleblower talked. "ROYAL COVER-UP." The worst headlines of your life.'; } return 'It never came out. You check the books yourself now.'; }]
            ] },
        spare: { when: (s) => !kid(s) && age(s) >= 24 && pos(s) >= 2 && !ry(s).monarch && !ry(s).stepped, w: 0.6, icon: '🪞', title: 'Life as "the spare"',
            body: () => 'Everyone\'s focus is on the heir. You do the ribbon-cuttings nobody covers. A publisher offers millions for your memoir.',
            choices: [
                ['Support the heir loyally', (s) => { ap(s, 4); return 'You stood two steps behind and smiled. The family noticed. (+approval)'; }],
                ['Write the memoir ($4 million)', (s) => { s.cash += 4000000; ap(s, -14); hap(s, 6); F.adjustBond(s, -20); ry(s).scandals++; return 'The bestselling book of the year. Your family has stopped returning your calls. (+$4M)'; }],
                ['Build a life of your own (step back)', (s) => { if (!ry(s).stepped) HL.stepBack(s); return 'You moved abroad, started a foundation and got a dog. Lighter already.'; }]
            ] },
        heirpressure: { when: (s) => !kid(s) && age(s) >= 27 && pos(s) === 1 && !(s.children || []).length, w: 0.6, icon: '👶', title: 'The court wants an heir',
            body: () => 'Courtiers, ministers and the newspapers keep asking the same question: when will there be a baby?',
            choices: [
                ['"Soon." (smile)', (s) => { ap(s, 2); hap(s, -2); return 'The pressure stays. But the smile bought you a year.'; }],
                ['"It\'s my life."', (s) => { ap(s, -3); hap(s, 4); return 'Half the country cheered, half clutched their pearls.'; }]
            ] },
        bill: { when: (s) => ry(s).monarch && !ry(s).regent, w: 1.4, icon: '📜', title: (s) => `Parliament sends you a bill: ${s._bill ? s._bill.name : ''}`,
            prep: (s) => { s._bill = pick([{ name: 'a tax on the rich', pop: 0.65 }, { name: 'cutting the royal budget', pop: 0.75 }, { name: 'a ban on protests near parliament', pop: 0.3 }, { name: 'free school lunches', pop: 0.85 }, { name: 'selling a national forest', pop: 0.2 }, { name: 'lowering the voting age to 16', pop: 0.5 }]); },
            body: (s) => `Your royal assent is usually a formality. ${Math.round(s._bill.pop * 100)}% of the public supports it.`,
            choices: [
                ['Sign it', (s) => { ap(s, (s._bill.pop - 0.5) * 6); if (/royal budget/.test(s._bill.name)) ry(s).curbed = true; return `Signed. ${s._bill.pop >= 0.5 ? 'Most people were happy.' : 'Protesters booed outside the palace.'}${/royal budget/.test(s._bill.name) ? ' Your Sovereign grant shrinks.' : ''}`; }],
                ['Refuse royal assent', (s) => { const crisis = U.chance(0.4); ap(s, (0.5 - s._bill.pop) * 18 + (crisis ? -6 : 0)); if (crisis) { ry(s).curbed = true; return 'A constitutional crisis! Parliament passed a law limiting your powers and cutting your grant.'; } return s._bill.pop < 0.5 ? 'You blocked it, and the public loved you for it.' : 'You blocked a popular law. Editorials call you a relic.'; }],
                ['Quietly ask for changes first', (s) => { const ok = U.chance(0.4 + ry(s).training / 200); ap(s, ok ? 4 : -2); return ok ? 'The prime minister agreed to soften it. A masterclass in quiet influence.' : 'Word got out that you were "meddling." Awkward.'; }]
            ] },
        disaster: { when: (s) => !kid(s) && !ry(s).stepped, w: 1, icon: '🌊', title: (s) => `${s._dis || 'Disaster'} strikes ${realm(s)}`,
            prep: (s) => { s._dis = pick(['Floods', 'A wildfire', 'An earthquake', 'A hurricane']); }, body: () => 'Thousands have lost their homes. The country is watching to see what the royal family does.',
            choices: [
                ['Send a message of sympathy', (s) => { ap(s, -3); return 'A statement on palace letterhead. People wanted more.'; }],
                ['Go there in person', (s) => { ap(s, 9); hap(s, -3); return 'Rubber boots, rolled-up sleeves, sandbags. The photo of you hugging an old farmer became iconic. (+approval)'; }],
                ['Donate $5 million personally', (s) => { if (s.cash < 5000000) { ap(s, 1); return 'You couldn\'t spare $5 million, so you gave what you could.'; } s.cash -= 5000000; ap(s, 7); return 'The largest private donation. Rebuilding starts this week. (+approval)'; }]
            ] },
        republic: { when: (s) => ry(s).monarch && ry(s).approval < 30, w: 2, icon: '🗳️', title: 'A republican movement is growing',
            body: () => 'Rallies in the capital, a petition with a million signatures: "Abolish the monarchy." Your advisors are nervous.',
            choices: [
                ['Ignore it', (s) => { ap(s, -3); return 'The rallies got bigger.'; }],
                ['Offer reforms: open the palaces, cut your grant', (s) => { ry(s).curbed = true; ap(s, 12); return 'Palaces opened to the public, the grant cut by 40%. The movement lost steam. (+approval)'; }],
                ['Go on a charm offensive tour', (s) => { const ok = U.chance(0.45 + ry(s).training / 250); ap(s, ok ? 10 : -6); return ok ? 'Forty towns in forty days. People met you and liked you.' : 'Every stop drew bigger protests than crowds.'; }]
            ] },
        rival: { when: (s) => ry(s).monarch && !ry(s).regent, w: 0.7, icon: '🤝', title: (s) => `Tension with the ${s._rv || 'neighbors'}`,
            prep: (s) => { s._rv = pick(RIVALS); }, body: (s) => `The ${s._rv}'s monarch insulted ${realm(s)} in a speech. Your government asks how you want to respond.`,
            choices: [
                ['Stay above it', (s) => { ap(s, 1); return 'Dignified silence. It blew over.'; }],
                ['Make a state visit to mend ties', (s) => { ap(s, 5); s.prestige = Math.min(100, (s.prestige || 0) + 3); return 'Banquets, a horse gift and a joint statement. Friends again. (+approval, +prestige)'; }],
                ['Snub them at the summit', (s) => { const ok = U.chance(0.5); ap(s, ok ? 6 : -5); return ok ? 'The public loved the snub.' : 'Trade talks collapsed and people blamed you.'; }]
            ] }
    };
    HL.eventEligible = (s) => Object.entries(E).filter(([id, e]) => { try { const last = (ry(s).last || {})[id]; return (!e.once || !(ry(s).seen || []).includes(id)) && (e.force || last === undefined || s.month - last >= 60) && e.when(s); } catch { return false; } });
    HL.fireEvent = (s, id) => {
        const e = E[id]; if (!e) return;
        if (e.prep) e.prep(s);
        const r = ry(s); r.seen = [...new Set([...(r.seen || []), id])]; r.lastEvent = s.month; r.last = { ...(r.last || {}), [id]: s.month };
        G.prompt(s, 'royal-event', { ev: id, ctx: { rival: s._rival, sib: s._sib, duchy: s._duchy, bill: s._bill, dis: s._dis, rv: s._rv } }, 'royal-event');
    };
    HL.royalEvents = (s) => {
        if (!HL.isRoyal(s) || s.dead || s.prompts.some(p => p.type === 'royal-event')) return;
        const ok = HL.eventEligible(s), forced = ok.find(([, e]) => e.force);
        if (forced) return HL.fireEvent(s, forced[0]);
        if (s.month - (ry(s).lastEvent || -99) < 4 || !U.chance(0.15)) return;
        const pool = ok.filter(([, e]) => !e.force);
        if (pool.length) HL.fireEvent(s, U.weighted(Object.fromEntries(pool.map(([id, e]) => [id, e.w || 1]))));
    };
    const restore = (s, p) => Object.assign(s, { _rival: p.ctx.rival, _sib: p.ctx.sib, _duchy: p.ctx.duchy, _bill: p.ctx.bill, _dis: p.ctx.dis, _rv: p.ctx.rv });
    const clean = (s) => { for (const k of ['_rival', '_sib', '_duchy', '_bill', '_dis', '_rv']) delete s[k]; };
    if (BG.promptTypes) {
        BG.promptTypes['royal-event'] = {
            show: (s, p) => {
                const e = E[p.ev]; if (!e || !HL.isRoyal(s)) return null;
                restore(s, p);
                const t = typeof e.title === 'function' ? e.title(s) : e.title, body = e.body(s);
                clean(s);
                return { eyebrow: `👑 ${esc(HL.style(s))} · approval ${Math.round(ry(s).approval)}`, title: `${e.icon} ${esc(t)}`, body: `<p>${esc(body)}</p>`, buttons: e.choices.map(([label], i) => ({ label, value: String(i), kind: i === e.choices.length - 1 ? 'primary' : undefined })) };
            },
            resolve: (s, p, v) => {
                const e = E[p.ev]; if (!e || !HL.isRoyal(s)) return;
                const i = U.clamp(Number(v) || 0, 0, e.choices.length - 1);
                restore(s, p);
                const before = ry(s).approval, text = e.choices[i][1](s, p);
                clean(s);
                const d = Math.round(ry(s).approval - before);
                G.note(`${e.icon} ${e.choices[i][0]}`, `${text}${d ? ` (Approval ${d > 0 ? '+' : ''}${d})` : ''}`, d < 0 ? 'bad' : 'info');
            },
            expire: (s, p) => BG.promptTypes['royal-event'].resolve(s, p, '0')
        };
    }
    const label = BG.promptLabel;
    BG.promptLabel = (s, p) => p.type === 'royal-event' && E[p.ev] ? (() => { restore(s, p); const e = E[p.ev], t = typeof e.title === 'function' ? e.title(s) : e.title; clean(s); return `${e.icon} ${t}`; })() : label(s, p);

    // ---- Monthly: weddings, babies, jubilees, threats, disgrace, annual summary ------------------------
    HL.royalLife = (s) => {
        if (!s.royalty || !s.family || !s.family.royal || s.royalty.abolished || s._royalMonth === s.month) return;
        s._royalMonth = s.month;
        const r = ry(s), a = age(s);
        // A royal wedding when you marry (with consent, or as a reigning monarch).
        if (s.partner && s.partner.status === 'married' && !r.wedded) {
            r.wedded = s.partner.name;
            if (!r.forfeit) { ap(s, 12); hap(s, 8); G.note('💒 A royal wedding', `Two billion people watched you marry ${s.partner.name} in the cathedral. ${s.partner.name} is now ${r.monarch ? (sx(s) === 'f' ? 'royal consort' : 'Queen consort') : 'a royal highness'}. (+approval)`, 'good'); }
            else G.note('💒 A quiet wedding', `You married ${s.partner.name} in a small ceremony abroad. The palace sent flowers, and nothing else.`, 'info');
        }
        // Royal babies.
        const n = (s.children || []).length;
        if (n > (r.kids || 0)) { if (r.kids !== undefined && !r.forfeit) { ap(s, 5); G.note('👶 A royal baby!', `${s.children[n - 1].name} was born. Church bells rang across ${realm(s)}, and the baby is ${pos(s) === 0 ? 'first in line to the throne' : 'in the line of succession'}. (+approval)`, 'good'); } r.kids = n; }
        // Jubilees for long reigns.
        if (r.monarch && r.since !== undefined && !kid(s)) {
            const yrs = Math.floor((s.month - r.since) / 12);
            if ([10, 25, 40, 50, 60].includes(yrs) && !(r.jubilees || []).includes(yrs)) { r.jubilees = [...(r.jubilees || []), yrs]; ap(s, 10); hap(s, 8); s.prestige = Math.min(100, (s.prestige || 0) + 4); G.note(`🎉 ${{ 10: 'Tin', 25: 'Silver', 40: 'Ruby', 50: 'Golden', 60: 'Diamond' }[yrs]} Jubilee`, `${yrs} years on the throne. Street parties in every town, a flypast, a new coin with your face. (+approval)`, 'good'); }
            // Rare: an attempt on the monarch's life.
            if (U.chance(0.0015)) { if (U.chance(0.06)) { s.dead = true; s.deathMonth = s.month; s.deathCause = 'assassinated'; G.note('🕯️ The monarch is dead', `${HL.style(s)} was assassinated during a public parade. The nation is in shock.`, 'bad'); return; } ap(s, 10); hap(s, -12); G.note('🛡️ An attempt on your life', 'A man broke through the crowd with a weapon. Your protection officers stopped him two steps away. The nation rallied around you. (+approval)', 'bad'); }
        }
        // Disgrace: a non-reigning royal the public turns on is stripped of titles.
        if (!r.monarch && !kid(s)) { r.lowMonths = r.approval < 10 ? (r.lowMonths || 0) + 1 : 0; if (r.lowMonths >= 6 && !r.stripped && U.chance(0.15)) { r.stripped = true; r.dukedom = null; hap(s, -15); G.note('🚫 Stripped of your titles', `The monarch has removed your royal titles, patronages and grant. Officially, you're just ${s.player.first} ${s.player.last} now. You keep your private money.`, 'bad'); } }
        // A high levy keeps costing goodwill; a low one slowly earns it.
        if (r.levy && r.levy !== 1) ap(s, -(r.levy - 1) * 0.8);
        // A New Year summary.
        if (s.month % 12 === 0 && !kid(s) && !r.stripped) G.note('📋 The court circular', `This year: ${r.duties - (r.lastDuties || 0)} royal duties. Approval ${Math.round(r.approval)} (${HL.approvalLabel(r.approval)}). ${r.monarch ? `Year ${Math.floor((s.month - (r.since || s.month)) / 12) + 1} of your reign.` : pos(s) ? `#${pos(s)} in line.` : 'Not in the line of succession.'}`, 'info');
        r.lastDuties = s.month % 12 === 0 ? r.duties : (r.lastDuties || 0);
        HL.royalEvents(s);
    };
    const ftick = F.tick;
    F.tick = (s, ...rest) => { const out = ftick(s, ...rest); try { HL.royalLife(s); } catch (e) { console.warn('royal life', e); } return out; };
    // Adults without parents still get royal life each month.
    const pt = BG.persona.tick;
    BG.persona.tick = (s, ...rest) => { const out = pt(s, ...rest); try { if (!s.family || !s.family.parents.some(p => p.alive)) HL.royalLife(s); } catch (e) { console.warn('royal life', e); } return out; };

    // ---- The crown passes down the generations -----------------------------------------------------------
    if (BG.dynasty && BG.dynasty.continueAs) {
        const cont = BG.dynasty.continueAs;
        BG.dynasty.continueAs = (kidId, died) => {
            const s = BG.state.current, wasRoyal = HL.isRoyal(s) && !ry(s).stripped, r0 = wasRoyal ? { ...s.family.royal } : null, reigned = wasRoyal && ry(s).monarch;
            const kids = (s.children || []).slice().sort((a, b) => (a.born || 0) - (b.born || 0)), eldest = kids[0], me = kids.find(c => c.id === kidId), approval = wasRoyal ? ry(s).approval : 60;
            const ok = cont(kidId, died);
            if (!ok || !wasRoyal || ry(s).forfeit) return ok;
            const n = BG.state.current;
            if (!n.family) { n.family = F.make(n, { bracket: 'dynasty', last: n.player.last }); n.family.parents.forEach(p => { p.alive = false; }); n.family.together = false; }
            n.family.royal = { realm: r0.realm, kind: r0.kind, house: r0.house, blood: null, monarch: null };
            n.royalty = { approval: Math.round((approval + 60) / 2), training: 0, scandals: 0, duties: 0, monarch: false, regent: false, stepped: false, abolished: false, abdicated: false, lastTour: -99, low: 0 };
            n.siblings = kids.filter(c => c.id !== kidId).map(c => ({ id: c.id, name: c.name, sex: U.proKey(c) === 'she' ? 'girl' : U.proKey(c) === 'he' ? 'boy' : 'nb', gap: Math.round(((me.born || 0) - (c.born || 0)) / 12) || 1, job: 'Royal', close: 60, last: n.player.last }));
            if (reigned && died) {
                if (eldest && eldest.id === kidId) HL.crown(n, `${s.player.first} ${s.player.last} has died.`);
                else if (eldest) { n.family.royal.monarch = { name: eldest.name, role: 'sibling', sex: (n.siblings.find(x => x.id === eldest.id) || {}).sex === 'girl' ? 'f' : 'm', born: eldest.born || n.month - 30 * 12, alive: true }; G.note('👑 Your sibling takes the throne', `${eldest.name} is the new monarch of ${HL.realmShort(n)}. You're #${HL.position(n) || '?'} in line.`, 'info'); }
            } else if (r0.monarch && !r0.monarch.self) {
                n.family.royal.monarch = { name: 'Your royal relative', role: 'relative', sex: 'f', born: n.month - 70 * 12, alive: true };
            }
            BG.state.save();
            return ok;
        };
    }

    // ---- Screens ---------------------------------------------------------------------------------------------
    const crown = HL.crownCard;
    HL.crownCard = (s) => {
        let h = crown(s); if (!h || !s.royalty) return h;
        const r = ry(s);
        if (r.stripped) return card('🚫 Stripped of your titles', `<p>The palace removed your titles, patronages and grant. You're ${esc(s.player.first)} ${esc(s.player.last)} now, with a very interesting past.</p>`);
        const decrees = r.monarch && !r.regent ? `<h4 class="sub">📜 Royal decrees <small>(one a month · royal levy ${Math.round((r.levy || 1) * 100)}%: the family's money comes from taxes)</small></h4><div class="shop">${Object.entries(HL.DECREES).map(([id, x]) => { const last = (r.decreed || {})[id], wait = last !== undefined && s.month - last < 12 && !['levyUp', 'levyDown'].includes(id); return `<div class="shop-item"><div class="shop-icon">${x.icon}</div><div class="shop-info"><strong>${esc(x.name)}</strong><small>${esc(x.desc)}${wait ? ' · done this year' : ''}</small></div><div class="col"><button type="button" class="btn sm" data-action="hl-decree" data-arg="${id}" ${s.monthly.decree || wait || (x.cost && s.cash < x.cost) || (id === 'levyUp' && (r.levy || 1) >= 2) || (id === 'levyDown' && (r.levy || 1) <= 0.5) ? 'disabled' : ''}>Decree</button></div></div>`; }).join('')}</div>` : '';
        h = decrees ? h.replace(/<\/div><\/section>\s*$/, decrees + '</div></section>') : h;
        const extra = [r.dukedom ? `🏰 ${esc(HL.dukeTitle(s))}` : '', r.forfeit ? '💔 Out of the line of succession (married without consent)' : '', r.consent === 'refused' ? `💍 The Crown refused your marriage${s.partner && s.partner.status === 'engaged' ? '. <button type="button" class="btn sm" data-action="hl-reask">Ask again</button>' : ''}` : '', r.curbed ? '⚖️ Parliament has limited the Crown\'s powers (smaller grant)' : '', r.wedded ? `💒 Married to ${esc(r.wedded)}` : '', (r.jubilees || []).length ? `🎉 Jubilees: ${r.jubilees.join(', ')} years` : '', r.scandals ? `📰 Scandals: ${r.scandals}` : ''].filter(Boolean);
        return extra.length ? h.replace('<label>Public approval', `<p class="small">${extra.join(' · ')}</p><label>Public approval`) : h;
    };
    if (BG.actions && BG.actions.add) BG.actions.add('hl-decree', (id) => HL.decree(BG.state.current, id));
    if (BG.actions && BG.actions.add) BG.actions.add('hl-reask', () => { const s = BG.state.current; if (s.royalty) { s.royalty.consent = null; s.royalty.seen = (s.royalty.seen || []).filter(x => x !== 'consent'); HL.fireEvent(s, 'consent'); } });
})(window.BG = window.BG || {});
(function (BG) {
    // A former royal (the monarchy was abolished, or the line passed you by) has no monarch to name.
    const HL = BG.highlife, mn = HL.monarchName, pos = HL.position;
    HL.monarchName = (s) => s.family && s.family.royal ? mn(s) : '';
    HL.position = (s) => s.family && s.family.royal && s.royalty ? pos(s) : 0;
})(window.BG = window.BG || {});
(function (BG) {
    /* The royal castle: crown property. It belongs to the throne, not to anyone in the family, so it can't be
       sold, mortgaged, split in an estate or left in a will. Royals live there rent-free; the crown pays the upkeep.
       Lose your titles and you move out; abolish the monarchy and the state takes it (it becomes a museum). */
    const U = BG.util, G = BG.game, R = BG.rules, V = BG.views, HL = BG.highlife, F = BG.family;
    const { card, esc } = V.helpers;
    const NAMES = ['Castle Ardmoor', 'Ravenhold Castle', 'Castle Lindqvar', 'Highcrest Castle', 'Castle Vellmont', 'Stormere Castle', 'Castle Aldenbrook', 'Greywater Castle'];
    const FEATURES = ['a throne room with a painted ceiling', 'a chapel where every royal wedding has been held for 400 years', 'a long gallery of glaring ancestors', 'a moat (decorative now, mostly)', 'a ballroom that seats 600', 'a library with a secret door everyone knows about', 'a rose garden older than the realm', 'stables for 40 horses', 'a crypt you were told never to go into', 'a tower with the best view in the country'];
    const royalFam = (s) => !!(s.family && s.family.royal);
    HL.castle = (s) => {
        if (!royalFam(s) || (s.royalty && s.royalty.abolished)) return null;
        const f = s.family;
        f.properties = f.properties || [];
        let c = f.properties.find(p => p.crown);
        if (!c) {
            c = { name: U.pick(NAMES), value: Math.round(U.rand(400e6, 1.5e9) / 1e7) * 1e7, crown: true, rooms: U.randInt(180, 760), acres: U.randInt(300, 4000), features: [...FEATURES].sort(() => Math.random() - 0.5).slice(0, 3) };
            f.properties.unshift(c);
        }
        return c;
    };
    // You live there while you're a royal in good standing.
    HL.livesInCastle = (s) => !!HL.castle(s) && !(s.royalty && (s.royalty.stripped || s.royalty.exiled)) && (!s.housing || !s.housing.cur || s.housing.cur.kind === 'castle');
    const make = HL.makeRoyal;
    HL.makeRoyal = (s, ...rest) => { const r = make(s, ...rest); HL.castle(s); return r; };
    // The state takes it if the monarchy ends.
    const tick = F.tick;
    if (tick) F.tick = (s, ...rest) => {
        const r = tick(s, ...rest);
        if (royalFam(s) && s.royalty && s.royalty.abolished && s.family.properties && s.family.properties.some(p => p.crown)) {
            const c = s.family.properties.find(p => p.crown);
            s.family.properties = s.family.properties.filter(p => !p.crown);
            G.note('🏛️ The castle goes to the nation', `With the monarchy gone, ${c.name} now belongs to the state. It opens as a museum next spring. You get a free pass.`, 'info');
        } else if (royalFam(s)) HL.castle(s);
        return r;
    };
    // Rent-free: the crown pays the upkeep.
    const budget = R.budget;
    R.budget = (s) => {
        const b = budget(s);
        if ((s.stage && s.stage !== 'adult') || !HL.livesInCastle(s)) return b;
        const rent = b.lines.find(l => l.key === 'rent');
        if (rent) { b.toCash -= rent.amount; b.net -= rent.amount; b.lines = b.lines.filter(l => l !== rent); }
        return b;
    };
    HL.castleCard = (s) => {
        const c = HL.castle(s); if (!c) return '';
        const home = HL.livesInCastle(s);
        return card(`🏰 ${esc(c.name)}`, `<p>${c.rooms} rooms on ${c.acres.toLocaleString()} acres, with ${c.features.map(esc).join(', ')}.</p>
            <p class="small">${home ? (s.stage && s.stage !== 'adult' ? 'You grew up here.' : 'You live here rent-free (no rent line in your budget); the crown pays the upkeep and the staff.') : s.royalty && (s.royalty.stripped || s.royalty.exiled) ? 'You lost your titles, so you moved out. The castle stays with the crown.' : 'You live somewhere else right now. Your rooms here are kept ready: move back any time from the Home tab.'}</p>
            <small class="muted">👑 Crown property: it belongs to the throne, not to you or your family. It can't be sold, mortgaged, split in an estate or left in a will. It isn't counted in anyone's net worth.</small>`);
    };
    const crown = HL.crownCard;
    HL.crownCard = (s) => { const h = crown(s); return h ? h + HL.castleCard(s) : h; };
})(window.BG = window.BG || {});
