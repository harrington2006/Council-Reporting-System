import { useState } from 'react';
import Navbar from './NavBar.tsx';
import Reporting from './ReportPage.tsx';
import Proposals from './proposals.tsx';
import SearchPage from './SearchPage.tsx';

type Page = 'home' | 'about' | 'contact' | 'reporting' | 'proposals' | 'search';

export default function App() {
  const [currentPage, setCurrentPage] = useState<Page>('home');

  return (
    <div>
      <Navbar currentPage={currentPage} setCurrentPage={setCurrentPage} />
      <main style={{ padding: '20px' }}>
        {currentPage === 'home' && <h1>Welcome</h1>}
        {currentPage === 'about' && <h1>About</h1>}
        {currentPage === 'contact' && <h1>Contact</h1>}
        {currentPage === 'reporting' && <Reporting />}
        {currentPage === 'proposals' && <Proposals />}
        {currentPage === 'search' && <SearchPage />}
      </main>
    </div>
  );
}