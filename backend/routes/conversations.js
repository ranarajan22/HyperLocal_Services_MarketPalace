const express = require('express');
const router = express.Router();
const convCtrl = require('../controllers/conversationController');
const auth = require('../middleware/auth');
router.post('/', auth, convCtrl.createConversation);
router.get('/', auth, convCtrl.getConversationsForUser);
router.get('/:id/messages', auth, convCtrl.getMessages);
module.exports = router;    