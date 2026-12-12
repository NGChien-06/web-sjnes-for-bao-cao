/* SJNES - TRANG GAME TƯƠNG THÍCH (compat.js) */
document.addEventListener("DOMContentLoaded", () => {
    "use strict";
    const KEY = "sjnes_compat_v1";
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

    function readUser() {
        try {
            const list = JSON.parse(localStorage.getItem(KEY));
            return Array.isArray(list) ? list.filter(Boolean) : [];
        } catch (e) { return []; }
    }
    function writeUser(list) { localStorage.setItem(KEY, JSON.stringify(list)); }
const HIDE_KEY = "sjnes_compat_hidden_v1";
function readHidden() {
    try {
        const list = JSON.parse(localStorage.getItem(HIDE_KEY));
        return Array.isArray(list) ? list : [];
    } catch (e) { return []; }
}
function writeHidden(list) { localStorage.setItem(HIDE_KEY, JSON.stringify(list)); }
    function render() {
        const kw = $("cSearch").value.trim().toLowerCase();
        const st = $("cStatus").value;
        const sort = $("cSort").value;

        let list = SEED.filter(g => readHidden().indexOf(g.id) < 0).concat(readUser()).filter(g =>
            (!st || g.status === st) &&
            (!kw || (g.name + " mapper " + g.mapper + " " + g.note).toLowerCase().indexOf(kw) >= 0));

        list.sort((a, b) => {
            if (sort === "status") return ORDER[a.status] - ORDER[b.status] || a.name.localeCompare(b.name);
            if (sort === "mapper") return a.mapper - b.mapper || a.name.localeCompare(b.name);
            return a.name.localeCompare(b.name);
        });

        const body = $("cBody");
        body.textContent = "";
        list.forEach(g => {
            const tr = document.createElement("tr");
            const cells = [g.name, String(g.mapper), null, g.note || "—", g.seed ? "Nhóm kiểm thử" : g.author];
            cells.forEach((text, i) => {
                const td = document.createElement("td");
                if (i === 2) {
                    const badge = document.createElement("span");
                    badge.className = "badge badge-" + g.status;
                    badge.textContent = STATUS[g.status];
                    td.appendChild(badge);
                } else td.textContent = text;
                tr.appendChild(td);
            });

            const act = document.createElement("td");
            const canDel = session && (session.role === "admin" || (!g.seed && session.username === g.author));
            if (canDel) {
                const btn = document.createElement("button");
                btn.type = "button";
                btn.textContent = "Xóa";
                btn.addEventListener("click", () => {
                    if (!window.confirm("Xóa báo cáo này?")) return;
if (g.seed) {
    const hidden = readHidden();
    hidden.push(g.id);
    writeHidden(hidden);
} else {
    writeUser(readUser().filter(x => x.id !== g.id));
}
render();
                });
                act.appendChild(btn);
            }
            tr.appendChild(act);
            body.appendChild(tr);
        });

        $("cCount").textContent = "Hiển thị " + list.length + " game";
        $("cEmpty").hidden = list.length > 0;
    }

    ["cSearch", "cStatus", "cSort"].forEach(id => {
        $(id).addEventListener("input", render);
        $(id).addEventListener("change", render);
    });

    if (session) $("cForm").hidden = false;
    else $("cLoginNote").hidden = false;

    $("cForm").addEventListener("submit", e => {
        e.preventDefault();
        const err = $("cError");
        err.hidden = true;

        const name = $("fName").value.trim();
        const mapper = parseInt($("fMapper").value, 10);
        const note = $("fNote").value.trim();
        const status = $("fStatus").value;

        let msg = "";
        if (name.length < 2) msg = "Tên game phải có ít nhất 2 ký tự.";
        else if (!Number.isInteger(mapper) || mapper < 0 || mapper > 255) msg = "Mapper phải từ 0 đến 255.";
        else if (!STATUS[status]) msg = "Trạng thái không hợp lệ.";
        else if (SEED.concat(readUser()).some(g => g.name.toLowerCase() === name.toLowerCase() && g.author === session.username))
            msg = "Bạn đã gửi báo cáo cho game này rồi.";
        if (msg) { err.textContent = msg; err.hidden = false; return; }

        const list = readUser();
        list.push({
            id: "c" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
            name: name, mapper: mapper, status: status, note: note,
            author: session.username, seed: false, createdAt: new Date().toISOString()
        });
        writeUser(list);
        if (SJAuth.logActivity) SJAuth.logActivity(session.username, "Gửi báo cáo tương thích \"" + name + "\"");
        e.target.reset();
        render();
    });

    render();
});