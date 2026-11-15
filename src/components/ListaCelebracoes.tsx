import { useMemo, useState } from "react";
import { History } from "lucide-react";
import type { Celebracao } from "../types/escala";
import { hojeISO, proximaDe, rotuloDia } from "../utils/datas";
import CardCelebracao from "./CardCelebracao";

interface ListaCelebracoesProps {
  itens: Celebracao[];
  agora: Date;
  mostrarCoroinhas?: boolean;
  destacarCoroinha?: string | null;
  vazio: React.ReactNode;
}

/**
 * Lista agrupada por dia, com cabeçalho fixo ("Hoje", "Amanhã", "Sábado, 22/11").
 * Dias que já passaram ficam escondidos por padrão.
 */
const ListaCelebracoes: React.FC<ListaCelebracoesProps> = ({ itens, agora, mostrarCoroinhas, destacarCoroinha, vazio }) => {
  const [verAnteriores, setVerAnteriores] = useState(false);
  const hoje = hojeISO(agora);

  const anteriores = useMemo(() => itens.filter((c) => c.data < hoje).length, [itens, hoje]);
  const proximaId = proximaDe(itens, agora)?.id;

  const grupos = useMemo(() => {
    const visiveis = verAnteriores ? itens : itens.filter((c) => c.data >= hoje);
    const mapa = new Map<string, Celebracao[]>();
    for (const c of visiveis) mapa.set(c.data, [...(mapa.get(c.data) ?? []), c]);
    return [...mapa.entries()];
  }, [itens, hoje, verAnteriores]);

  return (
    <div>
      {anteriores > 0 && (
        <button
          type="button"
          onClick={() => setVerAnteriores((v) => !v)}
          className="mb-3 inline-flex min-h-[44px] items-center gap-2 rounded-lg px-3 text-sm font-medium text-[#535043] hover:bg-gray-100"
        >
          <History size={16} aria-hidden />
          {verAnteriores ? "Ocultar datas anteriores" : `Mostrar datas anteriores (${anteriores})`}
        </button>
      )}

      {grupos.length === 0 ? (
        <div className="rounded-xl border border-dashed border-gray-300 bg-white px-4 py-10 text-center text-gray-500">{vazio}</div>
      ) : (
        grupos.map(([data, lista]) => (
          <section key={data} className="mb-4" aria-label={rotuloDia(data, agora)}>
            <h2
              className={`sticky top-14 z-10 -mx-4 mb-2 px-4 py-2 text-sm font-bold uppercase tracking-wider backdrop-blur ${
                data === hoje ? "bg-[#F2EDD4]/95 text-[#535043]" : "bg-gray-50/95 text-gray-500"
              }`}
            >
              {rotuloDia(data, agora)}
              {data !== hoje && <span className="ml-2 font-normal normal-case tracking-normal">{data.split("-").reverse().join("/")}</span>}
            </h2>
            <div className="space-y-3">
              {lista.map((c) => (
                <CardCelebracao
                  key={c.id}
                  c={c}
                  agora={agora}
                  proximaId={proximaId}
                  mostrarCoroinhas={mostrarCoroinhas}
                  destacarCoroinha={destacarCoroinha}
                />
              ))}
            </div>
          </section>
        ))
      )}
    </div>
  );
};

export default ListaCelebracoes;
