import { AppError } from '../utils/AppError';

export interface CriarEventoInput {
  tipo_evento: string;
  nome_evento: string;
  descricao?: string | null;
  data_inicio: string | Date;
  data_fim: string | Date;
  status_evento?: string;
  imagem_capa_id?: number | null;
}

export interface AtualizarEventoInput extends Partial<CriarEventoInput> {}

export interface EventoRepositoryContract {
  criar(data: CriarEventoInput & { status_evento: string; data_inicio: Date; data_fim: Date }): Promise<any>;
  listar(filtros?: { status_evento?: string; tipo_evento?: string }): Promise<any>;
  buscarPorId(id: number): Promise<any>;
  atualizar(id: number, data: Record<string, unknown>): Promise<any>;
  remover(id: number): Promise<any>;
}

export class EventosService {
  constructor(private readonly eventoRepository: EventoRepositoryContract) {}

  async criar(input: CriarEventoInput) {
    if (!input.nome_evento?.trim()) {
      throw new AppError('O nome do evento é obrigatório.', 400);
    }

    if (!input.tipo_evento?.trim()) {
      throw new AppError('O tipo do evento é obrigatório.', 400);
    }

    const dataInicio = new Date(input.data_inicio);
    const dataFim = new Date(input.data_fim);

    if (Number.isNaN(dataInicio.getTime()) || Number.isNaN(dataFim.getTime())) {
      throw new AppError('As datas de início e fim do evento são inválidas.', 400);
    }

    if (dataFim < dataInicio) {
      throw new AppError('A data de fim não pode ser anterior à data de início.', 400);
    }

    return this.eventoRepository.criar({
      ...input,
      nome_evento: input.nome_evento.trim(),
      tipo_evento: input.tipo_evento.trim(),
      data_inicio: dataInicio,
      data_fim: dataFim,
      status_evento: input.status_evento?.trim() || 'AGENDADO',
    });
  }

  async listar(filtros?: { status_evento?: string; tipo_evento?: string }) {
    return this.eventoRepository.listar(filtros);
  }

  async buscarPorId(id: number) {
    const evento = await this.eventoRepository.buscarPorId(id);
    if (!evento) {
      throw new AppError('Evento não encontrado.', 404);
    }
    return evento;
  }

  async atualizar(id: number, input: AtualizarEventoInput) {
    const existente = await this.buscarPorId(id);

    const dataInicio = input.data_inicio ? new Date(input.data_inicio) : new Date(existente.data_inicio);
    const dataFim = input.data_fim ? new Date(input.data_fim) : new Date(existente.data_fim);

    if (Number.isNaN(dataInicio.getTime()) || Number.isNaN(dataFim.getTime())) {
      throw new AppError('As datas informadas são inválidas.', 400);
    }

    if (dataFim < dataInicio) {
      throw new AppError('A data de fim não pode ser anterior à data de início.', 400);
    }

    const dadosAtualizacao: Record<string, unknown> = { ...input };
    if (input.data_inicio) dadosAtualizacao.data_inicio = dataInicio;
    if (input.data_fim) dadosAtualizacao.data_fim = dataFim;
    if (input.nome_evento) dadosAtualizacao.nome_evento = input.nome_evento.trim();
    if (input.tipo_evento) dadosAtualizacao.tipo_evento = input.tipo_evento.trim();

    return this.eventoRepository.atualizar(id, dadosAtualizacao);
  }

  async remover(id: number) {
    await this.buscarPorId(id);
    return this.eventoRepository.remover(id);
  }
}
