// O backend ainda não guarda o tamanho (escala) nem o giro (rotacao) do símbolo na resenha.
// Enquanto isso, ficam salvos só neste aparelho/navegador.
// Quando o backend aceitar o campo, troque para true e ele passa a ir no POST/PUT:
//   escala  -> número, padrão 1
//   rotacao -> graus (0 a 359), padrão 0
export const ENVIAR_ESCALA_API = false;
export const ENVIAR_ROTACAO_API = false;
