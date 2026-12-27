(function(){const t=document.createElement("link").relList;if(t&&t.supports&&t.supports("modulepreload"))return;for(const a of document.querySelectorAll('link[rel="modulepreload"]'))s(a);new MutationObserver(a=>{for(const r of a)if(r.type==="childList")for(const p of r.addedNodes)p.tagName==="LINK"&&p.rel==="modulepreload"&&s(p)}).observe(document,{childList:!0,subtree:!0});function i(a){const r={};return a.integrity&&(r.integrity=a.integrity),a.referrerPolicy&&(r.referrerPolicy=a.referrerPolicy),a.crossOrigin==="use-credentials"?r.credentials="include":a.crossOrigin==="anonymous"?r.credentials="omit":r.credentials="same-origin",r}function s(a){if(a.ep)return;a.ep=!0;const r=i(a);fetch(a.href,r)}})();const h=()=>{var e,t;return(t=(e=window.go)==null?void 0:e.app)==null?void 0:t.App},u={search:(e,t="")=>h().Search(e,t),getChannelVideos:(e,t="")=>h().GetChannelVideos(e,t),listHistory:()=>h().ListHistory(),deleteHistory:e=>h().DeleteHistory(e),clearHistory:()=>h().ClearHistory(),saveAPIKey:e=>h().SaveAPIKey(e),playExternalMPV:e=>h().PlayExternalMPV(e),checkUpdate:()=>h().CheckUpdate(),installUpdate:()=>h().InstallUpdate()};function q(e){return[...e].sort((t,i)=>{const s=t.publishedAt?Date.parse(t.publishedAt):NaN,a=i.publishedAt?Date.parse(i.publishedAt):NaN,r=!Number.isNaN(s),p=!Number.isNaN(a);return r&&p?a-s:r?-1:p?1:0})}function d(e){return e.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;").replaceAll("'","&#39;")}function D(e){if(!e)return"";const t=Math.floor((Date.now()-new Date(e).getTime())/1e3);return Number.isNaN(t)||t<60?"剛剛":t<3600?`${Math.floor(t/60)} 分鐘前`:t<86400?`${Math.floor(t/3600)} 小時前`:t<2592e3?`${Math.floor(t/86400)} 天前`:t<31536e3?`${Math.floor(t/2592e3)} 個月前`:`${Math.floor(t/31536e3)} 年前`}function Y(){window.runtime.Quit()}const n={view:"search",searchQuery:"",searchItems:[],searchNextToken:"",isLoadingSearch:!1,channelId:"",channelName:"",channelItems:[],channelNextToken:"",isLoadingChannel:!1,history:[],playSource:"search",currentVideoId:"",sortNewestFirst:!1,updateInfo:null};let c=null;const F=document.getElementById("app");F.innerHTML=`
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
      <button id="sortBtn" class="btn sort-btn" type="button" aria-pressed="false" title="依上市時間由新到舊排序目前已載入的影片">更新優先</button>
    </div>
    <div class="topbar-right">
      <button id="updateBadgeBtn" class="update-badge" type="button" hidden></button>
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

  <div id="updateModal" class="settings-modal" hidden>
    <div class="settings-card">
      <h3 style="margin-top:0;">是否要升級到最新版本？</h3>
      <div id="updateModalInfo" class="card-meta"></div>
      <div id="updateStatus" class="card-meta" style="margin-top:8px;min-height:18px;"></div>
      <div style="display:flex;justify-content:flex-end;gap:10px;margin-top:12px;">
        <button id="cancelUpdateBtn" class="btn" type="button">取消</button>
        <button id="confirmUpdateBtn" class="btn btn-primary" type="button">確認升級</button>
      </div>
    </div>
  </div>
`;const l=document.getElementById("searchInput"),H=document.getElementById("clearInputBtn"),o=document.getElementById("historyDropdown"),K=document.getElementById("searchBtn"),B=document.getElementById("sortBtn"),b=document.getElementById("updateBadgeBtn"),O=document.getElementById("settingsBtn"),I=document.getElementById("channelBar"),R=document.getElementById("channelTitle"),Q=document.getElementById("globalBackBtn"),y=document.getElementById("grid"),j=document.getElementById("scrollSentinel"),V=document.getElementById("playerModal"),G=document.getElementById("mpvBtn"),_=document.getElementById("closePlayerBtn"),x=document.getElementById("settingsModal"),z=document.getElementById("apiKeyInput"),v=document.getElementById("settingsStatus"),J=document.getElementById("cancelSettingsBtn"),w=document.getElementById("saveSettingsBtn"),N=document.getElementById("updateModal"),W=document.getElementById("updateModalInfo"),k=document.getElementById("updateStatus"),L=document.getElementById("cancelUpdateBtn"),E=document.getElementById("confirmUpdateBtn");function A(e){const t=document.createElement("textarea");return t.innerHTML=e,t.value}function S(e,t){const i=new Set(e.map(a=>`${a.kind}:${a.id}`)),s=[...e];for(const a of t){const r=`${a.kind}:${a.id}`;i.has(r)||(i.add(r),s.push(a))}return s}function X(){return n.view==="channel"?n.channelItems:n.searchItems}function m(){const e=X();return n.sortNewestFirst?q(e):e}function T(){H.hidden=l.value.length===0}async function g(){n.history=await u.listHistory(),$()}function $(){var i;const e=l.value.trim().toLowerCase(),t=e?n.history.filter(s=>s.query.toLowerCase().includes(e)):n.history;if(t.length===0){o.innerHTML='<div class="history-row"><span style="color:#9aa1b2;">尚無搜尋歷史</span></div>';return}o.innerHTML=`
    ${t.map(s=>`
      <div class="history-row" data-id="${s.id}">
        <button class="history-query-btn" type="button" data-query="${encodeURIComponent(s.query)}">${d(s.query)}</button>
        <button class="history-delete-btn" type="button" data-del-id="${s.id}" title="刪除此紀錄">×</button>
      </div>`).join("")}
    <button id="clearAllHistoryBtn" class="history-clear-all-btn" type="button">刪除所有歷史關鍵字</button>
  `,o.querySelectorAll(".history-query-btn").forEach(s=>{s.addEventListener("click",()=>{const a=decodeURIComponent(s.dataset.query||"");l.value=a,T(),o.hidden=!0,M(a)})}),o.querySelectorAll(".history-delete-btn").forEach(s=>{s.addEventListener("click",async a=>{a.stopPropagation();const r=Number(s.dataset.delId);await u.deleteHistory(r),await g(),o.hidden=!1})}),(i=o.querySelector("#clearAllHistoryBtn"))==null||i.addEventListener("click",async s=>{s.stopPropagation(),await u.clearHistory(),await g()})}async function M(e){const t=e.trim();if(t){n.view="search",n.searchQuery=t,n.searchItems=[],n.searchNextToken="",I.hidden=!0,o.hidden=!0,window.scrollTo({top:0,behavior:"instant"});try{const i=await u.search(t,"");n.searchItems=S([],i.items||[]),n.searchNextToken=i.nextPageToken||"",f(m()),await g()}catch(i){y.innerHTML=`<div class="empty-state">${d(String(i))}</div>`}}}async function Z(){if(!(n.view!=="search"||n.isLoadingSearch||!n.searchQuery)&&!(n.searchItems.length>0&&!n.searchNextToken)){n.isLoadingSearch=!0;try{const e=await u.search(n.searchQuery,n.searchNextToken);n.searchItems=S(n.searchItems,e.items||[]),n.searchNextToken=e.nextPageToken||"",f(m())}catch(e){n.searchItems.length===0&&(y.innerHTML=`<div class="empty-state">${d(String(e))}</div>`)}finally{n.isLoadingSearch=!1}}}async function C(e,t){e&&(n.view="channel",n.channelId=e,n.channelName=t||e,n.channelItems=[],n.channelNextToken="",R.textContent=n.channelName,I.hidden=!1,window.scrollTo({top:0,behavior:"instant"}),await U())}async function U(){if(!(n.view!=="channel"||n.isLoadingChannel)&&!(n.channelItems.length>0&&!n.channelNextToken)){n.isLoadingChannel=!0;try{const e=await u.getChannelVideos(n.channelId,n.channelNextToken);n.channelItems=S(n.channelItems,e.items||[]),n.channelNextToken=e.nextPageToken||"",f(m())}catch(e){n.channelItems.length===0&&(y.innerHTML=`<div class="empty-state">${d(String(e))}</div>`)}finally{n.isLoadingChannel=!1}}}function f(e){if(!e||e.length===0){y.innerHTML='<div class="empty-state">沒有符合的影片或頻道</div>';return}y.innerHTML=e.map(t=>{const i=t.channelId||(t.kind==="channel"?t.id:""),s=d(A(t.title||"")),a=d(A(t.channelName||"")),r=t.thumbnail?d(t.thumbnail):"";return`
    <article class="card">
      <div class="thumb-wrap" data-play-id="${d(t.id)}" data-kind="${d(t.kind)}" data-channel-id="${d(i)}" data-channel-name="${a}">
        ${r?`<img src="${r}" alt="${s}" loading="lazy" />`:""}
        ${t.duration?`<span class="badge-duration">${d(t.duration)}</span>`:""}
      </div>
      <div class="card-body">
        <div class="card-title" data-play-id="${d(t.id)}" data-kind="${d(t.kind)}" data-channel-id="${d(i)}" data-channel-name="${a}">${s}</div>
        <div class="card-footer">
          <button class="card-channel-btn" type="button" data-open-channel="${d(i)}" data-channel-name="${a}">
            ${a}
          </button>
          <div class="card-meta">${d(D(t.publishedAt))}</div>
        </div>
      </div>
    </article>`}).join("")}y.addEventListener("click",e=>{const t=e.target;if(!t)return;const i=t.closest(".card-channel-btn");if(i){C(i.dataset.openChannel||"",i.dataset.channelName||"");return}const s=t.closest("[data-play-id]");s&&(s.dataset.kind==="channel"?C(s.dataset.channelId||"",s.dataset.channelName||""):te(s.dataset.playId||"",n.view))});function ee(){var e;return(e=window.YT)!=null&&e.Player?Promise.resolve():new Promise(t=>{const i=window.onYouTubeIframeAPIReady;if(window.onYouTubeIframeAPIReady=()=>{i==null||i(),t()},!document.getElementById("yt-iframe-api")){const s=document.createElement("script");s.id="yt-iframe-api",s.src="https://www.youtube.com/iframe_api",document.head.appendChild(s)}})}async function te(e,t){var i;e&&(n.currentVideoId=e,n.playSource=t,V.hidden=!1,await ee(),(i=c==null?void 0:c.destroy)==null||i.call(c),c=new window.YT.Player("ytPlayerHost",{videoId:e,host:"https://www.youtube-nocookie.com",playerVars:{autoplay:1},events:{onStateChange:s=>{var a,r;s.data===(((r=(a=window.YT)==null?void 0:a.PlayerState)==null?void 0:r.ENDED)??0)&&P()}}}))}function P(){var e;(e=c==null?void 0:c.destroy)==null||e.call(c),c=null,V.hidden=!0,n.playSource==="channel"&&(n.view="channel",I.hidden=!1,f(m()))}l.addEventListener("input",()=>{T(),$(),o.hidden=!1});l.addEventListener("focus",async()=>{await g(),o.hidden=!1});l.addEventListener("keydown",e=>{e.key==="Enter"&&M(l.value)});H.addEventListener("click",()=>{l.value="",T(),l.focus(),$(),o.hidden=!1});K.addEventListener("click",()=>M(l.value));Q.addEventListener("click",()=>{n.view="search",I.hidden=!0,f(m())});_.addEventListener("click",P);G.addEventListener("click",async()=>{if(n.currentVideoId)try{await u.playExternalMPV(n.currentVideoId),P()}catch(e){v.textContent="啟動 mpv 失敗："+String(e)}});B.addEventListener("click",()=>{n.sortNewestFirst=!n.sortNewestFirst,B.classList.toggle("sort-active",n.sortNewestFirst),B.setAttribute("aria-pressed",String(n.sortNewestFirst)),f(m())});async function ne(){try{const e=await u.checkUpdate();if(!(e!=null&&e.hasUpdate)||!e.latestVersion)return;n.updateInfo={latestVersion:e.latestVersion},b.innerHTML=`<span class="update-dot"></span>${d(e.latestVersion)}`,b.title=`有新版本 ${e.latestVersion}，點擊升級`,b.hidden=!1}catch{b.hidden=!0}}b.addEventListener("click",()=>{k.textContent="",W.textContent=n.updateInfo?`最新版本 ${n.updateInfo.latestVersion}，更新完成後將自動重新開啟 APP。`:"",N.hidden=!1});L.addEventListener("click",()=>{N.hidden=!0});E.addEventListener("click",async()=>{E.disabled=!0,L.disabled=!0,k.textContent="正在下載並安裝最新版本，完成後將自動重新開啟 APP...";try{await u.installUpdate(),N.hidden=!0,window.setTimeout(()=>Y(),300)}catch(e){k.textContent="升級失敗："+String(e),E.disabled=!1,L.disabled=!1}});O.addEventListener("click",()=>{v.textContent="",x.hidden=!1});J.addEventListener("click",()=>{x.hidden=!0});w.addEventListener("click",async()=>{w.disabled=!0,v.textContent="儲存中...";try{await u.saveAPIKey(z.value),x.hidden=!0,l.focus()}catch(e){v.textContent="儲存失敗："+String(e)}finally{w.disabled=!1}});document.addEventListener("click",e=>{const t=document.getElementById("searchBox");t&&!t.contains(e.target)&&(o.hidden=!0)});const ae=new IntersectionObserver(e=>{e.some(t=>t.isIntersecting)&&(n.view==="search"?Z():n.view==="channel"&&U())},{rootMargin:"300px"});ae.observe(j);g();ne();
