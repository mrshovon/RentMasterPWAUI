// =============================================================================
// Bangla (বাংলা) translations. THE ENGLISH TEXT IS THE KEY — see lib/i18n.tsx.
//
// Anything missing here renders its English key verbatim, so this file can grow without ever
// breaking the UI. That also means a typo in a key is invisible: it silently falls back to
// English rather than erroring, so keys must match the source string EXACTLY (punctuation,
// capitalisation, and the — em dashes and ’ curly apostrophes used in the copy).
//
// Numbers stay in Western digits by decision — ৳16,500 not ৳১৬,৫০০ — so amounts, phone numbers
// and receipts read consistently. Only words are translated. Month names live in lib/format.ts.
//
// The super-admin console (app/admin/page.tsx) is intentionally NOT translated — it is an
// operator tool for us, not a screen a customer ever opens. The BUILDING-admin console used to
// be excluded on the same reasoning; that was wrong, because it renders DashboardShell and so
// offers a language toggle to a real customer. It is translated now.
// =============================================================================

export const bn: Record<string, string> = {
  // ---------------------------------------------------------------- legal / consent
  // The consent sentence is one key with {terms}/{privacy} placeholders, not three fragments —
  // Bangla orders the noun phrases differently and joined fragments read as nonsense there.
  "I agree to the {terms} and the {privacy}.": "আমি {terms} এবং {privacy} মেনে নিচ্ছি।",
  "Please accept the Terms and Privacy Policy.":
    "অনুগ্রহ করে শর্তাবলি ও গোপনীয়তা নীতি মেনে নিন।",
  "Terms & Conditions": "শর্তাবলি",
  "Privacy Policy": "গোপনীয়তা নীতি",
  Terms: "শর্তাবলি",
  Privacy: "গোপনীয়তা",
  Back: "ফিরে যান",

  // ---------------------------------------------------------------- login / signup
  "Property Management, Reimagined": "সম্পত্তি ব্যবস্থাপনা, নতুন রূপে",
  "Properties, tenants, billing and requests — one calm dashboard.":
    "সম্পত্তি, ভাড়াটিয়া, বিলিং ও অনুরোধ — একটি সহজ ড্যাশবোর্ডে।",
  "Track occupancy, generate rent invoices, resolve maintenance tickets and broadcast notices from a single, mobile-ready portal.":
    "একটি মোবাইল-বান্ধব পোর্টাল থেকে দখল অবস্থা দেখুন, ভাড়ার চালান তৈরি করুন, রক্ষণাবেক্ষণের অনুরোধ সমাধান করুন এবং নোটিশ পাঠান।",
  "Welcome back": "স্বাগতম",
  "Choose your access portal to continue.": "চালিয়ে যেতে আপনার পোর্টাল বেছে নিন।",
  Resident: "ভাড়াটিয়া",
  Owner: "মালিক",
  "Registered phone": "নিবন্ধিত ফোন নম্বর",
  Passcode: "পাসকোড",
  "Tip: your passcode was provided by your landlord.":
    "পরামর্শ: আপনার পাসকোড বাড়ির মালিক দিয়েছেন।",
  "Enter resident portal": "ভাড়াটিয়া পোর্টালে প্রবেশ করুন",
  Email: "ইমেইল",
  "Email or login ID": "ইমেইল বা লগইন আইডি",
  Password: "পাসওয়ার্ড",
  "Sign in": "সাইন ইন",
  "Forgot password?": "পাসওয়ার্ড ভুলে গেছেন?",
  "New here?": "নতুন এসেছেন?",
  "Create an owner account": "মালিক অ্যাকাউন্ট খুলুন",
  "Create your owner account": "আপনার মালিক অ্যাকাউন্ট খুলুন",
  "Start free — you can upgrade your plan anytime.":
    "বিনামূল্যে শুরু করুন — যেকোনো সময় প্ল্যান আপগ্রেড করতে পারবেন।",
  "Your name": "আপনার নাম",
  Phone: "ফোন",
  "At least 8 characters.": "কমপক্ষে ৮টি অক্ষর।",
  "Create account": "অ্যাকাউন্ট তৈরি করুন",
  "Enter your name.": "আপনার নাম লিখুন।",
  "Enter a valid email.": "একটি সঠিক ইমেইল দিন।",
  "Password must be at least 8 characters.": "পাসওয়ার্ড কমপক্ষে ৮টি অক্ষরের হতে হবে।",
  "Welcome to Bari360!": "Bari360-এ স্বাগতম!",
  "Reset your password": "পাসওয়ার্ড রিসেট করুন",
  "We'll email you a secure link to set a new password.":
    "নতুন পাসওয়ার্ড তৈরি করার জন্য আমরা আপনাকে একটি নিরাপদ লিংক ইমেইল করব।",
  "Account email": "অ্যাকাউন্টের ইমেইল",
  "Send reset link": "রিসেট লিংক পাঠান",
  // A building account signs in with a system-issued identifier that has no inbox, so the
  // self-service reset explains rather than promising a link.
  "Building accounts can't reset their own password.":
    "ভবনের অ্যাকাউন্ট নিজে থেকে পাসওয়ার্ড রিসেট করতে পারে না।",
  "Ask your building administrator to set a new one for you — or the platform administrator, if you run the building.":
    "আপনার ভবন প্রশাসককে নতুন একটি পাসওয়ার্ড সেট করে দিতে বলুন — আর ভবনটি যদি আপনি নিজেই পরিচালনা করেন, তাহলে প্ল্যাটফর্ম প্রশাসককে বলুন।",
  "Login ID": "লগইন আইডি",
  "This is what you sign in with. Your building administrator can reset your password.":
    "এটি দিয়েই আপনি সাইন ইন করেন। আপনার ভবন প্রশাসক আপনার পাসওয়ার্ড রিসেট করে দিতে পারবেন।",
  Done: "সম্পন্ন",
  "If an account exists for": "যদি এই ঠিকানায় কোনো অ্যাকাউন্ট থাকে —",
  ", a password reset link is on its way. Check your inbox (and spam folder).":
    " — তাহলে পাসওয়ার্ড রিসেট লিংক পাঠানো হয়েছে। আপনার ইনবক্স (ও স্প্যাম ফোল্ডার) দেখুন।",

  // ---------------------------------------------------------------- shell / chrome
  "Sign out": "সাইন আউট",
  More: "আরও",
  Close: "বন্ধ করুন",
  "Close menu": "মেনু বন্ধ করুন",
  "Light theme": "লাইট থিম",
  "Dark theme": "ডার্ক থিম",
  "Switch to light theme": "লাইট থিমে পরিবর্তন করুন",
  "Switch to dark theme": "ডার্ক থিমে পরিবর্তন করুন",
  "Switch to Bangla": "বাংলায় পরিবর্তন করুন",
  "Switch to English": "ইংরেজিতে পরিবর্তন করুন",
  "Resident Hub": "ভাড়াটিয়া কেন্দ্র",
  "Owner Console": "মালিক কনসোল",
  Loading: "লোড হচ্ছে",
  "Loading…": "লোড হচ্ছে…",
  Cancel: "বাতিল",
  Save: "সংরক্ষণ",
  Delete: "মুছে ফেলুন",
  Confirm: "নিশ্চিত করুন",
  Search: "খুঁজুন",
  Status: "অবস্থা",
  Remarks: "মন্তব্য",
  Total: "মোট",
  Month: "মাস",
  Amount: "পরিমাণ",
  Type: "ধরন",
  Notes: "নোট",
  Download: "ডাউনলোড",
  Upload: "আপলোড",
  Print: "প্রিন্ট",
  Receipt: "রসিদ",
  WhatsApp: "হোয়াটসঅ্যাপ",

  // ---------------------------------------------------------------- receipt modal
  "Rent receipt": "ভাড়ার রসিদ",
  "Share to WhatsApp, or save the receipt as an image.":
    "হোয়াটসঅ্যাপে পাঠান, বা রসিদটি ছবি হিসেবে সংরক্ষণ করুন।",
  "Share to WhatsApp, send as an image, or download / print.":
    "হোয়াটসঅ্যাপে পাঠান, ছবি হিসেবে পাঠান, বা ডাউনলোড / প্রিন্ট করুন।",
  "Save image": "ছবি সংরক্ষণ করুন",
  "Share image": "ছবি পাঠান",
  "Save & print": "সংরক্ষণ ও প্রিন্ট",
  "Share as HTML file instead": "বরং HTML ফাইল হিসেবে পাঠান",
  "No valid WhatsApp number on file for this tenant.":
    "এই ভাড়াটিয়ার কোনো সঠিক হোয়াটসঅ্যাপ নম্বর নেই।",
  "This tenant has no valid phone number for WhatsApp.":
    "এই ভাড়াটিয়ার হোয়াটসঅ্যাপের জন্য কোনো সঠিক ফোন নম্বর নেই।",
  "Receipt isn't ready yet — try again in a moment.":
    "রসিদ এখনো প্রস্তুত হয়নি — একটু পরে আবার চেষ্টা করুন।",
  "Could not turn the receipt into an image on this device.":
    "এই ডিভাইসে রসিদটিকে ছবিতে রূপান্তর করা যায়নি।",
  "Could not save the receipt to this device.":
    "এই ডিভাইসে রসিদটি সংরক্ষণ করা যায়নি।",
  "Could not download the receipt.": "রসিদ ডাউনলোড করা যায়নি।",
  "Could not share the receipt.": "রসিদ পাঠানো যায়নি।",
  "Could not generate the receipt image.": "রসিদের ছবি তৈরি করা যায়নি।",
  "Printing isn't available here — use Download instead.":
    "এখানে প্রিন্ট করা যায় না — বরং ডাউনলোড ব্যবহার করুন।",
  "Sharing isn't supported on this device — use Download or Print instead.":
    "এই ডিভাইসে শেয়ার করা যায় না — বরং ডাউনলোড বা প্রিন্ট ব্যবহার করুন।",

  // ---------------------------------------------------------------- nav labels
  Home: "হোম",
  Rent: "ভাড়া",
  Requests: "অনুরোধ",
  Notices: "নোটিশ",
  Documents: "কাগজপত্র",
  Settings: "সেটিংস",
  Overview: "সারসংক্ষেপ",
  Properties: "সম্পত্তি",
  Tenants: "ভাড়াটিয়া",
  Billing: "বিলিং",
  Reminders: "রিমাইন্ডার",
  Staff: "কর্মী",
  Accounts: "হিসাব",
  Plan: "প্ল্যান",
  Support: "সহায়তা",

  // ---------------------------------------------------------------- settings / profile
  "Your profile": "আপনার প্রোফাইল",
  "The name and number shown to your tenants.": "আপনার ভাড়াটিয়ারা যে নাম ও নম্বর দেখতে পান।",
  "Your details as your owner sees them.": "বাড়ির মালিক আপনার যে তথ্য দেখতে পান।",
  "Full name": "পুরো নাম",
  "Family members": "পরিবারের সদস্য",
  "How many people live in the unit.": "এই ইউনিটে কতজন থাকেন।",
  "Save profile": "প্রোফাইল সংরক্ষণ করুন",
  "Profile updated.": "প্রোফাইল হালনাগাদ হয়েছে।",
  "Name cannot be empty.": "নাম খালি রাখা যাবে না।",
  "This is the account you sign in with. Contact support to change it.":
    "এই অ্যাকাউন্ট দিয়ে আপনি সাইন ইন করেন। পরিবর্তনের জন্য সহায়তায় যোগাযোগ করুন।",
  "This is the number you sign in with. Ask your owner if it needs changing.":
    "এই নম্বর দিয়ে আপনি সাইন ইন করেন। পরিবর্তন করতে হলে বাড়ির মালিককে বলুন।",
  "Used on receipts and for tenants to reach you.":
    "রসিদে এবং ভাড়াটিয়াদের যোগাযোগের জন্য ব্যবহৃত হয়।",
  "App & notifications": "অ্যাপ ও নোটিফিকেশন",
  "Settings for this device only — they do not affect your other phones or browsers.":
    "শুধু এই ডিভাইসের জন্য প্রযোজ্য — আপনার অন্য ফোন বা ব্রাউজারে প্রভাব ফেলবে না।",
  "This browser cannot receive push notifications. Install the Android app or use Chrome to get rent, invoice and maintenance alerts.":
    "এই ব্রাউজারে পুশ নোটিফিকেশন আসে না। ভাড়া, চালান ও রক্ষণাবেক্ষণের খবর পেতে অ্যান্ড্রয়েড অ্যাপ ইনস্টল করুন বা ক্রোম ব্যবহার করুন।",
  "Notifications are blocked for this app. Re-enable them in your browser or system settings, then reload this page.":
    "এই অ্যাপের নোটিফিকেশন বন্ধ করা আছে। ব্রাউজার বা সিস্টেম সেটিংস থেকে চালু করে পেজটি রিলোড করুন।",
  "Android app — updates install from the in-app prompt.":
    "অ্যান্ড্রয়েড অ্যাপ — অ্যাপের ভেতরের বার্তা থেকে আপডেট ইনস্টল হয়।",
  "Web app": "ওয়েব অ্যাপ",
  "it updates automatically when you reload.": "রিলোড করলেই স্বয়ংক্রিয়ভাবে হালনাগাদ হয়।",
  "Notifications are on for this device.": "এই ডিভাইসে নোটিফিকেশন চালু আছে।",
  "Enable notifications": "নোটিফিকেশন চালু করুন",
  "Send test notification": "পরীক্ষামূলক নোটিফিকেশন পাঠান",
  "Check for updates": "আপডেট দেখুন",
  "Turn on notifications for invoices, payments and maintenance updates.":
    "চালান, পেমেন্ট ও রক্ষণাবেক্ষণের খবর পেতে নোটিফিকেশন চালু করুন।",
  "Notification sound": "নোটিফিকেশনের শব্দ",
  "Applies to all your devices, not just this one.":
    "আপনার সব ডিভাইসে প্রযোজ্য, শুধু এটিতে নয়।",
  "Play the Bari360 tone": "বাড়ি৩৬০-এর সুরটি বাজান",
  "Bari360 tone": "বাড়ি৩৬০ সুর",
  "Device tone": "ডিভাইসের সুর",
  "Silent": "নিঃশব্দ",
  "On the web the Bari360 tone plays while the app is open. When it is closed your browser uses its own sound. Install the Android app for the tone every time.":
    "ওয়েবে অ্যাপ খোলা থাকলে বাড়ি৩৬০-এর সুরটি বাজে। অ্যাপ বন্ধ থাকলে ব্রাউজার তার নিজের শব্দ ব্যবহার করে। সব সময় এই সুর পেতে অ্যান্ড্রয়েড অ্যাপ ইনস্টল করুন।",
  "Change password": "পাসওয়ার্ড পরিবর্তন",
  "Update the password you use to sign in.": "সাইন ইন করার পাসওয়ার্ড পরিবর্তন করুন।",
  "Current password": "বর্তমান পাসওয়ার্ড",
  "New password": "নতুন পাসওয়ার্ড",
  "Confirm new password": "নতুন পাসওয়ার্ড নিশ্চিত করুন",
  "Update password": "পাসওয়ার্ড হালনাগাদ করুন",
  "Password updated.": "পাসওয়ার্ড হালনাগাদ হয়েছে।",
  "Show password": "পাসওয়ার্ড দেখান",
  "Hide password": "পাসওয়ার্ড লুকান",
  "New passwords do not match.": "নতুন পাসওয়ার্ড দুটি মিলছে না।",
  "New password must be at least 8 characters.": "নতুন পাসওয়ার্ড কমপক্ষে ৮টি অক্ষরের হতে হবে।",
  "Your profile and this device's preferences.": "আপনার প্রোফাইল ও এই ডিভাইসের পছন্দসমূহ।",
  "System preferences for your account.": "আপনার অ্যাকাউন্টের সেটিংস।",

  // ---------------------------------------------------------------- maintenance gate
  "System under maintenance": "সিস্টেম রক্ষণাবেক্ষণে আছে",
  "Maintenance window": "রক্ষণাবেক্ষণের সময়",
  "Continue to sign in": "সাইন ইন করতে এগিয়ে যান",

  // ---------------------------------------------------------------- announcement popup
  "Got it": "বুঝেছি",

  // ---------------------------------------------------------------- tenant dashboard
  "Here's the current status of your suite.": "আপনার ইউনিটের বর্তমান অবস্থা এখানে।",
  "Amount due": "বকেয়া পরিমাণ",
  "Open requests": "চলমান অনুরোধ",
  "In progress": "চলমান",
  "From management": "ব্যবস্থাপনা থেকে",
  "All settled 🎉": "সব পরিশোধিত 🎉",
  "Latest notice": "সর্বশেষ নোটিশ",
  "No announcements right now.": "এই মুহূর্তে কোনো ঘোষণা নেই।",
  "Rent & ledger": "ভাড়া ও হিসাব",
  "Your complete billing history.": "আপনার সম্পূর্ণ বিলিং ইতিহাস।",
  "Total paid": "মোট পরিশোধিত",
  "No invoices yet": "এখনো কোনো চালান নেই",
  "Your rent invoices will appear here once your owner generates them.":
    "বাড়ির মালিক চালান তৈরি করলে সেগুলো এখানে দেখা যাবে।",
  "No requests filed": "কোনো অনুরোধ জমা দেওয়া হয়নি",
  "Report a maintenance issue and your owner will be notified.":
    "রক্ষণাবেক্ষণের সমস্যা জানান, বাড়ির মালিক জানতে পারবেন।",
  "Files your owner has shared with you — view or download.":
    "বাড়ির মালিক আপনার সাথে যে ফাইল শেয়ার করেছেন — দেখুন বা ডাউনলোড করুন।",
  "No documents yet": "এখনো কোনো কাগজপত্র নেই",
  "When your owner shares a deed, agreement or receipt, it will appear here.":
    "বাড়ির মালিক দলিল, চুক্তি বা রসিদ শেয়ার করলে তা এখানে দেখা যাবে।",
  "Charge breakdown": "খরচের বিবরণ",
  "Rent marked as sent — your owner has been notified.":
    "ভাড়া পাঠানো হিসেবে চিহ্নিত হয়েছে — বাড়ির মালিক জানতে পেরেছেন।",
  "Maintenance request submitted.": "রক্ষণাবেক্ষণের অনুরোধ জমা হয়েছে।",
  "We couldn't determine your unit yet — once you have a billing record you can file tickets.":
    "আপনার ইউনিট এখনো শনাক্ত করা যায়নি — বিলিং রেকর্ড হলে আপনি অনুরোধ জমা দিতে পারবেন।",
  "Loading your home…": "আপনার তথ্য লোড হচ্ছে…",
  "Fetching rent, requests & notices": "ভাড়া, অনুরোধ ও নোটিশ আনা হচ্ছে",
  "Service + Extra": "সার্ভিস + অতিরিক্ত",
  Payment: "পেমেন্ট",
  "New request": "নতুন অনুরোধ",
  Maintenance: "রক্ষণাবেক্ষণ",
  "Report issues and track their progress.": "সমস্যা জানান এবং অগ্রগতি দেখুন।",
  "Announcements from your property owner.": "বাড়ির মালিকের পক্ষ থেকে ঘোষণা।",
  "Inbox empty": "ইনবক্স খালি",
  "You'll see building updates and reminders here.":
    "ভবনের খবর ও রিমাইন্ডার এখানে দেখতে পাবেন।",

  // ---------------------------------------------------------------- notices
  // A notice's title/content is free text, so only the strings Bari360's OWN backend writes
  // can be translated — see lib/notice-i18n.ts. These must match the backend byte for byte:
  // 'Rent reminder' comes from rent-master-pwa/lib/reminders.ts, the other two from
  // rent-master-pwa/app/api/admin/billing/[id]/route.ts. An owner's typed prose is left as-is.
  "Rent reminder": "ভাড়ার রিমাইন্ডার",
  "Rent payment marked as sent": "ভাড়া পাঠানো হিসেবে চিহ্নিত",
  "{0} marked the rent for {1} (৳{2}) as sent. Please verify the payment and confirm receipt.":
    "{0} {1} মাসের ভাড়া (৳{2}) পাঠানো হিসেবে চিহ্নিত করেছেন। পেমেন্ট যাচাই করে প্রাপ্তি নিশ্চিত করুন।",
  "New notice": "নতুন নোটিশ",
  "No notices yet": "এখনো কোনো নোটিশ নেই",
  // Audience + sender badges on the owner's notice cards.
  "All tenants": "সব ভাড়াটিয়া",
  "One tenant": "একজন ভাড়াটিয়া",
  "All owners": "সব মালিক",
  "Payment update": "পেমেন্ট আপডেট",
  "Building notice": "ভবনের নোটিশ",
  "For you": "আপনার জন্য",
  System: "সিস্টেম",
  Tenant: "ভাড়াটিয়া",
  You: "আপনি",
  "Building admin": "ভবন প্রশাসক",

  // Screen-reader label on the crown marking a locked add-on in the nav.
  "Paid add-on": "পেইড অ্যাড-অন",
  "Your residence": "আপনার বাসস্থান",
  "Rent terms": "ভাড়ার শর্ত",
  "Your details": "আপনার তথ্য",
  "Owner contact": "মালিকের যোগাযোগ",
  "Monthly rent": "মাসিক ভাড়া",
  "Flat / Unit": "ফ্ল্যাট / ইউনিট",
  Address: "ঠিকানা",
  "Service charge": "সার্ভিস চার্জ",
  "Advance held": "জমা অগ্রিম",
  "Rent due": "ভাড়ার শেষ তারিখ",
  Name: "নাম",
  Number: "নম্বর",
  Household: "পরিবার",
  "Resident since": "বসবাস শুরু",
  "View charge breakdown": "খরচের বিবরণ দেখুন",
  "Download receipt": "রসিদ ডাউনলোড করুন",
  "Base rent": "মূল ভাড়া",
  "Extra charge": "অতিরিক্ত চার্জ",
  Discount: "ছাড়",
  "Total payable": "মোট প্রদেয়",
  "Rent revision history": "ভাড়া পরিবর্তনের ইতিহাস",
  "Every change to your rent, most recent first.":
    "আপনার ভাড়ার সব পরিবর্তন, সাম্প্রতিকটি আগে।",
  "Your property owner": "আপনার বাড়ির মালিক",
  Dismiss: "বন্ধ করুন",

  // ---------------------------------------------------------------- owner dashboard
  "Portfolio overview": "পোর্টফোলিও সারসংক্ষেপ",
  "A live snapshot of your properties, income and open work.":
    "আপনার সম্পত্তি, আয় ও চলমান কাজের সরাসরি চিত্র।",
  Property: "সম্পত্তি",
  "New invoice": "নতুন চালান",
  "Broadcast announcements to your tenants.": "আপনার ভাড়াটিয়াদের ঘোষণা পাঠান।",
  "Incident tickets reported across your portfolio.":
    "আপনার সব সম্পত্তি থেকে আসা সমস্যার অনুরোধ।",
  "Maintenance requests": "রক্ষণাবেক্ষণের অনুরোধ",
  "Rent reminders": "ভাড়ার রিমাইন্ডার",
  "Schedule reminders to your tenants — once or every month.":
    "ভাড়াটিয়াদের রিমাইন্ডার নির্ধারণ করুন — একবার বা প্রতি মাসে।",
  "Your plan": "আপনার প্ল্যান",
  "Manage your subscription, limits and renewals.":
    "আপনার সাবস্ক্রিপশন, সীমা ও নবায়ন পরিচালনা করুন।",
  "Tenant documents": "ভাড়াটিয়ার কাগজপত্র",
  "Document title": "কাগজের শিরোনাম",
  "Upload document": "কাগজ আপলোড করুন",
  "Existing documents": "বিদ্যমান কাগজপত্র",
  "Document uploaded.": "কাগজ আপলোড হয়েছে।",
  "Document deleted.": "কাগজ মুছে ফেলা হয়েছে।",
  "Delete document?": "কাগজ মুছে ফেলবেন?",
  "This permanently removes the document.": "এটি কাগজটি স্থায়ীভাবে মুছে ফেলবে।",
  "Update maintenance status": "রক্ষণাবেক্ষণের অবস্থা হালনাগাদ",
  "Shared with the tenant on their request.": "ভাড়াটিয়ার অনুরোধের সাথে দেখানো হবে।",
  "Save update": "হালনাগাদ সংরক্ষণ করুন",
  "Request updated.": "অনুরোধ হালনাগাদ হয়েছে।",
  Reported: "জানানো হয়েছে",
  Resolved: "সমাধান হয়েছে",
  "WhatsApp receipt message": "হোয়াটসঅ্যাপ রসিদ বার্তা",
  "Sent alongside a rent receipt when you share it to WhatsApp.":
    "হোয়াটসঅ্যাপে রসিদ পাঠানোর সময় এই বার্তাটি যাবে।",
  "Message template": "বার্তার নমুনা",
  "Save message": "বার্তা সংরক্ষণ করুন",
  "Message template saved.": "বার্তার নমুনা সংরক্ষিত হয়েছে।",
  "Rent reminder message": "ভাড়ার রিমাইন্ডার বার্তা",
  "The default message pre-filled when you create a new reminder.":
    "নতুন রিমাইন্ডার তৈরি করলে যে বার্তাটি আগে থেকে বসানো থাকবে।",
  "Reminder template": "রিমাইন্ডারের নমুনা",
  "Save reminder message": "রিমাইন্ডার বার্তা সংরক্ষণ করুন",
  "Reminder template saved.": "রিমাইন্ডারের নমুনা সংরক্ষিত হয়েছে।",
  "Vacate property?": "সম্পত্তি খালি করবেন?",
  Vacate: "খালি করুন",
  "Loading your portfolio…": "আপনার পোর্টফোলিও লোড হচ্ছে…",
  "Syncing properties, tenants & ledgers": "সম্পত্তি, ভাড়াটিয়া ও হিসাব মেলানো হচ্ছে",
  "Loading your plan…": "আপনার প্ল্যান লোড হচ্ছে…",
  "Fetching your subscription details.": "আপনার সাবস্ক্রিপশনের তথ্য আনা হচ্ছে।",
  "Every unit in your real-estate inventory.": "আপনার তালিকার প্রতিটি ইউনিট।",
  "Add a new unit to your inventory.": "আপনার তালিকায় নতুন ইউনিট যোগ করুন।",
  "Edit property": "সম্পত্তি সম্পাদনা",
  "Edit tenant": "ভাড়াটিয়া সম্পাদনা",
  "Flat / Unit no.": "ফ্ল্যাট / ইউনিট নম্বর",
  "Billing ledger": "বিলিং হিসাব",
  "Generate rent invoices and track payment status.":
    "ভাড়ার চালান তৈরি করুন এবং পেমেন্টের অবস্থা দেখুন।",
  "Create invoice": "চালান তৈরি করুন",
  "Create your first rent invoice for a tenant.":
    "কোনো ভাড়াটিয়ার জন্য প্রথম চালান তৈরি করুন।",
  "Generate a monthly rent invoice for a tenant.":
    "ভাড়াটিয়ার জন্য মাসিক ভাড়ার চালান তৈরি করুন।",
  "Billing month": "বিলিং মাস",
  "Extra charge (৳)": "অতিরিক্ত চার্জ (৳)",
  "Discount (৳)": "ছাড় (৳)",
  "Advance / deposit (৳)": "অগ্রিম / জামানত (৳)",
  "Amount (৳)": "পরিমাণ (৳)",
  "Appears on the receipt — e.g. explain an extra charge.":
    "রসিদে দেখা যাবে — যেমন অতিরিক্ত চার্জের কারণ।",
  Invoices: "চালান",
  "Broadcast notice": "নোটিশ পাঠান",
  "Broadcast rent reminders, maintenance windows or building updates.":
    "ভাড়ার রিমাইন্ডার, রক্ষণাবেক্ষণের সময় বা ভবনের খবর পাঠান।",
  Audience: "প্রাপক",
  Message: "বার্তা",
  "Create a reminder to nudge tenants about rent — pick tenants, write a message, set a date.":
    "ভাড়ার কথা মনে করিয়ে দিতে রিমাইন্ডার তৈরি করুন — ভাড়াটিয়া বাছুন, বার্তা লিখুন, তারিখ দিন।",
  "Day of month (1–31)": "মাসের তারিখ (১–৩১)",
  "Manage the people who work on your properties.":
    "আপনার সম্পত্তিতে যারা কাজ করেন তাদের পরিচালনা করুন।",
  "Add the people who work on your properties — record their salary, and log each payment as you make it.":
    "আপনার সম্পত্তিতে যারা কাজ করেন তাদের যোগ করুন — বেতন লিখুন এবং প্রতিটি পেমেন্ট রেকর্ড করুন।",
  "Active staff": "সক্রিয় কর্মী",
  "Log a salary payment": "বেতন পেমেন্ট রেকর্ড করুন",
  "Joining date": "যোগদানের তারিখ",
  "Add a cash, bank or mobile-money account to start tracking your income and expenses.":
    "আয়-ব্যয় হিসাব রাখতে নগদ, ব্যাংক বা মোবাইল ব্যাংকিং অ্যাকাউন্ট যোগ করুন।",
  Account: "অ্যাকাউন্ট",
  Category: "শ্রেণি",
  "Custom category": "নিজস্ব শ্রেণি",
  Description: "বিবরণ",
  Date: "তারিখ",
  From: "থেকে",
  Method: "মাধ্যম",
  Collected: "আদায়",
  "Complete your payment": "আপনার পেমেন্ট সম্পন্ন করুন",
  "bKash transaction id": "বিকাশ ট্রানজেকশন আইডি",
  "Mobile number you paid from": "যে নম্বর থেকে পেমেন্ট করেছেন",
  "Contact us": "যোগাযোগ করুন",
  "A secure login passcode is generated and shown to you once — share it with the tenant.":
    "একটি নিরাপদ লগইন পাসকোড তৈরি হবে এবং একবারই দেখানো হবে — সেটি ভাড়াটিয়াকে দিন।",
  "Add a tenant to a property. A temporary passcode (last 4 phone digits) is generated automatically.":
    "কোনো সম্পত্তিতে ভাড়াটিয়া যোগ করুন। একটি অস্থায়ী পাসকোড (ফোনের শেষ ৪ সংখ্যা) স্বয়ংক্রিয়ভাবে তৈরি হবে।",
  "Generate a new login passcode": "নতুন লগইন পাসকোড তৈরি করুন",
  "Attached to every rent receipt you issue.": "আপনার প্রতিটি ভাড়ার রসিদে যুক্ত হবে।",
  "JPG, PNG or WebP.": "JPG, PNG বা WebP।",
  File: "ফাইল",
  Edit: "সম্পাদনা",

  // Rendered by every Field that isn't marked required — lowercase, as an aside.
  optional: "ঐচ্ছিক",

  // ---------------------------------------------------------------- statuses
  paid: "পরিশোধিত",
  unpaid: "অপরিশোধিত",
  partial: "আংশিক পরিশোধিত",
  sent: "পাঠানো হয়েছে",
  low: "কম",
  medium: "মাঝারি",
  high: "বেশি",
  urgent: "জরুরি",
  // ---------------------------------------------------------------- 2026-08-10 completion sweep
  // Everything below closed the gap that made the app still read half-English after switching to
  // বাংলা: raw JSX text, <option> labels, placeholders, button captions and toast messages that
  // never reached t(), plus the printable receipt. scripts/check-i18n.mjs now fails if any of it
  // comes back.

  // ---- brand (deliberately NOT translated — it is a name) ----
  Bari360: "Bari360",
  "Bari360 — Property Management": "Bari360 — সম্পত্তি ব্যবস্থাপনা",

  // ---- generic actions and states ----
  "Save changes": "পরিবর্তন সংরক্ষণ করুন",
  "Try again": "আবার চেষ্টা করুন",
  Retry: "আবার চেষ্টা",
  Reset: "রিসেট",
  "Not now": "এখন নয়",
  "Cancel it": "বাতিল করুন",
  Open: "খোলা",
  Current: "বর্তমান",
  Active: "সক্রিয়",
  Disabled: "নিষ্ক্রিয়",
  Unassigned: "অনির্ধারিত",
  Unpaid: "বকেয়া",
  Paid: "পরিশোধিত",
  "Partly paid": "আংশিক পরিশোধিত",
  // The "X of Y" line under a partly-paid invoice, on the tenant ledger.
  "{0} paid": "{0} পরিশোধিত",
  // Under a settled invoice on the owner billing list: "on <date>".
  "on {0}": "{0} তারিখে",
  // Under a partly-paid one: "<paid> of <total>".
  "{0} of {1}": "{1} এর মধ্যে {0}",
  View: "দেখুন",
  Sent: "পাঠানো হয়েছে",
  Other: "অন্যান্য",
  Custom: "কাস্টম",
  "Custom…": "কাস্টম…",
  "Select…": "নির্বাচন করুন…",
  "No matches": "কোনো মিল নেই",
  "Clear search": "খোঁজা মুছুন",
  Title: "শিরোনাম",
  Subject: "বিষয়",
  Note: "নোট",
  Photo: "ছবি",
  Role: "পদ",
  To: "যাকে",
  Pay: "পরিশোধ",
  Payments: "পরিশোধসমূহ",
  Repeat: "পুনরাবৃত্তি",
  Priority: "অগ্রাধিকার",
  Actions: "কার্যক্রম",
  Extras: "অতিরিক্ত",
  "Mark as": "চিহ্নিত করুন",
  "Due day": "নির্ধারিত দিন",
  "Tenant / Month": "ভাড়াটিয়া / মাস",
  "Back to sign in": "সাইন ইনে ফিরুন",
  "Something went wrong": "কিছু একটা ভুল হয়েছে",
  "This screen ran into an unexpected problem. Your data is safe — try again, and if it keeps happening, share the reference below with support.":
    "এই পাতায় অপ্রত্যাশিত সমস্যা হয়েছে। আপনার তথ্য নিরাপদ আছে — আবার চেষ্টা করুন; বারবার হলে নিচের রেফারেন্সটি সহায়তা কেন্দ্রে জানান।",

  // ---- priorities and severities ----
  Low: "কম",
  Medium: "মাঝারি",
  High: "বেশি",
  Urgent: "জরুরি",
  "Low — standard wear": "কম — স্বাভাবিক ক্ষয়",
  "Medium — needs attention": "মাঝারি — নজর দেওয়া দরকার",
  "High — damaging": "বেশি — ক্ষতি হচ্ছে",
  "Urgent — critical failure": "জরুরি — মারাত্মক সমস্যা",
  Technical: "কারিগরি",
  "Feature request": "নতুন সুবিধার অনুরোধ",

  // ---- properties ----
  "Add property": "সম্পত্তি যোগ করুন",
  "Save property": "সম্পত্তি সংরক্ষণ করুন",
  "Register property": "সম্পত্তি নিবন্ধন করুন",
  "Property name": "সম্পত্তির নাম",
  "Property added.": "সম্পত্তি যোগ হয়েছে।",
  "Property updated.": "সম্পত্তি হালনাগাদ হয়েছে।",
  "No properties yet": "এখনো কোনো সম্পত্তি নেই",
  "No properties yet.": "এখনো কোনো সম্পত্তি নেই।",
  "Register your first unit to start onboarding tenants and billing rent.":
    "ভাড়াটিয়া যুক্ত করা ও ভাড়ার বিল শুরু করতে প্রথম ইউনিটটি নিবন্ধন করুন।",
  "Update this unit's details.": "এই ইউনিটের তথ্য হালনাগাদ করুন।",
  "Search by name, address or flat…": "নাম, ঠিকানা বা ফ্ল্যাট দিয়ে খুঁজুন…",
  "e.g. Grand Crimson Palace": "যেমন: গ্র্যান্ড ক্রিমসন প্যালেস",
  "e.g. 12 Gulshan Ave, Dhaka": "যেমন: ১২ গুলশান এভিনিউ, ঢাকা",
  "Name on receipts": "রসিদে যে নাম থাকবে",
  "Printed at the top of this property's receipts. Leave blank to use your account name.":
    "এই সম্পত্তির রসিদের উপরে ছাপা হবে। ফাঁকা রাখলে আপনার অ্যাকাউন্টের নাম ব্যবহার হবে।",
  Occupancy: "দখল অবস্থা",
  "Occupancy history": "দখলের ইতিহাস",

  // ---- tenants ----
  "Onboard tenant": "ভাড়াটিয়া যুক্ত করুন",
  "Onboard & generate passcode": "যুক্ত করুন ও পাসকোড তৈরি করুন",
  "Onboarded residents and their access credentials.": "যুক্ত ভাড়াটিয়া ও তাদের প্রবেশের তথ্য।",
  "Tenant onboarded.": "ভাড়াটিয়া যুক্ত হয়েছে।",
  "Tenant updated.": "ভাড়াটিয়ার তথ্য হালনাগাদ হয়েছে।",
  "No tenants onboarded": "কোনো ভাড়াটিয়া যুক্ত করা হয়নি",
  "No tenants yet.": "এখনো কোনো ভাড়াটিয়া নেই।",
  "Active residents": "সক্রিয় ভাড়াটিয়া",
  "Search by name, phone or property…": "নাম, ফোন বা সম্পত্তি দিয়ে খুঁজুন…",
  "Select tenant…": "ভাড়াটিয়া নির্বাচন করুন…",
  "Select a property…": "সম্পত্তি নির্বাচন করুন…",
  "— Unassigned —": "— অনির্ধারিত —",
  "Move the tenant to another unit, or leave them unassigned.":
    "ভাড়াটিয়াকে অন্য ইউনিটে সরান, অথবা অনির্ধারিত রাখুন।",
  "Update resident details, move the tenant, or revise rent.":
    "ভাড়াটিয়ার তথ্য হালনাগাদ করুন, ইউনিট বদলান, বা ভাড়া সংশোধন করুন।",
  "Rented since": "ভাড়া নিয়েছেন",
  "Rent due day": "ভাড়ার নির্ধারিত দিন",
  "Monthly rent (৳)": "মাসিক ভাড়া (৳)",
  "Rent (৳)": "ভাড়া (৳)",
  "The agreed figure. Payments are logged separately.": "সম্মত অঙ্ক। পরিশোধ আলাদাভাবে লেখা হয়।",
  "Monthly rent roll": "মাসিক ভাড়ার হিসাব",
  "Expected per month": "প্রতি মাসে প্রত্যাশিত",
  "Current rent": "বর্তমান ভাড়া",
  "No rent revisions yet — your rent has stayed the same since you moved in.":
    "এখনো ভাড়া পরিবর্তন হয়নি — ওঠার পর থেকে আপনার ভাড়া একই আছে।",
  "Tenant login passcode": "ভাড়াটিয়ার প্রবেশ পাসকোড",
  "Reset passcode": "পাসকোড রিসেট করুন",
  "Reset passcode?": "পাসকোড রিসেট করবেন?",
  "Passcode reset.": "পাসকোড রিসেট হয়েছে।",
  "Passcode copied.": "পাসকোড কপি হয়েছে।",
  "Number copied.": "নম্বর কপি হয়েছে।",
  "National ID (NID)": "জাতীয় পরিচয়পত্র (এনআইডি)",
  "National ID number": "জাতীয় পরিচয়পত্র নম্বর",
  "NID number": "এনআইডি নম্বর",
  "NID document": "এনআইডি কাগজ",
  "Stored encrypted. Visible only to you.": "এনক্রিপ্ট করে রাখা হয়। শুধু আপনি দেখতে পাবেন।",
  "Shovon Rahman": "শোভন রহমান",
  "Jane Landlord": "রহিম উদ্দিন",

  // ---- billing and receipts ----
  "Generate invoice": "চালান তৈরি করুন",
  "Invoice created.": "চালান তৈরি হয়েছে।",
  "Invoice total": "চালানের মোট",
  "Already paid": "ইতিমধ্যে পরিশোধিত",
  Balance: "অবশিষ্ট",
  "Balance due": "বকেয়া",
  Outstanding: "বকেয়া",
  "Paid this month": "এই মাসে পরিশোধিত",
  "Paid on": "পরিশোধের তারিখ",
  "Record payment": "পরিশোধ লিখুন",
  "Record what was received and when — a part payment is fine.":
    "কত এবং কবে পাওয়া গেছে লিখুন — আংশিক পরিশোধও চলবে।",
  "Payment received": "পরিশোধ পাওয়া গেছে",
  "Payment history": "পরিশোধের ইতিহাস",
  "Payment deleted.": "পরিশোধ মুছে ফেলা হয়েছে।",
  "Delete payment?": "পরিশোধ মুছবেন?",
  "Delete payments": "পরিশোধ মুছুন",
  "Payments you record for this invoice will appear here.":
    "এই চালানের বিপরীতে লেখা পরিশোধ এখানে দেখা যাবে।",
  "No payments yet": "এখনো কোনো পরিশোধ নেই",
  "Mark as unpaid?": "বকেয়া হিসেবে চিহ্নিত করবেন?",
  "Awaiting owner confirmation": "মালিকের নিশ্চিতকরণের অপেক্ষায়",
  "Your owner will be notified immediately.": "আপনার বাড়িওয়ালাকে সঙ্গে সঙ্গে জানানো হবে।",
  "Search by tenant, month or status…": "ভাড়াটিয়া, মাস বা অবস্থা দিয়ে খুঁজুন…",
  "Receipt & share": "রসিদ ও শেয়ার",
  "Rent Receipt": "ভাড়ার রসিদ",
  "Owner Copy": "মালিকের কপি",
  "Tenant Copy": "ভাড়াটিয়ার কপি",
  "Share tenant copy": "ভাড়াটিয়ার কপি শেয়ার করুন",
  "Settled — this invoice is locked": "পরিশোধিত — এই চালানটি লক করা",
  "This invoice is settled — payments can no longer be changed.":
    "এই চালানটি পরিশোধিত — পেমেন্ট আর পরিবর্তন করা যাবে না।",
  "Message copied — long-press to paste it as the caption in WhatsApp.":
    "বার্তা কপি হয়েছে — WhatsApp-এ ক্যাপশন হিসেবে পেস্ট করতে চেপে ধরুন।",
  "Hello {tenant}, please find your rent receipt for {month}. Amount: {amount} ({status}).":
    "প্রিয় {tenant}, {month} মাসের ভাড়ার রসিদ পাঠানো হলো। পরিমাণ: {amount} ({status})।",
  "Leave blank to use a sensible default. Placeholders are filled in per receipt.":
    "ফাঁকা রাখলে একটি সাধারণ বার্তা ব্যবহার হবে। প্রতিটি রসিদে প্লেসহোল্ডারগুলো বসে যাবে।",

  // ---- service charge ----
  "Service charge (৳)": "সার্ভিস চার্জ (৳)",
  "Service charge breakdown": "সার্ভিস চার্জের বিবরণ",
  "Service charges saved.": "সার্ভিস চার্জ সংরক্ষিত হয়েছে।",
  "Total service charge": "মোট সার্ভিস চার্জ",
  "Save breakdown": "বিবরণ সংরক্ষণ করুন",
  "View service charge breakdown": "সার্ভিস চার্জের বিবরণ দেখুন",
  "What your monthly service charge covers.": "আপনার মাসিক সার্ভিস চার্জে যা যা অন্তর্ভুক্ত।",
  "Loading breakdown…": "বিবরণ আসছে…",
  Caretaker: "কেয়ারটেকার",
  "Security guard": "নিরাপত্তা প্রহরী",
  "Lift maintenance": "লিফট রক্ষণাবেক্ষণ",
  Water: "পানি",
  "Common electricity": "সাধারণ বিদ্যুৎ",
  "Common gas": "সাধারণ গ্যাস",
  "Dust collectors": "ময়লা সংগ্রহ",

  // ---- maintenance and support ----
  "Recent maintenance": "সাম্প্রতিক রক্ষণাবেক্ষণ",
  "No maintenance reported. 🎉": "কোনো রক্ষণাবেক্ষণের অভিযোগ নেই। 🎉",
  "No maintenance tickets": "কোনো রক্ষণাবেক্ষণ অনুরোধ নেই",
  "When tenants report issues, they'll appear here.": "ভাড়াটিয়ারা সমস্যা জানালে সেগুলো এখানে দেখা যাবে।",
  "Report an issue": "সমস্যা জানান",
  "Issue title": "সমস্যার শিরোনাম",
  "Describe the issue in detail…": "সমস্যাটি বিস্তারিত লিখুন…",
  "Describe the problem in detail…": "সমস্যাটি বিস্তারিত লিখুন…",
  "e.g. Washroom pipe leakage": "যেমন: বাথরুমের পাইপ লিক করছে",
  "e.g. Water supply maintenance": "যেমন: পানি সরবরাহের কাজ",
  "e.g. Plumber scheduled for Friday; parts ordered.":
    "যেমন: শুক্রবার প্লাম্বার আসবে; যন্ত্রাংশ অর্ডার করা হয়েছে।",
  "Photos of the issue": "সমস্যার ছবি",
  "Attach one or more images (max 8MB each).": "এক বা একাধিক ছবি যুক্ত করুন (প্রতিটি সর্বোচ্চ 8MB)।",
  Screenshots: "স্ক্রিনশট",
  "Owner note:": "মালিকের নোট:",
  "Owner update:": "মালিকের হালনাগাদ:",
  "Raise a ticket": "টিকিট খুলুন",
  "Raise an issue or a question with the Bari360 admin team.":
    "Bari360 প্রশাসনের কাছে কোনো সমস্যা বা প্রশ্ন জানান।",
  "Stuck on something? Raise a ticket and an admin will pick it up.":
    "কোথাও আটকে গেছেন? টিকিট খুলুন, একজন প্রশাসক দেখবেন।",
  "Ticket raised — an admin will pick it up.": "টিকিট খোলা হয়েছে — একজন প্রশাসক দেখবেন।",
  "The Bari360 admin team will be notified.": "Bari360 প্রশাসনকে জানানো হবে।",
  "No support tickets": "কোনো সহায়তা টিকিট নেই",
  "e.g. Locked out after renewing my plan": "যেমন: প্ল্যান নবায়নের পর ঢুকতে পারছি না",

  // ---- notices and reminders ----
  "Send an announcement to your tenants.": "আপনার ভাড়াটিয়াদের একটি ঘোষণা পাঠান।",
  "Write your announcement…": "আপনার ঘোষণা লিখুন…",
  "Notice sent.": "নোটিশ পাঠানো হয়েছে।",
  Recipients: "প্রাপক",
  "A specific tenant": "নির্দিষ্ট একজন ভাড়াটিয়া",
  "Select at least one tenant (or choose All tenants).":
    "অন্তত একজন ভাড়াটিয়া নির্বাচন করুন (অথবা সব ভাড়াটিয়া বেছে নিন)।",
  "Please add a message.": "একটি বার্তা লিখুন।",
  "Write a message.": "একটি বার্তা লিখুন।",
  "New reminder": "নতুন রিমাইন্ডার",
  "New rent reminder": "নতুন ভাড়ার রিমাইন্ডার",
  "Pick tenants, write the message, and choose when it goes out.":
    "ভাড়াটিয়া বাছুন, বার্তা লিখুন, আর কখন যাবে তা ঠিক করুন।",
  "Write the reminder…": "রিমাইন্ডারটি লিখুন…",
  "Send now": "এখনই পাঠান",
  "One-time": "একবার",
  "Every month on this day": "প্রতি মাসের এই দিনে",
  "No reminders yet": "এখনো কোনো রিমাইন্ডার নেই",
  "Reminder deleted.": "রিমাইন্ডার মুছে ফেলা হয়েছে।",
  "Delete reminder?": "রিমাইন্ডার মুছবেন?",
  "Cancel reminder?": "রিমাইন্ডার বাতিল করবেন?",
  "It won't be sent.": "এটি আর পাঠানো হবে না।",
  "Hello {tenant}, your rent of {amount} for {month} is due. Please pay by the {due_date}.":
    "প্রিয় {tenant}, {month} মাসের {amount} ভাড়া বাকি আছে। অনুগ্রহ করে {due_date} তারিখের মধ্যে পরিশোধ করুন।",
  "Leave blank to use a sensible default. Placeholders are filled in per tenant at send time.":
    "ফাঁকা রাখলে একটি সাধারণ বার্তা ব্যবহার হবে। পাঠানোর সময় প্রতিটি ভাড়াটিয়ার জন্য প্লেসহোল্ডার বসে যাবে।",

  // ---- documents ----
  Deed: "দলিল",
  Agreement: "চুক্তিপত্র",
  "e.g. Property deed": "যেমন: সম্পত্তির দলিল",
  "No documents yet for this tenant.": "এই ভাড়াটিয়ার এখনো কোনো কাগজ নেই।",
  "PDF or image, up to 8MB.": "PDF বা ছবি, সর্বোচ্চ 8MB।",
  "Please choose a PDF or an image.": "একটি PDF বা ছবি বেছে নিন।",
  "Please choose an image (a transparent PNG works best).":
    "একটি ছবি বেছে নিন (স্বচ্ছ PNG সবচেয়ে ভালো)।",
  "Image must be under 8MB.": "ছবিটি 8MB-এর কম হতে হবে।",

  // ---- signature ----
  "Your signature": "আপনার স্বাক্ষর",
  "Save signature": "স্বাক্ষর সংরক্ষণ করুন",
  "Signature saved.": "স্বাক্ষর সংরক্ষিত হয়েছে।",
  "Transparent PNG recommended": "স্বচ্ছ PNG দেওয়াই ভালো",
  // components/signature-card.tsx — the upload card.
  "Authorised signature": "অনুমোদিত স্বাক্ষর",
  Signature: "স্বাক্ষর",
  "Upload signature image": "স্বাক্ষরের ছবি আপলোড করুন",
  "Replace signature image": "স্বাক্ষরের ছবি বদলান",
  "Uploading…": "আপলোড হচ্ছে…",
  // components/signature-pad.tsx — draw it instead of uploading a scan.
  // ⚠️ check-i18n CANNOT SEE the first three: the tab labels and the save caption reach t() as
  // variables (`t(label)`, and a Button child bound to a prop), which the scanner has no way to
  // resolve. They are listed here by hand, and a rename in either component has to be repeated
  // here or the control silently goes back to English.
  Draw: "আঁকুন",
  // Upload is already defined at the top of the file (the shared action label) — do not re-add it.
  "Replace signature": "স্বাক্ষর বদলান",
  Undo: "আগেরটায় ফিরুন",
  Clear: "মুছে ফেলুন",
  "Sign above the line": "রেখার উপরে স্বাক্ষর করুন",
  "Use your finger, a stylus or the mouse. Your signature is saved as a transparent image.":
    "আঙুল, স্টাইলাস বা মাউস দিয়ে স্বাক্ষর করুন। স্বাক্ষরটি স্বচ্ছ ছবি হিসেবে সংরক্ষিত হবে।",

  // ---- Whole Building: the PRINTED documents (lib/building-print.ts) + print modal ----
  // These leave the app and land in an owner's hands on paper, so the language must not revert
  // to English the way it once did on receipts.
  "Income & Expense Statement": "আয় ও ব্যয়ের বিবরণী",
  "Service Charge Statement": "সার্ভিস চার্জ বিবরণী",
  "Authorised Signature": "অনুমোদিত স্বাক্ষর",
  "Generated on": "তৈরির তারিখ",
  "Issued": "ইস্যুর তারিখ",
  "Period": "সময়কাল",
  "Surplus": "উদ্বৃত্ত",
  "Deficit": "ঘাটতি",
  "Flat": "ফ্ল্যাট",
  "Nothing recorded in this period.": "এই সময়ে কোনো লেনদেন রেকর্ড হয়নি।",
  "No invoices have been issued yet.": "এখনও কোনো ইনভয়েস দেওয়া হয়নি।",
  "Balance shown is the amount outstanding after each month's invoice.": "প্রতিটি মাসের ইনভয়েসের পর অবশিষ্ট বকেয়া এখানে দেখানো হয়েছে।",
  "Your browser's print dialog can also save this as a PDF.": "আপনার ব্রাউজারের প্রিন্ট উইন্ডো থেকে এটি PDF হিসেবেও সংরক্ষণ করা যাবে।",
  "Saved to": "সংরক্ষণ করা হয়েছে",
  "The document isn't ready yet — try again in a moment.": "ডকুমেন্টটি এখনও প্রস্তুত নয় — একটু পরে আবার চেষ্টা করুন।",
  "Could not turn the document into an image on this device.": "এই ডিভাইসে ডকুমেন্টটিকে ছবিতে রূপান্তর করা যায়নি।",

  // ---- Whole Building: the PLAN invoice & payment receipt (lib/building-print.ts) ----
  // Bari360's own bill to a building, and the receipt for what it paid. Unlike the documents
  // above these come FROM us, not from the building — but they still land on paper in a
  // building committee's file, so they translate like everything else here.
  "Plan Invoice": "প্ল্যান চালান",
  "Payment Receipt": "পেমেন্ট রসিদ",
  "Billed to": "বিল প্রাপক",
  "Received from": "যার কাছ থেকে প্রাপ্ত",
  "Due by": "পরিশোধের শেষ তারিখ",
  "Subtotal": "উপমোট",
  "Payment date": "পেমেন্টের তারিখ",
  "Amount received": "প্রাপ্ত পরিমাণ",
  "Against invoice": "যে চালানের বিপরীতে",
  "Reference": "রেফারেন্স",
  "No lines on this invoice.": "এই চালানে কোনো খাত নেই।",

  // ---- Whole Building: the flat owner's service-charge tab (components/service-charge-tab.tsx) ----
  // Read-only on purpose — the building administrator issues these and records the money.
  "Service charge invoice": "সার্ভিস চার্জ ইনভয়েস",
  "What your building bills you each month, and what has been received.": "আপনার ভবন প্রতি মাসে আপনার কাছে যা দাবি করে এবং যা জমা পড়েছে।",
  "Your building administrator issues these invoices and records the payments.": "আপনার ভবন প্রশাসক এই ইনভয়েসগুলো তৈরি করেন এবং পেমেন্ট রেকর্ড করেন।",
  "No service charge invoices yet": "এখনও কোনো সার্ভিস চার্জ ইনভয়েস নেই",
  "Your building administrator has not issued one to you.": "আপনার ভবন প্রশাসক এখনও আপনাকে কোনো ইনভয়েস দেননি।",
  "Nothing received against this invoice yet.": "এই ইনভয়েসের বিপরীতে এখনও কিছু জমা পড়েনি।",
  "Billed": "দাবিকৃত",
  "Received": "জমা",
  "Due": "বকেয়া",
  "Payable": "প্রদেয়",
  "Still due": "এখনও বকেয়া",
  "Details": "বিস্তারিত",
  "Invoice": "ইনভয়েস",
  // The owner's own printable copies — the same two documents their building administrator
  // issues, so the wording matches the printed headings above.
  "Print statement": "বিবরণী প্রিন্ট করুন",
  "Service charge receipt": "সার্ভিস চার্জ রসিদ",
  "Service charge statement": "সার্ভিস চার্জ বিবরণী",
  "Every month you have been billed, and the balance after each.": "প্রতি মাসের দাবি এবং প্রতিটির পরে অবশিষ্ট বকেয়া।",
  "Your building details are still loading — try again in a moment.": "আপনার ভবনের তথ্য এখনও লোড হচ্ছে — একটু পরে আবার চেষ্টা করুন।",

  // ---- plan and payment ----
  // Whole Building: what a flat owner sees instead of a price list, because their building
  // administrator is the billing party.
  "This account is covered by your building's plan.": "এই অ্যাকাউন্টটি আপনার ভবনের প্ল্যানের আওতাভুক্ত।",
  "Your building administrator manages and pays for this plan.": "আপনার ভবন প্রশাসক এই প্ল্যানটি পরিচালনা করেন এবং এর খরচ বহন করেন।",
  "Your flat": "আপনার ফ্ল্যাট",
  "There is nothing to pay and nothing to renew here. To change what your account can do, speak to your building administrator.": "এখানে কোনো পেমেন্ট বা নবায়নের প্রয়োজন নেই। আপনার অ্যাকাউন্টের সুবিধা পরিবর্তন করতে ভবন প্রশাসকের সঙ্গে যোগাযোগ করুন।",
  "Available plans": "সম্ভাব্য প্ল্যান",

  // ---- found when the checker learned to see past a single line ----
  "· Closed {0}": "· বন্ধ {0}",
  "· Raised {0}": "· জমা {0}",
  "{0} of {1} paid": "{1}-এর মধ্যে {0} পরিশোধিত",
  "{0} still due": "{0} এখনো বাকি",
  "Admin response": "প্রশাসকের উত্তর",
  "Attachment preview": "সংযুক্তির প্রিভিউ",
  "Choose a file": "একটি ফাইল বেছে নিন",
  "Confirm password": "পাসওয়ার্ড নিশ্চিত করুন",
  Confirmed: "নিশ্চিত হয়েছে",
  "Due {0}": "শেষ তারিখ {0}",
  "Extra {0}": "অতিরিক্ত {0}",
  Filter: "ফিল্টার",
  "From: {0}": "শুরু: {0}",
  "Joined {0}": "যোগদান {0}",
  "Keep a record of every caretaker, guard and cleaner you employ — their salary, the property they cover, and every payment you make them.":
    "আপনার প্রতিটি কেয়ারটেকার, নিরাপত্তারক্ষী ও পরিচ্ছন্নতাকর্মীর হিসাব রাখুন — তাদের বেতন, তারা যে সম্পত্তি দেখাশোনা করেন, এবং আপনার করা প্রতিটি পেমেন্ট।",
  "Keep the books for your building — cash, bank and mobile-money accounts, every income and expense, and money moved between them, all in one place.":
    "আপনার ভবনের হিসাব রাখুন — নগদ, ব্যাংক ও মোবাইল ব্যাংকিং অ্যাকাউন্ট, প্রতিটি আয় ও খরচ, এবং সেগুলোর মধ্যে টাকা স্থানান্তর, সব এক জায়গায়।",
  "Loading your accounts…": "আপনার অ্যাকাউন্ট লোড হচ্ছে…",
  "Loading your staff…": "আপনার কর্মীদের তথ্য লোড হচ্ছে…",
  "No default account set. Marking an invoice paid or logging a staff salary won’t be booked automatically until you star one account as the default.":
    "কোনো ডিফল্ট অ্যাকাউন্ট ঠিক করা নেই। একটি অ্যাকাউন্টকে ডিফল্ট হিসেবে চিহ্নিত না করা পর্যন্ত ইনভয়েস পরিশোধিত করা বা কর্মীর বেতন লেখা স্বয়ংক্রিয়ভাবে হিসাবে উঠবে না।",
  "No past tenants archived yet. When you vacate this unit, the outgoing resident is recorded here.":
    "এখনো কোনো পুরোনো ভাড়াটিয়ার তথ্য সংরক্ষিত হয়নি। এই ইউনিট খালি করলে বিদায়ী ভাড়াটিয়ার তথ্য এখানে জমা হবে।",
  "Notifications are blocked for this app. Re-enable them in your browser or system settings to get rent, invoice and maintenance alerts.":
    "এই অ্যাপের জন্য নোটিফিকেশন বন্ধ করা আছে। ভাড়া, ইনভয়েস ও মেরামতের খবর পেতে ব্রাউজার বা সিস্টেম সেটিংস থেকে আবার চালু করুন।",
  "Paid to date {0}": "এ পর্যন্ত পরিশোধিত {0}",
  "Pay with {0}": "{0} দিয়ে পরিশোধ করুন",
  "Rent {0} · Service {1}": "ভাড়া {0} · সার্ভিস চার্জ {1}",
  "Rent {0} + {1}": "ভাড়া {0} + {1}",
  "Rent for {0}": "{0} মাসের ভাড়া",
  "Rent paid: {0}": "পরিশোধিত ভাড়া: {0}",
  "Rent will change to {0} — the previous rent is archived for history.":
    "ভাড়া পরিবর্তিত হয়ে {0} হবে — আগের ভাড়া ইতিহাসের জন্য সংরক্ষিত থাকবে।",
  "Salary {0}/mo": "বেতন {0}/মাস",
  "Share this passcode with {0} so they can sign in to the resident portal. For security it won't be shown again — you can reset it anytime.":
    "এই পাসকোডটি {0}-কে দিন যাতে তারা রেসিডেন্ট পোর্টালে সাইন ইন করতে পারেন। নিরাপত্তার জন্য এটি আর দেখানো হবে না — আপনি যেকোনো সময় নতুন করে দিতে পারবেন।",
  "To: {0}": "শেষ: {0}",
  "What's new in v{0}": "v{0}-এ নতুন যা আছে",
  "Your billed service charge is {0}.": "আপনার বিল করা সার্ভিস চার্জ {0}।",
  "Your owner hasn't published a service charge breakdown for your unit yet.":
    "আপনার বাড়িওয়ালা এখনো আপনার ইউনিটের সার্ভিস চার্জের বিস্তারিত প্রকাশ করেননি।",
  occupied: "ভাড়া হয়েছে",
  current: "বর্তমান",
  "{0}d left": "{0} দিন বাকি",
  "Add account": "অ্যাকাউন্ট যোগ করুন",
  "Add staff member": "কর্মী যোগ করুন",
  "Record income": "আয় লিখুন",
  "Record expense": "খরচ লিখুন",
  "Submit ticket": "টিকিট জমা দিন",
  "Submit request": "অনুরোধ জমা দিন",
  "Send reminder": "রিমাইন্ডার পাঠান",
  "Schedule reminder": "রিমাইন্ডার নির্ধারণ করুন",
  "Update status": "অবস্থা হালনাগাদ করুন",
  "Go to sign in": "সাইন ইনে যান",
  "I've sent it": "আমি পাঠিয়েছি",
  "Submitting…": "জমা দেওয়া হচ্ছে…",
  Remove: "সরান",
  Copy: "কপি",
  Full: "সম্পূর্ণ",
  Monthly: "মাসিক",
  Today: "আজ",
  Inactive: "নিষ্ক্রিয়",
  Occupied: "ভাড়া হয়েছে",
  Vacant: "খালি",
  Charges: "চার্জ",
  Docs: "নথি",
  History: "ইতিহাস",
  "Printed above the signature line on receipts.": "রিসিটে স্বাক্ষরের রেখার উপরে ছাপা হয়।",

  // Month abbreviations for printed documents (lib/building-print.ts printDate()).
  // Bangla keeps the English short forms in print, where a date must stay compact and
  // unambiguous on a document that may be read by either language.
  Jan: "Jan",
  Feb: "Feb",
  Mar: "Mar",
  Apr: "Apr",
  May: "May",
  Jun: "Jun",
  Jul: "Jul",
  Aug: "Aug",
  Sep: "Sep",
  Oct: "Oct",
  Nov: "Nov",
  Dec: "Dec",

  // ---- billing interval, as tenureLabel() returns it ----
  month: "মাস",
  year: "বছর",
  day: "দিন",

  // ---- the owner plan banner (PlanBanner in app/owner/page.tsx) ----
  // A flat owner inside a Whole Building plan inherits the building's billing state, so the
  // first four sentences name the BUILDING and never tell the reader to renew: they cannot.
  "your building": "আপনার ভবন",
  "{0}'s plan has lapsed, so your account is view-only. Ask your building administrator to renew it — nothing has been deleted.":
    "{0}-এর প্ল্যানের মেয়াদ শেষ হয়ে গেছে, তাই আপনার অ্যাকাউন্ট শুধু দেখার জন্য। নবায়নের জন্য আপনার ভবন প্রশাসককে বলুন — কোনো তথ্য মুছে যায়নি।",
  "{0}'s plan has expired. {1} day left before your account becomes view-only.":
    "{0}-এর প্ল্যানের মেয়াদ শেষ। আপনার অ্যাকাউন্ট শুধু দেখার জন্য হয়ে যাওয়ার আগে {1} দিন বাকি।",
  "{0}'s plan has expired. {1} days left before your account becomes view-only.":
    "{0}-এর প্ল্যানের মেয়াদ শেষ। আপনার অ্যাকাউন্ট শুধু দেখার জন্য হয়ে যাওয়ার আগে {1} দিন বাকি।",
  "{0}'s plan is awaiting payment. {1} day left before your account becomes view-only.":
    "{0}-এর প্ল্যানের পেমেন্ট বাকি। আপনার অ্যাকাউন্ট শুধু দেখার জন্য হয়ে যাওয়ার আগে {1} দিন বাকি।",
  "{0}'s plan is awaiting payment. {1} days left before your account becomes view-only.":
    "{0}-এর প্ল্যানের পেমেন্ট বাকি। আপনার অ্যাকাউন্ট শুধু দেখার জন্য হয়ে যাওয়ার আগে {1} দিন বাকি।",
  "{0}'s plan expires in {1} day. Your building administrator renews it.":
    "{0}-এর প্ল্যানের মেয়াদ {1} দিনে শেষ হবে। আপনার ভবন প্রশাসক এটি নবায়ন করবেন।",
  "{0}'s plan expires in {1} days. Your building administrator renews it.":
    "{0}-এর প্ল্যানের মেয়াদ {1} দিনে শেষ হবে। আপনার ভবন প্রশাসক এটি নবায়ন করবেন।",
  "Your management permissions have been revoked by an administrator. Contact support to restore access.":
    "একজন প্রশাসক আপনার ব্যবস্থাপনার অনুমতি প্রত্যাহার করেছেন। প্রবেশাধিকার ফিরে পেতে সাপোর্টে যোগাযোগ করুন।",
  "Your subscription has lapsed. Renew your plan to regain access — you can still view your data.":
    "আপনার সাবস্ক্রিপশনের মেয়াদ শেষ। আবার ব্যবহার করতে প্ল্যান নবায়ন করুন — আপনার তথ্য এখনো দেখতে পারবেন।",
  "Your {0} plan has ended, so you're on the free plan — {1} properties and {2} tenants. Nothing was deleted; anything beyond that is view-only.":
    "আপনার {0} প্ল্যান শেষ হয়েছে, তাই আপনি এখন ফ্রি প্ল্যানে — {1}টি সম্পত্তি ও {2}জন ভাড়াটিয়া। কিছুই মুছে যায়নি; এর বাইরে যা আছে তা শুধু দেখা যাবে।",
  "Your {0} plan expired. {1} day of grace left to renew before management is locked.":
    "আপনার {0} প্ল্যানের মেয়াদ শেষ। ব্যবস্থাপনা বন্ধ হওয়ার আগে নবায়নের জন্য {1} দিন বাকি।",
  "Your {0} plan expired. {1} days of grace left to renew before management is locked.":
    "আপনার {0} প্ল্যানের মেয়াদ শেষ। ব্যবস্থাপনা বন্ধ হওয়ার আগে নবায়নের জন্য {1} দিন বাকি।",
  "Your {0} plan expires in {1} day. Renew to avoid interruption.":
    "আপনার {0} প্ল্যানের মেয়াদ {1} দিনে শেষ হবে। বিঘ্ন এড়াতে নবায়ন করুন।",
  "Your {0} plan expires in {1} days. Renew to avoid interruption.":
    "আপনার {0} প্ল্যানের মেয়াদ {1} দিনে শেষ হবে। বিঘ্ন এড়াতে নবায়ন করুন।",

  // ---- the owner Plan tab ----
  "Renew {0}?": "{0} নবায়ন করবেন?",
  "Switch to {0}?": "{0}-এ যাবেন?",
  Renew: "নবায়ন",
  Switch: "পরিবর্তন",
  "Plan updated.": "প্ল্যান হালনাগাদ হয়েছে।",
  "Free · never expires": "ফ্রি · মেয়াদ শেষ হয় না",
  "Expired · {0}d grace left": "মেয়াদ শেষ · {0} দিন বাকি",
  "Lapsed on {0}": "{0} তারিখে মেয়াদ শেষ হয়েছে",
  "Renews / expires {0}": "নবায়ন / মেয়াদ শেষ {0}",
  " · {0}d left": " · {0} দিন বাকি",
  "We've received your payment for the {0} plan ({1}, txn {2}). Our team will review and activate it shortly.":
    "আপনার {0} প্ল্যানের পেমেন্ট আমরা পেয়েছি ({1}, লেনদেন {2})। আমাদের টিম যাচাই করে শীঘ্রই এটি চালু করবে।",
  "Reason: {0}": "কারণ: {0}",
  "Please review your payment details and try again.": "আপনার পেমেন্টের তথ্য যাচাই করে আবার চেষ্টা করুন।",
  "You can submit a new payment below.": "নিচে নতুন পেমেন্ট জমা দিতে পারেন।",
  "Up to {0} property": "সর্বোচ্চ {0}টি সম্পত্তি",
  "Up to {0} properties": "সর্বোচ্চ {0}টি সম্পত্তি",
  "Up to {0} tenant": "সর্বোচ্চ {0}জন ভাড়াটিয়া",
  "Up to {0} tenants": "সর্বোচ্চ {0}জন ভাড়াটিয়া",
  "This is a one-time plan. When it ends you'll move to the free plan — pick another plan to carry on.":
    "এটি এককালীন প্ল্যান। মেয়াদ শেষ হলে আপনি ফ্রি প্ল্যানে চলে যাবেন — চালিয়ে যেতে অন্য একটি প্ল্যান বেছে নিন।",
  "You've already used this one-time plan.": "আপনি এই এককালীন প্ল্যানটি আগেই ব্যবহার করেছেন।",
  "You use {0} properties / {1} tenants. Reduce to {2} / {3} first.":
    "আপনি {0}টি সম্পত্তি / {1}জন ভাড়াটিয়া ব্যবহার করছেন। আগে {2} / {3}-এ নামিয়ে আনুন।",
  "Paid plans are activated after our team confirms your bKash payment. The free plan never expires; paid plans renew on their billing interval and get a {0}-day grace period after expiry. A one-time plan can only be taken once — when it ends you move to the free plan and choose again.":
    "আমাদের টিম আপনার bKash পেমেন্ট নিশ্চিত করার পর পেইড প্ল্যান চালু হয়। ফ্রি প্ল্যানের মেয়াদ কখনো শেষ হয় না; পেইড প্ল্যান তার বিলিং সময় অনুযায়ী নবায়ন হয় এবং মেয়াদ শেষে {0} দিনের অতিরিক্ত সময় পায়। এককালীন প্ল্যান একবারই নেওয়া যায় — মেয়াদ শেষ হলে আপনি ফ্রি প্ল্যানে ফিরে গিয়ে আবার বেছে নেবেন।",
  "Current plan": "বর্তমান প্ল্যান",
  "Choose a plan": "একটি প্ল্যান বেছে নিন",
  "Renew my plan": "প্ল্যান নবায়ন করুন",
  Upgrade: "আপগ্রেড",
  "Renew plan": "প্ল্যান নবায়ন করুন",
  "Switch to this plan": "এই প্ল্যানে যান",
  "Already used": "আগেই ব্যবহার করা হয়েছে",
  "Renew now": "এখনই নবায়ন করুন",
  "Manage plan": "প্ল্যান পরিচালনা",
  Lapsed: "মেয়াদোত্তীর্ণ",
  Revoked: "প্রত্যাহৃত",
  "Upgrade to re-enable": "চালু করতে আপগ্রেড করুন",
  "Unlimited on your plan": "আপনার প্ল্যানে সীমাহীন",
  "Limit reached — upgrade to add more.": "সীমা শেষ — আরও যোগ করতে আপগ্রেড করুন।",
  "Downgrade blocked": "ডাউনগ্রেড আটকানো হয়েছে",
  "Free plan — activation is instant.": "ফ্রি প্ল্যান — সঙ্গে সঙ্গে চালু হবে।",
  "Arranged for your account — not publicly listed.":
    "আপনার অ্যাকাউন্টের জন্য বিশেষভাবে ঠিক করা — সবার জন্য তালিকাভুক্ত নয়।",
  "Expiring soon": "শীঘ্রই মেয়াদ শেষ",
  "In grace": "ছাড়ের সময়ে",
  "Plan ended": "প্ল্যান শেষ",
  "Your plan expires soon": "আপনার প্ল্যানের মেয়াদ শীঘ্রই শেষ",
  "Your plan has expired": "আপনার প্ল্যানের মেয়াদ শেষ হয়েছে",
  "Your plan has ended": "আপনার প্ল্যান শেষ হয়েছে",
  "your plan": "আপনার প্ল্যান",
  "You are now on the free plan": "আপনি এখন ফ্রি প্ল্যানে আছেন",
  "Continue on free": "ফ্রিতেই চালিয়ে যান",
  "Renew now to keep everything exactly as it is — your properties, tenants and any paid modules stay untouched.":
    "সবকিছু আগের মতো রাখতে এখনই নবায়ন করুন — আপনার সম্পত্তি, ভাড়াটিয়া ও পেইড সুবিধাগুলো অক্ষত থাকবে।",
  "You can still manage everything for a few more days. After that your account moves to the free plan.":
    "আরও কয়েক দিন সবকিছু আগের মতোই চালাতে পারবেন। এরপর আপনার অ্যাকাউন্ট ফ্রি প্ল্যানে চলে যাবে।",
  "Nothing has been deleted. Anything beyond the free limits is still here — it is just view-only until you choose a plan again.":
    "কোনো তথ্য মুছে ফেলা হয়নি। ফ্রি সীমার বাইরের সবকিছু রয়ে গেছে — নতুন প্ল্যান না নেওয়া পর্যন্ত সেগুলো শুধু দেখা যাবে।",
  "Submit for approval": "অনুমোদনের জন্য পাঠান",
  "Payment awaiting approval": "পরিশোধ অনুমোদনের অপেক্ষায়",
  "You already have a payment awaiting approval.": "আপনার একটি পরিশোধ ইতিমধ্যে অনুমোদনের অপেক্ষায় আছে।",
  "Your last payment could not be approved": "আপনার সর্বশেষ পরিশোধ অনুমোদন করা যায়নি",
  "Payment submitted — we'll activate your plan once it's approved.":
    "পরিশোধ জমা হয়েছে — অনুমোদনের পরই আপনার প্ল্যান চালু করা হবে।",
  "Enter the bKash transaction id.": "বিকাশ লেনদেন আইডি লিখুন।",
  "After paying, enter your payment details below so we can verify and activate your plan.":
    "পরিশোধের পর নিচে আপনার লেনদেনের তথ্য দিন, যাতে আমরা যাচাই করে প্ল্যান চালু করতে পারি।",
  "Payment details haven't been set up yet. Please contact us.":
    "পরিশোধের তথ্য এখনো ঠিক করা হয়নি। অনুগ্রহ করে আমাদের সাথে যোগাযোগ করুন।",
  "Tap the QR to enlarge and scan": "স্ক্যান করতে QR-এ চাপ দিয়ে বড় করুন",
  "Tap to enlarge and scan": "স্ক্যান করতে চাপ দিয়ে বড় করুন",
  "Tap anywhere to close": "বন্ধ করতে যেকোনো জায়গায় চাপ দিন",
  "Whole Building": "পুরো ভবন",

  // ---- subscription_tiers.name / .description, verbatim ----
  // These mirror the DATABASE rows set by UPDATE_PLAN_COPY.sql and
  // UPDATE_WHOLE_BUILDING_PLAN.sql. The English row IS the key, so they must match byte for
  // byte, em dashes included. Change a plan's wording in the admin console and its card
  // reverts to English for Bangla readers until the new string is added here.
  "Premium": "প্রিমিয়াম",
  "The full dashboard for one rented property — rent invoices, money receipts, tenant sign-in, maintenance requests and notices. One property and one tenant, free for as long as you use it.":
    "একটি ভাড়া দেওয়া সম্পত্তির জন্য সম্পূর্ণ ড্যাশবোর্ড — ভাড়ার ইনভয়েস, মানি রিসিট, ভাড়াটিয়ার লগইন, মেরামতের অনুরোধ ও নোটিশ। একটি সম্পত্তি ও একজন ভাড়াটিয়া, যতদিন ব্যবহার করবেন ততদিন ফ্রি।",
  "Unlimited properties and unlimited tenants, with everything in the Free plan. Billed once a year and activated as soon as we confirm your bKash payment.":
    "সীমাহীন সম্পত্তি ও সীমাহীন ভাড়াটিয়া, ফ্রি প্ল্যানের সবকিছু সহ। বছরে একবার বিল করা হয় এবং আপনার bKash পেমেন্ট নিশ্চিত হওয়ার সাথে সাথে চালু হয়।",
  "A private, fully-managed Bari360 for one entire building. Unlimited flats, owners and tenants with every module switched on, custom features built to your requirements, and a full year of free software maintenance, updates and support from our team — plus help with content changes and your own domain name on request.":
    "একটি সম্পূর্ণ ভবনের জন্য নিজস্ব ও সম্পূর্ণ পরিচালিত Bari360। সীমাহীন ফ্ল্যাট, মালিক ও ভাড়াটিয়া এবং প্রতিটি মডিউল চালু, আপনার প্রয়োজন অনুযায়ী তৈরি বিশেষ ফিচার, এবং আমাদের টিমের কাছ থেকে এক বছরের ফ্রি সফটওয়্যার রক্ষণাবেক্ষণ, আপডেট ও সাপোর্ট — সেই সঙ্গে কনটেন্ট পরিবর্তনে সহায়তা ও চাইলে আপনার নিজস্ব ডোমেইন নাম।",
  "Save {0}%": "{0}% সাশ্রয়",
  "Included with the Whole Building plan, or available as a paid add-on to your current plan.":
    "পুরো ভবন প্ল্যানে অন্তর্ভুক্ত, অথবা আপনার বর্তমান প্ল্যানের সাথে পেইড অ্যাড-অন হিসেবে নেওয়া যাবে।",
  "Send enquiry": "অনুসন্ধান পাঠান",
  "Tell us about your building and what you need…": "আপনার ভবন ও প্রয়োজন সম্পর্কে লিখুন…",
  "Thanks — our team will reach out to you soon.": "ধন্যবাদ — আমাদের টিম শীঘ্রই যোগাযোগ করবে।",

  // ---- staff add-on ----
  "Staff is an add-on": "স্টাফ একটি অ্যাড-অন",
  "Contact us to enable Staff": "স্টাফ চালু করতে যোগাযোগ করুন",
  "Your caretakers, guards and cleaners — their details, and what you've paid them.":
    "আপনার কেয়ারটেকার, প্রহরী ও পরিচ্ছন্নতাকর্মী — তাদের তথ্য ও পরিশোধের হিসাব।",
  "No staff yet": "এখনো কোনো স্টাফ নেই",
  "Remove staff member?": "স্টাফ সরিয়ে দেবেন?",
  "Search by name, phone, role or property…": "নাম, ফোন, পদ বা সম্পত্তি দিয়ে খুঁজুন…",
  "Select a role…": "পদ নির্বাচন করুন…",
  "No property assigned": "কোনো সম্পত্তি নির্ধারিত নেই",
  "Where they live": "কোথায় থাকেন",
  "Monthly salary": "মাসিক বেতন",
  "Monthly wage bill": "মাসিক বেতনের খরচ",
  "e.g. July salary, or an advance": "যেমন: জুলাই মাসের বেতন, বা অগ্রিম",
  "Payments you log for this person will appear here.": "এই ব্যক্তির জন্য লেখা পরিশোধ এখানে দেখা যাবে।",
  Cleaner: "পরিচ্ছন্নতাকর্মী",
  Electrician: "ইলেকট্রিশিয়ান",
  Plumber: "প্লাম্বার",
  Manager: "ম্যানেজার",
  Cash: "নগদ",
  Bank: "ব্যাংক",

  // ---- accounts add-on ----
  "Accounts is an add-on": "হিসাব একটি অ্যাড-অন",
  "Contact us to enable Accounts": "হিসাব চালু করতে যোগাযোগ করুন",
  "Track your building's money — balances, income and expenses.":
    "আপনার ভবনের টাকার হিসাব রাখুন — ব্যালেন্স, আয় ও ব্যয়।",
  "Track your cash, bank and mobile-money balances — and every taka in and out.":
    "নগদ, ব্যাংক ও মোবাইল ব্যাংকিংয়ের ব্যালেন্স — আর প্রতিটি টাকার আয়-ব্যয়ের হিসাব রাখুন।",
  "No accounts yet": "এখনো কোনো হিসাব নেই",
  "Delete account?": "হিসাব মুছবেন?",
  "Total balance": "মোট ব্যালেন্স",
  "Opening balance": "প্রারম্ভিক ব্যালেন্স",
  "Cash in hand": "হাতে নগদ",
  "Mobile money": "মোবাইল ব্যাংকিং",
  Closed: "বন্ধ",
  Default: "ডিফল্ট",
  Auto: "স্বয়ংক্রিয়",
  "All months": "সব মাস",
  "All properties": "সব সম্পত্তি",
  "Select an account…": "একটি হিসাব নির্বাচন করুন…",
  "Choose an account.": "একটি হিসাব বেছে নিন।",
  "Choose both accounts.": "দুটি হিসাবই বেছে নিন।",
  "Choose two different accounts.": "দুটি ভিন্ন হিসাব বেছে নিন।",
  "No category": "কোনো ধরন নয়",
  "Type a category": "একটি ধরন লিখুন",
  "No property": "কোনো সম্পত্তি নয়",
  "Tie this entry to one of your properties.": "এই এন্ট্রিটি আপনার কোনো একটি সম্পত্তির সাথে যুক্ত করুন।",
  "No entries": "কোনো এন্ট্রি নেই",
  "Entry deleted.": "এন্ট্রি মুছে ফেলা হয়েছে।",
  "Delete entry?": "এন্ট্রি মুছবেন?",
  "This removes it permanently.": "এটি স্থায়ীভাবে মুছে যাবে।",
  "No income or expenses match this filter. Record one with the Income or Expense button above.":
    "এই ফিল্টারে কোনো আয় বা ব্যয় নেই। উপরের আয় বা ব্যয় বোতাম দিয়ে একটি লিখুন।",
  Transfer: "স্থানান্তর",
  "Transfer between accounts": "হিসাবের মধ্যে স্থানান্তর",
  "Transfer deleted.": "স্থানান্তর মুছে ফেলা হয়েছে।",
  "Delete transfer?": "স্থানান্তর মুছবেন?",
  "Move money without counting it as income or expense": "আয় বা ব্যয় হিসেবে না ধরে টাকা সরান",
  "Enter an amount greater than zero.": "শূন্যের চেয়ে বড় একটি পরিমাণ লিখুন।",
  "A name is required.": "একটি নাম দিতে হবে।",
  "Anything worth remembering": "মনে রাখার মতো কিছু",
  "Anything worth remembering (account number, holder…)": "মনে রাখার মতো কিছু (হিসাব নম্বর, নাম…)",
  "e.g. City Bank, bKash, Cash box": "যেমন: সিটি ব্যাংক, বিকাশ, ক্যাশ বাক্স",
  "e.g. Grand Crimson Holdings": "যেমন: গ্র্যান্ড ক্রিমসন হোল্ডিংস",
  "e.g. moved cash to bank": "যেমন: নগদ থেকে ব্যাংকে নেওয়া হয়েছে",
  "e.g. Extra charge is for the shared water-tank repair.":
    "যেমন: অতিরিক্ত চার্জটি যৌথ পানির ট্যাংক মেরামতের জন্য।",
  "Leave blank if they cover everything.": "সব কিছু দেখলে ফাঁকা রাখুন।",
  Deposit: "জামানত",
  Advance: "অগ্রিম",
  Salary: "বেতন",
  Utility: "ইউটিলিটি",
  Repair: "মেরামত",
  Tax: "কর",
  Supplies: "সরবরাহ",

  // ---- reset password ----
  "Verifying your reset link…": "আপনার রিসেট লিংক যাচাই করা হচ্ছে…",
  "Password updated": "পাসওয়ার্ড হালনাগাদ হয়েছে",
  "You can now sign in with your new password.": "এখন নতুন পাসওয়ার্ড দিয়ে সাইন ইন করতে পারবেন।",
  "Choose a new password": "নতুন পাসওয়ার্ড দিন",
  "Enter and confirm your new password below.": "নিচে নতুন পাসওয়ার্ড লিখে নিশ্চিত করুন।",

  // ---- update gate ----
  "Update available": "হালনাগাদ পাওয়া গেছে",
  "Bug fixes and improvements.": "ত্রুটি সংশোধন ও উন্নয়ন।",
  "Could not download the update. Opening the download page instead.":
    "হালনাগাদটি নামানো যায়নি। এর বদলে ডাউনলোড পাতা খোলা হচ্ছে।",

  // ---- printable receipt (lib/receipt.ts) ----
  // Single words here because the receipt builds its rows as "${label}:" — the colon is added by
  // the template, so the key must not carry one.
  "MONEY RECEIPT": "টাকা প্রাপ্তির রসিদ",
  "Money Receipt": "টাকা প্রাপ্তির রসিদ",
  PAID: "পরিশোধিত",
  PARTIAL: "আংশিক",
  DUE: "বকেয়া",
  LATE: "বিলম্বিত",
  "Total Paid": "মোট পরিশোধিত",
  "Total Due": "মোট বকেয়া",
  "Balance Due": "বকেয়া",
  "Tenant Name": "ভাড়াটিয়ার নাম",
  // The party row's label on a building service-charge receipt, which is made out to a flat
  // owner rather than a tenant. Not enforced by check-i18n (it is passed in from the English-only
  // building console) but the receipt itself leaves the app, so it is translated anyway.
  "Flat Owner": "ফ্ল্যাট মালিক",
  "House Rent": "বাড়ি ভাড়া",
  "Service Charge": "সার্ভিস চার্জ",
  "Extra Charge": "অতিরিক্ত চার্জ",
  Ref: "রেফ",
  "Landlord’s Signature": "বাড়িওয়ালার স্বাক্ষর",
  "Note: Please pay the rent by or on the {0} of the month.":
    "নোট: অনুগ্রহ করে মাসের {0} তারিখের মধ্যে ভাড়া পরিশোধ করুন।",
  "Note: Please pay the rent by or on the due date of the month.":
    "নোট: অনুগ্রহ করে মাসের নির্ধারিত তারিখের মধ্যে ভাড়া পরিশোধ করুন।",
  // ---- add-on names and native file save (lib/addons.ts, lib/native-file.ts) ----
  "Staff management": "স্টাফ ব্যবস্থাপনা",
  "Accounts & bookkeeping": "হিসাব ও খতিয়ান",
  included: "অন্তর্ভুক্ত",
  "Receipt saved to": "রসিদ সংরক্ষিত হয়েছে",
  documents: "ডকুমেন্টস",
  "app storage": "অ্যাপ স্টোরেজ",
  // ---- subscription lifecycle notice bodies (see lib/notice-i18n.ts TEMPLATES) ----
  "Your {0} plan expires in {1} days. Renew now to keep everything as it is.":
    "আপনার {0} প্ল্যানের মেয়াদ {1} দিনে শেষ হবে। সবকিছু আগের মতো রাখতে এখনই নবায়ন করুন।",
  "Your {0} plan has expired. You have {1} days left to renew before your account moves to the free plan.":
    "আপনার {0} প্ল্যানের মেয়াদ শেষ হয়েছে। ফ্রি প্ল্যানে যাওয়ার আগে নবায়নের জন্য আর {1} দিন সময় আছে।",
  "Your {0} plan has ended and you are now on the free plan — {1} properties and {2} tenants. Nothing has been deleted; anything beyond those limits is view-only until you choose a plan.":
    "আপনার {0} প্ল্যান শেষ হয়েছে এবং আপনি এখন ফ্রি প্ল্যানে আছেন — {1}টি সম্পত্তি ও {2} জন ভাড়াটিয়া। কোনো তথ্য মুছে ফেলা হয়নি; সীমার বাইরের সবকিছু নতুন প্ল্যান না নেওয়া পর্যন্ত শুধু দেখা যাবে।",

  // ---- the PUBLIC pricing page (app/plans/page.tsx) + its contact modal ----
  // Read by people who have not signed up, so it is the first Bangla most visitors ever see.
  // ⚠️ check-i18n CANNOT see the two CTA captions: they sit inside a ternary
  // ({price > 0 ? "Sign up" : "Start free"}) that the scanner does not evaluate. Listed here
  // by hand — renaming either in the page silently reverts it to English.
  "Plans & pricing": "প্ল্যান ও মূল্য",
  "Start free. Pay only when your portfolio grows.": "ফ্রি দিয়ে শুরু করুন। আপনার সম্পত্তি বাড়লে তবেই খরচ।",
  "Every plan includes the full dashboard — properties, tenants, rent invoices, receipts, maintenance and notices. Plans differ in how many properties and tenants you can manage, and which extra modules are bundled.":
    "প্রতিটি প্ল্যানেই পুরো ড্যাশবোর্ড রয়েছে — সম্পত্তি, ভাড়াটিয়া, ভাড়ার বিল, রসিদ, রক্ষণাবেক্ষণ ও নোটিশ। প্ল্যানভেদে কেবল সম্পত্তি ও ভাড়াটিয়ার সংখ্যা এবং অতিরিক্ত মডিউলগুলো আলাদা।",
  "Sign up": "সাইন আপ করুন",
  "Start free": "ফ্রিতে শুরু করুন",
  "Sign up with us": "আমাদের সঙ্গে সাইন আপ করুন",
  "See plans": "প্ল্যান দেখুন",
  "Free": "ফ্রি",
  "Up to": "সর্বোচ্চ",
  "Unlimited properties": "সীমাহীন সম্পত্তি",
  "Unlimited tenants": "সীমাহীন ভাড়াটিয়া",
  "Unlimited flats, owners & tenants": "সীমাহীন ফ্ল্যাট, মালিক ও ভাড়াটিয়া",
  "Custom build for your entire building": "আপনার পুরো ভবনের জন্য বিশেষভাবে তৈরি",
  "1 year free software maintenance & support": "১ বছরের ফ্রি সফটওয়্যার রক্ষণাবেক্ষণ ও সাপোর্ট",
  "Custom features built for your building": "আপনার ভবনের প্রয়োজন অনুযায়ী বিশেষ ফিচার তৈরি",
  "Free app updates & new features": "ফ্রি অ্যাপ আপডেট ও নতুন ফিচার",
  "Content update support included": "কনটেন্ট হালনাগাদের সাপোর্ট অন্তর্ভুক্ত",
  "Your own domain name on request": "চাইলে আপনার নিজস্ব ডোমেইন নাম",
  "Monthly or yearly contract from year 2": "দ্বিতীয় বছর থেকে মাসিক বা বাৎসরিক চুক্তি",
  "On the Whole Building plan, maintenance means maintenance and support of the Bari360 software — updates, fixes and help from our team. It is not building or property maintenance.":
    "পুরো ভবন প্ল্যানে রক্ষণাবেক্ষণ বলতে বোঝানো হয়েছে Bari360 সফটওয়্যারের রক্ষণাবেক্ষণ ও সাপোর্ট — আপডেট, ত্রুটি সংশোধন ও আমাদের টিমের সহায়তা। এটি ভবন বা সম্পত্তির রক্ষণাবেক্ষণ নয়।",
  "One-time plan — can't be renewed": "এককালীন প্ল্যান — নবায়ন করা যাবে না",
  "Pricing is not available right now. Please get in touch and we will send it to you.":
    "এই মুহূর্তে মূল্যতালিকা দেখানো যাচ্ছে না। যোগাযোগ করুন, আমরা আপনাকে পাঠিয়ে দেব।",
  "Paid plans are activated after we confirm your payment. The free plan never expires. Prices are in Bangladeshi Taka and include any discount currently offered.":
    "পেমেন্ট নিশ্চিত হওয়ার পর পেইড প্ল্যান চালু হয়। ফ্রি প্ল্যানের মেয়াদ কখনো শেষ হয় না। মূল্য বাংলাদেশি টাকায় এবং চলতি ছাড় ধরা আছে।",
  "Enquiry about the": "যে প্ল্যান সম্পর্কে জানতে চান",
  "I'm interested in the {plan} plan. Please get in touch.": "আমি {plan} প্ল্যানে আগ্রহী। অনুগ্রহ করে যোগাযোগ করুন।",
  "Leave an email address or a phone number so we can reply.": "উত্তর দেওয়ার জন্য একটি ইমেইল বা ফোন নম্বর দিন।",
  "Please leave an email address or a phone number so we can reply.": "অনুগ্রহ করে উত্তর দেওয়ার জন্য একটি ইমেইল বা ফোন নম্বর দিন।",

  // ---- the service-charge cutting sheet (lib/service-charge-sheet.ts) ----
  // Printed, cut up and handed to residents on paper, so it must not revert to English.
  "Service Charge Receipt": "সার্ভিস চার্জ রসিদ",
  "Service Charge Receipts": "সার্ভিস চার্জ রসিদসমূহ",
  "Building Copy": "ভবনের কপি",
  "Resident Copy": "বাসিন্দার কপি",

  // =====================================================================================
  // 🏢 BUILDING ADMIN CONSOLE
  //
  // This console was English-only by a standing decision that has since been overturned: it
  // renders DashboardShell, which shows a language toggle, so a building admin was being
  // offered a Bangla switch that changed nothing.
  //
  // Counted sentences appear TWICE — once singular, once plural. English needs both forms;
  // Bangla does not inflect the noun, so the two normally map to one string. The pair exists so
  // that neither language has a number glued onto a fragment.
  // =====================================================================================

  // ---- shell chrome and navigation ----
  "Building Admin": "ভবন প্রশাসক",
  "Loading your building": "আপনার ভবনের তথ্য লোড হচ্ছে",
  "Checking your session": "আপনার সেশন যাচাই করা হচ্ছে",
  Owners: "মালিকগণ",
  Spaces: "স্পেস",
  Reports: "রিপোর্ট",
  Setup: "সেটআপ",
  "This building runs on the {0} plan. Every owner you create here is covered by it — they never see a price or a payment screen, and they are not capped at the free limits. The plan also covers software maintenance and support, app updates, help with content changes, and custom features built for your building. It does not cover building or property maintenance.":
    "এই ভবনটি {0} প্ল্যানে চলছে। এখানে আপনি যে মালিকদের যুক্ত করবেন সবাই এর আওতায় থাকবেন — তারা কোনো মূল্য বা পেমেন্ট স্ক্রিন দেখবেন না, এবং ফ্রি প্ল্যানের সীমায় আটকাবেন না। এই প্ল্যানে সফটওয়্যার রক্ষণাবেক্ষণ ও সাপোর্ট, অ্যাপ আপডেট, কনটেন্ট পরিবর্তনে সহায়তা এবং আপনার ভবনের জন্য বিশেষভাবে তৈরি ফিচারও অন্তর্ভুক্ত। এটি ভবন বা সম্পত্তির রক্ষণাবেক্ষণ নয়।",
  "This module is part of the Whole Building plan. Contact support if it is switched off.":
    "এই মডিউলটি পুরো ভবন প্ল্যানের অংশ। বন্ধ থাকলে সাপোর্টে যোগাযোগ করুন।",

  // ---- the owner roster ----
  "The flat owners in this building. Each one gets an ordinary owner login.":
    "এই ভবনের ফ্ল্যাট মালিকগণ। প্রত্যেকে একটি সাধারণ মালিক লগইন পান।",
  "Add an owner": "একজন মালিক যোগ করুন",
  "Edit owner": "মালিকের তথ্য সম্পাদনা",
  "Create owner": "মালিক তৈরি করুন",
  "Owner created": "মালিক তৈরি হয়েছে",
  "Owner created. Give them the password out of band.":
    "মালিক তৈরি হয়েছে। পাসওয়ার্ডটি আলাদাভাবে তাদের জানিয়ে দিন।",
  "Owner updated.": "মালিকের তথ্য হালনাগাদ হয়েছে।",
  "Owner detached from the building.": "মালিককে ভবন থেকে আলাদা করা হয়েছে।",
  "Search by name, email, phone or flat…": "নাম, ইমেইল, ফোন বা ফ্ল্যাট দিয়ে খুঁজুন…",
  "Flat / unit": "ফ্ল্যাট / ইউনিট",
  "Flat number": "ফ্ল্যাট নম্বর",
  "Flat 4B": "ফ্ল্যাট ৪বি",
  "Service charge / month": "সার্ভিস চার্জ / মাস",
  "Monthly service charge": "মাসিক সার্ভিস চার্জ",
  "Sum of every active owner's default": "সক্রিয় প্রতিটি মালিকের নির্ধারিত অঙ্কের যোগফল",
  "Pre-fills each invoice; editable per month.": "প্রতিটি ইনভয়েসে আগে থেকে বসে; প্রতি মাসে বদলানো যায়।",
  Joined: "যোগদান",
  Detach: "আলাদা করুন",
  Suspend: "স্থগিত করুন",
  Suspended: "স্থগিত",
  Reactivate: "পুনরায় সক্রিয় করুন",
  "Reset password": "পাসওয়ার্ড রিসেট",
  "Set password": "পাসওয়ার্ড নির্ধারণ করুন",
  "Temporary password": "সাময়িক পাসওয়ার্ড",
  "At least 8 characters. Send it to them separately.":
    "কমপক্ষে ৮টি অক্ষর। এটি আলাদাভাবে তাদের পাঠান।",
  "The two passwords do not match.": "দুটি পাসওয়ার্ড মিলছে না।",
  "Nothing is emailed — a building login has no inbox. Send the new password to them yourself.":
    "কোনো ইমেইল পাঠানো হয় না — ভবনের লগইনে কোনো ইনবক্স নেই। নতুন পাসওয়ার্ডটি আপনি নিজেই তাদের জানান।",
  Login: "লগইন",
  "Login ID for {0}": "{0}-এর লগইন আইডি",
  "Copy login ID": "লগইন আইডি কপি করুন",
  "Copied.": "কপি হয়েছে।",
  "Confirmed when the account is created.": "অ্যাকাউন্ট তৈরি হলে চূড়ান্ত হবে।",
  "Pass these on — nothing was emailed.": "এগুলো তাদের জানিয়ে দিন — কোনো ইমেইল যায়নি।",
  "This is what they sign in with, together with the password you set. It has no inbox — if they forget the password, reset it from their row on the roster.":
    "আপনার দেওয়া পাসওয়ার্ডসহ এটি দিয়েই তারা সাইন ইন করবেন। এতে কোনো ইনবক্স নেই — পাসওয়ার্ড ভুলে গেলে তালিকায় তাদের সারি থেকে রিসেট করুন।",
  "They get an ordinary owner login, covered by this building's plan.":
    "তারা একটি সাধারণ মালিক লগইন পান, যা এই ভবনের প্ল্যানের আওতায় থাকে।",
  "Changing this does not change how they sign in.": "এটি বদলালে তাদের সাইন ইনের পদ্ধতি বদলায় না।",
  "Their login keeps working and nothing is deleted — but they leave your building, and their plan drops back to the free limits. Their login ID stays reserved to them, so the next owner of that flat gets a numbered variant of it.":
    "তাদের লগইন কাজ করতেই থাকবে এবং কিছুই মুছে যাবে না — তবে তারা আপনার ভবন থেকে বেরিয়ে যাবেন এবং তাদের প্ল্যান ফ্রি সীমায় নেমে আসবে। তাদের লগইন আইডি তাদের জন্যই সংরক্ষিত থাকে, তাই ওই ফ্ল্যাটের পরবর্তী মালিক নম্বরযুক্ত একটি ভিন্ন আইডি পাবেন।",

  // ---- building settings ----
  "Your building's details and your own account.": "আপনার ভবনের তথ্য ও আপনার নিজের অ্যাকাউন্ট।",
  "Building details": "ভবনের তথ্য",
  "Building details saved.": "ভবনের তথ্য সংরক্ষিত হয়েছে।",
  "Building name": "ভবনের নাম",
  "Save building": "ভবন সংরক্ষণ করুন",
  City: "শহর",
  "House number": "বাড়ি নম্বর",
  "Once set, every NEW owner you add gets a login built from it instead of an email address. Logins already issued keep the number they were created with.":
    "একবার নির্ধারণ করলে, এরপর যুক্ত করা প্রতিটি নতুন মালিক ইমেইলের বদলে এটি দিয়ে তৈরি একটি লগইন পাবেন। আগে দেওয়া লগইনগুলো যে নম্বরে তৈরি হয়েছিল সেটিই রাখে।",
  "Authorised signatory": "অনুমোদিত স্বাক্ষরকারী",
  "Signatory title": "স্বাক্ষরকারীর পদবি",
  Chairman: "চেয়ারম্যান",
  "Printed on receipts, and on notices you choose to send signed.":
    "রিসিটে ছাপা হয়, এবং যেসব নোটিশ স্বাক্ষরসহ পাঠাতে চান সেগুলোতেও।",
  "Printed under the signature on notices.": "নোটিশে স্বাক্ষরের নিচে ছাপা হয়।",
  "Printed on their statements.": "তাদের স্টেটমেন্টে ছাপা হয়।",
  "Printed on their statements, and part of their login.":
    "তাদের স্টেটমেন্টে ছাপা হয়, এবং তাদের লগইনের অংশ।",
  "Internal only — never printed.": "শুধু অভ্যন্তরীণ — কখনো ছাপা হয় না।",

  // ---- service charge invoices ----
  "Bill each owner their monthly share, and record the money as it comes in.":
    "প্রতিটি মালিককে তার মাসিক অংশ বিল করুন, এবং টাকা আসার সাথে সাথে তা লিখে রাখুন।",
  "Invoices are listed and generated for this month.": "এই মাসের জন্য ইনভয়েস তালিকাভুক্ত ও তৈরি হয়।",
  "Issue an invoice": "একটি ইনভয়েস দিন",
  "Issue invoice": "ইনভয়েস দিন",
  "Edit invoice": "ইনভয়েস সম্পাদনা",
  "Billing month {0}": "বিলিং মাস {0}",
  "Invoice issued.": "ইনভয়েস দেওয়া হয়েছে।",
  "Invoice updated.": "ইনভয়েস হালনাগাদ হয়েছে।",
  "Invoice deleted.": "ইনভয়েস মুছে ফেলা হয়েছে।",
  "Delete this invoice?": "এই ইনভয়েসটি মুছে ফেলবেন?",
  "Delete this payment?": "এই পেমেন্টটি মুছে ফেলবেন?",
  "The income entry it created is reversed too, and the invoice status walks back down.":
    "এটি যে আয়ের এন্ট্রি তৈরি করেছিল সেটিও ফিরিয়ে নেওয়া হয়, এবং ইনভয়েসের অবস্থা আগের ধাপে নেমে আসে।",
  "incl. extra {0}": "অতিরিক্তসহ {0}",
  "less discount {0}": "ছাড় বাদে {0}",
  "Record a payment": "একটি পেমেন্ট লিখুন",
  "Payment recorded.": "পেমেন্ট লেখা হয়েছে।",
  "Received on": "যেদিন পাওয়া গেছে",
  Record: "লিখুন",
  "Pre-filled with the full outstanding balance.": "সম্পূর্ণ বকেয়া অঙ্ক আগে থেকে বসানো আছে।",
  "This also books an income entry into your default account, if Accounts is set up.":
    "অ্যাকাউন্টস চালু থাকলে এটি আপনার ডিফল্ট অ্যাকাউন্টে একটি আয়ের এন্ট্রিও তৈরি করে।",
  "Nothing recorded against this invoice yet.": "এই ইনভয়েসের বিপরীতে এখনো কিছু লেখা হয়নি।",
  "What is the extra charge for?": "অতিরিক্ত চার্জটি কীসের জন্য?",
  "Shown on the owner's statement.": "মালিকের স্টেটমেন্টে দেখানো হয়।",
  "Shown to the owner.": "মালিককে দেখানো হয়।",
  "Service charge receipts": "সার্ভিস চার্জের রিসিট",
  "There are no invoices to print for this month.": "এই মাসের জন্য ছাপার মতো কোনো ইনভয়েস নেই।",

  // ---- the building's own spaces ----
  "The building's own rentable space — rooftop, shops, parking, the caretaker's room — and the rent it brings in.":
    "ভবনের নিজস্ব ভাড়া দেওয়ার মতো জায়গা — ছাদ, দোকান, পার্কিং, কেয়ারটেকারের ঘর — এবং সেখান থেকে আসা ভাড়া।",
  "No spaces yet": "এখনো কোনো স্পেস নেই",
  "Add a space": "একটি স্পেস যোগ করুন",
  "Add space": "স্পেস যোগ করুন",
  "Space added.": "স্পেস যোগ হয়েছে।",
  "Add the first one — a shop, the rooftop, a parking bay. You can then put a tenant in it and bill them rent.":
    "প্রথমটি যোগ করুন — একটি দোকান, ছাদ, বা পার্কিংয়ের জায়গা। এরপর সেখানে ভাড়াটিয়া বসিয়ে ভাড়া বিল করতে পারবেন।",
  "Something the building itself lets out, not a flat an owner holds.":
    "ভবন নিজে যা ভাড়া দেয়, কোনো মালিকের ফ্ল্যাট নয়।",
  "How you refer to it — Shop 1, Rooftop, Bay B.": "আপনি এটিকে যে নামে ডাকেন — দোকান ১, ছাদ, বে বি।",
  "Ground floor shop": "নিচতলার দোকান",
  "Unit / reference": "ইউনিট / রেফারেন্স",
  "Add a tenant": "একজন ভাড়াটিয়া যোগ করুন",
  "Add tenant": "ভাড়াটিয়া যোগ করুন",
  "Tenant added.": "ভাড়াটিয়া যোগ হয়েছে।",
  "This tenant is not in a space.": "এই ভাড়াটিয়া কোনো স্পেসে নেই।",
  "Tenancy started": "ভাড়া শুরু হয়েছে",
  "Rent due on": "ভাড়ার তারিখ",
  "Day of the month.": "মাসের কোন তারিখে।",
  "Bill rent": "ভাড়া বিল করুন",
  "Rent invoices": "ভাড়ার ইনভয়েস",
  "Rent invoice created.": "ভাড়ার ইনভয়েস তৈরি হয়েছে।",
  "Record rent received": "প্রাপ্ত ভাড়া লিখুন",
  "Their sign-in passcode": "তাদের সাইন-ইন পাসকোড",
  "This is how they sign in.": "তারা এভাবেই সাইন ইন করেন।",
  "Shown once. Write it down before closing.": "একবারই দেখানো হবে। বন্ধ করার আগে লিখে রাখুন।",
  "I have written it down": "আমি লিখে রেখেছি",
  "{0} signs in with their phone number and this passcode.":
    "{0} তাদের ফোন নম্বর ও এই পাসকোড দিয়ে সাইন ইন করেন।",
  "Their old passcode stops working immediately. You will be shown the new one once.":
    "তাদের পুরোনো পাসকোড সঙ্গে সঙ্গে কাজ করা বন্ধ করবে। নতুনটি আপনাকে একবারই দেখানো হবে।",
  "{0} · {1} / month · due day {2}": "{0} · {1} / মাস · তারিখ {2}",

  // ---- setup: amenities and income sources ----
  "Building setup": "ভবনের সেটআপ",
  "What this building runs, and where its non-rent money comes from. Definitions only — no money moves here.":
    "এই ভবন কী কী চালায়, আর ভাড়া ছাড়া তার টাকা কোথা থেকে আসে। শুধু সংজ্ঞা — এখানে কোনো টাকা লেনদেন হয় না।",
  Amenities: "সুবিধাসমূহ",
  "No amenities listed": "কোনো সুবিধা তালিকাভুক্ত নেই",
  "Add amenity": "সুবিধা যোগ করুন",
  "Amenity added.": "সুবিধা যোগ হয়েছে।",
  "Amenity updated.": "সুবিধা হালনাগাদ হয়েছে।",
  "Amenity deleted.": "সুবিধা মুছে ফেলা হয়েছে।",
  "Give the amenity a name.": "সুবিধাটির একটি নাম দিন।",
  "Add the lift, generator, guards, water pump — whatever this building runs and pays for.":
    "লিফট, জেনারেটর, নিরাপত্তারক্ষী, পানির পাম্প — এই ভবন যা যা চালায় ও যার খরচ দেয় সব যোগ করুন।",
  Lift: "লিফট",
  "Monthly running cost": "মাসিক পরিচালন খরচ",
  "Sum of the active amenities": "সক্রিয় সুবিধাগুলোর যোগফল",
  "Indicative only. Nothing is calculated from it.": "শুধু ধারণার জন্য। এ থেকে কিছু হিসাব করা হয় না।",
  "Past expense entries keep their category text — this only removes the shortcut.":
    "আগের খরচের এন্ট্রিগুলো তাদের ক্যাটাগরির লেখা রাখে — এটি শুধু শর্টকাটটি সরায়।",
  "Income sources": "আয়ের উৎস",
  "No income sources listed": "কোনো আয়ের উৎস তালিকাভুক্ত নেই",
  "Add income source": "আয়ের উৎস যোগ করুন",
  "Income source added.": "আয়ের উৎস যোগ হয়েছে।",
  "Income source updated.": "আয়ের উৎস হালনাগাদ হয়েছে।",
  "Income source deleted.": "আয়ের উৎস মুছে ফেলা হয়েছে।",
  "Give the income source a name.": "আয়ের উৎসটির একটি নাম দিন।",
  "Rooftop rent, car parking, signboard space, community hall hire — anything the building earns beyond rent.":
    "ছাদ ভাড়া, গাড়ি পার্কিং, সাইনবোর্ডের জায়গা, কমিউনিটি হল ভাড়া — ভাড়ার বাইরে ভবন যা কিছু আয় করে।",
  "Rooftop rent": "ছাদ ভাড়া",
  "Other income": "অন্যান্য আয়",
  "Expected other income": "প্রত্যাশিত অন্যান্য আয়",
  "Sum of the active income sources": "সক্রিয় আয়ের উৎসগুলোর যোগফল",
  "Used when booking it in Accounts.": "অ্যাকাউন্টসে লেখার সময় ব্যবহৃত হয়।",
  "Usual amount": "সাধারণ অঙ্ক",
  "Past income entries keep their category text — this only removes the shortcut.":
    "আগের আয়ের এন্ট্রিগুলো তাদের ক্যাটাগরির লেখা রাখে — এটি শুধু শর্টকাটটি সরায়।",
  "Delete {0}?": "{0} মুছে ফেলবেন?",
  Add: "যোগ করুন",
  Enable: "চালু করুন",
  Disable: "বন্ধ করুন",
  "{0} / month": "{0} / মাস",

  // ---- notices ----
  "Publish to the building, and print the same notice on your letterhead.":
    "ভবনে প্রকাশ করুন, এবং একই নোটিশ আপনার লেটারহেডে ছাপুন।",
  "Publish one to the owners or your tenants. It appears in their app, and prints on your letterhead with a reference number and a signature line.":
    "মালিক বা আপনার ভাড়াটিয়াদের জন্য একটি প্রকাশ করুন। এটি তাদের অ্যাপে দেখা যায়, এবং রেফারেন্স নম্বর ও স্বাক্ষরের রেখাসহ আপনার লেটারহেডে ছাপা হয়।",
  "Issue a notice": "একটি নোটিশ দিন",
  "Publish notice": "নোটিশ প্রকাশ করুন",
  "Notice published.": "নোটিশ প্রকাশিত হয়েছে।",
  "Delete this notice?": "এই নোটিশটি মুছে ফেলবেন?",
  "Removed from your notice record.": "আপনার নোটিশের রেকর্ড থেকে সরানো হয়েছে।",
  "It leaves your record here. Copies already delivered stay in people's feeds — this does not unpublish it.":
    "এটি শুধু এখানকার রেকর্ড থেকে যায়। যেসব কপি ইতিমধ্যে পৌঁছেছে সেগুলো মানুষের ফিডে থেকে যাবে — এতে প্রকাশ বাতিল হয় না।",
  "Delivered in the app, and printable on your letterhead.":
    "অ্যাপে পৌঁছে দেওয়া হয়, এবং আপনার লেটারহেডে ছাপার উপযোগী।",
  "A notice needs a title and some text.": "নোটিশের জন্য একটি শিরোনাম ও কিছু লেখা প্রয়োজন।",
  "Line breaks are kept exactly as you type them.": "আপনি যেভাবে লাইন ভাঙবেন ঠিক সেভাবেই থাকবে।",
  "Water supply interruption": "পানি সরবরাহে বিঘ্ন",
  "Who is it for?": "এটি কার জন্য?",
  "Which owner?": "কোন মালিক?",
  "Choose which owner this is for.": "এটি কোন মালিকের জন্য তা বেছে নিন।",
  "All flat owners": "সব ফ্ল্যাট মালিক",
  "One owner": "একজন মালিক",
  "Tenants of the building's own spaces": "ভবনের নিজস্ব স্পেসের ভাড়াটিয়াগণ",
  "All tenants of the building's own spaces": "ভবনের নিজস্ব স্পেসের সব ভাড়াটিয়া",
  "Issue date": "প্রকাশের তারিখ",
  "Reference number": "রেফারেন্স নম্বর",
  "Optional. Falls back to the notice number.": "ঐচ্ছিক। না দিলে নোটিশ নম্বর ব্যবহৃত হয়।",
  "RT/2026/14": "RT/2026/14",
  "Ref {0} · {1} · delivered to {2}": "রেফ {0} · {1} · পৌঁছেছে {2} জনের কাছে",
  Notice: "নোটিশ",
  "Print signed": "স্বাক্ষরসহ ছাপুন",
  "Your building details are still loading.": "আপনার ভবনের তথ্য এখনো লোড হচ্ছে।",

  // ---- reports ----
  "Income & expense statement": "আয় ও ব্যয়ের বিবরণী",
  "Owner service-charge statement": "মালিকের সার্ভিস চার্জ বিবরণী",
  Statement: "বিবরণী",
  Preview: "প্রিভিউ",
  Income: "আয়",
  Expenses: "ব্যয়",
  "{0} entries": "{0}টি এন্ট্রি",
  "Nothing recorded.": "কিছু লেখা হয়নি।",
  "Nothing was recorded in this period. The statement will still print, showing zero.":
    "এই সময়ে কিছু লেখা হয়নি। বিবরণীটি তবুও শূন্য দেখিয়ে ছাপা হবে।",
  "Every invoice issued to one owner, what was received against each, and a running balance. The whole account is shown — a date filter would hide the opening balance, which is the number a statement exists to explain.":
    "একজন মালিককে দেওয়া প্রতিটি ইনভয়েস, প্রতিটির বিপরীতে যা পাওয়া গেছে, এবং চলতি ব্যালেন্স। পুরো হিসাবটিই দেখানো হয় — তারিখ দিয়ে ছাঁটলে প্রারম্ভিক ব্যালেন্স লুকিয়ে যেত, অথচ সেটিই বোঝানোর জন্য বিবরণী তৈরি হয়।",
  "Choose an owner.": "একজন মালিক বেছে নিন।",
  "Choose an owner…": "একজন মালিক বেছে নিন…",
  "The start date is after the end date.": "শুরুর তারিখ শেষের তারিখের পরে পড়েছে।",

  // ---- the building's own plan and billing ----
  "Your Whole Building software subscription and support contract.":
    "আপনার পুরো ভবন সফটওয়্যার সাবস্ক্রিপশন ও সাপোর্ট চুক্তি।",
  "Your Whole Building software subscription and support contract — invoices and receipts.":
    "আপনার পুরো ভবন সফটওয়্যার সাবস্ক্রিপশন ও সাপোর্ট চুক্তি — ইনভয়েস ও রিসিট।",
  "No billing contract on file": "কোনো বিলিং চুক্তি নথিভুক্ত নেই",
  "Your plan is running without a recorded term. Contact support if you need an invoice or a receipt.":
    "আপনার প্ল্যান কোনো নথিভুক্ত মেয়াদ ছাড়াই চলছে। ইনভয়েস বা রিসিট প্রয়োজন হলে সাপোর্টে যোগাযোগ করুন।",
  Expires: "মেয়াদ শেষ",
  "Days remaining": "বাকি দিন",
  "Days to pay": "পরিশোধের সময়",
  "Grace left": "অতিরিক্ত সময় বাকি",
  "First term": "প্রথম মেয়াদ",
  Renewal: "নবায়ন",
  Void: "বাতিল",
  "Nothing outstanding": "কোনো বকেয়া নেই",
  "You have no unpaid invoice right now.": "এই মুহূর্তে আপনার কোনো অপরিশোধিত ইনভয়েস নেই।",
  "Your plan runs to {0}.": "আপনার প্ল্যান {0} পর্যন্ত চলবে।",
  "Invoice #{0}": "ইনভয়েস #{0}",
  "Receipt #{0}": "রিসিট #{0}",
  "Past invoices": "পুরোনো ইনভয়েস",
  Receipts: "রিসিট",
  "Every payment we have recorded against your plan.":
    "আপনার প্ল্যানের বিপরীতে আমরা যত পেমেন্ট লিখেছি তার সবগুলো।",
  "No payments recorded yet.": "এখনো কোনো পেমেন্ট লেখা হয়নি।",
  "Amount paid": "পরিশোধিত অঙ্ক",
  "How you paid": "কীভাবে পরিশোধ করেছেন",
  "Bank transfer": "ব্যাংক ট্রান্সফার",
  Card: "কার্ড",
  "Pay online": "অনলাইনে পরিশোধ করুন",
  "Tell us you have paid": "আমাদের জানান আপনি পরিশোধ করেছেন",
  "I have paid": "আমি পরিশোধ করেছি",
  "Awaiting our confirmation": "আমাদের নিশ্চিতকরণের অপেক্ষায়",
  "Awaiting payment": "পেমেন্টের অপেক্ষায়",
  "Enter the amount you paid.": "আপনি যত টাকা পরিশোধ করেছেন তা লিখুন।",
  "Enter the transaction id or bank reference.": "লেনদেনের আইডি বা ব্যাংক রেফারেন্স লিখুন।",
  "Transaction id or bank reference": "লেনদেনের আইডি বা ব্যাংক রেফারেন্স",
  "Without this we have nothing to match against our statement.":
    "এটি ছাড়া আমাদের বিবরণীর সাথে মেলানোর মতো কিছু থাকে না।",
  "We will check it against our records and confirm.":
    "আমরা আমাদের রেকর্ডের সাথে মিলিয়ে নিশ্চিত করব।",
  "Thank you. We will confirm your payment shortly.":
    "ধন্যবাদ। আমরা শীঘ্রই আপনার পেমেন্ট নিশ্চিত করব।",
  Submit: "জমা দিন",
  "Ask us for another year, or to add maintenance & support or extra modules.":
    "আরও এক বছরের জন্য, বা রক্ষণাবেক্ষণ ও সাপোর্ট বা বাড়তি মডিউল যোগ করতে আমাদের বলুন।",
  "Nothing requested yet.": "এখনো কোনো অনুরোধ করা হয়নি।",
  "Request a renewal": "নবায়নের অনুরোধ করুন",
  "Request renewal": "নবায়নের অনুরোধ",
  "Renewal requested": "নবায়নের অনুরোধ করা হয়েছে",
  "Send request": "অনুরোধ পাঠান",
  "Request sent. We will get back to you with a quote.":
    "অনুরোধ পাঠানো হয়েছে। আমরা দরপত্রসহ আপনার সাথে যোগাযোগ করব।",
  "What do you need?": "আপনার কী প্রয়োজন?",
  "Tell us what you need.": "আপনার কী প্রয়োজন তা আমাদের জানান।",
  "Tell us the term you want, and whether to include maintenance & support or any extra modules.":
    "আপনি কত মেয়াদ চান, এবং রক্ষণাবেক্ষণ ও সাপোর্ট বা বাড়তি কোনো মডিউল রাখবেন কি না তা আমাদের জানান।",
  "e.g. Renew for another year, and add maintenance & support.":
    "যেমন: আরও এক বছরের জন্য নবায়ন করুন, সাথে রক্ষণাবেক্ষণ ও সাপোর্ট যোগ করুন।",
  "Anything we should know?": "আমাদের আর কিছু জানানোর আছে?",
  "We will reply with an itemised quote.": "আমরা বিস্তারিত দরপত্রসহ উত্তর দেব।",
  "Our reply": "আমাদের উত্তর",
  "Renew to restore full access": "সম্পূর্ণ অ্যাক্সেস ফিরে পেতে নবায়ন করুন",
  "View plan": "প্ল্যান দেখুন",
  "(by {0})": "({0}-এর মধ্যে)",
  "Your plan has been suspended. Contact support to restore access.":
    "আপনার প্ল্যান স্থগিত করা হয়েছে। অ্যাক্সেস ফিরে পেতে সাপোর্টে যোগাযোগ করুন।",
  "Your plan has lapsed. You and your flat owners are read-only until it is renewed.":
    "আপনার প্ল্যানের মেয়াদ শেষ। নবায়ন না করা পর্যন্ত আপনি ও আপনার ফ্ল্যাট মালিকগণ শুধু দেখতে পারবেন।",
  "Payment is due. {0} day left{1} before you and your flat owners are locked.":
    "পেমেন্ট বাকি। আপনি ও আপনার ফ্ল্যাট মালিকদের অ্যাকাউন্ট বন্ধ হওয়ার আগে {0} দিন বাকি{1}।",
  "Payment is due. {0} days left{1} before you and your flat owners are locked.":
    "পেমেন্ট বাকি। আপনি ও আপনার ফ্ল্যাট মালিকদের অ্যাকাউন্ট বন্ধ হওয়ার আগে {0} দিন বাকি{1}।",
  "Your plan has expired. {0} day of grace left to renew before management is locked.":
    "আপনার প্ল্যানের মেয়াদ শেষ। ব্যবস্থাপনা বন্ধ হওয়ার আগে নবায়নের জন্য {0} দিন বাকি।",
  "Your plan has expired. {0} days of grace left to renew before management is locked.":
    "আপনার প্ল্যানের মেয়াদ শেষ। ব্যবস্থাপনা বন্ধ হওয়ার আগে নবায়নের জন্য {0} দিন বাকি।",
  "Your plan expires in {0} day. Request a renewal to avoid interruption.":
    "আপনার প্ল্যানের মেয়াদ {0} দিনে শেষ হবে। বিঘ্ন এড়াতে নবায়নের অনুরোধ করুন।",
  "Your plan expires in {0} days. Request a renewal to avoid interruption.":
    "আপনার প্ল্যানের মেয়াদ {0} দিনে শেষ হবে। বিঘ্ন এড়াতে নবায়নের অনুরোধ করুন।",
  "Cannot be a future date.": "ভবিষ্যতের তারিখ দেওয়া যাবে না।",

  // ---- one owner, several flats (ADD_BUILDING_OWNER_FLATS.sql) ----
  Flats: "ফ্ল্যাটসমূহ",
  "Your flats": "আপনার ফ্ল্যাটসমূহ",
  "Add flat": "ফ্ল্যাট যোগ করুন",
  "Choose a flat…": "একটি ফ্ল্যাট বেছে নিন…",
  "Choose a flat.": "একটি ফ্ল্যাট বেছে নিন।",
  "The flat needs a number.": "ফ্ল্যাটের একটি নম্বর প্রয়োজন।",
  "No flats yet. Add one so this owner can be billed.":
    "এখনো কোনো ফ্ল্যাট নেই। এই মালিককে বিল করতে একটি যোগ করুন।",
  "One login covers all of them. Each flat is billed its own service charge.":
    "একটি লগইনেই সবগুলো চলবে। প্রতিটি ফ্ল্যাটের নিজস্ব সার্ভিস চার্জ বিল করা হয়।",
  Deactivate: "নিষ্ক্রিয় করুন",
  "The flat stops being billed. Its property, tenant and rent history stay in the owner's own dashboard.":
    "ফ্ল্যাটটির বিল করা বন্ধ হবে। এর সম্পত্তি, ভাড়াটিয়া ও ভাড়ার ইতিহাস মালিকের নিজের ড্যাশবোর্ডে থেকে যাবে।",
  "Flat total": "ফ্ল্যাটের মোট",
  "Total across all flats": "সব ফ্ল্যাট মিলিয়ে মোট",

  // ---- self-occupied: the owner lives in it themselves (ADD_PROPERTY_SELF_OCCUPIED.sql) ----
  "Self-occupied": "নিজে থাকেন",
  "I live here": "আমি এখানে থাকি",
  "Mark available": "ভাড়ার জন্য খুলুন",
  "Marked as self-occupied.": "নিজে থাকেন হিসেবে চিহ্নিত হয়েছে।",
  "Marked as available to let.": "ভাড়া দেওয়ার জন্য উন্মুক্ত করা হয়েছে।",
  "{0} occupied": "{0}টি ভাড়া হয়েছে",
  "{0} self-occupied": "{0}টিতে নিজে থাকেন",
  "{0} vacant": "{0}টি খালি",
  "{0} of {1} units filled": "{1}টির মধ্যে {0}টি ভাড়া হয়েছে",
  "This flat has a tenant. Vacate it first, then mark it as self-occupied.":
    "এই ফ্ল্যাটে ভাড়াটিয়া আছেন। আগে খালি করুন, তারপর নিজে থাকেন হিসেবে চিহ্নিত করুন।",
  "Only a flat inside a building can be marked as self-occupied.":
    "শুধু ভবনের ভেতরের ফ্ল্যাটকেই নিজে থাকেন হিসেবে চিহ্নিত করা যায়।",
  // ---------------------------------------------------------------- owner overview hub
  // The launcher screen: the landlord strip, the red section banner, the money pair, the
  // occupancy line and the tile subtitles. Numbers stay in Western digits per the note at the
  // top of this file, so "24/7" is left as-is inside its Bangla phrase.
  "Active Landlord": "সক্রিয় বাড়িওয়ালা",
  Landlord: "বাড়িওয়ালা",
  Live: "লাইভ",
  "Summary of rent, properties & finances": "ভাড়া, সম্পত্তি ও আর্থিক সারসংক্ষেপ",
  "Expected / month": "প্রত্যাশিত / মাস",
  "{0} unpaid invoice": "{0}টি অপরিশোধিত ইনভয়েস",
  "{0} unpaid invoices": "{0}টি অপরিশোধিত ইনভয়েস",
  "{0} unit": "{0}টি ইউনিট",
  "{0} units": "{0}টি ইউনিট",
  "{0}% Occupied": "{0}% ভাড়া হয়েছে",
  "Occupancy: {0}% ({1} of {2} units filled)":
    "দখল অবস্থা: {0}% ({2}টির মধ্যে {1}টি ভাড়া হয়েছে)",
  All: "সব",
  "{0} registered": "{0}টি নিবন্ধিত",
  "{0} resident": "{0} জন বাসিন্দা",
  "{0} residents": "{0} জন বাসিন্দা",
  "{0} due": "{0} বকেয়া",
  "{0} active": "{0}টি চলমান",
  "Send alerts": "সতর্কবার্তা পাঠান",
  "Scheduled push": "নির্ধারিত নোটিফিকেশন",
  "Guards & maids": "গার্ড ও গৃহকর্মী",
  "Ledger & dues": "খতিয়ান ও বকেয়া",
  "Building dues": "ভবনের বকেয়া",
  "Your subscription": "আপনার সাবস্ক্রিপশন",
  "24/7 Call line": "24/7 কল লাইন",
  Preferences: "পছন্দসমূহ",
  // ---------------------------------------------------------------- online payment (UddoktaPay)
  // The owner's choice of payment method, the hand-off to the gateway, and the two pages the
  // gateway sends them back to. "UddoktaPay" itself is never translated — it is a company name.
  "Choose how you would like to pay.": "আপনি কীভাবে পরিশোধ করতে চান তা বেছে নিন।",
  "Card, bKash, Nagad and more. Your plan turns on straight away.":
    "কার্ড, বিকাশ, নগদ ও আরও অনেক কিছু। আপনার প্ল্যান সঙ্গে সঙ্গেই চালু হয়ে যাবে।",
  "Send the money yourself": "নিজে টাকা পাঠান",
  "Pay into our {0} number, then send us the transaction id. We activate it after checking.":
    "আমাদের {0} নম্বরে টাকা পাঠিয়ে ট্রানজেকশন আইডি আমাদের দিন। যাচাই করে আমরা প্ল্যান চালু করে দেব।",
  "You will be taken to our payment partner to finish this securely. Your plan turns on as soon as the payment goes through.":
    "নিরাপদে পরিশোধ শেষ করতে আপনাকে আমাদের পেমেন্ট পার্টনারের কাছে নেওয়া হবে। পেমেন্ট সম্পন্ন হওয়ামাত্র আপনার প্ল্যান চালু হয়ে যাবে।",
  "Continue to payment": "পেমেন্টে এগিয়ে যান",
  "Choose another way to pay": "অন্য উপায়ে পরিশোধ করুন",
  "Online payment is not available right now.": "এই মুহূর্তে অনলাইন পেমেন্ট চালু নেই।",

  // Return page
  "Confirming your payment…": "আপনার পেমেন্ট যাচাই করা হচ্ছে…",
  "Payment is still processing": "পেমেন্ট এখনো প্রক্রিয়াধীন",
  "We could not confirm this payment": "এই পেমেন্ট নিশ্চিত করা যায়নি",
  "Your plan is now active. Thank you!": "আপনার প্ল্যান এখন সক্রিয়। ধন্যবাদ!",
  "This payment has not finished yet. If money has left your account it will be applied automatically.":
    "এই পেমেন্ট এখনো শেষ হয়নি। আপনার অ্যাকাউন্ট থেকে টাকা কেটে থাকলে তা আপনা-আপনিই যোগ হয়ে যাবে।",
  "This payment did not go through. Nothing has been charged.":
    "এই পেমেন্ট সম্পন্ন হয়নি। আপনার কাছ থেকে কোনো টাকা কাটা হয়নি।",
  "We could not match this payment to an order. Please contact support.":
    "এই পেমেন্টের সঙ্গে কোনো অর্ডার মেলানো যায়নি। অনুগ্রহ করে সহায়তায় যোগাযোগ করুন।",
  "We could not confirm your payment just now. If money has left your account it will be applied shortly.":
    "এই মুহূর্তে আপনার পেমেন্ট নিশ্চিত করা যায়নি। আপনার অ্যাকাউন্ট থেকে টাকা কেটে থাকলে তা শীঘ্রই যোগ হয়ে যাবে।",
  "This link is missing its payment reference.": "এই লিংকে পেমেন্ট রেফারেন্স নেই।",
  "Reference: {0}": "রেফারেন্স: {0}",
  "Back to my plan": "আমার প্ল্যানে ফিরে যান",

  // Cancel page
  "Payment cancelled": "পেমেন্ট বাতিল হয়েছে",
  "Nothing has been charged and your plan has not changed. You can try again whenever you are ready.":
    "কোনো টাকা কাটা হয়নি এবং আপনার প্ল্যানেও কোনো পরিবর্তন হয়নি। আপনি প্রস্তুত হলে আবার চেষ্টা করতে পারেন।",

  // ---------------------------------------------------------------- tenant home hub
  // The Home tab rebuilt as a launcher (app/tenant/page.tsx, HomeTab). Numbers stay Western
  // digits, per this file’s standing rule; ordinalDay() still emits an English suffix (“5th”),
  // which is why the next-bill sentence puts the date before তারিখে rather than inflecting it.
  "Your rent, requests & notices": "আপনার ভাড়া, অনুরোধ ও নোটিশ",
  "Flat {0}": "ফ্ল্যাট {0}",
  "{0}/month": "{0}/মাস",
  "Rent + service charge": "ভাড়া + সার্ভিস চার্জ",
  "All settled": "সব পরিশোধিত",
  "Awaiting confirmation": "নিশ্চিতকরণের অপেক্ষায়",
  "Rent for {0}: {1} of {2} paid": "{0} মাসের ভাড়া: {2} এর মধ্যে {1} পরিশোধিত",
  "No rent due — next bill on the {0}": "কোনো ভাড়া বাকি নেই — পরবর্তী বিল {0} তারিখে",
  "No rent due right now.": "এই মুহূর্তে কোনো ভাড়া বাকি নেই।",
  "Agreements & receipts": "চুক্তি ও রসিদ",
  "Request": "অনুরোধ",

  // ---------------------------------------------------------------- building overview hub
  // The building console landing screen rebuilt as a launcher (app/building/page.tsx,
  // OverviewTab). Bangla has no plural -s, so each singular/plural English pair maps to one
  // Bangla string — both forms still need their own key, because the English is the key.
  "Your building": "আপনার ভবন",
  "Add owner": "মালিক যোগ করুন",
  "Add an address in Settings so it prints on your notices.":
    "সেটিংসে ঠিকানা যোগ করুন যাতে তা আপনার নোটিশে ছাপা হয়।",
  "Service charge, owners & building finances": "সার্ভিস চার্জ, মালিক ও ভবনের হিসাব",
  "Sum of every active flat": "প্রতিটি সক্রিয় ফ্ল্যাটের যোগফল",
  "Collection: {0}% ({1} of {2} invoices settled)":
    "আদায়: {0}% ({2}টির মধ্যে {1}টি ইনভয়েস পরিশোধিত)",
  "No service-charge invoices raised yet.": "এখনো কোনো সার্ভিস চার্জ ইনভয়েস তৈরি হয়নি।",
  "{0} flat": "{0}টি ফ্ল্যাট",
  "{0} flats": "{0}টি ফ্ল্যাট",
  "{0} owner": "{0} জন মালিক",
  "{0} owners": "{0} জন মালিক",
  "{0} unpaid": "{0}টি অপরিশোধিত",
  "{0} building-owned unit": "{0}টি ভবন-মালিকানাধীন ইউনিট",
  "{0} building-owned units": "{0}টি ভবন-মালিকানাধীন ইউনিট",
  "Statements & income": "বিবরণী ও আয়",
  "Amenities & sources": "সুবিধা ও উৎস",
  // The Plan tile's one line of detail, in the order the console checks them.
  "Locked — renew to continue": "লক করা — চালিয়ে যেতে নবায়ন করুন",
  "{0} days left in grace": "গ্রেস পিরিয়ডে {0} দিন বাকি",
  "{0} days left": "{0} দিন বাকি",
  "Active until {0}": "{0} পর্যন্ত সক্রিয়",

  // The brand lock-up doubles as the way home on the public pages (WordmarkLink in ui.tsx).
  // Distinct from "Go to sign in" above, which names one destination; this one resolves to
  // whichever console the visitor belongs to.
  "Go to home": "হোমে যান",

  // ---------------------------------------------------------------- payment cancel
  // The cancel page writes now; it used to be static. See ADD_PAYMENT_CANCELLED.sql for why.
  "Cancelling…": "বাতিল করা হচ্ছে…",
  "One moment — we are releasing your payment attempt.":
    "একটু অপেক্ষা করুন — আপনার পেমেন্ট প্রচেষ্টাটি বাতিল করা হচ্ছে।",
  "Your payment went through": "আপনার পেমেন্ট সম্পন্ন হয়েছে",
  "This payment completed before it was cancelled, so your plan is active. Nothing further is needed.":
    "বাতিল করার আগেই এই পেমেন্টটি সম্পন্ন হয়ে গিয়েছিল, তাই আপনার প্ল্যান সক্রিয় আছে। আর কিছু করার প্রয়োজন নেই।",
  // The no-transaction-id twin of the banner above: an online payment has no typed reference
  // to quote back, so the clause is dropped rather than filled with a placeholder.
  "We've received your payment for the {0} plan ({1}). Our team will review and activate it shortly.":
    "আপনার {0} প্ল্যানের পেমেন্ট আমরা পেয়েছি ({1})। আমাদের টিম যাচাই করে শীঘ্রই এটি চালু করবে।",
  "Paying online activates your plan straight away. A bKash transfer is activated once our team confirms it. The free plan never expires; paid plans renew on their billing interval and get a {0}-day grace period after expiry. A one-time plan can only be taken once — when it ends you move to the free plan and choose again.":
    "অনলাইনে পেমেন্ট করলে আপনার প্ল্যান সঙ্গে সঙ্গেই চালু হয়। bKash-এ পাঠালে আমাদের টিম নিশ্চিত করার পর চালু হয়। ফ্রি প্ল্যানের মেয়াদ কখনো শেষ হয় না; পেইড প্ল্যান তার বিলিং সময় অনুযায়ী নবায়ন হয় এবং মেয়াদ শেষে {0} দিনের অতিরিক্ত সময় পায়। এককালীন প্ল্যান একবারই নেওয়া যায় — মেয়াদ শেষ হলে আপনি ফ্রি প্ল্যানে ফিরে গিয়ে আবার বেছে নেবেন।",

  // The payment result pages return to the Plan tab on their own after 30s.
  "Returning automatically in {0}s": "{0} সেকেন্ডে স্বয়ংক্রিয়ভাবে ফিরে যাবে",

  // ---------------------------------------------------------------- about us
  // Two keys for one page, on purpose: the compact links row (Privacy · Terms · About) needs a
  // short word, while the document footer has room for the full phrase. পরিচিতি is the short one.
  "About": "পরিচিতি",
  "About us": "আমাদের সম্পর্কে",

  // ---------------------------------------------------------------- tenant report filters
  "Active tenant reports": "সক্রিয় ভাড়াটিয়া প্রতিবেদন",
  "Rent collected and balances for assigned tenants, month by month.": "নিয়োগকৃত ভাড়াটিয়াদের সংগৃহীত ভাড়া ও বাকি, মাস অনুযায়ী।",
  "Report": "প্রতিবেদন",
  "Summary": "সারাংশ",
  "Year": "বছর",
  "From month": "শুরুর মাস",
  "To month": "শেষের মাস",
  "All active tenants": "সব সক্রিয় ভাড়াটিয়া",
  "Generate report": "প্রতিবেদন তৈরি করুন",
  "Print report": "প্রতিবেদন প্রিন্ট",
  "Monthly summary": "মাসিক সারাংশ",
  "No active tenants": "কোনো সক্রিয় ভাড়াটিয়া নেই",
  "Assign a tenant to a property first — unassigned tenants cannot be billed or reported here.": "প্রথমে একজন ভাড়াটিয়াকে সম্পত্তিতে নিয়োগ করুন — বিনা সম্পত্তির ভাড়াটিয়ার চালান বা প্রতিবেদন করা যায় না।",
  "The start month must be before the end month.": "শুরুর মাস শেষের মাসের আগে হতে হবে।",
  "Total due": "মোট বকেয়া",

  // ---------------------------------------------------------------- onboarding banner & proof types
  "Banners": "ব্যানার",
  "Coupons": "কুপন",
  "Pick an offer below, or type a code you were given.": "নিচের অফার বেছে নিন, অথবা আপনাকে দেওয়া কোড লিখুন।",
  "Save {0} · Pay {1}": "{0} সাশ্রয় · {1} প্রদেয়",
  "Once per owner": "প্রতি মালিকের একবার",
  "Use": "ব্যবহার করুন",
  "No offers are listed for you right now. You can still enter a code below.": "এখন আপনার জন্য কোনো অফার তালিকাভুক্ত নেই। নিচে কোড লিখে ব্যবহার করতে পারেন।",
  "Or enter a code": "অথবা কোড লিখুন",
  "Browse coupons": "কুপন দেখুন",
  "Change coupon": "কুপন বদলান",
  "Have a coupon?": "কুপন আছে?",
  "Enter coupon code": "কুপনের কোড লিখুন",
  "Enter a coupon code.": "কুপনের কোড লিখুন।",
  "Apply": "প্রয়োগ করুন",
  "Remove coupon": "কুপন সরান",
  "Coupon applied — you saved {0}.": "কুপন প্রয়োগ হয়েছে — আপনি {0} সাশ্রয় করেছেন।",
  "You save {0}": "আপনি {0} সাশ্রয় করছেন",
  "This coupon covers the full price. Redeem it to activate your plan right away.": "এই কুপন পুরো দাম কভার করে। এখনই প্ল্যান চালু করতে এটি ব্যবহার করুন।",
  "Redeem coupon": "কুপন ব্যবহার করুন",
  "Coupon redeemed — your plan is now active.": "কুপন ব্যবহার হয়েছে — আপনার প্ল্যান এখন চালু আছে।",
  "Onboarding documents need attention": "নথি জমার কাজ বাকি আছে",
  "You have {0} onboarding document(s) to submit or re-submit.": "আপনার {0} টি নথি জমা বা আবার জমা দেওয়ার বাকি আছে।",
  "You have {0} onboarding item(s) awaiting confirmation and {1} deletion request(s).": "আপনার {0} টি আইটেম নিশ্চিতকরণের অপেক্ষায় এবং {1} টি মুছে ফেলার অনুরোধ আছে।",
  "Required proof": "প্রয়োজনীয় প্রমাণ",
  "Requested": "চাওয়া হয়েছে",
  "Photo / file": "ছবি / ফাইল",
  "Hard copy": "হার্ড কপি",
  "Both (photo + hard copy)": "দুটোই (ছবি + হার্ড কপি)",
  "Photo + hard copy": "ছবি + হার্ড কপি",
  "For Both, the tenant uploads a photo AND confirms physical handover.": "দুটোই বেছে নিলে ভাড়াটিয়াকে ছবি আপলোড এবং হার্ড কপি হস্তান্তর নিশ্চিত করতে হবে।",
  "Hard copy handed over": "হার্ড কপি হস্তান্তর করা হয়েছে",
  "Not submitted": "জমা দেওয়া হয়নি",
  "I handed over the hard copy to my owner": "আমি বাড়ির মালিককে হার্ড কপি দিয়েছি",
  "Confirm the hard-copy handover as well.": "হার্ড কপি হস্তান্তরও নিশ্চিত করুন।",
  "Change proof": "প্রমাণ বদলান",
  "Change required proof": "প্রয়োজনীয় প্রমাণ বদলান",
  "Changing what is required resets this item to pending and asks the tenant for the new proof.": "প্রয়োজনীয় প্রমাণ বদলালে আইটেমটি আবার বাকি হয় এবং ভাড়াটিয়ার কাছে নতুন প্রমাণ চাওয়া হয়।",
  "Save proof requirement": "প্রমাণের শর্ত সংরক্ষণ",
  "Requested proof updated.": "চাওয়া প্রমাণ বদলানো হয়েছে।",
  "After you submit, your owner will verify and confirm receipt.": "জমা দেওয়ার পর বাড়ির মালিক যাচাই করে গ্রহণ নিশ্চিত করবেন।",

  // ---------------------------------------------------------------- onboarding pending & deletion
  "You have {0} onboarding document(s) to submit or re-submit. Tap to open them.": "আপনার {0} টি নথি জমা বা আবার জমা দেওয়ার বাকি আছে। খুলতে টাপ করুন।",
  "You have {0} onboarding item(s) awaiting confirmation and {1} deletion request(s). Tap to open them.": "আপনার কাছে {0} টি আইটেম নিশ্চিতকরণের অপেক্ষায় এবং {1} টি মুছে ফেলার অনুরোধ আছে। খুলতে টাপ করুন।",
  "submissions": "টি জমা",
  "Deleted by owner": "মালিকের দ্বারা মুছে ফেলা",
  "Deleted items": "মুছে ফেলা আইটেম",
  "Deletion requested": "মুছে ফেলার অনুরোধ",
  "Request delete": "মুছে ফেলার অনুরোধ",
  "Cancel delete request": "অনুরোধ প্রত্যাহার",
  "Delete request cancelled.": "মুছে ফেলার অনুরোধ প্রত্যাহার করা হয়েছে।",
  "Delete request sent for admin approval.": "প্রশাসকের অনুমোদনের জন্য অনুরোধ পাঠানো হয়েছে।",
  "Delete request rejected": "মুছে ফেলার অনুরোধ প্রত্যাখ্যাত",
  "An administrator must approve this. The item stays on the tenant's view marked deleted, and its history is kept.": "এটি প্রশাসক অনুমোদন করবেন। ভাড়াটিয়ার পাতায় আইটেমটি 'মালিকের দ্বারা মুছে ফেলা' হিসেবে থাকবে এবং ইতিহাস সংরক্ষিত থাকবে।",
  "e.g. Duplicate item": "যেমন: ডুপ্লিকেট আইটেম",
  "Give a reason for deleting this item.": "এই আইটেম মুছে ফেলার কারণ দিন।",
  "Send delete request": "অনুরোধ পাঠান",
  "Reason": "কারণ",

  // ---------------------------------------------------------------- tenant onboarding checklist
  "Choose a tenant first.": "প্রথমে একজন ভাড়াটিয়া বাছুন।",
  "Save as template": "টেমপ্লেট হিসেবে সংরক্ষণ",
  "Optional — name this item list for future tenants.": "ঐচ্ছিক — ভবিষ্যতের ভাড়াটিয়াদের জন্য এই তালিকার নাম দিন।",
  "e.g. Standard apartment handover": "যেমন: সাধারণ অ্যাপার্টমেন্ট হস্তান্তর",
  "Saved templates": "সংরক্ষিত টেমপ্লেট",
  "items": "টি আইটেম",
  "Edit template": "টেমপ্লেট সম্পাদনা",
  "Save template": "টেমপ্লেট সংরক্ষণ",
  "Template name": "টেমপ্লেটের নাম",
  "Template saved.": "টেমপ্লেট সংরক্ষিত।",
  "Delete template?": "টেমপ্লেট মুছে ফেলবেন?",
  "Delete {0}? Existing tenant checklists are not affected.": "{0} মুছে ফেলবেন? বিদ্যমান ভাড়াটিয়াদের তালিকা প্রভাবিত হবে না।",
  "Template deleted.": "টেমপ্লেট মুছে ফেলা হয়েছে।",
  "Onboarding": "নথি জমা",
  "Onboarding & documents": "নথি জমা ও কাগজপত্র",
  "Tenant onboarding": "ভাড়াটিয়ার নথি জমা",
  "Your documents": "আপনার কাগজপত্র",
  "Submit the documents your owner asked for and track their confirmation.": "বাড়ির মালিকের চাওয়া নথিগুলো জমা দিন এবং নিশ্চিতকরণ দেখুন।",
  "Assign a checklist, confirm received documents, or re-request a fresh copy.": "তালিকা বানান, পাওয়া নথি নিশ্চিত করুন, বা নতুন কপি চান।",
  "Add checklist items": "তালিকায় আইটেম যোগ",
  "Choose a tenant…": "একজন ভাড়াটিয়া বাছুন…",
  "Choose a tenant above to create their onboarding checklist.": "তালিকা তৈরি করতে উপরে একজন ভাড়াটিয়া বাছুন।",
  "Your owner has not assigned any onboarding documents yet.": "আপনার বাড়ির মালিক এখনো কোনো নথির তালিকা দেননি।",
  "Reusable template": "পুনর্ব্যবহারযোগ্য টেমপ্লেট",
  "Custom / built-in defaults": "নিজস্ব / ডিফল্ট তালিকা",
  "Custom items": "নিজস্ব আইটেম",
  "One item per line. Leave blank to use the built-in defaults.": "এক লাইনে একটি আইটেম। খালি রাখলে ডিফল্ট তালিকা ব্যবহার হবে।",
  "One item per line": "এক লাইনে একটি আইটেম",
  "Create checklist": "তালিকা তৈরি করুন",
  "{0} checklist item(s) added": "{0} টি আইটেম যোগ করা হয়েছে",
  "Choose a template or enter item titles.": "একটি টেমপ্লেট বাছুন বা আইটেমের নাম লিখুন।",
  "No checklist items yet": "এখনো কোনো আইটেম নেই",
  "No checklist items yet.": "এখনো কোনো আইটেম নেই।",
  "Onboarding checklists are not set up yet. Run ADD_ONBOARDING_CHECKLIST.sql first.": "নথি তালিকা এখনো সেট করা হয়নি। প্রথমে ADD_ONBOARDING_CHECKLIST.sql চালান।",
  "Version": "সংস্করণ",
  "File uploaded": "ফাইল আপলোড",
  "Physical handover": "সামনাসামনি হস্তান্তর",
  "View file": "ফাইল দেখুন",
  "history entries": "টি ইতিহাস",
  "Submit document": "নথি জমা দিন",
  "Confirm receipt?": "প্রাপ্তি নিশ্চিত করবেন?",
  "Confirm that {0} has been received? It will be timestamped and locked.": "{0} পাওয়া গেছে বলে নিশ্চিত করবেন? তারিখসহ লক করা হবে।",
  "Item confirmed and locked.": "আইটেম নিশ্চিত ও লক করা হয়েছে।",
  "Re-request": "আবার চান",
  "Re-request item": "আইটেম আবার চান",
  "Re-request reason": "পুনরায় চাওয়ার কারণ",
  "Reason for re-request": "পুনরায় চাওয়ার কারণ",
  "The tenant sees this reason and can submit a new version.": "ভাড়াটিয়া এই কারণ দেখে নতুন সংস্করণ জমা দিতে পারবেন।",
  "Re-requested.": "পুনরায় চাওয়া হয়েছে।",
  "Pending": "বাকি",
  "Re-requested": "পুনরায় চাওয়া হয়েছে",
  "Upload a file": "ফাইল আপলোড করুন",
  "Choose a file first.": "প্রথমে একটি ফাইল বাছুন।",
  "Optional — anything that helps your owner check this.": "ঐচ্ছিক — যা মালিকের যাচাইয়ে সাহায্য করে।",
  "Send for confirmation": "নিশ্চিতকরণের জন্য পাঠান",
  "Submitted for owner confirmation.": "মালিকের নিশ্চিতকরণের জন্য পাঠানো হয়েছে।",
  "Handover summary": "হস্তান্তর সারাংশ",
  "Document handover summary": "নথি হস্তান্তর সারাংশ",
  "Document Handover Summary": "নথি হস্তান্তর সারাংশ",
  "Document Handover Summary / Receipt": "নথি হস্তান্তর সারাংশ / রিসিট",
  "Acknowledgement": "স্বীকারোক্তি",
  "Confirmed items": "নিশ্চিত আইটেম",
  "Pending / re-requested": "বাকি / পুনরায় চাওয়া",
  "Item": "আইটেম",
  "Submission type": "জমার ধরন",
  "Submitted": "জমার তারিখ",
  "Owner signature": "মালিকের স্বাক্ষর",
  "Tenant signature": "ভাড়াটিয়ার স্বাক্ষর",
  "I acknowledge that the documents listed above were handed over / submitted for this tenancy. Confirmed items are recorded above. The following items are still pending or re-requested and must be completed before the handover is considered complete:": "আমি স্বীকার করছি যে উপরের তালিকাভুক্ত নথিগুলো এই ভাড়া চুক্তির জন্য হস্তান্তর / জমা দেওয়া হয়েছে। নিশ্চিত আইটেমগুলো উপরে রেকর্ড করা আছে। নিচের আইটেমগুলো এখনো বাকি বা পুনরায় চাওয়া হয়েছে এবং হস্তান্তর সম্পূর্ণ হতে হলে এগুলো সম্পন্ন করতে হবে:",
  "স্বীকারোক্তি (বাংলা)": "স্বীকারোক্তি (বাংলা)",
  "আমি স্বীকার করছি যে উপরের তালিকাভুক্ত নথিগুলো এই ভাড়া চুক্তির জন্য হস্তান্তর / জমা দেওয়া হয়েছে। নিশ্চিত আইটেমগুলো উপরে রেকর্ড করা আছে। নিচের আইটেমগুলো এখনো বাকি বা পুনরায় চাওয়া হয়েছে এবং হস্তান্তর সম্পূর্ণ হতে হলে এগুলো সম্পন্ন করতে হবে:": "আমি স্বীকার করছি যে উপরের তালিকাভুক্ত নথিগুলো এই ভাড়া চুক্তির জন্য হস্তান্তর / জমা দেওয়া হয়েছে। নিশ্চিত আইটেমগুলো উপরে রেকর্ড করা আছে। নিচের আইটেমগুলো এখনো বাকি বা পুনরায় চাওয়া হয়েছে এবং হস্তান্তর সম্পূর্ণ হতে হলে এগুলো সম্পন্ন করতে হবে:",

  // ---------------------------------------------------------------- bulk rent receipts
  "Show preview": "প্রিভিউ দেখান",
  "Hide preview": "প্রিভিউ লুকান",
  "Bulk rent receipts": "একাধিক ভাড়ার রিসিট",
  "My rent receipts": "আমার ভাড়ার রিসিট",
  "Your rent receipts": "আপনার ভাড়ার রিসিট",
  "Rent receipts": "ভাড়ার রিসিট",
  "Bari360 Rent Receipt": "Bari360 ভাড়ার রিসিট",
  "Print / save PDF": "প্রিন্ট / PDF সংরক্ষণ",
  "No receipts to print.": "প্রিন্ট করার রিসিট নেই।",
  "{0} receipts ready to print": "{0} টি রিসিট প্রিন্টের জন্য প্রস্তুত",
  "Active tenant": "সক্রিয় ভাড়াটিয়া",
  "All months in range": "নির্বাচিত সময়ের সব মাস",
  "Blank book": "খালি রিসিট বই",
  "Copy layout": "কপির বিন্যাস",
  "Dual copy: landlord + tenant": "দুই কপি: মালিক + ভাড়াটিয়া",
  "Tenant copy only": "শুধু ভাড়াটিয়ার কপি",
  "Generate receipts": "রিসিট তৈরি করুন",
  "Installments": "কিস্তি",
  "Months to include": "অন্তর্ভুক্ত মাস",
  "Paid / partial months only": "শুধু পরিশোধিত / আংশিক মাস",
  "Pre-print a blank receipt book, or reprint recorded receipts for your tenants.": "আগামী বছরের জন্য খালি রিসিট বই প্রিন্ট করুন, অথবা ভাড়াটিয়াদের পুরোনো রিসিট আবার প্রিন্ট করুন।",
  "Pre-printed blank book": "আগে প্রিন্ট করা খালি বই",
  "Print or save all of your rent receipts for a period in one go.": "একবারে আপনার নির্বাচিত সময়ের সব রিসিট প্রিন্ট বা সংরক্ষণ করুন।",
  "Printing a receipt book is a desktop task. Open this page on a computer.": "রিসিট বই প্রিন্ট করা কম্পিউটারের কাজ। কম্পিউটারে এই পাতা খুলুন।",
  "Receipt mode": "রিসিটের ধরন",
  "Recorded payments": "রেকর্ড করা বিনিময়",
  "Billing Month": "চালানের মাস",
  "Due Balance": "বাকি অর্থ",
  "Final Payment": "চূড়ান্ত বিনিময়",
  "Installment {0}": "{0}তম কিস্তি",
  "Landlord Signature": "মালিকের স্বাক্ষর",
  "Monthly Rent": "মাসিক ভাড়া",
  "Payment History": "বিনিময়ের ইতিহাস",
  "Receipt No.": "রিসিট নম্বর",
  "Received By (Landlord)": "গ্রহণকারী (মালিক)",
  "Tenant Signature": "ভাড়াটিয়ার স্বাক্ষর",
  "OFFICE / LANDLORD COPY": "অফিস / মালিকের কপি",
  "TENANT COPY": "ভাড়াটিয়ার কপি",

  // ---------------------------------------------------------------- tenant reports (print + UI)
  "Property management, made simple.": "সম্পত্তি ব্যবস্থাপনা, সহজভাবে।",
  "Printed": "মুদ্রিত",
  "NID": "এনআইডি",
  "Property / Unit": "সম্পত্তি / ইউনিট",
  "Move-in": "প্রবেশের তারিখ",
  "Total rent collected": "মোট সংগৃহীত ভাড়া",
  "Number of dues": "বকেয়া মাসের সংখ্যা",
  "Number of partial payments": "আংশিক বিনিময়ের সংখ্যা",
  "Amount to be collected": "সংগ্রহের বাকি অর্থ",
  "N/A": "প্রযোজ্য নয়",
  "Bill not generated": "চালান তৈরি হয়নি",
  "Extra": "অতিরিক্ত",
  "Upcoming": "আগামী",
  "Partial": "আংশিক",
  "No payments recorded": "কোনো বিনিময় রেকর্ড নেই",
  "Active Tenant Details Report": "সক্রিয় ভাড়াটিয়া বিশদ প্রতিবেদন",
  "Active Tenant Summary Report": "সক্রিয় ভাড়াটিয়া সারাংশ প্রতিবেদন",
  "No active tenants match these filters.": "এই ফিল্টারে কোনো সক্রিয় ভাড়াটিয়া পাওয়া যায়নি।",

  // ---------------------------------------------------------------- mobile app hand-off
  "Open Bari360 as an app": "Bari360 অ্যাপে খুলুন",
  "Install the app for a faster experience, or keep using this browser.": "দ্রুত ব্যবহারের জন্য অ্যাপ ইনস্টল করুন, অথবা এই ব্রাউজারেই চালিয়ে যান।",
  "Open in app": "অ্যাপে খুলুন",
  "Continue in browser": "ব্রাউজারে চালিয়ে যান",
  "Download app": "অ্যাপ ডাউনলোড",

  // ---------------------------------------------------------------- overview help card
  "Need a hand?": "সাহায্য লাগছে?",
  "Open help guides": "সাহায্য গাইড খুলুন",
  "Short guides on adding properties, tenants, invoices and getting paid.": "সম্পত্তি, ভাড়াটিয়া, চালান ও বিনিময় নিয়ে ছোট গাইড।",
  "Short guides on your rent, how to pay, and how to flag a payment.": "ভাড়া, বিনিময় ও পেমেন্ট জানানোর ছোট গাইড।",
  "Short guides on flats, service charge, payment claims and reports.": "ফ্ল্যাট, সার্ভিস চার্জ, বিনিময় দাবি ও রিপোর্টের ছোট গাইড।",

  // ---------------------------------------------------------------- help page
  "Help": "সাহায্য",
  "Short guides for each role. Choose yours below.": "প্রতিটি ভূমিকার জন্য ছোট গাইড। নিচে আপনারটি বাছুন।",
  "Choose your role": "আপনার ভূমিকা বাছুন",

  // ---------------------------------------------------------------- building credential invites
  "Invite flat owner on WhatsApp?": "ফ্ল্যাট মালিককে WhatsApp-এ আমন্ত্রণ করবেন?",
  "This generates a fresh password for {0} and opens WhatsApp with their login details. Their login ID stays the same.": "এটি {0} এর জন্য নতুন পাসওয়ার্ড তৈরি করবে এবং লগইনের তথ্য নিয়ে WhatsApp খুলবে। তাদের লগইন আইডি অপরিবর্তিত থাকবে।",
  "No valid WhatsApp number — showing the credentials here instead.": "এই ফোন নম্বরে WhatsApp পাওয়া যাবে না। তথ্য এখানেই দেখানো হচ্ছে।",
  "No valid WhatsApp number — showing the passcode here instead.": "এই ফোন নম্বরে WhatsApp পাওয়া যাবে না। পাসকোড এখানেই দেখানো হচ্ছে।",
  "Hello {name}, your Bari360 building login is {login} and password {password}. Open the app to see your service charge: {url}": "নমস্কার {name}, আপনার Bari360 বিল্ডিং লগইন: {login}, পাসওয়ার্ড: {password}। সার্ভিস চার্জ দেখতে অ্যাপ খুলুন: {url}",
  "Share these credentials": "এই তথ্যগুলো শেয়ার করুন",
  "This phone cannot receive WhatsApp. Copy the details below and send them to {0} yourself.": "এই ফোনে WhatsApp পাওয়া যাবে না। নিচের তথ্যগুলো কপি করে {0} কে নিজে পাঠান।",
  "I have written them down": "আমি লিখে নিয়েছি",
  "Could not get a passcode. Try Reset passcode again.": "পাসকোড পাওয়া যায়নি। আবার Passcode চাপুন।",
  "Hello {tenant}, your Bari360 login for {building} is phone {phone} and passcode {code}. Open the app to see your rent: {url}": "নমস্কার {tenant}, {building} এর জন্য আপনার Bari360 লগইন: ফোন {phone}, পাসকোড {code}। ভাড়া দেখতে অ্যাপ খুলুন: {url}",

  // ---------------------------------------------------------------- building first-use
  "Set up your building": "আপনার বিল্ডিং সেট করুন",
  "Four steps to get your building running in Bari360. Hide it at any time.": "Bari360-এ বিল্ডিং চালু করতে চারটি ধাপ। চাইলে যেকোনো সময় লুকাতে পারেন।",
  "Set your house number": "হাউস নম্বর দিন",
  "New flat owners get a login built from it. Existing logins keep the one they have.": "নতুন ফ্ল্যাট মালিকদের লগইন এটি থেকে তৈরি হয়। পুরোনো লগইন আগের মতোই থাকে।",
  "Open Settings": "সেটিংস খুলুন",
  "Add your first flat owner": "প্রথম ফ্ল্যাট মালিক যোগ করুন",
  "Flat owners see their service charge and can tell you how they paid.": "ফ্ল্যাট মালিকেরা সার্ভিস চার্জ দেখতে পারেন এবং কীভাবে বিনিময় করেছেন তা জানাতে পারেন।",
  "Add an account or QR so flat owners know where to send service charge.": "ফ্ল্যাট মালিকেরা কোথায় সার্ভিস চার্জ পাঠাবেন তা জানতে অ্যাকাউন্ট বা QR যোগ করুন।",
  "Generate this month's service charge": "এই মাসের সার্ভিস চার্জ তৈরি করুন",
  "Issues one invoice to every active flat based on its default charge.": "প্রতি সক্রিয় ফ্ল্যাটে তার ডিফল্ট চার্জ অনুযায়ী একটি চালান তৈরি করে।",
  "Open Service charge": "সার্ভিস চার্জ খুলুন",

  // ---------------------------------------------------------------- tenant invite
  "Invite tenant on WhatsApp?": "ভাড়াটিয়াকে WhatsApp-এ আমন্ত্রণ করবেন?",
  "This generates a fresh passcode for {0} and opens WhatsApp with their login details.": "এটি {0} এর জন্য নতুন পাসকোড তৈরি করবে এবং লগইনের তথ্য নিয়ে WhatsApp খুলবে।",
  "Invite": "আমন্ত্রণ",
  "Could not get a passcode. Use Reset passcode and try again.": "পাসকোড পাওয়া যায়নি। Reset passcode ব্যবহার করে আবার চেষ্টা করুন।",
  "This phone number cannot receive WhatsApp. Showing the passcode here instead.": "এই ফোন নম্বরে WhatsApp পাওয়া যাবে না। পাসকোড এখানেই দেখানো হচ্ছে।",
  "Hello {tenant}, your Bari360 login is phone {phone} and passcode {code}. Open the app to see your rent: {url}": "নমস্কার {tenant}, আপনার Bari360 লগইন: ফোন {phone}, পাসকোড {code}। ভাড়া দেখতে অ্যাপ খুলুন: {url}",
  "Invite opened in WhatsApp.": "WhatsApp-এ আমন্ত্রণ খোলা হয়েছে।",
  "Invite on WhatsApp": "WhatsApp-এ আমন্ত্রণ",

  // ---------------------------------------------------------------- tenant first-use
  "New here? Start with these": "নতুন? এগুলো দিয়ে শুরু করুন",
  "A short guide to your rent, payments and receipts. Hide it whenever you like.": "ভাড়া, বিনিময় ও রিসিটের ছোট গাইড। চাইলে যেকোনো সময় লুকাতে পারেন।",
  "See this month's rent": "এই মাসের ভাড়া দেখুন",
  "Your landlord's bills appear on the Rent tab. Tap to take a look.": "আপনার বাড়ির মালিকের চালান Rent ট্যাবে দেখা যাবে। দেখতে টাপ করুন।",
  "Open Rent": "Rent খুলুন",
  "See how to pay": "কীভাবে বিনিময় করবেন",
  "Your landlord can add an account or QR code so you know where to send rent.": "আপনার বাড়ির মালিক অ্যাকাউন্ট বা QR যোগ করতে পারেন, যাতে আপনি জানেন কোথায় পাঠাতে হবে।",
  "Payment details": "বিনিময়ের তথ্য",
  "Tell your landlord when you've paid": "বিনিময় করলে বাড়ির মালিককে জানান",
  "Choose how you paid, add a transaction reference if you have one, and they will confirm.": "কীভাবে বিনিময় করেছেন তা বাছুন, থাকলে ট্রানজেকশন নম্বর যোগ করুন, তিনি নিশ্চিত করবেন।",
  "Mark as sent": "পাঠানো হিসেবে চিহ্নিত",
  "Save your receipt": "রিসিট সংরক্ষণ করুন",
  "Your confirmed payment has a receipt you can download or share.": "নিশ্চিত বিনিময়ের রিসিট আপনি ডাউনলোড বা শেয়ার করতে পারেন।",
  "Open receipt": "রিসিট খুলুন",
  "How to pay": "কীভাবে বিনিময় করবেন",
  "Your landlord hasn't added payment details yet. Ask them how they want to receive rent.": "আপনার বাড়ির মালিক এখনো বিনিময়ের তথ্য যোগ করেননি। ভাড়া কীভাবে পাঠাবেন তা তাদের জিজ্ঞাসা করুন।",

  // ---------------------------------------------------------------- first-use checklist
  "Hide": "লুকান",
  "Get started with Bari360": "Bari360 দিয়ে শুরু করুন",
  "Four quick steps to get your rent flowing. You can hide this at any time.": "ভাড়ার কাজ চালু করতে চারটি সহজ ধাপ। আপনি চাইলে এটি যেকোনো সময় লুকাতে পারেন।",
  "Add your first property": "আপনার প্রথম সম্পত্তি যোগ করুন",
  "A property is a unit you rent out. Add one before tenants or bills.": "সম্পত্তি হলো আপনার ভাড়া দেওয়া একটি ইউনিট। ভাড়াটিয়া বা চালান তৈরির আগে একটি যোগ করুন।",
  "Tenants sign in with a phone number and passcode you give them.": "ভাড়াটিয়ারা আপনার দেওয়া ফোন নম্বর ও পাসকোড দিয়ে সাইন ইন করেন।",
  "Create a rent invoice": "ভাড়ার চালান তৈরি করুন",
  "Bills the tenant for this month's rent.": "এই মাসের ভাড়া ভাড়াটিয়াকে চার্জ করে।",
  "Set payment details": "বিনিময়ের তথ্য সেট করুন",
  "Add your account or QR so tenants know where to pay.": "ভাড়াটিয়ারা কোথায় বিনিময় করবে তা জানতে অ্যাকাউন্ট বা QR যোগ করুন।",

  // ---------------------------------------------------------------- clickable notices
  "Tap to open": "খুলতে টাপ করুন",
  // Labels for the admin's notice-destination picker (admin console itself stays English).
  "Overview (home)": "ওভারভিউ (হোম)",
  "App home": "অ্যাপের হোম",
  "Analytics": "বিশ্লেষণ",
  "Buildings": "বিল্ডিং",
  "Circulate": "প্রচার",
  "Logs": "লগ",
  "Messages": "বার্তা",
  "Payment setup": "পেমেন্ট সেটআপ",
  "Plans": "প্ল্যান",
  "Reset log": "রিসেট লগ",
  "Tickets": "টিকিট",

  // ---------------------------------------------------------------- payment claims / pay-to
  // A claim is a message, not money. The payer picks HOW they paid; the payee confirms later.
  "Tell us how you paid": "আপনি কীভাবে বিনিময় করেছেন তা জানান",
  "Payment QR code": "পেমেন্ট QR কোড",
  "Account details": "অ্যাকাউন্টের বিবরণ",
  "No payment details have been set up yet. Contact the payee, then tell us how you paid.": "এখনো কোনো পেমেন্টের তথ্য সেট করা হয়নি। প্রাপকের সাথে যোগাযোগ করুন, তারপর আমাদের জানান আপনি কীভাবে বিনিময় করেছেন।",
  "Payment method": "বিনিময়ের পদ্ধতি",
  "Already set to your payee's default — change it if you paid a different way.": "আপনার প্রাপকের ডিফল্ট নির্বাচন করা আছে — অন্যভাবে বিনিময় করলে বদলাতে পারেন।",
  "In person": "সামনাসামনি",
  "Sent by someone else": "অন্য কেউ পাঠিয়েছেন",
  "Bank or MFS transfer": "ব্যাংক বা এমএফএস ট্রান্সফার",
  "Bangla QR (P2P)": "বাংলা QR (P2P)",
  "Transaction ID": "লেনদেন আইডি",
  "Optional — helps them find your payment.": "ঐচ্ছিক — এটি তাদের আপনার বিনিময় খুঁজতে সাহায্য করবে।",
  "e.g. TXN123456": "উদাহরণ: TXN123456",
  "Optional — anything that helps them recognise it.": "ঐচ্ছিক — যা তাদের চিনতে সাহায্য করে।",
  "e.g. rent for July": "উদাহরণ: জুলাইয়ের ভাড়া",
  "This only tells the payee what you did. They will confirm after they check the money; the invoice is not paid yet.": "এটি শুধু প্রাপককে জানায় আপনি কী করেছেন। টাকা যাচাই করার পর তবে নিশ্চিত করবেন; চালান এখনো পরিশোধ হয়নি।",
  "Send payment details": "বিনিময়ের তথ্য পাঠান",
  "Payment details sent — awaiting confirmation.": "বিনিময়ের তথ্য পাঠানো হয়েছে — নিশ্চিতকরণের অপেক্ষায়।",
  "Payments awaiting confirmation": "নিশ্চিতকরণের অপেক্ষায় বিনিময়",
  "Payers told us how they paid. Check each one before you record the money.": "প্রদাতারা জানিয়েছেন কীভাবে বিনিময় করেছেন। টাকা লিপিবদ্ধ করার আগে প্রতিটি যাচাই করুন।",
  "Nothing waiting for confirmation.": "নিশ্চিতকরণের কিছু নেই।",
  "Claim marked as checked.": "দাবি যাচাই হিসেবে চিহ্নিত।",
  "Claim dismissed.": "দাবি বাতিল করা হয়েছে।",
  "Mark received": "প্রাপ্ত হিসেবে চিহ্নিত করুন",
  "Payment details for tenants": "ভাড়াটেদের জন্য বিনিময়ের তথ্য",
  "Where your tenants should send rent. They choose how they paid when they mark it sent.": "আপনার ভাড়াটেরা কোথায় ভাড়া পাঠাবেন। বিনিময়ের পদ্ধতি তারা নিজেরা বেছে নেবে।",
  "Payment details for flat owners": "ফ্ল্যাট মালিকদের জন্য বিনিময়ের তথ্য",
  "Where flat owners should send service charge. They choose how they paid when they mark it sent.": "ফ্ল্যাট মালিকেরা কোথায় সার্ভিস চার্জ পাঠাবেন। বিনিময়ের পদ্ধতি তারা নিজেরা বেছে নেবে।",
  "Account name, number, branch — anything the payer needs. Shown as-is.": "অ্যাকাউন্টের নাম, নম্বর, শাখা — প্রদাতার যা প্রয়োজন। যেমন আছে তেমনি দেখানো হবে।",
  "QR code": "QR কোড",
  "Upload QR image": "QR ছবি আপলোড করুন",
  "Remove QR": "QR সরান",
  "PNG or JPG. Uploaded, then saved with the rest.": "PNG বা JPG। আপলোডের পর বাকি তথ্যের সাথে সংরক্ষিত হবে।",
  "Instructions": "নির্দেশনা",
  "Optional — e.g. 'Send with Bangla QR from any app, then tell us the reference'.": "ঐচ্ছিক — যেমন 'যেকোনো অ্যাপ থেকে বাংলা QR দিয়ে পাঠান, তারপর রেফারেন্স জানান'।",
  "Payment methods you accept": "আপনি যে বিনিময়ের পদ্ধতি গ্রহণ করেন",
  "Default payment method": "ডিফল্ট বিনিময় পদ্ধতি",
  "Preselected for the payer. They can still choose any of the methods above.": "প্রদাতার জন্য আগে থেকে নির্বাচিত। উপরের যেকোনো পদ্ধতি তারা বদলে নিতে পারবেন।",
  "Save payment details": "বিনিময়ের তথ্য সংরক্ষণ করুন",
  "QR uploaded — remember to Save.": "QR আপলোড হয়েছে — সংরক্ষণ করতে ভুলবেন না।",
  "Payment details saved.": "বিনিময়ের তথ্য সংরক্ষিত।",
  "Sent — awaiting confirmation": "পাঠানো হয়েছে — নিশ্চিতকরণের অপেক্ষায়",
  "Your building administrator issues these invoices and records the payments. You can tell them how you paid.": "আপনার বিল্ডিং প্রশাসক এই চালান তৈরি করেন এবং বিনিময় লিপিবদ্ধ করেন। আপনি কীভাবে বিনিময় করেছেন তা জানাতে পারবেন।",
  "Pay / mark sent": "বিনিময় / পাঠানো হিসেবে চিহ্নিত",
  "Refresh the invoice list and try again.": "চালানের তালিকা রিফ্রেশ করে আবার চেষ্টা করুন।",
  "Service charge marked as sent": "সার্ভিস চার্জ পাঠানো হয়েছে",
  "{0} says they have paid the service charge for {1} (৳{2}). Please verify the payment and confirm receipt.": "{0} জানিয়েছেন যে {1} এর সার্ভিস চার্জ (৳{2}) বিনিময় করেছেন। অনুগ্রহ করে যাচাই করে প্রাপ্তি নিশ্চিত করুন।",

  // ---------------------------------------------------------------- sign-in email change
  // One-shot opt-in: a super admin allows it, the owner re-enters their password, and the
  // permission switches itself off again. Notice bodies interpolate the new address, so they
  // are templated in lib/notice-i18n.ts rather than being exact-match keys here.
  "Sign-in email": "সাইন-ইন ইমেইল",
  "Sign-in email changed": "সাইন-ইন ইমেইল পরিবর্তিত হয়েছে",
  "You can change this once. Your administrator enabled it.": "আপনি এটি একবারই বদলাতে পারবেন। আপনার প্রশাসক এটি চালু করেছেন।",
  "New email": "নতুন ইমেইল",
  "Change email": "ইমেইল বদলান",
  "Enter your current password.": "বর্তমান পাসওয়ার্ড দিন।",
  "Sign-in email changed. Use the new address next time you sign in.": "সাইন-ইন ইমেইল বদলানো হয়েছে। পরের বার নতুন ঠিকানা ব্যবহার করুন।",
  "An administrator changed your sign-in email to {0}. If this was not you, contact support.": "একজন প্রশাসক আপনার সাইন-ইন ইমেইল {0} এ বদলিয়েছেন। আপনি না করে থাকলে সহায়তা কেন্দ্রে জানান।",
  "Your sign-in email was changed to {0}. If this was not you, contact support.": "আপনার সাইন-ইন ইমেইল {0} এ বদলানো হয়েছে। আপনি না করে থাকলে সহায়তা কেন্দ্রে জানান।",

  // ---------------------------------------------------------------- popup carousel
  // Several active announcements or login banners become ONE swipeable modal. Only this chrome is
  // translated — the admin writes their own Bangla and English editions of the content itself.
  "Next": "পরবর্তী",
  "Previous": "পূর্ববর্তী",
  "Go to {0}": "{0} নম্বরে যান",
};
