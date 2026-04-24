import { TranslationConfig, TranslationResult } from '../../types';

const TRANSLATION_CLASS = 'immersive-translate-wrapper';
const TRANSLATION_TEXT_CLASS = 'immersive-translate-translation';
const ORIGINAL_TEXT_CLASS = 'immersive-translate-original';
const SIDE_BY_SIDE_CLASS = 'immersive-translate-side-by-side';

export class ImmersionTranslator {
  private config: TranslationConfig;
  private translatedElements: Map<Element, { original: string; translated: string }> = new Map();
  private isEnabled: boolean = false;

  constructor(config: TranslationConfig) {
    this.config = config;
    this.isEnabled = config.enabled;
  }

  updateConfig(config: Partial<TranslationConfig>): void {
    const wasEnabled = this.isEnabled;
    this.config = { ...this.config, ...config };
    
    if (config.enabled !== undefined && config.enabled !== wasEnabled) {
      this.isEnabled = config.enabled;
      if (config.enabled) {
        this.enable();
      } else {
        this.disable();
      }
    } else if (config.bilingualStyle !== undefined && this.isEnabled) {
      this.refreshAllTranslations();
    }
  }

  enable(): void {
    this.isEnabled = true;
    this.translatePage();
  }

  disable(): void {
    this.isEnabled = false;
    this.removeAllTranslations();
  }

  private removeAllTranslations(): void {
    this.translatedElements.forEach((_, element) => {
      const wrapper = element.closest(`.${TRANSLATION_CLASS}`);
      if (wrapper) {
        if (wrapper.classList.contains(SIDE_BY_SIDE_CLASS)) {
          const original = wrapper.querySelector(`.${ORIGINAL_TEXT_CLASS}`);
          const translation = wrapper.querySelector(`.${TRANSLATION_TEXT_CLASS}`);
          if (original && translation) {
            wrapper.replaceWith(original);
            original.classList.remove(ORIGINAL_TEXT_CLASS);
          }
        } else {
          const translation = wrapper.querySelector(`.${TRANSLATION_TEXT_CLASS}`);
          if (translation) {
            translation.remove();
          }
          const parent = wrapper.parentElement;
          if (parent) {
            parent.replaceWith(wrapper);
          }
          wrapper.classList.remove(TRANSLATION_CLASS);
        }
      }
    });
    this.translatedElements.clear();
  }

  private refreshAllTranslations(): void {
    this.translatedElements.forEach((data, element) => {
      this.insertTranslation(element, data.translated);
    });
  }

  translatePage(): void {
    if (!this.isEnabled) return;

    const paragraphs = this.findTranslatableElements();
    
    paragraphs.forEach(async (element, index) => {
      if (this.translatedElements.has(element)) return;
      
      const text = this.extractText(element);
      if (text.length < 20) return;

      setTimeout(async () => {
        try {
          const result = await this.translateWithDelay(text, index * 100);
          if (result) {
            this.translatedElements.set(element, {
              original: text,
              translated: result.translated,
            });
            this.insertTranslation(element, result.translated);
          }
        } catch (error) {
          console.error('翻译失败:', error);
        }
      }, index * 100);
    });
  }

  private async translateWithDelay(text: string, delay: number): Promise<TranslationResult | null> {
    return new Promise((resolve) => {
      setTimeout(async () => {
        try {
          const response = await chrome.runtime.sendMessage({
            type: 'TRANSLATE_PARAGRAPH',
            payload: { text },
          });
          if (response?.success) {
            resolve(response.data);
          } else {
            resolve(null);
          }
        } catch (error) {
          console.error('翻译请求失败:', error);
          resolve(null);
        }
      }, delay);
    });
  }

  private findTranslatableElements(): Element[] {
    const selectors = [
      'p', 'article p', 'div.content p', 'div.article-content p',
      'div.post-content p', 'div.entry-content p',
      '.article-body p', '.post-body p', '.content-body p',
      'section p', 'main p', '[class*="content"] p',
      '[class*="article"] p', '[class*="post"] p',
      'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
      'li', 'blockquote', 'pre',
    ];

    const elements: Element[] = [];
    const seen = new Set<Element>();

    selectors.forEach(selector => {
      document.querySelectorAll(selector).forEach(el => {
        if (!seen.has(el) && this.isVisible(el)) {
          seen.add(el);
          elements.push(el);
        }
      });
    });

    return elements.filter(el => {
      const text = this.extractText(el);
      return text.length >= 20 && text.split(/\s+/).length >= 5;
    });
  }

  private isVisible(element: Element): boolean {
    const style = window.getComputedStyle(element);
    const htmlElement = element as HTMLElement;
    return style.display !== 'none' && 
           style.visibility !== 'hidden' && 
           htmlElement.offsetHeight > 0;
  }

  private extractText(element: Element): string {
    let text = '';
    const walker = document.createTreeWalker(
      element,
      NodeFilter.SHOW_TEXT,
      null
    );

    let node: Node | null;
    while ((node = walker.nextNode())) {
      text += node.textContent || '';
    }

    return text.trim().replace(/\s+/g, ' ');
  }

  private insertTranslation(element: Element, translatedText: string): void {
    const existingTranslation = element.querySelector(`.${TRANSLATION_TEXT_CLASS}`);
    if (existingTranslation) {
      existingTranslation.textContent = translatedText;
      return;
    }

    if (this.config.bilingualStyle === 'side-by-side') {
      this.insertSideBySide(element, translatedText);
    } else {
      this.insertBelow(element, translatedText);
    }
  }

  private insertBelow(element: Element, translatedText: string): void {
    if (!element.parentElement || element.parentElement.classList.contains(TRANSLATION_CLASS)) {
      const translationEl = element.querySelector(`.${TRANSLATION_TEXT_CLASS}`);
      if (translationEl) {
        translationEl.textContent = translatedText;
      }
      return;
    }

    const wrapper = document.createElement('div');
    wrapper.className = TRANSLATION_CLASS;
    element.parentElement.insertBefore(wrapper, element);
    wrapper.appendChild(element);

    const translationEl = document.createElement('div');
    translationEl.className = TRANSLATION_TEXT_CLASS;
    translationEl.textContent = translatedText;
    wrapper.appendChild(translationEl);
  }

  private insertSideBySide(element: Element, translatedText: string): void {
    if (!element.parentElement) return;

    const container = document.createElement('div');
    container.className = `${TRANSLATION_CLASS} ${SIDE_BY_SIDE_CLASS}`;

    const originalWrapper = document.createElement('div');
    originalWrapper.className = ORIGINAL_TEXT_CLASS;
    element.parentElement.insertBefore(container, element);
    originalWrapper.appendChild(element);

    const translationWrapper = document.createElement('div');
    translationWrapper.className = TRANSLATION_TEXT_CLASS;
    translationWrapper.textContent = translatedText;

    container.appendChild(originalWrapper);
    container.appendChild(translationWrapper);
  }

  translateElement(element: Element): Promise<TranslationResult | null> {
    const text = this.extractText(element);
    if (!text) return Promise.resolve(null);

    return chrome.runtime.sendMessage({
      type: 'TRANSLATE_PARAGRAPH',
      payload: { text },
    }).then((response) => {
      if (response?.success) {
        return response.data;
      }
      return null;
    });
  }
}
