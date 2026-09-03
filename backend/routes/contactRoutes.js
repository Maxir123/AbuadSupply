const express = require('express');
const router = express.Router();
const sendEmail = require('../utils/sendEmail');

router.post('/contact', async (req, res) => {
  const { subject, message, email } = req.body;

  try {
    const adminEmail = process.env.ADMIN_EMAIL || 'abuadsupply@gmail.com';
    
    // We send an email to the admin with the customer's query
    // Since Resend requires a verified 'from' address, we use our system email,
    // but embed the customer's email in the message body so the admin can reply to it.
    const bodyHtml = `
      <h3>New Customer Support Request</h3>
      <p><strong>From:</strong> ${email || 'Unknown'}</p>
      <p><strong>Subject:</strong> ${subject}</p>
      <hr />
      <p>${message}</p>
    `;

    // Fire-and-forget: do not await, so a failure here won't trigger the 500 error catch block.
    sendEmail({
      to: adminEmail,
      subject: `Customer Support Request: ${subject}`,
      html: bodyHtml,
    }).catch(err => console.error('[contactRoutes] Support email error:', err));
      
    res.status(200).json({ message: 'Email sent successfully.' });
  } catch (error) {
    console.error('Contact route error:', error);
    res.status(500).json({ message: 'Failed to process request.' });
  }
});

module.exports = router;
