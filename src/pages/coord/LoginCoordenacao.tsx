import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { CHAVE_AUTH_COORDENACAO } from "../../components/ProtectedRoute";

const LoginCoordenacao: React.FC = () => {
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState(false);
  const navigate = useNavigate();

  const entrar = (e: React.FormEvent) => {
    e.preventDefault();
    // ATENÇÃO: esta senha fica visível no código do site. Para proteção real, usar Firebase Auth.
    if (senha === "penha2026") {
      try {
        window.localStorage.setItem(CHAVE_AUTH_COORDENACAO, "true");
      } catch {
        /* ignora */
      }
      navigate("/painel-coordenacao");
    } else {
      setErro(true);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gray-50 px-4">
      <form onSubmit={entrar} className="w-full max-w-sm rounded-2xl border-t-4 border-[#D4AF37] bg-white p-6 shadow-xl sm:p-8">
        <h1 className="mb-6 text-center font-playfair text-2xl font-bold uppercase tracking-wider text-[#535043]">Coordenação Coroinhas</h1>

        <label className="mb-2 block text-sm font-semibold text-gray-600" htmlFor="senha">
          Senha de acesso
        </label>
        <input
          id="senha"
          type="password"
          autoComplete="current-password"
          placeholder="Digite a senha"
          className="min-h-[48px] w-full rounded-xl border border-gray-200 px-4 text-base text-gray-700 focus:border-transparent focus:outline-none focus:ring-2 focus:ring-[#D4AF37]"
          value={senha}
          onChange={(e) => {
            setSenha(e.target.value);
            setErro(false);
          }}
        />
        {erro && <p className="mt-2 text-sm text-red-600" role="alert">Senha incorreta.</p>}

        <button
          type="submit"
          className="mt-6 min-h-[48px] w-full rounded-xl bg-[#535043] font-bold text-white shadow-md transition-all hover:bg-[#3d3a31] active:scale-95"
        >
          Acessar
        </button>
        <Link to="/" className="mt-4 block text-center text-sm text-gray-500 underline">
          Voltar ao site
        </Link>
      </form>
    </div>
  );
};

export default LoginCoordenacao;
