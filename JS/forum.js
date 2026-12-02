/* ==========================================================================
   SJNES - MODULE CHỦ ĐỀ FORUM (forum.js)
   - Người dùng đã đăng nhập tạo chủ đề -> trạng thái "pending" (chờ kiểm duyệt)
   - Quản trị viên duyệt / từ chối    -> "approved" / "rejected"
   - Chỉ chủ đề "approved" mới hiện ở FORUM.html và đọc được công khai.
   - Quản trị viên tạo chủ đề thì được duyệt luôn.
   Dữ liệu lưu ở localStorage (demo phía client, giống auth.js). Muốn dùng
   thật, thay các hàm readPosts/writePosts bằng lời gọi API tới backend.
   ========================================================================== */

(function (global) {
    "use strict";

    const POSTS_KEY = "sjnes_posts_v1";
    const LIMITS = { title: 120, summary: 200, content: 10000 };
    const CATEGORIES = ["DỰ ÁN", "ÂM THANH", "CÔNG CỤ", "PHẦN CỨNG", "HƯỚNG DẪN", "KHÁC"];

    function fail(message) { return { ok: false, message: message }; }

    function readPosts() {
        try {
            const list = JSON.parse(localStorage.getItem(POSTS_KEY));
            return Array.isArray(list) ? list.filter(Boolean) : [];
        } catch (err) {
            return [];
        }
    }

    function writePosts(list) {
        localStorage.setItem(POSTS_KEY, JSON.stringify(list));
    }

    function session() {
        return typeof SJAuth !== "undefined" ? SJAuth.getSession() : null;
    }

    function isAdmin() {
        const s = session();
        return !!s && s.role === "admin";
    }

    function log(actor, text) {
        if (typeof SJAuth !== "undefined" && SJAuth.logActivity) SJAuth.logActivity(actor, text);
    }

    function newId() {
        return "p" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
    }

    function newestFirst(list) {
        return list.slice().sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
    }

    function submit(data) {
        const s = session();
        if (!s) return fail("Bạn cần đăng nhập để tạo chủ đề.");

        const title = String((data && data.title) || "").trim();
        const summary = String((data && data.summary) || "").trim();
        const content = String((data && data.content) || "").trim();
        let category = String((data && data.category) || "").trim();
        if (CATEGORIES.indexOf(category) === -1) category = "KHÁC";

        if (title.length < 5) return fail("Tiêu đề phải có ít nhất 5 ký tự.");
        if (title.length > LIMITS.title) return fail("Tiêu đề tối đa " + LIMITS.title + " ký tự.");
        if (summary.length < 10) return fail("Mô tả ngắn phải có ít nhất 10 ký tự.");
        if (summary.length > LIMITS.summary) return fail("Mô tả ngắn tối đa " + LIMITS.summary + " ký tự.");
        if (content.length < 30) return fail("Nội dung phải có ít nhất 30 ký tự.");
        if (content.length > LIMITS.content) return fail("Nội dung tối đa " + LIMITS.content + " ký tự.");

        const admin = s.role === "admin";
        const now = new Date().toISOString();
        const post = {
            id: newId(),
            title: title,
            summary: summary,
            content: content,
            category: category,
            author: s.username,
            authorName: s.displayName || s.username,
            status: admin ? "approved" : "pending",
            createdAt: now,
            reviewedAt: admin ? now : null,
            reviewedBy: admin ? s.username : null,
            rejectReason: "",
            replies: []
        };

        const posts = readPosts();
        posts.push(post);
        writePosts(posts);
        log(s.username, admin ? "Đăng chủ đề \"" + title + "\"" : "Gửi chủ đề chờ duyệt \"" + title + "\"");
        return { ok: true, post: post };
    }

    function getApproved() {
        return newestFirst(readPosts().filter(p => p.status === "approved"));
    }

    function getById(id) {
        return readPosts().find(p => p.id === id) || null;
    }

    /* Xem chủ đề: bài đã duyệt ai cũng xem được; bài chưa duyệt chỉ tác giả / admin. */
    function getReadable(id) {
        const post = getById(id);
        if (!post) return null;
        if (post.status === "approved") return post;
        const s = session();
        if (s && (s.role === "admin" || s.username === post.author)) return post;
        return null;
    }

    function getMine() {
        const s = session();
        if (!s) return [];
        return newestFirst(readPosts().filter(p => p.author === s.username));
    }

    function getAll() {
        if (!isAdmin()) return [];
        return newestFirst(readPosts());
    }

    function review(id, status, reason) {
        if (!isAdmin()) return fail("Chỉ quản trị viên mới được kiểm duyệt chủ đề.");
        const posts = readPosts();
        const post = posts.find(p => p.id === id);
        if (!post) return fail("Không tìm thấy chủ đề.");

        const s = session();
        post.status = status;
        post.reviewedAt = new Date().toISOString();
        post.reviewedBy = s.username;
        post.rejectReason = status === "rejected" ? String(reason || "").trim().slice(0, 300) : "";
        writePosts(posts);
        log(s.username, (status === "approved" ? "Duyệt" : "Từ chối") + " chủ đề \"" + post.title + "\"");
        return { ok: true, post: post };
    }

    function approve(id) { return review(id, "approved"); }
    function reject(id, reason) { return review(id, "rejected", reason); }

    function remove(id) {
        const s = session();
        if (!s) return fail("Bạn cần đăng nhập.");
        const posts = readPosts();
        const post = posts.find(p => p.id === id);
        if (!post) return fail("Không tìm thấy chủ đề.");

        const own = post.author === s.username;
        /* Tác giả chỉ được xóa chủ đề chưa được duyệt; bài đã duyệt chỉ admin gỡ được. */
        if (!(s.role === "admin" || (own && post.status !== "approved"))) {
            return fail("Bạn không có quyền xóa chủ đề này.");
        }
        writePosts(posts.filter(p => p.id !== id));
        log(s.username, "Xóa chủ đề \"" + post.title + "\"");
        return { ok: true };
    }

    /* ----- Phản hồi (reply) trong một chủ đề ----- */

    function getReplies(post) {
        return post && Array.isArray(post.replies) ? post.replies.slice() : [];
    }

    function countReplies(post) {
        return getReplies(post).length;
    }

    function addReply(postId, content) {
        const s = session();
        if (!s) return fail("Bạn cần đăng nhập để phản hồi.");

        const text = String(content || "").trim();
        if (text.length < 1) return fail("Nội dung phản hồi không được để trống.");
        if (text.length > 2000) return fail("Phản hồi tối đa 2000 ký tự.");

        const posts = readPosts();
        const post = posts.find(p => p.id === postId);
        if (!post) return fail("Không tìm thấy chủ đề.");

        const canReply = post.status === "approved" || s.role === "admin" || s.username === post.author;
        if (!canReply) return fail("Chủ đề này chưa được duyệt để phản hồi.");

        if (!Array.isArray(post.replies)) post.replies = [];
        const reply = {
            id: "r" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
            author: s.username,
            authorName: s.displayName || s.username,
            content: text,
            createdAt: new Date().toISOString()
        };
        post.replies.push(reply);
        writePosts(posts);
        log(s.username, "Phản hồi chủ đề \"" + post.title + "\"");
        return { ok: true, reply: reply };
    }

    function removeReply(postId, replyId) {
        const s = session();
        if (!s) return fail("Bạn cần đăng nhập.");
        const posts = readPosts();
        const post = posts.find(p => p.id === postId);
        if (!post || !Array.isArray(post.replies)) return fail("Không tìm thấy phản hồi.");

        const reply = post.replies.find(r => r.id === replyId);
        if (!reply) return fail("Không tìm thấy phản hồi.");
        if (!(s.role === "admin" || reply.author === s.username)) {
            return fail("Bạn không có quyền xóa phản hồi này.");
        }

        post.replies = post.replies.filter(r => r.id !== replyId);
        writePosts(posts);
        log(s.username, "Xóa phản hồi trong chủ đề \"" + post.title + "\"");
        return { ok: true };
    }

    function countByStatus() {
        const c = { pending: 0, approved: 0, rejected: 0 };
        readPosts().forEach(p => { if (c[p.status] !== undefined) c[p.status]++; });
        return c;
    }

    /* Hiển thị: luôn dùng textContent, tách đoạn bằng dòng trống -> không XSS. */
    function renderBody(container, text) {
        container.textContent = "";
        String(text || "").split(/\n\s*\n/).forEach(block => {
            const t = block.trim();
            if (!t) return;
            const p = document.createElement("p");
            t.split("\n").forEach((line, i) => {
                if (i) p.appendChild(document.createElement("br"));
                p.appendChild(document.createTextNode(line));
            });
            container.appendChild(p);
        });
    }

    function formatDate(value) {
        const d = new Date(value);
        if (Number.isNaN(d.getTime())) return "--";
        return d.toLocaleString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
    }

    global.SJForum = {
        LIMITS: LIMITS,
        CATEGORIES: CATEGORIES,
        submit: submit,
        getApproved: getApproved,
        getReadable: getReadable,
        getMine: getMine,
        getAll: getAll,
        approve: approve,
        reject: reject,
        remove: remove,
        getReplies: getReplies,
        countReplies: countReplies,
        addReply: addReply,
        removeReply: removeReply,
        countByStatus: countByStatus,
        renderBody: renderBody,
        formatDate: formatDate
    };
})(window);
