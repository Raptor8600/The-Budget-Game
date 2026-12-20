/* Partners age, and money can be part of love.
   - Your partner gets older alongside you (their age on the dating app is their age now, not forever).
     Very old partners can pass away.
   - Older singles (55+) on the app are often well-off: retired with savings, property, a business they sold.
   - Marry someone wealthy and they cover more of the household. You can ask to be put in their will; ask too
     soon and it looks like you're in it for the money. If they die and you're in the will, you inherit.
   - Wealthy partners may ask for a prenup before the wedding. Without one, a divorce gets you a settlement
     that grows with how long you were married. With one, you get very little. */
(function (BG) {
    const D = BG.data, U = BG.util, G = BG.game, R = BG.rules, T = BG.promptTypes;
    const SP = BG.spouse = {};
    const $ = U.money, esc = U.esc;
    const fail = (title, text) => { G.note(title, text, 'bad'); return false; };
    const myAge = (s) => U.age(s.month, s);

    // ---- Wealth for older profiles -------------------------------------------------------------------
    const RICH_JOBS = ['Retired executive', 'Retired surgeon', 'Sold their company', 'Real estate investor', 'Retired attorney', 'Old-money heir', 'Retired pilot'];
    SP.endow = (p) => {
        if (p.wealthSet) return p;
        p.wealthSet = true;
        if (p.age < 55) { p.wealth = 0; return p; }
        const odds = U.clamp(0.25 + (p.age - 55) / 60, 0.25, 0.6);
        if (!U.chance(odds)) { p.wealth = Math.round(U.rand(20000, 300000) / 1000) * 1000; return p; }
        const tier = U.weighted([['comfortable', 55], ['rich', 33], ['very rich', 12]]);
        const range = { comfortable: [400e3, 2e6], rich: [2e6, 12e6], 'very rich': [12e6, 80e6] }[tier];
        p.wealth = Math.round(Math.exp(U.rand(Math.log(range[0]), Math.log(range[1]))) / 1000) * 1000;
        if (p.age >= 62) p.job = { field: p.job.field, level: 2, title: U.pick(RICH_JOBS), salary: Math.round(p.wealth * 0.003 / 50) * 50, retired: true };
        return p;
    };
    const dpGen = BG.datingPlus && BG.datingPlus.generate;
    if (dpGen) BG.datingPlus.generate = (s, n) => dpGen(s, n).map(SP.endow);
    SP.rich = (p) => p && (p.wealth || 0) >= 400000;
    SP.wealthLabel = (w) => w >= 12e6 ? 'Very wealthy' : w >= 2e6 ? 'Wealthy' : w >= 400e3 ? 'Comfortable' : '';

    // Profile card: show money for well-off people.
    const card = BG.views.profileCard;
    BG.views.profileCard = (p, o) => {
        const html = card(p, o);
        if (!SP.rich(p)) return html;
        return html.replace('<div class="pills">', `<div class="profile-line">💰 <span>${SP.wealthLabel(p.wealth)} (about ${U.short(p.wealth)})</span></div><div class="pills">`);
    };

    // ---- Aging ---------------------------------------------------------------------------------------
    SP.age = (s, p) => {
        if (!p) return 0;
        if (p.ageBase === undefined) { p.ageBase = p.age || myAge(s); p.ageFrom = s.lifeMonths || 0; }
        return p.ageBase + Math.floor(((s.lifeMonths || 0) - p.ageFrom) / 12);
    };
    SP.deathOdds = (age) => age < 65 ? 0 : Math.min(0.05, Math.pow((age - 60) / 40, 3) * 0.02);

    SP.tick = (s) => {
        const p = s.partner;
        if (!p || (s.stage && s.stage !== 'adult')) return;
        SP.endow(p);
        p.age = SP.age(s, p);
        if (p.status === 'married') p.marriedMonths = (p.marriedMonths || 0) + 1;
        // A prenup talk before (or right after) the wedding, if they have a lot more than you.
        if (['engaged', 'married'].includes(p.status) && p.prenup === undefined && SP.rich(p)) {
            if (p.wealth > Math.max(500000, R.netWorth(s) * 2) && U.chance(0.6)) G.prompt(s, 'prenup', {}, 'prenup');
            else p.prenup = false;
        }
        // Long, happy marriages: they may add you on their own.
        if (p.status === 'married' && SP.rich(p) && !p.will && p.marriedMonths >= 24 && p.score >= 70 && U.chance(0.04)) {
            p.will = true;
            G.noteAs(p, `📜 ${p.name} updated {their} will`, `${p.name} quietly told you {they've} put you in {their} will. "I want you taken care of."`, 'good');
        }
        if (U.chance(SP.deathOdds(p.age))) SP.dies(s);
    };

    SP.dies = (s) => {
        const p = s.partner;
        if (!p) return;
        const married = p.status === 'married', w = p.wealth || 0;
        let got = 0;
        if (married && p.will) got = Math.round(w - Math.max(0, w - 13.6e6) * 0.4); // federal estate tax above the exemption
        else if (married) got = Math.round(w * 0.05);                                 // no will: their family gets nearly everything
        s.cash += got;
        s.widowed = (s.widowed || 0) + 1;
        if (!s.exes.includes(p.name)) s.exes.push(p.name);
        s.partner = null;
        G.adjust(s, 'happiness', -30);
        G.adjust(s, 'familyHappiness', -10);
        let text = `${p.name} passed away at ${p.age}. ${married ? 'You were married ' + Math.max(1, Math.round((p.marriedMonths || 0) / 12)) + ' year(s).' : ''}`;
        if (got && p.will) text += ` You were in the will and inherited ${$(got)}${w > 13.6e6 ? ' after estate tax' : ''}.`;
        else if (married && w >= 400000) text += ` You weren't in the will. Their family got the estate; you got ${$(got)}.`;
        G.note(`🕯️ ${p.name} died`, text + ' (-30 happiness)', 'bad');
        if (got >= 1e6) G.unlock(s, 'inherited');
    };

    // Ask to be put in the will.
    SP.askWill = (s) => {
        const p = s.partner;
        if (!p || p.status !== 'married') return fail('Not married', 'Wills come up once you\'re married.');
        if (!SP.rich(p)) return fail('Nothing much to leave', `${p.name} doesn't have a big estate.`);
        if (p.will) return fail('Already done', `You're already in ${p.name}'s will.`);
        if (s.month - (p.willAsked || -99) < 6) return fail('Too soon', 'You just brought it up. Give it some time.');
        p.willAsked = s.month;
        const mm = p.marriedMonths || 0;
        const chance = U.clamp((p.score - 45) / 50 + mm / 72 - (mm < 6 ? 0.35 : 0) - (p.age - myAge(s) > 25 ? 0.1 : 0), 0.03, 0.95);
        if (U.chance(chance)) { p.will = true; G.adjustPartner(s, 2); G.noteAs(p, '📜 You\'re in the will', `${p.name} called {their} lawyer that week. If anything happens, you'll inherit.`, 'good'); return true; }
        const hit = mm < 6 ? 12 : 6;
        G.adjustPartner(s, -hit);
        G.noteAs(p, '📜 Not yet', mm < 6 ? `${p.name} went quiet. "We've been married ${mm} month${mm === 1 ? '' : 's'} and you're asking about my will?" {Their} kids are already suspicious. (-${hit} relationship)` : `${p.name} said {they're} "not ready to think about that." (-${hit} relationship)`, 'bad');
        return true;
    };

    // ---- Money in the marriage -----------------------------------------------------------------------
    const contrib = R.partnerContribution;
    R.partnerContribution = (s) => {
        const base = contrib(s), p = s.partner;
        if (!p || p.status !== 'married' || p.finances !== 'merged' || !SP.rich(p)) return base;
        return base + Math.round(Math.min(p.wealth * 0.0015, 40000));
    };
    // Divorce: a settlement from a wealthy spouse, unless there's a prenup.
    SP.settlement = (s, p) => {
        if (!p || p.status !== 'married' || !SP.rich(p)) return 0;
        const years = (p.marriedMonths || 0) / 12;
        const share = p.prenup ? 0.03 : Math.min(0.5, 0.06 + years * 0.045);
        const AD = BG.advisors, l = AD ? AD.level(s, 'lawyer') : -1;
        return Math.round(p.wealth * share * (1 + (l >= 0 ? 0.1 + l * 0.05 : 0)));
    };
    const end = BG.life.endRelationship;
    BG.life.endRelationship = (s, initiated) => {
        const p = s.partner, got = SP.settlement(s, p);
        const r = end(s, initiated);
        if (got && !s.partner) {
            s.cash += got;
            G.note('⚖️ Divorce settlement', `${p.prenup ? 'The prenup held up.' : 'There was no prenup.'} After ${Math.round((p.marriedMonths || 0) / 12)} year(s) of marriage, you walked away with ${$(got)} from ${p.name}'s ${U.short(p.wealth)}.`, p.prenup ? 'info' : 'good');
            if (got >= 1e6) G.unlock(s, 'settlement');
        }
        return r;
    };

    T['prenup'] = {
        show: (s) => s.partner && s.partner.prenup === undefined ? {
            eyebrow: `${esc(s.partner.name)}'s lawyer`, title: '📄 A prenup',
            body: U.pf(s.partner, `<p>${esc(s.partner.name)} has about ${$(s.partner.wealth)}. {Their} lawyer (and {their} family) want a prenuptial agreement: if you ever divorce, you'd get very little of it.</p><p class="muted">Without one, a divorce settlement grows the longer you're married (up to half).</p>`),
            buttons: [{ label: 'Refuse to sign', value: 'no', kind: 'danger' }, { label: 'Sign it', value: 'yes', kind: 'primary' }]
        } : null,
        resolve: (s, p, v) => {
            const pr = s.partner;
            if (v === 'yes') { pr.prenup = true; G.adjustPartner(s, 6); G.note('📄 Prenup signed', `${pr.name} was relieved. "This isn't about not trusting you." (+6 relationship)`, 'good'); return; }
            pr.prenup = false; G.adjustPartner(s, -15);
            G.noteAs(pr, '📄 You refused the prenup', `${pr.name} backed down, but it hurt, and {their} family hasn't forgotten. (-15 relationship)`, 'bad');
            if (pr.score < 35 && pr.status === 'engaged') BG.life.endRelationship(s, false);
        },
        expire: (s) => { if (s.partner && s.partner.prenup === undefined) s.partner.prenup = true; }
    };
    const label = BG.promptLabel;
    BG.promptLabel = (s, p) => p.type === 'prenup' ? U.pf(s.partner, '📄 {They} want{s} a prenup') : label(s, p);

    D.ACHIEVEMENTS.push(
        { id: 'inherited', icon: '📜', title: 'Sole Beneficiary', desc: 'Inherit $1M+ from a spouse.' },
        { id: 'settlement', icon: '⚖️', title: 'Half of Everything', desc: 'Walk away from a divorce with $1M+.' });

    // Monthly: after the dating tick.
    const dt = BG.dating.tick;
    BG.dating.tick = (s, ...a) => { const r = dt(s, ...a); try { SP.tick(s); } catch (e) { console.error(e); } return r; };

    // Partner card extras.
    SP.box = (s, p) => {
        if (!p || p.platonic) return '';
        const btn = BG.views.helpers.btn, bits = [`🎂 ${SP.age(s, p)}${p.age - myAge(s) >= 15 ? ` (${p.age - myAge(s)} years older)` : ''}`];
        if (SP.rich(p)) bits.push(`💰 ${SP.wealthLabel(p.wealth)}: about ${U.short(p.wealth)}`);
        if (p.status === 'married' && SP.rich(p)) bits.push(p.will ? U.pf(p, '📜 You\'re in {their} will') : U.pf(p, '📜 Not in {their} will'));
        if (p.prenup) bits.push('📄 Prenup signed');
        const settle = SP.settlement(s, p);
        const extra = p.status === 'married' && SP.rich(p) ? `<small class="muted">If you divorced now: about ${$(settle)} settlement.</small><div class="row wrap">${btn('spouse-will', '📜 Ask to be in the will', { small: true, kind: 'ghost', disabled: p.will })}</div>` : '';
        return `<div class="spouse-box"><small>${bits.join(' · ')}</small>${extra}</div>`;
    };
})(window.BG = window.BG || {});
