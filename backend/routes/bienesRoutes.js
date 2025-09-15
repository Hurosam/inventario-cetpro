const express = require('express');
const router = express.Router();

// Importación del controlador de bienes
const bienesController = require('../controllers/bienesController');

// --- Definición de Endpoints para /api/bienes ---

// Ruta para obtener todos los bienes (GET /)
router.get('/', bienesController.getAllBienes);

// Ruta para agregar un nuevo bien (POST /)
router.post('/', bienesController.addBien);

// Aquí se podrían agregar futuras rutas como:
// router.get('/:id', bienesController.getBienById);
// router.put('/:id', bienesController.updateBien);
// router.delete('/:id', bienesController.deleteBien);

module.exports = router;