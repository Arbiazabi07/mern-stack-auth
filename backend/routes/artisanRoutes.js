const express = require('express');
const router = express.Router();
const artisanController = require('../controllers/artisanController');
const { authMiddleware, authorizeRoles } = require('../middleware/auth');

router.get('/', artisanController.getAllArtisans);
router.get('/:id', artisanController.getArtisanProfile);
router.put('/profile', authMiddleware, authorizeRoles('ARTISAN'), artisanController.updateArtisanProfile);

module.exports = router;
