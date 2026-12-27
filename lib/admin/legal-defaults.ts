/**
 * The built-in legal text. A page saved in Admin > Legal pages replaces it, as long as it was
 * saved after LEGAL_DEFAULT_DATE (see readLegal in lib/legal.ts).
 *
 * Moving that date replaces the saved wording on every site, so do it only when the owner
 * has asked for new text. Written to match what the site really does: when a service,
 * a cookie or a form changes, change this too. Not legal advice.
 */
export const LEGAL_DEFAULT_DATE = '2026-12-27T00:57:00.000Z'

export const PRIVACY_DEFAULT_HTML = `
<h2>Who we are</h2>
<p>Marrelay is a digital studio in Toronto, Ontario, Canada. We decide how the personal information described here is used, and we are responsible for it. Our Privacy Officer looks after this policy and your requests: <a href="mailto:admin@marrelay.com">admin@marrelay.com</a>.</p>
<h2>What we collect</h2>
<ul>
<li><b>What you send us.</b> Your name, email, phone, company, budget, location and message, through our forms, by email or through our social accounts.</li>
<li><b>Job applications.</b> Your contact details, location, the work and hours you want, links to your work, and anything you attach to an email.</li>
<li><b>How you use the site.</b> Pages viewed, how far a form was filled in, type of device, country, and the ad or website that brought you here.</li>
<li><b>Client records.</b> Contracts, project files, invoices and payments, if we work together.</li>
</ul>
<p>We do not ask for sensitive information, such as health or government ID numbers. Please do not send it.</p>
<h2>Why we use it</h2>
<ul>
<li><b>To answer you and prepare a quote,</b> because you asked us to.</li>
<li><b>To do the work and get paid,</b> under our agreement with you.</li>
<li><b>To consider you for a job,</b> because you applied and agreed.</li>
<li><b>To see what works on our site and in our ads,</b> with your consent where the law requires it.</li>
<li><b>To keep the site secure and meet our legal duties,</b> such as tax records.</li>
</ul>
<p>We may rank enquiries by how well they fit our services, so we answer in a sensible order. A person always makes the decision.</p>
<h2>Cookies and advertising</h2>
<p>Some tools save cookies on your device. In Quebec, the EU, the EEA, Switzerland and the UK, optional ones stay off until you accept. Elsewhere they are on until you say no. Our <a href="/cookies">Cookie Policy</a> lists every one and lets you change your choice.</p>
<p>If optional cookies are on when you send a form, our tags may pass your contact details to our analytics and advertising partners in scrambled form (hashed). It lets them tell which ad led to an enquiry.</p>
<h2>Who we share it with</h2>
<ul>
<li><b>Companies that run our systems:</b> website hosting (Vercel), database (Neon) and email (Microsoft).</li>
<li><b>Analytics and advertising partners,</b> such as Google, Meta and OpenAI, only while optional cookies are allowed.</li>
<li><b>Advisers and authorities,</b> such as our accountant, or when the law requires it.</li>
</ul>
<p>We never sell your information for money. If our business is ever sold or merged, your information may move with it, under this same policy.</p>
<h2>Where it is kept</h2>
<p>Our website database is in the United States, and some of our providers work from other countries. Your information may therefore be subject to the laws of those places. We choose established providers and rely on their contracts and security commitments.</p>
<h2>How long we keep it</h2>
<ul>
<li><b>Enquiries:</b> while we are talking, and for as long as we may reasonably need the record afterwards.</li>
<li><b>Job applications:</b> while we may have work that suits you, or until you ask us to delete them.</li>
<li><b>Invoices and tax records:</b> at least six years, as Canadian tax law requires.</li>
<li><b>Website statistics:</b> for as long as they help us improve the site.</li>
</ul>
<p>You can ask us to delete your information sooner.</p>
<h2>Your rights</h2>
<p>Wherever you live, you can ask us to:</p>
<ul>
<li>show you the information we hold about you, or send you a copy</li>
<li>correct it</li>
<li>delete it, with our <a href="/data-deletion">deletion form</a></li>
<li>stop using it in a certain way, or withdraw a consent you gave</li>
</ul>
<p>It is free. We answer within 30 days and first check that the request comes from you. We will never treat you differently for asking.</p>
<p>If you are not happy with our answer, you can complain to your privacy regulator: in Canada the Office of the Privacy Commissioner, in Quebec the Commission d&#39;acc&egrave;s &agrave; l&#39;information, in the UK the Information Commissioner&#39;s Office, and in the EU your national data protection authority.</p>
<h2>California</h2>
<p>We collect contact details, internet activity, approximate location and, from applicants, work history. We do not sell them for money. While marketing cookies are on, we share online identifiers and internet activity with advertising partners. To stop that, choose "Do Not Sell or Share My Personal Information" at the bottom of any page. If you use an authorised agent, ask them to write to us.</p>
<h2>Security</h2>
<p>The site uses encrypted connections, and only team members who need your information can sign in to see it. No system is perfectly secure. If a breach puts you at real risk, we will tell you and the regulator.</p>
<h2>Children</h2>
<p>Our services are for businesses. We do not knowingly collect information from anyone under 16. If you think a child has sent us something, tell us and we will delete it.</p>
<h2>Changes</h2>
<p>When we change this policy, we post the new version here with a new date. If the change is important, we will point it out on the site.</p>
<h2>Contact</h2>
<p>Write to our Privacy Officer at <a href="mailto:admin@marrelay.com">admin@marrelay.com</a>.</p>
`.trim()

export const TERMS_DEFAULT_HTML = `
<h2>Using this site</h2>
<p>These terms apply when you use this website, which is run by Marrelay, a digital studio in Toronto, Ontario, Canada. If you do not agree with them, please do not use the site.</p>
<p>You agree not to break the law with it, attack it, overload it, copy it in bulk, or send us false or harmful content.</p>
<h2>Our services</h2>
<p>We offer web development, data and analytics, SEO and ads, social media, and engineering drawings. What is on this site is general information, not a binding offer or professional advice.</p>
<p>Engineering drawings are drafting work. Unless we agree otherwise in writing, they are not reviewed or sealed by a licensed engineer.</p>
<h2>Prices and quotes</h2>
<p>Prices on the site are starting points and can change. Sales taxes are extra unless we say otherwise. The price that counts is the one in the written quote or agreement you accept.</p>
<h2>Project work</h2>
<p>Every project has its own written agreement covering scope, price, payment, delivery and ownership. If it says something different from these terms, the agreement wins.</p>
<h2>Example work</h2>
<p>The case studies show how we would approach a project. Unless a page names a client, they are worked examples and not client results. We cannot promise that you will get the same outcome.</p>
<h2>Who owns what</h2>
<p>The design, text and code of this site belong to Marrelay or to those who licensed them to us. You may view and share the pages, but not reuse them commercially without our written permission. Other names and logos belong to their owners.</p>
<h2>What you send us</h2>
<p>What you send stays yours. You let us use it to answer you and prepare a quote. Please do not send confidential material before we have agreed how to protect it. Our <a href="/privacy">Privacy Policy</a> explains how we handle personal information.</p>
<h2>Links to other sites</h2>
<p>We link to sites we do not control, such as Instagram and LinkedIn. Their own terms apply there, and we are not responsible for what they do.</p>
<h2>No guarantees about the site</h2>
<p>We work to keep the site accurate and available, but we provide it as it is. We do not promise that it will be free of errors or interruptions.</p>
<h2>Our responsibility</h2>
<p>As far as the law allows, Marrelay is not responsible for indirect losses, such as lost profit or data, that come from using this website. Our responsibility for project work is set out in the project agreement.</p>
<p>Nothing here limits a right or responsibility that the law does not allow us to limit, including the rights you have as a consumer.</p>
<h2>Which law applies</h2>
<p>The laws of Ontario and the federal laws of Canada apply, and disputes go to the courts of Ontario. If you are a consumer, you keep the protection of the law where you live, including the right to go to court there.</p>
<h2>Changes</h2>
<p>We may update these terms. The date at the top shows the latest version, which applies from the day we post it.</p>
<h2>Contact</h2>
<p>Questions about these terms? Write to <a href="mailto:admin@marrelay.com">admin@marrelay.com</a>.</p>
`.trim()

/** Shown under the live list of cookies on /cookies, which comes from lib/consent.ts. */
export const COOKIES_DEFAULT_HTML = `
<h2>What a cookie is</h2>
<p>A small file a website saves in your browser so it can remember something. We use the word for similar storage in your browser too.</p>
<h2>What applies where you are</h2>
<ul>
<li><b>Quebec, the EU, the EEA, Switzerland and the UK:</b> optional cookies stay off until you say yes.</li>
<li><b>California:</b> optional cookies are on until you switch them off. Some of the data they collect is shared with our advertising partners to measure our ads. Choose "Do Not Sell or Share My Personal Information" in the banner or at the bottom of any page to stop that.</li>
<li><b>Everywhere else:</b> optional cookies are on until you switch them off.</li>
</ul>
<p>We work out your region from the approximate location of your internet connection. If we cannot tell, optional cookies stay off.</p>
<h2>Global Privacy Control</h2>
<p>If your browser sends this signal, we treat it as a request not to sell or share your data and keep marketing cookies off, wherever you are.</p>
<h2>If you say no</h2>
<p>The whole site still works. We save nothing optional on your device and remove the analytics cookies this site had set. We still count page views, without an identifier saved on your device, so a later visit cannot be linked to this one. Our analytics and advertising partners&#39; tags are not loaded.</p>
<h2>How we count answers</h2>
<p>We count how many people accept or refuse in each country, state or province. It is only a tally: it cannot be traced back to you.</p>
<h2>Changing your mind</h2>
<p>Use the switches at the top of this page, or the cookie link at the bottom of any page. We ask again after six months, or after a year where cookies are on by default. You can also clear cookies in your browser settings.</p>
<h2>Contact</h2>
<p>Questions about cookies? Write to <a href="mailto:admin@marrelay.com">admin@marrelay.com</a>.</p>
`.trim()

/** Shown beside the form on /data-deletion. */
export const DELETION_DEFAULT_HTML = `
<h2>What we delete</h2>
<p>Everything on our website that we can identify as yours: enquiries, our notes about them, job applications, and the record of your visits. We find it by your email address. We also search our mailboxes for your messages.</p>
<h2>What we may keep</h2>
<ul>
<li><b>Records the law requires,</b> such as invoices for finished work, for as long as it requires them.</li>
<li><b>Proof of your request:</b> its reference, the dates and a masked email address.</li>
<li><b>Automatic backups,</b> which cannot be edited but are overwritten within days.</li>
</ul>
<p>We tell you exactly what we deleted and what we kept.</p>
<h2>What we cannot reach</h2>
<p>We can only delete what we hold. Companies such as Google and Meta keep their own records if you allowed optional cookies or used their services, and you can ask them directly. Visits that were never linked to your name or email cannot be found, because we do not know they are yours.</p>
<h2>Instagram and Facebook</h2>
<p>Our website shows posts from our own Instagram account. It does not ask you to log in with Instagram or Facebook, and it does not collect data from your profile there. If you messaged us there, add your username to the form and we will delete the conversation on our side.</p>
<h2>Another way to ask</h2>
<p>Email <a href="mailto:admin@marrelay.com">admin@marrelay.com</a> with the subject "Delete my data". We may ask a question to check that the request is yours.</p>
`.trim()

/** "July 19, 2026", in Toronto */
export function formatLegalDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'America/Toronto' })
}

/** Very small allowlist-based sanitizer for admin-authored rich text. */
export function sanitizeHtml(html: string): string {
  return String(html)
    .replace(/<\s*script[\s\S]*?<\s*\/\s*script\s*>/gi, '')
    .replace(/<\s*(iframe|object|embed|form|input|link|meta)[^>]*>/gi, '')
    .replace(/\son\w+\s*=\s*"[^"]*"/gi, '')
    .replace(/\son\w+\s*=\s*'[^']*'/gi, '')
    .replace(/javascript\s*:/gi, '')
}
