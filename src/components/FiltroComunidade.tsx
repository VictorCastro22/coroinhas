import type { OpcaoComunidade } from "../utils/comunidades";

interface FiltroComunidadeProps {
  opcoes: OpcaoComunidade[];
  valor: string | null;
  onChange: (chave: string | null) => void;
}

/** Chips horizontais roláveis: "Todas · Matriz · Divino · …" */
const FiltroComunidade: React.FC<FiltroComunidadeProps> = ({ opcoes, valor, onChange }) => {
  if (opcoes.length < 2) return null;
  const chip = (ativo: boolean) =>
    `shrink-0 min-h-[40px] rounded-full border px-4 text-sm font-medium transition-colors ${
      ativo ? "border-[#535043] bg-[#535043] text-white" : "border-gray-300 bg-white text-gray-700 hover:bg-gray-50"
    }`;

  return (
    <div className="-mx-4 mb-4 overflow-x-auto px-4 pb-1 [scrollbar-width:none]" role="toolbar" aria-label="Filtrar por comunidade">
      <div className="flex w-max gap-2">
        <button type="button" className={chip(!valor)} aria-pressed={!valor} onClick={() => onChange(null)}>
          Todas
        </button>
        {opcoes.map((o) => (
          <button
            key={o.chave}
            type="button"
            className={chip(valor === o.chave)}
            aria-pressed={valor === o.chave}
            onClick={() => onChange(valor === o.chave ? null : o.chave)}
          >
            {o.nome}
          </button>
        ))}
      </div>
    </div>
  );
};

export default FiltroComunidade;
