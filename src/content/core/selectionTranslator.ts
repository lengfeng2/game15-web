import { WordTranslation, TranslationResult } from '../../types';

export class SelectionTranslator {
  private popup: HTMLDivElement | null = null;
  private floatBtn: HTMLButtonElement | null = null;
  private selectionText: string = '';
  private selectionRect: DOMRect | null = null;
  private isPopupVisible: boolean = false;

  constructor() {
    this.setupEventListeners();
  }

  private setupEventListeners(): void {
    document.addEventListener('mouseup', this.handleMouseUp.bind(this));
    document.addEventListener('mousedown', this.handleMouseDown.bind(this));
    document.addEventListener('keydown', this.handleKeyDown.bind(this));
  }

  private handleMouseDown(e: MouseEvent): void {
    const target = e.target as Element;
    if (this.popup && this.popup.contains(target)) {
      return;
    }
    if (this.floatBtn && this.floatBtn.contains(target)) {
      return;
    }
    this.hideFloatBtn();
  }

  private handleMouseUp(e: MouseEvent): void {
    const selection = window.getSelection();
    if (!selection || selection.rangeCount === 0) {
      return;
    }

    const range = selection.getRangeAt(0);
    const text = range.toString().trim();

    if (text.length > 0 && text.length < 500) {
      const target = e.target as Element;
      if (this.popup && this.popup.contains(target)) {
        return;
      }

      this.selectionText = text;
      this.selectionRect = range.getBoundingClientRect();
      this.showFloatBtn(e.clientX, e.clientY);
    }
  }

  private handleKeyDown(e: KeyboardEvent): void {
    if (e.key === 'Escape') {
      this.hidePopup();
      this.hideFloatBtn();
    }
    
    if ((e.ctrlKey || e.metaKey) && e.key === 't') {
      e.preventDefault();
      const selection = window.getSelection();
      if (selection && selection.toString().trim()) {
        this.translateSelection();
      }
    }
  }

  private showFloatBtn(x: number, y: number): void {
    if (!this.floatBtn) {
      this.floatBtn = document.createElement('button');
      this.floatBtn.className = 'immersive-translate-float-btn';
      this.floatBtn.innerHTML = '🌐';
      this.floatBtn.title = '翻译选中文字';
      this.floatBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.translateSelection();
      });
      document.body.appendChild(this.floatBtn);
    }

    this.floatBtn.style.left = `${x + 10}px`;
    this.floatBtn.style.top = `${y - 40}px`;
    this.floatBtn.style.display = 'flex';
  }

  private hideFloatBtn(): void {
    if (this.floatBtn) {
      this.floatBtn.style.display = 'none';
    }
  }

  async translateSelection(): Promise<void> {
    if (!this.selectionText) return;

    this.hideFloatBtn();
    this.showLoadingPopup();

    try {
      const isWord = this.isSingleWord(this.selectionText);
      
      if (isWord) {
        const response = await chrome.runtime.sendMessage({
          type: 'TRANSLATE_TEXT',
          payload: { 
            text: this.selectionText,
            isWord: true 
          },
        });

        if (response?.success) {
          this.showWordTranslationPopup(response.data);
        } else {
          throw new Error(response?.error || '翻译失败');
        }
      } else {
        const response = await chrome.runtime.sendMessage({
          type: 'TRANSLATE_TEXT',
          payload: { text: this.selectionText },
        });

        if (response?.success) {
          this.showTextTranslationPopup(response.data);
        } else {
          throw new Error(response?.error || '翻译失败');
        }
      }
    } catch (error) {
      this.showErrorPopup((error as Error).message);
    }
  }

  private isSingleWord(text: string): boolean {
    const trimmed = text.trim();
    return trimmed.length > 0 && 
           trimmed.length < 30 && 
           !trimmed.includes(' ') &&
           !trimmed.match(/[。！？，；：、]/);
  }

  private createPopupContainer(): HTMLDivElement {
    const popup = document.createElement('div');
    popup.className = 'immersive-translate-popup';
    return popup;
  }

  private showLoadingPopup(): void {
    this.ensurePopup();
    if (!this.popup) return;

    this.popup.innerHTML = `
      <div class="immersive-translate-loading">
        <div class="immersive-translate-loading-spinner"></div>
        <span>翻译中...</span>
      </div>
    `;

    this.positionPopup();
    this.popup.style.display = 'block';
    this.isPopupVisible = true;
  }

  private showTextTranslationPopup(result: TranslationResult): void {
    this.ensurePopup();
    if (!this.popup) return;

    this.popup.innerHTML = `
      <div class="immersive-translate-popup-header">
        <span class="immersive-translate-popup-title">翻译结果</span>
        <button class="immersive-translate-popup-close" data-action="close">✕</button>
      </div>
      <div class="immersive-translate-popup-body">
        <div class="immersive-translate-original-text">${this.escapeHtml(result.original)}</div>
        <div class="immersive-translate-translated-text">${this.escapeHtml(result.translated)}</div>
      </div>
      <div class="immersive-translate-popup-footer">
        <button class="immersive-translate-btn immersive-translate-btn-secondary" data-action="play-original">
          🔊 原文发音
        </button>
        <button class="immersive-translate-btn immersive-translate-btn-secondary" data-action="play-translated">
          🔊 译文发音
        </button>
      </div>
    `;

    this.setupPopupEvents(result);
    this.positionPopup();
    this.popup.style.display = 'block';
    this.isPopupVisible = true;
  }

  private showWordTranslationPopup(result: WordTranslation): void {
    this.ensurePopup();
    if (!this.popup) return;

    let meaningsHtml = '';
    result.meanings.forEach(meaning => {
      meaningsHtml += `
        <div class="immersive-translate-word-meaning">
          <span class="immersive-translate-pos">${meaning.partOfSpeech || ''}</span>
          <span class="immersive-translate-definitions">
            ${meaning.definitions.map((d, i) => `${i + 1}. ${d}`).join('; ')}
          </span>
        </div>
      `;
    });

    this.popup.innerHTML = `
      <div class="immersive-translate-popup-header">
        <span class="immersive-translate-popup-title">${result.word}</span>
        <button class="immersive-translate-popup-close" data-action="close">✕</button>
      </div>
      <div class="immersive-translate-popup-body">
        ${result.phonetic ? `<div class="immersive-translate-phonetic">/${result.phonetic}/</div>` : ''}
        <div class="immersive-translate-word-meanings">${meaningsHtml}</div>
        ${result.examples && result.examples.length > 0 ? `
          <div style="margin-top: 10px; padding-top: 10px; border-top: 1px dashed #e0e0e0;">
            <div style="font-weight: 500; margin-bottom: 5px;">例句:</div>
            ${result.examples.map(ex => `<div style="color: #666; font-size: 13px; margin-bottom: 5px;">${ex}</div>`).join('')}
          </div>
        ` : ''}
      </div>
      <div class="immersive-translate-popup-footer">
        <button class="immersive-translate-btn immersive-translate-btn-secondary" data-action="play-word">
          🔊 发音
        </button>
      </div>
    `;

    this.setupWordPopupEvents(result);
    this.positionPopup();
    this.popup.style.display = 'block';
    this.isPopupVisible = true;
  }

  private showErrorPopup(message: string): void {
    this.ensurePopup();
    if (!this.popup) return;

    this.popup.innerHTML = `
      <div class="immersive-translate-popup-header">
        <span class="immersive-translate-popup-title">错误</span>
        <button class="immersive-translate-popup-close" data-action="close">✕</button>
      </div>
      <div class="immersive-translate-popup-body">
        <div style="color: #d93025; text-align: center; padding: 20px;">
          ${this.escapeHtml(message)}
        </div>
      </div>
    `;

    this.popup.querySelector('[data-action="close"]')?.addEventListener('click', () => this.hidePopup());
    this.positionPopup();
    this.popup.style.display = 'block';
    this.isPopupVisible = true;
  }

  private ensurePopup(): void {
    if (!this.popup) {
      this.popup = this.createPopupContainer();
      document.body.appendChild(this.popup);
    }
  }

  private positionPopup(): void {
    if (!this.popup || !this.selectionRect) return;

    const popupWidth = 400;
    const popupHeight = 300;
    const padding = 10;

    let left = this.selectionRect.left + window.scrollX;
    let top = this.selectionRect.bottom + window.scrollY + padding;

    if (left + popupWidth > window.innerWidth - padding) {
      left = Math.max(padding, window.innerWidth - popupWidth - padding);
    }

    if (top + popupHeight > window.innerHeight + window.scrollY - padding) {
      top = Math.max(padding, this.selectionRect.top + window.scrollY - popupHeight - padding);
    }

    this.popup.style.left = `${left}px`;
    this.popup.style.top = `${top}px`;
  }

  private setupPopupEvents(result: TranslationResult): void {
    if (!this.popup) return;

    this.popup.querySelector('[data-action="close"]')?.addEventListener('click', () => this.hidePopup());
    this.popup.querySelector('[data-action="play-original"]')?.addEventListener('click', () => {
      chrome.runtime.sendMessage({
        type: 'PLAY_AUDIO',
        payload: { text: result.original, lang: 'en-US' },
      });
    });
    this.popup.querySelector('[data-action="play-translated"]')?.addEventListener('click', () => {
      chrome.runtime.sendMessage({
        type: 'PLAY_AUDIO',
        payload: { text: result.translated, lang: 'zh-CN' },
      });
    });
  }

  private setupWordPopupEvents(result: WordTranslation): void {
    if (!this.popup) return;

    this.popup.querySelector('[data-action="close"]')?.addEventListener('click', () => this.hidePopup());
    this.popup.querySelector('[data-action="play-word"]')?.addEventListener('click', () => {
      chrome.runtime.sendMessage({
        type: 'PLAY_AUDIO',
        payload: { text: result.word, lang: 'en-US' },
      });
    });
  }

  hidePopup(): void {
    if (this.popup) {
      this.popup.style.display = 'none';
    }
    this.isPopupVisible = false;
  }

  private escapeHtml(text: string): string {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }
}
