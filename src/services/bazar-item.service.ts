import {
  AtualizarBazarItemDTO,
  CriarBazarItemDTO,
  ListarBazarItensFiltroDTO,
} from '../dtos/bazar-item.dto';
import { BazarItemRepository } from '../repositories/bazar-item.repository';
import { AppError } from '../utils/AppError';

export class BazarItemService {
  constructor(private readonly bazarItemRepository: BazarItemRepository) {}

  async criar(data: CriarBazarItemDTO) {
    if (!data.evento_id || !data.nome?.trim() || !data.categoria?.trim() || !data.qualidade?.trim()) {
      throw new AppError('Evento, nome, categoria e qualidade são obrigatórios.', 400);
    }

    if (typeof data.preco !== 'number' || data.preco < 0) {
      throw new AppError('O preço deve ser um número inteiro maior ou igual a zero.', 400);
    }

    if (typeof data.quantidade_disponivel !== 'number' || data.quantidade_disponivel < 0) {
      throw new AppError('A quantidade disponível deve ser maior ou igual a zero.', 400);
    }

    return this.bazarItemRepository.criar({
      ...data,
      nome: data.nome.trim(),
      categoria: data.categoria.trim(),
      qualidade: data.qualidade.trim(),
      status: data.status?.trim() || 'DISPONIVEL',
    });
  }

  async listar(filtros: ListarBazarItensFiltroDTO) {
    return this.bazarItemRepository.listar(filtros);
  }

  async buscarPorId(id: number) {
    const item = await this.bazarItemRepository.buscarPorId(id);
    if (!item) {
      throw new AppError('Item do bazar não encontrado.', 404);
    }
    return item;
  }

  async atualizar(id: number, data: AtualizarBazarItemDTO) {
    await this.buscarPorId(id);

    if (data.preco !== undefined && data.preco < 0) {
      throw new AppError('O preço não pode ser negativo.', 400);
    }

    if (data.quantidade_disponivel !== undefined && data.quantidade_disponivel < 0) {
      throw new AppError('A quantidade disponível não pode ser negativa.', 400);
    }

    return this.bazarItemRepository.atualizar(id, data);
  }

  async remover(id: number) {
    await this.buscarPorId(id);
    return this.bazarItemRepository.remover(id);
  }
}
