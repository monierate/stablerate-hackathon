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

<button type="button" class="btn !w-11 !px-0 md:!w-10" onclick={toggle} aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}>
	<Icon name={theme === 'dark' ? 'sun' : 'moon'} />
</button>
