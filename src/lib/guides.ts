// Search landing pages ("how do I fax from my iPhone?" and so on). Each one has the
// send form at the top, so a visitor from Google can fax without leaving the page.
// Keep every claim true to how the app works: no HIPAA claims, US and Canada only.
import { APP_NAME, MAX_DOC_PAGES, PRICE_TIERS, formatPrice } from "./config";

export type Guide = {
  slug: string;
  metaTitle: string;
  description: string;
  eyebrow: string;
  title: string;
  // The question most searchers typed, answered in a sentence or two at the top of the page.
  answer: [string, string];
  intro: string;
  steps: string[];
  sections: { heading: string; body: string[] }[];
  faqs: [string, string][];
  // Look-up pages (prices, fax numbers): phones show the answer before the send form.
  answerFirst?: boolean;
  linkText: string; // how other pages link to this one
};

const price = formatPrice(PRICE_TIERS[0].cents);

const photoTips = {
  heading: "Tips for clear pages from photos",
  body: [
    "Lay the page flat in good light, with no shadow from your hand or phone across it.",
    "Hold the phone straight above the page so all four corners are in the picture.",
    "Take one photo per page, in order. Each photo becomes one fax page.",
  ],
};

const deliveredFaq: [string, string] = [
  "How do I know it arrived?",
  "The status page updates live while the fax is sent. Once it's delivered, you can download a confirmation PDF with the fax number, page count and delivery time.",
];

const failedFaq: [string, string] = [
  "What if the fax doesn't go through?",
  "If the line is busy or doesn't answer, we redial automatically. If it still can't be delivered, your payment is refunded automatically.",
];

export const GUIDES: Guide[] = [
  {
    slug: "fax-from-iphone",
    metaTitle: `How to send a fax from your iPhone, no app needed | ${APP_NAME}`,
    description: `Send a fax from your iPhone in Safari. Photograph the pages or pick a PDF, enter the fax number, and pay ${price} once. No app, no subscription.`,
    eyebrow: "Fax from iPhone",
    title: "Send a fax from your iPhone, no app needed",
    answer: [
      "Can you fax from an iPhone?",
      "Yes. iPhones have no built-in fax, but a website or app can send a fax from photos or a PDF on your phone. You don't need a fax machine or a phone line.",
    ],
    intro: `You don't need a fax app or a weekly subscription. Open this page in Safari, photograph your pages or pick a PDF, and send it for ${price}.`,
    steps: [
      "Open faxjustonce.com in Safari or any browser on your iPhone.",
      "Tap Take a photo for each page, or Choose files to pick a PDF or photos.",
      "Enter the fax number, and add a free cover page if you want one.",
      `Pay ${price} by card and watch the fax go through.`,
    ],
    sections: [
      photoTips,
      {
        heading: "If a photo won't upload",
        body: [
          "iPhone saves photos in a format called HEIC. If you pick the photo from your Photos library, your iPhone turns it into a JPG for you. If you saved it to the Files app first, save it as a JPG and try again.",
        ],
      },
      {
        heading: "Why not a fax app?",
        body: [
          "Many fax apps start a subscription, often around $9.99 a week, that keeps charging until you cancel. If you only fax now and then, paying once per fax costs far less.",
        ],
      },
    ],
    faqs: [
      ["Do I need to download anything?", "No. It works in Safari, Chrome or any other browser on your iPhone."],
      deliveredFaq,
      failedFaq,
    ],
    linkText: "Fax from an iPhone",
  },
  {
    slug: "fax-from-android",
    metaTitle: `How to send a fax from your Android phone | ${APP_NAME}`,
    description: `Send a fax from an Android phone in Chrome. Photograph the pages or pick a PDF, enter the fax number, and pay ${price} once. No app, no subscription.`,
    eyebrow: "Fax from Android",
    title: "Send a fax from your Android phone",
    answer: [
      "Can you fax from an Android phone?",
      "Yes. Android phones have no built-in fax, but a website or app can send a fax from photos or a PDF on your phone. You don't need a fax machine or a phone line.",
    ],
    intro: `Skip the fax app. Open this page in Chrome, photograph your pages or pick a PDF, and send it for ${price}.`,
    steps: [
      "Open faxjustonce.com in Chrome or any browser on your phone.",
      "Tap Take a photo for each page, or Choose files to pick a PDF or photos.",
      "Enter the fax number, and add a free cover page if you want one.",
      `Pay ${price} by card and watch the fax go through.`,
    ],
    sections: [
      photoTips,
      {
        heading: "Why not a fax app?",
        body: [
          "Many fax apps start a subscription, often around $9.99 a week, that keeps charging until you cancel. If you only fax now and then, paying once per fax costs far less.",
        ],
      },
    ],
    faqs: [
      ["Do I need to download anything?", "No. It works in Chrome, Samsung Internet or any other browser."],
      deliveredFaq,
      failedFaq,
    ],
    linkText: "Fax from an Android phone",
  },
  {
    slug: "fax-without-fax-machine",
    metaTitle: `How to send a fax without a fax machine | ${APP_NAME}`,
    description: `No fax machine or phone line? Upload a PDF or photos, enter the fax number, and pay ${price} once. We send it over a real fax line and refund you if it can't be delivered.`,
    eyebrow: "No fax machine needed",
    title: "Send a fax without a fax machine",
    answer: [
      "Can you send a fax without a fax machine?",
      "Yes. An online fax service sends your document from its own fax line, and it arrives at the other end as a normal fax. You only need the document as a PDF or photos.",
    ],
    intro: `The office asking for a fax only sees a normal fax arrive. Upload your document here and we send it over a real fax line for ${price}.`,
    steps: [
      "Upload a PDF, or take photos of the pages with your phone.",
      "Enter the US or Canada fax number, and add a free cover page if you want one.",
      `Pay ${price} once.`,
      "Watch it go through, then download a delivery confirmation.",
    ],
    sections: [
      {
        heading: "When people still need to fax",
        body: [
          "Signed forms for a doctor's office, pharmacy or insurance company.",
          "Paperwork for a government office, court or school.",
          `Forms that say "return by fax". You can fax your own forms. ${APP_NAME} isn't set up for healthcare offices that need a HIPAA business associate agreement.`,
        ],
      },
      {
        heading: "Other ways to send a fax",
        body: [
          "Print and shipping stores can fax for you, but it means a trip and a per-page fee.",
          "Fax apps often need a subscription you have to remember to cancel.",
          "Sending it here takes about a minute, and you pay once for that fax.",
        ],
      },
    ],
    faqs: [
      ["Do I need a phone line or a scanner?", "No. We send the fax from our line. If you don't have a scanner, clear photos from your phone work: each photo becomes one page."],
      deliveredFaq,
      failedFaq,
    ],
    linkText: "Fax without a fax machine",
  },
  {
    slug: "fax-without-landline",
    metaTitle: `How to fax without a landline or phone line | ${APP_NAME}`,
    description: `No landline? Send a fax online from our fax line. Upload a PDF or photos, enter the number, and pay ${price} once. Works on any phone or computer with internet.`,
    eyebrow: "No landline needed",
    title: "Send a fax without a landline",
    answer: [
      "Can you fax without a landline?",
      "Yes. Online fax services send your document from their own fax lines, so you only need an internet connection. It arrives at the other end as a normal fax.",
    ],
    intro: `Fax machines need a phone line, but you don't. Upload your document here and we send it from our fax line for ${price}.`,
    steps: [
      "Upload a PDF, or take photos of the pages with your phone.",
      "Enter the US or Canada fax number, and add a free cover page if you want one.",
      `Pay ${price} once.`,
      "Watch it go through, then download a delivery confirmation.",
    ],
    sections: [
      {
        heading: "Why fax machines need a phone line",
        body: [
          "A fax machine sends pages as sound over a telephone line. Plugged into an internet phone service instead of a landline, it often fails, because the sound gets compressed on the way.",
          "Sending online avoids that: the phone line is on our side, and you only need internet.",
        ],
      },
      {
        heading: "What you need",
        body: [
          "The document as a PDF, or a phone to photograph each page.",
          "The fax number you're sending to, in the US or Canada.",
          `A card to pay ${price} for up to 10 pages.`,
        ],
      },
    ],
    faqs: [
      ["Will they know I don't have a fax machine?", "No. It arrives as a normal fax. Add the free cover page with your phone number or email so they know how to reach you."],
      ["Can they fax me back?", `Not through ${APP_NAME}, which only sends faxes. Use the cover page to give a phone number or email for replies.`],
      deliveredFaq,
      failedFaq,
    ],
    linkText: "Fax without a landline",
  },
  {
    slug: "fax-a-pdf-online",
    metaTitle: `Fax a PDF online, pay once | ${APP_NAME}`,
    description: `Fax a PDF online to any US or Canada number. Up to ${MAX_DOC_PAGES} pages, free cover page, delivery confirmation, and ${price} for up to 10 pages. No subscription.`,
    eyebrow: "Fax a PDF",
    title: "Fax a PDF online",
    answer: [
      "Can you fax a PDF online?",
      "Yes. Upload the PDF to an online fax service, enter the fax number, and it's sent as a regular fax. The person receiving it doesn't have to do anything differently.",
    ],
    intro: `Upload the PDF, enter the fax number and pay once. Up to ${MAX_DOC_PAGES} pages, with a free cover page.`,
    steps: [
      "Choose your PDF. You can add more PDFs or photos and they're sent together as one fax.",
      "Enter the US or Canada fax number, and add a free cover page if you want one.",
      "Preview exactly what will be sent, then pay once.",
      "Watch it go through, then download a delivery confirmation.",
    ],
    sections: [
      {
        heading: "Before you send",
        body: [
          "If the form needs a signature, sign it before you upload it.",
          `Files can be up to 20 MB in total and ${MAX_DOC_PAGES} pages.`,
          "The preview shows every page as it will print on the other end, so you can check it before paying.",
        ],
      },
      {
        heading: "What it costs",
        body: PRICE_TIERS.map(
          (t, i) => `${i === 0 ? 1 : PRICE_TIERS[i - 1].upTo + 1} to ${t.upTo} pages: ${formatPrice(t.cents)}. The cover page is free.`,
        ),
      },
    ],
    faqs: [
      ["Can I fax a Word or Google Docs file?", "Yes for Word and Pages files: upload them as they are and they're turned into PDF pages for the fax. For a Google Doc, use File › Download › PDF (or Word) first, then upload that."],
      deliveredFaq,
      failedFaq,
    ],
    linkText: "Fax a PDF online",
  },
  {
    slug: "fax-without-subscription",
    metaTitle: `One-time fax online: send one fax, no subscription | ${APP_NAME}`,
    description: `Need a one-time fax? Pay ${price} for that one fax and nothing else. No account, no free trial that turns into a weekly charge, nothing to cancel.`,
    eyebrow: "One fax, no subscription",
    title: "Send one fax without a subscription",
    answer: [
      "Can you send a one-time fax without a subscription?",
      "Yes. Pay-per-fax services charge once for a single fax, with no account or plan. Many fax apps instead start a free trial that turns into a weekly or monthly charge.",
    ],
    intro: `If you only fax now and then, a weekly or monthly plan is money wasted. Pay ${price} for this fax and that's it.`,
    steps: [
      "Upload a PDF, or take photos of the pages with your phone.",
      "Enter the US or Canada fax number.",
      `Pay ${price} once. There's no account to create.`,
      "Watch it go through, then download a delivery confirmation.",
    ],
    sections: [
      {
        heading: "Watch out for free trials",
        body: [
          "Many fax apps start with a free trial that turns into a weekly or monthly charge unless you cancel in time.",
          "Here there's no trial and nothing to cancel. You pay when you send a fax, and only then.",
        ],
      },
      {
        heading: "What's included in every fax",
        body: [
          "A free cover page, an automatic redial if the line is busy, a delivery confirmation PDF, and an automatic refund if the fax can't be delivered. No ads or branding are added to your fax.",
        ],
      },
    ],
    faqs: [
      ["Will you charge me again later?", "No. Each payment covers one fax. Nothing renews."],
      ["Do I need an account?", "No. You get a private link to check the status of your fax. Save it if you want to come back later."],
      failedFaq,
    ],
    linkText: "One fax, no subscription",
  },
  {
    slug: "fax-from-ipad",
    metaTitle: `How to send a fax from your iPad, no app needed | ${APP_NAME}`,
    description: `Send a fax from an iPad in Safari. Photograph the pages, pick a PDF from Files, enter the fax number, and pay ${price} once. No app, no subscription.`,
    eyebrow: "Fax from iPad",
    title: "Send a fax from your iPad, no app needed",
    answer: [
      "Can you fax from an iPad?",
      "Yes. iPads have no built-in fax, but a website can send a fax from photos or a PDF on your iPad. You don't need a fax machine, a phone line or an app.",
    ],
    intro: `Open this page in Safari, photograph your pages with the iPad's camera or pick a PDF from the Files app, and send it for ${price}.`,
    steps: [
      "Open faxjustonce.com in Safari or any browser on your iPad.",
      "Tap Take a photo for each page, or Choose files to pick a PDF from Files or photos from your library.",
      "Enter the fax number, and add a free cover page if you want one.",
      `Pay ${price} by card and watch the fax go through.`,
    ],
    sections: [
      photoTips,
      {
        heading: "Faxing a PDF you were emailed",
        body: [
          "In Mail, touch and hold the attachment, then choose Save to Files.",
          "Come back to this page, tap Choose files, and pick the PDF from the Files app.",
        ],
      },
      {
        heading: "Signing a form before you fax it",
        body: [
          "Open the PDF in the Files app, tap the Markup button, and sign with your finger or an Apple Pencil. Save it, then pick it here.",
          "Some offices, such as the IRS for some forms, want a handwritten signature on paper. If so, print, sign and photograph the pages instead.",
        ],
      },
    ],
    faqs: [
      ["Do I need to download a fax app?", "No. It works in Safari, Chrome or any other browser on your iPad."],
      ["Does it work on an iPad without cellular?", "Yes. Any Wi-Fi connection is enough. The fax goes out over our fax line, not your iPad."],
      deliveredFaq,
      failedFaq,
    ],
    linkText: "Fax from an iPad",
  },
  {
    slug: "fax-an-email-attachment",
    metaTitle: `How to fax an email attachment from Gmail or Outlook | ${APP_NAME}`,
    description: `Got a PDF by email that needs to be faxed? Save the attachment, upload it here, enter the fax number, and pay ${price} once. Works on a phone or computer.`,
    eyebrow: "Fax an email attachment",
    title: "Fax a document you got by email",
    answer: [
      "How do I fax an email attachment?",
      "Save the attachment to your phone or computer, then upload it to a fax website and enter the fax number. You don't need to print it, and you don't need a fax machine.",
    ],
    intro: `This site doesn't send faxes from your inbox. Save the attachment first, then add it here and send it for ${price}.`,
    steps: [
      "Open the email and save or download the attachment (a PDF, photo, Word or Pages file).",
      "On this page, tap or click Choose files and pick the saved file.",
      "Enter the fax number, and add a free cover page if you want one.",
      `Pay ${price} once, then download the delivery confirmation.`,
    ],
    sections: [
      {
        heading: "Saving an attachment",
        body: [
          "Gmail on a computer: point at the attachment and click the download arrow.",
          "Gmail on a phone: open the attachment, then use the download or share button to save it to your files.",
          "Outlook on a computer: click the arrow next to the attachment and choose Download.",
          "Apple Mail on iPhone or iPad: touch and hold the attachment, then choose Save to Files.",
        ],
      },
      {
        heading: "If the attachment is a Word file",
        body: [
          "Upload it as it is. Word (.doc, .docx) and Pages files are turned into PDF pages for the fax, and you see the page count and price before paying.",
        ],
      },
      {
        heading: "If you need to sign it first",
        body: [
          "Sign it on screen with your PDF app's signature tool, or print it, sign it and photograph each page with your phone.",
        ],
      },
    ],
    faqs: [
      ["Can I forward an email to a fax number?", "Not with this site. It doesn't offer email-to-fax. Save the attachment and upload it here instead."],
      ["Can I fax several attachments together?", "Yes. Choose all the files at once. They're sent as one fax, in the order shown, and you can see the order before you pay."],
      deliveredFaq,
      failedFaq,
    ],
    linkText: "Fax an email attachment",
  },
  {
    slug: "fax-from-computer",
    metaTitle: `How to fax from a computer or laptop (Mac or Windows) | ${APP_NAME}`,
    description: `Send a fax from a Mac, Windows PC or laptop in your browser. Drag in a PDF, enter the fax number, and pay ${price} once. No software, no fax line, no subscription.`,
    eyebrow: "Fax from a computer",
    title: "Send a fax from your computer or laptop",
    answer: [
      "Can you fax from a computer?",
      "Yes. You can fax from a Mac, Windows PC or laptop through a website, with no fax machine, modem or phone line. Windows' built-in Fax and Scan only works with a fax modem plugged into a phone line.",
    ],
    intro: `No fax software, modem or phone line needed. Add your document on this page, enter the number, and send it for ${price}.`,
    steps: [
      "Choose a PDF or photos, or drag them onto the form.",
      "Enter the US or Canada fax number, and add a free cover page if you want one.",
      "Preview exactly what will be sent, then pay once.",
      "Watch it go through, then download a delivery confirmation.",
    ],
    sections: [
      {
        heading: "Turning a document into a PDF",
        body: [
          "On a Mac: choose File, then Print, then PDF, then Save as PDF.",
          "On Windows: choose File, then Print, and pick Microsoft Print to PDF as the printer.",
          "In Word or Google Docs: use File, then Download or Export, and pick PDF.",
        ],
      },
      {
        heading: "Scanning and faxing a paper document",
        body: [
          "With a scanner, or a printer that scans: scan the pages to a PDF, then upload that PDF here.",
          "No scanner: open this page on your phone and photograph each page instead. Each photo becomes one fax page.",
        ],
      },
    ],
    faqs: [
      ["Do I need to install anything?", "No. It works in Chrome, Safari, Edge or Firefox on any computer."],
      ["Does it work on a Mac or a laptop?", "Yes. It works the same on a MacBook, iMac, Windows laptop or Chromebook, in any modern browser."],
      deliveredFaq,
      failedFaq,
    ],
    linkText: "Fax from a computer",
  },
  {
    slug: "fax-to-doctors-office",
    metaTitle: `How to fax a form to a doctor's office | ${APP_NAME}`,
    description: `Need to fax a signed form to a doctor's office, pharmacy or insurer? Upload it or photograph it, enter their fax number, and pay ${price} once. No fax machine needed.`,
    eyebrow: "Fax to a doctor's office",
    title: "Fax a form to your doctor's office",
    answer: [
      "How do I fax a form to my doctor's office without a fax machine?",
      "Sign the form, then upload it or photograph each page with your phone and send it through an online fax service to the office's fax number. Keep the delivery confirmation in case they say it didn't arrive.",
    ],
    intro: `Doctors' offices, pharmacies and insurers still ask for forms by fax. Upload or photograph yours and send it for ${price}, with a delivery confirmation you can keep.`,
    steps: [
      "Fill in and sign the form, then upload it as a PDF or take a photo of each page.",
      "Enter the office's fax number, and add a free cover page with your name and date of birth if they ask for one.",
      `Pay ${price} once.`,
      "Download the delivery confirmation in case the office says it never arrived.",
    ],
    sections: [
      {
        heading: "Forms people often fax",
        body: [
          "Records release and authorization forms.",
          "New patient paperwork and consent forms.",
          "Forms a pharmacy or insurance company asks you to return by fax.",
        ],
      },
      {
        heading: "Before you send",
        body: [
          "Check the fax number with the office. A wrong digit sends your form to someone else, and a delivered fax can't be refunded.",
          "Use the cover page to say who the form is for and how to reach you.",
          `${APP_NAME} is for people faxing their own forms. It isn't set up for healthcare offices that need a HIPAA business associate agreement.`,
        ],
      },
    ],
    faqs: [
      [
        "What happens to my form after it's sent?",
        "It's deleted from our servers as soon as the fax is delivered or the attempt ends. The status page keeps only the fax number, page count and file names.",
      ],
      deliveredFaq,
      failedFaq,
    ],
    linkText: "Fax to a doctor's office",
  },
  {
    slug: "fax-a-photo",
    metaTitle: `How to fax a picture, photo or image of a document | ${APP_NAME}`,
    description: `Fax a picture of a document straight from your phone. Each photo or image becomes one fax page. JPG or PNG, US and Canada numbers, ${price} once, no subscription.`,
    eyebrow: "Fax a picture",
    title: "Fax a picture or photo of a document",
    answer: [
      "Can you fax a picture?",
      "Yes. A photo or image of a document can be faxed as a page, so a picture from your phone works when you don't have a scanner. Faxes print in black and white, so typed and handwritten pages come through best.",
    ],
    intro: `No scanner? Photograph each page with your phone and we fax the photos as pages, for ${price}.`,
    steps: [
      "Tap Take a photo for each page, or Choose files to pick JPG or PNG photos you already took.",
      "Enter the US or Canada fax number.",
      "Preview the pages to check every one is readable, then pay once.",
      "Watch it go through, then download a delivery confirmation.",
    ],
    sections: [
      photoTips,
      {
        heading: "What faxed photos look like",
        body: [
          "Fax machines print in black and white at a fairly low resolution. Typed and handwritten pages come through fine; color photos of people or places come out grainy, so fax documents, not snapshots.",
        ],
      },
      {
        heading: "If an iPhone photo won't upload",
        body: [
          "Pick the photo from your Photos library and your iPhone turns it into a JPG for you. If you saved it to the Files app first, save it as a JPG and try again.",
        ],
      },
    ],
    faqs: [
      ["Can I fax an image file I already have?", "Yes, if it's a JPG or PNG. Choose files and pick the image; each one becomes one fax page."],
      ["Can I mix photos and PDFs?", "Yes. Add them in the order you want, and they're sent together as one fax."],
      deliveredFaq,
      failedFaq,
    ],
    linkText: "Fax a photo",
  },
  {
    // Store prices come from third-party price surveys (the chains don't publish one national
    // price). Recheck them before relying on this page, and update the month in the heading.
    // The same figures are used as numbers in src/lib/faxCost.ts (/fax-cost-calculator): change both.
    slug: "cost-to-fax",
    answerFirst: true,
    metaTitle: `How much does it cost to send a fax? Store vs online prices | ${APP_NAME}`,
    description: `Faxing at The UPS Store, FedEx Office or Staples usually costs about $1.50 to $3 for the first page, plus more for each page after. Online, send up to 10 pages for ${price} once.`,
    eyebrow: "Cost to fax",
    title: "How much does it cost to send a fax?",
    answer: [
      "How much does it cost to fax?",
      `At a print and shipping store, a fax within the US usually costs about $1.50 to $3 for the first page and $1 to $2.50 for each page after that, depending on the store. Here it's ${price} for up to 10 pages.`,
    ],
    intro: "Store prices vary by location, so call ahead if you're going in. Below is what to expect, and what the same fax costs online.",
    steps: [
      "Upload a PDF, or take photos of the pages with your phone.",
      "Enter the US or Canada fax number, and add a free cover page if you want one.",
      "See the exact price before you pay. Nothing renews.",
      "Watch it go through, then download a delivery confirmation.",
    ],
    sections: [
      {
        heading: "Typical store prices (checked November 2026)",
        body: [
          "The UPS Store: about $2 to $3 for the first page, then about $1 to $2 for each page after. Each store is independently owned and sets its own prices.",
          "FedEx Office: about $1.89 to $2.49 for the first page, then about $1.59 to $2.19 for each page after.",
          "Staples: about $1.79 for the first page and $1.59 for each page after for a local fax, and more for long distance.",
          "These come from published price surveys, not the stores themselves. Ask your local store for its current price.",
        ],
      },
      {
        heading: "Example: a 3-page fax",
        body: [
          "At a store: roughly $5 to $7, plus the trip there.",
          `Here: ${price}, with a free cover page and a delivery confirmation.`,
        ],
      },
      {
        heading: "What it costs here",
        body: PRICE_TIERS.map(
          (t, i) => `${i === 0 ? 1 : PRICE_TIERS[i - 1].upTo + 1} to ${t.upTo} pages: ${formatPrice(t.cents)}. The cover page is free.`,
        ),
      },
      {
        heading: "Free fax websites",
        body: [
          "Some websites send faxes for free, usually with advertising on the cover page and a low page limit. If that's fine for your fax, it's a reasonable option.",
        ],
      },
    ],
    faqs: [
      ["Is the cover page extra?", "No. The cover page is free and doesn't count toward your pages."],
      ["Are there other fees?", "No. The price you see before paying is the total, and nothing renews."],
      failedFaq,
    ],
    linkText: "Cost to fax",
  },
  {
    // Store and library prices come from third-party price surveys, like the cost-to-fax page.
    // Recheck them when that page is rechecked.
    slug: "fax-near-me",
    answerFirst: true,
    metaTitle: `Where can I send a fax near me? Stores, libraries and online | ${APP_NAME}`,
    description: `The UPS Store, FedEx Office, Staples, Office Depot and many public libraries send faxes, usually for about $1.50 to $3 for the first page. Or send it from your phone for ${price}.`,
    eyebrow: "Fax near me",
    title: "Where to send a fax near you",
    answer: [
      "Where can I send a fax near me?",
      `The UPS Store, FedEx Office, Staples and Office Depot send faxes at the counter, and many public libraries do too. Stores usually charge about $1.50 to $3 for the first page. If you have a phone or computer, you can also send it from where you are for ${price}.`,
    ],
    intro: "Prices and hours vary by location, so call before you make the trip. Here is what each option costs, and when each one makes sense.",
    steps: [
      "Take a photo of each page with your phone, or upload a PDF.",
      "Enter the US or Canada fax number, and add a free cover page if you want one.",
      "See the exact price before you pay. Nothing renews.",
      "Watch it go through, then download a delivery confirmation.",
    ],
    sections: [
      {
        heading: "Places that send faxes (prices checked December 2026)",
        body: [
          "The UPS Store: about $2 to $3 for the first page, then about $1 to $2 for each page after. Each store is independently owned and sets its own prices.",
          "FedEx Office: about $1.89 to $2.49 for the first page, then about $1.59 to $2.19 for each page after.",
          "Staples: about $1.79 for the first page and $1.59 for each page after for a local fax, and more for long distance.",
          "Office Depot and OfficeMax: about $1.49 to $1.99 for the first page of a local fax.",
          "Public libraries: often about 25 cents to $2 a page, and free at some branches. Many limit how many pages you can send in a day.",
          "These come from published price surveys, not the stores themselves. Ask your local store or library for its current price.",
        ],
      },
      {
        heading: "When a store or library is the better choice",
        body: [
          "Your library sends faxes free or for a few cents a page, and it's open when you need it.",
          "You want to pay in cash.",
          "You have the paper in your hand and no phone, scanner or computer to send it from.",
        ],
      },
      {
        heading: "When sending it online is easier",
        body: [
          "It's evening or the weekend and the counter is closed.",
          `Your fax is more than a page or two. Up to 10 pages cost ${price} here, however many of the 10 you use.`,
          "You want proof it arrived: you get a delivery confirmation to download, and an automatic refund if it can't be delivered.",
        ],
      },
      {
        heading: "Before you go to a store",
        body: [
          "Call ahead for the price per page and the hours of the fax counter.",
          "Bring the full fax number, with the area code.",
          "Ask for the confirmation page after it sends, and keep it.",
        ],
      },
    ],
    faqs: [
      ["Can I fax from my phone instead?", "Yes. Take a photo of each page on this page, enter the fax number, and pay once. You don't need an app or an account."],
      ["Does the post office send faxes?", "US Postal Service counters generally don't offer faxing. Shipping stores such as The UPS Store and FedEx Office do."],
      deliveredFaq,
      failedFaq,
    ],
    linkText: "Fax near me",
  },
  {
    // Fax numbers and wording come from irs.gov: Instructions for Form 2848 (rev. 09/2021),
    // Instructions for Form 8821 (rev. 09/2021, page reviewed 2026-04-30; read 2026-12-15),
    // Instructions for Form SS-4 (rev. 12/2025) and the "Get an employer identification number"
    // page, all read on 2026-12-02. The IRS says the numbers may change without notice, so
    // recheck them before relying on this page, and update the month in the headings.
    slug: "fax-to-irs",
    answerFirst: true,
    metaTitle: `IRS fax numbers for Form 2848, Form 8821 and Form SS-4 | ${APP_NAME}`,
    description: `The IRS takes Form 2848 (power of attorney), Form 8821 (tax information authorization) and Form SS-4 (EIN application) by fax. See the official fax numbers and send yours from a phone or computer for ${price}.`,
    eyebrow: "Fax to the IRS",
    title: "How to fax a form to the IRS",
    answer: [
      "Can you fax documents to the IRS?",
      "Yes, for some forms. The IRS publishes fax numbers for Form 2848 (power of attorney), Form 8821 (tax information authorization) and Form SS-4 (applying for an EIN). If an IRS letter or an IRS employee gave you a fax number, use that one. The IRS's filing pages for tax returns list mailing addresses and e-filing, not fax numbers.",
    ],
    intro: `Find the right number below, check it against the form's instructions on IRS.gov, then send your signed form for ${price} and keep the delivery confirmation.`,
    steps: [
      "Fill in and sign the form, then upload it as a PDF or take a photo of each page.",
      "Enter the IRS fax number for your form and state.",
      `Pay ${price} once for up to 10 pages.`,
      "Download the delivery confirmation and keep it with your records.",
    ],
    sections: [
      {
        heading: "Form 2848, power of attorney (checked December 2026)",
        body: [
          "Fax 855-214-7519 if you live in Alabama, Arkansas, Connecticut, Delaware, the District of Columbia, Florida, Georgia, Illinois, Indiana, Kentucky, Louisiana, Maine, Maryland, Massachusetts, Michigan, Mississippi, New Hampshire, New Jersey, New York, North Carolina, Ohio, Pennsylvania, Rhode Island, South Carolina, Tennessee, Vermont, Virginia or West Virginia.",
          "Fax 855-214-7522 if you live in Alaska, Arizona, California, Colorado, Hawaii, Idaho, Iowa, Kansas, Minnesota, Missouri, Montana, Nebraska, Nevada, New Mexico, North Dakota, Oklahoma, Oregon, South Dakota, Texas, Utah, Washington, Wisconsin or Wyoming.",
          "Fax 855-772-3156 if you live in Puerto Rico, Guam, the US Virgin Islands, American Samoa or the Northern Mariana Islands, have an APO or FPO address, or live outside the United States. For faxes sent from outside the US, the IRS also lists 304-707-9785.",
          "If you check the box on line 4 of the form, the instructions say to send it to the IRS office handling that matter instead.",
          "A Form 2848 signed with an electronic signature has to be submitted online, not faxed, according to the instructions.",
        ],
      },
      {
        heading: "Form 8821, tax information authorization (checked December 2026)",
        body: [
          "Form 8821 goes to the same fax numbers as Form 2848, chosen by where you live.",
          "Fax 855-214-7519 if you live in Alabama, Arkansas, Connecticut, Delaware, the District of Columbia, Florida, Georgia, Illinois, Indiana, Kentucky, Louisiana, Maine, Maryland, Massachusetts, Michigan, Mississippi, New Hampshire, New Jersey, New York, North Carolina, Ohio, Pennsylvania, Rhode Island, South Carolina, Tennessee, Vermont, Virginia or West Virginia.",
          "Fax 855-214-7522 if you live in Alaska, Arizona, California, Colorado, Hawaii, Idaho, Iowa, Kansas, Minnesota, Missouri, Montana, Nebraska, Nevada, New Mexico, North Dakota, Oklahoma, Oregon, South Dakota, Texas, Utah, Washington, Wisconsin or Wyoming.",
          "Fax 855-772-3156 if you live in Puerto Rico, Guam, the US Virgin Islands, American Samoa or the Northern Mariana Islands, have an APO or FPO address, or live outside the United States. For faxes sent from outside the US, the IRS also lists 304-707-9785.",
          "A faxed Form 8821 needs a handwritten signature. The instructions say a form signed electronically, or with a typed or digital signature, can only be submitted online at IRS.gov/Submit8821.",
          "If you check the box on line 4, the instructions say to send it to the IRS office handling that matter instead.",
        ],
      },
      {
        heading: "Form SS-4, applying for an EIN (checked December 2026)",
        body: [
          "Fax 855-641-6935 if your principal place of business is in one of the 50 states or the District of Columbia.",
          "Fax 855-215-1627 from within the US if you have no legal residence or principal place of business in any state. From outside the US, the IRS lists 304-707-9471 instead.",
          "The IRS faxes the EIN back in about 4 business days, to the fax number you write on the form. This site only sends faxes, so you need a number that can receive the reply. If you don't have one, look at the online EIN application on IRS.gov.",
        ],
      },
      {
        heading: "Before you send",
        body: [
          "The IRS says these numbers may change without notice. Check the current instructions at IRS.gov/Form2848, IRS.gov/Form8821 or IRS.gov/FormSS4 first.",
          "Sign the form before you send it.",
          "Check the fax number digit by digit. A delivered fax can't be refunded, and a wrong digit sends your tax details to someone else.",
        ],
      },
    ],
    faqs: [
      ["Can I fax my tax return to the IRS?", "The IRS's instructions for filing a return list e-filing and mailing addresses, not fax numbers. Fax a return only if an IRS employee asked you to and gave you the number."],
      ["An IRS letter gave me a fax number. Can I use this site?", "Yes, if it's a US number. Enter the number from your letter and include the letter's reference number on your pages or cover page."],
      [
        "What happens to my form after it's sent?",
        "It's deleted from our servers as soon as the fax is delivered or the attempt ends. The status page keeps only the fax number, page count and file names.",
      ],
      deliveredFaq,
      failedFaq,
    ],
    linkText: "Fax to the IRS",
  },
  {
    // Wording comes from ssa.gov, read on 2026-12-02: the Forms page ("You can also fax or mail
    // any paper form to your local office, unless otherwise instructed by the form") and the
    // 2025-05-01 blog post on contacting Social Security (office locator shows the fax number).
    slug: "fax-to-social-security",
    answerFirst: true,
    metaTitle: `How to fax documents to a Social Security office | ${APP_NAME}`,
    description: `Social Security accepts paper forms by fax at your local office. Find the office's fax number with the SSA office locator, then send your pages from a phone or computer for ${price}.`,
    eyebrow: "Fax to Social Security",
    title: "How to fax a form to Social Security",
    answer: [
      "Can you fax documents to Social Security?",
      "Yes. Social Security says you can fax or mail any paper form to your local office, unless the form tells you otherwise. Each local office has its own fax number, which you find with the office locator on ssa.gov.",
    ],
    intro: `Look up your office's fax number, then upload or photograph your pages and send them for ${price}, with a delivery confirmation you can keep.`,
    steps: [
      "Find your local office's fax number with the office locator at ssa.gov/locator.",
      "Fill in and sign your form, then upload it as a PDF or take a photo of each page.",
      "Enter the office's fax number, and add a free cover page with your name and phone number.",
      `Pay ${price} once and download the delivery confirmation.`,
    ],
    sections: [
      {
        heading: "Finding your office's fax number",
        body: [
          "Go to ssa.gov/locator and enter your ZIP code.",
          "Open your local office. The fax number is listed with its contact numbers.",
          "If a letter from Social Security gives a fax number, use the number in the letter.",
        ],
      },
      {
        heading: "Before you send",
        body: [
          "Read the form first. Social Security says to fax or mail paper forms unless the form itself says otherwise.",
          "If your letter came with a cover sheet, fax it as the first page so your pages reach the right file.",
          "A fax is a copy. If Social Security asked to see an original document, a fax won't replace it. Check your letter or call the office.",
          "Check the fax number digit by digit. A delivered fax can't be refunded, and a wrong digit sends your details to someone else.",
        ],
      },
      {
        heading: "Other ways to send forms",
        body: [
          "Social Security also lets you upload some forms online, mail them, or bring them to an office. Some offices have drop-off boxes.",
        ],
      },
    ],
    faqs: [
      ["Is there one fax number for all of Social Security?", "Forms go to your local office, and each office has its own fax number. Use the office locator on ssa.gov to find yours."],
      [
        "What happens to my form after it's sent?",
        "It's deleted from our servers as soon as the fax is delivered or the attempt ends. The status page keeps only the fax number, page count and file names.",
      ],
      deliveredFaq,
      failedFaq,
    ],
    linkText: "Fax to Social Security",
  },
  {
    // Sources (read 2026-12-18 on canada.ca): "Where to mail your paper T1 return" (non-resident
    // returns accepted by fax temporarily; numbers by country), "What to do if the CRA reviews your
    // benefits" (fax to the number in the letter), and "Submitting documents online" for reviews
    // (mail or fax for many receipts or unclear scans). Jonquiere's fax is left out: CRA pages disagree.
    slug: "fax-to-cra",
    answerFirst: true,
    metaTitle: `How to fax documents to the CRA (Canada Revenue Agency) | ${APP_NAME}`,
    description: `When the Canada Revenue Agency accepts a fax, which number to use, and how to send review documents or a non-resident return from your phone or computer for ${price}.`,
    eyebrow: "Fax to the CRA",
    title: "How to fax documents to the CRA",
    answer: [
      "Can you fax documents to the Canada Revenue Agency?",
      "Sometimes. If a CRA letter asks for documents and gives a fax number, you can fax them to that number. The CRA is also temporarily accepting non-resident income tax returns by fax. Most other forms go online or by mail.",
    ],
    intro: `If your letter gives a fax number, upload or photograph your pages and send them for ${price}, with a delivery confirmation you can keep.`,
    steps: [
      "Find the fax number in your CRA letter, and the case or reference number in its upper right corner.",
      "Write that reference number on your documents, or put it on the free cover page.",
      "Upload a PDF or take a photo of each page, and enter the fax number.",
      `Pay ${price} once and download the delivery confirmation.`,
    ],
    sections: [
      {
        heading: "Documents for a CRA review or benefits letter",
        body: [
          "When the CRA reviews your return or your benefits, its letter lists the documents it needs and how to send them. For benefit reviews, the CRA says you can send them by fax to the number given in the letter.",
          "For tax return reviews, the CRA suggests uploading through My Account, but says to consider mail or fax when you have a lot of receipts or the scans aren't clear.",
          "There's no single CRA fax number for reviews. Use the number printed in your letter.",
        ],
      },
      {
        heading: "Non-resident income tax returns (checked December 2026)",
        body: [
          "Because of international mail delays, the CRA says it is temporarily accepting non-resident income tax returns by fax. The number depends on where you live:",
          "If you live in the USA, the United Kingdom, France, the Netherlands or Denmark: 204-984-5164 (Winnipeg Tax Centre).",
          "If you live in any other country: 705-671-3994 or 1-855-276-1529 (Sudbury Tax Centre).",
          "This is a temporary measure, so check the CRA page \"Where to mail your paper T1 return\" on canada.ca before sending. Residents of Canada must mail paper returns or file online.",
        ],
      },
      {
        heading: "What you can't fax",
        body: [
          "The CRA doesn't list a fax option for the disability tax credit form (T2201), Canada child benefit applications (RC66) or the GST/HST credit form (RC151). Send those online or by mail.",
          "Representative authorizations (form AUT-01) can be faxed only for non-resident accounts. Everyone else mails the form or uses Represent a Client.",
          "The Charities Directorate fax line closed on April 1, 2026.",
        ],
      },
      {
        heading: "Before you send",
        body: [
          "Check the fax number digit by digit against your letter. A delivered fax can't be refunded, and a wrong digit sends your tax details to someone else.",
          "Keep the delivery confirmation. It shows the CRA's fax number, the page count and when your fax arrived.",
        ],
      },
    ],
    faqs: [
      ["Can I fax the CRA from outside Canada?", "Yes, as long as the fax number is a Canadian or US number. You send from your phone or computer, so where you are doesn't matter."],
      ["Can I pay with a Canadian card?", "Yes. The price is in US dollars, and your card converts it to Canadian dollars."],
      [
        "What happens to my documents after they're sent?",
        "They're deleted from our servers as soon as the fax is delivered or the attempt ends. The status page keeps only the fax number, page count and file names.",
      ],
      deliveredFaq,
      failedFaq,
    ],
    linkText: "Fax to the CRA",
  },
  {
    // January pages (added 2026-12-31): businesses collect W-9s for the 1099s due January 31.
    // "Give form to the requester. Do not send to the IRS." is printed on Form W-9 itself.
    slug: "fax-a-w9",
    answerFirst: true,
    metaTitle: `How to fax a W-9 form, and who to send it to | ${APP_NAME}`,
    description: `Asked to fax a W-9? It goes to the business that asked for it, not the IRS. Fill it in, sign it, and fax it from your phone or computer for ${price}.`,
    eyebrow: "Fax a W-9",
    title: "How to fax a W-9 form",
    answer: [
      "Where do I fax a W-9?",
      "To the business or person who asked you for it, at the fax number they gave you. A W-9 never goes to the IRS: the form itself says to give it to the requester and not to send it to the IRS.",
    ],
    intro: `January is W-9 season. Businesses that paid you last year need your details for the 1099s they send by January 31. Fill in the form, sign it, and fax it for ${price}.`,
    steps: [
      "Use the copy the requester sent you, or download the current Form W-9 from IRS.gov/FormW9.",
      "Fill in your name, tax classification, address and Social Security number or EIN, then sign and date it.",
      "Upload it as a PDF or take a photo, and enter the requester's fax number.",
      `Pay ${price} once and keep the delivery confirmation.`,
    ],
    sections: [
      {
        heading: "Who asks for a W-9, and why",
        body: [
          "Anyone who has to report payments to you to the IRS: a client you freelanced for, a company that paid you rent or a prize, or a bank opening an account.",
          "They use your W-9 to fill in your 1099. Forms 1099-NEC are due to you and the IRS by January 31, so requests pile up in the first weeks of January.",
          "If you don't send one, the payer may have to hold back 24% of future payments as backup withholding.",
        ],
      },
      {
        heading: "Before you send",
        body: [
          "A W-9 carries your Social Security number or EIN. Check the fax number digit by digit: a wrong digit sends it to a stranger, and a delivered fax can't be refunded.",
          "If you weren't expecting the request, call the business on a number you already know, not one from the email. Fake W-9 requests are a known way to steal Social Security numbers.",
          "Sign and date the certification in Part II. Most requesters won't accept an unsigned form.",
        ],
      },
      {
        heading: "After it's sent",
        body: [
          "Your W-9 is deleted from our servers as soon as the fax is delivered or the attempt ends.",
          "The delivery confirmation shows the fax number, page count and the time it arrived, which helps if the business later says it never got it.",
        ],
      },
    ],
    faqs: [
      ["Do I send my W-9 to the IRS?", "No. Form W-9 says to give it to the requester and not to send it to the IRS."],
      [
        "Can I photograph a printed W-9 instead of scanning it?",
        "Yes. Lay it flat in good light and take the photo from straight above. The free Photo to scan tool on this site can clean the photo up into black and white first.",
      ],
      [
        "Is faxing a W-9 safe?",
        "Many businesses ask for a fax because the form then doesn't sit in an email inbox. The main risks are a wrong number and a fake request, so check both before you send.",
      ],
      deliveredFaq,
      failedFaq,
    ],
    linkText: "Fax a W-9",
  },
  {
    // Unemployment is run by each state, so this page sends people to the number on their own notice
    // and never lists state fax numbers.
    slug: "fax-to-unemployment",
    answerFirst: true,
    metaTitle: `How to fax documents to your state unemployment office | ${APP_NAME}`,
    description: `Your state unemployment agency may ask for ID, pay stubs or a separation letter. Find the fax number on your notice and send the pages from your phone for ${price}.`,
    eyebrow: "Fax to unemployment",
    title: "How to fax documents for an unemployment claim",
    answer: [
      "Can I fax documents to the unemployment office?",
      "Often, yes. Each state runs its own unemployment program, and many accept requested documents by fax as well as by upload or mail. Use the fax number printed on the notice that asked for the documents.",
    ],
    intro: `If your state's notice gives a fax number, photograph or upload the pages and send them for ${price}, with a delivery confirmation that shows when they arrived.`,
    steps: [
      "Find the fax number and your claim number on the notice from your state agency.",
      "Write your name and claim number on each page, or put them on the free cover page.",
      "Upload a PDF or take a photo of each page, and enter the fax number.",
      `Pay ${price} once and keep the delivery confirmation.`,
    ],
    sections: [
      {
        heading: "What states usually ask for",
        body: [
          "Proof of identity, such as a driver's license or passport.",
          "Proof of earnings, such as pay stubs, a W-2 or a 1099, when the state's wage records are missing some of your work.",
          "A separation notice or letter from your employer, when the reason you left your job is in question.",
        ],
      },
      {
        heading: "Deadlines",
        body: [
          "Notices usually give a date by which the documents must arrive. If they're late, your claim can be delayed or denied.",
          "A fax arrives in minutes, and the delivery confirmation records the time, which helps if the agency says it never got your pages.",
        ],
      },
      {
        heading: "Finding the right number",
        body: [
          "Use the fax number on your own notice. States often use different numbers for identity checks, wage questions and appeals.",
          "If your notice has no fax number, look in your online claim account or on your state unemployment agency's website. Some states only take uploads or mail. The US Department of Labor's CareerOneStop site links to every state's agency.",
        ],
      },
      {
        heading: "Before you send",
        body: [
          "Make sure every page is readable, especially ID cards. Faxes print in black and white, so photograph IDs on a plain light background in good light.",
          "Check the fax number digit by digit. A delivered fax can't be refunded, and a wrong digit sends your details to someone else.",
        ],
      },
    ],
    faqs: [
      ["Is there one national unemployment fax number?", "No. Unemployment is run by each state, and each agency has its own numbers. Use the one on your notice."],
      [
        "Can I fax a photo of my driver's license?",
        "Yes. Photograph the front, and the back if asked, as separate pages, in good light so the details stay readable in black and white.",
      ],
      [
        "What happens to my documents after they're sent?",
        "They're deleted from our servers as soon as the fax is delivered or the attempt ends. The status page keeps only the fax number, page count and file names.",
      ],
      deliveredFaq,
      failedFaq,
    ],
    linkText: "Fax to unemployment",
  },
  {
    // Claim deadlines (run-out and grace periods) are set by each employer's plan, so the page
    // gives no dates. Keep it free of HIPAA or privacy-law claims.
    slug: "fax-fsa-claim",
    answerFirst: true,
    metaTitle: `How to fax an FSA claim form and receipts | ${APP_NAME}`,
    description: `Fax an FSA claim form and itemized receipts to your plan administrator from your phone for ${price}. Handy when last year's claim deadline is coming up.`,
    eyebrow: "Fax an FSA claim",
    title: "How to fax an FSA claim and receipts",
    answer: [
      "Can I fax an FSA claim?",
      "Many FSA administrators accept claims by fax, as well as through their app, website or mail. The fax number is printed on the claim form or listed on the administrator's website. Send the signed claim form first, then the receipts.",
    ],
    intro: `In January many people are sending in last year's receipts before their plan's deadline. Photograph the claim form and receipts and fax them for ${price}, up to ${PRICE_TIERS[0].upTo} pages.`,
    steps: [
      "Download your plan's claim form from the administrator's website, fill it in and sign it.",
      "Gather an itemized receipt or an Explanation of Benefits for each expense.",
      "Take a photo of each page, claim form first, and enter the administrator's fax number.",
      `Pay ${price} once and keep the delivery confirmation.`,
    ],
    sections: [
      {
        heading: "What counts as a receipt",
        body: [
          "Administrators need to see who provided the service, the date, what it was and the amount. An itemized receipt or an insurance Explanation of Benefits (EOB) shows all four.",
          "A card slip or bank statement usually isn't enough on its own, because it doesn't show what was bought.",
        ],
      },
      {
        heading: "Claiming last year's expenses",
        body: [
          "Many plans give you time into the new year to claim last year's expenses, often called a run-out period. The dates are set by your employer's plan, so check your plan documents or the administrator's website.",
          "A fax arrives in minutes, and the delivery confirmation records the time, which helps if a claim sent near the deadline is questioned.",
        ],
      },
      {
        heading: "Making small receipts readable",
        body: [
          "Small, faded receipts are hard to read once faxed. Photograph them flat, close up and in good light.",
          "Several small receipts can share one page: lay them side by side and take one photo.",
          "Faint receipts often come out clearer after the free Photo to scan tool on this site, which turns the page into crisp black and white.",
        ],
      },
      {
        heading: "Before you send",
        body: ["Check the fax number digit by digit. A delivered fax can't be refunded, and a wrong digit sends your receipts to someone else."],
      },
    ],
    faqs: [
      [
        "Does this work for dependent care FSA or HRA claims?",
        "Yes, if your administrator takes them by fax. They usually use a claim form like a health FSA's. HSAs are different: you normally pay or reimburse yourself from the account without filing a claim.",
      ],
      [
        "How many receipts fit in one fax?",
        `${price} covers up to ${PRICE_TIERS[0].upTo} pages, including the claim form. Longer faxes cost a little more; the prices are on the home page.`,
      ],
      [
        "What happens to my receipts after they're sent?",
        "They're deleted from our servers as soon as the fax is delivered or the attempt ends. The status page keeps only the fax number, page count and file names.",
      ],
      deliveredFaq,
      failedFaq,
    ],
    linkText: "Fax an FSA claim",
  },
  {
    // Prices read on each service's own site on 2026-12-18. Recheck before changing any figure,
    // and keep the page fair: say where another service is the better pick.
    slug: "one-time-fax-services-compared",
    answerFirst: true,
    metaTitle: `One-time fax services compared: prices without a subscription (2026) | ${APP_NAME}`,
    description: `What a single online fax costs at FaxZero, FaxItOnce, Shotfax, Onetime Fax and ${APP_NAME}, checked December 2026, and which one fits a short or a long document.`,
    eyebrow: "Pay-per-fax prices",
    title: "One-time fax services compared",
    answer: [
      "What's the cheapest way to send one fax online without a subscription?",
      `For 3 pages or fewer, FaxZero's free fax costs nothing if you accept its branding on the cover page. For up to 10 pages, ${APP_NAME} is ${price}. For long documents, FaxItOnce ($2.75 for up to 45 pages) and Onetime Fax ($5 for up to 100) cost less.`,
    ],
    intro: `Every service below charges per fax, with nothing that renews. Prices were checked on each service's own site in December 2026.`,
    steps: [
      "Count your pages, including any cover page you need.",
      "Pick the service whose price fits that page count.",
      "Check the fax number digit by digit before you pay.",
      "Keep the delivery confirmation.",
    ],
    sections: [
      {
        heading: "Prices checked December 18, 2026",
        body: [
          `${APP_NAME}: ${price} for up to 10 pages, $3.99 up to 25, $5.99 up to 50. No account. PDF or photos, or type it. US and Canada only. Free cover page. Automatic refund if it can't be delivered.`,
          "FaxZero: free for up to 3 pages plus a cover page with FaxZero branding, up to 5 free faxes a day. $3.29 (PayPal) for up to 25 pages without its branding. US and Canada, with a separate international option.",
          "FaxItOnce: $2.75 for up to 45 pages. PDF only, with a free account. No cover sheets. Charged only when the fax is delivered.",
          "Shotfax: $2.99 for up to 20 pages. No account. Sends to the US, Canada and Europe. Refund if delivery fails.",
          "Onetime Fax: $5 for up to 100 pages, then $0.05 a page. No account. Also sends internationally.",
        ],
      },
      {
        heading: "Which one to pick",
        body: [
          "A short form of 1 to 3 pages, and you don't mind an ad cover page: FaxZero's free fax.",
          `4 to 10 pages, or you're sending photos from your phone: ${APP_NAME} at ${price}.`,
          "11 to 45 pages as a single PDF: FaxItOnce at $2.75 is the lowest price we found.",
          "More than 50 pages, or a number outside the US and Canada: Onetime Fax or Shotfax, since we don't send those.",
        ],
      },
      {
        heading: "What to compare besides the price",
        body: [
          "Whether you need an account, which file types you can send, whether a cover page is included, and what happens to your document and your money if the fax fails.",
          "Prices change. Check the total on the payment page before you pay, on any service.",
        ],
      },
    ],
    faqs: [
      ["Is a free fax really free?", "FaxZero's free fax is, within its limits: up to 3 pages plus a cover page with its branding, and up to 5 a day. Many fax apps call a trial \"free\" and then start a weekly charge, so read the terms before entering a card."],
      ["Do any of these start a subscription?", "None of the services on this page charge again after a fax. Several fax apps in the app stores do, often around $9.99 a week."],
      failedFaq,
    ],
    linkText: "One-time fax services compared",
  },
];

export function getGuide(slug: string): Guide {
  const guide = GUIDES.find((g) => g.slug === slug);
  if (!guide) throw new Error(`No guide called ${slug}`);
  return guide;
}
