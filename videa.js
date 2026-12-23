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

    /*
       Stejný pevný snap platí pro úvodní krok 0 a Reels 1–3.
       Při návratu nad začátek story sekce se snap vypne, takže přechod
       zpět do hero videa zůstane volný. Poslední Reel je také bez snapu.
    */
    function updateStorySnapState(step) {
        const isIntro = step && step.dataset.scene === "intro";
        const isReel = step && step.dataset.scene === "reel";
        const reelNumber = isReel ? Number(step.dataset.reel) : 0;
        const isSnapStep = Boolean(isIntro || (isReel && reelNumber > 0 && reelNumber < totalReels));

        const storyTop = storySection
            ? storySection.getBoundingClientRect().top + window.scrollY
            : Infinity;
        const hasEnteredStory = window.scrollY >= storyTop - 2;
        const shouldSnap = isSnapStep && hasEnteredStory;

        document.documentElement.classList.toggle("video-story-snap-active", shouldSnap);
    }

    // Snap se průběžně uvolní hned při návratu nad horní hranu story sekce.
    window.addEventListener("scroll", function () {
        if (activeIndex >= 0) updateStorySnapState(steps[activeIndex]);
    }, { passive: true });

    // Při načtení stránky se odstraní případný snap stav z předchozí navigace.
    document.documentElement.classList.remove("video-story-snap-active");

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
        updateStorySnapState(steps[index]);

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
            rootMargin: "-48% 0px -48% 0px",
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

    /*
       DESKTOP MOUSE WHEEL – jeden krok na jedno pootočení kolečka.
       Platí pouze uvnitř kroků 00–03. Trackpad a mobil zůstávají přirozené.
       Na začátku (00 nahoru) a na konci (03 dolů) se scroll předá prohlížeči,
       takže návrat do hero a přechod k Reelu 4 zůstávají volné.
    */
    const desktopWheelQuery = window.matchMedia("(min-width: 701px) and (hover: hover) and (pointer: fine)");
    let wheelStepLocked = false;
    let wheelUnlockTimer = null;

    function isStoryInView() {
        if (!storySection) return false;
        const rect = storySection.getBoundingClientRect();
        return rect.top < window.innerHeight && rect.bottom > 0;
    }

    function scrollToStoryStep(index) {
        const targetStep = steps[index];
        if (!targetStep) return;

        const rect = targetStep.getBoundingClientRect();
        const targetTop = window.scrollY + rect.top + rect.height / 2 - window.innerHeight / 2;
        window.scrollTo({ top: targetTop, behavior: "smooth" });
    }

    window.addEventListener("wheel", function (event) {
        if (!desktopWheelQuery.matches || !isStoryInView()) return;
        if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;

        // Klasické kolečko myši posílá výraznější krok; jemný trackpad scroll necháme být.
        const isWheelTick = event.deltaMode !== WheelEvent.DOM_DELTA_PIXEL || Math.abs(event.deltaY) >= 55;
        if (!isWheelTick || Math.abs(event.deltaY) < 1) return;
        if (activeIndex < 0 || activeIndex > 3) return;

        const direction = event.deltaY > 0 ? 1 : -1;
        const targetIndex = activeIndex + direction;

        // Na hranicích neblokujeme nativní scroll – zpět do hero / dál k Reelu 4.
        if (targetIndex < 0 || targetIndex > 3) {
            document.documentElement.classList.remove("video-story-snap-active");
            return;
        }

        // Jedno otočení = jeden krok. Další události z téhož otočení ignorujeme.
        if (event.cancelable) event.preventDefault();
        if (wheelStepLocked) return;

        wheelStepLocked = true;
        scrollToStoryStep(targetIndex);

        if (wheelUnlockTimer) window.clearTimeout(wheelUnlockTimer);
        wheelUnlockTimer = window.setTimeout(function () {
            wheelStepLocked = false;
            wheelUnlockTimer = null;
        }, 950);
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
