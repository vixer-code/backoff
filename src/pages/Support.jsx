import React, { useState, useEffect } from 'react';
import { collection, getDocs, doc, updateDoc, arrayUnion, query, where, orderBy } from 'firebase/firestore';
import { firestore } from '../config/firebase';
import { Search, Send, CheckCircle, XCircle } from 'lucide-react';
import Modal from '../components/Modal';
import StatusBadge from '../components/StatusBadge';
import '../styles/Support.css';

const Support = () => {
  const [tickets, setTickets] = useState([]);
  const [filteredTickets, setFilteredTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filter, setFilter] = useState('all');
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [replyMessage, setReplyMessage] = useState('');

  useEffect(() => {
    loadTickets();
  }, []);

  useEffect(() => {
    filterTickets();
  }, [searchTerm, filter, tickets]);

  const loadTickets = async () => {
    try {
      const ticketsQuery = query(
        collection(firestore, 'supportTickets'),
        orderBy('createdAt', 'desc')
      );
      const snapshot = await getDocs(ticketsQuery);
      const ticketsData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setTickets(ticketsData);
    } catch (error) {
      console.error('Error loading tickets:', error);
    } finally {
      setLoading(false);
    }
  };

  const filterTickets = () => {
    let filtered = tickets;

    if (searchTerm) {
      filtered = filtered.filter(ticket =>
        ticket.subject?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        ticket.message?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        ticket.userId?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    if (filter !== 'all') {
      filtered = filtered.filter(ticket => ticket.status === filter);
    }

    setFilteredTickets(filtered);
  };

  const handleReply = async () => {
    if (!replyMessage.trim()) {
      alert('Please enter a reply message');
      return;
    }

    try {
      const reply = {
        message: replyMessage,
        sender: 'admin',
        createdAt: new Date(),
        isAdminReply: true
      };

      await updateDoc(doc(firestore, 'supportTickets', selectedTicket.id), {
        replies: arrayUnion(reply),
        status: 'in_progress',
        lastReplyAt: new Date()
      });

      alert('Reply sent successfully');
      setReplyMessage('');
      loadTickets();
      setShowModal(false);
    } catch (error) {
      console.error('Error sending reply:', error);
      alert('Failed to send reply');
    }
  };

  const handleCloseTicket = async (ticketId) => {
    try {
      await updateDoc(doc(firestore, 'supportTickets', ticketId), {
        status: 'closed',
        closedAt: new Date()
      });
      alert('Ticket closed');
      loadTickets();
      setShowModal(false);
    } catch (error) {
      console.error('Error closing ticket:', error);
      alert('Failed to close ticket');
    }
  };

  const handleReopenTicket = async (ticketId) => {
    try {
      await updateDoc(doc(firestore, 'supportTickets', ticketId), {
        status: 'open',
        reopenedAt: new Date()
      });
      alert('Ticket reopened');
      loadTickets();
    } catch (error) {
      console.error('Error reopening ticket:', error);
      alert('Failed to reopen ticket');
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

  return (
    <div className="support-page">
      <div className="page-header">
        <h1>Support Tickets</h1>
      </div>

      <div className="filters-bar">
        <div className="search-box">
          <Search size={20} />
          <input
            type="text"
            placeholder="Search tickets..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <select value={filter} onChange={(e) => setFilter(e.target.value)}>
          <option value="all">Todos os Tickets</option>
          <option value="open">Abertos</option>
          <option value="in_progress">Em Andamento</option>
          <option value="closed">Fechados</option>
        </select>
      </div>

      {loading ? (
        <div className="loading">Carregando tickets...</div>
      ) : (
        <div className="tickets-list">
          {filteredTickets.length === 0 ? (
            <div className="no-data">Nenhum ticket encontrado</div>
          ) : (
            filteredTickets.map(ticket => (
              <div key={ticket.id} className="ticket-card">
                <div className="ticket-header">
                  <h3>{ticket.subject}</h3>
                  <StatusBadge status={ticket.status} type="ticket" />
                </div>

                <div className="ticket-info">
                  <p><strong>ID do Usuário:</strong> {ticket.userId?.substring(0, 12)}...</p>
                  <p><strong>Criado:</strong> {formatDate(ticket.createdAt)}</p>
                  <p><strong>Respostas:</strong> {ticket.replies?.length || 0}</p>
                </div>

                <p className="ticket-message">{ticket.message?.substring(0, 150)}...</p>

                {ticket.attachments && ticket.attachments.length > 0 && (
                  <div className="attachments">
                    <strong>Anexos:</strong> {ticket.attachments.length} file(s)
                  </div>
                )}

                <button
                  className="btn-primary"
                  onClick={() => {
                    setSelectedTicket(ticket);
                    setShowModal(true);
                  }}
                >
                  Ver & Responder
                </button>
              </div>
            ))
          )}
        </div>
      )}

      {showModal && selectedTicket && (
        <Modal onClose={() => setShowModal(false)} title="Ticket Details">
          <div className="ticket-details">
            <div className="detail-header">
              <h3>{selectedTicket.subject}</h3>
              <StatusBadge status={selectedTicket.status} type="ticket" />
            </div>

            <div className="detail-row">
              <strong>ID do Usuário:</strong> {selectedTicket.userId}
            </div>
            <div className="detail-row">
              <strong>Criado:</strong> {formatDate(selectedTicket.createdAt)}
            </div>

            <div className="ticket-message-full">
              <strong>Mensagem:</strong>
              <p>{selectedTicket.message}</p>
            </div>

            {selectedTicket.attachments && selectedTicket.attachments.length > 0 && (
              <div className="attachments-section">
                <strong>Anexos:</strong>
                <ul>
                  {selectedTicket.attachments.map((attachment, index) => (
                    <li key={index}>
                      <a href={attachment.url} target="_blank" rel="noopener noreferrer">
                        {attachment.name || `Attachment ${index + 1}`}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {selectedTicket.replies && selectedTicket.replies.length > 0 && (
              <div className="replies-section">
                <h4>Histórico de Respostas:</h4>
                {selectedTicket.replies.map((reply, index) => (
                  <div
                    key={index}
                    className={`reply ${reply.isAdminReply ? 'admin-reply' : 'user-reply'}`}
                  >
                    <div className="reply-header">
                      <strong>{reply.isAdminReply ? 'Admin' : 'User'}</strong>
                      <span>{formatDate(reply.createdAt)}</span>
                    </div>
                    <p>{reply.message}</p>
                  </div>
                ))}
              </div>
            )}

            {selectedTicket.status !== 'closed' && (
              <div className="reply-section">
                <label>Sua Resposta:</label>
                <textarea
                  value={replyMessage}
                  onChange={(e) => setReplyMessage(e.target.value)}
                  placeholder="Escreva a sua resposta para o usuário..."
                  rows={4}
                />
              </div>
            )}

            <div className="modal-actions">
              {selectedTicket.status !== 'closed' ? (
                <>
                  <button className="btn-primary" onClick={handleReply}>
                    <Send size={16} />
                    Enviar Resposta
                  </button>
                  <button
                    className="btn-danger"
                    onClick={() => handleCloseTicket(selectedTicket.id)}
                  >
                    <XCircle size={16} />
                    Fechar Ticket
                  </button>
                </>
              ) : (
                <button
                  className="btn-success"
                  onClick={() => handleReopenTicket(selectedTicket.id)}
                >
                  <CheckCircle size={16} />
                  Reabrir Ticket
                </button>
              )}
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};

export default Support;
