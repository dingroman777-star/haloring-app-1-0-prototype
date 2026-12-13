/* Account-owned device inventory. Scan, pickup and cleanup receipts are simulations. */
window.R20.use("gear",({state,api,db,save,screen,go,act,write,modal,close,render,isHardwareActive,toast,esc})=>{
  const spec=window.HALO_V5_PAGES?.find(p=>p.id==="DEV-10");
  if(spec)Object.assign(spec,{sdk:"IF-R04 · 仅演示，自动识别、连接与清除结果待实机验证。",rules:"Q73–75、96 · 主戒与当前查看分开。由已签收换货单核对新旧设备，仅替换目标一枚，不重发奖励和业绩。转交先解绑并清理，不转移原健康记录。"});
  const G=()=>db().gear??={primary:"",links:{},resolved:{},history:[],auto:false};
  const account=()=>String(state.authPhone||state.authForm?.phone||"local-demo");
  const devices=()=>Object.values(state.deviceBindings||{}).filter(x=>x?.accountRef===account()&&x.id);
  const own=id=>devices().find(x=>x.id===id);
  const current=()=>own(state.pairedDevice?.id);
  const facts=id=>state.deviceHub?.accounts?.[account()]?.facts?.[id]||{};
  const ready=x=>!!x&&!!(facts(x.id).activatedAt||x.activatedAt||x.legacy&&isHardwareActive());
  const label=x=>x?.name||"Halo Ring · "+x.suffix;
  const connected=x=>x?.id===current()?.id&&state.toggles.bluetooth&&["connected","low"].includes(state.deviceStatus);
  const sync=x=>{
    const f=facts(x.id),d=new Date(f.lastSyncedAt);
    const battery=Number.isFinite(f.batteryPercent)&&f.batteryRecordedAt?f.batteryPercent+"%":"待更新";
    return (connected(x)?"已连接":"未连接")+" · 电量 "+battery+" · 同步 "+(Number.isFinite(+d)?d.toLocaleString("zh-CN",{month:"numeric",day:"numeric",hour:"2-digit",minute:"2-digit"}):"暂无");
  };
  const button=(name,action,cls="tw-small")=>`<button class="${cls}" data-action="gear:${esc(action)}">${esc(name)}</button>`;
  const blocked=()=> !state.signedIn||state.accountDeletionStatus==="submitted"||state.deviceHub?.request?.status==="pending"||
    ["syncing","connecting"].includes(state.deviceStatus)||["binding","reconnecting","uncertain","querying"].includes(state.deviceBinding?.status)||
    state.deviceResetStatus==="pending"||state.measurementStatus==="running"||["verifying","downloading"].includes(state.firmwareStatus);
  const primary=()=>own(G().primary)||current()||devices()[0];
  const pending=()=>api.shop.pendingRings().filter(id=>!G().links[id]);
  function mount(id){
    if(id!=="DEV-10"&&id!=="MY-01")return;
    const list=devices(), x=current()||primary();
    if(id==="MY-01"){
      const root=screen.querySelector(".my-home-device");
      if(!root)return;
      root.dataset.action="go:DEV-10";
      root.innerHTML=`<span><strong>${x?esc(label(x)):"连接 Halo Ring"}</strong><small>${x?esc(sync(x)):"暂未绑定 · 查看连接指引"}</small></span><strong>${list.length?list.length+" 枚":""} ›</strong>`;
      root.classList.add("gear-brief");
      return;
    }
    const bar=screen.querySelector(".device-home-header");
    if(!bar)return;
    const picker=screen.querySelector(".device-home-picker");
    if(picker) picker.hidden=true;
    bar.insertAdjacentHTML("afterend",`<div class="gear-tools">${button("全部设备 · "+list.length+" 枚","list")}
      ${list.length?button("切换与主戒","list"):""}
      ${pending().length?button("关联已收货订单","link"):""}
      ${button("售后换戒","orders")}
    </div>`);
  }
  function list(){
    const rings=devices(),g=G();
    modal("我的戒指",`<div class="gear-list"><p>当前连接与主戒可以不同。同步按设备记录，同一账号的重叠时段只记一次。</p>
      ${rings.map(x=>`<div class="tw-box"><strong>${esc(label(x))} ${x===primary()?"· 主戒":""}</strong>
       <small>${esc(sync(x))}${ready(x)?"":" · 待激活"}</small>
       <div class="tw-choice">${x===current()&&connected(x)?"":button("切换连接","switch:"+x.id)}
       ${x!==primary()&&ready(x)?button("设为主戒","primary:"+x.id):""}${button("查看","view:"+x.id)}
       ${button("移除","remove:"+x.id)}${button("转交亲友","transfer:"+x.id)}</div></div>`).join("")||"<p>还没有戒指，请先连接。</p>"}
       ${button("新增戒指","add","tw-main")}
       ${rings.length>1?`<div class="tw-choice">${button(g.auto?"已开启自动切换":"自动切换已关闭","auto")}${g.auto?button("模拟明确佩戴信号","identify")+button("模拟信号冲突","uncertain"):""}</div>`:""}
       ${g.history.length?`<p>最近操作</p>${g.history.slice(0,4).map(h=>`<small>${esc(h)}</small>`).join("")}`:""}</div>`);
  }
  function link(order) {
    const x=current();
    if(!x||!ready(x)||!isHardwareActive()) return modal("还不能关联","<p>请先完成这枚戒指的绑定和首次激活。</p>");
    if(Object.values(G().links).includes(x.id))return toast("此设备已关联订单，请切换至另一枚戒指");
    if(order&&pending().includes(order)){
      G().links[order]=x.id;
      if(!save())return;
      api.shop.activate(order);close();render();toast("已关联 · 专属课可在我的课程查看");return;
    }
    modal("关联激活记录",`<p>当前戒指 ${esc(label(x))} 已激活。仅选择与这枚戒指对应的本人收货订单，不会重复发放通用奖励。</p>${pending().map(id=>button("确认关联 "+id,"link:"+id,"tw-main")).join("")}`);
  }
  function replacements(){
    const s=db().shop;
    return (s?.cases||[]).filter(c=>c.type==="换货"&&c.status==="换货完成"&&s.orders.find(o=>o.id===c.order)?.lines[c.k]?.id==="ring"&&!G().resolved[c.id]);
  }
  let pendingSwap;
  function replace(ticketId) {
    const c=replacements().find(c=>c.id===ticketId),orderId=c?.order;
    if(!c) return modal("售后换戒","<p>未找到待换戒的已签收换货单。请先打开原订单，申请换货并确认收到新戒指。</p>"+button("我的订单","lookup","tw-main"));
    const lines=db().shop.orders.find(o=>o.id===orderId).lines;
    const firstRing=lines.findIndex(x=>x.id==="ring");
    const slot=c.k===firstRing&&c.indexes[0]===0?orderId:orderId+"."+c.k+"."+c.indexes[0];
    const used=Object.values(G().links),linked=G().links[slot];
    const eligible=devices().filter(x=>ready(x)&&(linked?x.id===linked:!used.includes(x.id)));
    pendingSwap={owner:account(),ticket:c.id,order:orderId,slot,eligible:eligible.map(x=>x.id)};
    modal("选择要替换的旧戒指",`<p>原订单 ${esc(orderId)} · 仅替换选中的一枚，请核对旧设备标识。</p>
      ${eligible.map(x=>button(label(x),"scan:"+x.id,"tw-main")).join("")||"<p>未找到此账号已激活的对应戒指。请联系客服核对设备归属。</p>"}`);
  }
  function scan(id) {
    const s=pendingSwap;
    if(!s||s.owner!==account()||!s.eligible.includes(id)||!own(id))return;
    if(!state.toggles.bluetooth||state.connectionIntro.permission!=="granted")return toast("请先允许蓝牙连接");
    s.old=id;
    s.suffix=crypto.randomUUID().slice(-4).toUpperCase();
    s.next="ring"+s.suffix.toLowerCase();
    modal("扫描新戒指 · 模拟",`<p>旧设备 ${esc(label(own(id)))}。请核对新戒指上的编号再选择。</p>${button("Halo Ring · "+s.suffix,"verify:"+s.next,"tw-main")}<p>已绑定的设备不会列为新戒指。</p>${button("重新扫描","scan:"+id)}`);
  }
  function update(oldId,change) {
    const x=own(oldId),s=pendingSwap,g=G(),replace=change==="swap";
    if(!x||!save()||blocked())return;
    if(replace&&(!s?.verified||s.old!==oldId||s.owner!==account()||state.deviceBindings[s.next]||!replacements().some(c=>c.id===s.ticket)))return toast("售后或设备状态有变化，请从原订单重试。");
    const now=new Date().toISOString();
    const inventory={...state.deviceBindings}, hub=structuredClone(state.deviceHub),d=hub.accounts[account()];
    delete inventory[oldId];
    let next;
    if(replace){
      next={id:s.next,suffix:s.suffix,name:"Halo Ring · "+s.suffix,accountRef:account(),boundAt:now,activatedAt:now,replaces:oldId};
      inventory[next.id]=next;
      d.facts[next.id]={activatedAt:now};
      if(x===current())d.facts[next.id].lastConnectedAt=now;
    }
    const remaining=Object.values(inventory).filter(y=>y.accountRef===account()&&ready(y));
    if(d.selectedId===oldId)d.selectedId=next?.id||remaining[0]?.id||"";
    const changes={deviceBindings:inventory,deviceHub:hub};
    if(state.deviceBinding?.target?.id===oldId)changes.deviceBinding=null;
    if(x===current()){
      const target=next||remaining[0]||null;
      Object.assign(changes,{pairedDevice:target,devicePaired:!!target,deviceStatus:next?"connected":"disconnected",deviceLastSyncedAt:target?facts(target.id).lastSyncedAt||"":""});
    }
    const mode=remaining.length?"active":"unbound-retained";
    if(!remaining.length)Object.assign(changes,{haloContext:"none",haloSource:null});
    if(!write(changes))return toast("未能保存变更，请刷新核对");
    state.membershipHardwareState=mode;
    localStorage.setItem("membershipHardwareState",mode);
    if(g.primary===oldId)g.primary=next?.id||remaining[0]?.id||"";
    if(replace){
      g.links[s.slot]=next.id;g.resolved[s.ticket]=next.id;
      g.history.unshift(label(x)+" → "+label(next)+"，仅替换设备，保留原账号记录。");
      pendingSwap=null;
    }else{
      g.history.unshift(label(x)+(change==="transfer"?" · 已模拟解绑及清除设备端数据，可交接。":" · 已解绑，未清除设备端记录。"));
    }
    if(!save())return;
    close();if(state.current==="DEV-10")render();else go("DEV-10");
    toast(g.history[0]);
  }
  function action(a){
    if(!a.startsWith("gear:"))return false;
    const [,cmd,id]=a.split(":"),x=own(id);
    if(blocked()){toast("请先结束测量、连接或更新操作。");return true;}
    switch(cmd){
      case "list":list();break;
      case "link":link(id);break;
      case "orders":{
        const items=replacements();
        if(!items.length)replace();
        else modal("从换货原单选择",items.map(c=>button(c.order+" · "+c.id,"replace:"+c.id,"tw-main")).join(""));
        break;
      }
      case "lookup":close();api.shop.orders();break;
      case "replace":replace(id);break;
      case "scan":scan(id);break;
      case "verify":{
        const s=pendingSwap;
        if(!s||s.next!==id||s.owner!==account()||!own(s.old))break;
        s.verified=true;
        modal("核对编号",`<p>旧戒指：${esc(label(own(s.old)))}<br>新戒指：Halo Ring · ${s.suffix}</p><p>本人历史、基线、课程与授权记忆保留。不重复发激活奖励，不新增渠道业绩。</p>${button("确认替换","swap:"+s.old,"tw-main")}${button("编号不对，重新扫描","scan:"+s.old)}`);
        break;
      }
      case "swap":update(id,"swap");break;
      case "primary":if(ready(x)){G().primary=id;if(save())list();}break;
      case "auto":G().auto=!G().auto;if(save())list();break;
      case "uncertain":toast("无法确认佩戴的是哪一枚，保持当前连接。");break;
      case "identify":{
        const target=devices().find(r=>ready(r)&&r!==current());
        if(G().auto&&target)action("gear:switch:"+target.id);else toast("暂无其他明确佩戴的已激活戒指。");break;
      }
      case "view":case "switch":
        if(x){close();act("devhome:select:"+id);if(cmd==="switch")act("devhome:reconnect");}break;
      case "add":close();act("devhome:add");break;
      case "transfer":case "remove":
        if(!x)break;
        modal(label(x),`<p>${cmd==="transfer"?"将解除绑定，并模拟清除戒指内原数据。必须等清理成功再交接；亲友需要重新绑定。":"仅解除本账号与此设备的绑定；如准备交给亲友请选择转交。"}未同步的数据可能丢失。</p><p>购买记录归下单人，身体记录保留在原佩戴账号，亲友共享需双方授权。</p>${button("先同步","view:"+id)}${button(cmd==="transfer"?"模拟解绑并清理":"确认解除绑定",(cmd==="transfer"?"clear:":"unbind:")+id,"tw-main")}`);break;
      case "clear":case "unbind":update(id,cmd==="clear"?"transfer":"remove");break;
    }
    return true;
  }
  return {mount,action,replace};
});
