/* One Night shortcut, followed by the shared Studio home content. */
(() => {
  // One twilight scene, with the moon and reflection aligned across screen sizes.
  function nightScene() {
    const pines = [[286,114,12],[295,113,20],[302,113,13],[309,112,25],[316,111,17],
      [324,111,34],[332,110,24],[339,107,42],[347,109,30],[355,111,54],[364,110,38]];
    return `<svg class="dongjing-card-art" aria-hidden="true" viewBox="0 0 360 156" preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id="dj-sky" x2="0" y2="1">
          <stop stop-color="#334e70"/><stop offset=".42" stop-color="#7999af"/><stop offset=".7" stop-color="#f0cdbb"/><stop offset="1" stop-color="#7396a0"/>
        </linearGradient>
        <radialGradient id="dj-halo"><stop stop-color="#fff8d9" stop-opacity=".58"/><stop offset="1" stop-color="#ffe5cd" stop-opacity="0"/></radialGradient>
        <linearGradient id="dj-lake" x2="0" y2="1"><stop stop-color="#aac0c4"/><stop offset="1" stop-color="#567b8b"/></linearGradient>
        <linearGradient id="dj-shade"><stop stop-color="#162f4a" stop-opacity=".91"/><stop offset=".44" stop-color="#203e53" stop-opacity=".65"/><stop offset=".72" stop-color="#203e53" stop-opacity="0"/></linearGradient>
        <path id="dj-pine" d="M0 0 2 9 1 8 4 16 2 15 6 23 3 21 8 31 4 29 10 39 5 38 11 46 2 44 1 50H-1L-2 44 -11 46 -5 38 -10 39 -4 29 -8 31 -3 21 -6 23 -2 15 -4 16 -1 8 -2 9Z"/>
      </defs>
      <path fill="url(#dj-sky)" d="M0 0h360v156H0z"/>
      <circle cx="260" cy="51" r="67" fill="url(#dj-halo)"/><circle cx="260" cy="51" r="18" fill="#fff7df"/>
      <g fill="#fffbed" opacity=".85"><circle cx="178" cy="17" r=".9"/><circle cx="200" cy="43" r="1.2"/><circle cx="220" cy="21" r=".7"/><circle cx="312" cy="28" r="1"/><circle cx="148" cy="38" r=".6"/><circle cx="328" cy="50" r=".6"/></g>
      <path fill="#8795a3" opacity=".7" d="M0 70 131 81 181 64Q190 60 208 69L234 80Q242 78 251 82L273 88 311 74 360 82V109H0Z"/>
      <path fill="#637f90" d="M115 102Q142 78 164 81T195 79Q207 74 231 86L254 93Q273 88 292 78T315 70L360 48V110H115Z"/>
      <path fill="#426676" d="M0 48Q58 44 104 71T163 84Q177 82 190 87T233 99L269 102H0ZM251 105Q279 97 301 84T332 78L360 64V108Z"/>
      <path fill="url(#dj-lake)" d="M0 101H360V156H0Z"/>
      <path stroke="#ffe4c8" stroke-linecap="round" opacity=".75" d="M254 102h14m-20 3h11m3 0h14m-23 4h17m-26 4h14m6 0h5m-22 5h23m-11 4h18m-33 7h22m-4 5h13m-29 7h10"/>
      <g fill="#1d424e">${pines.map(([x,y,h]) => `<use href="#dj-pine" transform="translate(${x} ${y-h}) scale(${h/50})"/>`).join("")}
        <path d="M268 115Q288 112 302 109T360 100V134Q347 125 322 122Z"/>
      </g>
      <path fill="#1d414d" d="M0 78Q70 68 105 97T162 118L203 126 159 135Q123 139 86 156H0Z"/>
      <path fill="url(#dj-shade)" d="M0 0h360v156H0z"/>
    </svg>`;
  }

  function render({ header = "", studio = "" } = {}) {
    return `${header || '<header class="screen-head"><h1>动静</h1></header>'}<div class="dongjing-page">
      <button type="button" class="dongjing-card" data-action="go:NIG-01">
        ${nightScene()}
        <span class="dongjing-card-copy">
          <strong class="dongjing-card-title">夜间放松</strong>
          <span class="dongjing-card-detail">听睡前音频，设置明早唤醒</span>
          <span class="dongjing-card-link">进入夜间 <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M6 3.5 10.5 8 6 12.5" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg></span>
        </span>
      </button>${studio}</div>`;
  }

  window.HaloDongjingPage = Object.freeze({ render });
})();
