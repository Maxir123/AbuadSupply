const React = require('react');
const { Text, Link, Section } = require('@react-email/components');
const AbuadEmailLayout = require('../components/AbuadEmailLayout');

const frontendUrl = process.env.FRONTEND_URL || 'https://abuad-supply-kappa.vercel.app';

const VendorApprovedEmail = ({ vendorName }) => {
  return (
    <AbuadEmailLayout
      title="Account Approved!"
      previewText="Your vendor account has been approved."
    >
      <Text className="m-0 mb-4 text-slate-800 text-base">
        Congratulations, <strong>{vendorName || 'there'}</strong> — you're officially a vendor! 🚀
      </Text>
      <Text className="m-0 mb-5 text-slate-500 text-sm leading-relaxed">
        Welcome aboard! Your application was approved and we've set you up with a free subscription plan to get started, no strings attached. We can't wait to see what you bring to the marketplace.
      </Text>
      <Section className="bg-slate-50 border border-solid border-slate-100 rounded-xl p-4 mb-6">
        <Text className="m-0 text-slate-500 text-sm leading-relaxed">
          Head into your dashboard to add your first products, set up your store profile, and start reaching customers across Nigeria.
        </Text>
      </Section>
      <Link
        href={`${frontendUrl}/vendor/dashboard`}
        className="inline-block bg-[#00B074] text-white font-semibold px-6 py-3 rounded-lg text-sm no-underline"
      >
        Access Your Dashboard →
      </Link>
    </AbuadEmailLayout>
  );
};

module.exports = VendorApprovedEmail;
