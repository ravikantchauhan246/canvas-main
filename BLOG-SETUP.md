# Connect Blog Studio

Ravikant can write, preview, publish and schedule at `/admin`. Visitors keep using `/blog` and `/blog/hello-world`. Publishing an article does not require a build.

## Try it before connecting

With neither Supabase variable set, run `pnpm dev` and open [the local studio](http://localhost:3000/admin). The local preview stores examples in this browser only. Publishing and scheduling are simulated. The public blog still reads Markdown. Demo content does not transfer to Supabase.

Production with no credentials keeps the existing Markdown blog and disables the studio. Complete the database setup before enabling the two variables.

## One-time setup

1. **Create a dedicated [Supabase project](https://supabase.com/dashboard/projects).** Choose a nearby region. Save the database password privately. The site never needs the database password or a secret or service-role key.
2. **Set up owner access.** Under **Authentication → Sign In / Providers**, keep email/password enabled and turn off **Allow new users to sign up**. Under **Authentication → Users → Add user → Create new user**, create your own account, use a strong unique password, and select **Auto Confirm User**. Copy the user's UID. This is a UUID, distinct from the project ID.
3. **Install the blog.** In **SQL Editor → New query**, paste the full contents of [supabase/blog.sql](supabase/blog.sql) and run it as the project administrator. This creates the draft and publication tables, permissions, counters and image bucket. It imports the existing Hello World post, including its original date and URL. It preserves existing entries on rerun. A deleted seed entry would be re-created.
4. **Grant yourself ownership.** Run the following as a second SQL query after replacing the placeholder with your user UID. No email or password belongs in this query.

   ```sql
   insert into private.blog_owners (user_id)
   values ('REPLACE-WITH-YOUR-AUTH-USER-UUID')
   on conflict do nothing;
   ```

5. **Configure the Next.js server.** Copy the project URL and modern **publishable** key from Supabase **Connect** or **Settings → API Keys**. Use the base URL without `/rest/v1`. In Vercel, open the portfolio project and go to **Settings → Environment Variables**. Add both values to Production. Use a separate Supabase project for previews if you want to test changes safely.

   | Name | Value |
   | --- | --- |
   | `SUPABASE_URL` | `https://YOUR-PROJECT-REF.supabase.co` |
   | `SUPABASE_PUBLISHABLE_KEY` | The key beginning with `sb_publishable_` |

   For local testing, add the same two names to the repo's untracked `.env.local` and restart the development server. See [.env.example](.env.example). Connected local and preview deployments edit the actual database you configure. Keep credentials out of chat, source control and screenshots.

6. **Deploy the studio code once** with the environment variables set. A deployment made before adding variables needs a redeploy. Sign in at [ravikantchauhan.tech/admin](https://ravikantchauhan.tech/admin) with the email and password from step 2. The admin URL is hidden from site navigation and excluded from indexing. Authorization is enforced on the server and by database policies.

## Verify the connection

- Open `/blog/hello-world` while signed out. Check the table and code sample.
- In `/admin`, create a temporary draft. Wait for **Saved**, refresh, reopen it, and check that its URL is inaccessible in a private window.
- Add a summary and try **Preview**. Verify media with a non-sensitive test image. Use a test project to check publishing and scheduling if you want to avoid adding test content to the live blog.
- Publish, then edit the text and wait for **Saved**. A fresh public page should still show the earlier version until **Update → Publish changes**. Use **Unpublish article** to return it to drafts. Sign out of the studio when finished.

## Day-to-day notes

- The editor autosaves after a short pause. **Articles** waits for pending writes. A stale tab will ask you to copy your edits and reload if another tab saved first. Wait for **Saved** before closing the browser.
- Choose a stable URL before publishing. Editing the URL of a published post breaks old links. Enter up to 10 comma-separated tags. SEO fields default to the title and summary.
- **Schedule** uses the time zone shown in the dialog. The database releases the scheduled version on requests after the chosen time. Later edits remain private until you save the schedule again. A live post stays available while you prepare an immediate update. There is no background job or redeploy.
- **Media** accepts JPG, PNG, GIF and WebP up to 3 MB. Local demo files are limited to 220 KB. Supabase uploads are publicly readable by URL immediately, including files used in drafts. Use public-safe images only. Removing a post leaves its media available for reuse.
- **Insights** counts page views and approximate completions for each article. A completion requires at least 15 seconds of visible reading time and reaching the end. Repeat visits, bots and blocked requests affect totals. No visitor identifiers are stored in the blog tables.
- To remove access, run `delete from private.blog_owners where user_id = 'YOUR-USER-UUID';` in SQL Editor. To replace an account, create another confirmed user and grant that UID access. Anyone granted access can manage all posts.

## Troubleshooting

- **Connect Supabase** in production means the deployment is missing at least one environment variable. Verify the target environment, then redeploy.
- **This account does not have access** means the authenticated UID is missing from `private.blog_owners`. Verify it in the same project as the URL and key.
- For refused reads or uploads, check that the SQL completed, the Data API is enabled for the public schema, and the publishable key belongs to that project. Keep row-level security enabled.
- To switch back to the original Markdown blog, remove both variables and redeploy. Database entries remain in Supabase and will be hidden until you reconnect.
