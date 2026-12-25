import * as THREE from "three";
import { GAME_CONFIG } from "./config.js";
import { sound } from "./audio.js";
import { GameState } from "./game/GameState.js";
import { CafeScene } from "./three/CafeScene.js";
import { OrderTicket } from "./ui/OrderTicket.js";
import { BaristaPanel } from "./ui/BaristaPanel.js";
import { Modals } from "./ui/modals.js";
import "./style.css";

// Prevent context menu on long-press (for mobile hold-to-pour button)
window.addEventListener("contextmenu", (e) => e.preventDefault());

// Boot 3D Scene & Pure Game State
const canvas = document.getElementById("cafeCanvas");
const scene = new CafeScene(canvas);
const state = new GameState(GAME_CONFIG);

// Restore saved decor & cover photo immediately
state.decor.forEach((id) => scene.addDecor(id, { animate: false }));
if (GAME_CONFIG.couplePhotos[0].src) {
  scene.setCounterPhoto(GAME_CONFIG.couplePhotos[0].src);
}

// DOM Refs
const titleOverlay = document.getElementById("titleOverlay");
const loveDaysBadge = document.getElementById("loveDaysBadge");
const titlePhotoThumb = document.getElementById("titlePhotoThumb");
const playBtn = document.getElementById("playBtn");

// Compute days together from 01/06/2022
if (loveDaysBadge) {
  const start = new Date(GAME_CONFIG.loveStartDate || "2022-06-01");
  const days = Math.max(1, Math.floor((Date.now() - start.getTime()) / (1000 * 60 * 60 * 24)));
  loveDaysBadge.textContent = `❤️ Đã bên nhau ${days.toLocaleString("vi-VN")} ngày · Từ 01/06/2022`;
}

// Show mini Polaroid thumbnail of Couple Photo #1 on the Title Screen
if (titlePhotoThumb && GAME_CONFIG.couplePhotos[0]?.src) {
  const img = document.createElement("img");
  img.src = GAME_CONFIG.couplePhotos[0].src;
  img.alt = "Ảnh kỷ niệm hai đứa";
  img.onerror = () => { titlePhotoThumb.classList.add("hidden"); };
  titlePhotoThumb.appendChild(img);
} else if (titlePhotoThumb) {
  titlePhotoThumb.classList.add("hidden");
}
const titlePhotoBtn = document.getElementById("titlePhotoBtn");
const hudStats = document.getElementById("hudStats");
const coinStat = document.getElementById("coinStat");
const forgiveStat = document.getElementById("forgiveStat");
const comboStat = document.getElementById("comboStat");
const shopBtn = document.getElementById("shopBtn");
const reviewBtn = document.getElementById("reviewBtn");
const snapBtn = document.getElementById("snapBtn");
const albumBtn = document.getElementById("albumBtn");
const bgmBtn = document.getElementById("bgmBtn");
const orderTicketEl = document.getElementById("orderTicket");
const baristaPanelEl = document.getElementById("baristaPanel");

const ticket = new OrderTicket(orderTicketEl);
let phase = "title"; // title | entering | ordering | serving | result | leaving | finale
let patienceTimer = null;
let patienceLeft = GAME_CONFIG.patienceSeconds;
let pourSyncRaf = null;

function refreshStatsHUD(bumpLove = false) {
  coinStat.textContent = `🪙 ${state.coins}`;
  forgiveStat.textContent = `💖 ${state.forgiveness}%`;
  const canAffordAny = state.canAffordAnything();
  shopBtn.classList.toggle("can-buy", canAffordAny);
  coinStat.classList.toggle("can-buy", canAffordAny);

  const fever = state.combo >= 2;
  comboStat.classList.toggle("hidden", !fever);
  if (fever) comboStat.textContent = `🔥 x2 (${state.combo})`;
  scene.setFever(fever);

  reviewBtn.classList.toggle("has-new", state.unreadReviews > 0);

  if (bumpLove) {
    forgiveStat.classList.remove("bump");
    void forgiveStat.offsetWidth;
    forgiveStat.classList.add("bump");
  }
}

refreshStatsHUD();

function vibrate(ms = 18) {
  if (typeof navigator !== "undefined" && navigator.vibrate) {
    navigator.vibrate(ms);
  }
}

const modals = new Modals(
  scene,
  () => {
    state.resetRun();
    refreshStatsHUD();
    nextCustomer();
  },
  () => {
    state.startEndless();
    modals.showToast("♾️ Chế độ khách vô hạn đã mở — tha hồ cày xu mua full shop!");
    nextCustomer();
  }
);

const panel = new BaristaPanel(baristaPanelEl, GAME_CONFIG, {
  onBase(baseId) {
    const b = GAME_CONFIG.menu.bases.find((x) => x.id === baseId);
    if (b) scene.cup.setBase(b.color);
    sound.blip();
  },
  onPourStart() {
    scene.setCameraMode("pour");
    scene.cup.startPour();
    sound.pourStart();
    const sync = () => {
      panel.updatePourMeter(scene.cup.getFill());
      if (scene.cup.pouring) {
        pourSyncRaf = requestAnimationFrame(sync);
      }
    };
    cancelAnimationFrame(pourSyncRaf);
    pourSyncRaf = requestAnimationFrame(sync);
  },
  onPourStop() {
    cancelAnimationFrame(pourSyncRaf);
    scene.cup.stopPour();
    sound.pourStop();
    scene.setCameraMode("default");
    const fill = scene.cup.getFill();
    panel.onPourReleased(fill);
    if (fill >= 0.78 && fill <= 0.92) {
      modals.showFloat("Perfect ✨");
      sound.pickup();
      vibrate(22);
    }
  },
  onSugar() {
    sound.blip();
  },
  onIce(iceId) {
    const iceObj = GAME_CONFIG.menu.ices.find((x) => x.id === iceId);
    scene.cup.setIce(iceObj ? iceObj.count : 0);
    sound.blip();
  },
  onTabChange(tabId, shaken) {
    scene.cup.showLid(tabId === "shake" && !shaken);
  },
  onShake() {
    scene.cup.shakeKick();
    sound.shakeRattle();
    vibrate(12);
  },
  onShakeDone() {
    scene.cup.showLid(false);
    modals.showFloat("Lắc cực đều ✨");
    sound.pickup();
  },
  onTopping(topId) {
    const t = GAME_CONFIG.menu.toppings.find((x) => x.id === topId);
    scene.cup.setTopping(t);
    sound.blip();
  },
  onFoam(foamId) {
    const f = GAME_CONFIG.menu.foams.find((x) => x.id === foamId);
    scene.cup.setFoam(f ? f.color : null, foamId === "love");
    if (foamId === "love") scene.burstHearts(0, 1.9, 0.72, 12);
    sound.blip();
  },
  onDeco(decoId) {
    const d = GAME_CONFIG.menu.decos.find((x) => x.id === decoId);
    scene.cup.setDeco(d);
    sound.blip();
  },
  onSticker(stickerId) {
    const st = GAME_CONFIG.menu.stickers.find((x) => x.id === stickerId);
    scene.cup.setSticker(st ? st.text : "");
    sound.blip();
  },
  onCustomSticker(text) {
    scene.cup.setSticker(text);
  },
  onReset() {
    scene.cup.reset();
    sound.blip();
    modals.showToast("🗑️ Đã đổ ly cũ, pha ly mới siêu ngon nha!");
  },
  onHint(tabId) {
    const ord = state.currentOrder();
    if (!ord) return;
    sound.blip();
    const map = {
      tea: [ord.base],
      sugarIce: [ord.sugar, ord.ice],
      shake: [],
      topping: [ord.topping],
      finish: [ord.foam, ord.deco || "none"],
    };
    panel.highlightHint(tabId, map[tabId] || []);
    modals.showToast("💡 Đáp án đúng đang phát sáng màu vàng đó!");
  },
  onServe(cupData) {
    handleServe(cupData);
  },
});

// Cup overflow handler
scene.cup.onOverflow = () => {
  cancelAnimationFrame(pourSyncRaf);
  sound.pourStop();
  scene.setCameraMode("default");
  panel.updatePourMeter(1);
  modals.showFloat("Tràn ly rồi 😅");
};

/* =========================================================
   PATIENCE TIMER (ANIMALS ONLY — NEVER LOSES GAME)
   ========================================================= */
function stopPatience() {
  clearInterval(patienceTimer);
  patienceTimer = null;
}

function startPatience(isVip) {
  stopPatience();
  patienceLeft = GAME_CONFIG.patienceSeconds;
  if (isVip) return;

  patienceTimer = setInterval(() => {
    if (phase !== "ordering") return;
    patienceLeft = Math.max(0, patienceLeft - 0.2);
    const frac = patienceLeft / GAME_CONFIG.patienceSeconds;
    ticket.setPatience(frac);
    if (patienceLeft <= 0) {
      stopPatience();
      scene.customer?.setMood("grumpy");
      modals.showToast("🥺 Khách đợi hơi lâu nên hơi dỗi xíu, pha nhanh nha!");
    }
  }, 200);
}

/* =========================================================
   CORE STATE MACHINE
   ========================================================= */
function nextCustomer() {
  const order = state.currentOrder();
  if (!order) {
    triggerFinale();
    return;
  }

  phase = "entering";
  stopPatience();
  panel.setEnabled(false);
  panel.resetUI();
  scene.cup.reset();
  scene.setCameraMode("default");

  const info = GAME_CONFIG.customers[order.customer];
  const isVip = order.customer === "boyfriend";

  sound.door();
  const cust = scene.spawnCustomer(order.customer);
  cust.setMood(isVip ? "pleading" : "neutral");
  if (isVip && state.equippedAccessory) {
    cust.setAccessory(state.equippedAccessory);
  }

  const orderLabelNum = state.endlessMode ? "∞" : state.orderIdx + 1;
  const orderTotal = state.endlessMode ? "∞" : GAME_CONFIG.orders.length;
  ticket.render(order, info, GAME_CONFIG.menu, orderLabelNum, orderTotal);

  cust.walkIn(() => {
    phase = "ordering";
    panel.setEnabled(true);
    startPatience(isVip);
  });
}

function handleServe(cupData) {
  if (phase !== "ordering") return;
  const order = state.currentOrder();
  if (!order) return;

  phase = "serving";
  stopPatience();
  panel.setEnabled(false);
  scene.setCameraMode("serve");
  scene.customer?.setMood("sipping");
  sound.pickup();

  const isVip = order.customer === "boyfriend";
  const patienceFrac = isVip ? 1 : patienceLeft / GAME_CONFIG.patienceSeconds;
  const result = state.scoreDrink(cupData, order, patienceFrac);
  const accepted = !isVip || result.stars >= 3;
  const customerName = GAME_CONFIG.customers[order.customer].name;

  scene.cup.serveTo(new THREE.Vector3(-0.52, 1.68, -0.28), () => {
    phase = "result";
    if (accepted) {
      scene.customer?.setMood("happy");
      scene.customer?.celebrate();
      scene.burstHearts(0, 2.4, -0.8, 26);
      ticket.setLine(order.thanks);
      state.addCoins(result.coins);
      modals.flyCoinsTo(coinStat);
      vibrate(result.stars === 5 ? [20, 40, 30] : 18);
      state.recordServe(result.stars, cupData.pourQuality === "perfect");
      if (order.review) {
        const info = GAME_CONFIG.customers[order.customer];
        state.addReview({
          customerName: info.name,
          emoji: info.emoji,
          stars: result.stars,
          text: order.review,
        });
      }
      sound.coin();
      if (result.comboMult > 1) {
        modals.showFloat("🔥 COMBO x2 XU!");
      }
      if (isVip && order.forgiveness) {
        state.addForgiveness(order.forgiveness);
        refreshStatsHUD(true);
      } else {
        refreshStatsHUD(false);
      }
    } else {
      scene.customer?.setMood("funny");
      scene.customer?.shakeHead();
      ticket.setLine("Ái chà vị này hơi lạ, anh muốn em pha lại xíu nha 🥺");
    }

    modals.showResult(
      { ...result, customerName, isVip, accepted },
      () => onResultDone(order, isVip, accepted)
    );
  });
}

function onResultDone(order, isVip, accepted) {
  scene.setCameraMode("default");

  if (!accepted) {
    // VIP asks to remake same order
    scene.cup.reset();
    panel.resetUI();
    scene.customer?.setMood("pleading");
    ticket.setLine(order.line);
    phase = "ordering";
    panel.setEnabled(true);
    return;
  }

  const proceedAfterReward = () => {
    const hasMore = state.advance();
    if (!hasMore) {
      triggerFinale();
      return;
    }
    phase = "leaving";
    scene.cup.reset();
    scene.customer?.walkOut(() => nextCustomer());
  };

  if (isVip && typeof order.photoIdx === "number") {
    modals.openPhotoModal(order.photoIdx, proceedAfterReward);
  } else {
    proceedAfterReward();
  }
}

function triggerFinale() {
  phase = "finale";
  stopPatience();
  panel.setEnabled(false);
  scene.celebrate();
  sound.fanfare();
  modals.showFloat("💖 100% Hết Dỗi! Merry Christmas! 🎄");

  setTimeout(() => {
    modals.openAlbum({
      preview: false,
      summary: {
        served: state.stats.served,
        totalStars: state.stats.totalStars,
        perfectPours: state.stats.perfectPours,
        coins: state.coins,
      },
    });
  }, 1500);
}

/* =========================================================
   TOP BUTTONS
   ========================================================= */
playBtn.addEventListener("click", () => {
  titleOverlay.classList.add("hidden");
  hudStats.classList.remove("hidden");
  orderTicketEl.classList.remove("hidden");
  baristaPanelEl.classList.remove("hidden");
  sound.startBgm();
  bgmBtn.textContent = "🔊";
  state.resetRun();
  refreshStatsHUD();
  nextCustomer();
});

bgmBtn.addEventListener("click", () => {
  const res = sound.cycleBgm();
  bgmBtn.textContent = res.playing ? "🎵" : "🔇";
  modals.showToast(res.playing ? `🎵 Đang phát: ${res.name}` : "🔇 Đã tắt nhạc");
});

snapBtn.addEventListener("click", () => modals.downloadSnapshot());

albumBtn.addEventListener("click", () => modals.openAlbum({ preview: true }));
titlePhotoBtn.addEventListener("click", () => modals.openAlbum({ preview: true }));

function openShopModal() {
  if (phase === "serving") return;
  modals.openShop(state, {
    onBuyDecor: (id) => {
      if (!state.buyDecor(id)) return false;
      sound.coin();
      scene.addDecor(id, { animate: true });
      refreshStatsHUD();
      modals.showToast("✨ Đã đặt đồ trang trí mới vào quán 3D!");
      return true;
    },
    onBuyAccessory: (id) => {
      if (!state.buyAccessory(id)) return false;
      sound.coin();
      if (scene.customer && scene.customer.type === "boyfriend") {
        scene.customer.setAccessory(state.equippedAccessory);
        scene.burstHearts(0, 2.5, -1.0, 16);
      }
      refreshStatsHUD();
      modals.showToast("🎩 Đã mua & đội phụ kiện 3D cho Anh!");
      return true;
    },
    onEquipAccessory: (id) => {
      if (!state.equipAccessory(id)) return false;
      sound.blip();
      if (scene.customer && scene.customer.type === "boyfriend") {
        scene.customer.setAccessory(state.equippedAccessory);
      }
      modals.showToast(state.equippedAccessory ? "🎩 Đã đổi phụ kiện 3D cho Anh!" : "Đã tháo phụ kiện!");
      return true;
    },
  });
}

shopBtn.addEventListener("click", openShopModal);
coinStat.addEventListener("click", openShopModal);

reviewBtn.addEventListener("click", () => {
  state.markReviewsRead();
  refreshStatsHUD();
  modals.openReviews(state.reviews);
});

// 3D Raycasting Tap Interactions (poke customer, pet sleeping cat, view 3D Polaroid!)
scene.onTapObject = (role, point) => {
  if (phase === "title" || phase === "serving") return;
  if (role === "customer" && scene.customer) {
    scene.customer.poke();
    scene.burstHearts(point.x, point.y + 0.25, point.z, 10);
    sound.blip();
    const lines = GAME_CONFIG.pokeLines[scene.customer.type] || ["Hihi nhột quá! 💖"];
    const pick = lines[Math.floor(Math.random() * lines.length)];
    modals.showFloat(pick);
  } else if (role === "sleepingCat") {
    scene.bounceDecor("sleepingCat");
    scene.burstHearts(point.x, point.y + 0.25, point.z, 10);
    sound.pickup();
    modals.showFloat("Meow~ 💤 Ngủ ngon quá!");
  } else if (role === "snowman") {
    scene.bounceDecor("snowman");
    scene.burstHearts(point.x, point.y + 0.25, point.z, 8);
    sound.blip();
    modals.showFloat("⛄ Lạnh ngoài nhưng ấm lòng!");
  } else if (role === "polaroid") {
    sound.blip();
    modals.openPhotoModal(0);
  }
};
