export interface CriarBazarItemDTO {
  evento_id: number;
  nome: string;
  descricao?: string | null;
  preco: number;
  categoria: string;
  qualidade: string;
  quantidade_disponivel: number;
  status?: string;
}

export interface AtualizarBazarItemDTO {
  nome?: string;
  descricao?: string | null;
  preco?: number;
  categoria?: string;
  qualidade?: string;
  quantidade_disponivel?: number;
  status?: string;
}

export interface ListarBazarItensFiltroDTO {
  evento_id?: number;
  categoria?: string;
  status?: string;
}
