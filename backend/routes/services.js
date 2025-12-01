const express = require('express');
const router = express.Router();
const serviceCtrl = require('../controllers/serviceController');
const auth = require('../middleware/auth');
router.get('/', serviceCtrl.list);
router.post('/', auth, serviceCtrl.create);
module.exports = router;