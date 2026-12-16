// --- CONFIGURATION ---
const BACKEND_URL = "https://backend-hydroneal.onrender.com/generate";
const BACKEND_TIMEOUT_MS = 12000;
const TYPING_SPEED = 24;
const CONTACT_EMAIL = "contact@hydroneal.ca";

// Chapitres pour le Sommaire (20 pages équilibrées : 0..19)
const CHAPTERS = [
    { title: "Couverture du Grimoire", page: 0, roman: "—" },
    { title: "Ex Libris & Garde", page: 1, roman: "I" },
    { title: "L'Alchimiste Sauvage", page: 2, roman: "II" },
    { title: "Le Rituel Interdit", page: 3, roman: "III" },
    { title: "Index des 6 Cuvées", page: 4, roman: "IV" },
    { title: "🍯 Hydromel Nature (12%)", page: 5, roman: "V" },
    { title: "🌑 Hydromel Sarrasin (18%)", page: 6, roman: "VI" },
    { title: "🌲 Cidre Baumier (7%)", page: 7, roman: "VII" },
    { title: "☀️ Élixir Citron (12%)", page: 8, roman: "VIII" },
    { title: "🌿 Élixir Sapin Baumier (18%)", page: 9, roman: "IX" },
    { title: "🌈 Potion Skittle (12%)", page: 10, roman: "X" },
    { title: "Rumeurs de la Taverne", page: 11, roman: "XI" },
    { title: "Le Creuset des Légendes", page: 12, roman: "XII" },
    { title: "Le Bestiaire", page: 13, roman: "XIII" },
    { title: "Le Code de la Meute", page: 14, roman: "XIV" },
    { title: "Foire Aux Quêtes (FAQ)", page: 15, roman: "XV" },
    { title: "Sceau Runique", page: 16, roman: "XVI" },
    { title: "La Carte du Royaume", page: 17, roman: "XVII" },
    { title: "Le Serment & Fin", page: 18, roman: "XVIII" }
];

// Banque locale de secours (si Render dort ou est hors-ligne)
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
let is3DEnabled = true;
let isDraggingPage = false;
let lastRumorIdx = -1;
const activeTypeTimers = {};

// État de l'inclinaison 3D lissée
const tiltState = { targetX: 2.5, targetY: 0, curX: 2.5, curY: 0, glowX: 50, glowY: 32 };

// --- INITIALISATION ---
document.addEventListener('DOMContentLoaded', () => {
    initMagicCanvas();
    initBook();
    init3DParallax();
    initToc();
    initRunes();
    initInputs();
    initKeyboard();
    initSoundCloud();
});

// --- MOTEUR DE PARTICULES CANVAS 2D (BRAISES, POUSSIÈRES D'OR & ÉCLATS) ---
const particles = [];
let magicCanvas = null;
let magicCtx = null;

function initMagicCanvas() {
    magicCanvas = document.getElementById('magic-canvas');
    if (!magicCanvas) return;
    magicCtx = magicCanvas.getContext('2d');
    if (!magicCtx) return;

    function resize() {
        magicCanvas.width = window.innerWidth;
        magicCanvas.height = window.innerHeight;
    }
    resize();
    window.addEventListener('resize', resize);

    const baseCount = window.innerWidth < 768 ? 22 : 46;
    for (let i = 0; i < baseCount; i++) {
        particles.push(createAmbientMote(true));
    }

    requestAnimationFrame(tickParticles);
}

function createAmbientMote(randomY = false) {
    const isEmber = Math.random() < 0.35;
    return {
        kind: 'ambient',
        x: Math.random() * (magicCanvas?.width || window.innerWidth),
        y: randomY ? Math.random() * (magicCanvas?.height || window.innerHeight) : (magicCanvas?.height || window.innerHeight) + 12,
        vx: (Math.random() - 0.5) * 0.35,
        vy: -(Math.random() * 0.45 + 0.18),
        r: isEmber ? (Math.random() * 2.2 + 1.2) : (Math.random() * 1.8 + 0.7),
        alpha: Math.random() * 0.5 + 0.2,
        phase: Math.random() * Math.PI * 2,
        color: isEmber ? '#ff9d2e' : '#f2d488'
    };
}

function spawnMagicBurst(x, y, color = '#f0d283', count = 24) {
    if (!magicCanvas) return;
    const cx = typeof x === 'number' ? x : magicCanvas.width / 2;
    const cy = typeof y === 'number' ? y : magicCanvas.height / 2;
    for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
        const speed = Math.random() * 3.4 + 1.2;
        particles.push({
            kind: 'burst',
            x: cx,
            y: cy,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed - 0.6,
            r: Math.random() * 2.6 + 1.2,
            alpha: 1,
            decay: Math.random() * 0.022 + 0.015,
            color: i % 3 === 0 ? '#fff6d6' : color
        });
    }
}

function tickParticles() {
    if (!magicCtx || !magicCanvas) return;
    magicCtx.clearRect(0, 0, magicCanvas.width, magicCanvas.height);

    for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        if (p.kind === 'ambient') {
            p.phase += 0.02;
            p.x += p.vx + Math.sin(p.phase) * 0.22;
            p.y += p.vy;
            if (p.y < -15) {
                particles[i] = createAmbientMote(false);
                continue;
            }
            const flicker = p.alpha * (0.65 + 0.35 * Math.sin(p.phase * 1.8));
            magicCtx.globalAlpha = flicker;
            magicCtx.fillStyle = p.color;
            magicCtx.shadowBlur = 8;
            magicCtx.shadowColor = p.color;
            magicCtx.beginPath();
            magicCtx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
            magicCtx.fill();
        } else {
            p.x += p.vx;
            p.y += p.vy;
            p.vx *= 0.96;
            p.vy = p.vy * 0.96 + 0.03;
            p.alpha -= p.decay;
            if (p.alpha <= 0) {
                particles.splice(i, 1);
                continue;
            }
            magicCtx.globalAlpha = Math.max(0, p.alpha);
            magicCtx.fillStyle = p.color;
            magicCtx.shadowBlur = 12;
            magicCtx.shadowColor = p.color;
            magicCtx.beginPath();
            magicCtx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
            magicCtx.fill();
        }
    }

    magicCtx.globalAlpha = 1;
    magicCtx.shadowBlur = 0;
    requestAnimationFrame(tickParticles);
}

// --- PARALLAXE & INCLINAISON 3D DU GRIMOIRE ---
function init3DParallax() {
    const rig = document.getElementById('book-3d-rig');
    const spec = document.getElementById('book-specular');
    if (!rig) return;

    const isTouch = window.matchMedia('(pointer: coarse)').matches;
    if (isTouch) {
        is3DEnabled = false;
        const btn = document.getElementById('toggle-3d-btn');
        if (btn) btn.classList.remove('active');
        return;
    }

    document.addEventListener('mousemove', e => {
        if (!is3DEnabled || isDraggingPage) return;
        const nx = (e.clientX / window.innerWidth) * 2 - 1;  // -1 .. 1
        const ny = (e.clientY / window.innerHeight) * 2 - 1; // -1 .. 1
        tiltState.targetY = nx * 5.2;
        tiltState.targetX = 2.5 - ny * 3.4;
        tiltState.glowX = 50 + nx * 32;
        tiltState.glowY = 38 + ny * 28;
    });

    document.addEventListener('mouseleave', () => {
        tiltState.targetX = 2.5;
        tiltState.targetY = 0;
        tiltState.glowX = 50;
        tiltState.glowY = 32;
    });

    function animateTilt() {
        const destX = (is3DEnabled && !isDraggingPage) ? tiltState.targetX : 0;
        const destY = (is3DEnabled && !isDraggingPage) ? tiltState.targetY : 0;
        tiltState.curX += (destX - tiltState.curX) * 0.08;
        tiltState.curY += (destY - tiltState.curY) * 0.08;

        rig.style.setProperty('--tilt-x', `${tiltState.curX.toFixed(2)}deg`);
        rig.style.setProperty('--tilt-y', `${tiltState.curY.toFixed(2)}deg`);
        if (spec) {
            spec.style.setProperty('--glow-x', `${tiltState.glowX.toFixed(1)}%`);
            spec.style.setProperty('--glow-y', `${tiltState.glowY.toFixed(1)}%`);
        }
        requestAnimationFrame(animateTilt);
    }
    requestAnimationFrame(animateTilt);
}

function toggle3DMode() {
    is3DEnabled = !is3DEnabled;
    const btn = document.getElementById('toggle-3d-btn');
    if (btn) btn.classList.toggle('active', is3DEnabled);
    showToast(is3DEnabled ? "Effet 3D interactif activé" : "Effet 3D mis en pause");
}

// --- LIVRE (St.PageFlip + Protection complète des clics) ---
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
            maxWidth: 550,
            minHeight: 460,
            maxHeight: 770,
            maxShadowOpacity: 0.52,
            showCover: true,
            usePortrait: true,
            flippingTime: 850,
            mobileScrollSupport: false
        });

        pageFlip.loadFromHTML(document.querySelectorAll('#book .page'));
        document.body.classList.remove('fallback-mode');

        pageFlip.on('flip', () => {
            updateBookStateUI();
            playPaperSound();
            animateVisibleBars();
            const rect = bookEl.getBoundingClientRect();
            spawnMagicBurst(rect.left + rect.width / 2, rect.top + rect.height * 0.45, '#e8c878', 14);
        });

        pageFlip.on('changeState', e => {
            isDraggingPage = (e.data === 'user_fold' || e.data === 'flipping');
        });

        updateBookStateUI();
        protectInteractiveElements();

    } catch (err) {
        console.warn("Passage en mode parchemin (fallback) :", err);
        document.body.classList.add('fallback-mode');
    }
}

// Empêche St.PageFlip d'intercepter les clics sur boutons, onglets, inputs et images zoomables
function protectInteractiveElements() {
    const bookEl = document.getElementById('book');
    if (!bookEl) return;
    const selector = '.interactive-el, .zoomable, input, textarea, select, button, a';
    const events = ['mousedown', 'mouseup', 'pointerdown', 'pointerup', 'touchstart', 'touchend'];

    bookEl.querySelectorAll(selector).forEach(el => {
        events.forEach(evt => {
            el.addEventListener(evt, e => e.stopPropagation(), { passive: true });
        });
        el.addEventListener('click', e => e.stopPropagation());
    });
}

function updateBookStateUI() {
    if (!pageFlip) return;
    const current = pageFlip.getCurrentPageIndex();
    const total = pageFlip.getPageCount();
    const indicator = document.getElementById('page-indicator');
    const prevBtn = document.getElementById('prev-btn');
    const nextBtn = document.getElementById('next-btn');
    const rig = document.getElementById('book-3d-rig');

    if (prevBtn) prevBtn.disabled = current <= 0;
    if (nextBtn) nextBtn.disabled = current >= total - 1;

    if (rig) {
        rig.classList.toggle('is-closed-front', current === 0);
        rig.classList.toggle('is-closed-back', current >= total - 1);
        rig.classList.toggle('is-open', current > 0 && current < total - 1);
    }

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

// Anime les jauges sensorielles lorsqu'on arrive sur une page cuvée
function animateVisibleBars() {
    document.querySelectorAll('.stat-fill[data-width]').forEach(bar => {
        const target = bar.getAttribute('data-width');
        bar.style.transition = 'none';
        bar.style.width = '0%';
        requestAnimationFrame(() => {
            requestAnimationFrame(() => {
                bar.style.transition = 'width 0.75s cubic-bezier(0.22, 1, 0.36, 1)';
                bar.style.width = target;
            });
        });
    });
}

function prevPage() {
    if (pageFlip) pageFlip.flipPrev();
}

function nextPage() {
    if (pageFlip) pageFlip.flipNext();
}

function goToPage(pageIdx) {
    closeToc();
    closeContactModal();
    closeLegalModal();
    closeZoom();

    // Si l'écran d'accueil est encore là, on entre en silence
    const startScreen = document.getElementById('start-screen');
    if (startScreen) startScreen.remove();

    const stage = document.getElementById('book-stage');
    if (stage) {
        stage.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }

    if (pageFlip) {
        const total = pageFlip.getPageCount();
        const target = Math.max(0, Math.min(pageIdx, total - 1));
        const current = pageFlip.getCurrentPageIndex();

        if (current === target) {
            animateVisibleBars();
            return;
        }

        // Flip animé pour les pages proches, saut fiable turnToPage pour les sauts lointains
        try {
            if (Math.abs(target - current) <= 2 && pageFlip.getState() === 'read') {
                pageFlip.flip(target);
            } else {
                pageFlip.turnToPage(target);
                updateBookStateUI();
                playPaperSound();
                animateVisibleBars();
                const bookEl = document.getElementById('book');
                if (bookEl) {
                    const rect = bookEl.getBoundingClientRect();
                    spawnMagicBurst(rect.left + rect.width / 2, rect.top + rect.height / 2, '#f0d283', 20);
                }
            }
        } catch {
            pageFlip.turnToPage(target);
            updateBookStateUI();
        }
    } else {
        const pages = document.querySelectorAll('#book .page');
        pages[pageIdx]?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
}

function ribbonJump(pageIdx, burstColor) {
    goToPage(pageIdx);
    spawnMagicBurst(window.innerWidth / 2, window.innerHeight * 0.65, burstColor, 26);
}

// --- ONGLETS DÉGUSTATION / ACCORDS (SCOPÉS PAR PAGE CUVÉE) ---
function switchPageTab(btnEl, targetPanel) {
    const pageBody = btnEl.closest('.page-body');
    if (!pageBody) return;

    pageBody.querySelectorAll('.taste-tab').forEach(btn => {
        const active = btn === btnEl;
        btn.classList.toggle('active', active);
        btn.setAttribute('aria-selected', active ? 'true' : 'false');
    });

    pageBody.querySelectorAll('.taste-panel').forEach(panel => {
        panel.classList.toggle('active', panel.dataset.panel === targetPanel);
    });

    if (targetPanel === 'notes') {
        animateVisibleBars();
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

// --- MODALES CONTACT & CHARTE ---
function openContactModal() {
    const modal = document.getElementById('contact-modal');
    if (modal) modal.style.display = 'flex';
}
function closeContactModal() {
    const modal = document.getElementById('contact-modal');
    if (modal) modal.style.display = 'none';
}

function openLegalModal() {
    const modal = document.getElementById('legal-modal');
    if (modal) modal.style.display = 'flex';
}
function closeLegalModal() {
    const modal = document.getElementById('legal-modal');
    if (modal) modal.style.display = 'none';
}

function buildRavenText() {
    const name = (document.getElementById('raven-name')?.value || 'Un voyageur').trim();
    const cuvee = document.getElementById('raven-cuvee')?.value || 'Général';
    const msg = (document.getElementById('raven-msg')?.value || '').trim();
    return {
        subject: `[HydroNeal] Message de ${name} — ${cuvee}`,
        body: `Bonjour Neal,\n\nNom : ${name}\nCuvée : ${cuvee}\n\nMessage :\n${msg}\n\n— Envoyé depuis le Grimoire HydroNeal`
    };
}

function sendRaven(e) {
    e.preventDefault();
    const { subject, body } = buildRavenText();
    const mailtoUrl = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    window.location.href = mailtoUrl;
    showToast("Le corbeau s'envole vers votre messagerie !");
    spawnMagicBurst(window.innerWidth / 2, window.innerHeight / 2, '#f0d283', 28);
}

function copyRavenMessage() {
    const { subject, body } = buildRavenText();
    copyText(`À : ${CONTACT_EMAIL}\nObjet : ${subject}\n\n${body}`);
}

function copyEmail() {
    copyText(CONTACT_EMAIL);
}

// --- CLAVIER ---
function initKeyboard() {
    document.addEventListener('keydown', e => {
        const tag = document.activeElement?.tagName;
        if (e.key === 'Escape') {
            closeZoom();
            closeToc();
            closeContactModal();
            closeLegalModal();
            return;
        }
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
        if (e.key === 'ArrowRight') nextPage();
        if (e.key === 'ArrowLeft') prevPage();
    });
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
        display.classList.remove('forged');
        void display.offsetWidth;
        display.classList.add('forged');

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
    } catch {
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
    playChimeSound();
    spawnMagicBurst(window.innerWidth * 0.35, window.innerHeight * 0.5, '#f0d283', 20);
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
    const cruciblePage = document.getElementById('crucible-page');

    loader.style.display = 'block';
    status.textContent = "Transmutation en cours dans le creuset...";
    out.innerHTML = '';
    cruciblePage?.classList.add('transmuting');

    const prompt = `Agis comme un vieil alchimiste brasseur. L'utilisateur te donne l'ingrédient principal : "${rawIngredient}". Crée une recette d'élixir fermenté magique. 1. Donne un Nom Épique pour la recette. 2. Liste 3 à 5 ingrédients (mélange de fantastique et commun). 3. Décris l'effet magique en une phrase courte. Réponds UNIQUEMENT en JSON sous ce format : { "nom": "Nom de la Recette", "ingredients": ["Ingrédient 1", "Ingrédient 2", "Ingrédient 3"], "description": "Description de l'effet." }`;

    const result = await callBackend(prompt);
    loader.style.display = 'none';
    status.textContent = "";
    cruciblePage?.classList.remove('transmuting');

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
    playChimeSound();
    spawnMagicBurst(window.innerWidth * 0.65, window.innerHeight * 0.5, '#ffaa33', 28);
}

// --- AUDIO, SON DE PARCHEMIN & CARILLON ALCHIMIQUE ---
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
    if (btn) {
        btn.textContent = isPlaying ? '🔊' : '🔇';
        btn.classList.toggle('active', isPlaying);
    }
}

function enterSite(withSound = true) {
    const screen = document.getElementById('start-screen');
    if (screen) {
        screen.classList.add('entering');
        setTimeout(() => screen.remove(), 860);
    }

    spawnMagicBurst(window.innerWidth / 2, window.innerHeight / 2, '#f0d283', 38);

    if (withSound) {
        setAudioUI(true);
        playChimeSound();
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

function getAudioContext() {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return null;
    if (!audioCtx) audioCtx = new AudioContextClass();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    return audioCtx;
}

function playPaperSound() {
    if (!audioEnabled) return;
    try {
        const ctx = getAudioContext();
        if (!ctx) return;
        const duration = 0.16;
        const bufferSize = Math.floor(ctx.sampleRate * duration);
        const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
            const env = Math.sin((i / bufferSize) * Math.PI);
            data[i] = (Math.random() * 2 - 1) * env * 0.18;
        }
        const noise = ctx.createBufferSource();
        noise.buffer = buffer;

        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.value = 1050;
        filter.Q.value = 1.1;

        const gain = ctx.createGain();
        gain.gain.value = 0.24;

        noise.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        noise.start();
    } catch {}
}

function playChimeSound() {
    if (!audioEnabled) return;
    try {
        const ctx = getAudioContext();
        if (!ctx) return;
        const now = ctx.currentTime;
        [523.25, 659.25, 783.99].forEach((freq, idx) => {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(freq, now + idx * 0.06);
            gain.gain.setValueAtTime(0.0001, now + idx * 0.06);
            gain.gain.exponentialRampToValueAtTime(0.06, now + idx * 0.06 + 0.03);
            gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.06 + 0.55);
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(now + idx * 0.06);
            osc.stop(now + idx * 0.06 + 0.6);
        });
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
    toastTimer = setTimeout(() => toast.classList.remove('show'), 2500);
}

// Exposition globale
window.enterSite = enterSite;
window.toggleAudio = toggleAudio;
window.toggle3DMode = toggle3DMode;
window.zoomImage = zoomImage;
window.closeZoom = closeZoom;
window.openToc = openToc;
window.closeToc = closeToc;
window.openContactModal = openContactModal;
window.closeContactModal = closeContactModal;
window.openLegalModal = openLegalModal;
window.closeLegalModal = closeLegalModal;
window.sendRaven = sendRaven;
window.copyRavenMessage = copyRavenMessage;
window.copyEmail = copyEmail;
window.prevPage = prevPage;
window.nextPage = nextPage;
window.goToPage = goToPage;
window.ribbonJump = ribbonJump;
window.switchPageTab = switchPageTab;
window.generateRumor = generateRumor;
window.generateLegend = generateLegend;
window.pickIngredient = pickIngredient;
window.copyRunes = copyRunes;
