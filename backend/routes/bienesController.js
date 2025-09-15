const admin = require('firebase-admin');

// --- Configuración Inicial de Firebase Admin ---
// Esta configuración solo debe ejecutarse una vez en la aplicación
if (!admin.apps.length) {
    const serviceAccount = require('../serviceAccountKey.json'); // Asegúrate de tener este archivo
    admin.initializeApp({
      credential: admin.credential.cert(serviceAccount)
    });
}

// Objeto de acceso a la base de datos de Firestore
const db = admin.firestore();
const bienesCollection = db.collection('bienes');

// --- Lógica de Negocio (Funciones del Controlador) ---

/**
 * Obtiene todos los documentos de la colección 'bienes'.
 */
const getAllBienes = async (req, res) => {
    try {
        const snapshot = await bienesCollection.get();
        const bienesLista = [];
        
        snapshot.forEach(doc => {
            // Se agrega el ID del documento junto con sus datos
            bienesLista.push({ id: doc.id, ...doc.data() });
        });

        // Envía la lista de bienes como respuesta
        res.status(200).json(bienesLista);
    } catch (error) {
        console.error("Error al obtener los bienes:", error);
        res.status(500).json({ message: "Error en el servidor al obtener los bienes." });
    }
};

/**
 * Agrega un nuevo documento a la colección 'bienes'.
 */
const addBien = async (req, res) => {
    try {
        // Extrae los datos del cuerpo de la petición
        const datosBien = req.body;

        if (!datosBien || !datosBien.denominacion) {
            return res.status(400).json({ message: "La denominación es un campo requerido." });
        }

        const nuevoBien = {
            ...datosBien,
            // Añade una marca de tiempo del servidor para saber cuándo se creó
            fechaRegistro: admin.firestore.FieldValue.serverTimestamp() 
        };

        // Agrega el nuevo documento a la colección
        const docRef = await bienesCollection.add(nuevoBien);
        
        console.log("Nuevo bien agregado con ID:", docRef.id);
        res.status(201).json({ message: "Bien agregado con éxito", id: docRef.id });

    } catch (error) {
        console.error("Error al agregar el bien:", error);
        res.status(500).json({ message: "Error en el servidor al agregar el bien." });
    }
};

// Exportación de las funciones para que puedan ser usadas en las rutas
module.exports = {
    getAllBienes,
    addBien
};