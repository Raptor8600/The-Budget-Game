/* People, places and markets added in v2.1: avatars, ethnicity, dating profiles, kids,
   clubs, self-care, high society, philanthropy, sectors and stocks, startups and creative careers. */
(function (BG) {
    const D = BG.data = BG.data || {};

    // ---- Avatars -----------------------------------------------------------------
    D.SKIN_TONES = ['', '\u{1F3FB}', '\u{1F3FC}', '\u{1F3FD}', '\u{1F3FE}', '\u{1F3FF}']; // 0 = classic yellow
    D.SKIN_LABELS = ['Classic', 'Light', 'Medium-light', 'Medium', 'Medium-dark', 'Dark'];
    D.FACE_BASES = { person: 'Person', woman: 'Woman', man: 'Man' };
    D.HAIR = { classic: 'Classic', curly: 'Curly', red: 'Red', blond: 'Blond', white: 'Gray / white', bald: 'Bald', beard: 'Beard', scarf: 'Headscarf' };

    // ---- Ethnicity -----------------------------------------------------------------
    // `bias` is a gentle multiplier on job offers and raises, modelled on hiring audit studies
    // (e.g. Kline, Rose & Walters 2021: distinctively Black names got ~2 pp fewer callbacks).
    // The game itself takes no side but the player's: these are the world's unfairness, not a judgment.
    D.ETHNICITIES = {
        none: { label: '🎲 Randomize', bias: 1, tones: [0, 1, 2, 3, 4, 5] },
        white: { label: 'White', bias: 1, tones: [1, 2] },
        black: { label: 'Black', bias: 0.86, tones: [4, 5] },
        latino: { label: 'Hispanic / Latino', bias: 0.9, tones: [2, 3, 4] },
        eastasian: { label: 'East Asian', bias: 0.94, tones: [1, 2, 3] },
        southasian: { label: 'South Asian', bias: 0.91, tones: [3, 4] },
        mena: { label: 'Middle Eastern / North African', bias: 0.88, tones: [2, 3] },
        indigenous: { label: 'Native American / Indigenous', bias: 0.88, tones: [3, 4] },
        pacific: { label: 'Pacific Islander', bias: 0.9, tones: [3, 4] },
        mixed: { label: 'Mixed / Multiracial', bias: 0.94, tones: [2, 3, 4, 5] }
    };
    // Rough US-population weights for who shows up on the dating app.
    D.ETHNICITY_WEIGHTS = { white: 55, latino: 19, black: 12, eastasian: 4, southasian: 3, mena: 2, indigenous: 1, pacific: 1, mixed: 5 };

    // ---- Dating profiles -------------------------------------------------------------
    D.NAMES.fem = ['Sofia', 'Priya', 'Mei', 'Imani', 'Leilani', 'Yasmin', 'Camila', 'Aaliyah', 'Hannah', 'Grace', 'Nadia', 'Aiyana', 'Zara', 'Emily', 'Rosa', 'Maya', 'Chloe', 'Valentina', 'Keiko', 'Naomi'];
    D.NAMES.masc = ['Mateo', 'Arjun', 'Kenji', 'Malik', 'Kai', 'Omar', 'Diego', 'Jalen', 'Ethan', 'Lucas', 'Tariq', 'Ronan', 'Hiro', 'Andre', 'Elias', 'Marcus', 'Tomas', 'Wyatt', 'Dev', 'Isaiah'];
    D.NAMES.girl = ['Emma', 'Olivia', 'Ava', 'Sophia', 'Mia', 'Isabella', 'Charlotte', 'Amelia', 'Harper', 'Evelyn', 'Grace', 'Chloe', 'Lily', 'Zoe', 'Nora', 'Luna', 'Aria', 'Maya'];
    D.NAMES.boy = ['Liam', 'Noah', 'Elijah', 'Lucas', 'Mason', 'Ethan', 'Logan', 'Jackson', 'Aiden', 'James', 'Oliver', 'Benjamin', 'Henry', 'Sebastian', 'Jack', 'Samuel', 'Daniel', 'Leo'];
    D.NAMES.nb = ['River', 'Rowan', 'Sage', 'Ash', 'Robin', 'Remy', 'Ellis', 'Finley', 'Indigo', 'Wren', 'Jules', 'Phoenix'];
    D.NAMES.last = ['Rivera', 'Okafor', 'Nguyen', 'Patel', 'Kim', 'Johnson', 'Haddad', 'Begay', 'Kealoha', 'Garcia', 'Smith', 'Chen', 'Williams', 'Novak', 'Brooks', 'Moreno'];

    D.PARTNER_TRAITS = ['Creative', 'Ambitious', 'Kind', 'Funny', 'Nerdy', 'Spontaneous', 'Laid-back', 'Proud', 'Sensitive', 'Practical', 'Adventurous', 'Homebody'];
    D.INTERESTS = {
        foodie: '🍜 Foodie', outdoorsy: '🥾 Outdoorsy', artsy: '🎨 Artsy', gamer: '🎮 Gamer', fitness: '🏋️ Fitness',
        bookworm: '📚 Bookworm', music: '🎶 Music lover', homebody: '🛋️ Homebody', travel: '✈️ Traveler', nightlife: '🪩 Night owl'
    };
    D.DREAMS = [
        { text: 'Open a little bakery', field: 'food' }, { text: 'Write a bestselling novel', field: 'art' }, { text: 'Visit 30 countries', field: null },
        { text: 'Become a CEO someday', field: 'finance' }, { text: 'Start a nonprofit', field: 'social' }, { text: 'Own a farm with goats', field: null },
        { text: 'Retire by 45', field: 'finance' }, { text: 'Run a marathon', field: null }, { text: 'Headline a music festival', field: 'music' },
        { text: 'Have a big, loud family', field: null }, { text: 'Build an app millions use', field: 'tech' }, { text: 'Become a head nurse', field: 'health' },
        { text: 'Teach and change lives', field: 'edu' }, { text: 'Open a gallery', field: 'art' }, { text: 'Make partner at the firm', field: 'law' }
    ];
    // Career ladders for partners: [title, monthly salary]. Encouraging a better job moves them up a rung.
    D.PARTNER_FIELDS = {
        food: [['Line Cook', 2400], ['Sous Chef', 3600], ['Head Chef', 5600]],
        coffee: [['Barista', 2100], ['Café Manager', 3300], ['Coffee Roaster Owner', 5200]],
        health: [['Nursing Assistant', 2700], ['Registered Nurse', 6400], ['Nurse Practitioner', 9800]],
        edu: [["Teacher's Aide", 2300], ['Teacher', 4300], ['Principal', 7800]],
        tech: [['IT Support', 3600], ['Software Engineer', 9000], ['Engineering Manager', 14000]],
        art: [['Freelance Illustrator', 1900], ['Graphic Designer', 4400], ['Art Director', 8000]],
        trades: [['Apprentice Electrician', 3000], ['Electrician', 5300], ['Master Electrician', 7800]],
        finance: [['Bank Teller', 2700], ['Accountant', 5400], ['Finance Director', 11500]],
        retail: [['Retail Associate', 2200], ['Store Manager', 4100], ['District Manager', 6800]],
        music: [['Gigging Musician', 1700], ['Session Musician', 3300], ['Music Producer', 6500]],
        social: [['Case Worker', 3100], ['Social Worker', 4400], ['Program Director', 6700]],
        law: [['Paralegal', 4000], ['Attorney', 9500], ['Law Firm Partner', 17000]]
    };
    // How many "you should find a better job" talks a year each personality tolerates.
    D.NUDGE_TOLERANCE = { Ambitious: 4, Practical: 3, Nerdy: 2, Funny: 2, Kind: 2, Adventurous: 2, Creative: 1, Spontaneous: 1, 'Laid-back': 1, Homebody: 1, Sensitive: 1, Proud: 0 };

    // Date ideas: likes = interests that love it, dislikes = interests/traits that don't.
    D.DATE_IDEAS = {
        coffee: { icon: '☕', name: 'Coffee', cost: 15, likes: ['bookworm', 'homebody'], dislikes: [] },
        dinner: { icon: '🍝', name: 'Dinner out', cost: 90, likes: ['foodie'], dislikes: [] },
        hike: { icon: '🥾', name: 'Hike & picnic', cost: 20, likes: ['outdoorsy', 'fitness'], dislikes: ['nightlife'] },
        museum: { icon: '🖼️', name: 'Museum or gallery', cost: 40, likes: ['artsy', 'bookworm'], dislikes: ['fitness'] },
        arcade: { icon: '🕹️', name: 'Arcade bar', cost: 45, likes: ['gamer', 'nightlife'], dislikes: [] },
        concert: { icon: '🎸', name: 'Live concert', cost: 120, likes: ['music', 'nightlife'], dislikes: ['homebody'] },
        club: { icon: '🪩', name: 'Dancing at a club', cost: 80, likes: ['nightlife', 'music'], dislikes: ['homebody', 'bookworm'] },
        cooking: { icon: '🧑‍🍳', name: 'Cooking class', cost: 110, likes: ['foodie', 'homebody'], dislikes: [] },
        moviein: { icon: '🍿', name: 'Movie night in', cost: 20, likes: ['homebody', 'gamer'], dislikes: ['travel'], minDate: 2 },
        climbing: { icon: '🧗', name: 'Rock climbing gym', cost: 60, likes: ['fitness', 'outdoorsy'], dislikes: ['homebody'] },
        getaway: { icon: '🏖️', name: 'Weekend getaway', cost: 600, likes: ['travel', 'outdoorsy'], dislikes: [], minDate: 4 },
        gala: { icon: '🥂', name: 'Fancy gala', cost: 300, likes: ['artsy', 'music'], dislikes: ['outdoorsy'], minDate: 3 }
    };
    D.DATE_DISASTERS = [
        'You spilled an entire bowl of soup into {their} lap.', '{They} talked about {their} ex for an hour straight.',
        'Their phone stayed face-up on the table all night.', 'You ran into YOUR ex. Who sat at the next table.',
        'You called {them} by the wrong name. Twice.', 'The restaurant lost your reservation and it poured rain while you waited.',
        '{They} {were} 45 minutes late and did not apologize.', 'You got food poisoning halfway through.'
    ];

    // ---- Kids ------------------------------------------------------------------------
    // Hidden traits rolled at birth, revealed at realistic ages. Approximate US rates:
    //  ADHD   ~11% of kids 3-17 ever diagnosed (CDC, NSCH 2022); boys about 2x girls.
    //  Autism ~1 in 31 eight-year-olds (CDC ADDM, 2025 report); boys about 3.4x girls.
    //  Dyslexia ~7% (estimates run 5-10%).
    //  Both are strongly heritable, so an ND parent raises the odds.
    //  Sexuality: ~23% of Gen Z adults identify as LGBTQ+, most of them bisexual (Gallup 2024).
    //  Gender: ~1.4% of 13-17 year olds identify as transgender (Williams Institute 2022), split here
    //  between binary trans and nonbinary.
    D.KID_RATES = {
        adhd: { boy: 0.14, girl: 0.07 }, autism: { boy: 0.05, girl: 0.015 }, dyslexia: 0.07, ndParentMult: 3,
        sexuality: [['Straight', 0.77], ['Bi', 0.15], ['Gay', 0.05], ['Ace', 0.03]],
        trans: 0.007, nonbinary: 0.007
    };
    D.KID_PERSONALITIES = ['Active', 'Studious', 'Rambunctious', 'Chill', 'Kind', 'Creative', 'Quiet', 'Curious'];
    D.CLUBS = {
        soccer: { icon: '⚽', name: 'Soccer', fee: 60, minAge: 4, kind: 'sport' },
        basketball: { icon: '🏀', name: 'Basketball', fee: 80, minAge: 6, kind: 'sport' },
        swim: { icon: '🏊', name: 'Swim team', fee: 90, minAge: 5, kind: 'sport' },
        martial: { icon: '🥋', name: 'Martial arts', fee: 110, minAge: 5, kind: 'sport' },
        dance: { icon: '💃', name: 'Dance', fee: 100, minAge: 4, kind: 'arts' },
        theater: { icon: '🎭', name: 'Theater', fee: 70, minAge: 7, kind: 'arts' },
        art: { icon: '🎨', name: 'Art class', fee: 60, minAge: 5, kind: 'arts' },
        piano: { icon: '🎹', name: 'Piano lessons', fee: 160, minAge: 5, kind: 'music' },
        band: { icon: '🎺', name: 'School band', fee: 50, minAge: 9, kind: 'music' },
        chess: { icon: '♟️', name: 'Chess club', fee: 25, minAge: 6, kind: 'brainy' },
        robotics: { icon: '🤖', name: 'Robotics', fee: 120, minAge: 9, kind: 'brainy' },
        coding: { icon: '💻', name: 'Coding club', fee: 70, minAge: 8, kind: 'brainy' },
        debate: { icon: '🗣️', name: 'Debate team', fee: 40, minAge: 12, kind: 'brainy' },
        scouts: { icon: '🏕️', name: 'Scouts', fee: 30, minAge: 6, kind: 'outdoor' },
        gsa: { icon: '🏳️‍🌈', name: 'GSA (Gender & Sexuality Alliance)', fee: 0, minAge: 12, kind: 'social' }
    };
    D.CLUB_AFFINITY = {
        Active: ['sport', 'outdoor'], Rambunctious: ['sport', 'arts'], Studious: ['brainy', 'music'], Curious: ['brainy', 'outdoor'],
        Creative: ['arts', 'music'], Quiet: ['brainy', 'arts'], Kind: ['outdoor', 'social', 'music'], Chill: ['music', 'outdoor', 'arts']
    };
    D.MAX_CLUBS = 2;

    // ---- Family experiences (price is per person) ----------------------------------------
    D.FAMILY_EXPERIENCES = {
        museum: { icon: '🦕', name: 'Museum day', per: 25, happy: 8, fam: 12, partner: 4 },
        camping: { icon: '⛺', name: 'Camping weekend', per: 60, happy: 12, fam: 18, partner: 6 },
        themepark: { icon: '🎢', name: 'Theme park', per: 160, happy: 18, fam: 25, partner: 8 },
        beach: { icon: '🏝️', name: 'Beach vacation', per: 550, happy: 25, fam: 32, partner: 12 },
        abroad: { icon: '🗺️', name: 'Trip abroad', per: 1600, happy: 35, fam: 40, partner: 16 }
    };

    // ---- Self-care ----------------------------------------------------------------------
    // Gym memberships: you go on your own every month. happy/social are at full attendance.
    D.GYMS = {
        basic: { icon: '🏋️', name: 'Budget gym', fee: 30, happy: 5, social: 0, desc: 'Fluorescent lights, a few treadmills, open 24/7.' },
        studio: { icon: '🧘', name: 'Boutique fitness studio', fee: 150, happy: 8, social: 4, desc: 'Classes, a community, and a very motivating instructor.' },
        luxury: { icon: '🏊', name: 'Luxury athletic club', fee: 400, happy: 11, social: 5, desc: 'Pool, sauna, trainers, and eucalyptus towels.' }
    };
    D.SELF_CARE = {
        hair: { icon: '💇', name: 'Hair salon', cost: 65, happy: 8 },
        nails: { icon: '💅', name: 'Nail salon', cost: 45, happy: 6 },
        massage: { icon: '💆', name: 'Massage', cost: 120, happy: 12 },
        spa: { icon: '🧖', name: 'Spa day', cost: 320, happy: 20 }
    };

    // ---- High society ----------------------------------------------------------------------
    // People in your tax bracket invite you once your net worth crosses `minNW`.
    // Ordered by net worth needed. perks: jobs, biz, tips, fame, art, deals (see D.PERK_INFO).
    D.ELITE_CLUBS = {
        tennis: { icon: '🎾', name: 'Racquet & Tennis Club', minNW: 100000, join: 1500, monthly: 150, happy: 2, social: 4, prestige: 3, perks: ['jobs'] },
        country: { icon: '⛳', name: 'Oakmere Country Club', minNW: 250000, join: 5000, monthly: 450, happy: 3, social: 5, prestige: 6, perks: ['biz', 'jobs'] },
        wine: { icon: '🍷', name: 'The Cellar Society', minNW: 500000, join: 4000, monthly: 600, happy: 3, social: 3, prestige: 6, perks: ['tips'] },
        museum: { icon: '🖼️', name: 'Museum Patrons\' Circle', minNW: 750000, join: 10000, monthly: 800, happy: 3, social: 4, prestige: 8, perks: ['art'] },
        yacht: { icon: '⛵', name: 'Harbor Yacht Club', minNW: 1000000, join: 25000, monthly: 1800, happy: 5, social: 5, prestige: 10, perks: ['biz', 'tips'] },
        opera: { icon: '🎭', name: 'Opera Founders\' Society', minNW: 2000000, join: 25000, monthly: 2000, happy: 4, social: 5, prestige: 10, perks: ['fame', 'art'] },
        angels: { icon: '👼', name: 'Angel Investors\' Roundtable', minNW: 2500000, join: 10000, monthly: 1000, happy: 1, social: 3, prestige: 5, perks: ['deals', 'tips'] },
        meridian: { icon: '🥂', name: 'The Meridian (private members club)', minNW: 3000000, join: 20000, monthly: 3000, happy: 4, social: 8, prestige: 12, perks: ['tips', 'jobs', 'biz'] },
        polo: { icon: '🐎', name: 'Polo & Hunt Club', minNW: 5000000, join: 75000, monthly: 5000, happy: 5, social: 6, prestige: 14, perks: ['jobs', 'biz', 'deals'] },
        summit: { icon: '🏔️', name: 'Alpine Summit Retreat', minNW: 10000000, join: 100000, monthly: 8000, happy: 6, social: 6, prestige: 18, perks: ['tips', 'biz'] },
        island: { icon: '🏝️', name: 'The Island Club', minNW: 50000000, join: 500000, monthly: 25000, happy: 8, social: 6, prestige: 25, perks: ['tips', 'biz', 'jobs', 'fame'] },
        orbital: { icon: '🚀', name: 'The Orbital Society (private spaceflight)', minNW: 250000000, join: 2000000, monthly: 50000, happy: 10, social: 4, prestige: 35, perks: ['fame', 'deals'] },
        // Billionaires only
        polar: { icon: '🧊', name: 'The Polar Expedition Society', minNW: 1e9, join: 5000000, monthly: 120000, happy: 12, social: 4, prestige: 38, perks: ['fame', 'tips'] },
        sovereign: { icon: '👑', name: 'The Sovereign Circle', minNW: 2.5e9, join: 12000000, monthly: 300000, happy: 8, social: 6, prestige: 44, perks: ['deals', 'jobs', 'biz'] },
        atlas: { icon: '🌐', name: 'The Atlas Table (the world\'s 50 richest)', minNW: 10e9, join: 50000000, monthly: 1000000, happy: 10, social: 5, prestige: 52, perks: ['deals', 'tips', 'biz'] },
        lunar: { icon: '🌕', name: 'Lunar Residency Club', minNW: 50e9, join: 250000000, monthly: 5000000, happy: 15, social: 3, prestige: 60, perks: ['fame', 'deals'] }
    };
    D.PERK_INFO = {
        jobs: '💼 Job leads: better job offers, more often, and the occasional headhunt from a member',
        biz: '🏢 Business deals: members sell businesses to each other, so you see more discounted ones',
        tips: '📈 Market tips: overheard stock tips that are right about 80% of the time',
        fame: '🌟 Celebrity members: +1 fame a month, and stronger creative connections',
        art: '🎨 Collectors & curators: painters and writers earn 30% more',
        deals: '👼 Deal flow: much better odds when your startup looks for an angel investor'
    };
    // Household staff. Quality comes from your highest club; keep them after leaving and they cost 50% more.
    D.STAFF_LEVELS = ['Capable', 'Experienced', 'Professional', 'Elite', 'Legendary'];
    D.STAFF = {
        butler: { icon: '🤵', name: 'Butler', cost: [2500, 4500, 8000, 14000, 25000], happy: [3, 4, 6, 8, 10], partner: [1, 1, 2, 2, 3], social: [0, 1, 1, 2, 3],
            desc: 'Runs the house: meals, errands, guests, the dry cleaning. More happiness, more time with your partner, and better parties.' },
        nanny: { icon: '🧑‍🍼', name: 'Nanny', cost: [2000, 3500, 6000, 10000, 18000], happy: [1, 2, 3, 3, 4], family: [4, 6, 8, 10, 12], kids: [4, 6, 8, 10, 12], partner: [1, 2, 2, 3, 3],
            desc: 'Helps raise the kids: school runs, homework, bedtime. Happier kids, a happier family, and less stress for you and your partner. Only useful with kids at home.' },
        tutor: { icon: '👩‍🏫', name: 'Private tutor', cost: [800, 1400, 2400, 4000, 7000], smarts: [0.8, 1.1, 1.4, 1.8, 2.4], kidsOnly: [5, 17],
            desc: 'One-on-one lessons for your school-age kids (5-17). Builds smarts and drive, which sets them up for success.' }
    };
    D.STAFF_NAMES = ['Alfred Pennington', 'Mrs. Okonkwo', 'Henri Dubois', 'Maria Santos', 'Graham Whitfield', 'Ingrid Nilsson', 'Priyanka Rao', 'Teodora Vasquez', 'Mr. Takahashi', 'Beatrix Hale']
    D.HOSTS = ['the Whitmores next door', 'a hedge-fund neighbor named Preston', 'your old boss, now retired', 'a tech founder you met at a fundraiser', 'the Vanderhoffs from the gala', 'a surgeon from your gym'];

    // ---- Philanthropy -----------------------------------------------------------------------
    D.CAUSES = { education: '🎓 Education', health: '🏥 Health', arts: '🎭 The arts', environment: '🌳 Environment', animals: '🐾 Animal welfare', lgbtq: '🏳️‍🌈 LGBTQ+ rights', community: '🏘️ Local community' };
    // Naming gifts: your last name goes on the thing.
    // Naming rights are temporary: a plaque or a stadium name lasts a set number of years, then needs renewing.
    D.NAMING = {
        bench: { icon: '🪑', name: 'Park bench plaque', cost: 5000, years: 10, prestige: 2, label: (n) => `In honor of ${n}: a bench in the park` },
        room: { icon: '📖', name: 'Library reading room', cost: 50000, years: 15, prestige: 5, label: (n) => `The ${n} Reading Room` },
        scholarship: { icon: '🎓', name: 'Endowed scholarship', cost: 250000, years: 20, prestige: 8, label: (n) => `The ${n} Scholarship` },
        wing: { icon: '🏛️', name: 'Museum or library wing', cost: 1000000, years: 25, prestige: 12, label: (n) => `The ${n} Wing` },
        hospital: { icon: '🏥', name: 'Hospital wing', cost: 5000000, years: 25, prestige: 18, label: (n) => `${n} Pavilion, City General` },
        street: { icon: '🛣️', name: 'Honorary street naming (city gift)', cost: 10000000, years: 20, prestige: 22, label: (n) => `${n} Way` },
        building: { icon: '🏢', name: 'University building', cost: 25000000, years: 30, prestige: 28, label: (n) => `The ${n} Center` },
        stadium: { icon: '🏟️', name: 'Stadium naming rights', cost: 100000000, years: 20, prestige: 40, label: (n) => `${n} Stadium` }
    };
    // Estate pledges are a PERCENT of whatever you're worth when you die, so the dollar amount moves with your net worth.
    D.PLEDGES = {
        p10: { pct: 0.10, name: 'Leave 10% to charity', prestige: 4,
            effects: ['🎩 +4 prestige (kept up while the pledge stands)', '👨‍👩‍👧 Your kids still inherit almost everything'] },
        p25: { pct: 0.25, name: 'Leave a quarter', prestige: 8, minNW: 250000,
            effects: ['🎩 +8 prestige', '👨‍👩‍👧 Kids still inherit most of it'] },
        p50: { pct: 0.50, name: 'Give half (Giving Pledge style)', prestige: 15, minNW: 1000000,
            effects: ['🎩 +15 prestige', '🥂 Invited into a circle of big givers: +2 social a month', '🔥 Kids know they won\'t inherit it all: they work harder (+drive), but count on family money less', '😬 Grown kids who are struggling may resent it'] },
        p99: { pct: 0.99, name: 'Give it almost all away', prestige: 25, minNW: 1000000,
            effects: ['🎩 +25 prestige', '🥂 The givers\' circle: +2 social a month', '💛 A deep sense of purpose: +2 happiness a month', '🔥 Kids learn to make their own way (+drive), with no inheritance cushion', '😬 Some family members will be upset'] }
    };

    // ---- Markets -------------------------------------------------------------------------------
    // Sector funds follow the index times `beta`, plus their own noise (`vol` = monthly sd).
    D.SECTORS = {
        tech: { icon: '💻', name: 'Technology', sym: 'XTEK', beta: 1.35, vol: 0.05, start: 120 },
        health: { icon: '🩺', name: 'Healthcare', sym: 'XHLT', beta: 0.75, vol: 0.03, start: 90 },
        energy: { icon: '⚡', name: 'Energy', sym: 'XNRG', beta: 1.0, vol: 0.06, start: 70 },
        finance: { icon: '🏦', name: 'Financials', sym: 'XFIN', beta: 1.1, vol: 0.04, start: 80 },
        consumer: { icon: '🛒', name: 'Consumer', sym: 'XCON', beta: 0.85, vol: 0.03, start: 60 },
        realestate: { icon: '🏘️', name: 'Real estate', sym: 'XRET', beta: 0.9, vol: 0.04, start: 50 }
    };
    // Fictional companies.
    D.COMPANIES = [
        { sym: 'BYTF', name: 'Byteforge', sector: 'tech', beta: 1.3, vol: 0.10, start: 140 },
        { sym: 'NMBS', name: 'Nimbus Cloud', sector: 'tech', beta: 1.1, vol: 0.07, start: 210 },
        { sym: 'QBTX', name: 'Qubitix (quantum moonshot)', sector: 'tech', beta: 1.8, vol: 0.20, start: 18 },
        { sym: 'GNWL', name: 'Genewell Bio', sector: 'health', beta: 1.2, vol: 0.14, start: 45 },
        { sym: 'MDRA', name: 'Medora Health', sector: 'health', beta: 0.7, vol: 0.04, start: 95 },
        { sym: 'SOLR', name: 'Solaris Power', sector: 'energy', beta: 1.2, vol: 0.09, start: 35 },
        { sym: 'DPWL', name: 'Deepwell Oil', sector: 'energy', beta: 0.9, vol: 0.06, start: 72 },
        { sym: 'IRVB', name: 'Ironvault Bank', sector: 'finance', beta: 1.1, vol: 0.05, start: 58 },
        { sym: 'BRMB', name: 'Bramble Insurance', sector: 'finance', beta: 0.8, vol: 0.04, start: 110 },
        { sym: 'CRMB', name: 'Crumbly Foods', sector: 'consumer', beta: 0.6, vol: 0.03, start: 64 },
        { sym: 'THRD', name: 'Threadline Apparel', sector: 'consumer', beta: 1.1, vol: 0.08, start: 28 },
        { sym: 'CNRL', name: 'Cornerstone Living REIT', sector: 'realestate', beta: 0.8, vol: 0.04, start: 40 }
    ];
    // Private deals: only for accredited investors. Returns are monthly ranges.
    D.PRIVATE_DEALS = {
        credit: { icon: '📑', name: 'Private credit fund', minNW: 500000, min: 50000, lock: 12, ret: [0.006, 0.010], lossRisk: 0.002 },
        pe: { icon: '🏗️', name: 'Private equity fund', minNW: 1000000, min: 100000, lock: 24, ret: [0.004, 0.02], lossRisk: 0.004 },
        vc: { icon: '🦄', name: 'Venture capital fund', minNW: 2500000, min: 250000, lock: 36, ret: [-0.01, 0.04], lossRisk: 0.006 }
    };

    // ---- Banking for the wealthy ---------------------------------------------------------------
    // Tiers unlock by net worth. bonus = extra monthly savings rate; cashback = monthly card perk.
    D.BANK_TIERS = [
        { id: 'standard', name: 'Standard', minNW: 0, bonus: 0, cashback: 0, perks: 'Regular checking and savings' },
        { id: 'priority', name: 'Priority Banking', minNW: 100000, bonus: 0.0005, cashback: 50, perks: '+0.05%/mo savings, metal card with $50/mo cashback' },
        { id: 'private', name: 'Private Client', minNW: 250000, bonus: 0.001, cashback: 200, loanDiscount: 0.005, noSavingsTest: true, perks: '+0.10%/mo savings, $200/mo cashback, cheaper bank loans, no savings test, a personal banker' },
        { id: 'family', name: 'Family Office', minNW: 5000000, bonus: 0.002, cashback: 600, loanDiscount: 0.008, noSavingsTest: true, concierge: 3, perks: '+0.20%/mo savings, $600/mo cashback, concierge (+3 happiness/mo), cheapest share-backed loans' }
    ];
    // A wealth manager runs a separate portfolio for you. Fee is a yearly % of assets, charged monthly.
    D.WEALTH_MANAGER = { minNW: 500000, min: 50000, fee: 0.01 };
    D.STRATEGIES = {
        conservative: { name: 'Conservative', desc: 'Mostly bonds. Small, steady gains.', beta: 0.3, drift: 0.003, vol: 0.008 },
        balanced: { name: 'Balanced', desc: 'Stocks and bonds. Follows the market, gently.', beta: 0.7, drift: 0.002, vol: 0.015 },
        aggressive: { name: 'Aggressive growth', desc: 'Growth stocks. Big swings both ways.', beta: 1.3, drift: 0.001, vol: 0.03 }
    };
    D.MANAGER_NAMES = ['Harrington & Cole', 'Beatrice Lin, CFA', 'Northgate Wealth', 'Marcus Oyelaran, CFP', 'Silverline Advisors', 'Delphine Ross'];

    // ---- Founder path --------------------------------------------------------------------------
    D.INDUSTRIES = {
        app: { icon: '📱', name: 'Software / app', seed: 8000, multiple: 8, growth: 0.08, risk: 0.5, tam: 25000000 },
        brand: { icon: '🧴', name: 'Consumer brand', seed: 15000, multiple: 3, growth: 0.07, risk: 0.35, tam: 10000000 },
        food: { icon: '🍽️', name: 'Restaurant group', seed: 40000, multiple: 1.5, growth: 0.04, risk: 0.3, tam: 6000000 },
        biotech: { icon: '🧬', name: 'Biotech', seed: 30000, multiple: 10, growth: 0.06, risk: 0.7, tam: 20000000 },
        clean: { icon: '🔋', name: 'Clean energy', seed: 25000, multiple: 5, growth: 0.07, risk: 0.5, tam: 15000000 },
        media: { icon: '🎙️', name: 'Media studio', seed: 10000, multiple: 4, growth: 0.08, risk: 0.45, tam: 8000000 }
    };
    // Legal structures for your startup, simplified. fee = filing cost from your own pocket.
    D.ENTITIES = {
        sole: { icon: '🧍', name: 'Sole proprietorship', fee: 0, shield: false, angels: false, vc: false, qsbs: false, loanRate: 0.01, salaryTaxed: 1,
            short: 'Free. You are the company.',
            desc: 'Free and instant. But you ARE the company: if it runs out of money, its bills come out of your pocket, and its loans are your loans. Nobody can invest in it. Bank loans are small (up to $50k).' },
        llc: { icon: '🛡️', name: 'LLC', fee: 500, shield: true, angels: true, vc: false, qsbs: false, loanRate: 0.008, salaryTaxed: 1,
            short: 'Cheap shield. Angels, no VCs.',
            desc: 'A cheap legal shield: if the company fails, its debts stay with the company, not you. Angel investors can buy in, but venture capital funds won\'t invest in an LLC. Business loans available.' },
        scorp: { icon: '🧾', name: 'S-Corp', fee: 800, shield: true, angels: true, vc: false, qsbs: false, loanRate: 0.008, salaryTaxed: 0.8,
            short: 'Shield + tax savings on your pay.',
            desc: 'Same shield as an LLC, plus a tax trick: part of what you pay yourself counts as a "distribution," so only 80% of your founder pay is taxed. Up to 100 angel investors, no VC funds.' },
        ccorp: { icon: '🏛️', name: 'C-Corp (Delaware)', fee: 2000, shield: true, angels: true, vc: true, qsbs: true, loanRate: 0.008, salaryTaxed: 1,
            short: 'What VCs require. QSBS tax break.',
            desc: 'The startup standard. Can raise Seed, Series A and beyond from VC funds, and qualifies for the QSBS break: hold 5 years and up to $15M of your gain on a sale is tax-free. More paperwork and higher fees.' }
    };
    D.CONVERT_FEE = 3000;

    // tam = the most monthly revenue that market can support; growth slows as you near it.
    // traction needed to raise each round, how big rounds are, monthly burn at that stage.
    D.VENTURE_STAGES = [
        { name: 'Idea', burn: 500, raise: 0, preMoney: 0, need: 0 },
        { name: 'Startup (MVP)', burn: 3000, raise: 150000, preMoney: 1500000, need: 25 },
        { name: 'Seed', burn: 25000, raise: 2000000, preMoney: 10000000, need: 45 },
        { name: 'Series A', burn: 120000, raise: 12000000, preMoney: 50000000, need: 65 },
        { name: 'Scale-up', burn: 450000, raise: 60000000, preMoney: 300000000, need: 80 },
        { name: 'Established', burn: 0, raise: 0, preMoney: 0, need: 101 }
    ];
    // What each stage means, in plain words.
    D.STAGE_PLAIN = [
        'Just you and a plan. No product yet, no customers.',
        'You launched a first, bare-bones version (an "MVP": minimum viable product). Real customers, tiny revenue.',
        '"Seed" is the first real investment round from venture capital (VC) funds: money to "plant" the company. Typically around $2M to hire a small team and prove people really want it.',
        '"Series A" is the second big round, around $12M. You\'ve proven it works; this money is for growing fast.',
        'A "scale-up" raises big money (around $60M) to expand everywhere. The goal from here: make more than you spend.',
        'Established: profitable at scale. The company pays for itself, so no more fundraising.'
    ];

    // ---- Creative careers ----------------------------------------------------------------------
    D.CREATIVE_PATHS = {
        influencer: { icon: '📱', name: 'Influencer', title: 'Content Creator' },
        actor: { icon: '🎬', name: 'Actor', title: 'Actor' },
        painter: { icon: '🎨', name: 'Painter', title: 'Painter' },
        musician: { icon: '🎸', name: 'Musician', title: 'Musician' },
        writer: { icon: '✍️', name: 'Writer', title: 'Author' }
    };
    D.ROLES = [ // actor auditions, best last
        { name: 'Background extra', pay: 180, fame: 0.5, need: 0 },
        { name: 'Local commercial', pay: 2500, fame: 2, need: 15 },
        { name: 'Indie film part', pay: 8000, fame: 4, need: 30 },
        { name: 'TV guest spot', pay: 18000, fame: 7, need: 45 },
        { name: 'Series regular', pay: 60000, fame: 12, need: 65 },
        { name: 'Blockbuster lead', pay: 400000, fame: 20, need: 85 }
    ];
})(window.BG = window.BG || {});

/* ---- Groups & clubs (v2.2) ----------------------------------------------------------------
   Everyday groups for friends and fun, upscale ones that need an elite membership, and two
   fictional groups that exist to show how miserable joining them is. Both are made up:
   no real organization is depicted. */
(function (BG) {
    const D = BG.data;
    D.MAX_GROUPS = 3;
    // fee = monthly; social/happy = monthly boost; needs = elite club membership; nd = extra boost if you're neurodivergent.
    D.GROUPS = {
        dnd: { icon: '🐉', name: 'D&D campaign', fee: 15, social: 10, happy: 5, nd: 4, desc: 'Every other Friday. Snacks, dice, and a bard who will not stop.',
            events: ['Your rogue stole from the party again. Everyone loved it.', 'You rolled a natural 20 at the perfect moment. The table screamed.', 'The DM cried at their own plot twist.'] },
        pickleball: { icon: '🏓', name: 'Pickleball league', fee: 40, social: 10, happy: 6, desc: 'Fast, loud, and weirdly competitive retirees.',
            events: ['You won a tight doubles match against two 70-year-olds. Barely.', 'Someone brought orange slices for the whole league.', 'Your dink shot is getting dangerous.'] },
        knitting: { icon: '🧶', name: 'Knitting circle', fee: 10, social: 8, happy: 6, nd: 2, desc: 'Yarn, tea, and the best gossip in town.',
            events: ['You finished your first scarf. It is lopsided and perfect.', 'Someone taught you a cable stitch and you felt like a wizard.', 'The circle knitted a baby blanket for a member. You helped.'] },
        book: { icon: '📚', name: 'Book club', fee: 10, social: 8, happy: 5, nd: 1, desc: 'Mostly wine. Sometimes the book.',
            events: ['Nobody finished the book. It was a great night.', 'A heated debate about an unreliable narrator ran past midnight.', 'You picked this month\'s book and everyone liked it.'] },
        potluck: { icon: '🥘', name: 'Neighborhood potlucks', fee: 20, social: 12, happy: 4, desc: 'Monthly dinners with the neighbors.',
            events: ['Your dish was gone first. Pride.', 'Three people brought potato salad. Again.', 'A neighbor offered to watch your place when you travel.'] },
        run: { icon: '🏃', name: 'Run club', fee: 0, social: 7, happy: 7, desc: 'Saturday 5Ks, then coffee.',
            events: ['You set a new personal best.', 'The club cheered you across the finish line of a charity 10K.', 'You mostly went for the coffee. Still counts.'] },
        trivia: { icon: '🧠', name: 'Pub trivia team', fee: 30, social: 10, happy: 4, nd: 2, desc: 'Tuesday nights. Your team name is a pun.',
            events: ['Your team won a $50 bar tab.', 'You knew the answer about 1980s cartoons. Hero.', 'Lost by one point to the team that always wins. Rematch next week.'] },
        choir: { icon: '🎶', name: 'Community choir', fee: 25, social: 9, happy: 6, desc: 'You don\'t have to be good. You do have to show up.',
            events: ['The holiday concert gave you goosebumps.', 'You got a tiny solo. Your voice cracked once. Nobody cared.', 'Harmonizing with 40 strangers is oddly healing.'] },
        center: { icon: '🏳️‍🌈', name: 'Queer community center', fee: 0, social: 10, happy: 6, queer: 6, desc: 'Game nights, support groups and chosen family.',
            events: ['Game night turned into a 2 a.m. heart-to-heart.', 'You helped run the youth drop-in night.', 'Someone said "welcome home" and meant it.'] },
        volunteer: { icon: '🤲', name: 'Volunteer crew', fee: 0, social: 8, happy: 7, prestige: 1, desc: 'Food bank shifts and park cleanups.',
            events: ['You packed 400 meal boxes in one shift.', 'A kid at the food bank gave you a drawing.', 'The park looks better because of you.'] },
        // Upscale groups that come with elite memberships.
        golf: { icon: '⛳', name: 'Members\' golf league', fee: 300, social: 10, happy: 4, needs: 'country', jobs: true, desc: 'Saturday foursomes with people who sign checks.',
            events: ['A deal was half-closed on the 9th hole. Not yours, but you heard it.', 'You hit a birdie in front of a bank president.', 'The 19th hole ran long.'] },
        tasting: { icon: '🍷', name: 'Private tasting circle', fee: 600, social: 9, happy: 5, needs: 'wine', desc: 'Rare bottles, quiet rooms.',
            events: ['You tasted a bottle older than your parents.', 'A collector offered you an allocation of something impossible to buy.', 'You finally learned what "terroir" means.'] },
        regatta: { icon: '⛵', name: 'Regatta crew', fee: 1200, social: 11, happy: 6, prestige: 1, needs: 'yacht', desc: 'Racing season on the bay.',
            events: ['Your crew placed second in the summer regatta.', 'You got very sunburned on a very expensive boat.', 'A tech founder on the next boat asked what you do.'] },
        salon: { icon: '🕯️', name: 'Founders\' salon', fee: 2500, social: 8, happy: 4, needs: 'meridian', biz: true, desc: 'Invite-only dinners where deals get whispered.',
            events: ['A dinner guest offered you a piece of their next fund.', 'You heard about an acquisition a week before the news did.', 'Someone at dinner now owes you a favor.'] }
    };

    // What each group does for you beyond the monthly boost (shown on the Life tab).
    D.GROUP_PERKS = {
        dnd: ['🛡️ Bad weeks hurt less: you escape into the campaign', '🧠 Extra happiness if you\'re neurodivergent', '✍️ Writers earn 10% more (worldbuilding practice)'],
        pickleball: ['💪 Fewer sick months (you\'re moving more)', '👴 Retirees share free money advice now and then'],
        knitting: ['🧵 Torn clothes? You mend them yourself instead of paying', '🧠 Extra happiness if you\'re neurodivergent'],
        book: ['💬 Fights with your partner go better (you talk things through)', '✍️ Writers earn 15% more'],
        potluck: ['🔑 Neighbors keep a spare key and watch your place', '🛒 Leftovers: groceries cost a bit less'],
        run: ['🚶 Walks are much more relaxing (+4 happiness each)', '💪 Fewer sick months'],
        trivia: ['💡 Quick thinking: better odds when you look for a new job', '🍻 Your team sometimes wins a bar tab'],
        choir: ['🎤 Confident speaker: a better shot at promotions', '🎄 A big boost every December concert'],
        center: ['🏳️‍🌈 Chosen family: a big happiness boost if you\'re queer', '🤝 As an ally you\'re welcome too, a smaller boost, plus full if someone you love is queer', '🧡 Your queer kids are happier when you\'re involved', '🫂 Support when the world is cruel'],
        volunteer: ['🎩 A little prestige every month', '📝 Glowing references help you get hired', '🧒 Your kids come along and are happier'],
        golf: ['💼 Job leads from people who sign checks', '🤝 Executives notice you: better raise odds'],
        tasting: ['📈 Collectors talk markets: occasional investment tips', '🍷 Rare-bottle allocations you can resell'],
        regatta: ['🧭 Founders and funds sail next to you: easier startup fundraising', '🎩 Prestige from a very visible hobby'],
        salon: ['🕯️ Deal flow: discounted businesses offered to you first', '🚀 Much better odds when your startup pitches or seeks angels', '🧑‍💼 Advisors sometimes give your startup a boost', '🤫 Early whispers of acquisitions (stock tips)']
    };

    // A fictional supremacist group with a chapter for every background. It isn't about any one race:
    // it tells every member their own group is better than everyone else's, and it makes everyone in it miserable.
    D.HATE_GROUP = { icon: '🚩', name: 'The Heritage League', fee: 50 };

    // A fictional high-control group. Courses cost more at every level, and the next one always promises to fix things.
    D.CULT = {
        icon: '🔆', name: 'The Luminous Path',
        levels: ['Seeker', 'Initiate', 'Adept', 'Illuminate', 'Radiant', 'Ascended'],
        course: (lvl) => 300 * Math.pow(3, lvl), // 300, 900, 2.7k, 8.1k, 24.3k
        tithe: 0.1
    };
})(window.BG = window.BG || {});
