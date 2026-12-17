(function(){
  const track=document.getElementById("vcMarketTrack");
  // Tickers only run while the landing page is visible (logged-in users never see it).
  let dropped=false;const onScreen=function(){return document.body.classList.contains("landing-active")&&!document.hidden};
  const assets=[["AX/USDT",.0357],["BTC/USDT",64128],["ETH/USDT",2748],["SOL/USDT",147.6],["BNB/USDT",584.2],["AX/PKR",10.01]];
  function drawMarket(){if(!track||(track.childElementCount&&!onScreen()))return;const rows=assets.map(function(a){const move=Math.random()*.9-.32;a[1]*=1+move/100;const price=a[1]>=1000?a[1].toLocaleString(undefined,{maximumFractionDigits:0}):a[1].toFixed(a[1]<1?4:2);return `<span class="vc-market-item ${move<0?"down":""}"><b>${a[0]}</b>${price} <span>${move>=0?"▲ +":"▼ "}${Math.abs(move).toFixed(2)}%</span></span>`}).join("");track.innerHTML=rows+rows}
  drawMarket();setInterval(drawMarket,5000);
  let remaining=7842160;const count=document.getElementById("vcAirdropCount"),bar=document.getElementById("vcAirdropBar"),rate=document.getElementById("vcClaimRate");
  function updateDrop(){if(dropped&&!onScreen())return;dropped=true;remaining=Math.max(0,remaining-Math.floor(Math.random()*19+3));if(count)count.textContent=remaining.toLocaleString();if(bar)bar.style.width=(remaining/10000000*100).toFixed(2)+"%";if(rate)rate.textContent=118+Math.floor(Math.random()*24)+" claims in the last hour"}
  updateDrop();setInterval(updateDrop,4200);document.querySelectorAll(".vc-game-card video").forEach(function(video){video.play().catch(function(){})});
})();
