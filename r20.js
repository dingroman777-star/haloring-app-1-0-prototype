/* R20: shared demo account and presentation hooks. demo-session.js scopes Web Storage first. */
(() => {
  const modules = new Map(), api = {};
  let ctx, key, record, snapshot, focus;
  function account() {
    const s = ctx.state;
    return 'review20:' + JSON.stringify(s.signedIn ? [s.authPhone,s.memberCreatedAt] : ['visitor']);
  }
  function db() {
    if (key !== account()) {
      key = account();
      snapshot = localStorage.getItem(key);
      record = JSON.parse(snapshot || 'null') || {blocked:[],personalized:false};
    }
    return record;
  }
  function save() {
    try {
      if (key !== account() || localStorage.getItem(key) !== snapshot) throw new Error();
      const next = JSON.stringify(record);
      localStorage.setItem(key,next); snapshot=next;
      return true;
    } catch {
      key=null;
      ctx.toast('记录已变化或无法保存，请刷新页面核对。'); return false;
    }
  }
  function modal(title,html) {
    if (!ctx.modalRoot.children.length) focus=document.activeElement;
    ctx.modalRoot.innerHTML='<div class="modal-backdrop"><section class="modal r20-dialog" role="dialog" aria-modal="true" aria-labelledby="r20-title"><header><h2 id="r20-title">'+ctx.esc(title)+'</h2><button aria-label="关闭" data-action="r20:close">×</button></header>'+html+'</section></div>';
    ctx.screen.inert=true;ctx.tabbar.inert=true;
    ctx.modalRoot.querySelector('button').focus({preventScroll:true});
  }
  const close=()=>{ctx.close();if(focus?.isConnected)focus.focus({preventScroll:true});focus=null;};
  document.addEventListener('keydown',e=>{
    if(!ctx?.modalRoot.querySelector('.r20-dialog'))return;
    if(e.key==='Escape'){ e.stopImmediatePropagation();close(); }
    if(e.key==='Tab'){
      const items=Array.from(ctx.modalRoot.querySelectorAll('button:not(:disabled),input,select,textarea,a[href]')).filter(n=>n.getClientRects().length);
      if(e.shiftKey && document.activeElement===items[0]){e.preventDefault();items.at(-1)?.focus();}
      else if(!e.shiftKey && document.activeElement===items.at(-1)){e.preventDefault(); items[0]?.focus();}
    }
  },true);
  window.addEventListener('popstate',()=>{if(ctx?.modalRoot.querySelector('.r20-dialog'))close();});
  window.R20={
    use:(name,init)=>modules.set(name,init),
    init(deps){
      ctx=deps;
      const events=Object.values(ctx.STUDIO_EVENTS);
      Object.assign(ctx.STUDIO_EVENTS['breath-night'],{seats:5,price:99});
      events.forEach((event,i)=>{
        const date=ctx.today(new Date(Date.now()+[3,5,7][i]*86400000));
        const hour=event.startsAt.slice(11,16);
        event.startsAt=date+'T'+hour+':00+08:00';
        event.date=+date.slice(5,7)+' 月 '+ +date.slice(8)+' 日 '+hour;
      });
      // Keep the UI/developer inspector aligned with the final decision set.
      const review={
        'TOD-09':['Q05–07','查看本周、累计 14 个有效夜及整月回顾。','选择账期、相符程度及可选文字；授权和带入 Halo 分开。','同一账期反馈与会员任务共用回执。周样本不足只展示可支持的记录。'],
        'TOD-12':['Q11','按主题探索今日灵感。','抽取、收藏、回看、分享，或打开相关内容。','颜色、数字、穿搭和行动仅供趣味参考，不作健康和运势判断。'],
        'MY-01':['Q12、46、95–97','管理设备、成长、资产、订单、课程和体验。','切换戒指、查看券包、管理方案和亲友共享。','亲友默认不共享；业务身份决定代理入口。AI 用量不作为资产。'],
        'MY-02':['Q97–100','按状态找券，使用、转赠或追溯凭证。','按券种转至结算、兑换、开课或预约。按允许方式分享或指定手机号，未领取可撤回。','成功转赠一次后不能转送。退款仅恢复接收人的原券及原期限，不向赠方返积分。'],
        'NIG-00':['Q25–52','续播、执行个人方案、进入夜间和浏览 Studio。','从课程或场次进入；方案和体验与我的、Halo 共用。','有记录才出现续播，购买和预约不计入实际体验。'],
        'STU-21':['Q34–40','试看或继续学习，管理进度和本次实际练习。','拖动、暂停、结束或稍后继续。','跳过片段不计有效播放，完课、体验、反馈和奖励分别判断。'],
        'HAL-01':['Q53–60、81–94','直接与 Halo 聊天或语音交流。','核对引用后发送；交易、授权及长期记忆单独确认。','从未绑定累计试用 10 次。只在下次需计量且额度不足时提示，不显示余额。'],
        'HELP-03':['Q67–68','转接企业微信客服处理交易和争议。','确认附带业务凭证，或不带凭证联系。','不附带健康、感受及对话。仅模拟跳转，正式联系方式待接入。']
      };
      for(const item of window.HALO_V5_PAGES||[]){
        const spec=review[item.id];
        if(spec)Object.assign(item,{rules:spec[0]+' · '+spec[3],function:spec[1],interaction:spec[2],logic:spec[3]});
      }
      for(const [name,init] of modules)api[name]=init({...ctx,api,db,save,modal,close});
    },
    mount(id){for(const mod of Object.values(api))mod.mount?.(id);},
    action(a){
      if(a==='r20:close'){close();return true;}
      return Object.values(api).some(m=>m.action?.(a));
    },
    api
  };
})();
