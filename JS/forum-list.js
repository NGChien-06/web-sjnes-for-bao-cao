/* ==========================================================================
   SJNES - DANH SÁCH DIỄN ĐÀN (forum-list.js)
   - Hiển thị chủ đề cộng đồng đã duyệt
   - Tìm kiếm, lọc theo khu vực và sắp xếp chủ đề
   - Cập nhật thống kê diễn đàn và bài mới nhất
   ========================================================================== */

document.addEventListener("DOMContentLoaded", () => {
    if (typeof SJForum === "undefined") return;

    const searchInput = document.getElementById("forumSearch");
    const categorySelect = document.getElementById("forumCategory");
    const sortButtons = document.querySelectorAll("[data-sort]");
    const noResult = document.getElementById("forumNoResult");
    const communityWrap = document.getElementById("communityPosts");
    const communityList = document.getElementById("communityTopicList");
    const activityCard = document.getElementById("forumActivityCard");
    const activityList = document.getElementById("forumActivityList");

    let sortMode = "latest";
    let categoryFilter = "all";
    let keyword = "";

    /* ----- Dựng một dòng chủ đề cộng đồng ----- */
    function buildCommunityRow(post) {
        const row = document.createElement("a");
        row.className = "forum-topic";
        row.href = "POST.html?id=" + encodeURIComponent(post.id);
        row.dataset.title = post.title;
        row.dataset.author = post.authorName || post.author;
        row.dataset.category = post.category;
        row.dataset.replies = String(SJForum.countReplies(post));
        row.dataset.views = String(SJForum.getViews(post));
        row.dataset.last = SJForum.lastActivityAt(post);

        const avatar = document.createElement("span");
        avatar.className = "forum-topic-avatar";
        avatar.innerHTML = '<i class="fa-solid fa-comment-dots"></i>';

        const main = document.createElement("span");
        main.className = "forum-topic-main";
        const title = document.createElement("span");
        title.className = "forum-topic-title";
        title.textContent = post.title;
        const meta = document.createElement("span");
        meta.className = "forum-topic-meta";
        meta.textContent = "Bởi " + (post.authorName || post.author) + " · " + post.category;
        main.appendChild(title);
        main.appendChild(meta);

        const replies = document.createElement("span");
        replies.className = "forum-topic-count";
        replies.innerHTML = "<strong>" + SJForum.countReplies(post) + "</strong><span>Trả lời</span>";

        const views = document.createElement("span");
        views.className = "forum-topic-count";
        views.innerHTML = "<strong>" + SJForum.getViews(post) + "</strong><span>Lượt xem</span>";

        const last = document.createElement("span");
        last.className = "forum-topic-last";
        const when = document.createElement("span");
        when.textContent = SJForum.formatDate(SJForum.lastActivityAt(post));
        const who = document.createElement("small");
        who.textContent = post.authorName || post.author;
        last.appendChild(when);
        last.appendChild(who);

        row.appendChild(avatar);
        row.appendChild(main);
        row.appendChild(replies);
        row.appendChild(views);
        row.appendChild(last);
        return row;
    }

    const posts = SJForum.getApproved();
    posts.forEach(post => communityList.appendChild(buildCommunityRow(post)));
    if (posts.length) communityWrap.classList.remove("hidden");

    /* ----- Sắp xếp trong từng khu vực ----- */
    function sortTopicsInList(list) {
        const rows = Array.from(list.querySelectorAll(".forum-topic"));
        rows.sort((a, b) => {
            const ap = a.dataset.pinned === "true" ? 1 : 0;
            const bp = b.dataset.pinned === "true" ? 1 : 0;
            if (ap !== bp) return bp - ap;
            if (sortMode === "replies") {
                return (parseInt(b.dataset.replies, 10) || 0) - (parseInt(a.dataset.replies, 10) || 0);
            }
            if (sortMode === "views") {
                return (parseInt(b.dataset.views, 10) || 0) - (parseInt(a.dataset.views, 10) || 0);
            }
            return String(b.dataset.last || "").localeCompare(String(a.dataset.last || ""));
        });
        rows.forEach(row => list.appendChild(row));
    }

    /* ----- Lọc theo từ khoá + khu vực ----- */
    function applyFilter() {
        const q = keyword.trim().toLowerCase();
        let visible = 0;
        document.querySelectorAll(".forum-category-block").forEach(block => {
            const blockMatches = categoryFilter === "all" || block.dataset.block === categoryFilter;
            let blockVisible = 0;
            block.querySelectorAll(".forum-topic").forEach(row => {
                const haystack = [row.dataset.title, row.dataset.author, row.dataset.category]
                    .join(" ").toLowerCase();
                const match = blockMatches && (!q || haystack.indexOf(q) >= 0);
                row.classList.toggle("hidden", !match);
                if (match) {
                    blockVisible++;
                    visible++;
                }
            });
            block.classList.toggle("hidden", blockVisible === 0);
        });
        if (noResult) noResult.classList.toggle("hidden", visible > 0);
    }

    /* Đồng bộ số liệu các chủ đề tĩnh nếu người dùng đã mở/bình luận */
    function syncStaticRows() {
        document.querySelectorAll('.forum-topic[data-static="true"]').forEach(row => {
            const match = (row.getAttribute("href") || "").match(/^FORUM\/([^/?#]+)\.html/);
            if (!match) return;
            const thread = SJForum.getReadable("static:" + match[1]);
            if (!thread) return;
            const replies = SJForum.countReplies(thread);
            const views = SJForum.getViews(thread);
            row.dataset.replies = String(replies);
            row.dataset.views = String(views);
            const counts = row.querySelectorAll(".forum-topic-count strong");
            if (counts[0]) counts[0].textContent = replies;
            if (counts[1]) counts[1].textContent = views;
        });
    }

    function refresh() {
        syncStaticRows();
        document.querySelectorAll(".forum-topic-list").forEach(sortTopicsInList);
        applyFilter();
    }

    /* ----- Thống kê & bài mới nhất ----- */
    function renderSidebar() {
        const stats = SJForum.getStats();
        let staticTopics = 0;
        let staticReplies = 0;
        document.querySelectorAll('.forum-topic[data-static="true"]').forEach(row => {
            staticTopics++;
            staticReplies += parseInt(row.dataset.replies, 10) || 0;
        });

        const topicTotal = staticTopics + stats.topics;
        const replyTotal = staticReplies + stats.replies;
        const members = typeof SJAuth !== "undefined" ? SJAuth.getUsers().length : 0;

        const setText = (id, value) => {
            const el = document.getElementById(id);
            if (el) el.textContent = value;
        };
        setText("forumTopicStat", topicTotal);
        setText("forumTopicStatSide", topicTotal);
        setText("forumReplyStat", replyTotal);
        setText("forumReplyStatSide", replyTotal);
        setText("forumMemberStat", members);
        setText("forumMemberStatSide", members);

        const latest = SJForum.getLatest(1);
        setText("forumLatestTopic", latest.length ? latest[0].title : "—");

        if (latest.length && activityCard && activityList) {
            const recent = SJForum.getLatest(5);
            activityList.textContent = "";
            recent.forEach(post => {
                const li = document.createElement("li");
                const link = document.createElement("a");
                link.href = "POST.html?id=" + encodeURIComponent(post.id);
                link.textContent = post.title;
                const meta = document.createElement("small");
                meta.textContent = (post.authorName || post.author) + " · " + SJForum.formatDate(SJForum.lastActivityAt(post));
                li.appendChild(link);
                li.appendChild(meta);
                activityList.appendChild(li);
            });
            activityCard.classList.remove("hidden");
        }
    }

    /* ----- Sự kiện ----- */
    if (searchInput) {
        searchInput.addEventListener("input", () => {
            keyword = searchInput.value;
            applyFilter();
        });
    }

    if (categorySelect) {
        categorySelect.addEventListener("change", () => {
            categoryFilter = categorySelect.value;
            applyFilter();
        });
    }

    sortButtons.forEach(btn => {
        btn.addEventListener("click", () => {
            sortMode = btn.dataset.sort;
            sortButtons.forEach(other => other.classList.toggle("active", other === btn));
            refresh();
        });
    });

    refresh();
    renderSidebar();
});
