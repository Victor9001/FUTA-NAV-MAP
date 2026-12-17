const OPERATOR = 'Victor (FUTA Nav)'
const CONTACT = 'vicshelby804@gmail.com'
const UPDATED = '15 December 2026'

function Part({ children }) {
  return <h3 className="mt-6 text-sm font-semibold text-white first:mt-0">{children}</h3>
}

function H({ children }) {
  return <h4 className="mt-4 text-xs font-medium text-white">{children}</h4>
}

function P({ children }) {
  return <p className="mt-1 text-xs leading-relaxed text-white/70">{children}</p>
}

function Bullets({ items }) {
  return (
    <ul className="mt-1 list-disc space-y-1 pl-5 text-xs leading-relaxed text-white/70">
      {items.map((t) => (
        <li key={t}>{t}</li>
      ))}
    </ul>
  )
}

export default function TermsText() {
  return (
    <div>
      <p className="text-xs text-white/50">Last updated: {UPDATED}</p>

      <Part>Terms of Use</Part>
      <P>
        These terms apply when you use FUTA Nav, a campus map and walking-directions web app for
        the Federal University of Technology, Akure (FUTA). By creating an account or using the
        app you agree to them. If you do not agree, please do not use the app.
      </P>

      <H>1. About FUTA Nav</H>
      <P>
        FUTA Nav is an independent student project run from Akure, Nigeria, by {OPERATOR}. It is
        not an official service of the Federal University of Technology, Akure, and the university
        does not endorse it.
      </P>

      <H>2. Who can use it</H>
      <P>
        You must be 18 or older. If you are under 18, you may use FUTA Nav only with the permission
        of a parent or legal guardian, who agrees to these terms on your behalf. Nigerian data
        protection law requires a parent or guardian to consent before a child's personal data is
        used.
      </P>

      <H>3. Your account</H>
      <P>
        Give us accurate details and keep your password private. You are responsible for what
        happens under your account. Tell us if you think someone else has used it. We may suspend or
        remove accounts that break these terms.
      </P>

      <H>4. What you must not do</H>
      <Bullets
        items={[
          'Submit false, misleading or abusive suggestions or reports.',
          "Share another person's location, or any personal information, without their knowledge and permission.",
          'Try to break into, overload, scrape or interfere with the app, its data or its servers.',
          'Use the app for anything unlawful, or in a way that harms other people.',
          'Submit an event that is fake, misleading or a scam (for example fake tickets), or that contains hate, harassment or adult content.',
          "Upload a flyer or photo that you do not have the right to use, or that shows other people's faces, phone numbers or personal details without their permission.",
        ]}
      />

      <H>5. Routes, maps and your safety</H>
      <P>
        Routes, times and distances are estimates. Paths shown on the map may be unofficial
        shortcuts, and they may be unsafe, closed, private or out of date. Use your own judgment,
        follow signs, security instructions and the law, and do not use the app while driving.
        FUTA Nav is not an emergency service. In an emergency, contact campus security or the
        emergency services. Events are organised by other people, not by FUTA Nav. Attending an event is at your own risk. Meet in public places, and be careful before paying anyone for tickets or entry.
      </P>

      <H>6. Sharing your location</H>
      <P>
        If you create a share link, anyone who has the link can see the location it contains until
        the link expires. Only send it to people you trust. Share links expire automatically, but
        you are responsible for who you send them to.
      </P>

      <H>6A. Pages on Discover</H>
      <P>
        Discover shows Pages for shops, restaurants, hotels, resorts, churches, mosques and other places in and around Akure. Anyone can look at approved Pages. To have a Page you create a Page account, which is for people who run a place or are allowed to speak for it. By creating one you confirm that. We review every Page before it goes live and may phone or message the WhatsApp number you give us to check it. A check does not mean that a Page is accurate, safe, legal or endorsed by FUTA Nav.
      </P>
      <P>
        Everything you put on a Page is public: the name, profile and cover photos, bio, story, opening hours, map pin, location note, WhatsApp number, menu or price list and posts. Anyone, including people who are not signed in, can see it and contact you. Only add details and photos you have the right to share, and do not show the faces or personal details of other people without their permission. You set the prices and details yourself and FUTA Nav does not check them.
      </P>
      <P>
        After approval you can change your bio, story, hours, location note, photos, menu items and posts without us reviewing the change first. A change of name, WhatsApp number, map pin or type of place goes back for approval. We review each post before it is shown. We can reject, hide or delete any Page, post or menu item, or close a Page account, at any time without notice, for example if it is misleading, illegal, hateful, adult or not about a real place.
      </P>
      <P>
        FUTA Nav is not a party to anything between you and the people who contact you. We do not take payments, bookings or deliveries, and we do not guarantee that a Page, price or offer is real. Visitors should meet in public places and be careful before paying anyone. We list places of worship and businesses without endorsing, ranking or comparing them.
      </P>
      <P>
        You can delete your own posts and menu items in the app. To have your Page or a photo removed, email us at the address below. Photos may stay stored on Cloudinary until we remove them.
      </P>

      <H>7. Suggestions, reports and events you send us</H>
      <P>
        When you suggest a place or report a problem, you give us permission to use, review, edit,
        publish or reject it as part of running the app. You promise that what you send is accurate
        to the best of your knowledge and does not break anyone's rights. We are not obliged to
        publish any suggestion or event. Anyone signed in can submit an event, in or around Akure. We check every event before it is shown, but a check does not mean the event is real, safe, legal or as described, and we can reject or remove any event at any time without notice. Enter the date and time of the event itself, not the date you post it. Events disappear from the list one day after they happen. If you upload a flyer, you promise you have the right to use it. FUTA Nav does not organise, sell tickets for, endorse or insure any event.
      </P>

      <H>8. Map data and other services</H>
      <P>
        Map data is © OpenStreetMap contributors and is available under the Open Database Licence.
        FUTA Nav also relies on services run by other companies, such as Google Firebase, Vercel, Cloudinary (which stores event flyers and Page photos),
        and map, routing and search providers. We do not control them and are not responsible for
        their availability or accuracy.
      </P>

      <H>9. Availability and changes to the app</H>
      <P>
        We aim to keep FUTA Nav running, but we do not promise it will always be available or
        error-free. We may change, suspend or stop any part of it at any time.
      </P>

      <H>10. Our responsibility</H>
      <P>
        FUTA Nav is provided as it is. To the extent the law allows, we are not responsible for
        losses that result from using, or being unable to use, the app, including injury, lost time,
        or missed classes or exams that follow a wrong or unavailable route. Nothing in these terms
        limits any right you have under Nigerian law that cannot be limited.
      </P>

      <H>11. Ending your use</H>
      <P>
        You can stop using FUTA Nav at any time. To have your account deleted, email us at the
        address below from the email on your account. You can delete your own events from the Events page. To have an uploaded flyer image removed as well, email us the event name and date.
      </P>

      <H>12. Changes to these terms</H>
      <P>
        We may update these terms and the privacy notice. The date at the top shows when they last
        changed. If you keep using the app after a change, you accept the new version.
      </P>

      <H>13. Governing law</H>
      <P>
        These terms are governed by the laws of the Federal Republic of Nigeria, and any dispute
        will be decided by the courts of Nigeria.
      </P>

      <Part>Privacy Notice</Part>
      <P>
        This notice explains what personal data FUTA Nav collects, why, and what your rights are
        under the Nigeria Data Protection Act 2023.
      </P>

      <H>1. Who is responsible</H>
      <P>
        {OPERATOR} is responsible for your personal data in FUTA Nav. Contact: {CONTACT}.
      </P>

      <H>2. What we collect</H>
      <Bullets
        items={[
          'Account details: your name, your email address and your password. Passwords are handled by Google Firebase Authentication and we cannot read them.',
          'Your live location: your phone or browser shares it with the app, with your permission, to draw routes. It is used in your browser and sent to the routing service. We do not save it unless you create a share link or submit a suggestion with a pin.',
          'Share links: the location you choose to share and when the link was made.',
          'Visit statistics: we use a privacy-focused visit counter to count visits, with the page, country and type of device and browser. It does not use cookies or follow you across other sites.',
          'Suggestions and reports: the details you type, any map pin, your name and account ID, and the time you sent them.',
          'Pages: if you create a Page account, the type of place and the time you accepted the Terms. For a Page, the name, profile and cover photos, bio, story, hours, map pin, location note, WhatsApp number, menu items with prices and photos, and posts with photos that you submit, plus your account ID and when you sent them. Approved Pages are public and can be seen by anyone, including people who are not signed in, and so can your WhatsApp number.',
          'Events: the title, date and time, description of the place, details, map pin and optional flyer image you submit, plus your account ID and when you sent it. Approved events and flyers are public and can be seen by anyone, including people who are not signed in. A flyer can contain personal data, so upload only what you have the right to share.',
          'Technical data: your IP address and device and browser details, which hosting and map services receive as part of normal web traffic.',
          'On your device: a small setting that remembers we have shown you the sign-up prompt, and saved copies of app files so the app loads faster and works on slow connections.',
        ]}
      />

      <H>3. Why we use it</H>
      <P>
        We use your data to run your account, give you routes and directions, show shared
        locations, review suggestions and reports, keep the app secure, and reply when you contact
        us. We rely on your consent (for example, when you allow location access or create an
        account), and on our legitimate interest in keeping the app working and safe. You can
        withdraw consent at any time by turning off location access in your browser or asking us to
        delete your account.
      </P>

      <H>4. Who receives your data</H>
      <Bullets
        items={[
          'Google Firebase, which stores accounts and the database (suggestions, reports and share links).',
          'Vercel, which hosts the app.',
          'Cloudinary, which stores and delivers event flyers and Page photos. It receives the image and your IP address. We resize your photos in your browser before they are uploaded.',
          'A privacy-focused analytics service, which counts visits to the app.',
          'Map, routing and search services such as OpenStreetMap routing and search, OpenFreeMap and Esri satellite imagery. These receive the coordinates or search text needed to give you a route, a place or a map tile, together with your IP address.',
          'Google Maps, only if you tap the Open in Google Maps button. The link sends the start and end coordinates of your route to Google, which handles them under its own privacy policy.',
          'Authorities, only where the law requires us to share data.',
        ]}
      />
      <P>We do not sell your personal data.</P>

      <H>5. Transfers outside Nigeria</H>
      <P>
        The services above may store or process data on servers outside Nigeria. By using the app
        you understand that your data may be transferred there. We choose well-established
        providers that apply their own security safeguards.
      </P>

      <H>6. How long we keep it</H>
      <P>
        We keep account details until you ask us to delete your account. Suggestions and reports
        are kept while we review them and as records of the changes made to the map. Share links
        stop working shortly after you create them, but the stored location record may stay in our
        database until we remove it. Events disappear from the public list one day after the event, but the record and any flyer image may stay in our database and on Cloudinary until we remove them. You can delete your own events from the Events page, which does not remove the flyer image from Cloudinary. Email us to have an event or a flyer deleted. Approved Pages, menu items and posts stay public until you or we delete them, and their photos may stay on Cloudinary after that until we remove them. You can ask us to delete any of it.
      </P>

      <H>7. Your rights</H>
      <P>
        You can ask us to give you a copy of your data, correct it, delete it, restrict or object
        to how we use it, or move it to another service. You can also withdraw your consent
        whenever you like, which does not affect earlier use. Email us at the address above and we
        will reply within a reasonable time. You also have the right to complain to the Nigeria
        Data Protection Commission.
      </P>

      <H>8. Security</H>
      <P>
        We protect your data with secure connections, account sign-in and access rules on the
        database. No online service is completely secure, so we cannot guarantee absolute security.
        Please use a strong password that you do not use elsewhere.
      </P>

      <H>9. Children</H>
      <P>
        FUTA Nav is not meant for children under 18 acting alone. If we learn that we hold a
        child's data without a parent or guardian's consent, we will delete it. A parent or
        guardian can contact us at any time to ask for their child's data to be deleted.
      </P>

      <H>10. Changes and contact</H>
      <P>
        We will update this notice if we change how we use data, and the date at the top will
        change. Questions or requests: {CONTACT}.
      </P>
    </div>
  )
}