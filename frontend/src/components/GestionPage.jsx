import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';

// Componente reutilizable para listas simples (Pisos, Responsables)
const SimpleGestionLista = ({ titulo, items, onAgregar, onBorrar, onEditar }) => {
    const [nuevoNombre, setNuevoNombre] = useState('');
    const [editandoId, setEditandoId] = useState(null);
    const [editandoNombre, setEditandoNombre] = useState('');

    const handleAgregar = () => {
        if (nuevoNombre.trim()) {
            onAgregar({ nombre: nuevoNombre });
            setNuevoNombre('');
        }
    };

    const iniciarEdicion = (item) => {
        setEditandoId(item.id);
        setEditandoNombre(item.nombre);
    };

    const cancelarEdicion = () => {
        setEditandoId(null);
        setEditandoNombre('');
    };

    const guardarEdicion = () => {
        if (editandoNombre.trim()) {
            onEditar(editandoId, { nombre: editandoNombre });
            cancelarEdicion();
        }
    };

    const handleKeyPress = (e) => {
        if (e.key === 'Enter') {
            if (editandoId !== null) {
                guardarEdicion();
            } else {
                handleAgregar();
            }
        }
    };

    return (
        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md">
            <h2 className="text-2xl font-bold mb-4">{titulo}</h2>
            <div className="flex gap-2 mb-4">
                <input
                    type="text"
                    value={nuevoNombre}
                    onChange={(e) => setNuevoNombre(e.target.value)}
                    onKeyPress={handleKeyPress}
                    placeholder={`Nuevo ${titulo.slice(0, -1).toLowerCase()}`}
                    className="flex-grow px-3 py-2 border border-gray-300 rounded-md dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                />
                <button onClick={handleAgregar} className="px-4 py-2 text-white bg-indigo-600 rounded-md hover:bg-indigo-700">
                    Agregar
                </button>
            </div>
            <ul className="divide-y divide-gray-200 dark:divide-gray-700 max-h-96 overflow-y-auto">
                {items.map(item => (
                    <li key={item.id} className="py-3 flex justify-between items-center">
                        {editandoId === item.id ? (
                            <input 
                                type="text" 
                                value={editandoNombre} 
                                onChange={(e) => setEditandoNombre(e.target.value)} 
                                onKeyPress={handleKeyPress}
                                className="flex-grow px-2 py-1 border border-indigo-300 rounded-md dark:bg-gray-700 dark:border-gray-600 dark:text-white" 
                                autoFocus 
                            />
                        ) : (
                            <span className="dark:text-gray-200">{item.nombre}</span>
                        )}
                        <div className="flex gap-3 ml-4 flex-shrink-0">
                            {editandoId === item.id ? (
                                <>
                                    <button onClick={guardarEdicion} className="text-green-600 hover:text-green-800">Guardar</button>
                                    <button onClick={cancelarEdicion} className="text-gray-500 hover:text-gray-700">Cancelar</button>
                                </>
                            ) : (
                                <>
                                    <button onClick={() => iniciarEdicion(item)} className="text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300">Editar</button>
                                    <button onClick={() => onBorrar(item.id)} className="text-red-500 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300">Eliminar</button>
                                </>
                            )}
                        </div>
                    </li>
                ))}
                {items.length === 0 && (
                    <li className="py-4 text-center text-gray-500 dark:text-gray-400">
                        No hay elementos registrados
                    </li>
                )}
            </ul>
        </div>
    );
};

const UbicacionesGestionLista = ({ titulo, items, pisos, onAgregar, onBorrar, onEditar }) => {
    const [nuevoNombre, setNuevoNombre] = useState('');
    const [pisoSeleccionado, setPisoSeleccionado] = useState('');
    const [editandoId, setEditandoId] = useState(null);
    const [editandoData, setEditandoData] = useState({ nombre: '', pisoId: '' });
    
    const pisosMap = new Map(pisos.map(p => [p.id, p.nombre]));

    const handleAgregar = () => {
        if (nuevoNombre.trim() && pisoSeleccionado) {
            onAgregar({ nombre: nuevoNombre, pisoId: pisoSeleccionado });
            setNuevoNombre('');
            setPisoSeleccionado('');
        } else {
            alert("Por favor, ingrese un nombre y seleccione un piso.");
        }
    };

    const iniciarEdicion = (item) => {
        setEditandoId(item.id);
        setEditandoData({ nombre: item.nombre, pisoId: item.pisoId || '' });
    };

    const cancelarEdicion = () => {
        setEditandoId(null);
        setEditandoData({ nombre: '', pisoId: '' });
    };

    const guardarEdicion = () => {
        if (editandoData.nombre.trim() && editandoData.pisoId) {
            onEditar(editandoId, editandoData);
            cancelarEdicion();
        } else {
            alert("El nombre y el piso no pueden estar vacíos.");
        }
    };

    const handleKeyPress = (e) => {
        if (e.key === 'Enter') {
            if (editandoId !== null) {
                guardarEdicion();
            }
        }
    };

    return (
        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md">
            <h2 className="text-2xl font-bold mb-4 dark:text-white">{titulo}</h2>
            <div className="space-y-3 mb-4">
                <input 
                    type="text" 
                    value={nuevoNombre} 
                    onChange={(e) => setNuevoNombre(e.target.value)} 
                    placeholder="Nueva ubicación" 
                    className="w-full px-3 py-2 border border-gray-300 rounded-md dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                />
                <div className="flex gap-2">
                    <select 
                        value={pisoSeleccionado} 
                        onChange={(e) => setPisoSeleccionado(e.target.value)} 
                        className="flex-grow px-3 py-2 border border-gray-300 rounded-md bg-white dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                    >
                        <option value="">-- Asignar a piso --</option>
                        {pisos.map(p => <option key={p.id} value={p.id}>{p.nombre}</option>)}
                    </select>
                    <button onClick={handleAgregar} className="px-4 py-2 text-white bg-indigo-600 rounded-md hover:bg-indigo-700">Agregar</button>
                </div>
            </div>
            <ul className="divide-y divide-gray-200 dark:divide-gray-700 max-h-96 overflow-y-auto">
                {items.map(item => (
                    <li key={item.id} className="py-3 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
                        {editandoId === item.id ? (
                            <div className="flex-grow space-y-2 w-full">
                                <input 
                                    type="text" 
                                    value={editandoData.nombre} 
                                    onChange={(e) => setEditandoData({...editandoData, nombre: e.target.value})} 
                                    onKeyPress={handleKeyPress}
                                    className="w-full px-2 py-1 border border-indigo-300 rounded-md dark:bg-gray-700 dark:border-gray-600 dark:text-white" 
                                    autoFocus
                                />
                                <select 
                                    value={editandoData.pisoId || ''} 
                                    onChange={(e) => setEditandoData({...editandoData, pisoId: e.target.value})} 
                                    className="w-full px-2 py-1 border border-indigo-300 rounded-md bg-white dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                                >
                                    <option value="">-- Asignar a piso --</option>
                                    {pisos.map(p => <option key={p.id} value={p.id}>{p.nombre}</option>)}
                                </select>
                            </div>
                        ) : (
                            <span className="dark:text-gray-200">
                                {item.nombre} 
                                <span className="text-xs text-gray-500 dark:text-gray-400">
                                    ({pisosMap.get(item.pisoId) || 'Sin piso'})
                                </span>
                            </span>
                        )}
                        <div className="flex gap-3 flex-shrink-0">
                            {editandoId === item.id ? (
                                <>
                                    <button onClick={guardarEdicion} className="text-green-600 hover:text-green-800">Guardar</button>
                                    <button onClick={cancelarEdicion} className="text-gray-500 hover:text-gray-700">Cancelar</button>
                                </>
                            ) : (
                                <>
                                    <button onClick={() => iniciarEdicion(item)} className="text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300">Editar</button>
                                    <button onClick={() => onBorrar(item.id)} className="text-red-500 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300">Eliminar</button>
                                </>
                            )}
                        </div>
                    </li>
                ))}
                {items.length === 0 && (
                    <li className="py-4 text-center text-gray-500 dark:text-gray-400">
                        No hay ubicaciones registradas
                    </li>
                )}
            </ul>
        </div>
    );
};

function GestionPage() {
    const [ubicaciones, setUbicaciones] = useState([]);
    const [responsables, setResponsables] = useState([]);
    const [pisos, setPisos] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const fetchData = useCallback(async () => {
        try {
            setLoading(true);
            setError(null);
            const [resUbicaciones, resResponsables, resPisos] = await Promise.all([
                fetch('http://localhost:3001/api/ubicaciones'),
                fetch('http://localhost:3001/api/responsables'),
                fetch('http://localhost:3001/api/pisos')
            ]);
            if (!resUbicaciones.ok || !resResponsables.ok || !resPisos.ok) {
                throw new Error('Error al cargar los datos');
            }
            const [ubicacionesData, responsablesData, pisosData] = await Promise.all([
                resUbicaciones.json(), resResponsables.json(), resPisos.json()
            ]);
            setUbicaciones(ubicacionesData);
            setResponsables(responsablesData);
            setPisos(pisosData);
        } catch (error) {
            console.error("Error al cargar datos de gestión:", error);
            setError("Error al cargar los datos. Por favor, verifica la conexión con el servidor.");
        } finally {
            setLoading(false);
        }
    }, []);
    
    useEffect(() => {
        fetchData();
    }, [fetchData]);

    const handleAgregar = async (tipo, data) => {
        try {
            if (!data.nombre || data.nombre.trim() === '') {
                alert('El nombre es requerido');
                return;
            }
            const response = await fetch(`http://localhost:3001/api/${tipo}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data),
            });
            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.message || 'Error al agregar elemento');
            }
            await fetchData();
        } catch (error) { 
            console.error(`Error al agregar ${tipo}:`, error); 
            alert(`Error al agregar ${tipo}: ${error.message}`);
        }
    };

    const handleBorrar = async (tipo, id) => {
        if (!window.confirm("¿Estás seguro de que quieres eliminar este elemento?")) return;
        try {
            const response = await fetch(`http://localhost:3001/api/${tipo}/${id}`, { 
                method: 'DELETE' 
            });
            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.message || 'Error al eliminar elemento');
            }
            await fetchData();
        } catch (error) { 
            console.error(`Error al borrar ${tipo}:`, error); 
            alert(`Error al eliminar ${tipo}: ${error.message}`);
        }
    };

    const handleEditar = async (tipo, id, data) => {
        try {
            if (!data.nombre || data.nombre.trim() === '') {
                alert('El nombre es requerido');
                return;
            }
            const response = await fetch(`http://localhost:3001/api/${tipo}/${id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data),
            });
            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.message || 'Error al actualizar elemento');
            }
            await fetchData();
        } catch (error) { 
            console.error(`Error al editar ${tipo}:`, error); 
            alert(`Error al actualizar ${tipo}: ${error.message}`);
        }
    };

    if (loading) {
        return (
            <div className="min-h-screen bg-gray-100 dark:bg-gray-900 p-8 flex items-center justify-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="min-h-screen bg-gray-100 dark:bg-gray-900 p-8">
                <div className="max-w-7xl mx-auto">
                    <div className="flex justify-between items-center mb-6">
                        <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100">Gestión Administrativa</h1>
                        <Link to="/" className="px-4 py-2 text-white bg-gray-600 rounded-md hover:bg-gray-700">
                            Volver al Dashboard
                        </Link>
                    </div>
                    <div className="bg-red-100 dark:bg-red-900 border border-red-400 dark:border-red-600 text-red-700 dark:text-red-200 px-4 py-3 rounded">
                        <p className="font-bold">Error de conexión</p>
                        <p>{error}</p>
                        <button onClick={fetchData} className="mt-2 px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700">
                            Reintentar
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-100 dark:bg-gray-900 dark:text-gray-200 p-8">
            <div className="max-w-7xl mx-auto">
                <div className="flex justify-between items-center mb-6">
                    <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100">Gestión Administrativa</h1>
                    <Link to="/" className="px-4 py-2 text-white bg-gray-600 rounded-md hover:bg-gray-700">
                        Volver al Dashboard
                    </Link>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                    <SimpleGestionLista
                        titulo="Pisos"
                        items={pisos}
                        onAgregar={(data) => handleAgregar('pisos', data)}
                        onBorrar={(id) => handleBorrar('pisos', id)}
                        onEditar={(id, data) => handleEditar('pisos', id, data)}
                    />
                    <UbicacionesGestionLista
                        titulo="Ubicaciones"
                        items={ubicaciones}
                        pisos={pisos}
                        onAgregar={(data) => handleAgregar('ubicaciones', data)}
                        onBorrar={(id) => handleBorrar('ubicaciones', id)}
                        onEditar={(id, data) => handleEditar('ubicaciones', id, data)}
                    />
                    <SimpleGestionLista
                        titulo="Responsables"
                        items={responsables}
                        onAgregar={(data) => handleAgregar('responsables', data)}
                        onBorrar={(id) => handleBorrar('responsables', id)}
                        onEditar={(id, data) => handleEditar('responsables', id, data)}
                    />
                </div>
            </div>
        </div>
    );
}

export default GestionPage;