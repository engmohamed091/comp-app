
import React from 'react';
import Header from './components/Header';
import ComparisonSection from './components/ComparisonSection';

function App() {
  return (
    <div className="min-h-screen font-sans text-slate-800 dark:text-slate-200">
      <Header />
      <main className="container mx-auto px-4 py-8">
        <ComparisonSection />
      </main>
      <footer className="text-center py-4 text-xs text-slate-500">
        <p>&copy; 2024 Offline File Comparator. All rights reserved.</p>
      </footer>
    </div>
  );
}

export default App;
