var f=Object.defineProperty;var y=(a,t,e)=>t in a?f(a,t,{enumerable:!0,configurable:!0,writable:!0,value:e}):a[t]=e;var r=(a,t,e)=>(y(a,typeof t!="symbol"?t+"":t,e),e);import{g}from"../chunks/storage-3407a2ef.js";const d="immersive-translate-wrapper",l="immersive-translate-translation",p="immersive-translate-original",h="immersive-translate-side-by-side";class v{constructor(t){r(this,"config");r(this,"translatedElements",new Map);r(this,"isEnabled",!1);this.config=t,this.isEnabled=t.enabled}updateConfig(t){const e=this.isEnabled;this.config={...this.config,...t},t.enabled!==void 0&&t.enabled!==e?(this.isEnabled=t.enabled,t.enabled?this.enable():this.disable()):t.bilingualStyle!==void 0&&this.isEnabled&&this.refreshAllTranslations()}enable(){this.isEnabled=!0,this.translatePage()}disable(){this.isEnabled=!1,this.removeAllTranslations()}removeAllTranslations(){this.translatedElements.forEach((t,e)=>{const n=e.closest(`.${d}`);if(n)if(n.classList.contains(h)){const i=n.querySelector(`.${p}`),s=n.querySelector(`.${l}`);i&&s&&(n.replaceWith(i),i.classList.remove(p))}else{const i=n.querySelector(`.${l}`);i&&i.remove();const s=n.parentElement;s&&s.replaceWith(n),n.classList.remove(d)}}),this.translatedElements.clear()}refreshAllTranslations(){this.translatedElements.forEach((t,e)=>{this.insertTranslation(e,t.translated)})}translatePage(){if(!this.isEnabled)return;this.findTranslatableElements().forEach(async(e,n)=>{if(this.translatedElements.has(e))return;const i=this.extractText(e);i.length<20||setTimeout(async()=>{try{const s=await this.translateWithDelay(i,n*100);s&&(this.translatedElements.set(e,{original:i,translated:s.translated}),this.insertTranslation(e,s.translated))}catch(s){console.error("翻译失败:",s)}},n*100)})}async translateWithDelay(t,e){return new Promise(n=>{setTimeout(async()=>{try{const i=await chrome.runtime.sendMessage({type:"TRANSLATE_PARAGRAPH",payload:{text:t}});i!=null&&i.success?n(i.data):n(null)}catch(i){console.error("翻译请求失败:",i),n(null)}},e)})}findTranslatableElements(){const t=["p","article p","div.content p","div.article-content p","div.post-content p","div.entry-content p",".article-body p",".post-body p",".content-body p","section p","main p",'[class*="content"] p','[class*="article"] p','[class*="post"] p',"h1","h2","h3","h4","h5","h6","li","blockquote","pre"],e=[],n=new Set;return t.forEach(i=>{document.querySelectorAll(i).forEach(s=>{!n.has(s)&&this.isVisible(s)&&(n.add(s),e.push(s))})}),e.filter(i=>{const s=this.extractText(i);return s.length>=20&&s.split(/\s+/).length>=5})}isVisible(t){const e=window.getComputedStyle(t),n=t;return e.display!=="none"&&e.visibility!=="hidden"&&n.offsetHeight>0}extractText(t){let e="";const n=document.createTreeWalker(t,NodeFilter.SHOW_TEXT,null);let i;for(;i=n.nextNode();)e+=i.textContent||"";return e.trim().replace(/\s+/g," ")}insertTranslation(t,e){const n=t.querySelector(`.${l}`);if(n){n.textContent=e;return}this.config.bilingualStyle==="side-by-side"?this.insertSideBySide(t,e):this.insertBelow(t,e)}insertBelow(t,e){if(!t.parentElement||t.parentElement.classList.contains(d)){const s=t.querySelector(`.${l}`);s&&(s.textContent=e);return}const n=document.createElement("div");n.className=d,t.parentElement.insertBefore(n,t),n.appendChild(t);const i=document.createElement("div");i.className=l,i.textContent=e,n.appendChild(i)}insertSideBySide(t,e){if(!t.parentElement)return;const n=document.createElement("div");n.className=`${d} ${h}`;const i=document.createElement("div");i.className=p,t.parentElement.insertBefore(n,t),i.appendChild(t);const s=document.createElement("div");s.className=l,s.textContent=e,n.appendChild(i),n.appendChild(s)}translateElement(t){const e=this.extractText(t);return e?chrome.runtime.sendMessage({type:"TRANSLATE_PARAGRAPH",payload:{text:e}}).then(n=>n!=null&&n.success?n.data:null):Promise.resolve(null)}}class b{constructor(){r(this,"popup",null);r(this,"floatBtn",null);r(this,"selectionText","");r(this,"selectionRect",null);this.setupEventListeners()}setupEventListeners(){document.addEventListener("mouseup",this.handleMouseUp.bind(this)),document.addEventListener("mousedown",this.handleMouseDown.bind(this)),document.addEventListener("keydown",this.handleKeyDown.bind(this))}handleMouseDown(t){const e=t.target;this.popup&&this.popup.contains(e)||this.floatBtn&&this.floatBtn.contains(e)||this.hideFloatBtn()}handleMouseUp(t){const e=window.getSelection();if(!e||e.rangeCount===0)return;const n=e.getRangeAt(0),i=n.toString().trim();if(i.length>0&&i.length<500){const s=t.target;if(this.popup&&this.popup.contains(s))return;this.selectionText=i,this.selectionRect=n.getBoundingClientRect(),this.showFloatBtn(t.clientX,t.clientY)}}handleKeyDown(t){if(t.key==="Escape"&&(this.hidePopup(),this.hideFloatBtn()),(t.ctrlKey||t.metaKey)&&t.key==="t"){t.preventDefault();const e=window.getSelection();e&&e.toString().trim()&&this.translateSelection()}}showFloatBtn(t,e){this.floatBtn||(this.floatBtn=document.createElement("button"),this.floatBtn.className="immersive-translate-float-btn",this.floatBtn.innerHTML="🌐",this.floatBtn.title="翻译选中文字",this.floatBtn.addEventListener("click",n=>{n.stopPropagation(),this.translateSelection()}),document.body.appendChild(this.floatBtn)),this.floatBtn.style.left=`${t+10}px`,this.floatBtn.style.top=`${e-40}px`,this.floatBtn.style.display="flex"}hideFloatBtn(){this.floatBtn&&(this.floatBtn.style.display="none")}async translateSelection(){if(this.selectionText){this.hideFloatBtn(),this.showLoadingPopup();try{if(this.isSingleWord(this.selectionText)){const e=await chrome.runtime.sendMessage({type:"TRANSLATE_TEXT",payload:{text:this.selectionText,isWord:!0}});if(e!=null&&e.success)this.showWordTranslationPopup(e.data);else throw new Error((e==null?void 0:e.error)||"翻译失败")}else{const e=await chrome.runtime.sendMessage({type:"TRANSLATE_TEXT",payload:{text:this.selectionText}});if(e!=null&&e.success)this.showTextTranslationPopup(e.data);else throw new Error((e==null?void 0:e.error)||"翻译失败")}}catch(t){this.showErrorPopup(t.message)}}}isSingleWord(t){const e=t.trim();return e.length>0&&e.length<30&&!e.includes(" ")&&!e.match(/[。！？，；：、]/)}createPopupContainer(){const t=document.createElement("div");return t.className="immersive-translate-popup",t}showLoadingPopup(){this.ensurePopup(),this.popup&&(this.popup.innerHTML=`
      <div class="immersive-translate-loading">
        <div class="immersive-translate-loading-spinner"></div>
        <span>翻译中...</span>
      </div>
    `,this.positionPopup(),this.popup.style.display="block")}showTextTranslationPopup(t){this.ensurePopup(),this.popup&&(this.popup.innerHTML=`
      <div class="immersive-translate-popup-header">
        <span class="immersive-translate-popup-title">翻译结果</span>
        <button class="immersive-translate-popup-close" data-action="close">✕</button>
      </div>
      <div class="immersive-translate-popup-body">
        <div class="immersive-translate-original-text">${this.escapeHtml(t.original)}</div>
        <div class="immersive-translate-translated-text">${this.escapeHtml(t.translated)}</div>
      </div>
      <div class="immersive-translate-popup-footer">
        <button class="immersive-translate-btn immersive-translate-btn-secondary" data-action="play-original">
          🔊 原文发音
        </button>
        <button class="immersive-translate-btn immersive-translate-btn-secondary" data-action="play-translated">
          🔊 译文发音
        </button>
      </div>
    `,this.setupPopupEvents(t),this.positionPopup(),this.popup.style.display="block")}showWordTranslationPopup(t){if(this.ensurePopup(),!this.popup)return;let e="";t.meanings.forEach(n=>{e+=`
        <div class="immersive-translate-word-meaning">
          <span class="immersive-translate-pos">${n.partOfSpeech||""}</span>
          <span class="immersive-translate-definitions">
            ${n.definitions.map((i,s)=>`${s+1}. ${i}`).join("; ")}
          </span>
        </div>
      `}),this.popup.innerHTML=`
      <div class="immersive-translate-popup-header">
        <span class="immersive-translate-popup-title">${t.word}</span>
        <button class="immersive-translate-popup-close" data-action="close">✕</button>
      </div>
      <div class="immersive-translate-popup-body">
        ${t.phonetic?`<div class="immersive-translate-phonetic">/${t.phonetic}/</div>`:""}
        <div class="immersive-translate-word-meanings">${e}</div>
        ${t.examples&&t.examples.length>0?`
          <div style="margin-top: 10px; padding-top: 10px; border-top: 1px dashed #e0e0e0;">
            <div style="font-weight: 500; margin-bottom: 5px;">例句:</div>
            ${t.examples.map(n=>`<div style="color: #666; font-size: 13px; margin-bottom: 5px;">${n}</div>`).join("")}
          </div>
        `:""}
      </div>
      <div class="immersive-translate-popup-footer">
        <button class="immersive-translate-btn immersive-translate-btn-secondary" data-action="play-word">
          🔊 发音
        </button>
      </div>
    `,this.setupWordPopupEvents(t),this.positionPopup(),this.popup.style.display="block"}showErrorPopup(t){var e;this.ensurePopup(),this.popup&&(this.popup.innerHTML=`
      <div class="immersive-translate-popup-header">
        <span class="immersive-translate-popup-title">错误</span>
        <button class="immersive-translate-popup-close" data-action="close">✕</button>
      </div>
      <div class="immersive-translate-popup-body">
        <div style="color: #d93025; text-align: center; padding: 20px;">
          ${this.escapeHtml(t)}
        </div>
      </div>
    `,(e=this.popup.querySelector('[data-action="close"]'))==null||e.addEventListener("click",()=>this.hidePopup()),this.positionPopup(),this.popup.style.display="block")}ensurePopup(){this.popup||(this.popup=this.createPopupContainer(),document.body.appendChild(this.popup))}positionPopup(){if(!this.popup||!this.selectionRect)return;const t=400,e=300,n=10;let i=this.selectionRect.left+window.scrollX,s=this.selectionRect.bottom+window.scrollY+n;i+t>window.innerWidth-n&&(i=Math.max(n,window.innerWidth-t-n)),s+e>window.innerHeight+window.scrollY-n&&(s=Math.max(n,this.selectionRect.top+window.scrollY-e-n)),this.popup.style.left=`${i}px`,this.popup.style.top=`${s}px`}setupPopupEvents(t){var e,n,i;this.popup&&((e=this.popup.querySelector('[data-action="close"]'))==null||e.addEventListener("click",()=>this.hidePopup()),(n=this.popup.querySelector('[data-action="play-original"]'))==null||n.addEventListener("click",()=>{chrome.runtime.sendMessage({type:"PLAY_AUDIO",payload:{text:t.original,lang:"en-US"}})}),(i=this.popup.querySelector('[data-action="play-translated"]'))==null||i.addEventListener("click",()=>{chrome.runtime.sendMessage({type:"PLAY_AUDIO",payload:{text:t.translated,lang:"zh-CN"}})}))}setupWordPopupEvents(t){var e,n;this.popup&&((e=this.popup.querySelector('[data-action="close"]'))==null||e.addEventListener("click",()=>this.hidePopup()),(n=this.popup.querySelector('[data-action="play-word"]'))==null||n.addEventListener("click",()=>{chrome.runtime.sendMessage({type:"PLAY_AUDIO",payload:{text:t.word,lang:"en-US"}})}))}hidePopup(){this.popup&&(this.popup.style.display="none")}escapeHtml(t){const e=document.createElement("div");return e.textContent=t,e.innerHTML}}class P{constructor(){r(this,"isPdfPage",!1);r(this,"container",null);r(this,"originalPanel",null);r(this,"translatedPanel",null);r(this,"pdfText",[]);r(this,"translatedText",[]);this.checkPdfPage()}checkPdfPage(){(document.contentType==="application/pdf"||window.location.href.endsWith(".pdf")||document.querySelector('embed[type="application/pdf"]')!==null||document.querySelector('object[type="application/pdf"]')!==null)&&(this.isPdfPage=!0,this.initializePdfViewer())}async initializePdfViewer(){if(!this.isPdfPage)return;const t=window.location.href;try{const e=await this.extractPdfText(t);e&&(this.pdfText=this.splitIntoParagraphs(e),this.createDualPanelView())}catch(e){console.error("PDF 处理失败:",e)}}async extractPdfText(t){try{const n=await(await fetch(t)).arrayBuffer();return this.simpleTextExtraction(n)}catch(e){return console.error("获取 PDF 失败:",e),null}}simpleTextExtraction(t){const e=new Uint8Array(t);let n="";for(let i=0;i<e.length;i++){const s=e[i];s>=32&&s<=126?n+=String.fromCharCode(s):(s===10||s===13)&&(n+=`
`)}return n=n.replace(/[\x00-\x1F\x7F-\xFF]/g," "),n=n.replace(/\s+/g," ").trim(),n}splitIntoParagraphs(t){return t.split(/\n\s*\n/).map(n=>n.trim()).filter(n=>n.length>20)}createDualPanelView(){document.body.innerHTML="",document.body.style.margin="0",document.body.style.padding="0",document.body.style.overflow="hidden",this.container=document.createElement("div"),this.container.className="immersive-translate-pdf-container",this.originalPanel=document.createElement("div"),this.originalPanel.className="immersive-translate-pdf-panel",this.originalPanel.style.background="#fff",this.renderOriginalContent(),this.translatedPanel=document.createElement("div"),this.translatedPanel.className="immersive-translate-pdf-panel",this.translatedPanel.style.background="#f8f9fa",this.renderTranslatedContent();const t=document.createElement("div");t.className="immersive-translate-pdf-divider",this.setupDivider(t),this.container.appendChild(this.originalPanel),this.container.appendChild(t),this.container.appendChild(this.translatedPanel),document.body.appendChild(this.container),this.syncScroll()}renderOriginalContent(){if(!this.originalPanel)return;let t=`
      <div style="padding: 20px; border-bottom: 1px solid #eee; background: #fafafa;">
        <h2 style="margin: 0; font-size: 18px; color: #333;">原文</h2>
      </div>
      <div style="padding: 20px; line-height: 1.8; font-size: 16px;">
    `;this.pdfText.forEach((e,n)=>{t+=`
        <div style="margin-bottom: 20px; padding-bottom: 20px; border-bottom: 1px dashed #e0e0e0;">
          <div style="font-size: 12px; color: #999; margin-bottom: 5px;">段落 ${n+1}</div>
          ${e}
        </div>
      `}),t+="</div>",this.originalPanel.innerHTML=t}renderTranslatedContent(){if(!this.translatedPanel)return;let t=`
      <div style="padding: 20px; border-bottom: 1px solid #eee; background: #fafafa; display: flex; justify-content: space-between; align-items: center;">
        <h2 style="margin: 0; font-size: 18px; color: #333;">译文</h2>
        <button id="translate-all-pdf" style="
          padding: 8px 16px;
          background: #1a73e8;
          color: #fff;
          border: none;
          border-radius: 4px;
          cursor: pointer;
          font-size: 14px;
        ">翻译全文</button>
      </div>
      <div id="translated-content" style="padding: 20px; line-height: 1.8; font-size: 16px; color: #1a73e8;">
    `;this.pdfText.forEach((n,i)=>{t+=`
        <div id="para-${i}" style="margin-bottom: 20px; padding-bottom: 20px; border-bottom: 1px dashed #e0e0e0;">
          <div style="font-size: 12px; color: #999; margin-bottom: 5px;">段落 ${i+1}</div>
          <span style="color: #999;">点击"翻译全文"按钮开始翻译...</span>
        </div>
      `}),t+="</div>",this.translatedPanel.innerHTML=t;const e=document.getElementById("translate-all-pdf");e==null||e.addEventListener("click",()=>this.translateAllPdf())}async translateAllPdf(){const t=document.getElementById("translate-all-pdf");t&&(t.textContent="翻译中...",t.disabled=!0);for(let e=0;e<this.pdfText.length;e++)try{const n=await chrome.runtime.sendMessage({type:"TRANSLATE_PARAGRAPH",payload:{text:this.pdfText[e]}});n!=null&&n.success&&(this.translatedText[e]=n.data.translated,this.updateTranslatedParagraph(e,n.data.translated))}catch(n){console.error(`段落 ${e+1} 翻译失败:`,n),this.updateTranslatedParagraph(e,"翻译失败")}t&&(t.textContent="翻译完成")}updateTranslatedParagraph(t,e){const n=document.getElementById(`para-${t}`);n&&(n.innerHTML=`
        <div style="font-size: 12px; color: #999; margin-bottom: 5px;">段落 ${t+1}</div>
        ${e}
      `)}setupDivider(t){let e=!1,n=0,i=0;t.addEventListener("mousedown",s=>{e=!0,n=s.clientX,this.originalPanel&&(i=this.originalPanel.offsetWidth),document.body.style.cursor="col-resize",document.body.style.userSelect="none"}),document.addEventListener("mousemove",s=>{if(!e||!this.originalPanel)return;const m=i+(s.clientX-n);this.originalPanel.style.width=`${Math.max(200,m)}px`}),document.addEventListener("mouseup",()=>{e=!1,document.body.style.cursor="",document.body.style.userSelect=""})}syncScroll(){if(!this.originalPanel||!this.translatedPanel)return;let t=!1;this.originalPanel.addEventListener("scroll",()=>{t||(t=!0,this.translatedPanel&&(this.translatedPanel.scrollTop=this.originalPanel.scrollTop),t=!1)}),this.translatedPanel.addEventListener("scroll",()=>{t||(t=!0,this.originalPanel&&(this.originalPanel.scrollTop=this.translatedPanel.scrollTop),t=!1)})}isPdf(){return this.isPdfPage}}let o=null,c=null,u=null;async function x(){const a=await g();u=new P,!u.isPdf()&&(o=new v(a.translation),c=new b,a.translation.enabled&&o.enable(),E())}function E(){chrome.runtime.onMessage.addListener((a,t,e)=>(T(a,t,e),!0))}async function T(a,t,e){try{switch(a.type){case"TRANSLATE_PAGE":{o&&o.enable(),e({success:!0});break}case"TOGGLE_IMMERSION":{o&&(a.payload.enabled?o.enable():o.disable()),e({success:!0});break}case"SHOW_TRANSLATION_POPUP":{c&&await c.translateSelection(),e({success:!0});break}case"UPDATE_CONFIG":{o&&o.updateConfig(a.payload.translation),e({success:!0});break}default:e({success:!1,error:"Unknown message type"})}}catch(n){console.error("Message handling error:",n),e({success:!1,error:n.message})}}x();
