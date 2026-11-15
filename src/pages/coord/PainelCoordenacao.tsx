import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FiCalendar, FiCheckCircle, FiLogOut, FiRefreshCw, FiUsers } from "react-icons/fi";
import { COLECAO, DOCUMENTO, recarregarEscala, useEscalaMensal } from "../../dados/useEscalaMensal";
import coroinhasLista from "../../dados/coroinhas";
import { useAgora } from "../../utils/datas";
import { CHAVE_AUTH_COORDENACAO } from "../../components/ProtectedRoute";
import ListaCelebracoes from "../../components/ListaCelebracoes";

type Aba = "escala" | "coroinhas" | "conferencia";

const PainelCoordenacao: React.FC = () => {
  const { status, missas, confissoes, origem, avisos, confissoesDoFallback } = useEscalaMensal();
  const agora = useAgora();
  const navigate = useNavigate();
  const [aba, setAba] = useState<Aba>("escala");
  const [atualizando, setAtualizando] = useState(false);

  const contagem = useMemo(() => {
    const mapa = new Map<string, number>();
    missas.forEach((m) => m.coroinhas.forEach((e) => mapa.set(e.chave, (mapa.get(e.chave) ?? 0) + 1)));
    return mapa;
  }, [missas]);

  // Nomes que o site não conseguiu cruzar com o cadastro (provável erro de OCR ou pessoa nova).
  const naoReconhecidos = useMemo(() => {
    const coroinhas = new Map<string, number>();
    const locais = new Set<string>();
    const padres = new Set<string>();
    for (const c of [...missas, ...confissoes]) {
      if (!c.local.conhecido) locais.add(c.localOriginal || "(vazio)");
      c.padres.filter((p) => p.chave.startsWith("x-")).forEach((p) => padres.add(p.nome));
      c.coroinhas
        .filter((e) => e.chave.startsWith("x-"))
        .forEach((e) => coroinhas.set(e.nomeOriginal, (coroinhas.get(e.nomeOriginal) ?? 0) + 1));
    }
    return { coroinhas: [...coroinhas.entries()], locais: [...locais], padres: [...padres] };
  }, [missas, confissoes]);

  const sair = () => {
    try {
      window.localStorage.removeItem(CHAVE_AUTH_COORDENACAO);
    } catch {
      /* ignora */
    }
    navigate("/login-coordenacao", { replace: true });
  };

  const atualizar = async () => {
    setAtualizando(true);
    await recarregarEscala();
    setAtualizando(false);
  };

  const abaBtn = (id: Aba) => `flex min-h-[56px] flex-col items-center justify-center gap-1 ${aba === id ? "text-[#535043]" : "text-gray-300"}`;

  return (
    <div className="pb-bottom-nav min-h-screen bg-gray-100">
      <header className="sticky top-0 z-40 flex h-14 items-center justify-between border-b border-gray-100 bg-white px-4 shadow-sm">
        <Link to="/">
          <h1 className="font-playfair text-lg font-bold uppercase text-[#535043]">Coordenação</h1>
          <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400">Paróquia da Penha</p>
        </Link>
        <div className="flex items-center">
          <button type="button" onClick={atualizar} className="flex h-11 w-11 items-center justify-center text-gray-500" aria-label="Atualizar escala">
            <FiRefreshCw size={20} className={atualizando ? "animate-spin" : ""} />
          </button>
          <button type="button" onClick={sair} className="flex h-11 w-11 items-center justify-center text-red-400" aria-label="Sair">
            <FiLogOut size={20} />
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-4xl p-4">
        {status === "carregando" ? (
          <div className="flex animate-pulse items-center justify-center py-20 text-gray-400">Sincronizando…</div>
        ) : (
          <>
            {aba === "escala" && (
              <ListaCelebracoes itens={missas} agora={agora} mostrarCoroinhas vazio="Nenhuma missa no documento do mês." />
            )}

            {aba === "coroinhas" && (
              <div className="grid grid-cols-1 gap-2">
                <h2 className="mb-2 text-sm font-bold uppercase text-gray-400">Cadastro ({coroinhasLista.length}) · escalas no mês</h2>
                {[...coroinhasLista]
                  .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"))
                  .map((c) => (
                    <div key={c.id} className="flex items-center gap-4 rounded-xl bg-white p-3 shadow-sm">
                      <img src={c.foto} className="h-10 w-10 rounded-full object-cover" alt={c.nome} loading="lazy" />
                      <span className="flex-1 text-sm font-medium text-gray-700">{c.nome}</span>
                      <span className={`text-sm font-bold ${contagem.get(c.id) ? "text-[#535043]" : "text-gray-300"}`}>{contagem.get(c.id) ?? 0}</span>
                    </div>
                  ))}
              </div>
            )}

            {aba === "conferencia" && (
              <div className="space-y-4 text-sm">
                <section className="rounded-2xl bg-white p-4 shadow-sm">
                  <h2 className="mb-2 font-bold text-gray-700">Documento {COLECAO}/{DOCUMENTO}</h2>
                  <ul className="space-y-1 text-gray-600">
                    <li>Missas lidas: <b>{missas.length}</b> (com coroinhas: {missas.filter((m) => m.coroinhas.length).length})</li>
                    <li>
                      Confissões lidas: <b>{confissoes.length}</b>
                      {confissoesDoFallback && " — campo \"confissoes\" ausente; usando a lista padrão do site"}
                    </li>
                    <li>Origem: {origem === "servidor" ? "servidor (atualizado)" : "cópia salva no aparelho"}</li>
                  </ul>
                </section>

                <section className="rounded-2xl bg-white p-4 shadow-sm">
                  <h2 className="mb-2 font-bold text-gray-700">Nomes não reconhecidos</h2>
                  {naoReconhecidos.coroinhas.length + naoReconhecidos.locais.length + naoReconhecidos.padres.length === 0 ? (
                    <p className="flex items-center gap-2 text-green-700">
                      <FiCheckCircle /> Todos os coroinhas, padres e locais foram reconhecidos.
                    </p>
                  ) : (
                    <>
                      <p className="mb-2 text-xs text-gray-500">
                        Aparecem com foto padrão / mapa por busca. Para corrigir, cadastre a variação em src/dados/cadastros.ts.
                      </p>
                      {naoReconhecidos.coroinhas.length > 0 && (
                        <p className="mb-1"><b>Coroinhas:</b> {naoReconhecidos.coroinhas.map(([n, q]) => `${n} (${q})`).join(", ")}</p>
                      )}
                      {naoReconhecidos.padres.length > 0 && <p className="mb-1"><b>Padres:</b> {naoReconhecidos.padres.join(", ")}</p>}
                      {naoReconhecidos.locais.length > 0 && <p><b>Locais:</b> {naoReconhecidos.locais.join(", ")}</p>}
                    </>
                  )}
                </section>

                {avisos.length > 0 && (
                  <section className="rounded-2xl bg-amber-50 p-4 shadow-sm">
                    <h2 className="mb-2 font-bold text-amber-900">Itens ignorados</h2>
                    <ul className="list-disc space-y-1 pl-5 text-amber-900">
                      {avisos.map((a, i) => (
                        <li key={i}>{a}</li>
                      ))}
                    </ul>
                  </section>
                )}
              </div>
            )}
          </>
        )}
      </main>

      <nav className="pb-safe fixed bottom-0 left-0 z-50 grid w-full grid-cols-3 border-t border-gray-100 bg-white shadow-[0_-4px_10px_rgba(0,0,0,0.05)]">
        <button type="button" onClick={() => setAba("escala")} className={abaBtn("escala")}>
          <FiCalendar size={22} />
          <span className="text-[10px] font-bold uppercase">Escalas</span>
        </button>
        <button type="button" onClick={() => setAba("coroinhas")} className={abaBtn("coroinhas")}>
          <FiUsers size={22} />
          <span className="text-[10px] font-bold uppercase">Coroinhas</span>
        </button>
        <button type="button" onClick={() => setAba("conferencia")} className={abaBtn("conferencia")}>
          <FiCheckCircle size={22} />
          <span className="text-[10px] font-bold uppercase">Conferência</span>
        </button>
      </nav>
    </div>
  );
};

export default PainelCoordenacao;
