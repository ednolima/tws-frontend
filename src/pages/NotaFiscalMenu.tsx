import React, { useState } from "react";

const NotaFiscalMenu: React.FC = () => {
  const [sistemaSelecionado, setSistemaSelecionado] = useState<string | null>(null);

  return (
    <div
      style={{
        position: "fixed",
        top: "60px",      // Abaixo da barra azul
        left: "60px",     // Depois da barra laranja
        right: "0",
        bottom: "0",
        background: "white",
        zIndex: 1001,
        display: "flex",
        flexDirection: "column"
      }}
    >
      {/* Botões no topo centralizados */}
      <div
        style={{
          padding: "20px",
          display: "flex",
          gap: "20px",
          justifyContent: "center",   // <-- Centraliza horizontalmente
        }}
      >
        <button className="btn btn-primary" onClick={() => setSistemaSelecionado("capri")}>
          Nota Fiscal Capri
        </button>
        <button className="btn btn-secondary" onClick={() => setSistemaSelecionado("adriana")}>
          Nota Fiscal Adriana
        </button>
      </div>

      {/* Área do iframe */}
      {sistemaSelecionado && (
        <iframe
          src={
            sistemaSelecionado === "capri"
              ? "/nota_fiscal_capri/index.html"    // Caminho sem espaços
              : "http://192.168.15.7:7001/"        // Usa o IP da rede
          }
          style={{ flex: 1, border: "none" }}
          title={sistemaSelecionado}
        />
      )}
    </div>
  );
};

export default NotaFiscalMenu;
