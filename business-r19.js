/* R19: only compose controls around records already authorized and rendered by the App.
   No extra copies of identity, bank, order, or profile data; form submission stays in its controller. */
(() => {
  'use strict';
  const el = (tag, cls, text) => {
    const e = document.createElement(tag);
    e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  };
  const button = (label, onClick) => {
    const b = el('button','b19-link',label);
    b.type = 'button';
    b.addEventListener('click',onClick);
    return b;
  };
  const jump = (label,target) => button(label,()=>{
    if (!target) return;
    if (target.tagName==='DETAILS') target.open=true;
    if (!target.matches('button,input,select,textarea,summary,[tabindex]')) target.tabIndex=-1;
    target.focus({preventScroll:true}); target.scrollIntoView({block:'center',inline:'nearest'});
  });
  function line(label, ...actions) {
    const bar = el('div','b19-line');
    if (label) bar.append(el('span','',label));
    bar.append(...actions.filter(Boolean));
    return bar;
  }
  // Filter the visible response, not a cached cross-account copy of the list.
  function findRows(caption,rows,anchor=rows[0]) {
    if (!anchor || !rows.length) return;
    const box=el('div','b19-search'),field=el('input',''),count=el('span',''),clear=button('清空',()=>{field.value='';update();field.focus();});
    field.type='search';field.placeholder=caption;field.setAttribute('aria-label',caption);field.autocomplete='off';
    count.setAttribute('role','status');clear.hidden=true;
    const update=()=>{
      const key=field.value.trim().toLowerCase();
      rows.forEach(row=>row.classList.toggle('b19-out',!!key&&!row.textContent.toLowerCase().includes(key)));
      const total=rows.filter(row=>!row.classList.contains('b19-out')).length;
      count.textContent=!key?'':total?'找到 '+total+' 项':'没有匹配项，换个关键词试试。';
      clear.hidden=!key;
    };
    field.addEventListener('input',update);box.append(field,clear,count);anchor.before(box);
  }
  let facetKey='',facetChoice=0;
  function facets(anchor,rows,label,items) {
    if(!anchor||!rows.length)return;
    const bar=el('nav','b19-facets');bar.setAttribute('aria-label',label);
    const status=el('span','b19-count');status.setAttribute('role','status');
    const buttons=items.map(([name,eligible],i)=>{
      const b=button(name,()=>{
        facetKey=label;facetChoice=i;
        buttons.forEach(x=>x.setAttribute('aria-pressed',String(x===b)));
        rows.forEach(row=>row.classList.toggle('b19-out',!eligible(row)));
        const total=rows.filter(row=>!row.classList.contains('b19-out')).length;
        status.textContent=total?'共 '+total+' 项':'暂无匹配项，切换到「全部」看看。';
      });
      b.setAttribute('aria-pressed',String(i===0));return b;
    });
    bar.append(...buttons,status);anchor.before(bar);
    if(facetKey===label&&facetChoice)buttons[facetChoice]?.click();
  }
  function sectionLinks(anchor,items) {
    const links=items.filter(([,target])=>target).map(([label,target])=>jump(label,target));
    if (anchor&&links.length>1) anchor.after(line('',...links));
  }
  function accordions(rows) {
    rows.forEach(row=>row.addEventListener('toggle',()=>{
      if (row.open) rows.forEach(other=>{if (row!==other)other.open=false;});
    }));
  }
  function meter(anchor,done,total,label){
    if(!anchor||!total||done<0||done>total)return;
    const progress=el('progress','b19-meter');
    progress.max=total;progress.value=done;progress.setAttribute('aria-label',label);
    anchor.after(progress);
  }
  function member(root,id,q,all) {
    if(id==='MY-02'){
      const list=q('.cw-list'),cards=all('.cw-card');
      if(list&&cards.length){
        const available=cards.filter(c=>c.querySelector('.cw-state')?.textContent.trim()==='可用');
        const order=[...available,...cards.filter(c=>!available.includes(c))];
        list.append(...order);
        list.before(line('当前 '+cards.length+' 张'+(available.length?'，可用 '+available.length+' 张':'')));
      }
      if(q('.cw-empty')&&q('.cw-statuses [aria-pressed="true"]:not([data-action$=":all"])')){
        const reset=q('[data-action="commercial:wallet-status:all"]');
        if(reset)q('.cw-empty').append(button('查看全部状态',()=>reset.click()));
      }
    }
    if(id==='MEM-01'){
      const growth=q('.mc-growth-label'),points=q('.mc-accounts'),go=q('[data-action$=":MEM-04"]');
      if(growth&&points)points.before(line('成长值用于升级，积分用于兑换。'));
      if(go&&!q('.mc-connect'))go.querySelector('small').textContent='按天、周、月查看进度和到账记录';
      const level=q('.mc-level-link button');if(level)level.setAttribute('aria-label','查看六级会员路径');
      if(go&&points&&growth)points.previousElementSibling?.append(jump('去看任务',go));
    }
    if(id==='MEM-02'){
      const current=q('.ml-level.is-current'),next=current?.nextElementSibling;
      sectionLinks(q('.ml-current'),[['定位本级',current],['下一级条件',next]]);
      if(next)next.querySelector('.ml-level-copy strong')?.append(el('em','','下一等级'));
    }
    if(id==='MEM-03'){
      const list=q('.mu-conditions'),items=all('.mu-condition');
      const missing=items.filter(item=>!item.querySelector('.mu-condition-icon.done'));
      if(list&&items.length){
        list.prepend(...missing);
        const done=items.length-missing.length;
        const heading=q('.mu-section-title');
        if(heading)heading.textContent='升级条件 · 已满足 '+done+' / '+items.length;
        items.forEach(row=>row.classList.toggle('b19-earned',!missing.includes(row)));
      }
    }
    if(id==='MEM-04'){
      const rows=all('.mt-card'),items=rows.filter(c=>!c.querySelector('.mt-state.done'));
      if(rows.length){
        const list=q('.mt-list');list.prepend(...items);
        list.before(line('本期 '+rows.length+' 项 · 已记奖 '+(rows.length-items.length)+' 项',items.length?jump('查看待办',items[0]):null));
        for(const card of rows) if(card.querySelector('.mt-state.done'))card.classList.add('b19-earned');
      }
    }
    if(id==='MEM-05'){
      const standard=q('.mtd-standard'),receipt=q('.mtd-receipt'),correction=q('.mtd-correction'),status=q('.mtd-status');
      if(correction&&receipt)receipt.before(correction);
      if(status&&standard){
        const focus=correction||receipt;
        if(focus)status.after(line('本期记录',jump('看奖励标准',standard)));
        else if(q('.mtd-method'))standard.before(q('.mtd-method'));
      }
      const empty=q('.mtd-empty p');if(empty)empty.textContent='在任务中心选择今天、本周或本月，再点对应的任务记录。';
    }
    if(id==='MEM-06'){
      const list=q('.mbg-list'),items=all('.mbg-card');
      facets(list,items,'筛选徽章',[['全部',()=>true],['已获得',r=>r.classList.contains('is-earned')],['未获得',r=>!r.classList.contains('is-earned')]]);
    }
    if(id==='MEM-07'){
      const sections=all('.mbf-section');
      sectionLinks(q('.mbf-identity'),[['本级权益',sections[0]],['通用权益',sections[1]],['下一级',q('.mbf-next')]]);
      accordions(all('details.mbf-card'));
    }
    if(id==='PTS-01'){
      const balance=q('.ph-balance'),expiry=q('.ph-expiry'),rules=q('.ph-rules');
      if(balance&&rules)balance.after(line('会员积分',jump('使用规则',rules),expiry?jump('有效期',expiry):null));
      const note=q('.ph-balance p');if(note?.textContent.includes('积累的积分'))note.textContent='兑换课程、体验券，或在甄选结算时抵扣。';
    }
    if(id==='PTS-02'){
      const rows=all('.pl-record');
      if(rows.length) findRows('搜索当前分类的记录或日期',rows,q('.pl-list'));
      const empty=q('.pl-empty'),reset=q('[data-action="commercial:ledger-filter:all"]');
      if(empty&&reset&&reset.getAttribute('aria-pressed')==='false')empty.append(button('查看全部流水',()=>reset.click()));
    }
    if(id==='PTS-03'){
      const items=all('.pc-card'),heading=q('.pc-section-title h2');
      if(heading)heading.textContent='兑换内容';
      facets(items[0],items,'筛选可兑换项目',[['全部',()=>true],['可兑换',r=>r.querySelector('.pc-badge')?.textContent==='可以兑换']]);
      const back=q('.pc-header button');if(back)back.setAttribute('aria-label','返回积分首页');
      const shop=q('.pc-shopping');if(shop)shop.textContent='去甄选逛逛 ›';
    }
    if(id==='PTS-04'){
      const ticket=q('.pr-ticket'),history=q('.pr-more'),cost=q('.pr-cost');
      if(ticket&&history&&q('.pr-success'))ticket.after(line('本次兑换已完成',jump('使用说明',history)));
      if(cost&&q('.pr-hint'))cost.after(q('.pr-hint'));
      const back=q('.pr-header button');if(back)back.setAttribute('aria-label','返回兑换列表');
    }
    if(id==='REF-01'){
      const hero=q('.ref-hero'),list=q('.ref-list'),rules=q('.ref-rules');
      sectionLinks(hero,[['推荐进度',list],['奖励条件',rules]]);
      const how=q('.ref-how');if(list&&q('.ref-record')&&how)list.after(how);
    }
  }
  function partner(root,id,q,all) {
    const header=q('.partner-page h1'),back=q('.partner-page .p-back'),kicker=q('.p-kicker');
    if(header&&back){
      const head=el('header','b19-head');back.before(head);head.append(back,header);
      if(kicker?.textContent==='HALO PARTNER')kicker.remove();
      else if(kicker)head.after(kicker);
      back.setAttribute('aria-label','返回'+({'AGT-05':'代理中心','MY-01':'我的','AGT-04':'申请进度','CHN-01':'合作申请','AGT-01':'合作签约'}[back.dataset.action.split(':').pop()]||'上一步'));
    }
    const check=q('#partner-consent'),intro=q('.channel-intro'),steps=q('.p-steps');
    if(id==='CHN-01'&&intro){
      const label=intro.querySelector('small'); if(label)label.textContent='体验顾问 · Experience Advisor';
      const initial=q('#channel-join-primary')?.textContent==='开始申请';
      if(initial){
        q('[data-action="go:CHN-11"]')?.remove();
        intro.after(el('p','b19-caption','个人准备姓名、身份证号码；公司或个体工商户准备主体名称、税号。'));
      }
    }
    if(id==='CHN-06'&&q('.channel-application-page')){
      const intro=q('.application-intro'),consent=q('.application-declaration');
      if(intro) intro.textContent='先填写服务范围和申请身份。资料保存后签约，签署后统一审核。';
      const personal=q('#application-id-number');
      if(personal)personal.setAttribute('autocapitalize','characters');
      const party=q('#application-payee-type'),region=q('.application-region-group');
      if(party&&region&&consent){
        const bar=line('',jump('服务地区',q('#application-province')),jump('申请身份',party),jump('申请声明',consent));
        region.before(bar);
      }
    }
    if(id==='CHN-07'){
      const facts=q('.p-facts');
      if(facts){
        const rows=Array.from(facts.children);
        if(rows.length>=6)facts.prepend(rows[1],rows[2],rows[3]);
        if(q('details'))facts.parentElement.before(line('本次申请',jump('查看历史',q('details'))));
      }
    }
    if(check){
      const notice=q('.partner-page > .p-note:last-child'),agreement=q('[data-action="partner:go:AGT-02"]');
      if(notice)check.closest('label').before(notice);
      if(agreement&&check.disabled){
        agreement.classList.add('b19-open');agreement.querySelector('small').textContent='先阅读协议，再由你勾选确认';
        if(notice?.textContent.includes('请先打开'))notice.remove();
      }
      if(steps&&steps.nextElementSibling?.tagName==='P')steps.nextElementSibling.textContent='请核对签署主体和协议版本。签署后仍需等待审核。';
    }
    if(id==='AGT-02'&&q('.p-article')){
      const article=q('.p-article'),headings=all('.p-article h3');
      if(headings.length){
        const nav=el('nav','b19-outline');nav.setAttribute('aria-label','协议章节');
        headings.forEach(h=>nav.append(jump(h.textContent.split('、').at(-1),h)));
        article.before(nav);
      }
    }
    if(id==='AGT-03'&&q('[data-action="partner:signed"]')){
      const card=q('.p-card'),cancel=q('[data-action="partner:cancel"]');
      if(card)card.querySelector('p').textContent='签署后进入审核，当前身份不会立即改变。';
      if(cancel)cancel.textContent='暂不签署，返回核对';
    }
    if(steps&&!check){
      const status=steps.nextElementSibling;
      if(status?.classList.contains('p-card')){
        status.classList.add('b19-stage');status.setAttribute('role','status');
        status.append(steps);
        const receipt=q('.partner-page > .p-card:not(.b19-stage)');
        const primary=q('.partner-page > .p-primary');if(receipt&&primary)receipt.before(primary);
      }
    }
    if(id==='AGT-05'&&q('.p-hero')){
      const hero=q('.p-hero'),amounts=all('.p-hero > strong,.p-balances .p-stat strong');
      const toggle=button('隐藏金额',()=>{
        const mask=toggle.getAttribute('aria-pressed')!=='true';
        toggle.setAttribute('aria-pressed',String(mask));toggle.textContent=mask?'显示金额':'隐藏金额';
        amounts.forEach(n=>{n.classList.toggle('b19-masked',mask);n.setAttribute('aria-hidden',String(mask));});
      });
      toggle.setAttribute('aria-pressed','false');hero.querySelector('p').append(toggle);
      const academy=q('.p-academy-entry'),tools=q('[data-action="partner:go:CHN-26"]');
      if(academy&&tools){
        const dock=el('div','b19-dock');academy.before(dock);
        dock.append(academy,tools);
      }
      const pending=q('[data-action="partner:go:AGT-04"].p-row');
      if(pending)hero.before(pending);
    }
    if(id==='AGT-06'){
      const rows=all('#partner-team-list .p-row');
      if(rows.length) findRows('按当前名单的姓名或编号查找',rows);
      const switcher=q('[aria-label="选择团队身份"]');if(switcher&&switcher.children.length===1)switcher.classList.add('b19-single');
    }
    if(id==='CHN-20'){
      const orders=all('.p-order');
      if(orders.length)findRows('搜索当前列表的订单号或商品',orders,q('[aria-label="服务订单列表"]'));
    }
    if(id==='CHN-23'){
      const panel=q('.channel-payout'),bank=q('.payout-bank'),records=q('#payout-records');
      if(bank&&records)bank.querySelector('.payout-section-title')?.append(jump('提现记录',records));
      if(panel&&bank&&(q('#payout-bank-name')||q('#payout-bank-confirm'))){
        panel.classList.add('b19-first-bank');
        const title=bank.querySelector('h2');if(title)title.textContent=q('#payout-bank-confirm')?'核对收款信息':'首次收款设置';
        const next=q('.payout-steps');if(next)next.before(el('p','b19-caption','保存收款信息后，再填写提现金额。'));
      }
      if(records&&all('.payout-record').length>2)findRows('搜索申请编号或状态',all('.payout-record'));
    }
    if(id==='AGT-11'){
      const contracts=all('.p-contract');
      accordions(contracts);if(contracts.length>2)findRows('按身份或协议版本查找',contracts);
    }
    if(id==='AGT-09'){
      const form=q('#partner-entity'),note=q('#partner-entity-hint');
      if(form){
        const card=q('.p-card');
        if(card&&card.querySelector('dd')?.textContent==='尚未填写')card.remove();
        const tax=q('#partner-tax-number');
        if(tax){tax.setAttribute('autocapitalize','characters');tax.setAttribute('aria-describedby','partner-entity-hint');}
        if(note)note.setAttribute('aria-live','polite');
      }
    }
    if(id==='AGT-10'&&q('.p-facts')){
      q('.p-facts').parentElement?.classList.add('b19-stage');
      const note=q('.p-note p');if(note)note.textContent='这里只核对申请主体和资料状态。实际收款账号在首次提现时填写。';
    }
    const amend=q('#partner-amendment');
    if(amend){
      const counter=el('div','b19-counter');amend.after(counter);
      const update=()=>{counter.textContent=amend.value.length+' / '+amend.maxLength;};
      amend.addEventListener('input',update);update();
      const note=q('.p-note');if(note)note.classList.add('b19-correction');
    }
    const withdraw=q('[data-action="partner:withdraw"]'),keep=q('[data-action="partner:go:AGT-04"].p-secondary');
    if(withdraw&&keep){
      withdraw.before(keep);keep.className='p-primary';withdraw.className='p-secondary b19-danger';
      const prompt=el('label','b19-confirm'),confirm=el('input','');
      confirm.type='checkbox';confirm.autocomplete='off';prompt.append(confirm,'我确认要结束本次办理。');withdraw.before(prompt);withdraw.disabled=true;
      confirm.addEventListener('change',()=>{withdraw.disabled=!confirm.checked;});
    }
    const amendLink=q('[data-action="partner:amend"]');
    if(amendLink&&id==='CHN-13'){
      const reason=q('.p-note');if(reason){reason.setAttribute('role','status');reason.classList.add('b19-correction');}
      const reference=q('[data-action="partner:go:CHN-07"]');if(reference)amendLink.after(reference);
    }
    if(id==='CHN-26'){
      const help=q('[data-action="commercial:tools-help"]'),empty=q('.tools-empty'),links=q('.tools-links');
      if(empty&&help&&links)links.prepend(help);
      const card=q('.tools-card'),link=q('.tools-link');
      if(card&&link)card.before(line('',jump('查看名片',card),jump('查看分享链接',link)));
    }
  }
  function academy(root,id,q,all) {
    const intro=q('.ac-intro'),tabs=q('.ac-tabs');
    if(tabs&&intro&&id!=='AGT-07')intro.remove();
    if(id==='AGT-07'){
      const resume=q('.ac-resume'),progress=resume?.querySelector('p');
      const m=progress?.textContent.match(/(\d+)\s*\/\s*(\d+)/);
      if(m)meter(progress,+m[1],+m[2],'已完成课节');
      const courses=all('.ac-course');
      if(courses.length>4)findRows('搜索当前分类的课程',courses);
    }
    if(id==='AGT-08'){
      const progress=q('.ac-progress');
      if(progress){
        const done=progress.value;
        progress.before(line('已学 '+done+' / '+progress.max+' 节',jump('查看目录',q('.ac-chapter'))));
        all('.ac-chapter').forEach((ch,i)=>ch.classList.toggle('b19-chapter',i===done));
      }
    }
    if(id==='ACA-01'){
      const note=all('.ac-preview-note').find(p=>p.textContent.includes('图文课节'));
      const m=note?.textContent.match(/第 (\d+) \/ (\d+) 节/);
      if(m)meter(note,+m[1],+m[2],'当前课节位置');
      q('.ac-panel')?.classList.add('b19-lesson');
    }
    if(id==='ACA-02'){
      const choices=q('[aria-label="测评答案"]');
      if(choices)choices.classList.add('b19-answers');
    }
    if(id==='ACA-03')q('.ac-panel')?.classList.add('b19-result');
    if(id==='ACA-04'){
      const log=q('.ac-filters'),bookings=q('.ac-schedule');
      if(log&&bookings)log.before(line('当前 '+all('.ac-course').length+' 门',jump('我的报名',bookings)));
    }
    if(id==='ACA-05'){
      const events=all('.ac-event');
      facets(events[0],events,'上课形式',[['全部',()=>true],['线上',e=>e.querySelector('small')?.textContent.includes('线上课程')],['线下',e=>e.querySelector('small')?.textContent.includes('线下课程')]]);
    }
    if(id==='ACA-06'){
      const info=q('.ac-panel dl'),description=info?.previousElementSibling;
      if(info&&description)info.after(description);
      const support=q('[data-action="academy:event-support"]'),refresh=q('[data-action="academy:refresh"]');
      if(support&&refresh){const row=line('');support.before(row);row.append(refresh,support);}
    }
    if(id==='ACA-07'){
      const file=q('.ac-file'),body=q('.ac-panel:not(.ac-file)');
      if(file&&body)body.before(file);
      if(file)file.querySelector('.ac-file-actions')?.setAttribute('role','group');
    }
    if(id==='ACA-08'){
      const files=all('.ac-event[data-action^="academy:preview:"]');
      facets(files[0],files,'资料格式',[['全部',()=>true],['PDF',e=>e.querySelector('small')?.textContent.startsWith('PDF')],['图文',e=>!e.querySelector('small')?.textContent.startsWith('PDF')]]);
      const tools=q('[data-action="academy:tools"]');if(tools)tools.classList.add('b19-tools');
    }
  }
  window.r19Business=(screen,id)=>{
    if(!/^(MEM|PTS|REF|CHN|AGT|ACA)-/.test(id)&&id!=='MY-02')return;
    const root=screen.firstElementChild;
    if(!root||root.dataset.bizPage===id)return;
    root.dataset.bizPage=id;
    const q=sel=>screen.querySelector(sel),all=sel=>Array.from(screen.querySelectorAll(sel));
    if(root.matches('.academy-home'))academy(root,id,q,all);
    else if(/^(CHN|AGT)-/.test(id))partner(root,id,q,all);
    else member(root,id,q,all);
  };
})();
