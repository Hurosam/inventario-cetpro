const express = require('express');
const cors = require('cors');
const mysql = require('mysql2/promise');
const { PDFDocument, rgb, StandardFonts } = require('pdf-lib');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const dbConfig = { host: 'localhost', user: 'root', password: '', database: 'inventario_cetpro_local' };
const app = express();
const port = 3001;

app.use(express.json({ limit: '10mb' }));
app.use(cors());
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

const storage = multer.diskStorage({
    destination: (req, file, cb) => { cb(null, 'uploads/'); },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
    }
});
const upload = multer({ storage: storage });

const getConnection = () => mysql.createConnection(dbConfig);

// =================================================================
// --- API PARA BIENES (/api/bienes) ---
// =================================================================

app.get('/api/bienes', async (req, res) => {
    let connection;
    try {
        connection = await getConnection();
        const [rows] = await connection.execute(`SELECT b.*, p.nombre AS piso, u.nombre AS ubicacionAsignada, r.nombre AS usuarioResponsable FROM bienes b LEFT JOIN ubicaciones u ON b.ubicacionId = u.id LEFT JOIN pisos p ON u.pisoId = p.id LEFT JOIN responsables r ON b.responsableId = r.id ORDER BY b.id DESC`);
        res.status(200).json(rows);
    } catch (error) { console.error("Error al obtener bienes:", error); res.status(500).json({ message: "Error al obtener bienes" }); }
    finally { if (connection) connection.end(); }
});

app.post('/api/bienes', upload.single('imagen'), async (req, res) => {
    let connection;
    try {
        connection = await getConnection();
        await connection.beginTransaction();
        
        const [contadorRows] = await connection.execute("SELECT ultimoValor FROM contadores WHERE nombre = 'nOrdenBienes' FOR UPDATE");
        const nOrden = contadorRows[0].ultimoValor + 1;
        
        const { ubicacionAsignada, usuarioResponsable, ...datosBien } = req.body;
        const [ubiRows] = await connection.execute('SELECT id FROM ubicaciones WHERE nombre = ?', [ubicacionAsignada]);
        const [respRows] = await connection.execute('SELECT id FROM responsables WHERE nombre = ?', [usuarioResponsable]);
        const ubicacionId = ubiRows[0]?.id || null;
        const responsableId = respRows[0]?.id || null;
        const imageUrl = req.file ? req.file.filename : null;

        const query = `INSERT INTO bienes (nOrden, tipo, denominacion, codigoPatrimonial, codigoInterno, marca, modelo, serie, cantidad, color, dimensiones, situacion, estadoConservacion, otrosDetalles, imageUrl, ubicacionId, responsableId) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;
        const [result] = await connection.execute(query, [ nOrden, datosBien.tipo, datosBien.denominacion, datosBien.codigoPatrimonial, datosBien.codigoInterno, datosBien.marca, datosBien.modelo, datosBien.serie, datosBien.cantidad, datosBien.color, datosBien.dimensiones, datosBien.situacion, datosBien.estadoConservacion, datosBien.otrosDetalles, imageUrl, ubicacionId, responsableId ]);
        
        await connection.execute("UPDATE contadores SET ultimoValor = ? WHERE nombre = 'nOrdenBienes'", [nOrden]);
        await connection.commit();

        const [newBien] = await connection.execute('SELECT b.*, u.nombre AS ubicacionAsignada, r.nombre AS usuarioResponsable, p.nombre AS piso FROM bienes b LEFT JOIN ubicaciones u ON b.ubicacionId = u.id LEFT JOIN responsables r ON b.responsableId = r.id LEFT JOIN pisos p ON u.pisoId = p.id WHERE b.id = ?', [result.insertId]);
        res.status(201).json(newBien[0]);
    } catch (error) {
        if (connection) await connection.rollback();
        console.error("Error al agregar el bien:", error); res.status(500).json({ message: "Error al agregar el bien" });
    } finally { if (connection) connection.end(); }
});

app.put('/api/bienes/:id', upload.single('imagen'), async (req, res) => {
    let connection;
    try {
        const { id } = req.params;
        const datosActualizados = req.body;
        connection = await getConnection();
        
        const [ubiRows] = await connection.execute('SELECT id FROM ubicaciones WHERE nombre = ?', [datosActualizados.ubicacionAsignada]);
        const [respRows] = await connection.execute('SELECT id FROM responsables WHERE nombre = ?', [datosActualizados.usuarioResponsable]);
        const ubicacionId = ubiRows.length > 0 ? ubiRows[0].id : null;
        const responsableId = respRows.length > 0 ? respRows[0].id : null;

        const [oldBienResult] = await connection.execute('SELECT imageUrl FROM bienes WHERE id = ?', [id]);
        const oldImageUrl = oldBienResult[0]?.imageUrl;
        let newImageUrl = oldImageUrl; // Por defecto, mantenemos la imagen antigua

        // Si se sube una nueva imagen O se pide borrar la existente
        if (req.file || datosActualizados.imageUrl === 'DELETE') {
            if (oldImageUrl) {
                const oldImagePath = path.join(__dirname, 'uploads', oldImageUrl);
                if (fs.existsSync(oldImagePath)) {
                    fs.unlinkSync(oldImagePath); // Borramos la antigua
                }
            }
            // Si se subió una nueva, asignamos el nuevo nombre. Si no, será null (porque se borró).
            newImageUrl = req.file ? req.file.filename : null;
        }

        const query = `UPDATE bienes SET tipo = ?, denominacion = ?, codigoPatrimonial = ?, codigoInterno = ?, marca = ?, modelo = ?, serie = ?, cantidad = ?, color = ?, dimensiones = ?, situacion = ?, estadoConservacion = ?, otrosDetalles = ?, imageUrl = ?, ubicacionId = ?, responsableId = ? WHERE id = ?`;
        const params = [
            datosActualizados.tipo, datosActualizados.denominacion, datosActualizados.codigoPatrimonial,
            datosActualizados.codigoInterno, datosActualizados.marca, datosActualizados.modelo,
            datosActualizados.serie, datosActualizados.cantidad, datosActualizados.color,
            datosActualizados.dimensiones, datosActualizados.situacion, datosActualizados.estadoConservacion,
            datosActualizados.otrosDetalles, newImageUrl, ubicacionId, responsableId, id
        ];
        
        await connection.execute(query, params);

        const [updatedBien] = await connection.execute('SELECT b.*, u.nombre AS ubicacionAsignada, r.nombre AS usuarioResponsable, p.nombre AS piso FROM bienes b LEFT JOIN ubicaciones u ON b.ubicacionId = u.id LEFT JOIN responsables r ON b.responsableId = r.id LEFT JOIN pisos p ON u.pisoId = p.id WHERE b.id = ?', [id]);
        res.status(200).json(updatedBien[0]);
    } catch (error) {
        console.error("Error al actualizar el bien:", error);
        res.status(500).json({ message: "Error al actualizar el bien." });
    } finally { if (connection) connection.end(); }
});

app.delete('/api/bienes/:id', async (req, res) => {
    let connection;
    try {
        const { id } = req.params;
        connection = await getConnection();
        const [bien] = await connection.execute('SELECT imageUrl FROM bienes WHERE id = ?', [id]);
        if (bien.length > 0 && bien[0].imageUrl) {
            const imagePath = path.join(__dirname, 'uploads', bien[0].imageUrl);
             if (fs.existsSync(imagePath)) fs.unlinkSync(imagePath);
        }
        await connection.execute('DELETE FROM bienes WHERE id = ?', [id]);
        res.status(200).json({ message: "Bien eliminado con éxito." });
    } catch (error) {
        console.error("Error al eliminar el bien:", error);
        res.status(500).json({ message: "Error en el servidor al eliminar el bien." });
    } finally { if (connection) connection.end(); }
});

// POST /api/bienes/bulk-upload
app.post('/api/bienes/bulk-upload', async (req, res) => {
    let connection;
    try {
        connection = await getConnection();
        await connection.beginTransaction();

        const bienes = req.body;
        if (!Array.isArray(bienes) || bienes.length === 0) {
            return res.status(400).json({ message: "No se proporcionaron datos válidos." });
        }

        const [contadorRows] = await connection.execute("SELECT ultimoValor FROM contadores WHERE nombre = 'nOrdenBienes' FOR UPDATE");
        let proximoNOrden = contadorRows[0].ultimoValor + 1;

        const [ubiRows] = await connection.execute('SELECT id, nombre FROM ubicaciones');
        const [respRows] = await connection.execute('SELECT id, nombre FROM responsables');
        const ubiMap = new Map(ubiRows.map(u => [u.nombre, u.id]));
        const respMap = new Map(respRows.map(r => [r.nombre, r.id]));
        
        // ✅ CAMBIO: Función para traducir el estado de conservación
        const getEstadoCode = (estado) => {
            const estadoLower = String(estado).toLowerCase();
            if (estadoLower.startsWith('b')) return 'B';
            if (estadoLower.startsWith('r')) return 'R';
            if (estadoLower.startsWith('m')) return 'M';
            return 'B'; // Valor por defecto si no coincide
        };

        for (const bien of bienes) {
            if (!bien.denominacion || !bien.tipo) continue;
            
            const nOrdenFinal = bien.nOrden || proximoNOrden++;
            
            // ✅ CAMBIO: Limpiamos los datos y aplicamos la traducción del estado
            const bienLimpio = {
                nOrden: nOrdenFinal,
                tipo: bien.tipo || null,
                denominacion: bien.denominacion || null,
                codigoPatrimonial: bien.codigoPatrimonial || null,
                codigoInterno: bien.codigoInterno || null,
                marca: bien.marca || null,
                modelo: bien.modelo || null,
                serie: bien.serie || null,
                cantidad: Number(bien.cantidad) || 1,
                color: bien.color || null,
                dimensiones: bien.dimensiones || null,
                situacion: bien.situacion || null,
                estadoConservacion: getEstadoCode(bien.estadoConservacion), // Usamos la función aquí
                otrosDetalles: bien.otrosDetalles || null,
                imageUrl: null,
                ubicacionId: ubiMap.get(bien.ubicacionAsignada) || null,
                responsableId: respMap.get(bien.usuarioResponsable) || null,
            };
            
            const query = `INSERT INTO bienes (nOrden, tipo, denominacion, codigoPatrimonial, codigoInterno, marca, modelo, serie, cantidad, color, dimensiones, situacion, estadoConservacion, otrosDetalles, imageUrl, ubicacionId, responsableId) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;
            await connection.execute(query, Object.values(bienLimpio));
        }
        
        await connection.execute("UPDATE contadores SET ultimoValor = ? WHERE nombre = 'nOrdenBienes'", [proximoNOrden - 1]);
        await connection.commit();
        res.status(201).json({ message: `${bienes.length} bienes han sido agregados con éxito.` });

    } catch (error) {
        if(connection) await connection.rollback();
        console.error("Error en la carga masiva:", error);
        res.status(500).json({ message: "Ocurrió un error durante la carga masiva." });
    } finally { 
        if (connection) connection.end(); 
    }
});


app.post('/api/bienes/bulk-delete', async (req, res) => {
    let connection;
    try {
        connection = await getConnection();
        const { ids } = req.body;
        
        if (!Array.isArray(ids) || ids.length === 0) {
            return res.status(400).json({ message: "Se requiere una lista de IDs." });
        }

        // Validar que todos los IDs sean números
        const validIds = ids.filter(id => Number.isInteger(Number(id)));
        if (validIds.length !== ids.length) {
            return res.status(400).json({ message: "Todos los IDs deben ser números válidos." });
        }

        // Crear placeholders para la consulta IN (?, ?, ?, ...)
        const placeholders = validIds.map(() => '?').join(',');
        
        // Primero, obtenemos las imágenes asociadas a los bienes que vamos a eliminar
        const selectQuery = `SELECT imageUrl FROM bienes WHERE id IN (${placeholders})`;
        const [bienes] = await connection.execute(selectQuery, validIds);
        
        // Eliminar archivos de imagen del sistema de archivos
        bienes.forEach(bien => {
            if (bien.imageUrl) {
                const imagePath = path.join(__dirname, 'uploads', bien.imageUrl);
                if (fs.existsSync(imagePath)) {
                    fs.unlinkSync(imagePath);
                }
            }
        });

        // Eliminar los bienes de la base de datos
        const deleteQuery = `DELETE FROM bienes WHERE id IN (${placeholders})`;
        const [result] = await connection.execute(deleteQuery, validIds);
        
        res.status(200).json({ 
            message: `${result.affectedRows} bienes eliminados correctamente.`,
            deletedCount: result.affectedRows
        });
        
    } catch (error) {
        console.error("Error en el borrado masivo:", error);
        res.status(500).json({ message: "Error en el servidor durante el borrado masivo." });
    } finally { 
        if (connection) connection.end(); 
    }
});


app.get('/api/bienes/reporte', async (req, res) => {
    let connection;
    try {
        connection = await getConnection();
        const [bienes] = await connection.execute('SELECT b.*, p.nombre AS piso, u.nombre AS ubicacion, r.nombre AS responsable FROM bienes b LEFT JOIN ubicaciones u ON b.ubicacionId = u.id LEFT JOIN pisos p ON u.pisoId = p.id LEFT JOIN responsables r ON b.responsableId = r.id ORDER BY b.id ASC');
        
        // 1. Cargar el archivo PDF de la plantilla
        const plantillaPath = path.join(__dirname, 'templates', 'plantilla_inventario.pdf');
        const plantillaBytes = await fs.readFile(plantillaPath);
        const pdfDoc = await PDFDocument.load(plantillaBytes);

        // 2. Preparar fuentes y colores
        const helveticaFont = await pdfDoc.embedFont(StandardFonts.Helvetica);
        const textColor = rgb(0, 0, 0); // Negro

        // 3. Obtener la primera página del documento
        const pages = pdfDoc.getPages();
        const firstPage = pages[0];

        // 4. Escribir los datos en la tabla (¡AQUÍ ESTÁ LA MAGIA!)
        // Estos valores de 'x' e 'y' necesitarán ser ajustados
        // para que coincidan EXACTAMENTE con tu plantilla.
        let yPosition = 600; // Posición Y inicial (desde arriba de la página)
        const xPositions = {
            nOrden: 50,
            denominacion: 100,
            marca: 250,
            modelo: 350,
            serie: 450,
            estado: 550,
            observacion: 650,
        };
        const lineHeight = 20; // Espacio entre filas

        bienes.forEach((bien, index) => {
            // Si nos quedamos sin espacio, creamos una nueva página (lógica futura)
            if (yPosition < 50) {
                // Por ahora, solo nos detenemos para no salirnos de la página
                return;
            }
            
            firstPage.drawText(String(bien.nOrden || index + 1), {
                x: xPositions.nOrden,
                y: yPosition,
                size: 8,
                font: helveticaFont,
                color: textColor,
            });
            firstPage.drawText(bien.denominacion || '-', {
                x: xPositions.denominacion,
                y: yPosition,
                size: 8,
                font: helveticaFont,
                color: textColor,
            });
            firstPage.drawText(bien.marca || 'S/M', {
                x: xPositions.marca,
                y: yPosition,
                size: 8,
                font: helveticaFont,
                color: textColor,
            });
            // ... y así sucesivamente para todas las demás columnas
            // (modelo, serie, estadoConservacion, observacionLugar)

            yPosition -= lineHeight; // Movemos la "pluma" hacia abajo para la siguiente fila
        });

        // 5. Guardar el PDF modificado en la memoria
        const pdfBytes = await pdfDoc.save();

        // 6. Enviar el PDF al navegador
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', 'attachment; filename=reporte-inventario-rellenado.pdf');
        res.send(Buffer.from(pdfBytes));

    } catch (error) {
        console.error("Error al generar el reporte PDF:", error);
        res.status(500).send("Error al generar el reporte.");
    } finally { 
        if (connection) connection.end(); 
    }
});


// =================================================================
// --- APIs GENÉRICAS Y ESPECÍFICAS ---
// =================================================================

const genericGet = (tableName) => async (req, res) => {
    let connection;
    try {
        const allowedTables = ['pisos', 'ubicaciones', 'responsables'];
        if (!allowedTables.includes(tableName)) return res.status(400).json({ message: "Tabla no válida." });
        connection = await getConnection();
        const [rows] = await connection.execute(`SELECT * FROM ${tableName} ORDER BY nombre ASC`);
        res.status(200).json(rows);
    } catch (error) { console.error(`Error al obtener ${tableName}:`, error); res.status(500).json({ message: `Error al obtener ${tableName}`}); }
    finally { if (connection) connection.end(); }
};

const genericDelete = (tableName) => async (req, res) => {
    let connection;
    try {
        const allowedTables = ['pisos', 'ubicaciones', 'responsables'];
        if (!allowedTables.includes(tableName)) return res.status(400).json({ message: "Tabla no válida."});
        connection = await getConnection();
        await connection.execute(`DELETE FROM ${tableName} WHERE id = ?`, [req.params.id]);
        res.status(200).json({ message: `${tableName.slice(0,-1)} eliminado con éxito`});
    } catch (error) { console.error(`Error al eliminar ${tableName}:`, error); res.status(500).json({ message: `Error al eliminar ${tableName}`}); }
    finally { if (connection) connection.end(); }
};

// === PISOS ===
app.get('/api/pisos', genericGet('pisos'));
app.post('/api/pisos', async (req, res) => {
    let connection;
    try {
        connection = await getConnection();
        const { nombre } = req.body;
        const [result] = await connection.execute('INSERT INTO pisos (nombre) VALUES (?)', [nombre]);
        res.status(201).json({ id: result.insertId, nombre });
    } catch(error) { console.error(error); res.status(500).json({ message: 'Error al crear piso' }); }
    finally { if (connection) connection.end(); }
});
app.put('/api/pisos/:id', async (req, res) => {
    let connection;
    try {
        connection = await getConnection();
        const { nombre } = req.body;
        const { id } = req.params;
        await connection.execute('UPDATE pisos SET nombre = ? WHERE id = ?', [nombre, id]);
        res.status(200).json({ id: parseInt(id, 10), nombre });
    } catch(error) { console.error(error); res.status(500).json({ message: 'Error al actualizar piso' }); }
    finally { if (connection) connection.end(); }
});
app.delete('/api/pisos/:id', genericDelete('pisos'));

// === UBICACIONES ===
app.get('/api/ubicaciones', genericGet('ubicaciones'));
app.post('/api/ubicaciones', async (req, res) => {
    let connection;
    try {
        connection = await getConnection();
        const { nombre, descripcion, pisoId } = req.body;
        // Validar que nombre no sea undefined o null
        if (!nombre || nombre.trim() === '') {
            return res.status(400).json({ message: 'El nombre es requerido' });
        }
        // Convertir pisoId vacío a null
        const finalPisoId = (pisoId === '' || pisoId === undefined) ? null : pisoId;
        const [result] = await connection.execute('INSERT INTO ubicaciones (nombre, descripcion, pisoId) VALUES (?, ?, ?)', [nombre, descripcion || null, finalPisoId]);
        res.status(201).json({ id: result.insertId, nombre, descripcion: descripcion || null, pisoId: finalPisoId });
    } catch(error) { 
        console.error('Error al crear ubicación:', error); 
        res.status(500).json({ message: 'Error al crear ubicación' }); 
    }
    finally { if (connection) connection.end(); }
});
app.put('/api/ubicaciones/:id', async (req, res) => {
    let connection;
    try {
        connection = await getConnection();
        const { nombre, descripcion, pisoId } = req.body;
        const { id } = req.params;
        // Validar que nombre no sea undefined o null
        if (!nombre || nombre.trim() === '') {
            return res.status(400).json({ message: 'El nombre es requerido' });
        }
        // Convertir pisoId vacío a null
        const finalPisoId = (pisoId === '' || pisoId === undefined) ? null : pisoId;
        await connection.execute('UPDATE ubicaciones SET nombre = ?, descripcion = ?, pisoId = ? WHERE id = ?', [nombre, descripcion || null, finalPisoId, id]);
        res.status(200).json({ id: parseInt(id, 10), nombre, descripcion: descripcion || null, pisoId: finalPisoId });
    } catch(error) { 
        console.error('Error al actualizar ubicación:', error); 
        res.status(500).json({ message: 'Error al actualizar ubicación' }); 
    }
    finally { if (connection) connection.end(); }
});
app.delete('/api/ubicaciones/:id', genericDelete('ubicaciones'));

// === RESPONSABLES ===
app.get('/api/responsables', genericGet('responsables'));
app.post('/api/responsables', async (req, res) => {
    let connection;
    try {
        connection = await getConnection();
        const { nombre, cargo } = req.body;
        // Validar que nombre no sea undefined o null
        if (!nombre || nombre.trim() === '') {
            return res.status(400).json({ message: 'El nombre es requerido' });
        }
        const [result] = await connection.execute('INSERT INTO responsables (nombre, cargo) VALUES (?, ?)', [nombre, cargo || null]);
        res.status(201).json({ id: result.insertId, nombre, cargo: cargo || null });
    } catch(error) { 
        console.error('Error al crear responsable:', error); 
        res.status(500).json({ message: 'Error al crear responsable' }); 
    }
    finally { if (connection) connection.end(); }
});
app.put('/api/responsables/:id', async (req, res) => {
    let connection;
    try {
        connection = await getConnection();
        const { nombre, cargo } = req.body;
        const { id } = req.params;
        // Validar que nombre no sea undefined o null
        if (!nombre || nombre.trim() === '') {
            return res.status(400).json({ message: 'El nombre es requerido' });
        }
        await connection.execute('UPDATE responsables SET nombre = ?, cargo = ? WHERE id = ?', [nombre, cargo || null, id]);
        res.status(200).json({ id: parseInt(id, 10), nombre, cargo: cargo || null });
    } catch(error) { 
        console.error('Error al actualizar responsable:', error); 
        res.status(500).json({ message: 'Error al actualizar responsable' }); 
    }
    finally { if (connection) connection.end(); }
});
app.delete('/api/responsables/:id', genericDelete('responsables'));

// --- INICIO DEL SERVIDOR ---
app.listen(port, () => {
    console.log(`✅ Servidor backend corriendo en http://localhost:${port}`);
});