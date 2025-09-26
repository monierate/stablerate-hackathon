<script lang="ts">
  export let provider: string;
  export let rate: number;
  export let logo: string;
</script>

<div class="flex justify-between items-center p-5 bg-gray-100 rounded-2xl">
  <div class="flex items-center space-x-2">
    <img src={logo} alt={provider} class="w-8 h-8 rounded-full object-cover" />
    <span class="font-medium text-gray-600">{provider}</span>
  </div>
  <span class="font-bold text-lg text-green-900">₦{rate}</span>
</div>
