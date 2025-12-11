import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { collection, query, where, getDocs, onSnapshot, orderBy, limit } from 'firebase/firestore';
import { firestore } from '../config/firebase';
import { Users, FileCheck, CreditCard, Package, MessageSquare, TrendingUp } from 'lucide-react';
import '../styles/Dashboard.css';

const Dashboard = () => {
  const [stats, setStats] = useState({
    totalUsers: 0,
    pendingKYC: 0,
    openTickets: 0,
    totalPacks: 0,
    pendingTransactions: 0,
    totalRevenue: 0
  });
  const [recentTransactions, setRecentTransactions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      // Total users
      const usersSnapshot = await getDocs(collection(firestore, 'users'));
      const totalUsers = usersSnapshot.size;

      // Pending KYC
      const kycQuery = query(
        collection(firestore, 'users'),
        where('kycState', '==', 'PENDING_REVIEW')
      );
      const kycSnapshot = await getDocs(kycQuery);
      const pendingKYC = kycSnapshot.size;

      // Open support tickets
      const ticketsQuery = query(
        collection(firestore, 'supportTickets'),
        where('status', '==', 'open')
      );
      const ticketsSnapshot = await getDocs(ticketsQuery);
      const openTickets = ticketsSnapshot.size;

      // Total packs
      const packsSnapshot = await getDocs(collection(firestore, 'packs'));
      const totalPacks = packsSnapshot.size;

      // Recent transactions
      const transactionsQuery = query(
        collection(firestore, 'transactions'),
        orderBy('createdAt', 'desc'),
        limit(10)
      );
      const transactionsSnapshot = await getDocs(transactionsQuery);
      const transactions = transactionsSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setRecentTransactions(transactions);

      // Calculate revenue (sum of deposit transactions)
      let totalRevenue = 0;
      const revenueQuery = query(
        collection(firestore, 'transactions'),
        where('type', '==', 'deposit')
      );
      const revenueSnapshot = await getDocs(revenueQuery);
      revenueSnapshot.forEach(doc => {
        const data = doc.data();
        totalRevenue += data.amount || 0;
      });

      setStats({
        totalUsers,
        pendingKYC,
        openTickets,
        totalPacks,
        pendingTransactions: transactions.filter(t => t.status === 'pending').length,
        totalRevenue
      });
    } catch (error) {
      console.error('Error loading dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(amount);
  };

  const formatDate = (timestamp) => {
    if (!timestamp) return 'N/A';
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    return date.toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (loading) {
    return <div className="loading">Carregando dashboard...</div>;
  }

  return (
    <div className="dashboard">
      <h1>Dashboard</h1>

      <div className="stats-grid">
        <Link to="/users" className="stat-card">
          <div className="stat-icon users">
            <Users size={24} />
          </div>
          <div className="stat-content">
            <h3>Usuários Totais</h3>
            <p className="stat-number">{stats.totalUsers}</p>
          </div>
        </Link>

        <Link to="/kyc" className="stat-card">
          <div className="stat-icon kyc">
            <FileCheck size={24} />
          </div>
          <div className="stat-content">
            <h3>KYC Pendente</h3>
            <p className="stat-number">{stats.pendingKYC}</p>
          </div>
        </Link>

        <Link to="/transactions" className="stat-card">
          <div className="stat-icon transactions">
            <CreditCard size={24} />
          </div>
          <div className="stat-content">
            <h3>Saques Pendentes</h3>
            <p className="stat-number">{stats.pendingTransactions}</p>
          </div>
        </Link>

        <Link to="/packs" className="stat-card">
          <div className="stat-icon packs">
            <Package size={24} />
          </div>
          <div className="stat-content">
            <h3>Packs Totais</h3>
            <p className="stat-number">{stats.totalPacks}</p>
          </div>
        </Link>

        <Link to="/support" className="stat-card">
          <div className="stat-icon support">
            <MessageSquare size={24} />
          </div>
          <div className="stat-content">
            <h3>Tickets Abertos</h3>
            <p className="stat-number">{stats.openTickets}</p>
          </div>
        </Link>

        <div className="stat-card revenue">
          <div className="stat-icon">
            <TrendingUp size={24} />
          </div>
          <div className="stat-content">
            <h3>Lucro Total</h3>
            <p className="stat-number">{formatCurrency(stats.totalRevenue)}</p>
          </div>
        </div>
      </div>

      <div className="recent-transactions">
        <h2>Transações Recentes</h2>
        {recentTransactions.length === 0 ? (
          <p className="no-data">Sem transações recentes</p>
        ) : (
          <div className="transactions-table">
            <table>
              <thead>
                <tr>
                  <th>Data</th>
                  <th>Tipo</th>
                  <th>Valor</th>
                  <th>Status</th>
                  <th>ID do Usuário</th>
                </tr>
              </thead>
              <tbody>
                {recentTransactions.map(transaction => (
                  <tr key={transaction.id}>
                    <td>{formatDate(transaction.createdAt)}</td>
                    <td className="transaction-type">{transaction.type}</td>
                    <td>{transaction.amount} {transaction.currency || 'VP'}</td>
                    <td>
                      <span className={`status-badge ${transaction.status}`}>
                        {transaction.status}
                      </span>
                    </td>
                    <td className="user-id">{transaction.userId?.substring(0, 8)}...</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;
