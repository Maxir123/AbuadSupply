const { Resend } = require('resend');
const resend = new Resend('re_QhGAqdnR_Gtj3B92NxvhoiHc5weMbnhrq');

async function testResend() {
  try {
    const { data, error } = await resend.emails.send({
      from: 'AbuadSupply <support@mail.abuadsupply.com>',
      to: 'abuadsupply@gmail.com', // just to test delivery
      subject: 'Test Email from mail.abuadsupply.com',
      html: '<p>This is a test email to verify the domain and API key.</p>'
    });

    if (error) {
      console.error("Resend API Error:", error);
    } else {
      console.log("Success! Message ID:", data.id);
    }
  } catch (err) {
    console.error("Execution Error:", err);
  }
}

testResend();
