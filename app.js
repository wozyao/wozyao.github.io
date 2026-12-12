/* 45°躺平 — 全局交互逻辑（兼容首页 index.html 与独立长文页 post.html，零外部依赖） */

(() => {
  const EMAIL = "wozyao@gmail.com";
  const NOTES = Array.isArray(window.SITE_NOTES) ? window.SITE_NOTES : [];

  // 0. HTTP(S) 下自动移除地址栏末尾的 index.html，保持干净 URL
  const isHttp = window.location.protocol === "http:" || window.location.protocol === "https:";
  if (isHttp && /\/index\.html$/i.test(window.location.pathname)) {
    const cleanPath = window.location.pathname.replace(/index\.html$/i, "");
    history.replaceState(null, "", `${cleanPath}${window.location.search}${window.location.hash}`);
  }

  // 1. 主题切换（持久化至 localStorage）
  const htmlEl = document.documentElement;
  const savedTheme = localStorage.getItem("angle-theme");
  if (savedTheme === "light" || savedTheme === "dark") {
    htmlEl.setAttribute("data-theme", savedTheme);
  }

  function toggleTheme() {
    const next = htmlEl.getAttribute("data-theme") === "dark" ? "light" : "dark";
    htmlEl.setAttribute("data-theme", next);
    localStorage.setItem("angle-theme", next);
    showToast(next === "dark" ? "已切换为深色极客模式" : "已切换为浅色模式");
  }

  document.getElementById("themeToggleBtn")?.addEventListener("click", toggleTheme);

  // 2. 实时本地时钟（UTC+8，仅首页存在）
  const clockEl = document.getElementById("localClock");
  if (clockEl) {
    const updateClock = () => {
      const formatted = new Date().toLocaleTimeString("zh-CN", {
        hour12: false,
        timeZone: "Asia/Shanghai"
      });
      clockEl.textContent = `${formatted} UTC+8`;
    };
    updateClock();
    setInterval(updateClock, 1000);
  }

  // 3. 终端打字机效果（仅首页存在）
  const typeTarget = document.getElementById("typewriterText");
  if (typeTarget) {
    const typeLines = [
      "whoami  # Mobile Developer · iOS / Flutter / HarmonyOS",
      "cat mindset.txt  # 努力但不内卷 · 躺平但不颓废",
      "open Renewly.app  # Pure Local Bill Manager",
      "echo 'Just be yourself · 45°'"
    ];
    let lineIdx = 0;
    let charIdx = 0;
    let deleting = false;

    const tickTypewriter = () => {
      const current = typeLines[lineIdx];
      if (!deleting) {
        charIdx++;
        typeTarget.textContent = current.slice(0, charIdx);
        if (charIdx === current.length) {
          deleting = true;
          setTimeout(tickTypewriter, 2000);
          return;
        }
        setTimeout(tickTypewriter, 52);
      } else {
        charIdx--;
        typeTarget.textContent = current.slice(0, charIdx);
        if (charIdx === 0) {
          deleting = false;
          lineIdx = (lineIdx + 1) % typeLines.length;
          setTimeout(tickTypewriter, 320);
          return;
        }
        setTimeout(tickTypewriter, 26);
      }
    };
    tickTypewriter();
  }

  // 4. 卡片鼠标跟随微光（Spotlight）
  document.querySelectorAll(".bento-card").forEach((card) => {
    card.addEventListener("pointermove", (e) => {
      const rect = card.getBoundingClientRect();
      card.style.setProperty("--mx", `${e.clientX - rect.left}px`);
      card.style.setProperty("--my", `${e.clientY - rect.top}px`);
    });
  });

  // 5. 复制邮箱 & 45° 头像彩蛋
  function copyEmail() {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(EMAIL).then(() => showToast(`已复制邮箱：${EMAIL}`));
    } else {
      showToast(`联系邮箱：${EMAIL}`);
    }
  }
  document.querySelectorAll("[data-copy-email]").forEach((btn) => {
    btn.addEventListener("click", copyEmail);
  });

  const avatarBtn = document.getElementById("avatarEasterEgg");
  avatarBtn?.addEventListener("click", () => {
    avatarBtn.classList.toggle("tilted");
    showToast("45° 最佳姿态：努力但不内卷，躺平但不颓废");
  });

  // 6. 首页四视图切换（首页 / 作品 / 随笔 / 关于）
  const navTabButtons = Array.from(document.querySelectorAll(".nav-tab"));
  const navTabIndicator = document.getElementById("navTabIndicator");
  const viewPanels = Array.from(document.querySelectorAll(".view-panel"));
  const TAB_ORDER = ["home", "apps", "notes", "about"];
  let currentTabIndex = 0;

  function updateTabIndicator() {
    const activeBtn = navTabButtons[currentTabIndex];
    if (!navTabIndicator || !activeBtn) return;
    navTabIndicator.style.width = `${activeBtn.offsetWidth}px`;
    navTabIndicator.style.transform = `translateX(${activeBtn.offsetLeft - 3}px)`;
  }

  function switchTab(tabName, { updateHash = true, scrollTop = true } = {}) {
    const idx = TAB_ORDER.indexOf(tabName);
    if (idx === -1 || viewPanels.length === 0) return;
    currentTabIndex = idx;

    viewPanels.forEach((panel) => {
      const isMatch = panel.getAttribute("data-tab-panel") === tabName;
      panel.hidden = !isMatch;
      panel.classList.toggle("active", isMatch);
    });

    navTabButtons.forEach((btn, i) => {
      const isActive = i === idx;
      btn.classList.toggle("active", isActive);
      btn.setAttribute("aria-selected", String(isActive));
    });

    updateTabIndicator();

    if (updateHash) {
      const basePath = isHttp
        ? window.location.pathname.replace(/index\.html$/i, "")
        : window.location.pathname;
      const targetUrl = tabName === "home" ? basePath : `${basePath}#${tabName}`;
      if (`${window.location.pathname}${window.location.hash}` !== targetUrl) {
        history.replaceState(null, "", targetUrl);
      }
    }
    if (scrollTop) {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  if (navTabButtons.length > 0 && viewPanels.length > 0) {
    navTabButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        const target = btn.getAttribute("data-tab");
        if (target) switchTab(target);
      });
    });

    document.querySelectorAll("[data-switch-tab]").forEach((trigger) => {
      trigger.addEventListener("click", (e) => {
        e.preventDefault();
        const target = trigger.getAttribute("data-switch-tab");
        if (target) switchTab(target);
      });
    });

    window.addEventListener("hashchange", () => {
      const h = window.location.hash.replace("#", "");
      if (TAB_ORDER.includes(h)) switchTab(h, { updateHash: false });
    });

    window.addEventListener("resize", updateTabIndicator, { passive: true });
    window.addEventListener("load", updateTabIndicator);

    const initialHash = window.location.hash.replace("#", "");
    const initialTab = TAB_ORDER.includes(initialHash) ? initialHash : "home";
    requestAnimationFrame(() => {
      switchTab(initialTab, { updateHash: false, scrollTop: false });
    });
  }

  // 7. 首页 45° 互动坐标台
  const angleSlider = document.getElementById("angleSlider");
  const angleReadout = document.getElementById("angleReadout");
  const angleStatusLabel = document.getElementById("angleStatusLabel");
  const stageAvatarBtn = document.getElementById("stageAvatarBtn");
  const resetAngleBtn = document.getElementById("resetAngleBtn");

  function applyAngle(angle) {
    const val = Math.max(0, Math.min(90, Number(angle) || 0));
    if (angleSlider) angleSlider.value = String(val);
    if (angleReadout) angleReadout.textContent = `${val}°`;

    // 45° 时微倾 -8deg，0° 时向后躺 -26deg，90° 时挺直 +12deg
    const tiltDeg = Math.round(((val - 45) / 45) * 19 - 7);
    if (stageAvatarBtn) {
      stageAvatarBtn.style.transform = `rotate(${tiltDeg}deg)`;
    }

    if (angleStatusLabel) {
      if (val <= 20) angleStatusLabel.textContent = "躺平模式 · 电量恢复中";
      else if (val <= 35) angleStatusLabel.textContent = "微躺模式 · 保持松弛";
      else if (val <= 55) angleStatusLabel.textContent = "45° 最佳姿态在线";
      else if (val <= 75) angleStatusLabel.textContent = "专注模式 · 稳定输出";
      else angleStatusLabel.textContent = "高能预警 · 别太内卷";
    }
  }

  if (angleSlider) {
    applyAngle(45);
    angleSlider.addEventListener("input", () => applyAngle(angleSlider.value));
  }

  resetAngleBtn?.addEventListener("click", () => {
    applyAngle(45);
    showToast("已回到 45° 黄金姿态");
  });

  // 8. 作品陈列室：左侧目录切换
  const workTabs = Array.from(document.querySelectorAll(".work-tab"));
  const workPanels = Array.from(document.querySelectorAll(".work-detail"));

  workTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      const target = tab.getAttribute("data-work");
      workTabs.forEach((t) => {
        const active = t === tab;
        t.classList.toggle("active", active);
        t.setAttribute("aria-selected", String(active));
      });
      workPanels.forEach((panel) => {
        const match = panel.getAttribute("data-work-panel") === target;
        panel.hidden = !match;
        panel.classList.toggle("active", match);
      });
    });
  });

  // 9. 首页最新随笔速览 + 随笔列表 & 标签筛选
  if (NOTES.length > 0) {
    const latest = NOTES[0];
    const latestTagEl = document.getElementById("latestNoteTag");
    const latestTitleEl = document.getElementById("latestNoteTitle");
    const latestExcerptEl = document.getElementById("latestNoteExcerpt");
    const latestLinkEl = document.getElementById("latestNoteLink");
    if (latestTagEl) latestTagEl.textContent = latest.tag;
    if (latestTitleEl) latestTitleEl.textContent = latest.title;
    if (latestExcerptEl) latestExcerptEl.textContent = latest.excerpt;
    if (latestLinkEl) latestLinkEl.href = `./post.html?id=${encodeURIComponent(latest.id)}`;
  }

  const notesListEl = document.getElementById("notesList");
  const notesFiltersEl = document.getElementById("notesFilters");
  const notesCountEl = document.getElementById("notesCount");
  let activeTag = "全部";

  function renderNotesList() {
    if (!notesListEl) return;
    const filtered = activeTag === "全部"
      ? NOTES
      : NOTES.filter((n) => n.tag === activeTag);

    if (notesCountEl) {
      notesCountEl.textContent = activeTag === "全部"
        ? `共 ${filtered.length} 篇`
        : `${activeTag} · ${filtered.length} 篇`;
    }

    notesListEl.innerHTML = "";
    filtered.forEach((note) => {
      const link = document.createElement("a");
      link.className = "note-row";
      link.href = `./post.html?id=${encodeURIComponent(note.id)}`;
      link.innerHTML = `
        <div class="note-left">
          <span class="note-title">${note.title}</span>
          <span class="note-excerpt">${note.excerpt}</span>
        </div>
        <div class="note-right">
          <span class="note-tag">${note.tag}</span>
          <span>${note.date}</span>
        </div>
      `;
      notesListEl.appendChild(link);
    });
  }

  if (notesFiltersEl && NOTES.length > 0) {
    const tags = ["全部", ...Array.from(new Set(NOTES.map((n) => n.tag)))];
    tags.forEach((tag) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `filter-pill${tag === activeTag ? " active" : ""}`;
      btn.textContent = tag;
      btn.addEventListener("click", () => {
        activeTag = tag;
        notesFiltersEl.querySelectorAll(".filter-pill").forEach((el) => {
          el.classList.toggle("active", el === btn);
        });
        renderNotesList();
      });
      notesFiltersEl.appendChild(btn);
    });
  }
  renderNotesList();

  // 10. 独立阅读页（post.html）：渲染长文、章节目录、阅读进度条、代码复制与上下篇切换
  const postArticleEl = document.getElementById("postArticle");
  if (postArticleEl && typeof window.renderArticleMarkdown === "function") {
    const params = new URLSearchParams(window.location.search);
    const targetId = params.get("id");
    let noteIndex = NOTES.findIndex((n) => n.id === targetId);
    if (noteIndex === -1) noteIndex = 0;
    const note = NOTES[noteIndex];

    if (note) {
      document.title = `${note.title} · 45°躺平`;
      const rendered = window.renderArticleMarkdown(note);

      document.getElementById("postTag").textContent = note.tag;
      document.getElementById("postDate").textContent = note.date;
      document.getElementById("postStats").textContent = `约 ${rendered.charCount} 字 · 阅读约 ${rendered.readingMinutes} 分钟`;
      document.getElementById("postTitle").textContent = note.title;
      document.getElementById("postExcerpt").textContent = note.excerpt;

      const contentEl = document.getElementById("postContent");
      contentEl.innerHTML = rendered.html;

      contentEl.querySelectorAll(".code-block").forEach((block) => {
        const btn = block.querySelector(".code-copy-btn");
        const codeEl = block.querySelector("code");
        btn?.addEventListener("click", () => {
          const text = codeEl?.textContent || "";
          navigator.clipboard?.writeText(text).then(() => {
            btn.textContent = "已复制";
            showToast("代码已复制到剪贴板");
            setTimeout(() => { btn.textContent = "复制代码"; }, 1800);
          });
        });
      });

      if (rendered.headings.length >= 2) {
        const layoutEl = document.querySelector(".post-layout");
        const sidebarEl = document.getElementById("postSidebar");
        const tocDesktopEl = document.getElementById("postTocDesktop");
        const tocMobileEl = document.getElementById("postTocMobile");

        layoutEl?.classList.add("has-toc");
        if (sidebarEl) sidebarEl.hidden = false;
        if (tocMobileEl) tocMobileEl.hidden = false;

        const tocHtml = `<ul class="toc-list">${rendered.headings
          .map((h) => `<li><a class="toc-link level-${h.level}" href="#${h.id}" data-target="${h.id}">${h.text}</a></li>`)
          .join("")}</ul>`;

        if (tocDesktopEl) tocDesktopEl.innerHTML = tocHtml;
        if (tocMobileEl) tocMobileEl.innerHTML = `<div class="toc-title">章节目录</div>${tocHtml}`;

        const headingEls = rendered.headings
          .map((h) => document.getElementById(h.id))
          .filter(Boolean);
        const tocLinks = document.querySelectorAll(".toc-link");

        const updateActiveHeading = () => {
          let currentId = headingEls[0]?.id;
          for (const el of headingEls) {
            if (el.getBoundingClientRect().top <= 130) {
              currentId = el.id;
            }
          }
          tocLinks.forEach((link) => {
            link.classList.toggle("active", link.getAttribute("data-target") === currentId);
          });
        };
        window.addEventListener("scroll", updateActiveHeading, { passive: true });
        updateActiveHeading();
      }

      const navEl = document.getElementById("postNav");
      if (navEl) {
        const prevNote = noteIndex > 0 ? NOTES[noteIndex - 1] : null;
        const nextNote = noteIndex < NOTES.length - 1 ? NOTES[noteIndex + 1] : null;
        const cards = [];
        if (prevNote) {
          cards.push(`
            <a class="post-nav-card" href="./post.html?id=${encodeURIComponent(prevNote.id)}">
              <small>← 上一篇</small>
              <span>${prevNote.title}</span>
            </a>
          `);
        }
        if (nextNote) {
          cards.push(`
            <a class="post-nav-card" href="./post.html?id=${encodeURIComponent(nextNote.id)}">
              <small>下一篇 →</small>
              <span>${nextNote.title}</span>
            </a>
          `);
        }
        navEl.innerHTML = cards.join("");
      }
    }

    const progressEl = document.getElementById("readingProgress");
    const updateProgress = () => {
      if (!progressEl) return;
      const docEl = document.documentElement;
      const maxScroll = docEl.scrollHeight - docEl.clientHeight;
      const ratio = maxScroll > 0 ? Math.min(1, Math.max(0, window.scrollY / maxScroll)) : 0;
      progressEl.style.width = `${(ratio * 100).toFixed(1)}%`;
    };
    window.addEventListener("scroll", updateProgress, { passive: true });
    window.addEventListener("resize", updateProgress, { passive: true });
    updateProgress();

    document.getElementById("sharePostBtn")?.addEventListener("click", () => {
      const url = window.location.href;
      if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(url).then(() => showToast("文章链接已复制到剪贴板"));
      } else {
        showToast(url);
      }
    });
  }

  // 11. Toast 提示
  const toastEl = document.getElementById("toast");
  let toastTimer = null;
  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("show"), 2200);
  }

  // 12. 鼠标移动 / 拖拽星尘粒子效果 + 庆祝彩蛋（空闲时自动休眠 0 CPU 占用）
  const stardustCanvas = document.getElementById("stardustCanvas");
  const prefersReducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
  let stardustEnabled = !prefersReducedMotion;
  let triggerStardustBurst = () => {};

  const stardustToggleBtn = document.getElementById("stardustToggleBtn");
  const stardustToggleLabel = document.getElementById("stardustToggleLabel");

  function syncStardustButton() {
    if (!stardustToggleBtn) return;
    stardustToggleBtn.setAttribute("aria-pressed", String(stardustEnabled));
    if (stardustToggleLabel) {
      stardustToggleLabel.textContent = stardustEnabled ? "星尘开启" : "星尘暂停";
    }
  }
  syncStardustButton();

  if (stardustCanvas) {
    const ctx = stardustCanvas.getContext("2d");
    const particles = [];
    const MAX_PARTICLES = 220;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let rafId = null;
    let isDragging = false;
    let lastX = null;
    let lastY = null;

    const DARK_COLORS = ["#facc15", "#2dd4bf", "#38bdf8", "#fef08a", "#e2e8f0"];
    const LIGHT_COLORS = ["#f59e0b", "#0d9488", "#0284c7", "#eab308", "#6366f1"];

    function resizeCanvas() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      stardustCanvas.width = Math.floor(window.innerWidth * dpr);
      stardustCanvas.height = Math.floor(window.innerHeight * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resizeCanvas();
    window.addEventListener("resize", resizeCanvas, { passive: true });

    function getPalette() {
      return htmlEl.getAttribute("data-theme") === "light" ? LIGHT_COLORS : DARK_COLORS;
    }

    function spawnParticle(x, y, boost = 1) {
      if (!stardustEnabled) return;
      if (particles.length >= MAX_PARTICLES) {
        particles.shift();
      }
      const palette = getPalette();
      const angle = Math.random() * Math.PI * 2;
      const speed = (0.35 + Math.random() * 1.45) * boost;
      const isStarShape = Math.random() < 0.62;
      particles.push({
        x: x + (Math.random() - 0.5) * 8,
        y: y + (Math.random() - 0.5) * 8,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 0.25,
        size: (isStarShape ? 2.6 + Math.random() * 3.6 : 1.3 + Math.random() * 2.0) * (boost > 1 ? 1.15 : 1),
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.12,
        life: 1,
        decay: 0.016 + Math.random() * 0.02,
        twinklePhase: Math.random() * Math.PI * 2,
        color: palette[Math.floor(Math.random() * palette.length)],
        isStar: isStarShape
      });
      ensureLoop();
    }

    triggerStardustBurst = (cx, cy, count = 36) => {
      if (!stardustEnabled) {
        showToast("星尘特效已暂停，点击底部按钮可重新开启");
        return;
      }
      const x = typeof cx === "number" ? cx : window.innerWidth * 0.5;
      const y = typeof cy === "number" ? cy : window.innerHeight * 0.42;
      for (let i = 0; i < count; i++) {
        spawnParticle(x, y, 2.2);
      }
    };

    function drawFourPointStar(cx, cy, outerR, rot) {
      const innerR = outerR * 0.34;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(rot);
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const r = i % 2 === 0 ? outerR : innerR;
        const a = (i * Math.PI) / 4;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    function renderFrame() {
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vx *= 0.97;
        p.vy = p.vy * 0.97 + 0.018;
        p.rotation += p.vRot;
        p.twinklePhase += 0.22;
        p.life -= p.decay;

        if (p.life <= 0) {
          particles.splice(i, 1);
          continue;
        }

        const twinkle = 0.72 + 0.28 * Math.sin(p.twinklePhase);
        const alpha = Math.max(0, p.life * twinkle);
        const currentSize = p.size * (0.45 + 0.55 * p.life);

        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.shadowColor = p.color;
        ctx.shadowBlur = p.isStar ? 8 : 5;

        if (p.isStar) {
          drawFourPointStar(p.x, p.y, currentSize, p.rotation);
        } else {
          ctx.beginPath();
          ctx.arc(p.x, p.y, currentSize, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.globalAlpha = 1;
      ctx.shadowBlur = 0;

      if (particles.length > 0) {
        rafId = requestAnimationFrame(renderFrame);
      } else {
        rafId = null;
      }
    }

    function ensureLoop() {
      if (rafId === null) {
        rafId = requestAnimationFrame(renderFrame);
      }
    }

    stardustToggleBtn?.addEventListener("click", () => {
      stardustEnabled = !stardustEnabled;
      if (!stardustEnabled) {
        particles.length = 0;
        ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      }
      syncStardustButton();
      showToast(stardustEnabled ? "已开启星尘轨迹特效" : "已暂停星尘轨迹特效");
    });

    window.addEventListener("pointerdown", (e) => {
      isDragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
      for (let i = 0; i < 8; i++) {
        spawnParticle(e.clientX, e.clientY, 1.35);
      }
    }, { passive: true });

    window.addEventListener("pointerup", () => {
      isDragging = false;
      lastX = null;
      lastY = null;
    }, { passive: true });

    window.addEventListener("pointercancel", () => {
      isDragging = false;
      lastX = null;
      lastY = null;
    }, { passive: true });

    window.addEventListener("pointermove", (e) => {
      if (!stardustEnabled) return;
      const x = e.clientX;
      const y = e.clientY;
      const draggingNow = isDragging || e.buttons > 0;

      if (lastX === null || lastY === null) {
        lastX = x;
        lastY = y;
        spawnParticle(x, y, draggingNow ? 1.25 : 0.85);
        return;
      }

      const dx = x - lastX;
      const dy = y - lastY;
      const dist = Math.hypot(dx, dy);
      const step = draggingNow ? 7 : 16;

      if (dist >= step) {
        const count = Math.min(Math.floor(dist / step), 6);
        for (let i = 1; i <= count; i++) {
          const t = i / count;
          spawnParticle(lastX + dx * t, lastY + dy * t, draggingNow ? 1.25 : 0.8);
          if (draggingNow) {
            spawnParticle(lastX + dx * t, lastY + dy * t, 1.1);
          }
        }
        lastX = x;
        lastY = y;
      }
    }, { passive: true });
  }

  // 首页撒星尘与头像打招呼互动
  const GREETINGS = [
    "Hi！今天也保持 45° 的松弛感 ✨",
    "努力但不内卷，躺平但不颓废 🐾",
    "少一点 Bug，多一点灵感 ✦",
    "Just be yourself · 45°躺平"
  ];
  let greetIndex = 0;

  stageAvatarBtn?.addEventListener("click", () => {
    const rect = stageAvatarBtn.getBoundingClientRect();
    triggerStardustBurst(rect.left + rect.width / 2, rect.top + rect.height / 2, 28);
    showToast(GREETINGS[greetIndex % GREETINGS.length]);
    greetIndex++;
  });

  document.getElementById("celebrateBtn")?.addEventListener("click", () => {
    triggerStardustBurst(window.innerWidth * 0.35, window.innerHeight * 0.42, 34);
    triggerStardustBurst(window.innerWidth * 0.65, window.innerHeight * 0.38, 34);
    showToast("✦ 愿你写代码顺手，生活也顺心");
  });

  // 13. ⌘K 快捷命令面板（首页与文章页通用）
  const cmdBackdrop = document.getElementById("cmdBackdrop");
  const cmdInput = document.getElementById("cmdInput");
  const cmdResults = document.getElementById("cmdResults");
  const isPostPage = Boolean(postArticleEl);

  const COMMANDS = [
    ...(isPostPage
      ? [
          { title: "返回首页 · 45°躺平", hint: "导航", keywords: "home index 首页 返回", run: () => { location.href = "./"; } },
          { title: "返回随笔列表", hint: "导航", keywords: "notes essays 随笔 列表", run: () => { location.href = "./#notes"; } }
        ]
      : [
          { title: "切换到：首页", hint: "主舞台", keywords: "home 首页 主页", run: () => switchTab("home") },
          { title: "切换到：作品 · Renewly", hint: "作品陈列", keywords: "renewly app 作品 订阅", run: () => switchTab("apps") },
          { title: "切换到：随笔与札记", hint: "文章列表", keywords: "notes essays 随笔 文章", run: () => switchTab("notes") },
          { title: "切换到：关于 45°躺平", hint: "个人简介", keywords: "about 关于 介绍 武汉 技术栈", run: () => switchTab("about") }
        ]),
    ...NOTES.map((n) => ({
      title: `阅读随笔：${n.title}`,
      hint: `${n.tag} · ${n.date}`,
      keywords: `${n.title} ${n.tag} 随笔 文章`,
      run: () => { location.href = `./post.html?id=${encodeURIComponent(n.id)}`; }
    })),
    { title: "Renewly 隐私政策", hint: "打开文档", keywords: "privacy 隐私 政策", run: () => { location.href = "./renewly/privacy.html"; } },
    { title: "Renewly 用户协议", hint: "打开文档", keywords: "terms 协议 条款", run: () => { location.href = "./renewly/terms.html"; } },
    { title: "Renewly 技术支持与 FAQ", hint: "打开文档", keywords: "support 支持 帮助 faq", run: () => { location.href = "./renewly/support.html"; } },
    { title: "切换深色 / 浅色模式", hint: "外观主题", keywords: "theme dark light 深色 浅色 主题", run: toggleTheme },
    { title: `复制联系邮箱 (${EMAIL})`, hint: "剪贴板", keywords: "email mail 邮箱 联系", run: copyEmail },
    { title: "访问 GitHub (wozyao)", hint: "外部链接", keywords: "github code 开源", run: () => { window.open("https://github.com/wozyao", "_blank", "noopener"); } }
  ];

  let activeCmdIndex = 0;
  let filteredCommands = [...COMMANDS];

  function renderCommands() {
    if (!cmdResults) return;
    cmdResults.innerHTML = "";
    if (filteredCommands.length === 0) {
      cmdResults.innerHTML = `<li class="cmd-item"><small>没有匹配的命令</small></li>`;
      return;
    }
    filteredCommands.forEach((cmd, idx) => {
      const li = document.createElement("li");
      li.className = `cmd-item${idx === activeCmdIndex ? " active" : ""}`;
      li.setAttribute("role", "option");
      li.innerHTML = `<span>${cmd.title}</span><small>${cmd.hint}</small>`;
      li.addEventListener("mouseenter", () => {
        activeCmdIndex = idx;
        renderCommands();
      });
      li.addEventListener("click", () => {
        closeCmd();
        cmd.run();
      });
      cmdResults.appendChild(li);
    });
  }

  function openCmd() {
    if (!cmdBackdrop || !cmdInput) return;
    cmdBackdrop.hidden = false;
    cmdInput.value = "";
    filteredCommands = [...COMMANDS];
    activeCmdIndex = 0;
    renderCommands();
    setTimeout(() => cmdInput.focus(), 10);
  }

  function closeCmd() {
    if (cmdBackdrop) cmdBackdrop.hidden = true;
  }

  document.getElementById("openCmdBtn")?.addEventListener("click", openCmd);
  cmdBackdrop?.addEventListener("click", (e) => {
    if (e.target === cmdBackdrop) closeCmd();
  });

  cmdInput?.addEventListener("input", () => {
    const q = cmdInput.value.trim().toLowerCase();
    filteredCommands = !q
      ? [...COMMANDS]
      : COMMANDS.filter((c) => `${c.title} ${c.keywords}`.toLowerCase().includes(q));
    activeCmdIndex = 0;
    renderCommands();
  });

  document.addEventListener("keydown", (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      if (cmdBackdrop?.hidden) openCmd();
      else closeCmd();
      return;
    }
    if (e.key === "Escape") {
      closeCmd();
      return;
    }
    if (cmdBackdrop && !cmdBackdrop.hidden && filteredCommands.length > 0) {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        activeCmdIndex = (activeCmdIndex + 1) % filteredCommands.length;
        renderCommands();
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        activeCmdIndex = (activeCmdIndex - 1 + filteredCommands.length) % filteredCommands.length;
        renderCommands();
      } else if (e.key === "Enter") {
        e.preventDefault();
        const chosen = filteredCommands[activeCmdIndex];
        closeCmd();
        chosen?.run();
      }
      return;
    }

    // 首页按 Space 触发星尘惊喜（避免在输入框或按钮聚焦时误触）
    const tag = document.activeElement?.tagName;
    if (
      e.code === "Space" &&
      !isPostPage &&
      currentTabIndex === 0 &&
      tag !== "INPUT" &&
      tag !== "TEXTAREA" &&
      tag !== "BUTTON" &&
      tag !== "A"
    ) {
      e.preventDefault();
      triggerStardustBurst(window.innerWidth * 0.5, window.innerHeight * 0.42, 42);
      showToast("✦ 45° 星尘惊喜");
    }
  });
})();
