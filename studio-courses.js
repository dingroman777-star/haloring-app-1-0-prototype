/* Local review only. Candidate course outlines share one original demo clip. */
(() => {
  const clip = "assets/studio-online-sample-clean.webm";
  const demoSeconds = 36;
  const learningFilters = { continue: "继续学习", watched: "已看过", saved: "收藏" };
  const catalog = [
    { id: "rest", category: "休息放松", title: "理解我的睡眠与放松方式", tone: "rest", symbol: "☾",
      level: "入门", equipment: "无需器材", audience: "想梳理自己睡前习惯的人",
      description: "从自己的休息习惯出发，看看哪些睡前安排适合你。",
      lessons: ["认识自己的休息习惯", "体验一种简单的放松方法"],
      objectives: ["回想最近一次睡前安排，找出想保留的习惯。", "认识一种可随时暂停的放松方法。"] },
    { id: "movement", category: "身体活动", title: "身体觉察与轻柔舒展", tone: "movement", symbol: "∿",
      level: "入门", equipment: "可备瑜伽垫", audience: "第一次尝试轻柔舒展的人",
      description: "留意身体的感受，认识适合自己的活动方式。",
      lessons: ["练习前的准备", "轻柔舒展与动作调整"],
      objectives: ["了解练习前要准备的空间和用品。", "认识轻柔舒展的示例动作，以及如何调整动作幅度。"] },
    { id: "care", category: "自我关怀", title: "自我关怀与生活边界", tone: "care", symbol: "◇",
      level: "入门", equipment: "可备纸笔", audience: "想练习表达自己的需要和边界的人",
      description: "从日常的小事开始，认识自己的需要与边界。",
      lessons: ["分辨自己的感受与需要", "在日常生活里觉察边界"],
      objectives: ["用一个日常例子，分清自己的感受和需要。", "回想一件小事，梳理自己愿意和不愿意接受的部分。"] },
    { id: "explore", category: "自我探索", title: "重新认识自己的需要与方向", tone: "explore", symbol: "◎",
      level: "入门", equipment: "可备纸笔", audience: "想梳理生活角色和优先顺序的人",
      description: "梳理不同角色里的期待，给自己留一点思考空间。",
      lessons: ["不同角色里的我", "分辨外部期待和个人价值"],
      objectives: ["列出自己在不同角色里在意的事。", "用一个例子区分别人的期待和自己重视的事。"] }
  ];
  catalog.push({id:"replay",category:"直播回放",title:"周末静心练习回放",tone:"rest",symbol:"☾",
    level:"入门",equipment:"无需器材",audience:"想了解静心练习的人",description:"回顾本期静心练习。",
    lessons:["静心练习回顾"],objectives:["跟着示例了解静心练习的节奏。"]});
  const categories = ["全部", ...catalog.map(course => course.category)];
  const courseScenes = {
    rest: '<circle cx="52" cy="22" r="11" fill="#fff3d8"/><path fill="#7c94ac" d="M0 25 20 31 36 43 51 46 80 32V80H0Z"/><path fill="#48637f" d="M0 39Q29 57 46 50T80 43V80H0Z"/><path fill="#b5cad4" d="M0 55H80V80H0Z"/><path stroke="#ffebcc" d="M45 57h14m-10 4h7m-11 5h11m-7 6h10"/><path fill="#335565" d="M0 48 21 55 39 59 12 63 0 67Z"/>',
    movement: '<circle cx="29" cy="23" r="13" fill="#fff7d7"/><path fill="#7daca1" d="M0 42Q12 30 24 33T47 30L80 16V80H0Z"/><path fill="#497f77" d="M0 40Q24 40 43 50T80 45V80H0Z"/><path fill="#275c58" d="M0 77Q27 55 53 54T80 44V80H0Z"/><path fill="none" stroke="#fffbe3" opacity=".8" d="M6 25Q23 18 42 23T77 16M28 26Q48 33 67 24"/>',
    care: '<circle cx="47" cy="32" r="19" fill="#fff0d9"/><path fill="#e0a991" d="M0 35Q20 31 38 46T80 42V80H0Z"/><path fill="#936e67" d="M0 80V58Q26 42 59 54L80 62V80Z"/><path fill="#613f42" opacity=".68" d="M0 80V73Q27 70 45 61T80 55V80Z"/>',
    explore: '<circle cx="40" cy="33" r="18" fill="#faf2e2"/><path fill="#9f9eb6" d="M0 25 17 34 38 51 63 27 80 23V80H0Z"/><path fill="#686e8d" d="M0 44 12 40 45 56 80 36V80H0Z"/><path fill="#43546c" d="M0 53 47 62 80 48V80H0Z"/><path fill="#f8eede" d="M43 59Q19 63 42 68T35 80H55Q68 74 47 68T43 59"/>'
  };
  function cover(course) {
    return `<span class="studio-course-cover is-${course.tone}" aria-hidden="true"><svg viewBox="0 0 80 80">${courseScenes[course.tone]}</svg></span>`;
  }
  const byId = id => catalog.find(course => course.id === id);
  const stamp = value => {
    const seconds = Math.max(0, Math.floor(Number.isFinite(value) ? value : 0));
    return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
  };
  const isObject = value => value && typeof value === "object" && !Array.isArray(value);
  const durationLabel = value => {
    const seconds = Math.max(0, Math.ceil(value));
    const mins = Math.floor(seconds / 60), rest = seconds % 60;
    return mins ? `${mins}分${rest ? rest + "秒" : ""}` : `${rest}秒`;
  };

  window.createHaloStudioCourses = ({ screen, esc, scope, current, go, render, flash }) => {
    const params = new URLSearchParams(location.search);
    const requestedView = params.get("studioView");
    // Motion opens on courses. The separate booking entry keeps its offline default.
    const views = { "NIG-00": requestedView === "offline" ? "offline" : "online",
      "STU-08": requestedView === "online" ? "online" : "offline" };
    let category = "全部", query = "", selected = null, disposePlayer = null;
    let playOnOpen = false;
    let pane = params.get("studioPane") === "learning" ? "learning" : "browse", learningFilter = "continue";
    let clipBlob = null, life = null, practice = false;
    const key = () => { const owner = scope(); return owner ? `haloStudioCourses:v1:${encodeURIComponent(owner)}` : ""; };
    const empty = () => ({ favorites: {}, progress: {} });
    const read = storageKey => {
      if (!storageKey) return empty();
      try {
        const raw = localStorage.getItem(storageKey);
        if (!raw) return empty();
        const value = JSON.parse(raw);
        return isObject(value) && isObject(value.favorites) && isObject(value.progress) ? value : null;
      } catch { return null; }
    };
    const update = (storageKey, mutate) => {
      if (!storageKey || storageKey !== key()) return false;
      try {
        const value = read(storageKey);
        if (!value) return false;
        mutate(value);
        localStorage.setItem(storageKey, JSON.stringify(value));
        return true;
      } catch { return false; }
    };
    const progressKey = (id, lesson) => `${id}:${lesson}`;
    const progress = (data, id, lesson) => data.progress[progressKey(id, lesson)] || {};
    const lessonRows = (data, courses) => courses.flatMap(course => course.lessons.map((_, lesson) => ({
      course, lesson, record: progress(data, course.id, lesson)
    }))).sort((a, b) => (b.record.updated || 0) - (a.record.updated || 0));
    const durationOf = record => Number.isFinite(record.duration) && record.duration > 0 ? record.duration : demoSeconds;
    const isInProgress = (record, duration = durationOf(record)) => Number.isFinite(record.position) && record.position > 0 && record.position < duration - 0.25;
    const latest = (data, courses) => lessonRows(data, courses).find(({ record }) => isInProgress(record));
    const completed = (data, course) => course.lessons.filter((_, lesson) => progress(data, course.id, lesson).done).length;
    function validate(value) {
      const course = byId(value?.id), lesson = Number(value?.lesson);
      return course && Number.isInteger(lesson) && lesson >= 0 && lesson < course.lessons.length ? { id: course.id, lesson } : null;
    }
    function restore(route, saved) {
      playOnOpen = false;
      if (["NIG-00", "STU-08"].includes(route)) {
        const library = history.state?.studioLibraryContext;
        if (library) {
          views[route] = library.view === "online" ? "online" : "offline";
          pane = library.pane === "learning" ? "learning" : "browse";
          learningFilter = Object.hasOwn(learningFilters, library.learningFilter) ? library.learningFilter : "continue";
          category = categories.includes(library.category) ? library.category : "全部";
          query = typeof library.query === "string" ? library.query.slice(0, 60) : "";
        }
        return false;
      }
      if (route !== "STU-21") return false;
      const next = validate(saved) || validate({ id: params.get("studioCourse"), lesson: params.get("studioLesson") || "0" });
      const changed = next?.id !== selected?.id || next?.lesson !== selected?.lesson;
      selected = next;
      return changed;
    }
    function choose(id, requestedLesson, resume = false, restart = false) {
      const course = byId(id);
      if (!course) return;
      const data = read(key()) || empty();
      const first = course.lessons.findIndex((_, lesson) => !progress(data, id, lesson).done);
      const lesson = requestedLesson ?? latest(data, [course])?.lesson ?? Math.max(0, first);
      const next = validate({ id, lesson });
      if (!next || !restart && !resume && current() === "STU-21" && selected?.id === id && selected?.lesson === lesson) return;
      rememberLibrary();
      selected = next;
      playOnOpen = resume;
      practice = restart;
      go("STU-21", current() !== "STU-21");
    }
    const historyFields = target => target === "STU-21" ? { studioCourseContext: selected } : ["NIG-00", "STU-08"].includes(target)
      ? { studioLibraryContext: { view: views[target], pane, learningFilter, category, query } } : {};
    const rememberLibrary = () => {
      if (["NIG-00", "STU-08"].includes(current())) history.replaceState({ ...history.state, ...historyFields(current()) }, "");
    };
    const online = () => views[current()] === "online";
    const modes = () => `<div class="studio-mode-picker" role="group" aria-label="Halo Studio 内容">
      <button type="button" data-action="studio-course-view:online" aria-pressed="${online()}">线上课程</button>
      <button type="button" data-action="studio-course-view:offline" aria-pressed="${!online()}">线下活动</button>
    </div>`;
    function results(data) {
      const search = query.trim().toLocaleLowerCase();
      const matches = value => value.toLocaleLowerCase().includes(search);
      const visible = catalog.filter(course => (search || !life?.blocked(course.id)) && (category === "全部" || course.category === category)).flatMap(course => {
        if (!search) return [{ course }];
        const hits = course.lessons.flatMap((title, lesson) => matches(title) ? [{ course, lesson }] : []);
        return hits.length ? hits : [course.title, course.category].some(matches) ? [{ course }] : [];
      });
      if (!visible.length) {
        return '<div class="studio-course-empty"><strong>没有找到符合条件的课程</strong><p>换个关键词，或看看其他分类。</p><button type="button" data-action="studio-course-reset">查看全部课程</button></div>';
      }
      return `<div class="studio-course-grid">${visible.map(({ course, lesson }) => {
        const done = completed(data, course);
        const hit = lesson !== undefined;
        const heading = hit ? course.lessons[lesson] : course.title;
        if (current() === "NIG-00") {
          const meta = [hit ? "第 " + (lesson + 1) + " 节" : course.category];
          if (data.favorites[course.id]) meta.push("已收藏");
          const status = life?.status(course.id) || "";
          const caption = !hit && status.startsWith(course.category + " · ") ? status.slice(course.category.length + 3) : status;
          if (caption) meta.push(caption);
          return `<button type="button" class="studio-course-tile" data-action="studio-course-open:${course.id}${hit ? ":" + lesson : ""}">
            ${cover(course)}
            <span class="studio-course-tile-copy">
              <small>${esc(meta.join(" · "))}</small>
              <strong>${esc(heading)}</strong>
              <span>${hit ? esc(course.title) : course.lessons.length + " 节示例 · " + durationLabel(course.lessons.length * demoSeconds)}${!hit && done ? " · 看过 " + done + " 节" : ""}</span>
            </span>
            <svg class="studio-tile-arrow" aria-hidden="true" viewBox="0 0 20 20" fill="none"><path d="m7.5 4.5 5.5 5.5-5.5 5.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>
          </button>`;
        }
        return `<button type="button" class="studio-course-tile" data-action="studio-course-open:${course.id}${hit ? ":" + lesson : ""}">
          <span class="studio-course-cover is-${course.tone}" aria-hidden="true"><span>${course.symbol}</span><small>HALO STUDIO</small></span>
          <span class="studio-course-tile-copy">
            <small>${hit ? `第 ${lesson + 1} 节 · 课节匹配` : course.category}${data.favorites[course.id] ? " · 已收藏" : ""}</small>
            <strong>${esc(heading)}</strong>${hit ? `<span>${esc(course.title)}</span>` : ""}
            <span>${course.level} · ${course.equipment} · ${esc(life?.status(course.id)||"")}</span>
            <span>${esc(course.audience)}</span>
            <span>${hit ? "演示 " + durationLabel(demoSeconds) : `${course.lessons.length} 节示例 · 共 ${durationLabel(course.lessons.length * demoSeconds)}`}</span>
            ${!hit && done ? `<span>已看过 ${done} 节</span>` : ""}
          </span>
        </button>`;
      }).join("")}</div>`;
    }
    function learning(data, heading) {
      const saved = learningFilter === "saved";
      const rows = saved ? catalog.filter(course => data.favorites[course.id]).map(course => ({ course }))
        : lessonRows(data, catalog).filter(({ record }) => learningFilter === "watched" ? record.done === true : isInProgress(record));
      const emptyMessage = saved ? "打开一门课程并收藏，它就会出现在这里。"
        : learningFilter === "watched" ? "已看过的课节会留在这里，方便你回来重看。" : "看过一部分的课节会留在这里，下次从原处接着看。";
      return `<section class="studio-course-learning" aria-labelledby="studio-learning-title">
        <div class="studio-learning-head"><${heading} id="studio-learning-title">我的学习</${heading}><button type="button" data-action="studio-course-browse">返回课程列表</button></div>
        <div class="studio-learning-filters" role="group" aria-label="学习记录分类">${Object.entries(learningFilters).map(([id, label]) => `<button type="button" data-action="studio-course-learning-filter:${id}" aria-pressed="${id === learningFilter}">${label}</button>`).join("")}</div>
        ${rows.length ? `<div class="studio-learning-list">${rows.map(({ course, lesson, record }) => {
          const context = saved ? course.category : `${course.title} · 第 ${lesson + 1} 节`;
          const status = saved ? `${course.lessons.length} 节示例 · 已看过 ${completed(data, course)} 节` : learningFilter === "watched"
            ? "已看过 · 可重看" : `还剩 ${durationLabel(durationOf(record) - record.position)}`;
          return `<button type="button" class="studio-learning-row" data-action="studio-course-open:${course.id}${saved ? "" : ":" + lesson}">
            <span><small>${esc(context)}</small><strong>${esc(saved ? course.title : course.lessons[lesson])}</strong><small>${status}</small></span><i aria-hidden="true">›</i>
          </button>`;
        }).join("")}</div>` : `<div class="studio-course-empty"><strong>暂时没有${saved ? "收藏的课程" : learningFilter === "watched" ? "已看过的课节" : "待继续的课节"}</strong><p>${emptyMessage}</p><button type="button" data-action="studio-course-browse">去找课程</button></div>`}
      </section>`;
    }
    function library(embedded) {
      const data = read(key()) || empty(), resume = embedded ? null : latest(data, catalog), heading = embedded ? "h3" : "h2";
      if (pane === "learning") return learning(data, heading);
      return `<section class="studio-course-library" aria-labelledby="studio-course-heading">
        <div class="studio-course-intro">
          <div${embedded ? ' class="studio-course-sr"' : ""}><${heading} id="studio-course-heading">线上课程</${heading}><small>课纲示例 · 视频为演示片</small></div>
          <button type="button" class="studio-course-resume" data-action="life:courses"><strong>我的课程</strong><i aria-hidden="true">›</i></button>
        </div>
        ${resume ? `<button type="button" class="studio-course-quick-resume" data-action="studio-course-resume:${resume.course.id}:${resume.lesson}">
          <span class="studio-course-quick-copy"><strong>${esc(resume.course.title)}</strong><small>第 ${resume.lesson + 1} 节 · 还剩 ${durationLabel(durationOf(resume.record) - resume.record.position)}</small></span>
          <span class="studio-course-quick-cta">继续播放</span>
        </button>` : ""}
        <div class="studio-course-search"><label>${embedded ? '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><circle cx="8.5" cy="8.5" r="5.7"/><path d="m13 13 4 4"/></svg>' : ""}<span class="studio-course-sr">搜索课程</span><input type="search" data-studio-course-search maxlength="60" placeholder="搜索课程或课节" value="${esc(query)}"></label></div>
        <div class="studio-course-categories" role="group" aria-label="课程分类">${categories.map((name, index) => `<button type="button" data-action="studio-course-category:${index}" aria-pressed="${category === name}">${name}</button>`).join("")}</div>
        <div class="studio-course-results" aria-live="polite">${results(data)}</div>
      </section>`;
    }
    function detail() {
      const course = byId(selected?.id), lesson = selected?.lesson;
      const header = '<header class="studio-course-player-head"><button type="button" data-action="previous" aria-label="返回线上课程">‹</button><span>Halo Studio · 线上课程</span></header>';
      if (!course) return `<article class="studio-course-detail">${header}<div class="studio-course-empty"><h1>选择一门课程</h1><p>从线上课程打开想看的课节。</p><button type="button" data-action="studio-course-library">查看线上课程</button></div></article>`;
      const data = read(key()) || empty(), favorite = Boolean(data.favorites[course.id]);
      const count = completed(data, course);
      return `<article class="studio-course-detail" data-course-id="${course.id}" data-course-lesson="${lesson}">
        ${header}<div class="studio-course-title-row"><div><p>${course.category} · 第 ${lesson + 1} / ${course.lessons.length} 节</p><h1>${esc(course.lessons[lesson])}</h1></div><button class="studio-course-save" type="button" data-action="studio-course-save" aria-pressed="${favorite}">${favorite ? "已收藏" : "收藏"}</button></div>
        <section class="studio-course-brief" aria-label="课节信息"><p>${esc(course.objectives[lesson])}</p><p>适合：${esc(course.audience)}</p><p>准备：${course.equipment} · 讲师待确认 · 演示 ${durationLabel(demoSeconds)}</p></section>
        <div class="studio-course-video">
          <div class="studio-course-stage">
            <video playsinline preload="auto" aria-label="课程演示视频">
              <track kind="captions" src="assets/studio-online-sample.zh.vtt" srclang="zh-CN" label="简体中文">
            </video>
            <span class="studio-course-video-tag">播放演示</span>
          </div>
          <div class="studio-course-controls">
            <label class="studio-course-seek"><span class="studio-course-sr">播放进度</span><input type="range" data-studio-course-seek min="0" max="1" value="0" step="0.1" disabled></label>
            <div class="studio-course-transport">
              <div class="studio-course-playback" role="group" aria-label="播放控制">
                <button type="button" data-action="studio-course-skip:back" aria-label="后退 10 秒" disabled>−10</button>
                <button type="button" data-action="studio-course-play" disabled>播放</button>
                <button type="button" data-action="studio-course-skip:forward" aria-label="前进 10 秒" disabled>+10</button>
                <span data-studio-course-time>0:00 / --:--</span>
              </div>
              <div class="studio-course-tools" role="group" aria-label="观看选项">
                <label class="studio-course-rate"><span class="studio-course-sr">播放速度</span><select aria-label="播放速度" data-studio-course-rate><option value="0.75">0.75×</option><option value="1" selected>1×</option><option value="1.25">1.25×</option><option value="1.5">1.5×</option><option value="2">2×</option></select></label>
                <button type="button" data-action="studio-course-captions" aria-pressed="false" disabled>字幕</button>
                <button type="button" data-action="studio-course-fullscreen" aria-pressed="false" disabled>全屏</button>
              </div>
            </div>
          </div>
        </div>
        <p class="studio-course-player-message" role="status">正在加载演示视频…</p><button class="secondary studio-course-retry" type="button" data-action="studio-course-retry" hidden>重试加载</button>
        <section class="studio-course-outline" aria-labelledby="studio-course-outline-title"><div class="studio-course-outline-head"><div><h2 id="studio-course-outline-title">${esc(course.title)}</h2><p>${esc(course.description)}</p></div></div>
          <div class="studio-course-directory"><h3>课节目录</h3><span data-studio-course-count>已看过 ${count}/${course.lessons.length} 节</span></div>
          ${course.lessons.map((title, index) => `<button type="button" class="studio-course-lesson" data-action="studio-course-open:${course.id}:${index}" ${index === lesson ? 'aria-current="step"' : ""}><span>${String(index + 1).padStart(2, "0")}</span><strong>${esc(title)}</strong><small>${progress(data, course.id, index).done ? "已看过" : index === lesson ? "当前课节" : "未看完"}</small></button>`).join("")}
          ${lesson + 1 < course.lessons.length ? `<button type="button" class="secondary studio-course-next" data-action="studio-course-open:${course.id}:${lesson + 1}">下一节 ›</button>` : ""}
        </section>
      </article>`;
    }

    function beforePaint() { disposePlayer?.(); disposePlayer = null; }
    function mount() {
      // Only a fresh, explicit click on the homepage resume action requests playback.
      const resumePlayback = playOnOpen, restart = practice;
      playOnOpen = practice = false;
      const panel = screen.querySelector(".studio-course-detail[data-course-id]");
      if (!panel) return;
      const viewer = panel.querySelector(".studio-course-video");
      const video = panel.querySelector("video"), slider = panel.querySelector("[data-studio-course-seek]");
      const play = panel.querySelector('[data-action="studio-course-play"]'), time = panel.querySelector("[data-studio-course-time]");
      const back = panel.querySelector('[data-action="studio-course-skip:back"]'), forward = panel.querySelector('[data-action="studio-course-skip:forward"]');
      const captions = panel.querySelector('[data-action="studio-course-captions"]'), track = video.querySelector("track");
      const fullscreen = panel.querySelector('[data-action="studio-course-fullscreen"]');
      const message = panel.querySelector(".studio-course-player-message"), retry = panel.querySelector(".studio-course-retry");
      const storageKey = key(), id = panel.dataset.courseId, lesson = Number(panel.dataset.courseLesson);
      const initial = progress(read(storageKey) || empty(), id, lesson);
      const access = life?.media(id, lesson, video, panel);
      if (access?.locked) return;
      const limit = () => Math.min(video.duration, access?.limit ?? Infinity);
      let ready = false, disposed = false, objectURL = "", lastSave = 0, touched = false, storageFailed = false;
      let requestingFullscreen = false, landscapeLocked = false;
      const orientation = window.screen?.orientation;
      const show = value => { message.textContent = value; };
      const active = () => document.fullscreenElement === viewer || viewer.classList.contains("is-expanded");
      const unlockLandscape = () => {
        if (!landscapeLocked) return;
        landscapeLocked = false;
        try { orientation?.unlock?.(); } catch { /* Some browsers own orientation exclusively. */ }
      };
      const syncFullscreen = () => {
        if (document.fullscreenElement !== viewer) unlockLandscape();
        fullscreen.setAttribute("aria-pressed", String(active()));
        fullscreen.textContent = active() ? "退出全屏" : "全屏";
      };
      const leaveFullscreen = () => {
        if (document.fullscreenElement === viewer) document.exitFullscreen().catch(() => {});
        viewer.classList.remove("is-expanded");
        viewer.removeAttribute("role"); viewer.removeAttribute("aria-modal"); viewer.removeAttribute("aria-label");
        unlockLandscape();
        syncFullscreen();
      };
      const toggleFullscreen = async () => {
        if (!ready || disposed || requestingFullscreen) return;
        if (active()) { leaveFullscreen(); return; }
        requestingFullscreen = true;
        try {
          if (document.fullscreenEnabled && viewer.requestFullscreen) {
            try { await viewer.requestFullscreen(); } catch { /* Embedded viewers can deny fullscreen. */ }
          }
          if (disposed) { leaveFullscreen(); return; }
          if (document.fullscreenElement !== viewer) {
            viewer.classList.add("is-expanded");
            viewer.setAttribute("role", "dialog"); viewer.setAttribute("aria-modal", "true");
            viewer.setAttribute("aria-label", "全屏课程播放器");
            fullscreen.focus({ preventScroll: true });
          } else if (orientation?.lock && matchMedia("(pointer: coarse)").matches) {
            try {
              await orientation.lock("landscape");
              landscapeLocked = true;
              if (disposed || document.fullscreenElement !== viewer) unlockLandscape();
            } catch { /* Landscape lock is optional; manual rotation is still supported. */ }
          }
        } finally { requestingFullscreen = false; syncFullscreen(); }
      };
      const onExpandedKey = event => {
        if (!viewer.classList.contains("is-expanded")) return;
        if (event.key === "Escape") { event.preventDefault(); leaveFullscreen(); fullscreen.focus({ preventScroll: true }); return; }
        if (event.key !== "Tab") return;
        const controls = Array.from(viewer.querySelectorAll("button:not(:disabled), input:not(:disabled), select:not(:disabled)"));
        const first = controls[0], last = controls.at(-1);
        if (!first || !last) return;
        if (!viewer.contains(document.activeElement) || document.activeElement === (event.shiftKey ? first : last)) {
          event.preventDefault(); (event.shiftKey ? last : first).focus();
        }
      };
      const clock = () => {
        if (!ready) return;
        slider.value = String(video.currentTime);
        slider.setAttribute("aria-valuetext", `${stamp(video.currentTime)}，总长 ${stamp(video.duration)}`);
        time.textContent = `${stamp(video.currentTime)} / ${stamp(limit())}`;
      };
      const save = (reachedEnd = false) => {
        if (!ready || !touched || !Number.isFinite(video.currentTime) || access?.discard) return;
        const item = progressKey(id, lesson), duration = video.duration;
        const played = Array.from({ length: video.played.length }, (_, i) => [video.played.start(i), Math.min(limit(),video.played.end(i))]);
        const ok = update(storageKey, data => {
          const previous = data.progress[item] || {};
          const combined = [...(Array.isArray(previous.playedRanges) ? previous.playedRanges : []), ...played]
            .filter(range => Array.isArray(range) && range.length === 2 && range.every(Number.isFinite))
            .map(([start, end]) => [Math.max(0, start), Math.min(duration, end)])
            .filter(([start, end]) => end > start).sort((a, b) => a[0] - b[0]);
          const playedRanges = [];
          for (const [start, end] of combined) {
            const last = playedRanges.at(-1);
            if (last && start <= last[1]) last[1] = Math.max(last[1], end);
            else playedRanges.push([start, end]);
          }
          // Seeking is not watching. Keep completed viewing distinct from doing the exercise.
          const coverage = playedRanges.reduce((sum, [start, end]) => sum + end - start, 0);
          const done = previous.done === true || (!access?.preview && coverage >= duration * (access?.threshold ?? 0.9));
          const position = access?.finished ? 0 : video.currentTime < duration - 0.25 ? Math.min(video.currentTime,limit())
            : done ? 0 : (playedRanges[0]?.[0] === 0 ? playedRanges[0][1] : 0);
          if (!access?.preview || !previous?.done && (previous?.position || 0) <= limit()) {
            data.progress[item] = { position, duration, done, playedRanges, updated: Date.now() };
          }
          access?.progress(coverage,done);
        });
        if (!ok && !storageFailed && !disposed) { storageFailed = true; show("本机进度暂未保存，可以继续观看。"); }
      };
      const fail = () => {
        if (disposed) return;
        ready = false; play.disabled = slider.disabled = back.disabled = forward.disabled = captions.disabled = fullscreen.disabled = true;
        leaveFullscreen();
        retry.hidden = false;
        show("视频暂时无法播放，请重试加载。");
      };
      const startPlayback = () => {
        if (disposed || document.hidden) return;
        video.play().catch(error => {
          if (disposed || error.name === "AbortError") return;
          if (error.name === "NotAllowedError") {
            show(`已定位到 ${stamp(video.currentTime)}，点击播放继续。`);
          } else fail();
        });
      };
      video.addEventListener("loadedmetadata", () => {
        if (disposed) return;
        if (!Number.isFinite(video.duration) || video.duration <= 0) return fail();
        ready = true; retry.hidden = true; play.disabled = slider.disabled = back.disabled = forward.disabled = fullscreen.disabled = false;
        captions.disabled = !track?.track || track.readyState === 3;
        slider.max = String(limit());
        const saved = !restart && isInProgress(initial, video.duration) && initial.position < limit();
        if (saved) {
          video.currentTime = initial.position;
          show(`已定位到 ${stamp(initial.position)}，点击播放继续。`);
        } else show("各课节共用同一段演示视频，非正式教学。");
        clock();
        if (resumePlayback) startPlayback();
      });
      video.addEventListener("error", fail);
      video.addEventListener("play", () => {
        if (disposed) return;
        if ((document.hidden && !access?.background) || access?.start() === false) { video.pause(); return; }
        touched = true; play.textContent = "暂停";
        if (!storageFailed) show("各课节共用同一段演示视频，非正式教学。");
      });
      video.addEventListener("pause", () => { if (disposed) return; play.textContent = video.ended ? "重播" : "播放"; save(video.ended); });
      video.addEventListener("seeking", () => { if (!disposed && video.currentTime>limit()) video.currentTime=limit(); });
      video.addEventListener("seeked", () => { if (disposed) return; clock(); save(); });
      video.addEventListener("timeupdate", () => {
        if (disposed) return;
        if (video.currentTime >= limit() && limit() < video.duration) {
          video.pause(); save(); show("试看结束。解锁后从这里继续。"); return;
        }
        clock();
        if (!video.paused && Date.now() - lastSave > 1500) { lastSave = Date.now(); save(); }
      });
      video.addEventListener("ended", () => {
        if (disposed) return;
        touched = true; save(true); clock(); play.textContent = "重播";
        const data = read(storageKey) || empty(), course = byId(id);
        panel.querySelector("[data-studio-course-count]").textContent = `已看过 ${completed(data, course)}/${course.lessons.length} 节`;
        if (progress(data, id, lesson).done) panel.querySelector('[aria-current="step"] small').textContent = "已看过";
        if (!storageFailed) show(lesson + 1 < course.lessons.length ? "本节播放结束，可以继续下一节。" : "本节播放结束，可以随时重看。");
        if (!access?.preview) access?.end();
      });
      const seek = position => {
        if (!ready || disposed) return;
        video.currentTime = Math.max(0, Math.min(limit(), position)); clock();
      };
      slider.addEventListener("input", () => seek(Number(slider.value)));
      back.addEventListener("click", () => seek(video.currentTime - 10));
      forward.addEventListener("click", () => seek(video.currentTime + 10));
      fullscreen.addEventListener("click", toggleFullscreen);
      captions.addEventListener("click", () => {
        if (!ready || disposed || !track?.track) return;
        const enabled = track.track.mode !== "showing";
        track.track.mode = enabled ? "showing" : "disabled";
        captions.setAttribute("aria-pressed", String(enabled));
      });
      track?.addEventListener("error", () => {
        if (disposed) return;
        captions.disabled = true; captions.setAttribute("aria-pressed", "false");
        show("字幕暂时不可用，可继续观看。");
      });
      panel.querySelector("[data-studio-course-rate]").addEventListener("change", event => { video.playbackRate = Number(event.target.value); });
      play.addEventListener("click", () => {
        if (!ready || disposed) return;
        if (!video.paused) { video.pause(); return; }
        if (video.ended || video.currentTime >= limit() - 0.05) video.currentTime = 0;
        startPlayback();
      });
      const controller = new AbortController();
      const load = async () => {
        try {
          if (location.protocol === "file:") { video.src = clip; video.load(); return; }
          if (!clipBlob) {
            const response = await fetch(clip, { signal: controller.signal });
            if (!response.ok) throw Error("demo media unavailable");
            // Small local fixture: Blob supplies media MIME and seeking without a streaming server.
            clipBlob = new Blob([await response.arrayBuffer()], { type: "video/webm" });
          }
          if (disposed) return;
          objectURL = URL.createObjectURL(clipBlob); video.src = objectURL; video.load();
        } catch { if (!disposed) fail(); }
      };
      load();
      const onHide = () => {
        if (disposed) return;
        if (!video.paused) video.pause();
        save(video.ended);
      };
      const onVisibility = () => { if (document.hidden && !access?.background && document.pictureInPictureElement !== video) onHide(); };
      document.addEventListener("visibilitychange", onVisibility);
      document.addEventListener("fullscreenchange", syncFullscreen);
      document.addEventListener("keydown", onExpandedKey);
      window.addEventListener("pagehide", onHide);
      if (access) access.flush = () => save(video.ended);
      disposePlayer = () => {
        save(video.ended); disposed = true; controller.abort(); video.pause(); access?.dispose();
        leaveFullscreen();
        if (objectURL) URL.revokeObjectURL(objectURL);
        document.removeEventListener("visibilitychange", onVisibility);
        document.removeEventListener("fullscreenchange", syncFullscreen);
        document.removeEventListener("keydown", onExpandedKey);
        window.removeEventListener("pagehide", onHide);
      };
    }

    function handle(action) {
      if (!action.startsWith("studio-course-")) return false;
      const [command, value, extra] = action.slice("studio-course-".length).split(":");
      if (command === "view" && ["online", "offline"].includes(value)) { if (views[current()] !== value) { views[current()] = value; rememberLibrary(); render(); } return true; }
      if (command === "category" && categories[Number(value)]) { category = categories[Number(value)]; rememberLibrary(); render(); return true; }
      if (command === "learning" || command === "browse") { pane = command === "learning" ? "learning" : "browse"; rememberLibrary(); render(); return true; }
      if (command === "learning-filter" && Object.hasOwn(learningFilters, value)) { learningFilter = value; rememberLibrary(); render(); return true; }
      if (command === "reset") { category = "全部"; query = ""; rememberLibrary(); render(); return true; }
      if (command === "open") {
        const lesson = extra === undefined ? undefined : Number(extra);
        if (current() === "STU-21" && life?.selectStep(value, lesson)) return true;
        choose(value, lesson); return true;
      }
      if (command === "resume" && ["NIG-00", "STU-08"].includes(current())) { choose(value, Number(extra), true); return true; }
      if (command === "library") { views["NIG-00"] = "online"; pane = "browse"; go("NIG-00", false); return true; }
      if (command === "retry") { clipBlob = null; render(); return true; }
      if (command === "save" && selected && current() === "STU-21") {
        const storageKey = key(), id = selected.id;
        let on = false;
        if (!update(storageKey, data => { on = !data.favorites[id]; data.favorites[id] = on; })) { flash("收藏没有保存，请重试。"); return true; }
        const button = screen.querySelector('[data-action="studio-course-save"]');
        if (button) { button.setAttribute("aria-pressed", String(on)); button.textContent = on ? "已收藏" : "收藏"; }
        flash(on ? "已收藏课程" : "已取消收藏");
        return true;
      }
      return true;
    }
    screen.addEventListener("input", event => {
      if (!event.target.matches("[data-studio-course-search]")) return;
      query = event.target.value;
      const host = screen.querySelector(".studio-course-results");
      if (host) host.innerHTML = results(read(key()) || empty());
    });
    return { modes, online, library, detail, handle, historyFields, restore, beforePaint, mount,
      connect: client => { life = client; }, choose, catalog,
      rows: () => lessonRows(read(key()) || empty(), catalog),
      favorite: id => !!read(key())?.favorites?.[id],
      latest: () => latest(read(key()) || empty(), catalog)
    };
  };
})();
