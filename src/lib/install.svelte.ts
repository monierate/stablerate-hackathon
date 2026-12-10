// Installing Stablerate as an app (PWA): shared by the header's install button
// (InstallButton.svelte) and the More sheet's Install app row (BottomNav.svelte).
//
// Chrome, Edge and Android give us their install prompt (caught early in
// app.html as window.__installPrompt); other browsers can't be prompted from the
// page, so the button shows the steps instead. Once installed, Chrome stops
// offering the prompt, and the steps say so. Installed is known from
// getInstalledRelatedApps (Android, Windows; the manifest's related_applications)
// or from the 'pwa' mark in localStorage, set when the app is installed or opened
// as the app (the app window shares storage with the browser), and cleared in
// app.html when the browser offers the prompt again (the app was removed).

type Prompt = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };
const w = () => window as unknown as { __installPrompt?: Prompt | null };

/** Set once the app is installed from this page; the install controls then hide. */
export const pwa = $state({ installed: false });

function mark() {
	try {
		localStorage.setItem('pwa', 'installed');
	} catch {}
}

let watching = false;
/** Call on mount: notes an install, and that the app was opened as the app. */
export function watchInstall() {
	if (watching) return;
	watching = true;
	if (matchMedia('(display-mode: standalone)').matches) mark();
	window.addEventListener('appinstalled', () => {
		pwa.installed = true;
		mark();
	});
}

/** Shows the browser's install prompt if it offered one; false if it didn't. */
export async function promptInstall() {
	const p = w().__installPrompt;
	if (!p) return false;
	w().__installPrompt = null; // a prompt can only be shown once
	await p.prompt();
	if ((await p.userChoice).outcome === 'accepted') {
		pwa.installed = true;
		mark();
	}
	return true;
}

async function alreadyInstalled() {
	try {
		if (localStorage.getItem('pwa') === 'installed') return true;
		const nav = navigator as Navigator & { getInstalledRelatedApps?: () => Promise<unknown[]> };
		return ((await nav.getInstalledRelatedApps?.()) ?? []).length > 0;
	} catch {
		return false;
	}
}

/** What to tell a visitor whose browser gave us no prompt: a heading and the steps. */
export async function installHelp() {
	const ua = navigator.userAgent;
	const mobile = /Android|iPhone|iPad|iPod/.test(ua);
	if (await alreadyInstalled()) {
		return { installed: true, heading: 'Stablerate is installed', steps: mobile ? 'Open it from your home screen.' : 'Open it from your apps, or click Open in app in the address bar.' };
	}
	const heading = 'Install Stablerate';
	const installed = false;
	const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
	if (ios) return { installed, heading, steps: 'Tap the Share button, then Add to Home Screen.' };
	if (/Firefox\//.test(ua)) return { installed, heading, steps: /Android/.test(ua) ? 'Open the browser menu, then choose Add to Home screen.' : 'Firefox can’t install sites as apps. Open Stablerate in Chrome, Edge or Safari to install it.' };
	if (/Safari\//.test(ua) && !/Chrome|Chromium|Edg\//.test(ua)) return { installed, heading, steps: 'In the menu bar, choose File, then Add to Dock.' };
	if (/Android/.test(ua)) return { installed, heading, steps: 'Open the browser menu, then choose Install app or Add to Home screen.' };
	return { installed, heading, steps: 'Click the install icon at the right of the address bar, or open the browser menu and choose Install Stablerate.' };
}
