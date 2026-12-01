import { useMemo, useState } from "react";
import { AlertTriangle, ArrowDownWideNarrow, Search, UserPlus } from "lucide-react";
import type { Celebracao } from "../../../types/escala";
import { CADASTRO } from "../../../dados/resolver";
import { FOTO_PADRAO } from "../../../dados/cadastros";
import { useEscalaMensal } from "../../../dados/useEscalaMensal";
import type { PessoaEscolhida } from "../../../dados/mutacoes";
import { normalizar } from "../../../utils/normalizar";
import { Avatar, Folha } from "../ui";
import { contagemPorPessoa, distanciaMin, mesmasDoDia } from "./util";

interface Opcao {
  chave: string;
  id?: string;
  nome: string;
  foto: string;
  total: number;
  busca: string;
  cadastrado: boolean;
}

interface Props {
  aberto: boolean;
  missa: Celebracao;
  titulo: string;
  onFechar: () => void;
  onEscolher: (p: PessoaEscolhida) => void;
}

/** Lista de coroinhas com busca, nº de escalas no mês e aviso de choque de horário. */
const SeletorCoroinha: React.FC<Props> = ({ aberto, missa, titulo, onFechar, onEscolher }) => {
  const { missas } = useEscalaMensal();
  const [busca, setBusca] = useState("");
  const [ordem, setOrdem] = useState<"az" | "menos">("menos");
  const mes = missa.data.slice(0, 7);

  const contagem = useMemo(() => contagemPorPessoa(missas, mes), [missas, mes]);

  const opcoes = useMemo(() => {
    const lista: Opcao[] = CADASTRO.map((c) => ({
      chave: c.id,
      id: c.id,
      nome: c.nome,
      foto: c.foto,
      total: contagem.get(c.id) ?? 0,
      busca: normalizar(c.nome),
      cadastrado: true,
    }));
    // Pessoas que estão na escala mas não no cadastro (nome completo).
    const vistos = new Set(lista.map((o) => o.chave));
    for (const m of missas) {
      for (const c of m.coroinhas) {
        if (c.vaga || vistos.has(c.chave)) continue;
        vistos.add(c.chave);
        lista.push({ chave: c.chave, nome: c.nome, foto: c.foto, total: contagem.get(c.chave) ?? 0, busca: normalizar(c.nome), cadastrado: false });
      }
    }
    return lista;
  }, [missas, contagem]);

  const naMissa = useMemo(() => new Set(missa.coroinhas.filter((c) => !c.vaga).map((c) => c.chave)), [missa]);

  const filtradas = useMemo(() => {
    const termo = normalizar(busca);
    const l = termo ? opcoes.filter((o) => termo.split(" ").every((t) => o.busca.includes(t))) : opcoes;
    return [...l].sort((a, b) => (ordem === "menos" ? a.total - b.total : 0) || a.nome.localeCompare(b.nome, "pt-BR"));
  }, [opcoes, busca, ordem]);

  const fechar = () => {
    setBusca("");
    onFechar();
  };
  const escolher = (p: PessoaEscolhida) => {
    setBusca("");
    onEscolher(p);
  };

  const exato = filtradas.some((o) => normalizar(o.nome) === normalizar(busca));

  return (
    <Folha
      aberta={aberto}
      onFechar={fechar}
      alta
      titulo={titulo}
      subtitulo={`${missa.horaLabel} · ${missa.local.nome} — nº = escalas no mês`}
    >
      <div className="sticky top-0 z-10 -mx-5 bg-white px-5 pb-2">
        <div className="flex gap-2">
          <label className="flex min-h-[48px] flex-1 items-center gap-2 rounded-xl border border-gray-200 bg-gray-50 px-3 focus-within:border-[#D4AF37] focus-within:ring-2 focus-within:ring-[#D4AF37]/40">
            <Search size={18} className="text-gray-400" aria-hidden />
            <input
              type="search"
              autoFocus
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Buscar pelo nome…"
              className="w-full bg-transparent text-base outline-none"
              autoComplete="off"
              aria-label="Buscar coroinha"
            />
          </label>
          <button
            type="button"
            onClick={() => setOrdem((o) => (o === "az" ? "menos" : "az"))}
            className="flex min-h-[48px] shrink-0 items-center gap-1 rounded-xl border border-gray-200 px-3 text-xs font-semibold text-[#535043]"
            aria-label="Mudar ordenação"
          >
            <ArrowDownWideNarrow size={16} />
            {ordem === "menos" ? "Menos escalados" : "A–Z"}
          </button>
        </div>
      </div>

      <ul className="divide-y divide-gray-100">
        {filtradas.map((o) => {
          const jaEsta = naMissa.has(o.chave);
          const mesmoDia = mesmasDoDia(missas, o.chave, missa.data, missa.id);
          const choque = mesmoDia.find((m) => distanciaMin(m, missa) < 90);
          return (
            <li key={o.chave}>
              <button
                type="button"
                disabled={jaEsta}
                onClick={() => escolher({ id: o.id, nome: o.nome })}
                className="flex min-h-[60px] w-full items-center gap-3 py-2 text-left transition active:bg-gray-50 disabled:opacity-40"
              >
                <Avatar src={o.foto} nome={o.nome} tamanho={42} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold text-gray-800">{o.nome}</span>
                  <span className="block truncate text-xs text-gray-500">
                    {jaEsta
                      ? "Já está nesta missa"
                      : choque
                        ? null
                        : mesmoDia.length
                          ? `Também às ${mesmoDia.map((m) => m.horaLabel).join(", ")} neste dia`
                          : o.cadastrado
                            ? "Cadastrado"
                            : "Fora do cadastro (nome completo)"}
                    {choque && !jaEsta && (
                      <span className="inline-flex items-center gap-1 font-semibold text-red-600">
                        <AlertTriangle size={12} /> Choque: {choque.horaLabel} em {choque.local.nome}
                      </span>
                    )}
                  </span>
                </span>
                <span
                  className={`flex h-8 min-w-[32px] items-center justify-center rounded-full px-2 text-sm font-bold tabular-nums ${
                    o.total === 0 ? "bg-emerald-50 text-emerald-700" : o.total >= 8 ? "bg-amber-50 text-amber-700" : "bg-gray-100 text-gray-600"
                  }`}
                  title="Escalas no mês"
                >
                  {o.total}
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      {busca.trim().length >= 3 && !exato && (
        <button
          type="button"
          onClick={() => escolher({ nome: busca.trim().replace(/\s+/g, " ") })}
          className="mt-3 flex min-h-[56px] w-full items-center gap-3 rounded-2xl border border-dashed border-[#535043]/40 px-3 text-left text-sm text-[#535043]"
        >
          <Avatar src={FOTO_PADRAO} nome="" tamanho={36} />
          <span className="flex-1">
            Usar <b>“{busca.trim()}”</b>
            <span className="block text-xs text-gray-500">Pessoa fora do cadastro (src/dados/coroinhas.ts)</span>
          </span>
          <UserPlus size={18} />
        </button>
      )}
      {filtradas.length === 0 && busca.trim().length < 3 && <p className="py-8 text-center text-sm text-gray-500">Ninguém encontrado.</p>}
    </Folha>
  );
};

export default SeletorCoroinha;
