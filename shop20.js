/* R20 · account-local checkout. Prices and allocations are stored as integer fen.
 * No external payment, stock, upload, shipping, or support requests. */
window.R20.use("shop", ({ state, go, render, esc, screen, db, save, modal, close, toast, api, today, act, STUDIO_EVENTS }) => {
  const handoff={
    "01":["从实物商品开始，按品类或生活场景选购。","Q61–62 · 未授权仅展示编辑精选；授权后按绑定情况优先展示日用品或戒指。拒绝项不借套餐重推。","已收货商品可按履约状态查看进度或再购。课程和活动共用动静权益。"],
    "02":["关键词、自然语言、热门及历史联想跨四类查找。","Q63 · 类型、可买、价格排序交叉筛选；无结果只准备 Halo 草稿。","缺货和已预约不进只看可买；清空历史不影响收藏。"],
    "03":["核对商品、规格、优惠、配送和我的体验。","Q64、67–68 · 收藏、购物车或直购；交易争议转客服，不公开反馈。","规格分别校验库存。付费课直购；线下先预约；兑换券独立成单。"],
    "04":["按规格合并购物车，勾选商品并确认数量。","Q33 · 只结算勾选项，直购和兑换不混入购物车。","超库存拦截；可移除、改规格或取消勾选。"],
    "05":["确认分摊、地址、赠课和应付金额，明确提交。","Q27–33 · 先用一张金额券，按允许叠加的商品券后金额限抵积分。","实物需确认地址。已有长期课提醒或减免；套餐按比例冻结到每件。"],
    "06":["在适用的满减券和折扣券间择一。","后台 Q01–10 · 实物兑换券分单。仅整单全退成功后恢复原金额券。","过期、已用、门槛未达、转赠中不可选。"],
    "09":["按原订单确认模拟付款或取消。","Q28 · 付款开通付费课；确认收货发赠课；设备激活发专属课。","支付前复查库存与优惠；同一订单已付款不再扣款。"],
    "10":["按实物、课程、活动、组合、兑换、AI 服务及售后查询。","Q33、94 · 消费者订单与代理账户分开。","无记录不伪造交易。AI 服务无余额或复购入口。"],
    "11":["查看原始金额与履约，按订单行启动独立售后。","Q43–46 · 收货后再分配自用、送人及囤货。实际开始自用才建体验。","购买不算使用；课程无收货要求；AI 服务仅交易凭证和客服。"],
    "12":["选择商品、数量、原因与示例凭证，预览退款及权益变化。","Q69–72 · 仅退款、退货退款或换货；同款同价且有库存才可换。","按件占用，处理中件数不可重复申请；剩余商品继续履约。"],
    "13":["查看审核、寄回、签收、验收及原路退款或换货结果。","Q29–30、69–73、100 · 自寄或按地区上门。验收后发新品，退款成功才撤关联权益。","部分退不返金额券；已转赠兑换券仅恢复领取人原券。换戒需核对新旧设备。"]
  };
  for(const item of window.HALO_V5_PAGES||[]){
    const info=item.id.startsWith("SEL-")&&handoff[item.id.slice(-2)];
    if(info)Object.assign(item,{function:info[0],interaction:info[1],logic:info[2],data:"R21 当前账号 · 目录、购物车、逐件结算快照、订单及独立售后单；共用券包、积分及学习权益。",exception:"缺少上下文时从原入口重新选择。库存、物流、核销和付款均为本地模拟。",rules:info[1],sdk:"真实支付、库存及服务端事务待联调。",owner:"产品、UI、客户端及交易后端"});
  }
  const S = () => db().shop ??= {
    cart: [], orders: [], cases: [], favorites: [], history: [], taken: {},
    product: "ring", variant: 3, qty: 1, query: "", type: "全部", sort: "综合", only: false
  };
  const b = (label, action, cls = "", disabled = false) => `<button type="button" class="${cls}" data-action="shop:${esc(action)}" ${disabled ? "disabled" : ""}>${esc(String(label))}</button>`;
  const row = (...items) => `<div class="s-row">${items.join("")}</div>`;
  const note = t => `<p>${esc(t)}</p>`;
  const box = (title, body) => `<section class="s-group"><h2>${esc(title)}</h2>${body}</section>`;
  const actionBar = (...items) => `<footer>${items.join("")}</footer>`;
  const head = (title, extra = "", back = "previous") => `<header><button aria-label="返回" class="s-back" data-action="${back}">‹</button><h1>${esc(title)}</h1>${extra}</header>`;
  const blank = (message, label = "去甄选", path = "go:SEL-01") => `<section class="s-empty">${note(message)}${b(label,path,"strong")}</section>`;
  const chips = (labels, action, active) => `<div class="s-chips">${labels.map(x => b(x,action+":"+x,x===active?"on":"")).join("")}</div>`;
  const sum = (items, key) => items.reduce((v, x) => v + Number(x[key] || 0), 0);
  const yuan = v => "¥" + (v/100).toFixed(v%100 ? 2 : 0);
  const fresh = prefix => prefix + Date.now().toString(36).toUpperCase() + Math.random().toString(36).slice(2,5).toUpperCase();
  const stamp = () => today()+" "+new Date().toLocaleTimeString("zh-CN",{hour:"2-digit",minute:"2-digit",hour12:false,timeZone:"Asia/Shanghai"});
  const colors = ["白色陶瓷","拉丝K金色","拉丝银","拉丝深玫瑰金"];
  const variant = (label,price,stock,stack=false) => ({label,price:price*100,stock,stack});
  const products = {
    mask: {title:"夜间舒缓眼罩", tags:"睡眠 睡前 放松 遮光 旅行 出差 午休 睡觉 眼罩 日常",
      variants:[variant("柔雾灰 · 轻便款",300,8,true),variant("月白 · 轻便款",300,3,true),variant("柔雾灰 · 标准款",399,6),variant("月白 · 标准款",399,0)],
      use:"睡前调节松紧，轻轻遮住双眼。不要过紧；感到压迫时请取下。", description:"柔软贴面，减少环境光干扰。轻便款适合旅行，标准款适合居家。"},
    ring: {title:"HALORING 智能戒指", tags:"戒指 指环 智能 穿戴 睡眠 运动 日常 记录 睡觉 白色 陶瓷 玫瑰金 拉丝 金色 银色",
      variants:colors.flatMap((c,i)=>Array.from({length:7},(_,j)=>variant(c+" · "+(j+4)+" 号",2990,i===3&&j===6?0:5))),
      use:"请先试戴确认尺码。收到后在设备页配对，按指引佩戴并同步。",description:"白陶瓷配银色钛合金内壳；三款拉丝金属采用内外同色的钛合金，K金色为涂层。"},
    aroma: {title:"空间舒缓香气", tags:"空间 居家 香气 香薰 放松 嗅觉 睡前 日常",
      variants:[variant("雪松 · 30 ml",369,4,true),variant("白茶 · 30 ml",369,2,true)],
      use:"按包装说明少量使用，保持通风。避免接触皮肤与眼睛。",description:"晚间居家香气。使用周期按本人实际频率估算。"},
    skin: {title:"夜间身体护理",tags:"肌肤 身体 护理 睡前 日常",variants:[variant("待补货",169,0)],use:"使用前阅读包装提示。",description:"夜间护理，暂时缺货。"}
  };
  const courses = () => api.life?.list?.() || [];
  const course = id => courses().find(x=>x.id===id);
  const owned = id => !!api.life?.has?.(id);
  const stock = (id,i) => Math.max(0,(products[id]?.variants[i]?.stock||0)-(S().taken[id+"."+i]||0));
  const take = (id,i,n) => S().taken[id+"."+i] = (S().taken[id+"."+i]||0)+n;
  const bundlePrice = () => owned("care") ? 27000 : 33000;
  const events = Object.entries(STUDIO_EVENTS).map(([id,e])=>({id,title:e.title,price:e.price,
    tags:"线下 预约 "+({"yoga-evening":"瑜伽 运动 放松 夜晚","pilates-morning":"运动 普拉提 晨间","breath-night":"呼吸 冥想 睡眠 夜晚 放松"}[id]||"")}));
  function catalog() {
    return [
      ...Object.entries(products).map(([id,p])=>{
        const available=p.variants.filter((v,i)=>stock(id,i)>0);
        return {id,title:p.title,type:"商品",tags:p.tags,amount:(available[0]||p.variants[0]).price,open:!!available.length,
          from:available.some(v=>v.price!==available[0].price),left:p.variants.reduce((n,v,i)=>n+stock(id,i),0)};
      }),
      ...courses().map(c=>({...c,amount:c.price*100,type:"课程",tags:[c.kind,c.validity,c.price?"付费":"免费",c.id==="movement"?"运动 拉伸":"睡前 睡眠 放松 夜间"].join(" "),open:true})),
      ...events.map(e=>({...e,type:"活动",amount:e.price*100,open:!state.studioRecords?.[e.id]?.booked&&STUDIO_EVENTS[e.id].seats>0&&Date.parse(STUDIO_EVENTS[e.id].startsAt)>Date.now()})),
      {id:"bundle",type:"组合",title:"睡前放松组合",tags:"套餐 睡眠 睡前 放松 眼罩 课程",amount:bundlePrice(),open:!!stock("mask",0)}
    ];
  }
  const rejected = id => [id,...(id==="bundle"?["mask","care"]:[])].some(x=>(db().blocked||[]).includes(x)&&(!db().hideUntil?.[x]||today()<db().hideUntil[x]));
  const favorite = id => S().favorites.includes(id) || !!(course(id)&&api.life?.favorite?.(id));
  const price = item => item.type==="课程" && item.amount && owned(item.id) ? "已开通" : !item.open ? (item.type==="活动"?(state.studioRecords?.[item.id]?.booked?"已预约":"不可报名"):"暂时缺货") : item.amount ? yuan(item.amount)+(item.from?" 起":"") : "免费";
  function art(id) {
    if(id==="ring") return '<img src="assets/select-ring-hero-v1.png" alt="白色陶瓷款示意">';
    if(["yoga-evening","pilates-morning","movement"].includes(id)) return `<img src="assets/studio-${id==="pilates-morning"?"pilates":"yoga"}-v1.png" alt="">`;
    return `<span class="s-ill ${id==="bundle"?"mask":products[id]?id:"audio"}" aria-hidden="true"><i></i></span>`;
  }
  const tiles = items => `<div class="s-tiles">${items.map(item=>`<button data-action="shop:show:${esc(item.id)}"><span class="s-image">${art(item.id)}</span><span class="s-meta">${item.type}${favorite(item.id)?" · 已收藏":""}</span><strong>${esc(item.title)}</strong><span>${price(item)}</span></button>`).join("")}</div>`;
  function home() {
    const root=screen.querySelector(".sel18"), search=root?.querySelector(".sel18-search");
    if(!root||!search) return;
    const bag=root.querySelector('[data-action="go:SEL-04"]'), count=sum(S().cart,"qty");
    bag.setAttribute("aria-label","购物车，"+count+" 件商品");
    bag.querySelector("span b")?.remove();
    if(count) bag.querySelector("span").insertAdjacentHTML("beforeend",`<b class="select-cart-count">${count}</b>`);
    search.lastChild.textContent="搜索商品、课程、活动和组合";
    search.setAttribute("aria-label",search.lastChild.textContent);
    search.dataset.action="shop:search";

    const picks=catalog().filter(item=>item.open&&!rejected(item.id));
    const goods=picks.filter(item=>item.type==="商品");
    const authorized=!!(state.signedIn&&db().personalized);
    const bound=authorized&&Object.values(state.deviceBindings||{}).some(d=>d?.id&&d.accountRef===state.authPhone);
    const bought=new Set(authorized?S().orders.flatMap(o=>o.confirmed&&o.received&&!o.cancelled&&o.type!=="兑换"?
      o.lines.filter(x=>x.physical&&free(x).length).map(x=>x.id):[]):[]);
    const daily=goods.filter(x=>x.id!=="ring");
    const repeat=daily.filter(x=>bought.has(x.id));
    const featured=(authorized&&(bound?
      repeat[0]||daily.find(x=>favorite(x.id))||daily.find(x=>x.id==="aroma")||daily[0]:
      goods.find(x=>x.id==="ring")))||goods[0];
    const shelf=root.querySelector(".sel18-shelf"), hero=root.querySelector(".sel18-feature");
    const stockText=item=>item.id==="ring"?"有货":"库存 "+item.left+" 件";
    const line=item=>`<strong>${esc(item.title)}</strong><span class="s-ticket"><b>${price(item)}</b><small>${stockText(item)}</small></span>`;
    if(featured){
      const reason=!authorized?"编辑精选":!bound&&featured.id==="ring"?"初次选戒":bound&&bought.has(featured.id)?"再次选购":bound&&favorite(featured.id)?"来自收藏":"日常精选";
      hero.outerHTML=`<button class="s-hero" data-action="shop:show:${featured.id}"><span class="s-hero-copy"><small>${reason} ›</small>${line(featured)}</span><span class="s20 s-hero-art">${art(featured.id)}</span></button>`;
    }else hero.remove();
    const others=goods.filter(x=>x!==featured);
    const upcoming=picks.find(i=>i.type==="活动"), bundle=picks.find(x=>x.id==="bundle");
    const coursePick=(authorized&&picks.find(x=>x.type==="课程"&&x.amount&&owned(x.id)))||picks.find(x=>x.type==="课程");
    const rec=authorized&&recommend();
    const info=item=>`<button class="s-pair" data-action="shop:show:${item.id}"><span class="s-thumb">${art(item.id)}</span><span>${esc(item.title)}<small>${item.type==="商品"?stockText(item):item.type==="组合"?"轻便眼罩与系列课":esc(item.kind)}</small></span><b>${price(item)} ›</b></button>`;
    shelf.innerHTML=`<div class="s20 s-home">
      ${chips(["穿戴","睡眠","嗅觉","肌肤"],"category")}
      ${row("<h2>甄选好物</h2>",b("全部商品 ›","search:商品","link"))}
      ${others.length?`<div class="s-goods">${others.map(item=>`<button data-action="shop:show:${item.id}"><span class="s-image">${art(item.id)}</span>${line(item)}</button>`).join("")}</div>`:featured?"":note("暂无推荐商品。仍可按品类查找。")}
      ${row(b("我的收藏 ›","favorites","link"),featured?b("调整偏好","pref:"+featured.id,"link"):'<button class="link" data-action="core:preferences">推荐设置</button>')}
      ${rec?row(note(rec.title+" · "+rec.reason),b("查看进度 ›",rec.action.slice(5),"link")):""}
      ${repeat.length?box("再次购买",repeat.map(info).join("")):""}
      ${box("生活场景",chips(["睡前放松","运动","旅行","日常"],"category"))}
      ${bundle?box("组合选购",info(bundle)):""}
      ${row(b("更多商品 ›","search:商品","link"),b("购物车 ›","go:SEL-04","link"))}
      ${upcoming?`<button class="s-campaign" data-action="shop:show:${upcoming.id}"><span>品牌活动 · 线下体验</span><strong>${esc(upcoming.title)} ›</strong></button>`:""}
      ${box("课程与活动",(coursePick?info(coursePick):"")+row(b("全部课程 ›","search:课程","link"),b("线下活动 ›","search:活动","link")))}
      ${row(b("问 Halo","ask","link"),b("联系客服","support","link"))}
      ${note("本地演示 · 库存、优惠及非戒指价格均为示例。")}
    </div>`;
  }
  const clean = t => t.toLowerCase().replace(/[\s，。？！.,!?]/g,"");
  function matches(item,q) {
    const text=clean(item.title+item.type+item.tags), key=clean(q);
    if(!key||text.includes(key)) return true;
    const terms=key.replace(/请|帮我|我想|想要|适合|有没有|推荐|找找|找一|一款|一个|一个人|可以|买|用的|的|一下|有吗|给我|比较|时候|一些|什么|能|让我/g,"")
      .replace(/睡不着|助眠|入睡|失眠/g,"睡眠").replace(/放松一下/g,"放松");
    if(terms&&text.includes(terms)) return true;
    if(terms.endsWith("课程")&&item.type!=="课程")return false;
    const parts=terms.match(/免费|付费|课程|活动|套餐|组合|穿戴|商品|戒指|睡眠|睡前|香薰|放松|遮光|瑜伽|眼罩|线下|运动|旅行|肌肤|嗅觉|日常|睡觉|香气|普拉提|呼吸|冥想/g);
    if(parts?.length===1&&["商品","课程","活动","套餐","组合"].includes(parts[0])&&terms!==parts[0])return false;
    return !!parts&&parts.every(x=>text.includes(x));
  }
  function results() {
    const s=S(), q=s.query, items=catalog().filter(item=>(s.type==="全部"||s.type==="收藏"&&favorite(item.id)||s.type===item.type)&&(!s.only||item.open)&&matches(item,q));
    if(s.sort!=="综合") items.sort((a,b)=>(a.amount-b.amount)*(s.sort==="低价优先"?1:-1));
    return `${q?row(...items.slice(0,2).map(i=>b(i.title,"suggest:"+i.id,"link"))):""}
      ${chips(["全部","商品","课程","活动","组合","收藏"],"type",s.type)}
      ${chips(["综合","低价优先","高价优先"],"sort",s.sort)}
      ${row(b(s.only?"✓ 只看可买":"只看可买","only",s.only?"on":""),note(items.length+" 项"))}
      ${items.length?tiles(items):blank(s.type==="收藏"?"没有符合条件的收藏。":"没有匹配项。可换个关键词，或先把问题带给 Halo。","问 Halo · 先看草稿","askSearch")+b("清空筛选","reset","link")}`;
  }
  function searchPage() {
    const s=S();
    return head("搜索与分类",b("购物车","go:SEL-04","link"))+`<div class="s-search"><input type="search" id="s20-query" placeholder="试试“我想找睡前放松的课程”" aria-label="搜索商品、课程、活动和组合" maxlength="60" value="${esc(s.query)}">${b("搜索","submit","strong")}</div>
    ${!s.query&&s.history.length?row("搜索历史",b("清空","clear","link"))+`<div class="s-chips">${s.history.map((q,i)=>b(q,"history:"+i)).join("")}</div>`:""}
    ${!s.query?row("热门搜索")+chips(["戒指","睡前放松","运动","香薰"],"find"):""}
    <div id="s20-results">${results()}</div>`;
  }
  function remember() {
    const s=S(), q=s.query.trim();
    if(q) s.history=[q,...s.history.filter(x=>x!==q)].slice(0,6);
  }
  function search(t="全部",q="") {
    Object.assign(S(),{type:t,query:q,only:false,sort:"综合"});
    save(); state.current==="SEL-02"?render():go("SEL-02");
  }
  function product(id="ring",couponId="") {
    if(!products[id]&&id!=="bundle") return toast("这件商品暂时不能打开");
    const i=id==="ring"&&stock("ring",3)?3:products[id]?.variants.findIndex((v,k)=>stock(id,k)>0);
    Object.assign(S(),{product:id,variant:i>=0?i:0,qty:1,promo:couponId,edit:null});
    save(); go("SEL-03"); screen.scrollTop=0;
  }
  const wallet = () => api.mine?.coupons?.()||[];
  const valid = c => c?.status==="available"&&c.expires>=today();
  const coupon = cid => wallet().find(c=>c.id===cid);
  function redeem(cid) {
    const c=coupon(cid);
    if(!valid(c)||c.type!=="product") return toast("请重新选择可用的实物兑换券");
    product(c.product||"mask",cid);
  }
  const step = (a,v,max) => `<div class="s-step">${b("−",a+":-1","",v<=1)}<strong>${v}</strong>${b("＋",a+":1","",v>=max)}</div>`;
  function pdp() {
    const s=S(), bundle=s.product==="bundle", id=bundle?"mask":s.product, p=products[id], v=p.variants[s.variant];
    const left=stock(id,s.variant), c=coupon(s.promo), redemption=c?.type==="product";
    const title=bundle?"睡前放松组合":p.title, amount=bundle?bundlePrice():v.price;
    const offers=wallet().filter(x=>valid(x)&&["money","discount"].includes(x.type));
    const sizes=id==="ring"?`<div class="s-chips">${colors.map((t,i)=>b(t,"variant:"+(7*i+s.variant%7),Math.floor(s.variant/7)===i?"on":"")).join("")}</div>
      <div class="s-chips">${Array.from({length:7},(_,i)=>{const k=Math.floor(s.variant/7)*7+i;return b((i+4)+" 号"+(!stock(id,k)?" 缺货":""),"variant:"+k,s.variant===k?"on":"");}).join("")}</div>`
      : `<div class="s-chips">${p.variants.map((x,i)=>b(x.label+(!stock(id,i)?" 缺货":""),"variant:"+i,s.variant===i?"on":"")).join("")}</div>`;
    return head(bundle?"组合详情":"商品详情",b("购物车 "+sum(s.cart,"qty"),"go:SEL-04","link"))+
      `<div class="s-photo">${art(id)}</div>${row(`<h2>${title}</h2>`,b(favorite(s.product)?"已收藏":"收藏","favorite","link"))}
      <strong class="s-price">${redemption?"凭券兑换":yuan(amount)}</strong>${note(redemption?c.title+" · 限兑一件，独立订单，免运费。":offers.map(x=>x.title).join(" / ")||"暂无可用金额券")}
      ${bundle?box("组合分摊 · 示例",note(owned("care")?"已拥有系列课，自动减免 ¥60。仅结算眼罩，不重复开通。":"含轻便眼罩和「"+(course("care")?.title||"系列课")+"」。按单卖价比例分摊，结算时列明。付款开课，退回眼罩不撤销付费课。")):
        box("选择规格",sizes+row("库存 "+left+" 件",redemption?"1 件":step("qty",s.qty,left)))}
      ${note("示例履约 · 现货预计两日内发出，免运费。标准退换可在订单内申请。")}
      ${db().personalized&&!rejected(s.product)?row(note(favorite(s.product)?"你曾收藏这件商品。":"本期编辑精选，未依据健康记录推荐。"),b("调整偏好","pref:"+s.product,"link")):""}
      ${box("详情与使用",note(p.description)+note(p.use)+row(b("问 Halo","ask:"+id,"link"),b("联系客服","support","link")))}
      ${box("本人的体验",api.life?.used?.(id)?b("查看这件商品的体验","experience:"+id,"link"):note("还没有使用记录。购买不会自动开始跟踪。"))}
      ${!bundle&&!rejected("bundle")&&stock("mask",0)?box("搭配",b("轻便眼罩与系列课 · 查看组合","show:bundle","link")):""}
      ${actionBar(...(s.edit!==null&&s.edit!==undefined?[b("保存购物车规格","saveCart","strong",left<s.qty)]:[
        !redemption&&!bundle?b("加入购物车","add"):"",
        b(!left?"暂时缺货":redemption?"确认规格":bundle?"按组合结算":"直接购买","direct","strong",left<s.qty)]))}`;
  }
  function line(id,i,n) {
    const v=products[id].variants[i];
    return {id,i,qty:n,price:v.price,title:products[id].title,spec:v.label,physical:true,stack:v.stack,selected:true};
  }
  const digital = c => ({id:c.id,title:c.title,qty:1,price:Math.round(c.price*100),spec:c.validity||"长期",physical:false});
  function add(edit) {
    const s=S(), item=line(s.product,s.variant,s.qty), next=s.cart.filter((_,k)=>!edit||k!==s.edit);
    const same=next.find(x=>x.id===item.id&&x.i===item.i);
    if((same?.qty||0)+item.qty>stock(item.id,item.i)) return toast("超过当前库存，请调整数量");
    if(same){same.qty+=item.qty; same.selected=true;} else next.push(item);
    s.cart=next; s.edit=null; save();
    if(edit) go("SEL-04"); else {render();toast("已加入购物车");}
  }
  const summaryLine = x => `<div class="s-line"><span class="s-thumb">${art(x.id)}</span><div><strong>${esc(x.title)}</strong>${note(x.spec+" × "+x.qty)}</div><span>${yuan(x.price*x.qty)}</span></div>`;
  const enough = x => !x.physical||stock(x.id,x.i)>=x.qty;
  function cart() {
    const s=S(), chosen=s.cart.filter(x=>x.selected);
    return head("购物车")+(!s.cart.length?blank("还没有挑选商品。"):s.cart.map((x,k)=>box(enough(x)?"库存 "+stock(x.id,x.i)+" 件":"库存不足，请修改",summaryLine(x)+row(
      b(x.selected?"✓ 已选":"选中","check:"+k,x.selected?"on":""),b("规格","edit:"+k,"link"),step("count:"+k,x.qty,stock(x.id,x.i)),b("移除","remove:"+k,"link")
    ))).join("")+actionBar(`<strong>${yuan(chosen.reduce((t,x)=>t+x.qty*x.price,0))}</strong>`,b("去结算 · "+sum(chosen,"qty")+" 件","cart","strong",!chosen.length||!chosen.every(enough))));
  }
  function checkout(lines,type,code="",fromCart=false) {
    if(!lines.length||!lines.every(enough)) return toast("库存已变更，请重新选择");
    S().draft={lines:structuredClone(lines),type,code,fromCart,points:false,nonce:fresh("SO"),gift:"movement"};
    save();go("SEL-05");
  }
  function buyCourse(c) {
    const info=course(c.id);
    if(!info||!info.price||owned(c.id)) return toast("请在课程页查看已有权益");
    checkout([digital(info)],"课程");
  }
  function direct(){
    const s=S(), bundle=s.product==="bundle";
    if(bundle) return checkout([line("mask",0,1),...(owned("care")?[]:[digital(course("care"))])],"组合",s.promo);
    return checkout([line(s.product,s.variant,s.qty)],coupon(s.promo)?.type==="product"?"兑换":"实物",s.promo);
  }
  // Cumulative rounding keeps the last penny in the order, never in the current catalogue.
  function allocate(total,weights) {
    const base=weights.reduce((a,b)=>a+b,0);
    let accrued=0,paid=0;
    return weights.map(w=>{
      accrued+=w;
      const through=base?Math.round(total*accrued/base):0;
      const piece=through-paid; paid=through; return piece;
    });
  }
  function quote(d) {
    const units=d.lines.flatMap((x,k)=>Array.from({length:x.qty},()=>({k,list:x.price})));
    const base=d.type==="组合"?bundlePrice():sum(units,"list");
    const shares=allocate(base,units.map(u=>u.list)), c=coupon(d.code), exchange=d.type==="兑换";
    let error="";
    if(!d.lines.every(enough)) error="库存变化，请返回重新选择。";
    if(d.lines.some(x=>!x.physical&&owned(x.id))) error="你已拥有这门课。请返回详情，更新权益与价格。";
    if(d.code&&(!valid(c)|| (exchange?c.type!=="product"||d.lines[0].id!==(c.product||"mask"):!["money","discount"].includes(c.type)))) error="该券已不可用，请重新选择。";
    if(exchange&&(!c||units.length!==1)) error="实物兑换请从券包重新发起。";
    if(c&&!exchange&&base<(c.threshold||0)*100) error="适用商品未满 "+yuan(c.threshold*100);
    const reduction=error||!c?0:exchange?base:c.type==="discount"?Math.round(base*(1-c.rate)):Math.min(base,c.amount*100);
    const offs=allocate(reduction,shares);
    const eligible=shares.map((v,i)=>!exchange&&(!c||d.lines[units[i].k].stack)?v-offs[i]:0);
    const max=Math.min(Math.floor(eligible.reduce((a,b)=>a+b,0)*30/100),Math.max(0,api.mine.points()));
    const points=d.points?max:0, parts=allocate(points,eligible);
    units.forEach((u,i)=>Object.assign(u,{share:shares[i],off:offs[i],points:parts[i],paid:shares[i]-offs[i]-parts[i]}));
    const lines=d.lines.map((x,k)=>({...x,units:units.filter(u=>u.k===k)}));
    return {base,reduction,points,max,paid:sum(units,"paid"),lines,error,couponTitle:c?.title||""};
  }
  const address = () => window.HALO_COMMERCIAL_EXTENSION.state.selectedAddressSnapshot;
  const totals = q => `<div class="s-summary">${row("商品合计",yuan(q.base))}${row("优惠券","−"+yuan(q.reduction))}${row("积分抵扣","−"+yuan(q.points))}${row("<strong>实际支付</strong>",`<strong>${yuan(q.paid)}</strong>`)}</div>`;
  const giftable = d => d.type==="实物"&&d.lines.some(x=>x.id==="mask");
  function confirm() {
    const d=S().draft;
    if(!d) return head("确认订单")+blank("还没有待结算的商品。");
    const q=quote(d), addressNeeded=d.lines.some(x=>x.physical), a=address(), exchange=d.type==="兑换";
    const choices=["movement","care"].filter(id=>!owned(id));
    if(giftable(d)&&!choices.includes(d.gift)) d.gift=choices[0]||"";
    return head("确认订单")+note(d.type+" · 本地演示，不会真实支付或发货")+
      (addressNeeded?box("收货地址",row(note(a?[a.name,a.phone,a.detail].join(" · "):"请选择地址，或使用演示地址。"),b(a?"更换":"选择地址","go:SEL-07","link"))+
        (!a?b("使用演示地址","demoAddress","link"):"")+note("普通快递 · 免运费")):note("在线权益，付款后开通，无需收货地址。"))+
      box(d.type==="组合"?"套餐按单卖价比例分摊":"核对明细",q.lines.map(x=>summaryLine(x)+note("分摊 "+yuan(sum(x.units,"share"))+" · 优惠后实付 "+yuan(sum(x.units,"paid")))).join("")+
        note("下单时冻结每件商品金额，部分退款不重算剩余商品。"))+
      (giftable(d)?box("收货后赠课",note(choices.length<2?"已有课程不重复发放，可选未拥有的赠课。":"每单任选一课。收货后开通，退完眼罩后撤回本单赠课。")+
        row(...choices.map(id=>b(course(id).title,"gift:"+id,d.gift===id?"on":"")))):"")+
      (d.type==="课程"&&d.lines[0].id==="care"?note("本期系列课示例赠眼罩兑换券一张。原课退款将撤销未用券；已兑换或转赠需联系客服处理。"):"")+
      (q.lines.some(x=>x.id==="ring")?note("激活专属课在确认设备激活后开放，不重复发放长期权益。"):"")+
      box("优惠方式",exchange?note(q.couponTitle+" · 独立兑换，不参与其他优惠。"):
        row(b(q.couponTitle||"选择优惠券","go:SEL-06","link"),"最多一张")+
        row("Halo Points",b(d.points?"✓ 使用 "+q.points+" 分":"使用积分","points",d.points?"on":"",!q.max&&!d.points))+
        note("100 分抵 ¥1。先券后积分；默认不叠加，轻便眼罩与香气示例可叠加。最多抵合格商品券后金额的 30%，本单可抵 "+yuan(q.max)+"。"))+
      totals(q)+(q.error?note(q.error):"")+
      actionBar(b(exchange?"确认兑换":"提交订单 · "+yuan(q.paid),"place:"+d.nonce,"strong",!!q.error||addressNeeded&&!a));
  }
  function coupons() {
    const d=S().draft;
    if(!d||d.type==="兑换") return head("优惠券")+blank("暂无可选优惠。");
    return head("优惠券")+note("满减和折扣择一，门槛只计算适用商品。")+b("不使用优惠券","code","link")+
      wallet().filter(c=>["money","discount"].includes(c.type)).map(c=>{
        const q=quote({...d,code:c.id});
        return box(c.title,note(c.expires+" 到期 · "+(q.error||"可省 "+yuan(q.reduction)))+b(d.code===c.id?"已选":"使用这张券","code:"+c.id,"",!!q.error));
      }).join("");
  }
  function place(nonce) {
    const s=S(), d=s.draft;
    if(!d||d.nonce!==nonce||s.orders.some(o=>o.id===nonce)) return;
    const q=quote(d), delivery=q.lines.some(x=>x.physical);
    if(q.error||delivery&&!address()) return toast(q.error||"请选择地址");
    const o={...d,...q,id:nonce,time:stamp(),delivery,address:delivery?{...address()}:null,gift:giftable(d)?d.gift:null};
    s.orders.unshift(o);s.current=o.id;s.draft=null;
    if(!save()) return;
    go("SEL-09");
  }
  const current = () => S().orders.find(x=>x.id===S().current);
  const closed = o => o.lines.every(x=>x.units.every(u=>u.refunded));
  const orderStatus = o => o.cancelled?"已取消":!o.confirmed?"待支付":closed(o)?"已退款":o.received?"已收货":o.shipped?"运输中":o.delivery?"待发货":"已开通";
  function pay(id) {
    const s=S(),o=current();
    if(!o||id!==o.id||o.confirmed||o.cancelled||!save()) return;
    const q=quote({...o,points:!!o.points});
    if(q.error||q.paid!==o.paid||q.points!==o.points) return toast(q.error||"优惠或权益已变化，请取消后重新下单。");
    if(o.code&&!api.mine.use(o.code,id)) return toast("该券不可用，请核对后重新下单");
    if(o.points&&!api.mine.adjust(-o.points,id)){
      if(o.code) api.mine.refund(o.code,id);
      save();return toast("积分未能扣除，请核对。");
    }
    o.confirmed=stamp();
    if(o.type==="课程"&&o.lines[0].id==="care")o.bonus=api.mine.issue("mask",o.id);
    for(const x of o.lines) {
      if(x.physical) take(x.id,x.i,x.qty);
      else api.life.grant(x.id,id,o.type==="组合"?"套餐购买":"单独购买");
    }
    if(o.fromCart) s.cart=s.cart.filter(x=>!o.lines.some(y=>y.id===x.id&&y.i===x.i&&y.qty===x.qty));
    if(save()) render();
  }
  function payment() {
    const o=current();
    if(!o) return head("支付结果")+blank("请从订单查看支付进度。","我的订单","go:SEL-10");
    return head("订单支付","","shop:go:SEL-10")+box(o.cancelled?"已取消":o.confirmed?"兑换"===o.type?"兑换成功":"支付成功":"等待确认",
      note(o.id+" · "+o.type)+totals(o)+note(o.confirmed?"已记录模拟回执。"+(o.delivery?"收货后再选择如何使用。":"课程已开通。"):"仅模拟支付，不会扣款。"))+
      (o.cancelled||o.confirmed?row(b("我的订单","go:SEL-10"),b("查看订单","detail:"+o.id,"strong")):
      actionBar(b("取消订单","cancel:"+o.id),b(o.type==="兑换"?"确认核销":"确认模拟支付","pay:"+o.id,"strong")));
  }
  function logCourse({id,title,points,source}){
    if(!source||S().orders.some(x=>x.id===source)) return;
    S().orders.unshift({id:source,type:"积分课",confirmed:stamp(),time:stamp(),title,course:id,points,paid:0,lines:[]});
    save();
  }
  const receipts = () => api.halo?.receipts?.()||[];
  const casesOf = o => S().cases.filter(c=>c.order===o.id);
  function orders() {
    const s=S(), filter=s.filter||"全部";
    const list=[
      ...s.orders.map(o=>({type:o.type,title:o.title||o.lines.map(x=>x.title).join(" + "),status:o.type==="积分课"?"已兑换":orderStatus(o),amount:o.type==="积分课"?o.points+" 分":yuan(o.paid),time:o.time,action:"detail:"+o.id,cases:casesOf(o)})),
      ...receipts().map(x=>({type:"AI 服务",title:x.name,time:x.time,status:x.credited?"已到账":"已支付 · 待到账",amount:yuan(x.amount*100),action:"detail:"+x.id})),
      ...Object.entries(state.studioRecords||{}).filter(([,r])=>r.booked&&r.bookingId&&r.accountRef===String(state.authPhone||state.authForm?.phone||"local-demo")).map(([id,r])=>({type:"活动",title:r.eventSnapshot.title,time:r.eventSnapshot.date,status:({refunded:"已退款",cancelled:"已取消",submitted:"取消处理中"})[r.refundStatus]||(r.sessionDone?"已结束":r.paid?"预约成功":"待支付"),amount:yuan(r.dueAmount*100),action:"booking:"+id}))
    ].filter(x=>filter==="全部"||filter===x.type||filter===x.status||filter==="售后"&&x.cases?.length);
    return head("我的订单")+chips(["全部","实物","课程","活动","组合","兑换","积分课","AI 服务","待支付","售后"],"filter",filter)+
      (list.map(o=>box(o.title,note([o.type,o.time,o.status].join(" · "))+row(`<strong>${esc(o.amount)}</strong>`,b("订单详情 ›",o.action,"link"))+
        (o.cases||[]).map(c=>b(c.type+" · "+c.status,"progress:"+c.id,"link")).join(""))).join("")||blank("暂无"+(filter==="全部"?"":filter)+"订单。"));
  }
  function detail(id) {
    S().current=id;save();go("SEL-11");
  }
  function activate(id) {
    const o=S().orders.find(v=>v.id===id&&v.received&&!v.activated&&v.lines.some(x=>x.id==="ring"&&x.units.some(u=>!u.refunded)));
    if(!o) return;
    o.activated=true;
    api.life.grant("care",o.id+"-ring","戒指激活专属");
    save();
  }
  const free = x => x.units.filter(u=>!u.refunded&&!u.pending);
  function readOrder() {
    const o=current(), id=S().current;
    const header=head("订单详情","","shop:go:SEL-10");
    if(receipts().some(x=>x.id===id)) return header+api.halo.receipt(id);
    if(!o) return header+blank("请先选择订单。","查看我的订单","go:SEL-10");
    if(o.type==="积分课") return header+box(o.title,note(o.time+" · 已兑换 · "+o.points+" Halo Points")+b("打开课程","show:"+o.course,"strong")+b("联系客服","support","link"));
    return header+box(orderStatus(o),note(o.type+" · "+o.id)+note(o.time)+
      (o.delivery?note(o.address.detail)+(o.shipped?note("模拟快递 · "+o.id+" · "+(o.received?"已签收":"运输中")):""):"")+
      (!o.confirmed&&!o.cancelled?b("继续支付","resume","strong"):
        o.confirmed&&o.delivery&&!closed(o)&&!o.received?b(o.shipped?"确认收货":"模拟发货","ship:"+o.id,"strong",!o.lines.some(x=>x.physical&&free(x).length)):""))+
      o.lines.map((x,k)=>box(x.physical?"实物":"课程",summaryLine(x)+note("原分摊 "+yuan(sum(x.units,"share"))+" · 现金 "+yuan(sum(x.units,"paid"))+" · 积分 "+sum(x.units,"points"))+
        (o.confirmed?lineInfo(o,x,k):""))).join("")+
      box("下单金额",totals(o)+note(o.couponTitle||"未使用优惠券")+(o.bonus?b("系列课赠眼罩券 · 查看券包","go:MY-02","link"):""))+
      casesOf(o).map(c=>row(note(c.type),b(c.status+" ›","progress:"+c.id,"link"))).join("")+
      row(b("联系客服","support","link"),b("我的订单","go:SEL-10","link"));
  }
  function lineInfo(o,x,k) {
    const qty=free(x).length, remaining=x.units.filter(u=>!u.refunded).length;
    let html=note("可申请 "+qty+" 件 · 处理中 "+(remaining-qty)+" 件 · 已退 "+(x.qty-remaining)+" 件");
    if(o.received&&x.physical&&remaining){
      for(const u of x.units.filter(u=>!u.refunded&&u.replacement!==undefined))html+=note("已换为 "+products[x.id].variants[u.replacement].label);
      const gift=x.id==="mask"?o.gift:x.id==="ring"&&o.activated?"care":null;
      if(gift) html+=b("赠课 · "+course(gift).title,"show:"+gift,"link");
      if(x.id==="ring"&&!o.activated) html+=b("前往设备激活专属课","go:DEV-10","link");
      const counts={};
      for(const u of x.units.filter(u=>!u.refunded)) counts[u.purpose||"未分配"]=(counts[u.purpose||"未分配"]||0)+1;
      html+=note(Object.entries(counts).map(([key,v])=>key+" "+v+" 件").join(" · "))+row(b("自用或送人","purpose:"+k,"link"),b("使用指导","show:"+x.id,"link"));
      if(api.life.used(x.id)) html+=b("查看体验与余量","experience:"+x.id,"link");
    }else if(!x.physical&&remaining) html+=b("打开课程","show:"+x.id,"link");
    if(qty) html+=row(b("申请售后","apply:"+k),x.physical&&o.received&&o.type!=="兑换"?b("再次购买","show:"+x.id,"link"):"");
    return html;
  }
  function purpose(k) {
    const o=current(),x=o?.lines[k];
    if(!o?.received||!x?.physical) return;
    const available=free(x).filter(u=>u.purpose!=="已开始自用");
    if(!available.length) return toast("暂无可重新分配的商品");
    modal("收货后的安排",`<div class="s20">${note("本次可安排 "+available.length+" 件。买下或囤货不代表已经开始使用。")}
      <label>送给亲友的件数<input type="number" id="s20-given" min="0" max="${available.length}" value="${available.filter(u=>u.purpose==="送人").length}"></label>
      ${note("剩下的可以自用或囤货；亲友不会共享你的健康记录。")}
      ${b("全部送人","plan:"+k+":all")}${b("其余先囤货","plan:"+k+":stock")}${b("其余开始自用","plan:"+k+":start","strong")}</div>`);
  }
  function plan(k,how) {
    const x=current().lines[k], units=free(x).filter(u=>u.purpose!=="已开始自用");
    const n=how==="all"?units.length:document.querySelector("#s20-given").valueAsNumber;
    if(!Number.isInteger(n)||n<0||n>units.length) return toast("请填写有效的送人件数");
    units.forEach((u,i)=>u.purpose=i<n?"送人":"囤货");
    if(!save()) return;
    close();render();
    if(how==="start"&&n<units.length) api.life.start({id:x.id,title:x.title,type:"商品",qty:units.length-n,onStarted(){
      units.slice(n).forEach(u=>u.purpose="已开始自用");save();render();
    }});
  }
  const eligibleTypes = (o,x) => !x.physical||!o.shipped?["仅退款"]:o.received?["退货退款","换货"]:["退货退款"];
  function apply(k) {
    const o=current(), x=o?.lines[k];
    if(!o?.confirmed||!x||!free(x).length) return toast("这件商品已处理或正在售后中");
    S().request={order:o.id,k:+k,qty:1,type:eligibleTypes(o,x)[0],reason:"",target:-1,id:fresh("AS")};
    save();go("SEL-12");
  }
  const targetOK = (x,r,i) => products[x.id]?.variants[i]?.price===x.price&&stock(x.id,i)>=r.qty;
  function preview(o,x,r) {
    const pieces=free(x).slice(0,r.qty), exchange=r.type==="换货";
    const returnsAll=o.lines.reduce((a,l)=>a+l.units.filter(u=>!u.refunded).length,0)===r.qty;
    const lastProduct=o.lines.filter(l=>l.id===x.id).reduce((a,l)=>a+l.units.filter(u=>!u.refunded).length,0)===r.qty;
    const revoke=!x.physical?x.title:lastProduct&&x.id==="mask"&&o.gift?course(o.gift).title:lastProduct&&x.id==="ring"&&o.activated?course("care").title:null;
    const impact=exchange?"不退款，保留课程、积分和原有权益。":
      (revoke?"退款成功后仅移除本单「"+revoke+"」权益。其他来源有效时可继续学习，进度保留。":"申请中不撤权，其他商品照常履约。")+
      (o.bonus?"关联赠券成功退款后撤回；若已使用或转赠，需客服人工处理。":"")+
      (o.code?o.type==="兑换"?"验收后按来源处理：已转赠只恢复领取人原券，不可再赠；未转赠按来源退分或恢复原券。":returnsAll?"全退成功后恢复原券，不延长有效期。":"部分退款不返券、不重算满减。":"");
    return {indexes:pieces.map(u=>x.units.indexOf(u)),cash:exchange?0:sum(pieces,"paid"),points:exchange?0:sum(pieces,"points"),impact};
  }
  function applyForm() {
    const o=current(),r=S().request,x=o?.lines[r?.k];
    if(!x||r.order!==o.id||!free(x).length) return head("申请售后")+blank("请从订单选择可售后的商品。","我的订单","go:SEL-10");
    const p=preview(o,x,r), exchange=r.type==="换货";
    return head("申请售后")+summaryLine(x)+(exchange&&x.id==="ring"?note("每笔换戒对应一枚戒指。如需更换多枚，请分别申请。"):row("申请数量",step("afterQty",r.qty,free(x).length)))+
      chips(eligibleTypes(o,x),"mode",r.type)+
      (exchange?box("换成哪种规格",note("仅同款同价且库存充足可选。差价请退购或联系客服。")+
       `<div class="s-chips">${products[x.id].variants.map((v,i)=>b(v.label+(v.price!==x.price?" · 差价":stock(x.id,i)<r.qty?" · 缺货":""),"target:"+i,r.target===i?"on":"",!targetOK(x,r,i))).join("")}</div>`):"")+
      box("申请原因",chips(["规格不合适","质量问题","发错商品","其他"],"reason",r.reason)+
        `<label>补充说明<textarea maxlength="200" id="s20-description">${esc(r.description||"")}</textarea></label>`+
        b(r.proof?"已附凭证 · 点击移除":"添加凭证（示例图片）","proof","link")+(r.proof?`<div class="s-thumb">${art(x.id)}</div>`:""))+
      box("预计退款与权益变化",row(yuan(p.cash),p.points+" Halo Points")+note(p.impact))+
      row(b("特殊问题联系客服","support","link"))+
      actionBar(b("提交申请","submitAfter:"+r.id,"strong",!r.reason||exchange&&!targetOK(x,r,r.target)));
  }
  function submitAfter(id){
    const s=S(),o=current(),r=s.request,x=o?.lines[r?.k];
    if(!x||!r.reason||r.id!==id||r.order!==o.id||!r.qty||r.qty>free(x).length||!eligibleTypes(o,x).includes(r.type)||r.type==="换货"&&(!targetOK(x,r,r.target)||x.id==="ring"&&r.qty!==1)) return toast("请重新核对数量和规格");
    const c={...r,...preview(o,x,r),status:"待审核",steps:["已提交申请"],at:stamp()};
    for(const i of c.indexes) x.units[i].pending=c.id;
    s.cases.unshift(c);s.request=null;progress(id);
  }
  function progress(id) {
    const s=S(), c=s.cases.find(x=>x.id===id);
    if(!c) return;
    s.ticket=id;s.current=c.order;
    if(save())go("SEL-13");
  }
  const ticket = () => S().cases.find(x=>x.id===S().ticket);
  const pickup = o => /杭州|上海/.test(o.address?.detail||"");
  function tracking() {
    const o=current(),c=ticket(),x=o?.lines[c?.k];
    if(!c||!x||c.order!==o.id) return head("售后进度")+blank("请从订单打开售后单。","我的订单","go:SEL-10");
    const next = (label,key="next") => b(label,"advance:"+key+":"+c.id+":"+c.steps.length,"strong");
    const steps={"待审核":row(b("撤回申请","withdraw"),next("模拟审核通过")),
      "待寄回":`<label>自寄物流单号<input id="s20-track" placeholder="输入演示单号" maxlength="28"></label>${next("提交自寄单号","self")}
        ${pickup(o)?`<label>上门取件时间<select id="s20-slot"><option>明日 09:00–12:00</option><option>明日 14:00–17:00</option></select></label>${next("预约上门取件","pickup")}`:note("所在地区暂不支持上门，可自寄。")}`,
      "已预约取件":next("模拟揽件"),"寄回运输中":next("模拟仓库签收"),"仓库已签收":next("模拟验收通过"),
      "退款处理中":next("模拟退款成功"),"换货已发出":next("确认收到新品"),
      "换货完成":x.id==="ring"?b("更换指定戒指","replace","strong"):""};
    return head("售后进度","","shop:detail:"+o.id)+box(c.type+" · "+c.status,note(c.id+" · "+c.at)+
      summaryLine({...x,qty:c.qty})+note(c.reason+" "+(c.description||"")+(c.proof?" · 附示例凭证":""))+
      (c.type==="换货"?note("换为 "+products[x.id].variants[c.target].label+" · 审核通过后预留，仓库验收后发出。"):note((c.status==="退款成功"?"已退 ":"预计退 ")+yuan(c.cash)+" · "+c.points+" 积分"))+note(c.impact))+
      box("处理记录",c.steps.map(step=>note(step)).join("")+(c.tracking?note(c.tracking):""))+
      (c.type!=="仅退款"&&c.steps.includes("待寄回")?box("寄回信息",note("杭州示范区甄选路 20 号 · 演示仓 138****0000（请勿实际寄送）")+
        note(c.reason==="规格不合适"?"示例运费 ¥8，由买家承担。":"示例运费 ¥8，由平台承担。")):"")+
      (steps[c.status]||"")+row(b("联系客服","support","link"),b("返回原单","detail:"+o.id,"link"));
  }
  function advance(key,id,n) {
    const o=current(),c=ticket(),x=o?.lines[c?.k];
    if(!c||c.id!==id||o?.id!==c.order||c.steps.length!==+n||!save()) return;
    const units=c.indexes.map(i=>x.units[i]), exchange=c.type==="换货";
    if(units.some(u=>u.pending!==id)) return;
    const move=status=>{c.status=status;c.steps.push(status);};
    switch(c.status) {
      case "待审核":
        if(key==="withdraw"){units.forEach(u=>delete u.pending);move("已撤回");break;}
        if(exchange) {
          if(!targetOK(x,c,c.target)) return toast("库存不足，请撤回改选或联系客服");
          take(x.id,c.target,c.qty);
        }
        move(c.type==="仅退款"?"退款处理中":"待寄回");break;
      case "待寄回":
        if(key==="pickup"&&pickup(o)){c.tracking="上门取件 · "+document.querySelector("#s20-slot").value+" · "+id;move("已预约取件");}
        else {
          const value=document.querySelector("#s20-track").value.trim();
          if(!/^[a-zA-Z0-9-]{5,28}$/.test(value)) return toast("请输入有效的物流单号");
          c.tracking="自寄 · "+value;move("寄回运输中");
        }
        break;
      case "已预约取件":move("寄回运输中");break;
      case "寄回运输中":move("仓库已签收");break;
      case "仓库已签收":
        if(exchange)c.tracking+=" · 新品快递 HX"+id;
        move(exchange?"换货已发出":"退款处理中");break;
      case "换货已发出":
        units.forEach(u=>{delete u.pending;u.replacement=c.target;});move("换货完成");break;
      case "退款处理中":
        if(o.bonus&&!api.mine.revokeIssue(o.id)) return toast("关联赠券已被使用或转赠，请联系客服处理。");
        if(c.points&&!api.mine.adjust(c.points,id)) return toast("积分返还未完成，请重试。");
        units.forEach(u=>{delete u.pending;u.refunded=true;});
        if(x.physical&&!o.shipped) take(x.id,x.i,-c.qty);
        move("退款成功");
        if(closed(o)&&o.code) api.mine.refund(o.code,o.id);
        if(!x.physical) api.life.revoke(x.id,o.id);
        if(!o.lines.some(l=>l.id===x.id&&l.units.some(u=>!u.refunded))) {
          if(x.id==="mask"&&o.gift) api.life.revoke(o.gift,o.id+"-gift");
          if(x.id==="ring"&&o.activated) api.life.revoke("care",o.id+"-ring");
        }
        break;
    }
    if(save()) render();
  }
  function recommend() {
    const o=S().orders.find(x=>x.confirmed&&x.lines.length&&!closed(x));
    if(!o) return null;
    const x=o.lines.find(l=>l.units.some(u=>!u.refunded));
    if(!x||rejected(x.id)) return null;
    const title=x.title, order="shop:detail:"+o.id;
    if(!x.physical) return owned(x.id)?{id:x.id,title,reason:"已开通 · 继续学习",action:"shop:show:"+x.id}:null;
    if(!o.received) return {id:x.id,title,reason:o.shipped?"运输中 · 查看物流":"待发货 · 查看订单",action:order};
    return api.life.used(x.id)?{id:x.id,title,reason:"查看使用回顾、反馈和剩余情况",action:"shop:experience:"+x.id}:{id:x.id,title,reason:"已收货 · 确认使用安排",action:order};
  }
  function mount(id) {
    if(!id.startsWith("SEL-")||id==="SEL-07")return;
    if(id==="SEL-01"){home();return;}
    const views={"SEL-02":searchPage,"SEL-03":pdp,"SEL-04":cart,"SEL-05":confirm,"SEL-06":coupons,"SEL-09":payment,"SEL-10":orders,"SEL-11":readOrder,"SEL-12":applyForm,"SEL-13":tracking};
    if(!views[id])return;
    screen.innerHTML=`<div class="s20 s-page">${views[id]()}</div>`;
    const input=screen.querySelector("#s20-query");
    if(input){
      input.oninput=()=>{S().query=input.value.slice(0,60);screen.querySelector("#s20-results").innerHTML=results();};
      input.onkeydown=e=>{if(e.key==="Enter"&&!e.isComposing){e.preventDefault();action("shop:submit");}};
    }
    const description=screen.querySelector("#s20-description");
    if(description) description.oninput=()=>S().request.description=description.value;
  }
  function action(a) {
    if(!a.startsWith("shop:"))return false;
    const [,cmd,x,y,z]=a.split(":"),s=S(),d=s.draft,o=current(),r=s.request;
    if(!state.signedIn&&!["variant","qty"].includes(cmd)){
      state.authReturnRoute="SEL-03";go("AUTH-01");return true;
    }
    switch(cmd) {
      case "go":if(x==="SEL-10"){s.filter="全部";save();}go(x);return true;
      case "search":search(x);return true;
      case "favorites":search("收藏");return true;
      case "find":search("全部",x);return true;
      case "category":search("商品",x);return true;
      case "ask":api.halo.ask(x?"请介绍"+products[x].title+"的使用方法和注意事项。":"我想了解甄选商品的使用方法");return true;
      case "askSearch":api.halo.ask("我在甄选想找："+s.query);return true;
      case "support":api.core.support(state.current==="SEL-13"?ticket()?.id:["SEL-11","SEL-12"].includes(state.current)?o?.id:"");return true;
      case "pref":api.core.preference(x,catalog().find(i=>i.id===x).title);return true;
      case "experience":api.life.item(x);return true;
      case "booking":act("studio-booking:"+x);return true;
      case "history":s.query=s.history[+x];remember();break;
      case "clear":s.history=[];break;
      case "reset":search();return true;
      case "suggest":s.query=catalog().find(i=>i.id===x).title;remember();break;
      case "submit":remember();break;
      case "type":s.type=x;break;
      case "sort":s.sort=x;break;
      case "only":s.only=!s.only;break;
      case "show":
        if(state.current==="SEL-02") { remember();save(); }
        if(course(x)) api.life.course(x);
        else if(events.some(e=>e.id===x)) act((state.studioRecords?.[x]?.booked?"studio-booking:":"studio-select:")+x);
        else product(x);
        return true;
      case "favorite":s.favorites=favorite(s.product)?s.favorites.filter(p=>p!==s.product):[...s.favorites,s.product];break;
      case "variant":s.variant=+x;s.qty=1;break;
      case "qty":s.qty=Math.max(1,Math.min(stock(s.product,s.variant),s.qty+Number(x)));break;
      case "direct":direct();return true;
      case "add":case "saveCart":add(cmd==="saveCart");return true;
      case "edit":Object.assign(s,{product:s.cart[x].id,variant:s.cart[x].i,qty:s.cart[x].qty,edit:+x,promo:""});save();go("SEL-03");return true;
      case "check":s.cart[x].selected=!s.cart[x].selected;break;
      case "count":s.cart[x].qty=Math.max(1,Math.min(stock(s.cart[x].id,s.cart[x].i),s.cart[x].qty+Number(y)));break;
      case "remove":s.cart.splice(+x,1);break;
      case "cart":checkout(s.cart.filter(i=>i.selected),"实物","",true);return true;
      case "demoAddress":{
        const legacy=window.HALO_COMMERCIAL_EXTENSION.state;
        legacy.selectedAddress="hangzhou";
        legacy.selectedAddressSnapshot={name:"演示用户",phone:"138****0000",id:"hangzhou",detail:"杭州市示例区体验路 20 号",simulated:true};
        break;
      }
      case "gift":d.gift=x;break;
      case "code":d.code=x||"";d.points=false;save();go("SEL-05");return true;
      case "points":d.points=!d.points;break;
      case "place":place(x);return true;
      case "pay":pay(x);return true;
      case "resume":go("SEL-09");return true;
      case "cancel":if(o?.id===x&&!o.confirmed)o.cancelled=true;break;
      case "filter":s.filter=x;break;
      case "detail":detail(x);return true;
      case "ship":
        if(!o?.confirmed||o.id!==x||o.received||closed(o))return true;
        if(!o.shipped) o.shipped=stamp();
        else {
          o.received=stamp();
          if(o.gift&&o.lines.some(l=>l.id==="mask"&&l.units.some(u=>!u.refunded))) api.life.grant(o.gift,o.id+"-gift","确认收货赠课");
        }
        break;
      case "purpose":purpose(x);return true;
      case "plan":plan(x,y);return true;
      case "apply":apply(x);return true;
      case "afterQty":r.qty=Math.max(1,Math.min(free(o.lines[r.k]).length,r.qty+Number(x)));break;
      case "mode":r.type=x;if(x==="换货"&&o.lines[r.k].id==="ring")r.qty=1;break;
      case "reason":r.reason=x;break;
      case "target":r.target=+x;break;
      case "proof":r.proof=!r.proof;break;
      case "submitAfter":submitAfter(x);return true;
      case "progress":progress(x);return true;
      case "advance":advance(x,y,z);return true;
      case "withdraw":advance("withdraw",ticket().id,ticket().steps.length);return true;
      case "replace":api.gear.replace(ticket().id);return true;
      default:return false;
    }
    if(save()) render();
    return true;
  }
  const pendingRings=()=>S().orders.filter(o=>o.received&&!o.activated&&o.lines.some(x=>x.id==="ring"&&free(x).length)).map(o=>o.id);
  const giftVariants=id=>(products[id]?.variants||[]).map((v,i)=>({label:v.label,available:stock(id,i)>0}));
  function giftStock(id,i,restore=false) {
    if(!products[id]?.variants[i]||(!restore&&!stock(id,i)))return false;
    take(id,i,restore?-1:1);return true;
  }
  return {mount,action,product,redeem,recommend,buyCourse,logCourse,activate,pendingRings,detail,giftVariants,giftStock,
    orders:()=>action("shop:go:SEL-10"),favorites:()=>search("收藏")};
});
