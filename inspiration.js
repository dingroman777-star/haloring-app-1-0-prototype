/* TOD-12 · A daily editorial suggestion, independent of health or account data. */
(() => {
  const daily = {
    color:'鼠尾草绿', number:'6', keyword:'留白',
    message:'给自己留十分钟，什么都不安排。',
    outfitQuestion:'今天的颜色怎么穿？'
  };
  const looks = [
    {name:'通勤', clothes:'绿衬衫，米白直筒裤', tip:'衬衫袖口挽一折，拎一只深棕色的包。', palette:['#94a18c','#f3edde','#715443']},
    {name:'休闲', clothes:'绿针织衫，浅蓝牛仔裤', tip:'里面露一点白色圆领，配常穿的白球鞋。', palette:['#a5b297','#a3b7c6','#faf9f3']},
    {name:'约会', clothes:'浅绿开衫，奶油色长裙', tip:'把开衫敞着穿，再选一只小巧的橄榄绿包。', palette:['#b4c1a9','#efe0c7','#586749']}
  ];
  const palettes = [
    {color:'鼠尾草绿',number:'6',keyword:'留白',message:'给自己留十分钟，什么都不安排。',tone:'#94a18c'},
    {color:'雾蓝',number:'3',keyword:'倾听',message:'找一个安静的位置，听听周围的三种声音。',tone:'#94acbe'},
    {color:'杏橙',number:'8',keyword:'相遇',message:'给好久没联系的朋友发一句近况。',tone:'#e7b888'},
    {color:'藕粉',number:'5',keyword:'收藏',message:'拍下今天路上第一次注意到的细节。',tone:'#d6a5af'}
  ];
  const baseLooks = looks.map(l=>l.clothes);
  function choose(index) {
    Object.assign(daily,palettes[index] || palettes[0]);
    looks.forEach((look,i)=>{
      look.clothes=baseLooks[i].replace(/浅?绿/,daily.color);
      look.palette[0]=daily.tone;
    });
  }
  const selected = () => looks.find(l=>l.name===document.querySelector('.ins-pick [aria-pressed="true"]')?.dataset.look) || looks[0];
  const chevron = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg>';
  function sprig() {
    const leaf='<path d="M0 0Q-28-36 5-88Q22-37 0 0Z" fill="currentColor"/><path d="M0 0Q-1-43 5-86" stroke="#fbfff4" stroke-opacity=".55" stroke-width="1" fill="none"/>';
    return `<svg class="ins-sprig" viewBox="0 0 188 186" aria-hidden="true">
      <path d="M62 201Q70 122 132 54" fill="none" stroke="#596f56" stroke-width="2"/>
      <g transform="translate(77 146) rotate(-45) scale(1.07 .94)" color="#73876c">${leaf}</g>
      <g transform="translate(79 142) rotate(68) scale(1.4 1.1)" color="#a0af8b">${leaf}</g>
      <g transform="translate(96 106) rotate(-15) scale(1.14 .82)" color="#849978">${leaf}</g>
      <g transform="translate(103 98) rotate(61) scale(1.1 .84)" color="#5f7860">${leaf}</g>
      <g transform="translate(123 66) rotate(21) scale(.95 .73)" color="#718765">${leaf}</g>
      <g transform="translate(68 172) rotate(86) scale(1.3 .85)" color="#566f57">${leaf}</g>
    </svg>`;
  }
  function card(){
    choose(window.R20?.api.daily?.theme?.());
    return `<button class="ins-entry" data-action="go:TOD-12">
      <span><b>今日灵感</b><small>幸运色 · ${daily.color}　幸运数字 · ${daily.number}</small></span>
      ${sprig()}${chevron}</button>`;
  }
  function drawing(look){
    const [top,bottom,accent]=look.palette;
    const casual=look===looks[1], skirt=look===looks[2];
    return `<svg class="ins-wardrobe" viewBox="0 0 175 135" aria-hidden="true">
      <ellipse cx="89" cy="119" rx="74" ry="7" fill="#b1a18c" opacity=".12"/>
      <g stroke="#544d4033" stroke-linejoin="round" stroke-width="1">
        <path fill="${bottom}" d="${skirt?'M100 13H128L154 116Q118 124 79 116Z':'M94 12H133L143 116L118 118L113 49L107 118L82 116Z'}"/>
        <path d="M95 19H132M116 19V32M125 30L133 23M102 30L95 23" fill="none"/>
        <path d="M17 30L38 19Q52 25 62 19L83 30L99 86L85 90L72 52L75 103H25L28 52L15 90L2 86Z" fill="${top}"/>
        ${casual?'<path d="M39 20Q50 44 62 20M24 96H75M5 80L16 84M83 84L97 80" stroke="white" stroke-width="3" fill="none"/>':
        `<path d="M38 19L50 37L62 19L68 32L58 42L50 37L42 42L32 32Z" fill="#ffffff55"/>
         <path d="M50 37V102" fill="none"/><path d="M53 48V94" stroke="#fff9" stroke-width="3" stroke-dasharray="2 10"/>`}
        ${casual?`<path fill="${accent}" d="M30 103L45 102Q54 111 70 112Q78 114 74 122H28Z"/><path d="M28 118H75M46 109L51 105M52 111L57 107" fill="none"/>`:
        `<path d="M126 93C126 69 146 69 146 93" fill="none" stroke="${accent}" stroke-width="3"/>
         <path d="M119 89H154L158 120H115Z" fill="${accent}"/><path d="M120 93L136 103L153 93" stroke="#fff7" fill="none"/>`}
      </g></svg>`;
  }
  function outfit(look) {
    return `<div>${drawing(look)}</div><div><div class="ins-colors">${look.palette.map(c=>`<i style="background:${c}"></i>`).join('')}</div>
      <h3>${look.clothes}</h3><p>${look.tip}</p></div>`;
  }
  function page(enabled, lastLook) {
    choose(window.R20?.api.daily?.theme?.());
    const header=`<header class="ins-header"><button data-action="previous" aria-label="返回今日">${chevron}</button><h1>今日灵感</h1><button data-action="info:inspiration">说明</button></header>`;
    if(!enabled) return `<main class="ins-page">${header}<p>你已关闭今日灵感。</p><button class="ins-talk" data-action="go:HAL-08">前往 Halo 设置</button></main>`;
    const look=looks.find(item=>item.name===lastLook) || looks[0];
    return `<main class="ins-page">${header}
      <section class="ins-feature"><span>今日幸运色</span><h2>${daily.color}</h2>
        <div class="ins-shades" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div>
        <small>幸运数字　<b>${daily.number}</b></small>${sprig()}</section>
      <h2>今天穿什么？</h2>
      <div class="ins-pick" role="group" aria-label="选择场合">${looks.map(item=>`<button type="button" data-look="${item.name}" aria-pressed="${item===look}">${item.name}</button>`).join('')}</div>
      <section class="ins-outfit" aria-live="polite">${outfit(look)}</section>
      <section class="ins-pause"><h2>今日小事 · ${daily.keyword}</h2><p>${daily.message}</p></section>
      <button data-action="open-inspiration" class="ins-talk">和 Halo 聊聊这套搭配 ${chevron}</button>
      <p class="ins-note">生活灵感仅供参考，不影响健康评分。</p>
    </main>`;
  }
  document.getElementById('screen').addEventListener('click', e=>{
    const btn=e.target.closest('.ins-pick [data-look]');
    if(!btn) return;
    const look=looks.find(item=>item.name===btn.dataset.look);
    if(!look) return;
    btn.parentNode.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b===btn)));
    document.querySelector('.ins-outfit').innerHTML=outfit(look);
  });
  function reply(text, name) {
    const look=looks.find(item=>item.name===name) || looks[0];
    if (/先听我说/.test(text)) return '好，我在听。你想从哪件事说起？';
    if (/穿|颜色|搭配/.test(text)) return `${look.name}的话，试试${daily.color}。${look.clothes}。${look.tip}也可以只用一件小配饰点缀。`;
    return `今天的词是「${daily.keyword}」。${daily.message}`;
  }
  window.HaloInspiration={card,page,selected,daily,reply,palettes};
})();
