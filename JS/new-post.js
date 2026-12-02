/* ==========================================================================
   SJNES - TRANG TẠO CHỦ ĐỀ (new-post.js)
   ========================================================================== */

document.addEventListener("DOMContentLoaded", () => {
    if (typeof SJAuth === "undefined" || typeof SJForum === "undefined") return;

    const $ = id => document.getElementById(id);
    const loginView = $("postLoginView");
    const writeView = $("postWriteView");
    const form = $("postForm");
    const errorEl = $("postError");
    const successEl = $("postSuccess");
    const STATUS = {
        pending: ["Chờ duyệt", "badge-pending"],
        approved: ["Đã đăng", "badge-active"],
        rejected: ["Bị từ chối", "badge-locked"]
    };

    function setMsg(el, text) {
        el.textContent = text || "";
        el.classList.toggle("hidden", !text);
    }

    function counter(inputId, countId, max) {
        const input = $(inputId), out = $(countId);
        const update = () => { out.textContent = "(" + input.value.length + "/" + max + ")"; };
        input.addEventListener("input", update);
        update();
    }

    function render() {
        const session = SJAuth.getSession();
        loginView.classList.toggle("hidden", !!session);
        writeView.classList.toggle("hidden", !session);
        if (!session) return;

        $("postUserName").textContent = session.displayName || session.username;
        $("postModNote").textContent = session.role === "admin"
            ? "Chủ đề của quản trị viên được đăng ngay, không cần duyệt."
            : "Chủ đề sẽ được quản trị viên kiểm duyệt trước khi hiển thị công khai.";
        renderMine();
    }

    function renderMine() {
        const list = $("myPosts");
        const posts = SJForum.getMine();
        list.textContent = "";
        $("myPostsEmpty").classList.toggle("hidden", posts.length > 0);

        posts.forEach(post => {
            const item = document.createElement("div");
            item.className = "my-post-item";

            const head = document.createElement("div");
            head.className = "my-post-head";
            const title = document.createElement(post.status === "approved" ? "a" : "strong");
            title.textContent = post.title;
            if (post.status === "approved") title.href = "POST.html?id=" + encodeURIComponent(post.id);
            const info = STATUS[post.status] || STATUS.pending;
            const badge = document.createElement("span");
            badge.className = "badge " + info[1];
            badge.textContent = info[0];
            head.appendChild(title);
            head.appendChild(badge);
            item.appendChild(head);

            const meta = document.createElement("small");
            meta.textContent = post.category + " · " + SJForum.formatDate(post.createdAt);
            item.appendChild(meta);

            if (post.status === "rejected" && post.rejectReason) {
                const reason = document.createElement("p");
                reason.className = "my-post-reason";
                reason.textContent = "Lý do từ chối: " + post.rejectReason;
                item.appendChild(reason);
            }

            if (post.status !== "approved") {
                const del = document.createElement("button");
                del.type = "button";
                del.className = "admin-btn danger";
                del.innerHTML = '<i class="fa-solid fa-trash"></i> Xóa';
                del.addEventListener("click", () => {
                    if (!window.confirm("Xóa chủ đề \"" + post.title + "\"?")) return;
                    const r = SJForum.remove(post.id);
                    if (!r.ok) setMsg(errorEl, r.message);
                    renderMine();
                });
                item.appendChild(del);
            }
            list.appendChild(item);
        });
    }

    SJForum.CATEGORIES.forEach(name => {
        const opt = document.createElement("option");
        opt.value = name;
        opt.textContent = name;
        $("postCategory").appendChild(opt);
    });
    counter("postSummary", "summaryCount", SJForum.LIMITS.summary);
    counter("postContent", "contentCount", SJForum.LIMITS.content);

    $("postLoginForm").addEventListener("submit", event => {
        event.preventDefault();
        const r = SJAuth.login($("postLoginUser").value, $("postLoginPass").value);
        if (!r.ok) { setMsg($("postLoginError"), r.message); return; }
        setMsg($("postLoginError"), "");
        $("postLoginForm").reset();
        render();
    });

    form.addEventListener("submit", event => {
        event.preventDefault();
        setMsg(errorEl, ""); setMsg(successEl, "");
        const r = SJForum.submit({
            title: $("postTitle").value,
            category: $("postCategory").value,
            summary: $("postSummary").value,
            content: $("postContent").value
        });
        if (!r.ok) { setMsg(errorEl, r.message); return; }

        form.reset();
        $("summaryCount").textContent = "(0/" + SJForum.LIMITS.summary + ")";
        $("contentCount").textContent = "(0/" + SJForum.LIMITS.content + ")";
        setMsg(successEl, r.post.status === "approved"
            ? "Đã đăng chủ đề thành công."
            : "Đã gửi chủ đề. Chủ đề đang chờ quản trị viên kiểm duyệt.");
        renderMine();
    });

    $("postLogoutBtn").addEventListener("click", () => {
        SJAuth.logout();
        render();
    });

    render();
});
