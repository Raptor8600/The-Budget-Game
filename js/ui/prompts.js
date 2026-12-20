/* Decisions that pop up after the monthly recap: someone asks you out, a kid comes out,
   a club invites you... Each type: show(s, p) -> dialog spec (or null if stale),
   resolve(s, p, value), expire(s, p) when ignored until next month. */
(function (BG) {
    const D = BG.data, U = BG.util, G = BG.game;
    const esc = U.esc, $ = U.money;
    const ui = BG.ui;
    const kid = (s, p) => s.children.find(c => c.id === p.kidId);
    const later = { label: 'Decide later', value: 'later' };

    const T = BG.promptTypes = {
        'npc-date': {
            show: (s, p) => {
                const m = s.matches.find(x => x.id === p.matchId), idea = D.DATE_IDEAS[p.ideaId];
                if (!m || s.partner || !idea) return null;
                return {
                    eyebrow: 'Dating app', title: `${esc(m.name)} asked you out! 💌`,
                    body: `${BG.views.profileCard(m, { compact: true })}<p>"Want to get ${esc(idea.name.toLowerCase())} this week? ${idea.icon}" You'd split it (${$(idea.cost / 2)}).</p>`,
                    buttons: [{ label: 'Not interested', value: 'no' }, later, { label: 'Yes!', value: 'yes', kind: 'primary' }]
                };
            },
            resolve: (s, p, v) => {
                if (v === 'yes') BG.dating.askOut(s, p.matchId, p.ideaId, true);
                else { BG.dating.unmatch(s, p.matchId); G.note('Declined', 'You politely passed.', 'info'); }
            },
            expire: (s, p) => { const m = s.matches.find(x => x.id === p.matchId); if (m) m.interest = Math.max(0.2, m.interest - 0.15); }
        },
        'npc-steady': {
            show: (s) => s.partner && s.partner.status === 'seeing' ? {
                eyebrow: `Date #${s.partner.dates}`, title: `${esc(s.partner.name)} wants to make it official 💑`,
                body: `<p>"So... I don't want to see anyone else. Do you want to go steady?"</p>`,
                buttons: [{ label: 'Not yet', value: 'no' }, later, { label: 'Yes, let\'s do it', value: 'yes', kind: 'primary' }]
            } : null,
            resolve: (s, p, v) => {
                if (v === 'yes') return BG.dating.makeSteady(s, true);
                G.adjustPartner(s, -15);
                G.note('Ouch', `${s.partner.name} was hurt you said no. (-15 chemistry)`, 'bad');
                if (s.partner.score < 40) BG.life.endRelationship(s, false);
            },
            expire: (s) => { if (s.partner) { G.adjustPartner(s, -6); G.note('Left hanging', `You never answered ${s.partner.name}. (-6)`, 'bad'); } }
        },
        'npc-propose': {
            show: (s) => s.partner && s.partner.status === 'dating' ? {
                eyebrow: 'A big moment', title: `${esc(s.partner.name)} is down on one knee 💍`,
                body: `<p>${esc(s.partner.name)} pulls out a ring. "Will you marry me?"</p>`,
                buttons: [{ label: 'No', value: 'no', kind: 'danger' }, later, { label: 'YES', value: 'yes', kind: 'primary' }]
            } : null,
            resolve: (s, p, v) => {
                const pt = s.partner;
                if (v === 'yes') {
                    pt.status = 'engaged'; pt.stageMonths = 0; pt.readyMonths = 0;
                    G.adjust(s, 'happiness', 25);
                    G.note('Engaged! 💍', `${pt.name} proposed and you said yes!`, 'good');
                    return;
                }
                G.adjustPartner(s, -30);
                G.adjust(s, 'happiness', -10);
                if (U.chance(0.5)) { G.note('Heartbreak', `${pt.name} couldn't stay after that.`, 'bad'); BG.life.endRelationship(s, false); }
                else G.note('Not ready', `${pt.name} is crushed, but staying. (-30 relationship)`, 'bad');
            },
            expire: (s) => { if (s.partner) { G.adjustPartner(s, -12); G.note('You froze', `You never gave ${s.partner.name} an answer. (-12 relationship)`, 'bad'); } }
        },
        'kid-nd': {
            show: (s, p) => {
                const c = kid(s, p);
                if (!c) return null;
                return {
                    eyebrow: `${esc(c.name)}, age ${c.age}`, title: { autism: 'Autism diagnosis 🧩', adhd: 'ADHD diagnosis ⚡', dyslexia: 'Dyslexia diagnosis 📖' }[p.cond],
                    body: U.pf(c, `<p>${esc(p.text)}</p><p class="muted">Support services cost $600 and help {them} feel understood. Or you can wait and see.</p>`),
                    buttons: [{ label: 'Wait and see', value: 'no' }, { label: 'Get support ($600)', value: 'yes', kind: 'primary' }]
                };
            },
            resolve: (s, p, v) => { const c = kid(s, p); if (c && v === 'yes') BG.kids.support(s, c, p.cond); },
            expire: () => { }
        },
        'kid-out': {
            show: (s, p) => {
                const c = kid(s, p);
                if (!c) return null;
                const g = p.kind === 'gender';
                const what = g ? (p.to === 'nonbinary' ? 'nonbinary' : p.to === 'girl' ? 'a girl (trans)' : 'a boy (trans)') : p.to.toLowerCase();
                return {
                    eyebrow: `${esc(c.name)}, age ${c.age}`, title: g ? 'Coming out 🏳️‍⚧️' : 'Coming out 🏳️‍🌈',
                    body: `<p>${esc(c.name)} sat you down, hands shaking. "I need to tell you something. I'm ${esc(what)}."</p>${g ? `<p>"I'd like to go by <strong>${esc(p.newName)}</strong>, with ${p.to === 'nonbinary' ? 'they/them' : p.to === 'girl' ? 'she/her' : 'he/him'} pronouns."</p>` : ''}`,
                    buttons: g
                        ? [{ label: 'I need time', value: 'struggle' }, { label: U.pf({ gender: p.to }, 'Support {them}, keep the old name'), value: 'support' }, { label: U.pf({ gender: p.to }, `Hug {them}: "Hi, ${esc(p.newName)}"`), value: 'name', kind: 'primary' }]
                        : [{ label: 'I need time', value: 'struggle' }, { label: '"I love you. I\'m proud of you."', value: 'support', kind: 'primary' }]
                };
            },
            resolve: (s, p, v) => { const c = kid(s, p); if (c) BG.kids.comeOut(s, c, p, v !== 'struggle', v === 'name'); },
            expire: (s, p) => { const c = kid(s, p); if (c) BG.kids.comeOut(s, c, p, true, true); }
        },
        'kid-club': {
            show: (s, p) => {
                const c = kid(s, p), cl = D.CLUBS[p.clubId];
                if (!c || !cl || c.clubs.includes(p.clubId) || c.clubs.length >= D.MAX_CLUBS) return null;
                return {
                    eyebrow: `${esc(c.name)}, age ${c.age}`, title: `"Can I join ${esc(cl.name)}?" ${cl.icon}`,
                    body: `<p>${esc(c.name)} has been begging to join ${esc(cl.name)}. It's ${$(cl.fee)}/mo.</p>`,
                    buttons: [{ label: 'Sorry, no', value: 'no' }, { label: U.pf(c, `Sign {them} up (${$(cl.fee)}/mo)`), value: 'yes', kind: 'primary' }]
                };
            },
            resolve: (s, p, v) => {
                const c = kid(s, p), cl = D.CLUBS[p.clubId];
                if (!c) return;
                if (v === 'yes') { BG.kids.join(s, c, p.clubId, false); G.note(`${cl.icon} Signed up`, `${c.name} is thrilled to join ${cl.name}! (+${$(cl.fee)}/mo)`, 'good'); }
                else { c.happiness = U.clamp(c.happiness - 8, 0, 100); G.note('Disappointed', `${c.name} sulked all evening. (-8 kid happiness)`, 'bad'); }
            },
            expire: (s, p) => { const c = kid(s, p); if (c) c.happiness = U.clamp(c.happiness - 4, 0, 100); }
        },
        'family-divorce': {
            show: (s, p) => {
                const f = s.family;
                if (!f || f.custody) return null;
                const [a, b] = f.parents, age = U.age(s.month, s);
                const say = age >= 12;
                return {
                    eyebrow: `Age ${age}`, title: '💔 Where will you live?',
                    body: `<p>${esc(a.name)} and ${esc(b.name)} are splitting up.${say ? ' You\'re old enough that the judge asked what <b>you</b> want.' : ' You\'re too young to choose. The court will decide, based on who you\'re closest to.'}</p>
                        <p>${esc(a.role)}: bond ${a.bond}% · ${esc(b.role)}: bond ${b.bond}%</p>`,
                    buttons: say ? [{ label: `Live with ${esc(a.name)}`, value: a.id }, { label: `Live with ${esc(b.name)}`, value: b.id }, { label: 'Split time between both', value: 'shared', kind: 'primary' }]
                        : [{ label: 'Okay', value: 'court', kind: 'primary' }]
                };
            },
            resolve: (s, p, v) => {
                const f = s.family; if (!f) return;
                if (v === 'court' || v === 'later') { const [a, b] = f.parents; v = Math.abs(a.bond - b.bond) < 10 ? 'shared' : (a.bond > b.bond ? a.id : b.id); }
                BG.family.setCustody(s, v);
            },
            expire: (s, p) => { if (s.family && !s.family.custody) BG.family.setCustody(s, 'shared'); }
        },
        'kicked-out': {
            show: (s) => ({
                eyebrow: `Age ${U.age(s.month, s)}`, title: '🚪 Nowhere to go',
                body: `<p>You're standing on the porch with a backpack. What now?</p>
                    <p><b>Couch-surf:</b> stay with friends and keep going to school; your parents might cool off. <b>Call child services:</b> go into foster care, where a new family might adopt you (less likely as a teen). <b>Strike out on your own:</b> start adult life now, with no diploma and a low-wage job.</p>`,
                buttons: [{ label: '🎒 Strike out on my own', value: 'early' }, { label: '🧳 Call child services', value: 'foster' }, { label: '🛋️ Couch-surf with friends', value: 'couch', kind: 'primary' }]
            }),
            resolve: (s, p, v) => {
                if (v === 'early') { s.family.fallingOut = true; BG.childhood.startAdult(s, 'early'); }
                else if (v === 'foster') BG.family.giveUp(s, 'kicked out');
                else { G.note('🛋️ Couch-surfing', 'Your best friend\'s family said you can stay "for a while." Their couch is lumpy. You\'re grateful.', 'info'); s.couchMonths = 0; }
            },
            expire: () => { }
        },
        'college-decision': {
            show: (s) => {
                const k = s.kid;
                if (!k || s.stage !== 'child') return null;
                const dec = k.decision || BG.childhood.decide(s);
                const admits = dec.filter(d => d.admitted);
                const rows = dec.map(d => { const c = D.COLLEGES[d.id], par = d.admitted ? BG.childhood.parentOffer(s, d.id) : 0; return `<li>${c.icon} <b>${esc(c.name)}</b>: ${d.admitted ? `✅ Admitted · tuition ${$(c.tuition)}/yr · scholarships ${$(d.total)}/yr${d.won.length ? ` (${d.won.map(w => D.SCHOLARSHIPS[w].name).join(', ')})` : ''} · parents offer ${$(par)}/yr · you'd borrow ${$(Math.max(0, c.tuition - d.total - par))}/yr` : '❌ Not admitted'}</li>`; }).join('');
                const majors = Object.entries(D.MAJORS).map(([id, m], i) => `<option value="${id}" ${i ? '' : 'selected'}>${m.icon} ${m.name} (starts ~${$(m.salary)}/mo)</option>`).join('');
                return {
                    eyebrow: 'Your 18th birthday', title: '🎓 College decisions', wide: true,
                    body: `${dec.length ? `<ul class="decision-list">${rows}</ul>` : '<p>You didn\'t apply anywhere. Community college takes everyone.</p>'}
                        <label class="field"><span>Major</span><select name="major">${majors}</select></label>
                        <p class="muted">Or skip college and start working now.</p>`,
                    buttons: [{ label: '💼 Skip college, start working', value: 'work' }, ...(admits.some(d => d.id === 'community') || !dec.length ? [] : [{ label: '🏫 Community college', value: 'community' }]), ...admits.map(d => ({ label: `${D.COLLEGES[d.id].icon} ${D.COLLEGES[d.id].name}`, value: d.id, kind: 'primary' }))]
                };
            },
            resolve: (s, p, v, form) => {
                if (v === 'later') return;
                if (v === 'work') return BG.childhood.startAdult(s, 'work');
                BG.childhood.enroll(s, v, form && form.major);
            },
            expire: (s) => { if (s.stage === 'child') BG.childhood.startAdult(s, 'work'); }
        },
        'adult-adoption': {
            show: (s, p) => ({
                eyebrow: 'Chosen family', title: `🫶 The ${esc(p.last)} family`,
                body: `<p>You've been estranged from your family for a while. The ${esc(p.last)}s, who you met through friends and who've had you over every holiday for years, asked if they could <b>legally adopt you</b>, as an adult. You'd keep your life; you'd gain a family.</p>`,
                buttons: [{ label: 'Thank them, but no', value: 'no' }, { label: 'Yes. Make it official.', value: 'yes', kind: 'primary' }]
            }),
            resolve: (s, p, v) => { if (v === 'yes') BG.family.acceptAdultAdoption(s, p.last); else G.note('🫶 Still family', `You said no, gently. The ${p.last}s said the offer stands forever.`, 'info'); },
            expire: () => { }
        },
        'kid-help': {
            show: (s, p) => {
                const c = kid(s, p);
                if (!c || c.role || c.age >= 18) return null;
                const LG = BG.legacy, opts = (p.roles || []).filter(r => !LG.canRole(s, c, r));
                if (!opts.length) return null;
                return {
                    eyebrow: `${esc(c.name)}, age ${c.age}`, title: '"Can I help out?" 🗂️',
                    body: `<p>${esc(c.name)} has been watching you work and asked to help, for the experience. Teens who help build business skills and drive, and it gives them a head start.</p>`,
                    buttons: [{ label: 'Focus on school for now', value: 'no' }, ...opts.map(r => ({ label: `${LG.ROLES[r].icon} ${LG.ROLES[r].label}`, value: r, kind: 'primary' }))]
                };
            },
            resolve: (s, p, v) => { const c = kid(s, p); if (!c) return; if (v !== 'no') BG.legacy.setRole(s, c.id, v); else G.note('Maybe later', `${c.name} shrugged. "Okay, but I'm asking again next year."`, 'info'); },
            expire: () => { }
        },
        'kid-misbehave': {
            show: (s, p) => {
                const c = kid(s, p);
                if (!c || c.age >= 18) return null;
                return {
                    eyebrow: `${esc(c.name)}, age ${c.age} · ${esc(c.personality)}`, title: `😠 ${esc(c.name)} got in trouble`,
                    body: U.pf(c, `<p>${esc(c.name)} ${esc(p.what)}.</p><p><b>Ground {them}:</b> builds discipline (drive), costs some happiness; teens may rebel. <b>Talk it through:</b> builds trust and social skills, but might not stick. <b>Let it slide:</b> no drama now, more trouble later.</p>`),
                    buttons: [{ label: '🤷 Let it slide', value: 'slide' }, { label: '💬 Talk it through', value: 'talk' }, { label: U.pf(c, '🔒 Ground {them}'), value: 'ground', kind: 'primary' }]
                };
            },
            resolve: (s, p, v) => BG.kids.discipline(s, p.kidId, v),
            expire: (s, p) => BG.kids.discipline(s, p.kidId, 'slide')
        },
        'kid-quit': {
            show: (s, p) => {
                const c = kid(s, p), cl = D.CLUBS[p.clubId];
                if (!c || !cl || !c.clubs.includes(p.clubId)) return null;
                return {
                    eyebrow: `${esc(c.name)}, age ${c.age}`, title: `"I hate ${esc(cl.name)}" ${cl.icon}`,
                    body: `<p>${esc(c.name)} wants to quit ${esc(cl.name)}.</p>`,
                    buttons: [{ label: 'Finish the season', value: 'no' }, { label: 'Okay, you can quit', value: 'yes', kind: 'primary' }]
                };
            },
            resolve: (s, p, v) => {
                const c = kid(s, p);
                if (!c) return;
                if (v === 'yes') BG.kids.quit(s, c.id, p.clubId);
                else if (U.chance(0.4)) { delete c.reluctant[p.clubId]; G.noteAs(c, '{They} came around', `${c.name} ended up loving it after all!`, 'good'); }
                else { c.happiness = U.clamp(c.happiness - 6, 0, 100); G.note('Grumbling', `${c.name} is not happy about it. (-6 kid happiness)`, 'bad'); }
            },
            expire: () => { }
        },
        'elite-invite': {
            show: (s, p) => {
                const c = D.ELITE_CLUBS[p.clubId];
                if (!c || s.memberships.includes(p.clubId)) return null;
                return {
                    eyebrow: 'An invitation', title: `${c.icon} ${esc(c.name)}`,
                    body: `<p>Now that you're worth over ${$(c.minNW)}, ${esc(p.host)} invited you to join ${esc(c.name)}.</p>
                        <p>Initiation ${$(c.join)}, then ${$(c.monthly)}/mo. Members get +${c.happy} happiness and +${c.social} social a month, +${c.prestige} prestige, and ${c.perks.map(x => ({ jobs: 'career connections', biz: 'first look at business deals', tips: 'market gossip' }[x])).join(', ')}.</p>
                        <p class="muted">Decline now and you can still join later from the Society tab.</p>`,
                    buttons: [{ label: 'Politely decline', value: 'no' }, { label: `Join (${$(c.join)})`, value: 'yes', kind: 'primary' }]
                };
            },
            resolve: (s, p, v) => { if (v === 'yes') BG.society.join(s, p.clubId); },
            expire: () => { }
        },
        'job-offer': {
            show: (s, p) => s.income > 0 ? {
                eyebrow: 'Met on the golf course', title: `Job offer: ${esc(p.title)}`,
                body: `<p>A member you chatted with at the club offered you a role as <strong>${esc(p.title)}</strong> (${esc(p.mode)}) at ${$(p.salary)}/mo. You make ${$(s.income)}/mo now.</p>`,
                buttons: [{ label: 'Stay put', value: 'no' }, { label: 'Take it', value: 'yes', kind: 'primary' }]
            } : null,
            resolve: (s, p, v) => {
                if (v !== 'yes') return;
                s.income = p.salary; s.previousIncome = p.salary;
                s.job = { title: p.title, mode: p.mode, happinessMod: 2 };
                s.jobChangeCount++;
                G.note('New job 💼', `You're now ${p.title} at ${$(p.salary)}/mo. It pays to know people.`, 'good');
            },
            expire: () => { }
        },
        'venture-offer': {
            show: (s) => {
                const v = s.venture, o = v && v.offer;
                if (!o) return null;
                return {
                    eyebrow: v.name, title: o.returning ? '🤝 They came back with more' : '🤝 Acquisition offer',
                    body: `<p>${esc(o.buyer)} wants to buy ${esc(v.name)} for <strong>${$(o.price)}</strong> (current valuation ${$(v.valuation)}).</p>
                        <p>Your ${U.pct(v.ownership, 1)} stake would pay <strong>${$(o.price * v.ownership)}</strong>. Held ${Math.floor(v.months / 12)} yr${Math.floor(v.months / 12) === 1 ? '' : 's'}: ${v.months >= 60 ? 'gains up to $15M are tax-free.' : v.months >= 36 ? `${v.months >= 48 ? 75 : 50}% of gains up to $15M are tax-free.` : 'hold 3+ years for the small-business stock tax break.'}</p>${BG.offers ? BG.offers.explain(s, o) : ''}`,
                    buttons: [{ label: 'Decline: keep building', value: 'no' }, { label: `Decide later (open until end of ${BG.offers && BG.offers.monthsLeft(s, o) ? 'next' : 'this'} month)`, value: 'later' }, { label: 'Sell the company', value: 'yes', kind: 'primary' }]
                };
            },
            resolve: (s, p, v) => { if (v === 'yes') BG.venture.sellCompany(s); else BG.venture.declineOffer(s); },
            expire: () => { }
        }
    };

    // ---- Showing them ---------------------------------------------------------------------
    const showing = new Set();
    ui.showPrompt = async (id) => {
        const s = BG.state.current;
        const p = s.prompts.find(x => x.id === id);
        if (!p || showing.has(id)) return;
        const h = T[p.type];
        const spec = h && h.show(s, p);
        if (!spec) { s.prompts = s.prompts.filter(x => x !== p); G.commit(); return; }
        showing.add(id);
        const r = await ui.dialog({ ...spec, dismissValue: 'later' });
        showing.delete(id);
        if (r.value === 'later') return;
        const cur = BG.state.current;
        if (!cur.prompts.includes(p)) return;
        cur.prompts = cur.prompts.filter(x => x !== p);
        try { h.resolve(cur, p, r.value, r.form); } catch (e) { console.error(e); }
        G.commit();
    };
    ui.showAllPrompts = async () => {
        for (const p of [...BG.state.current.prompts]) await ui.showPrompt(p.id);
    };
    // Called at the start of "Next month": anything still unanswered from last month resolves by default.
    BG.expirePrompts = (s) => {
        const old = s.prompts.filter(p => p.month < s.month);
        s.prompts = s.prompts.filter(p => p.month >= s.month);
        for (const p of old) { try { const h = T[p.type]; if (h && h.show(s, p)) h.expire(s, p); } catch (e) { console.error(e); } }
    };
    BG.promptLabel = (s, p) => {
        const c = s.children.find(k => k.id === p.kidId);
        return {
            'npc-date': '💌 A match asked you out', 'npc-steady': `💑 ${s.partner ? s.partner.name : 'Someone'} asked to go steady`,
            'npc-propose': `💍 ${s.partner ? s.partner.name : 'Someone'} proposed!`, 'kid-nd': `🧩 News about ${c ? c.name : 'your kid'}`,
            'kid-out': `🏳️‍🌈 ${c ? c.name : 'Your kid'} wants to talk`, 'kid-club': `${c ? c.name : 'Your kid'} wants to join a club`,
            'kid-quit': `${c ? c.name : 'Your kid'} wants to quit a club`, 'kid-help': `${c ? c.name : 'Your kid'} wants to help out`, 'family-divorce': '💔 Your parents are splitting up', 'kicked-out': '🚪 You got kicked out', 'college-decision': '🎓 College decisions are in', 'adult-adoption': '🫶 Someone wants to adopt you', 'kid-misbehave': `😠 ${c ? c.name : 'Your kid'} got in trouble`, 'elite-invite': '🥂 You got an invitation',
            'job-offer': '💼 A job offer from the club', 'venture-offer': '🤝 Someone wants to buy your company'
        }[p.type] || 'A decision is waiting';
    };
})(window.BG = window.BG || {});
