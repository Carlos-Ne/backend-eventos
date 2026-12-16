// DTO de Imagem: dados do arquivo que o multer já salvou em uploads/.
export interface ArquivoRecebidoDTO {
  caminho_disco: string // onde o arquivo foi salvo
  nome_arquivo: string // nome gerado (uuid + extensão)
  nome_original: string
  mime_type: string
  tamanho_bytes: number
}
