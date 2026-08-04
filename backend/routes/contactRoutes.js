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

    await sendEmail({
      to: adminEmail,
      subject: `Customer Support Request: ${subject}`,
      html: bodyHtml,
      // If we wanted to, we could add replyTo to sendEmail.js in the future,
      // but for now the admin can see the email in the body.
    });
      
    res.status(200).json({ message: 'Email sent successfully.' });
  } catch (error) {
    console.error('Email error:', error);
    res.status(500).json({ message: 'Email sending failed.' });
  }
});

module.exports = router;
