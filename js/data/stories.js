/* Story text carried over word-for-word from v1.1. '${name}' is replaced with the partner's name at runtime. */
(function (BG) {
    const D = BG.data = BG.data || {};
    D.DATE_SCENARIOS = {
        partnerPays: [
            "${name} points at the bill and says 'I got this'. {They're} feeling generous! (Free for you).",
            "It's {their} treat tonight! ${name} picked up the tab at that new sushi place. (Free for you).",
            "${name} surprisingly won a small bet earlier and decided to treat you to dinner. (Free for you).",
            "{They} insisted on paying because 'you've been working so hard lately'. (Free for you).",
            "${name} had a coupon {they've} been saving just for tonight. 'My treat!' {they} say{s}."
        ],
        cheap: [
            "You grabbed street food ($20). Messy, but memorable!",
            "A quick trip to the local diner for some late-night pancakes ($20).",
            "Grabbed some tacos from a truck and ate them on a park bench ($20).",
            "Shared a large pizza from the place down the street ($20).",
            "You both shared a giant milkshake at an old-fashioned soda shop ($20).",
            "Walked to the corner store for some ice cream pints and ate them on the way back ($20)."
        ],
        standard: [
            "A nice dinner out at a local bistro ($100).",
            "Movie night with the full popcorn and soda experience ($100).",
            "Took a pottery class together. Your bowl looks like a lump ($100).",
            "Bowling night! ${name} got three strikes in a row ($100).",
            "Attended a local jazz club. Very atmospheric! ($100)",
            "Visited a board game cafe and spent hours in friendly competition ($100).",
            "Took a long walk through a museum's special exhibit ($100).",
            "Went to a late-night comedy show and laughed until your sides ached ($100)."
        ],
        expensive: [
            "You splurged on VIP tickets to a play ($250). Front row seats!",
            "A five-course tasting menu at that place with the long waitlist ($250).",
            "Sunset cruise around the bay with drinks and music ($250).",
            "Rented a private karaoke room and sang your hearts out for three hours ($250).",
            "Booked a private chef to cook a gourmet meal in your own kitchen ($250).",
            "Attended an exclusive masquerade ball. Very mysterious! ($250)",
            "Took a helicopter tour of the city at night. The views were breathtaking! ($250)."
        ]
    };

    D.MARRIAGE_SCENARIOS = {
        joy: [
            "You and ${name} spent the morning gardening. The roses are finally blooming!",
            "${name} surprised you with your favorite breakfast in bed. A perfect start!",
            "You spent a quiet evening reading side-by-side in comfortable silence.",
            "A spontaneous dance party broke out in the kitchen while you were drying dishes.",
            "You finally organized that messy hall closet together. Teamwork!",
            "A long walk in the park turned into a deep talk about your dreams for the future.",
            "You shared a big bowl of popcorn and watched old movies until late.",
            "${name} left a tiny sweet note in your coat pocket for you to find.",
            "You spent the afternoon people-watching at a local cafe, making up silly backstories.",
            "A rainy day spent playing board games and laughing at each other's competitive streaks.",
            "You both tried a new, complicated recipe. It was a mess, but delicious!",
            "You spent an hour looking through old photo albums, reminiscing about the early days.",
            "${name} remembered a small detail from a conversation months ago and surprised you.",
            "You both sat on the porch watching the sunset with a cold drink.",
            "A surprise hug from behind while you were working made your day.",
            "You spent the evening planning a 'dream vacation' you hope to take someday.",
            "${name} told you a joke so bad it actually made you cry laughing.",
            "You both spent the morning at a local farmer's market, enjoying the vibes.",
            "A quiet moment of support during a stressful day meant the world to you.",
            "You found an old hobby you both enjoy and spent the afternoon pursuing it.",
            "You went window-shopping and laughed at the most ridiculous items you found.",
            "A spontaneous road trip to nowhere in particular led to a great new discovery.",
            "You both volunteered at a local animal shelter. Seeing ${name} with the pups was heart-melting.",
            "You spent a long time talking about everything and nothing at all.",
            "${name} defended you during a minor social awkwardness. Loyal as always.",
            "You both spent the evening stargazing from the backyard.",
            "A simple 'I'm proud of you' from ${name} gave you a huge boost.",
            "You spent the afternoon building a massive fort in the living room for no reason.",
            "You both attended a local trivia night and surprisingly won a small prize!",
            "A quiet evening of listening to your favorite records and just being together.",
            "You both spent the morning at a museum, pretending to be art critics.",
            "A spontaneous picnic in the backyard with some simple snacks.",
            "You and ${name} spent the evening learning a few words of a new language together.",
            "A funny misunderstanding led to a 10-minute laughing fit.",
            "You both spent the afternoon painting—it wasn't good, but it was fun!",
            "${name} brought home your favorite treat just because {they} {were} thinking of you.",
            "You spent a few hours playing video games together. ${name} actually won for once!",
            "A quiet walk through the neighborhood led to meeting some nice neighbors.",
            "You both spend the evening doing a massive jigsaw puzzle.",
            "A shared moment of triumph over a difficult household repair.",
            "You both spent the morning helping a neighbor, feeling like a real part of the community.",
            "A funny 'inside joke' made a boring situation hilarious.",
            "You both spent the afternoon at a local library, picking out books for each other.",
            "A sweet compliment from ${name} made you blush like a teenager.",
            "You both spend a long time just talking about your favorite childhood memories.",
            "A quiet evening of meditation or just breathing together.",
            "You both spent the morning brainstorming names for a potential future home.",
            "A shared interest in a new TV show led to a fun binge-watch session.",
            "You both spent the afternoon at a park, feeding the ducks and talking.",
            "A simple touch or holding hands while walking felt incredibly grounding.",
            "You both spent the evening listening to a podcast and discussing it.",
            "A funny face from ${name} when you were feeling down made you smile.",
            "You both spent the morning planning out your garden for the next season.",
            "A quiet moment of appreciation for how far you've both come.",
            "You both spent the afternoon at a local 'cat cafe'—pure bliss.",
            "A spontaneous compliment on your work ethic made you feel seen.",
            "You both spent the evening making a 'vision board' for your shared future.",
            "A funny story from ${name}'s childhood that you'd never heard before.",
            "You both spent the morning at a local charity walk, feeling energized.",
            "A simple 'thank you for everything' from ${name} meant so much.",
            "You both spent the afternoon at an arcade, playing all the retro games.",
            "A quiet moment of shared silence that wasn't awkward at all.",
            "You both spent the evening trying to learn a TikTok dance (and failing).",
            "A sweet 'I love you' out of nowhere truly brightened your day.",
            "You both spent the morning at a local plant nursery, picking out new greenery.",
            "A funny observation about a movie character led to a long debate.",
            "You both spent the afternoon at a local beach/lake, just soaking in the sun.",
            "A simple gesture of help with a chore you hate made you feel loved.",
            "You both spent the evening planning a surprise for a friend together.",
            "A long, meaningful hug that seemed to melt all your stress away."
        ],
        conflict: [
            "A heated debate about whose turn it was to do the laundry led to some tension.",
            "You and ${name} had a minor disagreement about a recent purchase.",
            "A misunderstanding about your weekend plans left you both feeling a bit off.",
            "${name} feels like you've been prioritising work over your time together.",
            "You had a tense conversation about the household budget.",
            "A disagreement on the 'correct' way to load the dishwasher caused some friction.",
            "You both felt a bit disconnected after a particularly busy and stressful week.",
            "A minor spat over a forgotten chore led to a quiet evening.",
            "You and ${name} had different ideas about how to spend the holiday.",
            "A misunderstanding about a text message led to some unnecessary drama.",
            "A tense debate about a political issue where you don't quite see eye-to-eye.",
            "You both felt a bit irritable after a long, tiring day, leading to a small argument.",
            "A disagreement on how to handle a family situation caused some temporary distance.",
            "You felt a bit ignored during a social gathering with ${name}'s friends.",
            "A minor conflict over the 'right' temperature for the thermostat."
        ],
        resolution: [
            "An argument about chores started, but ended with a hug and a new shared schedule.",
            "You disagreed on a purchase, but after talking it through, you feel even more aligned.",
            "A stressful morning was resolved with a sincere apology and a long, warm hug.",
            "A misunderstanding about plans was cleared up, leading to a much better evening.",
            "A tense talk about finances ended with a better plan and a sense of relief.",
            "You disagreed on parenting/family views, but found a beautiful middle ground.",
            "A small spat in the morning led to a sweet 'peace offering' note in the afternoon.",
            "A feeling of being disconnected was resolved by putting phones away and just talking.",
            "A different of opinion on a project was resolved with a creative compromise.",
            "A tense morning ended with ${name} bringing home your favorite dessert as an apology.",
            "You worked through a difficult emotional topic together and feel much stronger for it.",
            "A minor conflict led to a deep conversation that cleared up a long-standing issue.",
            "A stressful day was turned around when you both decided to just let the little things go.",
            "An argument about a misunderstanding ended with you both laughing at the absurdity of it.",
            "A feeling of distance was resolved with a spontaneous 'date night' in the living room."
        ]
    };

    D.SAPPHIC_DATE_SCENARIOS = {
        partnerPays: [
            "${name} looks at you with a soft smile and slides the bill away. 'I got this, babe.' (Free for you).",
            "She insisted on paying for the thrift haul. 'Consider it an investment in our aesthetic.' (Free for you).",
            "She picked up the tab at the queer bookstore cafe. 'Your mind is worth it.' (Free for you).",
            "She surprised you by paying for the concert tickets. 'I just wanted to see you dance.' (Free for you)."
        ],
        cheap: [
            "You both spent hours browsing a thrift store and finding the perfect vintage flannels ($20).",
            "A quiet night in with herbal tea and a stack of poetry books ($20).",
            "Grabbed boba and walked through the botanical gardens ($20).",
            "Shared a plate of fries at a late-night diner while discussing your birth charts ($20).",
            "You both went to a local indie craft fair and bought matching handmade pins ($20)."
        ],
        standard: [
            "Attended a Tegan and Sara cover band set at a small queer bar ($100).",
            "A cozy evening at a cat cafe. She spent more time petting the cats than talking! ($100).",
            "You both took an introductory pottery class. Lots of Ghost jokes were made ($100).",
            "A scenic hike followed by a vegan picnic overlooking the valley ($100).",
            "Visited a modern art museum and spent the whole time making up sapphic subtext for every painting ($100)."
        ],
        expensive: [
            "Splurged on front-row seats for a traveling production of a queer play ($250).",
            "A private sunset wine tasting at a woman-owned vineyard ($250).",
            "Weekend spa day with matching robes and cucumber water ($250).",
            "A fancy five-course vegan tasting menu in a candlelit garden ($250).",
            "Rented a cabin for a 'cottagecore' weekend getaway. Pure bliss ($250)."
        ]
    };

    D.SAPPHIC_MARRIAGE_SCENARIOS = {
        joy: [
            "You and ${name} spent the morning at a Pride parade, feeling deeply connected to your community.",
            "She surprised you with a bouquet of wild flowers and a handwritten note about your shared future.",
            "You spent the evening slow-dancing in the kitchen to your favorite queer anthems.",
            "She helped you pick out an outfit that makes you feel powerful and feminine.",
            "You both spent the afternoon volunteer-gardening at a local community center.",
            "A quiet morning sharing coffee and planning your dream 'forever home' together.",
            "She defended your relationship during a slightly awkward family gathering. Loyal as always.",
            "A spontaneous 'u-haul' joke made you both laugh until you couldn't breathe.",
            "You both spent the evening watching a documentary about queer history and feeling inspired.",
            "She braided your hair while you talked about your childhood memories."
        ],
        conflict: [
            "A minor disagreement about whose turn it was to water the dozen indoor plants.",
            "Tension arose after a long day of dealing with subtle microaggressions in public.",
            "A misunderstanding about 'space' and 'togetherness' led to a quiet evening.",
            "Disagreement on whether to host the next big queer dinner party at your place."
        ],
        resolution: [
            "You talked through your feelings for hours and ended up feeling closer than ever.",
            "A sincere apology and a shared face mask session cleared the air.",
            "You both agreed to set better boundaries with difficult relatives, feeling like a united front.",
            "A tense morning was resolved with a surprise delivery of her favorite pastries and a long hug."
        ]
    };

})(window.BG = window.BG || {});
