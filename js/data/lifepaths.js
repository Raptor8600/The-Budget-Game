/* Data for: where your story starts, upbringing traits, wisdom, aptitudes (experience that
   carries into careers), professions, aging & health, security, and politics. */
(function (BG) {
    const D = BG.data;

    // ---- Where your story starts --------------------------------------------------------------
    D.START_STAGES = {
        baby: { icon: '👶', name: 'Newborn', age: 0, range: [0, 1], kid: true, desc: 'Live it all: every milestone, club, lesson and award.' },
        toddler: { icon: '🧸', name: 'Toddler', age: 2, range: [2, 5], kid: true },
        kid: { icon: '🎒', name: 'Kid', age: 6, range: [6, 9], kid: true },
        preteen: { icon: '🛹', name: 'Preteen', age: 10, range: [10, 13], kid: true },
        teen: { icon: '🎧', name: 'Teen', age: 14, range: [14, 16], kid: true },
        senior: { icon: '📝', name: 'High school senior', age: 17, range: [17, 17], kid: true },
        college: { icon: '🎓', name: 'College freshman', age: 18, college: true, desc: 'A state school, a major you pick later, and some loans.' },
        young: { icon: '💼', name: 'Young adult', age: 22, desc: 'The classic start: a job, rent, and no backstory.' },
        adult: { icon: '🏠', name: 'Adult', age: 30, desc: 'Better pay and savings, no history.' },
        midlife: { icon: '🧭', name: 'Midlife', age: 45, desc: 'Established, well paid, and closer to the end.' }
    };
    // Life stages (used for endless mode's slower aging and for labels).
    D.LIFE_STAGES = [
        { id: 'baby', name: 'Baby', from: 0, rate: 0.5 }, { id: 'toddler', name: 'Toddler', from: 2, rate: 0.5 },
        { id: 'kid', name: 'Kid', from: 5, rate: 0.5 }, { id: 'preteen', name: 'Preteen', from: 9, rate: 0.6 },
        { id: 'teen', name: 'Teen', from: 13, rate: 0.6 }, { id: 'young', name: 'Young adult', from: 18, rate: 0.75 },
        { id: 'adult', name: 'Adult', from: 26, rate: 1 }, { id: 'midlife', name: 'Midlife', from: 45, rate: 1 },
        { id: 'elder', name: 'Elder', from: 65, rate: 1 }
    ];

    // ---- Upbringing traits: earned in childhood, kept for life ------------------------------------
    D.TRAITS = {
        scrappy: { icon: '🪙', name: 'Scrappy', desc: 'Grew up with little. You know every coupon and every trick: bills cost 4% less.' },
        silver: { icon: '🥄', name: 'Silver spoon', desc: 'Grew up wealthy. Connections everywhere: better job offers and earlier club invitations.' },
        resilient: { icon: '🌱', name: 'Resilient', desc: 'Foster care, adoption or getting kicked out taught you to bounce back: +1 happiness a month, more wisdom.' },
        loved: { icon: '💗', name: 'Deeply loved', desc: 'A warm home. Relationships come easier: +1 social a month, partners warm to you faster.' },
        athlete: { icon: '🏅', name: 'Lifelong athlete', desc: 'Strong body: better health and fewer sick months, now and in old age.' },
        bookworm: { icon: '📚', name: 'Bookworm', desc: 'Sharp mind: better odds at raises and promotions.' },
        charmer: { icon: '🗣️', name: 'People person', desc: 'Reads a room instantly: bonus in politics, sales and dating.' },
        hustler: { icon: '💸', name: 'Hustler', desc: 'Worked young and never stopped: your businesses earn 8% more.' },
        artist: { icon: '🎨', name: 'Born artist', desc: 'Creative careers start with a big skill head start.' },
        champion: { icon: '🏆', name: 'Champion', desc: 'Won at the national level. Prestige and confidence that lasts: +3 status.' },
        leader: { icon: '🧭', name: 'Natural leader', desc: 'Led clubs and councils: bonus in politics and promotions to management.' },
        streetwise: { icon: '🧢', name: 'Street smart', desc: 'Survived a rough patch. Scams and robberies rarely work on you.' },
        disciplined: { icon: '📏', name: 'Disciplined', desc: 'Strict, steady upbringing: 5 less stress, always.' }
    };

    // ---- Aptitudes: experience in niche areas (0-100), built by clubs, extracurriculars, jobs, majors ----
    D.APTITUDES = {
        design: { icon: '🖍️', name: 'Graphic design' }, accounting: { icon: '🧮', name: 'Accounting' }, writing: { icon: '✍️', name: 'Writing' },
        art: { icon: '🎨', name: 'Fine art' }, music: { icon: '🎵', name: 'Music' }, acting: { icon: '🎭', name: 'Performing' },
        streaming: { icon: '🎮', name: 'Streaming & gaming' }, shortvid: { icon: '📲', name: 'Short videos' }, tech: { icon: '💻', name: 'Tech' },
        medicine: { icon: '🩺', name: 'Medicine' }, law: { icon: '⚖️', name: 'Law' }, service: { icon: '🚒', name: 'Public safety' },
        politics: { icon: '🏛️', name: 'Politics' }, business: { icon: '📊', name: 'Business' }, care: { icon: '🤲', name: 'Caregiving' }
    };
    // New kid clubs and campus clubs for niche skills.
    Object.assign(D.CLUBS, {
        design: { icon: '🖍️', name: 'Graphic design club', fee: 40, minAge: 10, kind: 'arts' },
        esports: { icon: '🎮', name: 'Esports & streaming club', fee: 30, minAge: 10, kind: 'stem' },
        video: { icon: '📲', name: 'Video creators club', fee: 25, minAge: 11, kind: 'arts' },
        writing: { icon: '📓', name: 'Creative writing club', fee: 20, minAge: 8, kind: 'arts' },
        mocktrial: { icon: '⚖️', name: 'Mock trial', fee: 35, minAge: 12, kind: 'academic' },
        health: { icon: '🩺', name: 'Future health pros', fee: 25, minAge: 12, kind: 'academic' },
        cadets: { icon: '🚓', name: 'Police & fire cadets', fee: 20, minAge: 12, kind: 'service' }
    });
    D.NEW_CLUB_SKILLS = { // merged into D.CLUB_SKILLS once kids-future.js defines it
        design: { creative: 1, business: 0.2 }, esports: { smarts: 0.5, social: 0.5 }, video: { creative: 0.8, social: 0.5 },
        writing: { creative: 1, smarts: 0.4 }, mocktrial: { social: 0.8, smarts: 0.8 }, health: { smarts: 1, drive: 0.4 }, cadets: { athletic: 0.8, drive: 0.8 }
    };
    Object.assign(D.CAMPUS_CLUBS, {
        design: { icon: '🖍️', name: 'Design collective', skill: 'creative', social: 4, jobs: 0.05 },
        esports: { icon: '🎮', name: 'Esports team', skill: 'smarts', social: 5 },
        premed: { icon: '🩺', name: 'Pre-med society', skill: 'smarts', social: 3, jobs: 0.06 },
        prelaw: { icon: '⚖️', name: 'Pre-law & mock trial', skill: 'social', social: 4, jobs: 0.06 },
        accounting: { icon: '🧮', name: 'Accounting society', skill: 'business', social: 3, jobs: 0.08 }
    });
    Object.assign(D.MAJORS, {
        accounting: { icon: '🧮', name: 'Accounting', salary: 5800, skill: 'business', hard: 0.25 },
        design: { icon: '🖍️', name: 'Graphic design', salary: 4300, skill: 'creative', hard: 0.1 },
        writing: { icon: '📓', name: 'English & creative writing', salary: 3600, skill: 'creative', hard: 0.1 },
        criminal: { icon: '🚓', name: 'Criminal justice', salary: 4200, skill: 'drive', hard: 0.1 },
        music: { icon: '🎵', name: 'Music', salary: 3200, skill: 'creative', hard: 0.15 }
    });
    // Where aptitude comes from: [weight per year of experience].
    D.APT_SOURCES = {
        club: { design: { design: 14 }, esports: { streaming: 14, tech: 4 }, video: { shortvid: 14, acting: 3 }, writing: { writing: 14 }, mocktrial: { law: 12, politics: 4 },
            health: { medicine: 12, care: 4 }, cadets: { service: 14 }, art: { art: 12, design: 4 }, piano: { music: 12 }, band: { music: 12 }, theater: { acting: 12, shortvid: 3 },
            dance: { acting: 6 }, coding: { tech: 12, streaming: 3 }, robotics: { tech: 10 }, debate: { politics: 8, law: 6 }, scouts: { service: 6, care: 3 },
            entrepreneurs: { business: 12, accounting: 3 }, mathletes: { accounting: 6, tech: 4 }, volunteer: { care: 8, politics: 3 }, gsa: { politics: 4 } },
        extra: { sciencefair: { medicine: 4, tech: 4 }, spelling: { writing: 5 }, mathcomp: { accounting: 6 }, debate: { politics: 8, law: 6 }, modelun: { politics: 10, law: 3 },
            hackathon: { tech: 10 }, artshow: { art: 8, design: 4 }, music: { music: 8 }, sports: { service: 3 }, student: { politics: 10 }, service: { care: 6, politics: 3 }, bizcomp: { business: 8 } },
        teenjob: { carwash: { business: 3 }, lawns: { business: 3 }, babysit: { care: 8 }, retail: { business: 4 }, fastfood: { business: 2 }, reception: { accounting: 3, business: 3 },
            towel: { care: 2 }, tutor: { writing: 3 }, intern: { business: 8, law: 3 } },
        campus: { design: { design: 12 }, esports: { streaming: 12 }, premed: { medicine: 10 }, prelaw: { law: 10 }, accounting: { accounting: 12 }, investing: { business: 8, accounting: 4 },
            robotics: { tech: 8 }, newspaper: { writing: 10 }, govt: { politics: 12 }, theater: { acting: 10 }, acappella: { music: 8 }, startup: { business: 10 }, pride: { politics: 3 }, culture: { politics: 3 } },
        major: { accounting: { accounting: 50 }, design: { design: 50 }, writing: { writing: 45 }, criminal: { service: 35, law: 15 }, music: { music: 45 }, cs: { tech: 50, streaming: 5 },
            business: { business: 40, accounting: 15 }, nursing: { medicine: 30, care: 35 }, engineering: { tech: 35 }, bio: { medicine: 40 }, econ: { business: 25, accounting: 15 },
            art: { art: 45, design: 15 }, film: { acting: 20, shortvid: 25, streaming: 10 }, psych: { care: 20, medicine: 10 }, education: { care: 20, writing: 10 }, kinesiology: { service: 15, care: 10 }, polisci: { politics: 45, law: 20 } }
    };

    // ---- Professions: ladders with branches ---------------------------------------------------------
    // need: major ids (any), or a training program you can do as an adult. ladder: [title, salary/mo, months to promote].
    D.PROGRAMS = {
        academy: { icon: '🚓', name: 'Police academy', months: 6, cost: 0, pay: 2800, desc: 'Paid training. Fitness and drive matter.' },
        fireacademy: { icon: '🚒', name: 'Fire academy', months: 6, cost: 1500, pay: 0, desc: 'Brutal, physical, and you come out a firefighter.' },
        nursing: { icon: '🩺', name: 'Accelerated nursing program', months: 18, cost: 30000, pay: 0, desc: 'Become an RN without a nursing degree.' },
        medschool: { icon: '🧬', name: 'Medical school', months: 48, cost: 240000, pay: 0, needs: 'bachelor', desc: 'Four years, a mountain of loans, then residency.' },
        lawschool: { icon: '⚖️', name: 'Law school', months: 36, cost: 180000, pay: 0, needs: 'bachelor', desc: 'Three years, then the bar exam.' },
        cpa: { icon: '🧮', name: 'Accounting certificate + CPA exam', months: 12, cost: 8000, pay: 0, desc: 'Study nights. Pass the CPA and the doors open.' },
        designcert: { icon: '🖍️', name: 'Design bootcamp', months: 6, cost: 9000, pay: 0, desc: 'A portfolio in six months.' },
        bootcamp: { icon: '💻', name: 'Coding bootcamp', months: 6, cost: 14000, pay: 0, desc: 'Learn to code fast. Hard, but it works.' },
        online: { icon: '🎓', name: 'Online bachelor\'s degree', months: 48, cost: 40000, pay: 0, part: true, desc: 'Part-time while you keep your job. Unlocks grad school.' }
    };
    D.PROFESSIONS = {
        police: { icon: '🚓', name: 'Police', apt: 'service', need: { majors: ['criminal', 'polisci', 'psych', 'kinesiology'], program: 'academy' }, threat: 1,
            ladder: [['Patrol officer', 5200, 30], ['Detective', 7000, 40], ['Sergeant', 8200, 48], ['Captain', 10500, 60], ['Chief of police', 14500, 0]],
            freelance: { title: 'Private investigator', pay: [1500, 9000] }, own: { title: 'Security firm owner', cost: 60000, pay: [3000, 30000] }, consult: { title: 'Security consultant', pay: [6000, 18000], level: 2 } },
        fire: { icon: '🚒', name: 'Firefighter', apt: 'service', need: { majors: ['kinesiology', 'criminal'], program: 'fireacademy' },
            ladder: [['Firefighter', 4800, 36], ['Engineer', 6000, 40], ['Lieutenant', 7300, 48], ['Captain', 8800, 60], ['Fire chief', 12500, 0]],
            freelance: { title: 'Fire safety inspector (contract)', pay: [2000, 7000] }, own: { title: 'Fire protection company owner', cost: 80000, pay: [3000, 25000] }, consult: { title: 'Fire safety consultant', pay: [5000, 14000], level: 2 } },
        nurse: { icon: '🩺', name: 'Nursing', apt: 'care', need: { majors: ['nursing'], program: 'nursing' },
            ladder: [['Registered nurse', 6400, 24], ['Charge nurse', 7600, 36], ['Nurse practitioner', 10000, 48], ['Director of nursing', 13500, 0]],
            freelance: { title: 'Travel nurse', pay: [7000, 14000] }, own: { title: 'Home-health agency owner', cost: 120000, pay: [4000, 45000] }, consult: { title: 'Healthcare consultant', pay: [8000, 16000], level: 2 } },
        doctor: { icon: '🧑‍⚕️', name: 'Medicine', apt: 'medicine', need: { program: 'medschool' },
            ladder: [['Resident physician', 5300, 36], ['Attending physician', 21000, 60], ['Senior attending', 27000, 72], ['Chief of medicine', 38000, 0]],
            freelance: { title: 'Locum doctor', pay: [15000, 30000], level: 1 }, own: { title: 'Private practice owner', cost: 450000, pay: [10000, 90000], level: 1 }, consult: { title: 'Medical consultant', pay: [18000, 40000], level: 1 } },
        lawyer: { icon: '⚖️', name: 'Law', apt: 'law', need: { program: 'lawschool' },
            ladder: [['Associate attorney', 11000, 36], ['Senior associate', 15500, 48], ['Partner', 33000, 72], ['Managing partner', 55000, 0]],
            freelance: { title: 'Contract attorney', pay: [5000, 15000] }, own: { title: 'Solo practice', cost: 40000, pay: [3000, 60000] }, consult: { title: 'Legal consultant', pay: [12000, 30000], level: 1 } },
        accountant: { icon: '🧮', name: 'Accounting', apt: 'accounting', need: { majors: ['accounting', 'business', 'econ'], program: 'cpa' },
            ladder: [['Staff accountant', 5300, 24], ['Senior accountant (CPA)', 7300, 36], ['Accounting manager', 9800, 48], ['Controller', 13500, 60], ['CFO', 24000, 0]],
            freelance: { title: 'Freelance bookkeeper', pay: [1500, 8000] }, own: { title: 'CPA firm owner', cost: 30000, pay: [3000, 40000] }, consult: { title: 'Tax consultant', pay: [6000, 20000], level: 1 } },
        designer: { icon: '🖍️', name: 'Graphic design', apt: 'design', need: { majors: ['design', 'art', 'film'], program: 'designcert' },
            ladder: [['Junior designer', 4200, 24], ['Graphic designer', 5600, 36], ['Senior designer', 7400, 48], ['Art director', 10500, 60], ['Creative director', 15000, 0]],
            freelance: { title: 'Freelance designer', pay: [800, 11000] }, own: { title: 'Design studio owner', cost: 20000, pay: [2000, 35000] }, consult: { title: 'Brand consultant', pay: [5000, 16000], level: 2 } },
        engineer: { icon: '💻', name: 'Software', apt: 'tech', need: { majors: ['cs', 'engineering'], program: 'bootcamp' },
            ladder: [['Junior developer', 7000, 24], ['Software engineer', 10000, 36], ['Senior engineer', 14500, 48], ['Staff engineer', 19500, 60], ['CTO', 30000, 0]],
            freelance: { title: 'Freelance developer', pay: [2000, 18000] }, own: { title: 'Dev agency owner', cost: 25000, pay: [3000, 50000] }, consult: { title: 'Tech consultant', pay: [10000, 25000], level: 2 } }
    };
    D.BRANCHES = {
        job: { icon: '🏢', name: 'Employed', desc: 'A steady salary and a ladder to climb.' },
        freelance: { icon: '🧑‍💻', name: 'Freelance', desc: 'Pick your own clients. Income swings month to month. Can be a side gig next to another job.' },
        own: { icon: '🏪', name: 'Own a practice / firm', desc: 'Pay to set up. Bigger upside, more stress, and it can flop.' },
        consult: { icon: '🧠', name: 'Consultant', desc: 'Sell your experience. High pay, but you need seniority first.' }
    };

    // ---- Aging & health -------------------------------------------------------------------------------
    D.SYMPTOMS = {
        arthritis: { icon: '🦴', name: 'Arthritis', happy: -2, stress: 3, onset: 55, base: 0.006, desc: 'Stiff, aching joints.' },
        hearing: { icon: '🦻', name: 'Hearing loss', social: -2, onset: 60, base: 0.005, desc: '"What?" (Everyone is mumbling.)' },
        memory: { icon: '🌫️', name: 'Memory fog', work: 0.06, onset: 65, base: 0.004, desc: 'Names, keys, why you walked into this room.' },
        heart: { icon: '❤️‍🩹', name: 'Heart condition', death: 2, cost: 400, onset: 50, base: 0.004, desc: 'Your heart needs looking after.' },
        back: { icon: '🪑', name: 'Chronic back pain', happy: -2, stress: 4, onset: 40, base: 0.004, desc: 'Every chair is the wrong chair.' },
        diabetes: { icon: '🩸', name: 'Type 2 diabetes', cost: 350, happy: -1, onset: 45, base: 0.004, desc: 'Daily management, regular costs.' },
        insomnia: { icon: '🌙', name: 'Insomnia', stress: 5, happy: -1, onset: 40, base: 0.004, desc: 'Awake at 3 a.m., thinking about 2007.' },
        frailty: { icon: '🦯', name: 'Frailty', happy: -3, work: 0.05, death: 1.5, onset: 75, base: 0.007, desc: 'Slower, more careful, more tired.' },
        vision: { icon: '👓', name: 'Failing eyesight', happy: -1, onset: 50, base: 0.006, desc: 'Your arms aren\'t long enough to read menus anymore.' }
    };
    D.HEALTHCARE = {
        basic: { icon: '🏥', name: 'Basic insurance', cost: 0, risk: 1, severity: 1, death: 1, desc: 'Long waits, short appointments.' },
        premium: { icon: '🩺', name: 'Premium plan', cost: 900, risk: 0.85, severity: 0.8, death: 0.9, desc: 'Good doctors, quick referrals.' },
        concierge: { icon: '📞', name: 'Concierge doctor', cost: 6000, risk: 0.65, severity: 0.6, death: 0.75, minNW: 1e6, desc: 'Your doctor\'s cell number, same-day visits, yearly full workups.' },
        elite: { icon: '🏛️', name: 'Elite specialists', cost: 40000, risk: 0.45, severity: 0.45, death: 0.6, minNW: 25e6, desc: 'The best specialists in the world fly to you.' },
        longevity: { icon: '🧪', name: 'Private longevity clinic', cost: 300000, risk: 0.3, severity: 0.3, death: 0.45, minNW: 500e6, desc: 'Experimental therapies, a staff of 40, and your own MRI.' }
    };
    D.GENE_LAB = { cost: 250e6, minNW: 1e9, editCost: 5e6, embryoCost: 2e6 };
    D.GENE_EDITS = {
        longevity: { icon: '⏳', name: 'Longevity genes', desc: 'Live longer: old-age risk drops.' },
        heart: { icon: '❤️', name: 'Heart health', desc: 'Remove the inherited heart risk.' },
        mind: { icon: '🧠', name: 'Sharp mind', desc: 'Remove the risk of memory fog.' },
        joints: { icon: '🦴', name: 'Strong joints', desc: 'Remove arthritis and back-pain risk.' }
    };
    D.EMBRYO_EDITS = {
        healthy: { icon: '🧬', name: 'Screen out disease risk', desc: 'Lower risk of most age-related conditions.' },
        athletic: { icon: '🏃', name: 'Athletic potential', desc: 'Starts with a stronger body (+athletic).' },
        bright: { icon: '💡', name: 'Bright mind', desc: 'Starts sharper (+smarts).' },
        longlife: { icon: '⏳', name: 'Longevity', desc: 'Built to live long.' }
    };

    // ---- Security -----------------------------------------------------------------------------------------
    D.SURVEILLANCE = {
        none: { icon: '🚪', name: 'Just a lock', cost: 0, rob: 1 },
        cameras: { icon: '📷', name: 'Doorbell & cameras', cost: 60, rob: 0.6 },
        smart: { icon: '🛰️', name: 'Smart security system', cost: 800, rob: 0.3 },
        monitored: { icon: '🖥️', name: '24/7 monitored compound', cost: 12000, rob: 0.08 }
    };
    D.PROTECTION = {
        none: { icon: '🚶', name: 'No protection', cost: 0, protect: 0 },
        guard: { icon: '🕴️', name: 'Bodyguard', cost: 9000, protect: 0.55, desc: 'One professional, always nearby.' },
        team: { icon: '🕶️', name: 'Security team', cost: 70000, protect: 0.82, minNW: 20e6, desc: 'A rotating team, advance scouting, armored car.' },
        army: { icon: '🪖', name: 'Private military force', cost: 2500000, protect: 0.97, minNW: 1e9, desc: 'Hundreds of contractors, intelligence, and a helicopter. Nobody gets close.' }
    };
    D.IMAGE_ACTIONS = {
        charity: { icon: '🤲', name: 'Charity appearance', cost: 5000, image: 6, desc: 'Ladle soup on camera. Mean it, ideally.' },
        interview: { icon: '🎙️', name: 'Friendly interview', cost: 0, image: 4, risk: 0.15, desc: 'A soft-focus profile. Unless you say something weird.' },
        gala: { icon: '🥂', name: 'Host a public gala', cost: 150000, image: 12, desc: 'Big, generous, photographed.' },
        pr: { icon: '🗞️', name: 'Crisis PR firm', cost: 60000, image: 9, desc: 'Professionals who make the story go away.' }
    };

    // ---- Politics ------------------------------------------------------------------------------------------
    D.OFFICES = [
        { id: 'council', icon: '🏘️', name: 'City council member', pay: 1800, part: true, term: 48, minAge: 18, need: null, voters: 'your district' },
        { id: 'mayor', icon: '🏙️', name: 'Mayor', pay: 11000, term: 48, minAge: 21, need: 'council', voters: 'the city' },
        { id: 'state', icon: '🏛️', name: 'State legislator', pay: 5500, part: true, term: 24, minAge: 21, need: 'council', voters: 'your state district' },
        { id: 'governor', icon: '🏰', name: 'Governor', pay: 15500, term: 48, minAge: 30, need: ['mayor', 'state'], voters: 'the state' },
        { id: 'congress', icon: '🗳️', name: 'Member of Congress', pay: 14500, term: 24, minAge: 25, need: ['mayor', 'state'], voters: 'your congressional district' },
        { id: 'senator', icon: '🦅', name: 'Senator', pay: 14500, term: 72, minAge: 30, need: ['governor', 'congress'], voters: 'the state' },
        { id: 'president', icon: '🇺🇸', name: 'President', pay: 33000, term: 48, minAge: 35, need: ['governor', 'senator'], voters: 'the country' }
    ];
    D.CAMPAIGN_MOVES = {
        doors: { icon: '🚪', name: 'Knock on doors', cost: 0, poll: [0.5, 2.5], desc: 'Shoe leather. Slow, but people remember a face.' },
        townhall: { icon: '🎤', name: 'Town hall', cost: 500, poll: [1, 4], risk: 0.15, desc: 'Big gains, and the occasional viral gaffe.' },
        ads: { icon: '📺', name: 'Run ads', cost: 'scale', poll: [2, 5], desc: 'Costs more for bigger races.' },
        fundraise: { icon: '💰', name: 'Fundraiser dinner', cost: 0, funds: true, desc: 'Raise money from donors (your connections and prestige help).' },
        debate: { icon: '🗣️', name: 'Debate your opponent', cost: 0, poll: [-4, 7], skill: true, desc: 'Your politics experience, wisdom and charm decide it.' },
        endorse: { icon: '🤝', name: 'Seek endorsements', cost: 0, poll: [0, 4], prestige: true, desc: 'Big names vouch for you. Prestige helps.' }
    };
    D.POLICIES = {
        smallbiz: { icon: '🏪', name: 'Small business tax credit', sector: ['food', 'retail', 'services'], biz: 1.12, approval: 3, market: { consumer: 0.03 }, desc: 'Small businesses keep more of what they earn.' },
        minwage: { icon: '💵', name: 'Raise the minimum wage', biz: 0.95, sector: ['food', 'retail', 'leisure'], approval: 5, lowPay: 1.08, desc: 'Workers earn more; restaurants and shops pay more.' },
        housing: { icon: '🏗️', name: 'Housing construction bill', sector: ['property'], biz: 1.1, approval: 3, market: { realestate: 0.05 }, desc: 'Build more homes. Rent stabilizes, builders boom.' },
        green: { icon: '⚡', name: 'Clean energy subsidies', industry: 'clean', approval: 2, market: { energy: 0.06 }, desc: 'Solar, batteries, and anything green gets a boost.' },
        health: { icon: '🏥', name: 'Healthcare expansion', approval: 4, market: { health: 0.04 }, careers: { nurse: 1.06, doctor: 1.03 }, desc: 'More people covered. Nurses and doctors in demand.' },
        safety: { icon: '🚓', name: 'Public safety funding', approval: 2, careers: { police: 1.08, fire: 1.08 }, desc: 'Better pay and equipment for police and firefighters.' },
        techreg: { icon: '🔒', name: 'Big tech regulation', industry: 'app', industryMult: 0.85, approval: 3, market: { tech: -0.05 }, careers: { engineer: 0.97 }, desc: 'Privacy rules and antitrust. Popular, but tech hates it.' },
        finance: { icon: '🏦', name: 'Financial deregulation', approval: -3, market: { finance: 0.07 }, careers: { accountant: 1.05, lawyer: 1.04 }, desc: 'Banks love it. Voters are skeptical.' },
        arts: { icon: '🎭', name: 'Arts & culture grants', approval: 2, creative: 1.15, desc: 'Grants for artists, writers and musicians.' },
        education: { icon: '🎓', name: 'Free community college', approval: 5, desc: 'Tuition-free community college for everyone.' },
        equality: { icon: '🏳️‍🌈', name: 'Equality act', approval: 1, queer: true, desc: 'Protect LGBTQ people from discrimination at work and in housing.' }
    };
})(window.BG = window.BG || {});
