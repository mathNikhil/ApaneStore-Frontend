// First-time tips shown on screen. One list per page ("dashboard") or builder step ("step1".."step8").
// A tip points at something on the page with `target` (a CSS selector) or `text` (words on a button
// or heading). If the thing is not on the page (a different store type, say), that tip is skipped.
// Keep the words plain: these are read by shop owners, not developers.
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
    { text: 'Add Category', title: 'Start with a category', body: 'A category is a group, like Shoes or Cakes. Add one, then add products inside it.' },
    { text: 'Template', title: 'Many products? Use a file', body: 'Download the Template, fill it in Excel, then upload it. Careful: any product that is not in the file is removed from your store. To add more later, download your current products first and edit that file.' },
    { text: 'Categories &', title: 'Photos and prices', body: 'Open a product to set its name, photos, price and stock. Photos cannot come from the file, so add them here, up to 20 per product.' },
  ],
  step3: [
    { text: 'Delivery Settings', title: 'Delivery', body: 'Choose free delivery or a fixed charge. You can also set delivery areas with their own charge.' },
    { text: 'Tax Settings', title: 'GST', body: 'The GST rate is set on each product. Add your GST number here only if you charge GST.' },
  ],
  step4: [
    { text: 'Payment Methods', title: 'How customers pay you', body: 'Choose how customers can pay. The money goes straight to you. AapnaEstore does not hold it.' },
    { text: 'UPI Configuration', title: 'Your UPI ID', body: 'Type your UPI ID here so customers can pay by UPI.' },
    { text: 'PAYMENT GATEWAY', title: 'Card payments', body: 'Pick Cashfree, Razorpay or Stripe and type your keys on this screen only. Never send your keys to anyone. Test first, then switch to production.' },
  ],
  step5: [
    { text: 'Address Fields', title: 'What to ask at checkout', body: 'Pick the details a customer fills in when giving an address. Fewer fields means fewer people give up. Keep pincode if you deliver by area.' },
  ],
  step6: [
    { text: 'Order Status Flow', title: 'Order stages', body: 'These are the stages an order moves through. The defaults work for most shops.' },
    { text: 'Order Cancellation', title: 'Cancelling', body: 'Decide whether customers can cancel an order themselves.' },
  ],
  step7: [
    { text: 'Contact Us', title: 'Contact details', body: 'Add your phone, support email and shop address. New customers check this before they pay a new shop.' },
    { text: 'About Us', title: 'About your shop (required)', body: 'Write two or three honest lines about who you are. This is what builds trust.' },
  ],
  step8: [
    { text: 'Enable Returns', title: 'Returns', body: 'Turn returns on if you accept them, and set how many days customers have.' },
    { text: 'Customer Reviews', title: 'Reviews', body: 'Ask for a review a few days after delivery. Reviews help the next customer trust you.' },
    { target: '[data-tour="publish"]', title: 'Ready to go live?', body: 'Press Publish. You choose your store address and hosting, and pay for your plan. Then your store is online.' },
  ],
};
