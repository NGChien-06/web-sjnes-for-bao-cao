/* ==========================================================================
   SJNES - BÌNH LUẬN CHO TRANG CHỦ ĐỀ TĨNH (static-thread.js)
   Gắn khu vực thả cảm xúc + bình luận vào các trang FORUM/*.html
   ========================================================================== */

document.addEventListener("DOMContentLoaded", () => {
    const threadKey = document.body.dataset.threadId;
    if (!threadKey || typeof SJForum === "undefined") return;

    const main = document.querySelector(".forum-detail-main");
    if (!main) return;

    const heading = main.querySelector("h1");
    const lead = main.querySelector(".forum-detail-lead");
    const category = main.querySelector(".forum-category");

    const sampleReplies = [
        {
            author: "user",
            authorName: "Người dùng",
            content: "Chủ đề rất hữu ích, cảm ơn quản trị viên đã chia sẻ!",
            createdAt: "2026-11-21T09:00:00.000Z",
            likes: ["admin"]
        },
        {
            author: "admin",
            authorName: "Quản trị viên",
            content: "Cảm ơn bạn! Nếu có thắc mắc thêm cứ bình luận bên dưới nhé.",
            createdAt: "2026-11-21T10:00:00.000Z",
            likes: ["user"]
        }
    ];

    let post = SJForum.ensureThread({
        id: "static:" + threadKey,
        title: heading ? heading.textContent.trim() : document.title,
        summary: lead ? lead.textContent.trim() : "",
        content: "",
        category: category ? category.textContent.trim() : "KHÁC",
        author: "admin",
        authorName: "Quản trị viên",
        createdAt: "2026-11-20T09:00:00.000Z",
        replies: sampleReplies
    });
    if (!post) return;

    SJForum.incrementView(post.id);
    post = SJForum.getReadable(post.id) || post;

    const session = typeof SJAuth !== "undefined" ? SJAuth.getSession() : null;

    const section = document.createElement("section");
    section.className = "forum-detail-card glass-panel static-thread";

    const head = document.createElement("div");
    head.className = "static-thread-head";
    const title = document.createElement("h2");
    title.innerHTML = '<i class="fa-solid fa-comments"></i> Bình luận (<span></span>)';
    const countSpan = title.querySelector("span");
    const likeBtn = document.createElement("button");
    likeBtn.type = "button";
    likeBtn.className = "post-action st-like";
    head.appendChild(title);
    head.appendChild(likeBtn);

    const list = document.createElement("div");
    list.className = "reply-list";

    const empty = document.createElement("p");
    empty.className = "empty-text hidden";
    empty.textContent = "Chưa có bình luận nào. Hãy là người đầu tiên!";

    const form = document.createElement("form");
    form.className = "auth-form post-form st-form hidden";
    const label = document.createElement("label");
    label.setAttribute("for", "stReplyInput");
    label.textContent = "Viết bình luận của bạn";
    const input = document.createElement("textarea");
    input.id = "stReplyInput";
    input.className = "post-field";
    input.rows = 4;
    input.maxLength = 2000;
    input.placeholder = "Nhập nội dung bình luận...";
    input.required = true;
    const error = document.createElement("p");
    error.className = "auth-error hidden";
    const submit = document.createElement("button");
    submit.type = "submit";
    submit.className = "btn btn-primary";
    submit.innerHTML = '<i class="fa-solid fa-comment-dots"></i> Gửi bình luận';
    form.appendChild(label);
    form.appendChild(input);
    form.appendChild(error);
    form.appendChild(submit);

    const loginNote = document.createElement("p");
    loginNote.className = "empty-text hidden";
    loginNote.innerHTML = 'Bạn cần <a href="../INDEX.html">đăng nhập</a> để bình luận.';

    section.appendChild(head);
    section.appendChild(list);
    section.appendChild(empty);
    section.appendChild(form);
    section.appendChild(loginNote);

    const backBtn = main.querySelector(".forum-back-button");
    if (backBtn) main.insertBefore(section, backBtn);
    else main.appendChild(section);

    if (session) form.classList.remove("hidden");
    else loginNote.classList.remove("hidden");

    function render() {
        const current = SJForum.getReadable(post.id);
        if (!current) return;
        post = current;
        const replies = SJForum.getReplies(current);

        countSpan.textContent = replies.length;
        list.textContent = "";
        empty.classList.toggle("hidden", replies.length > 0);

        const liked = SJForum.hasLiked(current);
        likeBtn.classList.toggle("is-liked", liked);
        likeBtn.innerHTML = '<i class="' + (liked ? "fa-solid fa-heart" : "fa-regular fa-heart") +
            '"></i> <span>' + SJForum.countLikes(current) + ' Thích</span>';

        replies.forEach(reply => {
            const item = document.createElement("div");
            item.className = "reply-item";

            const replyHead = document.createElement("div");
            replyHead.className = "reply-head";
            const who = document.createElement("strong");
            who.textContent = reply.authorName;
            const when = document.createElement("small");
            when.textContent = SJForum.formatDate(reply.createdAt);
            replyHead.appendChild(who);
            replyHead.appendChild(when);

            const body = document.createElement("div");
            body.className = "reply-body";
            SJForum.renderBody(body, reply.content);

            const actions = document.createElement("div");
            actions.className = "st-reply-actions";

            const replyLike = document.createElement("button");
            replyLike.type = "button";
            replyLike.className = "post-action" + (SJForum.hasLiked(reply) ? " is-liked" : "");
            replyLike.innerHTML = '<i class="' + (SJForum.hasLiked(reply) ? "fa-solid fa-heart" : "fa-regular fa-heart") +
                '"></i> <span>' + SJForum.countLikes(reply) + ' Thích</span>';
            replyLike.addEventListener("click", () => {
                const result = SJForum.toggleReplyLike(post.id, reply.id);
                if (!result.ok) { window.alert(result.message); return; }
                render();
            });
            actions.appendChild(replyLike);

            if (session && (session.role === "admin" || session.username === reply.author)) {
                const del = document.createElement("button");
                del.type = "button";
                del.className = "post-action danger";
                del.innerHTML = '<i class="fa-solid fa-trash"></i> <span>Xóa</span>';
                del.addEventListener("click", () => {
                    if (!window.confirm("Xóa bình luận này?")) return;
                    const result = SJForum.removeReply(post.id, reply.id);
                    if (!result.ok) { window.alert(result.message); return; }
                    render();
                });
                actions.appendChild(del);
            }

            item.appendChild(replyHead);
            item.appendChild(body);
            item.appendChild(actions);
            list.appendChild(item);
        });
    }

    likeBtn.addEventListener("click", () => {
        const result = SJForum.togglePostLike(post.id);
        if (!result.ok) { window.alert(result.message); return; }
        render();
    });

    form.addEventListener("submit", event => {
        event.preventDefault();
        error.classList.add("hidden");
        const result = SJForum.addReply(post.id, input.value);
        if (!result.ok) {
            error.textContent = result.message;
            error.classList.remove("hidden");
            return;
        }
        input.value = "";
        render();
    });

    render();
});
