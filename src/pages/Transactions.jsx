import React, { useState, useEffect } from 'react';
import { collection, getDocs, doc, updateDoc, query, orderBy, limit } from 'firebase/firestore';
import { firestore } from '../config/firebase';
import { Search, CheckCircle, XCircle } from 'lucide-react';
import DataTable from '../components/DataTable';
import Modal from '../components/Modal';
import StatusBadge from '../components/StatusBadge';
import '../styles/Transactions.css';

const Transactions = () => {
  const [transactions, setTransactions] = useState([]);
  const [filteredTransactions, setFilteredTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filter, setFilter] = useState('all');
  const [selectedTransaction, setSelectedTransaction] = useState(null);
  const [showModal, setShowModal] = useState(false);

  useEffect(() => {
    loadTransactions();
  }, []);

  useEffect(() => {
    filterTransactions();
  }, [searchTerm, filter, transactions]);

  const loadTransactions = async () => {
    try {
      const transactionsQuery = query(
        collection(firestore, 'transactions'),
        orderBy('createdAt', 'desc'),
        limit(500)
      );
      const snapshot = await getDocs(transactionsQuery);
      const transactionsData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setTransactions(transactionsData);
    } catch (error) {
      console.error('Error loading transactions:', error);
    } finally {
      setLoading(false);
    }
  };

  const filterTransactions = () => {
    let filtered = transactions;

    if (searchTerm) {
      filtered = filtered.filter(transaction =>
        transaction.userId?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        transaction.id?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    if (filter !== 'all') {
      filtered = filtered.filter(transaction => {
        switch (filter) {
          case 'pending':
            return transaction.status === 'pending';
          case 'completed':
            return transaction.status === 'completed';
          case 'withdrawal':
            return transaction.type === 'withdrawal';
          case 'deposit':
            return transaction.type === 'deposit';
          case 'purchase':
            return transaction.type === 'purchase';
          default:
            return true;
        }
      });
    }

    setFilteredTransactions(filtered);
  };

  const handleApprove = async (transactionId) => {
    try {
      await updateDoc(doc(firestore, 'transactions', transactionId), {
        status: 'approved',
        approvedAt: new Date(),
        approvedBy: 'admin'
      });
      alert('Transaction approved successfully');
      loadTransactions();
      setShowModal(false);
    } catch (error) {
      console.error('Error approving transaction:', error);
      alert('Failed to approve transaction');
    }
  };

  const handleDeny = async (transactionId) => {
    try {
      await updateDoc(doc(firestore, 'transactions', transactionId), {
        status: 'denied',
        deniedAt: new Date(),
        deniedBy: 'admin'
      });
      alert('Transaction denied');
      loadTransactions();
      setShowModal(false);
    } catch (error) {
      console.error('Error denying transaction:', error);
      alert('Failed to deny transaction');
    }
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

  const columns = [
    {
      key: 'createdAt',
      label: 'Date',
      render: (value) => formatDate(value)
    },
    { key: 'type', label: 'Type' },
    {
      key: 'amount',
      label: 'Amount',
      render: (value, row) => `${value} ${row.currency || 'VP'}`
    },
    {
      key: 'status',
      label: 'Status',
      render: (value) => <StatusBadge status={value} type="transaction" />
    },
    {
      key: 'userId',
      label: 'User ID',
      render: (value) => value?.substring(0, 12) + '...'
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (_, transaction) => (
        <button
          className="btn-view"
          onClick={() => {
            setSelectedTransaction(transaction);
            setShowModal(true);
          }}
        >
          Ver
        </button>
      )
    }
  ];

  return (
    <div className="transactions-page">
      <div className="page-header">
        <h1>Transações</h1>
      </div>

      <div className="filters-bar">
        <div className="search-box">
          <Search size={20} />
          <input
            type="text"
            placeholder="Pesquisar por ID de usuário ou ID de transação..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <select value={filter} onChange={(e) => setFilter(e.target.value)}>
          <option value="all">Todas as Transacções</option>
          <option value="pending">Pendente</option>
          <option value="completed">Concluídas</option>
          <option value="withdrawal">Saques</option>
          <option value="deposit">Depósitos</option>
          <option value="purchase">Compras</option>
        </select>
      </div>

      {loading ? (
        <div className="loading">Carregando transações...</div>
      ) : (
        <DataTable
          data={filteredTransactions}
          columns={columns}
          emptyMessage="No transactions found"
        />
      )}

      {showModal && selectedTransaction && (
        <Modal onClose={() => setShowModal(false)} title="Transaction Details">
          <div className="transaction-details">
            <div className="detail-row">
              <strong>ID:</strong> {selectedTransaction.id}
            </div>
            <div className="detail-row">
              <strong>Tipo:</strong> {selectedTransaction.type}
            </div>
            <div className="detail-row">
              <strong>Valor:</strong> {selectedTransaction.amount} {selectedTransaction.currency || 'VP'}
            </div>
            <div className="detail-row">
              <strong>Status:</strong>{' '}
              <StatusBadge status={selectedTransaction.status} type="transaction" />
            </div>
            <div className="detail-row">
              <strong>ID do Usuário:</strong> {selectedTransaction.userId}
            </div>
            <div className="detail-row">
              <strong>Descrição:</strong> {selectedTransaction.description || 'N/A'}
            </div>
            <div className="detail-row">
              <strong>Criada:</strong> {formatDate(selectedTransaction.createdAt)}
            </div>

            {selectedTransaction.type === 'withdrawal' && selectedTransaction.status === 'pending' && (
              <div className="modal-actions">
                <button
                  className="btn-success"
                  onClick={() => handleApprove(selectedTransaction.id)}
                >
                  <CheckCircle size={16} />
                  Aprovar Saque
                </button>
                <button
                  className="btn-danger"
                  onClick={() => handleDeny(selectedTransaction.id)}
                >
                  <XCircle size={16} />
                  Negar Saque
                </button>
              </div>
            )}
          </div>
        </Modal>
      )}
    </div>
  );
};

export default Transactions;
