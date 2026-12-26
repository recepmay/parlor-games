# Accounts

People can play everything without an account. With one, their results, name and photo follow them to every device. [Supabase](https://supabase.com) holds the accounts. Until a project is connected, the site shows no way to sign in.

## Connect a project

1. **Make a project** at <https://supabase.com/dashboard>. Choose a region in the European Union, because the privacy text says so.
2. **Make the tables.** Open _SQL Editor_, paste the whole file `migrations/20261226140000_accounts.sql` and run it once.
3. **Tell it where the site is.** Under _Authentication → URL Configuration_, set the _Site URL_ to the address of the site without a slash at the end, such as `https://recepmay.github.io/bentolino`. Add these _Redirect URLs_: the same address followed by `/**`, and `http://localhost:3000/**`.
4. **Passwords.** Under _Authentication → Sign In / Providers → Email_, keep _Confirm email_ and _Secure email change_ on, and set the shortest password to 10. Also switch on _Secure password change_, so that a password only changes shortly after somebody signed in. On a paid plan, switch on _Leaked password protection_ too, which refuses passwords that were stolen from other sites.
5. **Connect the site.** On GitHub, open _Settings → Secrets and variables → Actions → Variables_ and add:

   | Variable                   | Value                                                               |
   | -------------------------- | ------------------------------------------------------------------- |
   | `SUPABASE_URL`             | The project URL, such as `https://abcdefgh.supabase.co`             |
   | `SUPABASE_PUBLISHABLE_KEY` | The publishable key (`sb_publishable_…`). **Never** the secret key  |
   | `CONTACT_ADDRESS`          | An email address for questions about privacy. It is shown to people |

   Then run the deploy workflow again. On your own computer the same values go in `.env.local`, see `.env.example`.

## Before strangers can sign up with an email address

Supabase only sends emails to the members of your own team until you connect a service that sends them, such as Brevo or Resend. That needs a domain of your own.

1. Fill in the details of that service under _Authentication → Emails → SMTP Settings_.
2. Under _Authentication → Emails → Templates_, paste the files from `templates/`:

   | Template in Supabase | File                   | Subject                                  |
   | -------------------- | ---------------------- | ---------------------------------------- |
   | Confirm sign up      | `confirm-sign-up.html` | Confirm your email address for Bentolino |
   | Magic link           | `magic-link.html`      | Sign in to Bentolino                     |
   | Reset password       | `reset-password.html`  | Choose a new password for Bentolino      |
   | Change email address | `change-email.html`    | Confirm your new address for Bentolino   |

With these templates a link also works when it is opened on another device, and the emails hold a code to type instead. The site asks for that code on the page where somebody waits for the email, so use all four files. Leave the _Email OTP length_ at 6 and the time between two emails at 60 seconds. The ones that Supabase starts with only work in the browser where somebody asked for the email.

## Signing in with Google

1. In the [Google Cloud console](https://console.cloud.google.com/auth), make a project and fill in the consent screen: the name Bentolino, your email address, and the About page as the privacy policy. Ask only for `email`, `profile` and `openid`.
2. Make an OAuth client of the type _Web application_. The redirect address is on the Google page of Supabase, and ends with `/auth/v1/callback`.
3. Paste the client ID and the client secret under _Authentication → Sign In / Providers → Google_. The secret stays there and never comes into this project.
4. Publish the app in the Google console. Until then only test users can sign in.

Google has [rules for the button](https://developers.google.com/identity/branding-guidelines). It is plain text now. Compare it with those rules before you publish the app.

## Good to know

- **Free projects are paused after a week without use.** People then see that their account cannot be reached, and can go on playing. The paid plan is never paused.
- Who may see what is decided in the database, by the rules in the migration, and not by the code of the site. Test every change of a rule with two accounts.
- A photo can only be seen by its owner. Showing photos to others would need a way to report and remove them.
- To change the tables, add a new file to `migrations/`. Never change one that was run.
- A person who asks for it has to get their data, or have it deleted. They can do both themselves: _Settings → Save a copy_ and _Your profile → Delete my account_.
