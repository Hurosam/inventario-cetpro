import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';

import LoginPage from './components/LoginPage';
import Dashboard from './components/Dashboard';
import GestionPage from './components/GestionPage'; // ✅ CAMBIO: Importamos la nueva página


function App() {
    return (
        <Router>
            <Routes>
                {/* Por ahora, la ruta principal es el Dashboard */}
                <Route path="/" element={<Dashboard />} />
                <Route path="/gestion" element={<GestionPage />} />
                <Route path="*" element={<Navigate to="/" />} />
            </Routes>
        </Router>
    );
}

export default App;