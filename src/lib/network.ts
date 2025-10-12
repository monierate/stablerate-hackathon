type NetworkHandler = () => void;

interface NetworkEvents {
	onOnline?: NetworkHandler;
	onOffline?: NetworkHandler;
	onChange?: (isOnline: boolean) => void;
}

// Simple connectivity check
async function checkOnline(): Promise<boolean> {
	if (!navigator.onLine) return false;
	try {
		const res = await fetch('/api/ping.json', { cache: 'no-store', mode: 'no-cors' });
		return res.ok || res.type === 'opaque';
	} catch {
		return false;
	}
}

/**
 * Listen for browser network changes
 * @param events - callbacks for online/offline/change
 * @returns a cleanup function to remove listeners
 */
export function listenForNetworkChanges(events: NetworkEvents) {
	let currentStatus = navigator.onLine;

	async function handleChange() {
		const isOnline = await checkOnline();
		if (isOnline !== currentStatus) {
			currentStatus = isOnline;
			if (isOnline) events.onOnline?.();
			else events.onOffline?.();
		}
		events.onChange?.(isOnline);
	}

	// Add listeners
	window.addEventListener('online', handleChange);
	window.addEventListener('offline', handleChange);

	// Initial status check
	handleChange();

	// Return cleanup function
	return () => {
		window.removeEventListener('online', handleChange);
		window.removeEventListener('offline', handleChange);
	};
}

/**
 * Get current online status (with optional verification ping)
 */
export async function getNetworkStatus(): Promise<boolean> {
	return checkOnline();
}
