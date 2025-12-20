import React, { useState, useEffect } from 'react';
import { collection, getDocs, doc, updateDoc } from 'firebase/firestore';
import { firestore } from '../config/firebase';
import { Search, Ban, CheckCircle, Eye } from 'lucide-react';
import Modal from '../components/Modal';
import StatusBadge from '../components/StatusBadge';
import '../styles/Packs.css';

const Packs = () => {
  const [packs, setPacks] = useState([]);
  const [filteredPacks, setFilteredPacks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filter, setFilter] = useState('all');
  const [selectedPack, setSelectedPack] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [removalReason, setRemovalReason] = useState('');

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

  const handleRemovePack = async (packId) => {
    if (!removalReason.trim()) {
      alert('Por favor escolha um motivo para remoção do pack');
      return;
    }

    try {
      await updateDoc(doc(firestore, 'packs', packId), {
        removed: true,
        removedAt: new Date(),
        removedBy: 'admin',
        removalReason: removalReason
      });
      alert('Pack removido com sucesso');
      loadPacks();
      setShowModal(false);
      setRemovalReason('');
    } catch (error) {
      console.error('Error removing pack:', error);
      alert('Falha ao remover o pack');
    }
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

            {!selectedPack.removed && (
              <div className="removal-section">
                <label>Motivo da Remoção:</label>
                <textarea
                  value={removalReason}
                  onChange={(e) => setRemovalReason(e.target.value)}
                  placeholder="Specify content policy violation (e.g., inappropriate content, minors, violence, etc.)"
                  rows={4}
                />
                <p className="moderation-rules">
                  <strong>Regras de moderação de conteúdo:</strong> Proibido para menores, violência extrema, sangue,
                  maus-tratos a animais, uso de drogas ou conteúdo ilegal
                </p>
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
                  onClick={() => handleRemovePack(selectedPack.id)}
                >
                  <Ban size={16} />
                  Remover Pack
                </button>
              )}
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};

export default Packs;
