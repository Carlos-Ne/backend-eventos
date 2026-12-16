// =================================================================
// CONTRATO (interface) do repositório de Evento
// -----------------------------------------------------------------
// Aqui existe só a LISTA de operações, sem código de banco.
// O service depende DESTA interface e não do Prisma. Isso é o "D" do
// SOLID (Inversão de Dependência):
//   - nos testes, passamos um repositório falso em memória;
//   - se um dia trocar o Prisma por outra coisa, o service não muda.
// A implementação real fica em repositories/prisma/.
// =================================================================
import { AtualizarEventoDTO, CriarEventoDTO, FiltrosEventoDTO } from "../dtos/evento.dto"
import { Evento, ResumoEvento, StatusEvento } from "../models/evento.model"

export interface NovoEvento extends CriarEventoDTO {
  status_evento: StatusEvento
  criado_por_usuario_id: string | null
}

export interface DadosAtualizacaoEvento extends AtualizarEventoDTO {
  status_evento?: StatusEvento
  publicado_em?: Date
}

export interface IEventoRepository {
  criar(dados: NovoEvento): Promise<Evento>
  listar(filtros: FiltrosEventoDTO): Promise<Evento[]>
  buscarPorId(id: number): Promise<Evento | null>
  atualizar(id: number, dados: DadosAtualizacaoEvento): Promise<Evento>
  // Apaga o evento e o que está dentro dele (itens, pedidos escolares).
  removerComConteudo(id: number): Promise<void>
  // Contagens para os cards, de vários eventos de uma vez (uma consulta só).
  resumos(ids: number[]): Promise<Map<number, ResumoEvento>>
  // PUBLICADOS cujo prazo acabou (o agendador encerra).
  listarIdsPublicadosVencidos(agora: Date): Promise<number[]>
}
