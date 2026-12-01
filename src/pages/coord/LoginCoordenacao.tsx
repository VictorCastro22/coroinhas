import { useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { Eye, EyeOff, Loader2, LockKeyhole } from "lucide-react";
import { entrar, redefinirSenha, useSessao } from "../../auth/sessao";

const LoginCoordenacao: React.FC = () => {
  const sessao = useSessao();
  const [usuario, setUsuario] = useState("");
  const [senha, setSenha] = useState("");
  const [ver, setVer] = useState(false);
  const [erro, setErro] = useState("");
  const [info, setInfo] = useState("");
  const [enviando, setEnviando] = useState(false);

  if (sessao.status === "autorizado" || sessao.status === "sem-permissao") return <Navigate to="/painel-coordenacao" replace />;

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    setErro("");
    setInfo("");
    if (!usuario.trim() || !senha) {
      setErro("Informe usuário e senha.");
      return;
    }
    setEnviando(true);
    try {
      await entrar(usuario, senha);
    } catch (e) {
      setErro((e as Error).message);
    } finally {
      setEnviando(false);
    }
  };

  const esqueci = async () => {
    setErro("");
    setInfo("");
    try {
      await redefinirSenha(usuario);
      setInfo("Enviamos um link para redefinir a senha nesse e-mail.");
    } catch (e) {
      setErro((e as Error).message);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[radial-gradient(ellipse_at_top,_#F2EDD4,_#f6f4ec_60%)] px-4">
      <form onSubmit={(e) => void enviar(e)} className="w-full max-w-sm rounded-3xl border-t-4 border-[#D4AF37] bg-white p-6 shadow-xl sm:p-8" noValidate>
        <span className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F2EDD4] text-[#535043]">
          <LockKeyhole size={26} />
        </span>
        <h1 className="text-center font-playfair text-2xl font-bold text-[#535043]">Área dos Mestres</h1>
        <p className="mb-6 mt-1 text-center text-sm text-gray-500">Coordenação dos Coroinhas</p>

        <label className="mb-1 block text-sm font-semibold text-gray-600" htmlFor="usuario">
          Usuário ou e-mail
        </label>
        <input
          id="usuario"
          autoComplete="username"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          placeholder="ex.: kauan"
          className="mb-4 min-h-[48px] w-full rounded-xl border border-gray-200 px-4 text-base text-gray-700 focus:border-transparent focus:outline-none focus:ring-2 focus:ring-[#D4AF37]"
          value={usuario}
          onChange={(e) => setUsuario(e.target.value)}
        />

        <label className="mb-1 block text-sm font-semibold text-gray-600" htmlFor="senha">
          Senha
        </label>
        <div className="relative">
          <input
            id="senha"
            type={ver ? "text" : "password"}
            autoComplete="current-password"
            className="min-h-[48px] w-full rounded-xl border border-gray-200 px-4 pr-12 text-base text-gray-700 focus:border-transparent focus:outline-none focus:ring-2 focus:ring-[#D4AF37]"
            value={senha}
            onChange={(e) => setSenha(e.target.value)}
          />
          <button type="button" onClick={() => setVer((v) => !v)} className="absolute right-1 top-1 flex h-10 w-10 items-center justify-center text-gray-400" aria-label={ver ? "Esconder senha" : "Mostrar senha"}>
            {ver ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        </div>

        {erro && (
          <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">
            {erro}
          </p>
        )}
        {info && <p className="mt-3 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{info}</p>}

        <button
          type="submit"
          disabled={enviando || sessao.status === "carregando"}
          className="mt-6 flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-[#535043] font-bold text-white shadow-md transition hover:bg-[#3d3a31] active:scale-[0.98] disabled:opacity-60"
        >
          {enviando && <Loader2 size={18} className="animate-spin" />} Entrar
        </button>
        <button type="button" onClick={() => void esqueci()} className="mt-3 w-full text-center text-sm text-gray-500 underline">
          Esqueci a senha
        </button>
        <Link to="/" className="mt-2 block text-center text-sm text-gray-500 underline">
          Voltar ao site
        </Link>
      </form>
    </div>
  );
};

export default LoginCoordenacao;
