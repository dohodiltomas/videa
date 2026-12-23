/* =========================================================
   TD-PHOTO / VIDEO PAGE
   - Úvodní video na pozadí
   - Přednačtení všech vertikálních reels
   - Aktivace videa podle aktuálního kroku scrollu
   - Jednotné krokování klasickým desktopovým kolečkem, bez CSS scroll-snap
   - Mobilní verze: telefon zůstává nahoře, text přechází do liquid-glass karty
   - YouTube promo videa se načítají až po kliknutí
   Původní /script.js zůstává beze změny.
========================================================= */

document.addEventListener("DOMContentLoaded", function () {
    const steps = Array.from(document.querySelectorAll(".video-step"));
    const introScreen = document.getElementById("phoneIntro");
    const phonePlayers = Array.from(document.querySelectorAll(".phone-reel-video"));
    const phoneTitle = document.getElementById("phoneCurrentTitle");
    const captionTitles = Array.from(document.querySelectorAll(".phone-current-title"));
    const phoneCount = document.getElementById("phoneCurrentCount");
    const progressFill = document.getElementById("phoneProgressFill");
    const errorBox = document.getElementById("phonePlayerError");
    const soundButton = document.getElementById("phoneSoundButton");
    const phoneFrame = document.getElementById("iphoneFrame");
    const heroVideo = document.getElementById("videoHeroBackground");
    const heroVideoLink = document.getElementById("heroVideoLink");
    const storySection = document.getElementById("video-story");

    if (!steps.length || !introScreen || !phonePlayers.length) return;

    const reelSteps = steps.filter(step => step.dataset.scene === "reel");
    const totalReels = reelSteps.length;
    let activeIndex = -1;
    let activePhoneVideo = null;
    let isMuted = true;

    // Řízená sekvence je 00 → 01 → 02 → 03. Reel 04 už je mimo ni.
    const controlledFirstIndex = steps.findIndex(step => step.dataset.step === "0");
    const controlledLastIndex = steps.findIndex(step => step.dataset.step === "3");

    function isControlledStep(index) {
        return index >= controlledFirstIndex && index <= controlledLastIndex;
    }

    function updateCaptionTitles(title) {
        captionTitles.forEach(element => {
            element.textContent = title;
        });
    }

    /* Úvodní video: zdroj je v href skrytého odkazu, aby se upravovala URL na jednom místě. */
    if (heroVideo && heroVideoLink && heroVideoLink.getAttribute("href")) {
        heroVideo.src = heroVideoLink.href;
        heroVideo.load();
        const heroPlay = heroVideo.play();
        if (heroPlay && typeof heroPlay.catch === "function") heroPlay.catch(() => {});
    }

    /*
       Všechna reels se začnou načítat hned po otevření stránky.
       Každé video má vlastní video element, takže už při scrollování nemusíme měnit src.
    */
    reelSteps.forEach((step, index) => {
        const reelNumber = Number(step.dataset.reel || index + 1);
        const link = step.querySelector(".video-file-link");
        const player = phonePlayers.find(video => Number(video.dataset.reelPlayer) === reelNumber);

        if (!link || !player || !link.getAttribute("href")) return;

        player.preload = "auto";
        player.src = link.href;
        player.load();

        player.addEventListener("error", function () {
            if (player === activePhoneVideo && errorBox) errorBox.hidden = false;
        });

        player.addEventListener("playing", function () {
            if (player === activePhoneVideo && errorBox) errorBox.hidden = true;
        });
    });

    function updatePhoneProgress(index) {
        const currentStep = steps[index];
        let reelNumber = 0;

        if (currentStep && currentStep.dataset.scene === "reel") {
            reelNumber = reelSteps.indexOf(currentStep) + 1;
        }

        const progress = totalReels ? (reelNumber / totalReels) * 100 : 0;
        if (progressFill) progressFill.style.width = `${progress}%`;
        if (phoneCount) {
            phoneCount.textContent = `${String(reelNumber).padStart(2, "0")} / ${String(totalReels).padStart(2, "0")}`;
        }
    }

    function resetSoundButton() {
        isMuted = true;
        if (activePhoneVideo) activePhoneVideo.muted = true;
        if (!soundButton) return;

        soundButton.hidden = true;
        soundButton.setAttribute("aria-label", "Zapnout zvuk videa");
        soundButton.setAttribute("aria-pressed", "false");
        soundButton.innerHTML = '<i class="bi bi-volume-mute-fill"></i>';
    }

    function pausePhoneVideos() {
        phonePlayers.forEach(video => {
            video.pause();
            video.classList.remove("is-active");
            video.muted = true;
        });
        activePhoneVideo = null;
        resetSoundButton();
    }

    function showIntro() {
        pausePhoneVideos();
        if (errorBox) errorBox.hidden = true;
        introScreen.classList.remove("is-leaving");
        introScreen.classList.add("is-active");

        const title = "Vstup do video světa";
        if (phoneTitle) phoneTitle.textContent = title;
        updateCaptionTitles(title);
    }

    function showReel(step) {
        const reelNumber = Number(step.dataset.reel);
        const heading = step.querySelector("h2");
        const selectedVideo = phonePlayers.find(video => Number(video.dataset.reelPlayer) === reelNumber);
        const title = heading ? heading.textContent.replace(/\s+/g, " ").trim() : `Video ${reelNumber}`;

        introScreen.classList.remove("is-active");
        introScreen.classList.add("is-leaving");
        pausePhoneVideos();

        if (phoneTitle) phoneTitle.textContent = title;
        updateCaptionTitles(title);
        if (errorBox) errorBox.hidden = true;

        if (!selectedVideo || !selectedVideo.src) {
            if (errorBox) errorBox.hidden = false;
            return;
        }

        activePhoneVideo = selectedVideo;
        selectedVideo.muted = true;
        selectedVideo.loop = true;
        selectedVideo.playsInline = true;
        selectedVideo.classList.add("is-active");
        if (soundButton) soundButton.hidden = false;

        const playPromise = selectedVideo.play();
        if (playPromise && typeof playPromise.catch === "function") {
            playPromise.catch(() => {
                // Autoplay může být omezen prohlížečem; video zůstane připravené.
            });
        }
    }

    function activateStep(index) {
        if (index < 0 || index >= steps.length || index === activeIndex) return;

        activeIndex = index;

        steps.forEach((step, stepIndex) => {
            step.classList.toggle("is-active", stepIndex === index);
        });

        updatePhoneProgress(index);
        if (phoneFrame) phoneFrame.classList.toggle("phone-on-reel", steps[index].dataset.scene === "reel");

        const scene = steps[index].dataset.scene;
        if (scene === "intro") showIntro();
        else if (scene === "reel") showReel(steps[index]);
    }

    if (soundButton) {
        soundButton.addEventListener("click", function () {
            if (!activePhoneVideo) return;

            isMuted = !isMuted;
            activePhoneVideo.muted = isMuted;
            soundButton.setAttribute("aria-pressed", String(!isMuted));
            soundButton.setAttribute("aria-label", isMuted ? "Zapnout zvuk videa" : "Vypnout zvuk videa");
            soundButton.innerHTML = isMuted
                ? '<i class="bi bi-volume-mute-fill"></i>'
                : '<i class="bi bi-volume-up-fill"></i>';
        });
    }

    /* =========================================================
       JEDNOTNÝ SCROLL ENGINE
       - Scroll position určuje aktivní krok podle středu viewportu.
       - Klasické kolečko myši na desktopu: jedna otočka = jeden krok 00–03.
       - Trackpad, touch a mobil: přirozený nativní scroll bez snapování.
       - Z kroku 00 nahoru i z kroku 03 dolů se vždy předá scroll prohlížeči.
    ========================================================= */

    function getClosestStepIndex() {
        if (!storySection) return -1;

        const sectionRect = storySection.getBoundingClientRect();
        const viewportCenter = window.innerHeight / 2;

        // Aktivujeme ukázku až ve chvíli, kdy střed obrazovky vstoupí do story sekce.
        if (sectionRect.top > viewportCenter || sectionRect.bottom < viewportCenter) return -1;

        let closestIndex = -1;
        let closestDistance = Infinity;

        steps.forEach((step, index) => {
            const rect = step.getBoundingClientRect();
            const stepCenter = rect.top + rect.height / 2;
            const distance = Math.abs(stepCenter - viewportCenter);

            if (distance < closestDistance) {
                closestDistance = distance;
                closestIndex = index;
            }
        });

        return closestIndex;
    }

    let scrollSyncScheduled = false;

    function syncActiveStepToScroll() {
        scrollSyncScheduled = false;
        const closestIndex = getClosestStepIndex();
        if (closestIndex >= 0) activateStep(closestIndex);
    }

    function scheduleScrollSync() {
        if (scrollSyncScheduled) return;
        scrollSyncScheduled = true;
        window.requestAnimationFrame(syncActiveStepToScroll);
    }

    window.addEventListener("scroll", scheduleScrollSync, { passive: true });
    window.addEventListener("resize", scheduleScrollSync, { passive: true });

    // Nastavíme správný obsah telefonu i při otevření odkazu uprostřed stránky.
    scheduleScrollSync();

    /* Desktop mouse-wheel controller. Trackpadové pixelové pohyby pod prahem
       zůstávají nativní; mobil/touch sem kvůli media query vůbec nevstupuje. */
    const desktopWheelQuery = window.matchMedia(
        "(min-width: 701px) and (hover: hover) and (pointer: fine)"
    );
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    let wheelInProgress = false;
    let wheelTargetIndex = -1;
    let wheelQueue = [];
    let wheelTransitionId = 0;
    let wheelIdleTimer = null;
    let wheelFallbackTimer = null;
    let wheelScrollListener = null;

    function getStepScrollTop(index) {
        const step = steps[index];
        if (!step) return window.scrollY;

        const rect = step.getBoundingClientRect();
        const target = window.scrollY + rect.top + rect.height / 2 - window.innerHeight / 2;
        const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
        return Math.max(0, Math.min(target, maxScroll));
    }

    function clearWheelTransition() {
        if (wheelIdleTimer !== null) {
            window.clearTimeout(wheelIdleTimer);
            wheelIdleTimer = null;
        }
        if (wheelFallbackTimer !== null) {
            window.clearTimeout(wheelFallbackTimer);
            wheelFallbackTimer = null;
        }
        if (wheelScrollListener) {
            window.removeEventListener("scroll", wheelScrollListener);
            wheelScrollListener = null;
        }
    }

    function finishWheelTransition(transitionId) {
        if (transitionId !== wheelTransitionId || !wheelInProgress) return;

        clearWheelTransition();
        wheelInProgress = false;
        wheelTargetIndex = -1;

        const landedIndex = getClosestStepIndex();
        if (landedIndex >= 0) activateStep(landedIndex);

        // Když uživatel během animace skutečně otočil kolečkem znovu,
        // zpracujeme další krok až po dokončení aktuálního pohybu.
        if (wheelQueue.length) {
            const direction = wheelQueue.shift();
            const currentIndex = landedIndex >= 0 ? landedIndex : activeIndex;
            const nextIndex = currentIndex + direction;

            if (isControlledStep(currentIndex) && isControlledStep(nextIndex)) {
                beginWheelTransition(nextIndex);
            } else {
                wheelQueue = [];
            }
        }
    }

    function beginWheelTransition(targetIndex) {
        if (!isControlledStep(targetIndex)) return;

        wheelInProgress = true;
        wheelTargetIndex = targetIndex;
        const transitionId = ++wheelTransitionId;
        const targetTop = getStepScrollTop(targetIndex);

        if (wheelScrollListener) window.removeEventListener("scroll", wheelScrollListener);
        wheelScrollListener = function () {
            if (wheelIdleTimer !== null) window.clearTimeout(wheelIdleTimer);
            wheelIdleTimer = window.setTimeout(function () {
                finishWheelTransition(transitionId);
            }, 180);
        };
        window.addEventListener("scroll", wheelScrollListener, { passive: true });

        // Pojistka pro prohlížeče, které nevyšlou scroll event / scroll se přeruší.
        wheelFallbackTimer = window.setTimeout(function () {
            finishWheelTransition(transitionId);
        }, 2000);

        const behavior = prefersReducedMotion.matches ? "auto" : "smooth";
        window.scrollTo({ top: targetTop, behavior: behavior });

        if (Math.abs(window.scrollY - targetTop) < 2 || behavior === "auto") {
            window.setTimeout(function () {
                finishWheelTransition(transitionId);
            }, 0);
        }
    }

    function cancelWheelTransitionForBoundary() {
        // Hranice nejsou zamčené: při pokusu odejít ze sekvence rušíme frontu
        // a necháme prohlížeč provést nativní scroll do hero / k Reelu 04.
        wheelTransitionId += 1;
        clearWheelTransition();
        wheelInProgress = false;
        wheelTargetIndex = -1;
        wheelQueue = [];
    }

    function isDiscreteMouseWheel(event) {
        // Line/page delta je klasické kolečko. Pixelové malé kroky jsou trackpad.
        return event.deltaMode !== 0 || Math.abs(event.deltaY) >= 70;
    }

    window.addEventListener("wheel", function (event) {
        if (!desktopWheelQuery.matches || event.ctrlKey || event.metaKey) return;
        if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
        if (Math.abs(event.deltaY) < 1 || !isDiscreteMouseWheel(event)) return;
        if (document.querySelector("dialog[open]")) return;

        const storyRect = storySection ? storySection.getBoundingClientRect() : null;
        if (!storyRect) return;

        // Když kurzor není nad story sekcí, necháme kolečko ovládat stránku normálně.
        if (event.clientY < storyRect.top || event.clientY > storyRect.bottom) return;

        const currentIndex = wheelInProgress ? wheelTargetIndex : getClosestStepIndex();
        if (!isControlledStep(currentIndex)) return;

        const direction = event.deltaY > 0 ? 1 : -1;
        const nextIndex = currentIndex + direction;

        // 00 nahoru a 03 dolů: bez preventDefault, bez snapu, bez záchytné vrstvy.
        if (!isControlledStep(nextIndex)) {
            if (wheelInProgress) cancelWheelTransitionForBoundary();
            return;
        }

        if (event.cancelable) event.preventDefault();

        if (wheelInProgress) {
            // Uchováme nejvýše tři další otočky, aby rychlé kolečko neztrácelo vstupy.
            if (wheelQueue.length < 3) wheelQueue.push(direction);
            return;
        }

        beginWheelTransition(nextIndex);
    }, { passive: false });

    /* Promo videa: YouTube iframe se vytvoří až po kliknutí na konkrétní kartu. */
    const promoDialog = document.getElementById("promoVideoDialog");
    const promoPlayer = document.getElementById("promoYouTubePlayer");
    const promoCloseButton = document.getElementById("promoDialogClose");

    function getYouTubeVideoId(value) {
        try {
            const url = new URL(value, window.location.href);
            let videoId = "";

            if (url.hostname.includes("youtu.be")) {
                videoId = url.pathname.split("/").filter(Boolean)[0] || "";
            } else if (url.hostname.includes("youtube.com") || url.hostname.includes("youtube-nocookie.com")) {
                if (url.pathname === "/watch") videoId = url.searchParams.get("v") || "";
                else if (url.pathname.startsWith("/embed/")) videoId = url.pathname.split("/")[2] || "";
                else if (url.pathname.startsWith("/shorts/")) videoId = url.pathname.split("/")[2] || "";
            }

            return /^[A-Za-z0-9_-]{11}$/.test(videoId) ? videoId : "";
        } catch (error) {
            return "";
        }
    }

    function closePromoPlayer() {
        if (!promoDialog || !promoPlayer) return;
        promoPlayer.removeAttribute("src");
        if (promoDialog.open) promoDialog.close();
    }

    document.querySelectorAll("[data-promo-video]").forEach(link => {
        link.addEventListener("click", function (event) {
            event.preventDefault();
            const videoId = getYouTubeVideoId(link.href);

            if (!videoId) {
                alert("Nejdřív do HTML doplň platný odkaz na YouTube video této ukázky.");
                return;
            }

            if (!promoDialog || !promoPlayer) {
                window.open(link.href, "_blank", "noopener,noreferrer");
                return;
            }

            if (!promoDialog.open) promoDialog.showModal();
            promoPlayer.src = `https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&rel=0&playsinline=1`;
        });
    });

    if (promoCloseButton) promoCloseButton.addEventListener("click", closePromoPlayer);
    if (promoDialog) {
        promoDialog.addEventListener("click", function (event) {
            if (event.target === promoDialog) closePromoPlayer();
        });
        promoDialog.addEventListener("close", function () {
            if (promoPlayer) promoPlayer.removeAttribute("src");
        });
    }

    /* Při opuštění stránky zastav všechna přehrávání. */
    window.addEventListener("pagehide", function () {
        if (heroVideo) heroVideo.pause();
        pausePhoneVideos();
        if (promoPlayer) promoPlayer.removeAttribute("src");
    });

    /* Když se stránka otevře na začátku stránky, ukaž startovní obrazovku telefonu. */
    const initialIndex = steps.findIndex(step => {
        const rect = step.getBoundingClientRect();
        return rect.top <= window.innerHeight * 0.5 && rect.bottom >= window.innerHeight * 0.5;
    });
    activateStep(initialIndex >= 0 ? initialIndex : 0);
});
