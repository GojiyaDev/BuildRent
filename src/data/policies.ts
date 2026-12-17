export interface PolicySection {
  heading: string;
  paragraphs?: string[];
  bullets?: string[];
}

export interface PolicyDocument {
  key: string;
  path: string;
  title: string;
  eyebrow: string;
  summary: string;
  updated: string;
  sections: PolicySection[];
}

export const POLICIES: PolicyDocument[] = [
  {
    key: 'privacy',
    path: '/privacy',
    title: 'Privacy Policy',
    eyebrow: 'Legal & Policies',
    summary:
      'How BuildRent Equipment Solutions handles the personal and business information you share when you use this website.',
    updated: '1 December 2026',
    sections: [
      {
        heading: '1. Information we collect',
        paragraphs: [
          'When you create an account or book equipment, we collect details such as your name, company name, email address, mobile number and billing address. For a rental, we also collect the delivery address, site contact instructions, rental dates and any additional services you select.',
          'When you contact us, we store the name, email address, phone number, subject and message you submit. When you make a payment simulation, we store only the transaction reference, payment method, amount, status and time.',
        ],
      },
      {
        heading: '2. How we use your information',
        bullets: [
          'To create and manage your customer account.',
          'To prepare quotations, bookings, invoices and payment records.',
          'To plan delivery, collection, operator deployment and equipment support.',
          'To respond to enquiries, booking requests and service issues.',
          'To meet tax, accounting and legal obligations.',
        ],
      },
      {
        heading: '3. Storage in this browser',
        paragraphs: [
          'This version of the website runs without a backend server. Account, booking, invoice, transaction and enquiry records are saved in your browser’s local storage. Login sessions and temporary booking information are saved in session storage, which is cleared when the browser tab session ends.',
          'Data saved in this browser stays on this device. Clearing site data in your browser settings removes it. BuildRent cannot recover records that are deleted from your browser storage.',
        ],
      },
      {
        heading: '4. Payments and card data',
        paragraphs: [
          'Payments on this website run as a local browser simulation. No real money is transferred. We do not collect, process or store complete card numbers, CVV codes, UPI credentials, net-banking passwords or wallet passwords. Card, UPI and bank fields on the payment page are used only to validate the form and are cleared from the page after the attempt.',
          'Only the transaction reference, booking ID, payment method, amount, status and timestamp are saved.',
        ],
      },
      {
        heading: '5. Sharing of information',
        paragraphs: [
          'We do not sell personal information. In normal operations, delivery details may be shared with transport contractors, operators and field engineers only to the extent needed to fulfil your rental. We may disclose information where required by law or to protect the safety and rights of people and equipment.',
          'In this frontend implementation, the application itself does not transmit your saved records to BuildRent servers.',
        ],
      },
      {
        heading: '6. Cookies and analytics',
        paragraphs: [
          'We do not use third-party advertising cookies or behavioural tracking on this website. Local storage is used only for essential features such as login sessions, bookings and invoices. The embedded map on the Contact page is provided by OpenStreetMap and may load content from its servers.',
        ],
      },
      {
        heading: '7. Security and retention',
        paragraphs: [
          'Passwords are stored as one-way SHA-256 hashes, not as plain text. Client-side authentication is suitable only for this frontend-only implementation. It does not replace a secured server with strong access controls.',
          'Do not use a banking or email password for this account. Records remain in this browser until you clear site data or request deletion through our contact channels.',
        ],
      },
      {
        heading: '8. Your choices',
        bullets: [
          'Review and update your profile details from the My Profile page.',
          'Ask us to correct account or booking information through the Contact page.',
          'Clear this website’s storage in your browser to remove local records.',
          'Choose not to provide optional information such as your company name.',
        ],
      },
      {
        heading: '9. Contact us',
        paragraphs: [
          'For privacy questions, write to BuildRent Equipment Solutions Pvt. Ltd., Plot 42, Sector 7, MIDC Bhosari, Pune, Maharashtra 411026, India, or email hello@buildrent.in.',
        ],
      },
    ],
  },
  {
    key: 'terms',
    path: '/terms',
    title: 'Terms & Conditions',
    eyebrow: 'Legal & Policies',
    summary:
      'The terms that apply when you use the BuildRent website, create an account or book construction equipment through it.',
    updated: '1 December 2026',
    sections: [
      {
        heading: '1. Acceptance of these terms',
        paragraphs: [
          'By using this website, creating an account or confirming a booking, you agree to these Terms & Conditions, the Rental Policy, the Cancellation Policy and the Privacy Policy. If you do not agree, please do not use the website or confirm a booking.',
        ],
      },
      {
        heading: '2. Accounts and eligibility',
        paragraphs: [
          'You must be at least 18 years old and legally able to enter into a rental contract. You are responsible for the accuracy of the details in your account and for keeping your password confidential. Inform us immediately if you believe someone else has accessed your account.',
        ],
      },
      {
        heading: '3. Bookings and acceptance',
        bullets: [
          'A booking is created when you confirm your machine, rental dates, delivery details and customer information.',
          'The machine is reserved for your dates once the booking is confirmed and the required payment is received.',
          'Unpaid pending bookings are held only for the payment window shown on the booking and then released automatically.',
          'All bookings are subject to machine availability, site access, safety clearance and verification of customer details.',
        ],
      },
      {
        heading: '4. Prices, taxes and charges',
        paragraphs: [
          'Rental prices are shown in Indian Rupees (INR). The price breakdown shows base rental, transportation, operator charges, additional services, the refundable security deposit and GST at the applicable rate. GST is charged on rental, transportation, operator and additional service charges, not on the security deposit.',
          'Weekly and monthly rates are applied automatically when they reduce the base rental cost. Additional hours, fuel, damage or site delays may attract extra charges as described in the Rental Policy.',
        ],
      },
      {
        heading: '5. Payments',
        paragraphs: [
          'You may pay the full booking value or a 30% advance. Any balance remains payable before dispatch. Payments on this website run as a local browser simulation and no real money is transferred. A successful simulated payment updates the booking and invoice records in this browser.',
          'Failed attempts do not mark a booking as paid and may be retried while the booking is active.',
        ],
      },
      {
        heading: '6. Delivery, site readiness and use of equipment',
        paragraphs: [
          'You must provide safe site access, a clear unloading area, a responsible representative and accurate delivery instructions. Equipment must be used only for its intended purpose, within its rated capacity, by trained personnel and in line with applicable safety laws.',
          'You are responsible for the machine from the time of handover at your site until it is collected by our team.',
        ],
      },
      {
        heading: '7. Cancellation',
        paragraphs: [
          'Online cancellation is available for Pending and Confirmed bookings up to 48 hours before the rental start date. Cancellation charges and refunds are set out in the Cancellation Policy. BuildRent may cancel or reschedule a booking because of safety concerns, force majeure events or equipment unavailability, with a full refund of amounts paid for the affected period.',
        ],
      },
      {
        heading: '8. Liability',
        paragraphs: [
          'Our liability for any claim connected with a rental is limited to the rental charges paid for the affected machine and period, except where the law requires otherwise. We are not liable for indirect or consequential losses such as project delays, lost profit or loss of business opportunity.',
        ],
      },
      {
        heading: '9. Intellectual property and third-party links',
        paragraphs: [
          'The BuildRent name, logo, content, layout and images on this website belong to BuildRent Equipment Solutions Pvt. Ltd. or are used with permission. You may not copy or reuse them for commercial purposes without written consent. External links such as social media or map services are governed by their own terms.',
        ],
      },
      {
        heading: '10. Governing law and changes',
        paragraphs: [
          'These terms are governed by the laws of India, and the courts at Pune, Maharashtra have jurisdiction. We may update these terms to reflect changes in our services or legal requirements. The updated date appears at the top of this page.',
        ],
      },
    ],
  },
  {
    key: 'rental-policy',
    path: '/rental-policy',
    title: 'Rental Policy',
    eyebrow: 'Legal & Policies',
    summary:
      'Practical rules for equipment handover, working shifts, fuel, operators, maintenance, damage and returns.',
    updated: '1 December 2026',
    sections: [
      {
        heading: '1. Rental period and working shift',
        bullets: [
          'Rental charges are counted for each calendar day from the start date to the end date, including both dates.',
          'A standard shift is 8 working hours per day. Hours beyond the standard shift are charged at the applicable hourly rate.',
          'Weekly rates apply to 7-day blocks and monthly rates to 30-day blocks when they lower the total rental cost.',
          'Extension requests are subject to machine availability and must be confirmed before the current rental ends.',
        ],
      },
      {
        heading: '2. Handover and return',
        paragraphs: [
          'Every machine is handed over with a condition report and hour-meter reading. The site representative should check and sign the report at delivery. At collection, our team records the closing hour-meter reading and checks the machine for damage.',
          'The machine must be returned at the same location and in the same condition, allowing for normal wear and tear.',
        ],
      },
      {
        heading: '3. Fuel',
        paragraphs: [
          'Diesel is not included in the rental rate unless you add the On-Site Fuel Support service. Machines are delivered with the fuel level recorded at handover and should be returned at the same level. Fuel used beyond the delivered level is charged at actual cost.',
        ],
      },
      {
        heading: '4. Operators',
        paragraphs: [
          'Certified operators can be added for most machines at the per-day rate shown on the machine page. Operators work within the standard shift and follow site safety rules. Tower crane rentals include erection, dismantling and a certified operator; the site must provide a prepared foundation and crane pad.',
          'For bare rentals, you confirm that your operator is trained, licensed where required, and insured as per law.',
        ],
      },
      {
        heading: '5. Transportation and site access',
        paragraphs: [
          'Round-trip transportation charges are included in the booking total. The customer must ensure that the site access road, gate and unloading area can safely take the machine and our trailer. Extra mobilisation caused by wrong address details, site restrictions or refusal at the gate may be charged additionally.',
        ],
      },
      {
        heading: '6. Maintenance, breakdown and replacement',
        paragraphs: [
          'Preventive maintenance is handled by BuildRent. If a machine breaks down during an active rental, inform our 24 × 7 equipment support line immediately. Do not attempt repairs through unauthorised persons. Our engineer will attend as quickly as possible. If the machine cannot be repaired on site, we will arrange a replacement machine, and rental charges for the unavailable period will be adjusted.',
          'Breakdown time caused by misuse, neglect, unauthorised repairs or use beyond rated capacity is not eligible for a rental adjustment.',
        ],
      },
      {
        heading: '7. Damage, loss and security deposit',
        paragraphs: [
          'The customer is responsible for loss of or damage to the machine, its attachments, tyres, glass and safety devices during the rental period, except for normal wear and tear or faults covered by the Equipment Damage Protection service. Repair costs are assessed by our workshop and deducted from the security deposit or invoiced separately if they exceed the deposit.',
          'The security deposit is refunded after collection and condition clearance, usually within 5 to 7 working days, less any agreed deductions.',
        ],
      },
      {
        heading: '8. Safety and site rules',
        bullets: [
          'Use the machine only for its intended purpose and within rated capacity.',
          'Keep people clear of the working radius, especially during lifting, trenching and compaction.',
          'Do not operate machinery under the influence of alcohol or drugs.',
          'Provide adequate lighting, barricading and safe ground conditions for night or monsoon work.',
          'Stop work and report immediately if a safety device, alarm or brake is not working.',
        ],
      },
    ],
  },
  {
    key: 'cancellation-policy',
    path: '/cancellation-policy',
    title: 'Cancellation Policy',
    eyebrow: 'Legal & Policies',
    summary:
      'When and how you can cancel a booking, the charges that may apply, and how refunds are processed.',
    updated: '1 December 2026',
    sections: [
      {
        heading: '1. Online cancellation window',
        paragraphs: [
          'You can cancel a Pending or Confirmed booking online from My Bookings or the Booking Details page until 48 hours before the rental start date (midnight IST). After that, online cancellation closes and any change must be requested through our rental desk.',
          'Bookings that are In Progress, Completed or already Cancelled cannot be cancelled online.',
        ],
      },
      {
        heading: '2. Cancellation charges',
        bullets: [
          'More than 7 days before the rental start date: no rental cancellation charge. Any advance is refunded, less actual mobilisation costs already incurred.',
          'Between 7 days and 48 hours before the rental start date: 25% of the base rental value plus any mobilisation costs already incurred.',
          'Within 48 hours of the start date or after dispatch: 50% of the base rental value, or the full value of the first rental day, whichever is higher, plus mobilisation costs.',
          'No-show at the delivery site or refusal to accept a machine without a valid reason: 100% of the first rental day and round-trip transportation charges.',
          'Cancellation by BuildRent due to equipment unavailability, safety concerns or force majeure: no cancellation charge. Amounts paid for the affected period are refunded in full.',
        ],
      },
      {
        heading: '3. How to cancel',
        paragraphs: [
          'Open My Bookings, select the booking and choose Cancel Booking. Confirm the request in the dialog. The booking status changes to Cancelled immediately, the machine dates are released and the invoice is updated with a cancellation note.',
          'If the online option is no longer available, contact our rental desk with your booking number. We may ask for confirmation by email from the registered email address.',
        ],
      },
      {
        heading: '4. Refunds',
        paragraphs: [
          'For paid bookings cancelled online, any refundable amount is calculated using the charges above and processed to the original payment method. In this frontend implementation, payments are simulated, so refunds are recorded against the cancelled booking and handled by our accounts team in normal operations. Refunds are usually completed within 5 to 7 working days from approval.',
          'The security deposit is not treated as a cancellation charge. It is refunded after collection and condition clearance, less any agreed deductions.',
        ],
      },
      {
        heading: '5. Rescheduling instead of cancelling',
        paragraphs: [
          'If your project dates change, contact us at least 48 hours before the original start date. We will try to move your booking to new dates without a cancellation charge, subject to machine availability and any rate difference for the new period. One reschedule is allowed free of charge for eligible bookings.',
        ],
      },
      {
        heading: '6. Contact for cancellation help',
        paragraphs: [
          'Call +91 98220 45180 (Monday to Saturday, 8:00 AM to 7:00 PM) or email support@buildrent.in with your booking number. For urgent issues on an active rental, use the 24 × 7 equipment support line.',
        ],
      },
    ],
  },
];

export function getPolicyByKey(key: string): PolicyDocument | undefined {
  return POLICIES.find((policy) => policy.key === key);
}
