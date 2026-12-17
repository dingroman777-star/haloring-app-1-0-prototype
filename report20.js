R20.use('reports',({state,healthReports,api,db,save,screen,go,render,today,modal,close,toast,esc,memberTaskIdentity,isHardwareActive})=>{
  const commerce=window.HALO_COMMERCIAL_EXTENSION;
  const btn=(cmd,title,cls='tw-link')=>`<button type="button" class="${cls}" data-action="week:${cmd}">${title}</button>`;
  const ago=n=>today(new Date(Date.now()-n*86400000));
  const duration=m=>Math.floor(m/60)+' 小时 '+m%60+' 分';
  const avg=rows=>Math.round(rows.reduce((sum,n)=>sum+n.sleepMinutes,0)/rows.length);
  const proof=()=>healthReports.reviewContext();
  let sample=7;
  function week(source){
    const unique=new Map(source.filter(healthReports.hasDuration).map(n=>[n.date,n]));
    const range=start=>Array.from({length:7},(_,i)=>unique.get(ago(start+i))).filter(Boolean);
    const rows=range(1).slice(0,sample), n=rows.length, prior=range(8);
    const title=n>=5?'完整周报':n>=3?'精简周报':'近 7 天的记录';
    const dates=ago(7)+' 至 '+ago(1);
    const info=n>=3?'平均每晚睡了 '+duration(avg(rows))+'。':n?'还不到 3 晚，先看看每晚的记录。':'还没有完整的睡眠记录。';
    let diff='';
    if(n>=5&&prior.length>=5){
      const delta=avg(rows)-avg(prior);
      diff=delta?'比上一个 7 天平均每晚'+(delta>0?'多':'少')+'睡了 '+Math.abs(delta)+' 分钟。':'和上一个 7 天的平均睡眠时长相同。';
    }
    const feel=window.HaloTodayRhythm.dailyFeelings(state).filter(f=>Number.isFinite(Date.parse(f.occurredAt))&&today(new Date(f.occurredAt))>=ago(7)&&today(new Date(f.occurredAt))<today());
    const details=rows.map(n=>`<div class="tw-row"><span>${esc(n.date)}</span><strong>${duration(n.sleepMinutes)}</strong></div>`).join('');
    const feelings=feel.slice(-7).map(f=>{
      const label=f.category==='rhythm'&&!f.labels?.length?f.original:f.label;
      return `<div class="tw-row">${today(new Date(f.occurredAt))} · ${esc(label||f.labels?.join('、')||'记了一条感受')}</div>`;
    }).join('');
    const card=`<small>${dates} · ${n} 个有效夜晚</small><p>${info}${diff}</p>`;
    return {title,card,n,taskId:'weekly-feedback',key:'week:'+ago(1),summary:dates+'，'+n+' 个有效夜晚，'+info+diff,
      body:card+details+(feelings?'<h3>这周的感受</h3>'+feelings:'')+(!n?btn('record','记一下现在的感受'):'')};
  }
  function context(){
    const view=proof();
    if(!view||state.current!=='TOD-09')return null;
    if(view.panel==='home')return week(view.nights);
    if(view.panel!=='report'||!view.report)return null;
    const r=view.report, monthly=r.type==='monthly';
    const rows=(r.nights||[]).filter(n=>healthReports.hasDuration(n)&&(!n.status||n.status==='valid')&&n.date>=r.range.start&&n.date<=r.range.end);
    const title=monthly?'月度健康回顾':'首份 14 晚报告';
    return {title,key:'report:'+r.id,taskId:monthly?'monthly-review':'',summary:title+(rows.length?' · '+rows[0].date+' 至 '+rows.at(-1).date+'，平均睡眠 '+duration(avg(rows)):'')};
  }
  const get=c=>db().reviews?.[c.key];
  const feedback=c=>btn('feedback',get(c)?'已反馈 · 查看记录':'这份报告像你这几天的感受吗？');
  function mount(id){
    if(id!=='TOD-09'){sample=7;return;}
    const c=context();if(!c)return;
    if(c.card){
      screen.querySelector('.reports-progress')?.insertAdjacentHTML('beforebegin',`<section class="tw-box"><h2>${c.title}</h2>${c.card}${btn('detail',c.n>=3?'查看周报与反馈':'查看记录','tw-main')}</section>`);
      if(window.HALO_TEAM_DEMO?.simulated)document.querySelector('#review-controls')?.insertAdjacentHTML('beforeend',`<div id="weekly-sample"><h3>周报 · 样本上限</h3><div class="tw-choice">${[7,4,2,0].map(n=>btn('sample:'+n,n+' 晚','tw-small'+(sample===n?' current':''))).join('')}</div></div>`);
    }else screen.querySelector('.reports-head')?.insertAdjacentHTML('afterend','<section class="tw-box">'+feedback(c)+btn('ask','带这份报告问 Halo')+'</section>');
  }
  function form(c){
    const f=get(c);
    if(f)return modal('我的反馈',`<p>${esc(c.title)} · ${esc(f.answer)}</p><p>${esc(f.note)}</p><small>${f.allow?'已同意用于后续推荐':'仅保存本次反馈'} · 不自动写入 Halo 记忆</small>${f.allow?btn('withdraw','撤回推荐授权'):''}${f.taskId?'<p>'+(f.verified?'本期任务已记录，同一周期不重复发放。':'反馈已保存，任务入账以任务中心为准。')+'</p>'+btn('tasks','去会员任务中心'):''}${btn('ask','带着反馈和 Halo 聊聊','tw-main')}${btn('done','完成')}`);
    modal('这份报告和你的感受相符吗？',`<div class="tw-choice">${['符合','部分符合','不符合'].map(v=>`<label><input type="radio" name="matches" value="${v}"> ${v}</label>`).join('')}</div>
    <label>补充一句（选填）<textarea id="week-note" maxlength="160" placeholder="有什么没说准？"></textarea></label>
    <label><input type="checkbox" id="week-opt"> 同意用于后续推荐（可选）</label><p class="tw-note">不会自动发给 Halo，也不会加入长期记忆。</p>${btn('send','提交反馈','tw-main')}`);
  }
  async function submit(c){
    const value=document.querySelector('[name=matches]:checked')?.value;
    if(!value)return toast('请先选一项');
    if(get(c))return form(c);
    const d=db(),f={taskId:c.taskId,occurredAt:new Date().toISOString(),answer:value,note:document.getElementById('week-note').value.trim(),allow:document.getElementById('week-opt').checked};
    (d.reviews||={})[c.key]=f;if(!save())return;
    const identity=memberTaskIdentity();
    const owner=state.authPhone;
    if(c.taskId&&identity&&isHardwareActive()){
      const ok=await commerce.completeTask({...identity,memberCreatedAt:identity.registrationId,taskId:c.taskId,occurredAt:f.occurredAt,reportKey:c.key,verified:true,hardwareActive:true,newMember:!!state.newMember});
      if(owner!==state.authPhone||d!==db())return;
      f.verified=!!ok;save();
    }
    if(context()?.key===c.key&&document.getElementById('week-note')){render();form(c);}
  }
  function action(a){
    if(!a.startsWith('week:'))return false;
    const c=context();if(!c)return true;
    const [,op,value]=a.split(':');
    if(op==='sample'){sample=+value;close();render();}
    if(op==='detail')modal(c.title,c.body+(c.n>=3?feedback(c)+btn('ask','带这周的记录问 Halo'):''));
    if(op==='feedback'&&!(c.n<3))form(c);
    if(op==='send'&&!(c.n<3))submit(c);
    if(op==='withdraw'&&get(c)){get(c).allow=false;if(save())form(c);}
    if(op==='tasks')go('MEM-04');
    if(op==='done')close();
    if(op==='record')go('TOD-02');
    if(op==='privacy'){close();go('HAL-07');}
    if(op==='ask'){
      if(!state.toggles.haloBody){
        modal('身体参考已关闭','<p>没有带入或发送报告。可在隐私设置中开启「参考今天的身体状态」，再回来选择报告。</p>'+btn('privacy','查看 Halo 隐私设置','tw-main')+btn('done','暂不开启'));
      }else{
        const f=get(c);close();api.halo.ask(c.summary+(f?'。我的反馈：'+f.answer+' '+f.note:''),true);
      }
    }
    return true;
  }
  return {mount,action};
});
