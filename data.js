/* ==========================================================================
   HYDRONEAL — FICHIER DE DONNÉES CENTRAL (v6)
   Pour ajouter une nouvelle cuvée : ajoutez simplement un objet dans RECIPES.
   Le site génère automatiquement sa page, son index, le sommaire, le footer,
   la cave, le carnet de dégustation et son lien direct (#id).
   ========================================================================== */

window.HYDRONEAL_DATA = {
    siteUrl: "https://www.hydroneal.ca/",
    contactEmail: "contact@hydroneal.ca",
    backendUrl: "https://backend-hydroneal.onrender.com/generate",

    pairingCategories: [
        { id: "all", label: "✨ Tous" },
        { id: "bleu", label: "🧀 Fromages forts" },
        { id: "raclette", label: "🫕 Raclette / Tomme" },
        { id: "mer", label: "🦞 Fruits de mer" },
        { id: "chocolat", label: "🍫 Chocolat noir" },
        { id: "brie", label: "🍯 Brie / Dessert" },
        { id: "gibier", label: "🍖 Gibier / Feu" },
        { id: "jeux", label: "🎲 Apéro / Jeux" }
    ],

    // --- LES CUVÉES DU GRIMOIRE ---
    recipes: [
        {
            id: "nature",
            radar: { douceur: 78, puissance: 64, fraicheur: 62, caractere: 60, originalite: 55 },
            liquidColor: "#e29d18", liquidEmissive: "#6b4104",
            pairingTags: ["brie", "jeux", "raclette"],
            shortName: "Hydromel Nature",
            icon: "🍯",
            name: "Hydromel Nature",
            subtitle: "Cuvée de l'Ancêtre",
            abv: "12% Alc./Vol.",
            vol: "75 cl",
            temp: "10–12 °C",
            status: "pret",          // pret | rare | cave | labo
            statusLabel: "Prêt à boire",
            maturation: 100,
            cellarNote: "Clarifié et embouteillé — équilibre miel et fleurs sauvages.",
            color: "#a87016",
            colorSoft: "rgba(168, 112, 22, 0.14)",
            frontImg: "images/labels/label-nature-front.webp",
            backImg: "images/labels/label-nature-back.webp",
            sealImg: "images/seals/icone-loup.webp",
            oracleBlurb: "L'élixir originel : rond, doré et lumineux, parfait pour découvrir l'art de l'hydromel sans brusquer le palais.",
            tasting: [
                { tag: "Robe :", text: "Dorée et limpide comme un miel d'été." },
                { tag: "Nez :", text: "Fleurs sauvages, pollen frais et cire d'abeille." },
                { tag: "Bouche :", text: "Douceur naturelle, notes de vanille et de nectar sauvage." }
            ],
            stats: [
                { label: "Douceur", value: 76 },
                { label: "Floral", value: 88 },
                { label: "Puissance", value: 64 }
            ],
            pairings: [
                { tag: "Alchimie :", text: "100% miel brut de fleurs sauvages, eau de source et levures secrètes." },
                { tag: "Service :", text: "Frais de cave (10–12 °C), dans un verre tulipe." },
                { tag: "Accords :", text: "Brie coulant, noix grillées, poires rôties ou tarte au miel." }
            ],
            quote: "« Nectar originel fermenté lentement dans les ombres de la cave selon les rites anciens. »"
        },
        {
            id: "sarrasin",
            radar: { douceur: 64, puissance: 96, fraicheur: 36, caractere: 98, originalite: 76 },
            liquidColor: "#3e1608", liquidEmissive: "#260b03",
            pairingTags: ["bleu", "chocolat", "gibier"],
            shortName: "Hydromel Sarrasin",
            icon: "🌑",
            name: "Hydromel Sarrasin",
            subtitle: "Cuvée Sarrasin Noir",
            abv: "18% Alc./Vol.",
            vol: "75 cl",
            temp: "12–14 °C",
            status: "rare",
            statusLabel: "Réserve rare",
            maturation: 96,
            cellarNote: "Haute densité (K1-V1116), stabilisation et affinage en cave sombre.",
            color: "#613318",
            colorSoft: "rgba(97, 51, 24, 0.15)",
            frontImg: "images/labels/label-sarrasin-front.webp",
            backImg: "images/labels/label-sarrasin-back.webp",
            sealImg: "images/seals/icone-alchimie.webp",
            oracleBlurb: "Sombre, puissant et profond : un hydromel de caractère aux notes de caramel brûlé et de cuir, taillé pour les grandes veillées.",
            tasting: [
                { tag: "Robe :", text: "Ambre sombre aux reflets d'ébène." },
                { tag: "Nez :", text: "Cuir tanné, mélasse, fumée douce et miel brut." },
                { tag: "Bouche :", text: "Caramel brûlé, malt rustique et finale longue et corsée." }
            ],
            stats: [
                { label: "Puissance", value: 95 },
                { label: "Caractère", value: 96 },
                { label: "Douceur", value: 64 }
            ],
            pairings: [
                { tag: "Alchimie :", text: "Miel de sarrasin sauvage, thé noir, eau de source et levures K1-V1116." },
                { tag: "Service :", text: "Tempéré frais (12–14 °C), à laisser respirer avant de trinquer." },
                { tag: "Accords :", text: "Bleu affiné, cheddar vieilli, gibier braisé ou chocolat noir 70%." }
            ],
            quote: "« Idéal pour accompagner un fromage fort ou une victoire difficile. »"
        },
        {
            id: "cidre-baumier",
            radar: { douceur: 44, puissance: 42, fraicheur: 96, caractere: 78, originalite: 82 },
            liquidColor: "#c4be44", liquidEmissive: "#3b4810",
            pairingTags: ["raclette", "gibier", "jeux"],
            shortName: "Cidre Baumier",
            icon: "🌲",
            name: "Cidre Baumier",
            subtitle: "Le Souffle des Forêts",
            abv: "7% Alc./Vol.",
            vol: "75 cl",
            temp: "6–8 °C",
            status: "pret",
            statusLabel: "Prêt à boire",
            maturation: 100,
            cellarNote: "Jus de verger frais + jeunes pousses de sapin baumier (levure 71B).",
            color: "#2a5638",
            colorSoft: "rgba(42, 86, 56, 0.15)",
            frontImg: "images/labels/label-cidre-baumier-front.webp",
            backImg: "images/labels/label-cidre-baumier-back.webp",
            sealImg: "images/seals/icone-loup.webp",
            oracleBlurb: "Vif, sec et résineux : la rencontre rafraîchissante entre les pommes du verger et la forêt boréale.",
            tasting: [
                { tag: "Robe :", text: "Or pâle lumineux aux reflets verdoyants." },
                { tag: "Nez :", text: "Pomme fraîche du verger, résine de sapin et aiguilles froissées." },
                { tag: "Bouche :", text: "Attaque acidulée, fraîcheur boréale, notes boisées et résineuses." }
            ],
            stats: [
                { label: "Fraîcheur", value: 94 },
                { label: "Boisé", value: 78 },
                { label: "Puissance", value: 42 }
            ],
            pairings: [
                { tag: "Alchimie :", text: "Jus de pommes fraîches pressées, pousses de sapin baumier et levures 71B." },
                { tag: "Service :", text: "Bien frais (6–8 °C) pour exalter les arômes de forêt." },
                { tag: "Accords :", text: "Raclette, tomme fermière, porc grillé ou veillée au feu de camp." }
            ],
            quote: "« Né de la rencontre entre les vergers d'automne et la forêt boréale. »"
        },
        {
            id: "citron",
            radar: { douceur: 58, puissance: 66, fraicheur: 94, caractere: 74, originalite: 84 },
            liquidColor: "#f2c616", liquidEmissive: "#694f04",
            pairingTags: ["mer", "jeux"],
            shortName: "Élixir Citron",
            icon: "☀️",
            name: "Élixir Citron",
            subtitle: "Rituel de l'Or Solaire",
            abv: "12% Alc./Vol.",
            vol: "50 cl",
            temp: "6–8 °C",
            status: "pret",
            statusLabel: "Prêt à boire",
            maturation: 100,
            cellarNote: "Fermentation vive tamponnée avec soin, clarifiée et adoucie.",
            color: "#b07600",
            colorSoft: "rgba(176, 118, 0, 0.15)",
            frontImg: "images/labels/label-citron-front.webp",
            backImg: "images/labels/label-citron-back.webp",
            sealImg: "images/seals/icone-alchimie.webp",
            oracleBlurb: "Un rayon de soleil en bouteille : attaque tranchante, huiles essentielles d'agrumes et clarté vive.",
            tasting: [
                { tag: "Robe :", text: "Jaune vif, or solaire éclatant." },
                { tag: "Nez :", text: "Zeste frais, huiles essentielles d'agrumes et touche miellée." },
                { tag: "Bouche :", text: "Attaque vive, acidité confite et chaleur alchimique." }
            ],
            stats: [
                { label: "Acidité", value: 90 },
                { label: "Fraîcheur", value: 92 },
                { label: "Puissance", value: 65 }
            ],
            pairings: [
                { tag: "Alchimie :", text: "Jus de citron pressé, tanins de thé noir, eau de source et fermentation lente." },
                { tag: "Service :", text: "Très frais (6–8 °C), pur ou sur un gros glaçon." },
                { tag: "Accords :", text: "Fruits de mer, poissons grillés, tartare ou soleil d'été." }
            ],
            quote: "« Une transmutation solaire de pure clarté, vive et désaltérante. »"
        },
        {
            id: "sapin-baumier",
            radar: { douceur: 54, puissance: 96, fraicheur: 72, caractere: 95, originalite: 92 },
            liquidColor: "#2e824d", liquidEmissive: "#0f3d23",
            pairingTags: ["bleu", "chocolat", "gibier"],
            shortName: "Élixir Sapin Baumier",
            icon: "🌿",
            name: "Élixir Sapin Baumier",
            subtitle: "Esprit des Résines Boréales",
            abv: "18% Alc./Vol.",
            vol: "50 cl",
            temp: "8–10 °C",
            status: "rare",
            statusLabel: "Réserve rare",
            maturation: 94,
            cellarNote: "Pousses printanières fermentées jusqu'à 18% — petite série d'hiver.",
            color: "#1d5244",
            colorSoft: "rgba(29, 82, 68, 0.15)",
            frontImg: "images/labels/label-sapin-baumier-front.webp",
            backImg: "images/labels/label-sapin-baumier-back.webp",
            sealImg: "images/seals/icone-loup.webp",
            oracleBlurb: "L'âme résineuse du Nord : puissant, balsamique et mentholé, idéal en digestif ou au cœur de l'hiver.",
            tasting: [
                { tag: "Robe :", text: "Reflets d'or vert et d'émeraude boréale." },
                { tag: "Nez :", text: "Résine fraîche, sève de pin, menthol sauvage." },
                { tag: "Bouche :", text: "Attaque boisée, balsamique, grande longueur forestière." }
            ],
            stats: [
                { label: "Puissance", value: 95 },
                { label: "Résineux", value: 94 },
                { label: "Longueur", value: 88 }
            ],
            pairings: [
                { tag: "Alchimie :", text: "Jeunes pousses de sapin baumier printanières, citron, sucre et levures boréales." },
                { tag: "Service :", text: "Frais (8–10 °C), en digestif ou à petites gorgées au coin du feu." },
                { tag: "Accords :", text: "Chocolat noir, fromages fumés, bûche forestière ou nuit d'hiver." }
            ],
            quote: "« L'essence brute des forêts de la meute, fermentée jusqu'à pleine puissance. »"
        },
        {
            id: "skittle",
            radar: { douceur: 86, puissance: 64, fraicheur: 74, caractere: 70, originalite: 100 },
            liquidColor: "#8f2eb0", liquidEmissive: "#3e0e59",
            pairingTags: ["jeux", "brie"],
            shortName: "Potion Skittle",
            icon: "🌈",
            name: "Potion Skittle",
            subtitle: "Transmutation Arc-en-Ciel",
            abv: "12% Alc./Vol.",
            vol: "50 cl",
            temp: "4–6 °C",
            status: "pret",
            statusLabel: "Prêt à boire",
            maturation: 100,
            cellarNote: "Hérésie alchimique clarifiée — surprenante pure ou en cocktail sour.",
            color: "#642b82",
            colorSoft: "rgba(100, 43, 130, 0.15)",
            frontImg: "images/labels/label-skittle-front.webp",
            backImg: "images/labels/label-skittle-back.webp",
            sealImg: "images/seals/icone-taverne.webp",
            oracleBlurb: "Audacieuse, ludique et intensément fruitée : la potion rebelle qui fait toujours parler la taverne.",
            tasting: [
                { tag: "Robe :", text: "Améthyste lumineuse aux reflets magiques." },
                { tag: "Nez :", text: "Fruits confits, baies acidulées, agrumes sucrés." },
                { tag: "Bouche :", text: "Explosion fruitée, bonbon sauvage, finale acidulée et mystique." }
            ],
            stats: [
                { label: "Fruité", value: 96 },
                { label: "Hérésie", value: 100 },
                { label: "Puissance", value: 64 }
            ],
            pairings: [
                { tag: "Alchimie :", text: "Bonbons arc-en-ciel dissous, eau de source et levures alchimiques." },
                { tag: "Service :", text: "Très frais (4–6 °C) ou en cocktail (New York Sour / Silver Fizz)." },
                { tag: "Accords :", text: "Défis de taverne, soirées jeux de rôle et aventuriers téméraires." }
            ],
            quote: "« Une hérésie alchimique née d'un défi à la taverne qui défie les lois de la nature. »"
        }
    ],

    // --- BRASSINS EN CAVE & PROCHAINES EXPÉRIENCES (LA CAVE DE L'ALCHIMISTE) ---
    cellarExperiments: [
        {
            id: "exp-bleuet-rooibos",
            icon: "🫐",
            name: "Vin de Bleuet & Rooibos",
            abv: "~13% visé",
            status: "cave",
            statusLabel: "En cave",
            maturation: 72,
            note: "5,5 kg de bleuets, tanins de rooibos, enzyme pectique et levure 71B en affinage."
        },
        {
            id: "exp-hibiscus",
            icon: "🌺",
            name: "Élixir d'Hibiscus Rubis",
            abv: "~12% visé",
            status: "cave",
            statusLabel: "En cave",
            maturation: 60,
            note: "Infusion profonde de fleurs d'hibiscus séchées, acidité florale et robe carmin."
        },
        {
            id: "exp-erable-chene",
            icon: "🍁",
            name: "Acerglyn Érable & Chêne",
            abv: "~15% visé",
            status: "labo",
            statusLabel: "Prochaine expérience",
            maturation: 20,
            note: "Alliance de sirop d'érable ambré, miel sauvage et copeaux de chêne grillé."
        }
    ],

    // --- QUESTIONS DE L'ORACLE DES ÉLIXIRS (3 QUESTIONS) ---
    oracleQuestions: [
        {
            step: 1,
            prompt: "Quelle ambiance règne ce soir autour de votre table ?",
            options: [
                {
                    label: "🔥 Veillée hivernale au coin du feu",
                    hint: "Chaleur, profondeur et longues discussions",
                    scores: { sarrasin: 3, "sapin-baumier": 3, nature: 1 }
                },
                {
                    label: "🌲 Retour de forêt ou chalet entre amis",
                    hint: "Grand air, authenticité et convivialité",
                    scores: { "cidre-baumier": 3, "sapin-baumier": 2, nature: 2 }
                },
                {
                    label: "🎲 Soirée jeux, défis & éclats de rire",
                    hint: "Surprises, audace et fous rires garantis",
                    scores: { skittle: 3, citron: 2, "cidre-baumier": 1 }
                },
                {
                    label: "🕯️ Dégustation raffinée & découverte",
                    hint: "Finesse aromatique et équilibre",
                    scores: { nature: 3, sarrasin: 2, citron: 1 }
                }
            ]
        },
        {
            step: 2,
            prompt: "Qu'est-ce qui accompagne votre coupe ?",
            options: [
                {
                    label: "🧀 Fromages forts, gibier ou chocolat noir",
                    hint: "Saveurs riches et puissantes",
                    scores: { sarrasin: 3, "sapin-baumier": 2 }
                },
                {
                    label: "🍋 Fruits de mer, poisson ou plat frais",
                    hint: "Légèreté et éclat acidulé",
                    scores: { citron: 3, "cidre-baumier": 2 }
                },
                {
                    label: "🍯 Brie fondant, noix, fruits ou dessert doux",
                    hint: "Gourmandise florale et rondeur",
                    scores: { nature: 3, "cidre-baumier": 1, skittle: 1 }
                },
                {
                    label: "✨ Rien du tout : je veux une potion qui surprend !",
                    hint: "Originalité pure, en solo ou en cocktail",
                    scores: { skittle: 3, "sapin-baumier": 2, citron: 1 }
                }
            ]
        },
        {
            step: 3,
            prompt: "Quelle force alchimique recherchez-vous ?",
            options: [
                {
                    label: "🪶 Léger & désaltérant (environ 7%)",
                    hint: "Se boit frais comme une source",
                    scores: { "cidre-baumier": 4, citron: 1 }
                },
                {
                    label: "⚖️ Équilibré & charmeur (environ 12%)",
                    hint: "Douceur, fruit ou agrume maîtrisé",
                    scores: { nature: 3, citron: 3, skittle: 3 }
                },
                {
                    label: "⚔️ Puissant & envoûtant (18%)",
                    hint: "À savourer lentement, à petites gorgées",
                    scores: { sarrasin: 4, "sapin-baumier": 4 }
                }
            ]
        }
    ],

    // --- BANQUE LOCALE DE RUMEURS (SECOURS HORS-LIGNE) ---
    fallbackRumors: [
        { citation: "J'ai bu un verre d'Hydromel Sarrasin à 18% avant d'affronter un dragon : le dragon m'a demandé la recette.", auteur: "- Borin Barbe-de-Fer, Forgeron" },
        { citation: "Une gorgée de Potion Skittle et mon luth s'est mis à lancer des étincelles arc-en-ciel.", auteur: "- Elindor, Barde vagabond" },
        { citation: "L'Élixir Sapin Baumier sent tellement la forêt qu'un orignal a frappé à la porte de la taverne.", auteur: "- Astrid de la Toundra, Chasseresse" },
        { citation: "J'ai troqué trois fioles de mana contre un flacon d'Élixir Citron. Meilleur marché du siècle.", auteur: "- Archimage Thalos, Érudit" },
        { citation: "Le Cidre Baumier est si vif qu'il réveillerait un golem de pierre en plein janvier.", auteur: "- Mira la Silencieuse, Voleuse" },
        { citation: "On dit que Neal négocie l'Hydromel Nature directement avec la reine des abeilles sous la pleine lune.", auteur: "- Frère Aldric, Moine copiste" },
        { citation: "Un gobelin a tenté de voler un fût dans la cave. Il a fini par nettoyer toute la taverne en chantant.", auteur: "- Grog, Aubergiste" }
    ],

    // --- TITRES DE LA MEUTE (SCEAU RUNIQUE) ---
    meuteTitles: [
        "Gardien du Fût Boréal",
        "Chuchoteur de Levures",
        "Porteur de Corne d'Or",
        "Veilleur de la Lune Rouge",
        "Éclaireur du Sarrasin Noir",
        "Maître des Ferments Anciens",
        "Barde de la Taverne Souterraine",
        "Alchimiste des Résines",
        "Écuyer du Loup de Fer",
        "Chimiste de l'Arc-en-Ciel"
    ],

    // --- ENTRÉE D'EXEMPLE DU CARNET DE DÉGUSTATION ---
    defaultGuestbookEntries: [
        {
            id: "seed-1",
            author: "Elindor",
            recipeId: "sarrasin",
            rating: 5,
            comment: "Robe nocturne superbe, finale caramel brûlé parfaite avec un vieux cheddar.",
            date: "Déc. 2026"
        }
    ]
};
