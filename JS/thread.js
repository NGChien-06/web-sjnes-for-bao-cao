/* ==========================================================================
   SJNES - TRANG CHỦ ĐỀ (thread.js)
   - Hiển thị chủ đề và các phản hồi theo bố cục diễn đàn
   - Thả tim, trích dẫn, xóa phản hồi, phân trang phản hồi
   ========================================================================== */

document.addEventListener("DOMContentLoaded", () => {
    if (typeof SJForum === "undefined") return;

    const $ = id => document.getElementById(id);
    const postId = new URLSearchParams(location.search).get("id") || "";
    const PER_PAGE = 5;

    let page = 1;
    let quoteState = null;
    const session = typeof SJAuth !== "undefined" ? SJAuth.getSession() : null;

    let post = SJForum.getReadable(postId);
    if (!post) {
        $("postMissing").classList.remove("hidden");
        return;
    }

    /* Tăng lượt xem cho chủ đề đã duyệt */
    if (post.status === "approved") {
        SJForum.incrementView(postId);
        post = SJForum.getReadable(postId) || post;
    }

    $("postArticle").classList.remove("hidden");
    $("postTitle").textContent = post.title;
    $("postLead").textContent = post.summary;
    $("postCat").textContent = post.category;
    $("postCatCrumb").textContent = post.category;
    document.title = post.title + " | Diễn đàn SJNES";

    if (post.status !== "approved") {
        const note = $("postStatusNote");
        note.textContent = post.status === "pending"
            ? "Chủ đề đang chờ kiểm duyệt - chỉ bạn và quản trị viên nhìn thấy."
            : "Chủ đề bị từ chối" + (post.rejectReason ? ": " + post.rejectReason : ".");
        note.classList.remove("hidden");
        $("postArticle").classList.add("is-pending");
    }

    function roleLabel(user) {
        return user && user.role === "admin" ? "Quản trị viên" : "Thành viên";
    }

    function authorPanel(username, name) {
        const stats = SJForum.getAuthorStats(username);
        const aside = document.createElement("aside");
        aside.className = "forum-post-user";

        const avatar = document.createElement("span");
        avatar.className = "post-avatar";
        avatar.innerHTML = '<i class="fa-solid fa-user"></i>';

        const userName = document.createElement("span");
        userName.className = "post-username";
        userName.textContent = name || username;

        const role = document.createElement("span");
        role.className = "post-role" + (stats.role === "admin" ? " is-admin" : "");
        role.textContent = roleLabel(stats.user);

        const meta = document.createElement("dl");
        meta.className = "post-user-meta";
        const joined = document.createElement("div");
        joined.innerHTML = "<dt>Tham gia</dt><dd>" +
            (stats.joinedAt ? SJForum.formatDate(stats.joinedAt) : "—") + "</dd>";
        const count = document.createElement("div");
        count.innerHTML = "<dt>Bài viết</dt><dd>" + stats.totalPosts + "</dd>";
        meta.appendChild(joined);
        meta.appendChild(count);

        aside.appendChild(avatar);
        aside.appendChild(userName);
        aside.appendChild(role);
        aside.appendChild(meta);
        return aside;
    }

    function actionButton(icon, label, cls) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "post-action" + (cls ? " " + cls : "");
        btn.innerHTML = '<i class="' + icon + '"></i> <span>' + label + '</span>';
        return btn;
    }

    function buildPost(options) {
        const article = document.createElement("article");
        article.className = "forum-post glass-panel";
        article.appendChild(authorPanel(options.author, options.authorName));

        const main = document.createElement("div");
        main.className = "forum-post-main";

        const header = document.createElement("header");
        header.className = "forum-post-meta";
        const time = document.createElement("span");
        time.textContent = "#" + options.index + " · " + SJForum.formatDate(options.createdAt);
        header.appendChild(time);
        main.appendChild(header);

        if (options.quote) {
            const quote = document.createElement("blockquote");
            quote.className = "forum-quote";
            const qAuthor = document.createElement("strong");
            qAuthor.textContent = options.quote.author + " đã viết:";
            const qBody = document.createElement("div");
            SJForum.renderBody(qBody, options.quote.content);
            quote.appendChild(qAuthor);
            quote.appendChild(qBody);
            main.appendChild(quote);
        }

        const body = document.createElement("div");
        body.className = "forum-post-body";
        SJForum.renderBody(body, options.content);
        main.appendChild(body);

        const actions = document.createElement("footer");
        actions.className = "forum-post-actions";

        const liked = SJForum.hasLiked(options.target);
        const likeBtn = actionButton(
            liked ? "fa-solid fa-heart" : "fa-regular fa-heart",
            String(SJForum.countLikes(options.target)) + " Thích",
            "js-like" + (liked ? " is-liked" : "")
        );
        likeBtn.dataset.likeType = options.likeType;
        if (options.replyId) likeBtn.dataset.replyId = options.replyId;
        actions.appendChild(likeBtn);

        if (session) {
            const quoteBtn = actionButton("fa-solid fa-quote-left", "Trích dẫn", "js-quote");
            quoteBtn.dataset.author = options.authorName || options.author;
            quoteBtn.dataset.content = options.content;
            actions.appendChild(quoteBtn);
        }

        const canDelete = session && (
            session.role === "admin" ||
            (options.likeType === "reply" && session.username === options.author) ||
            (options.likeType === "post" && session.username === options.author && options.status !== "approved")
        );
        if (canDelete) {
            const deleteBtn = actionButton("fa-solid fa-trash", "Xóa", "js-delete danger");
            deleteBtn.dataset.replyId = options.replyId || "";
            deleteBtn.dataset.thread = options.likeType === "post" ? "true" : "false";
            actions.appendChild(deleteBtn);
        }

        main.appendChild(actions);
        article.appendChild(main);
        return article;
    }

    function renderList() {
        const current = SJForum.getReadable(postId);
        if (!current) return;
        post = current;

        const replies = SJForum.getReplies(current);
        const totalPages = Math.max(1, Math.ceil(replies.length / PER_PAGE));
        if (page > totalPages) page = totalPages;
        const start = (page - 1) * PER_PAGE;
        const pageReplies = replies.slice(start, start + PER_PAGE);

        $("threadReplies").textContent = replies.length + " trả lời";
        $("threadViews").textContent = SJForum.getViews(current) + " lượt xem";
        $("replyCount").textContent = "(" + replies.length + ")";

        const list = $("postList");
        list.textContent = "";

        list.appendChild(buildPost({
            index: 1,
            author: current.author,
            authorName: current.authorName,
            createdAt: current.createdAt,
            content: current.content,
            target: current,
            likeType: "post",
            status: current.status
        }));

        pageReplies.forEach((reply, offset) => {
            list.appendChild(buildPost({
                index: start + offset + 2,
                author: reply.author,
                authorName: reply.authorName,
                createdAt: reply.createdAt,
                content: reply.content,
                quote: reply.quote,
                target: reply,
                likeType: "reply",
                replyId: reply.id
            }));
        });

        renderPagination(totalPages);
    }

    function pageButton(label, disabled, onClick, active) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "forum-page-btn" + (active ? " active" : "");
        btn.innerHTML = label;
        btn.disabled = !!disabled;
        if (onClick) btn.addEventListener("click", onClick);
        return btn;
    }

    function renderPagination(totalPages) {
        const box = $("replyPagination");
        box.textContent = "";
        if (totalPages <= 1) return;

        box.appendChild(pageButton('<i class="fa-solid fa-chevron-left"></i>', page <= 1, () => {
            page--;
            renderList();
        }));
        for (let i = 1; i <= totalPages; i++) {
            box.appendChild(pageButton(String(i), false, () => {
                page = i;
                renderList();
            }, i === page));
        }
        box.appendChild(pageButton('<i class="fa-solid fa-chevron-right"></i>', page >= totalPages, () => {
            page++;
            renderList();
        }));
    }

    /* ----- Trích dẫn ----- */
    const quotePreview = $("quotePreview");
    const cancelQuoteBtn = $("cancelQuoteBtn");

    function setQuote(author, content) {
        quoteState = { author: author, content: content };
        quotePreview.textContent = "";
        const strong = document.createElement("strong");
        strong.textContent = author + " đã viết:";
        const text = document.createElement("p");
        text.textContent = content;
        quotePreview.appendChild(strong);
        quotePreview.appendChild(text);
        quotePreview.classList.remove("hidden");
        cancelQuoteBtn.classList.remove("hidden");
        const textarea = $("replyContent");
        if (textarea) {
            textarea.focus();
            textarea.scrollIntoView({ behavior: "smooth", block: "center" });
        }
    }

    function clearQuote() {
        quoteState = null;
        quotePreview.classList.add("hidden");
        quotePreview.textContent = "";
        cancelQuoteBtn.classList.add("hidden");
    }

    cancelQuoteBtn.addEventListener("click", clearQuote);

    /* ----- Sự kiện trong danh sách bài viết ----- */
    $("postList").addEventListener("click", event => {
        const likeBtn = event.target.closest(".js-like");
        if (likeBtn) {
            const result = likeBtn.dataset.likeType === "reply"
                ? SJForum.toggleReplyLike(postId, likeBtn.dataset.replyId)
                : SJForum.togglePostLike(postId);
            if (!result.ok) { window.alert(result.message); return; }
            renderList();
            return;
        }

        const quoteBtn = event.target.closest(".js-quote");
        if (quoteBtn) {
            setQuote(quoteBtn.dataset.author, quoteBtn.dataset.content || "");
            return;
        }

        const deleteBtn = event.target.closest(".js-delete");
        if (deleteBtn) {
            if (deleteBtn.dataset.thread === "true") {
                if (!window.confirm("Xóa toàn bộ chủ đề này?")) return;
                const result = SJForum.remove(postId);
                if (!result.ok) { window.alert(result.message); return; }
                location.href = "FORUM.html";
                return;
            }
            if (!window.confirm("Xóa phản hồi này?")) return;
            const result = SJForum.removeReply(postId, deleteBtn.dataset.replyId);
            if (!result.ok) { window.alert(result.message); return; }
            renderList();
        }
    });

    /* ----- Gửi phản hồi ----- */
    const replyForm = $("replyForm");
    const replyContent = $("replyContent");
    const replyError = $("replyError");

    if (session) {
        replyForm.classList.remove("hidden");
    } else {
        $("replyLoginNote").classList.remove("hidden");
    }

    replyForm.addEventListener("submit", event => {
        event.preventDefault();
        replyError.classList.add("hidden");
        const result = SJForum.addReply(postId, replyContent.value, quoteState);
        if (!result.ok) {
            replyError.textContent = result.message;
            replyError.classList.remove("hidden");
            return;
        }
        replyContent.value = "";
        clearQuote();
        page = Math.max(1, Math.ceil(SJForum.countReplies(SJForum.getReadable(postId)) / PER_PAGE));
        renderList();
    });

    $("replySection").classList.remove("hidden");
    renderList();
});
