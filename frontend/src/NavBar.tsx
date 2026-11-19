type Page = 'home' | 'about' | 'contact' | 'reporting';

type NavbarProps = {
  currentPage: Page;
  setCurrentPage: (page: Page) => void;
};

export default function Navbar({ currentPage, setCurrentPage }: NavbarProps) {
  return (
    <nav>
      <button onClick={() => setCurrentPage('home')}>Home</button>
      <button onClick={() => setCurrentPage('about')}>About</button>
      <button onClick={() => setCurrentPage('contact')}>Contact</button>
      <button onClick={() => setCurrentPage('reporting')}>Reporting</button>
    </nav>
  );
}

