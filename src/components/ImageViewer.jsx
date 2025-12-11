import React, { useState } from 'react';
import { X, ZoomIn, ZoomOut } from 'lucide-react';
import '../styles/ImageViewer.css';

const ImageViewer = ({ imageUrl, onClose }) => {
  const [zoom, setZoom] = useState(1);

  const handleZoomIn = () => {
    setZoom((prev) => Math.min(prev + 0.25, 3));
  };

  const handleZoomOut = () => {
    setZoom((prev) => Math.max(prev - 0.25, 0.5));
  };

  const handleBackdropClick = (e) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  return (
    <div className="image-viewer-overlay" onClick={handleBackdropClick}>
      <div className="image-viewer-controls">
        <button onClick={handleZoomIn} title="Zoom In">
          <ZoomIn size={20} />
        </button>
        <button onClick={handleZoomOut} title="Zoom Out">
          <ZoomOut size={20} />
        </button>
        <button onClick={onClose} title="Close">
          <X size={20} />
        </button>
      </div>

      <div className="image-viewer-content">
        <img
          src={imageUrl}
          alt="Document"
          style={{ transform: `scale(${zoom})` }}
        />
      </div>
    </div>
  );
};

export default ImageViewer;
