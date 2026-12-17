/* R20 · Halo. Only completed, user-initiated replies enter the local usage ledger.
 * Temporary turns are never put on the persistent App state or in order metadata. */
window.R20.use("halo", ({
  state, go, render, esc, screen, db, save, write, modal, modalRoot, close, toast, api, today, act:screenAction, studioCourses,
  isHardwareActive, currentHaloSource, startHaloConversation, saveHaloConversation, HALO_IP_DEFAULT
}) => {
  const button = (label, a, css = "") => `<button type="button" class="${css}" data-action="h20:${esc(a)}">${esc(label)}</button>`;
  const sheet = (name, body) => modal(name, `<div class="h20-sheet">${body}</div>`);
  const el = id => document.getElementById("h20-" + id);
  const own = () => state.signedIn && state.authVerified && state.authPhone && state.accountDeletionStatus !== "submitted";
  const conversation = () => state.conversations.find(c => c.id === state.activeConversationId);
  let privateChat, channel, call, purchase, failed, owner;
  function clearSession() {
    privateChat = channel = call = purchase = failed = null;
  }
  const opts = () => db().voiceStyle || { name:"", voice:"清朗", speed:"正常", volume:60, speech:false };
  const chat = () => privateChat?.messages || state.chat;
  const draft = () => privateChat ? privateChat.draft : state.haloDraft;
  const source = () => privateChat ? null : currentHaloSource();
  const locked = () => !privateChat && ["paused","archived"].includes(state.conversationStatus);
  const blocked = id => (db().blocked || []).includes(id) && (!db().hideUntil?.[id] || today()<db().hideUntil[id]);
  const canSuggestAroma = () => !privateChat && db().personalized && !blocked("aroma");

  // Local review fixtures only. Prices, conversion units & monthly grants await configuration.
  const packs = [
    { name:"轻量包", amount:6, units:12 },
    { name:"常用包", amount:18, units:40 },
    { name:"加享包", amount:36, units:90 }
  ];
  const book = () => db().haloLedger ||= { trial:0, months:{}, paid:0, receipts:[] };
  const receipts = () => book().receipts.map(({id,name,amount,units,time,credited}) => ({id,name,amount,units,time,credited}));
  const spec = pack => `${pack.units} 次通用问答`;
  const offer = pack => `${pack.name} · ${spec(pack)} · ¥${pack.amount}`;
  function levelBonus() {
    const data = window.HALO_MEMBER_DATA?.snapshot({
      applicationContext:() => ({accountRef:state.authPhone, signedIn:own()}),
      memberCreatedAt:state.memberCreatedAt, membershipState:state.membershipHardwareState, newMember:state.newMember
    });
    return data?.level || 0;
  }
  function retainedByOwner(){
    if(state.membershipHardwareState!=="unbound-retained")return false;
    return state.personalAccountScope?.legacyHealthOwner===state.authPhone ||
      Object.values(state.deviceHub?.accounts?.[state.authPhone]?.facts||{}).some(r=>Number.isFinite(Date.parse(r?.activatedAt)));
  }
  function reconcile() {
    const q = book(), key = today().slice(0,7), active = isHardwareActive();
    if (active || retainedByOwner()) q.boundOnce = true;
    if (active) {
      const row = q.months[key] ||= { base:30, growth:0, used:0 };
      row.growth = Math.max(row.growth, levelBonus() * 5);
    }
    return q.months[key];
  }
  function bucket(advanced) {
    const q = book(), row = reconcile();
    if (q.first && !advanced) return "core";
    if (!q.boundOnce && !q.first && q.trial < 10) return "trial";
    if (row && row.used < row.base + row.growth) return "monthly";
    return q.paid > 0 ? "paid" : "";
  }
  function debit(key) {
    const q = book();
    if (key === "trial") q.trial++;
    if (key === "monthly") reconcile().used++;
    if (key === "paid") q.paid--;
  }
  function receipt(id) {
    const r = receipts().find(x => x.id === id);
    if (!r) return "<p>这笔订单已不可查看。</p>";
    return `<section class="h20-slip"><h2>Halo · ${esc(r.name)}</h2><p>订单编号　${esc(id)}</p>
      <p>购买时间　${esc(r.time)}</p><p>购买规格　${esc(spec(r))}</p><p>现金支付　¥${r.amount} · 已支付（模拟）</p>
      <p>${r.credited ? "已到账 · 文字、语音、分析及方案通用，可跨月使用。" : "到账处理中，请勿重复付款。可刷新状态或联系客服。"}</p>
      <small>加量包名称、规格及价格为演示参数。</small>
      ${r.credited ? "" : button("刷新到账状态 · 模拟到账回执","credit:" + id)}
      ${button("联系客服","contact:" + id,"secondary")}</section>`;
  }
  function exhausted(advanced) {
    const q = book(), pending = q.receipts.find(x => !x.credited);
    if (pending) return sheet("支付已完成，正在到账", receipt(pending.id));
    const message = q.first ? "本次进阶请求的可用量已用完，首万日常核心服务仍可使用。" :
      !q.boundOnce ? "账号体验已用完。绑定并激活戒指后可按月使用。" :
      isHardwareActive() ? "本月可用量已用完，可等到下月恢复。" : "当前没有可用量。重新绑定后恢复月度规则，同月不重复发放。";
    purchase = {advanced, owner:state.authPhone, token:crypto.randomUUID()};
    sheet("本次请求尚未发送",`<p>${message} 草稿仍在。</p>${button("先退出","close","secondary")}
      ${!isHardwareActive() ? button(q.boundOnce ? "重新绑定" : "绑定戒指","bind") : ""}
      ${button("了解加量包","packs:" + purchase.token)}`);
  }
  function validPurchase(key) {
    return purchase && owner === purchase.owner && key === purchase.token && !bucket(purchase.advanced)
      && !book().receipts.some(r => !r.credited) && modalRoot.querySelector(`[data-action$=":${key}"]`);
  }
  function pay(key, delay) {
    if (!validPurchase(key) || !packs[purchase.pack]) return;
    const q = book(), pack = packs[purchase.pack];
    const id = "AI" + Date.now() + crypto.randomUUID().slice(0,4), time = today() + " " + new Date().toLocaleTimeString("zh-CN",{timeZone:"Asia/Shanghai",hour12:false,hour:"2-digit",minute:"2-digit"});
    q.receipts.unshift({id,time,...pack,credited:!delay});
    if (!delay) q.paid += pack.units;
    if (save() === false) {
      q.receipts.shift();
      if (!delay) q.paid -= pack.units;
      return toast("保存失败，本次未支付");
    }
    purchase = null;
    sheet("支付回执 · 模拟", receipt(id) + button("回到对话，稍后自己发送","close","secondary"));
  }
  function credit(id) {
    const q = book(), row = q.receipts.find(r => r.id === id);
    if (!row || row.credited) return;
    row.credited = true;
    q.paid += row.units;
    if (save() === false) {
      row.credited = false;
      q.paid -= row.units;
      return toast("回执更新失败，请刷新后核对");
    }
    close(); render(); toast("已模拟到账");
  }

  function ask(text, health=false) {
    if (!own()) return go("AUTH-01");
    // Let origin controllers validate / flush drafts before changing conversation fields.
    if (state.current !== "HAL-01") go("HAL-01");
    if (state.current !== "HAL-01") return;
    clearSession();
    startHaloConversation();
    state.haloSource = {kind:"reference", label:"本次引用", health, text:String(text || ""), ownerAccount:state.authPhone, capturedAt:new Date().toISOString()};
    state.haloContext = "reference";
    render();
  }
  function suggest(text, via = "text") {
    channel = via;
    if (privateChat) privateChat.draft = text;
    else {
      state.haloDraft = text;
      saveHaloConversation();
    }
    close(); render();
    screen.querySelector(".halo-composer textarea")?.focus();
  }
  function reply(text, s) {
    const ref = String(s?.text || "").slice(0,120), more = state.haloPreferences.length === "detailed";
    const memory = !privateChat && state.toggles.memory && state.haloMemories.find(m =>
      m.confirmed && !m.paused && m.category && /记住|记忆|偏好/.test(text));
    let response, plan = false;
    if (memory) response = "你确认过一条关于"+memory.category+"的记忆，可点开核对。想调整的话，可以在记忆管理里修改。";
    else if (/方案|放松|睡前|计划|冥想/.test(text)) {
      plan = true;
      const step=api.life.suggested();
      response = !step ? "今晚可以先放下手机，给自己留一分钟安静时间。暂时没有其他适合推荐的免费或已拥有课节，你也可以自己挑选。" :
        step.key==="rest" ? "先试一段免费的放松练习，给自己留几分钟安静时间。也可以把几段练习排成睡前方案，由你决定何时开始。" :
        "可以从你已拥有的其他课程里挑一节，给自己留几分钟安静时间。也可以排成睡前方案，由你决定何时开始。";
    } else if (s?.kind === "inspiration") response = window.HaloInspiration.reply(text, s.look);
    else if (/HRV/i.test(ref + text)) response = "先看同一时段的个人记录，再对照当时的睡眠和感受。仅凭一次 HRV 不能判断原因。你想从哪一天聊起？";
    else if (/累|疲惫|低落|紧张/.test(text + ref)) response = "先按你说的感受来。今天只留一件必须做的事，其他的能往后放吗？";
    else if (/听我说|陪我聊/.test(text)) response = "好，我在。不用整理好再说，慢慢来。";
    else if (ref) response = "你带来的这条记录里，哪一部分让你最在意？我们可以把当时的感受和记录分开看。";
    else response = "我们先挑一件你现在最在意的事。你希望我听你说，还是一起想想下一步？";
    if (more) response += " 不用一次想清楚，先定一个今天做得到的小目标就好。";
    if (state.haloPreferences.tone === "gentle") response = "不急，" + response;
    const style = opts();
    return {role:"halo",text:(style.name ? style.name + "，" : "") + response, plan,
      voice: call || style.speech ? style.voice + " · " + style.speed + " · 音量 " + style.volume : "",
      memoryId:memory?.id, product:/商品|香氛|想买/.test(text) && !/低落|紧张|难过|焦虑|异常/.test(text + ref) && !privateChat};
  }
  function send() {
    const text = draft().trim();
    if (!text || locked()) return toast(locked() ? "请先继续对话" : "先写下想说的话");
    const s = source(), safety = /不想活|自杀|伤害自己|伤害别人|轻生|结束生命|胸痛|喘不过气|呼吸困难|自残|求救|紧急帮助/.test(text + (s?.text || ""));
    const advanced = /深度分析|生成方案|制定方案/.test(text);
    const key = safety ? "safety" : bucket(advanced);
    if (!key) return exhausted(advanced);
    if (!safety && failed === "armed") {
      failed = "retry";
      render();
      return;
    }
    const answer = safety ? {role:"halo",safety:true,text:"先照顾眼前的安全。Halo 无法提供紧急救援。"} : reply(text,s);
    const user = {role:"user", text, source:s, audio:channel === "voice"};
    const before = structuredClone(book());
    debit(key);
    if (save() === false) {
      db().haloLedger = before;
      return toast("保存失败，本次未计量。请稍后重试");
    }
    chat().push(user, answer);
    if (privateChat) privateChat.draft = "";
    else {
      state.haloDraft = "";
      state.haloSource = null;
      state.haloContext = "none";
      saveHaloConversation();
    }
    failed = purchase = channel = null;
    if (call && call!=="paused") call = "replying";
    close(); render();
  }

  function showMemory(text = "") {
    if (privateChat) return;
    sheet("添加长期记忆", `<label>分类<select id="h20-type" class="field">${["偏好","习惯","身体规律","心情","事件","体验","目标"].map(v=>"<option>" + v + "</option>").join("")}</select></label>
      <label>仅保存你确认的内容<textarea class="field" id="h20-memory" maxlength="300">${esc(text.slice(0,300))}</textarea></label>
      <p>仅本人可管理。允许参考后，可用于以后的交流。不修改原记录。</p>
      <label><input id="h20-sensitive" type="checkbox"> 单独同意保存这条敏感信息（身体、心情、事件、体验）</label>
      ${button("确认保存记忆","remember","primary")}`);
  }
  function remember() {
    const text = el("memory")?.value.trim(), category = el("type")?.value;
    if (privateChat || !text || !category) return toast("先填写记忆内容");
    const sensitive = ["身体规律","心情","事件","体验"].includes(category) || /经期|月经|情绪|疾病|焦虑|抑郁|心率|压力|睡眠|HRV/i.test(text);
    if (sensitive && !el("sensitive").checked) return toast("敏感信息请单独勾选确认");
    if (state.haloMemories.some(m=>m.text===text && m.category===category)) return toast("这条记忆已经保存");
    const memory = {id:crypto.randomUUID(), text, category, sensitive, confirmed:true, confirmedAt:new Date().toISOString(),
      ownerAccount:state.authPhone, sourceConversationId:state.current==="HAL-01"?state.activeConversationId:""};
    if (!write({haloMemories:[...state.haloMemories,memory],haloMemoryCleared:false})) return toast("未能保存，请重试");
    close(); render(); toast(state.toggles.memory ? "记忆已保存" : "已保存，参考仍暂停");
  }

  function controlDesk() {
    const m = chat().findLast(t => t.role === "user");
    if (privateChat) return sheet("临时交流", "<p>离开对话页后清空，不写入历史或记忆。</p>" + button("结束临时交流","end"));
    sheet("对话工具", `${button("开始临时交流 · 离开即清空","temporary")}
      ${button("记录此刻感受","feel")}${button("我的体验","experiences")}
      ${button("个人方案","plans")}${button("我的小计划","journey")}
      ${m ? button("把刚才的话存为记忆","note") : ""}
      ${button("管理长期记忆","memory")}${button("数据与隐私","privacy")}${button("声音与称呼","style")}
      ${button("使用说明","usage")}${button("紧急帮助","safety")}
      <details><summary>异常演示</summary>${button("下次回复模拟失败","fail")}</details>`);
  }
  function finish() {
    if (privateChat) {clearSession(); close(); render(); return;}
    if (!conversation()) return;
    const c = conversation();
    const summary = c.summary || chat().findLast(m => m.role==="halo")?.text || "";
    sheet("结束这段交流", `<label><input id="h20-keep" type="checkbox" checked> 保留文字记录</label>
      <label><input id="h20-summary" type="checkbox" ${c.summary?"checked":""}> 保留摘要</label>
      <textarea class="field" id="h20-digest" aria-label="交流摘要" maxlength="400">${esc(summary)}</textarea>
      <p>不自动写入记忆。不保留原始语音。订单与已保存方案不受影响。</p>
      ${button("下一步","checkEnd")}`);
  }
  let ending;
  function checkEnd() {
    const c = conversation();
    if (!el("keep") || !c) return;
    const text = el("summary").checked ? el("digest").value.trim() : "";
    if (el("summary").checked && !text) return toast("请先填写摘要");
    ending = {id:c.id,keep:el("keep").checked,text,owner};
    const change = ending.keep ? "保留这段文字" : "删除这段文字和草稿";
    sheet("确认结束交流？", `<p>${change}，${text ? "保留摘要" : c.summary ? "删除原摘要" : "不保存摘要"}。删除后无法恢复。</p>
      ${button("返回修改","end")}${button("确认并结束","done:"+c.id,"primary")}`);
  }
  function commitEnd(id) {
    if (!ending || ending.owner !== owner || ending.id !== id || conversation()?.id !== id) return;
    const {keep, text} = ending;
    const rows = state.conversations.flatMap(c=>c.id!==id ? [c] : !keep&&!text ? [] :
      [{...c,status:"archived",summary:text,...(keep?{}:{messages:[],draft:"",source:null,context:"none",title:"摘要 · "+text.slice(0,20)})}]);
    if (!write({conversations:rows,activeConversationId:"",conversationStatus:"new",chat:[],haloSource:null,haloContext:"none",haloDraft:""})) return toast("保存失败，原对话仍在");
    ending = null;
    clearSession(); close(); render(); toast(keep||text ? "已归档，可在历史中查看" : "已删除本段交流");
  }
  function voiceStyle() {
    const v = opts();
    const menu = (key,list) => `<select id="h20-${key}" class="field">${list.map(item=>`<option ${v[key]===item?"selected":""}>${item}</option>`).join("")}</select>`;
    sheet("声音与称呼", `<p>本地模拟语音，不调用麦克风或播放音频。</p>
      <label>希望 Halo 怎么称呼你<input class="field" id="h20-name" value="${esc(v.name)}" maxlength="16" placeholder="可不填"></label>
      <label>声音${menu("voice",["清朗","温润","轻柔"])}</label>
      <label>语速${menu("speed",["舒缓","正常","稍快"])}</label>
      <label>音量<input type="range" min="0" max="100" value="${v.volume}" id="h20-volume"></label>
      <label><input id="h20-speech" type="checkbox" ${v.speech?"checked":""}> 允许语音回复</label>
      ${button("保存偏好","saveStyle","primary")}`);
  }
  function voiceInput() {
    sheet(call?"这轮想说什么？":"语音输入 · 模拟", `<p>不会录音。模拟转写后可编辑，确认发送才发起本轮对话。</p>
      <textarea id="h20-script" class="field" maxlength="2000" aria-label="模拟语音内容">${esc(draft() || "陪我做个睡前放松方案")}</textarea>
      ${button("转为可编辑文字","transcribe","primary")}${button("模拟识别失败","unheard")}`);
  }
  function talkBar() {
    if (!call) return "";
    return `<section class="h20-call" role="status">语音陪伴 · ${call==="paused"?"已暂停":call==="replying"?"正在回应":"等你开口"}（模拟）
      <div class="h20-row">${call==="paused"?button("继续","resume"):button("说一句","voice")+button("打断","interrupt")+button("暂停","pause")}${button("结束陪伴","hang")}</div></section>`;
  }

  function planButtons(m,i) {
    const step=api.life.suggested(), free=step?.key==="rest";
    const link=(text,action)=>button(text,action,"hal-reply-action");
    const saved=m.saved ? link("已保存 · "+m.saved,"plans") : "";
    if (!step) return saved+link("去动静挑选其他课程","browse");
    return (saved || link(free?"预览睡前方案 · 免费":"预览睡前方案 · 已拥有","plan:"+i))
      +link(free?"直接试一节免费练习":"试一节已拥有的练习","rest");
  }
  function row(m, i) {
    if (m.role === "user") return `<div class="message user">${m.source ? `<small>已引用 · ${esc(m.source.text)}</small>` : ""}${m.audio ? "语音转写 · " : ""}${esc(m.text)}</div>`;
    const memory = m.memoryId && state.toggles.memory && state.haloMemories.find(n=>n.id===m.memoryId&&n.confirmed&&!n.paused);
    return `<article class="hal-reply"><img class="hal-reply-avatar" src="${HALO_IP_DEFAULT}" alt="Halo" width="30" height="30"><div class="hal-reply-content">
      <div class="message halo">${esc(m.text)}</div>
      ${m.voice ? `<small>模拟语音 · ${esc(m.voice)}</small>` : ""}
      ${memory ? button("参考记忆 · "+memory.category,"inspect:"+memory.id,"hal-reply-action") : ""}
      ${m.safety ? button("查看求助方式","safety","hal-reply-action") : ""}
      ${m.plan ? planButtons(m,i) : ""}
      ${m.product && db().personalized ? (canSuggestAroma() ? button("另选 · 了解香氛的使用场景","aroma","hal-reply-action") : button("自己浏览其他商品","shop","hal-reply-action")) : ""}
      ${!m.safety && !m.plan && i===chat().length-1 ? button("帮我生成方案","prompt:帮我生成方案","hal-reply-action") : ""}
    </div></article>`;
  }
  function home() {
    const root = screen.querySelector(".h20");
    if (!root) return;
    const scroller = root.querySelector(".hal-chat-scroll"), foot = root.querySelector("footer");
    const s = source(), summary = privateChat ? "" : conversation()?.summary;
    const empty = !chat().length && !summary;
    const care = !s && !privateChat && api.core?.care?.();
    const first = s?.kind==="inspiration" ? "今天的颜色怎么穿？" : /HRV/i.test(s?.text) ? "帮我读懂这天的 HRV" : s ? "陪我梳理这份记录" : "陪我梳理今天的安排";
    const prompts = [first,"帮我做个睡前放松方案","先听我说一会儿"];
    root.classList.add(empty ? "is-empty" : "is-conversation");
    if (privateChat) {
      root.querySelector(".hal-header-actions").innerHTML=button("结束临时交流","end");
      foot.innerHTML = `<div class="composer halo-composer"><button type="button" class="composer-tool" data-action="h20:voice">语音</button>
        <textarea id="h20-private" rows="1" autocomplete="off" maxlength="2000" aria-label="临时交流" placeholder="离开即清空">${esc(draft())}</textarea>
        <button class="composer-send" data-action="send-chat" ${draft().trim()?"":"disabled"}>发送</button></div>`;
      const input = el("private");
      input.oninput = () => {privateChat.draft = input.value;foot.querySelector(".composer-send").disabled = !input.value.trim();};
      input.onkeydown = e => {if (e.key==="Enter"&&!e.shiftKey&&!e.isComposing&&e.keyCode!==229) {e.preventDefault();send();}};
    }
    scroller.innerHTML = empty ? `<section class="hal-empty"><div class="r-companion"><img class="hal-welcome-ip" src="${HALO_IP_DEFAULT}" alt="" width="140" height="140"></div>
      <h2>${privateChat ? "临时交流" : s ? "从这条记录聊起？" : "这会儿，想聊什么？"}</h2>
      <p>${privateChat ? "不留历史，不参考记忆。" : s ? "可以修改问题，也可以移除引用。" : "身体、心情，或者刚发生的一件小事。"}</p>
      ${care ? `<div class="h20-care">${esc(care)}<div class="h20-row">${button("记感受","care")}${button("忽略","ignore")}${button("调频","frequency")}</div></div>`:""}
      <div class="hal-starters">${prompts.map((p,i)=>`<button data-action="h20:prompt:${esc(p)}"><span class="r-topic" aria-hidden="true">${["◷","☾","♡"][i]}</span>${esc(p)}</button>`).join("")}</div></section>`
      : `${summary?`<p class="h20-ref">摘要 · ${esc(summary)}</p>`:""}<div id="chat-messages" class="hal-messages" role="log" aria-label="对话消息">${chat().map(row).join("")}</div>`;
    if (locked()) foot.innerHTML = '<div class="hal-conversation-state"><span>这段对话已暂停或归档</span><button data-action="halo-resume-active">继续对话</button></div>';
    else {
      foot.insertAdjacentHTML("afterbegin",`${s?`<div class="h20-ref"><span>待发送 · ${esc(s.text)}</span>${button("移除","remove")}</div>`:""}
        ${failed==="retry"?`<div role="alert" class="h20-row">未收到回复，未计量。${button("重试","retry")}</div>`:""}
        ${talkBar()}<div class="h20-row">${!call?button("语音输入","voice")+button("实时陪伴","call"):""}
        ${!privateChat&&!chat().length?button("临时交流","temporary"):""}${!privateChat?button("记忆","memory"):""}
        ${!privateChat && conversation()?button("结束交流","end"):""}</div>`);
      foot.insertAdjacentHTML("beforeend", `<div class="hal-composer-meta"><span>${channel==="voice" ? "语音转写 · 确认后发送" : privateChat ? "不留历史 · 离开即清空" : "AI 模拟回复，仅供参考"}</span>${button("使用说明","usage")}</div>`);
    }
    if (!empty) scroller.scrollTop = scroller.scrollHeight;
  }

  function plan(i) {
    const turn = chat()[i], id = state.activeConversationId, account = owner, temporary = privateChat;
    if (!turn?.plan || turn.saved) return;
    api.life.createPlan("睡前放松", result => {
      if (!result?.title || account !== owner) return;
      if (temporary) {
        if (privateChat===temporary && chat()[i]===turn) turn.saved=result.title;
        return;
      }
      const c = state.conversations.find(c=>c.id===id);
      if (!c?.messages[i]?.plan) return;
      c.messages[i].saved = result.title;
      if (state.activeConversationId===id && state.chat[i]) state.chat[i].saved = result.title;
      write({conversations:state.conversations,chat:state.chat});
      if (state.current === "HAL-01") render();
    });
  }
  function handle(a) {
    const [cmd,arg,key] = a.slice(4).split(":");
    switch(cmd) {
      case "close": return close();
      case "prompt": return suggest(a.slice(11));
      case "remove": state.haloSource=null;state.haloContext="none";saveHaloConversation();return render();
      case "temporary": clearSession();privateChat={messages:[],draft:""};close();return render();
      case "retry": if(failed==="retry") return send();return;
      case "fail": failed="armed";close();return toast("下次普通请求将模拟失败");
      case "plan": return plan(Number(arg));
      case "browse": close();return go("NIG-00");
      case "shop": close();return go("SEL-01");
      case "rest":case "play": {
        const step=api.life.suggested();
        if (!step || cmd==="play" && (arg!==step.key || Number(key)!==step.lesson)) return sheet("可选课节有变化",button("去动静挑选其他课程","browse"));
        if (cmd==="play") return api.life.play(step.key,step.lesson);
        const course=studioCourses.catalog.find(c=>c.id===step.key), type=step.key==="rest"?"免费":"已拥有";
        return sheet(type==="免费"?"开始免费练习？":"开始这节练习？", `<p>${esc(course.title)} · ${type}<br>${esc(course.lessons[step.lesson])}。确认后进入播放器。</p>${button("确认开始","play:"+step.key+":"+step.lesson,"primary")}`);
      }
      case "aroma":case "product":
        if (!canSuggestAroma()) return sheet("推荐已调整",button("自己浏览其他商品","shop"));
        if (cmd==="product") { close();return api.shop.product("aroma"); }
        return sheet("可选商品 · 香氛", "<p>你主动询问了商品。可查看香氛使用方法，不会自动下单。</p>"+button("查看商品详情","product")+button("不适合我","reject"));
      case "reject": return api.core.preference("aroma","香氛");
      case "plans": close();return api.life.plans();
      case "journey": return go("HAL-06");
      case "experiences": close();return api.life.open();
      case "care": case "ignore": db().careDone=today();if(!save()) return;
        return cmd==="care" ? go("HAL-05") : render();
      case "frequency": return go("HAL-04");
      case "gap": db().careOff=arg==="0";if (+arg) db().careGap=+arg;if(save())render();return;
      case "feel": return go("HAL-05");
      case "privacy": return go("HAL-07");
      case "memory": return go("HAL-03");
      case "note": return showMemory(state.current==="HAL-01"?chat().findLast(t=>t.role==="user")?.text:"");
      case "remember": return remember();
      case "inspect": {
        const m = state.haloMemories.find(n=>n.id===arg&&!n.paused&&n.confirmed);
        if(m&&state.toggles.memory&&!privateChat) sheet("参考记忆", "<p>"+esc(m.text)+"</p>"+button("管理记忆","memory"));
        return;
      }
      case "end": return finish();
      case "checkEnd": return checkEnd();
      case "done": return commitEnd(arg);
      case "style": return voiceStyle();
      case "saveStyle": {
        db().voiceStyle = {name:el("name").value.trim(),voice:el("voice").value,speed:el("speed").value,volume:+el("volume").value,speech:el("speech").checked};
        if(!save())return;
        close();render();return toast("声音与称呼已保存");
      }
      case "voice": return voiceInput();
      case "unheard": close();return toast("未识别，不计量。可以重试");
      case "transcribe": return el("script")?.value.trim()?suggest(el("script").value.trim(),"voice"):toast("没有识别到内容");
      case "call": return sheet("实时语音陪伴","<p>本地模拟，不录音。每次转写后由你发送。可打断、暂停或结束。</p>"+button("开启模拟陪伴","resume","primary"));
      case "resume":case "pause":case "interrupt":case "hang":
        call = cmd==="hang" ? null : cmd==="pause" ? "paused" : "ready";close();render();return;
      case "usage": return sheet("和 Halo 聊聊","<p>本地模拟，不作诊断。引用会随你确认发送，仅用于这一轮。保存记录和授权记忆是不同的选择。</p><p>未曾绑定的账号累计体验 10 次完整问答，文字与语音共用，不按天恢复。绑定激活后按月使用，等级可有赠量。查历史、自动报告、系统关怀及安全帮助不计量。</p>"+button("紧急帮助","safety"));
      case "safety": close();return screenAction("halo-safety-help");
      case "bind":return go("DEV-01");
      case "contact":close();return api.core?.support?.(arg);
      case "credit": return credit(arg);
      case "packs": if(validPurchase(arg)) sheet("通用加量包","<p>文字、语音、分析和方案通用，一轮完整问答计一次，可跨月。单次现金支付，不自动续费。名称、价格和参数均为模拟。</p>"+packs.map((p,i)=>button(offer(p),"pack:"+i+":"+arg)).join(""));return;
      case "pack":
        if(!validPurchase(key)||!packs[arg])return;
        purchase.pack=arg;
        return sheet("确认现金支付",`<p>${offer(packs[arg])}（模拟）</p><p>可跨月，不自动续费，不使用积分，不计成长与奖励。</p>
          ${button("确认模拟支付","pay:"+key,"primary")}${button("取消","close")}
          <details><summary>异常演示</summary>${button("模拟支付成功、到账延迟","delay:"+key)}</details>`);
      case "pay":case "delay":return pay(arg,cmd==="delay");
    }
  }

  function action(a) {
    if (!own()) return false;
    if (a.startsWith("ask:")) {
      if (state.current === "HAL-01") suggest(a.slice(4));else ask(a.slice(4));
      return true;
    }
    if (a.startsWith("h20:")) {handle(a);return true;}
    if (state.current !== "HAL-01") return false;
    if (a === "halo-tools-toggle") {controlDesk();return true;}
    if (a === "halo-new-conversation") clearSession();
    if (a === "send-chat") {send();return true;}
    return false;
  }
  function mount(id) {
    if (id !== "HAL-01" || owner !== state.authPhone || !own()) {
      clearSession();
      ending = null;
    }
    owner = state.authPhone;
    if (!own()) return;
    if (isHardwareActive() || retainedByOwner()) {
      const was = JSON.stringify(db().haloLedger);
      reconcile();
      if (was !== JSON.stringify(book())) save();
    }
    if (id==="HAL-01") home();
    if (id==="HAL-03") screen.querySelector(".hm-usage")?.insertAdjacentHTML("afterend",button("添加一条记忆","note","tw-link"));
    if (id==="HAL-04") {
      const d = db(), gap = d.careOff ? 0 : d.careGap || 1;
      screen.querySelector(".hp-options")?.insertAdjacentHTML("beforebegin",`<section class="tw-box h20-frequency"><h2>记录回访</h2><p>仅在有记录和授权时询问。今日、Halo 与消息共用处理状态。</p>
        <div class="tw-choice">${[1,3,7,0].map((n,i)=>button(["每天最多一次","每 3 天","每周","关闭"][i],"gap:"+n).replace("<button",'<button aria-pressed="'+(gap===n)+'"')).join("")}</div>
        <small>系统推送另需通知授权；锁屏不展示记录内容。</small></section>`);
    }
  }
  function first(value) {
    if (value !== undefined) {
      book().first = !!value;
      if(value)book().boundOnce = true;
      save();
    }
    return !!book().first;
  }
  return {mount,action,ask,first,receipts,receipt,memory:()=>go("HAL-03")};
});
