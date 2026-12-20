/* Going back to something you used to do.
   When you stop a creative path (or switch to another) or leave a profession, the game remembers where you were.
   Come back later and part of it returns: the longer you've been away, the less is left.
   - Skill fades slowly (about 10% of it a year, never below 45%).
   - Followers / audience fade faster (about a third a year), but a core of fans always stays (10%).
   - Your catalog (books, songs, works, residuals) is still yours.
   - In a profession, you come back near the level you reached: roughly one rung lower for every 2.5 years away. */
(function (BG) {
    const D = BG.data, U = BG.util, G = BG.game, CR = BG.creative, P = BG.professions;
    const CB = BG.comeback = {};
    CB.skillKeep = (gap) => U.clamp(1 - gap / 120, 0.45, 1);
    CB.fanKeep = (gap) => gap <= 3 ? 0.95 : U.clamp(1 - gap / 36, 0.1, 0.95);
    CB.levelsLost = (gap) => gap < 6 ? 0 : Math.floor(gap / 30);
    CB.away = (gap) => gap < 12 ? `${gap} month${gap === 1 ? '' : 's'}` : `${Math.round(gap / 12 * 10) / 10} year${gap >= 18 ? 's' : ''}`;
    const fmt = (n) => Math.round(n).toLocaleString();

    // ---- Creative paths ---------------------------------------------------------------------------------------
    CB.archive = (s) => {
        const c = s.creative;
        if (!c) return;
        s.pastCreative = s.pastCreative || {};
        s.pastCreative[c.path] = Object.assign(JSON.parse(JSON.stringify(c)), { left: s.month, fulltime: false, progress: 0, active: false });
    };
    // What you'd come back with today.
    CB.creativeReturn = (s, path) => {
        const h = (s.pastCreative || {})[path];
        if (!h) return null;
        const gap = Math.max(0, s.month - h.left);
        return { h, gap, skill: Math.round(h.skill * CB.skillKeep(gap)), followers: Math.round(h.followers * CB.fanKeep(gap)) };
    };
    const quit = CR.quit;
    CR.quit = (s) => { CB.archive(s); return quit(s); };
    const start = CR.start;
    CR.start = (s, path, fulltime) => {
        const prev = s.creative;
        if (prev && prev.path !== path) CB.archive(s);
        const back = prev && prev.path === path ? null : CB.creativeReturn(s, path);
        const ok = start(s, path, fulltime);
        if (!ok || !back || !s.creative) return ok;
        const c = s.creative, { h, gap } = back;
        // Start from your old record, keep whatever is better from the fresh start (carried-over audience, background).
        const fresh = { skill: c.skill, followers: c.followers, fulltime: c.fulltime, months: c.months };
        Object.assign(c, JSON.parse(JSON.stringify(h)));
        delete c.left;
        c.skill = Math.min(100, Math.max(fresh.skill, back.skill));
        c.followers = Math.max(fresh.followers, back.followers);
        c.fulltime = fresh.fulltime; c.progress = 0; c.active = false;
        // A long-awaited return can bring a wave of nostalgia.
        let buzz = '';
        if (gap >= 24 && h.followers >= 20000 && U.chance(0.35)) {
            const extra = Math.round(h.followers * U.rand(0.1, 0.25));
            c.followers += extra; G.adjust(s, 'fame', 2);
            buzz = ` Your return is trending: ${fmt(extra)} old fans came back at once. (+2 fame)`;
        }
        delete s.pastCreative[path];
        const P2 = D.CREATIVE_PATHS[path];
        G.note(`${P2.icon} Back to ${P2.name.toLowerCase()}`, `After ${CB.away(gap)} away, you're picking up where you left off. Skill ${h.skill} → ${c.skill}, ${fmt(h.followers)} → ${fmt(c.followers)} followers.${(h.books || []).length || h.songs || h.works ? ' Your old work is still out there, still earning.' : ''}${buzz}`, 'good');
        G.unlock(s, 'comeback');
        return ok;
    };

    // ---- Professions ------------------------------------------------------------------------------------------
    // Remember the last month you worked each track, and how far you got.
    const remember = (s) => {
        const p = s.profession;
        if (!p) return;
        s.careerHist = s.careerHist || {};
        const old = s.careerHist[p.track] || {};
        // clients = months spent freelancing or running a practice (a client base), kept from earlier stints too
        s.careerHist[p.track] = { month: s.month, branch: p.branch, level: p.level, clients: p.branch !== 'job' ? Math.max(p.months || 0, old.clients || 0) : (old.clients || 0) };
    };
    const tick = P.tick;
    P.tick = (s, ...a) => { remember(s); const r = tick(s, ...a); remember(s); return r; };
    const leave = P.leave;
    P.leave = (s, side) => { if (!side) remember(s); return leave(s, side); };
    CB.profReturn = (s, track) => {
        const h = (s.careerHist || {})[track];
        if (!h || (s.profession && s.profession.track === track)) return null;
        const gap = Math.max(0, s.month - h.month), peak = P.peak(s, track);
        const level = Math.max(0, peak - CB.levelsLost(gap));
        return { h, gap, peak, level, clients: Math.round((h.clients || 0) * CB.fanKeep(gap)) };
    };
    const enter = P.enter;
    P.enter = (s, track, branch, side) => {
        const back = side ? null : CB.profReturn(s, track);
        const ok = enter(s, track, branch, side);
        if (!ok || !back || !s.profession || s.profession.track !== track) return ok;
        const T = D.PROFESSIONS[track], p = s.profession;
        if (branch === 'job' && back.level > 0) {
            p.level = Math.min(back.level, T.ladder.length - 1);
            s.income = P.salary(s, track, p.level); s.job.title = T.ladder[p.level][0];
            G.note(`${T.icon} Welcome back`, `After ${CB.away(back.gap)} away, they brought you back in as ${T.ladder[p.level][0]} (you'd reached ${T.ladder[back.peak][0]}). ${U.money(s.income)}/mo.`, 'good');
            G.unlock(s, 'comeback');
        } else if (branch !== 'job' && back.clients > 0) {
            p.months = back.clients; P.rollPay(s); // old clients come back, so pay ramps up faster
            G.note(`${T.icon} Old clients remember you`, `After ${CB.away(back.gap)} away, some of your old clients came back. You start with a head start on building the business.`, 'good');
            G.unlock(s, 'comeback');
        }
        return ok;
    };
    D.ACHIEVEMENTS.push({ id: 'comeback', icon: '🔄', title: 'The Comeback', desc: 'Go back to something you used to do.' });
    // Professions left before this update: they still have careerPeak, so give them a history from today.
    BG.state.fixups.push((s) => { s.pastCreative = s.pastCreative || {}; s.careerHist = s.careerHist || {}; for (const t of Object.keys(s.careerPeak || {})) if (!s.careerHist[t] && !(s.profession && s.profession.track === t)) s.careerHist[t] = { month: s.month, level: s.careerPeak[t], clients: 0 }; });

    // ---- Hints for the screens --------------------------------------------------------------------------------
    CB.creativeHint = (s, path) => {
        const r = CB.creativeReturn(s, path);
        if (!r) return '';
        return `🔄 You did this before (${CB.away(r.gap)} ago). Come back with skill ${r.skill} (was ${r.h.skill}) and ${fmt(r.followers)} followers (was ${fmt(r.h.followers)}).`;
    };
    CB.profHint = (s, track) => {
        const r = CB.profReturn(s, track);
        if (!r) return '';
        const T = D.PROFESSIONS[track];
        return `🔄 You worked here ${CB.away(r.gap)} ago and reached ${T.ladder[Math.max(0, r.peak)][0]}. A job now would start you as ${T.ladder[Math.min(r.level, T.ladder.length - 1)][0]}.`;
    };
})(window.BG = window.BG || {});
