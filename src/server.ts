// =================================================================
// SERVER — liga a API e o agendador de tarefas
// =================================================================
import { env } from "./config/env"
import { app } from "./app"
import { eventoService, notificacaoService, pedidoService } from "./container"

app.listen(env.porta, () => {
  console.log("=====================================================")
  console.log(" MÓDULO DE EVENTOS • Casa São Domingos Sávio")
  console.log(` API:        http://localhost:${env.porta}`)
  if (!env.emProducao) console.log(` Swagger:    http://localhost:${env.porta}/docs`)
  console.log(` Pix:        ${env.pagamento.modo}   E-mail: ${env.email.modo}   Login: ${env.auth.modo}`)
  console.log("=====================================================")
})

// -----------------------------------------------------------------
// AGENDADOR — a cada 1 minuto:
//   1. expira os Pix vencidos (devolvendo o estoque);
//   2. encerra eventos cujo prazo acabou;
//   3. tenta reenviar e-mails que falharam.
// -----------------------------------------------------------------
const UM_MINUTO = 60_000

async function tarefasPeriodicas() {
  try {
    const expirados = await pedidoService.expirarVencidos()
    const encerrados = await eventoService.encerrarVencidos()
    const emails = await notificacaoService.processarFila()
    if (expirados || encerrados || emails) {
      console.log(
        `[agendador] pedidos expirados: ${expirados} · eventos encerrados: ${encerrados} · e-mails: ${emails}`,
      )
    }
  } catch (erro) {
    console.error("[agendador] falhou:", erro)
  }
}

setInterval(tarefasPeriodicas, UM_MINUTO)
void tarefasPeriodicas()
