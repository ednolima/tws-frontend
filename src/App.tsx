import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Clientes from './pages/Clientes';
import Relatorios from './pages/Relatorios';
import Consultar from './pages/Consultar';
import PrivateRoute from './pages/PrivateRoute';
import Usuarios from './components/Usuarios';
import UnificarPDF from './pages/UnificarPDF';
import NotaFiscalMenu from './pages/NotaFiscalMenu';
import Processos from './pages/Processos';
import OSBasica from './pages/OSBasica';


const App: React.FC = () => {
  return (
    <Router>
      <Routes>
        {/* Rota pública de login */}
        <Route path="/" element={<Login />} />

        {/* Rotas protegidas com token */}
        <Route element={<PrivateRoute />}>
          <Route path="/dashboard" element={<Dashboard />}>
            <Route path="consultar" element={<Consultar />} />
            <Route path="clientes" element={<Clientes />} />
            <Route path="relatorios" element={<Relatorios />} />
            <Route path="usuarios" element={<Usuarios />} />  {/* ✅ SEM barra inicial */}
            <Route path="unificar-pdf" element={<UnificarPDF />} />  {/* ⬅️ corrige caminho */}
            <Route path="nota-fiscal" element={<NotaFiscalMenu />} />{/* ⬅️ corrige caminho */}
            <Route path="os" element={<OSBasica />} />
           <Route path="processos" element={<Processos />} />
          </Route>
        </Route>
      </Routes>
    </Router>
  );
};

export default App;
