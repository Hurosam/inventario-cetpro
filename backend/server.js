const express = require('express');
const cors = require('cors');
const admin = require('firebase-admin');
const PDFDocument = require('pdfkit');

// --- INICIALIZACIÓN DE FIREBASE ADMIN ---
try {
    const serviceAccount = require('./serviceAccountKey.json');
    admin.initializeApp({
      credential: admin.credential.cert(serviceAccount)
    });
    console.log("✅ Conexión con Firebase Admin establecida correctamente.");
} catch (error) {
    console.error("❌ ERROR: No se pudo inicializar Firebase Admin.", error);
    console.error("Asegúrate de que el archivo 'serviceAccountKey.json' existe en la carpeta 'backend'.");
    console.error(error);
    process.exit(1);
}

const db = admin.firestore();
const app = express();
const port = 3001;

app.use(express.json({ limit: '10mb' }));
app.use(cors());

// --- COLECCIONES DE FIRESTORE ---
const bienesCollection = db.collection('bienes');
const ubicacionesCollection = db.collection('ubicaciones');
const responsablesCollection = db.collection('responsables');
const contadoresCollection = db.collection('contadores');
const pisosCollection = db.collection('pisos');

// =================================================================
// --- API PARA BIENES (/api/bienes) ---
// =================================================================

// FUNCIÓN DE AYUDA (DRY) para buscar IDs a partir de nombres
const obtenerIdsDesdeNombres = async (datos) => {
    let ubicacionId = null;
    let responsableId = null;

    if (datos.ubicacionAsignada) {
        const ubiSnapshot = await ubicacionesCollection.where('nombre', '==', datos.ubicacionAsignada).limit(1).get();
        if (!ubiSnapshot.empty) ubicacionId = ubiSnapshot.docs[0].id;
    }
    if (datos.usuarioResponsable) {
        const respSnapshot = await responsablesCollection.where('nombre', '==', datos.usuarioResponsable).limit(1).get();
        if (!respSnapshot.empty) responsableId = respSnapshot.docs[0].id;
    }
    return { ubicacionId, responsableId };
};

// GET /api/bienes - Obtener todos los bienes (CON DATOS POBLADOS)
app.get('/api/bienes', async (req, res) => {
    try {
        const [bienesSnapshot, ubicacionesSnapshot, responsablesSnapshot, pisosSnapshot] = await Promise.all([
            bienesCollection.orderBy('fechaRegistro', 'desc').get(),
            ubicacionesCollection.get(),
            responsablesCollection.get(),
            pisosCollection.get()
        ]);

        const ubicacionesMap = new Map(ubicacionesSnapshot.docs.map(doc => [doc.id, doc.data()]));
        const responsablesMap = new Map(responsablesSnapshot.docs.map(doc => [doc.id, doc.data().nombre]));
        const pisosMap = new Map(pisosSnapshot.docs.map(doc => [doc.id, doc.data().nombre]));

        const bienesLista = bienesSnapshot.docs.map(doc => {
            const bienData = doc.data();
            const ubicacionData = ubicacionesMap.get(bienData.ubicacionId);
            
            return {
                id: doc.id,
                ...bienData,
                ubicacionAsignada: ubicacionData?.nombre || bienData.ubicacionAsignada || '',
                piso: ubicacionData ? pisosMap.get(ubicacionData.pisoId) : '',
                usuarioResponsable: responsablesMap.get(bienData.responsableId) || bienData.usuarioResponsable || ''
            };
        });
        res.status(200).json(bienesLista);
    } catch (error) {
        console.error("Error al obtener los bienes:", error);
        res.status(500).json({ message: "Error en el servidor al obtener los bienes." });
    }
});

// POST /api/bienes - Crear un nuevo bien (CON REFERENCIAS)
app.post('/api/bienes', async (req, res) => {
    try {
        const datosBien = req.body;
        if (!datosBien || !datosBien.denominacion) {
            return res.status(400).json({ message: "La denominación es un campo requerido." });
        }
        
        const contadorRef = contadoresCollection.doc('inventario');
        const { ubicacionId, responsableId } = await obtenerIdsDesdeNombres(datosBien);
        
        let proximoNOrden;
        await db.runTransaction(async (transaction) => {
            const contadorDoc = await transaction.get(contadorRef);
            proximoNOrden = (contadorDoc.exists ? contadorDoc.data().ultimoNOrden : 0) + 1;
            transaction.set(contadorRef, { ultimoNOrden: proximoNOrden }, { merge: true });
        });
        
        const nuevoBien = {
            ...datosBien,
            nOrden: proximoNOrden,
            fechaRegistro: admin.firestore.FieldValue.serverTimestamp(),
            ubicacionId: ubicacionId || null,
            responsableId: responsableId || null
        };
        const docRef = await bienesCollection.add(nuevoBien);
        const bienAgregadoSnapshot = await docRef.get();
        
        const ubicacionData = ubicacionId ? (await ubicacionesCollection.doc(ubicacionId).get()).data() : null;
        const pisoData = ubicacionData?.pisoId ? (await pisosCollection.doc(ubicacionData.pisoId).get()).data() : null;
        const responsableData = responsableId ? (await responsablesCollection.doc(responsableId).get()).data() : null;
        
        res.status(201).json({ 
            id: docRef.id, 
            ...bienAgregadoSnapshot.data(),
            ubicacionAsignada: ubicacionData?.nombre || datosBien.ubicacionAsignada,
            piso: pisoData?.nombre || '',
            usuarioResponsable: responsableData?.nombre || datosBien.usuarioResponsable
        });
    } catch (error) {
        console.error("Error al agregar el bien:", error);
        res.status(500).json({ message: "Error en el servidor al agregar el bien." });
    }
});

// PUT /api/bienes/:id - Actualizar un bien (CON REFERENCIAS)
app.put('/api/bienes/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const datosActualizados = req.body;
        delete datosActualizados.id;

        const { ubicacionId, responsableId } = await obtenerIdsDesdeNombres(datosActualizados);
        const datosParaGuardar = {
            ...datosActualizados,
            ubicacionId: ubicacionId || null,
            responsableId: responsableId || null
        };
        
        const docRef = bienesCollection.doc(id);
        await docRef.update(datosParaGuardar);
        
        const bienActualizadoSnapshot = await docRef.get();
        
        const ubicacionData = ubicacionId ? (await ubicacionesCollection.doc(ubicacionId).get()).data() : null;
        const pisoData = ubicacionData?.pisoId ? (await pisosCollection.doc(ubicacionData.pisoId).get()).data() : null;
        const responsableData = responsableId ? (await responsablesCollection.doc(responsableId).get()).data() : null;

        res.status(200).json({ 
            id: docRef.id, 
            ...bienActualizadoSnapshot.data(),
            ubicacionAsignada: ubicacionData?.nombre || datosActualizados.ubicacionAsignada,
            piso: pisoData?.nombre || '',
            usuarioResponsable: responsableData?.nombre || datosActualizados.usuarioResponsable
        });
    } catch (error) {
        console.error("Error al actualizar el bien:", error);
        res.status(500).json({ message: "Error en el servidor al actualizar el bien." });
    }
});

// DELETE /api/bienes/:id
app.delete('/api/bienes/:id', async (req, res) => {
    try {
        await bienesCollection.doc(req.params.id).delete();
        res.status(200).json({ message: "Bien eliminado con éxito." });
    } catch (error) {
        res.status(500).json({ message: "Error en el servidor al eliminar el bien." });
    }
});

// POST /api/bienes/bulk-upload
app.post('/api/bienes/bulk-upload', async (req, res) => {
    try {
        const bienes = req.body;
        if (!Array.isArray(bienes) || bienes.length === 0) {
            return res.status(400).json({ message: "No se proporcionaron datos válidos." });
        }
        const batch = db.batch();
        const contadorRef = contadoresCollection.doc('inventario');
        const contadorDoc = await contadorRef.get();
        let proximoNOrden = contadorDoc.exists ? contadorDoc.data().ultimoNOrden + 1 : 1;
        const todasUbicaciones = await ubicacionesCollection.get();
        const todosResponsables = await responsablesCollection.get();
        const ubiMap = new Map(todasUbicaciones.docs.map(doc => [doc.data().nombre, doc.id]));
        const respMap = new Map(todosResponsables.docs.map(doc => [doc.data().nombre, doc.id]));

        bienes.forEach(bien => {
            if (!bien.denominacion || !bien.tipo) return;
            const docRef = bienesCollection.doc();
            let nOrdenFinal = bien.nOrden || proximoNOrden++;
            const nuevoBien = {
                ...bien,
                nOrden: nOrdenFinal,
                cantidad: Number(bien.cantidad) || 1,
                fechaRegistro: admin.firestore.FieldValue.serverTimestamp(),
                ubicacionId: ubiMap.get(bien.ubicacionAsignada) || null,
                responsableId: respMap.get(bien.usuarioResponsable) || null,
            };
            batch.set(docRef, nuevoBien);
        });
        
        batch.set(contadorRef, { ultimoNOrden: proximoNOrden - 1 }, { merge: true });
        await batch.commit();
        res.status(201).json({ message: `${bienes.length} bienes han sido agregados con éxito.` });
    } catch (error) {
        console.error("Error en la carga masiva:", error);
        res.status(500).json({ message: "Ocurrió un error durante la carga masiva." });
    }
});

// POST /api/bienes/bulk-delete
app.post('/api/bienes/bulk-delete', async (req, res) => {
    try {
        const { ids } = req.body;
        if (!Array.isArray(ids) || ids.length === 0) {
            return res.status(400).json({ message: "Se requiere una lista de IDs." });
        }
        const batch = db.batch();
        ids.forEach(id => {
            const docRef = bienesCollection.doc(id);
            batch.delete(docRef);
        });
        await batch.commit();
        res.status(200).json({ message: `${ids.length} bienes eliminados correctamente.` });
    } catch (error) {
        console.error("Error en el borrado masivo:", error);
        res.status(500).json({ message: "Error en el servidor durante el borrado masivo." });
    }
});

// GET /api/bienes/reporte
app.get('/api/bienes/reporte', async (req, res) => {
    try {
        const snapshot = await bienesCollection.orderBy('denominacion', 'asc').get();
        const bienes = [];
        snapshot.forEach(doc => {
            bienes.push({ id: doc.id, ...doc.data() });
        });
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', 'attachment; filename=reporte-inventario.pdf');
        const doc = new PDFDocument({ margin: 50, size: 'A4' });
        doc.pipe(res);
        doc.fontSize(18).text('Reporte de Inventario - CETPRO KOTOSH', { align: 'center' });
        doc.moveDown();
        doc.fontSize(10).text(`Fecha de generación: ${new Date().toLocaleDateString('es-PE')}`, { align: 'right' });
        doc.moveDown(2);
        const tableTop = doc.y;
        const itemX = 50, codigoX = 200, marcaX = 300, estadoX = 450;
        doc.fontSize(10).font('Helvetica-Bold');
        doc.text('Denominación', itemX, tableTop);
        doc.text('Código', codigoX, tableTop);
        doc.text('Marca', marcaX, tableTop);
        doc.text('Estado', estadoX, tableTop);
        doc.moveTo(itemX, doc.y).lineTo(550, doc.y).stroke();
        doc.font('Helvetica');
        doc.moveDown();
        bienes.forEach(bien => {
            const y = doc.y;
            doc.fontSize(9).text(bien.denominacion || '-', itemX, y, { width: 140 });
            doc.text(bien.codigoPatrimonial || 'S/C', codigoX, y);
            doc.text(bien.marca || 'S/M', marcaX, y);
            doc.text(bien.estadoConservacion || '-', estadoX, y);
            doc.moveDown(1.5);
        });
        doc.end();
    } catch (error) {
        console.error("Error al generar el reporte PDF:", error);
        res.status(500).send("Error al generar el reporte.");
    }
});


// =================================================================
// --- API COMPLETA PARA PISOS (/api/pisos) ---
// =================================================================
app.get('/api/pisos', async (req, res) => {
    try {
        const snapshot = await pisosCollection.orderBy('nombre').get();
        const lista = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        res.status(200).json(lista);
    } catch (error) { res.status(500).json({ message: "Error al obtener pisos." }); }
});
app.post('/api/pisos', async (req, res) => {
    try {
        const nuevoPiso = { nombre: req.body.nombre };
        const docRef = await pisosCollection.add(nuevoPiso);
        res.status(201).json({ id: docRef.id, ...nuevoPiso });
    } catch (error) { res.status(500).json({ message: "Error al crear piso." }); }
});
app.put('/api/pisos/:id', async (req, res) => {
    try {
        await pisosCollection.doc(req.params.id).update({ nombre: req.body.nombre });
        res.status(200).json({ id: req.params.id, nombre: req.body.nombre });
    } catch (error) { res.status(500).json({ message: "Error al actualizar piso." }); }
});
app.delete('/api/pisos/:id', async (req, res) => {
    try {
        await pisosCollection.doc(req.params.id).delete();
        res.status(200).json({ message: 'Piso eliminado.' });
    } catch (error) { res.status(500).json({ message: "Error al eliminar piso." }); }
});


// =================================================================
// --- API COMPLETA PARA UBICACIONES (/api/ubicaciones) ---
// =================================================================
app.get('/api/ubicaciones', async (req, res) => {
    try {
        const snapshot = await ubicacionesCollection.orderBy('nombre').get();
        const lista = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        res.status(200).json(lista);
    } catch (error) { res.status(500).json({ message: "Error al obtener ubicaciones." }); }
});
app.post('/api/ubicaciones', async (req, res) => {
    try {
        const nuevaUbicacion = { 
            nombre: req.body.nombre, 
            descripcion: req.body.descripcion || '',
            pisoId: req.body.pisoId || null
        };
        const docRef = await ubicacionesCollection.add(nuevaUbicacion);
        res.status(201).json({ id: docRef.id, ...nuevaUbicacion });
    } catch (error) { res.status(500).json({ message: "Error al crear ubicación." }); }
});
app.delete('/api/ubicaciones/:id', async (req, res) => {
    try {
        await ubicacionesCollection.doc(req.params.id).delete();
        res.status(200).json({ message: 'Ubicación eliminada.' });
    } catch (error) { res.status(500).json({ message: "Error al eliminar ubicación." }); }
});
app.put('/api/ubicaciones/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const datosActualizados = { 
            nombre: req.body.nombre, 
            descripcion: req.body.descripcion || '',
            pisoId: req.body.pisoId || null
        };
        await ubicacionesCollection.doc(id).update(datosActualizados);
        res.status(200).json({ id, ...datosActualizados });
    } catch (error) { res.status(500).json({ message: "Error al actualizar ubicación." }); }
});

// =================================================================
// --- API COMPLETA PARA RESPONSABLES (/api/responsables) ---
// =================================================================
app.get('/api/responsables', async (req, res) => {
    try {
        const snapshot = await responsablesCollection.orderBy('nombre').get();
        const lista = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        res.status(200).json(lista);
    } catch (error) { res.status(500).json({ message: "Error al obtener responsables." }); }
});
app.post('/api/responsables', async (req, res) => {
    try {
        const nuevoResponsable = { nombre: req.body.nombre, cargo: req.body.cargo || '' };
        const docRef = await responsablesCollection.add(nuevoResponsable);
        res.status(201).json({ id: docRef.id, ...nuevoResponsable });
    } catch (error) { res.status(500).json({ message: "Error al crear responsable." }); }
});
app.delete('/api/responsables/:id', async (req, res) => {
    try {
        await responsablesCollection.doc(req.params.id).delete();
        res.status(200).json({ message: 'Responsable eliminado.' });
    } catch (error) { res.status(500).json({ message: "Error al eliminar responsable." }); }
});
app.put('/api/responsables/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const datosActualizados = { nombre: req.body.nombre, cargo: req.body.cargo || '' };
        await responsablesCollection.doc(id).update(datosActualizados);
        res.status(200).json({ id, ...datosActualizados });
    } catch (error) { res.status(500).json({ message: "Error al actualizar responsable." }); }
});

// --- INICIO DEL SERVIDOR ---
app.listen(port, () => {
    console.log(`✅ Servidor backend corriendo en http://localhost:${port}`);
});