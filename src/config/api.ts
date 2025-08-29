// src/config/api.ts
const API_BASE = 
  process.env.REACT_APP_API_BASE || 
  "http://192.168.15.7:8000/api";

export const apiUrl = (path: string) => new URL(path, API_BASE).toString();
