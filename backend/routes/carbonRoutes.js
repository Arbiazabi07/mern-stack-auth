const express = require('express');
const router = express.Router();
const carbonController = require('../controllers/carbonController');

router.post('/calculate', carbonController.calculateCarbon);
router.get('/summary', carbonController.getCarbonSummary);

module.exports = router;
