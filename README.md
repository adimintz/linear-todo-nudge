# Linear to-do nudge

Chrome extension. While linear.app is open, it checks your to-do (unstarted) Linear tickets every 10 minutes and offers to work on the ones you haven't addressed yet. **Open in Claude** starts a new Claude Code desktop session that runs the `tickets` skill on them.

## Install

1. Open `chrome://extensions` and turn on **Developer mode**.
2. Click **Load unpacked** and pick this folder.
3. Click the extension's toolbar icon to open its settings.
4. Paste a Linear personal API key (Linear: Settings → Account → Security & access → Personal API keys) and save.
5. Reload linear.app.

## How it works

- **Tick the tickets** you want, then **Open N in Claude**. It opens `claude://code/new?q=…&folder=…` with the message filled in (press Enter to send) and marks only the ticked tickets as addressed.
- **On a ticket's page**, the popover is only about that ticket, if it's one of your to-do tickets (even an addressed one).
- **Not now** only closes the popover for the page you are on. It shows again on the next check.
- **Reset addressed tickets** (settings page) clears the addressed list, so every to-do ticket is offered again.
- The API key, folder and addressed list are kept in the extension's Chrome storage.
