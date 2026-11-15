import { useEffect, useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { BookOpen, CalendarDays, Church, Heart, Lock, Menu, Users, X } from "lucide-react";
import BotaoInstalar from "./BotaoInstalar";

const LINKS = [
  { para: "/", rotulo: "Página inicial", Icone: Church },
  { para: "/calendario-missas", rotulo: "Horários de Missas", Icone: CalendarDays },
  { para: "/calendario-confissoes", rotulo: "Confissões", Icone: Heart },
  { para: "/escala-fixa", rotulo: "Escala dos Coroinhas", Icone: Users },
  { para: "/coroinhas", rotulo: "A Pastoral dos Coroinhas", Icone: BookOpen },
  { para: "/login-coordenacao", rotulo: "Coordenação", Icone: Lock },
];

const Navbar: React.FC = () => {
  const [aberto, setAberto] = useState(false);
  const { pathname } = useLocation();

  useEffect(() => setAberto(false), [pathname]);

  return (
    <nav className="sticky top-0 z-50 bg-[#F2EDD4] text-black shadow-md">
      <div className="container mx-auto flex h-14 items-center justify-between gap-2 px-2 sm:px-4">
        <button
          type="button"
          onClick={() => setAberto(!aberto)}
          aria-label={aberto ? "Fechar menu" : "Abrir menu"}
          aria-expanded={aberto}
          className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-black/5"
        >
          {aberto ? <X size={24} /> : <Menu size={24} />}
        </button>

        <span className="truncate font-playfair text-base font-semibold text-[#535043]">Paróquia da Penha</span>

        <div className="flex min-w-[44px] justify-end">
          <BotaoInstalar />
        </div>
      </div>

      <div
        className={`absolute left-0 w-full overflow-hidden bg-white shadow-md transition-all duration-300 ease-in-out ${
          aberto ? "max-h-[80vh] opacity-100" : "pointer-events-none max-h-0 opacity-0"
        }`}
        style={{ top: "100%" }}
      >
        <ul className="container mx-auto flex flex-col p-2">
          {LINKS.map(({ para, rotulo, Icone }) => (
            <li key={para}>
              <NavLink
                to={para}
                end={para === "/"}
                tabIndex={aberto ? 0 : -1}
                className={({ isActive }) =>
                  `flex min-h-[48px] items-center gap-3 rounded-lg px-3 text-sm font-medium uppercase tracking-wide ${
                    isActive ? "bg-[#F2EDD4] text-[#535043]" : "text-gray-800 hover:bg-gray-50"
                  }`
                }
              >
                <Icone size={18} aria-hidden /> {rotulo}
              </NavLink>
            </li>
          ))}
        </ul>
      </div>
    </nav>
  );
};

export default Navbar;
