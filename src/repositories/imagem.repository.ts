// CONTRATO do repositório de Imagem.
import { Imagem } from "../models/imagem.model"

export interface NovaImagem {
  url_imagem: string
  nome_arquivo: string
  mime_type: string
  tamanho_bytes: number
}

export interface IImagemRepository {
  criar(dados: NovaImagem): Promise<Imagem>
  buscarPorId(id: number): Promise<Imagem | null>
  // Devolve só os ids que existem (para descobrir quais não existem).
  filtrarIdsExistentes(ids: number[]): Promise<number[]>
  // Está sendo usada como capa, foto de item ou obra de criança?
  estaEmUso(id: number): Promise<boolean>
  remover(id: number): Promise<void>
}
