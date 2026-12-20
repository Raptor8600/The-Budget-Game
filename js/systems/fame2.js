/* Fame that sticks, and a talent agency.
   LASTING FAME: once you've been famous, people remember. Fame still fades when you stop, but never below
   about a third of your peak. Whatever you do next gets a head start from it:
   - a new creative path starts with fans who followed you over;
   - any company you start gets launch buzz, and grows a little faster from free press;
   - fame pay (appearances, endorsements) keeps coming as long as you're still recognizable.
   TALENT AGENCY: sign with an agency to work several creative careers at once (actor + singer +
   influencer...). You switch your focus any time, careers you're not focused on keep earning their
   passive income and keep their audience, the agency books cross-over gigs, and you get +1 move a month.
   The agency takes 10% of your creative income. */
(function (BG) {
    const D = BG.data, U = BG.util, G = BG.game, R = BG.rules, CR = BG.creative, V = BG.venture;
    const FP = BG.fameplus = {};
    const $ = U.money, esc = U.esc;
    const fail = (title, text) => { G.note(title, text, 'bad'); return false; };
    const name = (p) => (D.CREATIVE_PATHS[p] || { name: p }).name;

    // ---- Lasting fame --------------------------------------------------------------------------------
    FP.peak = (s) => Math.max(s.peakFame || 0, s.fame || 0);
    FP.floor = (s) => Math.round(FP.peak(s) * 0.35);
    const tick = CR.tick;
    CR.tick = (s, ...a) => {
        s.peakFame = FP.peak(s);
        const before = s.fame, r = tick(s, ...a);
        if (s.fame < before && s.fame < FP.floor(s)) s.fame = Math.min(before, FP.floor(s));
        try { FP.agencyTick(s); } catch (e) { console.error(e); }
        return r;
    };
    // A new creative path: fans from what you were known for follow you.
    const start = CR.start;
    CR.start = (s, path, fulltime) => {
        const old = s.creative, fresh = !old || old.path !== path;
        const had = !!(s.pastCreative || {})[path];
        const ok = start(s, path, fulltime);
        const c = s.creative, pk = FP.peak(s);
        if (ok && fresh && !had && pk >= 15 && c && c.path === path) {
            const fans = Math.round(pk * pk * 30);
            c.followers += fans; c.skill = Math.min(100, c.skill + Math.round(pk / 6));
            G.note('🌟 Your name opens doors', `People already know you, so you don't start from zero: +${U.compact(fans)} fans followed you to your ${name(path).toLowerCase()} work, and you get better gigs sooner (+${Math.round(pk / 6)} skill).`, 'good');
        }
        return ok;
    };
    // Companies: launch buzz (fan-driven brands already get a bigger boost in creator.js) and free press.
    const found = V.found;
    V.found = (s, ...a) => {
        const ok = found(s, ...a), v = s.venture;
        if (ok && v && !(V.focusOf(v) || {}).fameDriven && s.fame >= 15) {
            const t = Math.min(15, Math.round(s.fame / 6));
            v.traction = Math.min(100, v.traction + t);
            G.note('🌟 Famous founder', `The press loves a famous founder. ${v.name} launched with buzz most startups would kill for. (+${t} traction)`, 'good');
        }
        return ok;
    };
    const fg = V.focusGrowth;
    V.focusGrowth = (s, v) => fg(s, v) + Math.min(0.012, (s.fame || 0) / 6000);

    // ---- Talent agency -------------------------------------------------------------------------------
    FP.AGENCY_MIN = 20;
    FP.MAX_CAREERS = 3;
    FP.signed = (s) => !!(s.agency && s.agency.signed !== undefined);
    FP.careers = (s) => [s.creative, ...Object.values((s.agency && s.agency.roster) || {})].filter(Boolean);
    FP.sign = (s) => {
        if (FP.signed(s)) return fail('Already signed', 'You already have an agent.');
        if (FP.peak(s) < FP.AGENCY_MIN) return fail('Not famous enough yet', `Agencies sign people with fame ${FP.AGENCY_MIN}+ (you're at ${Math.round(s.fame)}).`);
        s.agency = { signed: s.month, roster: {} };
        G.note('🤝 You signed with a talent agency', 'Your agent can juggle several careers for you: acting, music, content, books. They take 10% of your creative income.', 'good');
        G.unlock(s, 'agency');
        return true;
    };
    FP.leave = (s) => {
        if (!FP.signed(s)) return false;
        const roster = s.agency.roster || {};
        s.pastCreative = s.pastCreative || {};
        for (const [p, c] of Object.entries(roster)) s.pastCreative[p] = Object.assign(c, { left: s.month, fulltime: false, active: false });
        s.agency = null;
        G.note('🤝 You left your agency', 'Your other careers are on hold (you can pick them back up later).', 'info');
        return true;
    };
    // Add another career to your plate.
    FP.add = (s, path) => {
        if (!FP.signed(s)) return fail('No agent', 'Sign with an agency first.');
        if (!D.CREATIVE_PATHS[path]) return false;
        if (!s.creative) return CR.start(s, path, false);
        if (s.creative.path === path || s.agency.roster[path]) return fail('Already doing it', `You're already working as ${name(path).toLowerCase()}.`);
        if (FP.careers(s).length >= FP.MAX_CAREERS) return fail('Plate is full', `Your agent says ${FP.MAX_CAREERS} careers at once is the limit, even for you.`);
        const past = (s.pastCreative || {})[path], pk = FP.peak(s);
        const c = past ? Object.assign(past, { active: false, fulltime: false }) : { path, skill: 10 + Math.round(pk / 4), followers: Math.round(pk * pk * 40), works: 0, songs: 0, books: [], progress: 0, residuals: 0, fulltime: false, months: 0 };
        if (past) delete s.pastCreative[path];
        s.agency.roster[path] = c;
        G.note(`${D.CREATIVE_PATHS[path].icon} Now also ${/^[aeiou]/i.test(name(path)) ? 'an' : 'a'} ${name(path).toLowerCase()}`, `Your agent got you started${past ? ' again' : ''} as ${name(path).toLowerCase()}${!past && pk ? `, and your name brought ${U.compact(c.followers)} fans with you` : ''}. Switch your focus any time to make moves in it.`, 'good');
        if (FP.careers(s).length >= 3) G.unlock(s, 'triple-threat');
        return true;
    };
    // Switch which career your moves go to (no loss: it's all you).
    FP.focus = (s, path) => {
        if (!FP.signed(s) || !s.creative) return false;
        const next = s.agency.roster[path];
        if (!next) return false;
        const cur = s.creative;
        next.fulltime = cur.fulltime; cur.fulltime = false;
        delete s.agency.roster[path];
        s.agency.roster[cur.path] = cur;
        s.creative = next;
        if (next.fulltime && s.job) s.job.title = `Full-time ${D.CREATIVE_PATHS[path].title}`;
        G.note(`${D.CREATIVE_PATHS[path].icon} Focus: ${name(path)}`, `Your moves now go to ${name(path).toLowerCase()} work. Your other careers keep earning in the background.`, 'info');
        return true;
    };
    FP.drop = (s, path) => {
        if (!FP.signed(s) || !s.agency.roster[path]) return false;
        s.pastCreative = s.pastCreative || {};
        s.pastCreative[path] = Object.assign(s.agency.roster[path], { left: s.month, active: false });
        delete s.agency.roster[path];
        G.note('Dropped a career', `You stepped back from ${name(path).toLowerCase()} work.`, 'info');
        return true;
    };
    const moves = CR.moves;
    CR.moves = (s) => moves(s) + (FP.signed(s) && s.creative ? 1 : 0);
    // Passive income from the careers you're not focused on.
    FP.rosterPassive = (s) => {
        if (!FP.signed(s)) return [];
        const cur = s.creative, out = [];
        try {
            for (const [p, c] of Object.entries(s.agency.roster)) { s.creative = c; out.push([p, CR.passive(s)]); }
        } finally { s.creative = cur; }
        return out;
    };
    const budget = R.budget;
    R.budget = (s) => {
        const b = budget(s);
        if (!FP.signed(s) || (s.stage && s.stage !== 'adult')) return b;
        const add = (key, label, amt, taxable) => { amt = Math.round(amt); if (!amt) return; b.lines.push({ key, label, amount: amt, taxable }); b.toCash += amt; b.net += amt; };
        let total = b.lines.filter(l => l.key === 'creative' || l.key === 'fame').reduce((a, l) => a + l.amount, 0);
        for (const [p, amt] of FP.rosterPassive(s)) { add('agency-' + p, `${D.CREATIVE_PATHS[p].icon} ${name(p)} (${CR.PASSIVE_LABEL[p] || 'income'})`, amt, true); total += amt; }
        add('agency-cut', '🤝 Agency commission (10%)', -total * 0.1);
        return b;
    };
    // The agency books cross-over gigs: the more careers, the more doors.
    FP.agencyTick = (s) => {
        if (!FP.signed(s)) return;
        const roster = s.agency.roster || {};
        for (const c of Object.values(roster)) { c.months = (c.months || 0) + 1; }
        const n = FP.careers(s).length;
        if (n && U.chance(0.15 + n * 0.07)) {
            const paths = FP.careers(s).map(c => c.path);
            const pay = Math.round((2000 + s.fame * 350) * (1 + (n - 1) * 0.4) * 0.9 / 100) * 100; // after the agency's 10%
            s.cash += pay; s.taxYear.ordinary += pay;
            if (s.creativeEarnings) s.creativeEarnings.current += pay;
            G.adjust(s, 'fame', 1);
            const gig = paths.length >= 2 ? U.pick([
                `a movie role that needed someone who can actually sing`, `a talk-show spot where you performed your new single`, `a brand campaign that wanted your face and your followers`,
                `a podcast tour for your work as both ${name(paths[0]).toLowerCase()} and ${name(paths[1]).toLowerCase()}`]) : `a paid appearance`;
            G.note('🤝 Your agent booked a gig', `${gig[0].toUpperCase() + gig.slice(1)}. ${$(pay)} after the agency's 10%. (+1 fame)`, 'good');
        }
    };
    D.ACHIEVEMENTS.push(
        { id: 'agency', icon: '🤝', title: 'Represented', desc: 'Sign with a talent agency.' },
        { id: 'triple-threat', icon: '🌟', title: 'Triple Threat', desc: 'Work three creative careers at once.' });

    // ---- UI ------------------------------------------------------------------------------------------
    FP.box = (s) => {
        const H = BG.views.helpers, pk = FP.peak(s);
        let html = '';
        if (pk >= 15 && (!s.creative || FP.floor(s) > 0)) html += `<small class="muted">🌟 Peak fame ${Math.round(pk)}: people remember you, so your fame won't drop below ${FP.floor(s)}. It gives new careers a fan base and new companies launch buzz.</small>`;
        if (!FP.signed(s)) {
            html += `<div class="row wrap">${H.btn('agency-sign', '🤝 Sign with a talent agency', { kind: 'ghost', disabled: pk < FP.AGENCY_MIN, title: pk < FP.AGENCY_MIN ? `Needs fame ${FP.AGENCY_MIN}+` : 'Work several careers at once' })}</div><small class="muted">An agent lets you work up to ${FP.MAX_CAREERS} creative careers at once (e.g. actor + musician + influencer). Needs fame ${FP.AGENCY_MIN}+. 10% commission.</small>`;
            return `<div class="agency-box">${html}</div>`;
        }
        const roster = Object.entries(s.agency.roster || {});
        const passive = Object.fromEntries(FP.rosterPassive(s));
        const rows = roster.map(([p, c]) => `<li>${D.CREATIVE_PATHS[p].icon} <b>${name(p)}</b> <small class="muted">skill ${Math.round(c.skill)}${c.followers ? ` · ${U.compact(c.followers)} fans` : ''}${passive[p] ? ` · ${$(passive[p])}/mo` : ''}</small> ${H.btn('agency-focus', 'Focus', { arg: p, small: true })}${H.btn('agency-drop', 'Drop', { arg: p, small: true, kind: 'ghost' })}</li>`).join('');
        const free = Object.keys(D.CREATIVE_PATHS).filter(p => !(s.creative && s.creative.path === p) && !s.agency.roster[p]);
        const add = FP.careers(s).length < FP.MAX_CAREERS ? `<div class="row wrap">${free.map(p => H.btn('agency-add', `+ ${D.CREATIVE_PATHS[p].icon} ${name(p)}`, { arg: p, small: true, kind: 'ghost' })).join('')}</div>` : '';
        html += `<h4 class="sub">🤝 Your agency <small>(${FP.careers(s).length}/${FP.MAX_CAREERS} careers · +1 move a month · 10% commission)</small></h4>
            ${s.creative ? `<p><small>Focused on: <b>${D.CREATIVE_PATHS[s.creative.path].icon} ${name(s.creative.path)}</b>. Your moves go here.</small></p>` : ''}
            ${rows ? `<ul class="agency-roster">${rows}</ul>` : '<small class="muted">Add another career below. It keeps earning while you focus elsewhere.</small>'}
            ${add}<div class="row wrap">${H.btn('agency-leave', 'Leave agency', { small: true, kind: 'ghost' })}</div>`;
        return `<div class="agency-box">${html}</div>`;
    };
})(window.BG = window.BG || {});
