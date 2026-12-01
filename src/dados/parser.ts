import { parse } from "date-fns";
import type { Celebracao, CoroinhaEscalado, EscaladoBruto, MissaBruta, TipoCelebracao } from "../types/escala";
import { FOTO_PADRAO } from "./cadastros";
import { ehVaga } from "./formato";
import { lerData, lerHora, rotuloHora } from "./leitura";
import { coroinhaPorId, resolverCoroinha, resolverLocal, resolverPadres } from "./resolver";

export { lerData, lerHora, lerListaBruta, rotuloHora } from "./leitura";

function lerCoroinha(e: EscaladoBruto, i: number): CoroinhaEscalado {
  const k = e.k ?? `i${i}`;
  const funcao = (e.funcao ?? "").trim();
  if (ehVaga(e)) {
    return { k, chave: "", nomeOriginal: "", nome: "Vaga em aberto", foto: FOTO_PADRAO, funcao, vaga: true, cadastrado: false };
  }
  const nomeOriginal = (e.nome ?? "").trim();
  const doCadastro = coroinhaPorId(e.id);
  if (doCadastro) {
    return { k, chave: doCadastro.id, nomeOriginal, nome: doCadastro.nome, foto: doCadastro.foto, funcao, vaga: false, cadastrado: true };
  }
  const r = resolverCoroinha(nomeOriginal);
  return { k, chave: r.chave, nomeOriginal, nome: r.nome, foto: r.foto, funcao, vaga: false, cadastrado: r.cadastrado };
}

/** Converte missas brutas em celebrações normalizadas e ordenadas. Itens inválidos são ignorados (com aviso). */
export function normalizarCelebracoes(itens: MissaBruta[], tipo: TipoCelebracao, avisos: string[]): Celebracao[] {
  const lista: Celebracao[] = [];

  itens.forEach((item, i) => {
    const data = lerData(item.data);
    const hora = lerHora(item.horario);
    if (!data || !hora) {
      avisos.push(`${tipo} #${i + 1} ignorada: data "${item.data}" ou horário "${item.horario}" inválido.`);
      return;
    }
    const localOriginal = item.local.trim();
    const padreOriginal = item.padre.trim();

    lista.push({
      id: item.id,
      tipo,
      data,
      hora,
      horaLabel: rotuloHora(hora),
      inicio: parse(`${data} ${hora}`, "yyyy-MM-dd HH:mm", new Date()),
      local: resolverLocal(localOriginal),
      localOriginal,
      padres: resolverPadres(padreOriginal),
      padreOriginal,
      observacao: (item.observacao ?? "").trim(),
      nota: (item.nota ?? "").trim(),
      coroinhas: item.coroinhas_escalados.map(lerCoroinha),
    });
  });

  return lista.sort((a, b) => a.inicio.getTime() - b.inicio.getTime() || a.local.nome.localeCompare(b.local.nome, "pt-BR"));
}
