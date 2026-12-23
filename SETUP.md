# Putting the site online

You need a free GitHub account. This takes about 15 minutes, once.

Before you start, go to your GitHub **Settings > Emails** and turn on **Keep my email addresses private**, so your email doesn't show on your changes.

1. **Create the repository.** On GitHub, select **New repository**, name it `nba-cap-sheet`, choose **Public** and create it.
2. **Upload the files.** On the new repository's page, choose **uploading an existing file**. Drag in everything from inside this folder, including the subfolders, and select **Commit changes**. `index.html` has to sit at the top level, not inside another folder.
3. **Turn on publishing.** Go to **Settings > Pages**. Under **Source**, choose **GitHub Actions**. Do this before the next step.
4. **Add the daily job.** Go back to the **Code** tab and choose **Add file > Create new file**. For the name, type `.github/workflows/update.yml` exactly, including the dot at the start. Paste in everything from `setup/update.yml` and commit.
5. **Watch it run.** Open the **Actions** tab. The job starts by itself and takes a minute or two. A green check means the site is live at `https://YOUR-USERNAME.github.io/nba-cap-sheet/`.
6. **Test the update.** In **Actions**, open **Update and publish** and choose **Run workflow**. This runs the same update that will happen every day.

From then on, the site updates its salaries, transactions and standings every morning, and publishes again whenever you change a file. `GUIDE.md` explains the daily report.

## If something goes wrong

- **The job has a red X.** Open it and read the step that failed. Problems with the data are explained in plain words, with the file and line. The last working version of the site stays online.
- **The Publish step failed.** Check step 3, then choose **Re-run all jobs**.
- **"Report a failed update" has the red X.** The site is still online. One source couldn't be updated today, and the run's summary says which and why. If JJNBA answers with error 403, his site is blocking automated visits, so ask him to allow this one.
- **"Save the changes" failed because permission was denied.** Go to **Settings > Actions > General > Workflow permissions**, choose **Read and write permissions** and run it again.
- **The page shows "Payroll data did not load".** The `data` folder is missing or isn't at the top level.
- **Updates come late.** GitHub runs scheduled jobs when it has room, so they can be hours late, mostly on new accounts.
- **Updates stopped.** GitHub turns off scheduled jobs after 60 days with no changes to the repository, which can happen in the summer. Open **Actions** and turn the job back on.

## Without the daily job

To publish with no automatic updates, skip steps 3 to 6. In **Settings > Pages**, choose **Deploy from a branch**, then **main** and **/ (root)**.
