# Firebase connection: Be Linguaphile Academy

## Folder structure
    index.html, about.html, ... contact.html   website pages
    admin/            login.html, dashboard.html and their CSS/JS
    assets/css/       brand.css
    assets/js/        firebase-config.js, enquiry.js, popup.js
    assets/images/    logo, favicon, trainers, graduation, certs
    assets/videos/    testimonial videos
    firestore.rules   database security rules
    firebase.json     hosting settings

## Steps
1. **Create the project.** Go to https://console.firebase.google.com, choose *Create a project*,
   name it (for example `be-linguaphile`). Google Analytics is optional. The free Spark plan is enough to start.
2. **Turn on login.** Open *Authentication* > *Get started* > *Sign-in method* > enable **Email/Password**.
3. **Create the database.** Open *Firestore Database* > *Create database* > Standard edition >
   location `asia-south1 (Mumbai)` > **Production mode**. The location cannot be changed later.
4. **Connect the website.** Open *Project settings* (gear icon) > *General* > *Your apps* > web icon `</>` >
   register the app. Copy the `firebaseConfig` values into `assets/js/firebase-config.js`,
   replacing every `PASTE_...` value. Do not paste the `import` lines.
5. **Publish the rules.** In *Firestore Database* > *Rules*, delete what is there, paste all of
   `firestore.rules`, and click **Publish**.
6. **Create the admin user.** *Authentication* > *Users* > *Add user* > enter email and a strong
   password. Copy the **User UID** shown in the list.
7. **Give that user admin access.** *Firestore Database* > *Data* > *Start collection* >
   Collection ID `admins` > Document ID = the **User UID** > add a field `role` (string) = `admin` > Save.
8. **Allow your domain.** *Authentication* > *Settings* > *Authorized domains* > add the live domain
   (and `www.` version). Add `localhost` too if you test locally and it is not listed.
9. **Test locally.** Do not open the files by double-clicking. In the website folder run
   `python -m http.server 5500` (or use VS Code *Live Server*), then open
   `http://localhost:5500/admin/login.html`. Submit the form on the contact page and check that
   the enquiry appears in the dashboard.
10. **Go live.** Upload the whole folder to your hosting. Or use Firebase Hosting:

        npm install -g firebase-tools
        firebase login
        firebase use --add          (pick your project)
        firebase deploy

## Common problems
| What you see | Fix |
|---|---|
| "Firebase is not connected yet" | A `PASTE_` value is still in `firebase-config.js` (step 4) |
| "This account does not have admin access" | The `admins` document ID does not match the User UID (step 7) |
| "Could not verify admin access" | Publish the rules (step 5) |
| Enquiry not in the dashboard | Config or rules not done; check the browser console (F12) |
| Enquiry email not arriving | Activate FormSubmit (see below) and check Spam |
| Login fails on the live site only | Add the domain (step 8) |

## Good to know
- Visitors can only **add** enquiries. Only users listed in `admins` can read, change or delete them.
- The values in `firebase-config.js` are meant to be public. The rules are what protect the data.
- The enquiry form is open to the public, so spam is possible. If it happens, turn on
  **Firebase App Check** with reCAPTCHA (needs a small code addition).
- The enquiry email and WhatsApp number are at the top of `assets/js/enquiry.js`.
- To remove an admin, delete their `admins` document and their user in Authentication.

## Email activation (one time)
Upload the site (or run it on localhost) and submit one test enquiry. FormSubmit sends an
activation mail to Shrutimarathe19@gmail.com. Click the link in it (check Spam too).
Enquiries are emailed from then on. It does not work when pages are opened by double-click.

WhatsApp opens with the details already typed; the visitor has to press Send.
