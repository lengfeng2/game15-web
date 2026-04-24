import './styles/index.css';
import { ImmersionTranslator } from './core/immersionTranslator';
import { SelectionTranslator } from './core/selectionTranslator';
import { PdfTranslator } from './core/pdfTranslator';
import { getStoredConfig } from '../utils/storage';
import { DEFAULT_TRANSLATION_CONFIG } from '../types';

let immersionTranslator: ImmersionTranslator | null = null;
let selectionTranslator: SelectionTranslator | null = null;
let pdfTranslator: PdfTranslator | null = null;

async function initialize(): Promise<void> {
  const config = await getStoredConfig();
  
  pdfTranslator = new PdfTranslator();
  
  if (pdfTranslator.isPdf()) {
    return;
  }
  
  immersionTranslator = new ImmersionTranslator(config.translation);
  selectionTranslator = new SelectionTranslator();
  
  if (config.translation.enabled) {
    immersionTranslator.enable();
  }
  
  setupMessageListener();
}

function setupMessageListener(): void {
  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    handleMessage(message, sender, sendResponse);
    return true;
  });
}

async function handleMessage(message: any, sender: chrome.runtime.MessageSender, sendResponse: (response?: any) => void) {
  try {
    switch (message.type) {
      case 'TRANSLATE_PAGE': {
        if (immersionTranslator) {
          immersionTranslator.enable();
        }
        sendResponse({ success: true });
        break;
      }

      case 'TOGGLE_IMMERSION': {
        if (immersionTranslator) {
          if (message.payload.enabled) {
            immersionTranslator.enable();
          } else {
            immersionTranslator.disable();
          }
        }
        sendResponse({ success: true });
        break;
      }

      case 'SHOW_TRANSLATION_POPUP': {
        if (selectionTranslator) {
          await selectionTranslator.translateSelection();
        }
        sendResponse({ success: true });
        break;
      }

      case 'UPDATE_CONFIG': {
        if (immersionTranslator) {
          immersionTranslator.updateConfig(message.payload.translation);
        }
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

initialize();
