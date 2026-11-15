import ProximasMissas from "../features/missas/ProximasMissas";
import ProximaConfissao from "../features/confissoes/ProximaConfissao";

const TelaInicial: React.FC = () => {
  return (
    <div className="bg-gray-50">
      <section className="bg-gradient-to-b from-gray-50 to-white py-6">
        <div className="mx-auto max-w-6xl">
          <h2 className="mb-4 text-center font-playfair text-2xl font-bold uppercase tracking-widest text-[#535043]">
            Celebrações
          </h2>
          <ProximasMissas />
        </div>
      </section>

      <div className="mx-auto max-w-4xl px-6 py-2">
        <hr className="border-gray-200" />
      </div>

      <section className="pb-12 pt-4">
        <div className="mx-auto max-w-6xl">
          <ProximaConfissao />
        </div>
      </section>
    </div>
  );
};

export default TelaInicial;
