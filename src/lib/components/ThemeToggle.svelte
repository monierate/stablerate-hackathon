<script lang="ts">
	import { onMount } from 'svelte';
	import Icon from './Icon.svelte';

	let theme = $state<'dark' | 'light'>('dark');
	onMount(() => {
		theme = (document.documentElement.getAttribute('data-theme') as 'dark' | 'light') ?? 'dark';
	});
	function toggle() {
		theme = theme === 'dark' ? 'light' : 'dark';
		document.documentElement.setAttribute('data-theme', theme);
		try {
			localStorage.setItem('theme', theme);
		} catch {}
	}
</script>

<!-- Both icons are in the page and the theme on <html> picks one, so the right
     icon shows from the first paint (the server can't know the saved theme). -->
<button type="button" class="btn w-11! px-0! md:w-10!" onclick={toggle} aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}>
	<span class="contents [[data-theme=light]_&]:hidden"><Icon name="sun" /></span>
	<span class="hidden [[data-theme=light]_&]:contents"><Icon name="moon" /></span>
</button>
