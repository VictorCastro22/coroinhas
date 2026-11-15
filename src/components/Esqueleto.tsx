/** Placeholder animado enquanto a escala carrega. */
const Esqueleto: React.FC<{ linhas?: number }> = ({ linhas = 3 }) => (
  <div className="space-y-3" aria-busy="true" aria-label="Carregando horários">
    {Array.from({ length: linhas }, (_, i) => (
      <div key={i} className="flex animate-pulse gap-3 rounded-xl border border-gray-200 bg-white p-4">
        <div className="h-14 w-14 rounded-full bg-gray-200" />
        <div className="flex-1 space-y-2 py-1">
          <div className="h-4 w-1/3 rounded bg-gray-200" />
          <div className="h-4 w-2/3 rounded bg-gray-200" />
          <div className="h-3 w-1/2 rounded bg-gray-100" />
        </div>
      </div>
    ))}
  </div>
);

export default Esqueleto;
