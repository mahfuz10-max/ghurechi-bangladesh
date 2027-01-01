# ছবি জমা ও পর্যালোচনা চালু করা

এই নির্দেশনা Vercel ও Netlify-র জন্য। ভিডিও মেকার চালাতে এগুলো লাগবে না। ছবির গ্যালারির জন্য সোর্স কোড থেকে ডিপ্লয় করতে হবে। কেবল স্ট্যাটিক ফাইল কপি করলে API থাকবে না।

## ১. Supabase

1. নিজের Supabase প্রজেক্টের Storage থেকে `ghurechi` নামে **Private** bucket তৈরি করুন। Public access বন্ধ রাখুন। ফাইলের অনুমোদিত ধরন নির্দিষ্ট করলে `application/json` রাখুন। এই bucket-এ anon বা authenticated ব্যবহারকারীর জন্য সরাসরি পড়া বা লেখার policy দেবেন না।
2. Authentication → Providers থেকে Google চালু করুন। Google Cloud Console-এ Web application OAuth client তৈরি করে Supabase-এর দেওয়া callback URL-টি Authorized redirect URI হিসেবে যোগ করুন। সাধারণত এটি `https://<project-ref>.supabase.co/auth/v1/callback` হয়। Google Client ID ও Client Secret শুধু Supabase-এর Google provider সেটিংসে দিন। পরীক্ষামূলক Google অ্যাপে নিজের অ্যাকাউন্ট test user হিসেবে যোগ করুন। সবার জন্য খোলার আগে OAuth consent screen-এর প্রকাশনা সম্পন্ন করুন।
3. Supabase Authentication → URL Configuration-এ Site URL হিসেবে নিজের প্রকাশিত ডোমেইন লিখুন। Redirect URLs-এ সেই ডোমেইনের `https://YOUR-DOMAIN/?gallery=login` যোগ করুন। স্থানীয় পরীক্ষার জন্য প্রয়োজনমতো `http://localhost:5173/?gallery=login` যোগ করুন। অনির্দিষ্ট ডোমেইনের wildcard ব্যবহার করবেন না।
4. Project settings → API keys থেকে URL, publishable key এবং server secret key সংগ্রহ করুন। গোপন কী চ্যাটে, সোর্স বা Git-এ পেস্ট করবেন না।

## ২. সার্ভারের পরিবেশ ভেরিয়েবল

Vercel Project → Settings → Environment Variables অথবা Netlify → Environment variables-এ নিচের চারটি নাম দিন। সবকটি একবারে সেট করে পুনরায় ডিপ্লয় করুন। স্থানীয় পরীক্ষায় .env.local ফাইল ব্যবহার করা যায়।

| নাম | মান |
| --- | --- |
| `SUPABASE_URL` | প্রজেক্ট URL |
| `SUPABASE_PUBLISHABLE_KEY` | ব্রাউজারে ব্যবহারের publishable key |
| `SUPABASE_SECRET_KEY` | শুধু সার্ভারের secret key, পুরোনো প্রজেক্টে service_role |
| `CONTRIBUTION_ADMIN_EMAIL` | যিনি অনুমোদন দেবেন তাঁর Google অ্যাকাউন্টের যাচাইকৃত ইমেল |

কীগুলোর আগে VITE_ বসাবেন না। Server secret পুরো প্রজেক্টে প্রবেশাধিকার দেয়। সম্ভব হলে এই সাইটের জন্য আলাদা Supabase প্রজেক্ট ব্যবহার করুন।

## ৩. যাচাই ও প্রকাশ

- Google দিয়ে সাইন ইন করে “ছবি দাও” থেকে JPG, PNG বা WebP বেছে নিন। একবারে একটি ছবি, সর্বোচ্চ ১২ এমবি। বড় ছবি সর্বোচ্চ ১৬০০ পিক্সেলে ছোট করা হয়। এক অ্যাকাউন্টে ঘণ্টায় ৮টি পর্যন্ত ছবি নেওয়া হয়।
- নিজের তোলা ছবি ও প্রকাশের অনুমতি নিশ্চিত করে জমা দিন। অন্য ব্রাউজারে অনুমোদনের আগে ছবিটি দেখা যাবে না।
- নির্ধারিত অ্যাডমিনের Google অ্যাকাউন্ট দিয়ে লগইন করুন। “ছবি পর্যালোচনা” থেকে যাচাই করে প্রকাশ করুন অথবা বাতিল করুন। আগেই প্রকাশিত ছবিও “সরাও” দিয়ে মুছে ফেলতে পারেন। মুছে ফেলা স্থায়ী।
- সাইটের /api/contributions পথ Vercel-এ api/contributions.js এবং Netlify-তে netlify/functions/contributions.mjs ব্যবহার করে। অনুমোদিত গ্যালারির জন্য GET ও সাইন-ইন করা ব্যবহারকারীর অনুরোধের জন্য POST ব্যবহৃত হয়। API লগইন যাচাই করে। গ্যালারির উত্তরে ইমেল বা ব্যবহারকারীর আইডি থাকে না।
- Storage-এ pending ও gallery ফোল্ডারে সংক্ষিপ্ত JPEG, স্থান, জেলা, ক্রেডিট, ক্যাপশন, জমার সময়, সম্মতি এবং অ্যাকাউন্টের হ্যাশ একটি JSON নথিতে থাকে। limits-এ ব্যবহার সীমার সময়ের রেকর্ড থাকে। সবার জন্য প্রকাশের আগে কমিউনিটির নিয়ম, যোগাযোগের ঠিকানা, অপসারণের অনুরোধ ও তথ্য সংরক্ষণের মেয়াদ প্রকাশ করুন।
- শুধু Google লগইন চালু রাখুন। ভুল ইমেলে প্রশাসনিক অধিকার দেওয়া এড়াতে আগে নিজে লগইন করে পরীক্ষা করুন।

## স্থানীয় পরীক্ষা

`npm ci`, তারপর `npm test` ও `npm run build` চালান। `npm run preview` চালু রেখে অন্য টার্মিনালে `URL=http://localhost:4173 node tests/gallery.mjs` দিয়ে Chromium-এ ফর্মের পরীক্ষা করুন। টেস্টে আলাদা পরীক্ষামূলক পরিচয় ও অস্থায়ী মেমোরি ব্যবহার করা হয়। বাস্তব Google OAuth যাচাই করতে ওপরের কনফিগারেশন লাগবে।

ChatGPT Sites-এর ব্যক্তিগত প্রিভিউতে প্ল্যাটফর্মের নিজস্ব সাইন-ইন ও ব্যক্তিগত R2 স্টোরেজ থাকে। সেই ডেটা Vercel বা Netlify-তে স্বয়ংক্রিয়ভাবে যায় না। ব্যক্তিগত প্রিভিউতে প্রথম অনুমোদিত সাইন-ইন করা মালিকের অ্যাকাউন্টকে পর্যালোচক হিসেবে রাখা হয়। প্রিভিউর অ্যাক্সেস বাড়ানোর আগে REVIEWER_EMAIL নির্ধারণ করে BIND_PRIVATE_REVIEWER বন্ধ করুন।
