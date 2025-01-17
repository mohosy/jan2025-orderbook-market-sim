const volatilityInput = document.getElementById("volatility");
const rateInput = document.getElementById("rate");
const volatilityVal = document.getElementById("volatilityVal");
const rateVal = document.getElementById("rateVal");

const lastPriceEl = document.getElementById("lastPrice");
const bestBidEl = document.getElementById("bestBid");
const bestAskEl = document.getElementById("bestAsk");
const spreadEl = document.getElementById("spread");
const bookRows = document.getElementById("bookRows");
const tapeRows = document.getElementById("tapeRows");

const depthCanvas = document.getElementById("depth");
const dctx = depthCanvas.getContext("2d");

const state = {
  midPrice: 100.0,
  levels: 14,
  bids: [],
  asks: [],
  trades: [],
  timer: null,
  running: true
};

function price(n) {
  return n.toFixed(2);
}

function randomBetween(min, max) {
  return Math.random() * (max - min) + min;
}

function syncLabels() {
  volatilityVal.textContent = Number(volatilityInput.value).toFixed(1);
  rateVal.textContent = `${rateInput.value} ms`;
}

function buildBook() {
  const vol = Number(volatilityInput.value);
  const tick = 0.05;
  const baseSize = 80 + Math.random() * 35;

  state.bids = [];
  state.asks = [];

  for (let i = 0; i < state.levels; i += 1) {
    const bidPrice = state.midPrice - tick * (i + 1);
    const askPrice = state.midPrice + tick * (i + 1);
    const profile = Math.exp(-i / 7);

    state.bids.push({
      price: bidPrice,
      size: Math.max(1, Math.round(baseSize * profile * randomBetween(0.5, 1.7) * (1 + vol * 0.15)))
    });

    state.asks.push({
      price: askPrice,
      size: Math.max(1, Math.round(baseSize * profile * randomBetween(0.5, 1.7) * (1 + vol * 0.15)))
    });
  }
}

function pushTrade(side, tradePrice, size) {
  state.trades.unshift({
    time: new Date().toLocaleTimeString(),
    side,
    price: tradePrice,
    size
  });
  state.trades.length = Math.min(state.trades.length, 28);
}

function simulateStep() {
  const vol = Number(volatilityInput.value);
  state.midPrice += randomBetween(-0.08, 0.08) * vol;
  state.midPrice = Math.max(3, state.midPrice);

  buildBook();

  const aggressiveSide = Math.random() < 0.5 ? "buy" : "sell";
  const size = Math.round(randomBetween(12, 160) * (1 + vol * 0.3));
  const tradePrice = aggressiveSide === "buy" ? state.asks[0].price : state.bids[0].price;
  pushTrade(aggressiveSide, tradePrice, size);

  renderAll();
}

function renderBook() {
  bookRows.textContent = "";
  for (let i = state.levels - 1; i >= 0; i -= 1) {
    const row = document.createElement("div");
    row.className = "row";

    const priceCell = document.createElement("span");
    priceCell.textContent = price(state.bids[i].price);

    const bidCell = document.createElement("span");
    bidCell.className = "bid";
    bidCell.textContent = state.bids[i].size.toString();

    const askCell = document.createElement("span");
    askCell.className = "ask";
    askCell.textContent = state.asks[state.levels - 1 - i].size.toString();

    row.append(priceCell, bidCell, askCell);
    bookRows.appendChild(row);
  }
}

function renderTape() {
  tapeRows.textContent = "";
  for (const trade of state.trades) {
    const row = document.createElement("div");
    row.className = `tapeRow ${trade.side}`;
    row.innerHTML = `<span>${trade.time}</span><span>${trade.side.toUpperCase()}</span><span>${price(trade.price)} x ${trade.size}</span>`;
    tapeRows.appendChild(row);
  }
}

function renderDepth() {
  const w = depthCanvas.width;
  const h = depthCanvas.height;
  const pad = { left: 38, right: 14, top: 12, bottom: 28 };

  dctx.clearRect(0, 0, w, h);
  dctx.fillStyle = "#0f1522";
  dctx.fillRect(0, 0, w, h);

  let cumBid = 0;
  let cumAsk = 0;
  const bids = state.bids.map((b) => (cumBid += b.size));
  const asks = state.asks.map((a) => (cumAsk += a.size));
  const maxY = Math.max(1, ...bids, ...asks);

  dctx.strokeStyle = "#25344f";
  for (let i = 0; i <= 4; i += 1) {
    const y = pad.top + ((h - pad.top - pad.bottom) * i) / 4;
    dctx.beginPath();
    dctx.moveTo(pad.left, y);
    dctx.lineTo(w - pad.right, y);
    dctx.stroke();
  }

  function plot(series, color, side) {
    dctx.strokeStyle = color;
    dctx.lineWidth = 2.2;
    dctx.beginPath();

    for (let i = 0; i < series.length; i += 1) {
      const xRatio = i / Math.max(1, series.length - 1);
      const x =
        side === "bid"
          ? pad.left + xRatio * ((w - pad.left - pad.right) * 0.48)
          : pad.left + (w - pad.left - pad.right) * 0.52 + xRatio * ((w - pad.left - pad.right) * 0.48);
      const y = h - pad.bottom - (series[i] / maxY) * (h - pad.top - pad.bottom);
      if (i === 0) dctx.moveTo(x, y);
      else dctx.lineTo(x, y);
    }
    dctx.stroke();
  }

  plot(bids, "#2de3a8", "bid");
  plot(asks, "#ff7d90", "ask");

  dctx.fillStyle = "#9eb2d4";
  dctx.font = "12px sans-serif";
  dctx.fillText("Bids", pad.left + 4, h - 8);
  dctx.fillText("Asks", w - pad.right - 38, h - 8);
}

function renderStats() {
  const bestBid = state.bids[0].price;
  const bestAsk = state.asks[0].price;
  const spread = bestAsk - bestBid;

  lastPriceEl.textContent = price(state.midPrice);
  bestBidEl.textContent = price(bestBid);
  bestAskEl.textContent = price(bestAsk);
  spreadEl.textContent = price(spread);
}

function renderAll() {
  renderStats();
  renderBook();
  renderTape();
  renderDepth();
}

function restartTimer() {
  if (state.timer) {
    clearInterval(state.timer);
  }
  if (state.running) {
    state.timer = setInterval(simulateStep, Number(rateInput.value));
  }
}

function resetMarket() {
  state.midPrice = 100;
  state.trades = [];
  buildBook();
  for (let i = 0; i < 6; i += 1) {
    simulateStep();
  }
  renderAll();
}

volatilityInput.addEventListener("input", () => {
  syncLabels();
  renderAll();
});

rateInput.addEventListener("input", () => {
  syncLabels();
  restartTimer();
});

document.getElementById("toggle").addEventListener("click", (event) => {
  state.running = !state.running;
  event.target.textContent = state.running ? "Pause" : "Resume";
  restartTimer();
});

document.getElementById("reset").addEventListener("click", resetMarket);

syncLabels();
resetMarket();
restartTimer();
