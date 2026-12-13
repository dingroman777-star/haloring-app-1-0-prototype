R20.use('core', ({state:s,db,save,screen,go,render,modal,close,toast,esc,api,today,act,todayUserRecords,r17Day,hasBodyContext,STUDIO_EVENTS})=>{
  const btn=(a,t,cls='tw-link')=>`<button class="${cls}" data-action="core:${a}">${t}</button>`;
  const core=()=>db();
  function tired(){
    const r=todayUserRecords()[0];
    if(!r)return false;
    const text=[r.label,...(r.labels||[]),r.original,r.note].filter(Boolean).join(' ');
    return /疲惫|疲劳|很累|有点累|好累|累了|太累|没精神|乏力|疲倦|^累$/.test(
      text.replace(/(?:并不|不再|没有|没那么|不|没|毫无)(?:觉得|感觉|太|怎么|那么|是|很|再|大|点)*(?:疲惫|疲劳|疲倦|乏力|累|没精神)/g,''));
  }
  function care(){
    const d=db(), now=today();
    if(todayUserRecords().length)return '';
    if(d.careOff || (Date.parse(now)-Date.parse(d.careDone))/86400000 < (d.careGap||1))return '';
    return TodayR17.prompt({state:s,day:r17Day(),date:now,todayRecords:todayUserRecords(),canUseHistory:hasBodyContext()&&s.toggles.memory,dateKey:today});
  }
  function preference(id,title){
    modal('推荐偏好',`<p>${esc(title)} · 你想做什么调整？</p>${['不喜欢','太长','太难','暂不需要','没效果','不舒服'].map((t,i)=>[1,2].includes(i)&&!api.life.list().some(c=>c.id===id)?'':btn('hide:'+encodeURIComponent(id)+':'+i,t)).join('')}${btn('preferences','管理个性化和已隐藏内容')}`);
  }
  function preferences(){
    const d=db();
    modal('推荐设置',btn('toggle','根据我的偏好和体验推荐 <small>'+(d.personalized?'已开启 · 点击关闭':'未授权 · 点击开启')+'</small>')+
      '<p>关闭后仍可浏览普通精选。不会因为分数低或感受不好推荐商品。</p><h3>已隐藏</h3>'+
      (d.blocked.map(id=>btn('restore:'+encodeURIComponent(id),esc(d.hideNames?.[id]||id)+' · 恢复推荐')).join('')||'<p>暂无隐藏内容</p>'));
  }
  function featured(){
    const d=db(), denied=id=>d.blocked.includes(id)&&(!d.hideUntil?.[id]||today()<d.hideUntil[id]);
    const tip=api.shop?.recommend?.(), due=api.life?.due?.()?.[0], plan=api.life?.reminders?.()?.[0];
    const slots=[
      ['breath-night','本周活动','夜间呼吸与冥想','查看场次与预约','core:event'],
      ['mask','日常好物','夜间舒缓眼罩',d.personalized?'根据你允许的睡前偏好':'甄选 · 使用方法与款式','core:product'],
      ['rest','线上课程','理解我的睡眠与放松方式','免费课程 · 随时开始','core:course']
    ];
    if(tip)slots[1]=[tip.id||'after','我的进度',tip.title,tip.reason,tip.action];
    if(plan)slots[2]=['plan','今日方案',plan.title,'到了你设置的时间','core:run:'+plan.id];
    else if(due)slots[2]=['due','我的体验',due.title,'回顾这次体验','core:item:'+due.id];
    const fallback=[['brand','了解 Halo','第一次佩戴','看看怎么戴更合适','go:DEV-04'],['studio','动静','挑一段喜欢的练习','浏览课程','go:NIG-00'],['ins','今日灵感','给今天换个颜色','看看搭配','go:TOD-12']];
    return `<section class="tw-shelf"><div class="tw-row"><b>今日精选</b>${btn('preferences','推荐设置','tw-small')}</div><div class="tw-rail">${slots.map(([id,label,title,note,a],i)=>{
      if(denied(id)||(!i&&Date.parse(STUDIO_EVENTS[id].startsAt)<Date.now()))[id,label,title,note,a]=fallback[i];
      return `<article><button data-action="${esc(a)}"><small>${esc(label)}</small><strong>${esc(title)} ›</strong><small>${esc(note||'')}</small></button>${['mask','rest','breath-night'].includes(id)?btn('pref:'+id,'不感兴趣','tw-skip'):''}</article>`;
    }).join('')}</div></section>`;
  }
  let inquiry=null;
  function support(ref){
    inquiry=ref?{id:String(ref),owner:s.authPhone}:null;
    go('HELP-03');
  }
  function mount(id){
    if(id!=='HELP-03')inquiry=null;
    if(id==='TOD-01'){
      const hero=screen.querySelector('.r-hero:not(.is-waiting)');
      if(hero)hero.onclick=e=>{if(!e.target.closest('button,a,header,input'))go('TOD-03');};
      screen.querySelector('.r-core')?.insertAdjacentHTML('afterend',featured());
      if(hero){
        const d=db(), day=r17Day(),at=s.deviceLastSyncedAt;
        const period=Math.floor((new Date(Date.parse(at)+28800000)).getUTCHours()/6);
        hero.dataset.phase=period;
        if(day && at && s.deviceStatus==='connected'&&today(new Date(at))===today()){
          const slot=today()+'-'+period;
          d.scoreLog ||= {};
          if(!d.scoreLog[slot]){d.scoreLog[slot]={at,score:day.overall,name:day.name};save();}
        }
      }
    }
    if(id==='TOD-03'){
      const log=Object.values(db().scoreLog||{}).reverse();
      const day=r17Day();
      if(day)screen.insertAdjacentHTML('beforeend',`<section class="tw-box"><h3>综合分 · 同步记录</h3>${log.map(r=>`<div class="tw-row"><small>${new Date(r.at).toLocaleString('zh-CN',{timeZone:'Asia/Shanghai',month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'})}</small>${esc(r.name)} · ${r.score} 分</div>`).join('')||'<p>还没有时间段记录。</p>'}<small>同步后按时段记录。综合分不等于四项平均分，早晨也不会因为刚起床步数少而扣分。</small>${tired()?'<p>你今天说有点累，先把不着急的事往后放。感受不会改写分数。</p>':''}</section>`);
    }
    if(id==='SET-02'){
      const q=care();
      screen.insertAdjacentHTML('afterbegin',`<section class="tw-box"><h3>Halo 消息</h3>${q?btn('respond',esc(q))+btn('dismiss','今天先不问了'):'<small>暂无待回复的关心</small>'}<small>提醒另需通知许可，免打扰时段不推送。锁屏只提示有新消息。</small>${btn('care','主动关心设置')}</section>`);
    }
    if(id==='HAL-01')document.querySelector('#review-controls')?.insertAdjacentHTML('beforeend','<section class="review-controls"><h3>资格演示</h3>'+btn('first:1','首万保障','tw-small')+btn('first:0','普通用户','tw-small')+'</section>');
    if(id==='HELP-03'){
      const ref=inquiry?.owner===s.authPhone?inquiry.id:'';
      const root=screen.querySelector('.sc-page');
      if(root){
        const head=root.querySelector('header');
        root.replaceChildren(head);
        root.insertAdjacentHTML('beforeend','<section class="tw-box"><h2>Halo 企业微信客服</h2><p>订单、售后、设备与会员服务</p>'+
          (ref?'<label><input id="service-ref" type="checkbox"> 附上本次编号 '+esc(ref)+'</label>':'')+
          '<p>不附带健康记录和聊天内容。</p>'+btn('service','确认转接 · 模拟','tw-main')+btn('alternate','无法打开企业微信')+'</section><button class="tw-link" data-action="go:HELP-01">常见问题</button>');
      }
    }
  }
  function action(a){
    if(!a.startsWith('core:'))return false;
    const [,op,value,which]=a.split(':'),id=decodeURIComponent(value||''),d=core();
    const names={mask:'夜间舒缓眼罩',rest:'呼吸放松', 'breath-night':'夜间呼吸与冥想'};
    switch(op){
      case 'preferences':preferences();break;
      case 'pref':preference(id,names[id]);break;
      case 'toggle':d.personalized=!d.personalized;save();render();preferences();break;
      case 'restore':d.blocked=d.blocked.filter(k=>k!==id);save();render();preferences();break;
      case 'hide':
        if(!d.blocked.includes(id))d.blocked.push(id);
        (d.hideNames||={})[id]=names[id]||document.querySelector('.r20-dialog p')?.textContent.split(' · ')[0]||id;
        (d.hideUntil||={})[id]=which==='3'?today(new Date(Date.now()+7*86400000)):null;
        d.prefer=({1:'短课',2:'入门',4:'其他内容'})[which]||'';
        save();close();render();toast(which==='3'?'已暂缓推荐':'已调整，仍可主动搜索');break;
      case 'dismiss':d.careDone=today();save();render();break;
      case 'respond':d.careDone=today();save();go('TOD-02');break;
      case 'first':api.halo?.first(id==='1');break;
      case 'care':go('HAL-04');break;
      case 'product':api.shop?.product('mask');break;
      case 'event':s.selectedStudioEventId='breath-night';go('STU-09');break;
      case 'course':api.life?.course('rest');break;
      case 'run':api.life?.run(id);break;
      case 'item':api.life?.item(id);break;
      case 'service':modal('打开企业微信 · 模拟','<p>本次'+(document.getElementById('service-ref')?.checked?'附带编号：'+esc(inquiry.id):'不附带业务编号')+'。演示不会实际外发。</p>'+btn('alternate','未能唤起？查看备用方式')+btn('support','返回'));break;
      case 'alternate':modal('备用联系方式','<p>在企业微信中打开已有的 Halo 客服会话，或在微信通讯录里查找已添加的 Halo 客服。备用电话及邮箱待配置。</p>'+(inquiry?.id?'<label>需要时可复制本次编号<input readonly value="'+esc(inquiry.id)+'"></label>':'')+btn('support','返回'));break;
      case 'support':close();break;
    }
    return true;
  }
  return {mount,action,preference,preferences,care,tired,support};
});
