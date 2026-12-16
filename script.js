/* ==========================================================================
   HYDRONEAL — MOTEUR INTERACTIF v6
   (Pages dynamiques data.js, 3D dynamique, Oracle, Cave, Carnet, QA-safe)
   ========================================================================== */

const DATA = window.HYDRONEAL_DATA || {
    siteUrl: "https://www.hydroneal.ca/",
    contactEmail: "contact@hydroneal.ca",
    backendUrl: "https://backend-hydroneal.onrender.com/generate",
    recipes: [],
    cellarExperiments: [],
    oracleQuestions: [],
    fallbackRumors: [],
    meuteTitles: [],
    defaultGuestbookEntries: []
};

const BACKEND_TIMEOUT_MS = 12000;
const TYPING_SPEED = 22;
const GUESTBOOK_KEY = "hydroneal_guestbook_v6";

let pageFlip = null;
let scWidget = null;
let audioEnabled = false;
let audioCtx = null;
let is3DEnabled = true;
let isDraggingPage = false;
let lastRumorIdx = -1;
let pageIndexMap = {}; // section/recipeId -> pageIndex
let chaptersList = [];
const activeTypeTimers = {};

// État de l'Oracle (3 questions)
const oracleState = { step: 0, answers: [] };

// État du Carnet de Dégustation
let currentRating = 5;
let currentCellarFilter = "all";

// Inclinaison 3D lissée
const tiltState = { targetX: 2.5, targetY: 0, curX: 2.5, curY: 0, glowX: 50, glowY: 32 };

// --- INITIALISATION ---
const LIGHT_MODE_KEY = "hydroneal_light_mode_v8";
const LIGHT_MODES = [
    { id: "candles", icon: "🕯️", label: "Chandelles d'Alchimiste" },
    { id: "lanterns", icon: "🏮", label: "Lanternes Boréales" },
    { id: "braziers", icon: "🔥", label: "Braseros Runiques" },
    { id: "moonlight", icon: "🌙", label: "Clair de Lune Boréal" }
];
let currentLightModeIdx = 0;
let isFocusMode = false;
let isZoomLensActive = false;
let currentPairingFilter = "all";
let fireCrackleNodes = null;

document.addEventListener("DOMContentLoaded", () => {
    buildDynamicBookContent();
    initBook();
    initMagicCanvas();
    initFirelightEngine();
    init3DParallax();
    initLabel3DTilt();
    initDelegatedEvents();
    initToc();
    initCellar();
    initOracle();
    initGuestbook();
    initServiceGuide();
    initRunes();
    initInputs();
    initKeyboard();
    initSoundCloud();
    initZoomMagnifier();
    initDeskStardustTrail();
    initFixtureKeyboard();
    initTocSearch();
    initCompareModal();
    initResumeBookmark();
    registerOfflineSW();
    preloadKeyAssetsIdle();
    initCursorTorchLight();
    initCard3DTilt();
    initMobileGyroTilt();
    handleInitialHash();
    window.addEventListener("hashchange", handleInitialHash);
});

// --- UTILITAIRE ROMAIN ---
function toRoman(num) {
    if (num <= 0) return "—";
    const pairs = [
        [100, "C"], [90, "XC"], [50, "L"], [40, "XL"],
        [10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"]
    ];
    let n = num;
    let out = "";
    for (const [val, sym] of pairs) {
        while (n >= val) { out += sym; n -= val; }
    }
    return out;
}

// ==========================================================================
// 1. CONSTRUCTION DYNAMIQUE DES CUVÉES, INDEX, FOOTER & NUMÉROTATION
// ==========================================================================
function buildDynamicBookContent() {
    const bookEl = document.getElementById("book");
    const anchor = document.getElementById("dynamic-recipes-anchor");
    const recipes = DATA.recipes || [];

    // 1. Mettre à jour le libellé d'édition
    const editionLabel = document.getElementById("edition-label");
    if (editionLabel) {
        editionLabel.textContent = `Grimoire Complet — ${recipes.length} Cuvées`;
    }

    // 2. Injecter les pages cuvées à l'emplacement de l'ancre
    if (bookEl && anchor) {
        const frag = document.createDocumentFragment();

        recipes.forEach((recipe, idx) => {
            const pageDiv = document.createElement("div");
            pageDiv.className = "page recipe-page";
            pageDiv.dataset.section = recipe.id;
            pageDiv.dataset.recipeId = recipe.id;
            pageDiv.dataset.tocTitle = `${recipe.icon} ${recipe.name} (${recipe.abv.split(" ")[0]})`;

            const contentDiv = document.createElement("div");
            contentDiv.className = "page-content recipe-themed";
            contentDiv.style.setProperty("--elixir-accent", recipe.color);
            contentDiv.style.setProperty("--elixir-soft", recipe.colorSoft);

            const bodyDiv = document.createElement("div");
            bodyDiv.className = "page-body";

            // Kicker + Titre
            const kicker = document.createElement("div");
            kicker.className = "recipe-kicker";
            kicker.textContent = `Cuvée ${idx + 1} / ${recipes.length}`;

            const h2 = document.createElement("h2");
            h2.className = "recipe-heading";
            h2.textContent = recipe.name;

            // Étiquettes Face & Dos
            const labelsRow = document.createElement("div");
            labelsRow.className = "labels-row";

            const makeLabelFrame = (src, sideLabel) => {
                const frame = document.createElement("div");
                frame.className = "label-frame interactive-el zoomable";
                frame.dataset.zoomSrc = src;
                frame.dataset.zoomCaption = `Étiquette ${sideLabel} — ${recipe.name} (${recipe.abv} • ${recipe.vol})`;

                const img = document.createElement("img");
                img.src = src;
                img.alt = `Étiquette ${sideLabel} — ${recipe.name}`;
                img.className = "label-img";
                img.loading = "lazy";
                img.decoding = "async";

                const badge = document.createElement("span");
                badge.className = "zoom-badge";
                badge.textContent = `🔍 ${sideLabel}`;

                frame.append(img, badge);
                return frame;
            };

            labelsRow.append(
                makeLabelFrame(recipe.frontImg, "Face"),
                makeLabelFrame(recipe.backImg, "Dos")
            );

            // Sous-titre, badge ABV & bouton Bouteille Grolsch 3D
            const headerDiv = document.createElement("div");
            headerDiv.className = "cuvee-header";
            const subP = document.createElement("p");
            subP.className = "cuvee-subtitle";
            subP.textContent = `${recipe.icon} ${recipe.subtitle}`;

            const metaRow = document.createElement("div");
            metaRow.className = "cuvee-meta-row";

            const metaSpan = document.createElement("span");
            metaSpan.className = "cuvee-badge";
            metaSpan.textContent = `${recipe.abv} • ${recipe.vol}`;

            const btn3d = document.createElement("button");
            btn3d.type = "button";
            btn3d.className = "bottle-3d-trigger interactive-el wax-trigger";
            btn3d.dataset.bottle3d = recipe.id;
            btn3d.title = `Examiner ${recipe.name} sur une bouteille Grolsch 3D à 360°`;
            btn3d.textContent = "🍾 Bouteille 3D";

            metaRow.append(metaSpan, btn3d);
            headerDiv.append(subP, metaRow);

            // Onglets Dégustation / Accords
            const tabsDiv = document.createElement("div");
            tabsDiv.className = "taste-tabs interactive-el";
            tabsDiv.setAttribute("role", "tablist");

            const btnNotes = document.createElement("button");
            btnNotes.type = "button";
            btnNotes.className = "taste-tab active";
            btnNotes.dataset.tabTarget = "notes";
            btnNotes.setAttribute("role", "tab");
            btnNotes.setAttribute("aria-selected", "true");
            btnNotes.textContent = "Dégustation";

            const btnPairings = document.createElement("button");
            btnPairings.type = "button";
            btnPairings.className = "taste-tab";
            btnPairings.dataset.tabTarget = "pairings";
            btnPairings.setAttribute("role", "tab");
            btnPairings.setAttribute("aria-selected", "false");
            btnPairings.textContent = "Accords & Alchimie";

            tabsDiv.append(btnNotes, btnPairings);

            // Panel Notes + Stats
            const panelNotes = document.createElement("div");
            panelNotes.className = "taste-panel active";
            panelNotes.dataset.panel = "notes";

            const ulNotes = document.createElement("ul");
            ulNotes.className = "flavor-list";
            recipe.tasting.forEach(t => {
                const li = document.createElement("li");
                const sp = document.createElement("span");
                sp.className = "tag";
                sp.textContent = t.tag + " ";
                li.append(sp, document.createTextNode(t.text));
                ulNotes.appendChild(li);
            });

            const statsDiv = document.createElement("div");
            statsDiv.className = "stat-bars";
            recipe.stats.forEach(s => {
                const row = document.createElement("div");
                row.className = "stat-row";
                const lbl = document.createElement("span");
                lbl.textContent = s.label;
                const track = document.createElement("div");
                track.className = "stat-track";
                const fill = document.createElement("div");
                fill.className = "stat-fill";
                fill.dataset.width = `${s.value}%`;
                fill.style.width = `${s.value}%`;
                track.appendChild(fill);
                row.append(lbl, track);
                statsDiv.appendChild(row);
            });
            panelNotes.append(ulNotes, statsDiv);

            // Panel Accords
            const panelPairings = document.createElement("div");
            panelPairings.className = "taste-panel";
            panelPairings.dataset.panel = "pairings";

            const ulPairings = document.createElement("ul");
            ulPairings.className = "flavor-list";
            recipe.pairings.forEach(p => {
                const li = document.createElement("li");
                const sp = document.createElement("span");
                sp.className = "tag";
                sp.textContent = p.tag + " ";
                li.append(sp, document.createTextNode(p.text));
                ulPairings.appendChild(li);
            });

            const qP = document.createElement("p");
            qP.className = "taste-quote";
            qP.textContent = recipe.quote;
            panelPairings.append(ulPairings, qP);

            bodyDiv.append(kicker, h2, labelsRow, headerDiv, tabsDiv, panelNotes, panelPairings);

            // Footer de page (aligné automatiquement gauche/droite ensuite)
            const footerBar = document.createElement("div");
            footerBar.className = "page-footer-bar";
            const sealImg = document.createElement("img");
            sealImg.src = recipe.sealImg || "images/seals/icone-loup.webp";
            sealImg.alt = "Sceau";
            sealImg.className = "corner-seal";
            sealImg.loading = "lazy";
            sealImg.decoding = "async";
            const numSpan = document.createElement("span");
            numSpan.className = "page-num";
            footerBar.append(sealImg, numSpan);

            contentDiv.append(bodyDiv, footerBar);
            pageDiv.appendChild(contentDiv);
            frag.appendChild(pageDiv);
        });

        anchor.replaceWith(frag);

        // Si le nombre total de pages est impair (ex: 7 cuvées), insérer une page de notes avant la couverture arrière
        const allPagesNow = bookEl.querySelectorAll(":scope > .page");
        if (allPagesNow.length % 2 !== 0) {
            const backCover = bookEl.querySelector(".page--cover-back");
            const spacer = document.createElement("div");
            spacer.className = "page";
            spacer.dataset.section = "notes-alchimiste";
            spacer.dataset.tocTitle = "Notes de l'Alchimiste";
            spacer.innerHTML = `
                <div class="page-content">
                    <div class="page-body inside-cover-body">
                        <h2>Notes de l'Alchimiste</h2>
                        <div class="divider">~ ❦ ~</div>
                        <p class="subtitle-note">« Une page encore vierge attend la prochaine fermentation secrète... »</p>
                    </div>
                    <div class="page-footer-bar">
                        <img src="images/seals/icone-alchimie.webp" alt="Sceau Alchimie" class="corner-seal" loading="lazy" decoding="async">
                        <span class="page-num"></span>
                    </div>
                </div>`;
            if (backCover) bookEl.insertBefore(spacer, backCover);
            else bookEl.appendChild(spacer);
        }
    }

    // 3. Indexer TOUTES les pages, appliquer page--left / page--right & chiffres romains
    pageIndexMap = {};
    chaptersList = [];
    const finalPages = Array.from(document.querySelectorAll("#book > .page"));

    finalPages.forEach((p, idx) => {
        const section = p.dataset.section;
        if (section) pageIndexMap[section] = idx;

        const isFront = p.classList.contains("page--cover-front");
        const isBack = p.classList.contains("page--cover-back");

        if (!isFront && !isBack) {
            p.classList.remove("page--left", "page--right");
            p.classList.add(idx % 2 === 1 ? "page--left" : "page--right");

            const numEl = p.querySelector(".page-num");
            if (numEl) numEl.textContent = toRoman(idx);
        }

        const tocTitle = p.dataset.tocTitle;
        if (tocTitle) {
            chaptersList.push({
                title: tocTitle,
                page: idx,
                roman: isFront ? "—" : toRoman(idx)
            });
        }
    });

    // 4. Remplir la grille d'Index des Cuvées (Page IV)
    const indexGrid = document.getElementById("elixir-index-grid");
    if (indexGrid) {
        indexGrid.innerHTML = "";
        recipes.forEach(r => {
            const pIdx = pageIndexMap[r.id];
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "elixir-index-card interactive-el wax-trigger";
            btn.style.setProperty("--card-color", r.color);
            btn.dataset.jumpSection = r.id;

            const thumb = document.createElement("img");
            thumb.src = r.frontImg;
            thumb.alt = r.name;
            thumb.className = "index-thumb";
            thumb.loading = "lazy";
            thumb.decoding = "async";

            const info = document.createElement("div");
            info.className = "index-card-info";

            const nm = document.createElement("span");
            nm.className = "index-card-name";
            nm.textContent = `${r.icon} ${r.name}`;

            const sb = document.createElement("span");
            sb.className = "index-card-sub";
            sb.textContent = r.subtitle;

            const mt = document.createElement("span");
            mt.className = "index-card-meta";
            mt.textContent = `${r.abv} • Page ${toRoman(pIdx)}`;

            info.append(nm, sb, mt);
            btn.append(thumb, info);
            indexGrid.appendChild(btn);
        });
    }

    // 5. Remplir les listes de cuvées dans le Footer, Contact & Carnet
    const footerCol = document.getElementById("footer-recipes-col");
    if (footerCol) {
        footerCol.innerHTML = "";
        recipes.forEach(r => {
            const b = document.createElement("button");
            b.type = "button";
            b.className = "footer-link";
            b.dataset.jumpSection = r.id;
            b.textContent = `${r.icon} ${r.name} (${r.abv.split(" ")[0]})`;
            footerCol.appendChild(b);
        });
    }

    const ravenSelect = document.getElementById("raven-cuvee");
    if (ravenSelect) {
        ravenSelect.innerHTML = "";
        const optGen = document.createElement("option");
        optGen.value = "Général / Dégustation";
        optGen.textContent = "Général / Dégustation";
        ravenSelect.appendChild(optGen);
        recipes.forEach(r => {
            const opt = document.createElement("option");
            opt.value = `${r.name} (${r.abv.split(" ")[0]})`;
            opt.textContent = `${r.icon} ${r.name} (${r.abv.split(" ")[0]})`;
            ravenSelect.appendChild(opt);
        });
    }

    const gbSelect = document.getElementById("gb-recipe");
    if (gbSelect) {
        gbSelect.innerHTML = "";
        recipes.forEach(r => {
            const opt = document.createElement("option");
            opt.value = r.id;
            opt.textContent = `${r.icon} ${r.shortName}`;
            gbSelect.appendChild(opt);
        });
    }
}

// ==========================================================================
// 2. MOTEUR DE PARTICULES CANVAS 2D (60 FPS + AUTO-PAUSE)
// ==========================================================================
const particles = [];
let magicCanvas = null;
let magicCtx = null;
let canvasRaf = null;
let canvasPaused = false;

function initMagicCanvas() {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    magicCanvas = document.getElementById("magic-canvas");
    if (!magicCanvas) return;
    magicCtx = magicCanvas.getContext("2d");
    if (!magicCtx) return;

    function resize() {
        magicCanvas.width = window.innerWidth;
        magicCanvas.height = window.innerHeight;
    }
    resize();
    window.addEventListener("resize", resize);

    const baseCount = window.innerWidth < 768 ? 18 : 42;
    for (let i = 0; i < baseCount; i++) {
        particles.push(createAmbientMote(true));
    }
    const runeCount = window.innerWidth < 768 ? 4 : 9;
    for (let i = 0; i < runeCount; i++) {
        particles.push(createFloatingRune(true));
    }

    document.addEventListener("visibilitychange", () => {
        canvasPaused = document.hidden;
        if (!canvasPaused && !canvasRaf) {
            canvasRaf = requestAnimationFrame(tickParticles);
        }
    });

    canvasRaf = requestAnimationFrame(tickParticles);
}

function createAmbientMote(randomY = false) {
    const modeId = LIGHT_MODES[currentLightModeIdx]?.id || "candles";
    const W = magicCanvas?.width || window.innerWidth;
    const H = magicCanvas?.height || window.innerHeight;
    if (modeId === "moonlight") {
        // Poussière boréale / micro-flocons argentés descendant doucement
        return {
            kind: "ambient",
            x: Math.random() * W,
            y: randomY ? Math.random() * H : -10,
            vx: (Math.random() - 0.5) * 0.42,
            vy: Math.random() * 0.42 + 0.16,
            r: Math.random() * 2.0 + 0.8,
            alpha: Math.random() * 0.52 + 0.22,
            phase: Math.random() * Math.PI * 2,
            color: Math.random() < 0.45 ? "#c8f1ff" : "#7ad4ff"
        };
    }
    const isBrazier = modeId === "braziers";
    const isEmber = Math.random() < (isBrazier ? 0.68 : 0.35);
    return {
        kind: "ambient",
        x: Math.random() * W,
        y: randomY ? Math.random() * H : H + 12,
        vx: (Math.random() - 0.5) * (isBrazier ? 0.52 : 0.34),
        vy: -(Math.random() * (isBrazier ? 0.85 : 0.44) + (isBrazier ? 0.28 : 0.16)),
        r: isEmber ? (Math.random() * 2.2 + 1.1) : (Math.random() * 1.7 + 0.7),
        alpha: Math.random() * 0.50 + 0.22,
        phase: Math.random() * Math.PI * 2,
        color: isEmber ? (isBrazier ? "#ff7a1c" : "#ff9d2e") : "#f2d488"
    };
}

const MAX_PARTICLES = 135;

function spawnMagicBurst(x, y, color = "#f0d283", count = 22) {
    if (!magicCanvas || canvasPaused) return;
    if (particles.length > MAX_PARTICLES) {
        particles.splice(42, particles.length - MAX_PARTICLES);
    }
    const cx = typeof x === "number" ? x : magicCanvas.width / 2;
    const cy = typeof y === "number" ? y : magicCanvas.height / 2;
    for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
        const speed = Math.random() * 3.2 + 1.1;
        particles.push({
            kind: "burst",
            x: cx,
            y: cy,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed - 0.5,
            r: Math.random() * 2.4 + 1.1,
            alpha: 1,
            decay: Math.random() * 0.024 + 0.016,
            color: i % 3 === 0 ? "#fff6d6" : color
        });
    }
}

function spawnWaxStamp(x, y) {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const layer = document.getElementById("wax-fx-layer");
    if (!layer) return;
    const ring = document.createElement("span");
    ring.className = "wax-stamp-ring";
    ring.style.left = `${x}px`;
    ring.style.top = `${y}px`;
    layer.appendChild(ring);
    setTimeout(() => ring.remove(), 600);
}

function tickParticles() {
    if (canvasPaused || !magicCtx || !magicCanvas) {
        canvasRaf = null;
        return;
    }
    magicCtx.clearRect(0, 0, magicCanvas.width, magicCanvas.height);

    for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        if (p.kind === "rune") {
            p.phase += 0.012;
            p.x += p.vx + Math.sin(p.phase) * 0.22;
            p.y += p.vy;
            if (p.y < -36 || p.y > magicCanvas.height + 36) {
                particles[i] = createFloatingRune(false);
                continue;
            }
            const glow = p.alpha * (0.55 + 0.45 * Math.sin(p.phase * 1.4));
            magicCtx.save();
            magicCtx.globalAlpha = glow;
            magicCtx.fillStyle = p.color;
            magicCtx.font = `${p.size}px 'Noto Sans Runic', serif`;
            magicCtx.translate(p.x, p.y);
            magicCtx.rotate(Math.sin(p.phase * 0.7) * 0.14);
            magicCtx.fillText(p.glyph, 0, 0);
            magicCtx.restore();
        } else if (p.kind === "ambient") {
            p.phase += 0.02;
            p.x += p.vx + Math.sin(p.phase) * 0.2;
            p.y += p.vy;
            if (p.y < -18 || p.y > magicCanvas.height + 18) {
                particles[i] = createAmbientMote(false);
                continue;
            }
            const flicker = p.alpha * (0.65 + 0.35 * Math.sin(p.phase * 1.8));
            magicCtx.globalAlpha = flicker;
            magicCtx.fillStyle = p.color;
            magicCtx.beginPath();
            magicCtx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
            magicCtx.fill();
        } else {
            p.x += p.vx;
            p.y += p.vy;
            p.vx *= 0.95;
            p.vy = p.vy * 0.95 + 0.03;
            p.alpha -= p.decay;
            if (p.alpha <= 0) {
                particles.splice(i, 1);
                continue;
            }
            magicCtx.globalAlpha = Math.max(0, p.alpha);
            magicCtx.fillStyle = p.color;
            magicCtx.beginPath();
            magicCtx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
            magicCtx.fill();
        }
    }

    magicCtx.globalAlpha = 1;
    canvasRaf = requestAnimationFrame(tickParticles);
}

// ==========================================================================
// 3. PARALLAXE 3D DU GRIMOIRE & RELIEF 3D SUR LES ÉTIQUETTES
// ==========================================================================
function init3DParallax() {
    const rig = document.getElementById("book-3d-rig");
    const spec = document.getElementById("book-specular");
    if (!rig) return;

    const isTouch = window.matchMedia("(pointer: coarse)").matches;
    if (isTouch || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        is3DEnabled = false;
        const btn = document.getElementById("toggle-3d-btn");
        if (btn) btn.classList.remove("active");
        return;
    }

    let tiltRafId = null;

    function wakeTilt() {
        if (!tiltRafId && !document.hidden) {
            tiltRafId = requestAnimationFrame(animateTilt);
        }
    }

    document.addEventListener("mousemove", e => {
        if (!is3DEnabled || isDraggingPage || document.body.classList.contains("modal-open")) return;
        const nx = (e.clientX / window.innerWidth) * 2 - 1;
        const ny = (e.clientY / window.innerHeight) * 2 - 1;
        tiltState.targetY = nx * 4.8;
        tiltState.targetX = 2.2 - ny * 3.0;
        tiltState.glowX = 50 + nx * 32;
        tiltState.glowY = 38 + ny * 28;
        wakeTilt();
    }, { passive: true });

    document.addEventListener("mouseleave", () => {
        tiltState.targetX = 2.2;
        tiltState.targetY = 0;
        tiltState.glowX = 50;
        tiltState.glowY = 32;
        wakeTilt();
    });

    function animateTilt() {
        tiltRafId = null;
        if (document.hidden) return;
        const paused = !is3DEnabled || isDraggingPage || document.body.classList.contains("modal-open");
        const destX = paused ? 0 : tiltState.targetX;
        const destY = paused ? 0 : tiltState.targetY;
        const dx = destX - tiltState.curX;
        const dy = destY - tiltState.curY;
        tiltState.curX += dx * 0.1;
        tiltState.curY += dy * 0.1;

        rig.style.setProperty("--tilt-x", `${tiltState.curX.toFixed(2)}deg`);
        rig.style.setProperty("--tilt-y", `${tiltState.curY.toFixed(2)}deg`);
        rig.style.setProperty("--tilt-shadow-x", `${(-tiltState.curY * 4.2).toFixed(1)}px`);
        rig.style.setProperty("--tilt-shadow-y", `${(tiltState.curX * 0.022).toFixed(3)}`);
        if (spec) {
            spec.style.setProperty("--glow-x", `${tiltState.glowX.toFixed(1)}%`);
            spec.style.setProperty("--glow-y", `${tiltState.glowY.toFixed(1)}%`);
        }

        if (Math.abs(dx) > 0.015 || Math.abs(dy) > 0.015) {
            tiltRafId = requestAnimationFrame(animateTilt);
        } else {
            tiltState.curX = destX;
            tiltState.curY = destY;
        }
    }
    tiltState.wake = wakeTilt;
    wakeTilt();
}

function initLabel3DTilt() {
    if (window.matchMedia("(pointer: coarse)").matches) return;
    document.querySelectorAll(".label-frame").forEach(frame => {
        frame.addEventListener("mousemove", e => {
            const rect = frame.getBoundingClientRect();
            const px = (e.clientX - rect.left) / rect.width - 0.5;
            const py = (e.clientY - rect.top) / rect.height - 0.5;
            frame.style.setProperty("--lx", `${(-py * 11).toFixed(1)}deg`);
            frame.style.setProperty("--ly", `${(px * 13).toFixed(1)}deg`);
        }, { passive: true });
        frame.addEventListener("mouseleave", () => {
            frame.style.setProperty("--lx", "0deg");
            frame.style.setProperty("--ly", "0deg");
        });
    });
}

function toggle3DMode() {
    is3DEnabled = !is3DEnabled;
    const btn = document.getElementById("toggle-3d-btn");
    if (btn) btn.classList.toggle("active", is3DEnabled);
    tiltState.wake?.();
    showToast(is3DEnabled ? "Effet 3D interactif activé" : "Effet 3D mis en pause");
}

// ==========================================================================
// 4. LIVRE St.PageFlip + ÉPAISSEUR DYNAMIQUE DES PILES DE PAGES
// ==========================================================================
function initBook() {
    const bookEl = document.getElementById("book");
    if (!bookEl) return;

    try {
        if (typeof St === "undefined" || !St.PageFlip) {
            throw new Error("Librairie PageFlip indisponible");
        }

        pageFlip = new St.PageFlip(bookEl, {
            width: 480,
            height: 700,
            size: "stretch",
            minWidth: 300,
            maxWidth: 540,
            minHeight: 460,
            maxHeight: 760,
            drawShadow: true,
            maxShadowOpacity: 0.68,
            showCover: true,
            showPageCorners: true,
            usePortrait: true,
            flippingTime: 820,
            mobileScrollSupport: false
        });

        pageFlip.loadFromHTML(document.querySelectorAll("#book > .page"));
        document.body.classList.remove("fallback-mode");

        let lastFlippedIdx = 0;
        pageFlip.on("flip", () => {
            const nowIdx = pageFlip.getCurrentPageIndex();
            const dir = nowIdx >= lastFlippedIdx ? "next" : "prev";
            lastFlippedIdx = nowIdx;
            updateBookStateUI();
            playPaperSound();
            triggerHaptic(10);
            gustFlamesFromFlip();
            triggerFlipSheen(dir);
            pulseDeskCircle();
            triggerPageReveal();
            animateVisibleBars();
            const rect = bookEl.getBoundingClientRect();
            spawnMagicBurst(rect.left + rect.width / 2, rect.top + rect.height * 0.45, "#e8c878", 14);
        });

        pageFlip.on("changeState", e => {
            isDraggingPage = (e.data === "user_fold" || e.data === "flipping");
        });

        updateBookStateUI();
        let stackSyncTimer = null;
        const scheduleStackSync = () => {
            if (stackSyncTimer) clearTimeout(stackSyncTimer);
            stackSyncTimer = setTimeout(() => {
                stackSyncTimer = null;
                syncStackGeometry();
            }, 90);
        };
        setTimeout(syncStackGeometry, 180);
        window.addEventListener("resize", scheduleStackSync, { passive: true });
        window.addEventListener("orientationchange", () => setTimeout(syncStackGeometry, 260));
        if (typeof ResizeObserver !== "undefined") {
            new ResizeObserver(scheduleStackSync).observe(bookEl);
        }
        protectInteractiveElements();
        requestAnimationFrame(() => document.body.classList.add("book-ready"));

    } catch (err) {
        console.warn("Passage en mode parchemin (fallback) :", err);
        document.body.classList.add("fallback-mode");
        document.body.classList.add("book-ready");
    }
}

function syncStackGeometry() {
    const bookEl = document.getElementById("book");
    const shell = document.getElementById("book-3d-shell");
    if (!bookEl || !shell) return;
    const w = bookEl.getBoundingClientRect().width;
    if (w > 100) {
        shell.style.setProperty("--book-half-w", `${Math.round(w / 2)}px`);
    }
    const isPortrait = pageFlip
        ? (pageFlip.getOrientation?.() === "portrait")
        : (window.innerWidth <= 900);
    document.body.classList.toggle("book-portrait", isPortrait);
    updateScrollFadeHints();
}

function updateScrollFadeHints() {
    document.querySelectorAll("#book .page-body").forEach(pb => {
        const hasMore = (pb.scrollHeight - pb.clientHeight - pb.scrollTop) > 10;
        pb.classList.toggle("has-scroll-more", hasMore);
    });
}

function updateBookStateUI() {
    if (!pageFlip) return;
    const current = pageFlip.getCurrentPageIndex();
    const total = pageFlip.getPageCount();
    const indicator = document.getElementById("page-indicator");
    const prevBtn = document.getElementById("prev-btn");
    const nextBtn = document.getElementById("next-btn");
    const rig = document.getElementById("book-3d-rig");
    const shell = document.getElementById("book-3d-shell");

    if (prevBtn) prevBtn.disabled = current <= 0;
    if (nextBtn) nextBtn.disabled = current >= total - 1;

    if (rig) {
        rig.classList.toggle("is-closed-front", current === 0);
        rig.classList.toggle("is-closed-back", current >= total - 1);
        rig.classList.toggle("is-open", current > 0 && current < total - 1);
    }

    // Épaisseur dynamique des piles gauche / droite selon l'avancement dans le livre
    if (shell && total > 2) {
        const progress = Math.max(0, Math.min(1, current / (total - 1)));
        const minStack = 4;
        const maxStack = 20;
        const leftPx = Math.round(minStack + progress * (maxStack - minStack));
        const rightPx = Math.round(maxStack - progress * (maxStack - minStack));
        shell.style.setProperty("--stack-left", `${leftPx}px`);
        shell.style.setProperty("--stack-right", `${rightPx}px`);
        syncStackGeometry();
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

    // Mettre à jour la barre de progression et la fiole d'élixir réactive sur l'établi
    const pFill = document.getElementById("grimoire-progress-fill");
    const pLabel = document.getElementById("grimoire-progress-label");
    if (pFill && total > 1) {
        const pct = Math.max(4, Math.round((current / (total - 1)) * 100));
        pFill.style.width = `${pct}%`;
    }
    if (pLabel) {
        const activeCh = chaptersList.slice().reverse().find(ch => ch.page <= current);
        pLabel.textContent = activeCh ? `${activeCh.title}  •  ${Math.round((current / Math.max(1, total - 1)) * 100)}%` : "Couverture";
    }
    syncDeskPhial(current);
    saveLastReadPage(current);
}

function triggerPageReveal() {
    if (!pageFlip) return;
    const current = pageFlip.getCurrentPageIndex();
    const pages = document.querySelectorAll("#book > .page");
    pages.forEach(p => p.classList.remove("page-reveal"));

    const toReveal = [pages[current], pages[current + 1]].filter(Boolean);
    toReveal.forEach(p => {
        void p.offsetWidth;
        p.classList.add("page-reveal");
    });
}

function protectInteractiveElements() {
    const bookEl = document.getElementById("book");
    if (!bookEl) return;
    const selector = ".interactive-el, .zoomable, input, textarea, select, button, a, label";
    const stopEvents = ["mousedown", "mouseup", "pointerdown", "pointerup", "touchstart", "touchend"];

    stopEvents.forEach(evt => {
        bookEl.addEventListener(evt, e => {
            if (e.target && e.target.closest(selector)) {
                e.stopPropagation();
            }
        }, true);
    });
    bookEl.addEventListener("click", e => {
        if (e.target && e.target.closest(selector)) {
            e.stopPropagation();
        }
    }, false);

    // Sur mobile : permettre le défilement vertical naturel dans .page-body sans déclencher de flip involontaire
    let touchOriginX = 0;
    let touchOriginY = 0;
    let verticalLock = false;
    bookEl.addEventListener("touchstart", e => {
        const pb = e.target?.closest(".page-body");
        if (!pb || pb.scrollHeight <= pb.clientHeight + 6) {
            verticalLock = false;
            return;
        }
        const t = e.touches[0];
        if (!t) return;
        touchOriginX = t.clientX;
        touchOriginY = t.clientY;
        verticalLock = false;
    }, { capture: true, passive: true });

    bookEl.addEventListener("touchmove", e => {
        const pb = e.target?.closest(".page-body");
        if (!pb || pb.scrollHeight <= pb.clientHeight + 6) return;
        const t = e.touches[0];
        if (!t) return;
        const dx = Math.abs(t.clientX - touchOriginX);
        const dy = Math.abs(t.clientY - touchOriginY);
        if (!verticalLock && dy > 7 && dy > dx * 1.15) {
            verticalLock = true;
        }
        if (verticalLock) {
            e.stopPropagation();
        }
    }, { capture: true, passive: true });

    bookEl.querySelectorAll(".page-body").forEach(pb => {
        pb.addEventListener("scroll", () => {
            const hasMore = (pb.scrollHeight - pb.clientHeight - pb.scrollTop) > 10;
            pb.classList.toggle("has-scroll-more", hasMore);
        }, { passive: true });
    });
}

function animateVisibleBars() {
    document.querySelectorAll(".stat-fill[data-width]").forEach(bar => {
        const target = bar.getAttribute("data-width");
        bar.style.transition = "none";
        bar.style.width = "0%";
        requestAnimationFrame(() => {
            requestAnimationFrame(() => {
                bar.style.transition = "width 0.72s cubic-bezier(0.22, 1, 0.36, 1)";
                bar.style.width = target;
            });
        });
    });
}

function prevPage() { if (pageFlip) pageFlip.flipPrev(); }
function nextPage() { if (pageFlip) pageFlip.flipNext(); }

function goToSection(sectionKey) {
    if (typeof pageIndexMap[sectionKey] === "number") {
        goToPage(pageIndexMap[sectionKey]);
    }
}

function goToPage(pageIdx) {
    closeToc();
    closeContactModal();
    closeLegalModal();
    closeZoom();
    closeBottle3D();
    closeQrModal();
    closeCompareModal();

    const startScreen = document.getElementById("start-screen");
    if (startScreen) startScreen.remove();

    const stage = document.getElementById("book-stage");
    if (stage) {
        stage.scrollIntoView({ behavior: "smooth", block: "center" });
    }

    if (pageFlip) {
        const total = pageFlip.getPageCount();
        const target = Math.max(0, Math.min(pageIdx, total - 1));
        const current = pageFlip.getCurrentPageIndex();

        if (current === target) {
            triggerPageReveal();
            animateVisibleBars();
            return;
        }

        try {
            if (Math.abs(target - current) <= 2 && pageFlip.getState() === "read") {
                pageFlip.flip(target);
            } else {
                pageFlip.turnToPage(target);
                updateBookStateUI();
                playPaperSound();
                triggerPageReveal();
                animateVisibleBars();
                const bookEl = document.getElementById("book");
                if (bookEl) {
                    const rect = bookEl.getBoundingClientRect();
                    spawnMagicBurst(rect.left + rect.width / 2, rect.top + rect.height / 2, "#f0d283", 18);
                }
            }
        } catch {
            pageFlip.turnToPage(target);
            updateBookStateUI();
        }
    } else {
        const pages = document.querySelectorAll("#book > .page");
        pages[pageIdx]?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
}

// Lien direct par hash URL (ex: https://www.hydroneal.ca/#sarrasin ou #oracle)
function handleInitialHash() {
    const raw = (window.location.hash || "").replace(/^#/, "").trim().toLowerCase();
    if (!raw || raw === "book") return;
    if (typeof pageIndexMap[raw] === "number") {
        setTimeout(() => goToPage(pageIndexMap[raw]), 120);
    }
}

// ==========================================================================
// 5. DÉLÉGATION D'ÉVÉNEMENTS PROPRE (ZERO APOSTROPHE EN ONCLICK)
// ==========================================================================
function initDelegatedEvents() {
    document.addEventListener("click", e => {
        // Effet sceau de cire sur les éléments .wax-trigger
        const waxEl = e.target.closest(".wax-trigger");
        if (waxEl && e.clientX && e.clientY) {
            spawnWaxStamp(e.clientX, e.clientY);
        }

        // Saut vers une section (signets, footer, index, garde)
        const jumpEl = e.target.closest("[data-jump-section]");
        if (jumpEl) {
            e.preventDefault();
            const sec = jumpEl.dataset.jumpSection;
            goToSection(sec);
            if (jumpEl.dataset.burst) {
                spawnMagicBurst(e.clientX || window.innerWidth / 2, e.clientY || window.innerHeight * 0.65, jumpEl.dataset.burst, 22);
            }
            return;
        }

        // Vue Bouteille Grolsch 3D interactive
        const b3dEl = e.target.closest("[data-bottle3d]");
        if (b3dEl) {
            e.preventDefault();
            openBottle3D(b3dEl.dataset.bottle3d);
            return;
        }

        // Zoom sur étiquettes, bestiaire, carte
        const zoomEl = e.target.closest("[data-zoom-src]");
        if (zoomEl) {
            e.preventDefault();
            zoomImage(zoomEl.dataset.zoomSrc, zoomEl.dataset.zoomCaption || "");
            return;
        }

        // Onglets Dégustation / Accords sur les pages cuvées
        const tabBtn = e.target.closest("[data-tab-target]");
        if (tabBtn) {
            e.preventDefault();
            const pageBody = tabBtn.closest(".page-body");
            if (!pageBody) return;
            const targetPanel = tabBtn.dataset.tabTarget;
            pageBody.querySelectorAll(".taste-tab").forEach(b => {
                const active = b === tabBtn;
                b.classList.toggle("active", active);
                b.setAttribute("aria-selected", active ? "true" : "false");
            });
            pageBody.querySelectorAll(".taste-panel").forEach(p => {
                p.classList.toggle("active", p.dataset.panel === targetPanel);
            });
            if (targetPanel === "notes") animateVisibleBars();
            return;
        }

        // Puces d'ingrédients du Creuset
        const chipEl = e.target.closest("[data-ingredient]");
        if (chipEl) {
            e.preventDefault();
            pickIngredient(chipEl.dataset.ingredient);
            return;
        }
    });
}

// ==========================================================================
// 6. LA CAVE DE L'ALCHIMISTE
// ==========================================================================
function initCellar() {
    const filtersEl = document.getElementById("cellar-filters");
    if (filtersEl) {
        filtersEl.addEventListener("click", e => {
            const btn = e.target.closest("[data-filter]");
            if (!btn) return;
            currentCellarFilter = btn.dataset.filter;
            filtersEl.querySelectorAll(".filter-pill").forEach(p => {
                const active = p === btn;
                p.classList.toggle("active", active);
                p.setAttribute("aria-selected", active ? "true" : "false");
            });
            renderCellarList();
        });
    }
    renderCellarList();
}

function renderCellarList() {
    const listEl = document.getElementById("cellar-list");
    if (!listEl) return;

    const allBatches = [
        ...(DATA.recipes || []).map(r => ({
            id: r.id,
            icon: r.icon,
            name: r.name,
            abv: r.abv.split(" ")[0],
            status: r.status,
            statusLabel: r.statusLabel,
            maturation: r.maturation,
            note: r.cellarNote,
            clickable: true
        })),
        ...(DATA.cellarExperiments || []).map(e => ({
            id: e.id,
            icon: e.icon,
            name: e.name,
            abv: e.abv,
            status: e.status,
            statusLabel: e.statusLabel,
            maturation: e.maturation,
            note: e.note,
            clickable: false
        }))
    ];

    const filtered = currentCellarFilter === "all"
        ? allBatches
        : allBatches.filter(b => b.status === currentCellarFilter);

    listEl.innerHTML = "";
    filtered.forEach(item => {
        const card = document.createElement("div");
        card.className = `cellar-item interactive-el${item.clickable ? " is-clickable" : ""}`;
        if (item.clickable) {
            card.dataset.jumpSection = item.id;
            card.title = `Ouvrir la page de ${item.name}`;
        }

        const top = document.createElement("div");
        top.className = "cellar-top";

        const name = document.createElement("span");
        name.className = "cellar-name";
        name.textContent = `${item.icon} ${item.name} (${item.abv})`;

        const badge = document.createElement("span");
        badge.className = `cellar-badge status-${item.status}`;
        badge.textContent = item.statusLabel;

        top.append(name, badge);

        const note = document.createElement("p");
        note.className = "cellar-note";
        note.textContent = item.note;

        const barRow = document.createElement("div");
        barRow.className = "cellar-bar-row";
        const track = document.createElement("div");
        track.className = "cellar-bar-track";
        const fill = document.createElement("div");
        fill.className = "cellar-bar-fill";
        fill.style.width = `${item.maturation}%`;
        track.appendChild(fill);

        const pct = document.createElement("span");
        pct.textContent = `${item.maturation}%`;

        barRow.append(track, pct);
        card.append(top, note, barRow);
        listEl.appendChild(card);
    });
}

// ==========================================================================
// 7. L'ORACLE DES ÉLIXIRS (MINI-QUIZ 3 QUESTIONS)
// ==========================================================================
function initOracle() {
    oracleState.step = 0;
    oracleState.answers = [];
    renderOracleStep();
}

function renderOracleStep() {
    const stage = document.getElementById("oracle-stage");
    const fill = document.getElementById("oracle-progress-fill");
    const stepLbl = document.getElementById("oracle-step-label");
    const questions = DATA.oracleQuestions || [];
    if (!stage || !questions.length) return;

    stage.innerHTML = "";

    if (oracleState.step >= questions.length) {
        if (fill) fill.style.width = "100%";
        if (stepLbl) stepLbl.textContent = "Verdict de l'Oracle";
        renderOracleResult(stage);
        return;
    }

    const q = questions[oracleState.step];
    const pct = Math.round(((oracleState.step + 1) / questions.length) * 100);
    if (fill) fill.style.width = `${pct}%`;
    if (stepLbl) stepLbl.textContent = `Question ${oracleState.step + 1} / ${questions.length}`;

    const qTitle = document.createElement("p");
    qTitle.className = "oracle-question";
    qTitle.textContent = q.prompt;

    const optsWrap = document.createElement("div");
    optsWrap.className = "oracle-options";

    q.options.forEach((opt, optIdx) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "oracle-choice wax-trigger";

        const t = document.createElement("span");
        t.className = "oracle-choice-title";
        t.textContent = opt.label;

        const h = document.createElement("span");
        h.className = "oracle-choice-hint";
        h.textContent = opt.hint;

        btn.append(t, h);
        btn.addEventListener("click", ev => {
            ev.stopPropagation();
            oracleState.answers[oracleState.step] = optIdx;
            oracleState.step += 1;
            playChimeSound();
            renderOracleStep();
        });
        optsWrap.appendChild(btn);
    });

    stage.append(qTitle, optsWrap);

    if (oracleState.step > 0) {
        const nav = document.createElement("div");
        nav.className = "oracle-nav-row";
        const backBtn = document.createElement("button");
        backBtn.type = "button";
        backBtn.className = "copy-inline-btn";
        backBtn.textContent = "❮ Question précédente";
        backBtn.addEventListener("click", ev => {
            ev.stopPropagation();
            oracleState.step = Math.max(0, oracleState.step - 1);
            renderOracleStep();
        });
        nav.appendChild(backBtn);
        stage.appendChild(nav);
    }
}

function renderOracleResult(stage) {
    const recipes = DATA.recipes || [];
    const questions = DATA.oracleQuestions || [];
    const scores = {};
    recipes.forEach(r => { scores[r.id] = 0; });

    oracleState.answers.forEach((optIdx, qIdx) => {
        const opt = questions[qIdx]?.options[optIdx];
        if (!opt || !opt.scores) return;
        Object.entries(opt.scores).forEach(([rid, pts]) => {
            if (typeof scores[rid] === "number") scores[rid] += pts;
        });
    });

    const sorted = [...recipes].sort((a, b) => (scores[b.id] || 0) - (scores[a.id] || 0));
    const winner = sorted[0] || recipes[0];
    const topScore = scores[winner.id] || 5;
    const affinity = Math.min(99, Math.max(82, Math.round(74 + topScore * 2.5)));

    const card = document.createElement("div");
    card.className = "oracle-result-card";

    const badge = document.createElement("span");
    badge.className = "oracle-affinity";
    badge.textContent = `✦ Affinité alchimique : ${affinity}%`;

    const thumb = document.createElement("img");
    thumb.src = winner.frontImg;
    thumb.alt = winner.name;
    thumb.className = "oracle-result-thumb";

    const name = document.createElement("h3");
    name.className = "oracle-result-name";
    name.style.color = winner.color;
    name.textContent = `${winner.icon} ${winner.name}`;

    const sub = document.createElement("p");
    sub.className = "oracle-result-sub";
    sub.textContent = `${winner.subtitle} • ${winner.abv}`;

    const blurb = document.createElement("p");
    blurb.className = "oracle-result-blurb";
    blurb.textContent = winner.oracleBlurb;

    const actions = document.createElement("div");
    actions.className = "oracle-result-actions";

    const goBtn = document.createElement("button");
    goBtn.type = "button";
    goBtn.className = "btn-rune btn-small wax-trigger";
    goBtn.dataset.jumpSection = winner.id;
    goBtn.textContent = "Ouvrir sa page";

    const retryBtn = document.createElement("button");
    retryBtn.type = "button";
    retryBtn.className = "btn-rune btn-small btn-secondary";
    retryBtn.textContent = "Refaire le tirage";
    retryBtn.addEventListener("click", ev => {
        ev.stopPropagation();
        initOracle();
    });

    actions.append(goBtn, retryBtn);
    card.append(badge, thumb, name, sub, blurb, actions);
    stage.appendChild(card);

    spawnMagicBurst(window.innerWidth * 0.65, window.innerHeight * 0.5, winner.color, 28);
    pulseDeskCircle();
}

// ==========================================================================
// 8. CARNET DE DÉGUSTATION / LIVRE D'OR (localStorage + Carte Partageable)
// ==========================================================================
function loadGuestbookEntries() {
    try {
        const raw = localStorage.getItem(GUESTBOOK_KEY);
        if (raw) {
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed)) return parsed;
        }
    } catch {}
    return [...(DATA.defaultGuestbookEntries || [])];
}

function persistGuestbookEntries(entries) {
    try {
        localStorage.setItem(GUESTBOOK_KEY, JSON.stringify(entries.slice(0, 25)));
    } catch {}
}

function initGuestbook() {
    const ratingRow = document.getElementById("gb-rating-row");
    if (ratingRow) {
        ratingRow.addEventListener("click", e => {
            const btn = e.target.closest(".rune-star");
            if (!btn) return;
            e.stopPropagation();
            currentRating = parseInt(btn.dataset.rating, 10) || 5;
            updateRatingStarsUI();
            if (e.clientX && e.clientY) spawnWaxStamp(e.clientX, e.clientY);
        });
    }
    updateRatingStarsUI();
    renderGuestbookEntries();
}

function updateRatingStarsUI() {
    document.querySelectorAll("#gb-rating-row .rune-star").forEach(btn => {
        const val = parseInt(btn.dataset.rating, 10);
        btn.classList.toggle("active", val <= currentRating);
    });
    const lbl = document.getElementById("gb-rating-val");
    if (lbl) lbl.textContent = `${currentRating}/5`;
}

function saveGuestbookEntry(e) {
    e.preventDefault();
    const authorInp = document.getElementById("gb-author");
    const recipeSel = document.getElementById("gb-recipe");
    const commentInp = document.getElementById("gb-comment");

    const author = (authorInp?.value || "").trim();
    const recipeId = recipeSel?.value || (DATA.recipes[0]?.id || "sarrasin");
    const comment = (commentInp?.value || "").trim();
    if (!author || !comment) return;

    const now = new Date();
    const dateStr = now.toLocaleDateString("fr-CA", { month: "short", year: "numeric" });

    const entry = {
        id: `gb-${Date.now()}`,
        author,
        recipeId,
        rating: currentRating,
        comment,
        date: dateStr
    };

    const entries = loadGuestbookEntries();
    entries.unshift(entry);
    persistGuestbookEntries(entries);

    if (commentInp) commentInp.value = "";
    renderGuestbookEntries();
    playChimeSound();
    showToast("Note scellée dans le Carnet de Dégustation !");
    spawnMagicBurst(window.innerWidth * 0.35, window.innerHeight * 0.5, "#d4a135", 22);
    pulseDeskCircle();
}

function renderGuestbookEntries() {
    const container = document.getElementById("gb-entries");
    if (!container) return;

    const entries = loadGuestbookEntries();
    updateGuestbookStats(entries);
    container.innerHTML = "";

    if (!entries.length) {
        const empty = document.createElement("p");
        empty.className = "subtitle-note";
        empty.textContent = "Aucune note encore inscrite. Soyez le premier goûteur !";
        container.appendChild(empty);
        return;
    }

    entries.slice(0, 6).forEach(entry => {
        const recipe = (DATA.recipes || []).find(r => r.id === entry.recipeId) || DATA.recipes[0];
        const card = document.createElement("div");
        card.className = "gb-entry";
        card.style.setProperty("--entry-color", recipe?.color || "#7a2216");

        const head = document.createElement("div");
        head.className = "gb-entry-head";
        const auth = document.createElement("span");
        auth.className = "gb-entry-author";
        auth.textContent = entry.author;
        const stars = document.createElement("span");
        stars.className = "gb-entry-stars";
        stars.textContent = "ᛟ".repeat(Math.max(1, Math.min(5, entry.rating || 5)));
        head.append(auth, stars);

        const recLine = document.createElement("div");
        recLine.className = "gb-entry-recipe";
        recLine.textContent = recipe ? `${recipe.icon} ${recipe.name}` : entry.recipeId;

        const cmt = document.createElement("p");
        cmt.className = "gb-entry-comment";
        cmt.textContent = `« ${entry.comment} »`;

        const foot = document.createElement("div");
        foot.className = "gb-entry-foot";
        const dt = document.createElement("span");
        dt.textContent = entry.date || "";

        const btnWrap = document.createElement("span");
        const copyOne = document.createElement("button");
        copyOne.type = "button";
        copyOne.className = "gb-mini-btn";
        copyOne.textContent = "Partager";
        copyOne.addEventListener("click", ev => {
            ev.stopPropagation();
            const starsTxt = "★".repeat(entry.rating) + "☆".repeat(5 - entry.rating);
            const rName = recipe ? `${recipe.icon} ${recipe.name} (${recipe.abv})` : entry.recipeId;
            shareOrCopy(`HydroNeal — ${rName}`, `📜 Carnet HydroNeal\n${rName}\nNote : ${starsTxt} (${entry.rating}/5)\n« ${entry.comment} » — ${entry.author}`, `${DATA.siteUrl}#${entry.recipeId}`);
        });

        const delOne = document.createElement("button");
        delOne.type = "button";
        delOne.className = "gb-mini-btn";
        delOne.textContent = "Retirer";
        delOne.addEventListener("click", ev => {
            ev.stopPropagation();
            const next = loadGuestbookEntries().filter(x => x.id !== entry.id);
            persistGuestbookEntries(next);
            renderGuestbookEntries();
            showToast("Note retirée du carnet.");
        });

        const pngOne = document.createElement("button");
        pngOne.type = "button";
        pngOne.className = "gb-mini-btn";
        pngOne.textContent = "PNG";
        pngOne.title = "Télécharger cette note en carte parchemin PNG";
        pngOne.addEventListener("click", ev => {
            ev.stopPropagation();
            exportTastingCardPng(entry.id);
        });
        btnWrap.append(copyOne, pngOne, delOne);
        foot.append(dt, btnWrap);
        card.append(head, recLine, cmt, foot);
        container.appendChild(card);
    });
}

function copyGuestbookSummary() {
    const entries = loadGuestbookEntries();
    if (!entries.length) {
        showToast("Ajoutez d'abord une note de dégustation !");
        return;
    }
    const lines = ["📜 CARNET DE DÉGUSTATION — HYDRONEAL", "────────────────────────"];
    entries.slice(0, 6).forEach(entry => {
        const recipe = (DATA.recipes || []).find(r => r.id === entry.recipeId);
        const starsTxt = "★".repeat(entry.rating) + "☆".repeat(5 - entry.rating);
        const rName = recipe ? `${recipe.icon} ${recipe.name}` : entry.recipeId;
        lines.push(`${rName} — ${starsTxt} (${entry.rating}/5)`);
        lines.push(`  « ${entry.comment} » — ${entry.author}`);
    });
    lines.push(`────────────────────────\nGrimoire : ${DATA.siteUrl}`);
    copyText(lines.join("\n"));
}

// ==========================================================================
// 9. GUIDE DE SERVICE & LIENS DIRECTS (QR CODES BOUTEILLES)
// ==========================================================================
function initServiceGuide() {
    const filtersWrap = document.getElementById("pairing-filters");
    if (filtersWrap && Array.isArray(DATA.pairingCategories)) {
        filtersWrap.innerHTML = "";
        DATA.pairingCategories.forEach(cat => {
            const pill = document.createElement("button");
            pill.type = "button";
            pill.className = `pairing-pill${cat.id === currentPairingFilter ? " active" : ""}`;
            pill.dataset.pairing = cat.id;
            pill.setAttribute("role", "tab");
            pill.setAttribute("aria-selected", cat.id === currentPairingFilter ? "true" : "false");
            pill.textContent = cat.label;
            pill.addEventListener("click", ev => {
                ev.stopPropagation();
                currentPairingFilter = cat.id;
                filtersWrap.querySelectorAll(".pairing-pill").forEach(p => {
                    const isAct = p === pill;
                    p.classList.toggle("active", isAct);
                    p.setAttribute("aria-selected", isAct ? "true" : "false");
                });
                renderServiceTable();
            });
            filtersWrap.appendChild(pill);
        });
    }
    renderServiceTable();
}

function renderServiceTable() {
    const wrap = document.getElementById("service-table");
    if (!wrap) return;
    wrap.innerHTML = "";

    (DATA.recipes || []).forEach(r => {
        const tags = Array.isArray(r.pairingTags) ? r.pairingTags : [];
        const isAll = currentPairingFilter === "all";
        const isMatch = !isAll && tags.includes(currentPairingFilter);

        const row = document.createElement("div");
        row.className = `service-row interactive-el${isMatch ? " is-match" : (!isAll ? " is-dimmed" : "")}`;
        row.style.setProperty("--row-color", r.color);

        const info = document.createElement("div");
        info.className = "service-info";
        const title = document.createElement("span");
        title.className = "service-title";
        title.textContent = `${r.icon} ${r.name}${isMatch ? " ★" : ""}`;
        const meta = document.createElement("span");
        meta.className = "service-meta";
        meta.textContent = `${r.abv.split(" ")[0]} • Servir à ${r.temp}`;
        info.append(title, meta);

        const btns = document.createElement("div");
        btns.className = "service-btns";

        const openBtn = document.createElement("button");
        openBtn.type = "button";
        openBtn.className = "mini-action-btn";
        openBtn.dataset.jumpSection = r.id;
        openBtn.textContent = "Voir";

        const b3dBtn = document.createElement("button");
        b3dBtn.type = "button";
        b3dBtn.className = "mini-action-btn wax-trigger";
        b3dBtn.dataset.bottle3d = r.id;
        b3dBtn.title = `Voir ${r.name} en 3D`;
        b3dBtn.textContent = "🍾 3D";

        const qrBtn = document.createElement("button");
        qrBtn.type = "button";
        qrBtn.className = "mini-action-btn wax-trigger";
        qrBtn.title = `QR Code scannable pour ${r.name}`;
        qrBtn.textContent = "📲 QR";
        qrBtn.addEventListener("click", ev => {
            ev.stopPropagation();
            openQrModal(r.id);
        });

        const linkBtn = document.createElement("button");
        linkBtn.type = "button";
        linkBtn.className = "mini-action-btn wax-trigger";
        linkBtn.textContent = "📤 Lien";
        linkBtn.title = `Partager ou copier le lien direct #${r.id}`;
        linkBtn.addEventListener("click", ev => {
            ev.stopPropagation();
            shareOrCopy(`HydroNeal — ${r.name}`, `${r.icon} ${r.name} (${r.abv}) — ${r.subtitle}`, `${DATA.siteUrl}#${r.id}`);
        });

        btns.append(openBtn, b3dBtn, qrBtn, linkBtn);
        row.append(info, btns);
        wrap.appendChild(row);
    });
}

// ==========================================================================
// 10. SOMMAIRE, MODALES, ZOOM & CLAVIER
// ==========================================================================
function buildChapterSearchText(ch) {
    const pageEl = document.querySelectorAll("#book > .page")[ch.page];
    const sec = pageEl?.dataset.section || "";
    const parts = [ch.title, ch.roman, sec];
    const rec = (DATA.recipes || []).find(r => r.id === sec);
    if (rec) {
        parts.push(rec.name, rec.subtitle, rec.abv, rec.temp, rec.statusLabel, rec.cellarNote, rec.oracleBlurb);
        (rec.tasting || []).forEach(t => parts.push(t.tag, t.text));
        (rec.pairings || []).forEach(p => parts.push(p.tag, p.text));
    } else if (sec === "cave") {
        (DATA.cellarExperiments || []).forEach(e => parts.push(e.name, e.note, e.statusLabel));
    }
    return parts.join(" ").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

function renderTocList(query = "") {
    const list = document.getElementById("toc-list");
    const emptyEl = document.getElementById("toc-search-empty");
    if (!list) return;

    const q = query.trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    list.innerHTML = "";
    let count = 0;

    chaptersList.forEach(ch => {
        if (!ch._searchText) ch._searchText = buildChapterSearchText(ch);
        if (q && !ch._searchText.includes(q)) return;
        count++;

        const li = document.createElement("li");
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "wax-trigger";

        const leftWrap = document.createElement("span");
        leftWrap.textContent = ch.title;

        // Afficher un petit indice contextuel lors d'une recherche
        if (q) {
            const pageEl = document.querySelectorAll("#book > .page")[ch.page];
            const rec = (DATA.recipes || []).find(r => r.id === pageEl?.dataset.section);
            if (rec) {
                const sub = document.createElement("span");
                sub.className = "toc-match-sub";
                sub.textContent = `${rec.subtitle} • Servir à ${rec.temp}`;
                leftWrap.appendChild(sub);
            }
        }

        const spNum = document.createElement("span");
        spNum.className = "toc-page-num";
        spNum.textContent = ch.roman;
        btn.append(leftWrap, spNum);
        btn.addEventListener("click", () => goToPage(ch.page));
        li.appendChild(btn);
        list.appendChild(li);
    });

    if (emptyEl) emptyEl.style.display = count === 0 ? "block" : "none";
}

function initToc() {
    renderTocList("");
}

function initTocSearch() {
    const inp = document.getElementById("toc-search-input");
    if (!inp) return;
    inp.addEventListener("input", () => renderTocList(inp.value));
}

function openToc() {
    const m = document.getElementById("toc-modal");
    const inp = document.getElementById("toc-search-input");
    if (inp) {
        inp.value = "";
        renderTocList("");
    }
    if (m) m.style.display = "flex";
    syncModalBodyLock();
}
function closeToc() { const m = document.getElementById("toc-modal"); if (m) m.style.display = "none"; syncModalBodyLock(); }

function openContactModal() { const m = document.getElementById("contact-modal"); if (m) m.style.display = "flex"; syncModalBodyLock(); }
function closeContactModal() { const m = document.getElementById("contact-modal"); if (m) m.style.display = "none"; syncModalBodyLock(); }

function openLegalModal() { const m = document.getElementById("legal-modal"); if (m) m.style.display = "flex"; syncModalBodyLock(); }
function closeLegalModal() { const m = document.getElementById("legal-modal"); if (m) m.style.display = "none"; syncModalBodyLock(); }

function buildRavenText() {
    const name = (document.getElementById("raven-name")?.value || "Un voyageur").trim();
    const cuvee = document.getElementById("raven-cuvee")?.value || "Général";
    const msg = (document.getElementById("raven-msg")?.value || "").trim();
    return {
        subject: `[HydroNeal] Message de ${name} — ${cuvee}`,
        body: `Bonjour Neal,\n\nNom : ${name}\nCuvée : ${cuvee}\n\nMessage :\n${msg}\n\n— Envoyé depuis le Grimoire HydroNeal`
    };
}

function sendRaven(e) {
    e.preventDefault();
    const { subject, body } = buildRavenText();
    window.location.href = `mailto:${DATA.contactEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    showToast("Le corbeau s'envole vers votre messagerie !");
    spawnMagicBurst(window.innerWidth / 2, window.innerHeight / 2, "#f0d283", 24);
}

function copyRavenMessage() {
    const { subject, body } = buildRavenText();
    copyText(`À : ${DATA.contactEmail}\nObjet : ${subject}\n\n${body}`);
}

function copyEmail() {
    copyText(DATA.contactEmail);
}

function zoomImage(src, captionText) {
    const modal = document.getElementById("zoom-modal");
    const modalImg = document.getElementById("img-in-modal");
    const caption = document.getElementById("caption");
    if (!modal || !modalImg) return;
    modal.style.display = "flex";
    modalImg.src = src;
    modalImg.alt = captionText || "Image agrandie";
    if (caption) caption.textContent = captionText || "";
    syncModalBodyLock();
}

function closeZoom() {
    const modal = document.getElementById("zoom-modal");
    if (modal) modal.style.display = "none";
    setZoomMagnifier(false);
    syncModalBodyLock();
}

function initKeyboard() {
    document.addEventListener("keydown", e => {
        const tag = document.activeElement?.tagName;
        if (e.key === "Escape") {
            closeZoom();
            closeToc();
            closeContactModal();
            closeLegalModal();
            closeBottle3D();
            closeQrModal();
            closeCompareModal();
            return;
        }
        if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
        if (e.key === "ArrowRight") nextPage();
        if (e.key === "ArrowLeft") prevPage();
        const k = e.key.toLowerCase();
        if (k === "l") cycleLightMode();
        if (k === "f") toggleFocusMode();
        if (k === "c") {
            const cm = document.getElementById("compare-modal");
            if (cm && cm.style.display === "flex") closeCompareModal();
            else openCompareModal();
        }
        if (k === "b") {
            const bm = document.getElementById("bottle-3d-modal");
            if (bm && bm.style.display === "flex") closeBottle3D();
            else openBottle3D();
        }
        if (k === "z") {
            const zm = document.getElementById("zoom-modal");
            if (zm && zm.style.display === "flex") toggleZoomMagnifier();
        }
    });
}

// ==========================================================================
// 11. SCEAU RUNIQUE, RUMEURS & CREUSET
// ==========================================================================
function initRunes() {
    const runeInput = document.getElementById("rune-input");
    const display = document.getElementById("rune-display");
    const titleEl = document.getElementById("rune-title");
    const copyBtn = document.getElementById("copy-rune-btn");
    if (!runeInput || !display) return;

    const runesMap = {
        a: "ᚨ", b: "ᛒ", c: "ᚲ", d: "ᛞ", e: "ᛖ", f: "ᚠ", g: "ᚷ",
        h: "ᚺ", i: "ᛁ", j: "ᛃ", k: "ᚲ", l: "ᛚ", m: "ᛗ", n: "ᚾ",
        o: "ᛟ", p: "ᛈ", q: "ᚲ", r: "ᚱ", s: "ᛊ", t: "ᛏ", u: "ᚢ",
        v: "ᚢ", w: "ᚹ", x: "ᚲᛊ", y: "ᛃ", z: "ᛉ", " ": " · "
    };

    const titles = DATA.meuteTitles || ["Gardien du Fût Boréal"];

    runeInput.addEventListener("input", e => {
        const raw = e.target.value.trim();
        if (!raw) {
            display.textContent = "";
            if (titleEl) titleEl.textContent = "";
            if (copyBtn) copyBtn.style.display = "none";
            return;
        }

        const clean = raw.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
        let res = "";
        for (let i = 0; i < clean.length; i++) {
            const pair = clean.slice(i, i + 2);
            if (pair === "th") { res += "ᚦ"; i++; continue; }
            if (pair === "ng") { res += "ᛜ"; i++; continue; }
            res += runesMap[clean[i]] || clean[i];
        }

        display.textContent = res;
        display.classList.remove("forged");
        void display.offsetWidth;
        display.classList.add("forged");

        let hash = 0;
        for (let i = 0; i < clean.length; i++) {
            hash = ((hash << 5) - hash) + clean.charCodeAt(i);
            hash |= 0;
        }
        const title = titles[Math.abs(hash) % titles.length];
        if (titleEl) titleEl.textContent = `${raw}, ${title}`;
        if (copyBtn) copyBtn.style.display = "block";
    });
}

function copyRunes(e) {
    if (e) { e.stopPropagation(); e.preventDefault(); }
    const runes = document.getElementById("rune-display")?.textContent || "";
    const title = document.getElementById("rune-title")?.textContent || "";
    if (!runes) return;
    copyText(`${runes} — ${title} (HydroNeal)`);
}

function initInputs() {
    const ingInput = document.getElementById("ingredient-input");
    if (ingInput) {
        ingInput.addEventListener("keydown", e => {
            if (e.key === "Enter") {
                e.preventDefault();
                generateLegend(e);
            }
        });
    }
}

function pickIngredient(name) {
    const inp = document.getElementById("ingredient-input");
    if (inp) {
        inp.value = name;
        inp.focus();
    }
}

async function callBackend(prompt) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), BACKEND_TIMEOUT_MS);
    try {
        const response = await fetch(DATA.backendUrl, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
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
    const cleaned = rawText.replace(/```json/gi, "").replace(/```/g, "").trim();
    const match = cleaned.match(/\{[\s\S]*\}/);
    return JSON.parse(match ? match[0] : cleaned);
}

function typeWriter(text, elementId) {
    const el = document.getElementById(elementId);
    if (!el) return;
    if (activeTypeTimers[elementId]) clearTimeout(activeTypeTimers[elementId]);

    el.textContent = "";
    const clean = String(text).replace(/^["«]|["»]$/g, "").replace(/\*/g, "").trim();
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

function getLocalRumor() {
    const pool = DATA.fallbackRumors || [];
    if (!pool.length) return { citation: "Un breuvage digne des rois du Nord.", auteur: "- Un barde" };
    let idx;
    do {
        idx = Math.floor(Math.random() * pool.length);
    } while (idx === lastRumorIdx && pool.length > 1);
    lastRumorIdx = idx;
    return pool[idx];
}

async function generateRumor(e) {
    if (e) { e.stopPropagation(); e.preventDefault(); }
    const out = document.getElementById("ai-rumor-zone");
    const loader = document.getElementById("rumor-loader");
    const status = document.getElementById("rumor-status");

    out.style.display = "none";
    out.innerHTML = "";
    loader.style.display = "block";
    status.textContent = "Invocation des esprits de la taverne...";

    const names = (DATA.recipes || []).map(r => r.name).join(", ");
    const prompt = `Incarne un personnage de fantasy (Nain, Elfe, Voleur ou Sorcier) qui vient de goûter un des breuvages d'HydroNeal (${names}). Invente UNE SEULE rumeur courte (1 phrase) drôle ou mystérieuse. Réponds UNIQUEMENT en JSON sous ce format : { "citation": "Le texte de la rumeur ici", "auteur": "- Nom du Personnage, Classe" }`;

    const result = await callBackend(prompt);
    loader.style.display = "none";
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

    out.style.display = "block";
    const box = document.createElement("div");
    box.className = "quote-box";

    const pQuote = document.createElement("p");
    pQuote.id = "dynamic-quote-text";
    const spanAuthor = document.createElement("span");
    spanAuthor.className = "quote-author";
    spanAuthor.textContent = data.auteur || "- Un habitué de la taverne";
    box.append(pQuote, spanAuthor);

    const copyBtn = document.createElement("button");
    copyBtn.type = "button";
    copyBtn.className = "copy-inline-btn";
    copyBtn.textContent = "Copier la rumeur";
    copyBtn.addEventListener("click", ev => {
        ev.stopPropagation();
        copyText(`« ${data.citation} » ${data.auteur}`);
    });
    box.appendChild(copyBtn);

    if (isLocal) {
        const tag = document.createElement("div");
        tag.className = "source-tag";
        tag.textContent = "✦ Tiré des archives du grimoire";
        box.appendChild(tag);
    }

    out.appendChild(box);
    typeWriter(data.citation, "dynamic-quote-text");
    playChimeSound();
    spawnMagicBurst(window.innerWidth * 0.65, window.innerHeight * 0.5, "#f0d283", 18);
}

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
    const inp = document.getElementById("ingredient-input");
    const rawIngredient = inp ? inp.value.trim() : "";
    if (!rawIngredient) {
        showToast("Proposez d'abord un ingrédient à l'Alchimiste !");
        inp?.focus();
        return;
    }

    const loader = document.getElementById("legend-loader");
    const status = document.getElementById("legend-status");
    const out = document.getElementById("legend-output");
    const cruciblePage = document.getElementById("crucible-page");

    loader.style.display = "block";
    status.textContent = "Transmutation en cours dans le creuset...";
    out.innerHTML = "";
    cruciblePage?.classList.add("transmuting");

    const prompt = `Agis comme un vieil alchimiste brasseur. L'utilisateur te donne l'ingrédient principal : "${rawIngredient}". Crée une recette d'élixir fermenté magique. 1. Donne un Nom Épique pour la recette. 2. Liste 3 à 5 ingrédients (mélange de fantastique et commun). 3. Décris l'effet magique en une phrase courte. Réponds UNIQUEMENT en JSON sous ce format : { "nom": "Nom de la Recette", "ingredients": ["Ingrédient 1", "Ingrédient 2", "Ingrédient 3"], "description": "Description de l'effet." }`;

    const result = await callBackend(prompt);
    loader.style.display = "none";
    status.textContent = "";
    cruciblePage?.classList.remove("transmuting");

    let data = null;
    let isLocal = false;
    if (result.ok) {
        try { data = parseJsonSafe(result.text); } catch { data = null; }
    }
    if (!data || !data.nom || !Array.isArray(data.ingredients)) {
        data = buildLocalLegend(rawIngredient);
        isLocal = true;
    }

    const card = document.createElement("div");
    card.className = "recipe-card";

    const title = document.createElement("h3");
    title.textContent = data.nom;
    const divider = document.createElement("div");
    divider.className = "recipe-divider";

    const ul = document.createElement("ul");
    ul.className = "recipe-list";
    data.ingredients.forEach(ing => {
        const li = document.createElement("li");
        li.textContent = `• ${ing}`;
        ul.appendChild(li);
    });

    const desc = document.createElement("p");
    desc.id = "legend-desc";
    desc.className = "recipe-desc";

    const copyBtn = document.createElement("button");
    copyBtn.type = "button";
    copyBtn.className = "copy-inline-btn";
    copyBtn.textContent = "Copier la recette";
    copyBtn.addEventListener("click", ev => {
        ev.stopPropagation();
        copyText(`${data.nom}\nIngrédients : ${data.ingredients.join(", ")}\nEffet : ${data.description}`);
    });

    card.append(title, divider, ul, desc, copyBtn);

    if (isLocal) {
        const tag = document.createElement("div");
        tag.className = "source-tag";
        tag.textContent = "✦ Formulé par le grimoire local";
        card.appendChild(tag);
    }

    out.appendChild(card);
    typeWriter(data.description, "legend-desc");
    playChimeSound();
    spawnMagicBurst(window.innerWidth * 0.35, window.innerHeight * 0.5, "#ffaa33", 24);
    pulseDeskCircle();
}

// ==========================================================================
// 12. AUDIO, BRUIT DE PARCHEMIN & CARILLON
// ==========================================================================
function initSoundCloud() {
    const iframe = document.getElementById("sc-player");
    if (!iframe || typeof SC === "undefined") return;
    try {
        scWidget = SC.Widget(iframe);
        scWidget.bind(SC.Widget.Events.PLAY, () => setAudioUI(true));
        scWidget.bind(SC.Widget.Events.PAUSE, () => setAudioUI(false));
    } catch {}
}

function setAudioUI(isPlaying) {
    audioEnabled = isPlaying;
    const btn = document.getElementById("audio-btn");
    const icon = document.getElementById("audio-btn-icon");
    if (icon) icon.textContent = isPlaying ? "🔊" : "🔇";
    else if (btn) btn.textContent = isPlaying ? "🔊" : "🔇";
    if (btn) btn.classList.toggle("active", isPlaying);
    if (isPlaying) startFireCrackleAmbience();
    else stopFireCrackleAmbience();
}

function enterSite(withSound = true) {
    const screen = document.getElementById("start-screen");
    if (screen) {
        screen.classList.add("entering");
        setTimeout(() => screen.remove(), 820);
    }

    spawnPortalShockwave();
    spawnMagicBurst(window.innerWidth / 2, window.innerHeight / 2, "#f0d283", 40);
    pulseDeskCircle();

    if (withSound) {
        setAudioUI(true);
        playChimeSound();
        try {
            if (!scWidget && typeof SC !== "undefined") {
                scWidget = SC.Widget(document.querySelector("#sc-player"));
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
    if (!scWidget && typeof SC !== "undefined") initSoundCloud();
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
    if (audioCtx.state === "suspended") audioCtx.resume();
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
        filter.type = "bandpass";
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
            osc.type = "sine";
            osc.frequency.setValueAtTime(freq, now + idx * 0.06);
            gain.gain.setValueAtTime(0.0001, now + idx * 0.06);
            gain.gain.exponentialRampToValueAtTime(0.055, now + idx * 0.06 + 0.03);
            gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.06 + 0.5);
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(now + idx * 0.06);
            osc.stop(now + idx * 0.06 + 0.55);
        });
    } catch {}
}

// ==========================================================================
// 13. UTILITAIRES
// ==========================================================================
function triggerHaptic(pattern = 12) {
    try {
        if (navigator.vibrate && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
            navigator.vibrate(pattern);
        }
    } catch {}
}

function syncModalBodyLock() {
    const ids = ["zoom-modal", "toc-modal", "contact-modal", "legal-modal", "bottle-3d-modal", "qr-modal", "compare-modal"];
    const anyOpen = ids.some(id => {
        const el = document.getElementById(id);
        return el && el.style.display === "flex";
    });
    document.body.classList.toggle("modal-open", anyOpen);
}

function shareOrCopy(title, text, url = "") {
    const isTouch = window.matchMedia("(pointer: coarse)").matches;
    if (isTouch && navigator.share) {
        navigator.share({ title, text, url: url || undefined }).catch(() => {
            copyText(url ? `${text}\n${url}` : text);
        });
        return;
    }
    copyText(url ? `${text}\n${url}` : text);
}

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
    const toast = document.getElementById("toast");
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("show"), 2500);
}


// ==========================================================================
// 14. MOTEUR DE FLAMMES INTERACTIF, VENT, CLAIR DE LUNE & EFFETS v8
// ==========================================================================
const fireState = {
    t: 0,
    left:  { lit: true, litLevel: 1, intensity: 0.88, sway: 0, stretch: 1, gust: 0, gustTarget: 0, wind: 0, smoke: [], sparks: [] },
    right: { lit: true, litLevel: 1, intensity: 0.88, sway: 0, stretch: 1, gust: 0, gustTarget: 0, wind: 0, smoke: [], sparks: [] }
};

function applyLightMode(idx, announce = false) {
    currentLightModeIdx = ((idx % LIGHT_MODES.length) + LIGHT_MODES.length) % LIGHT_MODES.length;
    const mode = LIGHT_MODES[currentLightModeIdx];
    document.body.dataset.lightMode = mode.id;

    // Rallumer les luminaires si on change de mode
    fireState.left.lit = true;
    fireState.right.lit = true;
    document.getElementById("fixture-left")?.classList.remove("is-snuffed");
    document.getElementById("fixture-right")?.classList.remove("is-snuffed");

    document.getElementById("mobile-flame-btn-left")?.classList.remove("is-snuffed");
    document.getElementById("mobile-flame-btn-right")?.classList.remove("is-snuffed");

    const btn = document.getElementById("light-mode-btn");
    const icon = document.getElementById("light-mode-icon");
    if (icon) icon.textContent = mode.icon;
    else if (btn) btn.textContent = mode.icon;
    if (btn) {
        btn.title = `Ambiance : ${mode.label} (cliquer ou touche L)`;
    }
    try { localStorage.setItem(LIGHT_MODE_KEY, mode.id); } catch {}
    if (announce) {
        showToast(`Ambiance : ${mode.icon} ${mode.label}`);
        const burstCol = mode.id === "moonlight" ? "#9be4ff" : "#f0b84c";
        spawnMagicBurst(window.innerWidth - 42, window.innerHeight - 178, burstCol, 20);
    }
}

function cycleLightMode() {
    applyLightMode(currentLightModeIdx + 1, true);
}

function toggleFlame(side, e) {
    if (e) e.stopPropagation();
    const f = fireState[side];
    const el = document.getElementById(`fixture-${side}`);
    if (!f || !el) return;

    f.lit = !f.lit;
    el.classList.toggle("is-snuffed", !f.lit);
    document.getElementById(`mobile-flame-btn-${side}`)?.classList.toggle("is-snuffed", !f.lit);
    triggerHaptic(14);

    const rect = el.getBoundingClientRect();
    const fx = rect.left + rect.width * 0.5;
    const fy = rect.top + rect.height * 0.34;
    const mode = LIGHT_MODES[currentLightModeIdx];

    if (f.lit) {
        const sparkCol = mode.id === "moonlight" ? "#9ce4ff" : "#ffb84d";
        spawnMagicBurst(fx, fy, sparkCol, 18);
        playChimeSound();
        showToast(mode.id === "moonlight" ? "Pierre de lune ravivée ✨" : "Flamme rallumée 🔥");
    } else {
        // Bouffée de fumée en soufflant la flamme
        for (let k = 0; k < 10; k++) {
            f.smoke.push({
                x: 90 + (Math.random() - 0.5) * 14,
                y: 165 - k * 4,
                vx: (Math.random() - 0.5) * 18,
                vy: -(28 + Math.random() * 26),
                r: 5 + Math.random() * 6,
                alpha: 0.34
            });
        }
        playPaperSound();
        showToast(mode.id === "moonlight" ? "Lueur lunaire voilée 🌙" : "Flamme soufflée 💨 (recliquer pour rallumer)");
    }
}

function initFixtureKeyboard() {
    ["left", "right"].forEach(side => {
        const el = document.getElementById(`fixture-${side}`);
        if (!el) return;
        el.addEventListener("keydown", e => {
            if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                toggleFlame(side, e);
            }
        });
    });
}

function gustFlamesFromFlip() {
    fireState.left.wind -= 11;
    fireState.right.wind += 11;
}

function initFirelightEngine() {
    try {
        const saved = localStorage.getItem(LIGHT_MODE_KEY);
        const foundIdx = LIGHT_MODES.findIndex(m => m.id === saved);
        applyLightMode(foundIdx >= 0 ? foundIdx : 0, false);
    } catch {
        applyLightMode(0, false);
    }

    // Courant d'air de la souris près des flammes
    let lastMouseX = null;
    document.addEventListener("mousemove", e => {
        if (window.innerWidth <= 1220) return;
        if (lastMouseX !== null) {
            const dx = Math.max(-35, Math.min(35, e.clientX - lastMouseX));
            if (e.clientX < 280) {
                fireState.left.wind += dx * 0.28;
            } else if (e.clientX > window.innerWidth - 280) {
                fireState.right.wind += dx * 0.28;
            }
        }
        lastMouseX = e.clientX;
    }, { passive: true });

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
        syncFirelightCSS(0.86, 0.86, 0, 0);
        return;
    }

    let lastTime = performance.now();

    function frame(now) {
        const dt = Math.min(0.05, (now - lastTime) / 1000);
        lastTime = now;

        if (!document.hidden) {
            fireState.t += dt;
            updateFlamePhysics(fireState.left, fireState.t, 0.0, dt);
            updateFlamePhysics(fireState.right, fireState.t, 4.17, dt);

            const modeId = LIGHT_MODES[currentLightModeIdx].id;
            const L = fireState.left;
            const R = fireState.right;

            const modeBoost = modeId === "braziers" ? 1.14 : (modeId === "lanterns" ? 0.94 : (modeId === "moonlight" ? 1.05 : 1.0));
            syncFirelightCSS(L.intensity * L.litLevel * modeBoost, R.intensity * R.litLevel * modeBoost, L.sway, R.sway);

            if (window.innerWidth > 1220) {
                renderFixtureFlame(`flame-canvas-${modeId}-left`, L, modeId, dt);
                renderFixtureFlame(`flame-canvas-${modeId}-right`, R, modeId, dt);
            } else {
                renderMobileMiniFlame("mobile-flame-left", L, modeId);
                renderMobileMiniFlame("mobile-flame-right", R, modeId);
            }
        }
        requestAnimationFrame(frame);
    }

    requestAnimationFrame(frame);
}

function updateFlamePhysics(f, t, phaseOffset, dt) {
    // Transition douce allumage / extinction
    const targetLit = f.lit ? 1.0 : 0.0;
    f.litLevel += (targetLit - f.litLevel) * Math.min(1, dt * 7.5);
    if (Math.abs(f.litLevel - targetLit) < 0.005) f.litLevel = targetLit;

    // Amortissement du courant d'air souris / feuilletage
    f.wind *= Math.pow(0.06, dt);

    const p = t + phaseOffset;
    const slow = Math.sin(p * 1.73) * 0.11 + Math.sin(p * 2.89) * 0.06;
    const med = Math.sin(p * 6.41) * 0.055 + Math.cos(p * 9.13) * 0.04;
    const micro = Math.sin(p * 17.3) * 0.028;

    if (Math.random() < 0.025) {
        f.gustTarget = (Math.random() - 0.5) * 1.4;
    } else {
        f.gustTarget *= 0.96;
    }
    f.gust += (f.gustTarget - f.gust) * 0.08;

    f.intensity = Math.max(0.60, Math.min(1.18, 0.88 + slow + med + micro - Math.abs(f.gust) * 0.07));
    f.sway = Math.max(-24, Math.min(24, Math.sin(p * 2.35) * 4.2 + Math.cos(p * 5.7) * 2.1 + f.gust * 8.5 + f.wind));
    f.stretch = 0.92 + (f.intensity - 0.6) * 0.36;
}

function syncFirelightCSS(lInt, rInt, lSway, rSway) {
    const avg = (lInt + rInt) * 0.5;
    const diff = lInt - rInt;

    const desk = document.getElementById("desk-fire-ambient");
    document.documentElement.style.setProperty("--fire-avg", avg.toFixed(3));
    if (desk) {
        desk.style.setProperty("--fire-l", lInt.toFixed(3));
        desk.style.setProperty("--fire-r", rInt.toFixed(3));
        desk.style.setProperty("--fire-avg", avg.toFixed(3));
    }

    const shell = document.getElementById("book-3d-shell");
    if (shell) {
        shell.style.setProperty("--fire-l", lInt.toFixed(3));
        shell.style.setProperty("--fire-r", rInt.toFixed(3));
        shell.style.setProperty("--fire-avg", avg.toFixed(3));
        shell.style.setProperty("--fire-lx", `${(4 + lSway * 0.35).toFixed(1)}%`);
        shell.style.setProperty("--fire-rx", `${(96 + rSway * 0.35).toFixed(1)}%`);
        shell.style.setProperty("--spine-shift", `${(diff * 12).toFixed(2)}px`);
    }

    const rig = document.getElementById("book-3d-rig");
    if (rig) {
        rig.style.setProperty("--shadow-shift", `${(diff * 18).toFixed(1)}px`);
    }

    const fixL = document.getElementById("fixture-left");
    if (fixL) {
        fixL.style.setProperty("--wax-glow", Math.min(1, lInt * 0.88).toFixed(3));
        fixL.style.setProperty("--halo-alpha", Math.min(1, lInt * 0.86).toFixed(3));
        fixL.style.setProperty("--halo-scale", (0.94 + lInt * 0.12).toFixed(3));
    }

    const fixR = document.getElementById("fixture-right");
    if (fixR) {
        fixR.style.setProperty("--wax-glow", Math.min(1, rInt * 0.88).toFixed(3));
        fixR.style.setProperty("--halo-alpha", Math.min(1, rInt * 0.86).toFixed(3));
        fixR.style.setProperty("--halo-scale", (0.94 + rInt * 0.12).toFixed(3));
    }
}

function drawRealisticTeardropFlame(ctx, bx, by, w, h, sway, intensity) {
    const halo = ctx.createRadialGradient(bx + sway * 0.3, by - h * 0.45, 2, bx + sway * 0.3, by - h * 0.45, h * 1.15);
    halo.addColorStop(0, `rgba(255, 200, 96, ${0.42 * intensity})`);
    halo.addColorStop(0.45, `rgba(255, 120, 24, ${0.18 * intensity})`);
    halo.addColorStop(1, "rgba(255, 80, 0, 0)");
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(bx + sway * 0.3, by - h * 0.45, h * 1.15, 0, Math.PI * 2);
    ctx.fill();

    const tipX = bx + sway;
    const tipY = by - h;
    const outerGrad = ctx.createLinearGradient(bx, by, tipX, tipY);
    outerGrad.addColorStop(0, "rgba(220, 74, 10, 0.92)");
    outerGrad.addColorStop(0.28, "rgba(255, 134, 24, 0.95)");
    outerGrad.addColorStop(0.68, "rgba(255, 205, 82, 0.92)");
    outerGrad.addColorStop(1, "rgba(255, 238, 168, 0.25)");

    ctx.fillStyle = outerGrad;
    ctx.beginPath();
    ctx.moveTo(bx, by + 3);
    ctx.bezierCurveTo(bx - w * 1.15, by - h * 0.18, bx - w * 0.85 + sway * 0.45, by - h * 0.68, tipX, tipY);
    ctx.bezierCurveTo(bx + w * 0.85 + sway * 0.45, by - h * 0.68, bx + w * 1.15, by - h * 0.18, bx, by + 3);
    ctx.closePath();
    ctx.fill();

    const innerH = h * 0.62;
    const innerW = w * 0.56;
    const innerGrad = ctx.createLinearGradient(bx, by, bx + sway * 0.45, by - innerH);
    innerGrad.addColorStop(0, "rgba(255, 255, 242, 0.98)");
    innerGrad.addColorStop(0.55, "rgba(255, 242, 186, 0.95)");
    innerGrad.addColorStop(1, "rgba(255, 198, 72, 0.05)");

    ctx.fillStyle = innerGrad;
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.bezierCurveTo(bx - innerW, by - innerH * 0.22, bx - innerW * 0.65 + sway * 0.25, by - innerH * 0.72, bx + sway * 0.45, by - innerH);
    ctx.bezierCurveTo(bx + innerW * 0.65 + sway * 0.25, by - innerH * 0.72, bx + innerW, by - innerH * 0.22, bx, by);
    ctx.closePath();
    ctx.fill();

    const blueGrad = ctx.createRadialGradient(bx, by + 1, 1, bx, by - 2, w * 0.62);
    blueGrad.addColorStop(0, "rgba(110, 175, 255, 0.85)");
    blueGrad.addColorStop(0.55, "rgba(58, 92, 220, 0.45)");
    blueGrad.addColorStop(1, "rgba(40, 60, 180, 0)");
    ctx.fillStyle = blueGrad;
    ctx.beginPath();
    ctx.ellipse(bx, by - 1, w * 0.52, w * 0.34, 0, 0, Math.PI * 2);
    ctx.fill();
}


function renderMobileMiniFlame(canvasId, f, modeId) {
    const cnv = document.getElementById(canvasId);
    if (!cnv) return;
    const ctx = cnv.getContext("2d");
    if (!ctx) return;
    const W = cnv.width;
    const H = cnv.height;
    ctx.clearRect(0, 0, W, H);
    const cx = W * 0.5;

    // Petit socle / mèche en laiton
    ctx.fillStyle = modeId === "moonlight" ? "#9ab8d4" : "#b8903c";
    ctx.fillRect(cx - 8, H - 9, 16, 6);
    ctx.fillStyle = "#2b190d";
    ctx.fillRect(cx - 1.5, H - 15, 3, 7);

    const sc = f.litLevel;
    if (sc < 0.03) return;

    if (modeId === "moonlight") {
        const oy = H - 28;
        const g = ctx.createRadialGradient(cx, oy, 2, cx, oy, 22 * sc);
        g.addColorStop(0, `rgba(240, 252, 255, ${0.95 * sc})`);
        g.addColorStop(0.45, `rgba(116, 214, 255, ${0.65 * sc})`);
        g.addColorStop(1, "rgba(42, 118, 198, 0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(cx, oy, 22 * sc, 0, Math.PI * 2);
        ctx.fill();
    } else {
        const w = (modeId === "braziers" ? 13 : 10) * sc;
        const h = (modeId === "braziers" ? 42 : 34) * f.stretch * sc;
        drawRealisticTeardropFlame(ctx, cx, H - 13, w, h, f.sway * 0.35, f.intensity * sc);
    }
}

function renderFixtureFlame(canvasId, f, modeId, dt) {
    const cnv = document.getElementById(canvasId);
    if (!cnv) return;
    const ctx = cnv.getContext("2d");
    if (!ctx) return;

    const W = cnv.width;
    const H = cnv.height;
    ctx.clearRect(0, 0, W, H);
    const cx = W * 0.5;

    // Toujours mettre à jour la fumée persistante (même après avoir soufflé la flamme)
    for (let i = f.smoke.length - 1; i >= 0; i--) {
        const s = f.smoke[i];
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.r += 12 * dt;
        s.alpha -= 0.11 * dt;
        if (s.alpha <= 0) { f.smoke.splice(i, 1); continue; }
        ctx.fillStyle = `rgba(225, 206, 178, ${s.alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
    }

    const scale = f.litLevel;
    if (scale < 0.02) return;

    if (modeId === "candles") {
        const baseY = H * 0.86;
        if (f.lit && f.smoke.length < 22 && Math.random() < 0.22) {
            f.smoke.push({
                x: cx + f.sway * 0.85,
                y: baseY - 68 * f.stretch,
                vx: (Math.random() - 0.5) * 8 + f.sway * 0.35,
                vy: -(24 + Math.random() * 18),
                r: 3 + Math.random() * 4,
                alpha: 0.14
            });
        }
        drawRealisticTeardropFlame(ctx, cx, baseY, 17 * scale * (0.94 + f.intensity * 0.08), 64 * f.stretch * scale, f.sway, f.intensity * scale);

    } else if (modeId === "lanterns") {
        const baseY = H * 0.72;
        drawRealisticTeardropFlame(ctx, cx, baseY, 15 * scale, 48 * f.stretch * scale, f.sway * 0.55, f.intensity * scale);

    } else if (modeId === "braziers") {
        const baseY = H * 0.86;
        drawRealisticTeardropFlame(ctx, cx - 22, baseY + 4, 15 * scale, 50 * f.stretch * scale, f.sway * 0.8 - 3, f.intensity * 0.88 * scale);
        drawRealisticTeardropFlame(ctx, cx + 22, baseY + 4, 15 * scale, 52 * f.stretch * scale, f.sway * 0.8 + 3, f.intensity * 0.88 * scale);
        drawRealisticTeardropFlame(ctx, cx, baseY, 22 * scale, 74 * f.stretch * scale, f.sway * 1.15, f.intensity * scale);

        if (f.lit && f.sparks.length < 28 && Math.random() < 0.34) {
            f.sparks.push({
                x: cx + (Math.random() - 0.5) * 44,
                y: baseY - 12,
                vx: (Math.random() - 0.5) * 26 + f.sway * 0.7,
                vy: -(48 + Math.random() * 44),
                r: 1.2 + Math.random() * 1.6,
                alpha: 1
            });
        }
        for (let i = f.sparks.length - 1; i >= 0; i--) {
            const sp = f.sparks[i];
            sp.x += sp.vx * dt;
            sp.y += sp.vy * dt;
            sp.alpha -= 0.75 * dt;
            if (sp.alpha <= 0) { f.sparks.splice(i, 1); continue; }
            ctx.fillStyle = `rgba(255, 214, 112, ${sp.alpha.toFixed(3)})`;
            ctx.beginPath();
            ctx.arc(sp.x, sp.y, sp.r, 0, Math.PI * 2);
            ctx.fill();
        }

    } else if (modeId === "moonlight") {
        // Orbe boréal : halo argent-cyan + lucioles boréales ascendantes
        const orbY = H * 0.62;
        const g = ctx.createRadialGradient(cx + f.sway * 0.25, orbY, 6, cx + f.sway * 0.25, orbY, 76 * scale);
        g.addColorStop(0, `rgba(235, 250, 255, ${0.55 * f.intensity * scale})`);
        g.addColorStop(0.45, `rgba(110, 212, 255, ${0.26 * f.intensity * scale})`);
        g.addColorStop(1, "rgba(42, 118, 198, 0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(cx + f.sway * 0.25, orbY, 76 * scale, 0, Math.PI * 2);
        ctx.fill();

        if (f.lit && f.sparks.length < 24 && Math.random() < 0.28) {
            f.sparks.push({
                x: cx + (Math.random() - 0.5) * 34,
                y: orbY + 8,
                vx: (Math.random() - 0.5) * 14 + f.sway * 0.35,
                vy: -(24 + Math.random() * 28),
                r: 1.2 + Math.random() * 1.8,
                alpha: 0.95
            });
        }
        for (let i = f.sparks.length - 1; i >= 0; i--) {
            const sp = f.sparks[i];
            sp.x += sp.vx * dt;
            sp.y += sp.vy * dt;
            sp.alpha -= 0.55 * dt;
            if (sp.alpha <= 0) { f.sparks.splice(i, 1); continue; }
            ctx.fillStyle = `rgba(176, 236, 255, ${sp.alpha.toFixed(3)})`;
            ctx.beginPath();
            ctx.arc(sp.x, sp.y, sp.r, 0, Math.PI * 2);
            ctx.fill();
        }
    }
}

// ==========================================================================
// 15. OUTILS v8 : FIOLE RÉACTIVE, FOCUS, LOUPE 2.2x, CARTE PNG & FEU AUDIO
// ==========================================================================
function syncDeskPhial(currentPageIdx) {
    const pages = document.querySelectorAll("#book > .page");
    const visible = [pages[currentPageIdx], pages[currentPageIdx + 1]].filter(Boolean);
    const recipePage = visible.find(p => p.dataset.recipeId);
    const labelEl = document.getElementById("desk-phial-label");
    const phialBtn = document.getElementById("desk-phial");

    if (recipePage) {
        const rec = (DATA.recipes || []).find(r => r.id === recipePage.dataset.recipeId);
        if (rec) {
            document.documentElement.style.setProperty("--phial-color", rec.color);
            if (labelEl) labelEl.textContent = rec.shortName;
            if (phialBtn) {
                phialBtn.classList.add("fizzing");
                setTimeout(() => phialBtn.classList.remove("fizzing"), 1500);
            }
            return;
        }
    }
    document.documentElement.style.setProperty("--phial-color", "#a87016");
    if (labelEl) labelEl.textContent = "Élixir";
}

function interactDeskPhial(e) {
    if (e) e.stopPropagation();
    const phial = document.getElementById("desk-phial");
    if (phial) {
        phial.classList.add("fizzing");
        setTimeout(() => phial.classList.remove("fizzing"), 1800);
    }
    const col = getComputedStyle(document.documentElement).getPropertyValue("--phial-color").trim() || "#f0d283";
    spawnMagicBurst(e?.clientX || 72, e?.clientY || window.innerHeight - 90, col, 26);
    playChimeSound();
    goToSection("oracle");
}

function toggleFocusMode() {
    isFocusMode = !isFocusMode;
    document.body.classList.toggle("focus-mode", isFocusMode);
    const btn = document.getElementById("focus-mode-btn");
    if (btn) btn.classList.toggle("active", isFocusMode);
    showToast(isFocusMode ? "Mode Lecture Focus activé (touche F)" : "Mode Lecture standard rétabli");
}

function setZoomMagnifier(active) {
    isZoomLensActive = !!active;
    const frame = document.getElementById("zoom-frame");
    const lens = document.getElementById("magnifier-lens");
    const btn = document.getElementById("zoom-lens-btn");
    if (frame) frame.classList.toggle("lens-active", isZoomLensActive);
    if (lens && !isZoomLensActive) lens.style.display = "none";
    if (btn) {
        btn.classList.toggle("active", isZoomLensActive);
        btn.textContent = isZoomLensActive ? "🔍 Loupe 2× : On" : "🔍 Loupe 2× : Off";
    }
}

function toggleZoomMagnifier() {
    setZoomMagnifier(!isZoomLensActive);
}

function initZoomMagnifier() {
    const img = document.getElementById("img-in-modal");
    const lens = document.getElementById("magnifier-lens");
    if (!img || !lens) return;

    const ZOOM_FACTOR = 2.25;

    function moveLens(e) {
        if (!isZoomLensActive) return;
        const rect = img.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;

        if (x < 0 || y < 0 || x > rect.width || y > rect.height) {
            lens.style.display = "none";
            return;
        }

        const lw = lens.offsetWidth || 168;
        const lh = lens.offsetHeight || 168;
        lens.style.display = "block";
        lens.style.left = `${x - lw / 2}px`;
        lens.style.top = `${y - lh / 2}px`;
        lens.style.backgroundImage = `url('${img.src}')`;
        lens.style.backgroundSize = `${rect.width * ZOOM_FACTOR}px ${rect.height * ZOOM_FACTOR}px`;
        lens.style.backgroundPosition = `${-(x * ZOOM_FACTOR - lw / 2)}px ${-(y * ZOOM_FACTOR - lh / 2)}px`;
    }

    img.addEventListener("mousemove", moveLens, { passive: true });
    img.addEventListener("mouseleave", () => { lens.style.display = "none"; });

    // Support tactile complet sur mobile (loupe décalée au-dessus du doigt)
    function moveTouchLens(e) {
        if (!isZoomLensActive) return;
        const t = e.touches && e.touches[0];
        if (!t) return;
        e.preventDefault();
        const rect = img.getBoundingClientRect();
        const x = Math.max(0, Math.min(rect.width, t.clientX - rect.left));
        const y = Math.max(0, Math.min(rect.height, t.clientY - rect.top));
        const lw = lens.offsetWidth || 142;
        const lh = lens.offsetHeight || 142;
        lens.style.display = "block";
        lens.style.left = `${x - lw / 2}px`;
        lens.style.top = `${Math.max(-lh * 0.35, y - lh - 22)}px`;
        lens.style.backgroundImage = `url('${img.src}')`;
        lens.style.backgroundSize = `${rect.width * ZOOM_FACTOR}px ${rect.height * ZOOM_FACTOR}px`;
        lens.style.backgroundPosition = `${-(x * ZOOM_FACTOR - lw / 2)}px ${-(y * ZOOM_FACTOR - lh / 2)}px`;
    }
    img.addEventListener("touchstart", moveTouchLens, { passive: false });
    img.addEventListener("touchmove", moveTouchLens, { passive: false });
    img.addEventListener("touchend", () => { lens.style.display = "none"; }, { passive: true });
}

// Poussière d'or discrète suivant la souris sur le bureau en chêne
function initDeskStardustTrail() {
    if (window.matchMedia("(pointer: coarse)").matches || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let lastTrail = 0;
    document.addEventListener("mousemove", e => {
        const now = performance.now();
        if (now - lastTrail < 52 || !magicCanvas || canvasPaused) return;
        // Uniquement quand on survole l'extérieur du grimoire
        if (e.target && e.target.closest("#book")) return;
        lastTrail = now;
        const isMoon = LIGHT_MODES[currentLightModeIdx]?.id === "moonlight";
        particles.push({
            kind: "burst",
            x: e.clientX,
            y: e.clientY,
            vx: (Math.random() - 0.5) * 0.65,
            vy: -(0.35 + Math.random() * 0.55),
            r: 1.0 + Math.random() * 1.2,
            alpha: 0.65,
            decay: 0.022,
            color: isMoon ? "#a8e6ff" : "#f2d27c"
        });
    }, { passive: true });
}

// Exportation d'une Carte de Dégustation médiévale en PNG (900x1125)
function exportTastingCardPng(entryId = null) {
    const entries = loadGuestbookEntries();
    const entry = entryId ? entries.find(x => x.id === entryId) : entries[0];
    if (!entry) {
        showToast("Ajoutez d'abord une note de dégustation !");
        return;
    }

    const recipe = (DATA.recipes || []).find(r => r.id === entry.recipeId) || DATA.recipes[0];
    const cnv = document.createElement("canvas");
    cnv.width = 900;
    cnv.height = 1125;
    const ctx = cnv.getContext("2d");
    if (!ctx) return;

    // 1. Fond bois sombre extérieur
    const bgGrad = ctx.createRadialGradient(450, 560, 80, 450, 560, 740);
    bgGrad.addColorStop(0, "#2d1a0f");
    bgGrad.addColorStop(1, "#0d0704");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 900, 1125);

    // 2. Feuillet parchemin centré
    const pad = 54;
    const pGrad = ctx.createLinearGradient(pad, pad, 900 - pad, 1125 - pad);
    pGrad.addColorStop(0, "#f5ead1");
    pGrad.addColorStop(0.55, "#ebdcb9");
    pGrad.addColorStop(1, "#dcc79b");
    ctx.fillStyle = pGrad;
    ctx.fillRect(pad, pad, 900 - pad * 2, 1125 - pad * 2);

    // Double bordure dorée médiévale
    ctx.strokeStyle = "#856221";
    ctx.lineWidth = 4;
    ctx.strokeRect(pad + 18, pad + 18, 900 - (pad + 18) * 2, 1125 - (pad + 18) * 2);
    ctx.strokeStyle = "rgba(133, 98, 33, 0.55)";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(pad + 28, pad + 28, 900 - (pad + 28) * 2, 1125 - (pad + 28) * 2);

    // 3. En-tête
    ctx.textAlign = "center";
    ctx.fillStyle = "#856221";
    ctx.font = "600 22px Georgia, serif";
    ctx.fillText("CARNET DE DÉGUSTATION  •  HYDRONEAL", 450, 148);

    // Ligne décorative
    ctx.strokeStyle = "#c9a24b";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(220, 174);
    ctx.lineTo(680, 174);
    ctx.stroke();

    // 4. Nom de la cuvée
    ctx.fillStyle = recipe?.color || "#7a2216";
    ctx.font = "bold 48px Georgia, serif";
    ctx.fillText(recipe ? recipe.name.toUpperCase() : "ÉLIXIR HYDRONEAL", 450, 260);

    ctx.fillStyle = "#5a4028";
    ctx.font = "italic 26px Georgia, serif";
    ctx.fillText(recipe ? `${recipe.subtitle}  •  ${recipe.abv}` : "", 450, 308);

    // 5. Note en étoiles dorées
    const starsCount = Math.max(1, Math.min(5, entry.rating || 5));
    const starsStr = "★".repeat(starsCount) + "☆".repeat(5 - starsCount);
    ctx.fillStyle = "#a87016";
    ctx.font = "bold 52px Georgia, serif";
    ctx.fillText(starsStr, 450, 405);
    ctx.fillStyle = "#7a2216";
    ctx.font = "bold 22px Georgia, serif";
    ctx.fillText(`Note de l'Alchimiste : ${starsCount} / 5`, 450, 446);

    // 6. Citation avec retour à la ligne propre
    ctx.fillStyle = "#24160a";
    ctx.font = "italic 34px Georgia, serif";
    const words = `« ${entry.comment} »`.split(" ");
    const lines = [];
    let currentLine = "";
    words.forEach(w => {
        const test = currentLine ? `${currentLine} ${w}` : w;
        if (ctx.measureText(test).width > 640) {
            lines.push(currentLine);
            currentLine = w;
        } else {
            currentLine = test;
        }
    });
    if (currentLine) lines.push(currentLine);

    let ty = 560;
    lines.slice(0, 6).forEach(ln => {
        ctx.fillText(ln, 450, ty);
        ty += 48;
    });

    // 7. Signature & date
    ctx.fillStyle = "#7a2216";
    ctx.font = "bold 28px Georgia, serif";
    ctx.fillText(`— ${entry.author}`, 450, Math.max(ty + 46, 820));
    ctx.fillStyle = "#6c5236";
    ctx.font = "22px Georgia, serif";
    ctx.fillText(entry.date || "2026", 450, Math.max(ty + 84, 858));

    // 8. Pied de carte
    ctx.strokeStyle = "rgba(133, 98, 33, 0.55)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(260, 962);
    ctx.lineTo(640, 962);
    ctx.stroke();

    ctx.fillStyle = "#5a4028";
    ctx.font = "600 22px Georgia, serif";
    ctx.fillText("Brassé dans l'ombre, partagé dans la lumière", 450, 1004);
    ctx.fillStyle = "#856221";
    ctx.font = "bold 20px Georgia, serif";
    ctx.fillText("www.hydroneal.ca", 450, 1038);

    // Télécharger le PNG
    try {
        const link = document.createElement("a");
        const slug = (recipe?.id || "elixir").replace(/[^a-z0-9\-]/gi, "");
        link.download = `carte-hydroneal-${slug}.png`;
        link.href = cnv.toDataURL("image/png");
        document.body.appendChild(link);
        link.click();
        link.remove();
        playChimeSound();
        showToast("Carte de dégustation PNG téléchargée 🖼️");
    } catch {
        showToast("Impossible d'exporter la carte sur ce navigateur.");
    }
}

// Ambiance sonore procédurale (crépitement doux de feu de cheminée / bougie)
function startFireCrackleAmbience() {
    if (fireCrackleNodes) return;
    try {
        const ctx = getAudioContext();
        if (!ctx) return;

        // Doux bourdonnement chaud de foyer (bruit brun filtré très discret)
        const bufLen = ctx.sampleRate * 3;
        const buf = ctx.createBuffer(1, bufLen, ctx.sampleRate);
        const data = buf.getChannelData(0);
        let last = 0;
        for (let i = 0; i < bufLen; i++) {
            const white = Math.random() * 2 - 1;
            last = (last + 0.02 * white) / 1.02;
            data[i] = last * 1.4;
        }
        const src = ctx.createBufferSource();
        src.buffer = buf;
        src.loop = true;

        const lp = ctx.createBiquadFilter();
        lp.type = "lowpass";
        lp.frequency.value = 180;

        const gain = ctx.createGain();
        gain.gain.value = 0.045;

        src.connect(lp);
        lp.connect(gain);
        gain.connect(ctx.destination);
        src.start();

        // Micro-crépitements aléatoires très légers
        const crackleTimer = setInterval(() => {
            if (!audioEnabled || document.hidden) return;
            if (Math.random() > 0.42) return;
            try {
                const popLen = Math.floor(ctx.sampleRate * 0.018);
                const popBuf = ctx.createBuffer(1, popLen, ctx.sampleRate);
                const pd = popBuf.getChannelData(0);
                for (let j = 0; j < popLen; j++) {
                    pd[j] = (Math.random() * 2 - 1) * Math.exp(-j / (popLen * 0.28));
                }
                const ps = ctx.createBufferSource();
                ps.buffer = popBuf;
                const bp = ctx.createBiquadFilter();
                bp.type = "bandpass";
                bp.frequency.value = 1800 + Math.random() * 2200;
                const pg = ctx.createGain();
                pg.gain.value = 0.022 + Math.random() * 0.025;
                ps.connect(bp);
                bp.connect(pg);
                pg.connect(ctx.destination);
                ps.start();
            } catch {}
        }, 420);

        fireCrackleNodes = { src, gain, crackleTimer };
    } catch {}
}

function stopFireCrackleAmbience() {
    if (!fireCrackleNodes) return;
    try {
        clearInterval(fireCrackleNodes.crackleTimer);
        fireCrackleNodes.src.stop();
        fireCrackleNodes.src.disconnect();
    } catch {}
    fireCrackleNodes = null;
}


// ==========================================================================
// 16. VUE BOUTEILLE GROLSCH 3D INTERACTIVE 360° (Three.js + Secours Canvas 2D)
// ==========================================================================
const BOTTLE_GLASS_PRESETS = [
    { id: "green", label: "🟢 Verre : Vert",    color: 0x1d5c2c, opacity: 0.50, roughness: 0.08, sheen: "#46a35e" },
    { id: "clear", label: "💎 Verre : Cristal", color: 0xe6f4f2, opacity: 0.24, roughness: 0.05, sheen: "#e0f7fa" },
    { id: "amber", label: "🟠 Verre : Ambré",   color: 0x6e310c, opacity: 0.54, roughness: 0.09, sheen: "#d4792a" },
    { id: "smoke", label: "🖤 Verre : Fumé",    color: 0x1a181c, opacity: 0.62, roughness: 0.07, sheen: "#666270" }
];

const bottle3D = {
    isOpen: false,
    initialized: false,
    useFallback2D: false,
    rafId: null,
    currentRecipeId: "sarrasin",
    autoSpin: true,
    isPopped: false,
    glassIdx: 0,
    studioIdx: 0,
    isFrosted: false,
    isLabelFocus: false,
    showingBack: false,
    sloshX: 0,
    sloshZ: 0,
    sloshVelX: 0,
    sloshVelZ: 0,
    liquidGroup: null,
    meniscusMesh: null,
    pedestalGlowMat: null,
    hemiLight: null,
    keyLight: null,
    rimLight: null,
    vaporPoints: null,
    vaporData: [],
    bokehPoints: null,
    bokehData: [],
    activePointers: new Map(),
    lastPinchDist: null,
    internalBubbles: null,
    internalBubbleData: [],
    frostBumpTex: null,

    // Cinématique 3D fluide
    rotY: -0.25,
    rotX: 0.08,
    velY: 0,
    velX: 0,
    targetRotY: null,
    camZ: 34,
    targetCamZ: 34,
    popProgress: 0,
    dragging: false,
    lastPtrX: 0,
    lastPtrY: 0,

    // Objets Three.js
    renderer: null,
    scene: null,
    camera: null,
    bottleGroup: null,
    glassMat: null,
    liquidMat: null,
    frontLabelMesh: null,
    backLabelMesh: null,
    frontBackMesh: null,
    backBackMesh: null,
    stopperPivot: null,
    leverPivot: null,
    leftLight: null,
    rightLight: null,
    fizzyPoints: null,
    fizzyData: [],
    textureCache: {},
    imgCache2D: {},
    maxAniso: 4
};

function getCurrentVisibleRecipeId() {
    if (pageFlip) {
        const cur = pageFlip.getCurrentPageIndex();
        const pages = document.querySelectorAll("#book > .page");
        const visible = [pages[cur], pages[cur + 1]].filter(Boolean);
        const rp = visible.find(p => p.dataset.recipeId);
        if (rp) return rp.dataset.recipeId;
    }
    return bottle3D.currentRecipeId || (DATA.recipes[0]?.id || "sarrasin");
}

function buildBottleRecipeBar() {
    const bar = document.getElementById("bottle-recipe-bar");
    if (!bar) return;
    bar.innerHTML = "";
    (DATA.recipes || []).forEach(r => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "bottle-recipe-pill";
        btn.dataset.rid = r.id;
        btn.style.setProperty("--pill-accent", r.color);
        btn.setAttribute("role", "tab");
        btn.textContent = `${r.icon} ${r.shortName}`;
        btn.addEventListener("click", ev => {
            ev.stopPropagation();
            selectBottleRecipe(r.id);
        });
        bar.appendChild(btn);
    });
}

function openBottle3D(recipeId = null) {
    const modal = document.getElementById("bottle-3d-modal");
    if (!modal) return;

    const targetId = recipeId || getCurrentVisibleRecipeId();
    modal.style.display = "flex";
    bottle3D.isOpen = true;
    syncModalBodyLock();

    buildBottleRecipeBar();
    if (!bottle3D.initialized) {
        initBottle3DScene();
    } else {
        resizeBottle3D();
    }

    // Entrée cinématique 3D fluide
    bottle3D.isLabelFocus = false;
    bottle3D.camZ = 44;
    bottle3D.targetCamZ = 34;
    bottle3D.rotY = -1.15;
    bottle3D.velY = 0.042;
    bottle3D.sloshVelZ += 0.35;

    selectBottleRecipe(targetId);
    applyBottleLightingRig(bottle3D.studioIdx, false);
    updateBottleToolbarUI();

    if (!bottle3D.rafId) {
        bottle3D._lastT = performance.now();
        bottle3D.rafId = requestAnimationFrame(tickBottle3D);
    }
}

function closeBottle3D() {
    const modal = document.getElementById("bottle-3d-modal");
    if (modal) modal.style.display = "none";
    bottle3D.isOpen = false;
    syncModalBodyLock();
    if (bottle3D.rafId) {
        cancelAnimationFrame(bottle3D.rafId);
        bottle3D.rafId = null;
    }
}

function initBottle3DScene() {
    bottle3D.initialized = true;
    const canvas = document.getElementById("bottle-3d-canvas");
    const stage = document.getElementById("bottle-stage-wrap");
    if (!canvas || !stage) return;

    bindBottleStageInput(stage);
    window.addEventListener("resize", () => { if (bottle3D.isOpen) resizeBottle3D(); });

    // Vérifier disponibilité de Three.js + WebGL (sinon secours Canvas 2D)
    if (typeof THREE === "undefined") {
        bottle3D.useFallback2D = true;
        resizeBottle3D();
        return;
    }

    try {
        const renderer = new THREE.WebGLRenderer({
            canvas,
            antialias: true,
            alpha: true,
            preserveDrawingBuffer: true,
            powerPreference: "high-performance"
        });
        canvas.addEventListener("webglcontextlost", ev => {
            ev.preventDefault();
            bottle3D.useFallback2D = true;
            const r = (DATA.recipes || []).find(x => x.id === bottle3D.currentRecipeId);
            if (r) preloadBottle2DImages(r);
            resizeBottle3D();
        }, false);
        canvas.addEventListener("webglcontextrestored", () => {
            bottle3D.useFallback2D = false;
            resizeBottle3D();
        }, false);
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.outputEncoding = THREE.sRGBEncoding;
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.15;
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        bottle3D.renderer = renderer;
        bottle3D.maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy() || 4);

        const scene = new THREE.Scene();
        bottle3D.scene = scene;

        // Carte de réflexion studio-taverne procédurale (reflets réalistes sur le verre Grolsch et l'acier)
        try {
            const envTex = createBottleStudioEnvMap(renderer);
            if (envTex) scene.environment = envTex;
        } catch {}

        const camera = new THREE.PerspectiveCamera(34, 1.5, 0.5, 160);
        camera.position.set(0, 0.5, bottle3D.camZ);
        bottle3D.camera = camera;

        // Éclairage riche d'atelier d'alchimiste (synchronisé aux flammes + studio doux pour lisibilité)
        const hemi = new THREE.HemisphereLight(0xfff1d6, 0x26150b, 0.92);
        scene.add(hemi);
        bottle3D.hemiLight = hemi;

        const keyLight = new THREE.DirectionalLight(0xfff6e5, 1.05);
        keyLight.position.set(10, 22, 18);
        keyLight.castShadow = true;
        keyLight.shadow.mapSize.width = 1024;
        keyLight.shadow.mapSize.height = 1024;
        keyLight.shadow.camera.near = 4;
        keyLight.shadow.camera.far = 65;
        keyLight.shadow.camera.left = -14;
        keyLight.shadow.camera.right = 14;
        keyLight.shadow.camera.top = 18;
        keyLight.shadow.camera.bottom = -16;
        keyLight.shadow.bias = -0.0008;
        scene.add(keyLight);
        bottle3D.keyLight = keyLight;

        const rimLight = new THREE.DirectionalLight(0xffcf82, 0.78);
        rimLight.position.set(-14, 12, -16);
        scene.add(rimLight);
        bottle3D.rimLight = rimLight;

        const leftLight = new THREE.PointLight(0xffa438, 1.45, 55);
        leftLight.position.set(-15, 2, 12);
        scene.add(leftLight);
        bottle3D.leftLight = leftLight;

        const rightLight = new THREE.PointLight(0xffa438, 1.35, 55);
        rightLight.position.set(15, 2, 12);
        scene.add(rightLight);
        bottle3D.rightLight = rightLight;

        // Groupe principal de la bouteille Grolsch
        const group = new THREE.Group();
        group.position.y = -0.3;
        scene.add(group);
        bottle3D.bottleGroup = group;

        // 1. Socle en chêne sombre & anneau laiton incrusté
        const pedestalGeo = new THREE.CylinderGeometry(6.0, 6.4, 0.85, 64);
        const oakTex = createPedestalOakTexture();
        const pedestalMat = new THREE.MeshStandardMaterial({
            color: oakTex ? 0xffffff : 0x23140b,
            map: oakTex || null,
            roughness: 0.74,
            metalness: 0.14
        });
        const pedestal = new THREE.Mesh(pedestalGeo, pedestalMat);
        pedestal.position.y = -12.88;
        pedestal.receiveShadow = true;
        group.add(pedestal);

        // Anneau runique lumineux incrusté dans le socle (respire à la teinte de la cuvée)
        const pedGlowGeo = new THREE.RingGeometry(4.15, 4.55, 64);
        const pedGlowMat = new THREE.MeshBasicMaterial({
            color: 0xd4a135,
            transparent: true,
            opacity: 0.42,
            side: THREE.DoubleSide,
            depthWrite: false
        });
        const pedGlow = new THREE.Mesh(pedGlowGeo, pedGlowMat);
        pedGlow.rotation.x = -Math.PI / 2;
        pedGlow.position.y = -12.44;
        group.add(pedGlow);
        bottle3D.pedestalGlowMat = pedGlowMat;

        const brassRingGeo = new THREE.TorusGeometry(5.35, 0.08, 12, 72);
        const brassMat = new THREE.MeshStandardMaterial({
            color: 0xd4ac54,
            roughness: 0.34,
            metalness: 0.82
        });
        const brassRing = new THREE.Mesh(brassRingGeo, brassMat);
        brassRing.rotation.x = Math.PI / 2;
        brassRing.position.y = -12.44;
        group.add(brassRing);

        // Ombre de contact réaliste sous la base en verre sur le socle de chêne
        const contactShadowTex = createContactShadowTexture();
        if (contactShadowTex) {
            const csMat = new THREE.MeshBasicMaterial({
                map: contactShadowTex,
                transparent: true,
                opacity: 0.72,
                depthWrite: false
            });
            const csDisc = new THREE.Mesh(new THREE.CircleGeometry(4.4, 48), csMat);
            csDisc.rotation.x = -Math.PI / 2;
            csDisc.position.y = -12.43;
            group.add(csDisc);
        }

        // 2. Liquide intérieur coloré selon la cuvée
        const liqPts = [
            new THREE.Vector2(0.0,  -11.20),
            new THREE.Vector2(2.60, -11.75),
            new THREE.Vector2(3.26, -11.40),
            new THREE.Vector2(3.31, -10.80),
            new THREE.Vector2(3.31,  -0.65),
            new THREE.Vector2(3.22,   0.70),
            new THREE.Vector2(2.94,   1.90),
            new THREE.Vector2(2.42,   3.08),
            new THREE.Vector2(1.78,   4.22),
            new THREE.Vector2(1.26,   5.48),
            new THREE.Vector2(1.11,   6.85),
            new THREE.Vector2(0.0,    6.78)
        ];
        const liqGeo = new THREE.LatheGeometry(liqPts, 56);
        const liqMat = new THREE.MeshPhysicalMaterial({
            color: 0x3e1608,
            emissive: 0x260b03,
            emissiveIntensity: 0.45,
            roughness: 0.14,
            metalness: 0.04,
            clearcoat: 0.8,
            transparent: true,
            opacity: 0.92
        });
        const liquidGroup = new THREE.Group();
        group.add(liquidGroup);
        bottle3D.liquidGroup = liquidGroup;

        const liqMesh = new THREE.Mesh(liqGeo, liqMat);
        liqMesh.renderOrder = 1;
        liqMesh.castShadow = true;
        liquidGroup.add(liqMesh);
        bottle3D.liquidMat = liqMat;

        const meniscusGeo = new THREE.TorusGeometry(1.06, 0.05, 12, 44);
        const meniscusMat = new THREE.MeshStandardMaterial({
            color: 0xfff0c2,
            emissive: 0x6b450e,
            emissiveIntensity: 0.35,
            roughness: 0.12,
            metalness: 0.3,
            transparent: true,
            opacity: 0.56
        });
        const meniscus = new THREE.Mesh(meniscusGeo, meniscusMat);
        meniscus.rotation.x = Math.PI / 2;
        meniscus.position.y = 6.84;
        meniscus.renderOrder = 2;
        liquidGroup.add(meniscus);
        bottle3D.meniscusMesh = meniscus;

        // 3. Silhouette authentique de bouteille Grolsch 500 ml (LatheGeometry)
        const glassPts = [
            new THREE.Vector2(0.0,  -11.45),
            new THREE.Vector2(2.15, -12.38),
            new THREE.Vector2(3.26, -12.38),
            new THREE.Vector2(3.52, -12.05),
            new THREE.Vector2(3.56, -11.50),
            new THREE.Vector2(3.56,  -0.50),
            new THREE.Vector2(3.49,   0.75),
            new THREE.Vector2(3.23,   1.98),
            new THREE.Vector2(2.70,   3.18),
            new THREE.Vector2(2.04,   4.30),
            new THREE.Vector2(1.52,   5.52),
            new THREE.Vector2(1.36,   7.55),
            new THREE.Vector2(1.26,   9.48),
            new THREE.Vector2(1.44,   9.82),
            new THREE.Vector2(1.46,  10.22),
            new THREE.Vector2(1.26,  10.56),
            new THREE.Vector2(1.24,  11.45),
            new THREE.Vector2(1.52,  11.78),
            new THREE.Vector2(1.53,  12.22),
            new THREE.Vector2(1.28,  12.46),
            new THREE.Vector2(0.96,  12.40),
            new THREE.Vector2(0.92,  11.20)
        ];
        const glassGeo = new THREE.LatheGeometry(glassPts, 64);
        const preset = BOTTLE_GLASS_PRESETS[bottle3D.glassIdx];
        const glassMat = new THREE.MeshPhysicalMaterial({
            color: preset.color,
            roughness: preset.roughness,
            metalness: 0.06,
            clearcoat: 1.0,
            clearcoatRoughness: 0.05,
            reflectivity: 1.0,
            envMapIntensity: 1.45,
            transparent: true,
            opacity: preset.opacity,
            depthWrite: false
        });
        const glassMesh = new THREE.Mesh(glassGeo, glassMat);
        glassMesh.renderOrder = 2;
        glassMesh.castShadow = true;
        group.add(glassMesh);
        bottle3D.glassMat = glassMat;

        // Collerette en relief embossée sur l'épaule du verre Grolsch
        const shoulderBead = new THREE.Mesh(new THREE.TorusGeometry(3.46, 0.055, 12, 64), glassMat);
        shoulderBead.rotation.x = Math.PI / 2;
        shoulderBead.position.y = 0.58;
        shoulderBead.renderOrder = 2;
        group.add(shoulderBead);

        // 4. Étiquettes Face & Dos incurvées (mises à jour avec le ratio exact au chargement)
        const labelMatOpts = {
            color: 0xffffff,
            roughness: 0.72,
            metalness: 0.04,
            side: THREE.FrontSide
        };
        const backPaperMat = new THREE.MeshStandardMaterial({
            color: 0xe6d4af,
            roughness: 0.85,
            metalness: 0.02,
            side: THREE.BackSide
        });

        const initArc = 2.12; // ~121° (7.6 cm sur circonférence Grolsch)
        const frontGeo = new THREE.CylinderGeometry(3.605, 3.605, 9.45, 48, 1, true, -initArc / 2, initArc);
        const backGeo  = new THREE.CylinderGeometry(3.605, 3.605, 9.45, 48, 1, true, Math.PI - initArc / 2, initArc);

        const frontMesh = new THREE.Mesh(frontGeo, new THREE.MeshStandardMaterial(labelMatOpts));
        frontMesh.position.y = -6.0;
        frontMesh.renderOrder = 3;
        group.add(frontMesh);
        bottle3D.frontLabelMesh = frontMesh;

        const frontBackMesh = new THREE.Mesh(
            new THREE.CylinderGeometry(3.592, 3.592, 9.45, 48, 1, true, -initArc / 2, initArc),
            backPaperMat
        );
        frontBackMesh.position.y = -6.0;
        frontBackMesh.renderOrder = 3;
        group.add(frontBackMesh);
        bottle3D.frontBackMesh = frontBackMesh;

        const backMesh = new THREE.Mesh(backGeo, new THREE.MeshStandardMaterial(labelMatOpts));
        backMesh.position.y = -6.0;
        backMesh.renderOrder = 3;
        group.add(backMesh);
        bottle3D.backLabelMesh = backMesh;

        const backBackMesh = new THREE.Mesh(
            new THREE.CylinderGeometry(3.592, 3.592, 9.45, 48, 1, true, Math.PI - initArc / 2, initArc),
            backPaperMat
        );
        backBackMesh.position.y = -6.0;
        backBackMesh.renderOrder = 3;
        group.add(backBackMesh);
        bottle3D.backBackMesh = backBackMesh;

        // 5. Mécanisme Bouchon Mécanique Grolsch (Porcelaine, Joint Rouge, Fil Acier)
        buildGrolschSwingTop(group);

        // 6. Étincelles d'effervescence au débouchage
        const sparkCount = 44;
        const posArr = new Float32Array(sparkCount * 3);
        for (let i = 0; i < sparkCount; i++) {
            posArr[i * 3] = 0;
            posArr[i * 3 + 1] = -999;
            posArr[i * 3 + 2] = 0;
            bottle3D.fizzyData.push({ x: 0, y: -999, z: 0, vx: 0, vy: 0, vz: 0, life: 0 });
        }
        const fGeo = new THREE.BufferGeometry();
        fGeo.setAttribute("position", new THREE.BufferAttribute(posArr, 3));
        const fMat = new THREE.PointsMaterial({
            color: 0xffe49e,
            size: 0.42,
            transparent: true,
            opacity: 0.9,
            depthWrite: false
        });
        const fPts = new THREE.Points(fGeo, fMat);
        fPts.renderOrder = 5;
        group.add(fPts);
        bottle3D.fizzyPoints = fPts;

        // 7. Micro-bulles internes flottant doucement dans l'élixir
        const bCount = 26;
        const bPos = new Float32Array(bCount * 3);
        bottle3D.internalBubbleData = [];
        for (let i = 0; i < bCount; i++) {
            const ang = Math.random() * Math.PI * 2;
            const rad = 0.4 + Math.random() * 2.4;
            const y = -10.5 + Math.random() * 15.5;
            bPos[i * 3] = Math.cos(ang) * rad;
            bPos[i * 3 + 1] = y;
            bPos[i * 3 + 2] = Math.sin(ang) * rad;
            bottle3D.internalBubbleData.push({ ang, rad, y, speed: 0.55 + Math.random() * 1.15 });
        }
        const ibGeo = new THREE.BufferGeometry();
        ibGeo.setAttribute("position", new THREE.BufferAttribute(bPos, 3));
        const ibMat = new THREE.PointsMaterial({
            color: 0xfff5d6,
            size: 0.19,
            transparent: true,
            opacity: 0.52,
            depthWrite: false
        });
        const ibPts = new THREE.Points(ibGeo, ibMat);
        ibPts.renderOrder = 2;
        group.add(ibPts);
        bottle3D.internalBubbles = ibPts;

        // 8. Brume fraîche volumétrique s'échappant du goulot au débouchage (POP!)
        const vCount = 24;
        const vPos = new Float32Array(vCount * 3);
        bottle3D.vaporData = [];
        for (let i = 0; i < vCount; i++) {
            vPos[i * 3] = 0; vPos[i * 3 + 1] = -999; vPos[i * 3 + 2] = 0;
            bottle3D.vaporData.push({ x: 0, y: -999, z: 0, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 1.5 });
        }
        const vGeo = new THREE.BufferGeometry();
        vGeo.setAttribute("position", new THREE.BufferAttribute(vPos, 3));
        const softDiscTex = createSoftGlowDiscTexture();
        const vMat = new THREE.PointsMaterial({
            color: 0xf4f9ff,
            map: softDiscTex || null,
            size: 2.8,
            transparent: true,
            opacity: 0.34,
            depthWrite: false
        });
        const vPts = new THREE.Points(vGeo, vMat);
        vPts.renderOrder = 6;
        group.add(vPts);
        bottle3D.vaporPoints = vPts;

        // 9. Poussières d'or / Bokeh 3D flottant dans l'air autour de la bouteille
        const bkCount = 34;
        const bkPos = new Float32Array(bkCount * 3);
        bottle3D.bokehData = [];
        for (let i = 0; i < bkCount; i++) {
            const ang = Math.random() * Math.PI * 2;
            const rad = 6.2 + Math.random() * 8.5;
            const y = -11 + Math.random() * 24;
            bkPos[i * 3] = Math.cos(ang) * rad;
            bkPos[i * 3 + 1] = y;
            bkPos[i * 3 + 2] = Math.sin(ang) * rad;
            bottle3D.bokehData.push({ ang, rad, y, speedY: 0.25 + Math.random() * 0.45, speedA: (Math.random() - 0.5) * 0.25 });
        }
        const bkGeo = new THREE.BufferGeometry();
        bkGeo.setAttribute("position", new THREE.BufferAttribute(bkPos, 3));
        const bkMat = new THREE.PointsMaterial({
            color: 0xffdf94,
            map: softDiscTex || null,
            size: 0.85,
            transparent: true,
            opacity: 0.58,
            blending: THREE.AdditiveBlending,
            depthWrite: false
        });
        const bkPts = new THREE.Points(bkGeo, bkMat);
        bkPts.renderOrder = 4;
        scene.add(bkPts);
        bottle3D.bokehPoints = bkPts;

        resizeBottle3D();
    } catch (err) {
        console.warn("Bascule en vue bouteille 2.5D :", err);
        bottle3D.useFallback2D = true;
        resizeBottle3D();
    }
}

function buildGrolschSwingTop(group) {
    const steelMat = new THREE.MeshStandardMaterial({
        color: 0xdce2e8,
        roughness: 0.22,
        metalness: 0.92
    });
    const porcelainMat = new THREE.MeshPhysicalMaterial({
        color: 0xf7f2e8,
        roughness: 0.16,
        metalness: 0.02,
        clearcoat: 0.85,
        clearcoatRoughness: 0.1
    });
    const rubberMat = new THREE.MeshStandardMaterial({
        color: 0xc93a22,
        roughness: 0.65,
        metalness: 0.04
    });

    // Collier métallique autour du goulot + pivots latéraux
    const collar = new THREE.Mesh(new THREE.TorusGeometry(1.46, 0.068, 12, 40), steelMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 10.05;
    group.add(collar);

    [-1.48, 1.48].forEach(sx => {
        const lug = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 14), steelMat);
        lug.position.set(sx, 10.05, 0);
        group.add(lug);
    });

    // Pivot arrière du bouchon en porcelaine (s'ouvre vers l'arrière en basculant sur X)
    const stopperPivot = new THREE.Group();
    stopperPivot.position.set(0, 10.12, -1.42);
    group.add(stopperPivot);
    bottle3D.stopperPivot = stopperPivot;

    // Joint conique en caoutchouc rouge-orangé Grolsch
    const gasket = new THREE.Mesh(new THREE.CylinderGeometry(1.06, 0.92, 0.44, 36), rubberMat);
    gasket.position.set(0, 2.30, 1.42);
    stopperPivot.add(gasket);

    const gasketFlange = new THREE.Mesh(new THREE.TorusGeometry(1.12, 0.14, 12, 36), rubberMat);
    gasketFlange.rotation.x = Math.PI / 2;
    gasketFlange.position.set(0, 2.52, 1.42);
    stopperPivot.add(gasketFlange);

    // Tête de bouchon en porcelaine blanche bombée
    const capPts = [
        new THREE.Vector2(0.0,  0.0),
        new THREE.Vector2(1.18, 0.0),
        new THREE.Vector2(1.24, 0.24),
        new THREE.Vector2(1.14, 0.62),
        new THREE.Vector2(0.86, 0.94),
        new THREE.Vector2(0.42, 1.12),
        new THREE.Vector2(0.0,  1.16)
    ];
    const capMesh = new THREE.Mesh(new THREE.LatheGeometry(capPts, 40), porcelainMat);
    capMesh.position.set(0, 2.54, 1.42);
    stopperPivot.add(capMesh);

    // Étrier supérieur en fil d'acier reliant les pivots au chapeau porcelaine
    [-1, 1].forEach(dir => {
        const armCurve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(dir * 1.48, -0.06, 1.42),
            new THREE.Vector3(dir * 1.66,  1.15, 1.42),
            new THREE.Vector3(dir * 1.50,  2.42, 1.42),
            new THREE.Vector3(dir * 1.05,  3.12, 1.42)
        ]);
        const arm = new THREE.Mesh(new THREE.TubeGeometry(armCurve, 24, 0.062, 10, false), steelMat);
        stopperPivot.add(arm);
    });

    // Boucle de verrouillage avant (levier fil d'acier caractéristique Grolsch)
    const leverPivot = new THREE.Group();
    leverPivot.position.set(0, 10.05, 0);
    group.add(leverPivot);
    bottle3D.leverPivot = leverPivot;

    const leverCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-1.48,  0.0,  0.0),
        new THREE.Vector3(-1.62, -0.65, 0.95),
        new THREE.Vector3(-0.92, -2.15, 1.62),
        new THREE.Vector3( 0.0,  -2.42, 1.76),
        new THREE.Vector3( 0.92, -2.15, 1.62),
        new THREE.Vector3( 1.62, -0.65, 0.95),
        new THREE.Vector3( 1.48,  0.0,  0.0)
    ]);
    const leverMesh = new THREE.Mesh(new THREE.TubeGeometry(leverCurve, 36, 0.065, 10, false), steelMat);
    leverPivot.add(leverMesh);
}

function selectBottleRecipe(recipeId) {
    const recipe = (DATA.recipes || []).find(r => r.id === recipeId) || DATA.recipes[0];
    if (!recipe) return;
    bottle3D.currentRecipeId = recipe.id;

    // Mise à jour en-tête & sélecteur
    const titleEl = document.getElementById("bottle-3d-title");
    const metaEl = document.getElementById("bottle-3d-meta");
    const glowEl = document.getElementById("bottle-stage-glow");
    if (titleEl) titleEl.textContent = `${recipe.icon} ${recipe.name}`;
    if (metaEl) metaEl.textContent = `${recipe.abv} • ${recipe.subtitle} • Servir à ${recipe.temp}`;
    if (glowEl) glowEl.style.setProperty("--bottle-glow", recipe.color);

    document.querySelectorAll("#bottle-recipe-bar .bottle-recipe-pill").forEach(p => {
        const active = p.dataset.rid === recipe.id;
        p.classList.toggle("active", active);
        p.setAttribute("aria-selected", active ? "true" : "false");
    });

    // Mise à jour couleur du liquide 3D
    if (bottle3D.liquidMat && typeof THREE !== "undefined") {
        bottle3D.liquidMat.color.set(recipe.liquidColor || recipe.color || "#a87016");
        bottle3D.liquidMat.emissive.set(recipe.liquidEmissive || "#3a1e06");
    }
    if (bottle3D.fizzyPoints) {
        bottle3D.fizzyPoints.material.color.set(recipe.liquidColor || "#ffe49e");
    }
    if (bottle3D.pedestalGlowMat) {
        bottle3D.pedestalGlowMat.color.set(recipe.liquidColor || recipe.color || "#d4a135");
    }
    bottle3D.sloshVelZ += 0.28;

    // Charger les étiquettes Face & Dos sur la bouteille
    if (!bottle3D.useFallback2D && bottle3D.frontLabelMesh && bottle3D.backLabelMesh) {
        applyBottleLabelTexture(recipe.frontImg, "front", recipe.id);
        applyBottleLabelTexture(recipe.backImg, "back", recipe.id);
    } else {
        preloadBottle2DImages(recipe);
    }
}

function applyBottleLabelTexture(url, side, expectedRecipeId = null) {
    const loadingEl = document.getElementById("bottle-loading");
    const applyTex = tex => {
        if (expectedRecipeId && bottle3D.currentRecipeId !== expectedRecipeId) return;
        const img = tex.image;
        const aspect = (img && img.naturalWidth && img.naturalHeight)
            ? (img.naturalWidth / img.naturalHeight)
            : 0.81;

        const R = 3.605;
        const H = 9.45;
        const arc = Math.min(2.45, Math.max(1.78, (H * aspect) / R));
        const thetaStart = side === "front" ? (-arc / 2) : (Math.PI - arc / 2);

        const targetMesh = side === "front" ? bottle3D.frontLabelMesh : bottle3D.backLabelMesh;
        const backMesh   = side === "front" ? bottle3D.frontBackMesh  : bottle3D.backBackMesh;

        if (targetMesh) {
            targetMesh.geometry.dispose();
            targetMesh.geometry = new THREE.CylinderGeometry(R, R, H, 52, 1, true, thetaStart, arc);
            targetMesh.material.map = tex;
            targetMesh.material.needsUpdate = true;
        }
        if (backMesh) {
            backMesh.geometry.dispose();
            backMesh.geometry = new THREE.CylinderGeometry(R - 0.013, R - 0.013, H, 52, 1, true, thetaStart, arc);
        }
        if (loadingEl) loadingEl.style.display = "none";
    };

    if (bottle3D.textureCache[url]) {
        applyTex(bottle3D.textureCache[url]);
        return;
    }

    if (loadingEl) loadingEl.style.display = "flex";
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
        try {
            const tex = new THREE.Texture(img);
            tex.encoding = THREE.sRGBEncoding;
            tex.anisotropy = bottle3D.maxAniso;
            tex.needsUpdate = true;
            bottle3D.textureCache[url] = tex;
            applyTex(tex);
        } catch {
            // Si file:// bloque l'upload texture WebGL, basculer proprement en Canvas 2D
            bottle3D.useFallback2D = true;
            if (loadingEl) loadingEl.style.display = "none";
            const r = (DATA.recipes || []).find(x => x.id === bottle3D.currentRecipeId);
            if (r) preloadBottle2DImages(r);
        }
    };
    img.onerror = () => {
        if (loadingEl) loadingEl.style.display = "none";
    };
    img.src = url;
}

function preloadBottle2DImages(recipe) {
    [recipe.frontImg, recipe.backImg].forEach(src => {
        if (bottle3D.imgCache2D[src]) return;
        const im = new Image();
        im.onload = () => { bottle3D.imgCache2D[src] = im; };
        im.src = src;
    });
}

function bindBottleStageInput(stage) {
    window.addEventListener("orientationchange", () => {
        if (bottle3D.isOpen) setTimeout(resizeBottle3D, 250);
    });

    stage.addEventListener("pointerdown", e => {
        bottle3D.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        bottle3D.targetRotY = null;
        if (bottle3D.activePointers.size === 1) {
            bottle3D.dragging = true;
            bottle3D.lastPtrX = e.clientX;
            bottle3D.lastPtrY = e.clientY;
            bottle3D.velY = 0;
            bottle3D.velX = 0;
        } else if (bottle3D.activePointers.size === 2) {
            bottle3D.dragging = false;
            const pts = Array.from(bottle3D.activePointers.values());
            bottle3D.lastPinchDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        }
        stage.setPointerCapture?.(e.pointerId);
    });

    stage.addEventListener("pointermove", e => {
        if (!bottle3D.activePointers.has(e.pointerId)) return;
        bottle3D.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

        // Pinch-to-Zoom 2 doigts sur mobile
        if (bottle3D.activePointers.size === 2) {
            const pts = Array.from(bottle3D.activePointers.values());
            const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
            if (bottle3D.lastPinchDist !== null) {
                const delta = dist - bottle3D.lastPinchDist;
                bottle3D.targetCamZ = Math.max(20, Math.min(46, bottle3D.targetCamZ - delta * 0.085));
            }
            bottle3D.lastPinchDist = dist;
            return;
        }

        if (!bottle3D.dragging) return;
        const dx = e.clientX - bottle3D.lastPtrX;
        const dy = e.clientY - bottle3D.lastPtrY;
        bottle3D.lastPtrX = e.clientX;
        bottle3D.lastPtrY = e.clientY;

        bottle3D.rotY += dx * 0.012;
        bottle3D.rotX = Math.max(-0.38, Math.min(0.46, bottle3D.rotX + dy * 0.006));
        bottle3D.velY = dx * 0.008;
        bottle3D.velX = dy * 0.003;
        bottle3D.sloshVelZ = Math.max(-1.4, Math.min(1.4, bottle3D.sloshVelZ - dx * 0.0085));
        bottle3D.sloshVelX = Math.max(-1.4, Math.min(1.4, bottle3D.sloshVelX + dy * 0.007));
    });

    const endPtr = e => {
        bottle3D.activePointers.delete(e.pointerId);
        if (bottle3D.activePointers.size < 2) bottle3D.lastPinchDist = null;
        if (bottle3D.activePointers.size === 0) bottle3D.dragging = false;
    };
    stage.addEventListener("pointerup", endPtr);
    stage.addEventListener("pointercancel", endPtr);

    stage.addEventListener("wheel", e => {
        e.preventDefault();
        zoomBottle3D(e.deltaY < 0 ? 1 : -1);
    }, { passive: false });

    stage.addEventListener("dblclick", e => {
        e.preventDefault();
        toggleBottlePop();
    });
}

function resizeBottle3D() {
    const stage = document.getElementById("bottle-stage-wrap");
    const canvas = document.getElementById("bottle-3d-canvas");
    if (!stage || !canvas) return;
    const w = Math.max(260, stage.clientWidth);
    const h = Math.max(260, stage.clientHeight);

    if (!bottle3D.useFallback2D && bottle3D.renderer && bottle3D.camera) {
        bottle3D.renderer.setSize(w, h, false);
        bottle3D.camera.aspect = w / h;
        bottle3D.camera.updateProjectionMatrix();
    } else {
        canvas.width = w;
        canvas.height = h;
    }
}

function toggleBottleAutoSpin() {
    bottle3D.autoSpin = !bottle3D.autoSpin;
    bottle3D.targetRotY = null;
    updateBottleToolbarUI();
}

function flipBottleSide() {
    bottle3D.autoSpin = false;
    // Normaliser l'angle actuel entre -PI et PI
    const norm = Math.atan2(Math.sin(bottle3D.rotY), Math.cos(bottle3D.rotY));
    const currentlyFront = Math.abs(norm) < Math.PI / 2;
    const desired = currentlyFront ? Math.PI : 0;
    // Choisir le chemin le plus court depuis rotY actuel
    let diff = desired - norm;
    if (diff > Math.PI) diff -= Math.PI * 2;
    if (diff < -Math.PI) diff += Math.PI * 2;
    bottle3D.targetRotY = bottle3D.rotY + diff;
    bottle3D.showingBack = currentlyFront;
    updateBottleToolbarUI();
}

function toggleBottlePop() {
    bottle3D.isPopped = !bottle3D.isPopped;
    playBottlePopSound(bottle3D.isPopped);
    triggerHaptic(bottle3D.isPopped ? [20, 28, 16] : 12);
    updateBottleToolbarUI();

    if (bottle3D.isPopped) {
        triggerBottleFizzBurst();
        triggerBottleVaporPlume();
        bottle3D.sloshVelX += 0.48;
        pulseDeskCircle();
        showToast("🍾 POP ! Bouchon Grolsch ouvert — santé !");
    } else {
        showToast("🔒 Bouchon mécanique refermé");
    }
}

function triggerBottleFizzBurst() {
    bottle3D.fizzyData.forEach(p => {
        const ang = Math.random() * Math.PI * 2;
        const rad = Math.random() * 0.65;
        p.x = Math.cos(ang) * rad;
        p.y = 12.2 + Math.random() * 0.5;
        p.z = Math.sin(ang) * rad;
        p.vx = Math.cos(ang) * (0.8 + Math.random() * 1.8);
        p.vy = 5.5 + Math.random() * 6.5;
        p.vz = Math.sin(ang) * (0.8 + Math.random() * 1.8);
        p.life = 0.8 + Math.random() * 0.7;
    });
}

function cycleBottleGlass() {
    bottle3D.glassIdx = (bottle3D.glassIdx + 1) % BOTTLE_GLASS_PRESETS.length;
    const preset = BOTTLE_GLASS_PRESETS[bottle3D.glassIdx];
    if (bottle3D.glassMat) {
        bottle3D.glassMat.color.setHex(preset.color);
        bottle3D.glassMat.opacity = bottle3D.isFrosted ? Math.min(0.68, preset.opacity + 0.14) : preset.opacity;
        bottle3D.glassMat.roughness = bottle3D.isFrosted ? 0.34 : preset.roughness;
        bottle3D.glassMat.needsUpdate = true;
    }
    updateBottleToolbarUI();
    showToast(`Teinte : ${preset.label}`);
}

function zoomBottle3D(dir) {
    bottle3D.targetCamZ = Math.max(21, Math.min(46, bottle3D.targetCamZ - dir * 3.4));
}

function updateBottleToolbarUI() {
    const spinBtn = document.getElementById("bottle-spin-btn");
    if (spinBtn) spinBtn.classList.toggle("active", bottle3D.autoSpin);

    const flipBtn = document.getElementById("bottle-flip-btn");
    if (flipBtn) {
        const norm = Math.atan2(Math.sin(bottle3D.rotY), Math.cos(bottle3D.rotY));
        const isFront = Math.abs(norm) < Math.PI / 2;
        flipBtn.textContent = isFront ? "🔄 Voir le Dos" : "🔄 Voir la Face";
    }

    const popBtn = document.getElementById("bottle-pop-btn");
    if (popBtn) {
        popBtn.classList.toggle("popped", bottle3D.isPopped);
        popBtn.textContent = bottle3D.isPopped ? "🔒 Refermer" : "🍾 Déboucher";
    }

    const glassBtn = document.getElementById("bottle-glass-btn");
    if (glassBtn) {
        glassBtn.textContent = BOTTLE_GLASS_PRESETS[bottle3D.glassIdx].label;
    }
    const frostBtn = document.getElementById("bottle-frost-btn");
    if (frostBtn) {
        frostBtn.classList.toggle("active", bottle3D.isFrosted);
        frostBtn.textContent = bottle3D.isFrosted ? "❄️ Givrée : On" : "❄️ Givrée";
    }
    const focusLblBtn = document.getElementById("bottle-label-focus-btn");
    if (focusLblBtn) {
        focusLblBtn.classList.toggle("active", bottle3D.isLabelFocus);
        focusLblBtn.textContent = bottle3D.isLabelFocus ? "🔎 Vue Globale" : "🔎 Lire";
    }
    const lightBtn = document.getElementById("bottle-light-btn");
    if (lightBtn) {
        const rig = BOTTLE_STUDIO_RIGS[bottle3D.studioIdx] || BOTTLE_STUDIO_RIGS[0];
        lightBtn.textContent = rig.label;
    }
}

// Bruitage réaliste Web Audio : "POP !" du bouchon mécanique Grolsch + effervescence
function playBottlePopSound(isOpening) {
    try {
        const ctx = getAudioContext();
        if (!ctx) return;
        const now = ctx.currentTime;

        if (isOpening) {
            // Impulsion "POP" creuse du bouchon porcelaine
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = "sine";
            osc.frequency.setValueAtTime(165, now);
            osc.frequency.exponentialRampToValueAtTime(620, now + 0.048);
            osc.frequency.exponentialRampToValueAtTime(190, now + 0.11);
            gain.gain.setValueAtTime(0.001, now);
            gain.gain.linearRampToValueAtTime(0.32, now + 0.012);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(now);
            osc.stop(now + 0.15);

            // Léger pschitt pétillant juste après
            const dur = 0.42;
            const len = Math.floor(ctx.sampleRate * dur);
            const buf = ctx.createBuffer(1, len, ctx.sampleRate);
            const d = buf.getChannelData(0);
            for (let i = 0; i < len; i++) {
                d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.36));
            }
            const src = ctx.createBufferSource();
            src.buffer = buf;
            const hp = ctx.createBiquadFilter();
            hp.type = "highpass";
            hp.frequency.value = 2600;
            const fg = ctx.createGain();
            fg.gain.value = 0.08;
            src.connect(hp);
            hp.connect(fg);
            fg.connect(ctx.destination);
            src.start(now + 0.035);
        } else {
            // Claquement métallique sec du fermoir Grolsch
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = "triangle";
            osc.frequency.setValueAtTime(480, now);
            osc.frequency.exponentialRampToValueAtTime(160, now + 0.055);
            gain.gain.setValueAtTime(0.18, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(now);
            osc.stop(now + 0.07);
        }
    } catch {}
}

function tickBottle3D(now) {
    if (!bottle3D.isOpen) {
        bottle3D.rafId = null;
        return;
    }

    const dt = Math.min(0.05, (now - (bottle3D._lastT || now)) / 1000);
    bottle3D._lastT = now;

    // Cinématique de rotation
    if (!bottle3D.dragging) {
        if (bottle3D.targetRotY !== null) {
            const diff = bottle3D.targetRotY - bottle3D.rotY;
            bottle3D.rotY += diff * Math.min(1, dt * 7.5);
            if (Math.abs(diff) < 0.005) {
                bottle3D.rotY = bottle3D.targetRotY;
                bottle3D.targetRotY = null;
                updateBottleToolbarUI();
            }
        } else if (bottle3D.autoSpin) {
            bottle3D.rotY += dt * 0.52;
        } else {
            bottle3D.rotY += bottle3D.velY;
            bottle3D.velY *= Math.pow(0.05, dt);
        }
        bottle3D.rotX += (0.06 - bottle3D.rotX) * Math.min(1, dt * 1.4);
    }

    // Animation ressort du bouchon mécanique Grolsch
    const targetPop = bottle3D.isPopped ? 1 : 0;
    bottle3D.popProgress += (targetPop - bottle3D.popProgress) * Math.min(1, dt * 9.5);

    // Zoom caméra lissé
    bottle3D.camZ += (bottle3D.targetCamZ - bottle3D.camZ) * Math.min(1, dt * 8.0);

    if (!bottle3D.useFallback2D && bottle3D.renderer && bottle3D.scene && bottle3D.camera) {
        const targetCamY = bottle3D.isLabelFocus ? -5.1 : 0.5;
        const targetLookY = bottle3D.isLabelFocus ? -5.6 : -0.3;
        bottle3D.camera.position.y += (targetCamY - bottle3D.camera.position.y) * Math.min(1, dt * 7.0);
        bottle3D.camera.position.z = bottle3D.camZ;
        bottle3D.camera.lookAt(0, targetLookY, 0);

        if (bottle3D.bottleGroup) {
            bottle3D.bottleGroup.rotation.y = bottle3D.rotY;
            bottle3D.bottleGroup.rotation.x = bottle3D.rotX;
        }
        if (bottle3D.stopperPivot) {
            bottle3D.stopperPivot.rotation.x = -1.98 * bottle3D.popProgress;
        }
        if (bottle3D.leverPivot) {
            bottle3D.leverPivot.rotation.x = -1.18 * bottle3D.popProgress;
        }

        // Éclairage dynamique selon le rig studio 3D actif (Taverne respire avec les flammes !)
        const rigSpec = BOTTLE_STUDIO_RIGS[bottle3D.studioIdx] || BOTTLE_STUDIO_RIGS[0];
        if (rigSpec.id === "tavern") {
            const isMoon = LIGHT_MODES[currentLightModeIdx]?.id === "moonlight";
            const lightHex = isMoon ? 0x8ad8ff : 0xffa438;
            if (bottle3D.leftLight) {
                bottle3D.leftLight.color.setHex(lightHex);
                bottle3D.leftLight.intensity = 1.55 * (fireState.left.intensity || 0.88) * Math.max(0.28, fireState.left.litLevel);
            }
            if (bottle3D.rightLight) {
                bottle3D.rightLight.color.setHex(lightHex);
                bottle3D.rightLight.intensity = 1.45 * (fireState.right.intensity || 0.88) * Math.max(0.28, fireState.right.litLevel);
            }
        }

        // Physique de ballottement fluide du liquide (oscillateur harmonique amorti)
        const kSpring = 26;
        const kDamp = 4.6;
        bottle3D.sloshVelX += (-kSpring * bottle3D.sloshX - kDamp * bottle3D.sloshVelX) * dt;
        bottle3D.sloshVelZ += (-kSpring * bottle3D.sloshZ - kDamp * bottle3D.sloshVelZ) * dt;
        bottle3D.sloshX = Math.max(-0.22, Math.min(0.22, bottle3D.sloshX + bottle3D.sloshVelX * dt));
        bottle3D.sloshZ = Math.max(-0.22, Math.min(0.22, bottle3D.sloshZ + bottle3D.sloshVelZ * dt));
        if (bottle3D.meniscusMesh) {
            bottle3D.meniscusMesh.rotation.x = Math.PI / 2 + bottle3D.sloshX * 0.9;
            bottle3D.meniscusMesh.rotation.y = bottle3D.sloshZ * 0.9;
        }
        if (bottle3D.pedestalGlowMat) {
            bottle3D.pedestalGlowMat.opacity = 0.28 + 0.16 * (0.5 + 0.5 * Math.sin(now * 0.0032));
        }

        // Brume fraîche volumétrique sortant du goulot ouvert
        if (bottle3D.vaporPoints && bottle3D.vaporData.length) {
            const vAttr = bottle3D.vaporPoints.geometry.attributes.position;
            let vActive = 0;
            for (let i = 0; i < bottle3D.vaporData.length; i++) {
                const v = bottle3D.vaporData[i];
                if (v.life > 0) {
                    vActive++;
                    v.x += (v.vx + Math.sin(now * 0.003 + i) * 0.28) * dt;
                    v.y += v.vy * dt;
                    v.z += v.vz * dt;
                    v.life -= dt;
                    vAttr.setXYZ(i, v.x, v.y, v.z);
                } else if (bottle3D.isPopped && Math.random() < 0.06) {
                    const ang = Math.random() * Math.PI * 2;
                    v.x = Math.cos(ang) * 0.35;
                    v.y = 12.25;
                    v.z = Math.sin(ang) * 0.35;
                    v.vx = Math.cos(ang) * (0.35 + Math.random() * 0.45);
                    v.vy = 1.6 + Math.random() * 1.4;
                    v.vz = Math.sin(ang) * (0.35 + Math.random() * 0.45);
                    v.life = 1.2 + Math.random() * 0.8;
                    vAttr.setXYZ(i, v.x, v.y, v.z);
                } else {
                    vAttr.setXYZ(i, 0, -999, 0);
                }
            }
            vAttr.needsUpdate = true;
            bottle3D.vaporPoints.visible = vActive > 0 || bottle3D.isPopped;
        }

        // Bokeh 3D atmosphérique orbitant autour de la bouteille
        if (bottle3D.bokehPoints && bottle3D.bokehData.length) {
            const bkAttr = bottle3D.bokehPoints.geometry.attributes.position;
            for (let i = 0; i < bottle3D.bokehData.length; i++) {
                const bk = bottle3D.bokehData[i];
                bk.ang += bk.speedA * dt;
                bk.y += bk.speedY * dt;
                if (bk.y > 14) bk.y = -12;
                bkAttr.setXYZ(i, Math.cos(bk.ang) * bk.rad, bk.y, Math.sin(bk.ang) * bk.rad);
            }
            bkAttr.needsUpdate = true;
        }

        // Particules d'effervescence au goulot
        if (bottle3D.fizzyPoints) {
            const posAttr = bottle3D.fizzyPoints.geometry.attributes.position;
            let activeCount = 0;
            for (let i = 0; i < bottle3D.fizzyData.length; i++) {
                const p = bottle3D.fizzyData[i];
                if (p.life > 0) {
                    activeCount++;
                    p.x += p.vx * dt;
                    p.y += p.vy * dt;
                    p.z += p.vz * dt;
                    p.vy -= 5.8 * dt;
                    p.life -= dt;
                    posAttr.setXYZ(i, p.x, p.y, p.z);
                } else if (bottle3D.isPopped && Math.random() < 0.04) {
                    const ang = Math.random() * Math.PI * 2;
                    p.x = Math.cos(ang) * 0.4;
                    p.y = 12.1;
                    p.z = Math.sin(ang) * 0.4;
                    p.vx = Math.cos(ang) * 0.45;
                    p.vy = 2.2 + Math.random() * 2.2;
                    p.vz = Math.sin(ang) * 0.45;
                    p.life = 0.65;
                    posAttr.setXYZ(i, p.x, p.y, p.z);
                } else {
                    posAttr.setXYZ(i, 0, -999, 0);
                }
            }
            posAttr.needsUpdate = true;
            bottle3D.fizzyPoints.visible = activeCount > 0 || bottle3D.isPopped;
        }

        // Micro-bulles internes montant doucement dans le liquide
        if (bottle3D.internalBubbles && bottle3D.internalBubbleData.length) {
            const bAttr = bottle3D.internalBubbles.geometry.attributes.position;
            const speedMul = bottle3D.isPopped ? 2.4 : 1.0;
            for (let i = 0; i < bottle3D.internalBubbleData.length; i++) {
                const b = bottle3D.internalBubbleData[i];
                b.y += b.speed * speedMul * dt;
                if (b.y > 5.8) b.y = -10.8;
                const maxR = b.y > -0.5 ? Math.max(0.75, 2.8 - (b.y + 0.5) * 0.32) : 2.85;
                const rCur = Math.min(b.rad, maxR);
                const wobble = Math.sin(now * 0.002 + i) * 0.12;
                bAttr.setXYZ(i, Math.cos(b.ang + wobble) * rCur, b.y, Math.sin(b.ang + wobble) * rCur);
            }
            bAttr.needsUpdate = true;
        }

        bottle3D.renderer.render(bottle3D.scene, bottle3D.camera);
    } else {
        renderBottleFallback2D();
    }

    bottle3D.rafId = requestAnimationFrame(tickBottle3D);
}

// Secours Canvas 2D fluide (si WebGL indisponible ou fichier ouvert en file://)
function renderBottleFallback2D() {
    const cnv = document.getElementById("bottle-3d-canvas");
    if (!cnv) return;
    const ctx = cnv.getContext("2d");
    if (!ctx) return;
    const W = cnv.width;
    const H = cnv.height;
    ctx.clearRect(0, 0, W, H);

    const recipe = (DATA.recipes || []).find(r => r.id === bottle3D.currentRecipeId) || DATA.recipes[0];
    const preset = BOTTLE_GLASS_PRESETS[bottle3D.glassIdx];
    const scale = (34 / bottle3D.camZ) * Math.min(W / 320, H / 420);
    const cx = W * 0.5;
    const cy = H * 0.54;
    const bw = 118 * scale;
    const bh = 250 * scale;

    ctx.save();
    // Socle
    ctx.fillStyle = "rgba(0,0,0,0.6)";
    ctx.beginPath();
    ctx.ellipse(cx, cy + bh * 0.54, bw * 0.82, 16 * scale, 0, 0, Math.PI * 2);
    ctx.fill();

    // Corps Grolsch
    const gCol = preset.id === "green" ? "#1e552c" : (preset.id === "amber" ? "#6d320e" : (recipe?.liquidColor || "#a87016"));
    const bodyGrad = ctx.createLinearGradient(cx - bw / 2, cy, cx + bw / 2, cy);
    bodyGrad.addColorStop(0, "#0c140e");
    bodyGrad.addColorStop(0.28, gCol);
    bodyGrad.addColorStop(0.58, recipe?.liquidColor || gCol);
    bodyGrad.addColorStop(1, "#090f0a");
    ctx.fillStyle = bodyGrad;
    drawSafeRoundedRect(ctx, cx - bw / 2, cy - bh * 0.16, bw, bh * 0.68, 12 * scale);
    ctx.fill();

    // Épaule + Goulot
    ctx.beginPath();
    ctx.moveTo(cx - bw / 2, cy - bh * 0.14);
    ctx.quadraticCurveTo(cx - bw * 0.42, cy - bh * 0.42, cx - bw * 0.18, cy - bh * 0.56);
    ctx.lineTo(cx + bw * 0.18, cy - bh * 0.56);
    ctx.quadraticCurveTo(cx + bw * 0.42, cy - bh * 0.42, cx + bw / 2, cy - bh * 0.14);
    ctx.closePath();
    ctx.fill();

    // Bouchon porcelaine
    const popOff = bottle3D.popProgress * 28 * scale;
    ctx.fillStyle = "#c93a22";
    ctx.fillRect(cx - bw * 0.15 + popOff, cy - bh * 0.58 - popOff * 0.4, bw * 0.30, 8 * scale);
    ctx.fillStyle = "#f7f2e8";
    ctx.beginPath();
    ctx.arc(cx + popOff, cy - bh * 0.59 - popOff * 0.4, bw * 0.15, Math.PI, 0);
    ctx.fill();

    // Étiquette visible (Face ou Dos selon cos(rotY))
    const norm = Math.atan2(Math.sin(bottle3D.rotY), Math.cos(bottle3D.rotY));
    const showFront = Math.abs(norm) < Math.PI / 2;
    const faceAngle = showFront ? norm : (norm > 0 ? norm - Math.PI : norm + Math.PI);
    const cosA = Math.max(0.08, Math.cos(faceAngle));
    const imgSrc = showFront ? recipe?.frontImg : recipe?.backImg;
    const im = imgSrc ? bottle3D.imgCache2D[imgSrc] : null;
    if (im) {
        const lw = bw * 0.86 * cosA;
        const lh = bh * 0.54;
        const lx = cx + Math.sin(faceAngle) * bw * 0.16 - lw / 2;
        const ly = cy - bh * 0.08;
        ctx.drawImage(im, lx, ly, lw, lh);
    }

    // Reflet de verre vertical
    ctx.fillStyle = "rgba(255,255,255,0.16)";
    ctx.fillRect(cx - bw * 0.36, cy - bh * 0.12, bw * 0.10, bh * 0.58);
    ctx.restore();
}


// ==========================================================================
// 17. REFLETS STUDIO 3D, VERRE GIVRÉ & GÉNÉRATEUR QR CODE ALCHIMIQUE (v4-M)
// ==========================================================================
function createBottleStudioEnvMap(renderer) {
    if (typeof THREE === "undefined" || !THREE.PMREMGenerator) return null;
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 128;
    const ctx = c.getContext("2d");
    if (!ctx) return null;

    // Fond taverne sombre
    const bg = ctx.createLinearGradient(0, 0, 0, 128);
    bg.addColorStop(0, "#3a2515");
    bg.addColorStop(0.45, "#190f08");
    bg.addColorStop(1, "#0b0604");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 256, 128);

    // Fenêtres studio douces + lueurs de bougies (créent des reflets verticaux superbes sur le verre)
    const drawStrip = (x, y, w, h, col) => {
        const g = ctx.createRadialGradient(x + w / 2, y + h / 2, 2, x + w / 2, y + h / 2, Math.max(w, h) * 0.75);
        g.addColorStop(0, col);
        g.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = g;
        ctx.fillRect(x - 10, y - 10, w + 20, h + 20);
    };
    drawStrip(26, 16, 26, 86, "rgba(255, 232, 180, 0.92)");
    drawStrip(114, 10, 32, 72, "rgba(255, 248, 230, 0.75)");
    drawStrip(204, 20, 24, 84, "rgba(255, 192, 98, 0.90)");

    const eqTex = new THREE.CanvasTexture(c);
    eqTex.mapping = THREE.EquirectangularReflectionMapping;
    eqTex.encoding = THREE.sRGBEncoding;

    const pmrem = new THREE.PMREMGenerator(renderer);
    pmrem.compileEquirectangularShader();
    const envRT = pmrem.fromEquirectangular(eqTex);
    eqTex.dispose();
    pmrem.dispose();
    return envRT.texture;
}

function getFrostBumpTexture() {
    if (bottle3D.frostBumpTex || typeof THREE === "undefined") return bottle3D.frostBumpTex;
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext("2d");
    if (!ctx) return null;
    ctx.fillStyle = "#808080";
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 650; i++) {
        const x = Math.random() * 256;
        const y = Math.random() * 256;
        const r = 0.7 + Math.random() * 2.6;
        const v = 165 + Math.floor(Math.random() * 88);
        ctx.fillStyle = `rgb(${v},${v},${v})`;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3, 3);
    bottle3D.frostBumpTex = tex;
    return tex;
}

function toggleBottleFrost() {
    bottle3D.isFrosted = !bottle3D.isFrosted;
    const preset = BOTTLE_GLASS_PRESETS[bottle3D.glassIdx];
    if (bottle3D.glassMat) {
        bottle3D.glassMat.roughness = bottle3D.isFrosted ? 0.34 : preset.roughness;
        bottle3D.glassMat.clearcoatRoughness = bottle3D.isFrosted ? 0.32 : 0.05;
        bottle3D.glassMat.opacity = bottle3D.isFrosted ? Math.min(0.68, preset.opacity + 0.14) : preset.opacity;
        bottle3D.glassMat.bumpMap = bottle3D.isFrosted ? getFrostBumpTexture() : null;
        bottle3D.glassMat.bumpScale = bottle3D.isFrosted ? 0.08 : 0;
        bottle3D.glassMat.needsUpdate = true;
    }
    updateBottleToolbarUI();
    triggerHaptic(12);
    showToast(bottle3D.isFrosted ? "❄️ Bouteille givrée — sortie de la glacière !" : "✨ Verre clair brillant");
}

function openQrFromBottle() {
    openQrModal(bottle3D.currentRecipeId);
}

// --- Encodeur QR Code ISO/IEC 18004 Version 4-M (33x33, 100% hors-ligne & vérifié) ---
const QR_GEN18 = [1, 239, 251, 183, 113, 149, 175, 199, 215, 240, 220, 73, 82, 173, 75, 32, 67, 217, 146];
const QR_FMT_M0 = 0x5412;
let currentQrRecipeId = "sarrasin";

function qrGfMul(a, b) {
    let res = 0;
    for (let i = 0; i < 8; i++) {
        if (b & 1) res ^= a;
        const hi = a & 0x80;
        a = (a << 1) & 0xFF;
        if (hi) a ^= 0x1D;
        b >>= 1;
    }
    return res;
}

function qrRsRem(data) {
    const rem = new Array(18).fill(0);
    for (let k = 0; k < data.length; k++) {
        const factor = data[k] ^ rem[0];
        rem.shift();
        rem.push(0);
        if (factor) {
            for (let i = 0; i < 18; i++) rem[i] ^= qrGfMul(QR_GEN18[i + 1], factor);
        }
    }
    return rem;
}

function encodeQrV4M(text) {
    const bytes = Array.from(new TextEncoder().encode(text));
    const bits = [];
    const pushBits = (val, n) => { for (let i = n - 1; i >= 0; i--) bits.push((val >> i) & 1); };
    pushBits(0b0100, 4);
    pushBits(bytes.length, 8);
    bytes.forEach(b => pushBits(b, 8));
    for (let i = 0; i < Math.min(4, 64 * 8 - bits.length); i++) bits.push(0);
    while (bits.length % 8 !== 0) bits.push(0);

    const dataBytes = [];
    for (let i = 0; i < bits.length; i += 8) {
        let v = 0;
        for (let j = 0; j < 8; j++) v = (v << 1) | bits[i + j];
        dataBytes.push(v);
    }
    let toggle = 0;
    while (dataBytes.length < 64) {
        dataBytes.push(toggle === 0 ? 0xEC : 0x11);
        toggle ^= 1;
    }

    const b1 = dataBytes.slice(0, 32);
    const b2 = dataBytes.slice(32, 64);
    const e1 = qrRsRem(b1);
    const e2 = qrRsRem(b2);
    const codewords = [];
    for (let i = 0; i < 32; i++) { codewords.push(b1[i], b2[i]); }
    for (let i = 0; i < 18; i++) { codewords.push(e1[i], e2[i]); }

    const allBits = [];
    codewords.forEach(byte => { for (let i = 7; i >= 0; i--) allBits.push((byte >> i) & 1); });
    for (let i = 0; i < 7; i++) allBits.push(0);

    const N = 33;
    const mat = Array.from({ length: N }, () => new Uint8Array(N));
    const isFunc = Array.from({ length: N }, () => new Uint8Array(N));
    const setFn = (r, c, val) => {
        if (r >= 0 && r < N && c >= 0 && c < N) {
            mat[r][c] = val ? 1 : 0;
            isFunc[r][c] = 1;
        }
    };
    const drawFinder = (r0, c0) => {
        for (let dr = -1; dr <= 7; dr++) {
            for (let dc = -1; dc <= 7; dc++) {
                const inOut = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
                const onB = dr === 0 || dr === 6 || dc === 0 || dc === 6;
                const inC = dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4;
                setFn(r0 + dr, c0 + dc, inOut && (onB || inC));
            }
        }
    };
    drawFinder(0, 0);
    drawFinder(0, N - 7);
    drawFinder(N - 7, 0);

    for (let dr = -2; dr <= 2; dr++) {
        for (let dc = -2; dc <= 2; dc++) {
            setFn(26 + dr, 26 + dc, Math.max(Math.abs(dr), Math.abs(dc)) !== 1);
        }
    }
    for (let i = 8; i < N - 8; i++) {
        setFn(6, i, i % 2 === 0);
        setFn(i, 6, i % 2 === 0);
    }
    for (let i = 0; i < 9; i++) {
        if (!isFunc[8][i]) setFn(8, i, 0);
        if (!isFunc[i][8]) setFn(i, 8, 0);
    }
    for (let i = 0; i < 8; i++) {
        setFn(8, N - 1 - i, 0);
        setFn(N - 1 - i, 8, 0);
    }
    setFn(N - 8, 8, 1);

    let bIdx = 0;
    let upward = true;
    for (let col = N - 1; col > 0; col -= 2) {
        if (col === 6) col -= 1;
        for (let step = 0; step < N; step++) {
            const r = upward ? (N - 1 - step) : step;
            for (let dc = 0; dc >= -1; dc--) {
                const c = col + dc;
                if (!isFunc[r][c]) {
                    mat[r][c] = allBits[bIdx++] || 0;
                }
            }
        }
        upward = !upward;
    }

    // Masque 0 : (r + c) % 2 === 0
    for (let r = 0; r < N; r++) {
        for (let c = 0; c < N; c++) {
            if (!isFunc[r][c] && ((r + c) % 2 === 0)) mat[r][c] ^= 1;
        }
    }

    const tl = [[8,0],[8,1],[8,2],[8,3],[8,4],[8,5],[8,7],[8,8],[7,8],[5,8],[4,8],[3,8],[2,8],[1,8],[0,8]];
    for (let i = 0; i < 15; i++) mat[tl[i][0]][tl[i][1]] = (QR_FMT_M0 >> (14 - i)) & 1;
    for (let i = 0; i < 7; i++) mat[N - 1 - i][8] = (QR_FMT_M0 >> (14 - i)) & 1;
    for (let i = 0; i < 8; i++) mat[8][N - 8 + i] = (QR_FMT_M0 >> (7 - i)) & 1;
    return mat;
}

function drawQrOnCanvas(cnv, url, accentColor = "#24160a") {
    const ctx = cnv.getContext("2d");
    if (!ctx) return;
    const mat = encodeQrV4M(url);
    const N = 33;
    const quiet = 4;
    const total = N + quiet * 2;
    const cell = Math.floor(cnv.width / total);
    const offset = Math.floor((cnv.width - cell * total) / 2);

    ctx.fillStyle = "#fffaf0";
    ctx.fillRect(0, 0, cnv.width, cnv.height);

    for (let r = 0; r < N; r++) {
        for (let c = 0; c < N; c++) {
            if (!mat[r][c]) continue;
            const inFinder = (r < 7 && c < 7) || (r < 7 && c >= N - 7) || (r >= N - 7 && c < 7);
            ctx.fillStyle = inFinder ? accentColor : "#1e120a";
            ctx.fillRect(offset + (c + quiet) * cell, offset + (r + quiet) * cell, cell, cell);
        }
    }
}

function openQrModal(recipeId = null) {
    const recipe = (DATA.recipes || []).find(r => r.id === recipeId) || DATA.recipes[0];
    if (!recipe) return;
    currentQrRecipeId = recipe.id;

    const modal = document.getElementById("qr-modal");
    const title = document.getElementById("qr-modal-title");
    const sub = document.getElementById("qr-modal-sub");
    const urlLbl = document.getElementById("qr-url-label");
    const cnv = document.getElementById("qr-canvas");
    if (!modal || !cnv) return;

    const url = `${DATA.siteUrl}#${recipe.id}`;
    if (title) title.textContent = `${recipe.icon} QR — ${recipe.name}`;
    if (sub) sub.textContent = "Scannez avec l'appareil photo d'un téléphone ou téléchargez-le pour vos bouteilles Grolsch.";
    if (urlLbl) urlLbl.textContent = url;

    drawQrOnCanvas(cnv, url, recipe.color || "#7a2216");
    modal.style.display = "flex";
    syncModalBodyLock();
}

function closeQrModal() {
    const modal = document.getElementById("qr-modal");
    if (modal) modal.style.display = "none";
    syncModalBodyLock();
}

function shareCurrentQr() {
    const recipe = (DATA.recipes || []).find(r => r.id === currentQrRecipeId) || DATA.recipes[0];
    if (!recipe) return;
    shareOrCopy(`HydroNeal — ${recipe.name}`, `${recipe.icon} ${recipe.name} (${recipe.abv}) — ${recipe.subtitle}`, `${DATA.siteUrl}#${recipe.id}`);
}

function downloadQrPng() {
    const recipe = (DATA.recipes || []).find(r => r.id === currentQrRecipeId) || DATA.recipes[0];
    if (!recipe) return;
    const url = `${DATA.siteUrl}#${recipe.id}`;

    const out = document.createElement("canvas");
    out.width = 640;
    out.height = 780;
    const ctx = out.getContext("2d");
    if (!ctx) return;

    // Parchemin encadré prêt à imprimer sur collerette ou sous-verre
    ctx.fillStyle = "#f5ead1";
    ctx.fillRect(0, 0, 640, 780);
    ctx.strokeStyle = "#856221";
    ctx.lineWidth = 6;
    ctx.strokeRect(20, 20, 600, 740);
    ctx.strokeStyle = "rgba(133, 98, 33, 0.45)";
    ctx.lineWidth = 2;
    ctx.strokeRect(32, 32, 576, 716);

    ctx.textAlign = "center";
    ctx.fillStyle = "#856221";
    ctx.font = "bold 20px Georgia, serif";
    ctx.fillText("HYDRONEAL  •  GRIMOIRE ALCHIMIQUE", 320, 74);

    ctx.fillStyle = recipe.color || "#7a2216";
    ctx.font = "bold 36px Georgia, serif";
    ctx.fillText(recipe.name.toUpperCase(), 320, 124);

    ctx.fillStyle = "#5a4028";
    ctx.font = "italic 20px Georgia, serif";
    ctx.fillText(`${recipe.subtitle}  •  ${recipe.abv}`, 320, 158);

    const qrCnv = document.createElement("canvas");
    qrCnv.width = 451;
    qrCnv.height = 451;
    drawQrOnCanvas(qrCnv, url, recipe.color || "#7a2216");
    ctx.drawImage(qrCnv, Math.floor((640 - 451) / 2), 184);

    ctx.fillStyle = "#24160a";
    ctx.font = "bold 20px Georgia, serif";
    ctx.fillText("Scannez pour ouvrir la fiche & la bouteille 3D", 320, 678);
    ctx.fillStyle = "#856221";
    ctx.font = "18px Georgia, serif";
    ctx.fillText(url, 320, 714);

    try {
        const a = document.createElement("a");
        a.download = `qr-hydroneal-${recipe.id}.png`;
        a.href = out.toDataURL("image/png");
        document.body.appendChild(a);
        a.click();
        a.remove();
        playChimeSound();
        showToast("QR Code PNG prêt à imprimer téléchargé 📲");
    } catch {
        showToast("Impossible de télécharger le QR Code.");
    }
}


// ==========================================================================
// 18. HYDRONEAL v11 — COMPARATEUR RADAR, MARQUE-PAGE, RANG, PHOTO 3D & PWA
// ==========================================================================
const LAST_PAGE_KEY = "hydroneal_last_page_v11";

function registerOfflineSW() {
    if (!("serviceWorker" in navigator)) return;
    if (location.protocol !== "https:" && location.hostname !== "localhost" && location.hostname !== "127.0.0.1") return;
    window.addEventListener("load", () => {
        navigator.serviceWorker.register("./sw.js").catch(() => {});
    });
}

function preloadKeyAssetsIdle() {
    const run = () => {
        const urls = [];
        (DATA.recipes || []).forEach(r => {
            if (r.frontImg) urls.push(r.frontImg);
            if (r.backImg) urls.push(r.backImg);
        });
        urls.forEach(src => {
            const im = new Image();
            im.decoding = "async";
            im.src = src;
        });
    };
    window.addEventListener("load", () => {
        if ("requestIdleCallback" in window) {
            requestIdleCallback(run, { timeout: 3000 });
        } else {
            setTimeout(run, 1600);
        }
    });
}

// --- Marque-page automatique ("Reprendre ma lecture") ---
function saveLastReadPage(pageIdx) {
    if (typeof pageIdx !== "number" || pageIdx <= 0) return;
    try {
        localStorage.setItem(LAST_PAGE_KEY, String(pageIdx));
    } catch {}
}

function initResumeBookmark() {
    const btn = document.getElementById("resume-reading-btn");
    if (!btn) return;
    try {
        const saved = parseInt(localStorage.getItem(LAST_PAGE_KEY) || "0", 10);
        if (saved > 0 && chaptersList.length) {
            const ch = chaptersList.slice().reverse().find(c => c.page <= saved);
            const lbl = ch ? ch.title.replace(/^[^\wÀ-ÿ]+\s*/, "") : `Page ${toRoman(saved)}`;
            btn.textContent = `📖 Reprendre : ${lbl}`;
            btn.dataset.savedPage = String(saved);
            btn.style.display = "inline-block";
        }
    } catch {}
}

function resumeSavedReading() {
    const btn = document.getElementById("resume-reading-btn");
    const target = parseInt(btn?.dataset.savedPage || "0", 10);
    enterSite(true);
    if (target > 0) {
        setTimeout(() => goToPage(target), 260);
    }
}

// --- Statistiques & Rang de Dégustateur dans le Carnet ---
function updateGuestbookStats(entries) {
    const bar = document.getElementById("gb-stats-bar");
    if (!bar) return;

    const totalRecipes = (DATA.recipes || []).length || 6;
    const uniqueTasted = new Set((entries || []).map(e => e.recipeId)).size;
    const avg = entries.length
        ? (entries.reduce((s, e) => s + (Number(e.rating) || 5), 0) / entries.length).toFixed(1)
        : "—";

    let rank = "Novice de la Cave";
    if (uniqueTasted >= totalRecipes) rank = "👑 Grand Maître Alchimiste";
    else if (uniqueTasted >= 4) rank = "⚗️ Alchimiste Confirmé";
    else if (uniqueTasted >= 2) rank = "🐺 Goûteur de la Meute";
    else if (uniqueTasted >= 1) rank = "🕯️ Apprenti Goûteur";

    bar.innerHTML = "";
    const pill = document.createElement("span");
    pill.className = "gb-rank-pill";
    pill.textContent = rank;

    const meta = document.createElement("span");
    meta.className = "gb-stats-meta";
    meta.textContent = `${uniqueTasted}/${totalRecipes} cuvées • Moy. ${avg} ★`;

    bar.append(pill, meta);
}

// --- Texture bois de chêne gravé de runes pour le socle 3D ---
function createPedestalOakTexture() {
    if (typeof THREE === "undefined") return null;
    try {
        const c = document.createElement("canvas");
        c.width = 512;
        c.height = 512;
        const ctx = c.getContext("2d");
        if (!ctx) return null;

        ctx.fillStyle = "#24140a";
        ctx.fillRect(0, 0, 512, 512);

        // Veines de bois de chêne concentriques
        for (let i = 0; i < 65; i++) {
            ctx.strokeStyle = i % 2 === 0 ? "rgba(64, 38, 18, 0.35)" : "rgba(14, 7, 3, 0.42)";
            ctx.lineWidth = 2 + Math.random() * 4;
            ctx.beginPath();
            ctx.arc(256, 256, 20 + i * 4.2 + (Math.random() - 0.5) * 3, 0, Math.PI * 2);
            ctx.stroke();
        }

        // Cercle runique gravé en laiton léger sur le dessus
        ctx.strokeStyle = "rgba(212, 172, 84, 0.34)";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(256, 256, 210, 0, Math.PI * 2);
        ctx.stroke();

        const runes = "ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃᛇᛈᛉᛊᛏᛒᛖᛗᛚᛜᛞᛟ";
        ctx.fillStyle = "rgba(212, 172, 84, 0.44)";
        ctx.font = "bold 20px serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        for (let k = 0; k < runes.length; k++) {
            const a = (k / runes.length) * Math.PI * 2;
            ctx.save();
            ctx.translate(256 + Math.cos(a) * 184, 256 + Math.sin(a) * 184);
            ctx.rotate(a + Math.PI / 2);
            ctx.fillText(runes[k], 0, 0);
            ctx.restore();
        }

        const tex = new THREE.CanvasTexture(c);
        tex.encoding = THREE.sRGBEncoding;
        return tex;
    } catch {
        return null;
    }
}

// --- Zoom Rapide sur l'étiquette 3D (idéal pour lire sur mobile) ---
function toggleBottleLabelFocus() {
    bottle3D.isLabelFocus = !bottle3D.isLabelFocus;
    if (bottle3D.isLabelFocus) {
        bottle3D.autoSpin = false;
        bottle3D.targetCamZ = 21.5;
        // Aligner proprement face ou dos selon le côté le plus proche
        const norm = Math.atan2(Math.sin(bottle3D.rotY), Math.cos(bottle3D.rotY));
        const desired = Math.abs(norm) < Math.PI / 2 ? 0 : Math.PI;
        let diff = desired - norm;
        if (diff > Math.PI) diff -= Math.PI * 2;
        if (diff < -Math.PI) diff += Math.PI * 2;
        bottle3D.targetRotY = bottle3D.rotY + diff;
        showToast("🔎 Vue rapprochée sur l'étiquette");
    } else {
        bottle3D.targetCamZ = 34;
        showToast("🍾 Vue complète de la bouteille");
    }
    triggerHaptic(10);
    updateBottleToolbarUI();
}

// --- Capture Studio PNG de la Bouteille 3D ---
function captureBottle3DPhoto() {
    const srcCanvas = document.getElementById("bottle-3d-canvas");
    if (!srcCanvas) return;

    // Forcer un rendu WebGL frais immédiatement avant la capture
    if (!bottle3D.useFallback2D && bottle3D.renderer && bottle3D.scene && bottle3D.camera) {
        bottle3D.renderer.render(bottle3D.scene, bottle3D.camera);
    } else {
        renderBottleFallback2D();
    }

    const recipe = (DATA.recipes || []).find(r => r.id === bottle3D.currentRecipeId) || DATA.recipes[0];
    const preset = BOTTLE_GLASS_PRESETS[bottle3D.glassIdx];

    const out = document.createElement("canvas");
    out.width = 900;
    out.height = 1125;
    const ctx = out.getContext("2d");
    if (!ctx) return;

    // Fond taverne / studio alchimiste
    const bg = ctx.createRadialGradient(450, 500, 60, 450, 520, 680);
    bg.addColorStop(0, "#331e11");
    bg.addColorStop(0.55, "#160c07");
    bg.addColorStop(1, "#070402");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 900, 1125);

    // Halo de la cuvée derrière la bouteille
    const halo = ctx.createRadialGradient(450, 530, 30, 450, 530, 340);
    halo.addColorStop(0, recipe?.color || "#c9a24b");
    halo.addColorStop(1, "rgba(0,0,0,0)");
    ctx.save();
    ctx.globalAlpha = 0.28;
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, 900, 1125);
    ctx.restore();

    // Cadre laiton gravé
    ctx.strokeStyle = "#c9a24b";
    ctx.lineWidth = 4;
    ctx.strokeRect(32, 32, 836, 1061);
    ctx.strokeStyle = "rgba(201, 162, 75, 0.4)";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(44, 44, 812, 1037);

    // Dessiner le rendu 3D centré en préservant son ratio exact
    const sw = srcCanvas.width || 600;
    const sh = srcCanvas.height || 600;
    const boxW = 780;
    const boxH = 740;
    const ratio = Math.min(boxW / sw, boxH / sh);
    const dw = sw * ratio;
    const dh = sh * ratio;
    try {
        ctx.drawImage(srcCanvas, (900 - dw) / 2, 175 + (boxH - dh) / 2, dw, dh);
    } catch {
        showToast("Capture impossible en mode fichier local (utilisez la version en ligne).");
        return;
    }

    // Typographie studio en haut & en bas
    ctx.textAlign = "center";
    ctx.fillStyle = "#c9a24b";
    ctx.font = "bold 20px Georgia, serif";
    ctx.fillText("HYDRONEAL  •  ATELIER 3D GROLSCH 500 ML", 450, 92);

    ctx.fillStyle = "#f0d283";
    ctx.font = "bold 46px Georgia, serif";
    ctx.fillText(recipe ? recipe.name.toUpperCase() : "HYDRONEAL", 450, 148);

    ctx.fillStyle = "#e2cca2";
    ctx.font = "italic 24px Georgia, serif";
    const statusTxt = `${recipe ? recipe.abv : ""}  •  ${preset.label.replace(/^[^\wÀ-ÿ]+\s*/, "")}${bottle3D.isFrosted ? " • Givrée" : ""}`;
    ctx.fillText(statusTxt, 450, 976);

    ctx.fillStyle = "#c9a24b";
    ctx.font = "bold 20px Georgia, serif";
    ctx.fillText("Brassé dans l'ombre, partagé dans la lumière  •  www.hydroneal.ca", 450, 1036);

    try {
        const a = document.createElement("a");
        a.download = `bouteille-3d-hydroneal-${recipe?.id || "elixir"}.png`;
        a.href = out.toDataURL("image/png");
        document.body.appendChild(a);
        a.click();
        a.remove();
        playChimeSound();
        triggerHaptic(18);
        showToast("📸 Photo Studio 3D téléchargée !");
    } catch {
        showToast("Impossible d'enregistrer la photo sur ce navigateur.");
    }
}

// --- COMPARATEUR ALCHIMIQUE DE 2 CUVÉES (SVG PENTAGRAMME RADAR) ---
function initCompareModal() {
    const selA = document.getElementById("compare-select-a");
    const selB = document.getElementById("compare-select-b");
    const recipes = DATA.recipes || [];
    if (!selA || !selB || !recipes.length) return;

    [selA, selB].forEach(sel => {
        sel.innerHTML = "";
        recipes.forEach(r => {
            const opt = document.createElement("option");
            opt.value = r.id;
            opt.textContent = `${r.icon} ${r.name} (${r.abv.split(" ")[0]})`;
            sel.appendChild(opt);
        });
        sel.addEventListener("change", renderCompareView);
    });

    selA.value = recipes[0]?.id || "nature";
    selB.value = recipes[1]?.id || recipes[0]?.id || "sarrasin";
}

function openCompareModal(idA = null, idB = null) {
    closeToc();
    closeBottle3D();
    const modal = document.getElementById("compare-modal");
    if (!modal) return;
    const selA = document.getElementById("compare-select-a");
    const selB = document.getElementById("compare-select-b");

    if (idA && selA) selA.value = idA;
    if (idB && selB) selB.value = idB;

    renderCompareView();
    modal.style.display = "flex";
    syncModalBodyLock();
}

function closeCompareModal() {
    const modal = document.getElementById("compare-modal");
    if (modal) modal.style.display = "none";
    syncModalBodyLock();
}

function applyComparePreset(idA, idB) {
    const selA = document.getElementById("compare-select-a");
    const selB = document.getElementById("compare-select-b");
    if (selA) selA.value = idA;
    if (selB) selB.value = idB;
    renderCompareView();
    triggerHaptic(10);
}

function renderCompareView() {
    const selA = document.getElementById("compare-select-a");
    const selB = document.getElementById("compare-select-b");
    const recipes = DATA.recipes || [];
    const recA = recipes.find(r => r.id === selA?.value) || recipes[0];
    const recB = recipes.find(r => r.id === selB?.value) || recipes[1] || recipes[0];
    if (!recA || !recB) return;

    drawCompareRadarSvg(recA, recB);

    const grid = document.getElementById("compare-grid");
    if (!grid) return;
    grid.innerHTML = "";

    [
        { rec: recA, accent: "#8f2618" },
        { rec: recB, accent: "#1e6b58" }
    ].forEach(({ rec, accent }) => {
        const card = document.createElement("div");
        card.className = "compare-card";
        card.style.setProperty("--cmp-color", accent);

        const top = document.createElement("div");
        top.className = "compare-card-top";

        const img = document.createElement("img");
        img.src = rec.frontImg;
        img.alt = rec.name;
        img.className = "compare-thumb";
        img.dataset.zoomSrc = rec.frontImg;
        img.dataset.zoomCaption = `${rec.name} (${rec.abv})`;

        const hWrap = document.createElement("div");
        const title = document.createElement("div");
        title.className = "compare-card-title";
        title.textContent = `${rec.icon} ${rec.name}`;
        const meta = document.createElement("div");
        meta.className = "compare-card-meta";
        meta.textContent = `${rec.abv} • ${rec.temp} • ${rec.statusLabel}`;
        hWrap.append(title, meta);
        top.append(img, hWrap);

        const mouth = (rec.tasting || [])[2]?.text || rec.oracleBlurb;
        const pair = (rec.pairings || [])[2]?.text || "";

        const makeDetail = (lbl, txt) => {
            const p = document.createElement("p");
            p.className = "compare-card-detail";
            const st = document.createElement("strong");
            st.textContent = `${lbl} `;
            p.append(st, document.createTextNode(txt));
            return p;
        };
        const p1 = makeDetail("Bouche :", mouth);
        const p2 = makeDetail("Accords :", pair);

        const actions = document.createElement("div");
        actions.className = "compare-card-actions";

        const goBtn = document.createElement("button");
        goBtn.type = "button";
        goBtn.className = "mini-action-btn";
        goBtn.dataset.jumpSection = rec.id;
        goBtn.textContent = "📖 Page";

        const b3dBtn = document.createElement("button");
        b3dBtn.type = "button";
        b3dBtn.className = "mini-action-btn wax-trigger";
        b3dBtn.textContent = "🍾 3D";
        b3dBtn.addEventListener("click", () => {
            closeCompareModal();
            openBottle3D(rec.id);
        });

        actions.append(goBtn, b3dBtn);
        card.append(top, p1, p2, actions);
        grid.appendChild(card);
    });
}

function drawCompareRadarSvg(recA, recB) {
    const wrap = document.getElementById("compare-radar-wrap");
    if (!wrap) return;

    const axes = [
        { key: "douceur",     label: "Douceur" },
        { key: "puissance",   label: "Puissance" },
        { key: "caractere",   label: "Caractère" },
        { key: "originalite", label: "Originalité" },
        { key: "fraicheur",   label: "Fraîcheur" }
    ];
    const cx = 160;
    const cy = 128;
    const maxR = 86;
    const count = axes.length;

    const pt = (idx, pct) => {
        const ang = -Math.PI / 2 + (idx * Math.PI * 2) / count;
        const r = (pct / 100) * maxR;
        return [cx + Math.cos(ang) * r, cy + Math.sin(ang) * r];
    };

    const polyStr = (profile) => axes.map((a, i) => {
        const v = Math.max(12, Math.min(100, profile?.[a.key] ?? 65));
        const [x, y] = pt(i, v);
        return `${x.toFixed(1)},${y.toFixed(1)}`;
    }).join(" ");

    const rings = [25, 50, 75, 100].map(pct => {
        const pts = axes.map((_, i) => pt(i, pct).map(n => n.toFixed(1)).join(",")).join(" ");
        return `<polygon points="${pts}" fill="none" stroke="rgba(133,98,33,0.32)" stroke-width="${pct === 100 ? 1.4 : 0.9}"/>`;
    }).join("");

    const spokes = axes.map((a, i) => {
        const [x, y] = pt(i, 100);
        const [lx, ly] = pt(i, 124);
        return `<line x1="${cx}" y1="${cy}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="rgba(133,98,33,0.32)" stroke-width="0.9"/>`
            + `<text x="${lx.toFixed(1)}" y="${(ly + 3).toFixed(1)}" text-anchor="middle" fill="#3a2310" font-family="Cinzel, serif" font-size="10.5" font-weight="bold">${a.label}</text>`;
    }).join("");

    const ptsA = polyStr(recA.radar);
    const ptsB = polyStr(recB.radar);

    wrap.innerHTML = `
        <svg class="compare-radar-svg" viewBox="0 0 320 256" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Comparaison radar entre ${recA.name} et ${recB.name}">
            ${rings}
            ${spokes}
            <polygon points="${ptsA}" fill="rgba(143, 38, 24, 0.28)" stroke="#8f2618" stroke-width="2.4"/>
            <polygon points="${ptsB}" fill="rgba(30, 107, 88, 0.28)" stroke="#1e6b58" stroke-width="2.4" stroke-dasharray="5 3"/>
        </svg>`;
}


function drawSafeRoundedRect(ctx, x, y, w, h, r) {
    const rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.lineTo(x + w - rad, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
    ctx.lineTo(x + w, y + h - rad);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    ctx.lineTo(x + rad, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
    ctx.lineTo(x, y + rad);
    ctx.quadraticCurveTo(x, y, x + rad, y);
    ctx.closePath();
}

function createContactShadowTexture() {
    if (typeof THREE === "undefined") return null;
    try {
        const c = document.createElement("canvas");
        c.width = 128;
        c.height = 128;
        const ctx = c.getContext("2d");
        if (!ctx) return null;
        const g = ctx.createRadialGradient(64, 64, 8, 64, 64, 62);
        g.addColorStop(0, "rgba(0,0,0,0.92)");
        g.addColorStop(0.55, "rgba(0,0,0,0.48)");
        g.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, 128, 128);
        return new THREE.CanvasTexture(c);
    } catch {
        return null;
    }
}


// ==========================================================================
// 19. HYDRONEAL v13 — CINÉMA 3D, LUMIÈRES, OMBRES, STUDIO 3D & ANIMATIONS
// ==========================================================================
const BOTTLE_STUDIO_RIGS = [
    {
        id: "tavern",
        label: "💡 Taverne",
        hemiSky: 0xfff1d6, hemiGround: 0x26150b, hemiInt: 0.94,
        keyCol: 0xfff6e5, keyInt: 1.05, keyPos: [10, 22, 18],
        rimCol: 0xffcf82, rimInt: 0.78,
        lCol: 0xffa438, lInt: 1.5, rCol: 0xffa438, rInt: 1.4,
        bokehCol: 0xffdf94, exposure: 1.15
    },
    {
        id: "moonlight",
        label: "🌙 Boréal",
        hemiSky: 0xd4f0ff, hemiGround: 0x0c1b2c, hemiInt: 0.88,
        keyCol: 0xbce6ff, keyInt: 1.15, keyPos: [-12, 22, 16],
        rimCol: 0x6ce8d4, rimInt: 1.08,
        lCol: 0x72c8ff, lInt: 1.6, rCol: 0x89f0e2, rInt: 1.35,
        bokehCol: 0xa8ecff, exposure: 1.18
    },
    {
        id: "studio",
        label: "☀️ Studio Or",
        hemiSky: 0xffffff, hemiGround: 0x3b2a1a, hemiInt: 1.15,
        keyCol: 0xfffaf0, keyInt: 1.35, keyPos: [6, 20, 24],
        rimCol: 0xffe4a8, rimInt: 0.92,
        lCol: 0xffe6b8, lInt: 1.2, rCol: 0xffe6b8, rInt: 1.2,
        bokehCol: 0xfff3c8, exposure: 1.24
    },
    {
        id: "eclipse",
        label: "🌑 Éclipse",
        hemiSky: 0x5c422c, hemiGround: 0x080402, hemiInt: 0.42,
        keyCol: 0xffc878, keyInt: 0.72, keyPos: [14, 18, 8],
        rimCol: 0xff9d38, rimInt: 1.85,
        lCol: 0xff781f, lInt: 1.85, rCol: 0xd94e1c, rInt: 1.55,
        bokehCol: 0xffa442, exposure: 1.08
    }
];

function createFloatingRune(randomY = false) {
    const glyphs = ["ᚠ", "ᚢ", "ᚦ", "ᚨ", "ᚱ", "ᚲ", "ᚷ", "ᚺ", "ᛁ", "ᛃ", "ᛈ", "ᛉ", "ᛊ", "ᛏ", "ᛒ", "ᛖ", "ᛗ", "ᛚ", "ᛟ"];
    const modeId = LIGHT_MODES[currentLightModeIdx]?.id || "candles";
    const W = magicCanvas?.width || window.innerWidth;
    const H = magicCanvas?.height || window.innerHeight;
    // Placer les runes plutôt sur les côtés de l'écran pour ne pas charger le centre du livre
    const sideLeft = Math.random() < 0.5;
    const x = sideLeft ? (Math.random() * W * 0.28) : (W * 0.72 + Math.random() * W * 0.28);
    return {
        kind: "rune",
        glyph: glyphs[Math.floor(Math.random() * glyphs.length)],
        x,
        y: randomY ? Math.random() * H : H + 28,
        vx: (Math.random() - 0.5) * 0.16,
        vy: -(0.16 + Math.random() * 0.24),
        size: Math.round(14 + Math.random() * 14),
        alpha: 0.12 + Math.random() * 0.16,
        phase: Math.random() * Math.PI * 2,
        color: modeId === "moonlight" ? "#8ce0ff" : "#e5bf6a"
    };
}

function createSoftGlowDiscTexture() {
    if (typeof THREE === "undefined") return null;
    try {
        const c = document.createElement("canvas");
        c.width = 64;
        c.height = 64;
        const ctx = c.getContext("2d");
        if (!ctx) return null;
        const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
        g.addColorStop(0, "rgba(255,255,255,0.95)");
        g.addColorStop(0.45, "rgba(255,255,255,0.42)");
        g.addColorStop(1, "rgba(255,255,255,0)");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, 64, 64);
        return new THREE.CanvasTexture(c);
    } catch {
        return null;
    }
}

function triggerBottleVaporPlume() {
    bottle3D.vaporData.forEach((v, i) => {
        const ang = (i / Math.max(1, bottle3D.vaporData.length)) * Math.PI * 2 + Math.random() * 0.5;
        v.x = Math.cos(ang) * (0.18 + Math.random() * 0.4);
        v.y = 12.1 + Math.random() * 0.6;
        v.z = Math.sin(ang) * (0.18 + Math.random() * 0.4);
        v.vx = Math.cos(ang) * (0.45 + Math.random() * 0.85);
        v.vy = 2.0 + Math.random() * 2.2;
        v.vz = Math.sin(ang) * (0.45 + Math.random() * 0.85);
        v.life = 1.1 + Math.random() * 1.1;
    });
}

function applyBottleLightingRig(idx, announce = true) {
    bottle3D.studioIdx = ((idx % BOTTLE_STUDIO_RIGS.length) + BOTTLE_STUDIO_RIGS.length) % BOTTLE_STUDIO_RIGS.length;
    const rig = BOTTLE_STUDIO_RIGS[bottle3D.studioIdx];
    const stage = document.getElementById("bottle-stage-wrap");
    if (stage) stage.dataset.studio = rig.id;

    if (!bottle3D.useFallback2D && bottle3D.renderer) {
        bottle3D.renderer.toneMappingExposure = rig.exposure;
        if (bottle3D.hemiLight) {
            bottle3D.hemiLight.color.setHex(rig.hemiSky);
            bottle3D.hemiLight.groundColor.setHex(rig.hemiGround);
            bottle3D.hemiLight.intensity = rig.hemiInt;
        }
        if (bottle3D.keyLight) {
            bottle3D.keyLight.color.setHex(rig.keyCol);
            bottle3D.keyLight.intensity = rig.keyInt;
            bottle3D.keyLight.position.set(rig.keyPos[0], rig.keyPos[1], rig.keyPos[2]);
        }
        if (bottle3D.rimLight) {
            bottle3D.rimLight.color.setHex(rig.rimCol);
            bottle3D.rimLight.intensity = rig.rimInt;
        }
        if (bottle3D.leftLight) {
            bottle3D.leftLight.color.setHex(rig.lCol);
            bottle3D.leftLight.intensity = rig.lInt;
        }
        if (bottle3D.rightLight) {
            bottle3D.rightLight.color.setHex(rig.rCol);
            bottle3D.rightLight.intensity = rig.rInt;
        }
        if (bottle3D.bokehPoints) {
            bottle3D.bokehPoints.material.color.setHex(rig.bokehCol);
        }
    }
    updateBottleToolbarUI();
    if (announce) {
        triggerHaptic(10);
        showToast(`Éclairage 3D : ${rig.label}`);
    }
}

function cycleBottleLighting() {
    applyBottleLightingRig(bottle3D.studioIdx + 1, true);
}

// --- Onde de choc dorée à l'ouverture du portail ---
function spawnPortalShockwave() {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const wave = document.createElement("div");
    wave.className = "portal-shockwave";
    document.body.appendChild(wave);
    setTimeout(() => wave.remove(), 1000);
}

// --- Impulsion lumineuse sur le cercle astrolabe de l'établi ---
let astrolabePulseTimer = null;
function pulseDeskCircle() {
    const circle = document.getElementById("desk-astrolabe-circle");
    if (!circle) return;
    circle.classList.add("is-pulsing");
    clearTimeout(astrolabePulseTimer);
    astrolabePulseTimer = setTimeout(() => circle.classList.remove("is-pulsing"), 780);
}

// --- Balayage lumineux 3D sur les pages en cours de feuilletage ---
function triggerFlipSheen(dir = "next") {
    const el = document.getElementById("book-flip-sheen");
    if (!el) return;
    el.classList.remove("sweeping-next", "sweeping-prev");
    void el.offsetWidth;
    el.classList.add(dir === "prev" ? "sweeping-prev" : "sweeping-next");
}

// --- Torche lumineuse suivant le curseur sur l'établi en chêne ---
function initCursorTorchLight() {
    if (window.matchMedia("(pointer: coarse)").matches || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let rafPending = false;
    let cx = 50;
    let cy = 45;
    document.addEventListener("mousemove", e => {
        cx = e.clientX;
        cy = e.clientY;
        if (!document.body.classList.contains("cursor-active")) {
            document.body.classList.add("cursor-active");
        }
        if (rafPending) return;
        rafPending = true;
        requestAnimationFrame(() => {
            rafPending = false;
            document.documentElement.style.setProperty("--cursor-x", `${cx}px`);
            document.documentElement.style.setProperty("--cursor-y", `${cy}px`);
        });
    }, { passive: true });

    document.addEventListener("mouseleave", () => {
        document.body.classList.remove("cursor-active");
    });
}

// --- Relief 3D interactif au survol des cartes (Index, Bestiaire, Oracle, Comparateur) ---
function initCard3DTilt() {
    if (window.matchMedia("(pointer: coarse)").matches || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const selector = ".elixir-index-card, .beast-card, .oracle-result-card, .compare-card";

    document.addEventListener("mousemove", e => {
        const card = e.target?.closest(selector);
        if (!card) return;
        if (!card.classList.contains("card-3d-tilt")) card.classList.add("card-3d-tilt");
        const rect = card.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const px = (e.clientX - rect.left) / rect.width - 0.5;
        const py = (e.clientY - rect.top) / rect.height - 0.5;
        card.style.setProperty("--cx", `${(-py * 7.5).toFixed(1)}deg`);
        card.style.setProperty("--cy", `${(px * 9.0).toFixed(1)}deg`);
    }, { passive: true });

    document.addEventListener("mouseout", e => {
        const card = e.target?.closest(selector);
        if (!card) return;
        if (!e.relatedTarget || !card.contains(e.relatedTarget)) {
            card.style.setProperty("--cx", "0deg");
            card.style.setProperty("--cy", "0deg");
        }
    }, { passive: true });
}

// --- Inclinaison 3D douce par gyroscope sur mobile (sans bloquer la lecture) ---
function initMobileGyroTilt() {
    if (!window.matchMedia("(pointer: coarse)").matches) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (typeof window.DeviceOrientationEvent === "undefined") return;
    // Sur iOS 13+, requestPermission nécessite un geste dédié — ne pas forcer de popup intrusive
    if (typeof DeviceOrientationEvent.requestPermission === "function") return;

    const rig = document.getElementById("book-3d-rig");
    const spec = document.getElementById("book-specular");
    if (!rig) return;

    let pending = false;
    let gx = 0;
    let gy = 0;
    window.addEventListener("deviceorientation", e => {
        if (document.hidden || isDraggingPage || document.body.classList.contains("modal-open")) return;
        if (typeof e.gamma !== "number" || typeof e.beta !== "number") return;
        gy = Math.max(-3.6, Math.min(3.6, e.gamma * 0.11));
        gx = Math.max(-2.6, Math.min(3.2, (e.beta - 42) * 0.08));
        if (pending) return;
        pending = true;
        requestAnimationFrame(() => {
            pending = false;
            rig.style.setProperty("--tilt-x", `${gx.toFixed(2)}deg`);
            rig.style.setProperty("--tilt-y", `${gy.toFixed(2)}deg`);
            rig.style.setProperty("--tilt-shadow-x", `${(-gy * 3.5).toFixed(1)}px`);
            if (spec) {
                spec.style.setProperty("--glow-x", `${(50 + gy * 7).toFixed(1)}%`);
                spec.style.setProperty("--glow-y", `${(40 + gx * 6).toFixed(1)}%`);
            }
        });
    }, { passive: true });
}

// Exposition globale (tous les handlers inline HTML)
window.cycleBottleLighting = cycleBottleLighting;
window.resumeSavedReading = resumeSavedReading;
window.toggleBottleLabelFocus = toggleBottleLabelFocus;
window.captureBottle3DPhoto = captureBottle3DPhoto;
window.openCompareModal = openCompareModal;
window.closeCompareModal = closeCompareModal;
window.applyComparePreset = applyComparePreset;
window.toggleBottleFrost = toggleBottleFrost;
window.openQrFromBottle = openQrFromBottle;
window.openQrModal = openQrModal;
window.closeQrModal = closeQrModal;
window.downloadQrPng = downloadQrPng;
window.shareCurrentQr = shareCurrentQr;
window.openBottle3D = openBottle3D;
window.closeBottle3D = closeBottle3D;
window.toggleBottleAutoSpin = toggleBottleAutoSpin;
window.flipBottleSide = flipBottleSide;
window.toggleBottlePop = toggleBottlePop;
window.cycleBottleGlass = cycleBottleGlass;
window.zoomBottle3D = zoomBottle3D;
window.cycleLightMode = cycleLightMode;
window.toggleFlame = toggleFlame;
window.interactDeskPhial = interactDeskPhial;
window.toggleFocusMode = toggleFocusMode;
window.toggleZoomMagnifier = toggleZoomMagnifier;
window.exportTastingCardPng = exportTastingCardPng;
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
window.saveGuestbookEntry = saveGuestbookEntry;
window.copyGuestbookSummary = copyGuestbookSummary;
window.prevPage = prevPage;
window.nextPage = nextPage;
window.goToPage = goToPage;
window.goToSection = goToSection;
window.generateRumor = generateRumor;
window.generateLegend = generateLegend;
window.pickIngredient = pickIngredient;
window.copyRunes = copyRunes;


window.addEventListener("load", () => {
    setTimeout(() => document.body.classList.add("book-ready"), 450);
});
