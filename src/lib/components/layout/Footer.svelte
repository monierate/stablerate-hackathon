<script lang="ts">
  import { abbrNumber, formatNumber } from "$lib";

  export let marketData = {
    current_price: 1,
    market_cap: 182958887170,
    volume_24h: 56706680873,
    price_change_24h: 0.00003128,
    price_change_percentage_24h: 0.00313,
    market_cap_change_24h: -2858658.3529052734,
    market_cap_change_percentage_24h: -0.00156,
  };
  export let quoteSymbol: string = "₦";
  export let baseSymbol: string = "$";
  export let base: string = "USDT";
  export let rate: number = 1491;

  let showStats: boolean = false;
  let showFull: boolean = false;

  const isNegative = (value: number) => value < 0;

  // --- Calculations ---
  // The markup below is wrapped in {#if marketData}, but this block runs first
  // and on every render — so a null marketData threw here and took the whole
  // page down before the guard could hide the section.
  const formattedRate = formatNumber(rate);
  const priceChangePct = marketData?.price_change_percentage_24h ?? 0;
  const isPriceChangeNegative = isNegative(priceChangePct);
  const formattedPriceChangePct = formatNumber(priceChangePct);

  const marketCap = marketData?.market_cap ?? 0;
  const marketCapRate = marketCap * rate;
  const formattedMarketCap = abbrNumber(marketCap, baseSymbol);
  const formattedMarketCapRate = abbrNumber(marketCapRate, quoteSymbol);

  const volume24h = marketData?.volume_24h ?? 0;
  const volume24hRate = volume24h * rate;
  const formattedVolume24h = abbrNumber(volume24h, baseSymbol);
  const formattedVolume24hRate = abbrNumber(volume24hRate, quoteSymbol);

  const marketCapChangePct = marketData?.market_cap_change_percentage_24h ?? 0;
  const isMarketCapChangeNegative = isNegative(marketCapChangePct);
  const formattedMarketCapChangePct = formatNumber(marketCapChangePct);
</script>

<footer class="app-container px-3 text-gray-700 pt-8">
  <div class="">
    {#if marketData}
      <h3 class="text-xl font-bold mb-2 text-600">
        Today's {base} Prices by exchanges
      </h3>

      <div>
        <p class="text-sm leading-relaxed {showStats ? '' : 'inline-block'}">
          The price of <strong>{base}</strong> is
          <strong>{quoteSymbol}{formattedRate}</strong>, a
          <strong
            class="{isPriceChangeNegative
              ? 'text-red-600'
              : 'text-green-600'} inline-flex items-center gap-1"
          >
            <svg class="w-2.5 h-2.5" viewBox="0 0 10 10" fill="currentColor">
              {#if isPriceChangeNegative}
                <path d="M5 8L2 5h6z" />
              {:else}
                <path d="M5 2L2 5h6z" />
              {/if}
            </svg>
            {formattedPriceChangePct}%
          </strong>
          {isPriceChangeNegative ? "decrease" : "increase"} over the last 30 days.

          {#if !showStats}
            <button
              class="text-primary underline text-sm"
              on:click={() => (showStats = !showStats)}
            >
              Read more
            </button>
          {/if}
        </p>

        {#if showStats}
          <div class="space-y-2 text-sm text-gray-700">
            <p>
              The total {base} market cap is
              <strong>{formattedMarketCap}</strong>, about
              <strong>{formattedMarketCapRate}</strong>. The total {base} market
              volume over the last 24 hours is
              <strong>
                {formattedVolume24h} (~ {formattedVolume24hRate})
              </strong>, which makes a
              <strong
                class="{isMarketCapChangeNegative
                  ? 'text-red-600'
                  : 'text-green-600'} inline-flex items-center gap-1"
              >
                <svg
                  class="w-2.5 h-2.5"
                  viewBox="0 0 10 10"
                  fill="currentColor"
                >
                  {#if isMarketCapChangeNegative}
                    <path d="M5 8L2 5h6z" />
                  {:else}
                    <path d="M5 2L2 5h6z" />
                  {/if}
                </svg>
                {formattedMarketCapChangePct}%
              </strong>
              {isMarketCapChangeNegative ? "decrease" : "increase"}.
              <!-- The volume of all stablecoins is now
            <strong>$167.05B (~ ₦210T)</strong>, which is
            <strong>99.74%</strong> of the total crypto market 24-hour volume. -->

              <button
                class="text-primary underline text-sm"
                on:click={() => (showStats = !showStats)}
              >
                Read less
              </button>
            </p>
            <!-- <p>
            {base}'s dominance is currently <strong>59.31%</strong>, an increase
            of
            <strong>0.02%</strong> over the day.
          </p> -->
          </div>
        {/if}
      </div>
    {/if}

    <!-- SECOND READ MORE -->
    <div class="mt-3 text-gray-500 text-sm">
      Find out how we work by clicking here.
      <button
        class="text-primary text-sm underline"
        on:click={() => (showFull = !showFull)}
      >
        {showFull ? "Read less" : "Read more"}
      </button>
    </div>
    <hr class="my-6 border-gray-100" />

    {#if showFull}
      <!-- Expanded Full Info (text unchanged) -->
      <section class="space-y-6 text-sm leading-relaxed text-gray-500">
        <div>
          <h2 class="title2">Stablerate: Your Daily Stablecoin Data Hub</h2>
          <p>
            Welcome to <strong>Stablerate</strong>! We are your go-to source
            for
            <strong
              >up-to-the-minute stablecoin prices, charts, and market data</strong
            >, all ranked by exchange activity. Our mission is simple: to
            provide
            <strong
              >accurate, timely, and completely unbiased information</strong
            >—we never adjust our data to fit a narrative.
          </p>
        </div>

        <div>
          <h3 class="title2">All Your Stablecoin Data Needs in One Place</h3>
          <p>
            Stablecoins are essential for daily crypto transactions,
            cross-border payments, and keeping assets stable. That's why we work
            hard to make sure you have all the <strong
              >relevant, up-to-date information</strong
            > in one easily discoverable location. From day one, our goal has been
            to be the number one resource online for stablecoin price data, empowering
            users with the transparent and accurate insights they need to make smart
            daily decisions.
          </p>
        </div>

        <div>
          <h3 class="title2">Free Live and Historic Stablecoin Charts</h3>
          <p>
            Every stablecoin page features a dynamic graph that displays both <strong
              >current and historical price information</strong
            >. While the default view shows the last 30 days, you can easily
            <strong>customise the chart</strong> to any specific date range you need.
            These powerful charts and all their data are completely free for all
            our visitors.
          </p>
        </div>

        <div>
          <h3 class="title2">How We Provide Accurate Stablecoin Pricing</h3>
          <p>
            We receive <strong
              >live, updated stablecoin prices directly from numerous exchanges</strong
            >, based on their specific trading pairs. We then convert these
            values to USD or other fiat equivalents.
          </p>
        </div>

        <div>
          <h3 class="title2">Does Stablerate List Every Stablecoin?</h3>
          <p>
            Our focus is on <strong>quality over quantity</strong>. We aim to
            list all stablecoin assets we can verify, prioritising
            <strong>USD and other fiat-based stablecoins</strong>. We have a
            strict verification process for listing digital assets and will only
            list coins with
            <strong>significant, verifiable exchange activity</strong>. If a
            coin’s activity drops off, we reserve the right to delist it to
            ensure our data remains highly relevant and actionable for our
            users.
          </p>
        </div>

        <div>
          <h3 class="title2">The Stablecoin Market: Scale and Scope</h3>
          <p>
            The stablecoin market is rapidly expanding, with an estimated <strong
              >over 350 pairs currently being traded</strong
            >
            across the global market. Our <strong>due diligence process</strong>
            ensures that we only display stablecoins with significant, verifiable
            exchange activities. This process ensures the data you see is the most
            relevant to the broader market.
          </p>
        </div>

        <div>
          <h3 class="title2">Why Use a Stablecoin?</h3>
          <p>
            Stablecoins were created to solve the problem of <strong
              >price volatility</strong
            >
            in the crypto market. By
            <strong>pegging their value</strong> to stable assets—like the U.S. dollar,
            other fiats, or even a basket of cryptocurrencies—stablecoins offer the
            stability needed for everyday transactions, trading, and saving without
            the sudden, unpredictable price swings of other cryptocurrencies.
          </p>
        </div>

        <div>
          <h3 class="title2">Important Disclaimer</h3>
          <p>
            <strong>Stablerate is strictly a data tool.</strong> We do not
            offer financial or investment advice regarding which stablecoins,
            tokens, or assets make a good investment, nor do we advise on the
            timing of purchases or sales. Please remember that the prices,
            yields, and values of financial assets can change, meaning
            <strong>any capital you invest is at risk</strong>. We strongly
            recommend seeking the advice of a professional investment advisor
            for guidance related to your personal circumstances.
          </p>
        </div>

        <div>
          <h3 class="title2">
            If You Use Stablecoins Daily, Stablerate.App Is for You
          </h3>
          <p>
            Our data updates <strong>every 10 minutes</strong>, ensuring you can
            check the value of your stablecoin assets at any time, from any
            place in the world. We look forward to being your reliable partner
            for stablecoin data!
          </p>
        </div>
      </section>
    {/if}
  </div>

  <!-- Bottom Always Visible -->
  <div class="mt-8 pb-8 text-sm space-y-4">
    <p>© 2025 Stablerate. All Rights Reserved.</p>
    <p>
      <a
        href="mailto:hello@stablerate.app"
        class="text-primary hover:underline"
      >
        hello@stablerate.app
      </a>
    </p>
    <div class="flex flex-wrap gap-4 text-primary">
      <!-- Rate Listing (Star icon) -->
      <a
        href="#"
        class="hover:text-blue-800"
        title="Rate Listing"
        aria-label="Rate Listing"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          fill="currentColor"
          viewBox="0 0 24 24"
          class="w-6 h-6"
        >
          <path
            d="M12 2l2.9 6.26L22 9.27l-5 4.87L18.18 22 12 18.56 5.82 22 7 14.14l-5-4.87 7.1-1.01L12 2z"
          />
        </svg>
      </a>

      <!-- X / Twitter -->
      <a
        href="#"
        class="hover:text-blue-800"
        title="X / Twitter"
        aria-label="Twitter"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          fill="currentColor"
          viewBox="0 0 24 24"
          class="w-6 h-6"
        >
          <path
            d="M18.244 2H21.5l-7.57 8.62L22 22h-6.17l-4.83-6.27L5.63 22H2l8.09-9.21L2 2h6.32l4.38 5.74L18.24 2z"
          />
        </svg>
      </a>

      <!-- Threads -->
      <a
        href="#"
        class="hover:text-blue-800"
        title="Threads"
        aria-label="Threads"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          fill="currentColor"
          viewBox="0 0 24 24"
          class="w-6 h-6"
        >
          <path
            d="M12 2C6.48 2 2 6.49 2 12s4.48 10 10 10 10-4.49 10-10S17.52 2 12 2zm3.67 13.07c-.43 1.03-1.45 1.73-2.9 1.95v1.52h-1.5v-1.52c-1.93-.26-3.27-1.59-3.27-3.38 0-1.94 1.54-3.09 3.69-3.35 1.74-.2 2.45-.83 2.45-1.73 0-.91-.86-1.55-2.08-1.55-1.13 0-1.97.5-2.23 1.4l-1.43-.4c.36-1.18 1.5-2.11 3.16-2.3V6h1.5v1.51c1.82.24 3.09 1.48 3.09 3.19 0 1.57-1.12 2.67-3.12 2.97 1.64.24 2.62 1.05 3.02 2.4z"
          />
        </svg>
      </a>

      <!-- TikTok -->
      <a
        href="#"
        class="hover:text-blue-800"
        title="TikTok"
        aria-label="TikTok"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          fill="currentColor"
          viewBox="0 0 24 24"
          class="w-6 h-6"
        >
          <path
            d="M16.004 3.5a4.48 4.48 0 0 0 .01.5c.13 1.56 1.12 2.91 2.52 3.54.52.23 1.09.36 1.67.38V10a6.6 6.6 0 0 1-4.19-1.45v6.15c0 2.85-2.23 5.29-5.06 5.43a5.23 5.23 0 0 1-5.4-5.23A5.24 5.24 0 0 1 10 9.7v2.53a2.7 2.7 0 1 0 1.87 2.58V3.5h4.13z"
          />
        </svg>
      </a>
    </div>
  </div>
</footer>

<style>
  @reference 'tailwindcss';

  .title2 {
    @apply font-bold text-gray-600 text-lg mb-2;
  }
</style>
