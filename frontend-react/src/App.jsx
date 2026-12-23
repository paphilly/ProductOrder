import { useState } from 'react';
import AppShell from './components/AppShell';
import LoginPage from './pages/LoginPage';
import OrderPlacementPage from './pages/OrderPlacementPage';
import GiftCardPage from './pages/GiftCardPage';
import AccountsPayablePage from './pages/AccountsPayablePage';
import StoreDashboardPage from './pages/StoreDashboardPage';
import VendorManagementPage from './pages/VendorManagementPage';
import PagePlaceholder from './pages/PagePlaceholder';

const pageDescriptions = {
  'Order Placement': 'Store/vendor selection, saved drafts, product catalog, inventory, vendor references, sales history, review and PDF order output.',
  'Gift Card': 'Gift card lookup, balance details and transaction history.',
  'Accounts Payable': 'Bills by location/vendor, filtering, bill detail and approval actions.',
  'Store Dashboard': 'Store selector and sales dashboard/chart.',
  'Vendor Management': 'Vendor selector, item catalog, category filtering, spreadsheet upload and item table.'
};

function readExistingUser() {
  if (localStorage.getItem('authenticated') !== 'true') return null;
  try {
    const info = JSON.parse(localStorage.getItem('userJson') || '{}');
    return { username: localStorage.getItem('loggedInUser') || '', userInfo: info, role: info.role };
  } catch {
    return null;
  }
}

export default function App() {
  const [user, setUser] = useState(readExistingUser);

  function signOut() {
    localStorage.clear();
    setUser(null);
  }

  if (!user) return <LoginPage onAuthenticated={setUser} />;

  const pages = Array.isArray(user.userInfo?.pages) ? user.userInfo.pages : ['Order Placement'];
  const allowedPages = [...new Set([...pages, 'Vendor Management'])];
  return (
    <AppShell user={user} allowedPages={allowedPages} onSignOut={signOut}>
      {(activePage) => {
        if (activePage === 'Order Placement') return <OrderPlacementPage />;
        if (activePage === 'Gift Card') return <GiftCardPage />;
        if (activePage === 'Accounts Payable') return <AccountsPayablePage user={user}/>;
        if (activePage === 'Store Dashboard') return <StoreDashboardPage />;
        if (activePage === 'Vendor Management') return <VendorManagementPage />;
        return <PagePlaceholder title={activePage} description={pageDescriptions[activePage] || 'This screen is queued for migration.'} />;
      }}
    </AppShell>
  );
}
