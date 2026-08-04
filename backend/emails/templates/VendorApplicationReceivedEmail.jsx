const React = require('react');
const { Text, Link, Section } = require('@react-email/components');
const AbuadEmailLayout = require('../components/AbuadEmailLayout');

const frontendUrl = process.env.FRONTEND_URL || 'https://abuad-supply-kappa.vercel.app';

const VendorApplicationReceivedEmail = ({ vendorName }) => {
  return (
    <AbuadEmailLayout
      title="Application Received!"
      previewText="We've received your vendor application."
    >
      <Text className="m-0 mb-4 text-slate-800 text-base">
        Hi <strong>{vendorName || 'there'}</strong>, thanks so much for applying! 🎉
      </Text>
      <Text className="m-0 mb-5 text-slate-500 text-sm leading-relaxed">
        We've received your vendor application and we're genuinely excited you want to sell on AbuadSupply. Our team is looking it over now, and we'll get back to you as soon as a decision is made — usually within a couple of days.
      </Text>
      <Section className="bg-slate-50 border border-solid border-slate-100 rounded-xl p-4 mb-6">
        <Text className="m-0 text-slate-500 text-sm leading-relaxed">
          In the meantime, feel free to check your application status anytime from your dashboard. No need to reapply or follow up — we'll email you the moment there's an update.
        </Text>
      </Section>
      <Link
        href={`${frontendUrl}/vendor`}
        className="inline-block bg-[#00B074] text-white font-semibold px-6 py-3 rounded-lg text-sm no-underline"
      >
        Go to Dashboard →
      </Link>
    </AbuadEmailLayout>
  );
};

module.exports = VendorApplicationReceivedEmail;
