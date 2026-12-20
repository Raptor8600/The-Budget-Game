/* Industry-specific startup play. Each industry has FOCUS options (how the business actually makes
   money, with realistic margins, growth and risk), its own MOVES, and its own random EVENTS.
   margin = share of revenue that's left after the cost of what you sell (relative to the generic 1.0).
   growth = added to monthly growth. multiple = valuation multiplier. cyclical = how much the economy matters.
   burn = extra monthly costs. */
(function (BG) {
    const D = BG.data, U = BG.util, G = BG.game;
    const V = BG.venture;
    const fail = (title, text) => { G.note(title, text, 'bad'); return false; };
    const clampT = (v, n) => { v.traction = U.clamp(v.traction + n, 0, 100); };
    // Revenue only moves once you've launched; before that, good news becomes traction.
    // Boosts shrink as you approach the size of your market (and never exceed it).
    const rev = (v, pct, min = 0) => {
        if (v.stage < 1) { if (pct > 0) v.traction = U.clamp(v.traction + 2, 0, 100); return; }
        const tam = V.tam(v), room = Math.max(0, 1 - v.revenue / tam);
        const fit = v.fit === undefined ? 1 : v.fit; // a great idea gets more out of every push
        const next = pct >= 0 ? v.revenue + Math.max(v.revenue * pct, min) * room * fit * fit : v.revenue * (1 + pct);
        v.revenue = Math.max(0, Math.round(Math.min(tam, next)));
    };

    D.FOCUS = {
        food: {
            kitchen: { icon: '👨‍🍳', name: 'Chef-driven restaurant', margin: 0.8, growth: 0, tam: 0.4, multiple: 1, cyclical: 0.5,
                how: 'Food is a thin-margin business: ingredients eat about 30% of every dollar and staff another 30%. Great food and great reviews build loyal regulars, and people still eat out in a downturn.' },
            bar: { icon: '🍸', name: 'Bar & cocktail lounge', margin: 1.4, growth: 0.005, tam: 0.5, multiple: 1.1, cyclical: 0.8, needsLicense: true, licenseName: 'liquor license', licenseHow: 'Use "🍸 Get a liquor license"',
                how: 'Alcohol is where restaurants really make money: a drink costs about 20% of its price to make, versus about 30% for food. You need a liquor license before you can sell it, and late-night spots carry inspection, liability and incident risk.' },
            aesthetic: { icon: '🪴', name: 'Design-led, Instagrammable spot', margin: 1.05, growth: 0.03, fades: 24, tam: 0.4, multiple: 1.3, cyclical: 1,
                how: 'A beautiful room is marketing: people come for the photos and pay a premium for the vibe. The buildout is expensive, and the hype fades after a year or two unless you refresh the space.' },
            fastcasual: { icon: '🥡', name: 'Fast casual & takeout', margin: 0.9, growth: 0.015, tam: 1.5, multiple: 2, cyclical: 0.3,
                how: 'Smaller checks, much more volume, and a format you can copy into new locations. Delivery apps bring orders but take a 15-30% cut. Investors value a chain far above a single restaurant.' }
        },
        app: {
            consumer: { icon: '📱', name: 'Consumer app', margin: 1, growth: 0.02, tam: 1.2, multiple: 1.2, cyclical: 0.6,
                how: 'Free to download, money from ads or subscriptions once you have a crowd. Grows fast if it catches on, and investors pay for users before revenue. Most never catch on.' },
            b2b: { icon: '🏢', name: 'B2B SaaS', margin: 1.2, growth: -0.02, tam: 0.8, multiple: 1, cyclical: 0.5,
                how: 'Sell software to companies. Sales take months, but customers pay every month for years and rarely leave, and software margins run 80%+. Boring, sticky, very fundable.' },
            ai: { icon: '🤖', name: 'AI startup', margin: 0.7, growth: 0.03, tam: 1, multiple: 1.8, cyclical: 0.4, burn: 6000,
                how: 'Investors pay hype prices for AI, but every user costs you real money in computing power, and a big AI lab could release your product for free tomorrow.' },
            marketplace: { icon: '🛒', name: 'Marketplace', margin: 1, growth: -0.015, network: true, tam: 1.2, multiple: 1.3, cyclical: 0.7,
                how: 'Connect buyers and sellers and take a 10-20% cut of every sale. Painfully slow at first (nobody joins an empty market), then network effects kick in and growth snowballs with traction.' }
        },
        brand: {
            dtc: { icon: '📦', name: 'Direct-to-consumer online', margin: 1, growth: 0.01, tam: 0.8, multiple: 1, cyclical: 0.8, adCreep: true,
                how: 'Sell online straight to customers and keep the whole margin. But every customer has to be bought with ads, and ad prices climb as you grow.' },
            wholesale: { icon: '🏬', name: 'Retail & wholesale', margin: 0.75, growth: 0.015, tam: 1.2, multiple: 1, cyclical: 0.7,
                how: 'Get on store shelves. Retailers keep about half the price and pay you 60-90 days later, and they can drop you anytime. But one big order can double your revenue overnight.' },
            luxury: { icon: '💎', name: 'Luxury label', margin: 1.5, growth: -0.03, tam: 0.6, multiple: 1.6, cyclical: 0.5, prestige: true,
                how: 'High prices, small batches, a story. Fat margins, loyal fans and real prestige, but you grow slowly on purpose, and one off-brand move can ruin the mystique.' },
            creator: { icon: '🤳', name: 'Creator-led brand', margin: 1.1, growth: 0, fameDriven: true, tam: 0.7, multiple: 1, cyclical: 0.8,
                how: 'Built on your own fame. Your audience is your marketing budget: the more famous you are, the faster it grows. A scandal for you is a scandal for the brand.' }
        },
        biotech: {
            therapeutics: { icon: '💊', name: 'New drug (therapeutics)', margin: 1, growth: -0.05, tam: 1.2, multiple: 1.5, cyclical: 0.2, trials: true,
                how: 'Develop a new medicine. Almost no revenue for years while you run three phases of trials. Each readout can multiply your valuation or wipe it out. Approval is life-changing money.' },
            diagnostics: { icon: '🔬', name: 'Diagnostics & devices', margin: 0.9, growth: 0.01, tam: 0.5, multiple: 1, cyclical: 0.3,
                how: 'Tests and medical devices. Revenue comes sooner and regulators are lighter, but insurers pay slowly and margins are thinner than drugs.' },
            platform: { icon: '🧬', name: 'Licensing platform', margin: 1.1, growth: 0, tam: 0.7, multiple: 1.2, cyclical: 0.3,
                how: 'License your technology to big pharma. Partnerships bring big checks upfront and royalties later, in exchange for a piece of the upside.' }
        },
        clean: {
            solar: { icon: '☀️', name: 'Solar installer', margin: 0.9, growth: 0.01, tam: 0.8, multiple: 1, cyclical: 1.5,
                how: 'Install solar for homes and businesses. Demand rides on government incentives and interest rates: when rates rise, people stop financing panels.' },
            ev: { icon: '🔌', name: 'EV charging network', margin: 0.8, growth: 0.015, tam: 1, multiple: 1.4, cyclical: 0.7, burn: 10000,
                how: 'Build chargers. Very hungry for money up front and slow to pay back, but investors love infrastructure, and every new EV on the road is a future customer.' },
            grid: { icon: '🔋', name: 'Grid storage for utilities', margin: 1.2, growth: -0.02, tam: 1.2, multiple: 1.3, cyclical: 0.3,
                how: 'Batteries and software for power companies. Contracts take forever to sign, then pay steadily for a decade.' }
        },
        media: {
            podcast: { icon: '🎙️', name: 'Podcast network', margin: 1.1, growth: 0.01, fameDriven: true, tam: 0.4, multiple: 1, cyclical: 0.7,
                how: 'Cheap to make, paid by ads per listener. Growth comes from guests and word of mouth, and the host\'s fame helps a lot.' },
            film: { icon: '🎬', name: 'Film & TV studio', margin: 1, growth: -0.02, tam: 1, multiple: 1.1, cyclical: 0.6,
                how: 'Every project is a bet. Most lose a little money, a few break even, and one hit pays for everything else.' },
            news: { icon: '📰', name: 'Subscription newsroom', margin: 1, growth: -0.01, tam: 0.5, multiple: 1.2, cyclical: 0.4,
                how: 'Readers pay for journalism they trust. Slow and steady. One big scoop can make you; one bad story can sink you.' }
        }
    };

    // ---- Industry moves (each uses one of your 3 founder moves; costs come from company cash) ----
    // focus: which focuses can use it (null = all). once: can only be done once.
    V.IND_ACTIONS = {
        food: [
            { id: 'license', icon: '🍸', label: 'Get a liquor license', cost: 15000, once: 'licensed',
                tip: 'Needed to sell alcohol. For non-bar concepts, adds a drinks program (+15% margin).',
                run: (s, v) => { v.licensed = true; return v.focus === 'bar' ? 'Licensed! The bar can finally pour. Margins jump.' : 'You added a wine and cocktail list. Drinks carry the best margin on the menu. (+15% margin)'; } },
            { id: 'menu', cool: 3, icon: '🍽️', label: 'Menu R&D', cost: 1000,
                run: (s, v) => { clampT(v, 4); if (U.chance(v.focus === 'kitchen' ? 0.35 : 0.2)) { rev(v, 0.12, 500); return 'A new dish became the thing everyone orders. (+4 traction, +12% revenue)'; } return 'Tasting nights refined the menu. (+4 traction)'; } },
            { id: 'critic', cool: 12, icon: '⭐', label: 'Invite a food critic', cost: 0, need: (v) => v.stage >= 1 ? '' : 'Open first',
                run: (s, v) => {
                    const r = Math.random(), good = v.focus === 'kitchen' ? 0.55 : v.focus === 'fastcasual' ? 0.3 : 0.4;
                    if (r < good) { rev(v, 0.25, 1000); clampT(v, 6); G.adjust(s, 'prestige', 2); return 'A rave review! Lines out the door. (+25% revenue, +6 traction, +2 prestige)'; }
                    if (r < good + 0.3) return 'A polite, forgettable review. Nothing changed.';
                    rev(v, -0.15); clampT(v, -6); return 'Panned. "Style over substance." Bookings dropped. (-15% revenue, -6 traction)';
                } },
            { id: 'happyhour', cool: 2, icon: '🍹', label: 'Happy hour & events', cost: 500, focus: ['bar'], need: (v) => v.licensed ? '' : 'Needs a liquor license',
                run: (s, v) => { rev(v, 0.08, 300); if (U.chance(0.12)) { v.cash -= 3000; return 'Packed house, but a fight broke out and a window got smashed. (+8% revenue, -$3,000 repairs)'; } return 'Trivia nights and two-for-one cocktails packed the place. (+8% revenue)'; } },
            { id: 'refresh', cool: 12, icon: '🛋️', label: 'Refresh the space', cost: 20000,
                run: (s, v) => { v.noveltyStart = v.months; rev(v, 0.05); clampT(v, 3); return v.focus === 'aesthetic' ? 'New installation, new neon, new photo wall. The hype is back. (+5% revenue)' : 'New paint, new lighting. Regulars noticed. (+5% revenue)'; } },
            { id: 'location', cool: 3, icon: '📍', label: 'Open another location', cost: 150000, need: (v) => v.stage >= 1 && v.revenue >= 5000 ? '' : 'Needs a working first location ($5k+/mo)',
                run: (s, v) => {
                    const fc = v.focus === 'fastcasual', locs = v.locations || 1;
                    // A new location earns roughly what an average existing one does: less for chef-driven spots, more for a copyable format.
                    const add = Math.round(v.revenue / locs * (fc ? 0.9 : 0.6) * Math.max(0, 1 - v.revenue / V.tam(v)));
                    v.revenue += add; v.team += 2; v.locations = locs + 1;
                    return `Location #${v.locations} is open: about ${U.money(add)}/mo.${fc ? ' The format copies cleanly.' : ' Each new spot is harder to keep as good as the first.'} (+2 team)`;
                } },
            { id: 'delivery', icon: '🛵', label: 'Sign up for delivery apps', cost: 0, once: 'delivery', focus: ['fastcasual', 'kitchen'],
                run: (s, v) => { rev(v, 0.25, 800); v.deliveryCut = true; return 'Orders surged, but the apps take a 25% cut of every delivery. (+25% revenue, -8% margin)'; } }
        ],
        app: [
            { id: 'feature', icon: '🚢', label: 'Ship a big feature', cost: 0, run: (s, v) => { clampT(v, 5); return 'You shipped it at 3 a.m. Users noticed. (+5 traction)'; } },
            { id: 'growth', cool: 2, icon: '📈', label: 'Paid growth campaign', cost: 5000, focus: ['consumer', 'marketplace', 'ai'],
                run: (s, v) => { clampT(v, 5); if (U.chance(0.1)) { rev(v, 0.4, 1000); v.growthBoost = Math.min(0.1, v.growthBoost + 0.05); return 'It went viral. Downloads exploded. (+40% revenue)'; } rev(v, 0.08, 200); return 'Installs up, cost per user up too. (+8% revenue, +5 traction)'; } },
            { id: 'enterprise', cool: 2, icon: '🤝', label: 'Chase an enterprise deal', cost: 2000, focus: ['b2b', 'ai'],
                run: (s, v) => { if (U.chance(0.35 + v.traction / 300)) { const add = Math.max(4000, Math.round(v.revenue * 0.25)); v.revenue += add; return `Signed a Fortune 500 customer! ${U.money(add)}/mo on a 3-year contract.`; } G.adjust(s, 'happiness', -3); return 'Six months of security reviews, then "budget freeze." (-3 happiness)'; } },
            { id: 'monetize', icon: '💳', label: 'Turn on paid plans', cost: 0, once: 'monetized', focus: ['consumer', 'marketplace'],
                run: (s, v) => { rev(v, 0.6, 1000); clampT(v, -6); return 'Premium tier launched. Revenue jumped; some users left angry. (+60% revenue, -6 traction)'; } },
            { id: 'gpus', cool: 3, icon: '🧮', label: 'Buy GPU credits', cost: 20000, focus: ['ai'],
                run: (s, v) => { v.growthBoost = Math.min(0.08, v.growthBoost + 0.03); v.hype = Math.min(1.5, (v.hype || 1) * 1.08); return 'More compute, faster model, better demo. Investors love the demo. (+growth, more hype)'; } },
            { id: 'supply', cool: 2, icon: '🧲', label: 'Subsidize one side of the market', cost: 8000, focus: ['marketplace'],
                run: (s, v) => { clampT(v, 8); return 'You paid sellers to join. Buyers followed. The flywheel turns a little faster. (+8 traction)'; } }
        ],
        brand: [
            { id: 'drop', cool: 3, icon: '📦', label: 'Launch a product drop', cost: 3000,
                run: (s, v) => { if (v.focus === 'luxury') { rev(v, 0.15, 500); G.adjust(s, 'prestige', 1); return 'Sold out in an hour. The waitlist is the marketing. (+15% revenue, +1 prestige)'; } rev(v, 0.1, 400); return 'New colorway, new buzz. (+10% revenue)'; } },
            { id: 'retailer', cool: 4, icon: '🏬', label: 'Pitch a big retailer', cost: 1500, focus: ['wholesale', 'dtc', 'creator'],
                run: (s, v) => { if (U.chance(v.focus === 'wholesale' ? 0.5 : 0.3)) { rev(v, 0.4, 2000); return 'A national chain placed a huge order. They\'ll pay in 90 days. (+40% revenue)'; } return 'The buyer "loved it" and never wrote back.'; } },
            { id: 'ads', cool: 2, icon: '🎯', label: 'Run social ads', cost: 5000, focus: ['dtc', 'creator', 'wholesale'],
                run: (s, v) => { const eff = v.focus === 'dtc' ? Math.max(0.04, 0.15 - (v.adRuns || 0) * 0.01) : 0.06; v.adRuns = (v.adRuns || 0) + 1; rev(v, eff, 300); return `Ads ran. Each customer cost a little more than last time. (+${Math.round(eff * 100)}% revenue)`; } },
            { id: 'seed', cool: 2, icon: '🎁', label: 'Seed influencers', cost: 2000,
                run: (s, v) => { clampT(v, 5); if (v.focus === 'creator') G.adjust(s, 'fame', 1); return `Free product to 50 creators. A few posted. (+5 traction${v.focus === 'creator' ? ', +1 fame' : ''})`; } },
            { id: 'collab', cool: 12, icon: '✨', label: 'Designer collaboration', cost: 25000, focus: ['luxury'],
                run: (s, v) => { rev(v, 0.25, 2000); G.adjust(s, 'prestige', 3); return 'A famous designer co-signed a capsule collection. (+25% revenue, +3 prestige)'; } }
        ],
        biotech: [
            { id: 'lab', icon: '🧪', label: 'Lab work', cost: 0, run: (s, v) => { clampT(v, 5); return 'Promising data in mice. Very promising mice. (+5 traction)'; } },
            { id: 'trial', icon: '🏥', label: 'Run the next trial phase', focus: ['therapeutics'], cost: 0, costFn: (v) => [150000, 600000, 2500000][v.phase || 0],
                need: (v) => (v.phase || 0) >= 3 ? 'Already approved' : v.stage >= 1 ? '' : 'Launch first',
                run: (s, v) => {
                    const p = v.phase || 0, odds = [0.65, 0.4, 0.6][p] + v.traction / 500;
                    if (U.chance(odds)) {
                        v.phase = p + 1; v.lastPost = Math.round(Math.min(Math.max(v.lastPost, 1000000) * 2.5, 2000000000)); clampT(v, 10);
                        if (v.phase === 3) { v.revenue += 400000; G.adjust(s, 'prestige', 10); return 'Phase 3 succeeded and regulators APPROVED your drug. It\'s on the market. (+$400k/mo revenue, +10 prestige)'; }
                        return `Phase ${p + 1} hit its endpoint! Valuation multiplied. (Phase ${v.phase + 1} next)`;
                    }
                    v.lastPost = Math.round(v.lastPost * 0.35); clampT(v, -20); G.adjust(s, 'happiness', -10);
                    return `Phase ${p + 1} missed its endpoint. The stock price of your dreams just fell 65%. (-20 traction, -10 happiness)`;
                } },
            { id: 'patent', icon: '📜', label: 'File a patent', cost: 15000, run: (s, v) => { v.patents = (v.patents || 0) + 1; if (v.patents > 5) return 'Another patent. Investors have stopped counting.'; v.hype = Math.min(1.5, (v.hype || 1) * 1.08); return 'Patent filed. Your moat got a little deeper. (+8% valuation)'; } },
            { id: 'pharma', cool: 6, icon: '🤝', label: 'Pharma partnership', cost: 0, focus: ['platform', 'therapeutics'], need: (v) => v.stage >= 1 ? '' : 'Launch first',
                run: (s, v) => { if (U.chance(v.focus === 'platform' ? 0.4 : 0.2)) { const up = 400000 * (1 + v.stage); v.cash += up; v.revenue += 25000; return `Big pharma licensed your tech: ${U.money(up)} upfront plus royalties. (+$25k/mo)`; } return 'Their business development team "will circle back."'; } },
            { id: 'clinics', cool: 3, icon: '🏥', label: 'Sign up hospitals', cost: 3000, focus: ['diagnostics'],
                run: (s, v) => { rev(v, 0.15, 1500); return 'Three hospital systems adopted your test. Insurers will pay... eventually. (+15% revenue)'; } }
        ],
        clean: [
            { id: 'grant', icon: '🏛️', label: 'Apply for a government grant', cost: 0, need: (v) => v.grantMonth && v.months - v.grantMonth < 12 ? 'One application a year' : '',
                run: (s, v) => { v.grantMonth = v.months; if (U.chance(0.35)) { const g = 150000 * (1 + v.stage); v.cash += g; return `Awarded ${U.money(g)} in non-dilutive funding. Free money (with a lot of paperwork).`; } return 'Rejected. The reviewer wanted "more shovel-ready."'; } },
            { id: 'utility', cool: 4, icon: '🔌', label: 'Pitch a utility contract', cost: 5000, focus: ['grid', 'ev'],
                run: (s, v) => { if (U.chance(v.focus === 'grid' ? 0.35 : 0.2)) { const add = 30000 + v.stage * 20000; v.revenue += add; return `A utility signed a 10-year contract: ${U.money(add)}/mo.`; } return 'The utility\'s procurement process will continue for another 14 months.'; } },
            { id: 'project', cool: 2, icon: '🏗️', label: 'Build a project', cost: 100000, need: (v) => v.stage >= 1 ? '' : 'Launch first',
                run: (s, v) => { const add = v.focus === 'solar' ? 6000 : v.focus === 'ev' ? 4000 : 9000; v.revenue += add; return `Project online: ${U.money(add)}/mo for years to come.`; } },
            { id: 'canvass', cool: 1, icon: '🚪', label: 'Door-to-door sales', cost: 1000, focus: ['solar'],
                run: (s, v) => { rev(v, 0.1, 800); return 'Your crew knocked on 600 doors. Rooftops signed. (+10% revenue)'; } }
        ],
        media: [
            { id: 'guest', cool: 2, icon: '🌟', label: 'Book a celebrity guest', cost: 5000, focus: ['podcast', 'news'],
                run: (s, v) => { const c = BG.creative && BG.creative.connections ? BG.creative.connections(s) : 0; const pct = 0.1 + c / 200; rev(v, pct, 500); return `A famous guest came on${c >= 10 ? ' (thanks to a friend from the club)' : ''}. (+${Math.round(pct * 100)}% revenue)`; } },
            { id: 'greenlight', cool: 6, icon: '🎬', label: 'Greenlight a project', cost: 200000, focus: ['film'],
                run: (s, v) => { const r = Math.random(); if (r < 0.15) { v.cash += 1500000; v.revenue += 60000; G.adjust(s, 'fame', 3); return 'A HIT. Box office gold, streaming bidding war, and residuals for years. (+$1.5M, +$60k/mo)'; } if (r < 0.55) { v.cash += 230000; return 'It broke even, roughly. Critics shrugged.'; } return 'It flopped. The trailer was better than the movie.'; } },
            { id: 'scoop', cool: 4, icon: '🕵️', label: 'Chase a big scoop', cost: 3000, focus: ['news'],
                run: (s, v) => { const r = Math.random(); if (r < 0.3) { rev(v, 0.35, 1000); G.adjust(s, 'prestige', 3); return 'Your reporters broke the story of the year. Subscriptions surged. (+35% revenue, +3 prestige)'; } if (r < 0.4) { clampT(v, -15); rev(v, -0.1); return 'You had to retract it. Trust took a hit. (-15 traction, -10% revenue)'; } return 'The tip went nowhere.'; } },
            { id: 'ads', cool: 2, icon: '📢', label: 'Sell ad inventory', cost: 0, focus: ['podcast', 'news'], run: (s, v) => { rev(v, 0.06, 300); return 'Sold out the ad slots for next quarter. (+6% revenue)'; } }
        ]
    };

    // ---- Effects the main startup engine asks for -------------------------------------------
    V.focusOf = (v) => (D.FOCUS[v.industry] || {})[v.focus] || null;
    V.margin = (v) => {
        const f = V.focusOf(v);
        let m = f ? f.margin : 1;
        if (f && f.needsLicense && !v.licensed) m = 0.7;           // a bar that can't serve alcohol
        else if (v.licensed && v.industry === 'food' && v.focus !== 'bar') m += 0.15;
        if (v.deliveryCut) m -= 0.08;
        return m;
    };
    V.focusGrowth = (s, v) => {
        const f = V.focusOf(v);
        if (!f) return 0;
        let g = f.growth || 0;
        if (f.fades) g *= Math.max(0, 1 - (v.months - (v.noveltyStart || 0)) / f.fades);   // novelty wears off
        if (f.network) g += v.traction / 1200;                                                 // network effects
        if (f.fameDriven) g += s.fame / 1500;                                                  // your fame sells it
        if (f.cyclical) g += (s.economy - 50) / 1000 * (f.cyclical - 1);                       // extra economic sensitivity
        if (f.trials && (v.phase || 0) < 3) g = Math.min(g, 0);                                // no real sales before approval
        return g;
    };
    V.marginLabel = (v) => { const m = V.margin(v); return m >= 1.3 ? 'very high' : m >= 1.1 ? 'high' : m >= 0.95 ? 'average' : m >= 0.8 ? 'thin' : 'very thin'; };
    V.focusMultiple = (v) => { const f = V.focusOf(v); return f ? f.multiple : 1; };
    V.focusBurn = (v) => { const f = V.focusOf(v); return f && f.burn ? f.burn * (1 + v.stage * 0.5) : 0; };

    V.indActions = (v) => (V.IND_ACTIONS[v.industry] || []).filter(a => !a.focus || a.focus.includes(v.focus));
    V.actionCost = (v, a) => a.costFn ? a.costFn(v) : a.cost;
    V.actionBlock = (v, a) => {
        if (a.once && v[a.once]) return 'Already done';
        const last = (v.cooldowns || {})[a.id];
        if (a.cool && last !== undefined && v.months - last < a.cool) { const w = a.cool - (v.months - last); return `Available again in ${w} month${w > 1 ? 's' : ''}`; }
        return a.need ? a.need(v) : '';
    };
    V.industryAct = (s, id) => {
        const v = s.venture;
        if (!v) return false;
        const a = V.indActions(v).find(x => x.id === id);
        if (!a) return false;
        const block = V.actionBlock(v, a);
        if (block) return fail('Not yet', block);
        const cost = V.actionCost(v, a);
        if (cost && v.cash < cost) return fail('Company can\'t afford it', `${a.label} costs ${U.money(cost)} of company cash. ${v.name} has ${U.money(v.cash)}.`);
        if (s.monthly.founder >= V.moves(s)) return fail('Out of hours', `You've done ${V.moves(s)} big things for ${v.name} this month.`);
        s.monthly.founder++;
        v.cash -= cost;
        if (a.once) v[a.once] = true;
        if (a.cool) (v.cooldowns = v.cooldowns || {})[a.id] = v.months;
        const text = a.run(s, v);
        if (V.launchCheck) V.launchCheck(s, v);
        G.note(`${a.icon} ${a.label}`, `${text}${cost ? ` (${U.money(cost)} from company cash)` : ''}`, 'info');
        return true;
    };

    // Change focus: costly, and you lose momentum.
    V.pivot = (s, focus) => {
        const v = s.venture;
        if (!v || !D.FOCUS[v.industry] || !D.FOCUS[v.industry][focus] || v.focus === focus) return false;
        if (s.monthly.founder >= V.moves(s)) return fail('Out of hours', 'Pivots take a full month of your attention.');
        s.monthly.founder = V.moves(s);
        const from = V.focusOf(v), to = D.FOCUS[v.industry][focus];
        v.focus = focus;
        v.noveltyStart = v.months;
        clampT(v, -15);
        v.revenue = Math.round(v.revenue * 0.8);
        G.note(`🔄 Pivot: ${to.icon} ${to.name}`, `${v.name} is moving from ${from ? from.name.toLowerCase() : 'its old plan'} to ${to.name.toLowerCase()}. Some customers didn't follow. (-15 traction, -20% revenue, uses all your moves this month)`, 'info');
        return true;
    };

    // Focus-specific random events (one roll a month).
    const EVENTS = V.FOCUS_EVENTS = {
        bar: [
            [0.04, (s, v) => { v.cash -= 8000; return ['🚔 Liquor board inspection', 'An inspector found a serving violation. Fine and a week of closures. (-$8,000)', 'bad']; }],
            [0.03, (s, v) => { rev(v, 0.15); return ['🎉 It\'s the place to be', 'Your bar became the neighborhood\'s go-to Friday spot. (+15% revenue)', 'good']; }]
        ],
        kitchen: [[0.03, (s, v) => { rev(v, -0.1); return ['🥩 Ingredient prices spiked', 'Beef and eggs got expensive. You ate the cost to keep prices fair. (-10% revenue)', 'bad']; }]],
        aesthetic: [[0.04, (s, v) => { rev(v, 0.2); return ['📸 Went viral', 'A famous influencer posted your neon sign. Lines around the block. (+20% revenue)', 'good']; }]],
        fastcasual: [[0.03, (s, v) => { rev(v, -0.08); return ['🛵 Delivery app raised fees', 'The apps took a bigger cut. (-8% revenue)', 'bad']; }]],
        consumer: [[0.03, (s, v) => { v.growthBoost = Math.min(0.1, v.growthBoost + 0.05); return ['⭐ Featured in the app store', 'Apple featured you on the front page. Downloads spiked.', 'good']; }]],
        b2b: [[0.03, (s, v) => { rev(v, -0.08); return ['📉 A big customer churned', 'Your second-biggest customer got acquired and dropped you. (-8% revenue)', 'bad']; }]],
        ai: [[0.04, (s, v) => { rev(v, -0.3); clampT(v, -10); return ['🤖 A big lab shipped your product', 'A giant AI company released a free feature that does what you do. (-30% revenue, -10 traction)', 'bad']; }]],
        marketplace: [[0.02, (s, v) => { v.cash -= 20000; return ['⚖️ Regulators came knocking', 'A city says your sellers are really employees. Legal fees. (-$20,000)', 'bad']; }]],
        dtc: [[0.03, (s, v) => { rev(v, -0.1); return ['📈 Ad prices jumped', 'Every customer costs more to buy this quarter. (-10% revenue)', 'bad']; }]],
        wholesale: [[0.03, (s, v) => { rev(v, -0.2); return ['🏬 A retailer dropped you', 'A chain cleared you off its shelves to make room for its own brand. (-20% revenue)', 'bad']; }]],
        luxury: [[0.02, (s, v) => { G.adjust(s, 'prestige', 2); rev(v, 0.1); return ['👜 Spotted on a celebrity', 'A movie star carried your bag to a premiere. (+10% revenue, +2 prestige)', 'good']; }]],
        creator: [[0.03, (s, v) => { if (s.fame < 30) return null; rev(v, 0.2); return ['🔥 Your fans showed up', 'You mentioned the brand in a post and it sold out. (+20% revenue)', 'good']; }]],
        solar: [[0.04, (s, v) => { const cut = U.chance(0.5); rev(v, cut ? -0.2 : 0.2); return cut ? ['🏛️ Solar incentives cut', 'The government scaled back its solar tax credit. (-20% revenue)', 'bad'] : ['🏛️ Solar incentives extended', 'Congress extended the solar tax credit. (+20% revenue)', 'good']; }]],
        ev: [[0.03, (s, v) => { v.growthBoost = Math.min(0.08, v.growthBoost + 0.03); return ['🚗 EV sales surge', 'A popular new EV model is everywhere. More cars, more charging.', 'good']; }]],
        grid: [[0.02, (s, v) => { v.revenue += 20000; return ['⚡ Heat wave', 'The grid nearly failed. Utilities are suddenly very interested in storage. (+$20k/mo)', 'good']; }]],
        podcast: [[0.03, (s, v) => { rev(v, 0.15); return ['🎧 Top of the charts', 'An episode went viral. (+15% revenue)', 'good']; }]],
        film: [[0.02, (s, v) => { v.cash += 300000; return ['🏆 Festival award', 'An old project won at a festival. A streamer bought it. (+$300,000)', 'good']; }]],
        news: [[0.02, (s, v) => { v.cash -= 40000; return ['⚖️ Defamation suit', 'Someone you covered sued. You\'ll win, eventually. Legal fees. (-$40,000)', 'bad']; }]],
        diagnostics: [[0.03, (s, v) => { rev(v, -0.1); return ['🧾 Insurers stalled', 'Insurers decided to "review" coverage of your test. (-10% revenue)', 'bad']; }]],
        platform: [], therapeutics: []
    };
    V.focusEvent = (s, v) => {
        for (const [p, fn] of EVENTS[v.focus] || []) {
            if (U.chance(p)) { const r = fn(s, v); if (r) { G.note(r[0], r[1], r[2]); return; } }
        }
    };

    // Old saves: give existing startups the first focus of their industry.
    D && BG.state && BG.state.fixups && BG.state.fixups.push((s) => { const v = s.venture; if (v && !v.focus && D.FOCUS[v.industry]) v.focus = Object.keys(D.FOCUS[v.industry])[0]; });
})(window.BG = window.BG || {});
