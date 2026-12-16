// --- CONFIGURATION ---
const BACKEND_URL = "https://backend-hydroneal.onrender.com/generate";
const BACKEND_TIMEOUT_MS = 12000;
const TYPING_SPEED = 24;

// Chapitres pour le Sommaire
const CHAPTERS = [
    { title: "Couverture du Grimoire", page: 0, roman: "—" },
    { title: "Ex Libris & Garde", page: 1, roman: "I" },
    { title: "L'Alchimiste Sauvage", page: 2, roman: "II" },
    { title: "Le Rituel Interdit", page: 3, roman: "III" },
    { title: "Grimoire des Saveurs", page: 4, roman: "IV" },
    { title: "Rumeurs de la Taverne", page: 5, roman: "V" },
    { title: "Le Creuset des Légendes", page: 6, roman: "VI" },
    { title: "Le Bestiaire", page: 7, roman: "VII" },
    { title: "Le Code de la Meute", page: 8, roman: "VIII" },
    { title: "Foire Aux Quêtes (FAQ)", page: 9, roman: "IX" },
    { title: "Sceau Runique", page: 10, roman: "X" },
    { title: "La Carte du Royaume", page: 11, roman: "XI" },
    { title: "Fin du Grimoire", page: 12, roman: "XII" }
];

// Banque locale de secours (si Render dort ou est hors-ligne)
const FALLBACK_RUMORS = [
    { citation: "J'ai bu un verre d'HydroNeal avant d'affronter un dragon : le dragon m'a demandé la recette.", auteur: "- Borin Barbe-de-Fer, Forgeron" },
    { citation: "Une gorgée de Sarrasin Noir et mon luth s'est mis à jouer juste tout seul.", auteur: "- Elindor, Barde vagabond" },
    { citation: "On dit que Neal négocie le miel directement avec la reine des abeilles sous la pleine lune.", auteur: "- Mira la Silencieuse, Voleuse" },
    { citation: "J'en ai versé trois gouttes dans ma boussole : depuis, elle ne pointe plus le Nord mais la cave de l'Alchimiste.", auteur: "- Capitaine Varek, Navigateur" },
    { citation: "Même les paladins les plus austères sourient après la deuxième rasade.", auteur: "- Frère Aldric, Moine copiste" },
    { citation: "Ce n'est pas de l'hydromel, c'est de l'hiver boréal embouteillé avec un feu de camp à l'intérieur.", auteur: "- Astrid de la Toundra, Chasseresse" },
    { citation: "Un gobelin a tenté d'en voler un fût. Il a fini par nettoyer toute la taverne en chantant.", auteur: "- Grog, Aubergiste" },
    { citation: "Mes potions de mana ont pris leur retraite depuis que cette cuvée circule au royaume.", auteur: "- Archimage Thalos, Érudit" }
];

const MEUTE_TITLES = [
    "Gardien du Fût Boréal",
    "Chuchoteur de Levures",
    "Porteur de Corne d'Or",
    "Veilleur de la Lune Rouge",
    "Éclaireur du Sarrasin Noir",
    "Maître des Ferments Anciens",
    "Barde de la Taverne Souterraine",
    "Alchimiste du Givre",
    "Écuyer du Loup de Fer",
    "Sommelier des Ombres"
];

let pageFlip = null;
let scWidget = null;
let audioEnabled = false;
let audioCtx = null;
let lastRumorIdx = -1;
const activeTypeTimers = {};

// --- INITIALISATION ---
document.addEventListener('DOMContentLoaded', () => {
    initEmbers();
    initBook();
    initToc();
    initRunes();
    initInputs();
    initKeyboard();
    initSoundCloud();
});

// --- BRAISES D'AMBIANCE ---
function initEmbers() {
    const container = document.getElementById('embers-container');
    if (!container) return;
    const count = window.innerWidth < 768 ? 10 : 22;
    for (let i = 0; i < count; i++) {
        const ember = document.createElement('div');
        ember.className = 'ember';
        const size = (Math.random() * 3.5 + 1.5).toFixed(1);
        ember.style.width = `${size}px`;
        ember.style.height = `${size}px`;
        ember.style.left = `${(Math.random() * 100).toFixed(1)}%`;
        ember.style.animationDuration = `${(Math.random() * 7 + 6).toFixed(1)}s`;
        ember.style.animationDelay = `${(Math.random() * 8).toFixed(1)}s`;
        container.appendChild(ember);
    }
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

        // Empêcher les éléments interactifs de déclencher un changement de page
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

function prevPage() {
    if (pageFlip) pageFlip.flipPrev();
}

function nextPage() {
    if (pageFlip) pageFlip.flipNext();
}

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

        // Normalisation des accents français (é -> e, ç -> c, etc.)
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

        // Titre déterministe basé sur le nom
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
        console.info("Backend indisponible, bascule sur le grimoire local :", error.message);
        return { ok: false, text: null };
    }
}

function parseJsonSafe(rawText) {
    const cleaned = rawText.replace(/```json/gi, '').replace(/```/g, '').trim();
    const match = cleaned.match(/\{[\s\S]*\}/);
    return JSON.parse(match ? match[0] : cleaned);
}

// Machine à écrire sécurisée (annule l'animation précédente si double clic)
function typeWriter(text, elementId) {
    const el = document.getElementById(elementId);
    if (!el) return;

    if (activeTypeTimers[elementId]) {
        clearTimeout(activeTypeTimers[elementId]);
    }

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

    const prompt = `Incarne un personnage de fantasy (Nain, Elfe, Voleur ou Sorcier) qui vient de goûter l'hydromel HydroNeal. Invente UNE SEULE rumeur courte (1 phrase) et drôle ou mystérieuse. Réponds UNIQUEMENT en JSON sous ce format : { "citation": "Le texte de la rumeur ici", "auteur": "- Nom du Personnage, Classe" }`;

    const result = await callBackend(prompt);
    loader.style.display = 'none';
    status.textContent = "";

    let data = null;
    let isLocal = false;

    if (result.ok) {
        try {
            data = parseJsonSafe(result.text);
        } catch {
            data = null;
        }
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

    box.appendChild(pQuote);
    box.appendChild(spanAuthor);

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
    const prefixes = ["Éélixir", "Nectar", "Breuvage", "Hydromel", "Philtre"];
    const suffixes = ["de la Lune Rouge", "du Fût Interdit", "des Cimes Boréales", "de l'Ombre Dorée", "du Loup d'Argent"];
    const bases = [
        "Miel de sarrasin récolté à l'équinoxe",
        "Eau de source filtrée par le granit",
        "Levure vorace élevée en cave sombre",
        "Pincée d'écorce de bouleau fumée",
        "Écume de givre matinal"
    ];
    const effects = [
        `Confère +2 en Charisme et réchauffe l'âme au cœur de l'hiver, avec une finale surprenante de ${ingredient.toLowerCase()}.`,
        `Fait briller les yeux comme des braises pendant une heure et délie la langue des guerriers les plus taciturnes.`,
        `Protège contre le froid boréal et déclenche une envie irrépressible de porter un toast au Nord.`
    ];

    const pick = arr => arr[Math.floor(Math.random() * arr.length)];
    const cleanIng = ingredient.charAt(0).toUpperCase() + ingredient.slice(1);
    const chosenBases = bases.sort(() => 0.5 - Math.random()).slice(0, 3);

    return {
        nom: `${pick(prefixes).replace('Éélixir', 'Élixir')} de ${cleanIng} ${pick(suffixes)}`,
        ingredients: [`Essence pure de ${cleanIng} (infusion nocturne)`, ...chosenBases],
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

    const prompt = `Agis comme un vieil alchimiste. L'utilisateur te donne l'ingrédient principal : "${rawIngredient}". Crée une recette d'hydromel magique. 1. Donne un Nom Épique pour la recette. 2. Liste 3 à 5 ingrédients (mélange de fantastique et commun). 3. Décris l'effet magique en une phrase courte. Réponds UNIQUEMENT en JSON sous ce format : { "nom": "Nom de la Recette", "ingredients": ["Ingrédient 1", "Ingrédient 2", "Ingrédient 3"], "description": "Description de l'effet." }`;

    const result = await callBackend(prompt);
    loader.style.display = 'none';
    status.textContent = "";

    let data = null;
    let isLocal = false;

    if (result.ok) {
        try {
            data = parseJsonSafe(result.text);
        } catch {
            data = null;
        }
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
        const txt = `${data.nom}\nIngrédients : ${data.ingredients.join(', ')}\nEffet : ${data.description}`;
        copyText(txt);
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
    } catch (e) {
        console.warn("Widget SoundCloud non initialisé :", e);
    }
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
        } catch (e) {
            console.warn("Lecture audio bloquée :", e);
        }
    } else {
        setAudioUI(false);
    }
}

function toggleAudio() {
    if (!scWidget && typeof SC !== 'undefined') {
        initSoundCloud();
    }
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

// Léger bruit de parchemin généré via Web Audio API (aucun fichier mp3 requis)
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
    } catch {
        // Ignorer si le navigateur bloque l'audio context
    }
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

// Exposition globale pour les handlers inline
window.enterSite = enterSite;
window.toggleAudio = toggleAudio;
window.zoomImage = zoomImage;
window.closeZoom = closeZoom;
window.openToc = openToc;
window.closeToc = closeToc;
window.prevPage = prevPage;
window.nextPage = nextPage;
window.goToPage = goToPage;
window.switchTasteTab = switchTasteTab;
window.generateRumor = generateRumor;
window.generateLegend = generateLegend;
window.pickIngredient = pickIngredient;
window.copyRunes = copyRunes;
