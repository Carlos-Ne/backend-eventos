// =================================================================
// BR Code (o texto do Pix "copia e cola"), padrão do Banco Central
// -----------------------------------------------------------------
// Usado só pelo gateway SIMULADO. O formato é uma sequência de campos
// "ID (2 dígitos) + TAMANHO (2 dígitos) + VALOR". Exemplo:
//   "5303986" = campo 53 (moeda), tamanho 03, valor 986 (Real).
// No fim vem um CRC16: um "dígito verificador" que os apps conferem.
// =================================================================

function campo(id: string, valor: string): string {
  return id + valor.length.toString().padStart(2, "0") + valor
}

// Tira acentos e símbolos que o padrão não aceita.
function limpar(texto: string, max: number): string {
  return texto
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^A-Za-z0-9 ]/g, "")
    .toUpperCase()
    .slice(0, max)
}

// CRC16-CCITT (polinômio 0x1021, valor inicial 0xFFFF).
export function crc16(texto: string): string {
  let crc = 0xffff
  for (let i = 0; i < texto.length; i++) {
    crc ^= texto.charCodeAt(i) << 8
    for (let b = 0; b < 8; b++) {
      crc = crc & 0x8000 ? (crc << 1) ^ 0x1021 : crc << 1
      crc &= 0xffff
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, "0")
}

export interface DadosBrCode {
  chave: string
  nomeRecebedor: string
  cidade: string
  valorCentavos: number
  txid: string // até 25 letras/números
}

export function gerarBrCode(d: DadosBrCode): string {
  const semCrc =
    campo("00", "01") +
    campo("26", campo("00", "br.gov.bcb.pix") + campo("01", d.chave)) +
    campo("52", "0000") +
    campo("53", "986") +
    campo("54", (d.valorCentavos / 100).toFixed(2)) +
    campo("58", "BR") +
    campo("59", limpar(d.nomeRecebedor, 25)) +
    campo("60", limpar(d.cidade, 15)) +
    campo("62", campo("05", d.txid.slice(0, 25))) +
    "6304"
  return semCrc + crc16(semCrc)
}
