// Scope rights, actual sessions and reviews to the current account.
window.R20.use("life", ({state,go,render,esc,screen,db,save,modal,close,toast,api,today,act,studioCourses:studio,STUDIO_EVENTS,stopNight}) => {
  const account = () => db().life ??= { rights:[], entries:[], plans:[], drafts:{}, downloads:{}, notes:{} };
  const id = () => crypto.randomUUID();
  const day = (date, offset=0) => new Date(Date.parse(date) + offset*86400000).toISOString().slice(0,10);
  const localDate = ms => today(new Date(ms));
  const time = ms => new Date(ms + 28800000).toISOString().slice(11,16);
  const duration = v => v < 60 ? `${+v.toFixed(1)} 秒` : `${Math.floor(v/60)}分${Math.floor(v%60)}秒`;
  const sleepDuration = minutes => `${Math.floor(minutes/60)} 小时 ${minutes%60} 分钟`;
  const q = s => document.querySelector(s);
  const val = name => q(`#life-${name}`)?.value.trim();
  const checked = name => !!q(`#life-${name}`)?.checked;
  const btn = (label, action, strong=false) => `<button type="button" class="lf-button${strong?" lf-primary":""}" data-action="life:${esc(action)}">${esc(label)}</button>`;
  const row = (title,note,action) => `<button type="button" class="lf-row" data-action="life:${esc(action)}"><span><strong>${esc(title)}</strong><small>${esc(note)}</small></span><i aria-hidden="true">›</i></button>`;
  const box = html => `<div class="lf">${html}</div>`;
  const show = (title,html) => modal(title,box(html));
  const options = (values, chosen) => values.map(v=>`<option ${v===chosen?"selected":""}>${esc(v)}</option>`).join("");
  const input = (label,key,value="",type="text",extra="") => `<label>${label}<input type="${type}" id="life-${key}" value="${esc(value)}" ${extra}></label>`;
  const select = (label,key,values,chosen) => `<label>${label}<select id="life-${key}">${options(values,chosen)}</select></label>`;
  const check = (label,key,on=false) => `<label class="lf-check"><input type="checkbox" id="life-${key}" ${on?"checked":""}>${esc(label)}</label>`;
  const rules = {
    rest:{kind:"免费",price:0,validity:"长期",download:true},
    movement:{kind:"单课",price:29,points:2900,validity:"长期",preview:12,download:true},
    care:{kind:"系列",price:69,points:6900,validity:"长期",preview:36,download:true},
    explore:{kind:"训练营",price:99,points:9900,validity:"开通起 14 天",days:14,preview:15},
    replay:{kind:"直播回放",price:19,points:1900,validity:"开通起 3 天",days:3,preview:10}
  };
  const list = () => studio.catalog.map(({id,title})=>({id,title,...rules[id]}));
  const courseBy = key => studio.catalog.find(c=>c.id===key);
  const records = key => account().rights.filter(r=>r.key===key);
  const active = r => !r.revoked && (!r.until || r.until>=today());
  const has = key => key==="rest" || records(key).some(active);
  function grant(key,ref,kind="课程券") {
    if (!rules[key]?.price || !ref) return false;
    const previous = records(key).find(r=>r.ref===ref);
    if (previous) return active(previous);
    // Keep distinct sources as provenance. Permanent access is a union, never stacked.
    const days = rules[key].days;
    const last = records(key).filter(active).map(r=>r.until).sort().at(-1);
    account().rights.push({key,ref,kind,at:today(),until:days?day(last||today(),days-(last?0:1)):null});
    save(); return true;
  }
  function revoke(key,ref) {
    const right = records(key).find(r=>r.ref===ref);
    if (!right || right.revoked) return false;
    right.revoked = today();
    if (right.until) {
      let last;
      for (const r of records(key).filter(r=>!r.revoked)) {
        const extend = last && last>=r.at;
        last = r.until = day(extend?last:r.at,rules[key].days-(extend?0:1));
      }
    }
    save();
    if (!has(key) && player?.key===key) { player.video.pause(); render(); }
    return true;
  }
  const favorite = key => studio.favorite(key);
  const rows = key => studio.rows().filter(r=>r.course.id===key);
  const status = key => key==="rest"?"免费 · 长期":`${rules[key].kind} · ${has(key)?"已开通":"¥"+rules[key].price} · ${records(key).filter(active).map(r=>r.until).sort().at(-1) || rules[key].validity}`;
  function courses(filter="all") {
    const showCourse = c => filter==="downloads" ? account().downloads[c.id] : filter==="favorites" ? favorite(c.id) : has(c.id)||records(c.id).length||rows(c.id).some(r=>r.record.updated);
    const cards = list().filter(showCourse).map(c=>{
      const download = account().downloads[c.id];
      const count = rows(c.id).filter(r=>r.record.done).length;
      return row(c.title,`${status(c.id)} · 学完 ${count}/${rows(c.id).length} 节${download?" · "+(has(c.id)?download.quality+" · 离线演示":"已失效，不可离线看"):""}`,`course:${c.id}`)
        + (filter==="downloads"?btn("移除下载",`remove:${c.id}`):"");
    });
    show("我的课程",`${btn("全部课程","courses",filter==="all")}${btn("收藏","favorites",filter==="favorites")}${btn("我的下载","downloads",filter==="downloads")}${cards.join("")||"<p>还没有对应的课程。</p>"}${btn("浏览动静","home")}${btn("我的体验","archive")}`);
  }
  function exchange(key) {
    const c = list().find(c=>c.id===key);
    if (!c?.points || has(key)) return toast("该课程已开通，无需重复兑换");
    show("确认兑换课程",`<h3>${esc(c.title)}</h3><p>${c.points} Halo Points · ${c.validity}。兑换单独成单，不需要地址。当前可用 ${api.mine.points()}。</p>${btn("确认兑换",`redeem:${key}`,true)}`);
  }
  function redeem(key) {
    const c = list().find(c=>c.id===key);
    if (!c?.points || has(key)) return toast("无需重复兑换");
    if (!save()) return;
    const source = "EX-"+id();
    if (api.mine.points()<c.points || api.mine.adjust(-c.points,source)===false) return toast("可用积分不足，未兑换");
    grant(key,source,"积分兑换"); api.shop.logCourse({...c,source}); render(); courses();
  }
  function download(key) {
    if (!has(key)||!rules[key]?.download) return toast("该课程不支持离线");
    show("下载课程",`<p>本地样片模拟缓存，不导出。权益失效后停止播放。</p>${select("画质","quality",["标准","高清"])}${check("仅 Wi-Fi 下载","wifi",true)}${select("演示网络","net",["Wi-Fi","移动网络"])}${btn("保存到我的下载",`cache:${key}`,true)}`);
  }
  const entries = () => account().entries;
  const find = key => entries().find(e=>e.id===key)||entries().find(e=>e.key===key);
  const used = key => !!find(key);
  const schedule = mode => ({"睡眠商品":[3,7,14],"日常商品":[7,14,30],"习惯":[7,14,30],"运动":[2]})[mode]||[1];
  function add(data) {
    const entry = { id:id(),date:today(),at:Date.now(),feedback:[],...data };
    entry.visits = schedule(entry.mode).map(n=>({date:day(entry.date,n-1),n}));
    entries().unshift(entry); save(); return entry;
  }
  const pending = e => e.stopped ? [] : e.visits.filter(v=>!v.done);
  const overdue = e => pending(e).filter(v=>v.date<=today());
  const due = () => entries().filter(e=>overdue(e).length);
  function calendar(e) {
    const dates=new Map();
    for (const visit of e.visits) {
      const state=visit.done||(e.stopped?"已停止":visit.date<=today()?"待反馈":"计划回访");
      const line=visit.date+" · "+state;
      dates.set(line,[...(dates.get(line)||[]),visit.n]);
    }
    return [...dates].map(([line,days])=>`${line}（第 ${days.join("、")} 天${days.length>1?"合并":""}）`).join("<br>");
  }
  function review(e) {
    const missed = overdue(e).length;
    show("记录这次感受",`<h3>${esc(e.title)}</h3><p>${missed?`合并 ${missed} 个到期回访。`:""}只记在${e.members?"这次组合":"本次体验"}中，不公开。</p>
      ${select("和之前相比","feel",["改善","持平","变差","说不清"],"说不清")}${input("补充感受（选填）","text","","text",'maxlength="180"')}
      ${btn("保存感受",`feedback:${e.id}`,true)}${btn("返回详情",`item:${e.id}`)}`);
  }
  function open(filter="全部") {
    const items = entries().filter(e=>filter==="全部"||e.type===filter);
    const groups = [
      ["待反馈",e=>overdue(e).length],
      ["进行中",e=>pending(e).length&&!overdue(e).length],
      ["体验回顾",e=>e.feedback.length],
      ["历史档案",e=>!pending(e).length]
    ];
    show("我的体验",`${btn("手动新增","external",true)}${btn("我的方案","plans")}${btn("线下预约","bookings")}
      <div>${["全部","商品","课程","习惯","组合","方案"].map(x=>btn(x,`filter:${x}`,filter===x)).join("")}</div>
      ${groups.map(([label,condition])=>{
        const set = items.filter(condition);
        return `<h3>${label} · ${set.length}</h3>${set.map(e=>row(e.title,`${e.type} · ${e.date} · ${overdue(e).length?"待反馈":e.feedback.at(-1)?.feel||"未反馈"}`,`item:${e.id}`)).join("")||"<small>暂无记录</small>"}`;
      }).join("")}<p>只记录实际使用或练习。购买和预约不会自动记作体验。</p>`);
  }
  let product;
  function start(data) {
    product=data?.id?{...data}:null;
    show(product?"开始自用":"添加站外体验",`${product?`<h3>${esc(product.title)} · 自用 ${esc(product.qty||1)} 件</h3>`:input("名称","title","","text",'maxlength="40"')}${select("类别","mode",product?["睡眠商品","日常商品"]:["日常商品","睡眠商品","呼吸或冥想","运动","课程","习惯"],product?.id==="mask"?"睡眠商品":"日常商品")}
      ${input("实际开始日","date",today(),"date",`max="${today()}"`)}${input("开始时间","time",time(Date.now()),"time")}
      ${select("频率","freq",["每天","隔天","每周","仅一次"])}
      ${input("每件可用次数（商品估算用）","cycle",product?.cycle||30,"number",'min="1" max="9999"')}
      ${input("开始前的感受（选填）","before","","text",'maxlength="100"')}<p>按类别安排回访，可跳过、延后或停止。站外记录不发积分。</p>
      ${btn("确认已开始","record",true)}`);
  }
  function record() {
    const title = product?.title||val("title"), mode = val("mode"), date=val("date"), hour=val("time");
    const at = Date.parse(`${date}T${hour}+08:00`), cycle = Number(val("cycle"));
    if (!title || !date || !hour || !Number.isFinite(at) || at>Date.now() || date>today()) return toast("请填写名称和真实开始时间，不可晚于现在");
    const type = mode.endsWith("商品")?"商品":mode==="习惯"?"习惯":"课程";
    if (type==="商品" && (!Number.isInteger(cycle)||cycle<1||cycle>9999)) return toast("每件可用次数请填写 1–9999 的整数");
    const e=add({title,mode,type,date,at,freq:val("freq"),cycle,qty:product?.qty||1,key:product?.id,external:!product,before:val("before")});
    const callback=product?.onStarted; product=null; callback?.(e); item(e.id);
  }
  function stock(e) {
    const interval={"每天":1,"隔天":2,"每周":7}[e.freq];
    if (e.type!=="商品" || !interval || e.stockOff) return "";
    const days = (Date.parse(today())-Date.parse(e.corrected||e.date))/86400000;
    const left = Math.max(0,(e.remaining??(e.qty*e.cycle-1))-Math.floor(days/interval));
    return `<h3>还剩多少？</h3><p>自用 ${e.qty} 件 · 每件 ${e.cycle} 次 · ${e.freq}。估算还可使用 ${left} 次，实际以你手上为准。</p>
      ${input("确认或修正剩余次数","remaining",left,"number",'min="0"')}${btn("确认余量",`stock:${e.id}`)}${btn("关闭补货提醒",`noStock:${e.id}`)}
      ${e.key&&e.corrected?btn("看看券包","coupons")+btn("再次购买",`shop:${e.key}`):""}`;
  }
  const intervalEnd = e => e.end || (e.freq==="仅一次"||e.type==="课程"?e.at+3600000:Date.now());
  const overlaps = e => entries().filter(t=>t!==e&&!t.members&&!e.members&&t.at<=intervalEnd(e)&&e.at<=intervalEnd(t));
  function combine(e) {
    show("组合体验",`<p>和「${esc(e.title)}」可能重叠。请确认实际一起使用的项目；组合感受单独保存。</p>${input("组合名称","combo","我的组合","text",'maxlength="40"')}${overlaps(e).map(t=>check(`${t.date} · ${t.title}`,t.id)).join("")}${btn("创建组合",`group:${e.id}`,true)}`);
  }
  function item(key) {
    const e=find(key);
    if (!e) return show("这项体验","<p>还没有实际使用或上课记录。</p>");
    const reviews=e.feedback, next=pending(e)[0], related=e.key?entries().filter(t=>t.key===e.key):[e];
    const counts=n=>related.filter(t=>t.date>=day(today(),1-n));
    const total=set=>duration(set.reduce((acc,t)=>acc+(t.seconds||0),0));
    const course = courseBy(e.key);
    const sessionRecord=e.offline && state.studioRecords?.[e.offline];
    const match=sessionRecord && sessionRecord.sessionId===e.source && sessionRecord.sessionAccountRef===state.authPhone;
    const before=match && sessionRecord.beforeRecordScope?.bookingId===sessionRecord.bookingId ? sessionRecord.beforeFeeling : e.before;
    const nextDay=match && sessionRecord.healthConsent && sessionRecord.nextDayReport;
    const reading=nextDay?.status==="ready" && nextDay.sessionId===e.source && nextDay.sleep?.quality==="complete"
      ? `次日睡眠 ${sleepDuration(nextDay.sleep.minutes)}（演示）${nextDay.baseline?.ready?" · 基线 "+sleepDuration(nextDay.baseline.sleepMinutes):""}。同期变化不代表课程效果。`
      : e.ring?"已同意本次关联，暂无有效同期心率、HRV 或次日睡眠。":"未关联设备读数。";
    const summary = reviews.length>=2?`首次感受：${reviews[0].feel}，最近：${reviews.at(-1).feel}。只比较自述，不能证明效果。`:"反馈不足，暂不做趋势比较。";
    const controls = `${btn("记下感受",`review:${e.id}`,true)}${overdue(e).length?btn("明天再问",`delay:${e.id}`)+btn("跳过本次",`skipVisit:${e.id}`):""}${next?btn("停止回访",`stopVisit:${e.id}`):""}`;
    show("体验详情",`<h3>${esc(e.title)}</h3><p>${esc(e.type)} · ${e.external?"站外记录 · ":""}${e.date} ${time(e.at)} 开始 · ${esc(e.freq||"本次")}</p>
      ${e.members?e.members.map(m=>find(m)?row(find(m).title,"独立体验",`item:${m}`):"").join(""):""}
      ${e.seconds!=null?`<p>本次实际播放 ${duration(e.seconds)} · ${e.done?"已完课":"未完课"} · ${e.valid?"有效体验":"仅保留实际记录"} · 未发奖励</p>`:""}
      ${course?`<p>累计 ${related.length} 次 · ${total(related)}<br>${[7,30].map(n=>`近 ${n} 天 ${counts(n).length} 次 · ${total(counts(n))}`).join("<br>")}</p>`:""}
      <h3>我的感受</h3><p>开始前：${esc(before||"未填写")}</p>${reviews.map(r=>`<p>${r.date} · ${esc(r.feel)} ${esc(r.text)}</p>`).join("")||"<p>结束后：未反馈</p>"}
      <h3>同期记录</h3><p>${esc(reading)}</p>
      ${e.offline?btn("查看活动原始记录",`offline:${e.offline}`):""}
      <h3>Halo 回顾</h3><p>${esc(summary)}</p>${btn("带入 Halo 聊聊",`ask:${e.id}`)}
      <h3>体验日历</h3><p>${e.date} · 开始<br>${calendar(e)}</p>
      ${controls}${overlaps(e).length?btn("组合重叠体验",`combine:${e.id}`):""}${stock(e)}
      ${course?btn("再次练习",`practice:${e.key}:${e.lesson}`):""}${e.plan?btn("再次执行",`run:${e.plan}`):""}${btn("我的体验","archive")}`);
  }

  let draft, onSaved, player;
  const plans = () => show("我的方案",`${btn("新建方案","newPlan",true)}${btn("方案回顾","filter:方案")}
    ${account().plans.map(p=>`<section><h3>${esc(p.title)}</h3><p>${p.steps.map(label).map(esc).join(" → ")}<br>${p.remind?"每天 "+esc(p.when)+" 在今日提醒":"未开启提醒"}</p>${btn("开始方案",`run:${p.id}`,true)}${btn("调整",`edit:${p.id}`)}${btn("问 Halo",`planAsk:${p.id}`)}</section>`).join("")||"<p>把免费或已拥有的课节排成自己的顺序。</p>"}`);
  const planBy = key => account().plans.find(p=>p.id===key);
  const label = step => courseBy(step.key)?.lessons[step.lesson]||"不可用课节";
  const choices = () => studio.catalog.filter(c=>has(c.id)&&!blocked(c.id)).flatMap(c=>c.lessons.map((_,lesson)=>({key:c.id,lesson})));
  const suggested = () => choices()[0];
  const alternatives = () => '<p>暂时没有其他适合推荐的免费或已拥有课节。你可以主动搜索课程，或调整推荐设置。</p>'+btn("去动静挑选课程","home")+btn("推荐设置","preferences");
  const pick = () => `<label>选择课节<select id="life-pick">${choices().map(s=>`<option value="${s.key}:${s.lesson}">${esc(label(s))}</option>`).join("")}</select></label>`;
  const reminders = () => account().plans.filter(p=>p.remind&&p.when<=time(Date.now())&&p.last!==today());
  function createPlan(name="睡前放松",callback,existing) {
    if (!existing && !suggested()) return show("选择其他练习",alternatives());
    draft = existing ? structuredClone(existing) : {id:id(),title:name,steps:choices().slice(0,2),remind:false,when:"22:00"};
    onSaved=callback; editor();
  }
  function editor() {
    const selectable=suggested();
    show("方案预览",`${input("方案名称","name",draft.title,"text",'maxlength="32"')}
      ${check("每天在今日提醒我","remind",draft.remind)}${input("提醒时间","when",draft.when,"time")}
      ${selectable?pick()+btn("追加所选课节","append"):alternatives()}
      ${draft.steps.map((s,i)=>`<section><strong>${i+1} · ${esc(label(s))}</strong><div>${i?btn("上移",`up:${i}`):""}${i+1<draft.steps.length?btn("下移",`down:${i}`):""}${selectable?btn("换成所选",`swap:${i}`):""}${btn("移除",`drop:${i}`)}</div></section>`).join("")}
      ${btn("确认保存方案","savePlan",true)}`);
  }
  function selectedStep() {
    const [key,l]=(val("pick")||"").split(":");
    return choices().find(s=>s.key===key&&s.lesson===Number(l));
  }
  function revise(command,i) {
    Object.assign(draft,{title:val("name"),remind:checked("remind"),when:val("when")});
    const steps=draft.steps, s=selectedStep();
    if (command==="savePlan") {
      if (!draft.title || !steps.length || draft.remind&&!draft.when) return toast("请填写名称、课节与提醒时间");
      if (steps.some(x=>!has(x.key))) return toast("有课节已失效，请替换后再保存");
      const data=account();
      data.plans=[draft,...data.plans.filter(p=>p.id!==draft.id)];
      if (!save()) return;
      onSaved?.(draft); onSaved=null; draft=null; render(); return plans();
    }
    if (!s && ["append","swap"].includes(command)) return toast("请重新选课");
    if (command==="append") steps.push(s);
    if (command==="drop") steps.splice(i,1);
    if (command==="swap") steps[i]=s;
    if (command==="up"||command==="down") steps.splice(i+(command==="up"?-1:1),0,...steps.splice(i,1));
    editor();
  }
  const session = () => account().running;
  const currentStep = () => session()?.steps[session().index];
  function run(key) {
    const p=planBy(key);
    if (!p) return plans();
    if (session()) return show("已有方案进行中",`${btn("继续当前方案","continue",true)}${btn("结束并回顾","finishPlan")}`);
    if (p.steps.some(s=>!has(s.key))) return show("有课节已失效",btn("替换课节",`edit:${key}`));
    p.last=today();
    account().running={...structuredClone(p),index:0,at:Date.now(),members:[]};
    if (save()) playStep(true);
  }
  function playStep(restart=false,autoPlay=true) {
    const step=currentStep();
    if (!step) return finishPlan();
    if (!has(step.key)) return replace();
    play(step.key,step.lesson,restart,true,autoPlay);
  }
  // The directory's “next lesson” is also a plan transition when it selects a later step.
  function selectStep(key,lesson) {
    const s=session(), step=currentStep();
    if (!step || !player || step.key!==player.key || step.lesson!==player.lesson || step.key===key && step.lesson===lesson) return false;
    const next=s.steps.findIndex((x,i)=>i>s.index && x.key===key && x.lesson===lesson);
    if (next<0) return false;
    player.finish(false);
    s.index=next;
    if (save()) playStep(true,false);
    return true;
  }
  function replace() {
    player?.video.pause();
    show("替换本次课节",(suggested()?pick()+btn("替换并开始","change",true):alternatives())+btn("跳过本节","skip"));
  }
  function finishPlan() {
    const s=session();
    if (!s) return plans();
    player?.finish(false);
    delete account().running;
    const entry=s.members.length?add({title:s.title,type:"方案",plan:s.id,at:s.at,end:Date.now(),members:s.members}):null;
    save(); render();
    if (entry) item(entry.id); else show("方案已结束","<p>没有实际练习，未生成体验。</p>"+btn("我的方案","plans"));
  }
  const blocked = key => !!db().blocked?.includes(key) && (!db().hideUntil?.[key]||today()<db().hideUntil[key]);
  const course = key => { close(); studio.choose(key); };
  function play(key,lesson=0,restart=false,inPlan=false,autoPlay=true) {
    close();
    if (!has(key)) return course(key);
    if (!inPlan && session()) return show("方案尚未结束",`${btn("继续方案","continue",true)}${btn("结束方案","finishPlan")}`);
    if (restart) { delete account().drafts[key+":"+lesson]; save(); }
    studio.choose(key,lesson,autoPlay,restart);
  }
  function media(key,lesson,video,panel) {
    screen.scrollTop=0;
    requestAnimationFrame(()=>{if(panel.isConnected)screen.scrollTop=0;});
    const data=account(), gate=rules[key], preview=!has(key), locked=preview && lesson>0;
    const c=courseBy(key), token=key+":"+lesson, s=session();
    const planned=s && currentStep()?.key===key && currentStep()?.lesson===lesson;
    const boxVideo=panel.querySelector(".studio-course-video");
    const subtitle = `${status(key)}${gate.price?" · 单次购买，无订阅":""}`;
    const offer=preview?`<p>${locked?"仅首节可试看":key==="care"?"首节免费试看":(key==="explore"?"训练营体验":"试看")+"前 "+gate.preview+" 秒"}，解锁后可接续。积分兑换有效期相同。</p>
      ${btn("购买"+gate.kind+" ¥"+gate.price,`buy:${key}`,true)}${btn(`${gate.points} 积分兑换`,`exchange:${key}`)}`:"";
    boxVideo.insertAdjacentHTML("beforebegin",box(`<strong>${esc(c.title)}</strong><small>${esc(subtitle)}</small>${offer}`));
    if (locked) { boxVideo.hidden=true; panel.querySelector(".studio-course-player-message").textContent="请先解锁此课节"; }
    const previous=rows(key).find(r=>r.lesson===lesson)?.record;
    const tools = preview?"":`<div data-coverage>${previous?.done?"本节已完课":"实际播放覆盖 90% 完课 · 跳过片段不计"}</div>
      ${planned?`<strong>${esc(s.title)} · 第 ${s.index+1}/${s.steps.length} 步</strong><div>${btn("替换","replace")}${btn("跳过","skip")}${btn("结束方案","finishPlan")}</div>`:""}
      ${btn("稍后继续","later")}${btn("结束本次","end",true)}${btn("放弃本次","abandon")}
      <details><summary>练习前感受与戒指联动（可选）</summary>${input("开始前的感受","feeling",data.drafts[token]?.before||"","text",'maxlength="100"')}${check("同意本次关联同期读数","ring",data.drafts[token]?.ring)}<small>无戒指也可学习。以可用记录为准，不做因果判断。本地演示：课程按已观看的不同片段累计，单次实播时长满原时长 90% 计有效体验，不发积分。</small></details>
      <details><summary>定时、后台与画中画</summary>${btn("定时暂停","timer")}${btn("音频模式","audio")}${btn("画中画","pip")}${btn("屏幕常亮","wake")}<small>样片无声。音频模式允许切到后台和锁屏，依浏览器实际支持。</small></details>
      ${gate.download?btn(data.downloads[key]?"我的下载":"下载课程",data.downloads[key]?"downloads":`download:${key}`):"<small>版权限制，不支持离线。</small>"}
      ${btn("学习笔记",`note:${key}`)}`;
    panel.querySelector(".studio-course-retry").insertAdjacentHTML("afterend",box(`${tools}${btn("我的课程","courses")}${used(key)?btn("本课体验",`item:${key}`):""}${btn("问 Halo",`courseAsk:${key}`)}${btn("不适合我",`reject:${key}`)}
      ${records(key).length?`<details><summary>权益来源</summary>${records(key).map(r=>`<p>${esc(r.kind)} · ${esc(r.at)} · ${r.revoked?"已撤销":active(r)?r.until?"至 "+r.until:"长期":"已到期"}</p>`).join("")}</details>`:""}`));
    if (locked) return {locked:true};
    let startedAt=0,ended=false,credit=previous?.done||false;
    const take = () => data.drafts[token];
    const updateTime = () => {
      if (!startedAt || !take()) return;
      const now=performance.now();
      take().seconds+=(now-startedAt)/1000; startedAt=now;
    };
    const stopClock=()=>{updateTime();startedAt=0;};
    video.addEventListener("playing",()=>{ if (take()&&!startedAt) startedAt=performance.now(); });
    ["waiting","pause","seeking","ended"].forEach(event=>video.addEventListener(event,stopClock));
    const valid = () => account()===data && player===p && !ended && (preview||has(key));
    const p=player={
      key,lesson,video,preview,limit:preview?gate.preview:Infinity,threshold:gate.threshold||0.9,
      start() {
        if (!valid()) { toast("本次已结束或权益变化，请重新打开课程"); return false; }
        if (stopNight?.()===false) { toast("请先暂停夜间内容"); return false; }
        if (!preview) data.drafts[token]??={at:Date.now(),seconds:0};
        return true;
      },
      progress(coverage,done) {
        if (!valid()||preview) return;
        updateTime(); credit=done;
        const mark=panel.querySelector("[data-coverage]");
        mark.textContent=`实际覆盖 ${Math.min(100,Math.floor(coverage/video.duration*100))}% · ${done?"本节已完课":"90% 完课，快进不计"} · 本次实播 ${duration(take()?.seconds||0)}`;
        if (take()) {
          take().before=val("feeling"); take().ring=checked("ring"); save();
        }
      },
      finish(report=true,discard=false) {
        if (!valid()) return;
        video.pause(); stopClock(); p.finished=true; p.flush?.();
        const draft=take();
        delete data.drafts[token]; ended=true; p.discard=discard;
        clearTimeout(p.timer);
        const e=!discard && draft?.seconds>0.02?add({...draft,title:c.title+" · "+c.lessons[lesson],date:localDate(draft.at),end:Date.now(),type:"课程",key,lesson,
          done:credit,valid:draft.seconds>=video.duration*0.9,mode:key==="movement"?"运动":"课程"}):null;
        if (planned && e) { s.members.push(e.id); e.stopped=true; }
        save();
        if (report) {
          if (planned && !discard) { s.index++; save(); return playStep(true); }
          if (planned && discard) { delete data.running; save(); }
          close(); render();
          if (e) item(e.id); else toast(discard?"已放弃，不生成体验报告":"没有实际播放，未生成体验");
        }
      },
      end() { if (valid()) p.finish(); },
      dispose() {
        stopClock(); clearTimeout(p.timer); clearInterval(p.checkAccess); p.lock?.release().catch(()=>{});
        if (player===p) player=null;
      }
    };
    if (!preview && gate.days) p.checkAccess=setInterval(()=>{
      if (player===p&&!valid()) { video.pause(); render(); toast("课程已到期，进度仍保留"); }
    },1000);
    return p;
  }
  studio.connect({media,status,blocked,selectStep});
  function home() {
    const night=screen.querySelector(".dongjing-card"), running=session();
    if (!night) return;
    const resume=studio.latest();
    const available=list().filter(c=>!blocked(c.id));
    const pick=db().personalized&&({短课:"movement",入门:"rest",其他内容:"explore"})[db().prefer],rec=available.find(c=>c.id===pick)||(db().personalized&&available.find(c=>favorite(c.id)))||available.find(c=>has(c.id))||available[0];
    const plan=running||account().plans[0];
    if (resume && has(resume.course.id)) night.insertAdjacentHTML("beforebegin",box(row(resume.course.title,`继续播放 · 第 ${resume.lesson+1} 节 · ${duration(resume.record.position)}`,`resume:${resume.course.id}:${resume.lesson}`)));
    if (plan) night.insertAdjacentHTML("beforebegin",box(row("我的方案 · "+plan.title,running?"继续第 "+(running.index+1)+" 步":"开始方案 · "+plan.steps.length+" 步",running?"continue":`run:${plan.id}`)+btn("管理方案","plans")));
    if (rec) night.insertAdjacentHTML("afterend",box(row(rec.title,(rec.id===pick?"已按反馈调整 · "+db().prefer:db().personalized&&favorite(rec.id)?"因为你收藏过这门课":"编辑推荐")+" · "+status(rec.id),`course:${rec.id}`)+btn("不适合我",`reject:${rec.id}`)));
    const topics=available.slice(0,3).map(c=>row(courseBy(c.id).category,c.title,`course:${c.id}`)).join("");
    night.parentElement.insertAdjacentHTML("beforeend",box(`${topics?"<h3>精选专题</h3>"+topics:""}${btn("新建方案","newPlan")}${btn("我的体验","archive")}${btn("我的课程","courses")}`));
  }
  function mount(page) {
    if (page==="NIG-00") home();
    if (page==="NIG-00"||page==="STU-08") {
      const my=screen.querySelector(".studio-my-entry strong");
      if (my) my.textContent="线下预约";
    }
    if (["NIG-00","STU-08"].includes(page) && window.HALO_TEAM_DEMO?.simulated) {
      const events=screen.querySelector(".studio-home-events");
      const upcoming=state.studioRecords?.["pilates-morning"], done=state.studioRecords?.["yoga-evening"];
      const links=[
        btn("可报名","sample:available"),
        upcoming?.booked && upcoming.refundStatus==="none"?btn("未到开课时间","sample:future"):"",
        btn("进行中 · 新会话","sample:live"),
        done?.sessionDone?btn("已结束","sample:past"):""
      ];
      events?.insertAdjacentHTML("beforebegin",box(`<details><summary>场次演示</summary>${links.join("")}<small>切换进行中样例会开启独立会话，当前进度保留。</small></details>`));
    }
    if (state.signedIn && state.authVerified) {
      for (const [key,r] of Object.entries(state.studioRecords||{})) {
        if (r.accountRef!==state.authPhone) continue;
        const old=entries().find(e=>e.offline===key);
        if (r.deletionStatus && r.deletionStatus!=="ready") {
          if (old) {entries().splice(entries().indexOf(old),1);save();}
        } else if (!old && r.sessionId && r.sessionDone && Number.isFinite(Date.parse(r.startedAt)) && r.sessionAccountRef===state.authPhone) add({title:r.eventSnapshot?.title||STUDIO_EVENTS[key]?.title||"线下活动",type:"课程",offline:key,source:r.sessionId,
          date:localDate(Date.parse(r.startedAt)),at:Date.parse(r.startedAt),end:Date.parse(r.completedAt),ring:r.healthConsent});
      }
      if (["STU-05","STU-15"].includes(page)) {
        const ref=entries().find(e=>e.offline===state.selectedStudioEventId);
        if (ref) screen.querySelector(".studio-detail-scroll")?.insertAdjacentHTML("beforeend",box(btn("记录感受和回顾这次体验","item:"+ref.id,true)));
      }
    }
  }
  function action(raw) {
    if (!raw.startsWith("life:")) return false;
    const [,cmd,k,l]=raw.split(":"), e=find(k), p=player;
    switch (cmd) {
      case "archive":open();break;
      case "filter":open(k);break;
      case "external":start();break;
      case "record":record();break;
      case "item":item(k);break;
      case "review":review(e);break;
      case "feedback":
        e.feedback.push({date:today(),feel:val("feel"),text:val("text")});
        overdue(e).forEach(v=>v.done="已反馈"); save(); render(); item(k);break;
      case "delay":case "skipVisit":case "stopVisit":
        if (cmd==="stopVisit") e.stopped=true;
        else overdue(e).forEach(v=>{if(cmd==="delay") v.date=day(today(),1);else v.done="已跳过";});
        save();render();item(k);break;
      case "combine":combine(e);break;
      case "group":{
        const members=[e,...overlaps(e).filter(x=>checked(x.id))];
        if (!val("combo")||members.length<2) toast("请填写名称并勾选至少一项");
        else item(add({title:val("combo"),type:"组合",members:members.map(x=>x.id)}).id);
        break;
      }
      case "stock":{
        const n=Number(val("remaining"));
        if (!val("remaining")||n<0||!Number.isSafeInteger(n)) toast("请填写非负整数");
        else {e.remaining=n;e.corrected=today();save();item(k);}
        break;
      }
      case "noStock":e.stockOff=true;save();item(k);break;
      case "shop":close();api.shop.product(k);break;
      case "coupons":close();go("MY-02");break;
      case "ask":close();api.halo.ask(`回顾 ${e.date} 的${e.title}，${e.feedback.at(-1)?.feel||"未反馈"}`);break;
      case "planAsk":close();api.halo.ask(`怎么调整方案「${planBy(k).title}」？`);break;
      case "courseAsk":close();api.halo.ask("聊聊课程："+courseBy(k).title);break;
      case "bookings":close();go("STU-07");break;
      case "sample":
        if (!window.HALO_TEAM_DEMO?.simulated) break;
        if (k==="future") {state.selectedStudioEventId="pilates-morning";go("STU-03");}
        if (k==="past") act("studio-history:yoga-evening");
        if (k==="available") act("studio-select:breath-night");
        if (k==="live") {
          const target=window.HALO_TEAM_DEMO.createSceneURL("studio-live");
          if (target) location.assign(target);
        }
        break;
      case "offline":close();act("studio-history:"+k);break;
      case "home":close();go("NIG-00");break;
      case "preferences":api.core.preferences();break;
      case "plans":plans();break;
      case "newPlan":createPlan();break;
      case "edit":createPlan("",null,planBy(k));break;
      case "run":run(k);break;
      case "append":case "swap":case "up":case "down":case "drop":case "savePlan":revise(cmd,Number(k));break;
      case "continue":playStep();break;
      case "finishPlan":finishPlan();break;
      case "replace":replace();break;
      case "change":case "skip":{
        const s=session();
        if (!s) break;
        p?.finish(false);
        if (cmd==="skip") s.index++; else s.steps[s.index]=selectedStep();
        save(); playStep(true);break;
      }
      case "courses":courses();break;
      case "favorites":case "downloads":courses(cmd);break;
      case "course":course(k);break;
      case "reject":api.core.preference(k,courseBy(k).title);break;
      case "buy":api.shop.buyCourse(list().find(c=>c.id===k));break;
      case "exchange":exchange(k);break;
      case "redeem":redeem(k);break;
      case "download":download(k);break;
      case "cache":
        if (!has(k)||!rules[k]?.download) toast("该课程不可下载");
        else if (checked("wifi")&&val("net")!=="Wi-Fi") toast("请连接 Wi-Fi 或取消仅 Wi-Fi 限制");
        else {account().downloads[k]={quality:val("quality"),wifi:checked("wifi")};save();render();courses("downloads");}
        break;
      case "remove":delete account().downloads[k];save();render();courses("downloads");break;
      case "resume":
        if (has(k)) studio.choose(k,Number(l),true);
        else course(k);
        break;
      case "practice":play(k,Number(l),true);break;
      case "later":p.video.pause();p.flush();go("NIG-00");screen.scrollTop=0;break;
      case "end":p.finish();break;
      case "abandon":p.video.pause();show("放弃本次？","<p>本次不生成体验报告。已学进度保留。</p>"+btn("确认放弃","discard",true));break;
      case "discard":close();p?.finish(true,true);break;
      case "note":show("私人学习笔记",input("内容","note",account().notes[k]||"","text",'maxlength="300"')+btn("保存笔记",`saveNote:${k}`,true));break;
      case "saveNote":account().notes[k]=val("note");save();close();break;
      case "pip":if (document.pictureInPictureEnabled) p.video.requestPictureInPicture().catch(()=>toast("当前无法开启画中画"));else toast("当前浏览器不支持画中画");break;
      case "audio":p.background=!p.background;p.video.closest(".studio-course-stage").classList.toggle("lf-audio",p.background);toast(p.background?"音频模式 · 演示片无声":"已恢复视频模式");break;
      case "timer":show("定时暂停",btn("10 秒后暂停","wait:10")+btn("5 分钟后暂停","wait:300")+btn("取消定时","wait:0"));break;
      case "wait":
        close();clearTimeout(p.timer);
        if (+k) p.timer=setTimeout(()=>{if(player===p){p.video.pause();toast("已定时暂停");}},+k*1000);
        toast(+k?"已设定暂停":"已取消定时");break;
      case "wake":
        if (!navigator.wakeLock) toast("当前浏览器不支持常亮");
        else if (p.lock&&!p.lock.released) p.lock.release().then(()=>toast("常亮已关闭"));
        else navigator.wakeLock.request("screen").then(lock=>{if (player!==p) return lock.release();p.lock=lock;toast("常亮已开启");}).catch(()=>toast("浏览器未允许常亮"));
        break;
    }
    return true;
  }
  return {mount,action,list,has,grant,revoke,course,courses,favorite,play,plans,createPlan,suggested,reminders,run,start,open,item,used,due};
});
