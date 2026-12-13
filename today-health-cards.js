/* Today previews reuse the same dated readings and detail actions as Health Data. */
(() => {
  const groups = [
    { key: "sleep", title: "睡眠", keys: ["sleep"] },
    { key: "records", title: "主要记录", keys: ["energy", "activity"] },
    { key: "physiology", title: "生理指标", keys: ["heart", "hrv", "breath", "oxygen", "temperature"] },
  ];
  const tools = [
    { title: "主动测量", detail: "测量与最近结果", icon: "status", action: "go:HLT-03" },
    { title: "健康报告", detail: "14 晚报告与月度回顾", icon: "report", action: "go:TOD-09" },
  ];
  const chevron = '<span class="today-data-chevron" aria-hidden="true">›</span>';

  function render({ readings, dateLabel, esc, icon, rhythmDetail = "查看感受日历与节律记录", restricted = false, summary, showHistory, showTools }) {
    const items = new Map((Array.isArray(readings) ? readings : []).map(item => [item.key, item]));
    const collapsed = summary?.kind === "empty";
    const metric = item => {
      const empty = restricted || item.empty;
      const value = restricted ? "—" : item.value ?? "—";
      const detail = collapsed && !item.unsupported ? "" : item.detail || (empty ? "暂无记录" : "");
      const unit = empty ? "" : item.unit || "";
      const action = restricted ? null : item.action === undefined ? `health-open:${item.key}` : item.action;
      const readout = item.unsupported ? "" : `<span class="today-metric-value"><strong>${esc(value)}</strong>${unit ? `<small>${esc(unit)}</small>` : ""}</span>`;
      const content = `<span class="today-metric-top"><span class="today-data-icon" aria-hidden="true">${icon(item.icon)}</span><span class="today-metric-title">${esc(item.title)}</span>${action ? chevron : ""}</span>${readout}${detail ? `<span class="today-metric-detail">${esc(detail)}</span>` : ""}`;
      const attrs = `class="today-metric${empty ? " is-empty" : ""}" data-health-metric="${esc(item.key)}" data-metric-status="${item.unsupported ? "unsupported" : empty ? "empty" : "recorded"}"`;
      return action ? `<button type="button" ${attrs} data-action="${esc(action)}">${content}</button>` : `<div ${attrs}>${content}</div>`;
    };
    const sections = groups.map(group => {
      const selected = group.keys.map(key => items.get(key)).filter(Boolean);
      if (!selected.length) return "";
      const sleep = group.key === "sleep";
      return `<section class="today-data-group" data-today-data-group="${group.key}" ${sleep ? 'aria-label="睡眠"' : `aria-labelledby="today-data-${group.key}"`}>${sleep ? "" : `<h3 id="today-data-${group.key}">${group.title}</h3>`}<div class="today-data-grid${selected.length === 1 ? " is-single" : ""}">${selected.map(metric).join("")}</div></section>`;
    }).join("");
    const actions = showTools ? `<section class="today-data-group" aria-labelledby="today-data-tools"><h3 id="today-data-tools">测量与报告</h3><div class="today-data-grid">${tools.map(item => `<button type="button" class="today-data-tool" data-action="${item.action}"><span class="today-metric-top"><span class="today-data-icon" aria-hidden="true">${icon(item.icon)}</span><span class="today-metric-title">${item.title}</span>${chevron}</span><span class="today-metric-detail">${item.detail}</span></button>`).join("")}</div></section>` : "";
    const status = summary ? `<div class="today-data-status" data-state="${esc(summary.kind)}"><strong>${esc(summary.title)}</strong><p>${esc(summary.text)}</p></div>` : "";
    const cards = restricted ? "" : collapsed ? `<details class="today-data-metrics"><summary><span class="metrics-show">查看各项指标</span><span class="metrics-hide">收起各项指标</span>${chevron}</summary><div class="today-data-metrics-body">${sections}</div></details>` : sections;
    return `<button type="button" class="today-rhythm-entry" data-action="go:RHY-01"><span class="today-rhythm-icon" aria-hidden="true">${icon("time")}</span><span class="today-rhythm-copy"><strong>节律</strong><small>${esc(restricted ? "资料处理中" : rhythmDetail)}</small></span>${chevron}</button><section class="today-data" aria-labelledby="today-data-title"><header class="today-data-header"><div><h2 id="today-data-title">健康数据</h2><p>${esc(dateLabel)}${!restricted && [...items.values()].some(item => !item.empty) ? " · 演示数据" : ""}</p></div>${showHistory ? `<button type="button" class="today-data-history" aria-label="查看健康历史" data-action="go:HLT-00">查看历史${chevron}</button>` : ""}</header>${status}${cards}${actions}</section>`;
  }

  window.HaloTodayHealthCards = Object.freeze({ render });
})();
