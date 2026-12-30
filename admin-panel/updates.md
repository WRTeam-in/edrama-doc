---
sidebar_position: 11
title: Updates
description: Installing an update package, and moving to another domain.
---

# Updates

<AdminPath path="System › Updates" /> shows the **Installed version** and the **Update history**. Members whose role can open **Settings** can see this page; only the **Owner** can install updates.

<Anchor id="moving-to-another-domain" />

## Move to another domain

To move eDrama to a new domain:

<Steps>

1. **Move the backend.** Copy the project folder and the database to the new server, or point the new domain at the same folder ([VPS](/admin-panel/vps-server/), [shared hosting](/admin-panel/shared-hosting/)).
2. **Change the address.** In `.env`, set `APP_URL` to the new address, such as `https://admin.new-domain.com`, then run `php artisan config:cache` (or `php artisan config:clear`).
3. **Update everything that names the old domain:** the app's `apiBaseUrl` and `shareBaseUrl` ([Connect to your server](/mobile-app/app-settings/)), the stores' notification URLs, AdMob's verification callback, the website's `EDRAMA_API_URL`, and Firebase's authorised domains ([callback addresses](/admin-panel/integrations/#callback-addresses)).

</Steps>

<Anchor id="updating-edrama" />

## Install an update

Updates come from CodeCanyon as a zip named like `update-1.0.0-to-1.1.0.zip`, holding `version_info.json` and `source_code.zip`: upload the zip as it is, without unzipping it. Updates go **one version at a time**: each one moves you **exactly one version forward**: to go from 1.0.0 to 1.2.0, install the 1.0.0 → 1.1.0 update first, then 1.1.0 → 1.2.0.

<Screen
  id="admin-updates"
  type="browser"
  wire="form"
  url="/admin/updates"
  title="Updates"
  caption="Updates: the installed version, and the Owner's form for an update package."
  markers={[
    {x: 57.9, y: 22.3, title: 'Version', text: 'The installed version, the last update and, once there are any, the update history.'},
    {x: 59, y: 38.7, title: 'Install an update', text: 'One form, for the Owner only.'},
    {x: 33.1, y: 45.9, title: 'What happens', text: 'The package is checked first; only then is the update installed.'},
    {x: 57.9, y: 58.1, title: 'Update package (.zip)', text: 'Drop the zip here or browse for it. Then you confirm you backed up the database and files.'},
    {x: 92.7, y: 71.8, title: 'Install update', text: 'Checks the package and installs it.'},
  ]}
/>

<Steps>

1. **Back up first.** Download a copy of your database and the project folder (most hosting panels have a one-click backup).
2. **Pick a quiet time.** The update doesn't switch the app into maintenance mode, so run it when few people are using it.
3. Open <Path>System › Updates</Path> as the Owner.
4. Choose the update zip under **Update package (.zip)**.
5. Tick **I backed up the database and files**.
6. Choose **Install update**.

</Steps>

What happens next, in order:

| Step | What it means |
|---|---|
| **Package checked** | Its version must follow yours exactly, and every file inside is inspected for safety. |
| **Update installed** | Every file about to be replaced is first backed up to `storage/app/private/updates/`, then the new files are written and the database changes run. |

When it's done, the page shows the new **Installed version** and adds a line to **Update history**. Then restart the workers so they load the new code:

```bash title="Server"
php artisan queue:restart
```

:::warning[Why an update can be refused]
- It's for a different version than the one installed (updates go one at a time).
- It's larger than the upload limit (300 MB by default, and also your PHP `upload_max_filesize` and `post_max_size`).
- It tries to write outside the allowed folders. Your `.env` and `storage` folder are never touched by an update.
:::

## Updating the mobile app

The app's source code is updated separately: copy your changes (server address, name, package name, Firebase files, logos and colours) into the new version of the app project, then build and publish it. Keeping your changes to the files listed in [Mobile app setup](/mobile-app/) makes this quick.
