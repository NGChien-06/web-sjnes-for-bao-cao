/* SJNES - TRANG GAME TƯƠNG THÍCH (compat.js)
   Mỗi game có nhiều báo cáo; kết quả tổng hợp tính theo số báo cáo và bình chọn. */
document.addEventListener("DOMContentLoaded", () => {
    "use strict";
    const KEY = "sjnes_compat_v1";
    const HIDE_KEY = "sjnes_compat_hidden_v1";
    const VOTE_KEY = "sjnes_compat_votes_v1";
    const STATUS = { perfect: "Hoàn hảo", good: "Chạy tốt", minor: "Lỗi nhẹ", broken: "Không chạy" };
    const ORDER = { perfect: 0, good: 1, minor: 2, broken: 3 };

    /* DỮ LIỆU MẪU - thay bằng kết quả bạn chạy thử thật trên SJNES */
    const SEED = [
        { name: "Super Mario Bros.", mapper: 0, status: "perfect", note: "" },
        { name: "Donkey Kong", mapper: 0, status: "perfect", note: "" },
        { name: "The Legend of Zelda", mapper: 1, status: "good", note: "Lưu game hoạt động" },
        { name: "Mega Man 2", mapper: 1, status: "good", note: "" },
        { name: "Contra", mapper: 2, status: "good", note: "" },
        { name: "Castlevania", mapper: 2, status: "good", note: "" },
        { name: "Super Mario Bros. 3", mapper: 4, status: "minor", note: "Rung nhẹ ở thanh trạng thái" },
        { name: "Kirby's Adventure", mapper: 4, status: "minor", note: "Âm thanh đôi lúc bị rè" },
        { name: "Battletoads", mapper: 7, status: "broken", note: "Chưa hỗ trợ mapper 7" }
    ].map(g => Object.assign({ id: "seed-" + g.name, author: "", seed: true }, g));

    const $ = id => document.getElementById(id);
    const session = typeof SJAuth !== "undefined" ? SJAuth.getSession() : null;
    let lastList = [];

    /* ----- Đọc / ghi dữ liệu ----- */
    function readJSON(key, fallback) {
        try {
            const value = JSON.parse(localStorage.getItem(key));
            return value == null ? fallback : value;
        } catch (e) { return fallback; }
    }
    function writeJSON(key, value) {
        try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* bỏ qua */ }
    }
    function readUser() {
        const list = readJSON(KEY, []);
        return Array.isArray(list) ? list.filter(Boolean) : [];
    }
    function writeUser(list) { writeJSON(KEY, list); }
    function readHidden() {
        const list = readJSON(HIDE_KEY, []);
        return Array.isArray(list) ? list : [];
    }
    function writeHidden(list) { writeJSON(HIDE_KEY, list); }
    function readVotes() {
        const v = readJSON(VOTE_KEY, {});
        return v && typeof v === "object" && !Array.isArray(v) ? v : {};
    }
    function writeVotes(v) { writeJSON(VOTE_KEY, v); }

    function voteOf(votes, id) {
        const v = votes[id] || {};
        return {
            agree: Array.isArray(v.agree) ? v.agree : [],
            disagree: Array.isArray(v.disagree) ? v.disagree : []
        };
    }
    function weightOf(votes, id) {
        const v = voteOf(votes, id);
        return Math.max(0.5, 1 + v.agree.length - v.disagree.length);
    }
    function log(text) {
        if (session && typeof SJAuth !== "undefined" && SJAuth.logActivity) {
            SJAuth.logActivity(session.username, text);
        }
    }
    function fmtDate(value) {
        const d = new Date(value);
        return Number.isNaN(d.getTime()) ? "" : d.toLocaleDateString("vi-VN");
    }

    /* ----- Gộp báo cáo thành danh sách game ----- */
    function allReports() {
        const hidden = readHidden();
        return SEED.filter(r => hidden.indexOf(r.id) < 0).concat(readUser());
    }

    function groupGames() {
        const votes = readVotes();
        const map = {};
        const keys = [];
        allReports().forEach(r => {
            const key = String(r.name).trim().toLowerCase();
            if (!map[key]) {
                map[key] = {
                    key: key, name: r.name, mapper: r.mapper, reports: [],
                    score: { perfect: 0, good: 0, minor: 0, broken: 0 }
                };
                keys.push(key);
            }
            const g = map[key];
            g.reports.push(r);
            if (g.score[r.status] !== undefined) g.score[r.status] += weightOf(votes, r.id);
        });
        return keys.map(key => {
            const g = map[key];
            let best = null;
            Object.keys(STATUS).forEach(k => {
                if (g.score[k] === 0) return;
                if (best === null || g.score[k] > g.score[best] ||
                    (g.score[k] === g.score[best] && ORDER[k] > ORDER[best])) best = k;
            });
            g.status = best || "broken";
            return g;
        });
    }

    function makeBadge(status) {
        const badge = document.createElement("span");
        badge.className = "badge badge-" + status;
        badge.textContent = STATUS[status] || status;
        return badge;
    }

    /* ----- Màn hình danh sách ----- */
    function renderStats(games) {
        const box = $("cStats");
        box.textContent = "";
        const current = $("cStatus").value;
        Object.keys(STATUS).forEach(key => {
            const count = games.filter(g => g.status === key).length;
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "stat-chip badge-" + key + (current === key ? " is-on" : "");
            btn.textContent = STATUS[key] + ": " + count;
            btn.addEventListener("click", () => {
                $("cStatus").value = current === key ? "" : key;
                render();
            });
            box.appendChild(btn);
        });
    }

    function renderList() {
        const games = groupGames();
        renderStats(games);

        const kw = $("cSearch").value.trim().toLowerCase();
        const st = $("cStatus").value;
        const sort = $("cSort").value;

        const list = games.filter(g => {
            if (st && g.status !== st) return false;
            if (!kw) return true;
            const text = g.name + " mapper " + g.mapper + " " +
                g.reports.map(r => r.note || "").join(" ");
            return text.toLowerCase().indexOf(kw) >= 0;
        });

        list.sort((a, b) => {
            if (sort === "status") return ORDER[a.status] - ORDER[b.status] || a.name.localeCompare(b.name);
            if (sort === "mapper") return a.mapper - b.mapper || a.name.localeCompare(b.name);
            if (sort === "count") return b.reports.length - a.reports.length || a.name.localeCompare(b.name);
            return a.name.localeCompare(b.name);
        });
        lastList = list;

        const body = $("cBody");
        body.textContent = "";
        let totalReports = 0;
        list.forEach(g => {
            totalReports += g.reports.length;
            const tr = document.createElement("tr");

            const tdName = document.createElement("td");
            tdName.textContent = g.name;
            const tdMapper = document.createElement("td");
            tdMapper.textContent = String(g.mapper);
            const tdStatus = document.createElement("td");
            tdStatus.appendChild(makeBadge(g.status));
            const tdCount = document.createElement("td");
            tdCount.textContent = g.reports.length + " báo cáo";
            const tdAct = document.createElement("td");
            const btn = document.createElement("button");
            btn.type = "button";
            btn.textContent = "Chi tiết";
            btn.addEventListener("click", () => { location.hash = "game=" + encodeURIComponent(g.key); });
            tdAct.appendChild(btn);

            [tdName, tdMapper, tdStatus, tdCount, tdAct].forEach(td => tr.appendChild(td));
            body.appendChild(tr);
        });

        $("cCount").textContent = "Hiển thị " + list.length + " game (" + totalReports + " báo cáo)";
        $("cEmpty").hidden = list.length > 0;
    }

    /* ----- Màn hình chi tiết một game ----- */
    function toggleVote(reportId, type) {
        if (!session) return;
        const votes = readVotes();
        const v = voteOf(votes, reportId);
        const other = type === "agree" ? "disagree" : "agree";
        const i = v[type].indexOf(session.username);
        if (i >= 0) {
            v[type].splice(i, 1);
        } else {
            v[type].push(session.username);
            const j = v[other].indexOf(session.username);
            if (j >= 0) v[other].splice(j, 1);
        }
        votes[reportId] = v;
        writeVotes(votes);
        render();
    }

    function removeReport(r) {
        if (!window.confirm("Xóa báo cáo này?")) return;
        log("Xóa báo cáo tương thích \"" + r.name + "\"");
        if (r.seed) {
            const hidden = readHidden();
            hidden.push(r.id);
            writeHidden(hidden);
        } else {
            writeUser(readUser().filter(x => x.id !== r.id));
        }
        const votes = readVotes();
        delete votes[r.id];
        writeVotes(votes);
        render();
    }

    function voteButton(label, count, active, disabled, title, onClick) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "vote-btn" + (active ? " is-on" : "");
        btn.textContent = label + " (" + count + ")";
        btn.disabled = disabled;
        if (title) btn.title = title;
        btn.addEventListener("click", onClick);
        return btn;
    }

    function renderDetail(game) {
        const votes = readVotes();
        $("dName").textContent = game.name;
        $("dMeta").textContent = "Mapper " + game.mapper + " · " + game.reports.length +
            " báo cáo · Kết quả tổng hợp: " + STATUS[game.status] + " (có tính bình chọn)";

        const bar = $("dBar");
        bar.textContent = "";
        const total = Object.keys(STATUS).reduce((sum, k) => sum + game.score[k], 0);
        Object.keys(STATUS).forEach(k => {
            if (!game.score[k]) return;
            const percent = Math.round(game.score[k] / total * 100);
            const seg = document.createElement("span");
            seg.className = "bar-seg badge-" + k;
            seg.style.width = (game.score[k] / total * 100) + "%";
            seg.textContent = STATUS[k] + " " + percent + "%";
            bar.appendChild(seg);
        });

        const list = $("dList");
        list.textContent = "";
        game.reports.slice()
            .sort((a, b) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")))
            .forEach(r => {
                const card = document.createElement("div");
                card.className = "report-card";

                const head = document.createElement("div");
                head.className = "report-head";
                const who = document.createElement("span");
                who.textContent = (r.seed ? "Nhóm kiểm thử" : r.author) +
                    (r.createdAt ? " · " + fmtDate(r.createdAt) : "");
                head.appendChild(makeBadge(r.status));
                head.appendChild(who);

                const note = document.createElement("p");
                note.textContent = r.note || "(Không có ghi chú)";

                const actions = document.createElement("div");
                actions.className = "report-actions";
                const v = voteOf(votes, r.id);
                const own = !!session && session.username === r.author;
                const blocked = !session || own;
                const why = !session ? "Đăng nhập để bình chọn" : (own ? "Không thể bình chọn báo cáo của mình" : "");
                actions.appendChild(voteButton("Đồng ý", v.agree.length,
                    !!session && v.agree.indexOf(session.username) >= 0, blocked, why,
                    () => toggleVote(r.id, "agree")));
                actions.appendChild(voteButton("Không đồng ý", v.disagree.length,
                    !!session && v.disagree.indexOf(session.username) >= 0, blocked, why,
                    () => toggleVote(r.id, "disagree")));

                const canDel = session && (session.role === "admin" || (!r.seed && session.username === r.author));
                if (canDel) {
                    const del = document.createElement("button");
                    del.type = "button";
                    del.className = "vote-btn";
                    del.textContent = "Xóa";
                    del.addEventListener("click", () => removeReport(r));
                    actions.appendChild(del);
                }

                card.appendChild(head);
                card.appendChild(note);
                card.appendChild(actions);
                list.appendChild(card);
            });
    }

    /* ----- Chuyển giữa danh sách và chi tiết bằng #game=... ----- */
    function currentKey() {
        const m = /^#game=(.+)$/.exec(location.hash);
        if (!m) return null;
        try { return decodeURIComponent(m[1]); } catch (e) { return null; }
    }

    function render() {
        const key = currentKey();
        const game = key ? groupGames().find(g => g.key === key) : null;
        $("listView").hidden = !!game;
        $("detailView").hidden = !game;
        if (game) renderDetail(game);
        else renderList();
    }

    window.addEventListener("hashchange", render);
    ["cSearch", "cStatus", "cSort"].forEach(id => {
        $(id).addEventListener("input", render);
        $(id).addEventListener("change", render);
    });

    /* ----- Form gửi báo cáo ----- */
    if (session) $("cForm").hidden = false;
    else $("cLoginNote").hidden = false;

    $("cForm").addEventListener("submit", e => {
        e.preventDefault();
        if (!session) return;
        const err = $("cError");
        err.hidden = true;

        let name = $("fName").value.trim();
        const mapper = parseInt($("fMapper").value, 10);
        const note = $("fNote").value.trim();
        const status = $("fStatus").value;
        const existing = allReports().filter(r => String(r.name).trim().toLowerCase() === name.toLowerCase());

        let msg = "";
        if (name.length < 2) msg = "Tên game phải có ít nhất 2 ký tự.";
        else if (!Number.isInteger(mapper) || mapper < 0 || mapper > 255) msg = "Mapper phải từ 0 đến 255.";
        else if (!STATUS[status]) msg = "Trạng thái không hợp lệ.";
        else if (existing.length && Number(existing[0].mapper) !== mapper)
            msg = "Game này đã có trong danh sách với mapper " + existing[0].mapper + ".";
        else if (existing.some(r => r.author === session.username))
            msg = "Bạn đã gửi báo cáo cho game này rồi. Hãy xóa báo cáo cũ nếu muốn gửi lại.";
        if (msg) { err.textContent = msg; err.hidden = false; return; }

        if (existing.length) name = existing[0].name;
        const list = readUser();
        list.push({
            id: "c" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
            name: name, mapper: mapper, status: status, note: note,
            author: session.username, seed: false, createdAt: new Date().toISOString()
        });
        writeUser(list);
        log("Gửi báo cáo tương thích \"" + name + "\"");
        e.target.reset();
        render();
    });

    /* ----- Xuất CSV (danh sách game đang hiển thị) ----- */
    function csvCell(value) {
        let s = String(value == null ? "" : value);
        if (/^[=+\-@]/.test(s)) s = "'" + s;
        return '"' + s.replace(/"/g, '""') + '"';
    }

    $("cExport").addEventListener("click", () => {
        const rows = [["Game", "Mapper", "Kết quả tổng hợp", "Số báo cáo"]];
        lastList.forEach(g => rows.push([g.name, g.mapper, STATUS[g.status], g.reports.length]));
        const csv = "\uFEFF" + rows.map(r => r.map(csvCell).join(",")).join("\r\n");
        const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
        const a = document.createElement("a");
        a.href = url;
        a.download = "game-tuong-thich-sjnes.csv";
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
    });

    render();
});