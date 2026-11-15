import { NavLink } from "react-router-dom";
import { CalendarDays, Church, Heart, Users } from "lucide-react";

const ITENS = [
  { para: "/", rotulo: "Início", Icone: Church },
  { para: "/calendario-missas", rotulo: "Missas", Icone: CalendarDays },
  { para: "/calendario-confissoes", rotulo: "Confissões", Icone: Heart },
  { para: "/escala-fixa", rotulo: "Escala", Icone: Users },
];

/** Barra inferior estilo app (só no celular). */
const BottomNav: React.FC = () => (
  <nav
    className="pb-safe fixed inset-x-0 bottom-0 z-50 border-t border-gray-200 bg-white/95 shadow-[0_-4px_10px_rgba(0,0,0,0.05)] backdrop-blur md:hidden"
    aria-label="Navegação principal"
  >
    <ul className="grid grid-cols-4">
      {ITENS.map(({ para, rotulo, Icone }) => (
        <li key={para}>
          <NavLink
            to={para}
            end={para === "/"}
            className={({ isActive }) =>
              `flex min-h-[56px] flex-col items-center justify-center gap-0.5 text-[11px] font-semibold ${
                isActive ? "text-[#535043]" : "text-gray-400"
              }`
            }
          >
            {({ isActive }) => (
              <>
                <Icone size={22} strokeWidth={isActive ? 2.5 : 2} aria-hidden />
                {rotulo}
              </>
            )}
          </NavLink>
        </li>
      ))}
    </ul>
  </nav>
);

export default BottomNav;
