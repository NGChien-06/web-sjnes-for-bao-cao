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

    function toArray(value) {
        return Array.isArray(value) ? value : [];
    }

    function lastActivityAt(post) {
        let latest = post && post.createdAt ? String(post.createdAt) : "";
        toArray(post && post.replies).forEach(reply => {
            if (String(reply.createdAt) > latest) latest = String(reply.createdAt);
        });
        return latest;
    }

    function newestActivityFirst(list) {
        return list.slice().sort((a, b) => lastActivityAt(b).localeCompare(lastActivityAt(a)));
    }

    function getViews(post) {
        const views = parseInt(post && post.views, 10);
        return Number.isFinite(views) && views > 0 ? views : 0;
    }

    function countLikes(target) {
        return toArray(target && target.likes).length;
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
            replies: [],
            likes: [],
            views: 0,
            lastActivityAt: now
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

    function addReply(postId, content, quote) {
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

        const now = new Date().toISOString();
        if (!Array.isArray(post.replies)) post.replies = [];
        const reply = {
            id: "r" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
            author: s.username,
            authorName: s.displayName || s.username,
            content: text,
            createdAt: now,
            likes: [],
            quote: quote && quote.author ? {
                author: String(quote.author),
                content: String(quote.content || "").slice(0, 500)
            } : null
        };
        post.replies.push(reply);
        post.lastActivityAt = now;
        writePosts(posts);
        log(s.username, "Phản hồi chủ đề \"" + post.title + "\"");
        return { ok: true, reply: reply };
    }

    function incrementView(postId) {
        const posts = readPosts();
        const post = posts.find(p => p.id === postId);
        if (!post || post.status !== "approved") return null;
        post.views = getViews(post) + 1;
        writePosts(posts);
        return post.views;
    }

    function togglePostLike(postId) {
        const s = session();
        if (!s) return fail("Bạn cần đăng nhập để thả tim.");
        const posts = readPosts();
        const post = posts.find(p => p.id === postId);
        if (!post) return fail("Không tìm thấy chủ đề.");
        if (!Array.isArray(post.likes)) post.likes = [];
        const index = post.likes.indexOf(s.username);
        if (index >= 0) post.likes.splice(index, 1);
        else post.likes.push(s.username);
        writePosts(posts);
        return { ok: true, liked: index < 0, count: post.likes.length };
    }

    function toggleReplyLike(postId, replyId) {
        const s = session();
        if (!s) return fail("Bạn cần đăng nhập để thả tim.");
        const posts = readPosts();
        const post = posts.find(p => p.id === postId);
        if (!post) return fail("Không tìm thấy chủ đề.");
        const reply = toArray(post.replies).find(r => r.id === replyId);
        if (!reply) return fail("Không tìm thấy phản hồi.");
        if (!Array.isArray(reply.likes)) reply.likes = [];
        const index = reply.likes.indexOf(s.username);
        if (index >= 0) reply.likes.splice(index, 1);
        else reply.likes.push(s.username);
        writePosts(posts);
        return { ok: true, liked: index < 0, count: reply.likes.length };
    }

    function hasLiked(target) {
        const s = session();
        return !!s && toArray(target && target.likes).indexOf(s.username) >= 0;
    }

    function getLatest(limit) {
        const list = newestActivityFirst(readPosts().filter(p => p.status === "approved"));
        return limit ? list.slice(0, limit) : list;
    }

    function search(query) {
        const keyword = String(query || "").trim().toLowerCase();
        const list = readPosts().filter(p => p.status === "approved");
        if (!keyword) return list;
        return list.filter(p => {
            const haystack = [p.title, p.summary, p.content, p.category, p.author, p.authorName]
                .join(" ").toLowerCase();
            return haystack.indexOf(keyword) >= 0;
        });
    }

    function getStats() {
        const approved = readPosts().filter(p => p.status === "approved");
        let replies = 0;
        let views = 0;
        approved.forEach(post => {
            replies += toArray(post.replies).length;
            views += getViews(post);
        });
        return { topics: approved.length, replies: replies, views: views };
    }

    function getAuthorStats(username) {
        const target = String(username || "");
        const user = (typeof SJAuth !== "undefined" && SJAuth.getUsers)
            ? SJAuth.getUsers().find(u => u.username === target)
            : null;
        let threadCount = 0;
        let replyCount = 0;
        readPosts().forEach(post => {
            if (post.author === target) threadCount++;
            toArray(post.replies).forEach(reply => {
                if (reply.author === target) replyCount++;
            });
        });
        return {
            user: user,
            joinedAt: user ? user.createdAt : null,
            role: user ? user.role : "user",
            threadCount: threadCount,
            replyCount: replyCount,
            totalPosts: threadCount + replyCount
        };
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

    /* Tạo (nếu chưa có) một chủ đề cho các trang chủ đề tĩnh (FORUM/*.html)
       để các chủ đề mẫu cũng có lượt xem, cảm xúc và bình luận. */
    function ensureThread(seed) {
        if (!seed || !seed.id) return null;
        const posts = readPosts();
        let post = posts.find(p => p.id === seed.id);
        if (!post) {
            const now = seed.createdAt || new Date().toISOString();
            const seededReplies = Array.isArray(seed.replies) ? seed.replies.map((reply, index) => ({
                id: reply.id || ("seed-" + seed.id + "-" + index),
                author: reply.author || "user",
                authorName: reply.authorName || "Người dùng",
                content: String(reply.content || ""),
                createdAt: reply.createdAt || now,
                likes: Array.isArray(reply.likes) ? reply.likes.slice() : [],
                quote: reply.quote || null
            })) : [];
            const lastActivity = seededReplies.reduce((latest, reply) =>
                String(reply.createdAt) > latest ? String(reply.createdAt) : latest, String(now));
            post = {
                id: seed.id,
                title: seed.title || "Chủ đề",
                summary: seed.summary || "",
                content: seed.content || "",
                category: seed.category || "KHÁC",
                author: seed.author || "admin",
                authorName: seed.authorName || "Quản trị viên",
                status: "approved",
                createdAt: now,
                reviewedAt: now,
                reviewedBy: seed.author || "admin",
                rejectReason: "",
                replies: seededReplies,
                likes: [],
                views: 0,
                lastActivityAt: lastActivity,
                pinned: !!seed.pinned
            };
            posts.push(post);
            writePosts(posts);
        }
        return post;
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
        incrementView: incrementView,
        togglePostLike: togglePostLike,
        toggleReplyLike: toggleReplyLike,
        hasLiked: hasLiked,
        countLikes: countLikes,
        getViews: getViews,
        getLatest: getLatest,
        lastActivityAt: lastActivityAt,
        search: search,
        getStats: getStats,
        getAuthorStats: getAuthorStats,
        ensureThread: ensureThread,
        countByStatus: countByStatus,
        renderBody: renderBody,
        formatDate: formatDate
    };
})(window);
