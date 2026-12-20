/* Random-event catalogs. Each event: title, text, and simple effects
   (cash, happy, social, family) or an `apply(s, G)` for anything custom.
   `sev` scales costs by difficulty. Text carried over from v1.1 where it existed. */
(function (BG) {
    const D = BG.data = BG.data || {};

    D.LIFE_EVENTS = (s) => {
        const pool = [
            { title: 'Flat Tire', text: 'Your car needs a new tire.', cash: -150, sev: true, when: () => !s.upgrades.car },
            { title: 'Road Trip', text: 'A stress-free drive in your reliable car.', cash: -50, happy: 5, when: () => s.upgrades.car },
            { title: 'Birthday Gift', text: 'A relative sent you $50! Happy Birthday.', cash: 50 },
            { title: 'Streaming Hike', text: 'Your favorite subscription went up. +$10/mo from now on.', apply: (s) => { s.extraBills += 10; } },
            { title: 'Medical Bill', text: 'Unexpected dental work!', cash: -800, sev: true },
            { title: 'Major Home Repair', text: 'A pipe burst!', cash: -1500, sev: true },
            { title: 'Flu Season 🤒', text: "You've caught the flu. You feel terrible and work is suffering.", apply: (s, G) => G.makeSick(s), when: () => s.immunityMonths <= 0 },
            { title: 'Old Inheritance', text: 'A distant relative left you a small sum.', cash: 400 },
            { title: 'Game Winner', text: 'You guessed the right score in a local contest!', cash: 540 },
            { title: 'Library Fine', text: 'You forgot to return books from 3 years ago.', cash: -30 },
            { title: 'Found Wallet', text: 'You found a wallet with $40. You tried to find the owner but failed.', cash: 40 },
            { title: 'Coffee Habit', text: 'You spent way too much on artisanal coffee this month.', cash: -60 },
            { title: 'Parking Ticket', text: "You parked in a 'no parking' zone for 5 minutes.", cash: -45 },
            { title: 'Subscribed!', text: "You accidentally signed up for a service you don't need.", cash: -20 },
            { title: 'Gym Motivation', text: 'You actually went to the gym!', happy: 10 },
            { title: 'Rainy Day', text: 'It rained all month. You stayed in and saved money.', cash: 30 },
            { title: 'Gourmet Meal', text: 'You cooked a fancy meal at home.', happy: 5 },
            { title: 'Lost Umbrella', text: "It started pouring and you didn't have your umbrella.", cash: -25 },
            { title: 'Yoga Session', text: 'You feel more flexible and calm.', happy: 8 },
            { title: 'Book Sale', text: 'You found a rare book for cheap!', happy: 5 },
            { title: 'Bird Watching', text: 'You saw a rare cardinal. It made your day.', happy: 3 },
            { title: 'Drafty Window', text: 'Your heating bill was higher due to a draft.', cash: -40 },
            { title: 'Plant Growth', text: 'Your succulent finally grew a new leaf.', happy: 2 },
            { title: 'Double Charge', text: 'A store charged you twice. Dealing with it was a headache.', cash: -50 },
            { title: 'Inflation Spike', text: 'Grocery prices soared! Food costs +$50/mo.', apply: (s) => { s.inflation += 50; } },
            { title: 'Identity Theft', text: 'Someone used your credit card. Sorting it out cost you.', cash: -300 },
            { title: 'Side Hustle Boom', text: 'You sold some old electronics.', cash: 120 },
            { title: 'Utility Hike', text: 'Energy prices are up. +$30/mo.', apply: (s) => { s.inflation += 30; } },
            { title: 'Freelance Gig', text: 'You did a one-off consulting gig.', cash: 400 },
            { title: 'Tax Audit', text: 'The tax man cometh. You owed back taxes.', cash: -600 },
            { title: 'Tech Breakdown', text: 'Your phone died. Replacement time.', cash: -800 },
            { title: 'Outsourced! 📉', text: "Your department was replaced by AI and overseas contractors. You've been fired.", tone: 'bad', apply: (s, G) => G.fire(s), when: () => s.income > 0 && s.unemployedMonths === 0 },
            // Context-specific
            { title: 'Medicine Run 💊', text: 'Stocked up on cough syrup and vitamins.', cash: -40, when: () => s.health === 'Sick' || (s.partner && s.partner.sick) },
            { title: 'Chicken Soup 🥣', text: "Warm soup for the sick. It's expensive but comforting.", cash: -25, when: () => s.health === 'Sick' || (s.partner && s.partner.sick) },
            { title: 'Flea Infestation! 🐜', text: 'Your pets brought in fleas.', cash: -150, when: () => s.pets.length > 0 },
            { title: 'Destroyed Shoes 👟', text: 'A pet chewed up your favorite shoes.', cash: -80, when: () => s.pets.length > 0 },
            { title: 'Family Pressure 👵', text: "Mom wants to know when you'll settle down.", happy: -5, when: () => !s.partner && !(BG.aro && BG.aro.is(s)) },
            { title: 'Grandchild Hints 👶', text: 'In-laws are hinting at grandchildren.', happy: -5, when: () => s.partner && s.partner.status === 'married' && s.children.length === 0 }
        ];
        return pool.filter(e => !e.when || e.when());
    };

    D.WACKY_EVENTS = [
        { title: 'Lucky Find 🍀', text: 'You found a $20 bill in an old coat pocket.', cash: 20 },
        { title: 'Fender Bender 🚗', text: 'Someone scratched your car in the parking lot. Insurance deductible time.', cash: -200, happy: -5 },
        { title: 'Viral Moment 📱', text: 'Your witty reply went viral! You feel famous for 15 minutes.', happy: 10 },
        { title: 'Broken Window 🏠', text: 'A stray baseball shattered your window.', cash: -150 },
        { title: 'Tax Refund Error 💸', text: 'The IRS sent you a check by mistake? Logic says keep it.', cash: 300 },
        { title: 'Stepped in Gum 👟', text: "It's really stuck in there. Day ruined.", happy: -5 },
        { title: 'Local Hero 🦸', text: 'You helped a neighbor carry groceries. They baked you cookies!', happy: 15 },
        { title: 'Spam Call 📞', text: 'You answered a spam call and wasted 20 minutes. Annoying.', happy: -2 },
        { title: 'Utility Rebate 💡', text: 'You used less power this month!', cash: 50 },
        { title: 'Coffee Spill ☕', text: 'You spilled coffee on your favorite shirt. Dry cleaning time.', cash: -30 }
    ];

    D.QUEER_EVENTS = (s) => {
        const list = [
            {
                title: 'Pride Parade 🏳️‍🌈', text: 'You spent the day at the local Pride Parade. The sense of community is overwhelming!', cash: -50, happy: 25,
                apply: (s, G, note) => {
                    if (Math.random() < 0.15) {
                        G.unlock(s, 'pride-star');
                        note.text += ' And then... a celebrity on a float waved right at you and pulled you up for a selfie!';
                    }
                }
            },
            { title: 'Found Family 🫂', text: 'A group of queer friends reached out to support you during a tough week.', happy: 15, social: 10 },
            { title: 'Misgendering 😵‍💫', text: 'A barista repeatedly misgendered you today. It was a small thing, but it stung.', happy: -10, when: () => s.identity.gender !== 'Male' && s.identity.gender !== 'Female' },
            { title: 'New Queer Bookstore 📚', text: 'A local queer-owned bookstore opened up! You spent all afternoon browsing.', cash: -40, happy: 10 },
            { title: 'Community Garden 🥕', text: 'You joined a local queer gardening group. You grew some tomatoes and made new friends.', happy: 12, social: 10 },
            { title: 'Drag Brunch 🥞', text: 'You attended a fabulous drag brunch. The energy was infectious!', cash: -60, happy: 20 },
            { title: 'Online Discourse 📱', text: 'You got dragged into a pointless argument on queer Twitter. Exhausting.', happy: -8 },
            { title: 'Art Exhibit 🎨', text: 'You visited a gallery showcasing local trans artists. Deeply moving.', cash: -20, happy: 15 },
            { title: 'Affirming Care 🩺', text: 'You found a new doctor who actually listens and gets your name and pronouns right every time.', happy: 12, when: () => s.identity.gender.startsWith('Trans') || s.identity.gender === 'Nonbinary' },
            {
                title: 'Pride Pup! 🐾', text: 'You bought a little rainbow bandana for your pet. They look absolutely dashing and ready to march!', cash: -15, happy: 20,
                when: () => s.pets.some(p => !p.bandana),
                apply: (s) => {
                    const pet = BG.util.pick(s.pets.filter(p => !p.bandana));
                    pet.bandana = true;
                }
            }
        ];
        return list.filter(e => !e.when || e.when());
    };

    D.FEM_EVENTS = [
        { title: 'Mentorship Moment 👩‍💼', text: 'A senior woman in your field offered you some valuable career advice.', apply: (s) => { s.jobMarket = Math.min(100, s.jobMarket + 5); } },
        { title: "Girls' Night Out 🥂", text: 'You went out with your girlfriends for a night of no stress and pure vibes.', cash: -80, happy: 20, social: 15 },
        { title: 'Equal Pay Win ⚖️', text: 'Your company ran a pay equity audit and you got a surprise adjustment bonus!', cash: 500, when: (s) => s.income > 0 },
        { title: 'Empowerment Podcast 🎧', text: 'You listened to an inspiring podcast about women in leadership. You feel motivated.', happy: 5 }
    ];

    // Lighthearted, affectionate cultural moments (the kind people joke about about their own families).
    D.CULTURE_EVENTS = (s) => ({
        white: [
            { title: 'Potluck Casserole 🥘', text: 'You brought a casserole to the potluck. Someone asked if you had heard of seasoning. Rude. Fair.', happy: 3 },
            { title: 'Pumpkin Spice Season 🎃', text: 'The first pumpkin spice latte of the year. You took a picture of it.', cash: -7, happy: 5 },
            { title: 'Family Road Trip Lore 🚙', text: 'At Thanksgiving your uncle retold the 1998 road trip story. Again. Everyone still laughed.', happy: 4, social: 4 }
        ],
        black: [
            { title: 'Cookout Invite 🍖', text: 'You were trusted to bring the mac and cheese to the family cookout. The pressure was real. You delivered.', happy: 10, social: 6 },
            { title: "Auntie's Plate 🤗", text: 'Your auntie fed you twice at the reunion, called you too skinny, and sent you home with a foil-covered plate.', happy: 6, cash: 30 },
            { title: 'Church Fan Fashion ⛪', text: 'Grandma and the church ladies complimented your outfit. That is the highest honor.', happy: 5 }
        ],
        latino: [
            { title: "Tía's Leftovers 🥡", text: 'Your tía sent you home with enough food for a week. Groceries? Not this month.', cash: 60, happy: 5 },
            { title: 'Cookie Tin Surprise 🧵', text: 'The blue butter-cookie tin at Abuela\'s house had sewing supplies in it. Again. Every time.', happy: 3 },
            { title: 'Quinceañera Season 💃', text: 'Your cousin\'s quinceañera went until 2am. Your feet hurt. Worth it.', cash: -80, happy: 12, social: 8 }
        ],
        eastasian: [
            { title: 'Lunar New Year 🧧', text: 'Red envelopes from the elders! And a gentle question about when you will have kids.', cash: 120, happy: 8 },
            { title: 'Cut Fruit = Love 🍊', text: 'Your mom did not say "I love you." She cut you a plate of fruit. Same thing.', happy: 6 },
            { title: 'Karaoke Night 🎤', text: 'The whole family took over a karaoke room. Your dad sang a ballad with his eyes closed.', cash: -40, happy: 10, social: 8 }
        ],
        southasian: [
            { title: 'Auntie Interrogation 🫖', text: 'Three aunties asked about your salary, your marriage plans, and why you are not a doctor. Within five minutes.', happy: -3, social: 5 },
            { title: 'Wedding Season 💃', text: 'Your cousin\'s four-day wedding. You danced until your feet gave up.', cash: -200, happy: 15, social: 10 },
            { title: 'Chai Diplomacy ☕', text: 'A family argument was resolved over one pot of chai. Peace in our time.', happy: 5 }
        ],
        mena: [
            { title: 'Bill Standoff 💳', text: 'You and your friend fought over the check for ten minutes. You won. Honor intact.', cash: -60, happy: 5 },
            { title: '"Just a Little Something" 🍽️', text: 'Your family "made a little something" for guests. It fed thirty people.', happy: 6, social: 5 },
            { title: 'Coffee Cup Fortune ☕', text: 'Your aunt read your coffee grounds and predicted great wealth. Sure, why not.', happy: 4 }
        ],
        indigenous: [
            { title: 'Powwow 🪶', text: 'You went to the regional powwow and reconnected with your community.', happy: 12, social: 10 },
            { title: 'Frybread Debate 🫓', text: 'Your family argued (again) over whose frybread is best. Everyone lost. Everyone ate.', happy: 5 },
            { title: 'Elder Stories 🔥', text: 'An elder told stories late into the night. You wrote some of them down.', happy: 8 }
        ],
        pacific: [
            { title: 'Island Time 🌺', text: 'The family party was supposed to start at 5. It started at 8 and ended at 2am.', happy: 8, social: 8 },
            { title: 'Feeding Everyone 🍍', text: 'Huge family gathering. You went home with leftovers for days.', cash: 40, happy: 5 },
            { title: 'Cousin Network 🤙', text: 'You needed a mechanic. Turns out you have four cousins who are mechanics.', cash: 150 }
        ],
        mixed: [
            { title: '"What Are You?" 🧬', text: 'A stranger asked "what are you?" You said "a Capricorn."', happy: -2 },
            { title: 'Double Holidays 🎉', text: 'You celebrated with both sides of the family. Double the food, double the naps.', happy: 10 },
            { title: 'Box on the Form ☑️', text: 'A form told you to "check one box." You checked three.', happy: 2 }
        ]
    });

    // The world can be unfair. These are the world's bias, not the game's: the narration is on your side.
    D.BIAS_EVENTS = (s) => {
        const e = s.identity.ethnicity, working = s.income > 0 && !s.unemployedMonths;
        const list = [
            { title: 'Callback Gap 📄', text: 'A coworker with almost the same résumé got twice as many recruiter callbacks. Studies say this is common. It still stings.', happy: -5 },
            { title: 'Followed in a Store 🛍️', text: 'Security trailed you around a store for twenty minutes. You bought nothing there, on principle.', happy: -6 },
            { title: 'Name Mangled 🗣️', text: 'Your name was mispronounced on a conference call. You corrected it. They did it again.', happy: -3 },
            { title: 'Passed Over 📊', text: 'The promotion went to someone with less experience. You can\'t prove why. You have a guess.', happy: -8, when: () => working },
            { title: 'Employee Resource Group 🤝', text: 'You joined an employee resource group at work. People who get it. That helps.', happy: 8, social: 8, when: () => working },
            { title: 'Mentor Found 🌱', text: 'A senior leader who looks like you took you to lunch and offered to mentor you.', happy: 8, apply: (s) => { s.jobMarket = Math.min(100, s.jobMarket + 5); }, when: () => working },
            { title: 'Hair "Policy" 💇', text: 'HR "suggested" your natural hair looked unprofessional. (This is why CROWN Acts exist.)', happy: -6, when: () => e === 'black' && working },
            { title: '"Where Are You Really From?" 🌎', text: 'You said your hometown. They asked again. You said your hometown again.', happy: -4, when: () => e !== 'indigenous' },
            { title: '"Your English Is So Good!" 🙃', text: 'Thanks. It is my first language.', happy: -3, when: () => ['eastasian', 'latino', 'mena', 'southasian'].includes(e) },
            { title: 'Random Screening ✈️', text: 'You were "randomly" selected for extra airport screening. Third time this year.', happy: -5, when: () => ['mena', 'southasian'].includes(e) },
            { title: 'Mascot Discourse 🏈', text: 'Someone defended a team mascot to your face. You were very patient.', happy: -4, when: () => e === 'indigenous' }
        ];
        return list.filter(x => !x.when || x.when());
    };
})(window.BG = window.BG || {});
