import { TranslationResult } from '../../types';

export class PdfTranslator {
  private isPdfPage: boolean = false;
  private container: HTMLDivElement | null = null;
  private originalPanel: HTMLDivElement | null = null;
  private translatedPanel: HTMLDivElement | null = null;
  private pdfText: string[] = [];
  private translatedText: string[] = [];

  constructor() {
    this.checkPdfPage();
  }

  private checkPdfPage(): void {
    const isPdf = document.contentType === 'application/pdf' || 
                  window.location.href.endsWith('.pdf') ||
                  document.querySelector('embed[type="application/pdf"]') !== null ||
                  document.querySelector('object[type="application/pdf"]') !== null;
    
    if (isPdf) {
      this.isPdfPage = true;
      this.initializePdfViewer();
    }
  }

  private async initializePdfViewer(): Promise<void> {
    if (!this.isPdfPage) return;

    const pdfUrl = window.location.href;
    
    try {
      const text = await this.extractPdfText(pdfUrl);
      if (text) {
        this.pdfText = this.splitIntoParagraphs(text);
        this.createDualPanelView();
      }
    } catch (error) {
      console.error('PDF 处理失败:', error);
    }
  }

  private async extractPdfText(url: string): Promise<string | null> {
    try {
      const response = await fetch(url);
      const arrayBuffer = await response.arrayBuffer();
      
      return this.simpleTextExtraction(arrayBuffer);
    } catch (error) {
      console.error('获取 PDF 失败:', error);
      return null;
    }
  }

  private simpleTextExtraction(arrayBuffer: ArrayBuffer): string {
    const bytes = new Uint8Array(arrayBuffer);
    let text = '';
    
    for (let i = 0; i < bytes.length; i++) {
      const byte = bytes[i];
      if (byte >= 32 && byte <= 126) {
        text += String.fromCharCode(byte);
      } else if (byte === 10 || byte === 13) {
        text += '\n';
      }
    }

    text = text.replace(/[\x00-\x1F\x7F-\xFF]/g, ' ');
    text = text.replace(/\s+/g, ' ').trim();
    
    return text;
  }

  private splitIntoParagraphs(text: string): string[] {
    const paragraphs = text.split(/\n\s*\n/);
    return paragraphs
      .map(p => p.trim())
      .filter(p => p.length > 20);
  }

  private createDualPanelView(): void {
    document.body.innerHTML = '';
    document.body.style.margin = '0';
    document.body.style.padding = '0';
    document.body.style.overflow = 'hidden';

    this.container = document.createElement('div');
    this.container.className = 'immersive-translate-pdf-container';

    this.originalPanel = document.createElement('div');
    this.originalPanel.className = 'immersive-translate-pdf-panel';
    this.originalPanel.style.background = '#fff';
    this.renderOriginalContent();

    this.translatedPanel = document.createElement('div');
    this.translatedPanel.className = 'immersive-translate-pdf-panel';
    this.translatedPanel.style.background = '#f8f9fa';
    this.renderTranslatedContent();

    const divider = document.createElement('div');
    divider.className = 'immersive-translate-pdf-divider';
    this.setupDivider(divider);

    this.container.appendChild(this.originalPanel);
    this.container.appendChild(divider);
    this.container.appendChild(this.translatedPanel);

    document.body.appendChild(this.container);

    this.syncScroll();
  }

  private renderOriginalContent(): void {
    if (!this.originalPanel) return;

    let html = `
      <div style="padding: 20px; border-bottom: 1px solid #eee; background: #fafafa;">
        <h2 style="margin: 0; font-size: 18px; color: #333;">原文</h2>
      </div>
      <div style="padding: 20px; line-height: 1.8; font-size: 16px;">
    `;

    this.pdfText.forEach((p, index) => {
      html += `
        <div style="margin-bottom: 20px; padding-bottom: 20px; border-bottom: 1px dashed #e0e0e0;">
          <div style="font-size: 12px; color: #999; margin-bottom: 5px;">段落 ${index + 1}</div>
          ${p}
        </div>
      `;
    });

    html += '</div>';
    this.originalPanel.innerHTML = html;
  }

  private renderTranslatedContent(): void {
    if (!this.translatedPanel) return;

    let html = `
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
    `;

    this.pdfText.forEach((p, index) => {
      html += `
        <div id="para-${index}" style="margin-bottom: 20px; padding-bottom: 20px; border-bottom: 1px dashed #e0e0e0;">
          <div style="font-size: 12px; color: #999; margin-bottom: 5px;">段落 ${index + 1}</div>
          <span style="color: #999;">点击"翻译全文"按钮开始翻译...</span>
        </div>
      `;
    });

    html += '</div>';
    this.translatedPanel.innerHTML = html;

    const translateBtn = document.getElementById('translate-all-pdf');
    translateBtn?.addEventListener('click', () => this.translateAllPdf());
  }

  private async translateAllPdf(): Promise<void> {
    const translateBtn = document.getElementById('translate-all-pdf');
    if (translateBtn) {
      translateBtn.textContent = '翻译中...';
      translateBtn.disabled = true;
    }

    for (let i = 0; i < this.pdfText.length; i++) {
      try {
        const response = await chrome.runtime.sendMessage({
          type: 'TRANSLATE_PARAGRAPH',
          payload: { text: this.pdfText[i] },
        });

        if (response?.success) {
          this.translatedText[i] = response.data.translated;
          this.updateTranslatedParagraph(i, response.data.translated);
        }
      } catch (error) {
        console.error(`段落 ${i + 1} 翻译失败:`, error);
        this.updateTranslatedParagraph(i, '翻译失败');
      }
    }

    if (translateBtn) {
      translateBtn.textContent = '翻译完成';
    }
  }

  private updateTranslatedParagraph(index: number, text: string): void {
    const paraEl = document.getElementById(`para-${index}`);
    if (paraEl) {
      paraEl.innerHTML = `
        <div style="font-size: 12px; color: #999; margin-bottom: 5px;">段落 ${index + 1}</div>
        ${text}
      `;
    }
  }

  private setupDivider(divider: HTMLDivElement): void {
    let isDragging = false;
    let startX = 0;
    let originalWidth = 0;

    divider.addEventListener('mousedown', (e) => {
      isDragging = true;
      startX = e.clientX;
      if (this.originalPanel) {
        originalWidth = this.originalPanel.offsetWidth;
      }
      document.body.style.cursor = 'col-resize';
      document.body.style.userSelect = 'none';
    });

    document.addEventListener('mousemove', (e) => {
      if (!isDragging || !this.originalPanel) return;
      const newWidth = originalWidth + (e.clientX - startX);
      this.originalPanel.style.width = `${Math.max(200, newWidth)}px`;
    });

    document.addEventListener('mouseup', () => {
      isDragging = false;
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    });
  }

  private syncScroll(): void {
    if (!this.originalPanel || !this.translatedPanel) return;

    let isSyncing = false;

    this.originalPanel.addEventListener('scroll', () => {
      if (isSyncing) return;
      isSyncing = true;
      if (this.translatedPanel) {
        this.translatedPanel.scrollTop = this.originalPanel!.scrollTop;
      }
      isSyncing = false;
    });

    this.translatedPanel.addEventListener('scroll', () => {
      if (isSyncing) return;
      isSyncing = true;
      if (this.originalPanel) {
        this.originalPanel.scrollTop = this.translatedPanel!.scrollTop;
      }
      isSyncing = false;
    });
  }

  isPdf(): boolean {
    return this.isPdfPage;
  }
}
