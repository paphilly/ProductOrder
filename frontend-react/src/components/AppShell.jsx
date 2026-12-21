import AccountDialog from './AccountDialog';
import { useState } from 'react';

const NAV_LABELS = {
  'Order Placement': 'Order Placement',
  'Product Management': 'Product Management',
  'Gift Card': 'Gift Card',
  'Accounts Payable': 'Accounts Payable',
  'Store Dashboard': 'Store Dashboard',
  'Vendor Management': 'Vendor Management'
};

export default function AppShell({ user, allowedPages, onSignOut, children }) {
  const [activePage, setActivePage] = useState(allowedPages.find(page=>page!=="Product Management") || 'Order Placement');
  const [dialog, setDialog] = useState(false);
  const pages = allowedPages.filter((page) => NAV_LABELS[page]);

  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="brand" href="#home" aria-label="Konark home" onClick={(e) => {e.preventDefault(); setActivePage(pages.find(page=>page!=="Product Management"))}}>
          <img src="/brand/konark_logo.png" alt="Konark Grocers — One Stop Shop" />
        </a>
        <nav className="main-nav" aria-label="Main navigation">
          {pages.map((page) => (
            <button key={page} disabled={page==="Product Management"} title={page==="Product Management"?"Unavailable in the current application":undefined} className={activePage === page ? 'nav-button active' : 'nav-button'} onClick={() => setActivePage(page)}>
              {NAV_LABELS[page]}
            </button>
          ))}
        </nav>
        <details className="user-menu"><summary>
          <span>{user?.username || 'User'}<b>{[user.userInfo?.firstname,user.userInfo?.lastname].map(n=>n?.[0]).join('').toUpperCase()}</b> ▾</span></summary><div className="menu-items" onClick={e=>e.currentTarget.parentElement.open=false}>

          {(user.userInfo?.role || user.role)?.toLowerCase() === 'admin' && <button className="text-button" onClick={() => setDialog("admin")}>User Administration</button>}
          <button className="text-button" onClick={()=>setDialog("help")}>Help</button>
          <button className="text-button" onClick={onSignOut}>Sign Out</button>
        </div></details>
      </header>
      <main className="page-content" data-page={activePage}>
        {children(activePage)}
      </main>
      <footer className="app-footer">Copyright © 2026 Konark. All rights reserved.</footer>
      {dialog && <AccountDialog kind={dialog} info={user.userInfo} close={()=>setDialog(null)}/> }
    </div>
  );
}
