/**
 * Disclaimer, privacy policy and terms. The privacy policy describes what the
 * code does: change it together with what is collected, stored or shared.
 */
export interface LegalPage {
  path: string;
  heading: string;
  description: string;
  updated: string;
  html: string;
}

const CONTACT = '<a href="mailto:hello@neuly.com">hello@neuly.com</a>';
const UPDATED = 'December 24, 2026';

export const LEGAL_PAGES: LegalPage[] = [
  {
    path: '/disclaimer',
    heading: 'Medical Disclaimer',
    description: 'Neuly is an information service, not a medical provider. What that means for the trials, research and care listings on this site.',
    updated: UPDATED,
    html: `
<h2>Not medical advice</h2><p>Nothing on Neuly is medical advice, diagnosis or treatment, and using Neuly does not create a doctor–patient or any other professional relationship. Talk to a licensed professional about any medical condition or treatment, and never disregard or delay professional advice because of something you read here. Do not start, stop or change a medication to qualify for a study without speaking to your doctor.</p>
<h2>Clinical studies</h2><p>Study listings come from ClinicalTrials.gov. Our trial finder is a pre-screen from registry data, not a decision about eligibility: only the study team can confirm whether you qualify. A listing is not an endorsement or an assessment of a study’s safety.</p>
<h2>Care listings</h2><p>Listings are provided for information. Neuly does not deliver care and does not guarantee the quality or legality of any provider’s services. Check a provider’s licence with the regulator before you book.</p>
<h2>Legal status</h2><p>Many substances covered on Neuly are controlled, and possessing or using them is illegal in many places outside authorised research or state-regulated programs. Neuly does not encourage illegal or unsupervised use. You are responsible for knowing the law that applies to you.</p>
<h2>Accuracy</h2><p>Records are compiled automatically from public sources and may be incomplete, out of date or wrong. Check the original source before relying on them. Market data is not investment advice.</p>
<h2>In an emergency</h2><p>If you are in a medical or mental-health emergency, call your local emergency number. In the United States you can call or text 988 to reach the Suicide &amp; Crisis Lifeline.</p>`
  },
  {
    path: '/privacy',
    heading: 'Privacy Policy',
    description: 'What Neuly collects, why, who sees it, and how to delete it.',
    updated: UPDATED,
    html: `
<h2>Your account</h2><p>When you create an account we store your email address, your name and organization if you give them, and a one-way hash of your password. We also store what you save on Neuly: bookmarks, alerts, datasets, API keys and API usage. We email you account messages, the alerts you set up, and a weekly digest, which you can switch off on the Account page.</p>
<h2>The trial finder</h2><p>The answers you give the trial finder (conditions, age, sex, location) are sent to our server to find matching studies and are not saved to a profile unless you ask us to. If you save a trial-match profile we store those answers to match you to new studies and, if you choose, email you about them. Neuly’s recruiting team can only see your profile if you tick the box that allows it. You can delete the profile at any time from the trial finder.</p>
<h2>When you ask to be contacted</h2><p>If you send a request to a clinic, company or study, we store what you enter — your name, email, and any phone number, location, condition and message — and share it with that organization so it can contact you. This can include health information; share only what you are comfortable with. Organizations may pay Neuly a fee to receive the contact details of people who ask to hear from them. We do not pass your details to organizations you did not ask to hear from.</p>
<h2>Activity</h2><p>When you are signed in we record which records you open. Organizations that manage a listing on Neuly see how many people viewed it and the organization names those people entered in their accounts, but not their names or email addresses. We use IP addresses to limit abuse, and our hosting providers keep standard server logs.</p>
<h2>Cookies</h2><p>We set one cookie, which keeps you signed in. We do not use advertising or third-party analytics cookies. Pages load fonts from Google Fonts, which receives your IP address when your browser requests them.</p>
<h2>Service providers</h2><p>We use other companies to run Neuly: Render and Netlify for hosting, and, where the feature is in use, Resend for email, Stripe for payments and a customer-relationship tool for managing requests. Card details go to Stripe and never reach our servers. We may also disclose information where the law requires it.</p>
<h2>Profiles of people and organizations</h2><p>Neuly lists researchers, clinicians, executives and organizations using public sources such as trial registries, publications, regulatory filings and company websites. If you are listed and want a correction or removal, write to ${CONTACT}.</p>
<h2>Deleting your data</h2><p>You can delete your account from the Account page. That removes your profile, saved items, alerts, datasets, API keys and trial-match profile. Requests you already sent to an organization, and a record that the account was deleted, are kept; write to ${CONTACT} to have them removed, or to get a copy of your data.</p>
<h2>Children</h2><p>Neuly is not directed to children under 16 and accounts are not intended for them.</p>
<h2>Changes and contact</h2><p>We will update this page when our practices change. Questions: ${CONTACT}.</p>`
  },
  {
    path: '/terms',
    heading: 'Terms of Use',
    description: 'The terms that apply when you use Neuly.',
    updated: UPDATED,
    html: `
<p>By using Neuly you agree to these terms. If you do not agree, please do not use the site.</p>
<h2>The service</h2><p>Neuly gathers research, clinical trials and related information about natural and psychedelic medicine from public sources. Features and content may change or be discontinued at any time.</p>
<h2>Information only</h2><p>Neuly does not provide medical, legal, financial or other professional advice. Please read the <a href="/disclaimer">Medical Disclaimer</a>. You are responsible for how you use the information on this site.</p>
<h2>Your account</h2><p>Give accurate information, keep your password and API keys private, and tell us if you think someone else is using your account. If you claim a listing, you confirm that you are authorised to act for that organization.</p>
<h2>Acceptable use</h2><p>Do not disrupt the service, try to get around its limits, use it for anything unlawful, or use the contact details of people who send a request for any purpose other than answering it.</p>
<h2>Data and API</h2><p>Data and API access are provided for research and analysis under your plan. Redistributing data in bulk requires our written agreement.</p>
<h2>Intellectual property</h2><p>The Neuly name, design and original content belong to Neuly. Third-party data and trademarks remain the property of their owners.</p>
<h2>Third-party content</h2><p>Neuly links to and summarises sources we do not control. We are not responsible for their accuracy, policies or content.</p>
<h2>No warranty</h2><p>Neuly is provided “as is” and “as available”, without warranties of any kind, express or implied, including accuracy, completeness or fitness for a particular purpose.</p>
<h2>Limitation of liability</h2><p>To the fullest extent permitted by law, Neuly will not be liable for indirect, incidental or consequential damages arising from your use of, or inability to use, the service or its content.</p>
<h2>Changes and contact</h2><p>We may revise these terms; continued use after a change means you accept the revised terms. Questions: ${CONTACT}.</p>`
  }
];
