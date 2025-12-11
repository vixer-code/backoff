import React, { useState, useEffect } from 'react';
import { collection, query, where, getDocs, doc, updateDoc } from 'firebase/firestore';
import { firestore } from '../config/firebase';
import { CheckCircle, XCircle, Eye } from 'lucide-react';
import Modal from '../components/Modal';
import ImageViewer from '../components/ImageViewer';
import StatusBadge from '../components/StatusBadge';
import '../styles/KYCReview.css';

const KYCReview = () => {
  const [kycRequests, setKycRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedKyc, setSelectedKyc] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [showImageViewer, setShowImageViewer] = useState(false);
  const [selectedImage, setSelectedImage] = useState(null);
  const [rejectionReason, setRejectionReason] = useState('');

  useEffect(() => {
    loadKYCRequests();
  }, []);

  const loadKYCRequests = async () => {
    try {
      const kycQuery = query(
        collection(firestore, 'users'),
        where('kycState', '==', 'PENDING_REVIEW')
      );
      const snapshot = await getDocs(kycQuery);
      const requests = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setKycRequests(requests);
    } catch (error) {
      console.error('Error loading KYC requests:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (userId) => {
    try {
      await updateDoc(doc(firestore, 'users', userId), {
        kycState: 'APPROVED',
        kycApprovedAt: new Date(),
        kycRejectionReason: null
      });
      alert('KYC approved successfully');
      loadKYCRequests();
      setShowModal(false);
    } catch (error) {
      console.error('Error approving KYC:', error);
      alert('Failed to approve KYC');
    }
  };

  const handleReject = async (userId) => {
    if (!rejectionReason.trim()) {
      alert('Please provide a rejection reason');
      return;
    }

    try {
      await updateDoc(doc(firestore, 'users', userId), {
        kycState: 'REJECTED',
        kycRejectedAt: new Date(),
        kycRejectionReason: rejectionReason
      });
      alert('KYC rejected');
      loadKYCRequests();
      setShowModal(false);
      setRejectionReason('');
    } catch (error) {
      console.error('Error rejecting KYC:', error);
      alert('Failed to reject KYC');
    }
  };

  const openImageViewer = (imageUrl) => {
    setSelectedImage(imageUrl);
    setShowImageViewer(true);
  };

  if (loading) {
    return <div className="loading">Carregando aprovações KYC...</div>;
  }

  return (
    <div className="kyc-page">
      <div className="page-header">
        <h1>Aprovação KYC</h1>
        <p>{kycRequests.length} aprovações pendentes</p>
      </div>

      {kycRequests.length === 0 ? (
        <div className="no-data">Não há aprovações KYC pendentes.</div>
      ) : (
        <div className="kyc-grid">
          {kycRequests.map(request => (
            <div key={request.id} className="kyc-card">
              <div className="kyc-header">
                <h3>{request.name}</h3>
                <StatusBadge status={request.kycState} type="kyc" />
              </div>

              <div className="kyc-info">
                <p><strong>Email:</strong> {request.email}</p>
                <p><strong>CPF:</strong> {request.kyc?.cpf || 'N/A'}</p>
                <p>
                  <strong>Enviado:</strong>{' '}
                  {request.kyc?.submittedAt?.toDate
                    ? request.kyc.submittedAt.toDate().toLocaleDateString()
                    : 'N/A'}
                </p>
              </div>

              <div className="kyc-documents">
                <h4>Documentos:</h4>
                <div className="document-previews">
                  {request.kyc?.idFront && (
                    <div className="doc-preview">
                      <img
                        src={request.kyc.idFront}
                        alt="ID Front"
                        onClick={() => openImageViewer(request.kyc.idFront)}
                      />
                      <p>ID Frente</p>
                    </div>
                  )}
                  {request.kyc?.idBack && (
                    <div className="doc-preview">
                      <img
                        src={request.kyc.idBack}
                        alt="ID Back"
                        onClick={() => openImageViewer(request.kyc.idBack)}
                      />
                      <p>ID Verso</p>
                    </div>
                  )}
                  {request.kyc?.selfie && (
                    <div className="doc-preview">
                      <img
                        src={request.kyc.selfie}
                        alt="Selfie"
                        onClick={() => openImageViewer(request.kyc.selfie)}
                      />
                      <p>Selfie</p>
                    </div>
                  )}
                </div>
              </div>

              <div className="kyc-actions">
                <button
                  className="btn-primary"
                  onClick={() => {
                    setSelectedKyc(request);
                    setShowModal(true);
                  }}
                >
                  <Eye size={16} />
                  Revisar
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {showModal && selectedKyc && (
        <Modal onClose={() => setShowModal(false)} title="Review KYC">
          <div className="kyc-review-modal">
            <h3>{selectedKyc.name}</h3>
            <p><strong>Email:</strong> {selectedKyc.email}</p>
            <p><strong>CPF:</strong> {selectedKyc.kyc?.cpf}</p>

            <div className="rejection-reason">
              <label>Motivo da Rejeição (se rejeitado):</label>
              <textarea
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                placeholder="Escreva o motivo da rejeição..."
                rows={4}
              />
            </div>

            <div className="modal-actions">
              <button
                className="btn-success"
                onClick={() => handleApprove(selectedKyc.id)}
              >
                <CheckCircle size={16} />
                Aprovar KYC
              </button>
              <button
                className="btn-danger"
                onClick={() => handleReject(selectedKyc.id)}
              >
                <XCircle size={16} />
                Rejeitar KYC
              </button>
            </div>
          </div>
        </Modal>
      )}

      {showImageViewer && selectedImage && (
        <ImageViewer
          imageUrl={selectedImage}
          onClose={() => setShowImageViewer(false)}
        />
      )}
    </div>
  );
};

export default KYCReview;
