import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import AgregarBienForm from './AgregarBienForm';
import ListaBienes from './ListaBienes';
import Modal from './Modal';
import * as XLSX from 'xlsx';

function Dashboard() {
    const { currentUser, logout } = useAuth();
    const [bienes, setBienes] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState('');
    const [searchTerm, setSearchTerm] = useState('');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [bienAEditar, setBienAEditar] = useState(null);
    const [filtroTipo, setFiltroTipo] = useState('Todos');
    const [filtroUbicacion, setFiltroUbicacion] = useState('Todas');
    const [filtroPiso, setFiltroPiso] = useState('Todos');
    const [filtroEstado, setFiltroEstado] = useState('Todos');
    const [isDarkMode, setIsDarkMode] = useState(false);
    const fileInputRef = useRef(null);

    const fetchBienes = async () => {
        setIsLoading(true);
        try {
            const response = await fetch('http://localhost:3001/api/bienes');
            if (!response.ok) {
                throw new Error('Error al cargar los datos del inventario.');
            }
            const data = await response.json();
            setBienes(data);
        } catch (err) {
            setError(err.message);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchBienes();
        const savedTheme = localStorage.getItem('theme');
        if (savedTheme === 'dark') {
            document.documentElement.classList.add('dark');
            setIsDarkMode(true);
        }
    }, []);

    const handleLogout = async () => {
        try {
            await logout();
        } catch (error) {
            console.error("Error al cerrar sesión", error);
        }
    };
    
    const abrirModalParaCrear = () => {
        setBienAEditar(null);
        setIsModalOpen(true);
    };

    const abrirModalParaEditar = (bien) => {
        setBienAEditar(bien);
        setIsModalOpen(true);
    };
    
    const cerrarModal = () => {
        setIsModalOpen(false);
        setBienAEditar(null);
    };
    
    const handleFormSubmit = async (formData, isEditing) => {
        const url = isEditing ? `http://localhost:3001/api/bienes/${bienAEditar.id}` : 'http://localhost:3001/api/bienes';
        const method = isEditing ? 'PUT' : 'POST';

        try {
            const response = await fetch(url, {
                method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData),
            });

            const result = await response.json();
            if (!response.ok) {
                throw new Error(result.message || 'Error al procesar la solicitud.');
            }

            fetchBienes();
            alert(isEditing ? "Bien actualizado con éxito." : "Bien agregado con éxito.");
            cerrarModal();
        } catch (err) {
            console.error("Error al guardar el bien:", err);
            throw err; 
        }
    };

    const handleBorrarBien = async (id) => {
        try {
            const response = await fetch(`http://localhost:3001/api/bienes/${id}`, {
                method: 'DELETE',
            });
            if (!response.ok) {
                const result = await response.json();
                throw new Error(result.message || 'No se pudo borrar el bien.');
            }
            setBienes(bienesActuales => bienesActuales.filter(bien => bien.id !== id));
            alert("Bien eliminado con éxito.");
        } catch (err) {
            console.error("Error al borrar el bien:", err);
            alert(`Error: ${err.message}`);
        }
    };
    
    const handleFileUpload = (e) => {
        const file = e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = async (event) => {
            try {
                const data = new Uint8Array(event.target.result);
                const workbook = XLSX.read(data, { type: 'array' });
                const sheetName = workbook.SheetNames[0];
                const worksheet = workbook.Sheets[sheetName];
                const json = XLSX.utils.sheet_to_json(worksheet);

                if (json.length === 0) {
                    alert("El archivo Excel está vacío o no tiene el formato correcto.");
                    return;
                }
                if (window.confirm(`Se encontraron ${json.length} registros. ¿Deseas cargarlos?`)) {
                    setIsLoading(true);
                    const response = await fetch('http://localhost:3001/api/bienes/bulk-upload', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify(json),
                    });
                    const result = await response.json();
                    if (!response.ok) throw new Error(result.message);
                    alert(result.message);
                    fetchBienes(); 
                }
            } catch (err) {
                alert(`Error: ${err.message}`);
            } finally {
                setIsLoading(false);
                e.target.value = null; 
            }
        };
        reader.readAsArrayBuffer(file);
    };

    const handleBulkUploadClick = () => {
        fileInputRef.current.click();
    };

    const handleBorradoMasivo = async () => {
        const idsParaBorrar = filteredBienes.map(b => b.id);
        if (idsParaBorrar.length === 0) {
            alert("No hay bienes mostrados para eliminar.");
            return;
        }
        if (window.confirm(`¿Estás seguro de que quieres eliminar los ${idsParaBorrar.length} bienes mostrados? Esta acción no se puede deshacer.`)) {
            try {
                setIsLoading(true);
                const response = await fetch('http://localhost:3001/api/bienes/bulk-delete', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ ids: idsParaBorrar }),
                });
                const result = await response.json();
                if (!response.ok) throw new Error(result.message);
                alert(result.message);
                fetchBienes();
            } catch (err) {
                alert(`Error: ${err.message}`);
            } finally {
                setIsLoading(false);
            }
        }
    };
    
    const toggleDarkMode = () => {
        const newIsDarkMode = !isDarkMode;
        setIsDarkMode(newIsDarkMode);
        if (newIsDarkMode) {
            document.documentElement.classList.add('dark');
            localStorage.setItem('theme', 'dark');
        } else {
            document.documentElement.classList.remove('dark');
            localStorage.setItem('theme', 'light');
        }
    };

    const pisosUnicos = useMemo(() => {
        if (!bienes) return ['Todos'];
        const unicas = new Set(bienes.map(b => b.piso).filter(Boolean));
        return ['Todos', ...Array.from(unicas).sort()];
    }, [bienes]);

    const ubicacionesFiltradas = useMemo(() => {
        if (!bienes) return ['Todas'];
        let ubiFiltradas = bienes;
        if (filtroPiso !== 'Todos') {
            ubiFiltradas = ubiFiltradas.filter(b => b.piso === filtroPiso);
        }
        const unicas = new Set(ubiFiltradas.map(b => b.ubicacionAsignada).filter(Boolean));
        // Primero ordenamos y LUEGO añadimos 'Todas' al principio
        return ['Todas', ...Array.from(unicas).sort()];
    }, [bienes, filtroPiso]);

    const filteredBienes = useMemo(() => {
        if (!bienes) return [];
        let bienesFiltrados = bienes;
        if (filtroPiso !== 'Todos') {
            bienesFiltrados = bienesFiltrados.filter(b => b.piso === filtroPiso);
        }
        if (filtroUbicacion !== 'Todas') {
            bienesFiltrados = bienesFiltrados.filter(b => b.ubicacionAsignada === filtroUbicacion);
        }
        if (filtroTipo !== 'Todos') {
            bienesFiltrados = bienesFiltrados.filter(b => b.tipo === filtroTipo);
        }
        if (filtroEstado !== 'Todos') {
            bienesFiltrados = bienesFiltrados.filter(b => b.estadoConservacion === filtroEstado);
        }
        if (!searchTerm.trim()) {
            return bienesFiltrados;
        }
        const lowercasedTerm = searchTerm.toLowerCase();
        return bienesFiltrados.filter(bien => {
            const searchableText = [
                bien.denominacion, bien.codigoPatrimonial, bien.codigoInterno, 
                bien.marca, bien.usuarioResponsable, bien.serie, bien.modelo
            ].filter(Boolean).join(' ').toLowerCase();
            return searchableText.includes(lowercasedTerm);
        });
    }, [bienes, searchTerm, filtroTipo, filtroUbicacion, filtroPiso, filtroEstado]);

    return (
        <div className="min-h-screen bg-gray-100 dark:bg-gray-900 dark:text-gray-200">
            <header className="bg-white dark:bg-gray-800 shadow-sm">
                <div className="max-w-screen-xl mx-auto py-4 px-4 sm:px-6 lg:px-8 flex justify-between items-center">
                    <h1 className="text-xl font-semibold text-gray-900 dark:text-gray-100">Panel de Inventario</h1>
                    <div className="flex items-center space-x-4">
                        <button onClick={toggleDarkMode} className="px-3 py-2 text-sm rounded-md bg-gray-200 dark:bg-gray-700">
                            {isDarkMode ? 'Modo Claro' : 'Modo Oscuro'}
                        </button>
                        <Link to="/gestion" className="px-4 py-2 text-sm font-medium text-white bg-gray-700 rounded-md hover:bg-gray-800">Gestionar</Link>
                        <span className="text-sm text-gray-600 dark:text-gray-300">{currentUser && currentUser.email}</span>
                        <button onClick={handleLogout} className="px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-md hover:bg-red-700">Cerrar Sesión</button>
                    </div>
                </div>
            </header>
            
            <main className="py-8">
                <div className="max-w-screen-xl mx-auto sm:px-6 lg:px-8">
                    <div className="bg-white dark:bg-gray-800 shadow-sm rounded-lg p-6">
                        <div className="flex flex-col md:flex-row justify-between items-center mb-4 gap-4">
                            <h2 className="text-2xl font-bold text-gray-800 dark:text-gray-100">Listado de Bienes</h2>
                            <div className="flex w-full md:w-auto items-center gap-2 flex-wrap justify-end">
                                <select value={filtroPiso} onChange={(e) => {setFiltroPiso(e.target.value); setFiltroUbicacion('Todas');}} className="px-3 py-2 border rounded-md text-sm bg-white dark:bg-gray-700 dark:border-gray-600">
                                    {pisosUnicos.map(p => <option key={p} value={p}>{p === 'Todos' ? 'Todos los Pisos' : p}</option>)}
                                </select>
                                <select value={filtroUbicacion} onChange={(e) => setFiltroUbicacion(e.target.value)} className="px-3 py-2 border rounded-md text-sm bg-white dark:bg-gray-700 dark:border-gray-600">
                                    {ubicacionesFiltradas.map(u => <option key={u} value={u}>{u}</option>)}
                                </select>
                                <select value={filtroTipo} onChange={(e) => setFiltroTipo(e.target.value)} className="px-3 py-2 border rounded-md text-sm bg-white dark:bg-gray-700 dark:border-gray-600">
                                    <option value="Todos">Todos los Tipos</option>
                                    <option value="Patrimonial">Patrimoniales</option>
                                    <option value="Interno">Internos</option>
                                </select>
                                <input type="text" placeholder="Buscar..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="flex-grow md:w-48 px-3 py-2 border rounded-md text-sm bg-white dark:bg-gray-700 dark:border-gray-600"/>
                                <select value={filtroEstado} onChange={(e) => setFiltroEstado(e.target.value)} className="px-3 py-2 border rounded-md text-sm bg-white dark:bg-gray-700 dark:border-gray-600">
                                    <option value="Todos">Todos los Estados</option>
                                    <option value="B">Bueno</option>
                                    <option value="R">Regular</option>
                                    <option value="M">Malo</option>
                                </select>
                            </div>
                        </div>
                        <div className="flex justify-end gap-2 mb-4">
                                <button onClick={abrirModalParaCrear} className="px-4 py-2 text-white bg-indigo-600 rounded-md text-sm">Agregar Bien</button>
                                <input type="file" accept=".xlsx, .xls" onChange={handleFileUpload} ref={fileInputRef} style={{ display: 'none' }} />
                                <button onClick={handleBulkUploadClick} className="px-4 py-2 text-white bg-teal-600 rounded-md text-sm">Carga Masiva</button>
                                <a href="http://localhost:3001/api/bienes/reporte" target="_blank" rel="noopener noreferrer" className="px-4 py-2 text-white bg-green-600 rounded-md text-sm">Reporte PDF</a>
                                <button onClick={handleBorradoMasivo} className="px-4 py-2 text-white bg-red-700 rounded-md text-sm">Eliminar Mostrados</button>
                        </div>

                        <ListaBienes 
                            bienes={filteredBienes} 
                            isLoading={isLoading} 
                            onBorrarBien={handleBorrarBien} 
                            onEditarBien={abrirModalParaEditar}
                            filtroTipo={filtroTipo}
                        />
                    </div>
                </div>
            </main>
            
            <Modal isOpen={isModalOpen} onClose={cerrarModal} title={bienAEditar ? 'Editar Bien' : 'Agregar Nuevo Bien'}>
                <AgregarBienForm 
                    bienAEditar={bienAEditar} 
                    onFormSubmit={handleFormSubmit}
                    onCancel={cerrarModal}
                />
            </Modal>
        </div>
    );
}

export default Dashboard;