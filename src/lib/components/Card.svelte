<script lang="ts">
  export let title: string;
  export let description: string;
  export let image: string;
</script>

<div
  class="flex items-center p-4 sm:p-5 bg-white rounded-xl shadow-md hover:shadow-lg transition-shadow duration-300 cursor-pointer"
>
  <img
    src={image}
    alt={title}
    class="w-14 h-14 sm:w-16 sm:h-16 rounded-lg object-cover mr-4 flex-shrink-0"
  />
  <div class="flex-1">
    <h2 class="text-lg sm:text-xl font-semibold text-gray-900 leading-snug">
      {title}
    </h2>
    <p class="text-sm sm:text-base text-gray-600 mt-1">
      {description}
    </p>
  </div>
</div>
