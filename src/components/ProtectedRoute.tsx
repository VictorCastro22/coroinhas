import { Navigate } from "react-router-dom";

export const CHAVE_AUTH_COORDENACAO = "auth_coordenacao";

function autenticado(): boolean {
  try {
    return window.localStorage.getItem(CHAVE_AUTH_COORDENACAO) === "true";
  } catch {
    return false;
  }
}

const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) =>
  autenticado() ? <>{children}</> : <Navigate to="/login-coordenacao" replace />;

export default ProtectedRoute;
