# ASU Project Count Us: Maintenance Guide

Keep this file somewhere safe. It explains how the portal fits together and how to fix the problems most likely to come up.

## 1. What is what

| Part | Where it lives | What it does |
|---|---|---|
| Website | `index.html`, `js/app.js`, `css/styles.css` on your host | The page students see and the registration form |
| Database | Your private Google Sheet (tabs: `Secondary`, `Tertiary`, `Alumni`) | Stores every registration |
| Brain | Apps Script (`Code.gs`) attached to that sheet | Saves entries, blocks duplicates, creates Student IDs, reports the count |

The website talks to the script through one link (the `/exec` URL). If that link or the script breaks, the site cannot save or count.

**Keep this folder layout.** The HTML looks for these exact paths:

```
index.html
js/app.js
css/styles.css
```

## 2. Settings you can change (top of `js/app.js`)

| Setting | Meaning |
|---|---|
| `appsScriptWebAppUrl` | The `/exec` link of your deployed script |
| `targetGoal` | The target number shown on the progress bar |
| `coordinatorWhatsApp` | `https://wa.me/234XXXXXXXXXX` (country code, no plus, no leading 0) |
| `manualAdjustment` / `categoryAdjustment` | Add or subtract from the live count. **Keep at 0** unless you have a reason. |

After editing, upload the file again and hard refresh the site (**Ctrl+Shift+R**).

## 3. The golden rule for the script

**Saving the script does not update the live link.** Every time you change the code:

1. Click **Deploy → Manage deployments**.
2. Click the **pencil** icon on your existing deployment. Do not choose "New deployment", because that creates a different link.
3. Set **Version** to **New version**, then click **Deploy**.
4. Open the `/exec` link in a browser. You should see `"ok":true` and the version number.

Settings that must stay as they are: **Execute as: Me** and **Who has access: Anyone**.

## 4. How the rules work

**Duplicates.** A student counts as already registered when the **same name plus same phone**, or the **same name plus same school**, already exists in **any** of the three tabs. Phone numbers are compared by their last 10 digits, so `0801...`, `801...` and `+234801...` all match. Capital letters and extra spaces in names are ignored.

**Counting.** The number on the site is the number of **unique students** across all tabs, not the number of rows.

**Student IDs.** Format: `ASU-001-26` (running number, then the year). The number runs across all three tabs, so no two students share an ID. It restarts at 001 each January (`ASU-001-27`).

- Deleting a row does **not** free up its ID. The next student still gets the next number.
- **Do not run `resetIdCounter` once real registrations exist.** The next student would get an ID that is already taken. It is only for clearing out test data before launch.

**Email** is required for Tertiary and Alumni only.

**Phone** is optional for Secondary students only (some do not have a number). When it is left blank, duplicates are caught by name plus school only, so two different students with the same name in the same school will be treated as the same person. Ask them to add a middle name or initial.

## When a secondary student moves up to university (manual method)

Until an automatic update is built, an officer can do this by hand and the student keeps the same Student ID:

1. In the `Secondary` tab, select that student's row and cut it (**Ctrl+X**).
2. In the `Tertiary` tab, click the first empty cell in column A and paste (**Ctrl+V**). Columns A to F (ID, date, name, phone, gender, lineage) carry over.
3. Column G is now the old school. Replace it with the new institution, then fill in `Email`, `Level` and `Course` in columns H, I and J.
4. Delete the now-empty row left behind in `Secondary`.

Do **not** ask the student to register again on the website. Their name and phone would be blocked as a duplicate, and if the details differ they would be counted twice.

## 5. Problems and fixes

**"Could not send submission: ..." (red message on the form)**
The text after the colon tells you the cause.
- *"unexpected reply"*: the script is not deployed correctly. Redo section 3 and check access is **Anyone**.
- *"Failed to fetch"*: the student has no internet, or the `/exec` link in `app.js` is wrong.
- Press **F12 → Console** and read the red line for details.

**The counter shows the wrong number or will not update**
1. Open the `/exec` link directly. This shows what the script itself sees.
2. If the link shows the right number but the site does not, the site is serving an old file. Hard refresh, or re-upload `js/app.js`.
3. If the link shows the wrong number, check all three tabs for leftover rows. Press **Ctrl+End** in each tab to find hidden rows far down.
4. The count is cached for about 30 seconds. Wait before re-checking.
5. Check `manualAdjustment` and `categoryAdjustment` are `0`.
6. Make sure the script belongs to the spreadsheet you are looking at (open it from **Extensions → Apps Script** inside that sheet). A copied spreadsheet has its own separate script.

**A real student is told "already registered" but is a different person**
This happens when two different people share a name and a school. Ask the student to add a middle name or initial. As a last resort you can type their row into the sheet by hand, but then also give them an ID yourself.

**A duplicate got through**
Check the two rows. The check only matches the same name with the same phone or school. A different spelling of the name (for example "Joseph" and "Josef") counts as a different person. Delete the extra row by hand.

**Phone numbers lose their leading zero in the sheet**
The phone column (D) must stay formatted as **Plain text**. Select column D, then **Format → Number → Plain text**.

**The sheet looks wrong or a tab is missing**
In Apps Script, choose `setupSheets` in the function dropdown and click **Run**. It creates missing tabs with the correct headers. It never overwrites tabs that already have data.

**Form does not open, or the menu or FAQ does nothing**
Almost always an old cached `app.js`. Hard refresh (**Ctrl+Shift+R**) or clear the site data on the phone.

## 6. Looking after the sheet

- **Do not rename the tabs** (`Secondary`, `Tertiary`, `Alumni`) or the header row.
- **Do not insert, delete, or reorder columns.** The script reads columns by position (A = Student ID, C = Name, D = Phone, G = School).
- Sorting and filtering rows is fine, but clear any filter before you check counts.
- **Back up regularly:** **File → Download → Microsoft Excel (.xlsx)**, or **File → Make a copy**. If you make a copy, the copy has its own separate script. Do not point the website at it.
- **Keep the sheet private.** It holds names, phone numbers and emails. Share it only with the officers who need it. The `/exec` link is public but only shows counts, never names.

## 7. If you ever need to start over

1. Delete the data rows (not row 1) in all three tabs.
2. In Apps Script, run `resetIdCounter` once. Only do this when there is no real data.
3. Open the `/exec` link and confirm it shows 0 registered.
4. Refresh the site.
