import React, { useState } from 'react';
import ProcessosModal from '../components/ProcessosModal';
import '../components/ProcessosModal.css';

const Processos: React.FC = () => {
  const [isModalOpen, setIsModalOpen] = useState(false);

  const handleOpenModal = () => {
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
  };

  return (
    <>
      <div 
        className="processos-card"
        onClick={handleOpenModal}
      >
        <div className="processos-card-body">
          <i className="bi bi-diagram-3-fill processos-card-icon"></i>
          <span className="processos-card-title">Processos Gerais</span>
        </div>
      </div>

      <ProcessosModal 
        isOpen={isModalOpen} 
        onClose={handleCloseModal} 
      />
    </>
  );
};

export default Processos;

