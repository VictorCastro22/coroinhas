import { useMemo } from "react";
import { useEscalaMensal } from "../../dados/useEscalaMensal";
import { useAgora } from "../../utils/datas";
import { comunidadesDe } from "../../utils/comunidades";
import { useParametroPersistente } from "../../utils/useParametroPersistente";
import FiltroComunidade from "../../components/FiltroComunidade";
import ListaCelebracoes from "../../components/ListaCelebracoes";
import Esqueleto from "../../components/Esqueleto";

const CalendarConfissoes: React.FC = () => {
  const { status, confissoes } = useEscalaMensal();
  const agora = useAgora();
  const [local, setLocal] = useParametroPersistente("local", "filtro-local-confissoes");

  const comunidades = useMemo(() => comunidadesDe(confissoes), [confissoes]);
  const localAtivo = local && comunidades.some((c) => c.chave === local) ? local : null;
  const filtradas = useMemo(
    () => confissoes.filter((c) => !localAtivo || c.local.chave === localAtivo),
    [confissoes, localAtivo],
  );

  return (
    <div className="mx-auto max-w-3xl px-4 pb-8">
      <h1 className="mb-4 mt-6 text-center font-playfair text-[28px] font-semibold text-[#535043]">Confissões</h1>

      {status === "carregando" ? (
        <Esqueleto />
      ) : (
        <>
          <FiltroComunidade opcoes={comunidades} valor={localAtivo} onChange={setLocal} />
          <ListaCelebracoes
            itens={filtradas}
            agora={agora}
            vazio="Os próximos horários de confissão serão divulgados em breve."
          />
        </>
      )}
    </div>
  );
};

export default CalendarConfissoes;
