const Conversation = require('../models/Conversation');
const Message = require('../models/Message');


exports.createConversation = async (req, res) => {
try {
const { participants } = req.body; // array of userIds
if (!participants || participants.length < 2) return res.status(400).json({ message: 'Need participants' });
const conv = await Conversation.create({ participants });
res.json(conv);
} catch (err) { res.status(500).json({ message: err.message }); }
};


exports.getConversationsForUser = async (req, res) => {
try {
const convs = await Conversation.find({ participants: req.user.id }).sort({ updatedAt: -1 }).populate('participants','name');
res.json(convs);
} catch (err) { res.status(500).json({ message: err.message }); }
};


exports.getMessages = async (req, res) => {
try {
const { id } = req.params; // conversation id
const msgs = await Message.find({ conversation: id }).sort({ createdAt: 1 }).populate('sender','name');
res.json(msgs);
} catch (err) { res.status(500).json({ message: err.message }); }
};