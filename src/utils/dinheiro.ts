// =================================================================
// DINHEIRO
// -----------------------------------------------------------------
// No sistema todo o dinheiro é inteiro em CENTAVOS (1500 = R$ 15,00).
// Só convertemos na borda: para mostrar (e-mail) ou para o Asaas, que
// espera reais com casas decimais (15.00).
// =================================================================
export function centavosParaReais(centavos: number): number {
  return Math.round(centavos) / 100
}

// 1500 -> "R$ 15,00"
export function formatarReais(centavos: number): string {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(centavos / 100)
}
