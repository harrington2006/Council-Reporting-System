type Page = 'home' | 'about' | 'contact' | 'reporting' | 'proposals' | 'search';

type NavbarProps = {
  currentPage: Page;
  setCurrentPage: (page: Page) => void;
};

export default function Navbar({ setCurrentPage }: NavbarProps) {
  return (
    <nav className="navbar">
      <button className="nav-btn" onClick={() => setCurrentPage('home')}>Home</button>
      <button className="nav-btn" onClick={() => setCurrentPage('search')}>Search</button>
      <button className="nav-btn" onClick={() => setCurrentPage('reporting')}>Report</button>
      <button className="nav-btn" onClick={() => setCurrentPage('proposals')}>Proposals</button>
      <button className="nav-btn" onClick={() => setCurrentPage('about')}>About</button>
      <button className="nav-btn" onClick={() => setCurrentPage('contact')}>Contact</button>
    </nav>
  );
}

