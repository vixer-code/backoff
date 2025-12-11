import React, { useState, useEffect } from 'react';
import { collection, getDocs, doc, updateDoc, query, where } from 'firebase/firestore';
import { firestore } from '../config/firebase';
import { Search, Ban, CheckCircle, Edit } from 'lucide-react';
import DataTable from '../components/DataTable';
import Modal from '../components/Modal';
import StatusBadge from '../components/StatusBadge';
import '../styles/Users.css';

const Users = () => {
  const [users, setUsers] = useState([]);
  const [filteredUsers, setFilteredUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filter, setFilter] = useState('all');
  const [selectedUser, setSelectedUser] = useState(null);
  const [showModal, setShowModal] = useState(false);

  useEffect(() => {
    loadUsers();
  }, []);

  useEffect(() => {
    filterUsers();
  }, [searchTerm, filter, users]);

  const loadUsers = async () => {
    try {
      const usersSnapshot = await getDocs(collection(firestore, 'users'));
      const usersData = usersSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setUsers(usersData);
      setFilteredUsers(usersData);
    } catch (error) {
      console.error('Error loading users:', error);
    } finally {
      setLoading(false);
    }
  };

  const filterUsers = () => {
    let filtered = users;

    if (searchTerm) {
      filtered = filtered.filter(user =>
        user.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        user.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        user.username?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    if (filter !== 'all') {
      filtered = filtered.filter(user => {
        switch (filter) {
          case 'suspended':
            return user.suspended === true;
          case 'active':
            return !user.suspended;
          case 'provider':
            return user.accountType === 'provider' || user.accountType === 'both';
          case 'client':
            return user.accountType === 'client' || user.accountType === 'both';
          case 'kyc-pending':
            return user.kycState === 'PENDING_REVIEW';
          case 'kyc-approved':
            return user.kycState === 'APPROVED';
          default:
            return true;
        }
      });
    }

    setFilteredUsers(filtered);
  };

  const handleSuspendUser = async (userId, suspend) => {
    try {
      await updateDoc(doc(firestore, 'users', userId), {
        suspended: suspend,
        suspendedAt: suspend ? new Date() : null
      });
      loadUsers();
      setShowModal(false);
    } catch (error) {
      console.error('Error updating user:', error);
      alert('Falha ao atualizar o usuário');
    }
  };

  const columns = [
    { key: 'name', label: 'Name' },
    { key: 'email', label: 'Email' },
    { key: 'accountType', label: 'Type' },
    {
      key: 'kycState',
      label: 'KYC Status',
      render: (value) => <StatusBadge status={value || 'PENDING_UPLOAD'} type="kyc" />
    },
    {
      key: 'suspended',
      label: 'Status',
      render: (value) => (
        <StatusBadge status={value ? 'suspended' : 'active'} type="account" />
      )
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (_, user) => (
        <div className="action-buttons">
          <button
            className="btn-icon"
            onClick={() => {
              setSelectedUser(user);
              setShowModal(true);
            }}
            title="View Details"
          >
            <Edit size={16} />
          </button>
        </div>
      )
    }
  ];

  return (
    <div className="users-page">
      <div className="page-header">
        <h1>Gerenciamento de Usuários</h1>
      </div>

      <div className="filters-bar">
        <div className="search-box">
          <Search size={20} />
          <input
            type="text"
            placeholder="Pesquise por nome, e-mail ou nome de usuário..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <select value={filter} onChange={(e) => setFilter(e.target.value)}>
          <option value="all">Todos os Usuários</option>
          <option value="active">Ativos</option>
          <option value="suspended">Suspensos</option>
          <option value="provider">Criadores</option>
          <option value="client">Clientes</option>
          <option value="kyc-pending">KYC Pendente</option>
          <option value="kyc-approved">KYC Aprovado</option>
        </select>
      </div>

      {loading ? (
        <div className="loading">Carregando usuários...</div>
      ) : (
        <DataTable
          data={filteredUsers}
          columns={columns}
          emptyMessage="No users found"
        />
      )}

      {showModal && selectedUser && (
        <Modal onClose={() => setShowModal(false)} title="User Details">
          <div className="user-details">
            <div className="detail-row">
              <strong>Nome:</strong> {selectedUser.name}
            </div>
            <div className="detail-row">
              <strong>Email:</strong> {selectedUser.email}
            </div>
            <div className="detail-row">
              <strong>Usuário:</strong> {selectedUser.username || 'N/A'}
            </div>
            <div className="detail-row">
              <strong>Tipo de Conta:</strong> {selectedUser.accountType}
            </div>
            <div className="detail-row">
              <strong>Status KYC:</strong>{' '}
              <StatusBadge status={selectedUser.kycState || 'PENDING_UPLOAD'} type="kyc" />
            </div>
            <div className="detail-row">
              <strong>Status:</strong>{' '}
              <StatusBadge
                status={selectedUser.suspended ? 'suspended' : 'active'}
                type="account"
              />
            </div>

            <div className="modal-actions">
              {selectedUser.suspended ? (
                <button
                  className="btn-success"
                  onClick={() => handleSuspendUser(selectedUser.id, false)}
                >
                  <CheckCircle size={16} />
                  Ativar Usuário
                </button>
              ) : (
                <button
                  className="btn-danger"
                  onClick={() => handleSuspendUser(selectedUser.id, true)}
                >
                  <Ban size={16} />
                  Suspender Usuário
                </button>
              )}
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};

export default Users;
