const React = require('react');
const {
  Html,
  Head,
  Body,
  Container,
  Section,
  Row,
  Column,
  Text,
  Img,
  Link,
  Hr,
  Tailwind,
  Preview
} = require('@react-email/components');

const AbuadEmailLayout = ({ previewText, title, children }) => {
  const currentYear = new Date().getFullYear();
  const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
  const logoUrl = `${frontendUrl}/logo.png`; // Fallback to frontend URL; should be replaced with CDN later.

  return (
    <Html>
      <Head />
      {previewText && <Preview>{previewText}</Preview>}
      <Tailwind>
        <Body className="bg-gray-100 font-sans text-gray-800 m-0 p-0 py-8">
          <Container className="mx-auto max-w-2xl bg-white p-6 shadow-sm rounded-lg overflow-hidden border border-solid border-gray-200">
            
            {/* Header / Logo area */}
            <Section className="text-center pb-4 border-b border-solid border-gray-200 mb-6">
              <Img
                src={logoUrl}
                alt="AbuadSupply Logo"
                width="150"
                height="auto"
                className="mx-auto my-4 object-contain"
              />
            </Section>

            {/* Main Content Area */}
            <Section className="px-2">
              {children}
            </Section>

            {/* Trust Badges & Footer */}
            <Section className="mt-10 pt-6 border-t border-solid border-gray-200 text-center">
              
              {/* Trust Badges */}
              <Row className="w-full text-center px-4 mb-8">
                <Column className="w-1/3 align-top px-1">
                  <div className="w-10 h-10 mx-auto bg-gray-100 rounded-full flex items-center justify-center mb-2">
                    <Text className="m-0 text-[18px]">🛡️</Text>
                  </div>
                  <Text className="m-0 text-[10px] font-bold text-gray-700">Quality you<br/>can trust</Text>
                </Column>
                <Column className="w-1/3 align-top px-1">
                  <div className="w-10 h-10 mx-auto bg-gray-100 rounded-full flex items-center justify-center mb-2">
                    <Text className="m-0 text-[18px]">📦</Text>
                  </div>
                  <Text className="m-0 text-[10px] font-bold text-gray-700">Easy Return<br/>Policy</Text>
                </Column>
                <Column className="w-1/3 align-top px-1">
                  <div className="w-10 h-10 mx-auto bg-gray-100 rounded-full flex items-center justify-center mb-2">
                    <Text className="m-0 text-[18px]">⚡</Text>
                  </div>
                  <Text className="m-0 text-[10px] font-bold text-gray-700">Fast & Secure<br/>Delivery</Text>
                </Column>
              </Row>

              {/* Support */}
              <Text className="text-sm font-bold text-gray-800 mb-2">Got any questions?</Text>
              <Text className="text-xs text-gray-500 mb-6 m-0">
                Visit our <Link href={`${frontendUrl}/contact`} className="text-orange-500 underline">Help Center</Link> or reply directly to this email.
              </Text>

              <Text className="text-[11px] text-gray-400 m-0 pb-10 leading-relaxed">
                © {currentYear} AbuadSupply. All rights reserved.<br/>
                This is an automated notification from AbuadSupply. Please do not reply to this email.
              </Text>
            </Section>

          </Container>
        </Body>
      </Tailwind>
    </Html>
  );
};

module.exports = AbuadEmailLayout;
