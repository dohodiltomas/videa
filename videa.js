/* =========================================================
   TD-PHOTO / VIDEO PAGE
   - Úvodní video na pozadí
   - Přednačtení všech vertikálních reels
   - Aktivace videa podle scrollu
   - Mobilní verze: telefon zůstává nahoře, text přechází do liquid-glass karty
   - YouTube promo videa se načítají až po kliknutí
   Původní /script.js zůstává beze změny.
========================================================= */

document.addEventListener("DOMContentLoaded", function () {
    const steps = Array.from(document.querySelectorAll(".video-step"));
    const introScreen = document.getElementById("phoneIntro");
    const phonePlayers = Array.from(document.querySelectorAll(".phone-reel-video"));
    const phoneTitle = document.getElementById("phoneCurrentTitle");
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

    /*
       Scroll snapping stays active between the intro and the Reels.
       Once the last Reel is active, snapping is disabled so the visitor can
       continue naturally to the promo section without being pulled back.
       Scrolling back to an earlier Reel automatically enables snapping again.
    */
    let snapUpdateQueued = false;
    function updateStorySnapState() {
        if (!storySection || snapUpdateQueued) return;
        snapUpdateQueued = true;

        window.requestAnimationFrame(() => {
            const rect = storySection.getBoundingClientRect();
            const viewportHeight = window.innerHeight || document.documentElement.clientHeight;
            const insideStory = rect.top <= viewportHeight * 0.52 && rect.bottom >= viewportHeight * 0.48;
            const lastReelIndex = reelSteps.length ? steps.indexOf(reelSteps[reelSteps.length - 1]) : -1;
            const lastReelIsActive = activeIndex === lastReelIndex;
            const shouldSnap = insideStory && !lastReelIsActive;

            document.documentElement.classList.toggle("video-story-snap-active", shouldSnap);
            snapUpdateQueued = false;
        });
    }

    window.addEventListener("scroll", updateStorySnapState, { passive: true });
    window.addEventListener("resize", updateStorySnapState);
    updateStorySnapState();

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
       Pro skutečně plynulé přepínání doporučuji MP4 předem rozumně zkomprimovat.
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
            if (player === activePhoneVideo) errorBox.hidden = false;
        });

        player.addEventListener("playing", function () {
            if (player === activePhoneVideo) errorBox.hidden = true;
        });
    });

    function updatePhoneProgress(index) {
        const currentStep = steps[index];
        let reelNumber = 0;

        if (currentStep && currentStep.dataset.scene === "reel") {
            reelNumber = reelSteps.indexOf(currentStep) + 1;
        }

        const progress = totalReels ? (reelNumber / totalReels) * 100 : 0;
        progressFill.style.width = `${progress}%`;
        phoneCount.textContent = `${String(reelNumber).padStart(2, "0")} / ${String(totalReels).padStart(2, "0")}`;
    }

    function resetSoundButton() {
        isMuted = true;
        if (activePhoneVideo) activePhoneVideo.muted = true;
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
        errorBox.hidden = true;
        introScreen.classList.remove("is-leaving");
        introScreen.classList.add("is-active");
        phoneTitle.textContent = "Vstup do video světa";
    }

    function showReel(step) {
        const reelNumber = Number(step.dataset.reel);
        const heading = step.querySelector("h2");
        const selectedVideo = phonePlayers.find(video => Number(video.dataset.reelPlayer) === reelNumber);

        introScreen.classList.remove("is-active");
        introScreen.classList.add("is-leaving");
        pausePhoneVideos();

        phoneTitle.textContent = heading ? heading.textContent.replace(/\s+/g, " ").trim() : `Video ${reelNumber}`;
        errorBox.hidden = true;

        if (!selectedVideo || !selectedVideo.src) {
            errorBox.hidden = false;
            return;
        }

        activePhoneVideo = selectedVideo;
        selectedVideo.muted = true;
        selectedVideo.loop = true;
        selectedVideo.playsInline = true;
        selectedVideo.classList.add("is-active");
        soundButton.hidden = false;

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
        updateStorySnapState();
        steps.forEach((step, stepIndex) => {
            step.classList.toggle("is-active", stepIndex === index);
        });

        updatePhoneProgress(index);
        phoneFrame.classList.toggle("phone-on-reel", steps[index].dataset.scene === "reel");

        const scene = steps[index].dataset.scene;
        if (scene === "intro") showIntro();
        else if (scene === "reel") showReel(steps[index]);
    }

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

    /* Scroll sleduje krok nejblíže středu obrazovky. */
    if ("IntersectionObserver" in window) {
        const observer = new IntersectionObserver((entries) => {
            const visible = entries
                .filter(entry => entry.isIntersecting)
                .sort((a, b) => {
                    const aDistance = Math.abs(a.boundingClientRect.top + a.boundingClientRect.height / 2 - window.innerHeight / 2);
                    const bDistance = Math.abs(b.boundingClientRect.top + b.boundingClientRect.height / 2 - window.innerHeight / 2);
                    return aDistance - bDistance;
                });

            if (visible.length) activateStep(steps.indexOf(visible[0].target));
        }, {
            root: null,
            rootMargin: "-42% 0px -42% 0px",
            threshold: 0
        });

        steps.forEach(step => observer.observe(step));
    } else {
        let ticking = false;
        function updateFromScroll() {
            if (ticking) return;
            ticking = true;
            window.requestAnimationFrame(() => {
                let closestIndex = 0;
                let closestDistance = Infinity;
                steps.forEach((step, index) => {
                    const rect = step.getBoundingClientRect();
                    const distance = Math.abs(rect.top + rect.height / 2 - window.innerHeight / 2);
                    if (distance < closestDistance) {
                        closestDistance = distance;
                        closestIndex = index;
                    }
                });
                activateStep(closestIndex);
                ticking = false;
            });
        }
        window.addEventListener("scroll", updateFromScroll, { passive: true });
        window.addEventListener("resize", updateFromScroll);
        updateFromScroll();
    }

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
(function () {
    const story = document.getElementById("video-story");
    if (!story) return;

    const reelSteps = Array.from(
        story.querySelectorAll('.video-step[data-scene="reel"]')
    );
    if (reelSteps.length < 2) return;

    let snapAnimating = false;
    let unlockTimer = null;
    let touchStart = null;
    let touchHandled = false;

    function getActiveReelIndex() {
        const activeStep = story.querySelector(
            '.video-step.is-active[data-scene="reel"]'
        );
        return reelSteps.indexOf(activeStep);
    }

    function releaseSnapLock() {
        snapAnimating = false;
        if (unlockTimer) {
            window.clearTimeout(unlockTimer);
            unlockTimer = null;
        }
    }

    function scrollToReel(index) {
        const target = reelSteps[index];
        if (!target) return;

        const rect = target.getBoundingClientRect();
        const targetY = Math.max(
            0,
            window.scrollY + rect.top + rect.height / 2 - window.innerHeight / 2
        );

        snapAnimating = true;
        window.scrollTo({ top: targetY, behavior: "smooth" });

        if (unlockTimer) window.clearTimeout(unlockTimer);
        // Fallback pro prohlížeče, které scrollend ještě nepodporují.
        unlockTimer = window.setTimeout(releaseSnapLock, 1400);
    }

    function handleDirection(direction, event) {
        const currentIndex = getActiveReelIndex();
        const lastIndex = reelSteps.length - 1;

        // Když právě probíhá dosednutí, nepouštěj další gesto do běžného scrollu.
        if (snapAnimating) {
            if (currentIndex >= 0 && currentIndex < lastIndex && event) {
                event.preventDefault();
                return true;
            }
            return false;
        }

        // Hero, úvodní krok a poslední Reel nikdy nezachytáváme.
        if (currentIndex < 0 || currentIndex >= lastIndex) return false;

        let targetIndex = -1;

        if (direction > 0) {
            // Směrem dolů dosedáme jen do Reelu 1–3.
            // Přechod z předposledního Reelu na poslední zůstává volný.
            if (currentIndex >= lastIndex - 1) return false;
            targetIndex = currentIndex + 1;
        } else {
            // Směrem nahoru se Reel 1 uvolní zpět k úvodnímu kroku/hero.
            if (currentIndex <= 0) return false;
            targetIndex = currentIndex - 1;
        }

        if (event) event.preventDefault();
        scrollToReel(targetIndex);
        return true;
    }

    // Vypni starší nativní snap, který byl aktivní po celou dobu video-story.
    document.documentElement.classList.remove("video-story-snap-active");

    window.addEventListener("wheel", function (event) {
        if (!story.contains(event.target)) return;
        if (event.ctrlKey) return; // zachovej gesto pro zoom stránky
        if (Math.abs(event.deltaY) < 8) return;
        if (Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return;

        handleDirection(event.deltaY > 0 ? 1 : -1, event);
    }, { passive: false });

    // Touch gesta pro telefony a tablety.
    window.addEventListener("touchstart", function (event) {
        if (event.touches.length !== 1 || !story.contains(event.target)) {
            touchStart = null;
            return;
        }

        touchStart = {
            x: event.touches[0].clientX,
            y: event.touches[0].clientY
        };
        touchHandled = false;
    }, { passive: true });

    window.addEventListener("touchmove", function (event) {
        if (!touchStart || touchHandled || event.touches.length !== 1) return;

        const touch = event.touches[0];
        const deltaX = touch.clientX - touchStart.x;
        const deltaY = touchStart.y - touch.clientY;

        // Ignoruj drobné pohyby a vodorovná gesta.
        if (Math.abs(deltaY) < 48 || Math.abs(deltaY) < Math.abs(deltaX) * 1.15) return;

        const handled = handleDirection(deltaY > 0 ? 1 : -1, event);
        if (handled) {
            touchHandled = true;
            touchStart = null;
        }
    }, { passive: false });

    window.addEventListener("touchend", function () {
        touchStart = null;
        touchHandled = false;
    }, { passive: true });

    window.addEventListener("touchcancel", function () {
        touchStart = null;
        touchHandled = false;
    }, { passive: true });

    // Po dokončení plynulého scrollu uvolni zámek; timeout výše je záloha.
    window.addEventListener("scrollend", releaseSnapLock, { passive: true });
})();
