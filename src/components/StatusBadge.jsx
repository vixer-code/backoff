import React from 'react';
import '../styles/StatusBadge.css';

const StatusBadge = ({ status, type = 'default' }) => {
  const getStatusClass = () => {
    if (type === 'kyc') {
      switch (status) {
        case 'APPROVED':
          return 'status-success';
        case 'REJECTED':
          return 'status-danger';
        case 'PENDING_REVIEW':
          return 'status-warning';
        case 'PENDING_UPLOAD':
          return 'status-info';
        default:
          return 'status-default';
      }
    }

    if (type === 'account') {
      return status === 'suspended' ? 'status-danger' : 'status-success';
    }

    if (type === 'transaction') {
      switch (status) {
        case 'completed':
        case 'approved':
          return 'status-success';
        case 'pending':
          return 'status-warning';
        case 'denied':
        case 'failed':
          return 'status-danger';
        default:
          return 'status-default';
      }
    }

    if (type === 'ticket') {
      switch (status) {
        case 'open':
          return 'status-warning';
        case 'in_progress':
          return 'status-info';
        case 'closed':
          return 'status-success';
        default:
          return 'status-default';
      }
    }

    if (type === 'pack') {
      return status === 'removed' ? 'status-danger' : 'status-success';
    }

    return 'status-default';
  };

  const formatStatus = () => {
    if (type === 'kyc') {
      return status?.replace(/_/g, ' ') || 'Unknown';
    }
    return status?.toUpperCase() || 'Unknown';
  };

  return <span className={`status-badge ${getStatusClass()}`}>{formatStatus()}</span>;
};

export default StatusBadge;
