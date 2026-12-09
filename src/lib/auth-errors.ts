/** Traduz os erros do Supabase Auth usados no fluxo de senha. */
export function authErrorMessage(error: { code?: string; message: string }): string {
  switch (error.code) {
    case 'over_email_send_rate_limit':
    case 'over_request_rate_limit':
      return 'Muitos pedidos em pouco tempo. Espere alguns minutos e tente de novo.';
    case 'email_address_invalid':
      return 'Esse e-mail não parece válido.';
    case 'email_address_not_authorized':
      return 'O servidor de e-mail ainda não está liberado para esse endereço.';
    case 'same_password':
      return 'A nova senha precisa ser diferente da atual.';
    case 'weak_password':
      return 'Senha fraca. Use uma senha mais longa, misturando letras e números.';
    case 'session_not_found':
    case 'session_expired':
    case 'refresh_token_not_found':
      return 'O link expirou. Peça um novo para redefinir a senha.';
    default:
      return error.message || 'Algo deu errado.';
  }
}
