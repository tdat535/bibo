import { GAME_CONFIG } from "../config.js";
import { sound } from "../audio.js";

export class Modals {
  constructor(scene, onReplay, onEndless) {
    this.scene = scene;
    this.onReplay = onReplay;
    this.onEndless = onEndless;

    this.toastEl = document.getElementById("toast");
    this.floatEl = document.getElementById("floatText");
    this.photoPicker = document.getElementById("photoPicker");

    this.resultCard = document.getElementById("resultCard");
    this.resTitle = document.getElementById("resTitle");
    this.resStars = document.getElementById("resStars");
    this.resCoins = document.getElementById("resCoins");
    this.resMistakes = document.getElementById("resMistakes");
    this.resBtn = document.getElementById("resContinueBtn");

    this.photoModal = document.getElementById("photoModal");
    this.pmTitle = document.getElementById("pmTitle");
    this.pmImgWrap = document.getElementById("pmImgWrap");
    this.pmCaption = document.getElementById("pmCaption");
    this.pmPickBtn = document.getElementById("pmPickBtn");
    this.pmCloseBtn = document.getElementById("pmCloseBtn");

    this.shopModal = document.getElementById("shopModal");
    this.shopCoins = document.getElementById("shopCoins");
    this.shopList = document.getElementById("shopList");
    this.shopCloseBtn = document.getElementById("shopCloseBtn");

    this.reviewModal = document.getElementById("reviewModal");
    this.reviewList = document.getElementById("reviewList");
    this.reviewCloseBtn = document.getElementById("reviewCloseBtn");

    this.albumModal = document.getElementById("finaleModal");
    this.finName = document.getElementById("finName");
    this.finSummary = document.getElementById("finSummary");
    this.finGallery = document.getElementById("finGallery");
    this.finLetter = document.getElementById("finLetter");
    this.finCopyBtn = document.getElementById("finCopyBtn");
    this.finSnapBtn = document.getElementById("finSnapBtn");
    this.finEndlessBtn = document.getElementById("finEndlessBtn");
    this.finReplayBtn = document.getElementById("finReplayBtn");
    this.finCloseBtn = document.getElementById("finCloseBtn");

    this.toastTimer = null;
    this.resultTimer = null;
    this.editingPhotoIdx = 0;
    this.onPhotoClosed = null;
    this.onResultContinue = null;

    this._bindEvents();
  }

  _bindEvents() {
    this.pmCloseBtn.addEventListener("click", () => {
      this.photoModal.classList.add("hidden");
      const cb = this.onPhotoClosed;
      this.onPhotoClosed = null;
      if (cb) cb();
    });

    this.pmPickBtn.addEventListener("click", () => this.photoPicker.click());

    this.photoPicker.addEventListener("change", (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const url = URL.createObjectURL(file);
      GAME_CONFIG.couplePhotos[this.editingPhotoIdx].src = url;
      if (this.editingPhotoIdx === 0) {
        this.scene.setCounterPhoto(url);
      }
      if (!this.photoModal.classList.contains("hidden")) {
        this._renderPhoto(this.pmImgWrap, GAME_CONFIG.couplePhotos[this.editingPhotoIdx]);
      }
      if (!this.albumModal.classList.contains("hidden")) {
        this._renderGallery();
      }
      this.showToast("📷 Đã gắn ảnh 2 đứa siêu đẹp!");
      this.photoPicker.value = "";
    });

    this.resBtn.addEventListener("click", () => this._finishResult());
    this.shopCloseBtn.addEventListener("click", () => this.shopModal.classList.add("hidden"));
    this.reviewCloseBtn.addEventListener("click", () => this.reviewModal.classList.add("hidden"));
    this.finCloseBtn.addEventListener("click", () => this.albumModal.classList.add("hidden"));

    this.finReplayBtn.addEventListener("click", () => {
      this.albumModal.classList.add("hidden");
      this.onReplay?.();
    });

    if (this.finEndlessBtn) {
      this.finEndlessBtn.addEventListener("click", () => {
        this.albumModal.classList.add("hidden");
        this.onEndless?.();
      });
    }

    if (this.finSnapBtn) {
      this.finSnapBtn.addEventListener("click", () => this.downloadSnapshot());
    }

    this.finCopyBtn.addEventListener("click", async () => {
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(GAME_CONFIG.replyMessage);
          this.showToast("💌 Đã copy tin nhắn! Dán gửi anh ngay nha!");
        } else {
          throw new Error("no clipboard");
        }
      } catch {
        this.showToast(`💌 Nhắn anh: ${GAME_CONFIG.replyMessage}`);
      }
      sound.fanfare();
    });
  }

  showToast(msg) {
    this.toastEl.textContent = msg;
    this.toastEl.classList.add("show");
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => this.toastEl.classList.remove("show"), 2400);
  }

  showFloat(text) {
    this.floatEl.textContent = text;
    this.floatEl.classList.remove("pop");
    void this.floatEl.offsetWidth;
    this.floatEl.classList.add("pop");
  }

  flyCoinsTo(targetEl) {
    if (!targetEl) return;
    const rect = targetEl.getBoundingClientRect();
    const tx = rect.left + rect.width / 2;
    const ty = rect.top + rect.height / 2;
    const sx = window.innerWidth / 2;
    const sy = window.innerHeight * 0.48;

    for (let i = 0; i < 6; i++) {
      const el = document.createElement("span");
      el.className = "flying-coin";
      el.textContent = "🪙";
      el.style.left = `${sx + (Math.random() - 0.5) * 56}px`;
      el.style.top = `${sy + (Math.random() - 0.5) * 32}px`;
      document.body.appendChild(el);
      setTimeout(() => {
        el.style.transform = `translate(${tx - sx}px, ${ty - sy}px) scale(0.55)`;
        el.style.opacity = "0.15";
      }, 30 + i * 65);
      setTimeout(() => el.remove(), 750 + i * 65);
    }
  }

  getDaysTogether() {
    const start = new Date(GAME_CONFIG.loveStartDate || "2022-06-01");
    const now = new Date();
    return Math.max(1, Math.floor((now - start) / (1000 * 60 * 60 * 24)));
  }

  downloadSnapshot() {
    const days = this.getDaysTogether().toLocaleString("vi-VN");
    const url = this.scene.capturePolaroidDataUrl(
      `❤️ ${days} ngày bên nhau · Tiệm Trà Sữa Noel 2026 🎄`
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "tiem-tra-sua-noel-3d.png";
    a.click();
    this.showToast("📸 Đã chụp & tải ảnh Polaroid quán 3D về máy!");
  }

  showResult({ stars, coins, mistakes, perfect, comboMult, customerName, isVip, accepted }, onContinue) {
    clearTimeout(this.resultTimer);
    this.onResultContinue = onContinue;

    this.resTitle.textContent = perfect
      ? `✨ Hoàn hảo cho ${customerName}!`
      : accepted
        ? `🧋 ${customerName} đã uống xong!`
        : `😅 ${customerName} xin pha lại xíu nha!`;

    // Render 5 stars with staggered pop animation + sound
    const fullCount = Math.round(stars);
    this.resStars.innerHTML = "";
    for (let i = 0; i < 5; i++) {
      const span = document.createElement("span");
      span.className = "res-star" + (i < fullCount ? " lit" : "");
      span.style.animationDelay = `${i * 0.12}s`;
      span.textContent = i < fullCount ? "⭐" : "☆";
      this.resStars.appendChild(span);
      if (i < fullCount) {
        setTimeout(() => sound.star(i), i * 120);
      }
    }

    const comboTag = comboMult > 1 ? " · 🔥 COMBO x2!" : "";
    this.resCoins.textContent = accepted ? `+${coins} 🪙${comboTag}` : "Chưa tính xu — thử lại nhé!";
    this.resMistakes.innerHTML = mistakes.length
      ? mistakes.map((m) => `<li>${m}</li>`).join("")
      : `<li class="ok">Không sai một chi tiết nào luôn! 💖</li>`;

    this.resBtn.textContent = isVip && accepted ? "Nhận Ảnh Kỷ Niệm 📸" : accepted ? "Khách tiếp theo ▸" : "Pha lại ngay 🧋";
    this.resultCard.classList.remove("hidden");

    if (!isVip) {
      this.resultTimer = setTimeout(() => this._finishResult(), 3000);
    }
  }

  _finishResult() {
    clearTimeout(this.resultTimer);
    if (this.resultCard.classList.contains("hidden")) return;
    this.resultCard.classList.add("hidden");
    const cb = this.onResultContinue;
    this.onResultContinue = null;
    if (cb) cb();
  }

  _renderPhoto(container, photoObj) {
    container.innerHTML = "";
    if (photoObj.src) {
      const img = document.createElement("img");
      img.src = photoObj.src;
      img.alt = photoObj.title;
      img.onerror = () => this._renderFallback(container, photoObj);
      container.appendChild(img);
    } else {
      this._renderFallback(container, photoObj);
    }
  }

  _renderFallback(container, photoObj) {
    container.innerHTML = `
      <div class="photo-fallback">
        <span>${photoObj.fallbackEmoji}</span>
        <p>Chưa gắn ảnh — bấm "📷 Gắn ảnh thử" để chọn ảnh 2 đứa!</p>
      </div>
    `;
  }

  openPhotoModal(idx, onClosed = null) {
    this.editingPhotoIdx = idx;
    this.onPhotoClosed = onClosed;
    const p = GAME_CONFIG.couplePhotos[idx];
    this.pmTitle.textContent = p.title;
    this.pmCaption.textContent = p.caption;
    this._renderPhoto(this.pmImgWrap, p);
    this.photoModal.classList.remove("hidden");
  }

  openShop(state, { onBuyDecor, onBuyAccessory, onEquipAccessory }) {
    this.shopCoins.textContent = `🪙 ${state.coins} xu`;
    this.shopList.innerHTML = "";

    const addSection = (title) => {
      const h = document.createElement("div");
      h.className = "shop-sec-title";
      h.textContent = title;
      this.shopList.appendChild(h);
    };

    addSection("🏠 Trang trí quán 3D");
    GAME_CONFIG.decorShop.forEach((item) => {
      const owned = state.owns(item.id);
      const canBuy = !owned && state.coins >= item.price;
      const row = document.createElement("div");
      row.className = "shop-item";
      row.innerHTML = `
        <span class="shop-ico">${item.icon}</span>
        <div class="shop-info">
          <strong>${item.label}</strong>
          <small>${owned ? "Đã đặt trong quán ✨" : `${item.price} 🪙`}</small>
        </div>
        <button type="button" class="shop-buy ${owned ? "owned" : ""}" ${!canBuy ? "disabled" : ""}>
          ${owned ? "Đã mua" : "Mua"}
        </button>
      `;
      row.querySelector(".shop-buy").addEventListener("click", () => {
        if (onBuyDecor(item.id)) {
          this.openShop(state, { onBuyDecor, onBuyAccessory, onEquipAccessory });
        }
      });
      this.shopList.appendChild(row);
    });

    addSection("🎩 Phụ kiện 3D cho Dabi");
    GAME_CONFIG.accessoryShop.forEach((item) => {
      const owned = state.ownsAccessory(item.id);
      const equipped = state.equippedAccessory === item.id;
      const canBuy = !owned && state.coins >= item.price;
      const row = document.createElement("div");
      row.className = "shop-item";
      row.innerHTML = `
        <span class="shop-ico">${item.icon}</span>
        <div class="shop-info">
          <strong>${item.label}</strong>
          <small>${equipped ? "Anh đang đội nè ✨" : owned ? "Đã sở hữu" : `${item.price} 🪙`}</small>
        </div>
        <button type="button" class="shop-buy ${equipped ? "owned" : ""}" ${!owned && !canBuy ? "disabled" : ""}>
          ${equipped ? "Tháo ra" : owned ? "Đội lên" : "Mua"}
        </button>
      `;
      row.querySelector(".shop-buy").addEventListener("click", () => {
        const changed = owned ? onEquipAccessory(item.id) : onBuyAccessory(item.id);
        if (changed) {
          this.openShop(state, { onBuyDecor, onBuyAccessory, onEquipAccessory });
        }
      });
      this.shopList.appendChild(row);
    });

    this.shopModal.classList.remove("hidden");
  }

  openReviews(reviews) {
    this.reviewList.innerHTML = "";
    if (!reviews.length) {
      this.reviewList.innerHTML = `<p class="rev-empty">Chưa có review nào! Pha ly đầu tiên để xem khách đánh giá quán nha 🧋</p>`;
    } else {
      reviews.forEach((r) => {
        const card = document.createElement("div");
        card.className = "rev-item";
        card.innerHTML = `
          <div class="rev-head">
            <span>${r.emoji} <strong>${r.customerName}</strong></span>
            <span class="rev-stars">${"⭐".repeat(Math.round(r.stars))}</span>
          </div>
          <p class="rev-text">"${r.text}"</p>
        `;
        this.reviewList.appendChild(card);
      });
    }
    this.reviewModal.classList.remove("hidden");
  }

  _renderGallery() {
    this.finGallery.innerHTML = "";
    GAME_CONFIG.couplePhotos.forEach((p, idx) => {
      const card = document.createElement("div");
      card.className = "fin-photo-card";
      const box = document.createElement("div");
      box.className = "fin-photo-box";
      if (p.src) {
        const img = document.createElement("img");
        img.src = p.src;
        img.alt = p.title;
        box.appendChild(img);
      } else {
        box.innerHTML = `<span class="fp-emoji">${p.fallbackEmoji}</span><small>+ Gắn ảnh</small>`;
      }
      const cap = document.createElement("div");
      cap.className = "fin-photo-cap";
      cap.textContent = p.title;
      card.append(box, cap);
      card.addEventListener("click", () => {
        this.editingPhotoIdx = idx;
        this.photoPicker.click();
      });
      this.finGallery.appendChild(card);
    });
  }

  openAlbum({ preview = false, summary = null } = {}) {
    this.finName.textContent = GAME_CONFIG.girlfriendName;
    if (summary) {
      const avg = summary.served ? (summary.totalStars / summary.served).toFixed(1) : "5.0";
      this.finSummary.classList.remove("hidden");
      this.finSummary.innerHTML = `
        <span>🧋 ${summary.served} ly</span>
        <span>⭐ ${avg} TB</span>
        <span>✨ ${summary.perfectPours} Perfect</span>
        <span>🪙 ${summary.coins} xu</span>
      `;
    } else {
      this.finSummary.classList.add("hidden");
    }

    this.finLetter.textContent = preview
      ? "Chạm từng ô ảnh phía trên để gắn thử ảnh 2 đứa! Ảnh #1 sẽ hiện ngay trên khung Polaroid 3D đặt trên quầy bar 🎄"
      : GAME_CONFIG.finalLetter;
    this._renderGallery();
    this.albumModal.classList.remove("hidden");
  }
}
