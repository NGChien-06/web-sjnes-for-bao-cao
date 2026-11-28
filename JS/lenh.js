/* ==========================================================================
   SJ-NES EMULATOR - JAVASCRIPT LOGIC (lenh.js)
   Features:
   - 8-Bit Web Audio Chiptune Synthesizer (Pulse/Square/Triangle waves)
   - Interactive Gamepad Event Listeners (Keyboard + Mouse/Touch)
   - Virtual CRT Display & Audio Equalizer Animation
   - CRT Scanline Screen Toggle (with localStorage persistence)
   - Mobile Navigation Menu Toggle & Smooth Active Section Spy
   ========================================================================== */

document.addEventListener("DOMContentLoaded", () => {
    console.log("SJ-NES Website Initialized successfully!");

    // ==========================================================================
    // 1. WEB AUDIO API - 8-BIT NES SOUND SYNTHESIZER
    // ==========================================================================
    let audioCtx = null;

    function getAudioContext() {
        if (!audioCtx) {
            const AudioContextClass = window.AudioContext || window.webkitAudioContext;
            if (AudioContextClass) {
                audioCtx = new AudioContextClass();
            }
        }
        if (audioCtx && audioCtx.state === "suspended") {
            audioCtx.resume();
        }
        return audioCtx;
    }

    /**
     * Synthesize classic 8-bit NES sounds based on button pressed
     */
    function play8BitSound(type) {
        const ctx = getAudioContext();
        if (!ctx) return;

        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.connect(gain);
        gain.connect(ctx.destination);

        switch (type) {
            case "A": // Classic NES Jump (Ascending frequency sweep)
                osc.type = "square";
                osc.frequency.setValueAtTime(150, now);
                osc.frequency.exponentialRampToValueAtTime(600, now + 0.12);
                gain.gain.setValueAtTime(0.2, now);
                gain.gain.exponentialRampToValueAtTime(0.01, now + 0.15);
                osc.start(now);
                osc.stop(now + 0.15);
                break;

            case "B": // Classic NES Fireball / Laser chirp (Descending sweep)
                osc.type = "square";
                osc.frequency.setValueAtTime(880, now);
                osc.frequency.exponentialRampToValueAtTime(220, now + 0.1);
                gain.gain.setValueAtTime(0.22, now);
                gain.gain.exponentialRampToValueAtTime(0.01, now + 0.12);
                osc.start(now);
                osc.stop(now + 0.12);
                break;

            case "START": // Classic Pause / Chime sound
                osc.type = "triangle";
                osc.frequency.setValueAtTime(660, now);
                osc.frequency.setValueAtTime(880, now + 0.08);
                gain.gain.setValueAtTime(0.25, now);
                gain.gain.exponentialRampToValueAtTime(0.01, now + 0.22);
                osc.start(now);
                osc.stop(now + 0.22);
                break;

            case "SELECT": // Menu Select Blip
                osc.type = "square";
                osc.frequency.setValueAtTime(440, now);
                gain.gain.setValueAtTime(0.18, now);
                gain.gain.exponentialRampToValueAtTime(0.01, now + 0.07);
                osc.start(now);
                osc.stop(now + 0.07);
                break;

            default: // D-Pad Movement Beep
                osc.type = "square";
                osc.frequency.setValueAtTime(280, now);
                gain.gain.setValueAtTime(0.12, now);
                gain.gain.exponentialRampToValueAtTime(0.01, now + 0.05);
                osc.start(now);
                osc.stop(now + 0.05);
                break;
        }
    }

    // ==========================================================================
    // 2. INTERACTIVE CONTROLLER & VIRTUAL MONITOR DISPLAY
    // ==========================================================================
    const screenStatusText = document.getElementById("screenStatusText");
    const screenLastKey = document.getElementById("screenLastKey");
    const waveVisualizer = document.getElementById("waveVisualizer");
    const controllerButtons = document.querySelectorAll(".nes-controller button");

    let visualizerTimeout = null;

    function triggerVisualFeedback(btnName, description) {
        if (screenStatusText) {
            screenStatusText.textContent = `NÚT: ${btnName}`;
        }
        if (screenLastKey) {
            screenLastKey.textContent = description || `Kích hoạt tín hiệu NES APU`;
        }

        // Animate equalizer wave
        if (waveVisualizer) {
            waveVisualizer.classList.add("active");
            clearTimeout(visualizerTimeout);
            visualizerTimeout = setTimeout(() => {
                waveVisualizer.classList.remove("active");
            }, 300);
        }
    }

    // Button click / touch handlers on Gamepad
    controllerButtons.forEach(btn => {
        const btnType = btn.getAttribute("data-btn");

        const handlePress = (e) => {
            e.preventDefault();
            btn.classList.add("pressed");
            play8BitSound(btnType);

            let desc = "Tín hiệu hợp lệ";
            if (btnType === "A") desc = "A Button: Nhảy / Tác vụ chính";
            else if (btnType === "B") desc = "B Button: Bắn đạn / Tác vụ phụ";
            else if (btnType === "START") desc = "Start Button: Bắt đầu / Pause";
            else if (btnType === "SELECT") desc = "Select Button: Chuyển lựa chọn";
            else desc = `D-Pad: Hướng ${btnType}`;

            triggerVisualFeedback(btnType, desc);
        };

        const handleRelease = () => {
            btn.classList.remove("pressed");
        };

        btn.addEventListener("mousedown", handlePress);
        btn.addEventListener("mouseup", handleRelease);
        btn.addEventListener("mouseleave", handleRelease);

        btn.addEventListener("touchstart", handlePress, { passive: false });
        btn.addEventListener("touchend", handleRelease);
    });

    // Keyboard controls mapping
    const keyMap = {
        // D-Pad Up
        "w": "UP",
        "W": "UP",
        "ArrowUp": "UP",

        // D-Pad Down
        "s": "DOWN",
        "S": "DOWN",
        "ArrowDown": "DOWN",

        // D-Pad Left
        "a": "LEFT",
        "A": "LEFT",
        "ArrowLeft": "LEFT",

        // D-Pad Right
        "d": "RIGHT",
        "D": "RIGHT",
        "ArrowRight": "RIGHT",

        // Button B
        "j": "B",
        "J": "B",
        "z": "B",
        "Z": "B",

        // Button A
        "k": "A",
        "K": "A",
        "x": "A",
        "X": "A",

        // Start
        "Enter": "START",

        // Select
        "Shift": "SELECT",
        " ": "SELECT"
    };

    const activeKeys = new Set();

    function isTypingTarget(target) {
        if (!target) return false;
        const tag = target.tagName;
        return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || target.isContentEditable;
    }

    window.addEventListener("keydown", (e) => {
        // Không kích hoạt tay cầm ảo khi người dùng đang nhập vào form
        if (isTypingTarget(e.target)) return;
        if (document.body.classList.contains("auth-lock")) return;

        // Only react if key is mapped and not currently repeating
        const mappedBtn = keyMap[e.key];
        if (mappedBtn && !activeKeys.has(e.key)) {
            // Avoid scrolling page when pressing space/arrows while playing with controller demo
            const gamepadSection = document.getElementById("controller-demo");
            const rect = gamepadSection?.getBoundingClientRect();
            const isInView = rect && rect.top < window.innerHeight && rect.bottom > 0;

            if (isInView && ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "].includes(e.key)) {
                e.preventDefault();
            }

            activeKeys.add(e.key);

            // Find matching button on UI
            const targetBtn = document.querySelector(`.nes-controller button[data-btn="${mappedBtn}"]`);
            if (targetBtn) {
                targetBtn.classList.add("pressed");
            }

            play8BitSound(mappedBtn);
            triggerVisualFeedback(mappedBtn, `Phím bàn phím: [${e.key.toUpperCase()}]`);
        }
    });

    window.addEventListener("keyup", (e) => {
        if (isTypingTarget(e.target)) return;
        if (document.body.classList.contains("auth-lock")) return;

        const mappedBtn = keyMap[e.key];
        if (mappedBtn) {
            activeKeys.delete(e.key);
            const targetBtn = document.querySelector(`.nes-controller button[data-btn="${mappedBtn}"]`);
            if (targetBtn) {
                targetBtn.classList.remove("pressed");
            }
        }
    });

    // ==========================================================================
    // 3. CRT SCANLINES TOGGLE (WITH LOCALSTORAGE)
    // ==========================================================================
    const crtToggle = document.getElementById("crtToggle");
    const crtStatus = document.getElementById("crtStatus");

    // Load saved setting (default to ON for authentic retro vibe)
    const savedCRT = localStorage.getItem("sjnes_crt_enabled");
    const isCRTInitiallyOn = savedCRT === null ? true : savedCRT === "true";

    function setCRTState(enabled) {
        if (enabled) {
            document.body.classList.add("crt-active");
            if (crtStatus) crtStatus.textContent = "BẬT";
            if (crtStatus) crtStatus.style.color = "#38bdf8";
        } else {
            document.body.classList.remove("crt-active");
            if (crtStatus) crtStatus.textContent = "TẮT";
            if (crtStatus) crtStatus.style.color = "#94a3b8";
        }
        localStorage.setItem("sjnes_crt_enabled", enabled ? "true" : "false");
    }

    setCRTState(isCRTInitiallyOn);

    if (crtToggle) {
        crtToggle.addEventListener("click", () => {
            const isCurrentlyActive = document.body.classList.contains("crt-active");
            setCRTState(!isCurrentlyActive);
            showToast(!isCurrentlyActive ? "Đã bật hiệu ứng màn hình CRT" : "Đã tắt hiệu ứng màn hình CRT");
        });
    }

    // ==========================================================================
    // 4. MOBILE NAVIGATION MENU TOGGLE
    // ==========================================================================
    const mobileToggle = document.getElementById("mobileToggle");
    const navMenu = document.getElementById("navMenu");

    if (mobileToggle && navMenu) {
        mobileToggle.addEventListener("click", () => {
            navMenu.classList.toggle("open");
            const isOpen = navMenu.classList.contains("open");
            mobileToggle.innerHTML = isOpen 
                ? '<i class="fa-solid fa-xmark"></i>' 
                : '<i class="fa-solid fa-bars"></i>';
        });

        // Close mobile menu when clicking any nav link
        navMenu.querySelectorAll(".nav-link").forEach(link => {
            link.addEventListener("click", () => {
                if (navMenu.classList.contains("open")) {
                    navMenu.classList.remove("open");
                    mobileToggle.innerHTML = '<i class="fa-solid fa-bars"></i>';
                }
            });
        });
    }

    // ==========================================================================
    // 5. ACTIVE SECTION SPY ON SCROLL
    // ==========================================================================
    const sections = document.querySelectorAll("section[id]");
    const navLinks = document.querySelectorAll(".nav-menu .nav-link");

    window.addEventListener("scroll", () => {
        let scrollY = window.pageYOffset + 120;

        sections.forEach(current => {
            const sectionHeight = current.offsetHeight;
            const sectionTop = current.offsetTop;
            const sectionId = current.getAttribute("id");

            if (scrollY > sectionTop && scrollY <= sectionTop + sectionHeight) {
                navLinks.forEach(link => {
                    link.classList.remove("active");
                    if (link.getAttribute("href") === `#${sectionId}`) {
                        link.classList.add("active");
                    }
                });
            }
        });
    });

    // ==========================================================================
    // 6. CLIPBOARD COPY FOR GIT CLONE COMMAND
    // ==========================================================================
    const copyCloneBtn = document.getElementById("copyCloneBtn");
    if (copyCloneBtn) {
        copyCloneBtn.addEventListener("click", () => {
            const command = "git clone https://github.com/HardcoreCompiler-06/SJNES.git";
            navigator.clipboard.writeText(command).then(() => {
                copyCloneBtn.innerHTML = '<i class="fa-solid fa-check" style="color: #4ade80;"></i>';
                showToast("Đã sao chép lệnh git clone vào bộ nhớ đệm!");
                setTimeout(() => {
                    copyCloneBtn.innerHTML = '<i class="fa-regular fa-copy"></i>';
                }, 2000);
            }).catch(() => {
                showToast("Không thể sao chép tự động, vui lòng chọn và chép thủ công.");
            });
        });
    }

    // ==========================================================================
    // 7. DOWNLOAD BUTTON ACTIONS & NOTIFICATIONS
    // ==========================================================================
    const downloadLink = document.getElementById("downloadLink");
    if (downloadLink) {
        downloadLink.addEventListener("click", () => {
            showToast("Đang mở trang bản phát hành SJ-NES trên GitHub...");
        });
    }

    // ==========================================================================
    // 8. TOAST NOTIFICATION HELPER
    // ==========================================================================
    const toast = document.getElementById("toastNotification");
    let toastTimer = null;

    function showToast(message) {
        if (!toast) return;
        toast.textContent = message;
        toast.classList.add("show");

        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => {
            toast.classList.remove("show");
        }, 3200);
    }

    // Cho phép các module khác (đăng nhập) dùng chung thông báo toast
    window.sjnesToast = showToast;
});