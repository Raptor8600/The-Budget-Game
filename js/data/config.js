/* Game balance and catalog data. Change numbers here, not in the systems. */
(function (BG) {
    const D = BG.data = BG.data || {};

    D.VERSION = '2.1';
    D.START_AGE = 22;
    D.LEGEND_MONTH = 924; // Age 99

    // Goals are fixed for the whole life (no drift from debt or expenses).
    D.MODES = {
        easy: { label: 'Easy', difficulty: 1, goal: 150000, cash: 5000, income: 4500, color: 'var(--good)' },
        medium: { label: 'Medium', difficulty: 2, goal: 250000, cash: 1000, income: 2500, color: 'var(--warn)' },
        hard: { label: 'Hard', difficulty: 3, goal: 500000, cash: 500, income: 1800, color: 'var(--bad)' },
        infinite: { label: 'Infinite', difficulty: 3, goal: null, cash: 200, income: 1800, color: 'var(--accent)' }
    };
    D.WIN_HAPPINESS = 75;

    D.GENDERS = ['Male', 'Female', 'Trans FTM', 'Trans MTF', 'Nonbinary'];
    D.SEXUALITIES = ['Straight', 'Gay', 'Bi'];

    // Monthly periodic savings rates (compounded monthly into savings).
    // Not APR or APY directly: e.g. 0.50%/mo = 6.00% nominal APR and ~6.17% effective APY ((1 + r)^12 - 1).
    D.BANKS = {
        alphatrust: { name: 'TrustOne Bank', rate: 0.001, min: 0 },
        globallink: { name: 'GlobalLink', rate: 0.0025, min: 0 },
        deltasecure: { name: 'DeltaSecure', rate: 0.005, min: 1000 }
    };

    D.LIFESTYLES = {
        budget: { label: 'Budget', costMult: 0.7, decay: 5, famDecay: 3, sick: 0.05, desc: 'Costs -30%, happiness fades faster, more sickness' },
        balanced: { label: 'Balanced', costMult: 1, decay: 0, famDecay: 0, sick: 0, desc: 'Standard costs' },
        lavish: { label: 'Lavish', costMult: 1.5, decay: -5, famDecay: -2, sick: -0.02, desc: 'Costs +50%, happiness fades slower' }
    };

    D.COSTS = {
        rent: 800, food: 400, fun: 100,
        commute: { onsite: [200, 50], hybrid: [100, 25], remote: [0, 0] }, // [no car, with car]
        petFood: 40, petInsurance: 15, child: 800, medication: 150, manager: 500,
        passiveIncome: 200, passiveThreshold: 30000,
        partnerContribution: 600, ambitiousBonus: 300
    };

    // Career upgrades. flat = +$/mo salary, mult = salary multiplier, raise = extra monthly raise chance,
    // offers = extra job offers when hunting, tier = better offers, decay = change to monthly happiness decay.
    D.UPGRADES = {
        course: { icon: '🎓', name: 'Certification', cost: 2000, flat: 300, offers: 0, tier: 0.15, desc: '+$300/mo salary, better job offers' },
        language: { icon: '🗣️', name: 'Second Language', cost: 1200, flat: 150, desc: '+$150/mo salary (bilingual pay)' },
        speaking: { icon: '🎤', name: 'Public Speaking Course', cost: 800, raise: 0.1, desc: '+10% chance of a raise each month' },
        wardrobe: { icon: '👔', name: 'Professional Wardrobe', cost: 1000, raise: 0.05, happyNow: 5, desc: '+5% raise chance, +5 happiness now' },
        network: { icon: '🤝', name: 'Networking Membership', cost: 1500, offers: 1, desc: '+1 job offer whenever you job hunt' },
        car: { icon: '🚗', name: 'Reliable Car', cost: 5000, desc: 'Cheaper commute, no flat tires' },
        bed: { icon: '🛌', name: 'Luxury Bed', cost: 1200, happyNow: 10, decay: -2, desc: '+10 happiness now, -2 happiness decay' },
        remote: { icon: '🖥️', name: 'Remote Setup', cost: 3000, flat: 200, desc: '+$200/mo efficiency bonus' },
        bootcamp: { icon: '👩‍💻', name: 'Coding Bootcamp', cost: 4000, flat: 500, desc: '+$500/mo salary from new skills' },
        license: { icon: '📋', name: 'Professional License', cost: 6000, mult: 1.15, requires: 'course', desc: '+15% salary (needs Certification)' },
        leadership: { icon: '🧭', name: 'Leadership Coaching', cost: 8000, raise: 0.1, tier: 0.3, desc: 'Much better job offers, +10% raise chance' },
        mba: { icon: '📜', name: 'Executive MBA', cost: 10000, mult: 1.25, desc: '+25% salary' },
        mansion: { icon: '🏰', name: 'Smart Home', cost: 15000, decay: -8, desc: '-8 happiness decay' },
        phd: { icon: '🧪', name: 'Doctorate', cost: 40000, mult: 1.3, decay: 1, requires: 'mba', desc: '+30% salary, a little more stress (needs MBA)' }
    };

    D.BUSINESSES = {
        gig: { icon: '🛠️', name: 'Gig Work Agency', cost: 500, rev: 100, maint: 50, sector: 'services' },
        vending: { icon: '🥤', name: 'Vending Machines', cost: 1200, rev: 170, maint: 60, sector: 'food' },
        coffee: { icon: '☕', name: 'Coffee Cart', cost: 2000, rev: 280, maint: 100, sector: 'food' },
        saas: { icon: '💻', name: 'SaaS Side Project', cost: 5000, rev: 640, maint: 200, sector: 'tech' },
        foodtruck: { icon: '🚚', name: 'Food Truck', cost: 8000, rev: 1080, maint: 400, sector: 'food' },
        grooming: { icon: '🐩', name: 'Dog Grooming Studio', cost: 9000, rev: 1210, maint: 450, sector: 'services' },
        tech: { icon: '🚀', name: 'Tech Consultancy', cost: 10000, rev: 1330, maint: 500, sector: 'tech' },
        bakery: { icon: '🥐', name: 'Bakery', cost: 12000, rev: 1590, maint: 600, sector: 'food' },
        laundromat: { icon: '🧺', name: 'Laundromat', cost: 15000, rev: 1820, maint: 600, sector: 'services' },
        salon: { icon: '💇', name: 'Hair & Nail Salon', cost: 18000, rev: 2240, maint: 800, sector: 'services' },
        retail: { icon: '🏪', name: 'Retail Shop', cost: 20000, rev: 2590, maint: 1000, sector: 'retail' },
        carwash: { icon: '🚿', name: 'Car Wash', cost: 30000, rev: 3620, maint: 1300, sector: 'services' },
        gym: { icon: '🏋️', name: 'Boutique Gym', cost: 40000, rev: 4830, maint: 1800, sector: 'leisure' },
        daycare: { icon: '🧸', name: 'Daycare Center', cost: 55000, rev: 6560, maint: 2500, sector: 'services' },
        realestate: { icon: '🏢', name: 'Real Estate Portfolio', cost: 100000, rev: 10060, maint: 3000, sector: 'property' },
        franchise: { icon: '🍔', name: 'Burger Franchise', cost: 250000, rev: 25370, maint: 9000, sector: 'food' },
        storage: { icon: '📦', name: 'Self-Storage Facility', cost: 400000, rev: 34150, maint: 9000, sector: 'property' },
        hotel: { icon: '🏨', name: 'Boutique Hotel', cost: 1000000, rev: 87790, maint: 30000, sector: 'leisure' },
        studio: { icon: '🎬', name: 'Film Studio', cost: 2500000, rev: 201750, maint: 70000, sector: 'leisure' },
        team: { icon: '🏟️', name: 'Minor-League Sports Team', cost: 10000000, rev: 700000, maint: 250000, sector: 'leisure' }
    };
    D.MANAGER_HIRE = 2500; // legacy saves only

    // Business sectors, hit by economic news.
    D.BIZ_SECTORS = {
        food: { icon: '🍽️', name: 'Food & drink' }, retail: { icon: '🛍️', name: 'Retail' }, services: { icon: '🧰', name: 'Local services' },
        property: { icon: '🏘️', name: 'Property' }, tech: { icon: '💻', name: 'Tech' }, leisure: { icon: '🎟️', name: 'Leisure & entertainment' }
    };
    // Each size tier needs its own CEO. Pay = salary + a cut of that tier's revenue.
    D.BIZ_TIERS = [
        { id: 'micro', name: 'Micro (up to $2k)', max: 2000, hire: 400, salary: 100, cut: 0.05 },
        { id: 'small', name: 'Small (up to $20k)', max: 20000, hire: 2500, salary: 600, cut: 0.06 },
        { id: 'mid', name: 'Mid-size (up to $250k)', max: 250000, hire: 15000, salary: 3500, cut: 0.07 },
        { id: 'large', name: 'Large ($400k+)', max: Infinity, hire: 120000, salary: 18000, cut: 0.08 }
    ];
    D.CEO_NAMES = ['Priya Nair', 'Tom Becker', 'Lucía Ortega', 'Kwame Asante', 'Hannah Weiss', 'Jun Park', 'Rosa Delgado', 'Ibrahim Saleh', 'Megan Doyle', 'Arjun Mehta', 'Chloe Martin', 'Dev Okafor'];
    // Economic news. sector 'all' hits everything. hit = health change; mult/months = revenue change for a while.
    D.BIZ_NEWS = [
        { sector: 'food', title: '☕ Commodity prices spike', text: 'Coffee, flour and beef costs jumped overnight.', hit: -25, mult: 0.8, months: 3 },
        { sector: 'food', title: '🦠 Food-safety scare', text: 'A viral contamination story has people avoiding eating out.', hit: -35, mult: 0.7, months: 2 },
        { sector: 'food', title: '🍔 Foodie boom', text: 'A new food show has everyone trying local spots.', hit: 10, mult: 1.3, months: 3 },
        { sector: 'retail', title: '📦 Online giant undercuts everyone', text: 'Same-day delivery is crushing small shops.', hit: -30, mult: 0.75, months: 4 },
        { sector: 'retail', title: '🚢 Tariffs on imports', text: 'Shelf prices are up and shoppers are pulling back.', hit: -20, mult: 0.85, months: 3 },
        { sector: 'retail', title: '🛍️ Shop-local movement', text: 'Neighbors are proudly buying local.', hit: 10, mult: 1.25, months: 3 },
        { sector: 'services', title: '💼 Minimum wage hike', text: 'Labor costs rose across local services.', hit: -15, mult: 0.9, months: 4 },
        { sector: 'services', title: '🏘️ Suburban boom', text: 'New families moving in need everything.', hit: 10, mult: 1.2, months: 4 },
        { sector: 'property', title: '🏦 Interest rates jump', text: 'Property values and refinancing took a hit.', hit: -25, mult: 0.85, months: 5 },
        { sector: 'property', title: '🌪️ Insurance premiums soar', text: 'Storm season pushed property insurance through the roof.', hit: -20, mult: 0.9, months: 3 },
        { sector: 'property', title: '🏗️ Housing shortage', text: 'Rents and occupancy are climbing.', hit: 5, mult: 1.25, months: 6 },
        { sector: 'tech', title: '🤖 AI makes it free', text: 'A big AI release does what your product does, for free.', hit: -40, mult: 0.6, months: 4 },
        { sector: 'tech', title: '☁️ Cloud bill shock', text: 'Your hosting provider tripled its prices.', hit: -15, mult: 0.85, months: 2 },
        { sector: 'tech', title: '🚀 Tech spending surge', text: 'Companies are throwing money at software.', hit: 10, mult: 1.35, months: 3 },
        { sector: 'leisure', title: '✈️ Tourism slump', text: 'Travel dried up after bad headlines.', hit: -30, mult: 0.75, months: 4 },
        { sector: 'leisure', title: '🎉 Experience economy', text: 'People are spending on fun, not things.', hit: 10, mult: 1.3, months: 3 },
        { sector: 'all', title: '📉 Recession fears', text: 'Consumers are tightening their belts everywhere.', hit: -20, mult: 0.85, months: 4, econ: -1 },
        { sector: 'all', title: '🏭 Supply-chain crunch', text: 'Shipping delays are hitting every kind of business.', hit: -15, mult: 0.9, months: 3 },
        { sector: 'all', title: '📈 Consumer spending boom', text: 'Wallets are open and everyone is buying.', hit: 5, mult: 1.15, months: 3, econ: 1 }
    ];

    D.LOANS = {
        shark: { amount: 10000, rate: 0.15, term: 1 },
        bankAmounts: [2000, 5000, 10000],
        bankTerms: { 3: 0.02, 6: 0.015, 12: 0.01 },
        bankStepUp: 0.005 // +0.5%/mo for every bank loan already open
    };

    D.MAX_CHILDREN = 3;

    D.ACHIEVEMENTS = [
        { id: 'first-love', icon: '❤️', title: 'Your First Love', desc: 'Start a relationship.' },
        { id: 'bachelor', icon: '🤵', title: 'Bachelor/ette', desc: 'Win the game without ever dating.' },
        { id: 'happy-family', icon: '👨‍👩‍👧‍👦', title: 'Happy Family', desc: 'Have 3 children and at least 2 pets.' },
        { id: 'heartbreaker', icon: '💔', title: 'Heartbreaker', desc: 'Break up with 2 different partners.' },
        { id: 'co-parenting', icon: '🤝', title: 'Co-Parenting', desc: 'Divorce while having children.' },
        { id: 'single-parent', icon: '💪', title: 'Who needs a partner?', desc: 'Adopt a child while single.' },
        { id: 'bad-pet-owner', icon: '😢', title: 'How could you?', desc: 'Give up a pet.' },
        { id: 'rainbow-bridge', icon: '🌈', title: 'Over the Rainbow Bridge', desc: 'A pet lived a long, full life with you, all the way to old age.' },
        { id: 'legendary', icon: '🌟', title: 'Immortal Legend', desc: 'Reach age 99 (Month 924).' },
        { id: 'penny-pincher', icon: '🪙', title: 'Penny Pincher', desc: 'Save $10k in your first 12 months.' },
        { id: 'wolf', icon: '🐺', title: 'Wolf of Main Street', desc: 'Reach $1M in net worth.' },
        { id: 'entrepreneur', icon: '🏢', title: 'Serial Entrepreneur', desc: 'Own 3 businesses at once.' },
        { id: 'cheat-used', icon: '🎃', title: 'Cheater, Cheater...', desc: 'Use the cheat console at least once.' },
        { id: 'first-pet', icon: '🐕', title: 'First Best Friend', desc: 'Adopt your first pet.' },
        { id: 'pet-sanctuary', icon: '🏘️', title: 'Animal Sanctuary', desc: 'Adopt more than 10 pets in one life.' },
        { id: 'noahs-ark', icon: '🚢', title: "Noah's Ark", desc: 'Adopt more than 50 pets in one life.' },
        { id: 'intervention', icon: '🛋️', title: 'The Intervention', desc: 'Adopt 100 pets in one life.' },
        { id: 'fired', icon: '🔥', title: "You're Fired!", desc: 'Get terminated from your job.' },
        { id: 'risk-taker', icon: '🎲', title: 'Risk Taker', desc: 'Quit your job to find something better.' },
        { id: 'job-hopper', icon: '🏃', title: 'Job Hopper', desc: 'Change jobs more than 5 times in one life.' },
        { id: 'tycoon', icon: '🏛️', title: 'The Monopolist', desc: 'Own every business and career upgrade.' },
        { id: 'delegator', icon: '👔', title: 'The Boss', desc: 'Hire a CEO to run some of your businesses.' },
        { id: 'jackpot', icon: '🎰', title: 'Jackpot Winner', desc: 'Win the Mega Millions lottery.' },
        { id: 'forever', icon: '🏚️', title: 'Forever?', desc: 'Go through your first divorce.' },
        { id: 'divorce', icon: '⚖️', title: 'The Big D', desc: 'Get divorced 5 times.' },
        { id: 'diamond-hands', icon: '💎', title: 'Diamond Hands', desc: 'Realize over $1,000,000 profit in a single stock sale.' },
        { id: 'neurospicy', icon: '🧠', title: 'Gotta Collect Them All', desc: 'Get diagnosed with both ADHD and Autism.' },
        { id: 'still-here', icon: '⌚', title: "You're still here?", desc: 'Play one life for over 8 hours.' },
        { id: 'pride-star', icon: '🤩', title: 'Starstruck', desc: 'Meet a celebrity at a Pride Parade.' },
        { id: 'bond-tycoon', icon: '🤵', title: 'Bond Tycoon', desc: 'Hold over $50,000 in bonds.' },
        { id: 'victory-easy', icon: '🥉', title: 'Life is Easy', desc: 'Beat the game on Easy.' },
        { id: 'victory-medium', icon: '🥈', title: 'Middle of the Road', desc: 'Beat the game on Medium.' },
        { id: 'victory-hard', icon: '🥇', title: 'Budget Master', desc: 'Beat the game on Hard.' },
        { id: 'perfect-hard', icon: '🌈', title: 'Pure Joy', desc: 'Win on Hard with 100% happiness.' },
        { id: 'going-steady', icon: '💑', title: 'Going Steady', desc: 'Make it official with someone from the dating app.' },
        { id: 'founder-exit', icon: '🦄', title: 'The Exit', desc: 'Sell a company you founded.' },
        { id: 'family-business', icon: '🏡', title: 'Family Business', desc: 'Turn an established company into a family business.' },
        { id: 'family-firm', icon: '👨‍👧', title: 'And Daughters (and Sons)', desc: 'Have a grown kid join your startup.' },
        { id: 'heir', icon: '👑', title: 'The Heir', desc: 'Hand a company to one of your kids to run.' },
        { id: 'empire', icon: '🏰', title: 'Empire', desc: 'Hold 3 established companies at once.' },
        { id: 'dealmaker', icon: '🐋', title: 'Dealmaker', desc: 'Complete a merger or acquisition.' },
        { id: 'star-kid', icon: '🌟', title: 'Set Up for Success', desc: 'A kid launches into adulthood as a rising star.' },
        { id: 'burnout', icon: '🔥', title: 'Running on Empty', desc: 'Burn out from stress.' },
        { id: 'zen', icon: '🧘', title: 'Rich and Relaxed', desc: 'Keep stress very low with a $1M+ net worth.' },
        { id: 'grandparent', icon: '👵', title: 'Grandparent', desc: 'One of your kids has a baby.' },
        { id: 'grand-dynasty', icon: '🌳', title: 'Full House', desc: 'Have 5 grandkids.' },
        { id: 'true-self', icon: '🏳️‍⚧️', title: 'True Self', desc: 'Get gender-affirming surgery.' },
        { id: 'self-discovery', icon: '🔍', title: 'Know Thyself', desc: 'Discover a personality trait through how you live.' },
        { id: 'dream-come-true', icon: '🌠', title: 'Dream Come True', desc: 'Reach your core aspiration.' },
        { id: 'gene-lab', icon: '🧬', title: 'Playing God', desc: 'Buy your own genetics company.' },
        { id: 'private-army', icon: '🪖', title: 'Commander in Chief (of One)', desc: 'Hire a private military force.' },
        { id: 'professional', icon: '🩺', title: 'Licensed Professional', desc: 'Start a career as a cop, firefighter, nurse, doctor, lawyer, accountant, designer or engineer.' },
        { id: 'top-of-field', icon: '🥇', title: 'Top of the Field', desc: 'Reach the highest rung of a professional ladder.' },
        { id: 'elected', icon: '🗳️', title: 'Elected', desc: 'Win an election.' },
        { id: 'president', icon: '🇺🇸', title: 'Mr. or Madam President', desc: 'Become president.' },
        { id: 'lawmaker', icon: '📜', title: 'Lawmaker', desc: 'Get a law passed.' },
        { id: 'astronaut', icon: '🛰️', title: 'Tourist in Orbit', desc: 'Buy a private spaceflight.' },
        { id: 'trophy-asset', icon: '🏝️', title: 'Billionaire Toys', desc: 'Buy an island, a yacht, a team or a media empire.' },
        { id: 'found-family', icon: '🫶', title: 'Found Family', desc: 'Get adopted, as a kid or as an adult.' },
        { id: 'national-champ', icon: '🏆', title: 'National Champion', desc: 'Win a national competition as a kid.' },
        { id: 'college-bound', icon: '🎒', title: 'College Bound', desc: 'Enroll in college.' },
        { id: 'intern', icon: '💼', title: 'Summer Intern', desc: 'Land an internship in college.' },
        { id: 'graduate', icon: '🎓', title: 'Graduate', desc: 'Earn a college degree.' },
        { id: 'next-generation', icon: '🌳', title: 'The Next Generation', desc: 'Continue as your heir after your character dies of old age.' },
        { id: 'philanthropist', icon: '🎗️', title: 'Philanthropist', desc: 'Put your name on something you paid for.' },
        { id: 'famous', icon: '🌟', title: 'Household Name', desc: 'Reach 80 fame.' },
        { id: 'high-society', icon: '🥂', title: 'High Society', desc: 'Join an exclusive club.' },
        { id: 'proud-parent', icon: '🏳️‍🌈', title: 'Proud Parent', desc: 'Support your kid when they come out.' },
        { id: 'ghosted', icon: '👻', title: 'Left on Read', desc: 'Ask out a match and get ignored.' },
        { id: 'swipe-king', icon: '🔥', title: 'Swipe Royalty', desc: 'Get 10 matches in one life.' },
        { id: 'bold-move', icon: '😎', title: 'Bold Move', desc: 'Ask someone to go steady on the 2nd date, and hear yes.' },
        { id: 'waited-too-long', icon: '⏳', title: 'Read the Room', desc: 'Lose a partner because you never asked.' },
        { id: 'job-coach', icon: '📣', title: 'Hype Partner', desc: 'Help your partner land a better job.' },
        { id: 'nagger', icon: '🙄', title: 'Have You Considered...', desc: 'Start 3 fights about your partner\'s job.' },
        { id: 'glow-up', icon: '💅', title: 'Glow Up', desc: 'Hair, nails and a massage in the same month.' },
        { id: 'new-name', icon: '🏷️', title: 'Who\'s a Good... Biscuit?', desc: 'Rename a pet.' },
        { id: 'jet-set', icon: '🗺️', title: 'Jet-Set Family', desc: 'Take the family on a trip abroad.' },
        { id: 'soccer-parent', icon: '🚐', title: 'Chauffeur', desc: 'Have 2+ kids in clubs at the same time.' },
        { id: 'village', icon: '🧩', title: 'It Takes a Village', desc: 'Get support for a child\'s diagnosis.' },
        { id: 'bargain', icon: '🏷️', title: 'Bargain Hunter', desc: 'Buy a discounted business.' },
        { id: 'empire', icon: '🌆', title: 'Business Empire', desc: 'Own 10 businesses at once.' },
        { id: 'dr', icon: '🧪', title: 'Dr. You', desc: 'Earn a Doctorate.' },
        { id: 'diversified', icon: '🥧', title: 'Diversified', desc: 'Own every sector fund at once.' },
        { id: 'stock-picker', icon: '🎯', title: 'Stock Picker', desc: 'Own 5 individual stocks at once.' },
        { id: 'accredited', icon: '🏦', title: 'Accredited Investor', desc: 'Invest in a private fund.' },
        { id: 'buy-borrow-die', icon: '♾️', title: 'Buy, Borrow, Die', desc: 'Borrow against your shares instead of selling them.' },
        { id: 'loophole', icon: '🕳️', title: 'Loophole', desc: 'Owe nothing at tax season while worth $1M+.' },
        { id: 'ramen', icon: '🍜', title: 'Ramen Profitable', desc: 'Pay yourself $0 for 6 months as a founder.' },
        { id: 'series-a', icon: '📝', title: 'Series A', desc: 'Close a Series A round.' },
        { id: 'unicorn-exit', icon: '🦄', title: 'Unicorn Rider', desc: 'Walk away with $100M+ from selling your company.' },
        { id: 'bench', icon: '🪑', title: 'Bench Warmer', desc: 'Dedicate a park bench.' },
        { id: 'stadium', icon: '🏟️', title: 'Name in Lights', desc: 'Put your name on a stadium.' },
        { id: 'pledger', icon: '✍️', title: 'The Pledge', desc: 'Pledge to give away half or more of your fortune.' },
        { id: 'old-money', icon: '🎩', title: 'Old Money', desc: 'Reach 75 prestige.' },
        { id: 'viral', icon: '📈', title: 'Gone Viral', desc: 'Go viral as an influencer or musician.' },
        { id: 'big-break', icon: '🎬', title: 'Big Break', desc: 'Book a series regular or blockbuster role.' },
        { id: 'published', icon: '📚', title: 'Published Author', desc: 'Get a book deal.' },
        { id: 'starving-artist', icon: '🥫', title: 'Starving Artist', desc: 'Go overdrawn as a full-time creative.' },
        { id: 'paid-for', icon: '💸', title: 'Famous for Being Rich', desc: 'Buy some fame.' },
        { id: 'gym-rat', icon: '💪', title: 'Gym Rat', desc: 'Keep a gym membership for a year.' },
        { id: 'social-butterfly', icon: '🦋', title: 'Social Butterfly', desc: 'Belong to 3 groups at once.' },
        { id: 'nat-20', icon: '🎲', title: 'Natural 20', desc: 'Join a D&D campaign.' },
        { id: 'walked-away', icon: '🚪', title: 'Walked Away', desc: 'Leave the Heritage League. Good.' },
        { id: 'deprogrammed', icon: '🔓', title: 'Deprogrammed', desc: 'Get out of the Luminous Path.' },
        { id: 'ascended', icon: '🔆', title: 'Fully Ascended (and Fully Broke)', desc: 'Buy every course the Luminous Path sells.' },
        { id: 'c-suite', icon: '🏛️', title: 'C-Suite', desc: 'Have a CEO for every business tier you own (at least 3 tiers).' },
        { id: 'went-under', icon: '🪦', title: 'Went Under', desc: 'Lose a business to bad times.' },
        { id: 'delegated-wealth', icon: '🧑‍💼', title: 'Have Your People Call My People', desc: 'Hire a wealth manager.' },
        { id: 'family-office', icon: '🏰', title: 'Family Office', desc: 'Reach the Family Office banking tier.' },
        { id: 'seanie-dew', icon: '👑', title: 'Who are you, Seanie Dew?', desc: 'Unlock every other achievement.' }
    ];

    D.TIPS = [
        'Build an <strong>Emergency Fund</strong> of at least $1,000 in savings before making risky investments.',
        "The stock market's <strong>Sentiment</strong> hints at next month's direction, while <strong>Valuation</strong> shows where the price sits in its recent range.",
        'When <strong>Valuation</strong> is low (Oversold), it is often a good time to buy. When high (Overbought), consider selling.',
        'Avoid taking on too much debt! Loan interest is added to what you owe every month.',
        'You win once your <strong>net worth</strong> (after debt) reaches the goal <em>and</em> your happiness is 75% or higher.',
        'Your <strong>Lifestyle</strong> changes rent, groceries and how fast happiness fades. Budget saves money but wears you down.',
        'Career upgrades like <strong>Certification</strong> and <strong>MBA</strong> raise your salary for the rest of your life.',
        'Businesses lose 10% health a month unless you fix them or hire a CEO for their size tier. Revenue scales with health, and a business at 0% can go under.',
        'Economic news hits whole sectors. Owning businesses in different sectors spreads the risk.',
        'Relationships need attention. Partner satisfaction slowly drops every month.',
        'Children and pets add monthly costs. Check the <strong>This Month</strong> panel before you adopt.',
        'Bank loans need savings worth at least 30% of your net worth. Loan sharks need nothing but your fear.',
        'The <strong>Job Market</strong> follows the economy. Quit and job-hunt when it is hot (70+).',
        'Married with merged finances? Your spouse chips in to the household budget every month.',
        'Negative net worth caps your happiness at 20% until you are solvent again.',
        'High stock <strong>Volume</strong> means bigger price swings this month.',
        'Every 12 months the tax office comes knocking with a bill or a refund.',
        'The <strong>Smart Home</strong> and <strong>Luxury Bed</strong> slow how fast your happiness fades.',
        'Unemployed? A <strong>Certification</strong> raises your chance of getting job offers.',
        'Overdue shark loans hurt your happiness. Overdue bank loans get garnished from your cash.',
        'A $1,500 doctor checkup protects the whole household from sickness for 6 months.',
        'Pet Insurance ($15/pet) is much cheaper than a $450 emergency vet bill! 🐾',
        'DeltaSecure pays the best interest, but only if you keep $1,000+ in savings.',
        '<strong>Bond yields</strong> rise when the economy is weak. Bonds count toward your net worth at face value.',
        'Corporate bonds pay more but can default. Government bonds are safe but pay less.',
        '<strong>Hyperfixation</strong> (ADHD) can bring big productivity boosts, but your social satisfaction pays for it.',
        'Your <strong>Social Satisfaction</strong> rises when you hang out, and fades faster for autistic folks.',
        'A healthy <strong>Economy</strong> keeps inflation low and bonds safe. Watch the meter!',
        'Undiagnosed conditions come with hidden penalties. A doctor checkup can diagnose them.',
        'Infinite Mode has no money goal. Survive and thrive until age 99!',
        'On the dating app, read the profile! Pick date ideas that match their interests.',
        'Some people hope <strong>you</strong> will ask them to go steady or propose. Wait too long and they lose interest.',
        'Founders choose their own salary. A lower salary means less income tax, and you can borrow against your shares instead.',
        'Loans are not income, so they are not taxed. That is why the very rich "buy, borrow, die".',
        'Donations are tax-deductible (up to 60% of your income) and build <strong>prestige</strong>.',
        'Money makes money: bigger net worth unlocks private banking, private funds and invitations to exclusive clubs.',
        'Fame and prestige are different: fame comes from your art, prestige from your wealth and generosity.'
    ];

    D.NAMES = {
        partner: ['Alex', 'Sam', 'Jordan', 'Taylor', 'Casey', 'Riley', 'Jamie', 'Morgan', 'Quinn', 'Avery', 'Blake', 'Charlie', 'Dakota', 'Reese', 'Skyler'],
        child: ['Emma', 'Liam', 'Olivia', 'Noah', 'Ava', 'Elijah', 'Sophia', 'Lucas', 'Mia', 'Mason', 'Isabella', 'Ethan', 'Charlotte', 'Logan', 'Amelia', 'Jackson', 'Harper', 'Aiden', 'Evelyn', 'James', 'Oliver', 'Benjamin', 'Alexander', 'Henry', 'Sebastian', 'Jack', 'Samuel', 'Grace', 'Chloe', 'Daniel', 'Leo', 'Lily'],
        pet: ['Luna', 'Cooper', 'Milo', 'Bella', 'Daisy', 'Charlie', 'Max', 'Lucy', 'Buddy', 'Rocky', 'Duke', 'Sadie', 'Bear', 'Sophie', 'Zoe', 'Bentley', 'Harley', 'Bailey', 'Toby', 'Gizmo', 'Lola', 'Rex', 'Coco', 'Buster', 'Jasper', 'Oscar', 'Ruby', 'Samson', 'Simba', 'Nala']
    };
    D.PRONOUNS = ['she/her', 'he/him', 'they/them'];
    D.PARTNER_TRAITS = ['Creative', 'Ambitious', 'Kind', 'Funny', 'Nerdy', 'Spontaneous'];
    D.PET_KINDS = { dog: '🐕', cat: '🐈', bunny: '🐇', bird: '🐦', lizard: '🦎' };
})(window.BG = window.BG || {});
