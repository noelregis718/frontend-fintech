import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Layout from './Layout';

// Import all pages
import Dashboard from './Pages/Dashboard';
import Chat from './Pages/Chat';
import Goals from './Pages/Goals';
import SmartSavingsBuckets from './Pages/SmartSavingsBuckets';
import CashFlow from './Pages/CashFlow';
import Bills from './Pages/Bills';
import Marketplace from './Pages/Marketplace';
import Receipts from './Pages/Receipts';
import Taxes from './Pages/Taxes';
import Transactions from './Pages/Transactions';

// Import CSS
import './index.css';

function App() {
  return (
    <Router>
      <Layout>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/chat" element={<Chat />} />
          <Route path="/goals" element={<Goals />} />
          <Route path="/smart-savings-buckets" element={<SmartSavingsBuckets />} />
          <Route path="/cashflow" element={<CashFlow />} />
          <Route path="/bills" element={<Bills />} />
          <Route path="/marketplace" element={<Marketplace />} />
          <Route path="/receipts" element={<Receipts />} />
          <Route path="/taxes" element={<Taxes />} />
          <Route path="/transactions" element={<Transactions />} />
        </Routes>
      </Layout>
    </Router>
  );
}

export default App;
