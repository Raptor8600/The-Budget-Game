/* The start screen: a full-width title screen (animated background, title, Start / Continue, what you can do,
   how to win), then saved lives and the new-life form, centered and split into numbered steps.
   Wraps V.setup last, so every earlier addition to the form (traits, start stage, goal, dev fields) is kept. */
(function (BG) {
    const D = BG.data, U = BG.util, V = BG.views;
    const esc = U.esc;
    const setup = V.setup;

    const FEATURES = [
        ['💼', 'Careers & side hustles'], ['📈', 'Stocks & bonds'], ['🏠', 'Homes & mortgages'], ['💍', 'Dating, love & family'],
        ['🎓', 'School & college'], ['🏀', 'Pro sports'], ['🌟', 'Fame & royalty'], ['🏛️', 'Politics'],
        ['🚀', 'Start a company'], ['🧬', 'Generations & heirs'], ['🌿', 'Or just live a good life'], ['🏆', 'Achievements']
    ];
    const FLOAT = ['💸', '📈', '🏠', '💍', '🎓', '🏀', '👑', '🚗', '🐶', '💼', '🪙', '🎮'];

    const step = (n, title, sub) => `<div class="ts-step"><span class="ts-step-n">${n}</span><div><h3>${title}</h3>${sub ? `<p>${sub}</p>` : ''}</div></div>`;
    const insertBefore = (html, marker, add) => { const i = html.indexOf(marker); return i < 0 ? html : html.slice(0, i) + add + html.slice(i); };

    V.setup = () => {
        const html = setup();
        // Keep everything after the old hero (the saves card, if any, and the form).
        const startAt = ['<section class="card setup-saves">', '<form class="setup-form card" id="setup-form">'].map(m => html.indexOf(m)).filter(i => i >= 0).sort((a, b) => a - b)[0];
        let rest = html.slice(startAt, html.lastIndexOf('</div>'));

        // Numbered steps in the form.
        rest = rest.replace('<h2>Start a new life</h2>', `<h2>✨ Start a new life</h2><p class="muted small ts-form-sub">Takes about a minute. Anything you skip gets rolled for you.</p>${step(1, 'Who are you?', 'Name, identity and looks.')}`);
        rest = insertBefore(rest, '<fieldset class="persona-setup">', step(2, 'Personality', 'Traits change how life treats you.'));
        rest = insertBefore(rest, '<fieldset class="modes stages">', step(3, 'Where your story starts', 'Be born, or jump in later.'));
        rest = insertBefore(rest, '<fieldset class="modes"><legend>Difficulty</legend>', step(4, 'Difficulty & goal', 'How much you start with, and what you\'re aiming for.'));

        const list = BG.state.slots().list.slice().sort((a, b) => (b.updated || 0) - (a.updated || 0));
        const last = list.find(x => x.status !== 'died') || list[0];
        const cont = last ? `<button type="button" class="btn ts-cta ghost" data-action="slot-open" data-arg="${esc(last.id)}">▶ Continue as ${esc(last.name)}<small>Age ${last.age} · ${U.short(last.nw)}</small></button>` : '';
        const floats = FLOAT.map((e, i) => `<span class="ts-float" style="--i:${i};--x:${(i * 83) % 100}%;--d:${14 + (i * 7) % 11}s">${e}</span>`).join('');
        const achievements = (D.ACHIEVEMENTS || []).length;

        return `<div class="setup ts">
            <section class="ts-hero">
                <div class="ts-bg" aria-hidden="true"><span class="ts-blob a"></span><span class="ts-blob b"></span><span class="ts-blob c"></span>${floats}</div>
                <div class="ts-inner">
                    <div class="setup-badge">Life-sim RPG · v2</div>
                    <h1 class="ts-title">The Budget<br>Game</h1>
                    <p class="ts-tag">Live a whole life, from your first birthday to your last will. Every dollar, every choice, every person you love.</p>
                    <div class="ts-ctas"><a class="btn primary ts-cta" href="#setup-form">✨ Start a new life</a>${cont}</div>
                    <div class="ts-features">${FEATURES.map(([i, t]) => `<span class="ts-chip"><b>${i}</b>${t}</span>`).join('')}</div>
                </div>
            </section>
            <section class="ts-how">
                <div class="ts-how-card"><b>🎯</b><h3>Win</h3><p>Reach your net-worth goal (after debt) <em>and</em> 75%+ happiness.</p></div>
                <div class="ts-how-card"><b>📅</b><h3>Each month</h3><p>You get paid, bills come out, and life happens. Then you choose what to do next.</p></div>
                <div class="ts-how-card"><b>♾️</b><h3>Keep going</h3><p>Play on after you win, pass it all to an heir, or chase ${achievements} achievements.</p></div>
            </section>
            <div class="ts-body">${rest}</div>
        </div>`;
    };
})(window.BG);
