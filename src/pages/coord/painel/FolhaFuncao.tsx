import { useMemo, useState } from "react";
import { Check, ChevronRight, Plus } from "lucide-react";
import type { Celebracao } from "../../../types/escala";
import { FUNCAO_NO_DIA, FUNCOES_PADRAO } from "../../../dados/cadastros";
import { aplicarMudanca, useEscalaMensal } from "../../../dados/useEscalaMensal";
import { definirFuncao } from "../../../dados/mutacoes";
import { normalizar } from "../../../utils/normalizar";
import { Avatar, btn, campo, Folha, salvar } from "../ui";

interface Props {
  missa: Celebracao;
  /** Chave (k) do coroinha sendo editado; null = fechada. */
  k: string | null;
  onTrocar: (k: string | null) => void;
}

/**
 * Escolha rápida de função: um toque grava e já passa para o próximo coroinha da missa.
 * Funções já usadas na missa aparecem marcadas (com quantas vezes), para evitar repetição.
 */
const FolhaFuncao: React.FC<Props> = ({ missa, k, onTrocar }) => {
  const { missas } = useEscalaMensal();
  const [personalizada, setPersonalizada] = useState("");
  const [avancar, setAvancar] = useState(true);

  const pessoas = missa.coroinhas.filter((c) => !c.vaga);
  const indice = pessoas.findIndex((c) => c.k === k);
  const atual = indice >= 0 ? pessoas[indice] : null;
  const proximo = indice >= 0 ? pessoas[indice + 1] : undefined;

  // Funções personalizadas já usadas no mês aparecem como atalho também.
  const opcoes = useMemo(() => {
    const vistas = new Map(FUNCOES_PADRAO.map((f) => [normalizar(f), f]));
    for (const m of missas) for (const c of m.coroinhas) if (c.funcao && !vistas.has(normalizar(c.funcao)) && normalizar(c.funcao) !== normalizar(FUNCAO_NO_DIA)) vistas.set(normalizar(c.funcao), c.funcao);
    return [...vistas.values()];
  }, [missas]);

  const usoNaMissa = useMemo(() => {
    const mapa = new Map<string, number>();
    for (const c of pessoas) if (c.funcao && c.k !== k) mapa.set(normalizar(c.funcao), (mapa.get(normalizar(c.funcao)) ?? 0) + 1);
    return mapa;
  }, [pessoas, k]);

  if (!atual) return <Folha aberta={false} onFechar={() => onTrocar(null)} titulo="">{null}</Folha>;

  const escolher = (funcao: string) => {
    salvar(aplicarMudanca(definirFuncao(missa.id, atual.k, funcao)), "");
    setPersonalizada("");
    if (avancar && proximo) onTrocar(proximo.k);
    else onTrocar(null);
  };

  const selecionada = normalizar(atual.funcao);

  return (
    <Folha
      aberta
      onFechar={() => onTrocar(null)}
      titulo={
        <span className="flex items-center gap-3">
          <Avatar src={atual.foto} nome={atual.nome} tamanho={40} />
          <span className="min-w-0">
            <span className="block truncate">{atual.nome}</span>
            <span className="block font-sans text-xs font-medium text-gray-400">
              {indice + 1} de {pessoas.length} · {missa.horaLabel} · {missa.local.nome}
            </span>
          </span>
        </span>
      }
      rodape={
        <div className="flex items-center justify-between gap-3">
          <label className="flex min-h-[44px] cursor-pointer items-center gap-2 text-sm text-gray-600">
            <input type="checkbox" checked={avancar} onChange={(e) => setAvancar(e.target.checked)} className="h-5 w-5 accent-[#535043]" />
            Avançar para o próximo
          </label>
          {proximo ? (
            <button type="button" className={`${btn.base} ${btn.fantasma} px-2`} onClick={() => onTrocar(proximo.k)}>
              Pular <ChevronRight size={18} />
            </button>
          ) : (
            <button type="button" className={`${btn.base} ${btn.primario}`} onClick={() => onTrocar(null)}>
              Concluir
            </button>
          )}
        </div>
      }
    >
      <div className="grid grid-cols-2 gap-2 pb-1">
        {opcoes.map((f) => {
          const ativa = selecionada === normalizar(f);
          const usos = usoNaMissa.get(normalizar(f)) ?? 0;
          return (
            <button
              key={f}
              type="button"
              onClick={() => escolher(f)}
              className={`relative flex min-h-[52px] items-center justify-between gap-2 rounded-2xl border px-3 text-left text-[15px] font-semibold transition active:scale-[0.97] ${
                ativa
                  ? "border-[#535043] bg-[#535043] text-white shadow"
                  : usos
                    ? "border-gray-200 bg-gray-50 text-gray-400"
                    : "border-[#535043]/15 bg-[#F2EDD4]/50 text-[#535043] hover:bg-[#F2EDD4]"
              }`}
            >
              <span className="leading-tight">{f}</span>
              {ativa ? (
                <Check size={18} className="shrink-0" />
              ) : usos ? (
                <span className="shrink-0 rounded-full bg-gray-200 px-1.5 text-[11px] font-bold text-gray-500" title="Já usada nesta missa">
                  ×{usos}
                </span>
              ) : null}
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => escolher("")}
          className={`col-span-2 flex min-h-[48px] items-center justify-center rounded-2xl border border-dashed text-sm font-semibold transition active:scale-[0.98] ${
            !atual.funcao ? "border-[#535043] bg-gray-100 text-[#535043]" : "border-gray-300 text-gray-500"
          }`}
        >
          {FUNCAO_NO_DIA} (sem função)
        </button>
      </div>

      <form
        className="mt-3 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (personalizada.trim()) escolher(personalizada.trim());
        }}
      >
        <input
          className={campo}
          value={personalizada}
          onChange={(e) => setPersonalizada(e.target.value)}
          placeholder="Outra função…"
          aria-label="Função personalizada"
          enterKeyHint="done"
        />
        <button type="submit" className={`${btn.base} ${btn.primario} shrink-0 px-3`} disabled={!personalizada.trim()} aria-label="Usar função personalizada">
          <Plus size={20} />
        </button>
      </form>
    </Folha>
  );
};

export default FolhaFuncao;
