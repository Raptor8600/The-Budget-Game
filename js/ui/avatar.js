/* Drawn avatars. Every person has a `look` on their avatar object:
     physical (fixed, from genes): skin, eyes, hair (natural color), tex (texture), freckles, grayAge, balding
     chosen per life stage: styles[stage], plus dye, facial hair, glasses, accessory, outfit, base (presentation)
   The same person looks right as a baby, toddler, kid, teen, adult and elder. What you can choose depends
   on your genes, your age and your identity. */
(function (BG) {
    const D = BG.data, U = BG.util;
    const AV = BG.av = {};

    // ---- Palette -----------------------------------------------------------------------------------
    AV.SKIN = ['#FFCC4D', '#F8DDC8', '#EFC9A0', '#D4A27C', '#A8714C', '#6E4630'];
    AV.SKIN_LABELS = ['Classic yellow', 'Light', 'Medium-light', 'Medium', 'Medium-dark', 'Dark'];
    AV.EYES = { brown: '#6B4226', hazel: '#8E7339', green: '#4F8A4A', blue: '#4F86C6' };
    AV.HAIR = { black: ['Black', '#1E1A18'], darkbrown: ['Dark brown', '#3A2A20'], brown: ['Brown', '#6B4A30'], dirtyblond: ['Dark blond', '#B8955A'], blond: ['Blond', '#E2C068'], platinum: ['Platinum', '#EDE3C4'], auburn: ['Auburn', '#863A1F'], red: ['Red', '#C24A1D'], strawberry: ['Strawberry blond', '#D98B5F'] };
    AV.HL = { honey: ['Honey', '#D9A441'], caramel: ['Caramel', '#B07A45'], platinum: ['Platinum', '#EFE6CF'], copper: ['Copper', '#C2622D'], pink: ['Pink', '#F48FC4'], blue: ['Blue', '#5C8DF2'], purple: ['Purple', '#A57BEB'], silver: ['Silver', '#D4D8DE'] };
    AV.HL_LONG = new Set(['long', 'waves', 'longside', 'sideswept', 'curtainbangs', 'bangs', 'halfup', 'boxbraids', 'locs', 'longcurls', 'lob']);
    AV.DYES = { pink: ['Pink', '#F06BB0'], blue: ['Blue', '#3E7BEF'], purple: ['Purple', '#8E5BE8'], green: ['Green', '#38B47A'], teal: ['Teal', '#2BB3B1'], silver: ['Silver', '#C9CED6'] };
    AV.NATURAL_GROUPS = { dark: ['black', 'darkbrown', 'brown'], blond: ['dirtyblond', 'blond', 'platinum'], red: ['auburn', 'red', 'strawberry'] };
    AV.groupOf = (hair) => Object.keys(AV.NATURAL_GROUPS).find(g => AV.NATURAL_GROUPS[g].includes(hair)) || 'dark';
    AV.TEX = { straight: 'Straight', wavy: 'Wavy', curly: 'Curly', coily: 'Coily' };
    AV.OUTFIT = { teal: '#2A9D8F', coral: '#E76F51', navy: '#2B3A67', mustard: '#E9C46A', plum: '#7B4B94', forest: '#3A7D44', gray: '#8D99AE', pink: '#F4A6C6', white: '#F1F1F1', black: '#2B2B2B', red: '#C0392B', green: '#3FA34D', orange: '#F28C28', yellow: '#F6D743', sky: '#7CC6FE', lavender: '#B9A3E3', mint: '#9FE2BF', brown: '#7A4B2E', cream: '#F3E9D2', maroon: '#7B1E2B', olive: '#6B7A3A', denim: '#4F74A8' };
    const shade = (hex, f) => { const n = parseInt(hex.slice(1), 16); const c = (v) => Math.max(0, Math.min(255, Math.round(v * f))); return '#' + [c(n >> 16), c((n >> 8) & 255), c(n & 255)].map(x => x.toString(16).padStart(2, '0')).join(''); };

    // ---- Life stages (for looks) ------------------------------------------------------------------------
    AV.STAGES = { baby: 'Baby', toddler: 'Toddler', kid: 'Kid', teen: 'Teen', adult: 'Adult', elder: 'Elder' };
    AV.stage = (age, endless) => age === undefined ? 'adult' : age < 2 ? 'baby' : age < 5 ? 'toddler' : age < 13 ? 'kid' : age < 18 ? 'teen' : age < 65 || endless ? 'adult' : 'elder';
    const ALL = Object.keys(AV.STAGES), TEENUP = ['teen', 'adult', 'elder'], KIDUP = ['kid', ...TEENUP], TODUP = ['toddler', ...KIDUP];
    const TEXTURED = ['curly', 'coily'], WAVYUP = ['wavy', 'curly', 'coily'];
    // Hairstyles: which stages, and which hair textures can actually do them.
    AV.STYLES = {
        bald: { name: 'Bald', stages: ALL }, wisps: { name: 'Baby wisps', stages: ['baby', 'toddler'] }, tuft: { name: 'Little tuft', stages: ['baby', 'toddler'] },
        short: { name: 'Short', stages: TODUP }, buzz: { name: 'Buzz cut', stages: KIDUP }, sidepart: { name: 'Side part', stages: KIDUP }, pixie: { name: 'Pixie', stages: KIDUP },
        bob: { name: 'Bob', stages: TODUP }, long: { name: 'Long', stages: KIDUP }, waves: { name: 'Long waves', stages: KIDUP, tex: WAVYUP }, longside: { name: 'Long side part', stages: KIDUP }, longcurls: { name: 'Long curls', stages: KIDUP, tex: TEXTURED }, curlybob: { name: 'Curly bob', stages: TODUP, tex: TEXTURED }, puffs: { name: 'Puffs', stages: TODUP, tex: TEXTURED }, ponytail: { name: 'Ponytail', stages: KIDUP },
        pigtails: { name: 'Pigtails', stages: ['toddler', 'kid', 'teen'] }, bun: { name: 'Top bun', stages: KIDUP }, braids: { name: 'Braids', stages: KIDUP },
        curly: { name: 'Curls', stages: TODUP, tex: WAVYUP }, afro: { name: 'Afro', stages: KIDUP, tex: TEXTURED }, locs: { name: 'Locs', stages: TEENUP, tex: TEXTURED },
        sideswept: { name: 'Long side-swept waves', stages: KIDUP }, curtainbangs: { name: 'Long with curtain bangs', stages: KIDUP }, highpony: { name: 'High ponytail', stages: KIDUP }, lob: { name: 'Lob (long bob)', stages: KIDUP },
        quiff: { name: 'Quiff', stages: KIDUP }, fade: { name: 'Fade', stages: KIDUP }, crop: { name: 'Textured crop', stages: KIDUP }, curtains: { name: 'Curtains (middle part)', stages: KIDUP }, pomp: { name: 'Pompadour', stages: TEENUP },
        surfer: { name: 'Shaggy surfer', stages: TEENUP }, manbun: { name: 'Man bun', stages: TEENUP }, twists: { name: 'Twists', stages: KIDUP, tex: TEXTURED }, waves360: { name: '360 waves', stages: KIDUP, tex: TEXTURED },
        boxbraids: { name: 'Box braids', stages: KIDUP }, cornrows: { name: 'Cornrows', stages: KIDUP }, frenchbraid: { name: 'French braid', stages: KIDUP }, twobraids: { name: 'Two long braids', stages: KIDUP },
        fishtail: { name: 'Side fishtail braid', stages: TEENUP }, crownbraid: { name: 'Crown braid', stages: KIDUP }, spacebuns: { name: 'Space buns', stages: TODUP }, halfup: { name: 'Half-up, half-down', stages: KIDUP },
        messybun: { name: 'Messy bun', stages: TEENUP }, sidepony: { name: 'Side ponytail', stages: KIDUP }, bangs: { name: 'Long with blunt bangs', stages: KIDUP }, shag: { name: 'Shag', stages: TEENUP },
        wolfcut: { name: 'Wolf cut', stages: TEENUP }, bowl: { name: 'Bowl cut', stages: TODUP }, spiky: { name: 'Spiky', stages: KIDUP }, flattop: { name: 'Flat top', stages: KIDUP, tex: TEXTURED },
        bantu: { name: 'Bantu knots', stages: KIDUP, tex: TEXTURED }, combover: { name: 'Comb-over', stages: ['adult', 'elder'] },
        crewcut: { name: 'Crew cut', stages: KIDUP }, ivy: { name: 'Ivy League', stages: KIDUP }, caesar: { name: 'Caesar', stages: KIDUP }, brushup: { name: 'Brush-up', stages: KIDUP },
        messy: { name: 'Messy textured top', stages: KIDUP }, sweptfringe: { name: 'Swept fringe', stages: KIDUP }, fauxhawk: { name: 'Faux hawk', stages: KIDUP }, flow: { name: 'Flow (medium)', stages: TEENUP },
        taper: { name: 'Taper with side sweep', stages: TEENUP }, topknot: { name: 'Top knot', stages: TEENUP }, sponge: { name: 'Sponge twists', stages: KIDUP, tex: TEXTURED }, locfade: { name: 'Short locs with fade', stages: TEENUP, tex: TEXTURED },
        mohawk: { name: 'Mohawk', stages: TEENUP }, undercut: { name: 'Undercut', stages: TEENUP }, mullet: { name: 'Mullet', stages: TEENUP }, slicked: { name: 'Slicked back', stages: TEENUP }, shaved: { name: 'Shaved', stages: TEENUP }
    };
    AV.FACIAL = { none: 'None', stubble: 'Stubble', mustache: 'Mustache', goatee: 'Goatee', beard: 'Full beard' };
    AV.GLASSES = { none: 'None', round: 'Round', square: 'Square', cat: 'Cat-eye', sun: 'Sunglasses' };
    AV.ACC = {
        none: { name: 'None', stages: ALL }, pacifier: { name: 'Pacifier', stages: ['baby', 'toddler'] }, bow: { name: 'Bow', stages: ['baby', 'toddler', 'kid', 'teen'] }, beanie: { name: 'Beanie', stages: ALL },
        headband: { name: 'Headband', stages: TODUP }, cap: { name: 'Baseball cap', stages: KIDUP }, flower: { name: 'Flower', stages: TODUP }, earrings: { name: 'Earrings', stages: KIDUP },
        headphones: { name: 'Headphones', stages: KIDUP }, headscarf: { name: 'Headscarf', stages: KIDUP }, bandana: { name: 'Bandana', stages: KIDUP }, nosering: { name: 'Nose ring', stages: TEENUP }, lipstick: { name: 'Lipstick', stages: TEENUP },
        hoops: { name: 'Hoop earrings', stages: TEENUP }, necklace: { name: 'Necklace', stages: KIDUP }, chain: { name: 'Gold chain', stages: TEENUP }, tiara: { name: 'Tiara', stages: TODUP }
    };
    // Accessories you can combine: one per slot, and some cover others (a headscarf covers your ears, hair and neck).
    AV.ACC_SLOT = { beanie: 'head', cap: 'head', headscarf: 'head', bandana: 'head', headband: 'head', bow: 'hair', flower: 'hair', tiara: 'hair', earrings: 'ears', hoops: 'ears', necklace: 'neck', chain: 'neck' };
    AV.ACC_BLOCK = { headscarf: ['hair', 'ears', 'neck', 'headphones'], beanie: ['hair'], cap: ['hair'], headphones: ['ears'] };
    AV.ACC_MAX = 4;
    AV.accList = (look) => { const a = look && look.acc; return (Array.isArray(a) ? a : a ? [a] : []).filter(x => x && x !== 'none' && AV.ACC[x]); };
    AV.accClash = (a, b) => { const sa = AV.ACC_SLOT[a], sb = AV.ACC_SLOT[b]; if (sa && sa === sb) return true; const ba = AV.ACC_BLOCK[a] || [], bb = AV.ACC_BLOCK[b] || []; return ba.includes(b) || ba.includes(sb) || bb.includes(a) || bb.includes(sa); };
    AV.fixAcc = (list, allowed) => { const out = []; for (const x of list) if ((!allowed || allowed.includes(x)) && !out.includes(x) && out.length < AV.ACC_MAX && !out.some(y => AV.accClash(x, y))) out.push(x); return out; };
    // Outfit styles (the color is separate).
    // Tops (only the top half of you is drawn). price 0 = a basic everyone has; the rest come from the clothes store.
    const TODKID = ['toddler', 'kid'];
    AV.WEAR = {
        tee: { name: 'T-shirt', stages: ALL, price: 0, cat: 'tees' }, vneck: { name: 'V-neck tee', stages: KIDUP, price: 0, cat: 'tees' },
        tank: { name: 'Tank top', stages: KIDUP, price: 18, cat: 'tees' }, muscle: { name: 'Muscle tee', stages: TEENUP, price: 22, cat: 'tees' },
        cami: { name: 'Cami top', stages: TEENUP, price: 25, cat: 'tees' }, offshoulder: { name: 'Off-shoulder top', stages: TEENUP, price: 38, cat: 'tees' },
        designer: { name: 'Designer logo tee', stages: KIDUP, price: 650, cat: 'tees' }, sports: { name: 'Team jersey', stages: KIDUP, price: 110, cat: 'tees' },
        collar: { name: 'Button-up shirt', stages: KIDUP, price: 0, cat: 'shirts' }, polo: { name: 'Polo shirt', stages: KIDUP, price: 35, cat: 'shirts' },
        flannel: { name: 'Flannel shirt', stages: KIDUP, price: 45, cat: 'shirts' }, jersey: { name: 'Striped sweater', stages: ALL, price: 0, cat: 'shirts' },
        turtle: { name: 'Turtleneck', stages: KIDUP, price: 0, cat: 'shirts' }, cable: { name: 'Cable-knit sweater', stages: KIDUP, price: 70, cat: 'shirts' },
        cardigan: { name: 'Cardigan', stages: KIDUP, price: 60, cat: 'shirts' },
        hoodie: { name: 'Hoodie', stages: TODUP, price: 0, cat: 'jackets' }, zip: { name: 'Zip-up hoodie', stages: TODUP, price: 55, cat: 'jackets' },
        denim: { name: 'Denim jacket', stages: KIDUP, price: 90, cat: 'jackets' }, bomber: { name: 'Bomber jacket', stages: KIDUP, price: 140, cat: 'jackets' },
        puffer: { name: 'Puffer jacket', stages: TODUP, price: 150, cat: 'jackets' }, leather: { name: 'Leather jacket', stages: TEENUP, price: 350, cat: 'jackets' },
        overalls: { name: 'Overalls', stages: ['baby', ...TODKID], price: 0, cat: 'dresses' }, sundress: { name: 'Sundress', stages: TODUP, price: 45, cat: 'dresses' },
        wrapdress: { name: 'Wrap dress', stages: TEENUP, price: 95, cat: 'dresses' }, gown: { name: 'Evening gown', stages: TEENUP, price: 2800, cat: 'dresses' },
        blazer: { name: 'Blazer', stages: TEENUP, price: 220, cat: 'formal' }, suit: { name: 'Suit & tie', stages: TEENUP, price: 600, cat: 'formal' },
        tux: { name: 'Tuxedo', stages: TEENUP, price: 1500, cat: 'formal' }
    };
    AV.WEAR_CATS = { tees: '👕 Tees & tanks', shirts: '👔 Shirts & sweaters', jackets: '🧥 Hoodies & jackets', dresses: '👗 Dresses', formal: '🤵 Formal' };

    // ---- What makes sense for this person ---------------------------------------------------------------
    // ctx: { age, stage, look, masc (can grow facial hair), setup }
    AV.allowed = (look, ctx) => {
        const st = ctx.stage, tex = look.tex || 'straight';
        const bald = look.balding && !look.transplant && ctx.age >= 30;
        const styles = Object.entries(AV.STYLES).filter(([id, x]) => x.stages.includes(st) && (!x.tex || x.tex.includes(tex)) && (!bald || ['bald', 'buzz', 'shaved'].includes(id))).map(([id]) => id);
        const natural = ctx.setup ? Object.keys(AV.HAIR) : AV.NATURAL_GROUPS[AV.groupOf(look.hair)];
        const gray = !ctx.setup && ctx.age >= (look.grayAge || 60);
        const colors = ['natural', ...(TEENUP.includes(st) || ctx.setup ? [...Object.keys(AV.HAIR).filter(h => h !== look.hair || gray), ...Object.keys(AV.DYES)] : [])];
        const facial = ctx.masc && (ctx.age >= 16 || ctx.setup) ? Object.keys(AV.FACIAL) : ['none'];
        const glasses = ['baby', 'toddler'].includes(st) ? ['none'] : Object.keys(AV.GLASSES).filter(g => g !== 'sun' || TEENUP.includes(st) || ctx.setup);
        const acc = Object.entries(AV.ACC).filter(([, a]) => a.stages.includes(st) || ctx.setup && a.stages.includes('adult')).map(([id]) => id);
        const wear = Object.entries(AV.WEAR).filter(([id, w]) => AV.fits(w, ctx) && (!w.price || ctx.setup || !ctx.owned || ctx.owned.includes(id))).map(([id]) => id);
        return { styles, natural, colors, gray, facial, glasses, acc, wear };
    };
    // Does this top fit: right stage, inside its age limits (some are for little kids, some only for grown-ups),
    // and heritage clothes only for people whose family it comes from.
    AV.fits = (w, ctx) => {
        if (!w) return false;
        const setup = ctx.setup, st = setup ? 'adult' : ctx.stage, a = setup ? 30 : ctx.age;
        if (!w.stages.includes(st) && !(setup && w.stages.includes('adult'))) return false;
        if (a !== undefined && (w.minAge != null && a < w.minAge || w.maxAge != null && a > w.maxAge)) return false;
        if (w.heritage && !(ctx.heritage || []).some(e => w.heritage.includes(e))) return false;
        return true;
    };
    AV.masc = (s) => ['Male', 'Trans FTM', 'Nonbinary'].includes(s.identity && s.identity.gender) || (s.avatar && s.avatar.base === 'man');
    AV.ctxFor = (s, age) => { const a = age ?? U.age(s.month, s), cur = s.avatar && s.avatar.look && s.avatar.look.wear; return { age: a, stage: AV.stage(a, s.endless), masc: AV.masc(s), owned: [...(s.wardrobe || []), ...(cur ? [cur] : [])] }; };
    // Keep a look inside what's allowed, choosing sensible replacements.
    AV.sanitize = (look, ctx) => {
        const ok = AV.allowed(look, ctx), st = ctx.stage;
        look.styles = look.styles || {};
        if (!ok.styles.includes(look.styles[st])) look.styles[st] = AV.defaultStyle(look, ctx, ok.styles);
        if (look.dye && !ok.colors.includes(look.dye)) look.dye = null;
        if (look.hl && (!AV.HL[look.hl] || !(TEENUP.includes(st) || ctx.setup))) look.hl = null;
        if (!ok.facial.includes(look.facial)) look.facial = 'none';
        if (!ok.glasses.includes(look.glasses)) look.glasses = 'none';
        look.acc = AV.fixAcc(AV.accList(look), ok.acc);
        if (!ok.wear.includes(look.wear)) look.wear = ok.wear.includes('tee') ? (look.wear && ['blazer', 'suit', 'tux'].includes(look.wear) && ok.wear.includes('collar') ? 'collar' : 'tee') : ok.wear[0];
        if (!AV.OUTFIT[look.outfit]) look.outfit = U.pick(Object.keys(AV.OUTFIT));
        if (look.accent && !AV.OUTFIT[look.accent]) look.accent = null;
        look.stage = st;
        return look;
    };
    AV.defaultStyle = (look, ctx, allowed) => {
        const prevs = Object.values(look.styles || {}).reverse();
        const carry = prevs.find(x => allowed.includes(x));
        if (carry && carry !== 'wisps' && carry !== 'tuft') return carry;
        const fem = look.base === 'woman', tex = look.tex;
        const prefs = { baby: ['wisps', 'tuft', 'bald'], toddler: fem ? ['pigtails', 'bob', 'curly'] : ['short', 'curly', 'tuft'],
            kid: TEXTURED.includes(tex) ? (fem ? ['braids', 'afro', 'pigtails'] : ['short', 'afro', 'buzz']) : fem ? ['long', 'ponytail', 'bob'] : ['short', 'sidepart', 'buzz'],
            teen: TEXTURED.includes(tex) ? (fem ? ['braids', 'afro', 'locs', 'curly', 'longcurls'] : ['twists', 'waves360', 'fade', 'afro', 'locs']) : fem ? ['long', 'sideswept', 'curtainbangs', 'highpony', 'waves'] : ['curtains', 'crop', 'quiff', 'fade', 'surfer', 'messy', 'sweptfringe', 'flow', 'fauxhawk'],
            adult: TEXTURED.includes(tex) ? (fem ? ['curly', 'afro', 'locs', 'braids', 'longcurls'] : ['fade', 'waves360', 'twists', 'locs']) : fem ? ['long', 'sideswept', 'lob', 'bun', 'waves'] : ['quiff', 'crop', 'sidepart', 'fade', 'pomp', 'ivy', 'taper', 'brushup', 'crewcut'],
            elder: fem ? ['bob', 'short', 'bun'] : ['short', 'sidepart', 'bald'] }[ctx.stage] || ['short'];
        return U.pick(prefs.filter(p => allowed.includes(p))) || allowed[0] || 'bald';
    };

    // ---- Building looks -------------------------------------------------------------------------------------
    const naturalFor = (group, tone) => group === 'dark' ? (tone >= 4 ? 'black' : U.pick(['black', 'darkbrown', 'brown'])) : group === 'blond' ? U.pick(['dirtyblond', 'blond', 'blond', 'platinum']) : U.pick(['auburn', 'red', 'strawberry']);
    // From genes (kids, grandkids, spouses).
    AV.fromDna = (dna, age, base, endless) => {
        const HG = BG.heritage, tone = dna.tone ?? 3;
        const ph = HG.texPhen(dna.tex), group = HG.hairPhen(dna.hair);
        const look = {
            skin: tone, eyes: HG.eyePhen(dna.eyes), hair: naturalFor(group, tone), tex: ph === 'curly' ? (tone >= 4 && U.chance(0.6) ? 'coily' : 'curly') : ph,
            freckles: dna.freckles.includes('F'), grayAge: dna.gray.includes('E') ? 35 : U.randInt(52, 64), balding: base === 'man' && dna.bald[0] === 'p' && dna.bald[1] === 'p',
            babyBlond: group === 'dark' && dna.hair.includes('L'), base: base || 'person', styles: {}, outfit: U.pick(Object.keys(AV.OUTFIT)), wear: U.pick(['tee', 'tee', 'vneck', 'hoodie', 'jersey', 'collar']), facial: 'none', glasses: 'none', acc: []
        };
        const ctx = { age, stage: AV.stage(age, endless), masc: base === 'man' };
        if (ctx.stage === 'adult' && look.base === 'man' && U.chance(0.35)) look.facial = U.pick(['stubble', 'beard', 'mustache', 'goatee']);
        if (age >= 8 && U.chance(0.15)) look.glasses = U.pick(['round', 'square']);
        return AV.sanitize(look, ctx);
    };
    // From an old emoji avatar (partners, matches, old saves).
    AV.fromAvatar = (av, age) => {
        const tone = av.tone ?? 3, h = av.hair || 'classic';
        const look = {
            skin: tone, eyes: tone <= 2 ? U.pick(['brown', 'hazel', 'green', 'blue']) : U.chance(0.9) ? 'brown' : 'hazel',
            hair: h === 'red' ? 'red' : h === 'blond' ? 'blond' : naturalFor('dark', tone), tex: h === 'curly' ? (tone >= 4 ? 'coily' : 'curly') : tone >= 4 ? U.pick(['curly', 'coily', 'wavy']) : U.pick(['straight', 'straight', 'wavy']),
            freckles: h === 'red' && U.chance(0.5), grayAge: h === 'white' ? 30 : U.randInt(45, 64), balding: h === 'bald', base: av.base || 'person',
            styles: {}, outfit: U.pick(Object.keys(AV.OUTFIT)), facial: h === 'beard' ? 'beard' : 'none', glasses: 'none', acc: h === 'scarf' ? 'headscarf' : 'none'
        };
        const ctx = { age: age ?? 30, stage: AV.stage(age ?? 30), masc: av.base === 'man' };
        if (h === 'bald') look.styles[ctx.stage] = 'bald';
        return AV.sanitize(look, ctx);
    };
    AV.ensure = (av, age) => { if (!av) return null; if (!av.look) av.look = AV.fromAvatar(av, age); return av.look; };
    // An emoji-era hair value, kept in sync so older code paths still read sensibly.
    AV.emojiHair = (look, stage) => { const st = (look.styles || {})[stage] || 'short'; return AV.accList(look).includes('headscarf') ? 'scarf' : st === 'bald' ? 'bald' : look.facial === 'beard' ? 'beard' : ['curly', 'afro'].includes(st) ? 'curly' : look.hair === 'red' || look.hair === 'auburn' ? 'red' : ['blond', 'platinum', 'dirtyblond'].includes(look.hair) ? 'blond' : 'classic'; };

    // ---- Drawing ------------------------------------------------------------------------------------------------
    const GEO = {
        baby: { cy: 32.5, rx: 16.5, ry: 15.5, sy: 48.5, ex: 6.2, er: 2.5 }, toddler: { cy: 30, rx: 15.5, ry: 15.5, sy: 53, ex: 6, er: 2.3 },
        kid: { cy: 28.5, rx: 14.5, ry: 15.5, sy: 51, ex: 5.6, er: 2.1 }, teen: { cy: 27.5, rx: 13.3, ry: 15.6, sy: 50, ex: 5.3, er: 1.9 },
        adult: { cy: 27.5, rx: 13.2, ry: 15.6, sy: 50, ex: 5.3, er: 1.85 }, elder: { cy: 28, rx: 13.2, ry: 15.4, sy: 50.5, ex: 5.3, er: 1.75 }
    };
    AV.GEO = GEO; AV.shade = shade;
    AV.hairColor = (look, age, endless) => {
        if (look.dye) return (AV.HAIR[look.dye] || AV.DYES[look.dye] || [, '#555'])[1];
        if (age !== undefined && age < 6 && look.babyBlond) return AV.HAIR.dirtyblond[1];
        if (age !== undefined && !endless && age >= (look.grayAge || 60)) return age >= (look.grayAge || 60) + 18 ? '#ECECEC' : '#A6A6A6';
        if (age !== undefined && endless && age >= (look.grayAge || 60) + 10) return '#A6A6A6';
        return (AV.HAIR[look.hair] || AV.HAIR.brown)[1];
    };
    function hairParts(style, g, c, tex) {
        const { cy, rx, ry } = g, cx = 32, top = cy - ry;
        tex = tex || 'straight';
        const f1 = (n) => n.toFixed(1);
        // Points on a cubic curve (for decorating hair edges).
        const bez = (p0, p1, p2, p3, n) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, u = 1 - t; return [u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0], u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1]]; });
        const dots = (pts, r) => pts.map(([x, y]) => `<circle cx="${f1(x)}" cy="${f1(y)}" r="${r}" fill="${c}"/>`).join('');
        const wave = (pts, amp) => `<path d="M${pts.map(([x, y], i) => `${f1(x)},${f1(y + (i % 2 ? amp : -amp))}`).join(' L')}" stroke="${shade(c, 1.35)}" stroke-width=".6" fill="none" stroke-linejoin="round" stroke-linecap="round" opacity=".45"/>`;
        // The hair on top of the head. Texture shows on its outline and along the hairline.
        const cap = (depth, op = 1) => {
            const base = `<path d="M${cx - rx - 0.6},${cy - 3} C${cx - rx - 1.2},${top - 6} ${cx + rx + 1.2},${top - 6} ${cx + rx + 0.6},${cy - 3} C${cx + rx - 3},${top + depth} ${cx - rx + 3},${top + depth} ${cx - rx - 0.6},${cy - 3} Z" fill="${c}" opacity="${op}"/>`;
            return base;
        };
        // Long hair behind the head: straight falls flat, wavy ripples, curly and coily get volume (coily shrinks up a bit).
        // It starts up on the crown (under the top hair) and rounds over the sides, so there are no corners by the ears.
        const backLong = (len, wavyStyle, force) => {
            const tx = force || 'straight';
            const L = tx === 'coily' ? len * 0.7 : len, w = tx === 'coily' ? 3 : tx === 'curly' ? 1.8 : 0;
            const xl = cx - rx - 3.4 - w, xr = cx + rx + 3.4 + w, y1 = cy + ry + L, ys = cy - 1;      // sides run from ys down to y1
            const head = `M${cx},${f1(top - 1)} C${f1(cx - rx - 1)},${f1(top - 1)} ${f1(xl)},${f1(top + 4)} ${f1(xl)},${f1(ys)}`;
            const headR = `C${f1(xr)},${f1(top + 4)} ${f1(cx + rx + 1)},${f1(top - 1)} ${cx},${f1(top - 1)} Z`;
            if (tx === 'straight') {
                const d = `${head} L${f1(xl - 0.4)},${f1(y1 - 2.5)} Q${f1(xl - 0.4)},${f1(y1)} ${f1(xl + 2.5)},${f1(y1)} L${f1(xr - 2.5)},${f1(y1)} Q${f1(xr + 0.4)},${f1(y1)} ${f1(xr + 0.4)},${f1(y1 - 2.5)} L${f1(xr)},${f1(ys)} ${headR}`;
                return `<path d="${d}" fill="${c}"/>`;
            }
            if (tx === 'wavy') {
                // Smooth S-curve ripples down each side (cubic curves, so no points where they meet) and a soft scalloped hem.
                const n = 3, seg = (y1 - ys) / n, amp = 1.8;
                let d = head;
                for (let k = 1; k <= n; k++) { const ya = ys + seg * (k - 1), yb = ys + seg * k, s2 = k % 2 ? -1 : 1; d += ` C${f1(xl + s2 * amp)},${f1(ya + seg * 0.35)} ${f1(xl + s2 * amp)},${f1(yb - seg * 0.35)} ${f1(xl)},${f1(yb)}`; }
                for (let k = 1; k <= 3; k++) { const xa = xl + (xr - xl) * (k - 1) / 3, xb = xl + (xr - xl) * k / 3; d += ` C${f1(xa + 1.5)},${f1(y1 + 2.4)} ${f1(xb - 1.5)},${f1(y1 + 2.4)} ${f1(xb)},${f1(y1)}`; }
                for (let k = n; k >= 1; k--) { const ya = ys + seg * (k - 1), yb = ys + seg * k, s2 = k % 2 ? 1 : -1; d += ` C${f1(xr + s2 * amp)},${f1(yb - seg * 0.35)} ${f1(xr + s2 * amp)},${f1(ya + seg * 0.35)} ${f1(xr)},${f1(ya)}`; }
                return `<path d="${d} ${headR}" fill="${c}"/>` + [-1, 1].map(s2 => wave(Array.from({ length: 7 }, (_, k) => [cx + s2 * (rx + 1.8), cy - 1 + k * (ry + L) / 6.5]), 1)).join('');
            }
            // Curly/coily: a rounded mass with curls along its sides and bottom.
            const d = `${head} L${f1(xl)},${f1(y1 - 3)} Q${f1(xl)},${f1(y1 + 1)} ${f1(xl + 4)},${f1(y1 + 1)} L${f1(xr - 4)},${f1(y1 + 1)} Q${f1(xr)},${f1(y1 + 1)} ${f1(xr)},${f1(y1 - 3)} L${f1(xr)},${f1(ys)} ${headR}`;
            const r = tx === 'coily' ? 2.2 : 2.6, side = (s2) => Array.from({ length: 6 }, (_, k) => [s2 < 0 ? xl + 0.4 : xr - 0.4, cy - 2 + k * (y1 - cy) / 5.4]);
            const bottom = Array.from({ length: 6 }, (_, k) => [xl + 2 + k * (xr - xl - 4) / 5, y1 + 0.6]);
            return `<path d="${d}" fill="${c}"/>` + dots(side(-1), r) + dots(side(1), r) + dots(bottom, r);
        };
        const curls = (n, r, yOff = 0) => { let o = ''; for (let i = 0; i <= n; i++) { const a = Math.PI * (1.05 + 0.9 * i / n); o += `<circle cx="${(cx + Math.cos(a) * (rx + 0.8)).toFixed(1)}" cy="${(cy - 2 + yOff + Math.sin(a) * (ry + 0.6)).toFixed(1)}" r="${r}" fill="${c}"/>`; } return o; };
        // Shorter hair that hangs below the ears (bob, mullet): texture along its bottom edge.
        const hem = (y, x0, x1) => tex === 'straight' ? '' : tex === 'wavy' ? wave(Array.from({ length: 7 }, (_, i) => [x0 + i * (x1 - x0) / 6, y - 1]), 0.7) : dots(Array.from({ length: 6 }, (_, i) => [x0 + i * (x1 - x0) / 5, y]), tex === 'coily' ? 2 : 2.3);
        const puff = (x, y, rx2, ry2) => `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(Math.max(rx2, ry2) * (tex === 'coily' ? 0.95 : 0.85))}" fill="${c}"/>` + dots([[x - rx2 * 0.7, y - ry2 * 0.5], [x + rx2 * 0.7, y - ry2 * 0.5], [x, y + ry2 * 0.7]], 1.5);
        const chain = (x0, y0, x1, y1, n, r) => { let o = ''; for (let i = 0; i < n; i++) { const t = i / (n - 1), x = x0 + (x1 - x0) * t + (i % 2 ? 0.5 : -0.5), y = y0 + (y1 - y0) * t; o += `<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="${r}" ry="${f1(r * 1.15)}" fill="${c}" stroke="${shade(c, 0.68)}" stroke-width=".45"/>`; } return o; };
        const tie = (x, y, col = '#E76F51') => `<circle cx="${f1(x)}" cy="${f1(y)}" r="1.1" fill="${col}"/>`;
        const zig = (y, x0, x1, n, h) => { let d = `M${f1(x0)},${f1(y)}`; for (let i = 1; i <= n; i++) d += ` L${f1(x0 + (x1 - x0) * (i - 0.5) / n)},${f1(y + h)} L${f1(x0 + (x1 - x0) * i / n)},${f1(y)}`; return d; };
        switch (style) {
            case 'boxbraids': return { back: backLong(14, false, 'straight') + Array.from({ length: 11 }, (_, i) => { const x = cx - rx - 3 + i * (2 * rx + 6) / 10; return `<path d="M${f1(x)},${f1(cy - 3)} L${f1(x + (x < cx ? -0.6 : 0.6))},${f1(cy + ry + 13.5)}" stroke="${shade(c, 0.62)}" stroke-width=".55"/>`; }).join('') + tie(cx - rx - 2, cy + ry + 14, '#F6C443') + tie(cx + rx + 2, cy + ry + 14, '#F6C443'), front: cap(5.5) + [-6, -2, 2, 6].map(d => `<path d="M${cx + d},${f1(top - 0.5)} L${f1(cx + d * 1.3)},${f1(top + 5)}" stroke="${shade(c, 0.6)}" stroke-width=".5"/>`).join('') };
            case 'cornrows': return { front: cap(4.6, 0.95) + [-9, -4.5, 0, 4.5, 9].map(d => `<path d="M${f1(cx + d * 0.95)},${f1(top + 5.5)} Q${f1(cx + d * 1.05)},${f1(top + 1)} ${f1(cx + d * 0.7)},${f1(top - 1.6)}" stroke="${shade(c, 0.55)}" stroke-width=".7" fill="none" stroke-dasharray="1.2 .5"/>`).join('') };
            case 'frenchbraid': return { back: chain(cx + rx + 1.2, cy + 2, cx + rx + 2.6, cy + ry + 9, 7, 2.1) + tie(cx + rx + 2.6, cy + ry + 11), front: cap(6) + chain(cx - 0.5, top - 0.6, cx + 1.5, top + 4.2, 3, 1.5) };
            case 'twobraids': return { back: [-1, 1].map(d => chain(cx + d * (rx + 1.6), cy - 1, cx + d * (rx + 3), cy + ry + 12, 8, 2.1) + tie(cx + d * (rx + 3), cy + ry + 14)).join(''), front: cap(6.5) + `<path d="M${cx},${f1(top - 1)} L${cx},${f1(top + 4)}" stroke="${shade(c, 0.6)}" stroke-width=".5"/>` };
            case 'fishtail': return { back: backLong(1), front: cap(6) + `<path d="M${cx + 5},${f1(top - 0.5)} C${cx - 4},${f1(top + 1)} ${f1(cx - rx)},${f1(top + 6)} ${f1(cx - rx - 0.6)},${f1(cy + 3)} L${f1(cx - rx + 1.5)},${f1(cy + 3)} C${f1(cx - rx + 2)},${f1(top + 7)} ${cx - 3},${f1(top + 4)} ${cx + 5},${f1(top + 3)} Z" fill="${c}"/>` + chain(cx - rx - 0.4, cy + 4, cx - rx + 3.5, (g.sy || cy + ry + 7) + 9, 8, 1.9) + tie(cx - rx + 3.6, (g.sy || cy + ry + 7) + 11) };
            case 'crownbraid': return { front: cap(5.5) + Array.from({ length: 10 }, (_, i) => { const a = Math.PI * (1.08 + 0.84 * i / 9), x = cx + Math.cos(a) * (rx - 1.4), y = cy - 4 + Math.sin(a) * (ry - 2.6); return `<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="1.9" ry="1.5" fill="${shade(c, 1.12)}" stroke="${shade(c, 0.68)}" stroke-width=".45" transform="rotate(${f1(a * 180 / Math.PI + 90)} ${f1(x)} ${f1(y)})"/>`; }).join('') };
            case 'spacebuns': return { back: [-1, 1].map(d => `<circle cx="${f1(cx + d * (rx - 3.5))}" cy="${f1(top - 1)}" r="4.4" fill="${c}"/><path d="M${f1(cx + d * (rx - 3.5) - 2.4)},${f1(top - 1)} a2.4,2.4 0 1,1 2.4,2.4" stroke="${shade(c, 0.68)}" stroke-width=".6" fill="none"/>`).join(''), front: cap(5) };
            case 'halfup': return { back: backLong(10, false, tex === 'straight' ? 'straight' : 'wavy') + `<circle cx="${cx}" cy="${f1(top - 1.6)}" r="3.2" fill="${c}"/>`, front: cap(5.5) + tie(cx, top + 0.4) };
            case 'messybun': return { back: `<circle cx="${cx + 1}" cy="${f1(top - 3)}" r="5" fill="${c}"/><path d="M${cx - 3},${f1(top - 6)} q-3,-2 -2,2 M${cx + 5},${f1(top - 6.5)} q3,-2 2.4,2" stroke="${c}" stroke-width="1" fill="none"/>`, front: cap(5) + [-1, 1].map(d => `<path d="M${f1(cx + d * (rx - 0.8))},${f1(cy - 4)} q${-d * 1.6},5 ${d * 0.6},9.5" stroke="${c}" stroke-width=".9" fill="none" stroke-linecap="round"/>`).join('') };
            case 'sidepony': return { back: `<ellipse cx="${f1(cx - rx - 2.6)}" cy="${f1(cy + 5)}" rx="3.4" ry="9" fill="${c}" transform="rotate(-14 ${f1(cx - rx - 2.6)} ${f1(cy + 5)})"/>`, front: cap(5) + tie(cx - rx + 0.6, cy - 4) };
            case 'bangs': return { back: backLong(11, false, tex === 'straight' ? 'straight' : 'wavy'), front: cap(6) + `<path d="M${f1(cx - rx + 0.3)},${f1(top + 5)} C${f1(cx - rx)},${f1(top - 3)} ${f1(cx + rx)},${f1(top - 3)} ${f1(cx + rx - 0.3)},${f1(top + 5)} L${f1(cx + rx - 1)},${f1(top + 9.6)} L${f1(cx - rx + 1)},${f1(top + 9.6)} Z" fill="${c}"/><path d="M${f1(cx - rx + 1)},${f1(top + 9.6)} L${f1(cx + rx - 1)},${f1(top + 9.6)}" stroke="${shade(c, 0.75)}" stroke-width=".5"/>` };
            case 'shag': return { back: backLong(4) + `<path d="${zig(cy + ry + 3.5, cx - rx - 3, cx + rx + 3, 7, 2.2)}" stroke="${c}" stroke-width="2.4" fill="none"/>`, front: cap(6.5) + `<path d="${zig(top + 6, cx - rx + 1.5, cx + rx - 1.5, 6, 3.4)}" stroke="${c}" stroke-width="2.2" fill="none" stroke-linejoin="round"/>` };
            case 'wolfcut': return { back: `<path d="M${f1(cx - rx - 2.6)},${f1(cy - 5)} L${f1(cx - rx - 3.2)},${f1(cy + ry - 1)} L${f1(cx - rx)},${f1(cy + ry - 4)} L${f1(cx - rx + 1)},${f1(cy + ry + 3)} L${f1(cx + rx - 1)},${f1(cy + ry + 3)} L${f1(cx + rx)},${f1(cy + ry - 4)} L${f1(cx + rx + 3.2)},${f1(cy + ry - 1)} L${f1(cx + rx + 2.6)},${f1(cy - 5)} Z" fill="${c}"/>`, front: cap(7) + `<path d="${zig(top + 7, cx - rx + 1, cx + rx - 1, 7, 3.8)}" stroke="${c}" stroke-width="2.4" fill="none" stroke-linejoin="round"/>` };
            case 'bowl': return { front: `<path d="M${f1(cx - rx - 1.2)},${f1(cy - 1)} C${f1(cx - rx - 1.8)},${f1(top - 6.5)} ${f1(cx + rx + 1.8)},${f1(top - 6.5)} ${f1(cx + rx + 1.2)},${f1(cy - 1)} L${f1(cx + rx - 0.6)},${f1(cy - 1)} L${f1(cx + rx - 1.2)},${f1(top + 10)} L${f1(cx - rx + 1.2)},${f1(top + 10)} L${f1(cx - rx + 0.6)},${f1(cy - 1)} Z" fill="${c}"/>` };
            case 'spiky': return { front: cap(4.5) + [-9, -6, -3, 0, 3, 6, 9].map(d => `<path d="M${f1(cx + d - 1.7)},${f1(top + 3)} L${f1(cx + d * 1.15)},${f1(top - 4.5 - (Math.abs(d) < 5 ? 1.5 : 0))} L${f1(cx + d + 1.7)},${f1(top + 3)} Z" fill="${c}"/>`).join('') };
            case 'flattop': return { front: cap(4.2, 0.9) + `<rect x="${f1(cx - rx + 1.6)}" y="${f1(top - 6.5)}" width="${f1(2 * rx - 3.2)}" height="9" rx="1.4" fill="${c}"/>` };
            case 'bantu': return { front: cap(4, 0.9) + [[-8, 3], [-4, -1.5], [0, -2.8], [4, -1.5], [8, 3]].map(([dx, dy]) => `<circle cx="${cx + dx}" cy="${f1(top + dy)}" r="2.6" fill="${c}"/><path d="M${cx + dx - 1.4},${f1(top + dy)} a1.4,1.4 0 1,1 1.4,1.4" stroke="${shade(c, 0.62)}" stroke-width=".55" fill="none"/>`).join('') };
            case 'combover': return { front: cap(4, 0.6) + `<path d="M${f1(cx - rx + 1)},${f1(top + 6)} C${cx - 5},${f1(top - 1.5)} ${cx + 6},${f1(top - 1.5)} ${f1(cx + rx - 1)},${f1(top + 4)} Q${cx},${f1(top + 2)} ${f1(cx - rx + 1)},${f1(top + 6)} Z" fill="${c}"/>` + [-4, 0, 4].map(d => `<path d="M${cx + d - 4},${f1(top + 4)} Q${cx + d},${f1(top)} ${cx + d + 5},${f1(top + 2)}" stroke="${shade(c, 0.7)}" stroke-width=".4" fill="none"/>`).join('') };
            case 'bald': return { front: '' };
            case 'wisps': return { front: `<path d="M${cx - 3},${top + 2} q1,-5 3.5,-1.5 M${cx + 0.5},${top + 1.5} q2,-4.5 3.8,-0.5" stroke="${c}" stroke-width="1.4" fill="none" stroke-linecap="round"/>` };
            case 'tuft': return { front: cap(3, 0.55) + `<path d="M${cx - 1},${top + 1} q2,-6 4,-2 q-1.5,-0.5 -2,1.5" stroke="${c}" stroke-width="1.6" fill="none" stroke-linecap="round"/>` };
            case 'short': return { front: cap(5) };
            case 'buzz': return { front: cap(4, 0.55) };
            case 'shaved': return { front: cap(3.5, 0.3) };
            case 'sidepart': return { front: cap(5.5) + `<path d="M${cx - rx},${cy - 5} Q${cx - 5},${top + 11} ${cx + 4},${top + 3} L${cx - 3},${top + 2} Z" fill="${c}"/>` };
            case 'pixie': return { front: cap(7) + `<path d="M${cx - rx + 1},${top + 7} l3,3 l2,-3 l3,3 l2,-3 l3,2" stroke="${c}" stroke-width="2" fill="none"/>` };
            case 'slicked': return { front: cap(4.5) + `<path d="M${cx - 6},${top + 1} Q${cx},${top - 1} ${cx + 6},${top + 1}" stroke="#fff" stroke-opacity=".35" stroke-width="1" fill="none"/>` };
            case 'bob': return { back: `<path d="M${cx - rx - 2.6},${cy - 5} L${cx - rx - 2.8},${cy + ry - 3} Q${cx},${cy + ry + 1} ${cx + rx + 2.8},${cy + ry - 3} L${cx + rx + 2.6},${cy - 5} Z" fill="${c}"/>`, front: cap(9) };
            case 'curlybob': return { back: `<path d="M${cx - rx - 4},${cy - 5} L${cx - rx - 4.3},${cy + ry - 3} Q${cx},${cy + ry + 1} ${cx + rx + 4.3},${cy + ry - 3} L${cx + rx + 4},${cy - 5} Z" fill="${c}"/>` + hem(cy + ry - 2, cx - rx - 3.5, cx + rx + 3.5), front: curls(8, tex === 'coily' ? 2.8 : 3.1) + cap(7) };
            case 'longside': return { back: backLong(11), front: cap(5) + `<path d="M${cx + 4},${top - 0.5} C${cx - 4},${top + 1} ${cx - rx - 1},${top + 6} ${cx - rx - 0.8},${cy + 4} L${cx - rx + 1.6},${cy + 2} C${cx - rx + 2},${top + 9} ${cx - 2},${top + 9} ${cx + rx - 1},${top + 6} C${cx + rx},${top + 2} ${cx + 9},${top - 1} ${cx + 4},${top - 0.5} Z" fill="${c}"/><path d="M${cx + 4},${top} Q${cx - 3},${top + 2.5} ${cx - rx + 1},${top + 8}" stroke="${shade(c, 1.3)}" stroke-width=".6" fill="none" opacity=".6"/>` };
            case 'longcurls': return { back: backLong(11, false, tex === 'coily' ? 'coily' : 'curly'), front: curls(9, tex === 'coily' ? 2.6 : 3) + cap(6) };
            case 'puffs': return { back: puff(cx - rx + 1, top - 1, 6, 6) + puff(cx + rx - 1, top - 1, 6, 6), front: cap(5) };
            case 'long': return { back: backLong(11), front: cap(6.5) };
            case 'waves': return { back: backLong(11, true, 'wavy'), front: cap(6) };
            case 'ponytail': return { back: `<ellipse cx="${cx + rx + 2}" cy="${cy + 2}" rx="3.4" ry="8" fill="${c}" transform="rotate(12 ${cx + rx + 2} ${cy + 2})"/>`, front: cap(5) + `<circle cx="${cx + rx}" cy="${cy - 6}" r="1.4" fill="#E76F51"/>` };
            case 'pigtails': return { back: `<ellipse cx="${cx - rx - 3}" cy="${cy + 1}" rx="3.3" ry="5.5" fill="${c}"/><ellipse cx="${cx + rx + 3}" cy="${cy + 1}" rx="3.3" ry="5.5" fill="${c}"/>`, front: cap(6) };
            case 'bun': return { back: `<circle cx="${cx}" cy="${top - 2.5}" r="4.6" fill="${c}"/>`, front: cap(5) };
            case 'braids': return { back: [-1, 1].map(d => { let o = ''; for (let i = 0; i < 6; i++) o += `<ellipse cx="${cx + d * (rx + 1.6)}" cy="${cy - 1 + i * 3.6}" rx="2.1" ry="2.1" fill="${c}" stroke="${shade(c, 0.75)}" stroke-width=".4"/>`; return o; }).join(''), front: cap(5.5) };
            case 'curly': return { back: curls(9, 3.6, 3) + `<circle cx="${cx - rx - 1}" cy="${cy + 4}" r="3.3" fill="${c}"/><circle cx="${cx + rx + 1}" cy="${cy + 4}" r="3.3" fill="${c}"/>`, front: curls(8, 3.2) };
            case 'afro': return { back: `<circle cx="${cx}" cy="${cy - 5}" r="${rx + 8}" fill="${c}"/>`, front: cap(4.2) };
            case 'locs': return { back: backLong(12, false, 'straight') + [-8, -5, -2, 2, 5, 8].map(d => `<line x1="${cx + d * 1.5}" y1="${cy - 4}" x2="${cx + d * 1.6}" y2="${cy + ry + 11}" stroke="${shade(c, 0.7)}" stroke-width=".8"/>`).join(''), front: cap(5.5) };
            case 'sideswept': return { back: backLong(12, true, 'wavy'), front: cap(5) + `<path d="M${cx + 5},${top - 0.5} C${cx - 3},${top + 0.5} ${cx - rx - 1.5},${top + 5} ${cx - rx - 1.2},${cy + 2} C${cx - rx - 3.6},${cy + 7} ${cx - rx + 0.6},${cy + 11} ${cx - rx - 2},${cy + ry + 5} L${cx - rx + 1.4},${cy + ry + 4} C${cx - rx + 3.2},${cy + 10} ${cx - rx},${cy + 6} ${cx - rx + 2},${cy + 1} C${cx - rx + 2.5},${top + 9.5} ${cx - 2},${top + 8.5} ${cx + rx - 1},${top + 6} C${cx + rx},${top + 2} ${cx + 9},${top - 1} ${cx + 5},${top - 0.5} Z" fill="${c}" stroke="${shade(c, 0.7)}" stroke-width=".55" stroke-linejoin="round"/><path d="M${cx + 5},${top} C${cx - 2},${top + 2} ${cx - rx + 1},${top + 6} ${cx - rx + 0.5},${cy + 3}" stroke="${shade(c, 1.3)}" stroke-width=".7" fill="none" opacity=".55"/>` };
            case 'curtainbangs': return { back: backLong(11), front: cap(5.5) + [-1, 1].map(d => `<path d="M${cx},${top - 1} C${cx + d * 4},${top + 1} ${cx + d * (rx - 1)},${top + 5} ${cx + d * (rx + 0.5)},${cy + 1} L${cx + d * (rx - 2)},${cy - 1} C${cx + d * (rx - 3)},${top + 9} ${cx + d * 4},${top + 6.5} ${cx},${top + 2} Z" fill="${c}" stroke="${shade(c, 0.7)}" stroke-width=".55" stroke-linejoin="round"/>`).join('') };
            case 'highpony': return { back: `<path d="M${cx + 1},${top - 2.5} C${cx + 12},${top - 9} ${cx + 18},${top + 3} ${cx + 15.5},${cy + 9} C${cx + 14.5},${cy + 2} ${cx + 11},${top + 3} ${cx + 3},${top + 1} Z" fill="${c}"/>`, front: cap(4.5) + `<path d="M${cx - 7},${top + 1} Q${cx},${top - 3} ${cx + 7},${top + 1}" stroke="#fff" stroke-opacity=".3" stroke-width=".9" fill="none"/><ellipse cx="${cx + 2.5}" cy="${top - 2.6}" rx="1.8" ry="1.3" fill="#E76F51"/>` };
            case 'lob': return { back: backLong(2.5) + hem(cy + ry + 2, cx - rx - 2.5, cx + rx + 2.5), front: cap(6) + `<path d="M${cx + 4},${top - 0.5} C${cx - 4},${top + 1} ${cx - rx},${top + 6} ${cx - rx - 0.6},${cy + 2} L${cx - rx + 1.6},${cy} C${cx - rx + 2},${top + 9} ${cx - 2},${top + 8} ${cx + 4},${top + 3} Z" fill="${c}" stroke="${shade(c, 0.7)}" stroke-width=".55" stroke-linejoin="round"/>` };
            case 'quiff': return { front: cap(4.5) + `<path d="M${cx - 9},${top + 4} C${cx - 10},${top - 6} ${cx + 2},${top - 9.5} ${cx + 9},${top - 4.5} C${cx + 11.5},${top - 2} ${cx + 8.5},${top + 3} ${cx + 6},${top + 4} Q${cx},${top + 1} ${cx - 9},${top + 4} Z" fill="${c}"/><path d="M${cx - 6},${top + 1} C${cx - 5},${top - 5} ${cx + 3},${top - 7} ${cx + 8},${top - 3.5}" stroke="${shade(c, 1.35)}" stroke-width=".7" fill="none" opacity=".6"/>` };
            case 'fade': return { front: cap(4, 0.32) + `<path d="M${cx - rx + 2.5},${top + 5} C${cx - rx + 1},${top - 4} ${cx + rx - 1},${top - 4} ${cx + rx - 2.5},${top + 5} Q${cx},${top + 2} ${cx - rx + 2.5},${top + 5} Z" fill="${c}"/>` + [-5, -2, 1, 4].map(d => `<path d="M${cx + d},${top + 2} l1.4,-3" stroke="${shade(c, 1.35)}" stroke-width=".6" opacity=".55"/>`).join('') };
            case 'crop': return { front: cap(6) + `<path d="M${cx - rx + 1.5},${top + 4} L${cx + rx - 1.5},${top + 4} L${cx + rx - 2},${top + 8} L${cx + 7},${top + 7} L${cx + 4.5},${top + 10} L${cx + 1.5},${top + 7.5} L${cx - 1.5},${top + 10.2} L${cx - 4.5},${top + 7.6} L${cx - 7.5},${top + 9.8} L${cx - rx + 2},${top + 7.5} Z" fill="${c}" stroke="${shade(c, 0.7)}" stroke-width=".55" stroke-linejoin="round"/>` };
            case 'curtains': return { back: `<path d="M${cx - rx - 1.6},${cy - 5} L${cx - rx - 1.7},${cy} Q${cx - rx - 1.7},${cy + 3.5} ${cx - rx + 2},${cy + 3.5} L${cx + rx - 2},${cy + 3.5} Q${cx + rx + 1.7},${cy + 3.5} ${cx + rx + 1.7},${cy} L${cx + rx + 1.6},${cy - 5} Z" fill="${c}"/>`, front: cap(6) + [-1, 1].map(d => `<path d="M${cx},${top - 0.5} C${cx + d * 4},${top + 1} ${cx + d * (rx - 1)},${top + 4.5} ${cx + d * (rx + 0.2)},${cy - 1.5} L${cx + d * (rx - 2.2)},${cy - 3} C${cx + d * (rx - 3)},${top + 8} ${cx + d * 4},${top + 6} ${cx},${top + 2} Z" fill="${c}" stroke="${shade(c, 0.7)}" stroke-width=".55" stroke-linejoin="round"/>`).join('') };
            case 'pomp': return { front: cap(4.5) + `<path d="M${cx - 10},${top + 3} C${cx - 11},${top - 9} ${cx + 10},${top - 10.5} ${cx + 10},${top + 2} Q${cx},${top - 1} ${cx - 10},${top + 3} Z" fill="${c}"/><path d="M${cx - 7},${top - 2} Q${cx},${top - 8} ${cx + 7},${top - 3}" stroke="#fff" stroke-opacity=".35" stroke-width=".9" fill="none"/>` };
            case 'surfer': return { back: `<path d="M${cx - rx - 2.4},${cy - 5} L${cx - rx - 2.6},${cy + 6} L${cx - rx},${cy + 4} L${cx - rx + 1},${cy + 7} L${cx + rx - 1},${cy + 7} L${cx + rx},${cy + 4} L${cx + rx + 2.6},${cy + 6} L${cx + rx + 2.4},${cy - 5} Z" fill="${c}"/>`, front: cap(6) + `<path d="M${cx + 6},${top - 0.5} C${cx - 2},${top + 0.5} ${cx - rx},${top + 4} ${cx - rx - 0.5},${top + 9} L${cx - rx + 2.5},${top + 8} L${cx - 4},${top + 9.5} L${cx - 1},${top + 7.5} L${cx + 3},${top + 8.5} C${cx + 6},${top + 5} ${cx + rx},${top + 4} ${cx + 6},${top - 0.5} Z" fill="${c}" stroke="${shade(c, 0.7)}" stroke-width=".55" stroke-linejoin="round"/>` };
            case 'manbun': return { back: `<circle cx="${cx + 2}" cy="${top - 3}" r="3.8" fill="${c}"/>`, front: cap(4.5) + [-6, -3, 0, 3, 6].map(d => `<path d="M${cx + d},${top + 4} Q${cx + d * 0.6},${top} ${cx + 2},${top - 2}" stroke="${shade(c, 1.3)}" stroke-width=".5" fill="none" opacity=".5"/>`).join('') };
            case 'twists': return { front: cap(4.5) + Array.from({ length: 9 }, (_, i) => { const a = Math.PI * (1.08 + 0.84 * i / 8), x = cx + Math.cos(a) * (rx - 1), y = cy - 3 + Math.sin(a) * (ry - 0.5), ang = (a * 180 / Math.PI) + 90; return `<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="1.3" ry="3" fill="${c}" stroke="${shade(c, 0.7)}" stroke-width=".35" transform="rotate(${f1(ang)} ${f1(x)} ${f1(y)})"/>`; }).join('') };
            case 'waves360': return { front: cap(4.2, 0.9) + [0, 1, 2, 3].map(k => `<path d="M${cx - 3 - k * 2.6},${top + 2.6 + k * 0.6} Q${cx},${top - 1.2 - k * 1.6} ${cx + 3 + k * 2.6},${top + 2.6 + k * 0.6}" stroke="${shade(c, 1.5)}" stroke-width=".5" fill="none" opacity=".55"/>`).join('') };
            case 'crewcut': return { front: cap(4.4, 0.8) + `<path d="M${f1(cx - rx + 3)},${f1(top + 4)} C${f1(cx - rx + 3)},${f1(top - 2.6)} ${f1(cx + rx - 3)},${f1(top - 2.6)} ${f1(cx + rx - 3)},${f1(top + 4)} Q${cx},${f1(top + 2.6)} ${f1(cx - rx + 3)},${f1(top + 4)} Z" fill="${c}"/>` };
            case 'ivy': return { front: cap(4.8) + `<path d="M${f1(cx - 5)},${f1(top - 1)} C${f1(cx - 1)},${f1(top - 4)} ${f1(cx + 8)},${f1(top - 3.6)} ${f1(cx + rx - 1)},${f1(top + 4)} Q${f1(cx + 3)},${f1(top + 2.4)} ${f1(cx - 5)},${f1(top + 3)} Z" fill="${c}"/><path d="M${f1(cx - 5)},${f1(top - 0.6)} L${f1(cx - 5.4)},${f1(top + 4)}" stroke="${shade(c, 0.62)}" stroke-width=".55" stroke-linecap="round"/>` };
            case 'caesar': return { front: cap(5.5) + `<path d="M${f1(cx - rx + 1.2)},${f1(top + 3)} C${f1(cx - 4)},${f1(top + 1.6)} ${f1(cx + 4)},${f1(top + 1.6)} ${f1(cx + rx - 1.2)},${f1(top + 3)} L${f1(cx + rx - 1.6)},${f1(top + 6.6)} Q${cx},${f1(top + 5.6)} ${f1(cx - rx + 1.6)},${f1(top + 6.6)} Z" fill="${c}"/><path d="M${f1(cx - rx + 1.6)},${f1(top + 6.6)} Q${cx},${f1(top + 5.6)} ${f1(cx + rx - 1.6)},${f1(top + 6.6)}" stroke="${shade(c, 0.72)}" stroke-width=".5" fill="none"/>` };
            case 'brushup': return { front: cap(4.5) + `<path d="M${f1(cx - 9)},${f1(top + 3.5)} C${f1(cx - 9.5)},${f1(top - 5)} ${f1(cx + 9.5)},${f1(top - 5)} ${f1(cx + 9)},${f1(top + 3.5)} Q${cx},${f1(top + 1)} ${f1(cx - 9)},${f1(top + 3.5)} Z" fill="${c}"/>` + [-6, -3, 0, 3, 6].map(d => `<path d="M${f1(cx + d * 1.1)},${f1(top + 2.5)} L${f1(cx + d * 1.25)},${f1(top - 2.6)}" stroke="${shade(c, 0.7)}" stroke-width=".45" stroke-linecap="round"/>`).join('') };
            case 'messy': return { front: cap(5.5) + [[-9, 2.5, -2], [-5, -1.8, -1], [-1, -3, 1.4], [3.5, -2.6, -1.2], [7.5, -0.6, 1.6], [10, 2.8, 2]].map(([dx, dy, lean]) => `<path d="M${f1(cx + dx - 2.4)},${f1(top + dy + 3.4)} Q${f1(cx + dx + lean)},${f1(top + dy - 2.6)} ${f1(cx + dx + 2.4)},${f1(top + dy + 3.4)} Z" fill="${c}"/>`).join('') };
            case 'sweptfringe': return { front: cap(5) + `<path d="M${f1(cx + rx - 1)},${f1(top + 3)} C${f1(cx + 4)},${f1(top - 1.6)} ${f1(cx - 6)},${f1(top + 1)} ${f1(cx - rx + 0.4)},${f1(top + 10)} L${f1(cx - rx + 3)},${f1(top + 9)} L${f1(cx - 5)},${f1(top + 8.4)} L${f1(cx - 1)},${f1(top + 7)} C${f1(cx + 4)},${f1(top + 5.2)} ${f1(cx + 8)},${f1(top + 5)} ${f1(cx + rx - 1.4)},${f1(top + 5.6)} Z" fill="${c}" stroke="${shade(c, 0.7)}" stroke-width=".5" stroke-linejoin="round"/>` };
            case 'fauxhawk': return { front: cap(4, 0.45) + `<path d="M${f1(cx - 6)},${f1(top + 4)} L${f1(cx - 4.5)},${f1(top - 2)} L${f1(cx - 2)},${f1(top + 0.4)} L${f1(cx)},${f1(top - 5)} L${f1(cx + 2)},${f1(top + 0.4)} L${f1(cx + 4.5)},${f1(top - 2)} L${f1(cx + 6)},${f1(top + 4)} Q${cx},${f1(top + 2.4)} ${f1(cx - 6)},${f1(top + 4)} Z" fill="${c}" stroke-linejoin="round"/>` };
            case 'flow': return { back: `<path d="M${f1(cx - rx - 2.2)},${f1(cy - 6)} C${f1(cx - rx - 3)},${f1(cy + 4)} ${f1(cx - rx - 2)},${f1(cy + 8)} ${f1(cx - rx - 5)},${f1(cy + 11)} C${f1(cx - rx)},${f1(cy + 11)} ${f1(cx - rx + 1)},${f1(cy + 8)} ${f1(cx - rx + 1)},${f1(cy + 4)} L${f1(cx + rx - 1)},${f1(cy + 4)} C${f1(cx + rx - 1)},${f1(cy + 8)} ${f1(cx + rx)},${f1(cy + 11)} ${f1(cx + rx + 5)},${f1(cy + 11)} C${f1(cx + rx + 2)},${f1(cy + 8)} ${f1(cx + rx + 3)},${f1(cy + 4)} ${f1(cx + rx + 2.2)},${f1(cy - 6)} Z" fill="${c}"/>`, front: cap(6.5) + `<path d="M${f1(cx + 6)},${f1(top - 0.6)} C${f1(cx - 3)},${f1(top + 0.4)} ${f1(cx - rx)},${f1(top + 4)} ${f1(cx - rx - 0.5)},${f1(top + 9)} L${f1(cx - rx + 2.6)},${f1(top + 8)} C${f1(cx - 4)},${f1(top + 6)} ${f1(cx + 3)},${f1(top + 5)} ${f1(cx + rx)},${f1(top + 5)} C${f1(cx + rx)},${f1(top + 1.6)} ${f1(cx + 9)},${f1(top - 0.8)} ${f1(cx + 6)},${f1(top - 0.6)} Z" fill="${c}" stroke="${shade(c, 0.7)}" stroke-width=".5" stroke-linejoin="round"/>` };
            case 'taper': return { front: cap(4, 0.5) + `<path d="M${f1(cx - rx + 2.5)},${f1(top + 5)} C${f1(cx - rx + 1)},${f1(top - 4)} ${f1(cx + rx + 1)},${f1(top - 3)} ${f1(cx + rx - 1)},${f1(top + 6)} C${f1(cx + 5)},${f1(top + 2.4)} ${f1(cx - 3)},${f1(top + 2.6)} ${f1(cx - rx + 2.5)},${f1(top + 5)} Z" fill="${c}"/>` + [-4, 0, 4].map(d => `<path d="M${f1(cx + d - 4)},${f1(top + 2.6)} Q${f1(cx + d)},${f1(top - 1.4)} ${f1(cx + d + 6)},${f1(top + 1)}" stroke="${shade(c, 0.7)}" stroke-width=".45" fill="none"/>`).join('') };
            case 'topknot': return { back: `<circle cx="${cx}" cy="${f1(top - 3.4)}" r="3.4" fill="${c}"/><path d="M${f1(cx - 1.8)},${f1(top - 4.6)} a1.8,1.8 0 1,1 1.8,1.8" stroke="${shade(c, 0.68)}" stroke-width=".5" fill="none"/>`, front: cap(3.6, 0.35) + `<path d="M${f1(cx - 8)},${f1(top + 4)} C${f1(cx - 8)},${f1(top - 1.8)} ${f1(cx + 8)},${f1(top - 1.8)} ${f1(cx + 8)},${f1(top + 4)} Q${cx},${f1(top + 2.2)} ${f1(cx - 8)},${f1(top + 4)} Z" fill="${c}"/>` + [-5, 0, 5].map(d => `<path d="M${f1(cx + d)},${f1(top + 3)} Q${f1(cx + d * 0.5)},${f1(top)} ${cx},${f1(top - 1.6)}" stroke="${shade(c, 0.7)}" stroke-width=".45" fill="none"/>`).join('') + tie(cx, top - 0.6, shade(c, 0.5)) };
            case 'sponge': return { front: cap(4.6) + dots(Array.from({ length: 15 }, (_, i) => { const row = i < 5 ? 0 : i < 10 ? 1 : 2, k = i % 5, w = [16, 19, 21][row]; return [cx - w / 2 + k * w / 4, top - 1.4 + row * 2.6]; }), 1.55) };
            case 'locfade': return { front: cap(4, 0.35) + Array.from({ length: 8 }, (_, i) => { const x = cx - 8.5 + i * 17 / 7, lean = (x - cx) * 0.18; return `<path d="M${f1(x)},${f1(top - 1.2 + Math.abs(x - cx) * 0.18)} q${f1(lean)},4 ${f1(lean * 1.6)},${f1(6.4 - Math.abs(x - cx) * 0.12)}" stroke="${c}" stroke-width="2" stroke-linecap="round" fill="none"/><path d="M${f1(x)},${f1(top - 0.2 + Math.abs(x - cx) * 0.18)} q${f1(lean)},3 ${f1(lean * 1.4)},${f1(5)}" stroke="${shade(c, 0.66)}" stroke-width=".4" stroke-dasharray=".8 .6" fill="none"/>`; }).join('') };
            case 'mohawk': return { front: cap(4, 0.3) + `<path d="M${cx - 2.6},${top + 4} Q${cx},${top - 10} ${cx + 2.6},${top + 4} Z" fill="${c}"/>` };
            case 'undercut': return { front: cap(4, 0.35) + `<path d="M${cx - rx + 2},${top + 5} C${cx - rx},${top - 6} ${cx + rx + 3},${top - 5} ${cx + rx + 1},${top + 7} Q${cx + 2},${top + 3} ${cx - rx + 2},${top + 5} Z" fill="${c}"/>` };
            case 'mullet': return { back: `<path d="M${cx - rx - 1},${cy} L${cx - rx},${cy + ry + 4} L${cx + rx},${cy + ry + 4} L${cx + rx + 1},${cy} Z" fill="${c}"/>`, front: cap(5) };
            default: return { front: cap(5) };
        }
    }
    const f1 = (n) => n.toFixed(1);
    // A whole top: the garment's own shape (bare shoulders for tanks and camis), then its details, clipped to the body.
    AV.BODY = (sy) => `M6,64 C7,${sy + 3} 19,${sy - 1} 32,${sy - 1} C45,${sy - 1} 57,${sy + 3} 58,64 Z`;
    AV.topSvg = (w, { cx, sy, outfit, sk2, skin, accent }) => {
        const dk = shade(outfit, 0.72), lt = shade(outfit, 1.3), vdk = shade(outfit, 0.55), body = AV.BODY(sy), bare = shade(skin, 0.94);
        // The accent (second) color goes on trims, collars, hoods and stripes; without one they're shades of the main color.
        const ac = accent || dk, acl = accent || lt, acv = accent || vdk;
        const id = 'avb' + (AV._clip = (AV._clip || 0) + 1);
        const clip = (inner) => `<clipPath id="${id}"><path d="${body}"/></clipPath><g clip-path="url(#${id})">${inner}</g>`;
        const full = (fill = outfit) => `<path d="${body}" fill="${fill}"/>`;
        const crew = (c = ac) => `<path d="M${cx - 5},${sy - 0.6} Q${cx},${sy + 3} ${cx + 5},${sy - 0.6}" stroke="${c}" stroke-width="1.1" fill="none"/>`;
        const vee = (d = 5, c = ac) => `<path d="M${cx - 4.6},${sy - 1} L${cx},${sy + d} L${cx + 4.6},${sy - 1} Z" fill="${sk2}"/><path d="M${cx - 5.2},${sy - 1} L${cx},${sy + d + 0.8} L${cx + 5.2},${sy - 1}" stroke="${c}" stroke-width="1" fill="none" stroke-linejoin="round"/>`;
        const seam = (x1, x2) => `<path d="M${x1},${sy + 2} Q${x1 + (x1 < cx ? 2 : -2)},${sy + 8} ${x2},64" stroke="${dk}" stroke-width=".5" fill="none" opacity=".55"/>`;
        const arms = seam(cx - 15, cx - 14.5) + seam(cx + 15, cx + 14.5);
        const collarPts = (fill, edge) => `<path d="M${cx - 4.8},${sy - 1.4} L${cx - 0.5},${sy + 3.4} L${cx - 7.4},${sy + 2.8} Z M${cx + 4.8},${sy - 1.4} L${cx + 0.5},${sy + 3.4} L${cx + 7.4},${sy + 2.8} Z" fill="${fill}" stroke="${edge}" stroke-width=".45" stroke-linejoin="round"/>`;
        const placket = (n = 2, c = dk) => `<path d="M${cx},${sy + 3} L${cx},64" stroke="${c}" stroke-width=".55"/>` + Array.from({ length: n }, (_, i) => `<circle cx="${cx + 0.9}" cy="${sy + 6 + i * 4}" r=".6" fill="${c}"/>`).join('');
        const lapels = (fill, shirt = '#F4F4F4', deep = 11) => `<path d="M${cx - 5.4},${sy - 1.2} L${cx},${sy + deep} L${cx + 5.4},${sy - 1.2} Z" fill="${shirt}"/><path d="M${cx - 5.4},${sy - 1.2} L${cx - 1.1},${sy + deep} L${cx - 3},64 L${cx - 9.6},${sy + 3.5} L${cx - 6.6},${sy + 2.6} Z M${cx + 5.4},${sy - 1.2} L${cx + 1.1},${sy + deep} L${cx + 3},64 L${cx + 9.6},${sy + 3.5} L${cx + 6.6},${sy + 2.6} Z" fill="${fill}" stroke="${shade(fill, 0.75)}" stroke-width=".4" stroke-linejoin="round"/>`;
        switch (w) {
            case 'vneck': return full() + clip(arms) + vee(5.5);
            case 'tank': return full(bare) + `<path d="M${cx - 9.6},${sy - 0.6} L${cx - 6.4},${sy - 0.6} Q${cx},${sy + 6.5} ${cx + 6.4},${sy - 0.6} L${cx + 9.6},${sy - 0.6} Q${cx + 10.4},${sy + 7} ${cx + 15.5},64 L${cx - 15.5},64 Q${cx - 10.4},${sy + 7} ${cx - 9.6},${sy - 0.6} Z" fill="${outfit}"/><path d="M${cx - 6.4},${sy - 0.6} Q${cx},${sy + 6.5} ${cx + 6.4},${sy - 0.6}" stroke="${ac}" stroke-width=".8" fill="none"/>`;
            case 'muscle': return full(bare) + `<path d="M${cx - 16.5},${sy + 0.8} C${cx - 10},${sy - 1.3} ${cx + 10},${sy - 1.3} ${cx + 16.5},${sy + 0.8} L${cx + 17.8},${sy + 5.5} Q${cx + 14.2},${sy + 8.5} ${cx + 15.6},64 L${cx - 15.6},64 Q${cx - 14.2},${sy + 8.5} ${cx - 17.8},${sy + 5.5} Z" fill="${outfit}"/><path d="M${cx + 17.8},${sy + 5.5} Q${cx + 14.2},${sy + 8.5} ${cx + 15.6},64 M${cx - 17.8},${sy + 5.5} Q${cx - 14.2},${sy + 8.5} ${cx - 15.6},64" stroke="${dk}" stroke-width=".6" fill="none"/>` + crew();
            case 'cami': return full(bare) + `<path d="M${cx - 8},${sy - 0.8} L${cx - 7.4},${sy + 5} M${cx + 8},${sy - 0.8} L${cx + 7.4},${sy + 5}" stroke="${outfit}" stroke-width=".8"/><path d="M${cx - 13},${sy + 6} Q${cx - 7},${sy + 4} ${cx},${sy + 6.5} Q${cx + 7},${sy + 4} ${cx + 13},${sy + 6} Q${cx + 13.5},${sy + 9} ${cx + 15},64 L${cx - 15},64 Q${cx - 13.5},${sy + 9} ${cx - 13},${sy + 6} Z" fill="${outfit}"/><path d="M${cx - 13},${sy + 6} Q${cx - 7},${sy + 4} ${cx},${sy + 6.5} Q${cx + 7},${sy + 4} ${cx + 13},${sy + 6}" stroke="${acl}" stroke-width=".6" fill="none"/>`;
            case 'offshoulder': return full(bare) + clip(`<path d="M0,${sy + 5.5} Q${cx},${sy + 3.5} 64,${sy + 5.5} L64,64 L0,64 Z" fill="${outfit}"/><path d="M0,${sy + 5.5} Q${cx},${sy + 3.5} 64,${sy + 5.5}" stroke="${acl}" stroke-width="1.6" fill="none" stroke-dasharray="1.6 .9"/>${arms}`);
            case 'designer': return full() + clip(arms) + crew() + `<circle cx="${cx}" cy="${sy + 8}" r="3.4" fill="none" stroke="#D4AF37" stroke-width=".8"/><path d="M${cx - 1.6},${sy + 9.4} L${cx - 1.6},${sy + 6.6} L${cx},${sy + 8.6} L${cx + 1.6},${sy + 6.6} L${cx + 1.6},${sy + 9.4}" stroke="#D4AF37" stroke-width=".7" fill="none" stroke-linejoin="round"/>`;
            case 'sports': return full() + clip(`<path d="M6,${sy + 3} L${cx - 14},${sy + 1} L${cx - 13},64 L6,64 Z M58,${sy + 3} L${cx + 14},${sy + 1} L${cx + 13},64 L58,64 Z" fill="${acl}" opacity=".9"/>`) + vee(4.5, '#F4F4F4') + `<text x="${cx}" y="${sy + 12.5}" text-anchor="middle" font-size="7.5" font-weight="800" font-family="Arial,sans-serif" fill="#F4F4F4" stroke="${vdk}" stroke-width=".35">${(AV._num = AV._num || 7)}</text>`;
            case 'collar': return full() + clip(arms) + placket(2, ac) + collarPts(acl, dk);
            case 'polo': return full() + clip(arms) + `<path d="M${cx - 1.3},${sy} L${cx - 1.3},${sy + 6.5} L${cx + 1.3},${sy + 6.5} L${cx + 1.3},${sy} Z" fill="${dk}" opacity=".35"/><circle cx="${cx}" cy="${sy + 2.3}" r=".55" fill="#F4F4F4"/><circle cx="${cx}" cy="${sy + 4.8}" r=".55" fill="#F4F4F4"/>` + collarPts(accent || outfit, dk);
            case 'flannel': return full() + clip([-24, -16, -8, 0, 8, 16, 24].map(d => `<rect x="${cx + d - 1.6}" y="${sy - 2}" width="3.2" height="20" fill="${acv}" opacity="${accent ? .55 : .35}"/>`).join('') + [sy + 2, sy + 8, sy + 14].map(y => `<rect x="0" y="${y}" width="64" height="2.6" fill="${acv}" opacity="${accent ? .5 : .3}"/>`).join('') + [-20, -4, 12].map(d => `<rect x="${cx + d}" y="${sy - 2}" width=".6" height="20" fill="${lt}" opacity=".5"/>`).join('')) + placket(2, vdk) + collarPts(outfit, vdk);
            case 'jersey': return full() + clip([sy + 4, sy + 8, sy + 12].map(y => `<path d="M0,${y} Q${cx},${y - 2} 64,${y}" stroke="${acl}" stroke-width="1.7" fill="none" opacity=".85"/>`).join('')) + crew();
            case 'turtle': return full() + clip(arms) + `<rect x="${cx - 4.9}" y="${sy - 6.2}" width="9.8" height="7.2" rx="2.4" fill="${shade(outfit, 0.92)}"/>` + [sy - 4.4, sy - 2.6, sy - 0.8].map(y => `<path d="M${cx - 4.4},${y} L${cx + 4.4},${y}" stroke="${dk}" stroke-width=".4" opacity=".6"/>`).join('');
            case 'cable': return full() + clip([-14, -6, 6, 14].map(d => `<path d="M${cx + d},${sy} ${Array.from({ length: 5 }, (_, i) => `Q${cx + d + (i % 2 ? -1.6 : 1.6)},${sy + 1.5 + i * 3} ${cx + d},${sy + 3 + i * 3}`).join(' ')}" stroke="${lt}" stroke-width=".9" fill="none" opacity=".8"/>`).join('') + `<path d="M${cx - 1.8},${sy + 1} L${cx - 1.8},64 M${cx + 1.8},${sy + 1} L${cx + 1.8},64" stroke="${dk}" stroke-width=".5" opacity=".6"/>`) + `<path d="M${cx - 5.4},${sy - 0.8} Q${cx},${sy + 3.4} ${cx + 5.4},${sy - 0.8}" stroke="${ac}" stroke-width="2" fill="none"/>`;
            case 'cardigan': return full() + clip(arms) + `<path d="M${cx - 5},${sy - 1} L${cx - 1.3},${sy + 10} L${cx - 1.3},64 L${cx + 1.3},64 L${cx + 1.3},${sy + 10} L${cx + 5},${sy - 1} Z" fill="#F4F1EA"/><path d="M${cx - 5},${sy - 1} L${cx - 1.3},${sy + 10} L${cx - 1.3},64 M${cx + 5},${sy - 1} L${cx + 1.3},${sy + 10} L${cx + 1.3},64" stroke="${ac}" stroke-width="1.2" fill="none"/>${[sy + 11.5, sy + 14.5].map(y => `<circle cx="${cx - 2.4}" cy="${y}" r=".7" fill="${lt}"/>`).join('')}`;
            case 'hoodie': return full() + clip(arms + `<path d="M${cx - 8},62.5 Q${cx},61.5 ${cx + 8},62.5" stroke="${dk}" stroke-width=".7" fill="none"/>`) + `<path d="M${cx - 10},${sy + 1.5} Q${cx},${sy - 4.8} ${cx + 10},${sy + 1.5} Q${cx},${sy + 3.8} ${cx - 10},${sy + 1.5} Z" fill="${ac}"/><path d="M${cx - 2.4},${sy + 2} L${cx - 2.8},${sy + 9} M${cx + 2.4},${sy + 2} L${cx + 2.8},${sy + 9}" stroke="#F1F1F1" stroke-width=".7" stroke-linecap="round"/>`;
            case 'zip': return full() + clip(arms) + `<path d="M${cx - 10},${sy + 1.5} Q${cx},${sy - 4.8} ${cx + 10},${sy + 1.5} Q${cx},${sy + 3.8} ${cx - 10},${sy + 1.5} Z" fill="${ac}"/><path d="M${cx - 3.2},${sy + 1.4} L${cx},${sy + 6} L${cx + 3.2},${sy + 1.4} Z" fill="#F4F4F4"/><path d="M${cx},${sy + 6} L${cx},64" stroke="#C9C9C9" stroke-width=".9" stroke-dasharray=".6 .5"/><rect x="${cx - 0.7}" y="${sy + 6.5}" width="1.4" height="2.4" rx=".4" fill="#C9C9C9"/>`;
            case 'denim': { const dn = '#4F74A8', dd = '#365582'; return full(outfit) + clip(`<path d="M6,64 C7,${sy + 3} 19,${sy - 1} ${cx - 5},${sy - 1} L${cx - 1.6},64 Z M58,64 C57,${sy + 3} 45,${sy - 1} ${cx + 5},${sy - 1} L${cx + 1.6},64 Z" fill="${dn}"/><path d="M${cx - 13},${sy + 7.5} L${cx - 4},${sy + 7.5} M${cx + 13},${sy + 7.5} L${cx + 4},${sy + 7.5}" stroke="#D9A54A" stroke-width=".5" stroke-dasharray="1 .6"/><rect x="${cx - 11}" y="${sy + 8.5}" width="5" height="4" rx=".6" fill="none" stroke="${dd}" stroke-width=".6"/><rect x="${cx + 6}" y="${sy + 8.5}" width="5" height="4" rx=".6" fill="none" stroke="${dd}" stroke-width=".6"/>`) + `<path d="M${cx - 5},${sy - 1.2} L${cx - 2},${sy + 5} L${cx - 9},${sy + 3.4} Z M${cx + 5},${sy - 1.2} L${cx + 2},${sy + 5} L${cx + 9},${sy + 3.4} Z" fill="${dn}" stroke="${dd}" stroke-width=".5" stroke-linejoin="round"/>`; }
            case 'bomber': return full() + clip(arms + `<rect x="0" y="62.3" width="64" height="1.7" fill="${ac}"/><rect x="${cx - 13}" y="${sy + 5}" width="3.6" height="2.4" rx=".5" fill="${lt}"/>`) + `<path d="M${cx - 5.6},${sy - 0.6} Q${cx},${sy + 3.6} ${cx + 5.6},${sy - 0.6}" stroke="${acv}" stroke-width="2.6" fill="none"/><path d="M${cx},${sy + 2.4} L${cx},64" stroke="#C9C9C9" stroke-width=".8"/>`;
            case 'leather': { const lc = '#2A2626', lh = '#4A4444'; return full(outfit) + crew() + clip(`<path d="M6,64 C7,${sy + 3} 19,${sy - 1} ${cx - 5},${sy - 1} L${cx + 2.5},64 Z M58,64 C57,${sy + 3} 45,${sy - 1} ${cx + 5},${sy - 1} L${cx + 4.2},64 Z" fill="${lc}"/><path d="M${cx - 15},${sy + 3} Q${cx - 16},${sy + 8} ${cx - 15},64" stroke="${lh}" stroke-width=".6" fill="none"/><path d="M${cx + 2.5},64 L${cx - 5},${sy - 1}" stroke="#B8B8B8" stroke-width=".7" stroke-dasharray=".7 .5"/>`) + `<path d="M${cx - 5},${sy - 1.2} L${cx - 1.5},${sy + 5.5} L${cx - 10},${sy + 4} Z M${cx + 5},${sy - 1.2} L${cx + 3.5},${sy + 5.5} L${cx + 10},${sy + 4} Z" fill="${lc}" stroke="${lh}" stroke-width=".5" stroke-linejoin="round"/><circle cx="${cx - 8}" cy="${sy + 3.6}" r=".5" fill="#C9C9C9"/>`; }
            case 'puffer': return full() + clip([sy + 3.5, sy + 8, sy + 12.5].map(y => `<path d="M0,${y} Q${cx},${y - 2.2} 64,${y}" stroke="${dk}" stroke-width=".8" fill="none"/>`).join('') + `<path d="M${cx},${sy - 1} L${cx},64" stroke="${lt}" stroke-width=".8"/>`) + `<path d="M${cx - 6},${sy + 0.5} Q${cx},${sy - 4.5} ${cx + 6},${sy + 0.5}" stroke="${ac}" stroke-width="2.6" fill="none" stroke-linecap="round"/>`;
            case 'overalls': return full() + crew() + clip(`<path d="M${cx - 7},${sy + 6} L${cx + 7},${sy + 6} L${cx + 8.5},64 L${cx - 8.5},64 Z" fill="#3B5B8C"/><path d="M${cx - 6.5},${sy + 6.5} L${cx - 9},${sy} M${cx + 6.5},${sy + 6.5} L${cx + 9},${sy}" stroke="#3B5B8C" stroke-width="2.2"/><rect x="${cx - 3}" y="${sy + 8}" width="6" height="4" rx=".6" fill="none" stroke="#2C4670" stroke-width=".6"/>`) + `<circle cx="${cx - 6}" cy="${sy + 7}" r=".9" fill="#F6C443"/><circle cx="${cx + 6}" cy="${sy + 7}" r=".9" fill="#F6C443"/>`;
            case 'sundress': return full(bare) + `<path d="M${cx - 8.4},${sy - 0.8} L${cx - 7.6},${sy + 4.5} M${cx + 8.4},${sy - 0.8} L${cx + 7.6},${sy + 4.5}" stroke="${outfit}" stroke-width="1.6" stroke-linecap="round"/><path d="M${cx - 11.5},${sy + 4.6} Q${cx - 6},${sy + 3} ${cx},${sy + 6.5} Q${cx + 6},${sy + 3} ${cx + 11.5},${sy + 4.6} Q${cx + 12},${sy + 9} ${cx + 17},64 L${cx - 17},64 Q${cx - 12},${sy + 9} ${cx - 11.5},${sy + 4.6} Z" fill="${outfit}"/>` + [[-7, 9], [3, 8], [-2, 12.5], [8, 12], [-9, 13]].map(([dx, dy]) => `<circle cx="${cx + dx}" cy="${sy + dy}" r=".9" fill="#FFFFFF" opacity=".75"/>`).join('') + `<path d="M${cx - 13},62.6 Q${cx},61.6 ${cx + 13},62.6" stroke="${ac}" stroke-width="1" fill="none"/>`;
            case 'wrapdress': return full() + clip(arms + `<path d="M${cx + 5.4},${sy - 1} L${cx - 9},62 M${cx - 5.4},${sy - 1} L${cx + 1},${sy + 8}" stroke="${dk}" stroke-width=".9" fill="none"/><path d="M0,61.6 Q${cx},60.6 64,61.6" stroke="${ac}" stroke-width="1.3" fill="none"/><path d="M${cx - 9},62 q-1.5,1 -1,2.2 M${cx - 9},62 q1.2,1.2 1.6,2" stroke="${dk}" stroke-width=".8" fill="none"/>`) + `<path d="M${cx - 5.2},${sy - 1} L${cx + 1},${sy + 8} L${cx + 5.2},${sy - 1} Z" fill="${sk2}"/>`;
            case 'gown': { const sp = [[-6, 8], [5, 7], [-1, 11], [9, 11], [-10, 12], [2, 14.5]]; return full(bare) + `<path d="M${cx - 13.5},${sy + 5} Q${cx - 7},${sy + 2.8} ${cx - 1},${sy + 5.6} L${cx + 7},${sy - 0.8} L${cx + 9.8},${sy} Q${cx + 12},${sy + 7} ${cx + 15.5},64 L${cx - 15.5},64 Q${cx - 13},${sy + 9} ${cx - 13.5},${sy + 5} Z" fill="${outfit}"/><path d="M${cx - 13.5},${sy + 5} Q${cx - 7},${sy + 2.8} ${cx - 1},${sy + 5.6} L${cx + 7},${sy - 0.8}" stroke="${acl}" stroke-width=".7" fill="none"/>` + sp.map(([dx, dy]) => `<path d="M${cx + dx},${sy + dy - 0.9} l.3,.6 .6,.3 -.6,.3 -.3,.6 -.3,-.6 -.6,-.3 .6,-.3 Z" fill="#FFF6D5"/>`).join(''); }
            case 'blazer': return full() + clip(arms) + lapels(ac) + `<circle cx="${cx - 1.6}" cy="${sy + 13}" r=".7" fill="${lt}"/><path d="M${cx - 12},${sy + 6} l3,-.6" stroke="#F4F4F4" stroke-width=".9"/>`;
            case 'suit': return full() + clip(arms) + lapels(dk) + `<path d="M${cx - 1.2},${sy - 0.4} L${cx + 1.2},${sy - 0.4} L${cx + 1.7},${sy + 8.5} L${cx},${sy + 10.5} L${cx - 1.7},${sy + 8.5} Z" fill="${accent || '#B23A48'}"/><circle cx="${cx - 1.6}" cy="${sy + 13}" r=".7" fill="${lt}"/>`;
            case 'tux': { const tk = '#1E1E22'; return full(tk) + lapels('#0E0E10', '#FAFAFA', 12) + `<path d="M${cx - 5.4},${sy - 1.2} L${cx - 1.1},${sy + 12} M${cx + 5.4},${sy - 1.2} L${cx + 1.1},${sy + 12}" stroke="#3A3A40" stroke-width=".7"/><path d="M${cx - 3.6},${sy - 0.2} L${cx},${sy + 1.4} L${cx + 3.6},${sy - 0.2} L${cx + 3.6},${sy + 3} L${cx},${sy + 1.4} L${cx - 3.6},${sy + 3} Z" fill="${outfit === '#FFFFFF' ? '#111' : outfit}"/><circle cx="${cx}" cy="${sy + 5.5}" r=".45" fill="#222"/><circle cx="${cx}" cy="${sy + 8.5}" r=".45" fill="#222"/>`; }
            default: return full() + clip(arms) + crew();
        }
    };
    AV.wearSvg = (w, o) => AV.topSvg(w, o);
    AV.svg = (av, o = {}) => {
        const look0 = AV.ensure(av || {}, o.age), look = av && av.base && av.base !== look0.base ? { ...look0, base: av.base } : look0;
        const cur = BG.state && BG.state.current, endless = o.endless ?? !!(cur && cur.avatar === av && cur.endless);
        const st = AV.stage(o.age, endless), g = GEO[st], cx = 32, { cy, rx, ry, sy, ex, er } = g;
        const skin = AV.SKIN[look.skin ?? 3] || AV.SKIN[3], sk2 = shade(skin, 0.82), hc = AV.hairColor(look, o.age, endless);
        let style = (look.styles || {})[st] || 'short';
        if (look.balding && !look.transplant && o.age >= 30 && !['bald', 'buzz', 'shaved'].includes(style)) style = 'buzz';
        const A = new Set(AV.accList(look)), scarf = A.has('headscarf');
        const hp = scarf ? { front: '' } : hairParts(style, g, hc, look.tex);
        const outfit = AV.OUTFIT[look.outfit] || AV.OUTFIT.teal;
        const ey = cy + (st === 'baby' ? 2 : st === 'toddler' ? 1.5 : 0.5), my = cy + ry * (st === 'baby' ? 0.5 : 0.55), ny = cy + ry * 0.28;
        const eyeC = AV.EYES[look.contacts || look.eyes] || AV.EYES.brown;
        const parts = [];
        const scarfC = shade(outfit, look.outfit === 'white' ? 0.92 : 1.12), scarfD = shade(scarfC, 0.82);
        if (hp.back) parts.push(hp.back);
        // Highlights the balayage on back hair goes right here, behind the face.
        const hlOn = look.hl && AV.HL[look.hl] && !scarf && !['bald', 'buzz', 'shaved', 'fade', 'waves360', 'cornrows', 'wisps', 'tuft', 'crewcut', 'locfade', 'sponge'].includes(style);
        const hlN = hlOn ? (AV._clip = (AV._clip || 0) + 1) : 0, hlC = hlOn ? AV.HL[look.hl][1] : '', hlShapes = (x) => String(x || '').replace(/stroke(-[a-z]+)?="[^"]*"/g, '');
        if (hlOn && hp.back && style !== 'afro') parts.push(`<defs><linearGradient id="hlg${hlN}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${hlC}" stop-opacity="0"/><stop offset=".45" stop-color="${hlC}" stop-opacity=".12"/><stop offset="1" stop-color="${hlC}" stop-opacity=".6"/></linearGradient><clipPath id="hlb${hlN}">${hlShapes(hp.back)}</clipPath></defs><rect x="0" y="${f1(cy - 2)}" width="64" height="${f1(64 - cy + 2)}" fill="url(#hlg${hlN})" clip-path="url(#hlb${hlN})"/>`);
        if (st !== 'baby') parts.push(`<rect x="${cx - 4}" y="${cy + ry - 5}" width="8" height="${sy - cy - ry + 6}" fill="${sk2}"/>`);
        parts.push(AV.topSvg(look.wear || 'tee', { cx, sy, outfit, sk2, skin, st, accent: look.accent && AV.OUTFIT[look.accent] || null }));
        // Headscarf: a hood that frames the face and drapes over the shoulders.
        if (scarf) parts.push(`<path d="M${cx},${f1(cy - ry - 4.2)} C${f1(cx + rx + 6)},${f1(cy - ry - 3.6)} ${f1(cx + rx + 5.2)},${f1(cy + 6)} ${f1(cx + rx + 9)},${f1(sy + 7)} L${f1(cx - rx - 9)},${f1(sy + 7)} C${f1(cx - rx - 5.2)},${f1(cy + 6)} ${f1(cx - rx - 6)},${f1(cy - ry - 3.6)} ${cx},${f1(cy - ry - 4.2)} Z" fill="${scarfC}"/><path d="M${f1(cx + rx + 2)},${f1(cy + 6)} Q${f1(cx + rx + 3)},${f1(sy)} ${f1(cx + rx + 6.5)},${f1(sy + 6)} M${f1(cx - rx - 2)},${f1(cy + 6)} Q${f1(cx - rx - 3)},${f1(sy)} ${f1(cx - rx - 6.5)},${f1(sy + 6)}" stroke="${scarfD}" stroke-width=".7" fill="none" opacity=".7"/>`);
        if (!scarf) parts.push(`<ellipse cx="${cx - rx + 0.2}" cy="${cy + 1.5}" rx="2.4" ry="3.4" fill="${sk2}"/><ellipse cx="${cx + rx - 0.2}" cy="${cy + 1.5}" rx="2.4" ry="3.4" fill="${sk2}"/>`);
        parts.push(`<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${skin}"/>`);
        // The scarf's front band: covers the hairline and the edges of the face, leaves the face open.
        if (scarf) { const oy = cy - 0.4, iy = cy + 1.6, orx = rx + 1.9, ory = ry + 2.2, irx = rx - 1.3, iry = ry - 1.1; parts.push(`<path fill-rule="evenodd" d="M${f1(cx - orx)},${f1(oy)} A${f1(orx)},${f1(ory)} 0 1,1 ${f1(cx + orx)},${f1(oy)} A${f1(orx)},${f1(ory)} 0 1,1 ${f1(cx - orx)},${f1(oy)} Z M${f1(cx - irx)},${f1(iy)} A${f1(irx)},${f1(iry)} 0 1,0 ${f1(cx + irx)},${f1(iy)} A${f1(irx)},${f1(iry)} 0 1,0 ${f1(cx - irx)},${f1(iy)} Z" fill="${scarfC}"/><path d="M${f1(cx - irx + 0.6)},${f1(iy - 4)} A${f1(irx)},${f1(iry)} 0 0,1 ${f1(cx + irx - 0.6)},${f1(iy - 4)}" stroke="${scarfD}" stroke-width=".6" fill="none" opacity=".6"/><circle cx="${f1(cx + irx - 0.5)}" cy="${f1(cy + ry - 1)}" r=".9" fill="#F6C443"/>`); }
        if (['baby', 'toddler', 'kid'].includes(st)) parts.push(`<circle cx="${cx - ex - 2}" cy="${my - 2.5}" r="2.6" fill="#F28B9A" opacity=".3"/><circle cx="${cx + ex + 2}" cy="${my - 2.5}" r="2.6" fill="#F28B9A" opacity=".3"/>`);
        if (look.freckles && st !== 'baby') parts.push([[-5, 0], [-3.5, 1.4], [-6.2, 1.6], [5, 0], [3.5, 1.4], [6.2, 1.6]].map(([dx, dy]) => `<circle cx="${cx + dx}" cy="${ny + dy - 1}" r=".45" fill="${shade(skin, 0.6)}"/>`).join(''));
        if (st === 'elder') parts.push(`<path d="M${cx - ex - 4},${ey - 0.5} l-1.6,-0.8 M${cx - ex - 4},${ey + 1} l-1.6,0.6 M${cx + ex + 4},${ey - 0.5} l1.6,-0.8 M${cx + ex + 4},${ey + 1} l1.6,0.6 M${cx - 5},${cy - ry + 7} q5,-1.2 10,0" stroke="${shade(skin, 0.7)}" stroke-width=".6" fill="none"/>`);
        for (const d of [-1, 1]) {
            const x = cx + d * ex;
            parts.push(`<ellipse cx="${x}" cy="${ey}" rx="${er + 0.9}" ry="${er + 0.5}" fill="#fff"/><circle cx="${x}" cy="${ey + 0.2}" r="${er}" fill="${eyeC}"/><circle cx="${x}" cy="${ey + 0.2}" r="${er * 0.45}" fill="#1b1b1b"/><circle cx="${x + 0.6}" cy="${ey - 0.5}" r="${er * 0.25}" fill="#fff"/>`);
            if (look.base === 'woman' && st !== 'baby') parts.push(`<path d="M${x + d * (er + 0.6)},${ey - er * 0.6} l${d * 1.3},-1" stroke="#1b1b1b" stroke-width=".7"/>`);
            if (st !== 'baby') parts.push(`<path d="M${x - 2.4},${ey - er - 2.2} Q${x},${ey - er - 3.4} ${x + 2.4},${ey - er - 2.2}" stroke="${look.dye ? shade((AV.HAIR[look.hair] || AV.HAIR.brown)[1], 0.9) : shade(hc, 0.85)}" stroke-width="${st === 'elder' ? 0.9 : 1.1}" fill="none" stroke-linecap="round"/>`);
        }
        parts.push(`<path d="M${cx - 1.1},${ny + 0.4} Q${cx},${ny + 1.8} ${cx + 1.1},${ny + 0.4}" stroke="${shade(skin, 0.65)}" stroke-width=".8" fill="none" stroke-linecap="round"/>`);
        if (A.has('lipstick')) parts.push(`<path d="M${cx - 3.4},${my} Q${cx},${my + 3.2} ${cx + 3.4},${my} Q${cx},${my + 0.8} ${cx - 3.4},${my} Z" fill="#C2185B"/>`);
        else parts.push(`<path d="M${cx - 3.2},${my} Q${cx},${my + 2.8} ${cx + 3.2},${my}" stroke="#8A4B3C" stroke-width="1.1" fill="none" stroke-linecap="round"/>`);
        // Facial hair
        const fhc = hc;
        const mus = `<path d="M${cx - 4},${my - 1.3} Q${cx},${my - 3.6} ${cx + 4},${my - 1.3} Q${cx},${my - 0.5} ${cx - 4},${my - 1.3} Z" fill="${fhc}"/>`;
        if (look.facial === 'stubble') parts.push(`<ellipse cx="${cx}" cy="${cy + ry - 5}" rx="${rx - 2.5}" ry="6.5" fill="${fhc}" opacity=".22"/>`);
        if (look.facial === 'mustache') parts.push(mus);
        if (look.facial === 'goatee') parts.push(mus + `<path d="M${cx - 2.2},${my + 2} Q${cx},${cy + ry + 2.5} ${cx + 2.2},${my + 2} Z" fill="${fhc}"/>`);
        if (look.facial === 'beard') parts.push(`<path d="M${cx - rx + 0.4},${cy + 1} Q${cx - rx + 1},${cy + ry + 3} ${cx},${cy + ry + 3.6} Q${cx + rx - 1},${cy + ry + 3} ${cx + rx - 0.4},${cy + 1} Q${cx + rx - 3},${my + 3.5} ${cx},${my + 2.6} Q${cx - rx + 3},${my + 3.5} ${cx - rx + 0.4},${cy + 1} Z" fill="${fhc}"/>` + mus);
        if (hp.front) parts.push(hp.front);
        if (hlOn && hp.front) {
            // Soft strands sweeping from the crown plus a sun-kissed sheen, painted inside the hair's own shape (clipped)
            // and blurred a touch, so they read as dyed hair rather than stripes.
            const top = cy - ry;
            const strands = [-0.62, -0.12, 0.42].map((d, i) => `<path d="M${f1(cx + d * 6)},${f1(top - 3)} Q${f1(cx + d * rx * 0.9)},${f1(top + 1)} ${f1(cx + d * (rx + 1.5))},${f1(top + 7 + Math.abs(d) * 5)}" stroke="${hlC}" stroke-width="${[2.4, 1.8, 2.1][i]}" fill="none" stroke-linecap="round" opacity="${[0.55, 0.42, 0.5][i]}"/>`).join('');
            parts.push(`<defs><clipPath id="hlf${hlN}">${hlShapes(hp.front)}</clipPath><filter id="hlz${hlN}" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation=".45"/></filter><linearGradient id="hls${hlN}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${hlC}" stop-opacity=".38"/><stop offset=".6" stop-color="${hlC}" stop-opacity="0"/></linearGradient></defs><g clip-path="url(#hlf${hlN})"><rect x="0" y="0" width="64" height="${f1(cy + 4)}" fill="url(#hls${hlN})"/><g filter="url(#hlz${hlN})">${strands}</g></g>`);
        }
        // Glasses
        const gl = look.glasses;
        if (gl && gl !== 'none') {
            const st2 = gl === 'sun' ? `fill="#222" fill-opacity=".85" stroke="#222"` : `fill="none" stroke="#333"`;
            const lens = (x) => gl === 'round' ? `<circle cx="${x}" cy="${ey}" r="3.5" ${st2} stroke-width=".9"/>` : gl === 'cat' ? `<path d="M${x - 3.6},${ey - 1.5} L${x + 3.6},${ey - 2.6} L${x + 3},${ey + 2.2} L${x - 3},${ey + 2.2} Z" ${st2} stroke-width=".9"/>` : `<rect x="${x - 3.6}" y="${ey - 2.6}" width="7.2" height="5.2" rx="1.2" ${st2} stroke-width=".9"/>`;
            parts.push(lens(cx - ex) + lens(cx + ex) + `<path d="M${cx - ex + 3.4},${ey - 0.5} Q${cx},${ey - 1.8} ${cx + ex - 3.4},${ey - 0.5}" stroke="#333" stroke-width=".9" fill="none"/>`);
        }
        // Accessories
        const top = cy - ry, has = (x) => A.has(x);
        if (has('pacifier')) parts.push(`<circle cx="${cx}" cy="${my + 0.8}" r="2.9" fill="#7CC6FE"/><circle cx="${cx}" cy="${my + 0.8}" r="1.2" fill="#fff"/>`);
        if (has('bow')) parts.push(`<path d="M${cx + 4},${top + 2} l-4,-3 v6 Z M${cx + 4},${top + 2} l4,-3 v6 Z" fill="#E76F51"/><circle cx="${cx + 4}" cy="${top + 2}" r="1.2" fill="#C2410C"/>`);
        if (has('beanie')) parts.push(`<path d="M${cx - rx - 1},${cy - 4} C${cx - rx - 1},${top - 7} ${cx + rx + 1},${top - 7} ${cx + rx + 1},${cy - 4} Z" fill="${shade(outfit, 0.85)}"/><rect x="${cx - rx - 1.5}" y="${cy - 6.5}" width="${2 * rx + 3}" height="3.6" rx="1.6" fill="${shade(outfit, 0.7)}"/>`);
        if (has('cap')) parts.push(`<path d="M${cx - rx},${cy - 5} C${cx - rx},${top - 5} ${cx + rx},${top - 5} ${cx + rx},${cy - 5} Z" fill="${shade(outfit, 0.8)}"/><path d="M${cx - 2},${cy - 5} L${cx + rx + 7},${cy - 4} L${cx + rx},${cy - 6.5} Z" fill="${shade(outfit, 0.6)}"/>`);
        if (has('headband')) parts.push(`<path d="M${cx - rx},${cy - 6} Q${cx},${top - 3} ${cx + rx},${cy - 6}" stroke="#E76F51" stroke-width="2" fill="none"/>`);
        if (has('bandana')) parts.push(`<path d="M${cx - rx},${cy - 7} Q${cx},${top + 3} ${cx + rx},${cy - 7} L${cx + rx},${cy - 4.5} Q${cx},${top + 6} ${cx - rx},${cy - 4.5} Z" fill="#C0392B"/>`);
        if (has('flower')) parts.push([0, 72, 144, 216, 288].map(d => `<circle cx="${(cx - rx + 2 + Math.cos(d * Math.PI / 180) * 1.8).toFixed(1)}" cy="${(top + 5 + Math.sin(d * Math.PI / 180) * 1.8).toFixed(1)}" r="1.5" fill="#F4A6C6"/>`).join('') + `<circle cx="${cx - rx + 2}" cy="${top + 5}" r="1" fill="#F6C443"/>`);
        if (has('earrings')) parts.push(`<circle cx="${cx - rx}" cy="${cy + 5}" r="1.1" fill="#F6C443"/><circle cx="${cx + rx}" cy="${cy + 5}" r="1.1" fill="#F6C443"/>`);
        if (has('headphones')) parts.push(`<path d="M${cx - rx - 1},${cy} C${cx - rx - 2},${top - 6} ${cx + rx + 2},${top - 6} ${cx + rx + 1},${cy}" stroke="#333" stroke-width="2" fill="none"/><rect x="${cx - rx - 3.5}" y="${cy - 2}" width="4" height="7" rx="1.5" fill="#333"/><rect x="${cx + rx - 0.5}" y="${cy - 2}" width="4" height="7" rx="1.5" fill="#333"/>`);
        if (has('nosering')) parts.push(`<circle cx="${cx + 1.4}" cy="${ny + 1}" r=".9" fill="none" stroke="#C9CED6" stroke-width=".6"/>`);
        if (has('hoops')) parts.push(`<circle cx="${cx - rx}" cy="${cy + 6.2}" r="1.9" fill="none" stroke="#F6C443" stroke-width=".7"/><circle cx="${cx + rx}" cy="${cy + 6.2}" r="1.9" fill="none" stroke="#F6C443" stroke-width=".7"/>`);
        if (has('necklace')) parts.push(`<path d="M${cx - 5},${sy - 0.8} Q${cx},${sy + 4.4} ${cx + 5},${sy - 0.8}" stroke="#E8C66A" stroke-width=".55" fill="none"/><circle cx="${cx}" cy="${sy + 2.6}" r="1" fill="#7CC6FE" stroke="#E8C66A" stroke-width=".4"/>`);
        if (has('chain')) parts.push(`<path d="M${cx - 5.5},${sy - 0.8} Q${cx},${sy + 5.5} ${cx + 5.5},${sy - 0.8}" stroke="#E0B43C" stroke-width="1.3" stroke-dasharray="1.1 .5" fill="none"/>`);
        if (has('tiara')) parts.push(`<path d="M${cx - 6},${top + 1.5} L${cx - 5},${top - 2.5} L${cx - 2.5},${top + 0.2} L${cx},${top - 4.2} L${cx + 2.5},${top + 0.2} L${cx + 5},${top - 2.5} L${cx + 6},${top + 1.5} Q${cx},${top - 0.5} ${cx - 6},${top + 1.5} Z" fill="#F2D06B" stroke="#C9A13B" stroke-width=".4"/><circle cx="${cx}" cy="${top - 1}" r="1" fill="#E05A8A"/>`);
        return `<svg class="${o.cls || 'av-full'}" viewBox="0 0 64 64" role="img" aria-label="Avatar">${parts.join('')}</svg>`;
    };

    // Replace the emoji helper: every face in the game is drawn now.
    U.emojiAvatar = U.avatar;
    U.avatar = (av, o = {}) => AV.svg(av || {}, { ...o, cls: 'av-inline' });

    // ---- Editor ----------------------------------------------------------------------------------------------
    const swatch = (name, val, color, sel, title, disabled) => `<label class="swatch ${disabled ? 'disabled' : ''}" title="${title}"><input type="radio" name="${name}" value="${val}" ${sel ? 'checked' : ''} ${disabled ? 'disabled' : ''}><span style="background:${color}"></span></label>`;
    const chips = (name, entries, sel, disabled) => entries.map(([v, l]) => `<label class="radio-chip ${disabled ? 'disabled' : ''}"><input type="radio" name="${name}" value="${v}" ${v === sel ? 'checked' : ''} ${disabled ? 'disabled' : ''}><span>${l}</span></label>`).join('');
    AV.accChecks = (ids, chosen) => ids.filter(k => k !== 'none').map(k => { const off = !chosen.includes(k) && (chosen.length >= AV.ACC_MAX || chosen.some(y => AV.accClash(k, y))); return `<label class="radio-chip ${off ? 'disabled' : ''}"><input type="checkbox" name="look_acc_${k}" ${chosen.includes(k) ? 'checked' : ''} ${off ? 'disabled' : ''}><span>${AV.ACC[k].name}</span></label>`; }).join('');
    // mode: 'setup' (everything), 'stage' (free restyle at a new stage), 'restyle' (adults pay for hair; kids wait for the next stage)
    AV.editor = (look, ctx, mode) => {
        const ok = AV.allowed(look, ctx), st = ctx.stage, setup = mode === 'setup';
        const hairLocked = mode === 'restyle' && !TEENUP.includes(st);
        const sel = (look.styles || {})[st];
        const phys = setup ? `<div class="field"><span>Skin</span><div class="swatches">${AV.SKIN.map((c, i) => swatch('look_skin', i, c, i === look.skin, AV.SKIN_LABELS[i])).join('')}</div></div>
            <div class="field"><span>Eyes</span><div class="swatches">${Object.entries(AV.EYES).map(([k, c]) => swatch('look_eyes', k, c, k === look.eyes, k)).join('')}</div></div>
            <div class="field"><span>Natural hair color</span><div class="swatches">${Object.entries(AV.HAIR).map(([k, [l, c]]) => swatch('look_hair', k, c, k === look.hair, l)).join('')}</div></div>
            <div class="field"><span>Natural hair texture</span><div class="radio-row">${chips('look_tex', Object.entries(AV.TEX), look.tex)}</div></div>
            <div class="field"><span>Presentation</span><div class="radio-row">${chips('look_base', Object.entries(D.FACE_BASES), look.base)}</div></div>
            <label class="trait-chip"><input type="checkbox" name="look_freckles" ${look.freckles ? 'checked' : ''}><span>Freckles</span></label>
            <p class="muted small">These are your genes: your kids inherit them. Skin, eyes, natural hair color and natural hair texture can't change later (dye, contacts and haircuts can).</p>` : '';
        const white = ok.gray && ctx.age >= (look.grayAge || 60) + 18;
        const colorOpts = ok.colors.map(k => k === 'natural' ? ['natural', ok.gray ? (white ? 'Natural (white)' : 'Natural (graying)') : 'Natural'] : k === look.hair && ok.gray ? [k, `Your original ${AV.HAIR[k][0].toLowerCase()} (covers the gray)`] : [k, (AV.HAIR[k] || AV.DYES[k])[0]]);
        return `<div class="look-editor" data-age="${ctx.age}" data-stage="${st}" data-mode="${mode}">
            <div class="look-preview avatar xl">${AV.svg({ look }, { age: setup ? 30 : ctx.age })}</div>
            <div class="look-opts">${phys}
                <div class="field"><span>Hairstyle${setup ? ' (as an adult)' : ` (${AV.STAGES[st].toLowerCase()})`}</span>${hairLocked ? '<small class="muted">Kids get a new haircut when they reach the next stage.</small>' : ''}<div class="radio-row">${chips('look_style', (setup ? Object.keys(AV.STYLES).filter(id => AV.STYLES[id].stages.includes('adult')) : ok.styles).map(id => [id, AV.STYLES[id].name + (setup && AV.STYLES[id].tex ? ' ➰' : '')]), sel, hairLocked)}</div>${setup ? '<small class="muted">➰ needs curly/coily (or wavy) hair</small>' : ''}</div>
                ${ok.colors.length > 1 && !hairLocked ? `<div class="field"><span>Hair color ${mode === 'restyle' || mode === 'salon' ? '(dye)' : ''}</span><select name="look_dye">${colorOpts.map(([v, l]) => `<option value="${v}" ${(look.dye || 'natural') === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>` : ''}
                ${(TEENUP.includes(st) || setup) && !hairLocked ? `<div class="field"><span>Highlights</span><select name="look_hl"><option value="none">None</option>${Object.entries(AV.HL).map(([k, [l]]) => `<option value="${k}" ${look.hl === k ? 'selected' : ''}>${l}</option>`).join('')}</select></div>` : ''}
                ${ok.facial.length > 1 ? `<div class="field"><span>Facial hair</span><div class="radio-row">${chips('look_facial', ok.facial.map(k => [k, AV.FACIAL[k]]), look.facial || 'none', hairLocked)}</div></div>` : ''}
${mode === 'salon' ? '' : `                ${ok.glasses.length > 1 ? `<div class="field"><span>Glasses</span><div class="radio-row">${chips('look_glasses', ok.glasses.map(k => [k, AV.GLASSES[k]]), look.glasses || 'none')}</div></div>` : ''}
                <div class="field"><span>Accessories <small class="muted">(up to ${AV.ACC_MAX}; ones that can't go together switch off)</small></span><div class="radio-row acc-row">${AV.accChecks(ok.acc, AV.accList(look))}</div></div>
                <div class="field"><span>Outfit</span><div class="radio-row">${chips('look_wear', ok.wear.map(k => [k, AV.WEAR[k].name]), look.wear || 'tee')}</div></div>
                <div class="field"><span>Outfit color</span><div class="swatches">${Object.entries(AV.OUTFIT).map(([k, c]) => swatch('look_outfit', k, c, k === look.outfit, k)).join('')}</div></div>
                <div class="field"><span>Accent color <small class="muted">(trims, collars, hoods, stripes)</small></span><div class="swatches">${swatch('look_accent', 'auto', 'repeating-linear-gradient(45deg,#ddd 0 3px,#fff 3px 6px)', !look.accent, 'Auto (a shade of the main color)')}${Object.entries(AV.OUTFIT).map(([k, c]) => swatch('look_accent', k, c, k === look.accent, k)).join('')}</div></div>`}
                <div class="row"><button type="button" class="btn ghost sm" data-action="look-random" data-arg="${mode}">🎲 Randomize</button><small class="muted">${setup ? 'Rolls everything, genes included.' : 'Only rolls what you can choose. Your genes stay the same.'}</small></div>
            </div></div>`;
    };
    // Random look that still fits: only from what's allowed for these genes, this age and this identity.
    AV.randomize = (look, ctx, o = {}) => {
        look = JSON.parse(JSON.stringify(look));
        if (o.genes) {
            look.skin = U.randInt(1, 5); look.eyes = look.skin >= 4 ? (U.chance(0.9) ? 'brown' : 'hazel') : U.pick(Object.keys(AV.EYES));
            look.hair = look.skin >= 4 ? U.pick(['black', 'darkbrown']) : U.pick(Object.keys(AV.HAIR));
            look.tex = look.skin >= 4 ? U.pick(['curly', 'coily', 'coily', 'wavy']) : U.pick(['straight', 'straight', 'wavy', 'curly']);
            look.freckles = ['red', 'auburn', 'strawberry'].includes(look.hair) ? U.chance(0.6) : U.chance(0.1);
            look.base = U.pick(Object.keys(D.FACE_BASES));
        }
        const ok = AV.allowed(look, ctx), st = ctx.stage;
        if (!o.locked) {
            const styles = ok.styles.filter(x => x !== 'bald' || ok.styles.length === 1 || U.chance(0.15));
            look.styles = { ...(look.styles || {}), [st]: U.pick(styles.length ? styles : ok.styles) };
            const dyes = ok.colors.filter(c => c !== 'natural');
            look.dye = dyes.length && U.chance(st === 'elder' ? 0.1 : 0.2) ? U.pick(dyes) : null;
            look.facial = ok.facial.length > 1 && U.chance(look.base === 'man' ? 0.5 : 0.15) ? U.pick(ok.facial.filter(f => f !== 'none')) : 'none';
        }
        look.glasses = ok.glasses.length > 1 && U.chance(0.25) ? U.pick(ok.glasses.filter(g => g !== 'none')) : 'none';
        const acc = ok.acc.filter(a => a !== 'none' && (a !== 'lipstick' || look.base !== 'man' || U.chance(0.2)) && (a !== 'tiara' || U.chance(0.15))).sort(() => Math.random() - 0.5);
        look.acc = AV.fixAcc(acc.slice(0, U.pick([0, 0, 1, 1, 2, 3])), ok.acc);
        look.outfit = U.pick(Object.keys(AV.OUTFIT));
        look.wear = U.pick(ok.wear);
        return look;
    };
    // Read an editor's controls (from a DOM root or a plain form object) into a look.
    AV.read = (src, base) => {
        const dom = !!src.querySelector;
        const get = (n) => dom ? (src.querySelector(`[name="${n}"]:checked:not(:disabled)`) || src.querySelector(`select[name="${n}"]`) || {}).value : src[n];
        const look = JSON.parse(JSON.stringify(base || {}));
        const num = get('look_skin'); if (num !== undefined && num !== '') look.skin = Number(num);
        for (const [n, k] of [['look_eyes', 'eyes'], ['look_hair', 'hair'], ['look_tex', 'tex'], ['look_base', 'base'], ['look_facial', 'facial'], ['look_glasses', 'glasses'], ['look_outfit', 'outfit'], ['look_wear', 'wear']]) { const v = get(n); if (v) look[k] = v; }
        // Accessories: one checkbox each.
        const accBoxes = dom ? [...src.querySelectorAll('input[name^="look_acc_"]')] : null;
        if (accBoxes && accBoxes.length) look.acc = AV.fixAcc(accBoxes.filter(b => b.checked).map(b => b.name.slice(9)));
        else if (!dom && Object.keys(src).some(k => k.startsWith('look_acc_') || k === 'look_skin')) look.acc = AV.fixAcc(Object.keys(src).filter(k => k.startsWith('look_acc_') && src[k]).map(k => k.slice(9)));
        if (dom ? !!src.querySelector('[name="look_freckles"]') : num !== undefined) look.freckles = dom ? !!src.querySelector('[name="look_freckles"]').checked : src.look_freckles === 'on';
        const dye = get('look_dye'); if (dye !== undefined) look.dye = dye === 'natural' || !dye ? null : dye;
        const hl = get('look_hl'); if (hl !== undefined) look.hl = hl === 'none' || !hl ? null : hl;
        const accent = get('look_accent'); if (accent !== undefined) look.accent = accent === 'auto' || !accent ? null : accent;
        const style = get('look_style'), st = dom ? src.dataset.stage : 'adult';
        if (style) { look.styles = look.styles || {}; look.styles[st] = style; }
        return look;
    };
    // Live preview for any editor on the page.
    if (typeof document !== 'undefined' && document.addEventListener) document.addEventListener('change', (e) => {
        const root = e.target.closest && e.target.closest('.look-editor');
        if (!root) return;
        const st = root.dataset.stage, age = Number(root.dataset.age), setup = root.dataset.mode === 'setup';
        const cur = BG.state && BG.state.current;
        const base = setup ? AV.setupBase() : (cur && cur.avatar && cur.avatar.look) || {};
        // Accessories: uncheck the ones the new pick clashes with, then grey out what can't be added.
        if (e.target.name && e.target.name.startsWith('look_acc_') && e.target.checked) { const id = e.target.name.slice(9); root.querySelectorAll('input[name^="look_acc_"]').forEach(b => { if (b !== e.target && b.checked && AV.accClash(id, b.name.slice(9))) b.checked = false; }); }
        const chosen = [...root.querySelectorAll('input[name^="look_acc_"]:checked')].map(b => b.name.slice(9));
        root.querySelectorAll('input[name^="look_acc_"]').forEach(b => { const k = b.name.slice(9), off = !b.checked && (chosen.length >= AV.ACC_MAX || chosen.some(y => AV.accClash(k, y))); b.disabled = off; b.parentElement.classList.toggle('disabled', off); });
        const look = AV.read(root, base);
        if (setup) { look.styles = { adult: look.styles.adult || look.styles[st] }; }
        root.querySelector('.look-preview').innerHTML = AV.svg({ look }, { age: setup ? 30 : age, endless: false });
    });
    AV.setupBase = () => ({ skin: 2, eyes: 'brown', hair: 'brown', tex: 'wavy', freckles: false, base: 'woman', styles: { adult: 'long' }, outfit: 'teal', wear: 'tee', facial: 'none', glasses: 'none', acc: [], grayAge: 60 });
    AV.setupEditor = () => AV.editor(AV.setupBase(), { age: 30, stage: 'adult', setup: true, masc: true }, 'setup');
})(window.BG = window.BG || {});

(function (BG) {
    const D = BG.data, U = BG.util, G = BG.game, V = BG.views, AV = BG.av;
    const TEEN = ['teen', 'adult', 'elder'];
    // Every face is drawn.
    V.face = (av, o = {}) => `<div class="avatar ${o.size || ''}" aria-hidden="true">${AV.svg(av || {}, o)}</div>`;
    V.avatarPicker = () => AV.setupEditor();

    // New game: physical traits become your genes.
    AV.applySetup = (s, form) => {
        const HG = BG.heritage, look = AV.read(form, AV.setupBase());
        const grp = AV.groupOf(look.hair);
        s.avatar = { base: look.base, tone: look.skin, hair: 'classic', look };
        s.eyes = look.eyes;
        const dna = HG.make({ ethnicity: s.identity.ethnicity, hair: grp === 'red' ? 'red' : grp === 'blond' ? 'blond' : 'classic', tone: look.skin, eyes: look.eyes });
        dna.tex = look.tex === 'straight' ? ['s', 's'] : look.tex === 'wavy' ? ['C', 's'] : ['C', 'C'];
        if (look.freckles) dna.freckles = ['F', dna.freckles[1]]; else dna.freckles = ['f', 'f'];
        s.dna = dna;
        look.grayAge = dna.gray.includes('E') ? 35 : U.randInt(52, 64);
        look.balding = AV.masc(s) && dna.bald[0] === 'p' && dna.bald[1] === 'p';
        const ctx = AV.ctxFor(s);
        AV.sanitize(look, ctx);
        s.avatar.hair = AV.emojiHair(look, ctx.stage);
        s.lookPending = ctx.stage !== 'adult';
    };
    // Aging into a new stage: pick a new look.
    AV.onAge = (s) => {
        const ctx = AV.ctxFor(s), look = AV.ensure(s.avatar, ctx.age);
        if (look.stage === ctx.stage) { AV.sanitize(look, ctx); return; }
        const from = look.stage;
        AV.sanitize(look, ctx);
        s.avatar.hair = AV.emojiHair(look, ctx.stage);
        if (from) { s.lookPending = true; G.note(`🪞 You're ${ctx.stage === 'elder' ? 'an elder' : `a${ctx.stage === 'adult' ? 'n' : ''} ${AV.STAGES[ctx.stage].toLowerCase()}`} now`, 'New stage, new look: pick a hairstyle and style that fits who you are now (Home).', 'info'); }
    };
    const bday = BG.upbringing.birthday;
    BG.upbringing.birthday = (s) => { bday(s); AV.onAge(s); };
    // Saving a look from the editor. Adults pay the salon for hair changes outside a new stage; kids wait.
    AV.save = (s, root, mode) => {
        const ctx = AV.ctxFor(s), old = AV.ensure(s.avatar, ctx.age);
        let look = AV.read(root, old);
        const locked = mode === 'restyle' && !TEEN.includes(ctx.stage);
        if (locked) { look.styles = old.styles; look.dye = old.dye; look.facial = old.facial; look.hl = old.hl; }
        for (const k of ['skin', 'eyes', 'hair', 'tex', 'freckles', 'grayAge', 'balding', 'babyBlond', 'contacts']) look[k] = old[k];
        look.base = s.avatar.base || old.base;
        AV.sanitize(look, ctx);
        const hairChanged = look.styles[ctx.stage] !== old.styles[ctx.stage] || (look.dye || null) !== (old.dye || null) || (look.hl || null) !== (old.hl || null) || look.facial !== old.facial;
        const cost = mode === 'restyle' && hairChanged && s.stage === 'adult' ? D.LOOKS.hair.cost : 0;
        if (cost && s.cash < cost) { G.note('Not enough cash', 'Salons are not free.', 'bad'); return false; }
        s.cash -= cost;
        s.avatar.look = look; s.avatar.hair = AV.emojiHair(look, ctx.stage); s.styled = true;
        if (mode === 'stage') s.lookPending = false;
        if (hairChanged) G.adjust(s, 'happiness', 3);
        G.note('🪞 Looking good', `${AV.STYLES[look.styles[ctx.stage]].name}${look.dye ? `, dyed ${(AV.HAIR[look.dye] || AV.DYES[look.dye])[0].toLowerCase()}` : ''}${look.glasses !== 'none' ? `, ${AV.GLASSES[look.glasses].toLowerCase()} glasses` : ''}.${cost ? ` (${U.money(-cost)} at the salon)` : ''}`, 'good');
        return true;
    };

    // Kids, grandkids and partners get looks from their genes.
    const make = BG.kids.make;
    BG.kids.make = (s, o) => { const c = make(s, o); if (c.dna) c.avatar.look = AV.fromDna(c.dna, c.age, c.avatar.base, s.endless); return c; };
    const kb = BG.kids.birthday;
    BG.kids.birthday = (s, c) => {
        kb(s, c);
        const look = AV.ensure(c.avatar, c.age), st = AV.stage(c.age, s.endless);
        if (c.avatar.base) look.base = c.avatar.base;
        if (look.stage !== st) { if (U.chance(0.6)) delete look.styles[st]; const keep = look.styles; look.styles = { ...keep }; for (const k of Object.keys(look.styles)) if (k !== st && U.chance(0.5)) delete look.styles[k]; AV.sanitize(look, { age: c.age, stage: st, masc: c.avatar.base === 'man' }); if (st === 'teen' && U.chance(0.15)) look.dye = U.pick(Object.keys(AV.DYES)); }
        for (const g of c.kids || []) { const gl = g.avatar && (g.avatar.look || (g.dna && (g.avatar.look = AV.fromDna(g.dna, g.age, g.avatar.base)))); if (gl) AV.sanitize(gl, { age: g.age, stage: AV.stage(g.age), masc: g.avatar.base === 'man' }); }
    };
    const mkAv = BG.dating.makeAvatar;
    BG.dating.makeAvatar = (pronouns, eth) => { const av = mkAv(pronouns, eth); av.look = AV.fromAvatar(av, 30); return av; };
    BG.state.fixups.push((s) => {
        if (s.avatar && !s.avatar.look) {
            const a = U.age(s.month, s);
            s.avatar.look = s.dna ? AV.fromDna(s.dna, a, s.avatar.base, s.endless) : AV.fromAvatar(s.avatar, a);
            if (s.avatar.hair === 'bald') s.avatar.look.styles[AV.stage(a, s.endless)] = 'bald';
            if (s.avatar.hair === 'beard') s.avatar.look.facial = 'beard';
            if (s.avatar.hair === 'scarf') s.avatar.look.acc = ['headscarf'];
            if (s.avatar.tone !== undefined) s.avatar.look.skin = s.avatar.tone;
        }
        for (const c of s.children || []) if (!c.avatar.look) c.avatar.look = c.dna ? AV.fromDna(c.dna, c.age, c.avatar.base, s.endless) : AV.fromAvatar(c.avatar, c.age);
    });
})(window.BG = window.BG || {});
