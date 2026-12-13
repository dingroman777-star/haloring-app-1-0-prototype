/* Recompose the actual controls so validation, drafts, ownership and busy guards
   remain in the original controllers. No second navigation or persistence layer. */
(() => {
  const rootPages = new Set(["TOD-01", "NIG-00", "HAL-01", "SEL-01", "MY-01"]);
  const node = (tag, cls, copy) => {
    const el = document.createElement(tag);
    el.className = "s19-" + cls;
    el.textContent = copy;
    return el;
  };
  const note = copy => node("p", "note", copy);
  function jump(label, target) {
    const control = node("button", "jump", label);
    control.type = "button";
    control.onclick = () => {
      if (target.matches("details")) target.open = true;
      const heading = target.querySelector("summary,h2,h3") || target;
      if (!heading.matches("button,summary,input,textarea")) heading.tabIndex = -1;
      heading.focus({preventScroll:true});
      target.scrollIntoView({block:"start",inline:"nearest"});
    };
    return control;
  }
  function indexAfter(anchor, sections) {
    const nav = node("nav", "sections", "");
    nav.setAttribute("aria-label","跳至本页内容");
    sections.forEach(([label,section]) => { if (section) nav.append(jump(label,section)); });
    if(nav.children.length > 1) anchor?.after(nav);
  }
  function disclosure(parent, title, copy) {
    const hint = node("details","hint","");
    hint.append(node("summary","question",title),note(copy));
    parent?.append(hint);
  }
  function route(label,id) {
    const link = node("button","link",label);
    link.type = "button";
    link.dataset.action = "go:" + id;
    return link;
  }
  const setup = ["DEV-01","DEV-02","DEV-03"];
  function progress(page, id) {
    const bar = node("ol","path","");
    bar.setAttribute("aria-label","连接戒指");
    ["准备","查找戒指","确认连接"].forEach((title,i) => {
      const current = setup.indexOf(id);
      const part = node("li", i < current ? "done" : "part", title);
      if (current===i) part.setAttribute("aria-current","step");
      bar.append(part);
    });
    page.querySelector(".device-guide-heading")?.before(bar);
  }
  function addSearchTerms(screen) {
    const field = screen.querySelector("#help-search");
    if (!field) return;
    const row = node("div","keywords","");
    for (const value of ["连接","同步","夜间","隐私"]) {
      const tag = node("button","keyword",value);
      tag.type = "button";
      tag.onclick = () => {
        const all = screen.querySelector('[data-action="help-center:category:all"]');
        if (all && all.getAttribute("aria-pressed")==="false") all.click();
        const active = screen.querySelector("#help-search");
        active.value = value;
        active.dispatchEvent(new Event("input",{bubbles:true}));
        active.focus();
      };
      row.append(tag);
    }
    field.closest(".hc-search").append(row);
    const state = () => row.hidden = Boolean(field.value.trim());
    field.addEventListener("input",state);
    state();
  }
  function feedback(page) {
    const select = page.querySelector("#feedback-type");
    const input = page.querySelector("#feedback-text");
    if (!input || !select) return;
    const prompts = {
      "设备连接":"在哪一步连不上？屏幕上出现了什么提示？",
      "数据与解释":"哪一天、哪项记录和你的实际感受不同？",
      "夜间体验":"是播放还是唤醒？当时手机有没有锁屏？",
      "Halo":"哪一句回复让你困惑？你希望它怎么回答？",
      "订单与售后":"想处理哪个商品？现在订单是什么状态？",
      "渠道申请与收益":"办理到了哪一步？请不要填写证件号、卡号或验证码。"
    };
    const update = () => input.placeholder = prompts[select.value] || "当时做了什么？实际发生了什么？";
    select.addEventListener("change", update);
    update();
    const save = page.querySelector('[data-action="feedback:save"]');
    if (save && save.textContent.trim()==="保存反馈") save.textContent="保存到本机";
    page.querySelector(".fb-field-heading")?.after(note("请勿填写密码、证件号或银行卡信息。"));
  }
  window.r19Structure = (screen,id) => {
    const isSub = !rootPages.has(id);
    screen.classList.toggle("r19-sub",isSub);
    const scoped = /^(SYS|ONB|LEGAL|AUTH|PERM|DEV|ACC|SET|HELP)-/.test(id);
    screen.classList.toggle("s19",scoped);
    if (!scoped) return;
    const at = sel => screen.querySelector(sel);
    const all = sel => [...screen.querySelectorAll(sel)];
    const set = (sel,text) => { const el=at(sel); if(el) el.textContent=text; };
    if (setup.includes(id)) progress(screen,id);
    switch(id) {
      case "SYS-01": {
        const loading = at(".startup-loading");
        if (loading && !loading.querySelector("p")) loading.append(node("p","opening","正在打开 Halo…"));
        const cache = at(".startup-records");
        if (cache) cache.before(note("当前仅能查看本机已保存的内容。联网后可重试。"));
        break;
      }
      case "ONB-01":
        at(".welcome-brand")?.append(node("p","welcome","从睡眠和感受，认识每天的自己。"));
        set(".welcome-continue","手机号登录");
        set(".welcome-shop","先看看 Halo Ring");
        break;
      case "AUTH-01": {
        const consent=at(".auth-consent");
        if(consent) at(".auth-code-section")?.before(consent);
        const hint=at("#auth-action-hint");
        if(hint) at(".auth-fields")?.append(hint);
        at(".auth-registration-note") && at(".auth-header").after(at(".auth-registration-note"));
        all(".auth-fields label[for]").forEach(label => label.className="s19-field");
        break;
      }
      case "LEGAL-01":
        set(".legal-overview-header p","选择一项查看。阅读不会改变你的选择。");
        set(".legal-overview .back","‹ 返回");
        all(".legal-document-row").forEach(button=>button.setAttribute("aria-haspopup","dialog"));
        break;
      case "LEGAL-02":
        at(".al-links")?.append(route("查看数据与隐私设置","SET-01"));
        break;
      case "ONB-03":
        set(".connect-intro-description","连接后，戴着戒指睡一晚。醒来同步，就能查看已有记录。");
        set(".connect-intro-primary","准备连接");
        set(".connect-intro-later","先体验，不连接");
        set(".connect-intro-note","以后可在「我的 → 我的 Halo 硬件」添加。");
        break;
      case "ONB-04":
        disclosure(at(".basic-profile-scroll"),"这些信息用在哪里？","生日用于显示年龄，身高和体重供活动记录参考。不确定的项目可以先留空。");
        break;
      case "ONB-02": {
        const phase=at(".body-intro")?.dataset.lifecycle;
        if(phase==="unbound") at(".body-intro-steps")?.remove();
        if(phase==="interpretable" && at("#body-intro-title")?.textContent.includes("天气可以查看")) {
          set("#body-intro-title","今天的身体天气已更新");
          set(".body-intro-hero p","到「今日」看看白天怎么安排、今晚怎么睡。");
          at(".body-intro-steps")?.remove();
        }
        break;
      }
      case "PERM-01": {
        const [ble,notice]=all(".permission-item");
        set(".permission-intro","连接戒指时需要蓝牙，其他权限由你选择。");
        ble?.before(node("h2","group","连接戒指"));
        notice?.before(node("h2","group","可选权限"));
        for(const item of [ble,notice]){
          if(item?.querySelector('.permission-state[data-ready="false"]')?.textContent==="未允许"){
            const button = item.querySelector(".permission-manage");
            if(button){button.textContent="去开启";button.setAttribute("aria-label",item.querySelector("h2").textContent+"：去开启");}
          }
        }
        break;
      }
      case "DEV-01":
        set(".device-guide-heading p","先把要连接的那枚戒指放在手边。");
        set(".device-guide-steps li:first-child span","附近有多枚戒指时，核对尾号再选");
        break;
      case "DEV-02": {
        const selected = at('.device-scan-option[aria-pressed="true"] .device-scan-option-copy span');
        if(selected) set('[data-action="scan-continue"]',"确认选择 · "+selected.textContent);
        else if(at(".device-scan-results")) set(".device-guide-heading p","选择你的戒指。信号强弱只作参考。");
        else if(at('[data-scan-state="idle"]')) set(".device-guide-heading p","点击查找后再选择。不会自动绑定附近的戒指。");
        break;
      }
      case "DEV-03": {
        const card=at(".device-bind-ring");
        const account=at(".device-bind-account");
        if(card && account){const group=node("section","pair","");card.before(group);group.append(card,account);}
        if(at('[data-bind-state="ready"]')) set(".device-guide-heading p","请核对戒指尾号和接收记录的账号。");
        break;
      }
      case "DEV-04":
        set(".device-wear-page .device-guide-heading h1","戴好戒指，试着握一下手");
        set(".device-wear-tips section:first-child p","握拳时不勒手，松开后不易滑落就好。");
        break;
      case "DEV-05":
        at(".initial-sync-steps")?.setAttribute("aria-live","polite");
        if(at('[data-sync-state="complete"]')) {
          set(".initial-sync-note","戒指设置已完成。新的记录会在下次同步后出现。");
          set('[data-action="initial-sync:continue"]',"完成设置并继续");
        }
        break;
      case "DEV-10": {
        const picker=at(".device-home-picker"), actions=at(".device-home-actions"), hero=at(".device-home-hero");
        if (picker && hero && actions) {
          const band=node("section","hardware","");
          picker.before(band);
          band.append(picker,hero);
          const [facts]=all(".device-home-facts");
          if(facts) band.append(facts);
          band.append(actions);
          const tools=at(".device-home-list");
          if(tools) band.after(tools);
        }
        break;
      }
      case "DEV-11": {
        const identity=at(".device-info-identity"), facts=at(".device-info-facts"), update=at(".device-info-update");
        if (identity && facts && update) {
          identity.after(update);
          facts.before(node("h2","group","设备资料"));
        }
        break;
      }
      case "DEV-12": {
        const check=at(".dm-preflight");
        const [storage,account]=all(".dm-section");
        if(check&&storage&&account) indexAfter(check,[["戒指记录",storage],["移除与解绑",account],["更多帮助",at(".dm-support")]]);
        at('[data-action="maintenance:confirm:unbind"]')?.classList.add("s19-risk");
        break;
      }
      case "ACC-01":
        disclosure(at(".profile-editor-scroll"),"资料和账号有什么区别？","修改昵称不会更换登录手机号。登录与退出请到「账号与安全」操作。");
        break;
      case "ACC-02": {
        const session=at(".as-session"), profile=at(".as-account");
        if(session && profile) profile.append(session);
        at(".as-delete")?.before(node("h2","group","永久注销"));
        break;
      }
      case "ACC-03": {
        const notes=at(".ad-notes");
        indexAfter(at(".ad-intro"),[["会员资产",at(".ad-assets")],["注销影响",notes],["办理选项",at(".ad-actions")]]);
        if(notes) notes.before(node("h2","group","注销会影响什么？"));
        break;
      }
      case "SET-01": {
        const [access,records,device]=all(".pp-section");
        indexAfter(at(".pp-summary"),[["权限",access],["本机记录",records],["设备与其他",device]]);
        at('[data-action="privacy:select"]')?.classList.add("s19-risk");
        break;
      }
      case "SET-02": {
        const [bed,reminders,alerts]=all(".ns-section");
        indexAfter(at(".ns-notification-status"),[["睡眠安排",bed],["Halo 提醒",reminders],["其他通知",alerts]]);
        break;
      }
      case "SET-03": {
        const motion=at('[data-action="general:motion/toggle"]');
        if(motion) motion.setAttribute("aria-description","跟随系统的减少动态效果设置。");
        const display=at("#gs-display-title")?.closest("section");
        if(display) {
          display.classList.add("s19-readonly");
          set("#gs-display-title","显示信息 · 仅查看");
          disclosure(display,"如何减少页面动画？","可以开启上方的「降低动态效果」。如果手机系统已经开启，Halo 也会跟随系统。");
        }
        break;
      }
      case "HELP-01": addSearchTerms(screen); break;
      case "HELP-02": feedback(screen); break;
      case "HELP-03": {
        const status=at(".sc-status");
        if(status?.textContent.includes("暂不可用")) {
          set('[data-action="support:feedback"]',"先保存问题，稍后联系");
          set(".sc-status p","反馈只保存在本机，客服暂时收不到。");
        }
        break;
      }
    }
  };
})();
