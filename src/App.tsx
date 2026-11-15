import { lazy, Suspense } from "react";
import { BrowserRouter as Router, Navigate, Route, Routes } from "react-router-dom";
import Layout from "./components/Layout";
import ProtectedRoute from "./components/ProtectedRoute";
import TelaInicial from "./pages/TelaInicial";
import CalendarioMissas from "./features/missas/CalendarioMissas";
import CalendarConfissoes from "./features/confissoes/CalendarConfissoes";
import EscalaFixa from "./features/escala/EscalaFixa";
import NaoEncontrada from "./pages/NaoEncontrada";

// Telas menos acessadas: carregadas sob demanda (o service worker também as guarda para uso offline).
const NoticiaDetalhe = lazy(() => import("./features/noticias/NoticiaDetalhe"));
const CoroinhasPage = lazy(() => import("./pages/CoroinhasPage"));
const LoginCoordenacao = lazy(() => import("./pages/coord/LoginCoordenacao"));
const PainelCoordenacao = lazy(() => import("./pages/coord/PainelCoordenacao"));

const Carregando = () => <div className="py-16 text-center text-sm text-gray-400">Carregando…</div>;

const App: React.FC = () => {
  return (
    <Router>
      <Suspense fallback={<Carregando />}>
        <Routes>
          <Route element={<Layout />}>
            <Route path="/" element={<TelaInicial />} />
            <Route path="/calendario-missas" element={<CalendarioMissas />} />
            <Route path="/calendario-confissoes" element={<CalendarConfissoes />} />
            <Route path="/escala-fixa" element={<EscalaFixa />} />
            <Route path="/coroinhas" element={<CoroinhasPage />} />
            <Route path="/noticias/:id" element={<NoticiaDetalhe />} />
            <Route path="*" element={<NaoEncontrada />} />
          </Route>

          <Route path="/login-coordenacao" element={<LoginCoordenacao />} />
          <Route
            path="/painel-coordenacao"
            element={
              <ProtectedRoute>
                <PainelCoordenacao />
              </ProtectedRoute>
            }
          />

          {/* Endereços antigos (montagem manual da escala, já descontinuada) */}
          <Route path="/login" element={<Navigate to="/login-coordenacao" replace />} />
          <Route path="/mestres" element={<Navigate to="/login-coordenacao" replace />} />
          <Route path="/criar-escala" element={<Navigate to="/escala-fixa" replace />} />
        </Routes>
      </Suspense>
    </Router>
  );
};

export default App;
