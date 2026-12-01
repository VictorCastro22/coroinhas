import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import type { Celebracao } from "../../../types/escala";
import { CADASTRO } from "../../../dados/resolver";
import { useEscalaMensal } from "../../../dados/useEscalaMensal";
import { normalizar } from "../../../utils/normalizar";
import { Avatar, Folha } from "../ui";
import { diaCurto } from "./util";

interface Linha {
  chave: string;
  nome: string;
  foto: string;
  cadastrado: boolean;
  missas: { m: Celebracao; funcao: string }[];
}

/** Quantas escalas cada coroinha tem no mês — ajuda a equilibrar ao preencher vagas. */
const AbaCoroinhas: React.FC<{ onAbrir: (id: string) => void }> = ({ onAbrir }) => {
  const { missas } = useEscalaMensal();
  const meses = useMemo(() => [...new Set(missas.map((m) => m.data.slice(0, 7)))].sort(), [missas]);
  const [mes, setMes] = useState<string>("");
  const mesAtivo = mes && meses.includes(mes) ? mes : (meses.find((m) => m >= new Date().toISOString().slice(0, 7)) ?? meses[meses.length - 1] ?? "");
  const [busca, setBusca] = useState("");
  const [ordem, setOrdem] = useState<"mais" | "menos" | "az">("mais");
  const [aberto, setAberto] = useState<Linha | null>(null);

  const linhas = useMemo(() => {
    const mapa = new Map<string, Linha>(CADASTRO.map((c) => [c.id, { chave: c.id, nome: c.nome, foto: c.foto, cadastrado: true, missas: [] }]));
    for (const m of missas) {
      if (mesAtivo && !m.data.startsWith(mesAtivo)) continue;
      for (const c of m.coroinhas) {
        if (c.vaga) continue;
        let l = mapa.get(c.chave);
        if (!l) {
          l = { chave: c.chave, nome: c.nome, foto: c.foto, cadastrado: false, missas: [] };
          mapa.set(c.chave, l);
        }
        l.missas.push({ m, funcao: c.funcao });
      }
    }
    return [...mapa.values()];
  }, [missas, mesAtivo]);

  const visiveis = useMemo(() => {
    const termo = normalizar(busca);
    return linhas
      .filter((l) => !termo || normalizar(l.nome).includes(termo))
      .sort((a, b) => (ordem === "mais" ? b.missas.length - a.missas.length : ordem === "menos" ? a.missas.length - b.missas.length : 0) || a.nome.localeCompare(b.nome, "pt-BR"));
  }, [linhas, busca, ordem]);

  const maximo = Math.max(1, ...linhas.map((l) => l.missas.length));
  const escalados = linhas.filter((l) => l.missas.length).length;
  const nomeMes = (iso: string) => {
    const [a, mm] = iso.split("-");
    return `${["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"][Number(mm) - 1]}/${a}`;
  };

  return (
    <div>
      <div className="mb-3 flex items-center gap-2">
        <p className="flex-1 text-sm text-gray-600">
          <b className="text-[#535043]">{escalados}</b> coroinhas escalados · {linhas.length - escalados} sem escala
        </p>
        {meses.length > 1 && (
          <select value={mesAtivo} onChange={(e) => setMes(e.target.value)} className="min-h-[40px] rounded-xl border border-gray-200 bg-white px-2 text-sm" aria-label="Mês">
            {meses.map((m) => (
              <option key={m} value={m}>
                {nomeMes(m)}
              </option>
            ))}
          </select>
        )}
      </div>

      <div className="sticky top-14 z-30 -mx-4 mb-2 bg-[#f6f4ec]/95 px-4 pb-2 pt-1 backdrop-blur">
        <label className="mb-2 flex min-h-[44px] items-center gap-2 rounded-xl border border-gray-200 bg-white px-3">
          <Search size={18} className="text-gray-400" />
          <input type="search" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar coroinha…" className="w-full bg-transparent text-base outline-none" aria-label="Buscar coroinha" />
        </label>
        <div className="flex gap-2">
          {(
            [
              ["mais", "Mais escalados"],
              ["menos", "Menos escalados"],
              ["az", "A–Z"],
            ] as const
          ).map(([id, r]) => (
            <button key={id} type="button" onClick={() => setOrdem(id)} className={`min-h-[36px] rounded-full px-3 text-sm font-semibold ${ordem === id ? "bg-[#535043] text-white" : "bg-white text-[#535043] shadow-sm"}`}>
              {r}
            </button>
          ))}
        </div>
      </div>

      <ul className="space-y-1.5">
        {visiveis.map((l) => (
          <li key={l.chave}>
            <button type="button" onClick={() => setAberto(l)} disabled={!l.missas.length} className="flex w-full items-center gap-3 rounded-2xl bg-white p-2.5 text-left shadow-sm active:scale-[0.99] disabled:opacity-60">
              <Avatar src={l.foto} nome={l.nome} tamanho={40} />
              <span className="min-w-0 flex-1">
                <span className="flex items-baseline gap-2">
                  <span className="truncate text-sm font-semibold text-gray-800">{l.nome}</span>
                  {!l.cadastrado && <span className="shrink-0 text-[10px] font-bold uppercase text-gray-400">fora do cadastro</span>}
                </span>
                <span className="mt-1 block h-1.5 overflow-hidden rounded-full bg-gray-100">
                  <span className="block h-full rounded-full bg-[#D4AF37]" style={{ width: `${(l.missas.length / maximo) * 100}%` }} />
                </span>
              </span>
              <span className={`w-8 text-right text-lg font-bold tabular-nums ${l.missas.length ? "text-[#535043]" : "text-gray-300"}`}>{l.missas.length}</span>
            </button>
          </li>
        ))}
      </ul>

      <Folha aberta={!!aberto} onFechar={() => setAberto(null)} titulo={aberto?.nome} subtitulo={aberto ? `${aberto.missas.length} escala(s) em ${nomeMes(mesAtivo)}` : undefined}>
        <ul className="divide-y divide-gray-100 pb-2">
          {aberto?.missas.map(({ m, funcao }) => (
            <li key={m.id}>
              <button
                type="button"
                onClick={() => {
                  setAberto(null);
                  onAbrir(m.id);
                }}
                className="flex min-h-[56px] w-full items-center gap-3 text-left"
              >
                <span className="w-24 shrink-0 text-sm font-semibold text-gray-700">{diaCurto(m.data)}</span>
                <span className="min-w-0 flex-1 text-sm text-gray-600">
                  {m.horaLabel} · {m.local.nome}
                </span>
                <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold ${funcao ? "bg-[#535043] text-white" : "bg-gray-100 text-gray-500"}`}>{funcao || "sem função"}</span>
              </button>
            </li>
          ))}
        </ul>
      </Folha>
    </div>
  );
};

export default AbaCoroinhas;
