/* R19: keep the existing scoped controllers responsible for every write.
   These enhancements only regroup their output, or move focus within the open page. */
(() => {
  'use strict';
  const node = (tag, cls, text) => {
    const el = document.createElement(tag);
    el.className = cls;
    if (text) el.textContent = text;
    return el;
  };
  const link = (title, action) => {
    const btn = node('button', 'ex-link', title);
    btn.type = 'button';
    if (action) btn.dataset.action = action;
    return btn;
  };
  function jump(target) {
    if (!target) return;
    if (target.tagName === 'DETAILS') target.open = true;
    const focus = target.matches('button,input,textarea,select') ? target : target.querySelector('summary,h2,h3,button') || target;
    if (!focus.matches('button,summary,input,textarea,select')) focus.tabIndex = -1;
    focus.focus({preventScroll: true});
    target.scrollIntoView({block: 'nearest', behavior: 'instant'});
  }
  function jumpLink(label, target) {
    const btn = link(label);
    btn.addEventListener('click', () => jump(target));
    return btn;
  }
  // Keep long lists private: search filters only the currently rendered entries.
  function findRows(container, items, prompt, count) {
    if (!container || items.length < 2) return;
    const search = node('input','ex-search');
    search.type = 'search';
    search.autocomplete = 'off';
    search.placeholder = prompt;
    search.setAttribute('aria-label', prompt);
    const message = node('p', 'ex-count');
    message.setAttribute('role','status');
    message.hidden = true;
    container.before(search, message);
    const normalized = str => str.toLocaleLowerCase().replace(/\s/g,'');
    search.addEventListener('input', () => {
      const q = normalized(search.value);
      let shown = 0;
      for (const row of items) {
        row.hidden = !normalized(row.textContent).includes(q);
        if (!row.hidden) shown++;
      }
      if (count) count.hidden = Boolean(q);
      message.hidden = !q;
      message.textContent = shown ? '找到 ' + shown + ' 条' : '没有匹配的记录，换个关键词试试。';
    });
  }
  function segments(near, stages, pos) {
    if (!near) return;
    const bar = node('ol','ex-stages');
    bar.setAttribute('aria-label', '本次参加步骤');
    stages.forEach((stage, i) => {
      const item = node('li','',stage);
      if (pos === i) item.setAttribute('aria-current','step');
      bar.append(item);
    });
    near.before(bar);
  }
  function exclusive(group) {
    for (const disclosure of group) disclosure.addEventListener('toggle', () => {
      if (disclosure.open) for (const peer of group) if (peer !== disclosure) peer.open = false;
    });
  }
  function retitle(el, title) {
    if (el && !el.children.length) el.textContent = title;
  }
  function night(screen, id, q, all) {
    const plan = q('.night-combo-plan');
    switch (id) {
      case 'NIG-01': {
        const chosen = q('.night-combo-use[aria-pressed=true]');
        const active = q('.night-combo-active');
        const rec = q('.night-combo-recommend');
        // An in-progress or manually assembled queue takes priority over recommendations.
        if (active) q('.night-combo-wake')?.before(active);
        if (plan && rec && plan.querySelector('li')) {
          rec.before(plan);
          const order = area => [...area.querySelectorAll('.night-combo-track')].map(b=>b.dataset.action.split(':').pop()).join('|');
          const sameTracks = order(plan) && order(plan) === order(rec);
          if (chosen || sameTracks) {
            rec.querySelector('.night-combo-track-list')?.remove();
            chosen?.remove();
            retitle(rec.querySelector('.night-combo-total span'),'已在组合中');
            if (!chosen) retitle(rec.querySelector('.night-combo-use'),'改用推荐组合');
          }
          const btn = plan.querySelector('[data-action="night-start"]');
          if (btn) retitle(btn.querySelector('span'), '开始播放');
        }
        if (plan && rec) {
          const heading = rec.querySelector('.night-combo-kicker span');
          retitle(heading,'换一组推荐');
          if (!plan.querySelector('li')) retitle(heading,'今晚想怎么放松？');
          q('.night-home-header p')?.remove();
        }
        break;
      }
      case 'NIG-02': {
        const fit = q('.night-detail-fit');
        if (fit) q('.night-detail-decision')?.before(fit);
        const lowerBack = q('.night-detail-return button');
        const repeat = q('.night-detail-plan-summary [data-action="night-combo:back"]');
        if (lowerBack && repeat) { repeat.textContent = lowerBack.textContent; lowerBack.parentElement.remove(); }
        exclusive(all('.night-detail-disclosures details'));
        break;
      }
      case 'NIG-03': {
        const list = q('.night-combo-catalog');
        if (!list) break;
        const cards = all('.night-combo-catalog article');
        const selected = cards.filter(c => c.classList.contains('is-selected'));
        if (selected.length && selected.length < cards.length && !q('.night-library-feedback')) {
          const btn = link('只看未选内容');
          btn.setAttribute('aria-pressed','false');
          btn.addEventListener('click', () => {
            const on = btn.getAttribute('aria-pressed') !== 'true';
            selected.forEach(el => el.hidden = on);
            btn.setAttribute('aria-pressed',String(on));
            btn.textContent = on ? '显示全部内容' : '只看未选内容';
          });
          list.before(btn);
        }
        break;
      }
      case 'NIG-04': {
        const current = q('.night-combo-player-list .current');
        if (current) current.setAttribute('aria-current','step');
        const more = q('.night-player-queue');
        const overall = q('.night-player-overall');
        if (more && overall) more.querySelector('summary')?.after(overall);
        const empty = q('.night-combo-empty');
        if (empty && q('.night-home-primary')?.dataset.action === 'go:NIG-01') {
          empty.after(link('自己搭配内容', 'go:NIG-03'));
        }
        break;
      }
      case 'NIG-05': {
        const items = all('.night-combo-editor-list > li');
        if (items.length === 1) for (const b of all('[data-action^="night-combo:move:"]')) b.hidden = true;
        for (const [i,entry] of items.entries()) {
          const mark = entry.querySelector('.night-combo-track b');
          if (mark) mark.textContent = String(i+1).padStart(2,'0');
        }
        if (!items.length) q('.night-combo-actions [disabled]')?.remove();
        break;
      }
      case 'NIG-06': {
        const demo = q('[data-action="night-wake:preview"]');
        if (demo) {
          demo.classList.add('ex-link');
          q('.nw-save-area')?.after(demo);
        }
        retitle(q('.nw-mode-label'), '什么时候提醒我？');
        break;
      }
      case 'NIG-07': {
        const save = q('[data-action="wake-sound-confirm"]');
        const hint = q('.nsound-hint');
        if (hint && save) save.before(hint);
        retitle(q('.nsound-intro'),'点名称选择声音，点试听只听一小段。');
        break;
      }
      case 'NIG-08': {
        const dismiss = q('.na-dismiss');
        if (dismiss) {
          const hint = dismiss.nextElementSibling;
          q('.na-actions')?.prepend(dismiss);
          if (hint?.matches('.na-action-hint')) dismiss.after(hint);
        }
        break;
      }
      case 'NIG-09': {
        const record = q('.nm-record');
        const primary = q('.nm-primary');
        if (primary && record) primary.before(record);
        if (!record && primary && !q('.nm-alarm-link')) primary.before(node('p','ex-caption','想记下醒来的感受？去「今日」留一句。'));
        break;
      }
      case 'NIG-10': {
        const entries = all('.nh-card');
        const missing = entries.filter(row => row.querySelector('.nh-review-link')?.textContent.includes('记下感受'));
        const btn = q('[data-action="night-list:filter:unrecorded"]');
        if (btn && q('.night-history')?.dataset.historyFilter === 'all' && missing.length && !entries.some(row => row.querySelector('.nh-review-link')?.textContent.includes('继续填写'))) btn.append(' '+missing.length);
        for (const entry of entries) {
          const title = entry.querySelector('h3')?.textContent;
          const review = entry.querySelector('.nh-review-link');
          if (review) review.setAttribute('aria-label', review.textContent+'：'+title+'，'+(entry.querySelector('time')?.textContent || ''));
        }
        break;
      }
      case 'NIG-11': {
        exclusive(all('.ns-faq'));
        const help = q('.ns-summary h2');
        if (help?.textContent === '夜间使用帮助') {
          q('.ns-summary')?.remove();
          retitle(q('.ns-header h1'),'播放与唤醒帮助');
        }
        break;
      }
      case 'NIG-12': {
        const current = q('.nf-current');
        if (current) q('.nf-control')?.before(current);
        const wake = q('.nf-wake');
        if (wake && wake.nextElementSibling?.tagName==='P') wake.before(wake.nextElementSibling);
        const sw = q('.nf-switch');
        if (sw) sw.setAttribute('aria-describedby','nf-switch-state nf-scope nf-feedback');
        break;
      }
    }
  }

  function studio(screen, id, q, all) {
    const head = q('.studio-detail-header');
    const event = q('.studio-booking-event');
    const mode = ['选择记录方式','感受（选填）','确认开始'];
    switch (id) {
      case 'STU-08': {
        const next = q('.studio-home-current');
        if (next) q('.studio-my-entry')?.before(next);
        const list = q('.studio-home-events');
        if (next && list) next.after(jumpLink('浏览其他场次',list));
        const back = q('.studio-home-header [data-action=previous]');
        if (back) back.setAttribute('aria-label','返回上一页');
        break;
      }
      case 'STU-21': {
        const outline = q('.studio-course-outline');
        const lesson = q('.studio-course-lesson[aria-current]');
        const video = q('.studio-course-video');
        const brief = q('.studio-course-brief');
        if (outline && video) {
          const goto = jumpLink('目录',lesson || outline);
          goto.setAttribute('aria-label','查看课节目录');
          q('.studio-course-player-head')?.append(goto);
          const message = q('.studio-course-retry') || q('.studio-course-player-message');
          if (message && brief) message.after(brief);
          const returnBtn = jumpLink('回到播放区',video);
          q('.studio-course-outline-head')?.append(returnBtn);
        } else {
          retitle(q('.studio-course-empty h1'),'想先看哪门课？');
          retitle(q('.studio-course-empty p'),'选好课程后，可以从上次看到的地方继续。');
        }
        break;
      }
      case 'STU-01': {
        const form = q('#studio-code-form');
        const input = q('#studio-lookup-input');
        const match = q('.studio-code-result');
        if (match && form) form.before(match);
        if (input && !input.value && window.HALO_TEAM_DEMO) {
          const sample = link('填入示例体验码','stucode-review-sample');
          sample.classList.add('ex-sample');
          form.after(sample);
        }
        const scan = q('.studio-code-scan');
        if (scan && !match) {
          scan.disabled = true;
          scan.textContent = '演示版暂不支持扫码';
        }
        q('.studio-code-info [data-action="stucode-history"]')?.remove();
        break;
      }
      case 'STU-02': {
        const status = q('.studio-confirm-status');
        if (status && head) head.after(status);
        retitle(q('.studio-confirm-change'),'换一个体验码');
        break;
      }
      case 'STU-09': {
        const intro = q('.studio-detail-intro');
        const facts = q('.studio-detail-facts');
        if (facts && intro) intro.before(facts);
        exclusive(all('.studio-detail-info'));
        const status = q('.studio-detail-status');
        if (status && /已完成|已准备好/.test(status.textContent)) {
          q('.studio-detail-preparation')?.remove();
          const introLink = q('.studio-detail-footer p');
          if (introLink && introLink.textContent.includes('不会重复预约')) introLink.textContent = '已有参与记录，无需重新预约。';
        }
        break;
      }
      case 'STU-16': {
        const status = q('.studio-booking-status');
        if (event && status) event.before(status);
        if (status?.textContent.includes('原预约')) retitle(q('.studio-detail-header h1'),'核对原预约');
        const note = q('.studio-booking-payment-note');
        if (note && q('.studio-booking-cost')) q('.studio-booking-cost').after(note);
        break;
      }
      case 'STU-17': {
        const summary = q('.studio-payment-hero');
        if (summary) {
          const status = summary.querySelector('h2');
          if (status?.textContent === '支付成功' && summary.textContent.includes('待核对')) retitle(status,'已付款，金额待核对');
          const agreed = q('.studio-booking-cost');
          if (agreed && q('.studio-detail-info')) summary.append(jumpLink('核对订单信息',q('.studio-detail-info')));
          summary.setAttribute('role','status');
        }
        break;
      }
      case 'STU-18': {
        const cancel = q('[data-action=studio-refund]');
        const info = q('[data-studio-info=reservation-cancel]');
        if (cancel && info) {
          const when = info.querySelector('p');
          if (when) q('.studio-reservation-facts')?.after(node('p','ex-deadline',when.textContent.split('。')[0]));
        }
        exclusive(all('.studio-detail-info'));
        break;
      }
      case 'STU-10': {
        const opt = q('.studio-preparation-modes');
        if (opt) segments(event,mode,0);
        const checkbox = q('[data-stup-field=healthConsent]');
        const about = q('.studio-detail-info');
        if (about && checkbox && event) event.after(jumpLink('了解报告用途',about));
        break;
      }
      case 'STU-11': {
        segments(event,mode,1);
        const draft = q('#studio-before-feeling');
        if (!draft || draft.readOnly) break;
        const counter = node('output','ex-count');
        const update = () => counter.textContent = draft.value.trim() ? '已写 '+Array.from(draft.value.trim()).length+' 个字' : '不想写也可以直接跳过';
        draft.after(counter);
        draft.addEventListener('input',update);
        update();
        break;
      }
      case 'STU-03': {
        segments(event,mode,2);
        const tip = q('.studio-preflight-reminder');
        if (event && tip && tip.textContent.includes('未结束')) event.before(tip);
        const toggle = q('[data-action=stux-feeling]');
        if (toggle) toggle.setAttribute('aria-label',toggle.textContent+'活动前的感受');
        break;
      }
      case 'STU-04': {
        const timer = q('.studio-session-timer');
        if (timer && event) event.before(timer);
        const away = q('.studio-session-away');
        if (timer && away) timer.after(away);
        if (timer) timer.setAttribute('role','timer');
        q('#studio-session-elapsed')?.setAttribute('aria-live','off');
        break;
      }
      case 'STU-12': {
        const status = q('.studio-report-state');
        if (event && status) event.before(status);
        if (status) status.setAttribute('aria-live','polite');
        const links = q('.studio-report-links');
        if (links) links.setAttribute('aria-label','查看本次记录和权益');
        break;
      }
      case 'STU-05': {
        const feeling = q('.studio-post-feeling');
        const body = q('.studio-post-data');
        if (feeling?.querySelector('blockquote') && body) body.before(feeling);
        const link = q('[data-action=stupost-next]');
        if (link) q('.studio-post-links')?.prepend(link);
        break;
      }
      case 'STU-06': {
        const metrics = q('.studio-next-metrics');
        const baseline = q('[data-next-metric=baseline]');
        if (metrics && baseline) {
          q('[data-next-metric=sleep]')?.after(baseline);
          metrics.before(node('p','ex-caption','对比的是睡眠时长，不能据此判断活动效果。'));
        }
        exclusive(all('.studio-next-metric'));
        break;
      }
      case 'STU-13': {
        const values = q('.studio-benefit-values');
        const receipt = q('.studio-benefit-facts');
        if (values && receipt) {
          const summary = receipt.querySelector('summary');
          if (summary) summary.setAttribute('aria-label','查看本场到账时间和记录');
          exclusive(all('.studio-benefit-facts,.studio-benefit-rules'));
        }
        const rules = q('.studio-benefit-rules');
        if (rules && !receipt && values) values.after(jumpLink('查看奖励说明',rules));
        break;
      }
      case 'STU-14': {
        const intro = q('.studio-contact-intro');
        const choices = all('.studio-contact-choice [role=switch]');
        if (choices.length === 2 && intro) {
          const count = choices.filter(b=>b.getAttribute('aria-checked')==='true').length;
          intro.textContent = count ? '本场已开启 '+count+' 项消息' : '这场活动的消息都已关闭';
          intro.setAttribute('role','status');
          const note = q('.studio-contact-note');
          if (note && !note.textContent.includes('已删除')) intro.after(note);
        }
        break;
      }
      case 'STU-07':
        findRows(q('.studio-history-list'),all('.studio-history-card'),'搜索活动名或地点',q('.studio-history-count'));
        break;
      case 'STU-15': {
        const danger = q('.studio-record-danger');
        if (danger && q('[data-action=stud-delete]')) {
          const toggle = link('管理本次记录');
          toggle.setAttribute('aria-expanded','false');
          danger.hidden = true;
          danger.before(toggle);
          toggle.addEventListener('click',()=>{
            danger.hidden = !danger.hidden;
            toggle.setAttribute('aria-expanded',String(!danger.hidden));
            toggle.textContent = danger.hidden ? '管理本次记录' : '收起记录管理';
            if (!danger.hidden) jump(danger);
          });
        }
        q('.studio-record [data-action=stud-back]')?.setAttribute('aria-label','返回体验记录');
        break;
      }
    }
  }

  function shop(screen, id, q, all) {
    switch (id) {
      case 'SEL-02': {
        const results = q('#select-catalog-results');
        if (!results || !q('.select-catalog-categories')) break;
        const btn = link('只看可购买');
        btn.classList.add('ex-buyable');
        btn.setAttribute('aria-pressed','false');
        results.before(btn);
        const count = node('p','ex-count');
        count.setAttribute('role','status');
        count.hidden = true;
        results.before(count);
        const refresh = () => {
          const rows = all('.select-catalog-product');
          const active = btn.getAttribute('aria-pressed') === 'true';
          btn.hidden = !rows.length;
          let n = 0;
          for (const row of rows) {
            row.hidden = active && !row.querySelector('.select-catalog-meta b');
            if (!row.hidden) n++;
          }
          count.hidden = !active || !rows.length;
          count.textContent = n ? '当前可购买 '+n+' 件' : '暂无可购买的商品，可切回全部查看。';
          all('.select-catalog-count,.select-catalog-end').forEach(el => el.hidden = active);
        };
        btn.addEventListener('click',()=>{
          const on = btn.getAttribute('aria-pressed') !== 'true';
          btn.setAttribute('aria-pressed',String(on));
          btn.textContent = on ? '显示全部商品' : '只看可购买';
          refresh();
        });
        new MutationObserver(refresh).observe(results,{childList:true});
        refresh();
        break;
      }
      case 'SEL-03': {
        const story = q('.select-product-story');
        const help = all('.select-detail-disclosure');
        if (story) for (const el of help) story.before(el);
        exclusive(help);
        if (help.length && story) q('.select-detail-footnote')?.remove();
        break;
      }
      case 'SEL-04': {
        const list = q('.select-cart-list');
        const rows = all('.select-cart-line');
        if (!list || !rows.length) break;
        const n = rows.filter(row=>row.querySelector('input:checked')).length;
        const issue = q('.select-cart-problem');
        const top = node('div','ex-cart-summary');
        top.append(node('span','', '已选 '+n+' / '+rows.length+' 项'));
        if (issue) top.append(jumpLink('查看不能结算的商品',issue.closest('.select-cart-line')));
        list.before(top);
        break;
      }
      case 'SEL-05': {
        const amounts = q('.select-checkout-amounts');
        const lines = q('.select-checkout-lines');
        if (lines && amounts) {
          const overview = node('div','ex-cart-summary');
          overview.append(node('span','','订单商品'),jumpLink('查看费用明细',amounts));
          lines.before(overview);
        }
        break;
      }
      case 'SEL-06': {
        const unavailable = q('.select-coupon-unavailable');
        if (unavailable && q('.select-coupon-no-available')) {
          const text = q('.select-coupon-no-available');
          const reason = q('.select-coupon-reason');
          if (reason && all('.select-coupon-reason').length === 1) {
            const hint = reason.lastElementChild?.textContent;
            if (hint) text.after(node('p','ex-caption',hint+'，本单不抵扣。'));
          }
          retitle(q('[data-action="commercial:coupon-confirm"]'),'不使用优惠券，返回订单');
        }
        break;
      }
      case 'SEL-07': {
        const list = q('.select-address-list');
        if (list) {
          const rows = all('.select-address-card');
          findRows(list,rows,'搜索收货人或地址');
          list.before(node('p','ex-caption','先选地址，确认后再用于本单。'));
        }
        const form = q('#select-address-form');
        if (form) {
          for (const input of form.querySelectorAll('input,textarea')) {
            input.autocomplete = 'off';
            input.setAttribute('aria-required','true');
          }
          form.before(node('p','ex-caption','仅作模拟，请使用虚构的收货信息。'));
        }
        break;
      }
      case 'SEL-09': {
        const details = q('.select-payment-details');
        const amount = q('.select-payment-amount');
        const cta = q('.select-payment-secondary[data-action="go:SEL-01"]');
        if (cta) retitle(cta,'返回甄选');
        if (amount && details && q('.select-payment-primary[data-action^="commercial:open-order:"]')) amount.after(details);
        break;
      }
      case 'SEL-10': {
        const list = q('.select-orders-list');
        if (list) findRows(list,all('.select-orders-card'),'输入商品名或订单尾号',q('.select-orders-result-count'));
        break;
      }
      case 'SEL-11': {
        const delivery = q('.select-order-detail-delivery');
        if (delivery) q('.select-order-detail-address')?.before(delivery);
        const fees = q('.select-order-detail-fees');
        if (fees) q('.select-order-detail-amount')?.after(jumpLink('核对费用明细',fees));
        break;
      }
      case 'SEL-12': {
        const order = q('.select-aftersale-order');
        const products = all('.select-aftersale-product');
        if (order && products.length === 1) {
          const title = products[0].querySelector('strong');
          if (title) q('.select-aftersale-products summary')?.firstChild?.replaceWith(document.createTextNode(title.textContent+' · 查看规格'));
        }
        const reason = q('#aftersale-reason');
        const note = q('#aftersale-note');
        if (reason && note) {
          const hint = () => {note.placeholder = reason.value === '物流问题' ? '可写下物流异常的时间和情况' : reason.value === '质量问题' ? '可写下发现问题的时间和现象' : '可补充遇到的问题，请勿填写个人敏感信息';};
          reason.addEventListener('change',hint);
          hint();
        }
        break;
      }
      case 'SEL-13': {
        const current = q('.as-progress-timeline .is-current');
        if (current) current.setAttribute('aria-current','step');
        const details = q('.as-progress-details');
        if (details && current && all('.as-progress-timeline li').length > 3) q('.as-progress-status')?.after(jumpLink('定位当前进度',current));
        if (details && q('.as-progress-order')) {
          const summary = details.querySelector('summary');
          if (summary?.firstChild?.nodeType === Node.TEXT_NODE) summary.firstChild.textContent = '申请详情与原订单';
        }
        break;
      }
    }
  }
  window.r19Experiences = (screen,id) => {
    const handlers = {NIG:night, STU:studio, SEL:shop};
    const handle = handlers[id.split('-')[0]];
    if (!handle || id === 'NIG-00' || id === 'SEL-01') return;
    const q = s => screen.querySelector(s);
    const all = s => [...screen.querySelectorAll(s)];
    const root = screen.firstElementChild;
    if (!root || root.classList.contains('ex-r19')) return;
    root.classList.add('ex-r19');
    handle(screen, id, q, all);
  };
})();
