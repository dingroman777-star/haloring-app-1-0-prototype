/* Frozen report presentation and explicitly synthetic review samples. No health scoring. */
(() => {
  const labels = { rest: '休息日', slow: '慢行日', usual: '平常日', energy: '活力日' };
  const colors = { rest: '#b8a6c6', slow: '#9cbbb5', usual: '#d9bd91', energy: '#c88845' };
  const day = value => new Date(value).toISOString().slice(0, 10);
  const add = (value, n) => day(Date.parse(value + 'T12:00:00Z') + n * 86400000);
  const rangeText = range => `${range.start.replaceAll('-', '.')} — ${range.end.replaceAll('-', '.')}`;
  const duration = minutes => `${Math.floor(minutes / 60)}小时${minutes % 60 ? `${minutes % 60}分` : ''}`;
  const average = rows => rows.length ? Math.round(rows.reduce((n, r) => n + r.sleepMinutes, 0) / rows.length) : null;
  const validRows = report => (Array.isArray(report.nights) ? report.nights : []).filter(r => r && (!r.status || r.status === 'valid') && typeof r.date === 'string' && r.date >= report.range.start && r.date <= report.range.end && Number.isInteger(r.sleepMinutes) && r.sleepMinutes > 0 && r.sleepMinutes <= 1440);
  function sample(report) {
    if (report.simulated !== true) return report;
    const monthly = report.type === 'monthly';
    let start = report.range.start, end = report.range.end;
    if (monthly) { start = start.slice(0, 7) + '-01'; end = day(new Date(Date.UTC(+start.slice(0, 4), +start.slice(5, 7), 0))); }
    const days = Math.round((Date.parse(end) - Date.parse(start)) / 86400000) + 1;
    const gaps = monthly ? [3, 9, 16, 21, 28] : [3, 8];
    const sleep = [402, 427, 415, 390, 440, 408, 432, 417, 401, 428, 420, 405, 438, 412];
    const weather = monthly ? ['usual','usual','slow','energy','usual','rest','slow'] : ['usual','slow','usual','energy','rest','usual','slow'];
    // Only the standalone report gallery has a separate synthetic month.
    // The full journey already supplies its actual dated sample nights.
    const galleryMonth = monthly && report.ruleVersion === 'demo-month-receipt-v1';
    const nights = galleryMonth ? Array.from({ length: days }, (_, i) => ({ id: `report-sample-month-${i}`, date: add(start, i), status: 'valid', sleepMinutes: sleep[i % sleep.length] + 15 })).filter((r, i) => !gaps.includes(i)) : validRows(report).map(r => ({ ...r }));
    if (nights.length < 3) return { ...report, nights };
    const weatherDays = nights.slice(monthly ? 2 : 6).map((r, i) => ({ date: r.date, state: weather[i % weather.length] }));
    const energyDays = monthly ? nights.slice(1, -2).map((r, i) => ({ date: r.date, state: ['usual', 'usual', 'low', 'ample', 'usual'][i % 5] })) : [];
    const previousEnd = add(start, -1), previousStart = previousEnd.slice(0, 7) + '-01';
    const previousNights = galleryMonth ? nights.map((r, i) => ({ date: add(previousStart, i), sleepMinutes: r.sleepMinutes - 23 })) : [];
    const insight = {
      version: 1, source: 'synthetic-report-sample', simulated: true,
      weatherDays, energyDays, baselineAvailable: monthly,
      nightUse: { started: monthly ? 12 : 7, completed: monthly ? 9 : 5 },
      feelings: [
        { date: nights[2].date, text: '有点累，昨晚睡得比较晚。', tags: ['有点累', '晚睡'] },
        { date: nights.at(-3).date, text: '今天还不错，午后出去走了走。', tags: ['还不错'] }
      ],
      previous: galleryMonth ? { range: { start: previousStart, end: previousEnd }, nights: previousNights } : null,
      baseline: monthly ? '这份报告不判断身体能量的长期变化。' : '这是首份14晚报告，暂不判断长期睡眠习惯。'
    };
    const result = { ...report, range: { start, end }, nights, consumerReview: insight, title: monthly ? `${Number(start.slice(5, 7))}月健康回顾` : '我的首份14晚报告' };
    return window.HALO_REPORT_DIMENSIONS ? window.HALO_REPORT_DIMENSIONS.sample(result) : result;
  }
  function icon(key) {
    const cloud = '<path d="M16 36h25a9 9 0 0 0 0-18 13 13 0 0 0-24-3 11 11 0 0 0-1 21Z"/>';
    const sun = '<circle cx="32" cy="25" r="10"/><path d="M32 8V4m0 42v-4M15 25h-4m42 0h-4M20 13l-3-3m30 30-3-3M44 13l3-3M20 37l-3 3"/>';
    const shapes = key === 'rest' ? '<path d="M35 8a17 17 0 1 0 15 25A18 18 0 0 1 35 8Z"/><path d="m15 45 3-3m-3 9 3-3"/>' : key === 'slow' ? cloud + '<path d="M12 44h28m-21 7h28"/>' : key === 'usual' ? '<circle cx="37" cy="17" r="10"/>' + cloud : sun;
    return `<svg class="weather-icon" viewBox="0 0 64 58" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${shapes}</svg>`;
  }
  function render({ report, esc, share = false, actionChosen = false }) {
    const rows = validRows(report), avg = average(rows), monthly = report.type === 'monthly';
    const c = report.consumerReview, complete = c?.version === 1 && c.simulated === true && report.simulated === true && c.source === 'synthetic-report-sample';
    const total = Math.round((Date.parse(report.range.end) - Date.parse(report.range.start)) / 86400000) + 1;
    const text = value => esc(String(value));
    const weatherRows = complete && Array.isArray(c.weatherDays) ? c.weatherDays.filter(r => labels[r.state] && r.date >= report.range.start && r.date <= report.range.end) : [];
    const counts = Object.fromEntries(Object.keys(labels).map(key => [key, weatherRows.filter(r => r.state === key).length]));
    const previousRows = complete && monthly && c.previous ? validRows({ nights: c.previous.nights, range: c.previous.range }) : [];
    const previousAvg = average(previousRows), delta = avg !== null && previousAvg !== null ? avg - previousAvg : null;
    const energyRows = complete && c.baselineAvailable && Array.isArray(c.energyDays) ? c.energyDays.filter(r => ['usual','low','ample'].includes(r.state) && r.date >= report.range.start && r.date <= report.range.end) : [];
    const energy = Object.fromEntries(['usual','low','ample'].map(key => [key, energyRows.filter(r => r.state === key).length]));
    const main = weatherRows.length ? Object.keys(labels).sort((a,b) => counts[b] - counts[a])[0] : null;
    const weather = main ? `<section class="report-block"><h2>身体天气</h2><p class="report-section-note">${text(labels[main])}${counts[main]}天，出现最多。</p><div class="report-weather-grid">${Object.keys(labels).map(key => `<div class="report-weather-card">${icon(key)}<strong>${labels[key]}</strong><small>${counts[key]}天</small></div>`).join('')}</div><div class="report-weather-bar" role="img" aria-label="${text(Object.keys(labels).map(key => `${labels[key]}${counts[key]}天`).join('，'))}">${Object.keys(labels).map(key => `<span style="width:${counts[key] / weatherRows.length * 100}%;background:${colors[key]}"></span>`).join('')}</div><p class="report-section-note">共${weatherRows.length}天有记录${weatherRows.length < total ? `，另有${total - weatherRows.length}天没有记录` : ''}。</p></section>` : '';
    const sampleLabel = report.simulated ? '<span class="report-sample-pill">模拟报告 · 非本人健康结论</span>' : '';
    if (share) return `<article class="health-reports report-complete report-share"><section class="report-summary"><span class="report-kicker">HALORING</span>${sampleLabel}<h2>我的健康报告</h2><p>睡眠与身体状态回顾</p></section><section class="report-data-note">分享文案不含日期、健康数值、感受原文或账号信息。</section><p class="report-share-message" role="status">复制后可粘贴分享，目前尚未发送。</p><button class="primary" data-action="reports:copy-share">复制文案</button><button class="reports-text-link" data-action="reports:return-detail">返回报告</button></article>`;
    const summary = monthly && delta !== null ? delta > 0 ? `平均每晚比上个月多睡${delta}分钟` : delta < 0 ? `平均每晚比上个月少睡${Math.abs(delta)}分钟` : '平均睡眠时长与上个月相同' : avg !== null ? `${monthly ? '这个月' : `这${rows.length}晚`}，平均睡了${duration(avg)}` : '这段时间的睡眠记录';
    const intro = complete ? monthly ? `本月有${rows.length}晚可用睡眠记录${previousRows.length ? `，上个月有${previousRows.length}晚` : ''}。` : `本次报告包括${rows.length}晚睡眠记录，以及身体天气和你填写的感受。` : '这份历史报告只保存了睡眠记录，其他内容暂时无法查看。';
    const facts = `<div class="report-key-facts"><div><span>有记录的夜晚</span><strong>${rows.length}<small> / ${total}晚</small></strong></div><div><span>平均每晚睡眠</span><strong>${avg === null ? '暂无记录' : text(duration(avg))}</strong></div></div>`;
    const findings = [];
    if (avg !== null) findings.push({ title: monthly ? `本月平均睡眠${duration(avg)}` : `最短${duration(Math.min(...rows.map(r=>r.sleepMinutes)))}，最长${duration(Math.max(...rows.map(r=>r.sleepMinutes)))}`, body: monthly && delta !== null ? `上个月平均${duration(previousAvg)}。这里只比较时长，不评价睡眠质量。` : '每晚的睡眠时长见下方图表。', source: `戒指睡眠记录 · ${rows.length}晚` });
    if (monthly && energyRows.length) findings.push({ title: `身体能量偏低${energy.low}天`, body: `另有${energy.usual}天接近平时水平，${energy.ample}天较充足。`, source: `身体能量记录 · ${energyRows.length}天有记录` });
    else if (!monthly && main) findings.push({ title: `${labels[main]}${counts[main]}天，出现最多`, body: `休息日${counts.rest}天、慢行日${counts.slow}天、平常日${counts.usual}天、活力日${counts.energy}天。`, source: `身体天气 · ${weatherRows.length}天有记录` });
    if (complete && c.feelings?.length) findings.push({ title: `你记了${c.feelings.length}次感受`, body: `${c.feelings[0].date.replaceAll('-', '.')}，你写下：“${c.feelings[0].text}”`, source: '来自你的感受记录' });
    const dimensions = window.HALO_REPORT_DIMENSION_VIEW ? window.HALO_REPORT_DIMENSION_VIEW({ report, esc, actionChosen, weatherSummary: main ? { name: labels[main], days: counts[main], count: weatherRows.length, missing: total-weatherRows.length } : null }) : null;
    const findingsHTML = `<section class="report-block"><h2>${monthly ? '本月主要发现' : '这段时间的主要发现'}</h2><div class="report-findings">${(dimensions?.findings || findings).slice(0,3).map((r,i)=>`<article class="report-finding"><span class="report-finding-number">0${i+1}</span><div><h3>${text(r.title)}</h3><p>${text(r.body)}</p><small>${text(r.source)}</small></div></article>`).join('')}</div></section>`;
    const byDate = new Map(rows.map(r => [r.date, r]));
    const chart = avg === null ? '' : `<section class="report-block report-chart"><h2>每晚睡眠时长</h2><p class="report-section-note">单位：小时。空白日期没有可用记录。</p><svg viewBox="0 0 320 132" role="img" aria-label="${text(rows.map(r => `${r.date}，${duration(r.sleepMinutes)}`).join('；'))}"><line x1="20" x2="316" y1="106" y2="106" stroke="#ded4c4"/><line x1="20" x2="316" y1="26" y2="26" stroke="#ded4c4" stroke-dasharray="3 4"/><text x="0" y="109" font-size="9" fill="#76634c">0</text><text x="0" y="29" font-size="9" fill="#76634c">10</text>${Array.from({length:total},(_,i)=>{const r=byDate.get(add(report.range.start,i)),width=286/total;return r ? `<rect x="${22+i*width}" y="${106-r.sleepMinutes/60*8}" width="${Math.max(2,width-3)}" height="${r.sleepMinutes/60*8}" rx="2" fill="#b78957"><title>${text(r.date)}：${text(duration(r.sleepMinutes))}</title></rect>` : '';}).join('')}<text x="20" y="127" font-size="10" fill="#76634c">${text(report.range.start.slice(5).replace('-','.'))}</text><text x="315" y="127" font-size="10" fill="#76634c" text-anchor="end">${text(report.range.end.slice(5).replace('-','.'))}</text></svg></section>`;
    const compare = previousAvg === null ? '' : `<section class="report-block"><h2>与上个月相比</h2><p class="report-section-note">${text(rangeText(c.previous.range))} → ${text(rangeText(report.range))}</p><div class="report-compare"><div><span>上个月平均睡眠</span><strong>${text(duration(previousAvg))}</strong><small>${previousRows.length}晚有记录</small></div><div><span>这个月平均睡眠</span><strong>${text(duration(avg))}</strong><small>${rows.length}晚有记录</small></div></div><p class="report-section-note">只比较有可用记录的夜晚。</p></section>`;
    const feeling = complete && c.feelings?.length ? `<section class="report-block report-feeling"><h2>你记下的感受</h2>${c.feelings.map(r=>`<blockquote>${text(r.text)}<cite>${text(r.date.replaceAll('-','.'))}</cite></blockquote>`).join('')}</section>` : '';
    const energyBlock = monthly && energyRows.length ? `<details class="report-disclosure report-block"><summary>身体能量记录</summary><p>偏低${energy.low}天，接近平时水平${energy.usual}天，较充足${energy.ample}天。</p><p>共${energyRows.length}天有记录，另有${total-energyRows.length}天未记录。这里回顾已有状态，不判断身体能量的长期变化。</p></details>` : '';
    const nightUse = complete && c.nightUse ? `<details class="report-disclosure report-block"><summary>睡前内容使用记录</summary><p>播放过${c.nightUse.started}次，其中${c.nightUse.completed}次播到结束。</p></details>` : '';
    const detail = `<details class="report-disclosure report-block"><summary>查看纳入报告的${rows.length}晚记录</summary>${rows.map(r=>`<div class="reports-sleep-row"><time>${text(r.date)}</time><span>${text(duration(r.sleepMinutes))}</span></div>`).join('')}</details>`;
    const action = `<section class="report-action"><span class="report-kicker">${monthly ? '下月建议' : '本周建议'}</span><h3>睡前试一段放松音频</h3><p>先选一段短的，听不完也可以随时停下。</p>${actionChosen ? '<p role="status">已选择，未开启提醒。</p><button class="primary" data-action="reports:night-content">选择音频</button>' : '<button class="primary" data-action="reports:choose-action">选择这条建议</button>'}<button class="reports-text-link" data-action="reports:feeling">记下今天的感受 ›</button></section>`;
    return `<article class="health-reports report-complete">
      <section class="report-summary"><span class="report-kicker">${monthly ? '月度报告 · MONTHLY REPORT' : '首份14晚报告 · FIRST REPORT'}</span>${sampleLabel}<h2>${text(summary)}</h2><p>${text(intro)}</p><p class="report-cover-meta">${text(rangeText(report.range))}</p>${facts}</section>
      ${report.sourceChanged ? '<p class="reports-change-note">部分来源记录已变更。这份历史报告未重新计算。</p>' : ''}
      ${findingsHTML}${dimensions?.html || ''}${monthly && dimensions?.findings && weather ? `<details class="report-disclosure report-block"><summary>身体天气 · ${text(labels[main])}${counts[main]}天，出现最多</summary>${weather}</details>` : weather}${energyBlock}${dimensions?.findings ? `<details class="report-disclosure report-block"><summary>${monthly ? '逐晚图表与上月对照' : '查看每晚睡眠图表'}</summary>${compare}${chart}</details>` : compare + chart}${dimensions?.findings && feeling ? `<details class="report-disclosure report-block"><summary>你记下的感受 · ${c.feelings.length}次</summary>${feeling}</details>` : feeling}${nightUse}${dimensions?.action || action}
      <details class="report-disclosure report-block"><summary>这份报告用了哪些记录？</summary>
        <p>本期共${total}天，使用了${rows.length}晚睡眠记录${total > rows.length ? `，另有${total-rows.length}晚没有可用记录` : ''}。</p>
        <p>${complete ? `${monthly ? '身体天气、身体能量' : '身体天气'}、感受与练习来自各自的模拟记录。这里的数字和文字均为完整报告的合成示例，不是从你的健康数据计算。` : '只展示报告生成时已保存的内容。未提供的维度不推算、不补值。'}</p>
        ${complete ? `<p>${monthly ? '这份报告不判断身体能量的长期变化。' : '这是首份14晚报告，暂不判断长期睡眠习惯。'}</p>` : ''}
        ${dimensions?.analysis?.source === 'synthetic-dimensions-v1' ? `<p>本页作息、清醒时长、本人排班${monthly ? '、夜间心率与HRV、步数和饮酒情况' : ''}也分别来自合成示例。各维度有自己的记录日期，没有用缺失值补零，也没有从睡眠时长反推心率或HRV。</p>` : ''}
        <p>报告生成于${text(new Date(report.generatedAt).toLocaleDateString('zh-CN'))}，此后不随今日记录自动改变。</p>
      </details>${detail}
      <div class="report-footer-actions"><button class="secondary" data-action="reports:share">预览分享文案</button><button class="reports-text-link" data-action="reports:health">查看健康数据 ›</button><button class="reports-text-link" data-action="reports:home">返回我的报告</button></div>
      <p class="reports-footer">报告供日常健康管理参考，不替代医疗诊断。</p></article>`;
  }
  window.HALO_REPORT_DETAIL = { sample, render };
})();
