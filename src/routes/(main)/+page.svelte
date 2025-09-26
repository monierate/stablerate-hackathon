<script lang="ts">
  import Card from "$lib/components/Card.svelte";
  import Tabs from "$lib/components/Tabs.svelte";
  import RampSwitch from "$lib/components/RampSwitch.svelte";
  import RateList from "$lib/components/RateList.svelte";

  let selectedTab = "USDT";
  let rampMode: "off" | "on" = "off";

const rates: { provider: string; rate: number; logo: string }[] = [
  { provider: "Busha", rate: 1495, logo: "https://monierate.com/icons/svg/busha.svg" },
  { provider: "Bybit", rate: 1494, logo: "https://monierate.com/icons/svg/bybit.svg" },
  { provider: "Quidax", rate: 1496, logo: "https://monierate.com/icons/svg/quidax.svg" },
  { provider: "Remitano", rate: 1516, logo: "https://monierate.com/icons/svg/remitano.svg" },
  { provider: "Cedar.money", rate: 1496, logo: "https://monierate.com/icons/svg/cedarmoney.svg" },
  { provider: "Bitnob", rate: 1500, logo: "https://monierate.com/icons/svg/bitnob.svg" },
  { provider: "Noones", rate: 1491, logo: "https://monierate.com/icons/svg/noones.svg" },
  { provider: "Yellow Card", rate: 1515, logo: "https://monierate.com/icons/svg/yellowcard.svg" },
  { provider: "Luno", rate: 1540, logo: "https://monierate.com/icons/svg/luno.svg" },
];

</script>

<div class="p-4 md:p-0">
  <Card
    title="Stablecoin Price Aggregate"
    description="Real-time comparison across major exchanges for best rates."
    image="/stablecoin.png"
  />
</div>

<div class="container">
  <Tabs selected={selectedTab} onSelect={(t) => (selectedTab = t)} />
  
  <RampSwitch mode={rampMode} onToggle={(m) => (rampMode = m)} />
  
  <RateList rates={rates} />
</div>

