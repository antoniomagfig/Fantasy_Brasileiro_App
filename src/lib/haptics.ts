import * as Haptics from 'expo-haptics';

/**
 * Toques táteis, só no iOS (no Android a maioria dos aparelhos não tem um
 * motor bom e a web não tem nada). Um por ação do usuário, sempre junto de
 * uma mudança visual: nunca é o único retorno.
 */
const enabled = process.env.EXPO_OS === 'ios';

/** Trocou de aba, de rodada, de filtro ou de opção. */
export function selection() {
  if (enabled) void Haptics.selectionAsync();
}

/** Algo encaixou: jogador trocado, escolha confirmada. */
export function impact() {
  if (enabled) void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
}

/** Deu certo ou deu errado (salvar, contratar, escolher no draft). */
export function notify(kind: 'success' | 'error') {
  if (!enabled) return;
  void Haptics.notificationAsync(
    kind === 'success'
      ? Haptics.NotificationFeedbackType.Success
      : Haptics.NotificationFeedbackType.Error,
  );
}
