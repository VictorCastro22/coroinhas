import { useCallback, useEffect, useState } from "react";
import { Link, Navigate, useSearchParams } from "react-router-dom";
import { CalendarDays, ClipboardCheck, CloudOff, FileUp, Loader2, LogOut, RefreshCw, ShieldAlert, Users } from "lucide-react";
import { recarregarEscala, useEscalaMensal } from "../../dados/useEscalaMensal";
import { sair, useSessao } from "../../auth/sessao";
import { Avisos, btn, Confirmacoes, confirmar } from "./ui";
import AbaEscala from "./painel/AbaEscala";
import AbaImportar from "./painel/AbaImportar";
import AbaCoroinhas from "./painel/AbaCoroinhas";
import AbaConferencia from "./painel/AbaConferencia";
import DetalheMissa from "./painel/DetalheMissa";

type Aba = "escala" | "importar" | "coroinhas" | "conferencia";

const ABAS: { id: Aba; rotulo: string; Icone: typeof CalendarDays }[] = [
  { id: "escala", rotulo: "Escala", Icone: CalendarDays },
  { id: "importar", rotulo: "Importar", Icone: FileUp },
  { id: "coroinhas", rotulo: "Coroinhas", Icone: Users },
  { id: "conferencia", rotulo: "Conferir", Icone: ClipboardCheck },
];

function useOnline(): boolean {
  const [online, setOnline] = useState(() => navigator.onLine);
  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    return () => {
      window.removeEventListener("online", on);
      window.removeEventListener("offline", off);
    };
  }, []);
  return online;
}

function Painel({ nome }: { nome: string }) {
  const { status, missas, salvando, origem } = useEscalaMensal();
  const online = useOnline();
  const [params, setParams] = useSearchParams();
  const aba = (ABAS.some((a) => a.id === params.get("aba")) ? params.get("aba") : "escala") as Aba;
  const missaId = params.get("missa");
  const missa = missaId ? missas.find((m) => m.id === missaId) : undefined;
  const [atualizando, setAtualizando] = useState(false);

  const irPara = (nova: Aba) => {
    setParams(nova === "escala" ? {} : { aba: nova });
    window.scrollTo({ top: 0 });
  };

  // Abrir uma missa vira uma "página" no histórico: o botão voltar do celular fecha.
  const abrir = useCallback((id: string) => setParams((p) => ({ ...Object.fromEntries(p), missa: id })), [setParams]);
  const fechar = useCallback(() => {
    if (window.history.state?.idx > 0) window.history.back();
    else
      setParams((p) => {
        const n = new URLSearchParams(p);
        n.delete("missa");
        return n;
      });
  }, [setParams]);

  const atualizar = async () => {
    setAtualizando(true);
    await recarregarEscala();
    setAtualizando(false);
  };

  const sairDaConta = async () => {
    if (salvando > 0 && !(await confirmar({ titulo: "Ainda salvando…", texto: "Há alterações sendo enviadas. Sair mesmo assim?", confirmar: "Sair", perigo: true }))) return;
    await sair();
  };

  const statusSync = !online ? (
    <span className="flex items-center gap-1 text-amber-600">
      <CloudOff size={12} /> Sem internet — só leitura
    </span>
  ) : salvando > 0 ? (
    <span className="flex items-center gap-1 text-[#b38f1d]">
      <Loader2 size={12} className="animate-spin" /> Salvando…
    </span>
  ) : origem === "servidor" ? (
    <span className="flex items-center gap-1 text-emerald-600">
      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Sincronizado
    </span>
  ) : (
    <span className="text-gray-400">Conectando…</span>
  );

  return (
    <div className="pb-bottom-nav min-h-screen bg-[#f6f4ec]">
      <header className="sticky top-0 z-40 flex h-14 items-center gap-2 border-b border-black/5 bg-white/95 px-3 shadow-sm backdrop-blur">
        <Link to="/" className="min-w-0 flex-1">
          <h1 className="truncate font-playfair text-lg font-bold leading-tight text-[#535043]">Olá, {nome}</h1>
          <div className="text-[11px] font-semibold">{statusSync}</div>
        </Link>
        <button type="button" onClick={() => void atualizar()} className="flex h-11 w-11 items-center justify-center rounded-full text-gray-500 hover:bg-gray-100" aria-label="Atualizar">
          <RefreshCw size={20} className={atualizando ? "animate-spin" : ""} />
        </button>
        <button type="button" onClick={() => void sairDaConta()} className="flex h-11 w-11 items-center justify-center rounded-full text-red-400 hover:bg-red-50" aria-label="Sair">
          <LogOut size={20} />
        </button>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-4">
        {status === "carregando" ? (
          <div className="flex flex-col items-center justify-center gap-3 py-24 text-gray-400">
            <Loader2 className="animate-spin" /> Carregando a escala…
          </div>
        ) : status === "erro" ? (
          <div className="rounded-2xl bg-white p-6 text-center text-gray-600 shadow-sm">
            Não foi possível carregar a escala. Verifique a internet e toque em atualizar.
          </div>
        ) : (
          <>
            {aba === "escala" && <AbaEscala onAbrir={abrir} />}
            {aba === "importar" && <AbaImportar onConcluir={() => irPara("escala")} />}
            {aba === "coroinhas" && <AbaCoroinhas onAbrir={abrir} />}
            {aba === "conferencia" && <AbaConferencia />}
          </>
        )}
      </main>

      {missa && <DetalheMissa missa={missa} onVoltar={fechar} onAbrir={abrir} />}
      {missaId && !missa && status === "pronto" && (
        <div className="fixed inset-0 z-[60] flex flex-col items-center justify-center gap-4 bg-[#f6f4ec] p-6 text-center text-gray-600">
          Essa missa não existe mais (pode ter sido excluída por outro mestre).
          <button type="button" className={`${btn.base} ${btn.primario}`} onClick={fechar}>
            Voltar
          </button>
        </div>
      )}

      <nav className="pb-safe fixed inset-x-0 bottom-0 z-50 border-t border-gray-200 bg-white/95 shadow-[0_-4px_10px_rgba(0,0,0,0.05)] backdrop-blur" aria-label="Áreas do painel">
        <ul className="mx-auto grid max-w-3xl grid-cols-4">
          {ABAS.map(({ id, rotulo, Icone }) => (
            <li key={id}>
              <button
                type="button"
                onClick={() => irPara(id)}
                aria-current={aba === id ? "page" : undefined}
                className={`flex min-h-[56px] w-full flex-col items-center justify-center gap-0.5 text-[11px] font-semibold ${aba === id ? "text-[#535043]" : "text-gray-400"}`}
              >
                <Icone size={22} strokeWidth={aba === id ? 2.5 : 2} />
                {rotulo}
              </button>
            </li>
          ))}
        </ul>
      </nav>

      <Avisos />
      <Confirmacoes />
    </div>
  );
}

/** Área dos mestres: só abre para contas cadastradas em mestres/{uid}. */
const PainelCoordenacao: React.FC = () => {
  const sessao = useSessao();

  if (sessao.status === "carregando") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f6f4ec] text-gray-400">
        <Loader2 className="animate-spin" />
      </div>
    );
  }
  if (sessao.status === "anonimo") return <Navigate to="/login-coordenacao" replace />;
  if (sessao.status === "sem-permissao") {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#f6f4ec] p-6 text-center">
        <ShieldAlert size={48} className="text-amber-500" />
        <h1 className="font-playfair text-2xl font-bold text-[#535043]">Acesso ainda não liberado</h1>
        <p className="max-w-sm text-sm text-gray-600">
          A conta <b>{sessao.usuario.email}</b> entrou, mas ainda não está na lista de mestres. Peça à coordenação para liberar (código do usuário abaixo).
        </p>
        <code className="select-all rounded-lg bg-white px-3 py-2 text-xs text-gray-700 shadow-sm">{sessao.usuario.uid}</code>
        <button type="button" className={`${btn.base} ${btn.contorno}`} onClick={() => void sair()}>
          Sair
        </button>
      </div>
    );
  }
  return <Painel nome={sessao.usuario.nome} />;
};

export default PainelCoordenacao;
