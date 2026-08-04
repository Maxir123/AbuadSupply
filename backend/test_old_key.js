const { Resend } = require('resend');
const resend = new Resend('re_egvLEoJt_4F9ivARpAd8U65bcHEFVU8S1');

async function testOldKey() {
  const { data, error } = await resend.emails.send({
    from: 'AbuadSupply <onboarding@resend.dev>',
    to: 'abuadsupply@gmail.com', 
    subject: 'Test Sandbox Override',
    html: '<p>Testing the sandbox</p>'
  });

  if (error) {
    console.error("Old key failed:", error);
  } else {
    console.log("Old key success:", data);
  }
}

testOldKey();
