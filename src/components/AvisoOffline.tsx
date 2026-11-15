import { useEffect, useState } from "react";
import { WifiOff } from "lucide-react";

const AvisoOffline: React.FC = () => {
  const [online, setOnline] = useState(() => navigator.onLine);

  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    return () => {
      window.removeEventListener("online", on);
      window.removeEventListener("offline", off);
    };
  }, []);

  if (online) return null;
  return (
    <div role="status" className="flex items-center justify-center gap-2 bg-amber-100 px-4 py-2 text-center text-xs font-medium text-amber-900">
      <WifiOff size={14} aria-hidden /> Sem internet — mostrando os últimos horários salvos no aparelho.
    </div>
  );
};

export default AvisoOffline;
