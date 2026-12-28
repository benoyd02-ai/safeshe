# SafeShe

SafeShe is a local-first personal safety planning app for trusted contacts, SOS message drafts, journey check-ins, an alert timeline, private notes, and official support links.

## Live app

After GitHub Pages is enabled, the app will be available at:

https://benoyd02-ai.github.io/safeshe/

## Desktop app

## Open it

Double-click the **SafeShe** desktop shortcut. It opens the app in a dedicated Chrome or Edge app window, or in your default browser if neither is installed. No Python install or internet connection is needed for the local app itself.

## What works

- Add, edit, and remove contacts after recording their consent.
- Create a unique, timestamped local SOS alert and open an SMS draft for selected contacts.
- Record whether you marked the SMS as sent or reported that it failed. The app never claims that a carrier delivered it.
- Start and close a journey, set a check-in time, see when the time has passed, and prepare a message for selected contacts.
- Include one location reading in a message only after selecting the option and granting browser permission (supported when opened from a secure browser context).
- Keep short private incident notes on this computer, manage them, and open official emergency and reporting resources.
- Keep an offline app shell after first launch.

## Delivery and safety limits

SMS opens through the device's handler and requires you to review and send. SafeShe cannot read SMS replies or get carrier delivery receipts. “You marked sent” is your own confirmation, not provider verification. The journey timer is an on-screen check-in reminder; SafeShe cannot contact anyone automatically if the time passes. The app does not contact police or dispatch emergency help.

The app stores contacts, alert history, journeys, and notes in browser local storage for this app. It is kept in the browser profile on this device and is not encrypted by this app. Protect your Windows account and delete your data from Help when you no longer need it.

## Hosting and provider limits

The hosted app is a static GitHub Pages site. It has no account login, cloud database, SMS provider, push provider, or delivery webhook. Data remains in the visitor's browser storage on that device. SMS is prepared for the visitor to review and send; SafeShe cannot verify delivery or dispatch emergency help. Location is included only after the visitor chooses it and grants browser permission; there is no background tracking.
