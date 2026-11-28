/* ==========================================================================
   SJNES - TRANG CHỦ: ĐĂNG NHẬP / ĐĂNG KÝ NGƯỜI DÙNG (dangnhap.js)
   ========================================================================== */

document.addEventListener("DOMContentLoaded", () => {
    const authModal = document.getElementById("authModal");
    const openLoginBtn = document.getElementById("openLoginBtn");
    const closeAuthBtns = document.querySelectorAll("[data-close-auth]");
    const authTabs = document.querySelectorAll(".auth-tab");
    const loginForm = document.getElementById("loginForm");
    const registerForm = document.getElementById("registerForm");
    const loginError = document.getElementById("loginError");
    const registerError = document.getElementById("registerError");
    const userMenu = document.getElementById("userMenu");
    const userMenuName = document.getElementById("userMenuName");
    const userMenuAvatar = document.getElementById("userMenuAvatar");
    const logoutBtn = document.getElementById("logoutBtn");

    if (typeof SJAuth === "undefined") return;

    function toast(message) {
        if (typeof window.sjnesToast === "function") {
            window.sjnesToast(message);
        }
    }

    function setError(el, message) {
        if (!el) return;
        el.textContent = message || "";
        el.classList.toggle("hidden", !message);
    }

    function renderAuthState() {
        const session = SJAuth.getSession();

        if (session) {
            if (openLoginBtn) openLoginBtn.classList.add("hidden");
            if (userMenu) userMenu.classList.remove("hidden");
            if (userMenuName) {
                userMenuName.textContent = session.username;
            }
            if (userMenu) {
                userMenu.classList.toggle("is-admin", session.role === "admin");
                userMenu.title = session.role === "admin"
                    ? "Đang đăng nhập bằng tài khoản quản trị"
                    : "Đang đăng nhập bằng tài khoản người dùng";
            }
            if (userMenuAvatar) {
                userMenuAvatar.innerHTML = session.role === "admin"
                    ? '<i class="fa-solid fa-user-shield"></i>'
                    : '<i class="fa-solid fa-user"></i>';
            }
        } else {
            if (openLoginBtn) openLoginBtn.classList.remove("hidden");
            if (userMenu) userMenu.classList.add("hidden");
        }
    }

    function switchTab(tabName) {
        const isLogin = tabName === "login";
        authTabs.forEach(tab => {
            tab.classList.toggle("active", tab.getAttribute("data-auth-tab") === tabName);
        });
        if (loginForm) loginForm.classList.toggle("hidden", !isLogin);
        if (registerForm) registerForm.classList.toggle("hidden", isLogin);
        setError(loginError, "");
        setError(registerError, "");
    }

    function openModal() {
        if (!authModal) return;
        authModal.classList.add("open");
        authModal.setAttribute("aria-hidden", "false");
        document.body.classList.add("auth-lock");
        switchTab("login");
        const firstInput = document.getElementById("loginUsername");
        if (firstInput) setTimeout(() => firstInput.focus(), 150);
    }

    function closeModal() {
        if (!authModal) return;
        authModal.classList.remove("open");
        authModal.setAttribute("aria-hidden", "true");
        document.body.classList.remove("auth-lock");
        setError(loginError, "");
        setError(registerError, "");
    }

    if (openLoginBtn) {
        openLoginBtn.addEventListener("click", openModal);
    }

    closeAuthBtns.forEach(btn => btn.addEventListener("click", closeModal));

    document.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && authModal && authModal.classList.contains("open")) {
            closeModal();
        }
    });

    authTabs.forEach(tab => {
        tab.addEventListener("click", () => switchTab(tab.getAttribute("data-auth-tab")));
    });

    if (loginForm) {
        loginForm.addEventListener("submit", (event) => {
            event.preventDefault();
            const username = document.getElementById("loginUsername").value;
            const password = document.getElementById("loginPassword").value;
            const result = SJAuth.login(username, password);

            if (!result.ok) {
                setError(loginError, result.message);
                return;
            }

            loginForm.reset();

            // Tài khoản quản trị: tự động chuyển sang trang quản trị
            if (result.user.role === "admin") {
                closeModal();
                window.location.href = "ADMIN.html";
                return;
            }

            closeModal();
            renderAuthState();
            toast("Xin chào " + (result.user.displayName || result.user.username) + "! Đăng nhập thành công.");
        });
    }

    if (registerForm) {
        registerForm.addEventListener("submit", (event) => {
            event.preventDefault();
            const username = document.getElementById("registerUsername").value;
            const displayName = document.getElementById("registerDisplayName").value;
            const password = document.getElementById("registerPassword").value;
            const confirm = document.getElementById("registerConfirm").value;

            if (password !== confirm) {
                setError(registerError, "Mật khẩu xác nhận không khớp.");
                return;
            }

            const result = SJAuth.register(username, password, displayName);
            if (!result.ok) {
                setError(registerError, result.message);
                return;
            }

            registerForm.reset();
            closeModal();
            renderAuthState();
            toast("Tạo tài khoản thành công. Chào mừng " + (result.user.displayName || result.user.username) + "!");
        });
    }

    if (logoutBtn) {
        logoutBtn.addEventListener("click", () => {
            SJAuth.logout();
            renderAuthState();
            toast("Bạn đã đăng xuất khỏi trang người dùng.");
        });
    }

    renderAuthState();
});
