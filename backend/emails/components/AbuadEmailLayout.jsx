const React = require('react');
const { Html, Head, Body, Container, Section, Row, Column, Text, Img, Link, Tailwind, Preview } = require('@react-email/components');

const AbuadEmailLayout = ({ previewText, title, children }) => {
  const currentYear = new Date().getFullYear();
  const frontendUrl = process.env.FRONTEND_URL || 'https://abuad-supply-kappa.vercel.app';
  const logoUrl = 'https://abuad-supply-kappa.vercel.app/logo.png';

  return (
    <Html>
      <Head />
      {previewText && <Preview>{previewText}</Preview>}
      <Tailwind>
        {/* Changed background to a very soft off-white and text to slate-700 for a lighter look */}
        <Body className="bg-[#f8fafc] font-sans text-slate-700 m-0 p-0 py-8">
          {/* Removed harsh borders, added a soft shadow and pure white background */}
          <Container className="mx-auto max-w-2xl bg-white p-8 shadow-sm rounded-xl overflow-hidden border border-solid border-slate-100">
            
            {/* 4px brand accent stripe — matches buildEmailTemplate top bar */}
            <Section style={{ height: '4px', backgroundColor: '#00B074', margin: '0 0 0 0', padding: 0, borderRadius: '12px 12px 0 0' }} />

            <Section className="text-center pb-6 mb-6">
              <Img
                src={logoUrl}
                alt="AbuadSupply Logo"
                width="160"
                height="auto"
                className="mx-auto my-4 object-contain"
              />
            </Section>

            <Section className="px-2">
              {children}
            </Section>

            <Section className="mt-12 pt-8 border-t border-solid border-slate-100 text-center">
              <Row className="w-full text-center px-4 mb-8">
                <Column className="w-1/3 align-top px-1">
                  <Text className="m-0 text-[22px] mb-2">🛡️</Text>
                  <Text className="m-0 text-[11px] font-medium text-slate-500">Quality you<br/>can trust</Text>
                </Column>
                <Column className="w-1/3 align-top px-1">
                  <Text className="m-0 text-[22px] mb-2">⭐</Text>
                  <Text className="m-0 text-[11px] font-medium text-slate-500">100% Authentic<br/>Products</Text>
                </Column>
                <Column className="w-1/3 align-top px-1">
                  <Text className="m-0 text-[22px] mb-2">⚡</Text>
                  <Text className="m-0 text-[11px] font-medium text-slate-500">Fast & Secure<br/>Delivery</Text>
                </Column>
              </Row>

              <Text className="text-sm font-semibold text-slate-700 mb-2">Got any questions?</Text>
              <Text className="text-xs text-slate-500 mb-6 m-0">
                Visit our <Link href={`${frontendUrl}/contact`} className="text-[#00B074] underline">Help Center</Link> or reply to this email.
              </Text>

              <Text className="text-[11px] text-slate-400 m-0 pb-6 leading-relaxed">
                © {currentYear} AbuadSupply. All rights reserved.<br/>
                This is an automated notification. Please do not reply.
              </Text>
            </Section>
          </Container>
        </Body>
      </Tailwind>
    </Html>
  );
};

module.exports = AbuadEmailLayout;