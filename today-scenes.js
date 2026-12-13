// 仅用于原型评审。综合分为独立示例值，不代表评分算法。四项模拟评分依次为睡眠、精力、压力、活动；压力分越高表示压力越大。
window.R17Days = [
  {
    id: "rest", name: "需要休息", shortName: "休息", sky: "厚云",
    day: "今天只做要紧的事，其他的往后放。",
    night: "晚上困了就去睡，不用硬撑。",
    planDay: "看看日程，把一件不着急的事挪到明天。",
    planNight: "睡前把工作消息静音，剩下的事明早再看。",
    why: "昨晚睡了 5 小时 18 分，今天的精力分是 38。",
    overall: 44, scores: [52, 38, 61, 24], hours: 5, minutes: 18, steps: 1820, hrv: 34, pulse: 76
  },
  {
    id: "slow", name: "适合轻活动", shortName: "轻动", sky: "微风",
    day: "想动一动的话，饭后散个步吧。",
    night: "睡前伸个懒腰，松松肩背。",
    planDay: "午饭后沿着熟悉的路走一小圈，不用赶步数。",
    planNight: "洗漱完，坐在床边转转肩，觉得舒服就好。",
    why: "昨晚睡了 6 小时 10 分，今天的精力分是 59。",
    overall: 60, scores: [68, 59, 46, 48], hours: 6, minutes: 10, steps: 3480, hrv: 39, pulse: 73
  },
  {
    id: "normal", name: "状态平稳", shortName: "平稳", sky: "晴间多云",
    day: "今天照原计划来就好。",
    night: "今晚按平时的点睡。",
    planDay: "原本打算散步或运动的话，按平时的量来就好。",
    planNight: "睡前照旧读几页书，或者听一段喜欢的声音。",
    why: "昨晚睡了 6 小时 42 分，夜间 HRV 为 42 ms。",
    overall: 74, scores: [78, 76, 32, 64], hours: 6, minutes: 42, steps: 4862, hrv: 42, pulse: 72
  },
  {
    id: "active", name: "精力充沛", shortName: "充沛", sky: "晴空",
    day: "想做了好久的事，今天开个头吧。",
    night: "晚上玩得尽兴，也别熬得太晚。",
    planDay: "想出去走走，可以约个朋友；想学点新东西，就先试一节课。",
    planNight: "给今晚的活动定个结束时间，回家后还有空慢慢放松。",
    why: "昨晚睡了 8 小时 12 分，今天的精力分是 92。",
    overall: 90, scores: [91, 92, 22, 85], hours: 8, minutes: 12, steps: 7350, hrv: 48, pulse: 69
  },
  {
    id: "tense", name: "有点紧绷", shortName: "紧绷", sky: "阵风",
    day: "放下手机，出去透口气吧。",
    night: "睡前把惦记的事写下来，明天再想。",
    planDay: "腾出十分钟不回消息，到窗边站一会儿，松松肩膀。",
    planNight: "挑一件最挂心的事，写下明天先做哪一步，然后合上本子。",
    why: "昨晚睡了 7 小时 36 分，今天的压力分是 82。",
    overall: 62, scores: [84, 73, 82, 57], hours: 7, minutes: 36, steps: 4290, hrv: 37, pulse: 79
  },
  {
    id: "short", name: "昨晚睡少了", shortName: "缺觉", sky: "晨雾",
    day: "午饭后要是犯困，就眯一会儿。",
    night: "今晚把手机放远点，早点上床。",
    planDay: "午休前设个短闹钟，找个安静的地方闭闭眼。",
    planNight: "把手机放到床边够不着的地方，给今晚多留半小时睡觉。",
    why: "昨晚睡了 5 小时 46 分，今天的精力分是 70。",
    overall: 66, scores: [58, 70, 29, 56], hours: 5, minutes: 46, steps: 4160, hrv: 43, pulse: 71
  }
];
