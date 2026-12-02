// The words on the Returns, Privacy and Terms pages.
// Change CONTACT_EMAIL once the shop has its own email address. If how the
// shop works changes (what is collected, who it is shared with, how returns
// work), change the words here and the UPDATED date.
import { BRAND } from './build';

export const CONTACT_EMAIL = 'info@yourdomain.com'; // TODO: the real address once the domain is bought
export const UPDATED = 'December 2, 2026';

export type PolicySection = { heading: string; text?: string[]; list?: string[] };
export type Policy = { title: string; intro: string; sections: PolicySection[] };

const contact = `Email us at ${CONTACT_EMAIL} and include the email address you ordered with.`;

export const RETURNS: Policy = {
  title: 'Returns and refunds',
  intro: 'Every order is made for you after you place it, in the color and with the parts you picked. That shapes how returns work.',
  sections: [
    {
      heading: 'If something is wrong with your order',
      text: [
        'If your order arrives damaged, has a fault, or is not what you ordered, tell us within 30 days of delivery. We will send a replacement or refund you, whichever you prefer. You do not pay for shipping either way.',
        'A photo of the problem helps us fix it quickly and stop it happening again.',
      ],
    },
    {
      heading: 'If you changed your mind',
      text: ['Because each order is made to order, we cannot take returns for a change of mind or a color that was not what you hoped. The builder shows your cup from every side before you buy, so please check it there.'],
    },
    {
      heading: 'Changing or canceling an order',
      text: ['Email us as soon as you can. If we have not started making your order, we will change it or cancel it and refund you in full. Once it is being made or has shipped, we cannot cancel it.'],
    },
    {
      heading: 'Lost or late packages',
      text: ['If tracking shows your package has not moved for 10 days, or it is marked delivered and you cannot find it, email us. We will work with the carrier and then replace or refund the order.'],
    },
    {
      heading: 'How refunds are paid',
      text: ['Refunds go back to the card or payment method you paid with. Your bank can take 5 to 10 business days to show it.'],
    },
    { heading: 'How to reach us', text: [contact] },
  ],
};

export const PRIVACY: Policy = {
  title: 'Privacy',
  intro: `This page says what ${BRAND} collects, why, and who sees it. We collect only what we need to make and send your order.`,
  sections: [
    {
      heading: 'What we collect',
      list: [
        'When you order: your email address, the name and address to ship to, and what you ordered.',
        'If you create an account: your email address and your password. The password is stored in a scrambled form that cannot be turned back into the password. We cannot read it.',
        'If you send us an idea in the shop: the words you typed, and your email address if you choose to add it. We use that email only to tell you if we make your idea.',
        'Like every website, our server sees the internet address (IP address) of each visit. We use it briefly to block repeated sign-in attempts and other abuse.',
      ],
    },
    {
      heading: 'Card details',
      text: ['You pay on a page run by Stripe, our payment company. Your card number goes straight to Stripe. It never reaches our site and we never see or store it. Stripe handles it under its own privacy policy.'],
    },
    {
      heading: 'What we use it for',
      list: [
        'To make your order, ship it, and email you about it.',
        'To let you sign in and reset your password.',
        'To keep the site secure and stop fraud.',
        'To keep the order records the law requires of a business.',
      ],
    },
    {
      heading: 'What we do not do',
      list: ['We do not sell or rent your information.', 'We do not show ads or use advertising trackers.', 'We do not send marketing email unless you ask for it.'],
    },
    {
      heading: 'Who we share it with',
      text: ['Only the companies that help us run the shop, and only what each one needs:'],
      list: [
        'Stripe, to take your payment.',
        'Our email service, to send your order and password emails.',
        'Our hosting company, which runs the site and stores its data.',
        'The shipping carrier, which gets the name and address on the package.',
      ],
    },
    {
      heading: 'Cookies and what is saved in your browser',
      list: [
        'One cookie keeps you signed in if you have an account. It is removed when you sign out.',
        'Your cart and the page look you picked are saved in your own browser, not on our server.',
        'We use no tracking or advertising cookies.',
        'Stripe sets its own cookies on its payment page.',
      ],
    },
    {
      heading: 'How long we keep it',
      text: ['We keep order records for as long as tax and business law requires. You can ask us to delete your account at any time. Orders you started but never paid for hold the address you typed; we delete those on request.'],
    },
    {
      heading: 'Your choices',
      text: [`You can ask for a copy of the information we hold about you, ask us to correct it, or ask us to delete it. ${contact} We will answer within 30 days. We may need to keep order records the law requires.`],
    },
    {
      heading: 'Children',
      text: ['This shop is for adults. We do not knowingly collect information from children under 13.'],
    },
    {
      heading: 'Changes',
      text: ['If we change this page we will change the date at the top. If the change is a big one and you have an account, we will email you.'],
    },
  ],
};

export const TERMS: Policy = {
  title: 'Terms of sale',
  intro: `These are the terms for using this site and buying from ${BRAND}. By placing an order you agree to them.`,
  sections: [
    {
      heading: 'Orders',
      text: [
        'Every order is made after you place it. Placing an order is an offer to buy. We accept it when we take payment, and we will email you a confirmation.',
        'We may cancel an order and refund it in full, for example if we cannot make it, if a price was shown wrong by mistake, or if the order looks fraudulent.',
      ],
    },
    {
      heading: 'Prices and payment',
      text: ['Prices are in US dollars. Shipping is shown before you pay, along with any tax that applies. Payment is taken in full when you order, on a secure page run by Stripe.'],
    },
    {
      heading: 'Shipping',
      text: ['We ship within the United States. Because each order is made first, it can take several days before it ships. We will email you when it does. Delivery dates from the carrier are estimates.'],
    },
    {
      heading: 'Returns',
      text: ['Our Returns and refunds page is part of these terms.'],
    },
    {
      heading: 'How the product looks',
      text: ['The builder shows a close picture of your cup, but colors on a screen vary and a made item can differ slightly from the picture, including small marks from how it is made.'],
    },
    {
      heading: 'Using the product',
      text: ['Parts and charms are small and can come off. Keep them away from young children and pets. Use the product sensibly and check that attachments are snapped in fully before you rely on them to hold anything.'],
    },
    {
      heading: 'Accounts',
      text: ['You do not need an account to order. If you make one, keep your password to yourself and tell us if you think someone else has used your account.'],
    },
    {
      heading: 'Our designs',
      text: ['The designs, 3D previews, pictures and words on this site belong to us. You may not copy, extract or reproduce them, or make or sell products from them.'],
    },
    {
      heading: 'Ideas you send us',
      text: ['If you send us an idea for something to make, you agree we can use it freely, without payment or credit.'],
    },
    {
      heading: 'Our responsibility to you',
      text: ['If something is wrong with your order we will replace or refund it as our Returns page says. As far as the law allows, we are not responsible for indirect losses, and our total responsibility for an order is limited to what you paid for it. Nothing here takes away rights the law gives you as a consumer.'],
    },
    {
      heading: 'Changes and contact',
      text: [`We may update these terms. The terms shown when you ordered are the ones that apply to that order. Questions? ${contact}`],
    },
  ],
};
