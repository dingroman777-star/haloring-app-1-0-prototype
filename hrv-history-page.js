/* Render the nightly HRV view. The caller owns demo data, date selection and routing. */
(() => {
  const readoutAvailable = (value) => Number.isFinite(value) && value > 0;
  const chevron = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="m9 5 7 7-7 7"/></svg>';
  const emptyMessages = {
    none: "这一天暂无记录",
    limited: "这一晚记录不完整",
    unbound: "连接戒指后开始记录",
    privacy: "资料处理中，暂不显示读数"
  };

  function render({ header, dateLabel, value, reason, history, explain, esc }) {
    const restricted = reason === "privacy" || reason === "unbound";
    const hasValue = !restricted && reason !== "limited" && readoutAvailable(value);
    const rows = restricted ? [] : history;
    const summary = `<section class="hrv-readout" aria-label="当日夜间 HRV">
      <div class="hrv-readout-top"><span class="hrv-readout-date">${esc(dateLabel)}</span><span class="hrv-readout-badge">演示数据</span></div>
      <div class="hrv-readout-value">${hasValue ? `<strong>${esc(String(value))}</strong> <span>ms</span>` : '<strong aria-hidden="true">—</strong>'}</div>
      <p class="hrv-readout-meta">${hasValue ? "夜间估算 · 按醒来日期查看" : (emptyMessages[reason] || emptyMessages.none)}</p>
    </section>`;
    const historyRows = rows.length ? rows.map((day) => {
      const recorded = readoutAvailable(day.value);
      return `<button type="button" class="hrv-history-row" data-action="hrv-date:${esc(day.date)}"${day.selected ? ' aria-current="date"' : ""}>
        <span class="hrv-history-label">${esc(day.label)}</span>
        <span class="hrv-history-value${recorded ? "" : " is-empty"}">${recorded ? `<b>${esc(String(day.value))}</b> <small>ms</small>` : '<span aria-hidden="true">—</span> <small>暂无记录</small>'}</span>
        ${chevron}
      </button>`;
    }).join("") : `<p class="hrv-history-empty">${reason === "unbound" ? "连接戒指后可在这里回看。" : "暂无历史记录。"}</p>`;
    const historyPanel = reason === "privacy" ? "" : `<details class="hrv-history-panel"><summary><span>历史记录</span>${chevron}</summary><div class="hrv-history-list">${historyRows}</div></details>`;
    return `<article class="hrv-history-page">${header}${summary}${historyPanel}${explain ? `<div class="sleep-disclosures hrv-history-explain">${explain}</div>` : ""}</article>`;
  }

  window.HaloHrvHistoryPage = Object.freeze({ render });
})();
