const express = require('express');
const router = express.Router();
const calculatorController = require('../controllers/calculator.controller');

router.get('/', calculatorController.showCalculator);
router.post('/', calculatorController.postCalculate);

module.exports = router;
