import React, { useState } from 'react';
import logo from '../assets/logo_tws.png';

// 💡 CRA usa process.env.REACT_APP_*, não import.meta
const API_BASE = (process.env.REACT_APP_API_BASE || 'http://127.0.0.1:8000').replace(/\/+$/,'');

const Login: React.FC = () => {
  const [usuario, setUsuario] = useState('');
  const [senha, setSenha] = useState('');

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      const response = await fetch(`${API_BASE}/api/token/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: usuario, password: senha })
      });

      const data = await response.json();

      if (response.ok) {
        localStorage.setItem('token', data.access);
        window.location.href = '/dashboard';
      } else {
        alert(data.detail || 'Usuário ou senha inválidos');
      }
    } catch (error) {
      console.error('Erro na requisição:', error);
      alert('Erro ao conectar com o servidor');
    }
  };

  return (
    <div style={styles.container}>
      <img src={logo} alt="Logo TWS" style={styles.logo} />
      <h2 style={styles.title}>TWS GESTÃO DE CLIENTES</h2>
      <form onSubmit={handleLogin} style={styles.form}>
        <input
          type="text"
          placeholder="Usuário"
          value={usuario}
          onChange={(e) => setUsuario(e.target.value)}
          style={styles.input}
        />
        <input
          type="password"
          placeholder="Senha"
          value={senha}
          onChange={(e) => setSenha(e.target.value)}
          style={styles.input}
        />
        <button type="submit" style={styles.button}>Entrar</button>
      </form>
    </div>
  );
};

const styles: { [key: string]: React.CSSProperties } = {
  container: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'flex-start',
    paddingTop: '80px',
    height: '100vh',
    backgroundColor: '#f2f2f2',
  },
  title: { marginBottom: '20px', color: '#1e3a8a' },
  form: { display: 'flex', flexDirection: 'column', width: '300px', gap: '10px' },
  input: { padding: '10px', border: '1px solid #ccc', borderRadius: '6px' },
  button: { padding: '10px', backgroundColor: '#1e3a8a', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer' },
  logo: { width: '120px', margin: '0 auto 20px', display: 'block' },
};

export default Login;
