import React, { useState, useEffect, useMemo, useRef } from 'react';

const estadoInicialFormulario = {
    denominacion: '', cantidad: 1, tipo: 'Interno', codigoPatrimonial: '',
    codigoInterno: '', 
    marca: '', modelo: '', serie: '', color: '', dimensiones: '',
    otrosDetalles: '', situacion: 'EN USO', estadoConservacion: 'B', 
    piso: '', 
    ubicacionAsignada: '', 
    usuarioResponsable: '' 
};

function AgregarBienForm({ bienAEditar, onFormSubmit, onCancel }) {
    const [formData, setFormData] = useState(estadoInicialFormulario);
    const [isLoading, setIsLoading] = useState(false);
    const [mensaje, setMensaje] = useState(null);
    const [ubicaciones, setUbicaciones] = useState([]);
    const [responsables, setResponsables] = useState([]);
    const [pisos, setPisos] = useState([]);
    const [selectedImage, setSelectedImage] = useState(null);
    const [previewImage, setPreviewImage] = useState(null);
    const fileInputRef = useRef(null);

    const handleRemoveImage = () => {
        setSelectedImage(null);
        setPreviewImage(null);
        // Marcamos el campo imageUrl con 'DELETE' para que el backend sepa que debe borrarla
        setFormData(prevState => ({ ...prevState, imageUrl: 'DELETE' }));
        // Reseteamos el valor del input de archivo por si el usuario quiere seleccionar el mismo archivo de nuevo
        if (fileInputRef.current) {
            fileInputRef.current.value = "";
        }
    };
    
    useEffect(() => {
        const fetchOpciones = async () => {
            try {
                const [resUbicaciones, resResponsables, resPisos] = await Promise.all([
                    fetch('http://localhost:3001/api/ubicaciones'),
                    fetch('http://localhost:3001/api/responsables'),
                    fetch('http://localhost:3001/api/pisos')
                ]);
                setUbicaciones(await resUbicaciones.json());
                setResponsables(await resResponsables.json());
                setPisos(await resPisos.json());
            } catch (error) {
                console.error("Error al cargar opciones del formulario", error);
            }
        };
        fetchOpciones();
    }, []);

    useEffect(() => {
        if (bienAEditar) {
            setFormData({ ...estadoInicialFormulario, ...bienAEditar });
            setPreviewImage(bienAEditar.imageUrl ? `http://localhost:3001/uploads/${bienAEditar.imageUrl}` : null);
            setSelectedImage(null);
        } else {
            setFormData(estadoInicialFormulario);
            setPreviewImage(null);
            setSelectedImage(null);
        }
    }, [bienAEditar]);

    const isEditing = !!bienAEditar;

    const handleChange = (e) => {
        const { name, value, type } = e.target;
        if (name === 'piso') {
            setFormData(prevState => ({ ...prevState, piso: value, ubicacionAsignada: '' }));
        } else {
            let valorProcesado = type === 'number' ? (parseInt(value, 10) || '') : value;
            setFormData(prevState => ({ ...prevState, [name]: valorProcesado }));
        }
    };

    const handleImageChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            setSelectedImage(file);
            setPreviewImage(URL.createObjectURL(file));
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (formData.cantidad === '' || formData.cantidad <= 0) {
            setMensaje({ tipo: 'error', texto: 'La cantidad debe ser un número mayor que 0.' });
            return;
        }
        setIsLoading(true);
        setMensaje(null);
        const dataToSend = new FormData();
        for (const key in formData) {
            dataToSend.append(key, formData[key]);
        }
        if (selectedImage) {
            dataToSend.append('imagen', selectedImage);
        }
        try {
            await onFormSubmit(dataToSend, isEditing);
        } catch (error) {
            console.error('Error al enviar el formulario:', error);
            setMensaje({ tipo: 'error', texto: error.message });
        } finally {
            setIsLoading(false);
        }
    };
    
    const MensajeAlerta = () => {
        if (!mensaje) return null;
        const clasesColor = mensaje.tipo === 'exito' 
            ? 'bg-green-100 border-green-400 text-green-700 dark:bg-green-900/30 dark:text-green-200 dark:border-green-600' 
            : 'bg-red-100 border-red-400 text-red-700 dark:bg-red-900/30 dark:text-red-200 dark:border-red-600';
        return (
            <div className={`border px-4 py-3 rounded relative mb-4 ${clasesColor}`} role="alert">
                <span className="block sm:inline">{mensaje.texto}</span>
            </div>
        );
    };
    
    const ubicacionesDelPiso = useMemo(() => {
        if (!formData.piso) return [];
        const pisoSeleccionado = pisos.find(p => p.nombre === formData.piso);
        if (!pisoSeleccionado) return [];
        return ubicaciones.filter(u => u.pisoId === pisoSeleccionado.id);
    }, [formData.piso, pisos, ubicaciones]);

        return (
        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-lg">
            <form onSubmit={handleSubmit} className="space-y-4">
                <h2 className="text-2xl font-bold text-gray-800 dark:text-gray-100">
                    {isEditing ? 'Editar Bien' : 'Registrar Nuevo Bien'}
                </h2>
                <MensajeAlerta />
                
                <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Imagen del Bien</label>
                    <div className="mt-2 flex items-center gap-4">
                        <div className="w-32 h-32 rounded-md bg-gray-100 dark:bg-gray-700 flex items-center justify-center overflow-hidden flex-shrink-0">
                            {previewImage ? (
                                <img src={previewImage} alt="Vista previa" className="w-full h-full object-cover" />
                            ) : (
                                <span className="text-xs text-gray-500 dark:text-gray-400">Sin imagen</span>
                            )}
                        </div>
                        <div className="flex flex-col gap-2">
                            <input 
                                type="file" 
                                accept="image/*" 
                                onChange={handleImageChange} 
                                className="hidden"
                                ref={fileInputRef}
                            />
                            <button 
                                type="button"
                                onClick={() => fileInputRef.current.click()}
                                className="cursor-pointer bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2 px-4 rounded-md text-sm transition-colors"
                            >
                                Seleccionar archivo
                            </button>
                            {previewImage && (
                                <button
                                    type="button"
                                    onClick={handleRemoveImage}
                                    className="bg-red-600 hover:bg-red-700 text-white font-bold py-2 px-4 rounded-md text-sm transition-colors"
                                >
                                    Quitar imagen
                                </button>
                            )}
                            <span className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                                {selectedImage ? selectedImage.name : (bienAEditar?.imageUrl ? "Imagen actual guardada." : "Sin archivos seleccionados")}
                            </span>
                        </div>
                    </div>
                </div>

                <div>
                    <label htmlFor="denominacion" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                        Denominación
                    </label>
                    <input 
                        id="denominacion" 
                        type="text" 
                        name="denominacion" 
                        value={formData.denominacion} 
                        onChange={handleChange} 
                        required 
                        className="mt-1 block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:ring-indigo-500 focus:border-indigo-500 dark:focus:ring-indigo-400 dark:focus:border-indigo-400"
                    />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <label htmlFor="tipo" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                            Tipo de Bien
                        </label>
                        <select 
                            id="tipo" 
                            name="tipo" 
                            value={formData.tipo} 
                            onChange={handleChange} 
                            className="mt-1 block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500 dark:focus:ring-indigo-400 dark:focus:border-indigo-400"
                        >
                            <option value="Interno">Interno</option>
                            <option value="Patrimonial">Patrimonial</option>
                        </select>
                    </div>
                    <div>
                        <label htmlFor="codigoInterno" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                            Código Interno
                        </label>
                        <input 
                            id="codigoInterno" 
                            type="text" 
                            name="codigoInterno" 
                            value={formData.codigoInterno} 
                            onChange={handleChange} 
                            className="mt-1 block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:ring-indigo-500 focus:border-indigo-500 dark:focus:ring-indigo-400 dark:focus:border-indigo-400"
                        />
                    </div>
                </div>

                {formData.tipo === 'Patrimonial' && (
                    <div>
                        <label htmlFor="codigoPatrimonial" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                            Código Patrimonial
                        </label>
                        <input 
                            id="codigoPatrimonial" 
                            type="text" 
                            name="codigoPatrimonial" 
                            value={formData.codigoPatrimonial} 
                            onChange={handleChange} 
                            required={formData.tipo === 'Patrimonial'} 
                            className="mt-1 block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:ring-indigo-500 focus:border-indigo-500 dark:focus:ring-indigo-400 dark:focus:border-indigo-400"
                        />
                    </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                        <label htmlFor="marca" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                            Marca
                        </label>
                        <input 
                            id="marca" 
                            type="text" 
                            name="marca" 
                            value={formData.marca} 
                            onChange={handleChange} 
                            className="mt-1 block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:ring-indigo-500 focus:border-indigo-500 dark:focus:ring-indigo-400 dark:focus:border-indigo-400"
                        />
                    </div>
                    <div>
                        <label htmlFor="modelo" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                            Modelo
                        </label>
                        <input 
                            id="modelo" 
                            type="text" 
                            name="modelo" 
                            value={formData.modelo} 
                            onChange={handleChange} 
                            className="mt-1 block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:ring-indigo-500 focus:border-indigo-500 dark:focus:ring-indigo-400 dark:focus:border-indigo-400"
                        />
                    </div>
                    <div>
                        <label htmlFor="serie" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                            Serie
                        </label>
                        <input 
                            id="serie" 
                            type="text" 
                            name="serie" 
                            value={formData.serie} 
                            onChange={handleChange} 
                            className="mt-1 block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:ring-indigo-500 focus:border-indigo-500 dark:focus:ring-indigo-400 dark:focus:border-indigo-400"
                        />
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                        <label htmlFor="cantidad" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                            Cantidad
                        </label>
                        <input 
                            id="cantidad" 
                            type="number" 
                            name="cantidad" 
                            value={formData.cantidad} 
                            onChange={handleChange} 
                            required 
                            className="mt-1 block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:ring-indigo-500 focus:border-indigo-500 dark:focus:ring-indigo-400 dark:focus:border-indigo-400"
                        />
                    </div>
                    <div>
                        <label htmlFor="color" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                            Color
                        </label>
                        <input 
                            id="color" 
                            type="text" 
                            name="color" 
                            value={formData.color} 
                            onChange={handleChange} 
                            className="mt-1 block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:ring-indigo-500 focus:border-indigo-500 dark:focus:ring-indigo-400 dark:focus:border-indigo-400"
                        />
                    </div>
                    <div>
                        <label htmlFor="dimensiones" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                            Dimensión / Medida
                        </label>
                        <input 
                            id="dimensiones" 
                            type="text" 
                            name="dimensiones" 
                            value={formData.dimensiones} 
                            onChange={handleChange} 
                            className="mt-1 block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:ring-indigo-500 focus:border-indigo-500 dark:focus:ring-indigo-400 dark:focus:border-indigo-400"
                        />
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <label htmlFor="situacion" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                            Situación
                        </label>
                        <select 
                            id="situacion" 
                            name="situacion" 
                            value={formData.situacion} 
                            onChange={handleChange} 
                            className="mt-1 block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500 dark:focus:ring-indigo-400 dark:focus:border-indigo-400"
                        >
                            <option value="EN USO">En Uso</option>
                            <option value="EN ALMACÉN">En Almacén</option>
                            <option value="DE BAJA">De Baja</option>
                        </select>
                    </div>
                     <div>
                        <label htmlFor="estadoConservacion" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                            Estado de Conservación
                        </label>
                        <select 
                            id="estadoConservacion" 
                            name="estadoConservacion" 
                            value={formData.estadoConservacion} 
                            onChange={handleChange} 
                            className="mt-1 block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500 dark:focus:ring-indigo-400 dark:focus:border-indigo-400"
                        >
                            <option value="B">Bueno (B)</option>
                            <option value="R">Regular (R)</option>
                            <option value="M">Malo (M)</option>
                        </select>
                    </div>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <label htmlFor="piso" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                            Piso
                        </label>
                        <select 
                            id="piso" 
                            name="piso" 
                            value={formData.piso} 
                            onChange={handleChange} 
                            className="mt-1 block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500 dark:focus:ring-indigo-400 dark:focus:border-indigo-400"
                        >
                            <option value="">-- Seleccione un piso --</option>
                            {pisos.map(p => (
                                <option key={p.id} value={p.nombre}>{p.nombre}</option>
                            ))}
                        </select>
                    </div>
                    <div>
                        <label htmlFor="ubicacionAsignada" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                            Ubicación
                        </label>
                        <select 
                            id="ubicacionAsignada" 
                            name="ubicacionAsignada" 
                            value={formData.ubicacionAsignada} 
                            onChange={handleChange} 
                            disabled={!formData.piso} 
                            className="mt-1 block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 rounded-md shadow-sm disabled:bg-gray-100 dark:disabled:bg-gray-600 disabled:text-gray-500 dark:disabled:text-gray-400 focus:ring-indigo-500 focus:border-indigo-500 dark:focus:ring-indigo-400 dark:focus:border-indigo-400"
                        >
                            <option value="">-- Seleccione una ubicación --</option>
                            {ubicacionesDelPiso.map(u => (
                                <option key={u.id} value={u.nombre}>{u.nombre}</option>
                            ))}
                        </select>
                    </div>
                </div>

                <div>
                    <label htmlFor="usuarioResponsable" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                        Usuario Responsable
                    </label>
                    <select 
                        id="usuarioResponsable" 
                        name="usuarioResponsable" 
                        value={formData.usuarioResponsable} 
                        onChange={handleChange} 
                        className="mt-1 block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500 dark:focus:ring-indigo-400 dark:focus:border-indigo-400"
                    >
                        <option value="">-- Seleccione un responsable --</option>
                        {responsables.map(r => (
                            <option key={r.id} value={r.nombre}>{r.nombre}</option>
                        ))}
                    </select>
                </div>

                <div>
                    <label htmlFor="otrosDetalles" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                        Otros Detalles / Descripción
                    </label>
                    <textarea 
                        id="otrosDetalles" 
                        name="otrosDetalles" 
                        value={formData.otrosDetalles} 
                        onChange={handleChange} 
                        rows="3" 
                        className="mt-1 block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:ring-indigo-500 focus:border-indigo-500 dark:focus:ring-indigo-400 dark:focus:border-indigo-400"
                    ></textarea>
                </div>
                
                <div className="pt-4 flex gap-4">
                    <button 
                        type="button" 
                        onClick={onCancel} 
                        className="w-full flex justify-center py-2 px-4 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-700 hover:bg-gray-50 dark:hover:bg-gray-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-500 transition-colors"
                    >
                        Cancelar
                    </button>
                    <button 
                        type="submit" 
                        disabled={isLoading} 
                        className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:bg-indigo-400 dark:disabled:bg-indigo-500 transition-colors"
                    >
                        {isLoading ? 'Guardando...' : (isEditing ? 'Actualizar Bien' : 'Guardar Bien')}
                    </button>
                </div>
            </form>
        </div>
    );
}

export default AgregarBienForm;