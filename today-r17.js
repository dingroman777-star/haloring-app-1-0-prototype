/* Local R17 home. Weather/score sets are design examples, never inferred from sensor data. */
(() => {
  const days = window.R17Days;
  const search = new URLSearchParams(location.search);
  const requested = search.get('weather') || 'normal';
  const devices = { ready:'已同步', new:'从未绑定', offline:'暂时断开', pending:'等待同步', limited:'记录不足', phone:'仅手机健康' };
  const memories = { feeling:'昨日感受', sleep:'睡眠变化', none:'无相关历史' };
  const scores = ['睡眠','精力','压力','活动'];
  const paths = {
    menu:'M4 6h16M4 12h16M4 18h10',
    ring:'M4 12a8 9 0 1 0 16 0 8 9 0 0 0-16 0 M7 12a5 6 0 1 0 10 0 5 6 0 0 0-10 0',
    sun:'M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5M7 12a5 5 0 1 0 10 0 5 5 0 1 0-10 0',
    moon:'M20.6 14.8A9 9 0 0 1 9.2 3.4 9 9 0 1 0 20.6 14.8ZM17 2v6m-3-3h6',
    go:'m9 5 7 7-7 7', plus:'M12 4v16M4 12h16', close:'M5 5l14 14M19 5 5 19',
    wind:'M2 8h10a3 3 0 1 0-3-3M2 12h17a2.5 2.5 0 1 0-2.5-2.5M3 16h10a3 3 0 1 1-3 3',
    cloud:'M7 19a5 5 0 1 1 .2-10 6 6 0 0 1 11.6 2A4 4 0 0 1 18 19Z',
    mist:'M4 17h16M8 21h9M2 13h12m3 0h5M7 9a5 5 0 1 1 10 0',
    breeze:'M2 10h15a3 3 0 1 0-3-3M4 15h9a2.5 2.5 0 1 1-2.5 2.5',
    partly:'M14 2V1m7 8h2m-3-5 1-1M8 4 7 3m4 6a4 4 0 1 1 7 3M6 20a4 4 0 1 1 0-8 5 5 0 0 1 10 1 3.5 3.5 0 1 1 1 7Z',
    person:'M8 7a4 4 0 1 0 8 0 4 4 0 0 0-8 0ZM4 21a8 7 0 0 1 16 0',
    bag:'M4 8h16l1 13H3L4 8Zm5 1V6a3 3 0 1 1 6 0v3',
    sparkle:'M11 3c0 6-3 9-9 9 6 0 9 3 9 9 0-6 3-9 9-9-6 0-9-3-9-9Zm8-2v6m-3-3h6',
    cycle:'M4 12a8 8 0 1 0 8-8m-4 1-2 1m-2 3-.2 1M12 7v5l3 1.5',
  };
  const icon = key => `<svg class="r-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[key]}"/></svg>`;
  const arrow = icon('go');
  const fmt = n => n.toLocaleString('zh-CN');
  const btn = (action, text, cls='', label='') => `<button type="button" class="${cls}" data-action="${action}" ${label ? `aria-label="${label}"` : ''}>${text}</button>`;
  const pop = (key, text, cls='', label='') => `<button type="button" class="${cls}" data-today="${key}" ${label ? `aria-label="${label}"` : ''}>${text}</button>`;
  const dialog = document.createElement('dialog');
  dialog.className = 'r-dialog';
  document.body.append(dialog);
  let current;
  function day(key) {
    const view = {restore:'rest', slow:['short','tense'].includes(requested) ? requested : 'slow', balance:'normal',active:'active'};
    return days.find(d=>d.id===view[key]) || null;
  }
  function controls() {
    const group = (title, key, options, selected) => `<section><h3>${title}</h3><div>${Object.entries(options).map(([value,label])=>{
      const params = new URLSearchParams({demo:'new',scene:'full',weather:'normal',device:'ready',memory:'feeling'});
      params.set(key,value);
      return `<a href="index.html?${params}#TOD-01" ${selected===value?'aria-current="true"':''}>${label}</a>`;
    }).join('')}</div></section>`;
    return `<div class="r-choices">${group('身体天气','weather',Object.fromEntries(days.map(d=>[d.id,d.name])),requested)}
      ${group('连接与数据','device',devices,search.get('device')||'ready')}
      ${group('Halo 回访','memory',memories,search.get('memory')||'feeling')}
      <p>选择一个场景，打开独立演示。原记录保留在原会话中。</p>
      <p>四项评分均为样例，非实时测量。六种天气用于对比文案与背景，不代表算法已上线。</p></div>`;
  }
  function prompt(m) {
    const {day:d, date, state:s, todayRecords, canUseHistory, dateKey} = m;
    if (!d || !canUseHistory || todayRecords.length || s.rhythmRecords?.[date]?.feeling) return '';
    const owner = r => r.ownerAccount === s.authPhone && r.recordScope === s.todayRhythmScope.activeKey;
    const ago = offset => dateKey(new Date(Date.parse(date+'T12:00:00+08:00')-86400000*offset));
    const previous = window.HaloTodayRhythm.dailyFeelings(s).filter(r=>owner(r) && r.source==='user-record' && Number.isFinite(Date.parse(r.occurredAt)) &&
      dateKey(new Date(r.occurredAt))===ago(1)).sort((a,b)=>Date.parse(b.occurredAt)-Date.parse(a.occurredAt))[0];
    if (previous?.label==='有点累') {
      const hour=Number(new Intl.DateTimeFormat('en-GB',{hour:'2-digit',hourCycle:'h23',timeZone:'Asia/Shanghai'}).format(new Date(previous.occurredAt)));
      return hour>=13 && hour<18 ? '你昨天说下午有点累，今天感觉怎么样？' : '你昨天说有点累，今天感觉怎么样？';
    }
    if (previous?.label==='紧绷') return '你昨天说有点紧绷，今天放松些了吗？';
    if (previous?.label==='低落') return '你昨天说心情有些低落，今天过得怎么样？';
    if (previous?.label==='有精神') return '你昨天说挺有精神，今天呢？';
    const nights = (window.HALO_TEAM_DEMO?.sleepHistory || []).filter(r => owner(r) && r.simulated && Number.isFinite(r.minutes) && r.minutes>0);
    const history = Array.from({length:7},(_,i)=>nights.find(r=>r.date===ago(i+1)));
    if (history.some(r=>!r)) return '';
    const delta = d.hours*60+d.minutes-Math.round(history.reduce((n,r)=>n+r.minutes,0)/7);
    return delta>0 ? `昨晚比平时多睡了 ${delta} 分钟，今天精神好些了吗？` : '';
  }
  function device(m) {
    const s=m.state, status=s.deviceStatus;
    if (m.restricted) return ['资料处理中','暂时无法查看','等资料处理完成，再回来看看。','','',''];
    if (!m.active) {
      const retained=s.membershipHardwareState==='unbound-retained';
      return retained || s.devicePaired ? ['待连接','继续你的记录','之前的记录还在。','连接后就能继续同步。','继续连接',s.devicePaired?'go:DEV-10':'go:DEV-01'] :
        ['未连接','还不了解今天的你','连接戒指，戴着它睡一晚。','Halo 会慢慢了解你的身体节奏。','连接我的 Halo Ring','go:DEV-01'];
    }
    if (['syncing','connecting'].includes(status)) return [status==='syncing'?'同步中':'连接中','稍等一下','把戒指放在手机附近。','','',''];
    if (status==='disconnected') return ['已断开','戒指暂时断开','把戒指靠近手机，再连一次。',m.readings.some(r=>!r.empty)?'上次同步的记录还在。':'','重新连接','devhome:reconnect'];
    if (s.toggles.bluetooth===false || status==='action') return ['需处理','检查戒指连接','请检查手机蓝牙和戒指连接。','','查看连接','go:DEV-10'];
    if (!s.deviceLastSyncedAt || !m.state.healthDemoRecordDate || m.state.healthDemoRecordDate!==m.date) return ['待同步','今天还没同步','戒指已经连上了。','同步后，再看看昨晚的记录。','立即同步','devhome:sync'];
    if (!m.day) {
      const hasData=m.readings.some(r=>!r.empty) || m.phone.length>0;
      return ['已同步','还需要多一点记录',hasData?'已经同步的记录可以先看。':'还没收到完整的夜间记录。','今晚戴着戒指睡，明早再来看看。',hasData?'查看已有记录':'查看佩戴指引',hasData?'records':'go:DEV-04'];
    }
    return ['已连接',m.day.name,m.day.day,m.day.night,'查看今日安排','plan'];
  }
  function orbit(overall) {
    if (!Number.isFinite(overall) || overall<0 || overall>100) return '<div class="r-pending-orbit" aria-hidden="true"></div>';
    // Equal angles on the same circle give equal 20-point intervals. The overall score is a separate demo value.
    const point=(value,r=204)=>{
      const angle=(value/100-.5)*Math.PI/2;
      return [(160+r*Math.sin(angle)).toFixed(2),(216-r*Math.cos(angle)).toFixed(2)];
    };
    const [x,y]=point(overall);
    const line=`M${point(0)} A204 204 0 0 1 ${point(100)}`;
    const ticks=[20,40,60,80].map(v=>`<path d="M${point(v,199)} L${point(v,193)}" stroke="currentColor" stroke-width="1.6"/>`).join('');
    const dial=`<svg viewBox="0 0 320 94" fill="none" aria-hidden="true">
      <path d="${line}" stroke="currentColor" stroke-opacity=".28" stroke-width="2.4"/>
      <path d="${line}" stroke="currentColor" stroke-width="2.4" pathLength="100" stroke-dasharray="${overall} 100"/>
      ${ticks}
      <circle cx="${x}" cy="${y}" r="8" fill="#fffdf8" stroke="currentColor" stroke-width="1.6"/>
      <circle cx="${x}" cy="${y}" r="4.1" fill="currentColor"/>
      <g fill="currentColor" text-anchor="middle" font-size="13">
        <text x="16" y="91">0</text><text x="304" y="91">100</text>
      </g>
    </svg><span>综合评分 <b>${overall}</b> 分</span>`;
    return pop('overall',dial,'r-orbit',`综合评分 ${overall} 分，满分 100，每格 20 分。查看说明`);
  }
  function sky() {
    return `<div class="r-atmos" aria-hidden="true"><div class="r-sun"></div>
      <svg class="r-land" viewBox="0 0 430 470" preserveAspectRatio="none">
        <defs>
          <filter id="r-clouds" x="-40%" y="-60%" width="180%" height="230%">
            <feTurbulence type="fractalNoise" baseFrequency=".014 .027" numOctaves="4" seed="16" result="noise"/>
            <feDisplacementMap in="SourceGraphic" in2="noise" scale="58" xChannelSelector="R" yChannelSelector="G"/>
            <feGaussianBlur stdDeviation="5"/>
          </filter>
          <linearGradient id="r-ridge" x1="0" x2=".04" y1="0" y2="1"><stop stop-color="var(--ridge)"/><stop offset="1" stop-color="var(--haze)" stop-opacity="0"/></linearGradient>
        </defs>
        <g fill="white" filter="url(#r-clouds)" class="r-clouds">
          <path d="M-60 125 Q-5 77 32 141 Q60 127 95 155 T204 164 Q60 197 -60 178Z"/>
          <path d="M500 140 Q429 133 399 181 Q350 181 324 204 L202 222 Q420 225 485 210Z"/>
          <path d="M-40 217 Q20 186 57 227 T189 255 L-40 261Z"/>
        </g>
        <g class="r-mountains" fill="url(#r-ridge)">
          <path opacity=".28" d="M-5 282 Q53 271 117 307 T274 299 Q305 276 356 273 T442 225V420H-5Z"/>
          <path opacity=".42" d="M-5 243 Q24 244 68 283 T131 314 Q216 339 283 331 Q353 293 388 306 L454 272V415H-5Z"/>
          <path opacity=".43" d="M-5 323 Q37 301 97 337 T216 363 Q320 360 356 337 T448 317V450H-5Z"/>
        </g>
        <g class="r-breeze" fill="none" stroke="#fff" stroke-width="1.6">
          <path d="M-16 112 Q48 68 111 105 T246 105 T465 110"/><path d="M-16 125 Q46 80 111 114 T258 114 T455 125"/>
          <path d="M-20 278 Q32 238 104 270 T288 279 T460 233"/>
        </g>
      </svg></div>`;
  }
  function ring(n,i) {
    const blank = n==null;
    const inner = `<span class="r-dial"><svg viewBox="0 0 80 80" aria-hidden="true">
       <circle cx="40" cy="40" r="36" class="r-track"/>${blank?'':`<circle cx="40" cy="40" r="36" pathLength="100" stroke-dasharray="${n} 100" class="r-fill"/>`}</svg><b>${blank?'—':n}</b></span><span>${scores[i]}</span>`;
    return blank ? `<div class="r-score blank">${inner}</div>` : pop('score-'+i,inner,'r-score',scores[i]+' '+n+' 分，查看说明');
  }
  function readings(m, rows, phone=false) {
    const {esc,domainIcon}=m;
    return `<div class="r-metrics">${rows.map(r=>{
      const text = `<span>${domainIcon(r.icon||({sleep:'sleep',activity:'activity',heart:'heart'})[r.key])}${esc(r.title)}${phone?'':arrow}</span>
      <strong>${esc(r.empty ? '—' : r.value)}<small>${esc(r.unit||'')}</small></strong><em>${esc(r.detail.replace(' · 示例数据',''))}</em>`;
      return phone ? `<div class="r-metric">${text}</div>` : btn('health-open:'+r.key,text,'r-metric');
    }).join('')}</div>`;
  }
  const link = (title, act) => btn(act, title+arrow,'r-link');
  const tool = (m, ico, label, copy, act) => btn(act,`${m.domainIcon(ico)}<span><strong>${label}</strong><em>${copy}</em></span>${arrow}`,'r-tool');
  function more(m) {
    const {state:s, active, readings:raw, phone, day:d}=m;
    const history = active || s.membershipHardwareState==='unbound-retained';
    const data = raw.filter(r=>!r.empty || d);
    const canMeasure = active && s.deviceStatus==='connected';
    const tools = [canMeasure ? tool(m,'status','主动测量','一键测量、单项测量和历史记录','go:HLT-03') : '',
      history ? tool(m,'report','健康报告','周报、14 晚报告与月度回顾','go:TOD-09') : '',
      history && !data.length ? tool(m,'time','历史记录','按日期查看健康数据','go:HLT-00') : '',
      !active || phone.length ? tool(m,'heart','手机系统健康',phone.length?'管理已授权的项目':'选择要读取的记录','go:PERM-01') : ''].join('');
    const basics=data.filter(r=>['sleep','activity'].includes(r.key));
    const vitals=data.filter(r=>!basics.includes(r));
    return `<div class="r-below" id="r-health">
      ${s.toggles.inspiration ? window.HaloInspiration.card() : ''}
      ${basics.length ? `<div class="r-heading"><h2>睡眠与活动</h2>${link('查看历史','go:HLT-00')}</div>${readings(m,basics)}` : ''}
      ${vitals.length ? `<div class="r-heading"><h2>生理指标</h2>${link('数据来源','go:TOD-11')}</div>${readings(m,vitals)}` : ''}
      ${phone.length ? `<div class="r-heading"><h2>手机健康记录</h2>${link('管理','go:PERM-01')}</div>${readings(m,phone,true)}` : ''}
      ${btn('go:RHY-01',`<span class="r-cycle-art">${icon('cycle')}</span><span><strong>我的节律</strong><em>${s.rhythmMode==='cycle'?'查看周期阶段、经期预测与感受日历':'查看感受日历与节律记录'}</em></span>${arrow}`,'r-tool r-cycle')}
      <div class="r-heading"><h2>${active?'测量与报告':'数据与权限'}</h2></div><section class="r-tools">${tools}</section>
      ${m.extras}
    </div>`;
  }
  function render(m) {
    current=m;
    const {state:s, day:d, todayRecords:saved}=m;
    let [badge,name,a,b,label,action]=device(m);
    const tired = window.R20?.api.core?.tired();
    if (tired && action==='plan') {
      a='今天觉得累，就先做最要紧的事。';
      b='今晚早一点收尾，困了就睡。';
    }
    const normal = Boolean(d && action==='plan');
    const date = new Intl.DateTimeFormat('zh-CN',{timeZone:'Asia/Shanghai',month:'long',day:'numeric',weekday:'short'}).format(new Date());
    const question=normal ? (window.R20?.api.core?.care() ?? prompt(m)) : '';
    const draft = s.recordEditorMode==='edit' && s.recordEditDraft || s.recordDraft.labels.length || s.recordDraft.note.trim();
    const record = draft || !saved.length?'go:TOD-02':'today-records';
    const entry = draft ? '继续填写感受' : saved.length ? `今天已记 ${saved.length} 条 · 查看感受` : '记录此刻感受';
    const main=label+arrow, body=normal?`<span>${icon('sun')}${a}</span><span>${icon('moon')}${b}</span>`:`<span>${a}</span><span>${b}</span>`;
    const tag = s.deviceStatus==='disconnected' && m.active ? '上次同步' : '今日';
    const source = d ? (normal ? pop('scale','评分说明'+arrow,'r-link') : `<small>记录已保留</small>`) :
       `<small>${m.phone.length?'手机记录见下方':m.active?'有足够记录后显示':'佩戴同步后显示'}</small>`;
    return `<main class="r-home" data-weather="${d?.id||'empty'}">
      <div class="r-hero ${normal?'':'is-waiting'}">
        ${sky()}
        <header>${pop('menu',icon('menu'),'r-glass','今日菜单')}<strong>HALORING</strong>
          <div class="r-glass">${btn(m.active?'go:DEV-10':'go:DEV-01',`${normal?'':badge}${icon('ring')}`,'',badge+'，查看戒指')}</div>
        </header>
        <div class="r-date">${date}</div>
        <div class="r-forecast">
          ${orbit(normal ? d.overall : null)}
          <h1>${normal?btn('go:TOD-03',name+arrow,'weather-link',name+'，查看身体天气详情'):name}</h1>
          <div class="r-lines">${body}</div>
        </div>
        <div class="r-actions">
          ${action ? (action.includes(':')?btn(action,main,'r-main'):pop(action,main,'r-main')) : '<span role="status" class="r-busy"></span>'}
          ${m.restricted?'':question&&!draft&&!saved.length?btn('core:respond',`<img width="36" height="36" alt="Halo" src="assets/halo-everyday-default-v1.png"><span>${question}<br>记录此刻感受</span>${arrow}`,'r-prompt'):btn(record,(saved.length?'':icon('plus'))+entry,'r-record')}
        </div>
      </div>
      ${m.restricted?'':`<section class="r-core"><div class="r-heading"><h2>${tag}评分</h2>${source}</div>
        <div class="r-scores">${scores.map((_,i)=>ring(d?.scores[i],i)).join('')}</div></section>${more(m)}`}
    </main>`;
  }
  function show(title,html) {
    dialog.innerHTML=`<header><h2 id="r-title">${title}</h2>${pop('close',icon('close'),'r-x','关闭')}</header>${html}`;
    dialog.setAttribute('aria-labelledby','r-title');
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop=0;
  }
  function display(key) {
    if (key==='close') return dialog.close();
    if (key==='preview') return show('演示场景',controls());
    const m=current, d=m?.day;
    if (!m || m.state.current!=='TOD-01') return;
    if (key==='records') {
      (document.querySelector('#r-health .r-heading') || document.querySelector('#r-health'))?.scrollIntoView({block:'start'}); return;
    }
    if (key==='menu') {
      return show('今日',`<div class="r-tools">${m.restricted?'':tool(m,'body','我的感受','记录或回看今天的感受',m.todayRecords.length?'today-records':'go:TOD-02')}
        ${m.active&&!m.restricted?tool(m,'time','健康历史','按日期查读数','go:HLT-00')+tool(m,'report','健康报告','14 晚与月度回顾','go:TOD-09'):''}
        ${tool(m,'status','我的戒指',m.esc(m.sync),m.active?'go:DEV-10':'go:DEV-01')}
        ${tool(m,'heart','手机系统健康','管理数据来源','go:PERM-01')}</div>`);
    }
    if (!d) return;
    if (key==='overall') return show('身体综合评分',`<div class="r-big-score">${d.overall}<small> / 100</small></div>
      <strong>这个分数反映今天的整体状态。</strong>
      <p>弧线每格 20 分，圆点越靠右，综合分越高。精力分是下方四项评分中的一项。</p>
      ${pop('scale','查看四项评分'+arrow,'r-inspire-open')}
      <p>原型示例，非实际测量结果。</p>`);
    if (key==='plan' && window.R20?.api.core?.tired()) return show('今日安排','<p>你记下了疲惫的感受。今天可以少安排一件事，午后留十分钟歇一歇。</p><p>睡前把未做完的事写下来，明天再接着做。</p>'+btn('go:NIG-01','选一段睡前放松','r-main'));
    if (key==='plan') return show('今日安排',`<div class="r-plans"><section>${icon('sun')}<div><b>白天</b><p>${d.planDay}</p></div></section>
      <section>${icon('moon')}<div><b>睡前</b><p>${d.planNight}</p></div></section></div>
      ${pop('basis','为什么这样建议？'+arrow,'r-inspire-open')}${btn('go:NIG-01','选一段睡前放松','r-main')}`);
    if (key==='basis') return show('今天的身体天气',`<p>${d.name} · ${d.sky}</p><strong>${d.why}</strong>
       <p>${m.esc(m.sync)} · Halo Ring</p>
       ${tool(m,'sleep','昨晚睡眠',d.hours+' 小时 '+d.minutes+' 分','health-open:sleep')}
       ${tool(m,'energy','夜间 HRV',d.hrv+' ms','health-open:hrv')}
       ${btn('go:TOD-03','查看身体天气详情','r-main')}`);
    const notes = [
      ['睡眠','昨晚睡了 '+d.hours+' 小时 '+d.minutes+' 分。','睡眠分反映昨晚的睡眠表现，和睡了几小时是两回事。','health-open:sleep','查看昨晚睡眠'],
      ['精力','精力分越高，表示今天越有精神。','精力好和放松是两回事。即使精力不错，也可能觉得紧绷。','go:TOD-02','记录此刻感受'],
      ['压力','分数越高，表示压力越大。','这是身体信号的变化，不一定和你当时的心情一样。','go:TOD-02','记录此刻感受'],
      ['活动','今天已走 '+fmt(d.steps)+' 步。','仅统计上次同步前的活动，今天还没结束。','health-open:activity','查看今日活动']
    ];
    if (key==='scale') return show('四项评分',`<p>满分 100 分。睡眠、精力和活动分越高，表示相应表现越好；压力分越高，表示压力越大。</p>
      ${notes.map(([label],i)=>pop('score-'+i,label+`<strong>${d.scores[i]} 分</strong>`+arrow,'r-inspire-open')).join('')}
      <p>原型演示数据，不是实际测量结果。</p>`);
    if (key.startsWith('score-')) {
      const i=Number(key.slice(6)), [title,lead,explanation,act,label]=notes[i];
      show(title+'评分',`<div class="r-big-score">${d.scores[i]}<small> / 100</small></div><strong>${lead}</strong><p>${explanation}</p>
        <p>${m.esc(m.sync)} · 演示数据</p>${btn(act,label,'r-main')}`);
    }
  }
  document.getElementById('r17-preview').onclick=()=>display('preview');
  document.addEventListener('click',e=>{
    const pick=e.target.closest('[data-today]');
    if (pick) return display(pick.dataset.today);
    if (dialog.open && dialog.contains(e.target)) {
      const action=e.target.closest('[data-action]');
      if (action) { dialog.close(); current.handleAction(action.dataset.action); }
      else if (e.target===dialog && !dialog.matches(':hover')) dialog.close();
    }
  });
  window.addEventListener('popstate',()=>dialog.close());
  const tabs=document.querySelectorAll('#tabbar button i');
  ['sun','wind',null,'bag','person'].forEach((name,i)=>{if(name) tabs[i].innerHTML=icon(name);});
  function detailSky(d) {
    const art={rest:'cloud',slow:'breeze',normal:'partly',active:'sun',tense:'wind',short:'mist'};
    return `<small class="r-detail-sky">${icon(art[d.id])}${d.sky}</small>`;
  }
  window.TodayR17={day,render,controls,detailSky,prompt,context:()=>current};
})();
