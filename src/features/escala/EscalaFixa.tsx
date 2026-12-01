import { useMemo, useState } from "react";
import { CalendarPlus, FileDown, Search, Share2, X } from "lucide-react";
import { useEscalaMensal } from "../../dados/useEscalaMensal";
import { rotuloFuncao } from "../../dados/cadastros";
import { hojeISO, useAgora } from "../../utils/datas";
import { normalizar } from "../../utils/normalizar";
import { compartilhar, textoLista } from "../../utils/compartilhar";
import { baixarAgenda } from "../../utils/agenda";
import { useParametroPersistente } from "../../utils/useParametroPersistente";
import ListaCelebracoes from "../../components/ListaCelebracoes";
import Esqueleto from "../../components/Esqueleto";

interface OpcaoCoroinha {
  chave: string;
  nome: string;
  foto: string;
  total: number;
  busca: string;
}

/** Visão dos COROINHAS: as mesmas celebrações do mês, com os escalados e suas funções. */
const EscalaFixa: React.FC = () => {
  const { status, missas } = useEscalaMensal();
  const agora = useAgora();
  const [selecionado, setSelecionado] = useParametroPersistente("coroinha", "coroinha-selecionado");
  const [busca, setBusca] = useState("");
  const [buscando, setBuscando] = useState(false);
  const [gerandoPdf, setGerandoPdf] = useState(false);

  const comCoroinhas = useMemo(() => missas.filter((m) => m.coroinhas.some((e) => !e.vaga)), [missas]);

  // Somente quem está escalado no mês (já cruzado com o cadastro/fotos).
  const opcoes = useMemo(() => {
    const mapa = new Map<string, OpcaoCoroinha>();
    for (const m of comCoroinhas) {
      for (const e of m.coroinhas) {
        if (e.vaga) continue;
        const atual = mapa.get(e.chave);
        if (atual) atual.total++;
        else mapa.set(e.chave, { chave: e.chave, nome: e.nome, foto: e.foto, total: 1, busca: normalizar(`${e.nome} ${e.nomeOriginal}`) });
      }
    }
    return [...mapa.values()].sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
  }, [comCoroinhas]);

  const atual = opcoes.find((o) => o.chave === selecionado) ?? null;

  const sugestoes = useMemo(() => {
    const termo = normalizar(busca);
    return termo ? opcoes.filter((o) => o.busca.includes(termo)) : opcoes;
  }, [opcoes, busca]);

  const minhas = useMemo(
    () => (atual ? comCoroinhas.filter((m) => m.coroinhas.some((e) => !e.vaga && e.chave === atual.chave)) : comCoroinhas),
    [comCoroinhas, atual],
  );
  const futuras = minhas.filter((m) => m.data >= hojeISO(agora));
  const funcaoDe = (m: (typeof minhas)[number]) => {
    const e = atual ? m.coroinhas.find((x) => !x.vaga && x.chave === atual.chave) : undefined;
    return e ? rotuloFuncao(e.funcao) : undefined;
  };

  const escolher = (chave: string | null) => {
    setSelecionado(chave);
    setBusca("");
    setBuscando(false);
  };

  const gerarPdf = async () => {
    setGerandoPdf(true);
    try {
      const { gerarPdfEscala } = await import("../../utils/pdf");
      await gerarPdfEscala(minhas, atual?.chave ?? null, atual?.nome ?? "");
    } finally {
      setGerandoPdf(false);
    }
  };

  const botao =
    "inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold active:scale-95 disabled:opacity-50";

  return (
    <div className="mx-auto max-w-3xl px-4 pb-8">
      <h1 className="mb-4 mt-6 text-center font-playfair text-[28px] font-semibold text-[#535043]">Escala dos Coroinhas</h1>

      {status === "carregando" ? (
        <Esqueleto />
      ) : (
        <>
          {/* Seletor com busca */}
          <div className="relative mb-4">
            {atual && !buscando ? (
              <div className="flex items-center gap-3 rounded-xl border border-[#D4AF37] bg-white p-2 shadow-sm">
                <img src={atual.foto} alt="" className="h-11 w-11 rounded-full object-cover" />
                <button type="button" className="min-w-0 flex-1 text-left" onClick={() => setBuscando(true)}>
                  <p className="truncate font-semibold text-gray-800">{atual.nome}</p>
                  <p className="text-xs text-gray-500">
                    {atual.total} {atual.total === 1 ? "celebração" : "celebrações"} no mês · toque para trocar
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => escolher(null)}
                  className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-gray-100"
                  aria-label="Ver todos os coroinhas"
                >
                  <X size={20} />
                </button>
              </div>
            ) : (
              <label className="flex items-center gap-2 rounded-xl border border-gray-300 bg-white px-3 shadow-sm focus-within:ring-2 focus-within:ring-[#D4AF37]">
                <Search size={18} className="text-gray-400" aria-hidden />
                <span className="sr-only">Buscar coroinha pelo nome</span>
                <input
                  type="search"
                  value={busca}
                  onChange={(e) => setBusca(e.target.value)}
                  onFocus={() => setBuscando(true)}
                  autoFocus={buscando}
                  placeholder="Buscar coroinha pelo nome…"
                  className="min-h-[48px] w-full bg-transparent text-base outline-none"
                  autoComplete="off"
                />
                {buscando && (
                  <button type="button" onClick={() => setBuscando(false)} className="text-sm text-gray-500">
                    Fechar
                  </button>
                )}
              </label>
            )}

            {buscando && (
              <ul className="absolute z-20 mt-1 max-h-[60vh] w-full overflow-auto rounded-xl border border-gray-200 bg-white shadow-lg">
                <li>
                  <button type="button" onClick={() => escolher(null)} className="flex min-h-[48px] w-full items-center gap-3 px-3 text-left hover:bg-gray-50">
                    <img src="/investidura-2024.jpg" alt="" className="h-9 w-9 rounded-full object-cover" />
                    <span className="font-medium">Todos os coroinhas</span>
                  </button>
                </li>
                {sugestoes.map((o) => (
                  <li key={o.chave}>
                    <button
                      type="button"
                      onClick={() => escolher(o.chave)}
                      className={`flex min-h-[48px] w-full items-center gap-3 px-3 text-left hover:bg-gray-50 ${o.chave === atual?.chave ? "bg-amber-50" : ""}`}
                    >
                      <img src={o.foto} alt="" loading="lazy" className="h-9 w-9 rounded-full object-cover" />
                      <span className="flex-1">{o.nome}</span>
                      <span className="text-xs text-gray-400">{o.total}</span>
                    </button>
                  </li>
                ))}
                {sugestoes.length === 0 && <li className="px-3 py-4 text-sm text-gray-500">Nenhum coroinha com esse nome na escala do mês.</li>}
              </ul>
            )}
          </div>

          {/* Ações */}
          {minhas.length > 0 && (
            <div className="mb-5 grid grid-cols-1 gap-2 sm:grid-cols-3">
              {atual && futuras.length > 0 && (
                <button
                  type="button"
                  className={`${botao} bg-green-600 text-white`}
                  onClick={() => compartilhar(textoLista(`Escala de ${atual.nome}`, futuras, funcaoDe))}
                >
                  <Share2 size={18} aria-hidden /> Compartilhar minha escala
                </button>
              )}
              {atual && futuras.length > 0 && (
                <button
                  type="button"
                  className={`${botao} border border-[#535043] text-[#535043]`}
                  onClick={() => baixarAgenda(futuras, `escala-${atual.nome.toLowerCase().replace(/\s+/g, "-")}.ics`, funcaoDe)}
                >
                  <CalendarPlus size={18} aria-hidden /> Adicionar à agenda
                </button>
              )}
              <button type="button" className={`${botao} bg-[#535043] text-white`} onClick={gerarPdf} disabled={gerandoPdf}>
                <FileDown size={18} aria-hidden /> {gerandoPdf ? "Gerando PDF…" : "Baixar PDF"}
              </button>
            </div>
          )}

          <ListaCelebracoes
            itens={minhas}
            agora={agora}
            mostrarCoroinhas
            destacarCoroinha={atual?.chave}
            vazio={
              missas.length === 0
                ? "A escala deste mês ainda não foi publicada."
                : comCoroinhas.length === 0
                  ? "Os coroinhas deste mês ainda não foram escalados."
                  : "Nenhuma celebração encontrada para este coroinha."
            }
          />
        </>
      )}
    </div>
  );
};

export default EscalaFixa;
