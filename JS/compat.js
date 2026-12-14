/* SJNES - TRANG GAME TƯƠNG THÍCH (compat.js)
   Gộp báo cáo theo game, bình chọn, yêu thích, ghim, sửa báo cáo, phân trang. */
document.addEventListener("DOMContentLoaded", () => {
    "use strict";
    const KEY = "sjnes_compat_v1";
    const HIDE_KEY = "sjnes_compat_hidden_v1";
    const VOTE_KEY = "sjnes_compat_votes_v1";
    const FAV_KEY = "sjnes_compat_favs_v1";
    const PIN_KEY = "sjnes_compat_pins_v1";
    const PER_PAGE = 8;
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
    let page = 1;
    let editingId = null;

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
    function readArr(key) {
        const v = readJSON(key, []);
        return Array.isArray(v) ? v.filter(x => x != null) : [];
    }
    function readObj(key) {
        const v = readJSON(key, {});
        return v && typeof v === "object" && !Array.isArray(v) ? v : {};
    }
    function readUser() { return readArr(KEY); }
    function writeUser(list) { writeJSON(KEY, list); }
    function readHidden() { return readArr(HIDE_KEY); }
    function writeHidden(list) { writeJSON(HIDE_KEY, list); }
    function readVotes() { return readObj(VOTE_KEY); }
    function writeVotes(v) { writeJSON(VOTE_KEY, v); }
    function readPins() { return readArr(PIN_KEY); }

    function readFavs(username) {
        const all = readObj(FAV_KEY);
        return Array.isArray(all[username]) ? all[username] : [];
    }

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
    function setText(id, value) {
        const el = $(id);
        if (el) el.textContent = String(value);
    }
    function lastActivity(r) {
        const a = String(r.createdAt || "");
        const b = String(r.editedAt || "");
        return a > b ? a : b;
    }
    function gameKeyOf(name) { return String(name).trim().toLowerCase(); }

    /* ----- Gộp báo cáo thành danh sách game ----- */
    function allReports() {
        const hidden = readHidden();
        return SEED.filter(r => hidden.indexOf(r.id) < 0).concat(readUser());
    }

    function groupGames() {
        const votes = readVotes();
        const pins = readPins();
        const map = {};
        const keys = [];
        allReports().forEach(r => {
            const key = gameKeyOf(r.name);
            if (!map[key]) {
                map[key] = {
                    key: key, name: r.name, mapper: r.mapper, reports: [], lastAt: "",
                    score: { perfect: 0, good: 0, minor: 0, broken: 0 }
                };
                keys.push(key);
            }
            const g = map[key];
            g.reports.push(r);
            if (g.score[r.status] !== undefined) g.score[r.status] += weightOf(votes, r.id);
            const la = lastActivity(r);
            if (la > g.lastAt) g.lastAt = la;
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
            g.pinned = pins.indexOf(key) >= 0;
            return g;
        });
    }

    function makeBadge(status) {
        const badge = document.createElement("span");
        badge.className = "badge badge-" + status;
        badge.textContent = STATUS[status] || status;
        return badge;
    }

    function makeButton(label, className, onClick) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = className;
        btn.textContent = label;
        btn.addEventListener("click", onClick);
        return btn;
    }

    /* ----- Hành động: yêu thích, ghim, bình chọn, xóa ----- */
    function toggleFav(key) {
        if (!session) return;
        const all = readObj(FAV_KEY);
        const list = Array.isArray(all[session.username]) ? all[session.username] : [];
        const i = list.indexOf(key);
        if (i >= 0) list.splice(i, 1); else list.push(key);
        all[session.username] = list;
        writeJSON(FAV_KEY, all);
        render();
    }

    function togglePin(game) {
        if (!session || session.role !== "admin") return;
        const pins = readPins();
        const i = pins.indexOf(game.key);
        if (i >= 0) pins.splice(i, 1); else pins.push(game.key);
        writeJSON(PIN_KEY, pins);
        log((i >= 0 ? "Bỏ ghim" : "Ghim") + " game tương thích \"" + game.name + "\"");
        render();
    }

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

    /* ----- Banner thống kê (có cũng được, không có cũng không lỗi) ----- */
    function setBanner(games) {
        setText("sGames", games.length);
        setText("sReports", games.reduce((n, g) => n + g.reports.length, 0));
        setText("sPerfect", games.filter(g => g.status === "perfect").length);
    }

    /* ----- Màn hình danh sách ----- */
    function renderStats(games) {
        const box = $("cStats");
        box.textContent = "";
        const current = $("cStatus").value;
        Object.keys(STATUS).forEach(key => {
            const count = games.filter(g => g.status === key).length;
            const btn = makeButton(STATUS[key] + ": " + count,
                "stat-chip badge-" + key + (current === key ? " is-on" : ""), () => {
                    $("cStatus").value = current === key ? "" : key;
                    page = 1;
                    render();
                });
            box.appendChild(btn);
        });
    }

    function renderPager(totalPages) {
        const box = $("cPager");
        box.textContent = "";
        if (totalPages <= 1) return;
        function make(label, disabled, active, onClick) {
            const btn = makeButton(label, "pager-btn" + (active ? " active" : ""), onClick);
            btn.disabled = disabled;
            return btn;
        }
        box.appendChild(make("‹", page <= 1, false, () => { page--; render(); }));
        for (let i = 1; i <= totalPages; i++) {
            box.appendChild(make(String(i), false, i === page, () => { page = i; render(); }));
        }
        box.appendChild(make("›", page >= totalPages, false, () => { page++; render(); }));
    }

    function renderList(games) {
        renderStats(games);

        const kw = $("cSearch").value.trim().toLowerCase();
        const st = $("cStatus").value;
        const sort = $("cSort").value;
        const favs = session ? readFavs(session.username) : [];
        const favOnly = !!session && $("cFavOnly").checked;

        const list = games.filter(g => {
            if (st && g.status !== st) return false;
            if (favOnly && favs.indexOf(g.key) < 0) return false;
            if (!kw) return true;
            const text = g.name + " mapper " + g.mapper + " " +
                g.reports.map(r => r.note || "").join(" ");
            return text.toLowerCase().indexOf(kw) >= 0;
        });

        list.sort((a, b) => {
            if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
            if (sort === "status") return ORDER[a.status] - ORDER[b.status] || a.name.localeCompare(b.name);
            if (sort === "mapper") return a.mapper - b.mapper || a.name.localeCompare(b.name);
            if (sort === "count") return b.reports.length - a.reports.length || a.name.localeCompare(b.name);
            if (sort === "recent") return String(b.lastAt).localeCompare(String(a.lastAt)) || a.name.localeCompare(b.name);
            return a.name.localeCompare(b.name);
        });
        lastList = list;

        const totalPages = Math.max(1, Math.ceil(list.length / PER_PAGE));
        if (page > totalPages) page = totalPages;
        const pageItems = list.slice((page - 1) * PER_PAGE, page * PER_PAGE);

        const body = $("cBody");
        body.textContent = "";
        pageItems.forEach(g => {
            const tr = document.createElement("tr");
            const isFav = favs.indexOf(g.key) >= 0;

            const tdFav = document.createElement("td");
            const favBtn = makeButton(isFav ? "♥" : "♡", "fav-btn" + (isFav ? " is-on" : ""), () => toggleFav(g.key));
            favBtn.disabled = !session;
            favBtn.title = session ? (isFav ? "Bỏ yêu thích" : "Thêm vào yêu thích") : "Đăng nhập để dùng yêu thích";
            tdFav.appendChild(favBtn);

            const tdName = document.createElement("td");
            tdName.textContent = g.name;
            if (g.pinned) {
                const tag = document.createElement("span");
                tag.className = "pin-tag";
                tag.textContent = "Ghim";
                tdName.appendChild(tag);
            }

            const tdMapper = document.createElement("td");
            tdMapper.textContent = String(g.mapper);
            const tdStatus = document.createElement("td");
            tdStatus.appendChild(makeBadge(g.status));
            const tdCount = document.createElement("td");
            tdCount.textContent = g.reports.length + " báo cáo";
            const tdDate = document.createElement("td");
            tdDate.textContent = g.lastAt ? fmtDate(g.lastAt) : "—";
            const tdAct = document.createElement("td");
            tdAct.appendChild(makeButton("Chi tiết", "", () => { location.hash = "game=" + encodeURIComponent(g.key); }));

            [tdFav, tdName, tdMapper, tdStatus, tdCount, tdDate, tdAct].forEach(td => tr.appendChild(td));
            body.appendChild(tr);
        });

        const totalReports = list.reduce((n, g) => n + g.reports.length, 0);
        $("cCount").textContent = "Hiển thị " + list.length + " game (" + totalReports + " báo cáo)" +
            (totalPages > 1 ? " · Trang " + page + "/" + totalPages : "");
        $("cEmpty").hidden = list.length > 0;
        renderPager(totalPages);
    }

    /* ----- Màn hình chi tiết một game ----- */
    function voteButton(label, count, active, disabled, title, onClick) {
        const btn = makeButton(label + " (" + count + ")", "vote-btn" + (active ? " is-on" : ""), onClick);
        btn.disabled = disabled;
        if (title) btn.title = title;
        return btn;
    }

    function buildEditForm(r) {
        const wrap = document.createElement("div");
        wrap.className = "report-edit";

        const sel = document.createElement("select");
        Object.keys(STATUS).forEach(k => {
            const o = document.createElement("option");
            o.value = k;
            o.textContent = STATUS[k];
            if (k === r.status) o.selected = true;
            sel.appendChild(o);
        });

        const input = document.createElement("input");
        input.type = "text";
        input.maxLength = 200;
        input.placeholder = "Ghi chú";
        input.value = r.note || "";

        const err = document.createElement("p");
        err.className = "compat-error";
        err.hidden = true;

        const save = makeButton("Lưu", "vote-btn is-on", () => {
            if (!STATUS[sel.value]) { err.textContent = "Trạng thái không hợp lệ."; err.hidden = false; return; }
            const list = readUser();
            const target = list.find(x => x.id === r.id);
            if (!target || !session || target.author !== session.username) return;
            target.status = sel.value;
            target.note = input.value.trim().slice(0, 200);
            target.editedAt = new Date().toISOString();
            writeUser(list);
            log("Sửa báo cáo tương thích \"" + r.name + "\"");
            editingId = null;
            render();
        });
        const cancel = makeButton("Hủy", "vote-btn", () => { editingId = null; render(); });

        [sel, input, save, cancel, err].forEach(el => wrap.appendChild(el));
        return wrap;
    }

    function renderDetail(game) {
        const votes = readVotes();
        $("dName").textContent = game.name + (game.pinned ? " (đang ghim)" : "");
        $("dMeta").textContent = "Mapper " + game.mapper + " · " + game.reports.length +
            " báo cáo · Kết quả tổng hợp: " + STATUS[game.status] + " (có tính bình chọn)";

        const actions = $("dActions");
        actions.textContent = "";
        if (session) {
            const isFav = readFavs(session.username).indexOf(game.key) >= 0;
            actions.appendChild(makeButton(isFav ? "♥ Bỏ yêu thích" : "♡ Yêu thích",
                "vote-btn" + (isFav ? " is-on" : ""), () => toggleFav(game.key)));
            if (session.role === "admin") {
                actions.appendChild(makeButton(game.pinned ? "Bỏ ghim" : "Ghim game",
                    "vote-btn" + (game.pinned ? " is-on" : ""), () => togglePin(game)));
            }
        }

        const bar = $("dBar");
        bar.textContent = "";
        const total = Object.keys(STATUS).reduce((sum, k) => sum + game.score[k], 0);
        Object.keys(STATUS).forEach(k => {
            if (!game.score[k]) return;
            const seg = document.createElement("span");
            seg.className = "bar-seg badge-" + k;
            seg.style.width = (game.score[k] / total * 100) + "%";
            seg.textContent = STATUS[k] + " " + Math.round(game.score[k] / total * 100) + "%";
            bar.appendChild(seg);
        });

        const list = $("dList");
        list.textContent = "";
        game.reports.slice()
            .sort((a, b) => lastActivity(b).localeCompare(lastActivity(a)))
            .forEach(r => {
                const card = document.createElement("div");
                card.className = "report-card";

                const own = !!session && session.username === r.author;
                const head = document.createElement("div");
                head.className = "report-head";
                const who = document.createElement("span");
                who.textContent = (r.seed ? "Nhóm kiểm thử" : r.author) +
                    (r.createdAt ? " · " + fmtDate(r.createdAt) : "") +
                    (r.editedAt ? " · đã chỉnh sửa" : "");
                head.appendChild(makeBadge(r.status));
                head.appendChild(who);
                card.appendChild(head);

                if (r.id === editingId && own && !r.seed) {
                    card.appendChild(buildEditForm(r));
                    list.appendChild(card);
                    return;
                }

                const note = document.createElement("p");
                note.textContent = r.note || "(Không có ghi chú)";
                card.appendChild(note);

                const acts = document.createElement("div");
                acts.className = "report-actions";
                const v = voteOf(votes, r.id);
                const blocked = !session || own;
                const why = !session ? "Đăng nhập để bình chọn" : (own ? "Không thể bình chọn báo cáo của mình" : "");
                acts.appendChild(voteButton("Đồng ý", v.agree.length,
                    !!session && v.agree.indexOf(session.username) >= 0, blocked, why,
                    () => toggleVote(r.id, "agree")));
                acts.appendChild(voteButton("Không đồng ý", v.disagree.length,
                    !!session && v.disagree.indexOf(session.username) >= 0, blocked, why,
                    () => toggleVote(r.id, "disagree")));

                if (own && !r.seed) {
                    acts.appendChild(makeButton("Sửa", "vote-btn", () => { editingId = r.id; render(); }));
                }
                const canDel = session && (session.role === "admin" || (!r.seed && own));
                if (canDel) acts.appendChild(makeButton("Xóa", "vote-btn", () => removeReport(r)));

                card.appendChild(acts);
                list.appendChild(card);
            });
    }

    /* ----- Màn hình "Báo cáo của tôi" ----- */
    function renderMine() {
        const box = $("mList");
        box.textContent = "";
        if (!session) {
            $("mNote").textContent = "Đăng nhập để xem các báo cáo bạn đã gửi.";
            return;
        }
        const mine = readUser().filter(r => r.author === session.username)
            .sort((a, b) => lastActivity(b).localeCompare(lastActivity(a)));
        $("mNote").textContent = mine.length
            ? "Bạn đã gửi " + mine.length + " báo cáo."
            : "Bạn chưa gửi báo cáo nào.";

        mine.forEach(r => {
            const card = document.createElement("div");
            card.className = "report-card";

            const head = document.createElement("div");
            head.className = "report-head";
            const link = document.createElement("a");
            link.href = "#game=" + encodeURIComponent(gameKeyOf(r.name));
            link.textContent = r.name + " (mapper " + r.mapper + ")";
            const when = document.createElement("span");
            when.textContent = fmtDate(r.createdAt) + (r.editedAt ? " · đã chỉnh sửa" : "");
            head.appendChild(makeBadge(r.status));
            head.appendChild(link);
            head.appendChild(when);

            const note = document.createElement("p");
            note.textContent = r.note || "(Không có ghi chú)";

            const acts = document.createElement("div");
            acts.className = "report-actions";
            acts.appendChild(makeButton("Xóa", "vote-btn", () => removeReport(r)));

            card.appendChild(head);
            card.appendChild(note);
            card.appendChild(acts);
            box.appendChild(card);
        });
    }

    /* ----- Điều hướng bằng hash: #game=... và #mine ----- */
    function currentKey() {
        const m = /^#game=(.+)$/.exec(location.hash);
        if (!m) return null;
        try { return decodeURIComponent(m[1]); } catch (e) { return null; }
    }

    function render() {
        const games = groupGames();
        setBanner(games);
        const key = currentKey();
        const game = key ? games.find(g => g.key === key) : null;
        const mine = !game && location.hash === "#mine";
        $("listView").hidden = !!game || mine;
        $("detailView").hidden = !game;
        $("mineView").hidden = !mine;
        if (game) renderDetail(game);
        else if (mine) renderMine();
        else renderList(games);
    }

    window.addEventListener("hashchange", () => { editingId = null; render(); });
    ["cSearch", "cStatus", "cSort", "cFavOnly"].forEach(id => {
        const handler = () => { page = 1; render(); };
        $(id).addEventListener("input", handler);
        $(id).addEventListener("change", handler);
    });

    /* ----- Form gửi báo cáo ----- */
    if (session) {
        $("cForm").hidden = false;
        $("cFavLabel").hidden = false;
        $("cMineLink").hidden = false;
    } else {
        $("cLoginNote").hidden = false;
    }

    $("cForm").addEventListener("submit", e => {
        e.preventDefault();
        if (!session) return;
        const err = $("cError");
        err.hidden = true;

        let name = $("fName").value.trim();
        const mapper = parseInt($("fMapper").value, 10);
        const note = $("fNote").value.trim();
        const status = $("fStatus").value;
        const existing = allReports().filter(r => gameKeyOf(r.name) === name.toLowerCase());

        let msg = "";
        if (name.length < 2) msg = "Tên game phải có ít nhất 2 ký tự.";
        else if (!Number.isInteger(mapper) || mapper < 0 || mapper > 255) msg = "Mapper phải từ 0 đến 255.";
        else if (!STATUS[status]) msg = "Trạng thái không hợp lệ.";
        else if (existing.length && Number(existing[0].mapper) !== mapper)
            msg = "Game này đã có trong danh sách với mapper " + existing[0].mapper + ".";
        else if (existing.some(r => r.author === session.username))
            msg = "Bạn đã gửi báo cáo cho game này rồi. Hãy sửa hoặc xóa báo cáo cũ.";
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

    /* ----- Xuất CSV (toàn bộ danh sách đang lọc, không chỉ trang hiện tại) ----- */
    function csvCell(value) {
        let s = String(value == null ? "" : value);
        if (/^[=+\-@]/.test(s)) s = "'" + s;
        return '"' + s.replace(/"/g, '""') + '"';
    }

    $("cExport").addEventListener("click", () => {
        const rows = [["Game", "Mapper", "Kết quả tổng hợp", "Số báo cáo", "Cập nhật gần nhất"]];
        lastList.forEach(g => rows.push([
            g.name, g.mapper, STATUS[g.status], g.reports.length, g.lastAt ? fmtDate(g.lastAt) : ""
        ]));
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