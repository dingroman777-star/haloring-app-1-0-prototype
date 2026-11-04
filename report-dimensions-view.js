/* Consumer presentation of dated report analysis, never a diagnostic score. */
(() => {
  const clock = value => { const n = (Math.round(value) % 1440 + 1440) % 1440; return `${String(Math.floor(n / 60)).padStart(2,'0')}:${String(n % 60).padStart(2,'0')}`; };
  const duration = value => { const n = Math.round(value); return `${Math.floor(n / 60)}小时${n % 60 ? `${n % 60}分` : ''}`; };
  const short = value => value.slice(5).replace('-', '.');
  const period = value => `${short(value.start)}—${short(value.end)} · ${value.count}晚`;
  const deltaText = (a, b) => Math.round(b) === Math.round(a) ? '前后7晚的平均睡眠时长相同' : `最近7晚平均${b > a ? '多' : '少'}睡约${Math.abs(Math.round(b) - Math.round(a))}分钟`;
  window.HALO_REPORT_DIMENSION_VIEW = function ({ report, esc, weatherSummary = null }) {
    const api = window.HALO_REPORT_DIMENSIONS;
    if (!api) return null;
    const a = api.analyze(report), monthly = report.type === 'monthly';
    const t = value => esc(String(value));
    const mini = (label,value,note='') => `<div><span>${t(label)}</span><strong>${t(value)}</strong>${note ? `<small>${t(note)}</small>` : ''}</div>`;
    const section = (id,title,body,extra='') => `<section id="report-${id}" class="report-block report-analysis ${extra}"><details class="report-analysis-details"${id==='weeks'||id==='timing'&&!monthly?' open':''}><summary><h2 tabindex="-1">${t(title)}</h2></summary>${body}</details></section>`;
    const note = value => `<p class="report-section-note">${t(value)}</p>`;
    const findings = [];
    const sections = [], links = [];
    const s = a.sleep;
    if (s?.earlier?.count === 7 && s?.later?.count === 7) {
      const x=s.earlier,y=s.later;
      if(!monthly)findings.push({title:deltaText(x.avg,y.avg),body:`较早7晚平均${duration(x.avg)}，最近7晚平均${duration(y.avg)}。`,source:`${period(x)} / ${period(y)}`});
      sections.push(section('change','前后7晚，睡了多久',`<div class="report-compare">${mini('较早7晚',duration(x.avg),period(x))}${mini('最近7晚',duration(y.avg),period(y))}</div>${note('只取有记录的夜晚，各7晚，日期可能不连续。')}`));
      links.push(['change','前后变化']);
    }
    if (a.timing) {
      const v=a.timing;
      const timingFinding={title:`最早${clock(v.onsetMin)}入睡，最晚${v.onsetMax>=1440?'次日':''}${clock(v.onsetMax)}`,body:v.midnightOrLaterCount?`其中有${v.midnightOrLaterCount}晚在零点或之后入睡。`:`这${v.count}晚都在零点前入睡。`,source:`戒指估算入睡时间 · ${v.count}晚模拟记录`};
      if(!monthly)findings.unshift(timingFinding);
      sections.unshift(section('timing','几点入睡，几点醒来',`<div class="report-compare">${mini('入睡时间',clock(v.onsetMedian),`${v.count}晚的中间值`)}${mini('醒来时间',clock(v.wakeMedian),`${v.count}晚的中间值`)}</div><details class="report-disclosure"><summary>作息波动与统计说明</summary><p>入睡时间中间一半的记录相差${Math.round(v.onsetIqr)}分钟，醒来时间相差${Math.round(v.wakeIqr)}分钟。</p><p>使用实际入睡和最终醒来时间，按同一时区处理跨午夜记录。中间值取排序后居中的时间，不是你设置的上床或唤醒目标。</p></details>`));
      links.unshift(['timing','作息']);
    }
    if(s){
      if(!monthly)findings.push({title:`最短与最长相差${Math.round(s.max-s.min)}分钟`,body:`最短${duration(s.min)}，最长${duration(s.max)}。`,source:`睡眠时长 · ${s.count}晚`});
      const dateList = dates => dates.map(short).join('、');
      sections.push(section('variation','睡得最短和最长的夜晚',`<div class="report-compare">${mini('睡得最短',duration(s.min),dateList(s.minDates))}${mini('睡得最长',duration(s.max),dateList(s.maxDates))}</div>${note(s.min===s.max?'这些夜晚的睡眠时长相同。':'可以回想这些日期的作息和感受；单凭时长还不能判断睡得好不好。')}<details class="report-disclosure"><summary>更多时长统计</summary><p>睡眠时长中间值为${duration(s.median)}；中间一半记录的时长跨度为${Math.round(s.iqr)}分钟。</p></details>`));
    }
    if(monthly && a.weeks?.length){
      const weeks=a.weeks;
      const recorded=weeks.filter(w=>w.count>0),values=recorded.map(w=>w.avg);
      const low=Math.round(Math.min(...values)),high=Math.round(Math.max(...values));
      if(recorded.length>1)findings.unshift({title:low===high?`各段平均都约${duration(low)}`:`各段平均睡眠，最多相差约${high-low}分钟`,body:`各段平均在${duration(low)}到${duration(high)}之间；具体日期见下表。`,source:`本月${s.count}晚睡眠记录 · 按日期分段`});
      sections.unshift(section('weeks','本月各时段的睡眠',`<div class="report-period-list">${weeks.map(w=>`<div><span>${t(short(w.start))}—${t(short(w.end))}<small>${w.count}晚有记录</small></span><strong>${w.avg===null?'无可用记录':t(duration(w.avg))}</strong></div>`).join('')}</div>${note('从本月1日开始，每7天分一段；月末不足7天的部分单列。缺失夜晚不计入平均值。')}`));
      links.unshift(['weeks','月内变化']);
    }
    if(monthly && a.recovery?.earlier?.count===7 && a.recovery?.later?.count===7){
      const r=a.recovery,x=r.earlier,y=r.later;
      if(!weatherSummary)findings.push({title:`夜间静息心率从${x.rhr}变为${y.rhr}次/分`,body:`同一批夜晚的HRV从${x.hrv}变为${y.hrv}毫秒。`,source:`较早7晚与最近7晚；只描述变化，不判定恢复改善`});
      sections.push(section('recovery','夜间静息心率与HRV',`<p>HRV看的是相邻心跳间隔的变化，单位是毫秒。它和每分钟心跳多少次是两回事。</p>${note(`${period(x)} / ${period(y)}`)}<div class="report-recovery-table"><div><span></span><span>较早7晚</span><span>最近7晚</span></div><div><span>静息心率<small>次/分</small></span><strong>${t(x.rhr)}</strong><strong>${t(y.rhr)}</strong></div><div><span>HRV<small>毫秒</small></span><strong>${t(x.hrv)}</strong><strong>${t(y.hrv)}</strong></div></div>${note('两项使用相同日期的夜间记录。HRV升降或心率变化，不能单独说明压力或恢复情况。')}<details class="report-disclosure"><summary>这些数值怎么比较</summary><p>本页为夜间汇总的模拟数据。正式比较须使用相同设备、相同测量方式的记录，不和其他设备混算。</p></details>`));
      links.push(['recovery','心率与HRV']);
    }
    if(a.schedule?.work?.count>=3 && a.schedule?.rest?.count>=3){
      const x=a.schedule.work,y=a.schedule.rest;
      const hasTiming=x.timingCount>=3&&y.timingCount>=3;
      sections.push(`<details class="report-disclosure report-block"><summary>工作日与休息日有什么不同</summary><div class="report-compare">${mini('工作日',duration(x.avg),`${x.count}晚`)}${mini('休息日',duration(y.avg),`${y.count}晚`)}</div>${hasTiming?`<p>入睡时间的中间值：工作日${t(clock(x.onset))}，休息日${t(clock(y.onset))}。醒来时间分别为${t(clock(x.wake))}和${t(clock(y.wake))}（各${x.timingCount}晚、${y.timingCount}晚）。</p>`:''}<p>按本人填写的排班分组，没有把周六日自动当作休息日；不是身体天气中的“休息日”。</p></details>`);
    }
    if(a.continuity){const v=a.continuity;if(monthly)findings.splice(1,0,{title:`入睡后，每晚平均清醒${Math.round(v.avgAwake)}分钟`,body:`最少${Math.round(v.min)}分钟，最多${Math.round(v.max)}分钟，指一晚累计的清醒时间。`,source:`${v.count}晚有清醒记录 · 设备估算，不用于诊断`});sections.push(`<details class="report-disclosure report-block"><summary>夜间清醒情况</summary><p>${v.count}晚中，每晚平均清醒${Math.round(v.avgAwake)}分钟，最少${Math.round(v.min)}分钟，最多${Math.round(v.max)}分钟。</p><p>使用睡眠窗口内的清醒记录，未把入睡到醒来的整个时间段当成睡眠时长。设备估算不用于诊断睡眠障碍。</p></details>`);}
    if(monthly && weatherSummary)findings.push({title:`有记录的${weatherSummary.count}天里，${weatherSummary.days}天是${weatherSummary.name}`,body:`这是出现最多的一种身体天气；四种状态的分布可在下方展开查看。`,source:`身体天气记录 · 另有${weatherSummary.missing}天未记录`});
    if(monthly && a.habit?.yes?.count>=3 && a.habit?.no?.count>=3){
      const h=a.habit;
      findings.push({title:`有饮酒记录的${h.yes.count}晚，平均睡${duration(h.yes.avg)}`,body:`明确记录未饮酒的${h.no.count}晚，平均睡${duration(h.no.avg)}。`,source:'两组记录的差别，不能解释为饮酒造成'});
      sections.push(section('habits','饮酒记录与当晚睡眠',`<div class="report-compare">${mini('明确记录饮酒',`约${duration(h.yes.avg)}`,`${h.yes.count}晚`)}${mini('明确记录未饮酒',`约${duration(h.no.avg)}`,`${h.no.count}晚`)}</div>${note(`按分钟取整后，两组平均相差约${Math.abs(Math.round(h.yes.avg)-Math.round(h.no.avg))}分钟。另有${s.count-h.yes.count-h.no.count}晚没有填写饮酒情况，不参与对照。`)}<p>作息和活动等因素也可能不同。这是记录对照，不能说明由饮酒造成。</p>`));
      links.push(['habits','习惯对照']);
    }
    if(monthly && a.activity){const v=a.activity;sections.push(`<details class="report-disclosure report-block"><summary>活动量与睡眠记录</summary><p>${v.count}天有步数记录，日均${Math.round(v.avgSteps).toLocaleString('zh-CN')}步。其中${v.pairedCount}天同时有睡眠记录。</p>${v.low?.count>=3&&v.high?.count>=3?`<div class="report-compare">${mini('步数较少的记录',duration(v.low.avgSleep),`${v.low.count}晚`)}${mini('步数较多的记录',duration(v.high.avgSleep),`${v.high.count}晚`)}</div><p>按同一记录日期配对，不代表前一天的活动与随后一晚睡眠的关系。步数较多也不等于运动强度更高。这里只对照记录，不判断因果。</p>`:''}</details>`);}
    if(!report.simulated || !report.analysisData?.simulated || a.source!=='synthetic-dimensions-v1')return {analysis:a,findings:null,html:sections.join(''),action:null};
    const navigation=links.length?`<nav class="report-analysis-nav" aria-label="报告分析目录">${links.map(([id,name])=>`<button type="button" data-action="reports:section:${id}">${t(name)}</button>`).join('')}</nav>`:'';
    const canCompare=s && s.min<s.max;
    const action=`<section class="report-action"><span class="report-kicker">接下来可以做什么</span><h3>${canCompare?'回看睡得最短和最长的夜晚':'今天睡醒后觉得怎么样？'}</h3><p>${canCompare?'先看看是哪几天，回想那天有没有晚睡，或是什么特别的感受。':'比平时累，还是差不多？可以写一句，和睡眠记录一起回看。'}</p>${canCompare?'<button class="primary" data-action="reports:section:variation">对照日期和时长</button>':''}<button class="${canCompare?'secondary':'primary'}" data-action="reports:feeling">记录今天睡醒后的感受</button><button class="reports-text-link" data-action="reports:night-content">查看睡前内容 ›</button></section>`;
    return {analysis:a,findings:findings.slice(0,3),html:navigation+sections.join(''),action};
  };
})();
