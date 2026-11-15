import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { addDays } from "date-fns";
import { ArrowRight, CalendarDays, ChevronLeft, ChevronRight, MapPin, Share2 } from "lucide-react";
import { useEscalaMensal } from "../../dados/useEscalaMensal";
import { hojeISO, proximaDe, rotuloDia, situacaoDe, useAgora } from "../../utils/datas";
import { compartilhar, nomesPadres, textoCelebracao, textoLista } from "../../utils/compartilhar";
import Esqueleto from "../../components/Esqueleto";
import Selo from "../../components/Selo";

/** "Celebrações de Hoje" na tela inicial, com navegação entre os dias. */
const ProximasMissas: React.FC = () => {
  const { status, missas } = useEscalaMensal();
  const agora = useAgora();
  const [offsetDia, setOffsetDia] = useState(0);

  const dataSelecionada = hojeISO(addDays(agora, offsetDia));
  const rotulo = rotuloDia(dataSelecionada, agora);
  const missasDoDia = useMemo(() => missas.filter((m) => m.data === dataSelecionada), [missas, dataSelecionada]);
  const proximaId = proximaDe(missas, agora)?.id;

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-4 px-4">
      <div className="flex items-center justify-between rounded-2xl border border-gray-100 bg-white p-1 shadow-sm">
        <button
          type="button"
          onClick={() => setOffsetDia((d) => d - 1)}
          className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-gray-100"
          aria-label="Dia anterior"
        >
          <ChevronLeft size={24} className="text-[#535043]" />
        </button>
        <button
          type="button"
          onClick={() => setOffsetDia(0)}
          className="flex flex-col items-center px-2"
          aria-label="Voltar para hoje"
          disabled={offsetDia === 0}
        >
          <span className="text-[11px] font-bold uppercase tracking-widest text-[#A6894A]">
            {offsetDia === 0 ? "Hoje" : offsetDia === 1 ? "Amanhã" : offsetDia === -1 ? "Ontem" : "Data selecionada"}
          </span>
          <span className="text-sm font-semibold text-[#535043]">
            {rotulo === "Hoje" || rotulo === "Amanhã" || rotulo === "Ontem" ? dataSelecionada.split("-").reverse().join("/") : rotulo}
          </span>
        </button>
        <button
          type="button"
          onClick={() => setOffsetDia((d) => d + 1)}
          className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-gray-100"
          aria-label="Próximo dia"
        >
          <ChevronRight size={24} className="text-[#535043]" />
        </button>
      </div>

      {status === "carregando" ? (
        <Esqueleto linhas={2} />
      ) : (
        <div className="min-h-[160px] rounded-xl border-t-4 border-[#D4AF37] bg-white p-4 shadow-lg">
          {missasDoDia.length > 0 ? (
            <ul className="divide-y divide-gray-100">
              {missasDoDia.map((m) => {
                const situacao = situacaoDe(m, agora);
                return (
                  <li key={m.id} className={`flex items-start gap-3 py-3 ${situacao === "encerrada" ? "opacity-50" : ""}`}>
                    <span className="w-14 shrink-0 pt-0.5 text-lg font-bold text-[#535043]">{m.horaLabel}</span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap gap-1">
                        {situacao === "agora" && <Selo cor="verde">Agora</Selo>}
                        {m.id === proximaId && situacao === "futura" && <Selo cor="dourado">Próxima</Selo>}
                        {situacao === "encerrada" && <Selo cor="cinza">Encerrada</Selo>}
                      </div>
                      <a
                        href={m.local.mapa}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-semibold leading-tight text-gray-800"
                      >
                        <MapPin size={14} className="shrink-0 text-red-500" aria-hidden /> {m.local.nome}
                      </a>
                      <p className="text-sm italic text-gray-500">{nomesPadres(m)}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => compartilhar(textoCelebracao(m))}
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[#535043] hover:bg-gray-100"
                      aria-label={`Compartilhar missa das ${m.horaLabel} em ${m.local.nome}`}
                    >
                      <Share2 size={18} />
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="flex flex-col items-center gap-2 py-8 text-center">
              <CalendarDays size={40} className="text-gray-200" aria-hidden />
              <p className="text-sm italic text-gray-400">
                {missas.length === 0 ? "Os horários deste mês ainda não foram publicados." : "Nenhuma celebração para esta data."}
              </p>
            </div>
          )}
        </div>
      )}

      {missasDoDia.length > 0 && (
        <button
          type="button"
          onClick={() => compartilhar(textoLista(`Missas — ${rotulo}`, missasDoDia))}
          className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-2xl border-2 border-green-600 font-semibold text-green-700 active:scale-95"
        >
          <Share2 size={18} aria-hidden /> Compartilhar horários {offsetDia === 0 ? "de hoje" : "do dia"}
        </button>
      )}

      <Link
        to="/calendario-missas"
        className="group flex min-h-[56px] items-center justify-center gap-3 rounded-2xl bg-[#535043] font-bold text-white shadow-md transition-all hover:bg-[#3d3a31] active:scale-95"
      >
        Ver calendário completo do mês
        <ArrowRight size={22} className="transition-transform group-hover:translate-x-1" aria-hidden />
      </Link>
    </div>
  );
};

export default ProximasMissas;
