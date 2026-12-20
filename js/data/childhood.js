/* Data for playing a life from birth: birth families, childhood actions by age, teen jobs,
   competitions, colleges, scholarships, majors, campus life. */
(function (BG) {
    const D = BG.data;

    // Starting tax bracket of your birth (or adoptive) family. weight = how common.
    D.FAMILY_BRACKETS = {
        poverty: { icon: '🏚️', name: 'Struggling', weight: 13, income: [1400, 2400], savings: [0, 500], debt: [2000, 15000], home: 'a cramped apartment', degree: 0.1 },
        working: { icon: '🏘️', name: 'Working class', weight: 25, income: [2800, 4500], savings: [500, 5000], debt: [5000, 25000], home: 'a rented duplex', degree: 0.25 },
        middle: { icon: '🏡', name: 'Middle class', weight: 30, income: [5000, 8500], savings: [5000, 40000], debt: [10000, 60000], home: 'a house in the suburbs', degree: 0.55 },
        upper: { icon: '🏠', name: 'Upper-middle class', weight: 20, income: [10000, 18000], savings: [40000, 250000], debt: [20000, 150000], home: 'a big house in a good school district', degree: 0.85 },
        wealthy: { icon: '🏛️', name: 'Wealthy', weight: 9, income: [25000, 60000], savings: [500000, 5000000], debt: [0, 500000], home: 'a large estate', degree: 0.95 },
        dynasty: { icon: '👑', name: 'Old money', weight: 3, income: [120000, 400000], savings: [20000000, 300000000], debt: [0, 0], home: 'a mansion with a staff', degree: 1 }
    };
    D.PARENT_JOBS = {
        poverty: ['Cashier', 'Home health aide', 'Dishwasher', 'Warehouse picker', 'Between jobs'],
        working: ['Truck driver', 'Electrician', 'Nursing assistant', 'Mechanic', 'Retail manager', 'Line cook'],
        middle: ['Teacher', 'Nurse', 'Accountant', 'Police officer', 'IT support', 'Pharmacist'],
        upper: ['Software engineer', 'Dentist', 'Engineer', 'Marketing director', 'Lawyer'],
        wealthy: ['Surgeon', 'Partner at a law firm', 'Company VP', 'Real estate developer', 'Hedge fund manager'],
        dynasty: ['Heir to the family fortune', 'Chair of the family company', 'Philanthropist', 'Private equity founder']
    };
    D.GAUGES = {
        love: { icon: '💗', name: 'Love', lo: 'Cold, distant', hi: 'Warm, devoted' },
        generosity: { icon: '🎁', name: 'Generosity', lo: 'Tight-fisted', hi: 'Gives anything you ask' },
        strictness: { icon: '📏', name: 'Strictness', lo: 'Anything goes', hi: 'Very strict' },
        stability: { icon: '💍', name: 'Marriage stability', lo: 'On the rocks', hi: 'Rock solid' },
        reputation: { icon: '🗞️', name: 'Family reputation', lo: 'Infamous', hi: 'Beloved' }
    };

    // Childhood actions. Each uses one of your monthly "moves". age = [min, max].
    D.CHILD_MOVES = 3;
    D.CHILD_ACTIONS = [
        // Baby & toddler: your needs and wants, your parents respond.
        { id: 'crawl', icon: '🐛', label: 'Practice crawling', age: [0, 1], kind: 'milestone', milestone: 'crawl' },
        { id: 'walk', icon: '🚶', label: 'Practice walking', age: [1, 2], kind: 'milestone', milestone: 'walk', needs: 'crawl' },
        { id: 'words', icon: '🗣️', label: 'Babble your first words', age: [0, 2], kind: 'milestone', milestone: 'talk' },
        { id: 'cuddle', icon: '🤗', label: 'Reach for a cuddle', age: [0, 4], kind: 'need' },
        { id: 'cry', icon: '😭', label: 'Cry for a snack', age: [0, 3], kind: 'need' },
        { id: 'read', icon: '📖', label: 'Ask to be read to', age: [1, 7], kind: 'need' },
        { id: 'potty', icon: '🚽', label: 'Potty training', age: [2, 3], kind: 'milestone', milestone: 'potty', needs: 'walk' },
        { id: 'playdate', icon: '🧸', label: 'Ask for a playdate', age: [2, 12], kind: 'want' },
        { id: 'snack', icon: '🍪', label: 'Ask for a snack', age: [3, 12], kind: 'want' },
        { id: 'toy', icon: '🎈', label: 'Beg for a toy', age: [3, 12], kind: 'want', cost: 30 },
        { id: 'tantrum', icon: '💢', label: 'Throw a tantrum', age: [2, 6], kind: 'trouble' },
        { id: 'abc', icon: '🔤', label: 'Learn letters and numbers', age: [3, 6], kind: 'milestone', milestone: 'letters' },
        { id: 'bike', icon: '🚲', label: 'Learn to ride a bike', age: [4, 9], kind: 'milestone', milestone: 'bike' },
        // School age
        { id: 'homework', icon: '✏️', label: 'Ask for homework help', age: [6, 17], kind: 'need' },
        { id: 'study', icon: '📚', label: 'Study hard', age: [6, 22], kind: 'school' },
        { id: 'chores', icon: '🧹', label: 'Do extra chores for cash', age: [6, 17], kind: 'want' },
        { id: 'sleepover', icon: '🏕️', label: 'Ask for a sleepover', age: [7, 15], kind: 'want' },
        { id: 'askmoney', icon: '💵', label: 'Ask your parents for money', age: [6, 30], kind: 'ask' },
        { id: 'allowance', icon: '🪙', label: 'Ask for an allowance', age: [6, 17], kind: 'ask' },
        { id: 'raise', icon: '📈', label: 'Ask for a bigger allowance', age: [6, 17], kind: 'ask' },
        { id: 'talk', icon: '💬', label: 'Talk to your parents', age: [5, 22], kind: 'bond' },
        // Teens
        { id: 'friends', icon: '🛹', label: 'Hang out with friends', age: [11, 22], kind: 'fun' },
        { id: 'sneak', icon: '🌙', label: 'Sneak out to a party', age: [13, 17], kind: 'trouble' },
        { id: 'skip', icon: '🏖️', label: 'Skip school', age: [12, 17], kind: 'trouble' },
        { id: 'permit', icon: '🚗', label: 'Get your driver\'s license', age: [16, 17], kind: 'milestone', milestone: 'license' },
        { id: 'sat', icon: '📝', label: 'Prep for the SAT', age: [15, 17], kind: 'school' },
        { id: 'essay', icon: '✒️', label: 'Work on your college essay', age: [16, 17], kind: 'school' }
    ];
    D.MILESTONES = { crawl: 'Crawled', walk: 'Walked', talk: 'First words', potty: 'Potty trained', letters: 'Letters & numbers', bike: 'Rode a bike', license: 'Driver\'s license' };

    // School extracurriculars and competitions (separate from clubs: these win awards).
    D.EXTRAS = {
        sciencefair: { icon: '🔬', name: 'Science fair', age: 8, skill: 'smarts', season: 'spring' },
        spelling: { icon: '🐝', name: 'Spelling bee', age: 8, skill: 'smarts', season: 'spring' },
        mathcomp: { icon: '➗', name: 'Math olympiad', age: 11, skill: 'smarts', season: 'winter' },
        debate: { icon: '🗣️', name: 'Debate tournament', age: 13, skill: 'social', season: 'winter' },
        modelun: { icon: '🌐', name: 'Model UN', age: 14, skill: 'social', season: 'fall' },
        hackathon: { icon: '💻', name: 'Hackathon', age: 14, skill: 'smarts', season: 'fall' },
        artshow: { icon: '🖼️', name: 'Art competition', age: 8, skill: 'creative', season: 'spring' },
        music: { icon: '🎻', name: 'Music competition', age: 9, skill: 'creative', season: 'winter' },
        sports: { icon: '🏆', name: 'Varsity sports', age: 14, skill: 'athletic', season: 'fall' },
        student: { icon: '🏛️', name: 'Student government', age: 13, skill: 'social', season: 'fall', leadership: true },
        service: { icon: '🤲', name: 'Community service', age: 12, skill: 'social', season: 'any', service: true },
        bizcomp: { icon: '💼', name: 'Business plan competition', age: 14, skill: 'business', season: 'spring' }
    };
    D.MAX_EXTRAS = 3;

    // Teen jobs. hours/week shapes pay and how much it costs your grades.
    D.TEEN_JOBS = {
        carwash: { icon: '🧽', name: 'Car-wash hustle (weekends)', minAge: 12, pay: 120, hours: 6, skill: 'business', desc: 'Buckets, sponges and a cardboard sign.' },
        lawns: { icon: '🌱', name: 'Mowing lawns', minAge: 12, pay: 160, hours: 8, skill: 'drive', desc: 'Your own little business. Neighbors pay cash.' },
        babysit: { icon: '🍼', name: 'Babysitting', minAge: 13, pay: 180, hours: 8, skill: 'social', desc: 'Friday nights with someone else\'s kids.' },
        retail: { icon: '🛍️', name: 'Retail associate', minAge: 16, pay: 600, hours: 15, skill: 'social', desc: 'Folding, restocking, "can I help you find anything?"' },
        fastfood: { icon: '🍔', name: 'Fast food crew', minAge: 15, pay: 550, hours: 15, skill: 'drive', desc: 'Fries, a headset and a free meal every shift.' },
        reception: { icon: '☎️', name: 'Front-desk receptionist', minAge: 16, pay: 650, hours: 15, skill: 'business', desc: 'Phones, calendars and a real office.' },
        towel: { icon: '🧺', name: 'Towel attendant at a gym', minAge: 14, pay: 400, hours: 10, skill: 'athletic', desc: 'Folding towels, free gym access.' },
        tutor: { icon: '📐', name: 'Tutoring younger kids', minAge: 14, pay: 450, hours: 8, skill: 'smarts', needs: { smarts: 55 }, desc: 'Get paid for being smart.' },
        intern: { icon: '🏢', name: 'High-school internship', minAge: 16, pay: 900, hours: 15, skill: 'business', needs: { business: 45 }, intern: true, desc: 'A real company. Needs connections or a nearby college.' }
    };

    // Colleges (fictional). selectivity = how hard to get in (0-1). tuition per year.
    D.COLLEGES = {
        community: { icon: '🏫', name: 'Riverside Community College', selectivity: 0, tuition: 4000, prestige: 0, years: 2, desc: 'Cheap, flexible, open to everyone. Transfer later or start working sooner.' },
        state: { icon: '🎓', name: 'State University', selectivity: 0.3, tuition: 11000, prestige: 1, desc: 'A big public school. Solid degree, huge alumni network.' },
        hbcu: { icon: '🏛️', name: 'Morrow University (HBCU)', selectivity: 0.35, tuition: 14000, prestige: 1.2, desc: 'A historically Black university with a fiercely loyal alumni network. Everyone is welcome.' },
        arts: { icon: '🎨', name: 'Halcyon School of the Arts', selectivity: 0.5, tuition: 38000, prestige: 1.3, needs: 'creative', desc: 'Portfolio-based admissions. A launchpad for artists.' },
        tech: { icon: '⚙️', name: 'Wexford Institute of Technology', selectivity: 0.85, tuition: 55000, prestige: 2.2, needs: 'smarts', desc: 'Brutal workload, brilliant people, top tech jobs.' },
        elite: { icon: '🏰', name: 'Ashbury University', selectivity: 0.92, tuition: 60000, prestige: 2.5, desc: 'Old ivy, old money, open doors everywhere you go.' },
        liberal: { icon: '📜', name: 'Pinecrest College', selectivity: 0.7, tuition: 52000, prestige: 1.6, desc: 'Small classes, professors who know your name.' }
    };
    D.MAX_APPLICATIONS = 5;
    D.APP_FEE = 75;

    // Scholarships. test(s, k) says if you qualify; amount per year.
    D.SCHOLARSHIPS = {
        merit: { name: 'Academic merit scholarship', amount: 12000, why: 'GPA 3.7+' },
        presidential: { name: 'Presidential full-tuition scholarship', amount: 999999, why: 'GPA 3.9+, top test scores and a great essay' },
        athletic: { name: 'Athletic scholarship', amount: 20000, why: 'Strong athlete with a varsity record' },
        arts: { name: 'Fine arts scholarship', amount: 10000, why: 'Creative talent with awards to show' },
        need: { name: 'Need-based grant', amount: 15000, why: 'Your family can\'t cover the cost' },
        firstgen: { name: 'First-generation scholarship', amount: 6000, why: 'First in your family to go to college' },
        heritage: { name: 'Heritage & community scholarship', amount: 5000, why: 'Supports students from underrepresented backgrounds' },
        foster: { name: 'Foster & adoptee scholarship', amount: 8000, why: 'For students who grew up adopted or in foster care' },
        lgbtq: { name: 'Pride Foundation scholarship', amount: 5000, why: 'For LGBTQ+ students' },
        competition: { name: 'Competition winner scholarship', amount: 7000, why: 'Won a regional or national competition' },
        essay: { name: 'Essay contest prize', amount: 4000, why: 'An essay that made the judges cry' },
        service: { name: 'Community service award', amount: 3000, why: 'Hundreds of volunteer hours' },
        leadership: { name: 'Student leadership award', amount: 4000, why: 'Student government or team captain' }
    };

    D.MAJORS = {
        cs: { icon: '💻', name: 'Computer science', salary: 7500, skill: 'smarts', hard: 0.3 },
        business: { icon: '📊', name: 'Business', salary: 5600, skill: 'business', hard: 0.1 },
        nursing: { icon: '🩺', name: 'Nursing', salary: 6200, skill: 'social', hard: 0.25 },
        engineering: { icon: '⚙️', name: 'Engineering', salary: 7200, skill: 'smarts', hard: 0.35 },
        bio: { icon: '🧬', name: 'Biology (pre-med)', salary: 4800, skill: 'smarts', hard: 0.3 },
        econ: { icon: '📈', name: 'Economics', salary: 6000, skill: 'smarts', hard: 0.2 },
        art: { icon: '🎨', name: 'Fine arts', salary: 3300, skill: 'creative', hard: 0.05 },
        film: { icon: '🎬', name: 'Film & media', salary: 3800, skill: 'creative', hard: 0.1 },
        psych: { icon: '🧠', name: 'Psychology', salary: 4000, skill: 'social', hard: 0.1 },
        education: { icon: '🍎', name: 'Education', salary: 3900, skill: 'social', hard: 0.05 },
        kinesiology: { icon: '🏃', name: 'Kinesiology', salary: 4000, skill: 'athletic', hard: 0.1 },
        polisci: { icon: '🏛️', name: 'Political science', salary: 4500, skill: 'social', hard: 0.15 }
    };
    D.CAMPUS_CLUBS = {
        acappella: { icon: '🎤', name: 'A cappella group', skill: 'creative', social: 6 },
        investing: { icon: '📈', name: 'Student investment fund', skill: 'business', social: 3, jobs: 0.1 },
        robotics: { icon: '🤖', name: 'Robotics team', skill: 'smarts', social: 3, jobs: 0.08 },
        newspaper: { icon: '📰', name: 'Student newspaper', skill: 'creative', social: 4 },
        pride: { icon: '🏳️‍🌈', name: 'Queer student union', skill: 'social', social: 7 },
        culture: { icon: '🌍', name: 'Cultural student association', skill: 'social', social: 7 },
        intramural: { icon: '🏐', name: 'Intramural sports', skill: 'athletic', social: 6 },
        startup: { icon: '🚀', name: 'Entrepreneurs club', skill: 'business', social: 4, jobs: 0.06 },
        theater: { icon: '🎭', name: 'Campus theater', skill: 'creative', social: 6 },
        govt: { icon: '🗳️', name: 'Student senate', skill: 'social', social: 4, jobs: 0.05 }
    };
    D.GREEK = {
        frat: { icon: 'ΑΒΓ', name: 'Fraternity', cost: 250, desc: 'Brotherhood, parties, and a network that hires its own.' },
        sorority: { icon: 'ΔΕΖ', name: 'Sorority', cost: 300, desc: 'Sisterhood, formals, philanthropy, and lifelong connections.' },
        coed: { icon: 'ΣΩ', name: 'Co-ed service fraternity', cost: 120, desc: 'Open to every gender. Service projects and a tight crew.' }
    };
    D.CAMPUS_JOBS = {
        library: { icon: '📚', name: 'Library desk', pay: 600, hours: 10 },
        dining: { icon: '🍽️', name: 'Dining hall', pay: 700, hours: 12 },
        ra: { icon: '🗝️', name: 'Resident assistant (free housing)', pay: 900, hours: 15, needs: { social: 50 } },
        lab: { icon: '🧪', name: 'Research lab assistant', pay: 800, hours: 10, needs: { smarts: 60 }, jobs: 0.08 },
        barista: { icon: '☕', name: 'Campus coffee shop', pay: 650, hours: 12 },
        tutor: { icon: '📐', name: 'Peer tutor', pay: 750, hours: 8, needs: { smarts: 55 } }
    };
})(window.BG = window.BG || {});
