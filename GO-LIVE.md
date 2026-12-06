# Going live

Everything that has to be true before a real class sits a real paper, in the
order it has to be true, with what each step costs and what it breaks if you
skip it.

`QUICKSTART.md` is the how. This is the what-and-why, and the list to tick.

---

## What you have to get hold of

Five things, none of which the code can supply.

| | What | Cost | Where |
|---|---|---|---|
| 1 | A Google Cloud project with an OAuth client | free | console.cloud.google.com |
| 2 | A domain name | free, or Rs 200-700/yr | duckdns.org, or any registrar |
| 3 | A Linux server, 2 vCPU / 4 GB | ~Rs 450-550/mo | OVHcloud Mumbai, Hetzner |
| 4 | A way to pay for it | — | card or UPI, see below |
| 5 | The real email addresses of your staff and students | free | the college |

**On paying.** Check before you pick a provider that it takes an Indian card or
UPI. Some ask for a card that supports international payments, and some hold a
small refundable amount to verify it. This is the step most likely to lose you
an evening, and it is worth doing first, before you have arranged anything else
around a provider you then cannot pay.

**On the server.** Billing is hourly against the monthly figure, so trying this
for three days costs about Rs 50. Create it, test, delete it, create it again
when the college is ready.

---

## The one that will catch you out

**Publish the OAuth consent screen before the paper. Not on the day.**

While the consent screen is in **Testing**, only the accounts you have typed
into the test-user list can sign in — a hundred of them, maximum — and their
consent expires seven days after they give it. That second part is the nasty
one: a rehearsal that worked perfectly last week will fail for the same
students this week, and nothing in this application can tell you why. They
will just be bounced back to the login page.

This app asks Google for nothing but `openid`, `email` and `profile`. Those are
basic scopes, so once the app is **published** there is no user cap and no
verification to sit through. Publishing is a button.

    console.cloud.google.com -> APIs & Services -> OAuth consent screen
    -> Publish app

Do it once, well before the first paper, and confirm a student who was never a
test user can sign in.

---

## The order

**1. Google.** Create the OAuth client (Web application). Copy the client id
into `server/.env` as `GOOGLE_CLIENT_ID`. Publish the consent screen as above.

**2. The domain.** Point its A record at the server's IP. Buy the name before
the demo if you can — it ends up in the OAuth client, the share links, the QR
codes and people's bookmarks, and moving it later means redoing all of them.

**3. The server.** Ubuntu 22.04, *not* 24.04.

```bash
git clone https://github.com/dhanushkumar066/KPR-Coding-Platform.git /opt/kpr-exams
cd /opt/kpr-exams
sudo bash scripts/setup-server.sh
```

**4. TLS.** `sudo certbot --nginx -d your-domain`. Not optional: the session
cookie is `Secure`, so over plain http nobody can stay signed in. It presents
as a mysterious login bug and is not one.

**5. Tell Google the address.** Add `https://your-domain` to the OAuth client's
**Authorised JavaScript origins**. Google takes a minute to apply it.

**6. Prove it.** `npm run verify` for the code, `npm run preflight` for the
deployment. Every preflight line must say `ok`. It runs real code through the
sandbox rather than pinging it, because a judge that answers but cannot execute
marks a whole paper zero while looking healthy.

**7. Clear the rehearsal.** `npm run reset -- --yes --keep-staff`. A machine
that has been practised on carries the practice, and that is the first thing a
teacher sees.

**8. Add people.** Sign in yourself; it asks once which department you head.
Then **Staff** -> add teachers by email. They can be added before they have
ever signed in.

**9. Rehearse.** Twenty to thirty real students, two questions, the hall's own
machines and the hall's own network, with you watching the **Live proctor**
tab. A rehearsal finds what no checklist does: the hall's firewall, the browser
version on the lab machines, a projector that makes every second screen fire at
once.

**10. Backups.** Git holds the code and none of the students' work.

```bash
# /etc/cron.daily/kpr-backup
mongodump --db college_coding_app --out /backup/$(date +\%F)
tar czf /backup/uploads-$(date +\%F).tgz /opt/kpr-exams/server/uploads
```

Restore one onto a spare machine once, before you rely on it. A backup you have
never restored is a belief, not a backup.

---

## Before you hand it to the college

The difference between lending them something and giving it to them is whether
it still works once you lose interest.

- **Move the Google OAuth client to a college-owned account.** If it lives in
  your personal Google account, sign-in for the whole college depends on you
  keeping that account, forever. This is the single most important handover
  step and the easiest one to forget.
- **Put a college address in `ADMIN_EMAILS`,** not yours. Their first sign-in
  makes them head of department, and they add everyone else themselves.
- **Put the domain and the server in a college-owned account too,** or write
  down plainly who owns them and what happens when the card on file expires.
- **Hand over `DEPLOYMENT.md`,** which has the reasoning behind each decision
  and a section on what to do when something breaks mid-exam.

---

## Known limits, so nobody is surprised

- **Windows cannot host this.** Judge0's sandbox needs cgroup v1, which exists
  on Linux. Windows is fine for development; the exam server is Linux.
- **Serverless cannot host this either** — not Vercel, not Netlify. Grading
  continues after the response has been sent, and those platforms stop the
  process at that point.
- **Graph and n-ary tree questions are not supported.** The authoring screen
  refuses them rather than accepting them and grading them wrongly.
- **A browser cannot detect a second screen,** or a phone, or a person. The
  live proctor tab shows who is connected and what they are doing in the page;
  it is an aid to invigilation, not a replacement for it.
