import React from 'react';

function ListaBienes({ bienes, isLoading, onBorrarBien, onEditarBien, filtroTipo }) {
    if (isLoading) {
        return <p className="text-center text-gray-500 py-4 dark:text-gray-400">Cargando bienes...</p>;
    }
    
    if (!bienes || bienes.length === 0) {
        return <p className="text-center text-gray-500 py-4 dark:text-gray-400">No hay bienes que coincidan con la búsqueda.</p>;
    }

    const handleBorrarClick = (id, denominacion) => {
        if (window.confirm(`¿Estás seguro de que quieres eliminar "${denominacion}"?`)) {
            onBorrarBien(id);
        }
    };

    const formatoEstado = (estado) => {
        switch (estado) {
            case 'B': return 'Bueno';
            case 'R': return 'Regular';
            case 'M': return 'Malo';
            default: return estado;
        }
    };

    const mostrarCodigoPatrimonial = filtroTipo === 'Todos' || filtroTipo === 'Patrimonial';

    return (
        <div className="overflow-auto shadow-md rounded-lg border border-gray-200 dark:border-gray-700" style={{ maxHeight: '65vh' }}>
            <table className="min-w-full bg-white dark:bg-gray-800 text-sm">
                <thead className="bg-gray-50 dark:bg-gray-700 sticky top-0 z-10">
                    <tr>
                        <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">N°</th>
                        <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Tipo de Bien</th>
                        <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Denominación</th>
                        {mostrarCodigoPatrimonial && (
                            <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Cód. Patrimonial</th>
                        )}
                        <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Cód. Interno</th>
                        <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Marca</th>
                        <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Modelo</th>
                        <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Serie</th>
                        <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Dimensión</th>
                        <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Color</th>
                        <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Cantidad</th>
                        <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Situación</th>
                        <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Estado</th>
                        <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Imagen</th>
                        <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Piso</th>
                        <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Ubicación</th>
                        <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Responsable</th>
                        <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Otros</th>
                        <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Acciones</th>
                    </tr>
                </thead>
                <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                    {bienes.map((bien, i) => (
                        <tr key={bien.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                            <td className="px-3 py-4 whitespace-nowrap font-mono text-gray-500 dark:text-gray-400">{i + 1}</td>
                            <td className="px-3 py-4 whitespace-nowrap">
                                <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${bien.tipo === 'Patrimonial' ? 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200' : 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'}`}>
                                    {bien.tipo}
                                </span>
                            </td>
                            <td className="px-3 py-4 whitespace-nowrap font-medium text-gray-900 dark:text-gray-100">{bien.denominacion}</td>
                            {mostrarCodigoPatrimonial && (
                                <td className="px-3 py-4 whitespace-nowrap text-gray-600 dark:text-gray-300">{bien.codigoPatrimonial || '-'}</td>
                            )}
                            <td className="px-3 py-4 whitespace-nowrap text-gray-600 dark:text-gray-300">{bien.codigoInterno || '-'}</td>
                            <td className="px-3 py-4 whitespace-nowrap">{bien.marca || 'S/M'}</td>
                            <td className="px-3 py-4 whitespace-nowrap">{bien.modelo || 'S/M'}</td>
                            <td className="px-3 py-4 whitespace-nowrap">{bien.serie || 'S/N'}</td>
                            <td className="px-3 py-4 whitespace-nowrap">{bien.dimensiones || '-'}</td>
                            <td className="px-3 py-4 whitespace-nowrap">{bien.color || '-'}</td>
                            <td className="px-3 py-4 whitespace-nowrap text-center">{bien.cantidad}</td>
                            <td className="px-3 py-4 whitespace-nowrap">{bien.situacion}</td>
                            <td className="px-3 py-4 whitespace-nowrap">{formatoEstado(bien.estadoConservacion)}</td>
                            <td className="px-3 py-2">
                                {bien.imageUrl ? (
                                    <a href={`http://localhost:3001/uploads/${bien.imageUrl}`} target="_blank" rel="noopener noreferrer">
                                        <img 
                                            src={`http://localhost:3001/uploads/${bien.imageUrl}`} 
                                            alt={bien.denominacion}
                                            className="h-12 w-12 object-cover rounded-md hover:scale-110 transition-transform duration-200"
                                        />
                                    </a>
                                ) : (
                                    <div className="h-12 w-12 bg-gray-200 dark:bg-gray-700 rounded-md flex items-center justify-center">
                                        <span className="text-xs text-gray-500">N/A</span>
                                    </div>
                                )}
                            </td>
                            <td className="px-3 py-4 whitespace-nowrap">{bien.piso || '-'}</td>
                            <td className="px-3 py-4 whitespace-nowrap">{bien.ubicacionAsignada || '-'}</td>
                            <td className="px-3 py-4 whitespace-nowrap">{bien.usuarioResponsable || '-'}</td>
                            <td className="px-3 py-4 whitespace-nowrap max-w-xs truncate" title={bien.otrosDetalles}>{bien.otrosDetalles || '-'}</td>
                            <td className="px-3 py-4 whitespace-nowrap font-medium space-x-4">
                                <button onClick={() => onEditarBien(bien)} className="text-indigo-600 hover:text-indigo-900 dark:text-indigo-400 dark:hover:text-indigo-300 focus:outline-none">Editar</button>
                                <button onClick={() => handleBorrarClick(bien.id, bien.denominacion)} className="text-red-600 hover:text-red-900 dark:text-red-400 dark:hover:text-red-300 focus:outline-none">Borrar</button>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

export default ListaBienes;