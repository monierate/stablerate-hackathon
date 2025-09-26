<script lang="ts">
  export let title: string;
  export let description: string;
  export let image: string;
</script>

<div class="flex items-center p-3 bg-gray-50 rounded-xl shadow-sm">
  <img src={image} alt="icon" class="w-12 h-12 rounded-lg mr-3" />
  <div>
    <h2 class="font-medium text-xl">{title}</h2>
    <p class="text-sm text-gray-500">{description}</p>
  </div>
</div>
