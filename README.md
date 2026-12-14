# Reem's Dashboard

A private control panel for your portfolio website. Everything the site shows
comes from your Supabase database, and this dashboard edits that database:

| Section | What you can do |
|---|---|
| **Overview** | Counts, a setup checklist, latest messages, your projects by folder |
| **Messages** | Read contact-form messages, mark read/unread, reply by email, delete |
| **Projects** | Add / edit / delete / duplicate / reorder. Upload the cover, gallery and screen recording, set tools, featured… |
| **Folders** | Your categories: title, slug, subtitle, accent colour, order |
| **What I do · Skills · Experience · Process** | Everything on those pages |
| **Education & certificates** | Degrees, courses, competitions, with certificate images |
| **Profile** | Name, bio, email, availability, portrait photo, CV (PDF), social links |
| **Page texts** | The title, intro, small label and handwritten line of every page |

Shortcuts: **Ctrl + S** saves, **Esc** closes a form, and double-click a row to edit it.

---

## 1. Try it right now (demo mode, no setup)

You need Node.js 18+.

```bash
cd reem-dashboard
npm install
npm run dev
```

Open **http://localhost:5174**. With no Supabase keys, it starts in **demo mode**
with a copy of your real content. Changes are saved in your browser only, so you
can click around safely. "Reset demo" (bottom left) puts the original content back.

To see your project images in demo mode, run the website at the same time
(`npm run dev` in the `reem-desk` folder, on http://localhost:5173).

---

## 2. Connect it for real (Supabase)

Do this once. Use the **same** Supabase project as the website.

1. **Website tables:** in Supabase → **SQL Editor**, run the website's
   `reem-desk/supabase/schema.sql`, then `reem-desk/supabase/seed.sql`
   (skip this if you already did it).
2. **Dashboard permissions:** run `reem-dashboard/supabase/admin.sql`.
   This lets only admins change things, opens the inbox to admins, and creates a
   `media` storage bucket for your uploads.
3. **Your login:** Supabase → **Authentication → Users → Add user**. Enter your email
   and a strong password, and tick *Auto confirm user*.
4. **Make yourself admin:** back in the SQL Editor, run:
   ```sql
   insert into admins (user_id, email)
   select id, email from auth.users where email = 'reemahmedsalman48@gmail.com';
   ```
5. **Keys:** copy `.env.example` to `.env` and fill in the values from
   Supabase → **Project Settings → API** (the same two values as the website's `.env`):
   ```
   VITE_SUPABASE_URL=https://xxxx.supabase.co
   VITE_SUPABASE_ANON_KEY=eyJ...
   VITE_SITE_URL=http://localhost:5173
   ```
   When the website is online, change `VITE_SITE_URL` to its real address
   (for example `https://reemahmed.vercel.app`), so previews and "open on website" links work.
6. Restart with `npm run dev`. You'll see a sign-in screen; use the login from step 3.

From now on, anything you save shows up on the website the next time a page loads.

**Security:** the anon key is safe to be public, because the database rules from
`admin.sql` only let accounts in the `admins` table change anything. Never put
the *service_role* key in either project.

---

## 3. Put the dashboard online (optional)

Deploy it as a **separate** Vercel or Netlify project from the same GitHub repo
(or its own repo):

- Root directory: `reem-dashboard`
- Build command: `npm run build`, output directory: `dist`
- Environment variables: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_SITE_URL`

`vercel.json` and `public/_redirects` are already included. The dashboard tells
search engines not to index it, and it's protected by your login anyway.

---

## Uploads

- Images, videos and your CV go into the Supabase **media** bucket, and their links
  are saved automatically.
- Keep screen recordings short (under ~10 MB). Supabase's free plan allows 50 MB per file.
- Before uploading a certificate, hide any ID numbers on it.
- The images that are already on your site (in `reem-desk/public/projects/`) keep
  working. You only need to upload new ones.

## Where things live

```
src/config/tables.js     every section, its fields and columns (add a field here)
src/lib/db.js            Supabase + demo backends, uploads, sign-in
src/pages/               Overview, Messages, Profile, TablePage (all list sections)
src/components/          the edit drawer, form fields (upload, tags, links…), toasts
supabase/admin.sql       permissions + media bucket
scripts/make-demo-data.mjs   refreshes demo content from the website (npm run demo-data)
```
