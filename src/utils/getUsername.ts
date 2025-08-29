import { jwtDecode } from 'jwt-decode';

interface JwtPayload {
  username: string;
}

export const getUsernameFromToken = () => {
  const token = localStorage.getItem('token');
  if (!token) return null;

  try {
    const decoded = jwtDecode<JwtPayload>(token);
    return decoded.username;
  } catch (error) {
    return null;
  }
};
