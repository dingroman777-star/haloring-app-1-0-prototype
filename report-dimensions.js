/* Frozen-report descriptive dimensions. Synthetic examples are never measurements. */
(() => {
  const DAY = 86400000;
  const round = value => Math.round(value * 10) / 10;
  const mean = values => values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null;
  const avg = values => values.length ? round(mean(values)) : null;
  function dateNumber(value) {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
    const stamp = Date.parse(`${value}T12:00:00Z`);
    return Number.isFinite(stamp) && new Date(stamp).toISOString().slice(0, 10) === value ? stamp : null;
  }
  const dateAt = stamp => new Date(stamp).toISOString().slice(0, 10);
  function rangeOf(report) {
    const start = dateNumber(report?.range?.start), end = dateNumber(report?.range?.end);
    return start !== null && end !== null && start <= end ? { start, end, days: Math.round((end - start) / DAY) + 1 } : null;
  }
  function rowsIn(rows, range, accepts) {
    if (!range || !Array.isArray(rows)) return [];
    const seen = new Set();
    return rows.filter(row => {
      const date = dateNumber(row?.date);
      if (date === null || date < range.start || date > range.end || seen.has(row.date) || !accepts(row)) return false;
      seen.add(row.date);
      return true;
    }).slice().sort((a, b) => a.date.localeCompare(b.date));
  }
  const nightsIn = (report, range) => rowsIn(report?.nights, range, row => (!row.status || row.status === 'valid') && Number.isInteger(row.sleepMinutes) && row.sleepMinutes > 0 && row.sleepMinutes <= 1440);
  function quantile(values, fraction) {
    if (!values.length) return null;
    const sorted = values.slice().sort((a, b) => a - b), at = (sorted.length - 1) * fraction;
    const lower = Math.floor(at), upper = Math.ceil(at);
    return sorted[lower] + (sorted[upper] - sorted[lower]) * (at - lower);
  }
  const median = values => values.length ? round(quantile(values, .5)) : null;
  const iqr = values => values.length ? round(quantile(values, .75) - quantile(values, .25)) : null;
  // A night starts at noon: 00:30 and 24:30 have the same value, 1470.
  const nightMinute = value => Number.isFinite(value) && value >= 0 && value < 2160 ? value % 1440 + (value % 1440 < 720 ? 1440 : 0) : null;
  function windowFor(row, night) {
    const onset = nightMinute(row.onsetMinutes);
    if (onset === null || !Number.isFinite(row.wakeMinutes) || row.wakeMinutes < 0 || row.wakeMinutes >= 4320 || !Number.isFinite(row.awakeMinutes) || row.awakeMinutes < 0 || row.awakeMinutes > 1440) return null;
    let wake = row.wakeMinutes;
    if (wake < 1440) {
      wake += Math.floor(onset / 1440) * 1440;
      if (wake <= onset) wake += 1440;
    }
    if (wake <= onset || wake - onset > 1440 || Math.abs(wake - onset - row.awakeMinutes - night.sleepMinutes) > .001) return null;
    return { date: row.date, onsetMinutes: onset, wakeMinutes: wake, awakeMinutes: row.awakeMinutes };
  }
  function ends(rows, summarize) {
    // At most seven records at each end; short reports never reuse a record.
    const firstCount = Math.min(7, Math.ceil(rows.length / 2)), lastCount = Math.min(7, Math.floor(rows.length / 2));
    return { earlier: firstCount ? summarize(rows.slice(0, firstCount)) : null, later: lastCount ? summarize(rows.slice(-lastCount)) : null };
  }
  const span = rows => ({ count: rows.length, start: rows[0].date, end: rows.at(-1).date, dates: rows.map(row => row.date) });
  const sleepGroup = rows => rows.length ? { ...span(rows), avg: avg(rows.map(row => row.sleepMinutes)) } : null;
  const recoveryGroup = rows => rows.length ? { ...span(rows), hrv: avg(rows.map(row => row.hrvMs)), rhr: avg(rows.map(row => row.rhrBpm)) } : null;
  function calendar(range, desired) {
    if (!range) return [];
    const count = Math.min(range.days, desired);
    return Array.from({ length: count }, (_, i) => dateAt(range.start + (count === 1 ? 0 : Math.round(i * (range.days - 1) / (count - 1))) * DAY));
  }
  function sample(report) {
    if (report?.simulated !== true) return report;
    const range = rangeOf(report), nights = nightsIn(report, range), monthly = report.type === 'monthly';
    const onset = [1395, 1420, 1455, 1410, 1385, 1470, 1430, 1405, 1440, 1380, 1460, 1415, 1390, 1435];
    const awake = [21, 34, 17, 28, 19, 40, 25, 15, 32, 23, 18, 36, 20, 27];
    // Explicit demo personal roster, deliberately unrelated to weekdays or body weather.
    const roster = ['work', 'rest', 'work', 'work', 'rest', 'work', 'rest', 'work', 'work', 'rest', 'work', 'rest', 'work', 'rest'];
    const sleepWindows = nights.map((night, i) => ({ date: night.date, onsetMinutes: onset[i % onset.length], wakeMinutes: onset[i % onset.length] + night.sleepMinutes + awake[i % awake.length], awakeMinutes: awake[i % awake.length] }));
    const recovery = monthly ? calendar(range, 24).map((date, i) => ({ date, hrvMs: [44, 47, 42, 46, 45, 43, 48, 46, 49, 44, 47, 45][i % 12] + (i >= 12 ? 2 : 0), rhrBpm: [61, 60, 62, 60, 59, 61, 60, 60, 59, 61, 58, 60][i % 12] - (i >= 12 ? 1 : 0), window: 'night-summary', metricDefinition: 'demo-only' })) : [];
    const steps = [6200, 3900, 8100, 5100, 7000, 4200, 9200, 4800, 6600, 5300, 7800, 3500, 8500, 6100, 4400, 7300, 5700, 8900, 4600, 6800];
    const activity = calendar(range, monthly ? 20 : 12).map((date, i) => ({ date, steps: steps[i % steps.length] }));
    const contexts = monthly ? nights.filter((_, i) => i % 5 !== 2).map((night, i) => ({ date: night.date, alcohol: i % 4 === 0 })) : [];
    return { ...report, analysisData: {
      version: 1, source: 'synthetic-dimensions-v1', simulated: true,
      sleepWindows, recovery, activity, contexts,
      schedule: nights.map((night, i) => ({ date: night.date, kind: roster[i % roster.length] })),
      timeBasis: 'local-clock-minutes-noon-boundary',
      timeBasisNote: '以本地时钟分钟表示，夜晚以中午为界；次日凌晨加1440分钟，不是从用户目标作息读取。',
      sleepWindowsNote: '每晚时段与清醒分钟均为合成示例，仅与已冻结睡眠时长保持算术一致，不是设备实测。',
      scheduleNote: '本人排班的合成示例，逐日明确记录工作或休息；不按星期推断，也不使用身体天气分类。',
      recoveryNote: '独立日期样例；均为night-summary采样窗口、demo-only指标口径。仅描述HRV与静息心率，不对应特定HRV算法，不生成恢复评分或生理结论。',
      activityNote: '独立日期步数示例；只按相同记录日期配对睡眠，不代表前一日运动，也不能说明因果。',
      contextsNote: '每条均显式记录饮酒是或否；没有记录的日期不归为否。'
    } };
  }
  function analyze(report) {
    const range = rangeOf(report), nights = nightsIn(report, range), byDate = new Map(nights.map(row => [row.date, row]));
    const candidate = report?.analysisData?.version === 1 ? report.analysisData : {};
    const data = candidate.simulated === true && report?.simulated !== true ? {} : candidate;
    const windows = rowsIn(data.sleepWindows, range, row => byDate.has(row.date) && windowFor(row, byDate.get(row.date)) !== null).map(row => windowFor(row, byDate.get(row.date)));
    const windowDates = new Map(windows.map(row => [row.date, row]));
    const sleepValues = nights.map(row => row.sleepMinutes), onsetValues = windows.map(row => row.onsetMinutes), wakeValues = windows.map(row => row.wakeMinutes);
    const sleep = nights.length ? { count: nights.length, avg: avg(sleepValues), median: median(sleepValues), min: Math.min(...sleepValues), max: Math.max(...sleepValues), minDates: nights.filter(row => row.sleepMinutes === Math.min(...sleepValues)).map(row => row.date), maxDates: nights.filter(row => row.sleepMinutes === Math.max(...sleepValues)).map(row => row.date), iqr: iqr(sleepValues), ...ends(nights, sleepGroup) } : null;
    const timing = windows.length ? { count: windows.length, onsetMedian: median(onsetValues), wakeMedian: median(wakeValues), onsetMin: Math.min(...onsetValues), onsetMax: Math.max(...onsetValues), wakeMin: Math.min(...wakeValues), wakeMax: Math.max(...wakeValues), midnightOrLaterCount: onsetValues.filter(value => value >= 1440).length, onsetIqr: iqr(onsetValues), wakeIqr: iqr(wakeValues) } : null;
    const weeks = [];
    if (report?.type === 'monthly' && nights.length && range) {
      for (let start = range.start, index = 1; start <= range.end; start += 7 * DAY, index++) {
        const end = Math.min(range.end, start + 6 * DAY), rows = nights.filter(row => dateNumber(row.date) >= start && dateNumber(row.date) <= end);
        weeks.push({ index, start: dateAt(start), end: dateAt(end), dates: rows.map(row => row.date), count: rows.length, avg: avg(rows.map(row => row.sleepMinutes)) });
      }
    }
    const roster = rowsIn(data.schedule, range, row => row.kind === 'work' || row.kind === 'rest');
    function rosterGroup(kind) {
      const rows = roster.filter(row => row.kind === kind && byDate.has(row.date)), timeRows = rows.map(row => windowDates.get(row.date)).filter(Boolean);
      return rows.length ? { count: rows.length, dates: rows.map(row => row.date), timingCount: timeRows.length, onset: median(timeRows.map(row => row.onsetMinutes)), wake: median(timeRows.map(row => row.wakeMinutes)), avg: avg(rows.map(row => byDate.get(row.date).sleepMinutes)) } : null;
    }
    const work = rosterGroup('work'), rest = rosterGroup('rest');
    const schedule = work || rest ? { work, rest } : null;
    const awakeValues = windows.map(row => row.awakeMinutes);
    const continuity = windows.length ? { count: windows.length, avgAwake: avg(awakeValues), min: Math.min(...awakeValues), max: Math.max(...awakeValues) } : null;
    // Different/unknown metric definitions are not mixed into this demo comparison.
    const recoveryRows = rowsIn(data.recovery, range, row => Number.isFinite(row.hrvMs) && row.hrvMs > 0 && Number.isFinite(row.rhrBpm) && row.rhrBpm > 0 && row.window === 'night-summary' && row.metricDefinition === 'demo-only');
    const recovery = recoveryRows.length ? { count: recoveryRows.length, window: 'night-summary', metricDefinition: 'demo-only', ...ends(recoveryRows, recoveryGroup) } : null;
    const contextRows = rowsIn(data.contexts, range, row => typeof row.alcohol === 'boolean');
    const withContext = contextRows.filter(row => byDate.has(row.date));
    const yesRows = withContext.filter(row => row.alcohol), noRows = withContext.filter(row => !row.alcohol);
    const habitGroup = rows => rows.length ? { count: rows.length, dates: rows.map(row => row.date), avg: avg(rows.map(row => byDate.get(row.date).sleepMinutes)) } : null;
    const habit = withContext.length ? { yes: habitGroup(yesRows), no: habitGroup(noRows), delta: yesRows.length && noRows.length ? round(mean(yesRows.map(row => byDate.get(row.date).sleepMinutes)) - mean(noRows.map(row => byDate.get(row.date).sleepMinutes))) : null } : null;
    const activityRows = rowsIn(data.activity, range, row => Number.isFinite(row.steps) && Number.isInteger(row.steps) && row.steps >= 0);
    const pairs = activityRows.filter(row => byDate.has(row.date)), threshold = median(pairs.map(row => row.steps));
    const activityGroup = rows => rows.length ? { count: rows.length, dates: rows.map(row => row.date), avgSteps: avg(rows.map(row => row.steps)), avgSleep: avg(rows.map(row => byDate.get(row.date).sleepMinutes)) } : null;
    const activity = activityRows.length ? { count: activityRows.length, avgSteps: avg(activityRows.map(row => row.steps)), pairedCount: pairs.length, grouping: 'paired-date-median-steps', thresholdSteps: threshold, low: activityGroup(pairs.filter(row => row.steps <= threshold)), high: activityGroup(pairs.filter(row => row.steps > threshold)) } : null;
    const coverage = rows => ({ count: rows.length, dates: rows.map(row => row.date), missingDays: range ? range.days - rows.length : null });
    return {
      version: 1, source: typeof data.source === 'string' ? data.source : null, simulated: report?.simulated === true,
      sleep, timing, weeks, schedule, continuity, recovery, habit, activity,
      coverage: { period: range ? { start: dateAt(range.start), end: dateAt(range.end), days: range.days } : null, sleep: coverage(nights), timing: coverage(windows), continuity: coverage(windows), schedule: coverage(roster), recovery: coverage(recoveryRows), activity: { ...coverage(activityRows), pairedCount: pairs.length }, contexts: { ...coverage(contextRows), pairedCount: withContext.length } },
      comparisonBasis: 'First and last up to seven valid records; shorter sets do not overlap.',
      timeBasis: 'local-clock-minutes-noon-boundary',
      limits: ['Descriptive records only; no health score, physiology interpretation or causality.', 'Missing records are not zero and unrecorded alcohol is not no.', 'Schedule is explicit personal roster data, not inferred from weekdays.']
    };
  }
  window.HALO_REPORT_DIMENSIONS = { sample, analyze };
})();
