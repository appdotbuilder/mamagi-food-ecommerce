import { useState } from 'react';
import CustomerApp from '@/components/CustomerApp';
import AdminApp from '@/components/AdminApp';
import './App.css';

type AppMode = 'customer' | 'admin';

function App() {
  const [mode, setMode] = useState<AppMode>('customer');

  if (mode === 'admin') {
    return <AdminApp onSwitchToCustomer={() => setMode('customer')} />;
  }

  return <CustomerApp onSwitchToAdmin={() => setMode('admin')} />;
}

export default App;