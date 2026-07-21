import { useState } from 'react';
import { Toaster } from 'react-hot-toast';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import NewOrder from './pages/NewOrder';
import Products from './pages/Products';
import Employees from './pages/Employees';
import Orders from './pages/Orders';
import PriceTable from './pages/PriceTable';
import type { TabName } from './types';

export default function App() {
  const [activeTab, setActiveTab] = useState<TabName>('dashboard');

  const renderPage = () => {
    switch (activeTab) {
      case 'dashboard':
        return <Dashboard />;
      case 'new-order':
        return <NewOrder />;
      case 'products':
        return <Products />;
      case 'employees':
        return <Employees />;
      case 'orders':
        return <Orders />;
      case 'prices':
        return <PriceTable />;
    }
  };

  return (
    <>
      <Toaster
        position="top-center"
        toastOptions={{
          duration: 3000,
          style: {
            borderRadius: '12px',
            background: '#1f2937',
            color: '#fff',
            fontSize: '14px',
          },
        }}
      />
      <Layout activeTab={activeTab} onTabChange={setActiveTab}>
        {renderPage()}
      </Layout>
    </>
  );
}
