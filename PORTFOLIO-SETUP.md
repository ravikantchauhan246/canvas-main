# Manage Experience and Skills

The existing [studio](https://ravikantchauhan.tech/admin) uses your blog owner account. The Experience and Skills tabs load independently of Articles, Media and Insights. The homepage and PDF have a bundled copy of your current role and ten skills for use before setup or if the database is unreachable.

## One-time setup in Supabase

1. Open the **same project** your blog uses. If the blog has never been set up, complete [Blog Studio setup](BLOG-SETUP.md) first.
2. Open **SQL Editor → New query**. Copy the **entire** [supabase/portfolio.sql](supabase/portfolio.sql) file into the editor. Clear any text selection and run the whole query as the project administrator. The script starts with a comment and `begin;` and ends with `commit;`. It has no placeholders. Running a highlighted fragment can cause a syntax error.
3. If Supabase shows a warning about policy changes, review the SQL. It replaces the two policies named **Portfolio owners read drafts** and **Portfolio logo uploads** for this feature. It uses the existing `public.is_blog_owner()` function and leaves the blog tables, owner list, blog media and blog policies alone.
4. Open **/admin** with your existing sign-in. If it was already open, refresh it. Look for Jade Global in **Experience** and ten published keys in **Skills**. If Supabase is still refreshing its schema, wait a few seconds and click **Retry**.

The SQL enables row-level security, installs the owner-only editing functions and public read function, and creates a public Storage bucket called `portfolio-logos`. Every existing blog owner can manage the portfolio. No new user, UID, API key, Vercel variable or manual bucket setup is required. The deployed studio picks up the new schema without another build.

### Optional check

Run this separate query in SQL Editor after installation. On first setup the results are 1 role and 10 skills.

```sql
select jsonb_array_length(p->'experience') as roles,
       jsonb_array_length(p->'skills') as skills
from (select public.published_portfolio() as p) as result;
```

With the existing server variables available in your shell, run `node scripts/check-portfolio.mjs` for a read-only smoke test. It bypasses the website cache and fallback and expects at least one published entry in each section. An intentionally empty section will fail this optional check.

## Editing

- **Experience**. Add a role or edit an existing one. For a promotion, first set the old role’s end month and publish the change. Reopen it and choose **Add another role at this company** to reuse company details. Move your newest role to the top. The first published role appears on the monitor.
- **Experience receipts** show the first achievement if you enter one. Keep it short so it fits on two lines. All achievements remain available in the role details. If there are no achievements, the receipt shows the technologies. Each printer button tears off the current receipt before printing a new one. The orange feed key and **Tear off** advance to the next published role, or repeat the role when there is only one. **Replay print** always repeats the current role.
- **Logos**. Upload a PNG, JPEG or WebP of up to 1 MB. Uploads are public immediately, including before a draft is published. Removing a logo from a form leaves the file in Storage so older versions can still use it. Only upload public assets.
- **Technologies**. Select published skills or type comma-separated names. These labels are saved with the job to preserve the historical record when skills change.
- **Skills**. Choose a name, category, icon, key color and description. For a long name, add a key label up to ten characters. The keypad adds another bank for every ten published skills. The monitor summarizes the first ten. The résumé lists all published skills.
- **Save draft** keeps the form private and preserves the previous public version. Use **Preview** to see the entry with the other published entries. **Publish** or **Publish changes** updates the homepage and downloadable résumé. Reopen the public page to see it. An optional résumé description replaces the role summary in the PDF.
- **Order** changes take effect immediately. Use the drag handle or up and down arrows. Editors in stale tabs must refresh before overwriting a newer revision.
- **Unpublish** removes a live entry and keeps its draft. **Archive** removes it from both the public page and the active list. **Restore** brings it back as a draft. Deleting an archived item permanently removes its version history. Rerunning the migration preserves edits and deletions.
- **Load version** brings a previous edit into the form for review. Save or publish it explicitly. The last 15 changed versions are retained per entry.

For local development with neither Supabase variable set, `pnpm dev` provides a browser-only demo. Demo changes stay in local storage and never reach Supabase or the public portfolio. Logo uploads require a connected project.
