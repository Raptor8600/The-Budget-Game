/* Game state: the default shape of a life, plus save/load.
   v2 uses its own storage keys and never reads v1.1 saves. */
(function (BG) {
    const D = BG.data;
    const SAVE_KEY = 'budgetGame.v2.save'; // legacy single save; each character now saves to SAVE_KEY + '.' + slotId
    const SLOTS_KEY = 'budgetGame.v2.slots';
    const POINTS_KEY = 'budgetGame.v2.points'; // up to 3 save points per life
    const META_KEY = 'budgetGame.v2.meta';
    const THEME_KEY = 'budgetGame.v2.theme';
    const SCHEMA = 1;

    function newMonthly() {
        return { experiences: 0, socialMoves: 0, walks: 0, swipes: 0, selfCare: 0, familyTrip: 0, creative: 0, founder: 0, nudged: 0 };
    }

    // Modules register fix-ups that bring older saves up to date (run after every load).
    const fixups = [];
    // Old single manager becomes a CEO for each tier you own.
    fixups.push((s) => {
        s.ceos = s.ceos || {}; s.bizNews = s.bizNews || [];
        if (s.hasManager) {
            for (const b of s.businesses) { const t = BG.rules.bizTier(b.id); if (!s.ceos[t.id]) s.ceos[t.id] = { name: 'Your old manager', skill: 0.8, months: 0 }; }
            s.hasManager = false;
        }
    });
    // Named things from before naming terms existed: start their term now.
    fixups.push((s) => {
        (s.namedThings || []).forEach(t => {
            if (t.kind) return;
            t.kind = t.id; t.id = BG.util.uid();
            t.expires = s.month + BG.data.NAMING[t.kind].years * 12; t.years = BG.data.NAMING[t.kind].years;
        });
    });
    fixups.push((s) => { if (s.venture && !s.venture.entity) { s.venture.entity = 'ccorp'; s.venture.loans = []; } });
    fixups.push((s) => { if (s.started && s._startSaved === undefined) s._startSaved = 'old'; }); // lives from before replays existed
    fixups.push((s) => { s.groups = s.groups || []; if (s.hateGroup === undefined) s.hateGroup = null; if (s.cult === undefined) s.cult = null; });
    // Saves from before the age counter: they aged one year per 12 months from month 1.
    const preAge = (p) => { if (p && typeof p.lifeMonths !== 'number' && typeof p.month === 'number') p.lifeMonths = p.month - 1; return p; };
    const migrate = (s) => { for (const f of fixups) { try { f(s); } catch (e) { console.warn('save fix-up failed', e); } } return s; };

    function newLife() {
        return {
            schema: SCHEMA,
            started: false,
            mode: 'medium',
            difficulty: 2,
            goal: D.MODES.medium.goal,
            month: 1,
            cash: 1000,
            savings: 0,
            happiness: 80,
            familyHappiness: 80,
            socialLife: 50,
            health: 'Healthy',
            sickMonths: 0,
            immunityMonths: 0,
            lifestyle: 'balanced',
            extraBills: 0,
            inflation: 0,

            // Career
            income: 2500,
            previousIncome: 2500,
            job: { title: 'Office Associate', mode: 'onsite', happinessMod: 0 },
            unemployedMonths: 0,
            jobOffers: [],
            firedCount: 0,
            jobChangeCount: 0,

            upgrades: {},
            businesses: [], // { id, health }
            hasManager: false, // legacy
            ceos: {}, // tier id -> { name, skill, months }
            bizNews: [], // active economic news { sector, title, mult, months }

            // Money
            bank: 'alphatrust',
            bankRates: Object.fromEntries(Object.entries(D.BANKS).map(([k, b]) => [k, b.rate])),
            loans: [], // { id, type, amount, rate, dueMonth }
            debtMonths: 0,
            stock: { price: 100, history: [100, 100, 100, 100, 100, 100], sentiment: 50, valuation: 50, volume: 'Medium', shares: 0, avgCost: 0 },
            bonds: { holdings: [], market: [] },

            // World
            economy: 100,
            jobMarket: 50,

            // Relationships & family
            groups: [], // everyday & upscale group ids
            staff: {}, // butler / nanny / tutor { name, level, months }
            stress: 20, holdings: [], legacy: 0, dealsDone: 0,
            stage: 'adult', startAge: 22, lifeMonths: 0, endless: false, wisdom: 0, publicImage: 60, traits: [], apt: {}, family: null, kid: null, college: null, slotId: null, dynasty: null, parentSlot: null, perks: null, dead: false, retired: false,
            vetAuto: null, // null = not asked yet, true = always pay the vet, false = ask each time
            gym: null, gymMonths: 0, gymVisits: 0,
            creativeEarnings: { current: 0, history: [], last: 0 }, // creative + fame income by month (last 12)
            hateGroup: null, // { months }
            cult: null, // { level, months, spent, glow }
            groupFallout: null, // { kind, months } harassment after leaving
            partnerHelps: true, // let your partner take initiative running the household
            partner: null, // { name, pronouns, trait, status, score, finances, sick, sickMonths }
            everDated: false,
            breakupCount: 0,
            divorceCount: 0,
            exes: [], // names of exes who share custody
            children: [], // { id, name, age, months, personality, happiness, parent, withPlayer, sick, sickMonths }
            custodyWeek: true,
            pets: [], // { id, name, kind, months, sick, sickMonths, bandana }
            totalPetsAdopted: 0,
            petInsurance: false,
            pendingVet: null, // pet id
            barredFromAdoption: false,

            // Identity
            identity: { gender: 'Female', sexuality: 'Straight', ethnicity: 'none' },
            player: { first: 'Sam', last: 'Rivera' },
            avatar: { base: 'woman', hair: 'classic', tone: 0 },
            transitionStarted: false,
            monthsSinceSexualityChange: 0,
            neuro: { adhd: false, autism: false, dxADHD: false, dxAutism: false, medicated: false },

            // Monthly counters
            monthly: newMonthly(),
            weddingGlow: 0,

            // Dating app & decisions waiting on the player
            matches: [], // profiles that liked you back
            prompts: [], // { id, type, month, ... } questions that pop up after the recap

            // Investing (beyond the index fund in `stock`)
            assets: {}, // sym -> { price, history, shares, avgCost }
            sectorMomentum: {},
            privateHoldings: [], // { id, type, amount, invested, months }
            managed: null, // wealth manager's portfolio { amount, invested, strategy, manager, skill, months, lastReturn }

            // Taxes: income that had no withholding, realized gains, deductible gifts
            taxYear: { ordinary: 0, gains: 0, donations: 0, exitGains: 0 },

            // Wealth & society
            memberships: [],
            eliteInvites: [],
            bizDeals: [],
            prestige: 0,
            namedThings: [],
            totalDonated: 0,
            pledge: null,
            daf: 0,
            trusts: [], // charitable remainder trusts { amount, payout }

            // Founder & creative careers
            venture: null,
            founderExits: 0,
            creative: null,
            fame: 0,
            relinquished: 0,

            cheatsUsed: [],
            hasWon: false,
            playTime: 0,
            achievements: [],
            log: [],
            netWorthHistory: []
        };
    }

    // Fill in any keys missing from an older/partial save, recursively for plain objects.
    function withDefaults(saved, defaults) {
        const out = { ...defaults };
        for (const k of Object.keys(saved || {})) {
            const d = defaults[k], v = saved[k];
            if (d && v && typeof d === 'object' && !Array.isArray(d) && typeof v === 'object' && !Array.isArray(v)) {
                out[k] = withDefaults(v, d);
            } else if (v !== undefined) {
                out[k] = v;
            }
        }
        return out;
    }

    function validate(obj) {
        return obj && typeof obj === 'object' && obj.schema === SCHEMA && typeof obj.cash === 'number' && D.MODES[obj.mode];
    }

    const store = {
        // Saves are stored compressed (see core/compress.js); older plain saves still load.
        get(key) { try { const v = localStorage.getItem(key); return v && BG.compress && BG.compress.isPacked(v) ? BG.compress.unpack(v) : v; } catch { return null; } },
        set(key, val) { try { localStorage.setItem(key, key.startsWith(SAVE_KEY + '.') && BG.compress ? BG.compress.pack(val) : val); return true; } catch { return false; } },
        remove(key) { try { localStorage.removeItem(key); } catch { } }
    };

    BG.state = {
        newLife,
        newMonthly,
        fixups,
        migrate,
        current: newLife(),

        // ---- Character slots: every life is its own save, linked by family (dynasty) ----
        slots() { try { return JSON.parse(store.get(SLOTS_KEY)) || { current: null, list: [] }; } catch { return { current: null, list: [] }; } },
        saveSlots(x) { store.set(SLOTS_KEY, JSON.stringify(x)); },
        slotEntry(s) {
            const R = BG.rules, U = BG.util;
            let nw = 0; try { nw = Math.round(R.netWorth(s)); } catch { }
            return { id: s.slotId, name: `${s.player.first} ${s.player.last}`, avatar: s.avatar, age: U.age(s.month, s), nw, stage: s.stage || 'adult',
                status: s.dead ? 'died' : s.retired ? 'retired' : 'alive', dynasty: s.dynasty ? s.dynasty.id : s.slotId, family: s.dynasty ? s.dynasty.name : s.player.last,
                generation: s.dynasty ? s.dynasty.generation : 1, parent: s.parentSlot || null, mode: s.mode, updated: Date.now(),
                month: s.month, happiness: s.happiness, cash: Math.round(s.cash), job: s.job ? s.job.title : '', prestige: s.prestige, goal: s.noGoal ? 'none' : s.goal, endless: !!s.endless, label: s.slotLabel || '' };
        },
        // Snapshot the current life into a new slot (a manual save you can come back to).
        saveCopy(label) {
            const s = this.current; if (!s.started) return null;
            this.save();
            const copy = JSON.parse(JSON.stringify(s));
            copy.slotId = BG.util.uid(); copy.slotLabel = label || `Saved ${new Date().toLocaleString()}`;
            store.set(SAVE_KEY + '.' + copy.slotId, JSON.stringify(copy));
            const start = store.get(`${SAVE_KEY}.${s.slotId}.start`); if (start) store.set(`${SAVE_KEY}.${copy.slotId}.start`, start);
            const sl = this.slots(); sl.list.push(this.slotEntry(copy)); this.saveSlots(sl);
            return copy.slotId;
        },
        // Overwrite a slot with the current life.
        overwriteSlot(id) {
            const s = this.current; if (!s.started || id === s.slotId) return false;
            const copy = JSON.parse(JSON.stringify(s));
            copy.slotId = id; copy.slotLabel = `Saved ${new Date().toLocaleString()}`;
            store.set(SAVE_KEY + '.' + id, JSON.stringify(copy));
            const sl = this.slots(), i = sl.list.findIndex(x => x.id === id), e = this.slotEntry(copy);
            if (i >= 0) sl.list[i] = e; else sl.list.push(e);
            this.saveSlots(sl);
            return true;
        },
        save() {
            const s = this.current;
            if (!s.started) return;
            if (!s.slotId) s.slotId = BG.util.uid();
            // The first save of a life also keeps a copy of how it began, so a finished life can be replayed from its start.
            if (s._startSaved === undefined) { s._startSaved = true; store.set(`${SAVE_KEY}.${s.slotId}.start`, JSON.stringify(s)); }
            const ok = store.set(SAVE_KEY + '.' + s.slotId, JSON.stringify(s));
            if (!ok && !this.warnedFull && BG.game) { this.warnedFull = true; BG.game.note('💾 Storage full', 'This browser is out of room for saves. Delete old lives or save points in Settings → Save slots, or your latest moves won\'t be saved.', 'bad'); }
            if (ok) this.warnedFull = false;
            const sl = this.slots(), e = this.slotEntry(s);
            const i = sl.list.findIndex(x => x.id === s.slotId);
            if (i >= 0) sl.list[i] = e; else sl.list.push(e);
            if (!s.dead && !s.retired) sl.current = s.slotId;
            this.saveSlots(sl);
        },
        loadSlot(id) {
            const raw = store.get(SAVE_KEY + '.' + id);
            if (!raw) return false;
            try {
                const parsed = JSON.parse(raw);
                if (!validate(parsed)) return false;
                this.current = migrate(withDefaults(preAge(parsed), newLife()));
                this.current.slotId = id;
                const sl = this.slots(); sl.current = id; this.saveSlots(sl);
                return true;
            } catch { return false; }
        },
        // Read a saved life without switching to it (for the leaderboard).
        readSlot(id) {
            try { const parsed = JSON.parse(store.get(SAVE_KEY + '.' + id)); return validate(parsed) ? migrate(withDefaults(preAge(parsed), newLife())) : null; } catch { return null; }
        },
        // Replay a life from the moment it began (same family, same starting age), replacing this save.
        hasStart(id) { try { return !!localStorage.getItem(`${SAVE_KEY}.${id}.start`); } catch { return false; } },
        restartSlot(id) {
            const raw = store.get(`${SAVE_KEY}.${id}.start`); if (!raw) return false;
            try {
                const parsed = JSON.parse(raw); if (!validate(parsed)) return false;
                this.current = migrate(withDefaults(preAge(parsed), newLife()));
                this.current.slotId = id; this.current._startSaved = true; this.current.dead = false;
                this.save();
                return true;
            } catch { return false; }
        },
        deleteSlot(id) {
            store.remove(SAVE_KEY + '.' + id); store.remove(`${SAVE_KEY}.${id}.start`);
            for (const n of [1, 2, 3]) store.remove(`${SAVE_KEY}.${id}.p${n}`);
            store.remove(`${SAVE_KEY}.${id}.auto`);
            const pts = this.allPoints(); delete pts[id]; store.set(POINTS_KEY, JSON.stringify(pts));
            const sl = this.slots(); sl.list = sl.list.filter(x => x.id !== id); if (sl.current === id) sl.current = null; this.saveSlots(sl);
        },
        // ---- Save points: 3 per life, so you can go back to a moment and try again ----
        POINTS: 3,
        allPoints() { try { return JSON.parse(store.get(POINTS_KEY)) || {}; } catch { return {}; } },
        points(id) { return (this.allPoints()[id] || []).filter(Boolean); },
        point(id, n) { return this.points(id).find(p => p.n === n) || null; },
        savePoint(n, label) {
            const s = this.current; if (!s.started || !(n >= 1 && n <= this.POINTS)) return false;
            this.save();
            const R = BG.rules, U = BG.util; let nw = 0; try { nw = Math.round(R.netWorth(s)); } catch { }
            if (!store.set(`${SAVE_KEY}.${s.slotId}.p${n}`, JSON.stringify(s))) return false;
            const pts = this.allPoints(), list = (pts[s.slotId] || []).filter(p => p && p.n !== n);
            list.push({ n, label: label || '', age: U.age(s.month, s), month: s.month, nw, stage: s.stage || 'adult', job: s.job ? s.job.title : '', updated: Date.now() });
            pts[s.slotId] = list.sort((a, b) => a.n - b.n);
            store.set(POINTS_KEY, JSON.stringify(pts));
            return true;
        },
        // ---- Autosave: a rolling copy of each life from one month back (and from just before you load a
        // save point), so a bad month or a mistaken load can be undone. Loading it swaps it with the live save.
        autosave(why) {
            const s = this.current; if (!s.started || !s.slotId || s.dead) return false;
            const U = BG.util; let nw = 0; try { nw = Math.round(BG.rules.netWorth(s)); } catch { }
            const meta = { why: why || 'month', age: U.age(s.month, s), month: s.month, nw, job: s.job ? s.job.title : '', updated: Date.now() };
            const copy = JSON.parse(JSON.stringify(s)); copy._autoMeta = meta;
            return store.set(`${SAVE_KEY}.${s.slotId}.auto`, JSON.stringify(copy));
        },
        autoInfo(id) { try { const raw = store.get(`${SAVE_KEY}.${id}.auto`); return raw ? (JSON.parse(raw)._autoMeta || null) : null; } catch { return null; } },
        loadAuto(id) {
            const raw = store.get(`${SAVE_KEY}.${id}.auto`); if (!raw) return false;
            if (this.current.started && this.current.slotId === id) { this.save(); this.autosave('swap'); }
            else if (this.current.started) this.save();
            if (!store.set(SAVE_KEY + '.' + id, raw)) return false;
            const ok = this.loadSlot(id); if (ok) delete this.current._autoMeta;
            return ok;
        },
        loadPoint(id, n) {
            const raw = store.get(`${SAVE_KEY}.${id}.p${n}`);
            if (!raw) return false;
            if (this.current.started && this.current.slotId === id) { this.save(); this.autosave('point'); }
            if (this.current.started && this.current.slotId !== id) this.save();
            if (!store.set(SAVE_KEY + '.' + id, raw)) return false;
            return this.loadSlot(id);
        },
        deletePoint(id, n) {
            store.remove(`${SAVE_KEY}.${id}.p${n}`);
            const pts = this.allPoints(); pts[id] = (pts[id] || []).filter(p => p && p.n !== n); store.set(POINTS_KEY, JSON.stringify(pts));
        },
        // How much of the browser's storage the game uses (in characters; browsers allow ~5 million).
        storageUsed() { let n = 0; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith('budgetGame.v2')) n += k.length + (localStorage.getItem(k) || '').length; } } catch { } return n; },
        // Re-save any old uncompressed saves in compressed form (frees space).
        packAll() { try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith(SAVE_KEY + '.')) { const v = localStorage.getItem(k); if (v && !BG.compress.isPacked(v)) localStorage.setItem(k, BG.compress.pack(v)); } } } catch { } },
        load() {
            if (BG.compress) this.packAll();
            const sl = this.slots();
            if (sl.current && this.loadSlot(sl.current)) return true;
            // Older single-save format: move it into a slot.
            const raw = store.get(SAVE_KEY);
            if (!raw) return false;
            try {
                const parsed = JSON.parse(raw);
                if (!validate(parsed)) return false;
                this.current = migrate(withDefaults(preAge(parsed), newLife()));
                this.save();
                store.remove(SAVE_KEY);
                return true;
            } catch { return false; }
        },
        exportCode() {
            return btoa(unescape(encodeURIComponent(JSON.stringify(this.current))));
        },
        importCode(code) {
            const parsed = JSON.parse(decodeURIComponent(escape(atob(code.trim()))));
            if (!validate(parsed)) throw new Error('Not a v2 save code');
            this.current = migrate(withDefaults(preAge(parsed), newLife()));
            this.current.slotId = null; // an imported life becomes its own character
            this.save();
        },
        // A new life keeps the old character's save (switch back from Settings → Characters).
        resetLife() {
            const sl = this.slots(); sl.current = null; this.saveSlots(sl);
            this.current = newLife();
        },
        factoryReset() {
            store.remove(SAVE_KEY);
            for (const x of this.slots().list) { store.remove(SAVE_KEY + '.' + x.id); store.remove(`${SAVE_KEY}.${x.id}.start`); for (const n of [1, 2, 3]) store.remove(`${SAVE_KEY}.${x.id}.p${n}`); }
            store.remove(SLOTS_KEY); store.remove(POINTS_KEY);
            store.remove(META_KEY);
            this.current = newLife();
        },

        // Achievements earned in any life (persist across "Reset Life").
        meta() {
            try { return JSON.parse(store.get(META_KEY)) || { achievements: [] }; } catch { return { achievements: [] }; }
        },
        saveMeta(meta) { store.set(META_KEY, JSON.stringify(meta)); },

        theme() { return store.get(THEME_KEY) || 'light'; },
        setTheme(t) { store.set(THEME_KEY, t); }
    };
})(window.BG = window.BG || {});
