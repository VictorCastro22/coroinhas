import { useEffect, useState, useSyncExternalStore } from "react";
import { Download, Share, SquarePlus, X } from "lucide-react";

interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

/* O evento pode disparar antes do componente montar: guardamos no nível do módulo. */
let eventoInstalacao: BeforeInstallPromptEvent | null = null;
const ouvintes = new Set<() => void>();
const avisar = () => ouvintes.forEach((o) => o());

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    eventoInstalacao = e as BeforeInstallPromptEvent;
    avisar();
  });
  window.addEventListener("appinstalled", () => {
    eventoInstalacao = null;
    avisar();
  });
}

function emModoApp(): boolean {
  return (
    window.matchMedia?.("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

function ehIOS(): boolean {
  const ua = navigator.userAgent;
  return /iphone|ipad|ipod/i.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
}

/**
 * Android/Chrome: abre o diálogo nativo de instalação.
 * iPhone (Safari não tem esse diálogo): mostra o passo a passo "Compartilhar → Adicionar à Tela de Início".
 */
const BotaoInstalar: React.FC = () => {
  const evento = useSyncExternalStore(
    (o) => {
      ouvintes.add(o);
      return () => ouvintes.delete(o);
    },
    () => eventoInstalacao,
  );
  const [instalado, setInstalado] = useState(emModoApp);
  const [dicaIOS, setDicaIOS] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia?.("(display-mode: standalone)");
    const aoMudar = () => setInstalado(emModoApp());
    mq?.addEventListener?.("change", aoMudar);
    return () => mq?.removeEventListener?.("change", aoMudar);
  }, []);

  if (instalado || (!evento && !ehIOS())) return null;

  const instalar = async () => {
    if (evento) {
      await evento.prompt();
      await evento.userChoice;
      eventoInstalacao = null;
      avisar();
    } else {
      setDicaIOS(true);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={instalar}
        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[#535043] px-3 text-sm font-semibold text-white shadow-sm active:scale-95"
      >
        <Download size={16} aria-hidden /> Instalar app
      </button>

      {dicaIOS && (
        <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/50 p-4 sm:items-center" onClick={() => setDicaIOS(false)}>
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="titulo-instalar"
            className="pb-safe w-full max-w-sm rounded-2xl bg-white p-5 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between">
              <h2 id="titulo-instalar" className="font-playfair text-lg font-bold text-[#535043]">
                Instalar no iPhone
              </h2>
              <button type="button" onClick={() => setDicaIOS(false)} className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-gray-100" aria-label="Fechar">
                <X size={20} />
              </button>
            </div>
            <ol className="space-y-3 text-sm text-gray-700">
              <li className="flex items-center gap-2">
                <span className="font-bold">1.</span> No Safari, toque em <Share size={18} className="text-blue-500" aria-label="Compartilhar" /> <b>Compartilhar</b>
              </li>
              <li className="flex items-center gap-2">
                <span className="font-bold">2.</span> Escolha <SquarePlus size={18} aria-hidden /> <b>Adicionar à Tela de Início</b>
              </li>
              <li className="flex items-center gap-2">
                <span className="font-bold">3.</span> Toque em <b>Adicionar</b>. Pronto!
              </li>
            </ol>
            <p className="mt-4 text-xs text-gray-500">O app abre em tela cheia e mostra os horários mesmo sem internet.</p>
          </div>
        </div>
      )}
    </>
  );
};

export default BotaoInstalar;
