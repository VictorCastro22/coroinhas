import { Link } from "react-router-dom";
import { ArrowRight, Calendar, MapPin, Share2 } from "lucide-react";
import { useEscalaMensal } from "../../dados/useEscalaMensal";
import { dataPorExtenso, proximaDe, useAgora } from "../../utils/datas";
import { compartilhar, nomesPadres, textoCelebracao } from "../../utils/compartilhar";

/**
 * Cartão "Próxima Confissão". Mostra SOMENTE confissões futuras;
 * se todas já passaram, avisa que os novos horários serão divulgados.
 */
const ProximaConfissao: React.FC = () => {
  const { status, confissoes } = useEscalaMensal();
  const agora = useAgora();
  const proxima = proximaDe(confissoes, agora);

  return (
    <div className="mx-auto max-w-4xl px-4">
      <div className="rounded-xl border-t-4 border-[#D4AF37] bg-white p-6 text-center shadow-xl sm:p-8">
        <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold uppercase tracking-wider text-amber-800">
          Próxima Confissão / Atendimento
        </span>

        {status === "carregando" ? (
          <div className="mx-auto mt-6 h-16 w-2/3 animate-pulse rounded bg-gray-100" />
        ) : proxima ? (
          <>
            <h2 className="mb-2 mt-4 font-playfair text-2xl font-bold text-gray-800 sm:text-4xl">{nomesPadres(proxima)}</h2>
            <div className="my-5 flex flex-col items-center justify-center gap-3 text-gray-600 md:flex-row md:gap-6">
              <div className="flex items-center gap-2">
                <Calendar size={22} className="text-[#D4AF37]" aria-hidden />
                <span className="text-lg first-letter:uppercase md:text-xl">
                  {dataPorExtenso(proxima.data)} às {proxima.horaLabel}
                </span>
              </div>
              <a
                href={proxima.local.mapa}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex min-h-[44px] items-center gap-2 hover:text-red-600"
                title="Ver localização no mapa"
              >
                <MapPin size={22} className="text-red-500" aria-hidden />
                <span className="text-lg underline-offset-4 group-hover:underline md:text-xl">{proxima.local.nome}</span>
              </a>
            </div>
            <button
              type="button"
              onClick={() => compartilhar(textoCelebracao(proxima))}
              className="mb-3 inline-flex min-h-[44px] items-center gap-2 rounded-lg px-4 text-sm font-semibold text-green-700 hover:bg-green-50"
            >
              <Share2 size={16} aria-hidden /> Compartilhar
            </button>
          </>
        ) : (
          <p className="my-6 text-gray-500">Os próximos horários de confissão serão divulgados em breve.</p>
        )}

        <div>
          <Link
            to="/calendario-confissoes"
            className="inline-flex min-h-[48px] items-center gap-2 rounded-lg bg-[#535043] px-8 font-semibold text-white shadow-md transition-all hover:bg-[#3d3a31]"
          >
            Ver escala completa <ArrowRight size={18} aria-hidden />
          </Link>
        </div>
      </div>
    </div>
  );
};

export default ProximaConfissao;
