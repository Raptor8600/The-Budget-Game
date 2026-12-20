/* Small helpers shared by every module. Loaded first. */
(function (BG) {
    const U = BG.util = {};

    U.clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
    U.rand = (lo, hi) => lo + Math.random() * (hi - lo);
    U.randInt = (lo, hi) => Math.floor(U.rand(lo, hi + 1));
    U.chance = (p) => Math.random() < p;
    U.pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
    U.uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

    // ---- Pronouns --------------------------------------------------------------------------------------
    // U.proKey(x): 'she' | 'he' | 'they' for a pronoun string, a gender/sex word, a family role, or a person object
    // ({ pronouns, sex, gender, role, identity }). U.pro(x) gives the words; U.pf(x, text) fills {they} {them}
    // {their} {theirs} {themself} {are} {were} {have} {s} {es} {they're} {they've} {don't} (and Capitalized {They} etc.).
    const SHE = /^(she|she\/her|girl|female|woman|f|trans mtf|mom|mama|mother|stepmom|grandma|grandmother|aunt|sister|daughter|wife|queen|princess|duchess|nanny|lady)$/i;
    const HE = /^(he|he\/him|boy|male|man|m|trans ftm|dad|papa|father|stepdad|grandpa|grandfather|uncle|brother|son|husband|king|prince|duke|butler|footman|lord)$/i;
    U.proKey = (x) => {
        if (!x) return 'they';
        if (typeof x === 'string') return SHE.test(x.trim()) ? 'she' : HE.test(x.trim()) ? 'he' : 'they';
        for (const v of [x.pronouns, x.sex, x.gender, x.identity && x.identity.gender, x.role]) if (v && typeof v === 'string') { const k = U.proKey(v); if (k !== 'they' || /they|nonbinary|parent|person|n$/i.test(v)) return k; }
        return 'they';
    };
    const PRO = {
        she: { "they'll": "she'll", "they'd": "she'd", they: 'she', them: 'her', their: 'her', theirs: 'hers', themself: 'herself', are: 'is', were: 'was', have: 'has', s: 's', es: 'es', "they're": "she's", "they've": "she's", "don't": "doesn't", child: 'daughter', kid: 'girl', sib: 'sister', parent: 'mom' },
        he: { "they'll": "he'll", "they'd": "he'd", they: 'he', them: 'him', their: 'his', theirs: 'his', themself: 'himself', are: 'is', were: 'was', have: 'has', s: 's', es: 'es', "they're": "he's", "they've": "he's", "don't": "doesn't", child: 'son', kid: 'boy', sib: 'brother', parent: 'dad' },
        they: { "they'll": "they'll", "they'd": "they'd", they: 'they', them: 'them', their: 'their', theirs: 'theirs', themself: 'themself', are: 'are', were: 'were', have: 'have', s: '', es: '', "they're": "they're", "they've": "they've", "don't": "don't", child: 'child', kid: 'kid', sib: 'sibling', parent: 'parent' }
    };
    U.pro = (x) => PRO[U.proKey(x)];
    // For a short text that is entirely about one person (a dream like "Found their own startup"): every they-word becomes theirs.
    U.pw = (x, text) => U.pf(x, String(text).replace(/\b(they're|they've|they'll|they'd|themselves|themself|theirs|their|them|they)\b/gi, (m) => `{${m.toLowerCase() === 'themselves' ? (m[0] === 'T' ? 'Themself' : 'themself') : m}}`));
    U.pf = (x, text) => { const P = U.pro(x); return String(text).replace(/\{([A-Za-z']+)\}/g, (m, w) => { const lw = w.toLowerCase(), v = P[lw]; if (v === undefined) return m; return w[0] !== w[0].toLowerCase() ? v[0].toUpperCase() + v.slice(1) : v; }); };

    U.money = (n, opts = {}) => {
        const v = Math.round(Number(n) || 0);
        const sign = v < 0 ? '-' : (opts.plus && v > 0 ? '+' : '');
        return `${sign}$${Math.abs(v).toLocaleString()}`;
    };
    U.short = (n) => {
        const v = Math.abs(n), s = n < 0 ? '-' : '';
        if (v >= 1e6) return `${s}$${(v / 1e6).toFixed(v >= 1e7 ? 0 : 1)}M`;
        if (v >= 1e3) return `${s}$${(v / 1e3).toFixed(v >= 1e5 ? 0 : 1)}k`;
        return `${s}$${Math.round(v)}`;
    };
    U.pct = (n, digits = 0) => `${(n * 100).toFixed(digits)}%`;

    // Every piece of player-entered text (names) goes through this before hitting innerHTML.
    U.esc = (str) => String(str ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

    // Fill ${name} placeholders in carried-over story text.
    U.fill = (text, vars) => String(text).replace(/\$\{(\w+)\}/g, (_, k) => vars[k] ?? '');

    // Age from the month counter. Lives that start in childhood set state.startAge (default 22).
    U.age = (month, s) => { s = s || (BG.state && BG.state.current); const a = s && s.startAge !== undefined ? s.startAge : 22; if (s && typeof s.lifeMonths === 'number') return a + Math.floor(s.lifeMonths / 12); return a + Math.floor((month - 1) / 12); }; // lifeMonths: endless mode ages slower
    U.num = (n) => Math.round(n).toLocaleString();
    U.compact = (n) => n >= 1e6 ? `${(n / 1e6).toFixed(n >= 1e7 ? 0 : 1)}M` : n >= 1e3 ? `${(n / 1e3).toFixed(n >= 1e5 ? 0 : 1)}k` : `${Math.round(n)}`;

    // Weighted pick from { key: weight } or [[key, weight], ...].
    U.weighted = (w) => {
        const pairs = Array.isArray(w) ? w : Object.entries(w);
        const total = pairs.reduce((a, [, v]) => a + v, 0);
        let r = Math.random() * total;
        for (const [k, v] of pairs) { if ((r -= v) < 0) return k; }
        return pairs.at(-1)[0];
    };
    U.gauss = () => { let u = 0, v = 0; while (!u) u = Math.random(); while (!v) v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };

    // Emoji face: { base: person|woman|man, hair, tone 0-5 }. `age` turns it into a baby, kid or elder.
    U.avatar = (av, o = {}) => {
        av = av || {};
        const ZWJ = '‍', F = '♀️', M = '♂️';
        const tone = (BG.data.SKIN_TONES || [''])[av.tone | 0] || '';
        const base = av.base || 'person', age = o.age;
        if (age !== undefined && age < 2) return '👶' + tone;
        if (age !== undefined && age < 13) return ({ woman: '👧', man: '👦' }[base] || '🧒') + tone;
        const glyph = { person: '🧑', woman: '👩', man: '👨' }[base] || '🧑';
        const sex = base === 'woman' ? ZWJ + F : base === 'man' ? ZWJ + M : '';
        const hair = av.hair || 'classic';
        if (age !== undefined && age >= 65 && ['classic', 'white', 'curly', 'red', 'blond'].includes(hair)) return ({ person: '🧓', woman: '👵', man: '👴' }[base]) + tone;
        switch (hair) {
            case 'curly': return glyph + tone + ZWJ + '🦱';
            case 'red': return glyph + tone + ZWJ + '🦰';
            case 'white': return glyph + tone + ZWJ + '🦳';
            case 'bald': return glyph + tone + ZWJ + '🦲';
            case 'blond': return '👱' + tone + sex;
            case 'beard': return '🧔' + tone + sex;
            case 'scarf': return '🧕' + tone;
            default: return glyph + tone;
        }
    };

    U.time = (secs) => {
        const h = Math.floor(secs / 3600), m = Math.floor((secs % 3600) / 60), s = secs % 60;
        return [h, m, s].map(x => String(x).padStart(2, '0')).join(':');
    };
})(window.BG = window.BG || {});
