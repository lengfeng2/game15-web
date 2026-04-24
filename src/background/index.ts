import { getStoredConfig, setStoredConfig } from '../utils/storage';
import { Message, StoredConfig } from '../types';
import { translateText, translateWord, playAudio } from '../services/translationService';

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: 'translate-selection',
    title: '翻译选中文字',
    contexts: ['selection'],
  });

  chrome.contextMenus.create({
    id: 'translate-page',
    title: '翻译整个页面',
    contexts: ['page'],
  });

  chrome.contextMenus.create({
    id: 'toggle-immersion',
    title: '开启/关闭沉浸式翻译',
    contexts: ['page'],
  });
});

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (!tab?.id) return;

  switch (info.menuItemId) {
    case 'translate-selection':
      if (info.selectionText) {
        const config = await getStoredConfig();
        try {
          const result = await translateText(
            info.selectionText,
            config.ai,
            config.translation.targetLanguage,
            config.translation.sourceLanguage
          );
          chrome.tabs.sendMessage(tab.id, {
            type: 'SHOW_TRANSLATION_POPUP',
            payload: {
              original: info.selectionText,
              translated: result.translated,
              rect: info.viewType ? undefined : undefined,
            },
          });
        } catch (error) {
          console.error('翻译失败:', error);
        }
      }
      break;

    case 'translate-page':
      chrome.tabs.sendMessage(tab.id, {
        type: 'TRANSLATE_PAGE',
      });
      break;

    case 'toggle-immersion':
      const config = await getStoredConfig();
      const newConfig: Partial<StoredConfig> = {
        translation: {
          ...config.translation,
          enabled: !config.translation.enabled,
        },
      };
      await setStoredConfig(newConfig);
      chrome.tabs.sendMessage(tab.id, {
        type: 'TOGGLE_IMMERSION',
        payload: { enabled: !config.translation.enabled },
      });
      break;
  }
});

chrome.runtime.onMessage.addListener((message: Message, sender, sendResponse) => {
  handleMessage(message, sender, sendResponse);
  return true;
});

async function handleMessage(message: Message, sender: chrome.runtime.MessageSender, sendResponse: (response?: any) => void) {
  try {
    switch (message.type) {
      case 'GET_CONFIG': {
        const config = await getStoredConfig();
        sendResponse({ success: true, data: config });
        break;
      }

      case 'SET_CONFIG': {
        await setStoredConfig(message.payload);
        const config = await getStoredConfig();
        sendResponse({ success: true, data: config });
        break;
      }

      case 'TRANSLATE_TEXT': {
        const config = await getStoredConfig();
        const { text, targetLang, sourceLang } = message.payload;
        const result = await translateText(
          text,
          config.ai,
          targetLang || config.translation.targetLanguage,
          sourceLang || config.translation.sourceLanguage
        );
        sendResponse({ success: true, data: result });
        break;
      }

      case 'TRANSLATE_PARAGRAPH': {
        const config = await getStoredConfig();
        const { text } = message.payload;
        const result = await translateText(
          text,
          config.ai,
          config.translation.targetLanguage,
          config.translation.sourceLanguage
        );
        sendResponse({ success: true, data: result });
        break;
      }

      case 'PLAY_AUDIO': {
        const { text, lang } = message.payload;
        playAudio(text, lang);
        sendResponse({ success: true });
        break;
      }

      default:
        sendResponse({ success: false, error: 'Unknown message type' });
    }
  } catch (error) {
    console.error('Message handling error:', error);
    sendResponse({ success: false, error: (error as Error).message });
  }
}
