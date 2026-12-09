import * as Clipboard from 'expo-clipboard';
import { Platform, Share } from 'react-native';

/** Copia e devolve a mensagem para mostrar na tela. */
export async function copyText(text: string, what: string): Promise<string> {
  try {
    await Clipboard.setStringAsync(text);
    return `${what} copiado.`;
  } catch {
    return 'Não deu para copiar. Selecione o texto e copie na mão.';
  }
}

/**
 * Abre o compartilhamento do aparelho. Na web sem navigator.share (computador),
 * copia. Devolve a mensagem para mostrar, ou null se compartilhou.
 */
export async function shareText(message: string, title: string): Promise<string | null> {
  if (Platform.OS === 'web' && !(typeof navigator !== 'undefined' && 'share' in navigator)) {
    return copyText(message, 'Texto');
  }
  try {
    await Share.share({ message, title });
    return null;
  } catch {
    return copyText(message, 'Texto');
  }
}
