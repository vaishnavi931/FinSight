#!/bin/bash
mkdir -p src/components src/pages
touch src/components/Layout.jsx src/components/Sidebar.jsx src/components/Header.jsx

cat << 'INNER_EOF' > src/components/Layout.jsx
import React from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import Header from './Header';

export default function Layout() {
  return (
    <div className="app-container">
      <Sidebar />
      <div className="main-content">
        <Header />
        <div className="page-content">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
INNER_EOF

for page in Dashboard Documents UploadDocuments DocumentAnalysis ReviewValidation FinancialProfile ProcessingResult; do
  echo "import React from 'react'; export default function $page() { return <div>$page Page</div>; }" > src/pages/$page.jsx
done

echo "import React from 'react'; export default function Sidebar() { return <div className='sidebar'>Sidebar</div>; }" > src/components/Sidebar.jsx
echo "import React from 'react'; export default function Header() { return <div className='header'>Header</div>; }" > src/components/Header.jsx
