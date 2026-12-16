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
const LIGHT_MODE_KEY = "hydroneal_light_mode_v7";
const LIGHT_MODES = [
    { id: "candles", icon: "🕯️", label: "Chandelles d'Alchimiste" },
    { id: "lanterns", icon: "🏮", label: "Lanternes Boréales" },
    { id: "braziers", icon: "🔥", label: "Braseros Runiques" }
];
let currentLightModeIdx = 0;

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

            // Sous-titre & badge ABV
            const headerDiv = document.createElement("div");
            headerDiv.className = "cuvee-header";
            const subP = document.createElement("p");
            subP.className = "cuvee-subtitle";
            subP.textContent = `${recipe.icon} ${recipe.subtitle}`;
            const metaSpan = document.createElement("span");
            metaSpan.className = "cuvee-badge";
            metaSpan.textContent = `${recipe.abv} • ${recipe.vol}`;
            headerDiv.append(subP, metaSpan);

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

    document.addEventListener("visibilitychange", () => {
        canvasPaused = document.hidden;
        if (!canvasPaused && !canvasRaf) {
            canvasRaf = requestAnimationFrame(tickParticles);
        }
    });

    canvasRaf = requestAnimationFrame(tickParticles);
}

function createAmbientMote(randomY = false) {
    const isEmber = Math.random() < 0.35;
    return {
        kind: "ambient",
        x: Math.random() * (magicCanvas?.width || window.innerWidth),
        y: randomY ? Math.random() * (magicCanvas?.height || window.innerHeight) : (magicCanvas?.height || window.innerHeight) + 12,
        vx: (Math.random() - 0.5) * 0.34,
        vy: -(Math.random() * 0.44 + 0.16),
        r: isEmber ? (Math.random() * 2.1 + 1.1) : (Math.random() * 1.7 + 0.7),
        alpha: Math.random() * 0.48 + 0.2,
        phase: Math.random() * Math.PI * 2,
        color: isEmber ? "#ff9d2e" : "#f2d488"
    };
}

function spawnMagicBurst(x, y, color = "#f0d283", count = 22) {
    if (!magicCanvas || canvasPaused) return;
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
        if (p.kind === "ambient") {
            p.phase += 0.02;
            p.x += p.vx + Math.sin(p.phase) * 0.2;
            p.y += p.vy;
            if (p.y < -15) {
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

    document.addEventListener("mousemove", e => {
        if (!is3DEnabled || isDraggingPage) return;
        const nx = (e.clientX / window.innerWidth) * 2 - 1;
        const ny = (e.clientY / window.innerHeight) * 2 - 1;
        tiltState.targetY = nx * 5.0;
        tiltState.targetX = 2.5 - ny * 3.2;
        tiltState.glowX = 50 + nx * 32;
        tiltState.glowY = 38 + ny * 28;
    }, { passive: true });

    document.addEventListener("mouseleave", () => {
        tiltState.targetX = 2.5;
        tiltState.targetY = 0;
        tiltState.glowX = 50;
        tiltState.glowY = 32;
    });

    function animateTilt() {
        if (!document.hidden) {
            const destX = (is3DEnabled && !isDraggingPage) ? tiltState.targetX : 0;
            const destY = (is3DEnabled && !isDraggingPage) ? tiltState.targetY : 0;
            tiltState.curX += (destX - tiltState.curX) * 0.08;
            tiltState.curY += (destY - tiltState.curY) * 0.08;

            rig.style.setProperty("--tilt-x", `${tiltState.curX.toFixed(2)}deg`);
            rig.style.setProperty("--tilt-y", `${tiltState.curY.toFixed(2)}deg`);
            if (spec) {
                spec.style.setProperty("--glow-x", `${tiltState.glowX.toFixed(1)}%`);
                spec.style.setProperty("--glow-y", `${tiltState.glowY.toFixed(1)}%`);
            }
        }
        requestAnimationFrame(animateTilt);
    }
    requestAnimationFrame(animateTilt);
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

        pageFlip.on("flip", () => {
            updateBookStateUI();
            playPaperSound();
            triggerPageReveal();
            animateVisibleBars();
            const rect = bookEl.getBoundingClientRect();
            spawnMagicBurst(rect.left + rect.width / 2, rect.top + rect.height * 0.45, "#e8c878", 12);
        });

        pageFlip.on("changeState", e => {
            isDraggingPage = (e.data === "user_fold" || e.data === "flipping");
        });

        updateBookStateUI();
        window.addEventListener("resize", syncStackGeometry);
        protectInteractiveElements();

    } catch (err) {
        console.warn("Passage en mode parchemin (fallback) :", err);
        document.body.classList.add("fallback-mode");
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
}

function renderGuestbookEntries() {
    const container = document.getElementById("gb-entries");
    if (!container) return;

    const entries = loadGuestbookEntries();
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
            copyText(`📜 Carnet HydroNeal\n${rName}\nNote : ${starsTxt} (${entry.rating}/5)\n« ${entry.comment} » — ${entry.author}\n${DATA.siteUrl}#${entry.recipeId}`);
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

        btnWrap.append(copyOne, delOne);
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
    const wrap = document.getElementById("service-table");
    if (!wrap) return;
    wrap.innerHTML = "";

    (DATA.recipes || []).forEach(r => {
        const row = document.createElement("div");
        row.className = "service-row interactive-el";
        row.style.setProperty("--row-color", r.color);

        const info = document.createElement("div");
        info.className = "service-info";
        const title = document.createElement("span");
        title.className = "service-title";
        title.textContent = `${r.icon} ${r.name}`;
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

        const linkBtn = document.createElement("button");
        linkBtn.type = "button";
        linkBtn.className = "mini-action-btn wax-trigger";
        linkBtn.textContent = "🔗 Lien";
        linkBtn.title = `Copier le lien direct #${r.id}`;
        linkBtn.addEventListener("click", ev => {
            ev.stopPropagation();
            copyText(`${DATA.siteUrl}#${r.id}`);
        });

        btns.append(openBtn, linkBtn);
        row.append(info, btns);
        wrap.appendChild(row);
    });
}

// ==========================================================================
// 10. SOMMAIRE, MODALES, ZOOM & CLAVIER
// ==========================================================================
function initToc() {
    const list = document.getElementById("toc-list");
    if (!list) return;
    list.innerHTML = "";
    chaptersList.forEach(ch => {
        const li = document.createElement("li");
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "wax-trigger";
        const spTitle = document.createElement("span");
        spTitle.textContent = ch.title;
        const spNum = document.createElement("span");
        spNum.className = "toc-page-num";
        spNum.textContent = ch.roman;
        btn.append(spTitle, spNum);
        btn.addEventListener("click", () => goToPage(ch.page));
        li.appendChild(btn);
        list.appendChild(li);
    });
}

function openToc() { const m = document.getElementById("toc-modal"); if (m) m.style.display = "flex"; }
function closeToc() { const m = document.getElementById("toc-modal"); if (m) m.style.display = "none"; }

function openContactModal() { const m = document.getElementById("contact-modal"); if (m) m.style.display = "flex"; }
function closeContactModal() { const m = document.getElementById("contact-modal"); if (m) m.style.display = "none"; }

function openLegalModal() { const m = document.getElementById("legal-modal"); if (m) m.style.display = "flex"; }
function closeLegalModal() { const m = document.getElementById("legal-modal"); if (m) m.style.display = "none"; }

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
}

function closeZoom() {
    const modal = document.getElementById("zoom-modal");
    if (modal) modal.style.display = "none";
}

function initKeyboard() {
    document.addEventListener("keydown", e => {
        const tag = document.activeElement?.tagName;
        if (e.key === "Escape") {
            closeZoom();
            closeToc();
            closeContactModal();
            closeLegalModal();
            return;
        }
        if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
        if (e.key === "ArrowRight") nextPage();
        if (e.key === "ArrowLeft") prevPage();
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
    if (btn) {
        btn.textContent = isPlaying ? "🔊" : "🔇";
        btn.classList.toggle("active", isPlaying);
    }
}

function enterSite(withSound = true) {
    const screen = document.getElementById("start-screen");
    if (screen) {
        screen.classList.add("entering");
        setTimeout(() => screen.remove(), 820);
    }

    spawnMagicBurst(window.innerWidth / 2, window.innerHeight / 2, "#f0d283", 34);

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
// 14. MOTEUR DE FLAMMES RÉALISTES & ÉCLAIRAGE DYNAMIQUE SUR LE GRIMOIRE (v7)
// ==========================================================================
const fireState = {
    t: 0,
    left: { intensity: 0.88, sway: 0, stretch: 1, gust: 0, gustTarget: 0, smoke: [], sparks: [] },
    right: { intensity: 0.88, sway: 0, stretch: 1, gust: 0, gustTarget: 0, smoke: [], sparks: [] }
};

function applyLightMode(idx, announce = false) {
    currentLightModeIdx = ((idx % LIGHT_MODES.length) + LIGHT_MODES.length) % LIGHT_MODES.length;
    const mode = LIGHT_MODES[currentLightModeIdx];
    document.body.dataset.lightMode = mode.id;

    const btn = document.getElementById("light-mode-btn");
    if (btn) {
        btn.textContent = mode.icon;
        btn.title = `Éclairage actif : ${mode.label} (cliquer pour changer)`;
    }
    try { localStorage.setItem(LIGHT_MODE_KEY, mode.id); } catch {}
    if (announce) {
        showToast(`Éclairage : ${mode.icon} ${mode.label}`);
        spawnMagicBurst(window.innerWidth - 42, window.innerHeight - 132, "#f0b84c", 18);
    }
}

function cycleLightMode() {
    applyLightMode(currentLightModeIdx + 1, true);
}

function initFirelightEngine() {
    // Restaurer le mode d'éclairage sauvegardé
    try {
        const saved = localStorage.getItem(LIGHT_MODE_KEY);
        const foundIdx = LIGHT_MODES.findIndex(m => m.id === saved);
        applyLightMode(foundIdx >= 0 ? foundIdx : 0, false);
    } catch {
        applyLightMode(0, false);
    }

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
        // État statique doux sans animation
        syncFirelightCSS(0.86, 0.86, 0, 0);
        return;
    }

    let lastTime = performance.now();

    function frame(now) {
        const dt = Math.min(0.05, (now - lastTime) / 1000);
        lastTime = now;

        if (!document.hidden) {
            fireState.t += dt;
            updateFlamePhysics(fireState.left, fireState.t, 0.0);
            updateFlamePhysics(fireState.right, fireState.t, 4.17);

            const modeId = LIGHT_MODES[currentLightModeIdx].id;
            const L = fireState.left;
            const R = fireState.right;

            // Boost légèrement la vivacité en mode brasero
            const modeBoost = modeId === "braziers" ? 1.12 : (modeId === "lanterns" ? 0.94 : 1.0);
            syncFirelightCSS(L.intensity * modeBoost, R.intensity * modeBoost, L.sway, R.sway);

            // Dessiner uniquement les 2 canvas visibles sur grand écran
            if (window.innerWidth > 1220) {
                renderFixtureFlame(`flame-canvas-${modeId}-left`, L, modeId, dt);
                renderFixtureFlame(`flame-canvas-${modeId}-right`, R, modeId, dt);
            }
        }
        requestAnimationFrame(frame);
    }

    requestAnimationFrame(frame);
}

function updateFlamePhysics(f, t, phaseOffset) {
    const p = t + phaseOffset;
    // Somme d'harmoniques irrationnelles pour un scintillement organique non-répétitif
    const slow = Math.sin(p * 1.73) * 0.11 + Math.sin(p * 2.89) * 0.06;
    const med = Math.sin(p * 6.41) * 0.055 + Math.cos(p * 9.13) * 0.04;
    const micro = Math.sin(p * 17.3) * 0.028;

    // Micro-courants d'air aléatoires
    if (Math.random() < 0.025) {
        f.gustTarget = (Math.random() - 0.5) * 1.4;
    } else {
        f.gustTarget *= 0.96;
    }
    f.gust += (f.gustTarget - f.gust) * 0.08;

    f.intensity = Math.max(0.60, Math.min(1.18, 0.88 + slow + med + micro - Math.abs(f.gust) * 0.08));
    f.sway = Math.sin(p * 2.35) * 4.2 + Math.cos(p * 5.7) * 2.1 + f.gust * 8.5;
    f.stretch = 0.92 + (f.intensity - 0.6) * 0.36;
}

function syncFirelightCSS(lInt, rInt, lSway, rSway) {
    const avg = (lInt + rInt) * 0.5;
    const diff = lInt - rInt; // positif => flamme gauche plus vive => ombre pousse vers la droite

    const desk = document.getElementById("desk-fire-ambient");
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
        shell.style.setProperty("--spine-shift", `${(diff * 11).toFixed(2)}px`);
    }

    const rig = document.getElementById("book-3d-rig");
    if (rig) {
        rig.style.setProperty("--shadow-shift", `${(diff * 16).toFixed(1)}px`);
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
    // 1. Halo externe ambré doux
    const halo = ctx.createRadialGradient(bx + sway * 0.3, by - h * 0.45, 2, bx + sway * 0.3, by - h * 0.45, h * 1.15);
    halo.addColorStop(0, `rgba(255, 200, 96, ${0.42 * intensity})`);
    halo.addColorStop(0.45, `rgba(255, 120, 24, ${0.18 * intensity})`);
    halo.addColorStop(1, "rgba(255, 80, 0, 0)");
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(bx + sway * 0.3, by - h * 0.45, h * 1.15, 0, Math.PI * 2);
    ctx.fill();

    // 2. Langue externe ambre-orange (courbe de Bézier organique)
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

    // 3. Cœur incandescent blanc-crème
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

    // 4. Base bleu-cobalt de combustion réaliste autour de la mèche
    const blueGrad = ctx.createRadialGradient(bx, by + 1, 1, bx, by - 2, w * 0.62);
    blueGrad.addColorStop(0, "rgba(110, 175, 255, 0.85)");
    blueGrad.addColorStop(0.55, "rgba(58, 92, 220, 0.45)");
    blueGrad.addColorStop(1, "rgba(40, 60, 180, 0)");
    ctx.fillStyle = blueGrad;
    ctx.beginPath();
    ctx.ellipse(bx, by - 1, w * 0.52, w * 0.34, 0, 0, Math.PI * 2);
    ctx.fill();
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

    if (modeId === "candles") {
        const baseY = H * 0.86;
        // Volutes de fumée fine au-dessus de la flamme
        if (Math.random() < 0.22) {
            f.smoke.push({
                x: cx + f.sway * 0.85,
                y: baseY - 68 * f.stretch,
                vx: (Math.random() - 0.5) * 8 + f.sway * 0.35,
                vy: -(24 + Math.random() * 18),
                r: 3 + Math.random() * 4,
                alpha: 0.14
            });
        }
        for (let i = f.smoke.length - 1; i >= 0; i--) {
            const s = f.smoke[i];
            s.x += s.vx * dt;
            s.y += s.vy * dt;
            s.r += 11 * dt;
            s.alpha -= 0.09 * dt;
            if (s.alpha <= 0) { f.smoke.splice(i, 1); continue; }
            ctx.fillStyle = `rgba(225, 206, 178, ${s.alpha.toFixed(3)})`;
            ctx.beginPath();
            ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
            ctx.fill();
        }

        drawRealisticTeardropFlame(ctx, cx, baseY, 17 * (0.94 + f.intensity * 0.08), 64 * f.stretch, f.sway, f.intensity);

    } else if (modeId === "lanterns") {
        const baseY = H * 0.72;
        drawRealisticTeardropFlame(ctx, cx, baseY, 15, 48 * f.stretch, f.sway * 0.55, f.intensity);

    } else if (modeId === "braziers") {
        const baseY = H * 0.86;
        // 3 flammes entrelacées jaillissant des braises
        drawRealisticTeardropFlame(ctx, cx - 22, baseY + 4, 15, 50 * f.stretch, f.sway * 0.8 - 3, f.intensity * 0.88);
        drawRealisticTeardropFlame(ctx, cx + 22, baseY + 4, 15, 52 * f.stretch, f.sway * 0.8 + 3, f.intensity * 0.88);
        drawRealisticTeardropFlame(ctx, cx, baseY, 22, 74 * f.stretch, f.sway * 1.15, f.intensity);

        // Étincelles montantes du brasero
        if (Math.random() < 0.32) {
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
    }
}

// Exposition globale (tous les handlers inline HTML)
window.cycleLightMode = cycleLightMode;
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
