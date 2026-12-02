/* ==========================================================================
   SJNES - TRANG QUẢN TRỊ (admin.js)
   Chỉ tài khoản có role "admin" mới được truy cập bảng điều khiển.
   ========================================================================== */

document.addEventListener("DOMContentLoaded", () => {
    if (typeof SJAuth === "undefined") return;

    const loginView = document.getElementById("adminLoginView");
    const dashboard = document.getElementById("adminDashboard");
    const loginForm = document.getElementById("adminLoginForm");
    const loginError = document.getElementById("adminLoginError");
    const loginNotice = document.getElementById("adminLoginNotice");
    const switchAccountBtn = document.getElementById("adminSwitchAccountBtn");
    const logoutBtn = document.getElementById("adminLogoutBtn");
    const sessionName = document.getElementById("adminSessionName");
    const sessionAvatar = document.getElementById("adminSessionAvatar");
    const navButtons = document.querySelectorAll("[data-admin-tab]");
    const panels = document.querySelectorAll("[data-admin-panel]");
    const pageTitle = document.getElementById("adminPageTitle");
    const usersTableBody = document.getElementById("usersTableBody");
    const usersEmpty = document.getElementById("usersEmpty");
    const userSearch = document.getElementById("userSearch");
    const refreshUsersBtn = document.getElementById("refreshUsersBtn");
    const refreshLogsBtn = document.getElementById("refreshLogsBtn");
    const recentActivityList = document.getElementById("recentActivityList");
    const activityList = document.getElementById("activityList");

    const PANEL_TITLES = {
        overview: "Tổng quan",
        users: "Quản lý người dùng",
        posts: "Duyệt chủ đề",
        security: "Bảo mật",
        logs: "Nhật ký hoạt động"
    };

    function toast(message) {
        const el = document.getElementById("toastNotification");
        if (!el) return;
        el.textContent = message;
        el.classList.add("show");
        clearTimeout(toast._timer);
        toast._timer = setTimeout(() => el.classList.remove("show"), 3200);
    }

    function setError(el, message) {
        if (!el) return;
        el.textContent = message || "";
        el.classList.toggle("hidden", !message);
    }

    function formatDate(value) {
        if (!value) return "--";
        const date = new Date(value);
        if (Number.isNaN(date.getTime())) return "--";
        return date.toLocaleString("vi-VN", {
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit"
        });
    }

    function currentSession() {
        return SJAuth.getSession();
    }

    function isAdminSession() {
        const session = currentSession();
        return !!session && session.role === "admin";
    }

    function showLogin(message, type) {
        if (loginView) loginView.classList.remove("hidden");
        if (dashboard) dashboard.classList.add("hidden");
        if (loginForm) loginForm.reset();
        setError(loginError, "");

        const session = currentSession();
        if (loginNotice) {
            const hasUserSession = session && session.role === "user";
            loginNotice.classList.toggle("hidden", !hasUserSession);
            if (hasUserSession) {
                loginNotice.textContent = "Bạn đang đăng nhập với tài khoản người dùng \"" +
                    session.username + "\". Hãy đăng xuất hoặc đăng nhập bằng tài khoản admin.";
            }
        }
        if (switchAccountBtn) {
            switchAccountBtn.classList.toggle("hidden", !(session && session.role === "user"));
        }
        if (message) {
            setError(loginError, message);
            if (type === "notice") {
                setError(loginError, "");
                toast(message);
            }
        }
    }

    let postFilter = "pending";

    function renderPostBadge() {
        const pending = SJForum.countByStatus().pending;
        const nav = document.getElementById("pendingNavCount");
        const stat = document.getElementById("statPendingPosts");
        if (nav) {
            nav.textContent = pending;
            nav.classList.toggle("hidden", pending === 0);
        }
        if (stat) stat.textContent = pending;
    }

    function renderPosts() {
        const list = document.getElementById("reviewList");
        const empty = document.getElementById("reviewEmpty");
        if (!list || typeof SJForum === "undefined") return;

        document.querySelectorAll("[data-post-filter]").forEach(btn => {
            btn.classList.toggle("active", btn.dataset.postFilter === postFilter);
        });

        const posts = SJForum.getAll().filter(p => postFilter === "all" || p.status === postFilter);
        const STATUS = {
            pending: ["Chờ duyệt", "badge-pending"],
            approved: ["Đã đăng", "badge-active"],
            rejected: ["Bị từ chối", "badge-locked"]
        };

        list.textContent = "";
        empty.classList.toggle("hidden", posts.length > 0);

        posts.forEach(post => {
            const item = document.createElement("article");
            item.className = "review-item";

            const head = document.createElement("div");
            head.className = "review-head";
            const title = document.createElement("strong");
            title.textContent = post.title;
            const info = STATUS[post.status] || STATUS.pending;
            const badge = document.createElement("span");
            badge.className = "badge " + info[1];
            badge.textContent = info[0];
            head.appendChild(title);
            head.appendChild(badge);

            const meta = document.createElement("small");
            meta.className = "review-meta";
            meta.textContent = post.category + " · @" + post.author + " · " + formatDate(post.createdAt) +
                " · " + SJForum.countReplies(post) + " phản hồi";

            const summary = document.createElement("p");
            summary.className = "review-summary";
            summary.textContent = post.summary;

            const content = document.createElement("div");
            content.className = "review-content hidden";
            SJForum.renderBody(content, post.content);

            item.appendChild(head);
            item.appendChild(meta);
            item.appendChild(summary);
            item.appendChild(content);

            if (post.status === "rejected" && post.rejectReason) {
                const reason = document.createElement("p");
                reason.className = "review-reason";
                reason.textContent = "Lý do từ chối: " + post.rejectReason;
                item.appendChild(reason);
            }

            const actions = document.createElement("div");
            actions.className = "review-actions";
            const addBtn = (action, label, icon, cls) => {
                const b = document.createElement("button");
                b.className = "admin-btn" + (cls ? " " + cls : "");
                b.dataset.postAction = action;
                b.dataset.postId = post.id;
                b.innerHTML = '<i class="fa-solid ' + icon + '"></i> ' + label;
                actions.appendChild(b);
            };
            addBtn("view", "Xem nội dung", "fa-eye");
            if (post.status !== "approved") addBtn("approve", "Duyệt", "fa-check", "success");
            if (post.status !== "rejected") addBtn("reject", "Từ chối", "fa-ban", "danger");
            addBtn("delete", "Xóa", "fa-trash", "danger");
            item.appendChild(actions);

            list.appendChild(item);
        });
    }

    function refreshAll() {
        renderPostBadge();
        renderPosts();
        renderStats();
        renderRecentActivity();
        renderLogs();
    }

    function showDashboard() {
        if (loginView) loginView.classList.add("hidden");
        if (dashboard) dashboard.classList.remove("hidden");

        const session = currentSession();
        if (sessionName) sessionName.textContent = session.displayName || session.username;
        if (sessionAvatar) sessionAvatar.innerHTML = '<i class="fa-solid fa-user-shield"></i>';

        renderStats();
        renderUsers();
        renderRecentActivity();
        renderLogs();
        renderPostBadge();
    }

    function switchPanel(name) {
        navButtons.forEach(btn => {
            btn.classList.toggle("active", btn.getAttribute("data-admin-tab") === name);
        });
        panels.forEach(panel => {
            panel.classList.toggle("hidden", panel.getAttribute("data-admin-panel") !== name);
        });
        if (pageTitle) pageTitle.textContent = PANEL_TITLES[name] || "Quản trị";
        if (name === "overview") renderStats();
        if (name === "users") renderUsers();
        if (name === "logs") renderLogs();
        if (name === "posts") renderPosts();
    }

    navButtons.forEach(btn => {
        btn.addEventListener("click", () => switchPanel(btn.getAttribute("data-admin-tab")));
    });

    function renderStats() {
        const users = SJAuth.getUsers();
        const total = users.length;
        const active = users.filter(user => user.status === "active").length;
        const locked = users.filter(user => user.status === "locked").length;
        const admins = users.filter(user => user.role === "admin").length;

        const setText = (id, value) => {
            const el = document.getElementById(id);
            if (el) el.textContent = value;
        };
        setText("statTotalUsers", total);
        setText("statActiveUsers", active);
        setText("statLockedUsers", locked);
        setText("statAdminUsers", admins);
    }

    function renderUsers() {
        if (!usersTableBody) return;

        const keyword = (userSearch ? userSearch.value : "").trim().toLowerCase();
        const session = currentSession();
        const users = SJAuth.getUsers().filter(user => {
            if (!keyword) return true;
            return String(user.username).toLowerCase().includes(keyword) ||
                String(user.displayName || "").toLowerCase().includes(keyword);
        });

        usersTableBody.innerHTML = "";
        usersEmpty.classList.toggle("hidden", users.length > 0);

        users.forEach(user => {
            const row = document.createElement("tr");

            const nameCell = document.createElement("td");
            const nameWrap = document.createElement("div");
            nameWrap.className = "user-cell";
            const avatar = document.createElement("span");
            avatar.className = "table-avatar";
            avatar.innerHTML = user.role === "admin"
                ? '<i class="fa-solid fa-user-shield"></i>'
                : '<i class="fa-solid fa-user"></i>';
            const nameText = document.createElement("div");
            const strong = document.createElement("strong");
            strong.textContent = user.displayName || user.username;
            const small = document.createElement("small");
            small.textContent = "@" + user.username;
            nameText.appendChild(strong);
            nameText.appendChild(small);
            nameWrap.appendChild(avatar);
            nameWrap.appendChild(nameText);
            nameCell.appendChild(nameWrap);
            row.appendChild(nameCell);

            const roleCell = document.createElement("td");
            const roleBadge = document.createElement("span");
            roleBadge.className = "badge " + (user.role === "admin" ? "badge-admin" : "badge-user");
            roleBadge.textContent = user.role === "admin" ? "Quản trị" : "Người dùng";
            roleCell.appendChild(roleBadge);
            row.appendChild(roleCell);

            const statusCell = document.createElement("td");
            const statusBadge = document.createElement("span");
            statusBadge.className = "badge " + (user.status === "locked" ? "badge-locked" : "badge-active");
            statusBadge.textContent = user.status === "locked" ? "Đã khóa" : "Hoạt động";
            statusCell.appendChild(statusBadge);
            row.appendChild(statusCell);

            const dateCell = document.createElement("td");
            dateCell.className = "muted";
            dateCell.textContent = formatDate(user.createdAt);
            row.appendChild(dateCell);

            const actionCell = document.createElement("td");
            actionCell.className = "actions-cell";

            const isSelf = session && session.username === user.username;
            const isDefaultAdmin = user.username === "admin";

            if (isSelf) {
                const selfTag = document.createElement("span");
                selfTag.className = "self-tag";
                selfTag.textContent = "Bạn";
                actionCell.appendChild(selfTag);
            } else if (isDefaultAdmin) {
                const protectTag = document.createElement("span");
                protectTag.className = "self-tag";
                protectTag.textContent = "Mặc định";
                actionCell.appendChild(protectTag);
            } else {
                const toggleBtn = document.createElement("button");
                toggleBtn.className = "admin-btn";
                toggleBtn.dataset.action = user.status === "locked" ? "unlock" : "lock";
                toggleBtn.dataset.username = user.username;
                toggleBtn.innerHTML = user.status === "locked"
                    ? '<i class="fa-solid fa-lock-open"></i> Mở khóa'
                    : '<i class="fa-solid fa-lock"></i> Khóa';
                actionCell.appendChild(toggleBtn);

                const deleteBtn = document.createElement("button");
                deleteBtn.className = "admin-btn danger";
                deleteBtn.dataset.action = "delete";
                deleteBtn.dataset.username = user.username;
                deleteBtn.innerHTML = '<i class="fa-solid fa-trash"></i> Xóa';
                actionCell.appendChild(deleteBtn);
            }

            row.appendChild(actionCell);
            usersTableBody.appendChild(row);
        });
    }

    function renderRecentActivity() {
        if (!recentActivityList) return;
        const logs = SJAuth.getActivity(5);
        recentActivityList.innerHTML = "";
        if (!logs.length) {
            const empty = document.createElement("p");
            empty.className = "empty-text";
            empty.textContent = "Chưa có hoạt động nào.";
            recentActivityList.appendChild(empty);
            return;
        }
        logs.forEach(log => recentActivityList.appendChild(createLogItem(log)));
    }

    function renderLogs() {
        if (!activityList) return;
        const logs = SJAuth.getActivity();
        activityList.innerHTML = "";
        if (!logs.length) {
            const empty = document.createElement("p");
            empty.className = "empty-text";
            empty.textContent = "Chưa có hoạt động nào được ghi lại.";
            activityList.appendChild(empty);
            return;
        }
        logs.forEach(log => activityList.appendChild(createLogItem(log)));
    }

    function createLogItem(log) {
        const item = document.createElement("div");
        item.className = "log-item";

        const icon = document.createElement("span");
        icon.className = "log-icon";
        const action = String(log.action || "").toLowerCase();
        let iconClass = "fa-solid fa-circle-info";
        if (action.includes("đăng nhập")) iconClass = "fa-solid fa-right-to-bracket";
        else if (action.includes("đăng xuất")) iconClass = "fa-solid fa-right-from-bracket";
        else if (action.includes("đăng ký")) iconClass = "fa-solid fa-user-plus";
        else if (action.includes("khóa") && !action.includes("mở khóa")) iconClass = "fa-solid fa-lock";
        else if (action.includes("mở khóa")) iconClass = "fa-solid fa-lock-open";
        else if (action.includes("xóa")) iconClass = "fa-solid fa-trash";
        else if (action.includes("mật khẩu")) iconClass = "fa-solid fa-key";
        icon.innerHTML = '<i class="' + iconClass + '"></i>';

        const body = document.createElement("div");
        body.className = "log-body";
        const text = document.createElement("p");
        text.textContent = log.action || "Hoạt động";
        const meta = document.createElement("small");
        meta.textContent = "@" + (log.actor || "system") + " • " + formatDate(log.at);
        body.appendChild(text);
        body.appendChild(meta);

        item.appendChild(icon);
        item.appendChild(body);
        return item;
    }

    if (loginForm) {
        loginForm.addEventListener("submit", (event) => {
            event.preventDefault();
            const username = document.getElementById("adminLoginUsername").value;
            const password = document.getElementById("adminLoginPassword").value;
            const result = SJAuth.login(username, password, { role: "admin" });

            if (!result.ok) {
                setError(loginError, result.message);
                return;
            }

            loginForm.reset();
            setError(loginError, "");
            showDashboard();
            switchPanel("overview");
            toast("Đăng nhập quản trị thành công. Xin chào " +
                (result.user.displayName || result.user.username) + "!");
        });
    }

        if (switchAccountBtn) {
            switchAccountBtn.addEventListener("click", () => {
                SJAuth.logout();
                showLogin("Đã đăng xuất tài khoản người dùng. Vui lòng đăng nhập bằng tài khoản admin.", "notice");
            });
        }

    if (logoutBtn) {
        logoutBtn.addEventListener("click", () => {
            SJAuth.logout();
            showLogin();
            toast("Bạn đã đăng xuất khỏi trang quản trị.");
        });
    }

    if (refreshUsersBtn) {
        refreshUsersBtn.addEventListener("click", () => {
            renderUsers();
            renderStats();
            toast("Đã làm mới danh sách người dùng.");
        });
    }

    if (refreshLogsBtn) {
        refreshLogsBtn.addEventListener("click", () => {
            renderLogs();
            renderRecentActivity();
            toast("Đã làm mới nhật ký hoạt động.");
        });
    }

    if (userSearch) {
        userSearch.addEventListener("input", renderUsers);
    }

    if (usersTableBody) {
        usersTableBody.addEventListener("click", (event) => {
            const btn = event.target.closest("button[data-action]");
            if (!btn) return;

            const username = btn.dataset.username;
            const action = btn.dataset.action;
            let result;

            if (action === "lock" || action === "unlock") {
                result = SJAuth.setUserStatus(username, action === "lock" ? "locked" : "active");
                if (result.ok) {
                    toast((action === "lock" ? "Đã khóa" : "Đã mở khóa") + " tài khoản " + username + ".");
                }
            } else if (action === "delete") {
                if (!window.confirm("Bạn chắc chắn muốn xóa tài khoản \"" + username + "\"?")) return;
                result = SJAuth.deleteUser(username);
                if (result.ok) {
                    toast("Đã xóa tài khoản " + username + ".");
                }
            }

            if (result && !result.ok) {
                toast(result.message);
            }
            renderUsers();
            renderStats();
            renderRecentActivity();
            renderLogs();
        });
    }

    const reviewList = document.getElementById("reviewList");
    if (reviewList) {
        reviewList.addEventListener("click", (event) => {
            const btn = event.target.closest("button[data-post-action]");
            if (!btn) return;
            const id = btn.dataset.postId;
            const action = btn.dataset.postAction;

            if (action === "view") {
                const content = btn.closest(".review-item").querySelector(".review-content");
                const hidden = content.classList.toggle("hidden");
                btn.innerHTML = hidden
                    ? '<i class="fa-solid fa-eye"></i> Xem nội dung'
                    : '<i class="fa-solid fa-eye-slash"></i> Ẩn nội dung';
                return;
            }

            let result;
            if (action === "approve") {
                result = SJForum.approve(id);
                if (result.ok) toast("Đã duyệt chủ đề. Bài đã hiển thị trên forum.");
            } else if (action === "reject") {
                const reason = window.prompt("Lý do từ chối (có thể để trống):", "");
                if (reason === null) return;
                result = SJForum.reject(id, reason);
                if (result.ok) toast("Đã từ chối chủ đề.");
            } else if (action === "delete") {
                if (!window.confirm("Xóa vĩnh viễn chủ đề này?")) return;
                result = SJForum.remove(id);
                if (result.ok) toast("Đã xóa chủ đề.");
            }
            if (result && !result.ok) toast(result.message);
            refreshAll();
        });
    }

    document.querySelectorAll("[data-post-filter]").forEach(btn => {
        btn.addEventListener("click", () => {
            postFilter = btn.dataset.postFilter;
            renderPosts();
        });
    });

    const refreshPostsBtn = document.getElementById("refreshPostsBtn");
    if (refreshPostsBtn) {
        refreshPostsBtn.addEventListener("click", () => {
            refreshAll();
            toast("Đã làm mới danh sách chủ đề.");
        });
    }

    const passwordForm = document.getElementById("changePasswordForm");
    if (passwordForm) {
        passwordForm.addEventListener("submit", (event) => {
            event.preventDefault();
            const currentPassword = document.getElementById("currentPassword").value;
            const newPassword = document.getElementById("newPassword").value;
            const confirmPassword = document.getElementById("confirmNewPassword").value;
            const passwordError = document.getElementById("passwordError");
            const passwordSuccess = document.getElementById("passwordSuccess");

            setError(passwordError, "");
            setError(passwordSuccess, "");

            if (newPassword !== confirmPassword) {
                setError(passwordError, "Mật khẩu xác nhận không khớp.");
                return;
            }

            const session = currentSession();
            const result = SJAuth.changePassword(session.username, currentPassword, newPassword);
            if (!result.ok) {
                setError(passwordError, result.message);
                return;
            }

            passwordForm.reset();
            setError(passwordSuccess, "Đổi mật khẩu thành công.");
            renderLogs();
            renderRecentActivity();
            toast("Đã đổi mật khẩu tài khoản quản trị.");
        });
    }

    if (isAdminSession()) {
        showDashboard();
        switchPanel("overview");
    } else {
        showLogin();
    }
});
