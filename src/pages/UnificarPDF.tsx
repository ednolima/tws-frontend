import React from 'react';

const UnificarPDF = () => {
  return (
    <div style={{ 
      position: 'fixed',
      top: '60px',        // Abaixo da barra azul
      left: '60px',       // Depois da barra laranja
      right: '0',
      bottom: '0',
      background: 'white',
      zIndex: 1001
    }}>
      <iframe 
        src="/unificarpdf/tws_pdf.html"
        width="100%" 
        height="100%"
        frameBorder="0"
        title="Unificar PDF"
      />
    </div>
  );
};

export default UnificarPDF;