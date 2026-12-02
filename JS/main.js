/* ==========================================================================
   SJNES EMULATOR - JAVASCRIPT LOGIC (main.js)
   Features:
   - CRT Scanline Screen Toggle (with localStorage persistence)
   - Mobile Navigation Menu Toggle & Smooth Active Section Spy
   ========================================================================== */

document.addEventListener("DOMContentLoaded", () => {
    console.log("SJNES Website Initialized successfully!");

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
            const command = "git clone https://github.com/NGChien-06/SJNES.git";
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
            showToast("Đang mở trang bản phát hành SJNES trên GitHub...");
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