(function(){const t=document.createElement("link").relList;if(t&&t.supports&&t.supports("modulepreload"))return;for(const a of document.querySelectorAll('link[rel="modulepreload"]'))s(a);new MutationObserver(a=>{for(const r of a)if(r.type==="childList")for(const g of r.addedNodes)g.tagName==="LINK"&&g.rel==="modulepreload"&&s(g)}).observe(document,{childList:!0,subtree:!0});function i(a){const r={};return a.integrity&&(r.integrity=a.integrity),a.referrerPolicy&&(r.referrerPolicy=a.referrerPolicy),a.crossOrigin==="use-credentials"?r.credentials="include":a.crossOrigin==="anonymous"?r.credentials="omit":r.credentials="same-origin",r}function s(a){if(a.ep)return;a.ep=!0;const r=i(a);fetch(a.href,r)}})();const h=()=>{var e,t;return(t=(e=window.go)==null?void 0:e.app)==null?void 0:t.App},u={search:(e,t="")=>h().Search(e,t),getChannelVideos:(e,t="")=>h().GetChannelVideos(e,t),listHistory:()=>h().ListHistory(),deleteHistory:e=>h().DeleteHistory(e),clearHistory:()=>h().ClearHistory(),saveAPIKey:e=>h().SaveAPIKey(e),playExternalMPV:e=>h().PlayExternalMPV(e)};function o(e){return e.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;").replaceAll("'","&#39;")}function H(e){if(!e)return"";const t=Math.floor((Date.now()-new Date(e).getTime())/1e3);return Number.isNaN(t)||t<60?"剛剛":t<3600?`${Math.floor(t/60)} 分鐘前`:t<86400?`${Math.floor(t/3600)} 小時前`:t<2592e3?`${Math.floor(t/86400)} 天前`:t<31536e3?`${Math.floor(t/2592e3)} 個月前`:`${Math.floor(t/31536e3)} 年前`}const n={view:"search",searchQuery:"",searchItems:[],searchNextToken:"",isLoadingSearch:!1,channelId:"",channelName:"",channelItems:[],channelNextToken:"",isLoadingChannel:!1,history:[],playSource:"search",currentVideoId:""};let d=null;const N=document.getElementById("app");N.innerHTML=`
  <header class="topbar">
    <div class="topbar-left">
      <span class="brand">GoYouTube</span>
    </div>
    <div class="topbar-center">
      <div class="search-box" id="searchBox">
        <input id="searchInput" class="search-input" type="text" placeholder="搜尋影片或頻道..." autocomplete="off" />
        <button id="clearInputBtn" class="search-clear-btn" type="button" title="清空搜尋框" hidden>×</button>
        <div id="historyDropdown" class="history-dropdown" hidden></div>
      </div>
      <button id="searchBtn" class="btn btn-primary" type="button">搜尋</button>
    </div>
    <div class="topbar-right">
      <button id="settingsBtn" class="btn" type="button">設定</button>
    </div>
  </header>

  <section id="channelBar" class="channel-bar" hidden>
    <button id="globalBackBtn" class="btn" type="button">← 返回搜尋結果</button>
    <h2 id="channelTitle"></h2>
  </section>

  <main id="grid" class="grid"></main>
  <div id="scrollSentinel" style="height: 24px;"></div>

  <div id="playerModal" class="player-modal" hidden>
    <div class="player-toolbar">
      <button id="mpvBtn" class="btn" type="button">以 mpv 免廣告播放</button>
      <button id="closePlayerBtn" class="btn btn-primary" type="button">關閉播放器</button>
    </div>
    <div class="player-stage">
      <div id="ytPlayerHost"></div>
    </div>
  </div>

  <div id="settingsModal" class="settings-modal" hidden>
    <div class="settings-card">
      <h3 style="margin-top:0;">設定 YouTube Data API v3 金鑰</h3>
      <input id="apiKeyInput" class="search-input" type="password" placeholder="貼上 YOUTUBE_API_KEY" />
      <div id="settingsStatus" class="card-meta" style="margin-top:8px;min-height:18px;"></div>
      <div style="display:flex;justify-content:flex-end;gap:10px;margin-top:12px;">
        <button id="cancelSettingsBtn" class="btn" type="button">取消</button>
        <button id="saveSettingsBtn" class="btn btn-primary" type="button">儲存</button>
      </div>
    </div>
  </div>
`;const l=document.getElementById("searchInput"),S=document.getElementById("clearInputBtn"),c=document.getElementById("historyDropdown"),P=document.getElementById("searchBtn"),C=document.getElementById("settingsBtn"),v=document.getElementById("channelBar"),A=document.getElementById("channelTitle"),q=document.getElementById("globalBackBtn"),y=document.getElementById("grid"),V=document.getElementById("scrollSentinel"),$=document.getElementById("playerModal"),D=document.getElementById("mpvBtn"),Y=document.getElementById("closePlayerBtn"),I=document.getElementById("settingsModal"),K=document.getElementById("apiKeyInput"),f=document.getElementById("settingsStatus"),O=document.getElementById("cancelSettingsBtn"),b=document.getElementById("saveSettingsBtn");function T(e){const t=document.createElement("textarea");return t.innerHTML=e,t.value}function w(e,t){const i=new Set(e.map(a=>`${a.kind}:${a.id}`)),s=[...e];for(const a of t){const r=`${a.kind}:${a.id}`;i.has(r)||(i.add(r),s.push(a))}return s}function B(){S.hidden=l.value.length===0}async function p(){n.history=await u.listHistory(),E()}function E(){var i;const e=l.value.trim().toLowerCase(),t=e?n.history.filter(s=>s.query.toLowerCase().includes(e)):n.history;if(t.length===0){c.innerHTML='<div class="history-row"><span style="color:#9aa1b2;">尚無搜尋歷史</span></div>';return}c.innerHTML=`
    ${t.map(s=>`
      <div class="history-row" data-id="${s.id}">
        <button class="history-query-btn" type="button" data-query="${encodeURIComponent(s.query)}">${o(s.query)}</button>
        <button class="history-delete-btn" type="button" data-del-id="${s.id}" title="刪除此紀錄">×</button>
      </div>`).join("")}
    <button id="clearAllHistoryBtn" class="history-clear-all-btn" type="button">刪除所有歷史關鍵字</button>
  `,c.querySelectorAll(".history-query-btn").forEach(s=>{s.addEventListener("click",()=>{const a=decodeURIComponent(s.dataset.query||"");l.value=a,B(),c.hidden=!0,L(a)})}),c.querySelectorAll(".history-delete-btn").forEach(s=>{s.addEventListener("click",async a=>{a.stopPropagation();const r=Number(s.dataset.delId);await u.deleteHistory(r),await p(),c.hidden=!1})}),(i=c.querySelector("#clearAllHistoryBtn"))==null||i.addEventListener("click",async s=>{s.stopPropagation(),await u.clearHistory(),await p()})}async function L(e){const t=e.trim();if(t){n.view="search",n.searchQuery=t,n.searchItems=[],n.searchNextToken="",v.hidden=!0,c.hidden=!0,window.scrollTo({top:0,behavior:"instant"});try{const i=await u.search(t,"");n.searchItems=w([],i.items||[]),n.searchNextToken=i.nextPageToken||"",m(n.searchItems),await p()}catch(i){y.innerHTML=`<div class="empty-state">${o(String(i))}</div>`}}}async function R(){if(!(n.view!=="search"||n.isLoadingSearch||!n.searchQuery)&&!(n.searchItems.length>0&&!n.searchNextToken)){n.isLoadingSearch=!0;try{const e=await u.search(n.searchQuery,n.searchNextToken);n.searchItems=w(n.searchItems,e.items||[]),n.searchNextToken=e.nextPageToken||"",m(n.searchItems)}catch(e){n.searchItems.length===0&&(y.innerHTML=`<div class="empty-state">${o(String(e))}</div>`)}finally{n.isLoadingSearch=!1}}}async function x(e,t){e&&(n.view="channel",n.channelId=e,n.channelName=t||e,n.channelItems=[],n.channelNextToken="",A.textContent=n.channelName,v.hidden=!1,window.scrollTo({top:0,behavior:"instant"}),await M())}async function M(){if(!(n.view!=="channel"||n.isLoadingChannel)&&!(n.channelItems.length>0&&!n.channelNextToken)){n.isLoadingChannel=!0;try{const e=await u.getChannelVideos(n.channelId,n.channelNextToken);n.channelItems=w(n.channelItems,e.items||[]),n.channelNextToken=e.nextPageToken||"",m(n.channelItems)}catch(e){n.channelItems.length===0&&(y.innerHTML=`<div class="empty-state">${o(String(e))}</div>`)}finally{n.isLoadingChannel=!1}}}function m(e){if(!e||e.length===0){y.innerHTML='<div class="empty-state">沒有符合的影片或頻道</div>';return}y.innerHTML=e.map(t=>{const i=t.channelId||(t.kind==="channel"?t.id:""),s=o(T(t.title||"")),a=o(T(t.channelName||"")),r=t.thumbnail?o(t.thumbnail):"";return`
    <article class="card">
      <div class="thumb-wrap" data-play-id="${o(t.id)}" data-kind="${o(t.kind)}" data-channel-id="${o(i)}" data-channel-name="${a}">
        ${r?`<img src="${r}" alt="${s}" loading="lazy" />`:""}
        ${t.duration?`<span class="badge-duration">${o(t.duration)}</span>`:""}
      </div>
      <div class="card-body">
        <div class="card-title" data-play-id="${o(t.id)}" data-kind="${o(t.kind)}" data-channel-id="${o(i)}" data-channel-name="${a}">${s}</div>
        <div class="card-footer">
          <button class="card-channel-btn" type="button" data-open-channel="${o(i)}" data-channel-name="${a}">
            ${a}
          </button>
          <div class="card-meta">${o(H(t.publishedAt))}</div>
        </div>
      </div>
    </article>`}).join("")}y.addEventListener("click",e=>{const t=e.target;if(!t)return;const i=t.closest(".card-channel-btn");if(i){x(i.dataset.openChannel||"",i.dataset.channelName||"");return}const s=t.closest("[data-play-id]");s&&(s.dataset.kind==="channel"?x(s.dataset.channelId||"",s.dataset.channelName||""):Q(s.dataset.playId||"",n.view))});function U(){var e;return(e=window.YT)!=null&&e.Player?Promise.resolve():new Promise(t=>{const i=window.onYouTubeIframeAPIReady;if(window.onYouTubeIframeAPIReady=()=>{i==null||i(),t()},!document.getElementById("yt-iframe-api")){const s=document.createElement("script");s.id="yt-iframe-api",s.src="https://www.youtube.com/iframe_api",document.head.appendChild(s)}})}async function Q(e,t){var i;e&&(n.currentVideoId=e,n.playSource=t,$.hidden=!1,await U(),(i=d==null?void 0:d.destroy)==null||i.call(d),d=new window.YT.Player("ytPlayerHost",{videoId:e,host:"https://www.youtube-nocookie.com",playerVars:{autoplay:1},events:{onStateChange:s=>{var a,r;s.data===(((r=(a=window.YT)==null?void 0:a.PlayerState)==null?void 0:r.ENDED)??0)&&k()}}}))}function k(){var e;(e=d==null?void 0:d.destroy)==null||e.call(d),d=null,$.hidden=!0,n.playSource==="channel"&&(n.view="channel",v.hidden=!1,m(n.channelItems))}l.addEventListener("input",()=>{B(),E(),c.hidden=!1});l.addEventListener("focus",async()=>{await p(),c.hidden=!1});l.addEventListener("keydown",e=>{e.key==="Enter"&&L(l.value)});S.addEventListener("click",()=>{l.value="",B(),l.focus(),E(),c.hidden=!1});P.addEventListener("click",()=>L(l.value));q.addEventListener("click",()=>{n.view="search",v.hidden=!0,m(n.searchItems)});Y.addEventListener("click",k);D.addEventListener("click",async()=>{if(n.currentVideoId)try{await u.playExternalMPV(n.currentVideoId),k()}catch(e){f.textContent="啟動 mpv 失敗："+String(e)}});C.addEventListener("click",()=>{f.textContent="",I.hidden=!1});O.addEventListener("click",()=>{I.hidden=!0});b.addEventListener("click",async()=>{b.disabled=!0,f.textContent="儲存中...";try{await u.saveAPIKey(K.value),I.hidden=!0,l.focus()}catch(e){f.textContent="儲存失敗："+String(e)}finally{b.disabled=!1}});document.addEventListener("click",e=>{const t=document.getElementById("searchBox");t&&!t.contains(e.target)&&(c.hidden=!0)});const j=new IntersectionObserver(e=>{e.some(t=>t.isIntersecting)&&(n.view==="search"?R():n.view==="channel"&&M())},{rootMargin:"300px"});j.observe(V);p();
