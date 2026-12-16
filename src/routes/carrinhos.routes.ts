// =================================================================
// ROTAS PÚBLICAS do carrinho (identificado pelo TOKEN)
//   POST   /carrinhos                                 cria (1ª vez)
//   GET    /carrinhos/:token                          tela do carrinho
//   POST   /carrinhos/:token/itens                    "Adicionar ao carrinho"
//   PATCH  /carrinhos/:token/itens/:itemCarrinhoId    quantidade / checkbox
//   DELETE /carrinhos/:token/itens/:itemCarrinhoId    "Remover"
//   PATCH  /carrinhos/:token/selecao                  "Selecionar todos"
//   DELETE /carrinhos/:token/selecionados             "Remover selecionados"
// =================================================================
import { Router } from "express"
import { env } from "../config/env"
import { carrinhoController } from "../container"
import { criarLimite } from "../middlewares/limite.middleware"

export const carrinhosRoutes = Router()

carrinhosRoutes.post("/", criarLimite(env.limitarRequisicoes, 60), carrinhoController.criar)
carrinhosRoutes.get("/:token", carrinhoController.buscar)
carrinhosRoutes.post("/:token/itens", carrinhoController.adicionarItem)
carrinhosRoutes.patch("/:token/itens/:itemCarrinhoId", carrinhoController.atualizarItem)
carrinhosRoutes.delete("/:token/itens/:itemCarrinhoId", carrinhoController.removerItem)
carrinhosRoutes.patch("/:token/selecao", carrinhoController.marcarTodos)
carrinhosRoutes.delete("/:token/selecionados", carrinhoController.removerSelecionados)
