// =================================================================
// CONTRATO do verificador de login
// -----------------------------------------------------------------
// O login é do core (backend-csds). Aqui só respondemos: "este token
// é válido? de quem é? qual o perfil?".
//   - CoreVerificador : produção. Confere o token e pergunta ao core.
//   - LocalVerificador: desenvolvimento sem o core (tokens de teste).
// =================================================================
import { UsuarioAutenticado } from "../../models/usuario.model"

export interface IVerificadorDeToken {
  verificar(token: string): Promise<UsuarioAutenticado>
}
