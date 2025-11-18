import { browser } from "$app/environment";

/**
 * Attempts to load an image normally in the browser.
 * If it fails (e.g., 404 or network error), returns a fallback URL.
 *
 * @param url - The primary image URL.
 * @param fallbackUrl - The fallback image URL to use if loading fails.
 * @returns Promise<string> - The resolved image URL (either original or fallback).
 */
export async function loadImage(url: string, fallbackUrl: string): Promise<string> {
    return new Promise((resolve) => {
        if (!browser) {
            resolve(fallbackUrl);
            return;
        }
        const img = new Image();
        img.onload = () => resolve(url);
        img.onerror = () => resolve(fallbackUrl);
        img.src = url;
    });
}
