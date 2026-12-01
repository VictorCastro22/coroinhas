import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { AlertTriangle, CheckCircle2, Info, X } from "lucide-react";
import { FOTO_PADRAO } from "../../dados/cadastros";

/* ------------------------------------------------------------------ */
/* Classes base                                                        */
/* ------------------------------------------------------------------ */

export const btn = {
  base: "inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold transition active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50",
  primario: "bg-[#535043] text-white shadow-sm hover:bg-[#3d3a31]",
  dourado: "bg-[#D4AF37] text-[#2f2c22] shadow-sm hover:bg-[#c49f2c]",
  contorno: "border border-[#535043]/30 bg-white text-[#535043] hover:bg-[#F2EDD4]/60",
  fantasma: "text-[#535043] hover:bg-black/5",
  perigo: "bg-red-600 text-white hover:bg-red-700",
  perigoContorno: "border border-red-200 bg-white text-red-600 hover:bg-red-50",
};

export const campo =
  "min-h-[48px] w-full rounded-xl border border-gray-200 bg-white px-3 text-base text-gray-800 outline-none transition focus:border-[#D4AF37] focus:ring-2 focus:ring-[#D4AF37]/40";

/* ------------------------------------------------------------------ */
/* Avatar                                                              */
/* ------------------------------------------------------------------ */

export function Avatar({ src, nome, tamanho = 40, vaga = false }: { src: string; nome: string; tamanho?: number; vaga?: boolean }) {
  if (vaga) {
    return (
      <span
        className="flex shrink-0 items-center justify-center rounded-full border-2 border-dashed border-amber-400 bg-amber-50 text-amber-500"
        style={{ width: tamanho, height: tamanho }}
        aria-hidden
      >
        <span className="text-lg font-bold leading-none">?</span>
      </span>
    );
  }
  return (
    <img
      src={src}
      alt={nome}
      loading="lazy"
      onError={(e) => {
        const img = e.currentTarget;
        if (!img.src.endsWith(FOTO_PADRAO)) img.src = FOTO_PADRAO;
      }}
      className="shrink-0 rounded-full bg-gray-200 object-cover ring-2 ring-white"
      style={{ width: tamanho, height: tamanho }}
    />
  );
}

/* ------------------------------------------------------------------ */
/* Folha (bottom sheet no celular, janela no computador)               */
/* ------------------------------------------------------------------ */

let folhasAbertas = 0;

export function Folha({
  aberta,
  onFechar,
  titulo,
  subtitulo,
  children,
  rodape,
  alta = false,
}: {
  aberta: boolean;
  onFechar: () => void;
  titulo: React.ReactNode;
  subtitulo?: React.ReactNode;
  children: React.ReactNode;
  rodape?: React.ReactNode;
  /** Ocupa quase a tela toda (listas com busca). */
  alta?: boolean;
}) {
  const fechar = useRef(onFechar);
  fechar.current = onFechar;

  useEffect(() => {
    if (!aberta) return;
    folhasAbertas++;
    document.body.style.overflow = "hidden";
    const tecla = (e: KeyboardEvent) => e.key === "Escape" && fechar.current();
    window.addEventListener("keydown", tecla);
    return () => {
      window.removeEventListener("keydown", tecla);
      folhasAbertas--;
      if (folhasAbertas <= 0) document.body.style.overflow = "";
    };
  }, [aberta]);

  if (!aberta) return null;
  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center sm:items-center sm:p-4" role="dialog" aria-modal="true">
      <button type="button" aria-label="Fechar" className="animate-[fade_.15s_ease-out] absolute inset-0 bg-black/40 backdrop-blur-[2px]" onClick={onFechar} />
      <div
        className={`animate-[subir_.22s_cubic-bezier(.2,.9,.3,1)] relative flex w-full flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:max-w-lg sm:rounded-3xl ${
          alta ? "h-[92dvh] sm:h-[80vh]" : "max-h-[88dvh]"
        }`}
      >
        <div className="mx-auto mt-2 h-1.5 w-10 shrink-0 rounded-full bg-gray-200 sm:hidden" aria-hidden />
        <header className="flex shrink-0 items-start gap-3 px-5 pb-3 pt-3">
          <div className="min-w-0 flex-1">
            <h2 className="font-playfair text-lg font-bold leading-tight text-[#535043]">{titulo}</h2>
            {subtitulo && <div className="mt-0.5 text-sm text-gray-500">{subtitulo}</div>}
          </div>
          <button type="button" onClick={onFechar} className="-mr-2 -mt-1 flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-gray-400 hover:bg-gray-100" aria-label="Fechar">
            <X size={22} />
          </button>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-4">{children}</div>
        {rodape && <footer className="pb-safe shrink-0 border-t border-gray-100 bg-white px-5 py-3">{rodape}</footer>}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Avisos (toasts)                                                     */
/* ------------------------------------------------------------------ */

type TipoAviso = "ok" | "erro" | "info";
interface Aviso {
  id: number;
  texto: string;
  tipo: TipoAviso;
}

let avisos: Aviso[] = [];
const ouvintesAvisos = new Set<() => void>();
let seqAviso = 0;

export function avisar(texto: string, tipo: TipoAviso = "ok", duracao = tipo === "erro" ? 5000 : 1800) {
  const id = ++seqAviso;
  avisos = [...avisos.filter((a) => a.texto !== texto), { id, texto, tipo }].slice(-3);
  ouvintesAvisos.forEach((o) => o());
  window.setTimeout(() => {
    avisos = avisos.filter((a) => a.id !== id);
    ouvintesAvisos.forEach((o) => o());
  }, duracao);
}

export function Avisos() {
  const lista = useSyncExternalStore(
    (o) => {
      ouvintesAvisos.add(o);
      return () => ouvintesAvisos.delete(o);
    },
    () => avisos,
  );
  return (
    <div className="pointer-events-none fixed inset-x-0 top-3 z-[90] flex flex-col items-center gap-2 px-4" aria-live="polite">
      {lista.map((a) => (
        <div
          key={a.id}
          className={`animate-[descer_.2s_ease-out] pointer-events-auto flex max-w-md items-start gap-2 rounded-2xl px-4 py-3 text-sm font-medium shadow-lg ${
            a.tipo === "erro" ? "bg-red-600 text-white" : a.tipo === "info" ? "bg-[#535043] text-white" : "bg-emerald-600 text-white"
          }`}
          role={a.tipo === "erro" ? "alert" : "status"}
        >
          {a.tipo === "erro" ? <AlertTriangle size={18} className="mt-px shrink-0" /> : a.tipo === "info" ? <Info size={18} className="mt-px shrink-0" /> : <CheckCircle2 size={18} className="mt-px shrink-0" />}
          <span>{a.texto}</span>
        </div>
      ))}
    </div>
  );
}

/** Executa uma gravação mostrando "Salvo" ou o erro. Não bloqueia a tela (a mudança já aparece na hora). */
export function salvar(p: Promise<unknown>, mensagemOk = "Salvo") {
  p.then(
    () => mensagemOk && avisar(mensagemOk),
    (e: Error) => avisar(e.message || "Não foi possível salvar.", "erro"),
  );
}

/* ------------------------------------------------------------------ */
/* Confirmação                                                         */
/* ------------------------------------------------------------------ */

interface PedidoConfirmacao {
  titulo: string;
  texto?: React.ReactNode;
  confirmar: string;
  perigo?: boolean;
  responder: (ok: boolean) => void;
}

let pedido: PedidoConfirmacao | null = null;
const ouvintesConfirmacao = new Set<() => void>();

export function confirmar(opcoes: Omit<PedidoConfirmacao, "responder">): Promise<boolean> {
  return new Promise((responder) => {
    pedido = { ...opcoes, responder };
    ouvintesConfirmacao.forEach((o) => o());
  });
}

export function Confirmacoes() {
  const atual = useSyncExternalStore(
    (o) => {
      ouvintesConfirmacao.add(o);
      return () => ouvintesConfirmacao.delete(o);
    },
    () => pedido,
  );
  const responder = (ok: boolean) => {
    atual?.responder(ok);
    pedido = null;
    ouvintesConfirmacao.forEach((o) => o());
  };
  return (
    <Folha
      aberta={!!atual}
      onFechar={() => responder(false)}
      titulo={atual?.titulo}
      rodape={
        <div className="grid grid-cols-2 gap-2">
          <button type="button" className={`${btn.base} ${btn.contorno}`} onClick={() => responder(false)}>
            Cancelar
          </button>
          <button type="button" className={`${btn.base} ${atual?.perigo ? btn.perigo : btn.primario}`} onClick={() => responder(true)} autoFocus>
            {atual?.confirmar}
          </button>
        </div>
      }
    >
      {atual?.texto && <div className="text-sm leading-relaxed text-gray-600">{atual.texto}</div>}
    </Folha>
  );
}

/* ------------------------------------------------------------------ */
/* Diversos                                                            */
/* ------------------------------------------------------------------ */

export function Contador({ valor, onChange, min = 0, max = 12 }: { valor: number; onChange: (n: number) => void; min?: number; max?: number }) {
  return (
    <div className="inline-flex items-center rounded-xl border border-gray-200 bg-white">
      <button type="button" className="h-12 w-12 text-xl font-bold text-[#535043] disabled:opacity-30" onClick={() => onChange(Math.max(min, valor - 1))} disabled={valor <= min} aria-label="Menos">
        −
      </button>
      <span className="w-10 text-center text-lg font-bold tabular-nums">{valor}</span>
      <button type="button" className="h-12 w-12 text-xl font-bold text-[#535043] disabled:opacity-30" onClick={() => onChange(Math.min(max, valor + 1))} disabled={valor >= max} aria-label="Mais">
        +
      </button>
    </div>
  );
}

/** Estado que reflete uma prop, mas pode ser editado localmente. */
export function useRascunho<T>(inicial: T, chave: unknown): [T, React.Dispatch<React.SetStateAction<T>>] {
  const [valor, setValor] = useState(inicial);
  const ultima = useRef(chave);
  if (ultima.current !== chave) {
    ultima.current = chave;
    setValor(inicial);
  }
  return [valor, setValor];
}
