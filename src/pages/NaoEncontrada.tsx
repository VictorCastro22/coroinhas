import { Link } from "react-router-dom";
import { CalendarDays, Church } from "lucide-react";

const NaoEncontrada: React.FC = () => (
  <div className="mx-auto max-w-md px-4 py-16 text-center">
    <p className="font-playfair text-5xl font-bold text-[#D4AF37]">404</p>
    <h1 className="mt-2 font-playfair text-2xl font-semibold text-[#535043]">Página não encontrada</h1>
    <p className="mt-2 text-gray-600">O endereço pode ter mudado. Escolha para onde ir:</p>
    <div className="mt-6 flex flex-col gap-3">
      <Link to="/" className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#535043] font-semibold text-white">
        <Church size={18} aria-hidden /> Página inicial
      </Link>
      <Link
        to="/calendario-missas"
        className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-[#535043] font-semibold text-[#535043]"
      >
        <CalendarDays size={18} aria-hidden /> Horários de Missas
      </Link>
    </div>
  </div>
);

export default NaoEncontrada;
