import React from 'react';

const OSBasica: React.FC = () => {
  // usa o mesmo host do sistema e só troca a porta
  const osURL = `http://${window.location.hostname}:8001/`;

  return (
    <div style={{
      position: 'fixed',
      top: '60px',     // abaixo da barra azul
      left: '60px',    // depois da barra laranja
      right: 0,
      bottom: 0,
      background: 'white',
      zIndex: 1001
    }}>
      <iframe
        src={osURL}
        width="100%"
        height="100%"
        frameBorder={0}
        title="Ordens de Serviço"
      />
    </div>
  );
};

export default OSBasica;
