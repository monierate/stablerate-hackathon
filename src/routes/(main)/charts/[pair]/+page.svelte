<script lang="ts">
  import Graph from "$lib/components/charts/Graph.svelte";
  import Header from "$lib/components/Header.svelte";
  import BottomNav from "$lib/components/BottomNav.svelte";

  const dataset = [
    { price: 1494.66, date: "2025-10-19" },
    { price: 1492.66, date: "2025-10-20" },
    { price: 1495.22, date: "2025-10-21" },
    { price: 1495.37, date: "2025-10-22" },
    { price: 1497.57, date: "2025-10-23" },
    { price: 1492.62, date: "2025-10-24" },
    { price: 1490.25, date: "2025-10-25" },
    { price: 1492.8,  date: "2025-10-26" },
    { price: 1492.01, date: "2025-10-27" },
    { price: 1485.6,  date: "2025-10-28" },
    { price: 1462.38, date: "2025-10-29" },
    { price: 1458.51, date: "2025-10-30" },
    { price: 1454.53, date: "2025-10-31" },
    { price: 1443.2,  date: "2025-11-01" },
    { price: 1501,    date: "2025-11-02" },
    { price: 1445.88, date: "2025-11-03" },
    { price: 1405,    date: "2025-11-04" },
    { price: 1501,    date: "2025-11-05" },
    { price: 1517.4,  date: "2025-11-06" },
    { price: 1430,    date: "2025-11-07" },
    { price: 1421.64, date: "2025-11-08" },
    { price: 1452,    date: "2025-11-09" },
    { price: 1517.4,  date: "2025-11-10" },
    { price: 1501,    date: "2025-11-11" },
    { price: 1428,    date: "2025-11-12" },
    { price: 1448.5,  date: "2025-11-13" },
    { price: 1517.4,  date: "2025-11-14" },
    { price: 1517.4,  date: "2025-11-15" },
    { price: 1441.13, date: "2025-11-16" },
    { price: 1501,    date: "2025-11-17" },
    { price: 1464,    date: "2025-11-18" }
  ];
</script>

<Header title="Price Chart" showLogo={false}/>

<div class="app-container p-5">
    <Graph data={dataset} />
</div>

<BottomNav currentPage="/charts"/>

