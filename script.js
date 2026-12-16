// --- CONFIGURATION ---
const BACKEND_URL = "https://backend-hydroneal.onrender.com/generate";
const BACKEND_TIMEOUT_MS = 12000;
const TYPING_SPEED = 24;

// --- CATALOGUE DES 6 CUVÉES HYDRONEAL (images organisées dans images/labels/) ---
const RECIPES = [
    {
        id: "nature",
        shortLabel: "🍯 Nature",
        name: "Hydromel Nature",
        subtitle: "Cuvée de l'Ancêtre",
        meta: "12% Alc./Vol. • 75 cl",
        color: "#b87d14",
        bgTint: "rgba(184, 125, 20, 0.16)",
        frontImg: "images/labels/label-nature-front.png",
        backImg: "images/labels/label-nature-back.png",
        tasting: [
            { tag: "Robe :", text: "Dorée et limpide." },
            { tag: "Nez :", text: "Fleurs sauvages et cire d'abeille." },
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
        shortLabel: "🌑 Sarrasin",
        name: "Hydromel Sarrasin",
        subtitle: "Cuvée Sarrasin Noir",
        meta: "18% Alc./Vol. • 75 cl",
        color: "#6d3b1a",
        bgTint: "rgba(109, 59, 26, 0.16)",
        frontImg: "images/labels/label-sarrasin-front.png",
        backImg: "images/labels/label-sarrasin-back.png",
        tasting: [
            { tag: "Robe :", text: "Ambre sombre aux reflets d'ébène." },
            { tag: "Nez :", text: "Cuir, mélasse, fumée douce et miel brut." },
            { tag: "Bouche :", text: "Caramel brûlé, malt rustique et finale corsée." }
        ],
        stats: [
            { label: "Puissance", value: 95 },
            { label: "Caractère", value: 96 },
            { label: "Douceur", value: 64 }
        ],
        pairings: [
            { tag: "Alchimie :", text: "Miel de sarrasin sauvage, thé noir, eau de source et levures de la meute." },
            { tag: "Service :", text: "Tempéré frais (12–14 °C), à laisser respirer avant de trinquer." },
            { tag: "Accords :", text: "Bleu affiné, cheddar vieilli, gibier braisé ou chocolat noir 70%." }
        ],
        quote: "« Idéal pour accompagner un fromage fort ou une victoire difficile. »"
    },
    {
        id: "cidre-baumier",
        shortLabel: "🌲 Cidre",
        name: "Cidre Baumier",
        subtitle: "Le Souffle des Forêts",
        meta: "7% Alc./Vol. • 75 cl",
        color: "#2d5a3c",
        bgTint: "rgba(45, 90, 60, 0.16)",
        frontImg: "images/labels/label-cidre-baumier-front.png",
        backImg: "images/labels/label-cidre-baumier-back.png",
        tasting: [
            { tag: "Robe :", text: "Or pâle aux reflets verdoyants." },
            { tag: "Nez :", text: "Pomme fraîche du verger, résine de sapin et aiguilles froissées." },
            { tag: "Bouche :", text: "Attaque acidulée, fraîcheur boréale, notes boisées et résineuses." }
        ],
        stats: [
            { label: "Fraîcheur", value: 94 },
            { label: "Boisé", value: 78 },
            { label: "Puissance", value: 42 }
        ],
        pairings: [
            { tag: "Alchimie :", text: "Jus de pommes fraîches, jeunes pousses de sapin baumier et levures 71B." },
            { tag: "Service :", text: "Bien frais (6–8 °C) pour exalter les arômes de forêt." },
            { tag: "Accords :", text: "Raclette, tomme fermière, porc grillé ou feu de camp." }
        ],
        quote: "« Né de la rencontre entre le verger d'automne et la forêt boréale. »"
    },
    {
        id: "citron",
        shortLabel: "☀️ Citron",
        name: "Élixir Citron",
        subtitle: "Rituel de l'Or Solaire",
        meta: "12% Alc./Vol. • 50 cl",
        color: "#c28500",
        bgTint: "rgba(194, 133, 0, 0.16)",
        frontImg: "images/labels/label-citron-front.png",
        backImg: "images/labels/label-citron-back.png",
        tasting: [
            { tag: "Robe :", text: "Jaune vif, or solaire lumineux." },
            { tag: "Nez :", text: "Zeste frais, huiles essentielles d'agrumes, touche douce." },
            { tag: "Bouche :", text: "Attaque vive, acidité confite et chaleur alchimique." }
        ],
        stats: [
            { label: "Acidité", value: 90 },
            { label: "Fraîcheur", value: 92 },
            { label: "Puissance", value: 65 }
        ],
        pairings: [
            { tag: "Alchimie :", text: "Jus de citron pressé, tanins de thé noir, eau de source et fermentation vive." },
            { tag: "Service :", text: "Très frais (6–8 °C), pur ou sur un gros glaçon." },
            { tag: "Accords :", text: "Fruits de mer, poissons grillés, tartare ou soleil d'été." }
        ],
        quote: "« Une transmutation solaire de pure clarté, vive et désaltérante. »"
    },
    {
        id: "sapin-baumier",
        shortLabel: "🌿 Sapin",
        name: "Élixir Sapin Baumier",
        subtitle: "Esprit des Résines Boréales",
        meta: "18% Alc./Vol. • 50 cl",
        color: "#1e5b4c",
        bgTint: "rgba(30, 91, 76, 0.16)",
        frontImg: "images/labels/label-sapin-baumier-front.png",
        backImg: "images/labels/label-sapin-baumier-back.png",
        tasting: [
            { tag: "Robe :", text: "Reflets d'or vert et d'émeraude." },
            { tag: "Nez :", text: "Résine fraîche, sève de pin, menthol sauvage." },
            { tag: "Bouche :", text: "Attaque boisée, balsamique, grande longueur boréale." }
        ],
        stats: [
            { label: "Puissance", value: 95 },
            { label: "Résineux", value: 94 },
            { label: "Longueur", value: 88 }
        ],
        pairings: [
            { tag: "Alchimie :", text: "Jeunes pousses de sapin baumier printanières, citron, sucre et levures boréales." },
            { tag: "Service :", text: "Frais (8–10 °C), en digestif ou à petites gorgées." },
            { tag: "Accords :", text: "Chocolat noir, fromages fumés, bûche forestière ou nuit d'hiver." }
        ],
        quote: "« L'essence brute des forêts de la meute, fermentée jusqu'à pleine puissance. »"
    },
    {
        id: "skittle",
        shortLabel: "🌈 Skittle",
        name: "Potion Skittle",
        subtitle: "Transmutation Arc-en-Ciel",
        meta: "12% Alc./Vol. • 50 cl",
        color: "#6b2d8b",
        bgTint: "rgba(107, 45, 139, 0.16)",
        frontImg: "images/labels/label-skittle-front.png",
        backImg: "images/labels/label-skittle-back.png",
        tasting: [
            { tag: "Robe :", text: "Améthyste aux reflets magiques." },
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
];

// Chapitres pour le Sommaire
const CHAPTERS = [
    { title: "Couverture du Grimoire", page: 0, roman: "—" },
    { title: "Ex Libris & Garde", page: 1, roman: "I" },
    { title: "L'Alchimiste Sauvage", page: 2, roman: "II" },
    { title: "Le Rituel Interdit", page: 3, roman: "III" },
    { title: "Grimoire des Saveurs (6 Cuvées)", page: 4, roman: "IV" },
    { title: "Rumeurs de la Taverne", page: 5, roman: "V" },
    { title: "Le Creuset des Légendes", page: 6, roman: "VI" },
    { title: "Le Bestiaire", page: 7, roman: "VII" },
    { title: "Le Code de la Meute", page: 8, roman: "VIII" },
    { title: "Foire Aux Quêtes (FAQ)", page: 9, roman: "IX" },
    { title: "Sceau Runique", page: 10, roman: "X" },
    { title: "La Carte du Royaume", page: 11, roman: "XI" },
    { title: "Fin du Grimoire", page: 12, roman: "XII" }
];

// Banque locale de secours (si Render est en veille ou hors-ligne)
const FALLBACK_RUMORS = [
    { citation: "J'ai bu un verre d'Hydromel Sarrasin à 18% avant d'affronter un dragon : le dragon m'a demandé la recette.", auteur: "- Borin Barbe-de-Fer, Forgeron" },
    { citation: "Une gorgée de Potion Skittle et mon luth s'est mis à lancer des étincelles arc-en-ciel.", auteur: "- Elindor, Barde vagabond" },
    { citation: "L'Élixir Sapin Baumier sent tellement la forêt qu'un orignal a frappé à la porte de la taverne.", auteur: "- Astrid de la Toundra, Chasseresse" },
    { citation: "J'ai troqué trois fioles de mana contre un flacon d'Élixir Citron. Meilleur marché du siècle.", auteur: "- Archimage Thalos, Érudit" },
    { citation: "Le Cidre Baumier est si vif qu'il réveillerait un golem de pierre en plein janvier.", auteur: "- Mira la Silencieuse, Voleuse" },
    { citation: "On dit que Neal négocie l'Hydromel Nature directement avec la reine des abeilles sous la pleine lune.", auteur: "- Frère Aldric, Moine copiste" },
    { citation: "Un gobelin a tenté de voler un fût dans la cave. Il a fini par nettoyer toute la taverne en chantant.", auteur: "- Grog, Aubergiste" }
];

const MEUTE_TITLES = [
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
];

let pageFlip = null;
let scWidget = null;
let audioEnabled = false;
let audioCtx = null;
let lastRumorIdx = -1;
let currentRecipe = RECIPES[1];
const activeTypeTimers = {};

// --- INITIALISATION ---
document.addEventListener('DOMContentLoaded', () => {
    initEmbers();
    initRecipes();
    initBook();
    initToc();
    initRunes();
    initInputs();
    initKeyboard();
    initSoundCloud();
});

// --- PARTICULES D'AMBIANCE MULTI-COULEURS ALCHIMIQUES ---
function initEmbers() {
    const container = document.getElementById('embers-container');
    if (!container) return;
    const colors = [
        'radial-gradient(circle, #fff3b0 0%, #d4a135 60%, transparent 100%)',
        'radial-gradient(circle, #c8fff4 0%, #2a8f7e 60%, transparent 100%)',
        'radial-gradient(circle, #f3d1ff 0%, #8e44ad 60%, transparent 100%)'
    ];
    const count = window.innerWidth < 768 ? 10 : 22;
    for (let i = 0; i < count; i++) {
        const ember = document.createElement('div');
        ember.className = 'ember';
        const size = (Math.random() * 3.5 + 1.5).toFixed(1);
        ember.style.width = `${size}px`;
        ember.style.height = `${size}px`;
        ember.style.left = `${(Math.random() * 100).toFixed(1)}%`;
        ember.style.background = colors[i % colors.length];
        ember.style.animationDuration = `${(Math.random() * 7 + 6).toFixed(1)}s`;
        ember.style.animationDelay = `${(Math.random() * 8).toFixed(1)}s`;
        container.appendChild(ember);
    }
}

// --- GRIMOIRE DES SAVEURS (6 RECETTES) ---
function initRecipes() {
    const selector = document.getElementById('recipe-selector');
    if (!selector) return;

    selector.innerHTML = '';
    RECIPES.forEach(recipe => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'recipe-pill';
        btn.dataset.id = recipe.id;
        btn.style.setProperty('--pill-color', recipe.color);
        btn.textContent = recipe.shortLabel;
        btn.setAttribute('role', 'tab');
        btn.addEventListener('click', e => {
            e.stopPropagation();
            selectRecipe(recipe.id);
        });
        selector.appendChild(btn);
    });

    selectRecipe('sarrasin');
}

function selectRecipe(recipeId) {
    const recipe = RECIPES.find(r => r.id === recipeId) || RECIPES[0];
    currentRecipe = recipe;

    const pageEl = document.getElementById('flavors-page-content');
    if (pageEl) {
        pageEl.style.setProperty('--elixir-accent', recipe.color);
        pageEl.style.setProperty('--elixir-bg', recipe.bgTint);
    }

    document.querySelectorAll('.recipe-pill').forEach(btn => {
        const isActive = btn.dataset.id === recipe.id;
        btn.classList.toggle('active', isActive);
        btn.setAttribute('aria-selected', isActive ? 'true' : 'false');
    });

    const frontImg = document.getElementById('recipe-front-img');
    const backImg = document.getElementById('recipe-back-img');
    if (frontImg) {
        frontImg.src = recipe.frontImg;
        frontImg.alt = `Étiquette Face — ${recipe.name}`;
    }
    if (backImg) {
        backImg.src = recipe.backImg;
        backImg.alt = `Étiquette Dos — ${recipe.name}`;
    }

    const titleEl = document.getElementById('recipe-title');
    const subEl = document.getElementById('recipe-subtitle');
    const metaEl = document.getElementById('recipe-meta');
    if (titleEl) titleEl.textContent = recipe.name;
    if (subEl) subEl.textContent = recipe.subtitle;
    if (metaEl) metaEl.textContent = recipe.meta;

    const tastingList = document.getElementById('recipe-tasting-list');
    if (tastingList) {
        tastingList.innerHTML = '';
        recipe.tasting.forEach(item => {
            const li = document.createElement('li');
            const span = document.createElement('span');
            span.className = 'tag';
            span.textContent = item.tag + ' ';
            li.appendChild(span);
            li.appendChild(document.createTextNode(item.text));
            tastingList.appendChild(li);
        });
    }

    const statsEl = document.getElementById('recipe-stats');
    if (statsEl) {
        statsEl.innerHTML = '';
        recipe.stats.forEach(st => {
            const row = document.createElement('div');
            row.className = 'stat-row';
            const label = document.createElement('span');
            label.textContent = st.label;
            const track = document.createElement('div');
            track.className = 'stat-track';
            const fill = document.createElement('div');
            fill.className = 'stat-fill';
            fill.style.width = `${st.value}%`;
            track.appendChild(fill);
            row.append(label, track);
            statsEl.appendChild(row);
        });
    }

    const pairingsList = document.getElementById('recipe-pairings-list');
    if (pairingsList) {
        pairingsList.innerHTML = '';
        recipe.pairings.forEach(item => {
            const li = document.createElement('li');
            const span = document.createElement('span');
            span.className = 'tag';
            span.textContent = item.tag + ' ';
            li.appendChild(span);
            li.appendChild(document.createTextNode(item.text));
            pairingsList.appendChild(li);
        });
    }

    const quoteEl = document.getElementById('recipe-quote');
    if (quoteEl) quoteEl.textContent = recipe.quote;
}

function openRecipe(recipeId) {
    selectRecipe(recipeId);
    goToPage(4);
}

function zoomCurrentLabel(side) {
    if (!currentRecipe) return;
    const src = side === 'front' ? currentRecipe.frontImg : currentRecipe.backImg;
    const labelSide = side === 'front' ? 'Étiquette Face' : 'Étiquette Dos';
    zoomImage(src, `${labelSide} — ${currentRecipe.name} (${currentRecipe.meta})`);
}

// --- LIVRE (PageFlip + Fallback sécurisé) ---
function initBook() {
    const bookEl = document.getElementById('book');
    if (!bookEl) return;

    try {
        if (typeof St === 'undefined' || !St.PageFlip) {
            throw new Error("Librairie PageFlip indisponible");
        }

        pageFlip = new St.PageFlip(bookEl, {
            width: 480,
            height: 700,
            size: 'stretch',
            minWidth: 300,
            maxWidth: 560,
            minHeight: 460,
            maxHeight: 780,
            maxShadowOpacity: 0.45,
            showCover: true,
            usePortrait: true,
            mobileScrollSupport: false
        });

        pageFlip.loadFromHTML(document.querySelectorAll('#book .page'));
        document.body.classList.remove('fallback-mode');

        pageFlip.on('flip', () => {
            updateNavUI();
            playPaperSound();
        });

        updateNavUI();

        document.querySelectorAll('.interactive-el, .zoomable, input, button, a').forEach(el => {
            ['mousedown', 'pointerdown', 'touchstart'].forEach(evt => {
                el.addEventListener(evt, e => e.stopPropagation(), { passive: true });
            });
            el.addEventListener('click', e => e.stopPropagation());
        });

    } catch (err) {
        console.warn("Passage en mode parchemin (fallback) :", err);
        document.body.classList.add('fallback-mode');
    }
}

function updateNavUI() {
    if (!pageFlip) return;
    const current = pageFlip.getCurrentPageIndex();
    const total = pageFlip.getPageCount();
    const indicator = document.getElementById('page-indicator');
    const prevBtn = document.getElementById('prev-btn');
    const nextBtn = document.getElementById('next-btn');

    if (prevBtn) prevBtn.disabled = current <= 0;
    if (nextBtn) nextBtn.disabled = current >= total - 1;

    if (indicator) {
        if (current === 0) {
            indicator.textContent = "Couverture";
        } else if (current >= total - 1) {
            indicator.textContent = "Dos";
        } else {
            indicator.textContent = `Page ${current} / ${total - 2}`;
        }
    }
}

function prevPage() { if (pageFlip) pageFlip.flipPrev(); }
function nextPage() { if (pageFlip) pageFlip.flipNext(); }

function goToPage(pageIdx) {
    closeToc();
    if (pageFlip) {
        pageFlip.flip(pageIdx);
        document.getElementById('book')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } else {
        const pages = document.querySelectorAll('#book .page');
        pages[pageIdx]?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
}

// --- SOMMAIRE ---
function initToc() {
    const list = document.getElementById('toc-list');
    if (!list) return;
    list.innerHTML = '';
    CHAPTERS.forEach(ch => {
        const li = document.createElement('li');
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.innerHTML = `<span>${ch.title}</span><span class="toc-page-num">${ch.roman}</span>`;
        btn.addEventListener('click', () => goToPage(ch.page));
        li.appendChild(btn);
        list.appendChild(li);
    });
}

function openToc() {
    const modal = document.getElementById('toc-modal');
    if (modal) modal.style.display = 'flex';
}

function closeToc() {
    const modal = document.getElementById('toc-modal');
    if (modal) modal.style.display = 'none';
}

// --- CLAVIER ---
function initKeyboard() {
    document.addEventListener('keydown', e => {
        const tag = document.activeElement?.tagName;
        if (e.key === 'Escape') {
            closeZoom();
            closeToc();
            return;
        }
        if (tag === 'INPUT' || tag === 'TEXTAREA') return;
        if (e.key === 'ArrowRight') nextPage();
        if (e.key === 'ArrowLeft') prevPage();
    });
}

// --- ONGLETS SAVEURS ---
function switchTasteTab(tabId, btnEl) {
    document.querySelectorAll('.taste-tab').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.taste-panel').forEach(p => p.classList.remove('active'));
    if (btnEl) btnEl.classList.add('active');
    const panel = document.getElementById(`tab-${tabId}`);
    if (panel) panel.classList.add('active');
}

// --- ZOOM ---
function zoomImage(src, captionText) {
    const modal = document.getElementById('zoom-modal');
    const modalImg = document.getElementById('img-in-modal');
    const caption = document.getElementById('caption');
    if (!modal || !modalImg) return;

    modal.style.display = 'flex';
    modalImg.src = src;
    modalImg.alt = captionText || "Image agrandie";
    if (caption) caption.textContent = captionText || "";
}

function closeZoom() {
    const modal = document.getElementById('zoom-modal');
    if (modal) modal.style.display = 'none';
}

// --- RUNES & TITRE DE LA MEUTE ---
function initRunes() {
    const runeInput = document.getElementById('rune-input');
    const display = document.getElementById('rune-display');
    const titleEl = document.getElementById('rune-title');
    const copyBtn = document.getElementById('copy-rune-btn');
    if (!runeInput || !display) return;

    const runesMap = {
        a: 'ᚨ', b: 'ᛒ', c: 'ᚲ', d: 'ᛞ', e: 'ᛖ', f: 'ᚠ', g: 'ᚷ',
        h: 'ᚺ', i: 'ᛁ', j: 'ᛃ', k: 'ᚲ', l: 'ᛚ', m: 'ᛗ', n: 'ᚾ',
        o: 'ᛟ', p: 'ᛈ', q: 'ᚲ', r: 'ᚱ', s: 'ᛊ', t: 'ᛏ', u: 'ᚢ',
        v: 'ᚢ', w: 'ᚹ', x: 'ᚲᛊ', y: 'ᛃ', z: 'ᛉ', ' ': ' · '
    };

    runeInput.addEventListener('input', e => {
        const raw = e.target.value.trim();
        if (!raw) {
            display.textContent = '';
            if (titleEl) titleEl.textContent = '';
            if (copyBtn) copyBtn.style.display = 'none';
            return;
        }

        const clean = raw
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .toLowerCase();

        let res = "";
        for (let i = 0; i < clean.length; i++) {
            const pair = clean.slice(i, i + 2);
            if (pair === 'th') { res += 'ᚦ'; i++; continue; }
            if (pair === 'ng') { res += 'ᛜ'; i++; continue; }
            res += runesMap[clean[i]] || clean[i];
        }

        display.textContent = res;

        let hash = 0;
        for (let i = 0; i < clean.length; i++) {
            hash = ((hash << 5) - hash) + clean.charCodeAt(i);
            hash |= 0;
        }
        const title = MEUTE_TITLES[Math.abs(hash) % MEUTE_TITLES.length];
        if (titleEl) titleEl.textContent = `${raw}, ${title}`;
        if (copyBtn) copyBtn.style.display = 'block';
    });
}

function copyRunes(e) {
    if (e) { e.stopPropagation(); e.preventDefault(); }
    const runes = document.getElementById('rune-display')?.textContent || '';
    const title = document.getElementById('rune-title')?.textContent || '';
    if (!runes) return;
    copyText(`${runes} — ${title} (HydroNeal)`);
}

// --- RACCOURCIS INPUTS ---
function initInputs() {
    const ingInput = document.getElementById('ingredient-input');
    if (ingInput) {
        ingInput.addEventListener('keydown', e => {
            if (e.key === 'Enter') {
                e.preventDefault();
                generateLegend(e);
            }
        });
    }
}

function pickIngredient(name) {
    const inp = document.getElementById('ingredient-input');
    if (inp) {
        inp.value = name;
        inp.focus();
    }
}

// --- BACKEND IA AVEC TIMEOUT & FALLBACK LOCAL ---
async function callBackend(prompt) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), BACKEND_TIMEOUT_MS);

    try {
        const response = await fetch(BACKEND_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ prompt }),
            signal: controller.signal
        });
        clearTimeout(timer);

        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const data = await response.json();
        if (!data.text) throw new Error("Réponse vide");
        return { ok: true, text: data.text };
    } catch (error) {
        clearTimeout(timer);
        return { ok: false, text: null };
    }
}

function parseJsonSafe(rawText) {
    const cleaned = rawText.replace(/```json/gi, '').replace(/```/g, '').trim();
    const match = cleaned.match(/\{[\s\S]*\}/);
    return JSON.parse(match ? match[0] : cleaned);
}

function typeWriter(text, elementId) {
    const el = document.getElementById(elementId);
    if (!el) return;

    if (activeTypeTimers[elementId]) clearTimeout(activeTypeTimers[elementId]);

    el.textContent = "";
    const clean = String(text).replace(/^["«]|["»]$/g, '').replace(/\*/g, '').trim();
    let i = 0;

    function step() {
        if (i < clean.length) {
            el.textContent += clean.charAt(i);
            i++;
            activeTypeTimers[elementId] = setTimeout(step, TYPING_SPEED);
        }
    }
    step();
}

// --- RUMEURS ---
function getLocalRumor() {
    let idx;
    do {
        idx = Math.floor(Math.random() * FALLBACK_RUMORS.length);
    } while (idx === lastRumorIdx && FALLBACK_RUMORS.length > 1);
    lastRumorIdx = idx;
    return FALLBACK_RUMORS[idx];
}

async function generateRumor(e) {
    if (e) { e.stopPropagation(); e.preventDefault(); }

    const out = document.getElementById('ai-rumor-zone');
    const loader = document.getElementById('rumor-loader');
    const status = document.getElementById('rumor-status');

    out.style.display = 'none';
    out.innerHTML = '';
    loader.style.display = 'block';
    status.textContent = "Invocation des esprits de la taverne...";

    const prompt = `Incarne un personnage de fantasy (Nain, Elfe, Voleur ou Sorcier) qui vient de goûter un des breuvages d'HydroNeal (Hydromel Nature, Hydromel Sarrasin, Cidre Baumier, Élixir Citron, Élixir Sapin Baumier ou Potion Skittle). Invente UNE SEULE rumeur courte (1 phrase) drôle ou mystérieuse. Réponds UNIQUEMENT en JSON sous ce format : { "citation": "Le texte de la rumeur ici", "auteur": "- Nom du Personnage, Classe" }`;

    const result = await callBackend(prompt);
    loader.style.display = 'none';
    status.textContent = "";

    let data = null;
    let isLocal = false;

    if (result.ok) {
        try { data = parseJsonSafe(result.text); } catch { data = null; }
    }
    if (!data || !data.citation) {
        data = getLocalRumor();
        isLocal = true;
    }

    out.style.display = 'block';
    const box = document.createElement('div');
    box.className = 'quote-box';

    const pQuote = document.createElement('p');
    pQuote.id = 'dynamic-quote-text';

    const spanAuthor = document.createElement('span');
    spanAuthor.className = 'quote-author';
    spanAuthor.textContent = data.auteur || "- Un habitué de la taverne";

    box.append(pQuote, spanAuthor);

    const copyBtn = document.createElement('button');
    copyBtn.type = 'button';
    copyBtn.className = 'copy-inline-btn';
    copyBtn.textContent = 'Copier la rumeur';
    copyBtn.onclick = ev => {
        ev.stopPropagation();
        copyText(`« ${data.citation} » ${data.auteur}`);
    };
    box.appendChild(copyBtn);

    if (isLocal) {
        const tag = document.createElement('div');
        tag.className = 'source-tag';
        tag.textContent = "✦ Tiré des archives du grimoire";
        box.appendChild(tag);
    }

    out.appendChild(box);
    typeWriter(data.citation, 'dynamic-quote-text');
}

// --- CREUSET DES LÉGENDES ---
function buildLocalLegend(ingredient) {
    const prefixes = ["Élixir", "Nectar", "Breuvage", "Hydromel", "Philtre"];
    const suffixes = ["de la Lune Boréale", "du Fût Interdit", "des Cimes Sauvages", "de l'Alchimiste", "du Loup d'Argent"];
    const bases = [
        "Miel sauvage récolté à l'équinoxe",
        "Eau de source filtrée par le granit",
        "Levure vorace élevée en cave sombre",
        "Pointe de pousses de sapin baumier",
        "Infusion de thé noir aux tanins anciens"
    ];
    const effects = [
        `Confère +2 en Charisme et réchauffe l'âme au cœur de l'hiver, avec une finale surprenante de ${ingredient.toLowerCase()}.`,
        `Fait briller les yeux comme des braises pendant une heure et délie la langue des guerriers les plus taciturnes.`,
        `Protège contre le froid boréal et déclenche une envie irrépressible de porter un toast au Nord.`
    ];

    const pick = arr => arr[Math.floor(Math.random() * arr.length)];
    const cleanIng = ingredient.charAt(0).toUpperCase() + ingredient.slice(1);
    const chosenBases = [...bases].sort(() => 0.5 - Math.random()).slice(0, 3);

    return {
        nom: `${pick(prefixes)} de ${cleanIng} ${pick(suffixes)}`,
        ingredients: [`Essence pure de ${cleanIng} (fermentation nocturne)`, ...chosenBases],
        description: pick(effects)
    };
}

async function generateLegend(e) {
    if (e) { e.stopPropagation(); e.preventDefault(); }

    const inp = document.getElementById('ingredient-input');
    const rawIngredient = inp ? inp.value.trim() : '';
    if (!rawIngredient) {
        showToast("Proposez d'abord un ingrédient à l'Alchimiste !");
        inp?.focus();
        return;
    }

    const loader = document.getElementById('legend-loader');
    const status = document.getElementById('legend-status');
    const out = document.getElementById('legend-output');

    loader.style.display = 'block';
    status.textContent = "Transmutation en cours dans le creuset...";
    out.innerHTML = '';

    const prompt = `Agis comme un vieil alchimiste brasseur. L'utilisateur te donne l'ingrédient principal : "${rawIngredient}". Crée une recette d'élixir fermenté magique. 1. Donne un Nom Épique pour la recette. 2. Liste 3 à 5 ingrédients (mélange de fantastique et commun). 3. Décris l'effet magique en une phrase courte. Réponds UNIQUEMENT en JSON sous ce format : { "nom": "Nom de la Recette", "ingredients": ["Ingrédient 1", "Ingrédient 2", "Ingrédient 3"], "description": "Description de l'effet." }`;

    const result = await callBackend(prompt);
    loader.style.display = 'none';
    status.textContent = "";

    let data = null;
    let isLocal = false;

    if (result.ok) {
        try { data = parseJsonSafe(result.text); } catch { data = null; }
    }
    if (!data || !data.nom || !Array.isArray(data.ingredients)) {
        data = buildLocalLegend(rawIngredient);
        isLocal = true;
    }

    const card = document.createElement('div');
    card.className = 'recipe-card';

    const title = document.createElement('h3');
    title.textContent = data.nom;

    const divider = document.createElement('div');
    divider.className = 'recipe-divider';

    const ul = document.createElement('ul');
    ul.className = 'recipe-list';
    data.ingredients.forEach(ing => {
        const li = document.createElement('li');
        li.textContent = `• ${ing}`;
        ul.appendChild(li);
    });

    const desc = document.createElement('p');
    desc.id = 'legend-desc';
    desc.className = 'recipe-desc';

    const copyBtn = document.createElement('button');
    copyBtn.type = 'button';
    copyBtn.className = 'copy-inline-btn';
    copyBtn.textContent = 'Copier la recette';
    copyBtn.onclick = ev => {
        ev.stopPropagation();
        copyText(`${data.nom}\nIngrédients : ${data.ingredients.join(', ')}\nEffet : ${data.description}`);
    };

    card.append(title, divider, ul, desc, copyBtn);

    if (isLocal) {
        const tag = document.createElement('div');
        tag.className = 'source-tag';
        tag.textContent = "✦ Formulé par le grimoire local";
        card.appendChild(tag);
    }

    out.appendChild(card);
    typeWriter(data.description, 'legend-desc');
}

// --- AUDIO & SON DE PARCHEMIN ---
function initSoundCloud() {
    const iframe = document.getElementById('sc-player');
    if (!iframe || typeof SC === 'undefined') return;
    try {
        scWidget = SC.Widget(iframe);
        scWidget.bind(SC.Widget.Events.PLAY, () => setAudioUI(true));
        scWidget.bind(SC.Widget.Events.PAUSE, () => setAudioUI(false));
    } catch {}
}

function setAudioUI(isPlaying) {
    audioEnabled = isPlaying;
    const btn = document.getElementById('audio-btn');
    if (btn) btn.textContent = isPlaying ? '🔊' : '🔇';
}

function enterSite(withSound = true) {
    const screen = document.getElementById('start-screen');
    if (screen) {
        screen.style.opacity = '0';
        setTimeout(() => screen.remove(), 700);
    }

    if (withSound) {
        setAudioUI(true);
        try {
            if (!scWidget && typeof SC !== 'undefined') {
                scWidget = SC.Widget(document.querySelector('#sc-player'));
            }
            if (scWidget) {
                scWidget.setVolume(22);
                scWidget.play();
            }
        } catch {}
    } else {
        setAudioUI(false);
    }
}

function toggleAudio() {
    if (!scWidget && typeof SC !== 'undefined') initSoundCloud();
    if (scWidget) {
        if (audioEnabled) {
            scWidget.pause();
            setAudioUI(false);
        } else {
            scWidget.setVolume(22);
            scWidget.play();
            setAudioUI(true);
        }
    } else {
        setAudioUI(!audioEnabled);
    }
}

function playPaperSound() {
    if (!audioEnabled) return;
    try {
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        if (!AudioContextClass) return;
        if (!audioCtx) audioCtx = new AudioContextClass();
        if (audioCtx.state === 'suspended') audioCtx.resume();

        const duration = 0.14;
        const bufferSize = Math.floor(audioCtx.sampleRate * duration);
        const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
            const env = Math.sin((i / bufferSize) * Math.PI);
            data[i] = (Math.random() * 2 - 1) * env * 0.18;
        }

        const noise = audioCtx.createBufferSource();
        noise.buffer = buffer;

        const filter = audioCtx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.value = 1100;
        filter.Q.value = 1.2;

        const gain = audioCtx.createGain();
        gain.gain.value = 0.25;

        noise.connect(filter);
        filter.connect(gain);
        gain.connect(audioCtx.destination);
        noise.start();
    } catch {}
}

// --- UTILITAIRES ---
function copyText(text) {
    if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(text)
            .then(() => showToast("Copié dans le presse-papiers !"))
            .catch(() => showToast("Impossible de copier automatiquement."));
    } else {
        showToast("Copie non supportée par ce navigateur.");
    }
}

let toastTimer = null;
function showToast(message) {
    const toast = document.getElementById('toast');
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 2400);
}

// Exposition globale
window.enterSite = enterSite;
window.toggleAudio = toggleAudio;
window.zoomImage = zoomImage;
window.zoomCurrentLabel = zoomCurrentLabel;
window.closeZoom = closeZoom;
window.openToc = openToc;
window.closeToc = closeToc;
window.prevPage = prevPage;
window.nextPage = nextPage;
window.goToPage = goToPage;
window.selectRecipe = selectRecipe;
window.openRecipe = openRecipe;
window.switchTasteTab = switchTasteTab;
window.generateRumor = generateRumor;
window.generateLegend = generateLegend;
window.pickIngredient = pickIngredient;
window.copyRunes = copyRunes;
