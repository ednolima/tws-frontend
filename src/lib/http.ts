// src/lib/http.ts
import axios from "axios";

export const API_BASE = (process.env.REACT_APP_API_BASE || "http://192.168.15.7:8000").replace(/\/+$/,"");
const http = axios.create({ baseURL: API_BASE });

http.interceptors.request.use((cfg) => {
  const token =
    localStorage.getItem("access") || // SimpleJWT
    localStorage.getItem("token")  || // legado
    localStorage.getItem("jwt")    || "";

  if (token) {
    // Axios v1 usa AxiosHeaders (tem método set); Axios v0.x usa objeto literal
    const h = (cfg.headers ?? {}) as any;
    if (typeof h.set === "function") {
      h.set("Authorization", `Bearer ${token}`);           // v1
    } else {
      h["Authorization"] = `Bearer ${token}`;              // v0.x
    }
    cfg.headers = h;
  }
  return cfg;
});

export default http;
