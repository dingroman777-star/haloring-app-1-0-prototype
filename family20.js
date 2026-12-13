R20.use('family',({db,save,state,modal,close,esc,r17Day,today,toast,go})=>{
  const button=(a,t,c='tw-link')=>`<button class="${c}" data-action="kin:${a}">${t}</button>`;
  const labels=['身体天气','主睡眠时长','今日步数'];
  const model=()=>db().family||{phase:'none',from:0,share:[[],[]],pings:[]};
  const name=i=>['我','小林（演示亲友）'][i];
  function open(){
    if(!state.signedIn)return go('AUTH-01');
    const f=model(),day=r17Day();
    let body='<p>双方同意后才能建立关系。感受、聊天和周期记录不共享。</p>';
    if(f.phase==='none')body+=button('invite:0','邀请一位亲友','tw-main')+button('invite:1','模拟收到小林的邀请');
    if(f.phase==='pending')body+=`<section class="tw-box">${name(f.from)}已发出邀请 · 等待${name(1-f.from)}确认。<p>目前没有共享任何记录。</p></section>${button('accept',f.from?'同意邀请':'模拟对方同意','tw-main')}${button('cancel',f.from?'拒绝邀请':'撤回邀请')}`;
    if(f.phase==='active'){
      const records=[day?[day.name,day.hours+' 小时 '+day.minutes+' 分',day.steps.toLocaleString('zh-CN')+' 步']:[],['状态平稳','7 小时 12 分','3,821 步']];
      body+= [1,0].map(i=>`<section class="tw-box"><strong>${i?'小林分享给我':'我分享给小林'}</strong>
        ${f.share[i].map(index=>`<div class="tw-row">${labels[index]}<span>${esc(records[i][index]||'今天暂无数据')}</span></div>`).join('')||'<p>未分享记录</p>'}
        ${button('manage:'+i,i?'模拟对方管理共享':'管理我的共享')}</section>`).join('');
      body+=button('ping',f.pings.includes(today())?'今天已送出关心':'给小林送一句「今天还好吗？」')+
        button('edit','共同目标 · '+esc(f.goal||'一起定个小目标'))+button('edit','纪念日 · '+esc(f.date||'添加日期'))+
        button('remove','解除关系');
    }
    modal('亲友空间',body+'<small>本机双角色演示，不会向任何人发送消息或数据。</small>');
  }
  function action(a){
    if(!a.startsWith('kin:'))return false;
    const [,op,x,y]=a.split(':'),i=+x,k=+y,f=model();
    function commit(){db().family=f;return save();}
    function manage(){
      modal(i?'小林的共享设置 · 对方视角':'我的共享设置', '<p>按项选择。关闭后，对方立即看不到该项。</p>'+labels.map((v,j)=>button('toggle:'+i+':'+j,v+' · '+(f.share[i].includes(j)?'已共享，点击撤回':'未共享，点击开启'))).join('')+button('open','返回亲友空间','tw-main'));
    }
    if(op==='invite'&&f.phase==='none'){f.from=i;f.phase='pending';}
    else if(op==='cancel'&&f.phase==='pending')f.phase='none';
    else if(op==='accept'&&f.phase==='pending')f.phase='active';
    else if(f.phase==='active'){
      if(op==='manage'){manage();return true;}
      if(op==='toggle'&&[0,1].includes(i)&&labels[k]){
        f.share[i]=f.share[i].includes(k)?f.share[i].filter(v=>v!==k):[...f.share[i],k];
        if(commit())manage();return true;
      }
      if(op==='ping'&&!f.pings.includes(today()))f.pings.push(today());
      if(op==='edit'){
        modal('和小林的约定',`<label>共同目标<input id="kin-goal" maxlength="32" placeholder="每周一起散步两次" value="${esc(f.goal||'')}"></label><label>纪念日<input type="date" id="kin-date" value="${esc(f.date||'')}"></label><p>仅你和小林可见。留空并保存可清除。</p>${button('save','保存约定','tw-main')}${button('open','取消')}`);return true;
      }
      if(op==='save'){f.goal=document.getElementById('kin-goal').value.trim();f.date=document.getElementById('kin-date').value;}
      if(op==='remove'){modal('解除亲友关系？','<p>双向共享将停止，共同目标与纪念日会一并移除。个人记录不受影响。</p>'+button('confirm','确认解除','tw-main')+button('open','取消'));return true;}
      if(op==='confirm'){delete db().family;if(save())open();return true;}
    }
    if(commit())open();
    return true;
  }
  return {open,action};
});
