/* ==========================================================================
   SJNES - AUTHENTICATION MODULE (auth.js)
   ========================================================================== */

(function (global) {
    "use strict";

    const USERS_KEY = "sjnes_users_v1";
    const SESSION_KEY = "sjnes_session_v1";
    const ACTIVITY_KEY = "sjnes_activity_v1";

    const DEFAULT_USERS = [
        {
            username: "admin",
            password: "admin123",
            role: "admin",
            displayName: "Quản trị viên",
            status: "active",
            createdAt: "2026-01-01T08:00:00.000Z"
        },
        {
            username: "user",
            password: "user123",
            role: "user",
            displayName: "Người dùng",
            status: "active",
            createdAt: "2026-01-01T08:00:00.000Z"
        }
    ];

    function safeParse(raw, fallback) {
        try {
            const parsed = JSON.parse(raw);
            return parsed === null || parsed === undefined ? fallback : parsed;
        } catch (err) {
            return fallback;
        }
    }

    function readUsers() {
        const stored = safeParse(localStorage.getItem(USERS_KEY), []);
        const users = Array.isArray(stored) ? stored : [];

        let changed = false;
        DEFAULT_USERS.forEach(def => {
            if (!users.some(user => user && user.username === def.username)) {
                users.push(Object.assign({}, def));
                changed = true;
            }
        });

        if (changed) {
            localStorage.setItem(USERS_KEY, JSON.stringify(users));
        }
        return users;
    }

    function writeUsers(users) {
        localStorage.setItem(USERS_KEY, JSON.stringify(users));
    }

    function toPublicUser(user) {
        if (!user) return null;
        return {
            username: user.username,
            displayName: user.displayName,
            role: user.role,
            status: user.status,
            createdAt: user.createdAt
        };
    }

    function fail(message) {
        return { ok: false, message: message };
    }

    function addActivity(actor, action) {
        const logs = safeParse(localStorage.getItem(ACTIVITY_KEY), []);
        const list = Array.isArray(logs) ? logs : [];
        list.unshift({ at: new Date().toISOString(), actor: actor, action: action });
        localStorage.setItem(ACTIVITY_KEY, JSON.stringify(list.slice(0, 100)));
    }

    function getSession() {
        const session = safeParse(localStorage.getItem(SESSION_KEY), null);
        if (!session) return null;

        const user = readUsers().find(item =>
            item && item.username === session.username
        );

        if (!user || user.status === "locked" || user.role !== session.role) {
            localStorage.removeItem(SESSION_KEY);
            return null;
        }
        return session;
    }

    function login(username, password, options) {
        const opts = options || {};
        const uname = String(username || "").trim();
        const pass = String(password || "");

        if (!uname || !pass) {
            return fail("Vui lòng nhập đầy đủ tên đăng nhập và mật khẩu.");
        }

        const users = readUsers();
        const user = users.find(item =>
            item && String(item.username).toLowerCase() === uname.toLowerCase()
        );

        if (!user) return fail("Tài khoản không tồn tại.");
        if (user.password !== pass) return fail("Mật khẩu không chính xác.");
        if (user.status === "locked") return fail("Tài khoản đã bị khóa. Vui lòng liên hệ quản trị viên.");

        if (opts.role && user.role !== opts.role) {
            if (opts.role === "user") {
                return fail("Đây là tài khoản quản trị. Vui lòng đăng nhập tại trang quản trị.");
            }
            return fail("Tài khoản này không có quyền truy cập trang quản trị.");
        }

        const session = {
            username: user.username,
            displayName: user.displayName || user.username,
            role: user.role,
            loginAt: new Date().toISOString()
        };
        localStorage.setItem(SESSION_KEY, JSON.stringify(session));
        addActivity(user.username, user.role === "admin" ? "Đăng nhập trang quản trị" : "Đăng nhập trang người dùng");

        return { ok: true, user: toPublicUser(user) };
    }

    function register(username, password, displayName) {
        const uname = String(username || "").trim();
        const pass = String(password || "");
        const name = String(displayName || "").trim() || uname;

        if (!/^[a-zA-Z0-9_]{3,20}$/.test(uname)) {
            return fail("Tên đăng nhập phải từ 3-20 ký tự, chỉ gồm chữ, số và dấu gạch dưới.");
        }
        if (pass.length < 6) {
            return fail("Mật khẩu phải có ít nhất 6 ký tự.");
        }

        const users = readUsers();
        const existed = users.some(user =>
            user && String(user.username).toLowerCase() === uname.toLowerCase()
        );
        if (existed) return fail("Tên đăng nhập đã được sử dụng.");

        const user = {
            username: uname,
            password: pass,
            role: "user",
            displayName: name,
            status: "active",
            createdAt: new Date().toISOString()
        };
        users.push(user);
        writeUsers(users);

        const session = {
            username: user.username,
            displayName: user.displayName,
            role: user.role,
            loginAt: new Date().toISOString()
        };
        localStorage.setItem(SESSION_KEY, JSON.stringify(session));
        addActivity(user.username, "Đăng ký tài khoản người dùng mới");

        return { ok: true, user: toPublicUser(user) };
    }

    function logout() {
        const session = getSession();
        if (session) {
            addActivity(session.username, "Đăng xuất");
        }
        localStorage.removeItem(SESSION_KEY);
    }

    function getUsers() {
        return readUsers().map(toPublicUser);
    }

    function setUserStatus(username, status) {
        const users = readUsers();
        const user = users.find(item => item && item.username === username);
        if (!user) return fail("Không tìm thấy người dùng.");
        if (user.username === "admin") return fail("Không thể khóa tài khoản quản trị mặc định.");
        if (status !== "active" && status !== "locked") return fail("Trạng thái không hợp lệ.");

        user.status = status;
        writeUsers(users);

        const session = getSession();
        addActivity(session ? session.username : "system",
            (status === "locked" ? "Khóa" : "Mở khóa") + " tài khoản " + username);
        return { ok: true };
    }

    function deleteUser(username) {
        const users = readUsers();
        const target = users.find(item => item && item.username === username);
        if (!target) return fail("Không tìm thấy người dùng.");
        if (target.username === "admin") return fail("Không thể xóa tài khoản quản trị mặc định.");

        const session = getSession();
        if (session && session.username === username) {
            return fail("Không thể xóa tài khoản đang đăng nhập.");
        }

        writeUsers(users.filter(item => item.username !== username));
        addActivity(session ? session.username : "system", "Xóa tài khoản " + username);
        return { ok: true };
    }

    function changePassword(username, currentPassword, newPassword) {
        if (String(newPassword || "").length < 6) {
            return fail("Mật khẩu mới phải có ít nhất 6 ký tự.");
        }

        const users = readUsers();
        const user = users.find(item => item && item.username === username);
        if (!user) return fail("Không tìm thấy tài khoản.");
        if (user.password !== String(currentPassword || "")) {
            return fail("Mật khẩu hiện tại không chính xác.");
        }

        user.password = String(newPassword);
        writeUsers(users);
        addActivity(username, "Đổi mật khẩu tài khoản");
        return { ok: true };
    }

    function getActivity(limit) {
        const logs = safeParse(localStorage.getItem(ACTIVITY_KEY), []);
        const list = Array.isArray(logs) ? logs : [];
        return limit ? list.slice(0, limit) : list;
    }

    global.SJAuth = {
        login: login,
        register: register,
        logout: logout,
        getSession: getSession,
        getUsers: getUsers,
        setUserStatus: setUserStatus,
        deleteUser: deleteUser,
        changePassword: changePassword,
        getActivity: getActivity,
        logActivity: addActivity
    };
})(window);
