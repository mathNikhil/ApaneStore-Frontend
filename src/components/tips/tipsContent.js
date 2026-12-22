// Tips shown on screen. Written for shop owners, not developers: plain words, short.
//
// TIPS[page]  = a short walk-through shown the first time a page or builder step opens
//               ("dashboard", "step1" .. "step8").
// CTX[page]   = tips that wait for something to appear on screen, then show once.
//               For example, the product tips show the moment a product is added, and each
//               tab on Step 7 explains itself the first time it is opened.
//               Tips with the same `group` show together, in the order written here.
//
// A tip points at something with `target` (a CSS selector) or `text` (words on a button or heading).
// If the thing is not on the page (a different store type, say), that tip is skipped.

export const TIPS = {
  dashboard: [
    { target: '[data-tour="create-store"]', title: 'Start here', body: 'Press this to build your store. It takes about 20 minutes, and you can stop and come back any time.' },
  ],

  step1: [
    { target: '[data-tour="step-rail"]', title: '8 short steps', body: 'These numbers are your steps. Fill one in, press Save & Continue, and the next one opens. Click an earlier number to go back.' },
    { target: 'input[placeholder="Enter store name"]', title: 'Your store name', body: 'This is the one thing you must fill in here. Customers see it at the top of your store.' },
    { target: '[data-testid="favicon-section"]', title: 'Favicon (optional)', body: 'The small icon in the browser tab. Skip it and your logo is used instead. Add your logo just above.' },
    { target: '[data-tour="preview"]', title: 'See it as customers do', body: 'Press Preview at any time to look at your store while you build it.' },
    { target: '[data-tour="publish"]', title: 'Publish comes last', body: 'Do not press this yet. Finish the steps first. Publishing puts your store online.' },
    { target: '[data-tour="help"]', title: 'See these tips again', body: 'Press Tips at any time to see the tips for the step you are on.' },
    { target: '[data-tour="save-continue"]', title: 'Save and move on', body: 'This saves the step and opens the next one. The Back button does not save what you just typed.' },
  ],

  step2: [
    { text: 'Add Category', title: 'Start with a category', body: 'A category is a group, like Shoes or Cakes. Press Add Category, type a name, then add your products inside it. More tips will appear as you go.' },
    { text: 'Template', title: 'Many products? Use a file', body: 'Download the Template, fill it in Excel, then upload it. Careful: any product that is not in the file is removed from your store. To add to what you already have, press Download Products first, add your new rows to that file, and upload that one.' },
  ],

  step3: [
    { text: 'Delivery Settings', title: 'Delivery', body: 'Choose free delivery or a fixed charge. You can also set delivery areas, each with its own charge. Areas are matched by pincode.' },
    { text: 'Tax Settings', title: 'GST', body: 'The GST rate is set on each product in Step 2. Add your GST number here only if you charge GST. Skip this part if you do not.' },
  ],

  step4: [
    { text: 'Payment Methods', title: 'Two ways to get paid', body: 'Cash on Delivery: the customer pays in cash when the order arrives. UPI QR Code: the customer scans your QR code and pays you directly. The money goes straight to you. AapnaEstore never holds it.' },
    { text: 'Cash on Delivery (COD)', title: 'Cash on Delivery', body: 'Customers pay in cash when the order arrives. It is on by default. You can switch it off if you do not want cash orders, but only after UPI is on with your UPI ID, so customers still have a way to pay. With COD off, Partial Payment is not available.' },
    { text: 'UPI QR Code (No Gateway)', title: 'UPI QR Code is your main online payment', body: 'It is free, with no sign-up and no KYC. The customer scans a QR code with any UPI app and pays your bank account directly. You check the payment in your bank app, then confirm the order. Use the switch on this card to turn it on or off. If it is off, customers can only choose Cash on Delivery.' },
    { text: 'Partial Payment (COD Advance)', title: 'Fewer fake orders', body: 'Switch this on and a customer who picks Cash on Delivery first pays a small advance by UPI. You choose how much, from 1 to 99 percent. They pay the rest in cash at delivery. It needs your UPI ID, and it turns UPI on for you. Check that the advance reached your bank before you confirm the order.' },
  ],

  step5: [
    { text: 'Address Management', title: 'Your customers\u2019 address book', body: 'Customers save addresses in their profile and pick one at checkout. These settings control how that works.' },
    { text: 'Maximum Addresses per User', title: 'Maximum addresses', body: 'How many addresses one customer can save, from 1 to 5. When a customer tries to add one more, they are told the limit is reached. 3 is enough for most shops: home, office and family.' },
    { text: 'Allow users to set default address', title: 'Default, labels, edit, delete', body: 'Default address: the customer marks one address, and checkout fills it in for them. Labels: Home, Office and Other tags on each address. Editing and deleting: let customers fix or remove their own saved addresses. The default address cannot be deleted.' },
    { text: 'Address Fields', title: 'What to ask at checkout', body: 'Each switch adds or removes a box in the address form. The same form shows in the customer\u2019s profile and in the cart. Name, mobile, address line 1, city, state and pincode are the basics. Address line 2 and landmark are optional. Fewer boxes means fewer people give up at checkout. Keep pincode on if you set delivery areas in Step 3, because areas are matched by pincode.' },
  ],

  step6: [
    { text: 'Order Status Flow', title: 'Order stages', body: 'Every order moves through these stages: Confirmed, Processing, Out for Delivery, Delivered. You move each order along in Store Admin, and your customer sees where it is on their order page. The two switches below choose whether the customer sees the step-by-step timeline and an estimated delivery time.' },
    { text: 'Order Cancellation', title: 'Cancelling an order', body: 'Today a customer cannot cancel by themselves from their order page. If they ask you to cancel, open the order in Store Admin and set its status to Cancelled. The options in this box are saved but do not change anything for customers yet, so you can leave them as they are.' },
  ],

  step7: [
    { text: 'SEO Score', title: 'Your store score', body: 'This shows how complete your store looks to customers and to Google. It goes up as you fill things in. The biggest parts: your product listings (35 points), About Us (20), return policy (10), shipping information (10), search title (8), search description (7), phone or email (5) and store address (5). It stays low until you add products, and it stays under Good until most products have a real description. Click any line in the checklist and it takes you to the right box.' },
  ],

  step8: [
    { text: 'Enable Returns', title: 'Returns', body: 'Turn returns on if you accept them, and set how many days customers have. Only promise what you will really do.' },
    { text: 'Customer Reviews', title: 'Reviews', body: 'After an order is delivered, the customer is asked to rate it. Ratings from real buyers show on your products and help the next customer trust you. Ask a few days after delivery, so they have time to use the product.' },
    { target: '[data-tour="publish"]', title: 'Ready to go live?', body: 'Press Publish. You choose your store address and hosting, and pay for your plan. Then your store is online.' },
  ],
};

export const CTX = {
  // Shows when the UPI box is open (it opens when the UPI QR Code switch is on).
  step4: [
    { id: 'upi-id', group: 'upi', text: 'Your UPI ID', title: 'Set up your UPI ID', body: 'Type your own UPI ID, like yourname@okhdfcbank. You can find it in GPay or PhonePe under your profile. Customers pay to this ID, so read it twice: a wrong ID sends the money to someone else. UPI App Name is just the name customers see, for example GPay/PhonePe.' },
    { id: 'upi-show', group: 'upi', text: 'Show QR Code on Payment Page', title: 'What customers see', body: 'Keep both switches on. Customers can then scan the QR code, or copy your UPI ID and pay from their own app.' },
  ],

  step2: [
    // Shows as soon as a category exists.
    { id: 'cat-name', group: 'category', text: 'Category Name', title: 'Name your category', body: 'Type a short name, like Shoes or Sweets. Customers use categories to find things in your store. A category image is optional: square, JPG or PNG, up to 1 MB.' },
    { id: 'cat-addproduct', group: 'category', text: 'Add Product', title: 'Now add a product', body: 'Press Add Product to put a product inside this category. Add your real products one at a time for now.' },

    // Shows as soon as a product is open on screen.
    { id: 'prod-name', group: 'product', target: 'input[placeholder="Product Name"]', title: 'Product name', body: 'Use 3 or more words, like Black Leather Shoes. A clear name helps customers and Google find it.' },
    { id: 'prod-photos', group: 'product', text: 'Recommended: 800', title: 'Photos', body: 'Up to 20 photos, 2 MB each, JPG or PNG, about 800 by 800 pixels. The first photo is the main one customers see. Add at least 3 from different angles. Photos cannot come from a file, so add them here.' },
    { id: 'prod-desc', group: 'product', target: 'textarea[placeholder^="Enter product description"]', title: 'Description counts the most', body: 'Say what it is, the size or weight, what it is made of, and who it is for. Aim for 150 characters or more. Type the name first, then press Write description for a first draft you can edit.' },
    { id: 'prod-seo', group: 'product', text: 'SEO score', title: 'Product score', body: 'This shows how complete this product is. Points: description 30, name with 3 or more words 15, main photo 15, two more photos 15, price with size and unit 15, and named options with photos 10 when there is more than one option. Open the arrow to see what to fix. A fuller product is easier to find and easier to trust.' },
    { id: 'prod-sameprice', group: 'product', text: 'Apply same price to all sizes', title: 'Same price for every size', body: 'If all sizes cost the same, switch this on and type the price once.' },
    { id: 'prod-variations', group: 'product', text: 'Variations (Max 10)', title: 'Variations and sizes', body: 'A variation is a choice like colour or flavour, up to 10. Inside each one you add sizes, and every size has its own price and stock. If there is no choice, name it Default and add the sizes.' },
    { id: 'prod-tax', group: 'product', text: 'Discount %', title: 'Discount, GST and HSN', body: 'Set a discount for this product here. Fill in GST rate and HSN code only if you charge GST. Leave them empty if you do not.' },
  ],

  step7: [
    { id: 't-contact', group: 'tab-contact', heading: 'Contact Us', title: 'Contact Us', body: 'Customers look for this before they pay a new shop. Add a phone number or support email, your support hours, and your main store address with state and pincode. The pincode also prints on your bills and is used to match delivery areas. You can add more store locations. It counts toward your score: contact 5 points, address 5 points.' },
    { id: 't-about', group: 'tab-about', heading: 'About Us', title: 'About Us (required)', body: 'Tell customers who you are, what you sell, where you are and why they can trust you. Write real, specific lines, not slogans. Under 80 characters scores low, and about 200 characters scores full. This is the biggest text item in your score, worth 20 points.' },
    { id: 't-social', group: 'tab-social', heading: 'Social Media', title: 'Social links', body: 'Optional. Paste the links to your Instagram, Facebook, Twitter or YouTube page. They show on your store and tell customers you are a real business.' },
    { id: 't-returns', group: 'tab-returns', heading: 'Returns, Exchange, Refund', title: 'Returns & Refunds', body: 'Say what you really offer: returns, exchange, refunds and cancellation. It becomes its own page on your store. About 100 characters or more earns the full 10 score points. Leave it empty to hide the page. Never promise what you will not do.' },
    { id: 't-shipping', group: 'tab-shipping', heading: 'Shipping Information', title: 'Shipping', body: 'Write how long delivery takes, what it costs and which areas you cover. It becomes its own page. About 100 characters or more earns the full 10 score points. Customers read this before they order.' },
    { id: 't-privacy', group: 'tab-privacy', heading: 'Privacy Policy', title: 'Privacy Policy', body: 'Optional. Explain how you handle a customer\u2019s phone number, address and order details. If you leave it empty, the page stays hidden.' },
    { id: 't-terms', group: 'tab-terms', heading: 'Terms & Conditions', title: 'Terms & Conditions', body: 'Optional. Your shop rules in plain words: payments, returns, what happens in a dispute. If you leave it empty, the page stays hidden.' },
    { id: 't-grievance', group: 'tab-grievance', heading: 'Grievance Officer', title: 'Grievance Officer (required)', body: 'This is the person customers contact when something goes wrong. Indian e-commerce rules require it. You must acknowledge a complaint within 48 hours and resolve it within one month. You can name yourself. A name and a valid email are needed before you can continue.' },
    { id: 't-faq', group: 'tab-faq', heading: 'FAQ', title: 'FAQ', body: 'Optional. Add the questions customers ask you again and again: delivery time, payment, returns. Each question and answer shows on your FAQ page, so you answer once instead of all day.' },
    { id: 't-seo', group: 'tab-seo', heading: 'SEO & Discoverability', title: 'Show up on Google', body: 'Search title: 30 to 60 characters, for example Handmade kurtis in Delhi | Your Store. Without one, a plain Shop Online title is used. Search description: 80 to 160 characters saying what you sell and where. It is the text under your name on Google. Keywords: words your customers would type to search. The title and description together add 15 points to your score.' },
  ],

  step8: [
    { id: 'rev-extra', group: 'reviews', text: 'Extra rating questions', title: 'Extra rating questions', body: 'Besides the overall stars, you can ask customers to rate up to 3 things that matter for what you sell, like Fragrance, Stitching or Freshness. Each one becomes its own star row in the review form. Tap an idea or type your own. The box on the right shows what customers will see.' },
  ],
};
