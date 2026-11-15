import { Outlet } from "react-router-dom";
import Footer from "./Footer";
import Navbar from "./Navbar";
import CapaComLogo from "./CapaComLogo";
import BottomNav from "./BottomNav";
import AvisoOffline from "./AvisoOffline";

const Layout: React.FC = () => {
  return (
    <div className="pb-bottom-nav flex min-h-screen flex-col bg-gray-50 md:pb-0">
      <CapaComLogo />
      <Navbar />
      <AvisoOffline />
      <main className="flex-grow">
        <Outlet />
      </main>
      <Footer />
      <BottomNav />
    </div>
  );
};

export default Layout;
