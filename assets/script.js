(function () {
  const DATA = window.LECTURE;

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  function renderBlock(block) {
    switch (block.type) {
      case "text":
        return `<p class="desc" style="margin-bottom:16px;">${escapeHtml(block.body)}</p>`;

      case "list":
        return `<ul class="plain-list">${block.items
          .map((item, i) => `<li><span class="n">${i + 1}</span><span>${escapeHtml(item)}</span></li>`)
          .join("")}</ul>`;

      case "cards":
        return `<div class="card-grid">${block.items
          .map(
            (c) => `
          <div class="info-card">
            ${c.tag ? `<span class="tag">${escapeHtml(c.tag)}</span>` : ""}
            <h4>${escapeHtml(c.title)}</h4>
            <p>${escapeHtml(c.body)}</p>
          </div>`
          )
          .join("")}</div>`;

      case "table":
        return `<div class="table-wrap"><table>
          <thead><tr>${block.headers.map((h) => `<th>${escapeHtml(h)}</th>`).join("")}</tr></thead>
          <tbody>${block.rows
            .map((row) => `<tr>${row.map((cell) => `<td>${escapeHtml(cell)}</td>`).join("")}</tr>`)
            .join("")}</tbody>
        </table></div>`;

      case "compare":
        return `<div class="compare">
          <div class="compare-col before">
            <div class="head">${escapeHtml(block.before.title)}</div>
            <ul>${block.before.items.map((i) => `<li>${escapeHtml(i)}</li>`).join("")}</ul>
          </div>
          <div class="compare-col after">
            <div class="head">${escapeHtml(block.after.title)}</div>
            <ul>${block.after.items.map((i) => `<li>${escapeHtml(i)}</li>`).join("")}</ul>
          </div>
        </div>`;

      case "prompts":
        return `<div class="prompt-grid">${block.items
          .map(
            (p, i) => `
          <div class="prompt-item">
            <p class="prompt-title">${escapeHtml(p.title)}</p>
            <div class="prompt-box">
              <button class="copy-btn" type="button" data-copy data-copy-idx="${i}">복사</button>
              <span class="prompt-label">Prompt</span><span class="prompt-text">${escapeHtml(p.text)}</span>
            </div>
          </div>`
          )
          .join("")}</div>`;

      default:
        return "";
    }
  }

  function fallbackCopy(text) {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.top = "-1000px";
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    let ok = false;
    try {
      ok = document.execCommand("copy");
    } catch (e) {
      ok = false;
    }
    document.body.removeChild(ta);
    return ok;
  }

  function attachCopyHandlers(root) {
    root.querySelectorAll(".copy-btn[data-copy]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const box = btn.closest(".prompt-box");
        const text = box.querySelector(".prompt-text").textContent;
        const showResult = (ok) => {
          btn.textContent = ok ? "복사됨" : "복사 실패";
          if (ok) btn.classList.add("copied");
          setTimeout(() => {
            btn.textContent = "복사";
            btn.classList.remove("copied");
          }, 1500);
        };
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard
            .writeText(text)
            .then(() => showResult(true))
            .catch(() => showResult(fallbackCopy(text)));
        } else {
          showResult(fallbackCopy(text));
        }
      });
    });
  }

  function renderHub() {
    const titleEl = document.getElementById("lecture-title");
    const subtitleEl = document.getElementById("lecture-subtitle");
    const instructorNameEl = document.getElementById("instructor-name");
    const instructorOrgEl = document.getElementById("instructor-org");
    const instructorAvatarEl = document.getElementById("instructor-avatar");
    const sessionListEl = document.getElementById("session-list");
    const materialGridEl = document.getElementById("material-grid");

    if (titleEl) titleEl.textContent = DATA.title;
    if (subtitleEl) subtitleEl.textContent = DATA.subtitle;
    if (instructorNameEl) instructorNameEl.textContent = DATA.instructor.name;
    if (instructorOrgEl) instructorOrgEl.textContent = DATA.instructor.org;
    if (instructorAvatarEl) instructorAvatarEl.textContent = DATA.instructor.initial;

    if (sessionListEl) {
      sessionListEl.innerHTML = DATA.sessions
        .map(
          (s) => `
        <a class="session-card" href="session.html?n=${s.id}">
          <div class="session-num">${s.id}</div>
          <div class="session-body">
            <h3>PART ${s.id}. ${escapeHtml(s.title)}</h3>
            <p>${escapeHtml(s.description)}</p>
          </div>
          <span class="session-link">강의안 보기 →</span>
        </a>`
        )
        .join("");
    }

    if (materialGridEl) {
      materialGridEl.innerHTML = DATA.materials
        .map(
          (m) => `
        <div class="material-card">
          <div class="material-icon">${m.icon}</div>
          <h4>${escapeHtml(m.title)}</h4>
          <p>${escapeHtml(m.desc)}${m.value ? `<br><strong>${escapeHtml(m.value)}</strong>` : ""}</p>
          <span class="action" ${m.value ? 'data-copy-value="' + escapeHtml(m.value) + '"' : ""}>${escapeHtml(
            m.action
          )} →</span>
        </div>`
        )
        .join("");

      materialGridEl.querySelectorAll("[data-copy-value]").forEach((el) => {
        el.style.cursor = "pointer";
        el.addEventListener("click", () => {
          const value = el.getAttribute("data-copy-value");
          const original = el.textContent;
          const finish = () => {
            el.textContent = "복사되었습니다 ✓";
            setTimeout(() => (el.textContent = original), 1500);
          };
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(value).then(finish).catch(() => fallbackCopy(value) && finish());
          } else {
            if (fallbackCopy(value)) finish();
          }
        });
      });
    }
  }

  function renderSession() {
    const params = new URLSearchParams(window.location.search);
    const n = parseInt(params.get("n"), 10) || 1;
    const session = DATA.sessions.find((s) => s.id === n) || DATA.sessions[0];
    const idx = DATA.sessions.indexOf(session);
    const prev = DATA.sessions[idx - 1];
    const next = DATA.sessions[idx + 1];

    document.title = `${session.id}차시 · PART ${session.id}. ${session.title} · ${DATA.title}`;

    document.getElementById("part-tag").textContent = `PART ${session.id} · ${session.id}차시`;
    document.getElementById("session-title").textContent = session.title;
    document.getElementById("session-desc").textContent = session.description;

    const objList = document.getElementById("objectives-list");
    objList.innerHTML = session.objectives.map((o) => `<li>${escapeHtml(o)}</li>`).join("");

    const tocNav = document.getElementById("toc-nav");
    tocNav.innerHTML = session.sections
      .map((sec, i) => `<a href="#sec-${i + 1}">${String(i + 1).padStart(2, "0")}. ${escapeHtml(sec.heading)}</a>`)
      .join("") + `<a href="#summary">핵심 정리</a>`;

    const contentEl = document.getElementById("session-content");
    contentEl.innerHTML =
      session.sections
        .map(
          (sec, i) => `
      <section class="content-block" id="sec-${i + 1}">
        <div class="block-num">${String(i + 1).padStart(2, "0")}</div>
        <h3>${escapeHtml(sec.heading)}</h3>
        ${sec.desc ? `<p class="desc">${escapeHtml(sec.desc)}</p>` : ""}
        ${sec.blocks.map(renderBlock).join("<div style='height:16px'></div>")}
      </section>`
        )
        .join("") +
      `
      <section class="content-block" id="summary">
        <div class="callout">
          <p class="label">핵심 정리</p>
          <p>${escapeHtml(session.summary)}</p>
        </div>
      </section>`;

    attachCopyHandlers(contentEl);

    const navEl = document.getElementById("session-nav");
    navEl.innerHTML = `
      ${
        prev
          ? `<a class="nav-link prev" href="session.html?n=${prev.id}"><span class="dir">← 이전 차시</span><span class="title">${prev.id}차시. ${escapeHtml(prev.title)}</span></a>`
          : `<a class="nav-link prev" href="index.html"><span class="dir">← 목차로</span><span class="title">전체 차시 목록</span></a>`
      }
      ${
        next
          ? `<a class="nav-link next" href="session.html?n=${next.id}"><span class="dir">다음 차시 →</span><span class="title">${next.id}차시. ${escapeHtml(next.title)}</span></a>`
          : `<a class="nav-link next" href="index.html"><span class="dir">목차로 →</span><span class="title">전체 차시 목록</span></a>`
      }
    `;
  }

  window.LectureHub = { renderHub, renderSession };
})();
