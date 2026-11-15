import { FaFacebookF, FaInstagram, FaYoutube } from 'react-icons/fa';

const Footer: React.FC = () => {
  return (
    <footer className="bg-[#3677A2] text-white py-6">
      <div className="container mx-auto flex flex-col md:flex-row items-center justify-between px-4">
        <div className="text-center md:text-left">
          <p className="font-playfair text-sm font-bold uppercase tracking-widest">Paróquia Nossa Senhora da Penha</p>
          <p className="text-xs text-white/80">Centro • Maranguape - Ceará</p>
          <p className="mt-2 text-xs text-white/70">
            &copy; {new Date().getFullYear()} Todos os direitos reservados.
          </p>
        </div>
        <div className="flex gap-1 mt-3 md:mt-0">
          <a
            href="https://www.instagram.com/coroinhas_pnsp/"
            className="flex h-11 w-11 items-center justify-center text-white/80 hover:text-white transition-colors"
            aria-label="Instagram"
            target="_blank"
            rel="noopener noreferrer"
          >
            <FaInstagram className="w-6 h-6" />
          </a>

          <a
            href="https://www.instagram.com/senhoradapenha_mpe/"
            className="flex h-11 w-11 items-center justify-center text-white/80 hover:text-white transition-colors"
            aria-label="Instagram Paróquia"
            target="_blank"
            rel="noopener noreferrer"
          >
            <FaInstagram className="w-6 h-6" />
          </a>

          <a
            href="https://www.facebook.com/senhoradapenhampe/"
            className="flex h-11 w-11 items-center justify-center text-white/80 hover:text-white transition-colors"
            aria-label="Facebook Paróquia"
            target="_blank"
            rel="noopener noreferrer"
          >
            <FaFacebookF className="w-6 h-6" />
          </a>

          <a
            href="https://www.youtube.com/c/senhoradapenhatv"
            className="flex h-11 w-11 items-center justify-center text-white/80 hover:text-white transition-colors"
            aria-label="YouTube Paróquia"
            target="_blank"
            rel="noopener noreferrer"
          >
            <FaYoutube className="w-6 h-6" />
          </a>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
