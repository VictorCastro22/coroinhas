const CORES = {
  verde: "bg-green-100 text-green-800",
  dourado: "bg-[#D4AF37] text-white",
  claro: "bg-amber-100 text-amber-800",
  cinza: "bg-gray-100 text-gray-500",
} as const;

const Selo: React.FC<{ cor: keyof typeof CORES; children: React.ReactNode }> = ({ cor, children }) => (
  <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide ${CORES[cor]}`}>
    {cor === "verde" && <span className="mr-1 h-1.5 w-1.5 animate-pulse rounded-full bg-green-600" aria-hidden />}
    {children}
  </span>
);

export default Selo;
