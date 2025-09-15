import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';

import LoginPage from './components/LoginPage';
import Dashboard from './components/Dashboard';
import GestionPage from './components/GestionPage'; // ✅ CAMBIO: Importamos la nueva página

// ✅ CAMBIO: Creamos un componente "Wrapper" para proteger rutas
// Si el usuario no está logueado, lo redirige a /login
const PrivateRoute = ({ children }) => {
    const { currentUser } = useAuth();
    return currentUser ? children : <Navigate to="/login" />;
};

// ✅ CAMBIO: Creamos un componente "Wrapper" para la página de login
// Si el usuario YA está logueado, lo redirige al dashboard para que no vea el login de nuevo
const LoginRoute = ({ children }) => {
    const { currentUser } = useAuth();
    return !currentUser ? children : <Navigate to="/" />;
};


function App() {
    return (
        <Router>
            <Routes>
                {/* Ruta para la página de Login */}
                <Route 
                    path="/login" 
                    element={
                        <LoginRoute>
                            <LoginPage />
                        </LoginRoute>
                    } 
                />

                {/* Ruta para el Dashboard (página principal) */}
                <Route 
                    path="/" 
                    element={
                        <PrivateRoute>
                            <Dashboard />
                        </PrivateRoute>
                    } 
                />

                {/* Ruta para la página de Gestión */}
                <Route 
                    path="/gestion" 
                    element={
                        <PrivateRoute>
                            <GestionPage />
                        </PrivateRoute>
                    } 
                />
                
                {/* ✅ CAMBIO: Una ruta "catch-all" que redirige a la página principal si la URL no existe */}
                <Route path="*" element={<Navigate to="/" />} />
            </Routes>
        </Router>
    );
}

export default App;