R20.use('mine',({state,api,db,save,screen,go,act,modal,close,render,today,toast,esc,studioRecord,STUDIO_EVENTS})=>{
  const commerce=window.HALO_COMMERCIAL_EXTENSION;
  const points=()=>commerce.state.pendingPointsCorrection>0?0:commerce.state.pointsBalance||0;
  const adjust=(delta,ref)=>commerce.adjustReviewPoints(delta,ref);
  const until=n=>today(new Date(Date.now()+n*86400000));
  const types={money:'满减券',discount:'折扣券',product:'商品兑换',course:'课程兑换',event:'活动体验',service:'服务权益'};
  const statuses={available:'可用',used:'已使用',expired:'已过期',sending:'待领取',given:'已转赠',void:'已失效'};
  const row=(id,type,title,days,extra={})=>({id,type,title,status:'available',expires:until(days),...extra});
  function wallet(){
    const d=db();
    if(!d.wallet){
      const samples=window.HALO_TEAM_DEMO?.simulated && state.agreementAcceptance?.simulated && state.authPhone==='13900000000';
      d.wallet=samples?[
        row('money','money','满 300 减 20',3,{amount:20,threshold:300}),
        row('discount','discount','甄选 9 折券',30,{rate:.9}),
        row('mask','product','夜间舒缓眼罩',30,{product:'mask',modes:['phone','link'],cost:6000}),
        row('lesson','course','舒展练习 · 单课',14,{modes:['phone'],course:'movement'}),
        row('support','service','一对一佩戴指导',6,{modes:['link']}),
        row('past','money','会员活动券',-1,{amount:20,threshold:300})
      ]:[];
      save();
    }
    return d.wallet;
  }
  function coupons(){
    return wallet().map(c=>({...c,status:c.expires<today()&&['available','sending'].includes(c.status)?'expired':c.status}));
  }
  const get=id=>wallet().find(c=>c.id===id);
  function use(id,orderId){
    const c=get(id);
    if(!c||!orderId||c.expires<today()||c.status!=='available')return false;
    c.order=orderId;c.status='used';return true;
  }
  function refund(id,orderId){
    const c=get(id);
    if(!c||c.order!==orderId||c.status!=='used')return false;
    if(c.type==='product'&&c.cost&&!c.transferred){
      if(!adjust(c.cost,'refund-'+orderId))return false;
      c.status='void';c.reason='已退回兑换积分';
    }else c.status='available';
    delete c.order;return true;
  }
  function issue(kind,source){
    const key='gift-'+encodeURIComponent(source);
    if(!source || !['movement','mask'].includes(kind))return false;
    if(get(key))return get(key).status!=='void';
    const obj=kind==='mask'?row(key,'product','夜间舒缓眼罩',30,{product:'mask'}):row(key,'course','舒展练习 · 单课',30,{course:kind});
    wallet().push({...obj,source,modes:['phone']});return true;
  }
  function revokeIssue(source){
    const c=wallet().find(x=>x.source===source);
    if(!c||c.status==='void')return true;
    if(c.status!=='available')return false;
    c.status='void';c.reason='原单退款';return true;
  }
  const btn=(a,label,cls='tw-link')=>`<button class="${cls}" data-action="mine:${esc(a)}">${label}</button>`;
  const token=c=>encodeURIComponent(c.id);
  const title=c=>c.course?api.life.list().find(l=>l.id===c.course)?.title||c.title:c.title;
  const extended=()=>[...coupons(),...(commerce.state.vouchers||[]).filter(v=>v.accountRef===state.authPhone&&['academy-advanced','studio-public-session-pass'].includes(v.itemId)).map(v=>{
    const academy=v.itemId==='academy-advanced', date=today(new Date(v.expiresAt||v.expires_at));
    return {id:v.id,type:academy?'course':'event',title:v.title,academy,expires:date,status:academy||v.status==='used'?'used':date<today()?'expired':'available',order:v.bookingId};
  })];
  let filter='all',kind='all';
  const labels={all:'全部',available:'可用',soon:'即将到期',used:'已使用',sent:'转赠记录',expired:'已过期'};
  function view(){
    const items=extended().filter(c=>(kind==='all'||kind===c.type)&&(filter==='all'||filter===c.status||filter==='expired'&&c.status==='void'||filter==='soon'&&c.status==='available'&&c.expires<=until(7)||filter==='sent'&&c.transfer));
    const filters = (options,sel,k)=>`<div class="tw-choice">${Object.entries(options).map(([v,l])=>`<button aria-pressed="${sel===v}" data-action="mine:${k}:${v}">${l}</button>`).join('')}</div>`;
    return `<article class="tw-page"><header><button class="tw-back" data-action="previous" aria-label="返回">‹</button><h1>我的券包</h1></header>
      ${filters({all:'全部类型',...types},kind,'kind')}${filters(labels,filter,'filter')}
      ${items.map(c=>`<section class="tw-box"><small>${types[c.type]} · ${statuses[c.status]}${c.reason?' · '+esc(c.reason):''}</small>
        <h2>${esc(title(c))}</h2><small>${c.status==='available'&&c.expires<=until(7)?'即将到期 · ':''}有效至 ${esc(c.expires)}</small>
        ${c.status==='available'?`<div class="tw-choice">${btn('open:'+token(c),'查看并使用','tw-small current')}${c.modes&&!c.transferred?btn('give:'+token(c),'转赠','tw-small'):''}</div>`:''}
        ${c.status==='used'?btn('open:'+token(c),c.academy?'进入已兑商学院课程':'查看使用记录'):''}
        ${c.transfer?btn('link:'+token(c),c.transfer.claimed?'接收人已领取 · 查看转赠记录':'查看转赠进度'):''}</section>`).join('')||'<p class="tw-note">这个分类暂无券，换个筛选条件看看。</p>'}
      <button class="tw-link" data-action="go:PTS-03">积分兑换</button><button class="tw-link" data-action="go:HELP-03">联系支持</button></article>`;
  }
  function show(c){
    if(c.academy){
      go('ACA-04');
      if(screen.querySelector('[data-action="academy:preview:advanced"]'))act('academy:preview:advanced');
      else toast('暂未取得对应课程，请在我的学习核对权益。');
      return;
    }
    if(c.status==='used'){
      if(c.course)return api.life.course(c.course);
      if(c.type==='event'){const v=commerce.state.vouchers.find(x=>x.id===c.id);if(v?.eventId)state.selectedStudioEventId=v.eventId;return go('STU-18');}
      if(c.type==='service')return modal('服务凭证','<p>'+esc(c.order)+'</p><p>线上指导 · 预约成功，不另收费。</p>');
      return api.shop.detail(c.order);
    }
    if(c.status!=='available')return toast('这张券已不可用');
    const hints={money:'满 300 元减 20 元，与折扣券择一使用。',discount:'适用商品享 9 折，不与满减券叠加。',product:'兑换 1 件，请单独选择款式和收货地址。费用以确认页为准。',course:'确认后进入我的课程，长期有效，不另收费。',service:'线上指导一次，不另收费。',event:'仅限指定公开场次，预约完成才核销。'};
    let html=`<p>${hints[c.type]}<br>有效至 ${esc(c.expires)}</p>`;
    if(c.type==='event'){
      html+=['yoga-evening','breath-night'].map(k=>btn('event:'+token(c)+':'+k,esc(STUDIO_EVENTS[k].title)+' · '+(STUDIO_EVENTS[k].seats>0?esc(STUDIO_EVENTS[k].date):'已满'))).join('');
    }else if(c.type==='course'&&api.life.has(c.course))html+='<p>你已拥有这门课，不重复核销。</p>'+btn('owned:'+token(c),'进入课程','tw-main');
    else{
      if(c.type==='service')html+='<label>指导项目<select id="service-kind"><option>选择合适的尺码</option><option>佩戴与保养</option></select></label><label>预约时间<select id="service-slot"><option>'+until(1)+' 10:00</option><option>'+until(2)+' 14:30</option></select></label>';
      html+=btn('apply:'+token(c),({course:'确认兑换',product:'选择款式与地址',service:'确认预约'})[c.type]||'查看适用商品','tw-main');
    }
    modal(title(c),html);
  }
  function apply(c){
    if(c.status!=='available')return toast('此券不可用');
    if(c.type==='course'){
      if(api.life.has(c.course))return show(c);
      if(!use(c.id,'course-'+c.id)||!api.life.grant(c.course,c.id))return toast('请重新核对课程');
      save();close();render();return api.life.course(c.course);
    }
    if(c.type==='service'){
      const detail=document.querySelector('#service-kind').value+' · '+document.querySelector('#service-slot').value;
      if(!use(c.id,detail)||!save())return;
      render();return show(get(c.id));
    }
    close();if(c.type==='product')api.shop.redeem(c.id);else api.shop.product('mask',c.id);
  }
  function give(c){
    if(c.status!=='available'||!c.modes||c.transferred)return;
    const k=token(c);
    modal('微信转赠',`<p>${esc(title(c))} · 有效至 ${c.expires}</p><p>领取前可以撤回。领取后只归接收人，不能再转赠。${c.type==='product'?'退货验收通过后，只恢复接收人的原券，不退赠方积分。':''}</p>
      ${c.modes.includes('link')?btn('send:'+k+':link','普通分享 · 首位合格用户领取'):''}
      ${c.modes.includes('phone')?'<label>指定转赠 · 接收手机号<input type="tel" id="gift-phone" inputmode="numeric" maxlength="11" placeholder="模拟手机号 13800000000"></label>'+btn('send:'+k+':phone','指定转赠','tw-main'):''}<small>仅演示，使用虚构号码，不发送微信或短信。</small>`);
  }
  async function send(c,mode){
    if(!c.modes?.includes(mode)||c.status!=='available'||c.transferred)return;
    const phone=mode==='phone'?document.querySelector('#gift-phone')?.value.trim():'';
    if(mode==='phone'&&(!/^1[3-9]\d{9}$/.test(phone)||phone===state.authPhone))return toast('请填写其他人的 11 位模拟手机号');
    const ticket=crypto.randomUUID();
    const fingerprint=phone?await hash(ticket,phone):'';
    const original=get(c.id);
    if(!original||original.status!=='available'||!screen.querySelector('.tw-page'))return;
    original.transfer={ticket,mode,fingerprint,when:today(),suffix:phone.slice(-4)};
    original.status='sending';
    if(save()){render();link(original);}
  }
  async function hash(ticket,phone){
    const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(ticket+phone));
    return Array.from(new Uint8Array(bytes)).join('.');
  }
  function link(c){
    const t=c.transfer;
    if(!t)return toast('分享已撤回');
    const tag=token(c)+':'+t.ticket;
    modal('微信转赠记录',`<p>${esc(title(c))} · ${t.mode==='link'?'普通分享':'指定尾号 '+esc(t.suffix)}<br>${t.when} · ${t.claimed?'接收人已领取，你已无法使用':c.status==='expired'?'已过期':'等待对方领取'}</p>
      ${!t.claimed&&c.status==='sending'?btn('recall:'+tag,'撤回本次分享'):''}
      <small>接收流程演示 · 不会实际发送</small>${btn('receive:'+tag,'模拟打开微信领取页','tw-main')}`);
  }
  let signedTicket='';
  function receive(c,ticket){
    signedTicket='';
    const t=c.transfer;
    if(t.ticket!==ticket)return toast('分享链接已失效');
    const tag=token(c)+':'+ticket;
    modal('接收人视角 · 微信领取',`<p>${esc(title(c))} · 有效至 ${c.expires}</p>${t.claimed?'<p>已被领取，其他账号无法重复领取。</p><label>模拟登录领取账号<input type="tel" id="gift-login" maxlength="11"></label>'+btn('receipt:'+tag,'核对账号并查看原券'):c.status==='expired'?'<p>分享已过期</p>':`<p>${t.mode==='phone'?'限指定账号领取':'仅第一位符合条件的人可领取'}。打开页面不会占用名额。</p>
      <label>模拟登录或注册<input type="tel" maxlength="11" id="gift-login" value="13800000000"></label>
      ${btn('claim:'+tag,'登录并确认领取','tw-main')}<small>演示账号，不会实际注册或发送短信。</small>`}`);
  }
  function receipt(c){
    const t=c.transfer,tag=token(c)+':'+t.ticket, expired=c.expires<today();
    const name=({available:expired?'已过期':'可用',used:'已兑换',review:'退货待验收',returned:expired?'已退回 · 已过期':'已恢复 · 可用'})[t.result];
    const canUse=!expired&&['available','returned'].includes(t.result);
    modal('接收人 B · 我的券',`<p>${esc(title(c))} · ${name}</p><p>原有效期至 ${esc(c.expires)} · 不可再次转赠</p>
      ${canUse?btn('redeem:'+tag,c.type==='product'?'确认兑换 1 件 · 标准款，寄至模拟地址':'确认使用 · 模拟核销','tw-main'):''}
      ${c.type==='product'&&t.result==='used'?btn('return:'+tag,'申请退货'):''}
      ${t.result==='review'?btn('accepted:'+tag,'模拟退货验收通过'):''}
      ${t.result==='returned'?'<p>只恢复原券。赠方不返券、不退积分。</p>':''}${btn('link:'+token(c),'返回赠方记录')}`);
  }
  async function transfer(c,op,ticket){
    if(!c?.transfer||c.transfer.ticket!==ticket)return toast('本次分享已失效');
    const t=c.transfer,original=get(c.id);
    if(op==='receive')return receive(c,ticket);
    if(op==='recall'&&!t.claimed&&c.status==='sending'){
      delete original.transfer;original.status='available';
      if(save()){close();render();toast('已撤回，分享链接已失效');}return;
    }
    if(op==='claim'){
      const phone=document.querySelector('#gift-login')?.value.trim();
      if(!/^1[3-9]\d{9}$/.test(phone)||phone===state.authPhone)return toast('请使用其他有效模拟账号');
      const owner=await hash(ticket,phone);
      if(t.mode==='phone'&&owner!==t.fingerprint)return toast('账号不符，请切换至指定账号');
      if(t.claimed||original.transfer!==t||original.status!=='sending'||c.expires<today())return toast('当前无法领取');
      original.status='given';t.claimed=today();t.owner=owner;t.result='available';signedTicket=ticket;
    }else if(!t.claimed)return;
    else if(op==='receipt'){
      const phone=document.querySelector('#gift-login')?.value.trim();
      if(!phone||await hash(ticket,phone)!==t.owner)return toast('仅领取账号可查看');
      signedTicket=ticket;
    }
    else if(signedTicket!==ticket)return toast('请重新核对领取账号');
    else if(op==='redeem'&&['available','returned'].includes(t.result)&&c.expires>=today())t.result='used';
    else if(op==='return'&&c.type==='product'&&t.result==='used')t.result='review';
    else if(op==='accepted'&&t.result==='review')t.result='returned';
    else if(op!=='receipt')return;
    if(save()){render();receipt(original);}
  }
  function mount(id){
    if(id==='MY-02'){
      if(!state.signedIn)return;
      screen.innerHTML=view();
    }else{kind=filter='all';}
    if(id==='MY-01'){
      const heading=screen.querySelector('#my-orders-heading');
      heading?.parentElement?.insertAdjacentHTML('afterend',`<section class="my-home-section"><h2>我的生活</h2><div class="my-home-list tw-box">${btn('courses','我的课程、收藏与下载')}${btn('archive','我的体验')}${btn('plans','个人方案')}${btn('family','亲友空间')}${btn('favorites','收藏的商品')}${btn('messages','消息与提醒')}</div></section>`);
      screen.querySelector('.my-home-member')?.insertAdjacentHTML('beforeend','<button class="tw-link" data-action="go:MEM-06">会员徽章</button>');
    }
  }
  function action(a){
    if(!a.startsWith('mine:'))return false;
    const [,op,value,arg]=a.split(':'),id=decodeURIComponent(value||'');
    if(op==='courses')modal('课程与学习',btn('learn','我的课程')+btn('saved','收藏的课程')+btn('downloads','我的下载'));
    else if(['learn','saved','downloads'].includes(op)){close();api.life.courses(({saved:'favorites',downloads:'downloads'})[op]);}
    else if(op==='archive')api.life.open();
    else if(op==='plans')api.life.plans();
    else if(op==='favorites')api.shop.favorites();
    else if(op==='messages')go('SET-02');
    else if(op==='family')api.family.open();
    else if(state.current==='MY-02'){
      if(op==='filter'||op==='kind'){if(op==='filter')filter=id;else kind=id;render();return true;}
      const c=extended().find(x=>x.id===id);
      if(!c)return true;
      if(op==='open')show(c);
      else if(op==='give')give(c);
      else if(op==='apply')apply(c);
      else if(op==='owned'){close();api.life.course(c.course);}
      else if(op==='event'){
        const ev=STUDIO_EVENTS[arg];
        if(!ev?.seats||Date.parse(ev.startsAt)<Date.now()||state.studioRecords?.[arg]?.booked)return toast('这场已满、已预约或已过期，请换一场');
        if(!commerce.getStudioVoucher(arg,id)?.eligible)return toast('此券不适用，请换一场');
        state.selectedStudioEventId=arg;
        Object.assign(studioRecord(arg), {useVoucher:true,selectedVoucherId:id});
        go('STU-09');
      }
      else if(op==='send')send(c,arg);
      else if(op==='link'){signedTicket='';link(c);}
      else transfer(c,op,arg);
    }
    return true;
  }
  // wallet-view
  return {mount,action,coupons,points,adjust,use,refund,issue,revokeIssue,replace:id=>api.gear.replace(id)};
});
