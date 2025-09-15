import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";

// ✅ CAMBIO: Esta es tu configuración personal de Firebase.
const firebaseConfig = {
  apiKey: "AIzaSyBxU4cwOnU4752fH4ivf5c8dG2ZIaIMQDU",
  authDomain: "inventario-cetpro-kotosh.firebaseapp.com",
  projectId: "inventario-cetpro-kotosh",
  storageBucket: "inventario-cetpro-kotosh.appspot.com", 
  messagingSenderId: "17864933695",
  appId: "1:17864933695:web:3ffbd3ec859d7e06d5538a",
  measurementId: "G-YK3V680N14"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Exporta la instancia de autenticación para ser usada en otras partes de la app
export const auth = getAuth(app);