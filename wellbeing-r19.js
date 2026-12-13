/* R19: page-specific reading, journalling and privacy controls.
   Reuse the application's guarded actions and owner-scoped data. Do not infer new readings. */
(() => {
  const seen = new WeakSet();
  function control(label, action = "") {
    const el = document.createElement("button");
    el.type = "button";
    el.className = "well-link";
    el.textContent = label;
    if (action) el.dataset.action = action;
    return el;
  }
  function note(text) {
    const el = document.createElement("p");
    el.className = "well-note";
    el.textContent = text;
    return el;
  }
  function follow(el) {
    if (el.matches("details")) el.open = true;
    const target = el.matches("details") ? el.querySelector("summary") : el;
    if (!target.matches("button,input,textarea,summary")) target.tabIndex = -1;
    target.focus({preventScroll:true});
    target.scrollIntoView({block:"start",inline:"nearest"});
  }
  function jump(anchor, links) {
    if (!anchor) return;
    const nav = document.createElement("nav");
    nav.className = "well-jump";
    nav.setAttribute("aria-label", "本页直达");
    for (const [label, el] of links) if (el) {
      const button = control(label);
      button.addEventListener("click", () => follow(el));
      nav.append(button);
    }
    if (nav.childElementCount > 1) anchor.after(nav);
  }
  function fold(section, label, focusAfter) {
    if (!section) return;
    const button = control(label);
    button.classList.add("well-fold");
    button.setAttribute("aria-expanded", "false");
    section.before(button);
    section.hidden = true;
    section.classList.add("well-folded");
    button.addEventListener("click", () => {
      section.hidden = !section.hidden;
      button.setAttribute("aria-expanded", String(!section.hidden));
      if (!section.hidden) (focusAfter || section).scrollIntoView({block:"nearest"});
    });
  }
  function dateReturn(root) {
    const input = root.querySelector(".health-date-picker input[type=date]");
    if (!input?.max || input.value >= input.max) return;
    const button = control("回到今天");
    button.classList.add("well-today");
    button.addEventListener("click", () => {
      input.value = input.max;
      input.dispatchEvent(new Event("change", {bubbles:true}));
    });
    input.closest(".health-date-rail").after(button);
  }
  function editor(root, opts, selector) {
    const textarea = root.querySelector("textarea");
    const area = root.querySelector(selector);
    if (!textarea || !area || textarea.disabled) return;
    const summary = note("");
    summary.classList.add("well-picked");
    summary.setAttribute("role", "status");
    const refresh = () => {
      const chosen = [...root.querySelectorAll(opts)].filter(b=>b.getAttribute("aria-pressed")==="true").map(b=>b.querySelector("span")?.textContent.trim()||b.textContent.trim());
      const status = chosen.length ? "已选：" + chosen.join("、") : textarea.value.trim() ? "只记文字，不加标签" : "";
      summary.textContent = status;
      summary.hidden = !status;
    };
    area.after(summary);
    textarea.addEventListener("input", refresh);
    const choiceState = new MutationObserver(refresh);
    root.querySelectorAll(opts).forEach(choice=>choiceState.observe(choice,{attributes:true,attributeFilter:["aria-pressed"]}));
    refresh();
  }
  function references(root) {
    const groups = [...root.querySelectorAll(".hm-group")];
    if (groups.length<2) return;
    const bar=document.createElement("div");
    bar.className="well-jump";
    bar.setAttribute("role","group");
    bar.setAttribute("aria-label","筛选记忆");
    for (const target of [null, ...groups]) {
      const label = target ? target.querySelector("h2").textContent.trim() : "全部";
      const button = control(label);
      button.setAttribute("aria-pressed", String(!target));
      button.addEventListener("click", () => {
        [...bar.children].forEach(b=>b.setAttribute("aria-pressed", String(b===button)));
        groups.forEach(group=>{group.hidden=!!target && group!==target;});
      });
      bar.append(button);
    }
    root.querySelector(".hm-list").before(bar);
  }
  function explainMode(root) {
    const choices = root.querySelector(".rh-setup-choices,.rh-settings-mode");
    if (!choices) return;
    const cycle = choices.querySelector('[data-action$=":cycle"][aria-pressed=true]');
    const hint = note(cycle ? "经期日期由你填写。关掉预测后，实际日期仍会保留。" : "不用填经期日期，也可以每天记感受。");
    const next = root.querySelector(".rh-settings-cycle,.rh-setup-fields");
    choices.after(hint);
    if (cycle && next) {
      const link = control("查看周期日期");
      link.addEventListener("click",()=>follow(next));
      hint.append(link);
    }
  }
  function wellbeing(screen, id) {
    if (!/^(TOD|HLT|RHY|HAL)-/.test(id) || id==="HAL-01" || id==="TOD-01") return;
    const $ = selector=>screen.querySelector(selector);
    const all = selector=>[...screen.querySelectorAll(selector)];
    const root=screen.firstElementChild;
    if (!root || seen.has(root)) return;
    seen.add(root);
    const replace = (selector, text) => {const el=$(selector); if(el) el.textContent=text;};
    const action = name => $('[data-action="'+name+'"]');
    dateReturn(screen);
    all(".hf-weather-rain,.record-weather-rain").forEach(line=>line.setAttribute("d","M7 24h18M11 28h10"));
    switch (id) {
    case "TOD-02":
      editor(screen, ".record-choice", ".record-circumstances");
      $(".record-page-scroll textarea")?.setAttribute("placeholder","比如：午饭后散了会儿步，精神好些了。");
      break;
    case "TOD-03":
      jump($(".bw-hero"),[["今天怎么过",$(".bw-action")],["看依据",$(".bw-evidence")],["看趋势",$(".bw-trend")]]);
      break;
    case "TOD-05":
      jump($(".sleep-summary"),[["睡眠阶段",$(".sleep-stage-panel")],["数据来源",$(".sleep-disclosures details:last-child")],["睡前安排",$(".sleep-actions")]]);
      break;
    case "TOD-06": {
      const hrv=$(".energy-hrv");
      if (hrv) hrv.append(control("查看这晚的 HRV 和历史记录","energy-open-hrv"));
      replace(".energy-context-note","精力不只看 HRV，也要结合睡眠和你自己的感受。");
      break;
    }
    case "TOD-07": {
      const history=$(".activity-history"), journal=$(".activity-record");
      const day=$(".health-date-picker input");
      if (day && day.value<day.max && history && journal) {
        journal.before(history);
        journal.querySelector("summary")?.setAttribute("aria-label","记录此刻感受，按今天保存");
        const caption=journal.querySelector("summary small"); if(caption) caption.textContent="新感受按今天保存";
      }
      jump($(".activity-calories"),[["记此刻感受",journal],["回看记录",history],["步数说明",$(".activity-source")]]);
      break;
    }
    case "TOD-08": {
      const summary=$(".night-review-saved"), actions=$(".night-review-actions");
      if (summary && actions && !actions.textContent.includes("播放历史")) actions.append(control("查看其他收听记录","go:NIG-10"));
      break;
    }
    case "TOD-09": {
      const feature=$(".reports-progress [data-action^='reports:open:']");
      if (feature) {
        const archive=$(".reports-archive"), rows=all(".reports-list-row");
        const repeated=rows.find(row=>row.dataset.action===feature.dataset.action);
        if (repeated) {
          repeated.remove();
          feature.textContent="看首份 14 晚报告";
          if (rows.length===1) archive?.remove();
          else {
            replace(".reports-section-title h2","其他报告");
            const footer=$(".reports-footer");
            if (footer?.firstChild?.nodeType===Node.TEXT_NODE) footer.firstChild.textContent=footer.firstChild.textContent.replace("出现在“我的报告”中","在这里显示");
            replace(".reports-section-title span",(rows.length-1)+" 份");
          }
        }
      }
      break;
    }
    case "TOD-10": {
      const privacy=$(".state-share-privacy");
      if (privacy && $(".state-share-themes")) $(".state-share-themes").before(privacy);
      const button=action("share:preview");
      if (button && button.textContent.includes("预览")) button.textContent="先预览分享图";
      break;
    }
    case "TOD-11": {
      const available=all(".dq-metric:not(.is-empty)");
      if (available.length && $(".dq-overview h2")?.textContent==="这些记录可以查看了") replace(".dq-overview h2","这一天有 "+available.length+" 项记录");
      const metrics=$('[data-dq-section="metrics"]');
      if (metrics) replace('[data-dq-section="metrics"] summary small', "心率 · 血氧 · 皮肤温度");
      break;
    }
    case "TOD-12": {
      const scene=$(".ins-pick");
      if (!scene) break;
      const button=action("open-inspiration");
      const selected=()=>scene.querySelector("[aria-pressed=true]")?.dataset.look;
      const sync=()=>{if(selected() && button) button.firstChild.textContent="和 Halo 聊聊"+selected()+"穿搭 ";};
      new MutationObserver(sync).observe(scene,{attributes:true,subtree:true,attributeFilter:["aria-pressed"]}); sync();
      $(".ins-pause")?.before(button);
      break;
    }
    case "HLT-00": {
      action("health-open:breath")?.remove();
      replace('[data-action="health-open:energy"] strong',"精力");
      const sections=all(".health-overview-section");
      const progress=$(".health-weather-progress");
      if (progress?.dataset.weatherStage==="已建立" && sections.length) sections.at(-1).after(progress);
      jump($(".health-overview-sync"),[["主要记录",sections[0]],["生理指标",sections[1]],["测量与报告",sections[2]]]);
      break;
    }
    case "HLT-01":
      jump($(".heart-summary"),[["当日变化",$(".heart-trend")],["静息心率",$(".heart-resting")],["我的感受",$(".heart-journal")]]);
      break;
    case "HLT-02": {
      // Legacy URLs stay resolvable, but the current model has no respiratory-rate sensor reading.
      const holder=$(".respiration-detail");
      if (!holder) break;
      const head=holder.querySelector("header");
      const message=document.createElement("section");
      message.className="well-unavailable";
      const title=document.createElement("h2");
      title.textContent="这款戒指不支持测量呼吸率";
      message.append(title,note("这里不会生成呼吸率读数。可以到健康数据里查看已记录的其他指标。"),control("查看健康数据","go:HLT-00"));
      holder.replaceChildren(...[head,message].filter(Boolean));
      break;
    }
    case "HLT-03": {
      const option=action("measurement-start:oxygen")?.closest(".measure-option");
      if (option) {
        option.classList.add("well-measure");
        replace(".measure-options h2",option.querySelector("button:disabled")?"测量准备":"现在可以测");
        const extras=all(".measure-option:not(.well-measure)");
        if(extras.length){
          const group=document.createElement("section");
          group.className="measure-options well-other";
          const title=document.createElement("h2");title.textContent="其他指标";
          group.append(title,...extras);$(".measure-history")?.after(group);
        }
        const history=$(".measure-history");
        if(history && history.querySelectorAll(".measure-record").length>3) {const link=control("跳到其他指标");link.addEventListener("click",()=>follow($(".well-other")));if($(".well-other"))option.after(link);}
      }
      break;
    }
    case "HLT-04": {
      const value=$(".oxygen-measure-result"), ready=$(".oxygen-measure-steps [aria-current]");
      if (value && !value.classList.contains("is-pending")) value.after(note("可在「主动测量」里找回这条记录，不计入睡眠血氧。"));
      if(ready?.dataset.state==="current" && $(".oxygen-measure-visual")) {
        replace(".oxygen-measure-body .oxygen-measure-caption", "演示测量不会读取真实戒指。");
        const extra=$(".oxygen-measure-actions + .oxygen-measure-caption");
        if(extra) $(".oxygen-measure-actions").before(extra);
      }
      break;
    }
    case "HLT-05":
      all('[data-action*="respiration"],[data-action*="breath"],[data-action="go:HLT-02"]').forEach(el=>el.remove());
      jump($(".oxygen-summary-layout"),[["查看曲线",$(".oxygen-day,.oxygen-trend")],["逐条记录",$(".oxygen-record-list")],["我的感受",$(".heart-journal")]]);
      break;
    case "HLT-06":
      jump($(".temperature-empty,.temperature-summary"),[["近 7 晚",$(".temperature-trend")],["查看数值",$(".temperature-trend-data")],["我的感受",$(".heart-journal")]]);
      break;
    case "HLT-07": {
      const history=$(".hrv-history-panel"), rows=all(".hrv-history-row");
      if (history && rows.length) {
        history.open=true;
        const recorded=rows.filter(row=>!row.querySelector(".is-empty")).length;
        replace(".hrv-history-panel summary span","历史记录 · "+rows.length+" 晚中有 "+recorded+" 晚读数");
        replace(".hrv-readout-date","夜间心率变异性");
      }
      break;
    }
    case "RHY-00":
      explainMode(screen);
      if ($(".rh-setup-choices") && action("rh-setup:mode:cycle")?.getAttribute("aria-pressed")==="true")
        replace(".rh-setup-header p","选好记录方式后，再填写你记得的日期。");
      break;
    case "RHY-01": {
      const selected=$(".rh-calendar-grid [aria-pressed=true]");
      if (selected?.dataset.shareable==="true") {
        const b=control("带这天的感受和 Halo 聊聊","rh-home:open:RHY-06");
        const section=$(".rh-home-selected");
        if (section && !section.querySelector('[data-action="rh-home:open:RHY-06"]')) section.append(b);
      }
      break;
    }
    case "RHY-02": {
      const date=$(".rh-guide-date time")?.dateTime;
      const today=new Intl.DateTimeFormat("sv-SE",{timeZone:"Asia/Shanghai"}).format(new Date());
      if (date && date<=today && $(".rh-guide-record")) {
        const hasRecord=!!action("rh-guide:halo");
        const edit=control(hasRecord?"修改这天的记录":"记下这天的感受","rhythm-date:"+date);
        const calendar=action("rh-guide:calendar");
        if (!hasRecord && calendar) {edit.className="primary";calendar.className="well-link";calendar.before(edit);}
        else $(".rh-guide-record").append(edit);
      }
      break;
    }
    case "RHY-03":
      editor(screen,".rh-editor-feelings button",".rh-editor-feelings");
      if ($(".rh-editor-header time") && action("rhythm-feeling-save"))
        action("rhythm-feeling-save").setAttribute("aria-label","保存 "+$(".rh-editor-header time").textContent+" 的记录");
      break;
    case "RHY-04":
      jump($(".rh-settings-mode"),[["周期日期",$(".rh-settings-cycle")],["提醒设置",$(".rh-settings-reminder")],["管理记录",action("rh-settings:manage")]]);
      break;
    case "RHY-05": {
      const disabled=$(".rh-manage-visibility button:disabled");
      if (disabled && !$(".rh-manage-draft")) {
        disabled.closest(".rh-manage-visibility").after(note("暂时无法切换。请到记录方式与周期设置里核对当前状态。"));
      }
      fold($(".rh-manage-danger"),"查看删除范围与操作");
      break;
    }
    case "RHY-06": {
      const date=$(".rh-halo-empty time,.rh-halo-record time")?.dateTime;
      if(date && date<=new Intl.DateTimeFormat("sv-SE",{timeZone:"Asia/Shanghai"}).format(new Date())) {
        const available=!!$(".rh-halo-record");
        $(".rh-halo-record,.rh-halo-empty").append(control(available?"先修改这条感受":"记下这天的感受","rhythm-date:"+date));
      }
      break;
    }
    case "HAL-02":
      $(".hh-search")?.setAttribute("role","search");
      break;
    case "HAL-03": {
      references(screen);
      const list=$(".hm-list");
      if (list) new MutationObserver(()=>{ $(".hm-page .well-jump")?.remove();references(screen); }).observe(list,{childList:true});
      break;
    }
    case "HAL-04": {
      const main=action("proactive:toggle:proactive");
      const enabled=main?.getAttribute("aria-checked")==="true";
      if (main && !enabled) {
        all(".hp-options .ns-toggle").slice(1).forEach(row=>row.hidden=true);
        replace(".hp-intro","主动提醒已关闭，早晨和睡前的选择会保留。");
      } else if (enabled && $(".ns-notification-status strong")?.textContent.includes("未允许")) {
        replace(".hp-intro","已保存提醒偏好，还需要你允许系统通知。");
      }
      break;
    }
    case "HAL-05":
      editor(screen,".hf-options button",".hf-options");
      if(action("feeling:save-only") && action("feeling:save-chat")) {
        action("feeling:save-only").className="primary";
        action("feeling:save-chat").className="hf-save-only";
        action("feeling:save-chat").before(action("feeling:save-only"));
      }
      break;
    case "HAL-06": {
      const summary=$(".hj-plan"),task=$(".hj-task");
      if(summary && task && task.parentElement===summary.parentElement)summary.before(task);
      const history=$(".hj-history");
      if(history) all(".hj-run").forEach(block=>[...block.querySelectorAll("article")].reverse().forEach(el=>block.append(el)));
      break;
    }
    case "HAL-07": {
      const block=action("hprivacy:toggle:haloBody")?.closest(".hp-section");
      const saved=action("hprivacy:route:HAL-02")?.closest(".hp-section");
      if(block && saved) {
        replace(".hp-section h2","以后聊天时，可参考什么");
        jump($(".hp-source"),[["参考偏好",block],["管理已保存内容",saved]]);
      }
      break;
    }
    case "HAL-08": {
      const privacy=action("hsettings:route:HAL-07")?.closest(".hs-section");
      const companion=action("hsettings:route:HAL-04")?.closest(".hs-section");
      if (privacy && companion) companion.before(privacy);
      const sections=all(".hs-section");
      const voice=all(".hs-row").find(row=>row.localName!=="button" && row.textContent.includes("语音回复") && row.textContent.includes("不可用"));
      voice?.remove();
      if(sections.length) jump($(".hs-shortcuts"),[["记忆与隐私",privacy],["陪伴",companion],["帮助",sections.find(section=>section.querySelector('[data-action="hsettings:safety"]'))]]);
      break;
    }
    }
  }
  window.r19Wellbeing=wellbeing;
  const screen=document.getElementById("screen");
  // A few domain controllers repaint their own root directly after handling a toggle.
  if(screen) new MutationObserver(()=>wellbeing(screen,screen.dataset.page||"")).observe(screen,{childList:true});
})();
