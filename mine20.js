R20.use('mine',({state,api,db,save,screen,go,act,modal,close,render,today,toast,esc,studioRecord,studioCourses,STUDIO_EVENTS})=>{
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
        row('studio-demo','event','公开体验券 · 赠礼示例',14,{modes:['link']}),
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
  const publicEvents=['yoga-evening','breath-night'];
  // Only the explicit gift fixture uses the local wallet. Point redemptions
  // still go through the existing Studio voucher ledger and eligibility rules.
  const studioGet=commerce.getStudioVoucher, studioUse=commerce.consumeStudioVoucher, studioRefund=commerce.restoreStudioVoucher;
  commerce.getStudioVoucher=(event,id,booking)=>{
    if(id!=='studio-demo')return studioGet(event,id,booking);
    const c=get(id);
    if(!c||!state.signedIn)return null;
    const booked=c.status==='used'&&booking&&c.order===booking&&c.eventId===event;
    return {...c,eligible:publicEvents.includes(event)&&(booked||c.status==='available'&&c.expires>=today())};
  };
  commerce.consumeStudioVoucher=(event,booking,id)=>{
    if(id!=='studio-demo')return studioUse(event,booking,id);
    const c=get(id);
    if(!booking||!commerce.getStudioVoucher(event,id,booking)?.eligible)return false;
    if(c.status==='used')return true;
    if(!use(id,booking))return false;
    c.eventId=event;return save();
  };
  commerce.restoreStudioVoucher=(booking,id,event)=>{
    if(id!=='studio-demo')return studioRefund(booking,id,event);
    const c=get(id);
    if(!c||!booking||event&&event!==c.eventId)return false;
    if(c.restored===booking)return true;
    if(!refund(id,booking))return false;
    c.restored=booking;return save();
  };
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
      if(c.type==='event'){const v=commerce.state.vouchers.find(x=>x.id===c.id)||c;if(v?.eventId)state.selectedStudioEventId=v.eventId;return go('STU-18');}
      if(c.type==='service')return modal('服务凭证','<p>'+esc(c.order)+'</p><p>线上指导 · 预约成功，不另收费。</p>');
      return api.shop.detail(c.order);
    }
    if(c.status!=='available')return toast('这张券已不可用');
    const hints={money:'满 300 元减 20 元，与折扣券择一使用。',discount:'适用商品享 9 折，不与满减券叠加。',product:'兑换 1 件，请单独选择款式和收货地址。费用以确认页为准。',course:'确认后进入我的课程，长期有效，不另收费。',service:'线上指导一次，不另收费。',event:'仅限指定公开场次，预约完成才核销。'};
    let html=`<p>${hints[c.type]}<br>有效至 ${esc(c.expires)}</p>`;
    if(c.type==='event'){
      html+=publicEvents.map(k=>btn('event:'+token(c)+':'+k,esc(STUDIO_EVENTS[k].title)+' · '+(STUDIO_EVENTS[k].seats>0?esc(STUDIO_EVENTS[k].date):'已满'))).join('');
    }else if(c.type==='course'&&api.life.has(c.course))html+='<p>你已拥有这门课，不重复核销。</p>'+btn('owned:'+token(c),'进入课程','tw-main');
    else{
      if(c.type==='service')html+=serviceFields();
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
      const detail=serviceChoice();
      if(!detail)return toast('请重新选择指导项目和预约时间');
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
  const serviceKinds=['选择合适的尺码','佩戴与保养'];
  const serviceSlots=()=>[until(1)+' 10:00',until(2)+' 14:30'];
  const field=(id,label,options)=>`<label>${label}<select id="${id}">${options.map(x=>`<option>${esc(x)}</option>`).join('')}</select></label>`;
  const serviceFields=()=>field('service-kind','指导项目',serviceKinds)+field('service-slot','预约时间',serviceSlots());
  const value=id=>document.getElementById(id)?.value;
  function serviceChoice(){
    const kind=value('service-kind'), slot=value('service-slot');
    return serviceKinds.includes(kind)&&serviceSlots().includes(slot)?kind+' · '+slot:'';
  }
  const addresses=['杭州 · 体验路 20 号（演示）','上海 · 体验路 20 号（演示）'];
  const bookable=id=>publicEvents.includes(id)&&STUDIO_EVENTS[id]?.seats>0&&Date.parse(STUDIO_EVENTS[id].startsAt)>Date.now();
  function useForm(c,tag){
    const confirm=label=>btn('redeem:'+tag,label,'tw-main');
    if(c.type==='service')return '<p>线上指导一次，不另收费。</p>'+serviceFields()+confirm('确认预约');
    if(c.type==='course')return '<p>确认后加入接收人的「我的课程」，长期有效，不另收费。兑换不计为已上课。</p>'+confirm('确认兑换课程');
    if(c.type==='event'){
      const events=publicEvents.filter(bookable);
      return events.length?'<p>指定公开场次一次，凭券报名无需另付费。到场后再签到。</p><label>选择场次<select id="gift-event">'+events.map(id=>{
        const e=STUDIO_EVENTS[id];
        return `<option value="${id}">${esc(e.title+' · '+e.date+' · '+e.place)}</option>`;
      }).join('')+'</select></label>'+confirm('确认报名'):'<p>目前没有可约场次，券未核销。</p>';
    }
    if(c.type==='product'){
      const specs=api.shop.giftVariants(c.product);
      if(!specs.some(x=>x.available))return '<p>暂无库存，券未核销。</p>';
      return '<p>限兑一件，独立成单。免运费，不另收费。</p><label>商品规格<select id="gift-spec">'+
        specs.map((x,i)=>`<option value="${i}" ${x.available?'':'disabled'}>${esc(x.label)}${x.available?'':' · 缺货'}</option>`).join('')+
        '</select></label>'+field('gift-address','收货地址',addresses)+confirm('确认兑换 1 件');
    }
    return '';
  }
  // Fulfilment lives on the claimed ticket, never in the giver's orders,
  // device history, course rights, service appointments or Studio records.
  function redeemGift(c){
    const t=c.transfer;
    const r={id:'B-'+crypto.randomUUID().slice(0,8).toUpperCase(),date:today()};
    if(c.type==='service'){
      r.detail=serviceChoice();
      if(!r.detail)return false;
    }else if(c.type==='event'){
      r.event=value('gift-event');
      if(!bookable(r.event))return false;
      const e=STUDIO_EVENTS[r.event];
      r.detail=e.title+' · '+e.date+' · '+e.place;
    }else if(c.type==='course'){
      if(!studioCourses.catalog.some(x=>x.id===c.course))return false;
      r.course=c.course;r.detail=title(c)+' · 长期有效';r.progress={};
    }else if(c.type==='product'){
      const spec=value('gift-spec'), address=value('gift-address');
      if(!spec||!addresses.includes(address))return false;
      r.variant=Number(spec);
      const item=api.shop.giftVariants(c.product)[r.variant];
      if(!item?.available||!api.shop.giftStock(c.product,r.variant))return false;
      r.detail=item.label+' × 1 · '+address;
    }else return false;
    t.receipt=r;t.result='used';return true;
  }
  function receipt(c){
    const t=c.transfer,tag=token(c)+':'+t.ticket, expired=c.expires<today(), r=t.receipt;
    const name=({available:expired?'已过期':'可用',used:'已兑换',review:'退货待验收',returned:expired?'已退回 · 已过期':'已恢复 · 可用'})[t.result];
    const canUse=!expired&&['available','returned'].includes(t.result);
    const heading={service:'服务预约凭证',event:'活动报名凭证',course:'我的课程',product:'独立兑换订单'}[c.type];
    let html=`<p>${esc(title(c))} · ${name}</p><p>原有效期至 ${esc(c.expires)} · 不可再次转赠</p>`;
    if(canUse)html+=useForm(c,tag);
    if(t.result==='returned')html+='<p>只恢复原券。赠方不返券、不退积分。</p>';
    if(r){
      html+=`<section class="tw-box"><small>${heading} · ${esc(r.id)} · ${esc(r.date)}</small><p>${esc(r.detail)}</p>`;
      if(c.type==='course'){
        const lessons=studioCourses.catalog.find(x=>x.id===r.course)?.lessons||[];
        html+=lessons.map((label,i)=>btn('lesson'+i+':'+tag,(r.progress[i]?'继续学习':'开始上课')+' · '+esc(label))).join('');
      }
      if(c.type==='event')html+=r.checked?'<p>已签到 · 模拟到场，不代表完课</p>':btn('attend:'+tag,'模拟到场签到','tw-main');
      if(c.type==='service')html+=r.checked?'<p>已参加线上指导</p>':btn('attend:'+tag,'模拟参加线上指导','tw-main');
      if(c.type==='product'&&t.result==='used')html+=r.received?'<p>已签收</p>':btn('delivered:'+tag,'模拟发货并签收','tw-main');
      html+='</section>';
    }
    if(c.type==='product'&&t.result==='used'&&(!r||r.received))html+=btn('return:'+tag,'申请退货');
    if(t.result==='review')html+=btn('accepted:'+tag,'模拟退货验收通过');
    for(const old of t.returns||[])html+=`<p>退货验收通过 · ${esc(old.id)}<br>${esc(old.detail)}</p>`;
    modal('接收人 B · '+(r?heading:'我的券'),`<div data-receiver="${t.ticket}">${html}${btn('link:'+token(c),'返回赠方记录')}</div>`);
  }
  function playLesson(c,i){
    const t=c.transfer,r=t.receipt;
    if(c.type!=='course'||t.result!=='used'||!r?.course)return;
    const label=studioCourses.catalog.find(x=>x.id===r.course)?.lessons[i];
    if(!label)return;
    const tag=token(c)+':'+t.ticket;
    modal('接收人 B · 我的课程',`<div data-receiver="${t.ticket}"><strong>${esc(title(c))}</strong><p>${esc(label)} · 演示样片</p>
      <video id="gift-lesson" width="100%" controls playsinline preload="metadata" src="assets/studio-online-sample-clean.webm"></video>
      <p>仅保留接收人的播放位置，不计入赠方学习或奖励。</p>${btn('backReceipt:'+tag,'返回我的课程')}</div>`);
    const video=document.getElementById('gift-lesson');
    video.onloadedmetadata=()=>{if(r.progress[i])video.currentTime=r.progress[i];};
    video.ontimeupdate=()=>{
      if(!video.isConnected||t.ticket!==signedTicket||get(c.id)?.transfer!==t||video.paused)return;
      const elapsed=Math.floor(video.currentTime);
      if(elapsed!==r.progress[i]){r.progress[i]=elapsed;save();}
    };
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
      if(!phone||await hash(ticket,phone)!==t.owner||get(c.id)?.transfer!==t)return toast('仅领取账号可查看');
      signedTicket=ticket;
    }
    else if(signedTicket!==ticket||document.querySelector('[data-receiver]')?.dataset.receiver!==ticket)return toast('请重新核对领取账号');
    else if(op==='backReceipt')return receipt(c);
    else if(/^lesson\d+$/.test(op))return playLesson(c,Number(op.slice(6)));
    else if(op==='redeem'&&['available','returned'].includes(t.result)&&c.expires>=today()){
      if(!redeemGift(c))return toast('请重新核对可选项目和库存');
    }
    else if(op==='attend'&&['service','event'].includes(c.type)&&t.result==='used'&&t.receipt&&!t.receipt.checked)t.receipt.checked=true;
    else if(op==='delivered'&&c.type==='product'&&t.result==='used'&&t.receipt&&!t.receipt.received)t.receipt.received=true;
    else if(op==='return'&&c.type==='product'&&t.result==='used'&&(!t.receipt||t.receipt.received))t.result='review';
    else if(op==='accepted'&&c.type==='product'&&t.result==='review'){
      if(t.receipt){
        if(!api.shop.giftStock(c.product,t.receipt.variant,true))return toast('原订单规格待核对');
        (t.returns??=[]).push(t.receipt);delete t.receipt;
      }
      t.result='returned';
    }
    else return;
    if(save()){render();receipt(original);}
  }
  function mount(id){
    if(id==='MY-02'){
      if(!state.signedIn)return;
      screen.innerHTML=view();
    }else{kind=filter='all';signedTicket='';}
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
