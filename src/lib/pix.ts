// Pix copia e cola (BR Code estático, padrão EMV do Banco Central) com valor.
// Não confirma pagamento sozinho: a loja confere no app do banco.
// ponytail: estático; confirmação automática pede Pix dinâmico (Mercado Pago etc.).

const campo = (id: string, valor: string) => id + String(valor.length).padStart(2, '0') + valor

/** CRC16-CCITT (0x1021, início 0xFFFF), exigido no fim do BR Code. */
export function crc16(s: string): string {
  let crc = 0xffff
  for (const b of new TextEncoder().encode(s)) {
    crc ^= b << 8
    for (let i = 0; i < 8; i++) crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff
  }
  return crc.toString(16).toUpperCase().padStart(4, '0')
}

const limpar = (s: string, max: number) =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9 ]/g, '').trim().slice(0, max) || 'X'

export function pixCopiaECola(o: { chave: string; nome: string; cidade: string; valor: number; txid?: string }): string {
  const conta = campo('00', 'br.gov.bcb.pix') + campo('01', o.chave.trim())
  const corpo =
    campo('00', '01') +
    campo('26', conta) +
    campo('52', '0000') +
    campo('53', '986') +
    campo('54', o.valor.toFixed(2)) +
    campo('58', 'BR') +
    campo('59', limpar(o.nome, 25)) +
    campo('60', limpar(o.cidade, 15)) +
    campo('62', campo('05', o.txid ? limpar(o.txid, 25).replace(/ /g, '') : '***')) +
    '6304'
  return corpo + crc16(corpo)
}
