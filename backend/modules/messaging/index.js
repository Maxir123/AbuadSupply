const vendorConversationRoutes = require('../../routes/vendorConversationRoutes');
const conversationRoutes = require('../../routes/conversationRoutes');
const messageRoutes = require('../../routes/messageRoutes');

module.exports = {
  DOMAIN: 'messaging',
  registerRoutes(app) {
    // Must mount before accounts' /api/vendors/:id wildcard
    app.use('/api/vendors', vendorConversationRoutes);
    app.use('/api/conversations', conversationRoutes);
    app.use('/api/messages', messageRoutes);
  },
};
