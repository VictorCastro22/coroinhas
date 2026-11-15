/** Capa compacta no celular (não rouba a tela) e completa a partir de tablets. */
const CapaComLogo: React.FC = () => {
  return (
    <section className="relative flex h-[104px] w-full items-center justify-center sm:h-[221px]">
      <div
        className="absolute inset-0"
        style={{ backgroundImage: "url('/capa.png')", backgroundSize: "cover", backgroundPosition: "center" }}
      />
      <div className="absolute inset-0 bg-black/40" />
      <div className="relative z-10 flex items-center gap-3 text-[#F1DA93] sm:flex-col sm:gap-0">
        <img src="/logo.png" alt="Logo da Paróquia" className="h-16 w-16 object-contain sm:mb-2 sm:h-36 sm:w-36" />
        <div className="text-left sm:text-center">
          <p className="font-playfair text-sm font-medium uppercase leading-tight sm:text-base">Paróquia de</p>
          <h1 className="font-playfair text-xl font-bold uppercase leading-none sm:text-[1.4rem]">Maranguape</h1>
        </div>
      </div>
    </section>
  );
};

export default CapaComLogo;
