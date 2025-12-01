const mongoose = require('mongoose');
const ConversationSchema = new mongoose.Schema({
participants: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
lastMessage: String
}, { timestamps: true });
module.exports = mongoose.model('Conversation', ConversationSchema);