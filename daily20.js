/* R20 · Daily journals use the selected day. Device observations remain read-only. */
R20.use("daily", ({state:s,db,save,screen,go,render,modal,close,toast,esc,api,today,isHardwareActive,
  sleepRecordDate,activityDataState,sleepReviewRecord,r17Day,rhythmCycleStore,todayHealthRestricted,hrvRecordDate,hrvNightSeries}) => {
  const b = (label,a,style="tw-link") => `<button type="button" class="${style}" data-action="day20:${esc(a)}">${esc(label)}</button>`;
  const block = (title,html) => `<section class="tw-box day20"><h3>${esc(title)}</h3>${html}</section>`;
  const value = id => document.getElementById("day20-"+id)?.value.trim() || "";
  const time = m => [Math.floor(m/60),m%60].map(n=>String(n).padStart(2,"0")).join(":");
  const duration = m => m >= 60 ? Math.floor(m/60)+"小时"+(m%60 ? m%60+"分":"") : m+"分";
  const journal = () => db().daily ||= { entries:[], rest:{}, goal:null };
  const allowed = () => !!s.authVerified && !todayHealthRestricted();
  const dayOf = () => s.current==="TOD-05" ? sleepRecordDate() : activityDataState().date;
  let period="day", form;
  function mainSleep(day) {
    return isHardwareActive() && day===s.healthDemoRecordDate && ["interpretable","baseline","accumulating"].includes(s.dataLifecycle) ? sleepReviewRecord(day) : null;
  }
  function beats(e) {
    if (!isHardwareActive() || e.day!==s.healthDemoRecordDate) return "";
    const data=window.HALO_HEART_TREND.model({date:e.day,recordDate:s.healthDemoRecordDate,stage:s.dataLifecycle,active:true});
    const rows=data.samples.filter(v=>v.minute>=e.start && v.minute<e.start+e.len);
    return rows.length ? rows.map(v=>v.time+" · "+v.value+" 次/分").join("、") : "";
  }
  function line(e) {
    const hr=e.nap?null:beats(e);
    return `<article><strong>${esc(e.kind)} · ${duration(e.len)}</strong>
      <small>${e.day}　${time(e.start)}–${time(e.start+e.len)}</small>
      ${e.nap?"":`<small>运动前：${esc(e.before||"未填写")}</small>`}
      <small>${e.nap?"醒来":"运动后"}：${esc(e.after||"未填写")}</small>
      ${e.nap?"":`<small>${hr?"同期心率（示例）　"+hr:"同期暂无可用心率"}</small>`}
      ${b("补记或修改","change:"+e.id,"tw-small")}${b("删除","remove:"+e.id,"tw-small")}</article>`;
  }
  function sleep() {
    const day=sleepRecordDate(), data=journal(), main=mainSleep(day);
    const naps=data.entries.filter(e=>e.nap&&e.day===day);
    const n=naps.reduce((sum,e)=>sum+e.len,0);
    const total=main ? "合计 "+duration(main.asleep+n) : "没有完整主睡眠，不推算全天睡眠";
    const title=screen.querySelector(".sleep-summary>p");
    if (title) title.textContent="主睡眠时长";
    const html=block("主睡眠与小睡 · "+day,
      `<p>主睡眠 ${main?duration(main.asleep):"暂无完整读数"} · 小睡 ${naps.length?naps.length+"次 / "+duration(n):"未记录"}</p>
       <strong>${total}</strong><small>仅汇总实际记录，小睡不改变夜间评分。自动识别待设备验证。</small>
       ${main?`<p>醒后感受：${esc(data.rest[day]||"还没有记录")}</p>${b("补记主睡眠感受","rest")}`:""}
       ${naps.map(line).join("")}${b("＋ 记录小睡","add","tw-main")}${main||n?b("带当天时长问 Halo","ask"):""}`);
    inject(".sleep-summary,.sleep-empty",html);
  }
  function activity() {
    const {date,hasReading}=activityDataState(), data=journal(), steps=hasReading?r17Day()?.steps??4862:null;
    const start=new Date(date+"T00:00Z");
    if(period==="week") start.setUTCDate(start.getUTCDate()-(start.getUTCDay()+6)%7);
    if(period==="month") start.setUTCDate(1);
    const from=start.toISOString().slice(0,10), end=new Date(start);
    if (period==="month") end.setUTCMonth(end.getUTCMonth()+1,0);
    if (period==="week") end.setUTCDate(end.getUTCDate()+6);
    const to=end.toISOString().slice(0,10);
    const log=data.entries.filter(e=>!e.nap&&e.day>=from&&e.day<=to);
    const progress=steps!==null&&data.goal ? " · 完成 "+Math.floor(steps/data.goal*100)+"%" : "";
    const html=block("每日步数目标",`<p>${data.goal?data.goal+" 步":"尚未设置"}${progress}</p>${b(data.goal?"修改目标":"设置目标","goal")}
      <h3>手记运动</h3><div class="tw-choice">${[["day","日"],["week","周"],["month","月"]].map(([key,label])=>b(label,"period:"+key,period===key?"tw-small current":"tw-small")).join("")}</div>
      <small>${from}${from===to?"":" 至 "+to}</small>
      <p>${log.length?log.length+" 次 · "+duration(log.reduce((m,e)=>m+e.len,0)):"暂无手记"}</p>
      ${log.map(line).join("")}${b("＋ 记录运动","add","tw-main")}
      <small>手记不累加设备步数。仅显示运动时段已有的心率采样。</small>
      ${steps!==null?b("带当天步数问 Halo","ask"):""}`);
    inject(".activity-summary,.sleep-empty",html);
  }
  function inject(selector,html) {
    const target=screen.querySelector(selector);
    if (target) target.insertAdjacentHTML("afterend",html);
    else (screen.querySelector(".unbound-detail") || screen).insertAdjacentHTML("beforeend",html);
  }

  function edit(entry) {
    const nap=s.current==="TOD-05", day=entry?.day||dayOf();
    form={nap,day,id:entry?.id||crypto.randomUUID(),owner:s.authPhone};
    const input=(key,label)=>`<label>${label}（选填）<input id="day20-${key}" value="${esc(entry?.[key]||"")}" maxlength="80"></label>`;
    modal(nap?"小睡记录":"运动记录",`
      <label>日期<input type="date" min="1900-01-01" max="${today()}" id="day20-day" value="${day}" ${entry?"readonly":""}></label>
      ${nap?"":`<label>运动类型<input maxlength="24" id="day20-kind" value="${esc(entry?.kind||"散步")}"></label>`}
      <label>开始时间<input type="time" id="day20-at" value="${entry?time(entry.start):""}"></label>
      <label>时长（分钟）<input type="number" min="1" max="1440" id="day20-len" value="${entry?.len||""}"></label>
      ${nap?"":input("before","运动前感受")}${input("after",nap?"醒来感受":"运动后感受")}
      <p>按本地日期保存。跨日请分开记录，不与已有同类时段重复。</p><p id="day20-error" role="alert"></p>
      ${b("保存记录","confirm","tw-main")}`);
  }
  function commit() {
    if(!form || form.owner!==s.authPhone || form.nap!==(s.current==="TOD-05"))return;
    const err=text=>document.getElementById("day20-error").textContent=text;
    const {nap,id}=form,kind=nap?"小睡":value("kind"),day=value("day"),len=Number(value("len")),at=value("at");
    if(!kind||!day||day<"1900-01-01"||day>today()||!at||!Number.isInteger(len)||len<1)return err("请填好日期、时间、类型和有效的时长。");
    const start=+at.slice(0,2)*60 + +at.slice(3,5);
    if(start+len>1440)return err("跨日请按两天分别记录。");
    if(Date.parse(day+"T"+at+":00+08:00")+len*60000>Date.now())return err("还没到结束时间，稍后再记录。");
    const data=journal(), main=nap&&mainSleep(day);
    if(main&&start<main.end&&start+len>main.start)return err("这段时间与主睡眠重叠，请核对。");
    if(data.entries.some(e=>e.id!==id&&e.nap===nap&&day===e.day&&start<e.start+e.len&&start+len>e.start))return err("与已有记录重叠，请直接修改原记录。");
    const entry={id,day,kind,nap,start,len,before:value("before"),after:value("after")};
    data.entries=[...data.entries.filter(e=>e.id!==id),entry].sort((a,b)=>b.day.localeCompare(a.day)||b.start-a.start);
    if(day!==dayOf()&&s.current==="TOD-05"){
      s.healthDetailContext={route:"TOD-05",date:day,metric:"sleep"};
    } else if(day!==dayOf()&&s.current==="TOD-07"){
      s.healthDetailContext={route:"TOD-07",date:day,metric:"activity"};
    }
    form=null;done("已保存为手记");
  }
  function done(message) {
    if(!save())return;
    const top=screen.scrollTop;
    close();render();screen.scrollTop=top;toast(message);
  }
  function cycle() {
    if (!screen.querySelector(".rc-hero") || !rhythmCycleStore.view().visible) return;
    const month=s.rhythmHomeView.month, rows=Object.values(s.rhythmRecords||{}).filter(e=>e.date?.slice(0,7)===month&&e.date<=today()&&e.source==="user-record"&&(e.ownerAccount||e.accountRef||e.owner)===s.authPhone);
    const groups=["经期日 · 已记录","预计阶段 · 仅作参考","其他日期"].map((label,i)=>{
      const part=rows.filter(e=>{
        const m=rhythmCycleStore.mark(e.date);
        return (m.actual?0:m.predicted||m.fertile||m.ovulation?1:2)===i;
      });
      return `<details><summary>${label}　${part.length} 天</summary>${part.map(e=>`<small>${e.date} · ${esc([e.feeling,e.note].filter(Boolean).join(" · "))}</small>`).join("")||"<small>暂无感受</small>"}</details>`;
    });
    screen.querySelector(".rh-home-more")?.insertAdjacentHTML("beforebegin",block(month+" 月度回顾",`<p>阶段与感受对照 · 共记录 ${rows.length} 天</p>${groups.join("")}<small>只按日期列出本人记录，预测不代表已发生，不推断因果。</small>${b("查看提醒与预测设置","settings")}`));
  }
  function symptoms() {
    if(s.rhythmMode!=="cycle" || !rhythmCycleStore.view().visible) return;
    const field=screen.querySelector("#rhythm-note:not([readonly])");
    if(!field)return;
    field.insertAdjacentHTML("afterend",`<div class="day20-symptoms"><p>症状（选填）· 加入这一天的记录</p><div class="tw-choice">${["腹胀","腰酸","疲惫","头痛","没有不适"].map(t=>b(t,"symptom:"+t,"tw-small")).join("")}</div></div>`);
  }
  function insertSymptom(label) {
    const field=screen.querySelector("#rhythm-note:not([readonly])");
    if(!field||!rhythmCycleStore.view().visible)return;
    const tag="症状："+label, items=field.value.split("\n").filter(Boolean);
    const next=items.includes(tag)?items.filter(t=>t!==tag):[...items.filter(t=>!(t.startsWith("症状：")&&(label==="没有不适"||t==="症状：没有不适"))),tag];
    if(next.join("\n").length>500)return toast("已达到字数限制");
    field.value=next.join("\n");field.dispatchEvent(new Event("input",{bubbles:true}));
  }

  const ideas=()=>db().ideas ||= {history:[],saved:[],day:today(),index:0};
  const theme=()=>ideas().day===today()?ideas().index:0;
  const idea=()=>{
    const x=window.HaloInspiration,look=x.selected();
    return {day:today(),idx:theme(),look:look.name,text:[x.daily.keyword, x.daily.color, x.daily.number,look.name+" · "+look.clothes,x.daily.message].join("　")};
  };
  const same=(a,b)=>a.day===b.day&&a.idx===b.idx&&a.look===b.look;
  function inspire() {
    const x=window.HaloInspiration;
    const root=screen.querySelector(".ins-feature");
    if (!root)return;
    const saved=ideas().saved.some(a=>same(a,idea()));
    root.style.setProperty("--day20-tone",x.daily.tone);
    root.insertAdjacentHTML("afterend",`<section class="day20"><div class="tw-choice">
      ${b("抽个主题","draw","tw-small")}${b(saved?"取消收藏":"保存","keep","tw-small")}${b("分享","share","tw-small")}${b("历史","history","tw-small")}</div></section>`);
    screen.querySelector(".ins-pause").insertAdjacentHTML("afterend",block("继续探索",b("趣味探索 · 换个角度","explore")+(db().blocked.includes("rest")&&(!db().hideUntil?.rest||today()<db().hideUntil.rest)?b("去动静挑选课程","alternatives"):b("听一段免费放松课","course"))));
    screen.querySelectorAll(".ins-pick button").forEach(el=>el.addEventListener("click",()=>queueMicrotask(()=>{
      const k=screen.querySelector('[data-action="day20:keep"]');
      if(k)k.textContent=ideas().saved.some(a=>same(a,idea()))?"取消收藏":"保存";
    })));
  }
  function inspirationAction(cmd) {
    const d=ideas(),x=idea();
    if(cmd==="draw"){
      const count=window.HaloInspiration.palettes.length;
      d.history.unshift(x);d.day=today();d.index=(theme()+1+Math.floor(Math.random()*(count-1)))%count;
      const next=window.HaloInspiration.palettes[d.index];
      done("今日主题 · "+next.keyword);
    }
    if(cmd==="keep"){
      const saved=d.saved.find(a=>same(a,x));
      if(saved)d.saved=d.saved.filter(a=>a!==saved);else d.saved.unshift(x);
      if(!save())return;
      screen.querySelector('[data-action="day20:keep"]').textContent=saved?"保存":"取消收藏";
      toast(saved?"已取消收藏":"已保存这套灵感");
    }
    if(cmd==="history"){
      const list=rows=>rows.map(r=>`<article><b>${esc(r.day)}</b><p>${esc(r.text)}</p></article>`).join("")||"<p>还没有记录</p>";
      modal("灵感历史","<h3>收藏</h3>"+list(d.saved)+"<h3>抽取历史</h3>"+list([x,...d.history]));
    }
    if(cmd==="share")modal("分享预览",`<p>${esc(x.text)}</p><p>仅分享穿搭和生活灵感，不附身体或个人记录。</p>${b("确认分享 · 模拟","shareDone","tw-main")}`);
    if(cmd==="shareDone"){close();toast("已模拟分享，没有对外发送");}
    if(cmd==="alternatives")go("NIG-00");else if(cmd==="course")api.life.course("rest");
    if(cmd==="explore")modal("趣味探索","<p>今天，找找周围有几件"+esc(window.HaloInspiration.daily.color)+"的小物？</p><p>只是一场找颜色的游戏，不预测运势。</p>"+b("换个颜色","draw"));
  }
  function reference() {
    const id=s.current;
    if(id==="TOD-03"){
      const d=r17Day();
      return d?today()+" 身体综合分 "+d.overall+" · "+d.name:"";
    }
    if(id==="TOD-07"){
      const {date,hasReading}=activityDataState();
      return hasReading?date+" 已同步 "+(r17Day()?.steps??4862)+" 步":"";
    }
    if(id==="TOD-05"){
      const day=sleepRecordDate(),main=mainSleep(day);
      const naps=journal().entries.filter(e=>e.nap&&e.day===day).reduce((m,e)=>m+e.len,0);
      return [day,main?"主睡眠 "+duration(main.asleep):"",naps?"手记小睡 "+duration(naps):""].filter(Boolean).join(" · ");
    }
    if (id==="TOD-06"||id==="HLT-07"){
      const day=id==="HLT-07"?hrvRecordDate():s.healthDetailContext?.route===id?s.healthDetailContext.date:today();
      const v=hrvNightSeries().get(day);
      return v?day+" 夜间 HRV "+v+" ms":"";
    }
    return "";
  }
  function ask() {
    if(!s.toggles.haloBody)return modal("身体参考已关闭","<p>允许参考后，请重新选择要带入的记录。</p>"+b("查看 Halo 隐私设置","privacy"));
    const ref=reference();
    if(ref)api.halo.ask(ref,true);
  }
  function mount(id) {
    if(!s.signedIn||!s.authVerified)return;
    if(id==="TOD-12"&&s.toggles.inspiration)inspire();
    if(!allowed())return;
    if(id==="TOD-05")sleep();
    if(id==="TOD-07")activity();
    if(id==="RHY-01")cycle();
    if(id==="RHY-03")symptoms();
    if(id==="TOD-03"&&reference()){
      const old=screen.querySelector('[data-action="bw-halo"]');
      if(old)old.dataset.action="day20:ask";
      else inject(".bw-secondary-actions",b("带当天状态问 Halo","ask"));
    }
    if((id==="HLT-07"||id==="TOD-06")&&reference())inject(".hrv-readout,.energy-hrv",b("带这天的 HRV 问 Halo","ask"));
  }

  function action(a) {
    if(!a.startsWith("day20:"))return false;
    const [,cmd,arg]=a.split(":");
    if(s.current==="TOD-12"&&s.toggles.inspiration){inspirationAction(cmd);return true;}
    if(!allowed())return true;
    const data=journal(),row=data.entries.find(e=>e.id===arg);
    switch(cmd) {
      case "privacy":go("HAL-07");break;
      case "ask":ask();break;
      case "settings":go("RHY-04");break;
      case "symptom":insertSymptom(arg);break;
      case "rest":modal("醒来后感觉怎么样？",`<label>${sleepRecordDate()} · 手记<input id="day20-rest" maxlength="80" value="${esc(data.rest[sleepRecordDate()]||"")}"></label>${b("保存感受","restSave","tw-main")}`);break;
      case "restSave":
        if(!value("rest"))toast("请填写醒后感受");
        else {data.rest[sleepRecordDate()]=value("rest");done("已保存感受");}break;
      case "goal":modal("每日步数目标",`<label>目标步数<input id="day20-goal" type="number" min="1" value="${data.goal||""}"></label>${b("保存目标","goalSave","tw-main")}`);break;
      case "goalSave":{
        const n=Number(value("goal"));
        if(!Number.isSafeInteger(n)||n<1||n>99999)toast("请填写 1 至 99,999 的整数");
        else {data.goal=n;done("目标已更新");}break;
      }
      case "add":edit();break;
      case "change":if(row)edit(row);break;
      case "confirm":commit();break;
      case "remove":if(row)modal("确认删除手记？",`<p>${row.day} · ${time(row.start)}　${esc(row.kind)}。删除后无法恢复，不影响戒指记录。</p>${b("确认删除","drop:"+arg)}`);break;
      case "drop":if(row){data.entries=data.entries.filter(e=>e!==row);done("已删除这条手记");}break;
      case "period":period=arg;render();break;
    }
    return true;
  }
  return {mount,action,theme};
});
