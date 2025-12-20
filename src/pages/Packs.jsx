import React, { useState, useEffect } from 'react';
import { collection, getDocs, doc, updateDoc, getDoc } from 'firebase/firestore';
import { firestore } from '../config/firebase';
import { useAuth } from '../contexts/AuthContext';
import { saveWarning } from '../services/warningService';
import { Search, Ban, CheckCircle, Eye, X } from 'lucide-react';
import Modal from '../components/Modal';
import StatusBadge from '../components/StatusBadge';
import '../styles/Packs.css';

const Packs = () => {
  const { currentUser } = useAuth();
  const [packs, setPacks] = useState([]);
  const [filteredPacks, setFilteredPacks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filter, setFilter] = useState('all');
  const [selectedPack, setSelectedPack] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [packToDelete, setPackToDelete] = useState(null);
  const [deleteReason, setDeleteReason] = useState('');

  useEffect(() => {
    loadPacks();
  }, []);

  useEffect(() => {
    filterPacks();
  }, [searchTerm, filter, packs]);

  const loadPacks = async () => {
    try {
      const packsSnapshot = await getDocs(collection(firestore, 'packs'));
      const packsData = packsSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setPacks(packsData);
    } catch (error) {
      console.error('Error loading packs:', error);
    } finally {
      setLoading(false);
    }
  };

  const filterPacks = () => {
    let filtered = packs;

    if (searchTerm) {
      filtered = filtered.filter(pack =>
        pack.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        pack.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        pack.creatorId?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    if (filter !== 'all') {
      filtered = filtered.filter(pack => {
        switch (filter) {
          case 'removed':
            return pack.removed === true;
          case 'active':
            return !pack.removed;
          default:
            return true;
        }
      });
    }

    setFilteredPacks(filtered);
  };

  const handleRemovePackClick = (pack) => {
    setPackToDelete(pack);
    setShowDeleteModal(true);
    setShowModal(false);
  };

  const confirmDeletePack = async () => {
    if (!packToDelete || !currentUser?.uid) return;

    const isOwnPack = packToDelete.creatorId === currentUser.uid;
    const isAdminDeletingOther = !isOwnPack;

    // Validate reason if admin is deleting another user's pack
    if (isAdminDeletingOther && (!deleteReason || deleteReason.trim().length < 10)) {
      alert('Por favor, forneça um motivo com pelo menos 10 caracteres');
      return;
    }

    try {
      // If admin is deleting another user's pack, save warning first
      if (isAdminDeletingOther) {
        try {
          // Get admin profile from Firestore
          let adminProfile = null;
          try {
            const adminDoc = await getDoc(doc(firestore, 'users', currentUser.uid));
            if (adminDoc.exists()) {
              adminProfile = adminDoc.data();
            } else {
              // Try admins collection as fallback
              const adminFallbackDoc = await getDoc(doc(firestore, 'admins', currentUser.uid));
              if (adminFallbackDoc.exists()) {
                adminProfile = adminFallbackDoc.data();
              }
            }
          } catch (profileError) {
            console.error('Error fetching admin profile:', profileError);
          }

          const adminData = {
            uid: currentUser.uid,
            name: adminProfile?.displayName || adminProfile?.name || currentUser.displayName || 'Administrador',
            username: adminProfile?.username || '',
            displayName: adminProfile?.displayName || adminProfile?.name || currentUser.displayName || 'Administrador'
          };

          // Get creator profile for pack data
          let creatorProfile = null;
          try {
            const creatorDoc = await getDoc(doc(firestore, 'users', packToDelete.creatorId));
            if (creatorDoc.exists()) {
              creatorProfile = creatorDoc.data();
            }
          } catch (creatorError) {
            console.error('Error fetching creator profile:', creatorError);
          }

          const packDataWithProfile = {
            ...packToDelete,
            creatorName: creatorProfile?.displayName || creatorProfile?.name || '',
            creatorUsername: creatorProfile?.username || '',
            creatorPhotoURL: creatorProfile?.photoURL || creatorProfile?.photoUrl || ''
          };

          await saveWarning(
            packToDelete.creatorId,
            packDataWithProfile,
            deleteReason.trim(),
            adminData,
            'pack'
          );
        } catch (warningError) {
          console.error('Error saving warning:', warningError);
          // Continue with deletion even if warning fails
        }
      }

      // Update pack in Firestore
      await updateDoc(doc(firestore, 'packs', packToDelete.id), {
        removed: true,
        removedAt: new Date(),
        removedBy: currentUser.uid,
        removalReason: isAdminDeletingOther ? deleteReason.trim() : (deleteReason.trim() || 'Removido pelo criador')
      });

      alert(isAdminDeletingOther ? 'Pack removido com sucesso (admin)' : 'Pack removido com sucesso');
      loadPacks();
      setShowDeleteModal(false);
      setPackToDelete(null);
      setDeleteReason('');
    } catch (error) {
      console.error('Error removing pack:', error);
      alert('Falha ao remover o pack');
    }
  };

  const cancelDeletePack = () => {
    setShowDeleteModal(false);
    setPackToDelete(null);
    setDeleteReason('');
  };

  const handleRestorePack = async (packId) => {
    try {
      await updateDoc(doc(firestore, 'packs', packId), {
        removed: false,
        removedAt: null,
        removedBy: null,
        removalReason: null,
        restoredAt: new Date()
      });
      alert('Pack restaurado com sucesso');
      loadPacks();
      setShowModal(false);
    } catch (error) {
      console.error('Error restoring pack:', error);
      alert('Falha ao restaurar o pack');
    }
  };

  const formatDate = (timestamp) => {
    if (!timestamp) return 'N/A';
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    return date.toLocaleDateString('pt-BR');
  };

  return (
    <div className="packs-page">
      <div className="page-header">
        <h1>Moderação de Conteúdo de Packs</h1>
      </div>

      <div className="filters-bar">
        <div className="search-box">
          <Search size={20} />
          <input
            type="text"
            placeholder="Pesquise por título, descrição ou criador...."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <select value={filter} onChange={(e) => setFilter(e.target.value)}>
          <option value="all">Todos os Packs</option>
          <option value="active">Ativos</option>
          <option value="removed">Removidos</option>
        </select>
      </div>

      {loading ? (
        <div className="loading">Carregando packs...</div>
      ) : (
        <div className="packs-grid">
          {filteredPacks.length === 0 ? (
            <div className="no-data">Nenhum pack encontrado</div>
          ) : (
            filteredPacks.map(pack => (
              <div key={pack.id} className="pack-card">
                {pack.preview && (
                  <div className="pack-preview">
                    <img src={pack.preview} alt={pack.title} />
                  </div>
                )}
                <div className="pack-content">
                  <h3>{pack.title}</h3>
                  <p className="pack-description">{pack.description}</p>
                  <div className="pack-info">
                    <span>Preço: {pack.price} VP</span>
                    <span>Criado: {formatDate(pack.createdAt)}</span>
                  </div>
                  {pack.removed && (
                    <div className="removal-notice">
                      <StatusBadge status="removed" type="pack" />
                      <p><strong>Motivo:</strong> {pack.removalReason}</p>
                    </div>
                  )}
                  <button
                    className="btn-primary"
                    onClick={() => {
                      setSelectedPack(pack);
                      setShowModal(true);
                    }}
                  >
                    <Eye size={16} />
                    Revisar Pack
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {showModal && selectedPack && (
        <Modal onClose={() => setShowModal(false)} title="Pack Details">
          <div className="pack-details">
            <h3>{selectedPack.title}</h3>
            <p>{selectedPack.description}</p>

            <div className="detail-row">
              <strong>ID do Criador:</strong> {selectedPack.creatorId}
            </div>
            <div className="detail-row">
              <strong>Preço:</strong> {selectedPack.price} VP
            </div>
            <div className="detail-row">
              <strong>Criado:</strong> {formatDate(selectedPack.createdAt)}
            </div>
            <div className="detail-row">
              <strong>Status:</strong>{' '}
              <StatusBadge
                status={selectedPack.removed ? 'removed' : 'active'}
                type="pack"
              />
            </div>

            {selectedPack.removed && (
              <div className="detail-row">
                <strong>Motivo da Remoção:</strong> {selectedPack.removalReason}
              </div>
            )}

            <div className="modal-actions">
              {selectedPack.removed ? (
                <button
                  className="btn-success"
                  onClick={() => handleRestorePack(selectedPack.id)}
                >
                  <CheckCircle size={16} />
                  Restaurar Pack
                </button>
              ) : (
                <button
                  className="btn-danger"
                  onClick={() => handleRemovePackClick(selectedPack)}
                >
                  <Ban size={16} />
                  Remover Pack
                </button>
              )}
            </div>
          </div>
        </Modal>
      )}

      {showDeleteModal && packToDelete && (() => {
        const isOwnPack = packToDelete.creatorId === currentUser?.uid;
        const isAdminDeletingOther = !isOwnPack;
        
        return (
          <div className="modal-overlay">
            <div className="modal-content delete-modal">
              <div className="modal-header">
                <h3>{isAdminDeletingOther ? 'Confirmar Exclusão (Admin)' : 'Confirmar Exclusão'}</h3>
                <button className="modal-close" onClick={cancelDeletePack}>
                  <X size={20} />
                </button>
              </div>
              <div className="modal-body">
                <p>{isAdminDeletingOther ? 'Tem certeza que deseja deletar este pack como administrador?' : 'Tem certeza que deseja deletar este pack?'}</p>
                {packToDelete?.title && (
                  <div className="post-preview">
                    <p>"{packToDelete.title}{packToDelete.description ? ' - ' + packToDelete.description.substring(0, 80) : ''}{packToDelete.description && packToDelete.description.length > 80 ? '...' : ''}"</p>
                  </div>
                )}
                {isAdminDeletingOther && (
                  <>
                    <p className="warning-text admin-warning">
                      Você está deletando o pack de outro usuário como administrador. O usuário será notificado.
                    </p>
                    <div className="delete-reason-field">
                      <label htmlFor="delete-reason">
                        Motivo da exclusão <span style={{ color: '#ff6b6b' }}>*</span>
                      </label>
                      <textarea
                        id="delete-reason"
                        value={deleteReason}
                        onChange={(e) => setDeleteReason(e.target.value)}
                        placeholder="Digite o motivo da exclusão (mínimo 10 caracteres)..."
                        rows={4}
                        required
                      />
                      {deleteReason && deleteReason.trim().length < 10 && (
                        <p style={{ color: '#ff6b6b', fontSize: '0.875rem', marginTop: '0.5rem' }}>
                          O motivo deve ter pelo menos 10 caracteres
                        </p>
                      )}
                    </div>
                  </>
                )}
                {!isAdminDeletingOther && (
                  <div className="delete-reason-field">
                    <label htmlFor="delete-reason-own">
                      Motivo da exclusão (opcional)
                    </label>
                    <textarea
                      id="delete-reason-own"
                      value={deleteReason}
                      onChange={(e) => setDeleteReason(e.target.value)}
                      placeholder="Digite o motivo da exclusão (opcional)..."
                      rows={4}
                    />
                  </div>
                )}
                <p className="warning-text">Esta ação não pode ser desfeita.</p>
              </div>
              <div className="modal-footer">
                <button className="btn-cancel" onClick={cancelDeletePack}>
                  Cancelar
                </button>
                <button className="btn-delete" onClick={confirmDeletePack}>
                  <Ban size={16} />
                  Deletar
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
};

export default Packs;
