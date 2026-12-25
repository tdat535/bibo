export class BaristaPanel {
  constructor(rootEl, config, callbacks) {
    this.root = rootEl;
    this.config = config;
    this.cb = callbacks;
    this.enabled = false;
    this.currentTab = "tea";

    this.state = {
      base: null,
      fill: 0,
      pourQuality: null,
      sugar: null,
      ice: null,
      shakePct: 0,
      shaken: false,
      topping: null,
      foam: null,
      deco: null,
      sticker: "none",
    };

    this._lastMotionAt = 0;
    this._render();
    this._bindEvents();
    this._bindShakeMotion();
    this._updateUI();
  }

  _render() {
    const { menu } = this.config;
    this.root.innerHTML = `
      <div class="bp-tabs" id="bpTabs">
        <button type="button" class="bp-tab active" data-tab="tea"><span class="tab-ico">🧋</span>Trà</button>
        <button type="button" class="bp-tab" data-tab="sugarIce"><span class="tab-ico">🧊</span>Đá</button>
        <button type="button" class="bp-tab" data-tab="shake"><span class="tab-ico">🫨</span>Lắc</button>
        <button type="button" class="bp-tab" data-tab="topping"><span class="tab-ico">⚫</span>Top</button>
        <button type="button" class="bp-tab" data-tab="finish"><span class="tab-ico">✨</span>Kem</button>
      </div>

      <!-- TAB 1: TEA + HOLD TO POUR -->
      <div class="bp-panel active" data-panel="tea">
        <div class="bp-row wrap">
          ${menu.bases.map((b) => `<button type="button" class="bp-chip" data-cat="base" data-val="${b.id}">${b.icon} ${b.label}</button>`).join("")}
        </div>
        <div class="pour-box hidden" id="pourBox">
          <div class="pour-meter">
            <div class="pour-zone"></div>
            <div class="pour-fill" id="pourFill"></div>
          </div>
          <div class="pour-row">
            <span class="pour-label" id="pourLabel">Giữ nút đến vùng vàng!</span>
            <button type="button" class="btn-pour" id="pourBtn">Giữ để rót 🫗</button>
          </div>
        </div>
      </div>

      <!-- TAB 2: SUGAR & ICE -->
      <div class="bp-panel" data-panel="sugarIce">
        <div class="bp-sub">🍬 Độ ngọt</div>
        <div class="bp-row">
          ${menu.sugars.map((s) => `<button type="button" class="bp-chip" data-cat="sugar" data-val="${s}">${s}%</button>`).join("")}
        </div>
        <div class="bp-sub">🧊 Mức đá</div>
        <div class="bp-row">
          ${menu.ices.map((i) => `<button type="button" class="bp-chip" data-cat="ice" data-val="${i.id}">${i.label}</button>`).join("")}
        </div>
      </div>

      <!-- TAB 3: SHAKE -->
      <div class="bp-panel" data-panel="shake">
        <div class="shake-area">
          <button type="button" class="btn-shake" id="shakeBtn">Lắc! 🫨</button>
          <div class="shake-meta">
            <div class="shake-bar"><div class="shake-fill" id="shakeFill"></div></div>
            <small id="shakeText">Bấm liên tục hoặc lắc điện thoại (0%)</small>
          </div>
        </div>
      </div>

      <!-- TAB 4: TOPPING -->
      <div class="bp-panel" data-panel="topping">
        <div class="bp-row wrap">
          ${menu.toppings.map((t) => `<button type="button" class="bp-chip" data-cat="topping" data-val="${t.id}">${t.icon} ${t.label}</button>`).join("")}
        </div>
      </div>

      <!-- TAB 5: FOAM, DECO & CUP STICKER -->
      <div class="bp-panel" data-panel="finish">
        <div class="bp-sub">🧀 Lớp kem</div>
        <div class="bp-row wrap">
          ${menu.foams.map((f) => `<button type="button" class="bp-chip" data-cat="foam" data-val="${f.id}">${f.icon} ${f.label}</button>`).join("")}
        </div>
        <div class="bp-sub">✨ Rắc trang trí</div>
        <div class="bp-row wrap">
          ${menu.decos.map((d) => `<button type="button" class="bp-chip" data-cat="deco" data-val="${d.id}">${d.icon} ${d.label}</button>`).join("")}
        </div>
        <div class="bp-sub">🏷️ Dán nhãn lên ly 3D (tùy chọn)</div>
        <div class="bp-row wrap">
          ${menu.stickers.map((st) => `<button type="button" class="bp-chip" data-cat="sticker" data-val="${st.id}">${st.label}</button>`).join("")}
        </div>
        <input id="customStickerInput" class="sticker-input" type="text" maxlength="16" placeholder="✍️ Hoặc tự gõ chữ in lên ly 3D..." />
      </div>

      <div class="bp-footer">
        <button type="button" class="btn-icon-sm" id="bpResetBtn" title="Làm lại">🗑️</button>
        <button type="button" class="btn-icon-sm" id="bpHintBtn" title="Gợi ý">💡</button>
        <button type="button" class="btn-serve" id="bpServeBtn" disabled>Đưa khách 🧋✨</button>
      </div>
    `;

    this.tabs = Array.from(this.root.querySelectorAll(".bp-tab"));
    this.panels = Array.from(this.root.querySelectorAll(".bp-panel"));
    this.chips = Array.from(this.root.querySelectorAll(".bp-chip"));
    this.pourBox = this.root.querySelector("#pourBox");
    this.pourFill = this.root.querySelector("#pourFill");
    this.pourLabel = this.root.querySelector("#pourLabel");
    this.pourBtn = this.root.querySelector("#pourBtn");
    this.shakeBtn = this.root.querySelector("#shakeBtn");
    this.shakeFill = this.root.querySelector("#shakeFill");
    this.shakeText = this.root.querySelector("#shakeText");
    this.resetBtn = this.root.querySelector("#bpResetBtn");
    this.hintBtn = this.root.querySelector("#bpHintBtn");
    this.serveBtn = this.root.querySelector("#bpServeBtn");
    this.customStickerInput = this.root.querySelector("#customStickerInput");
  }

  _bindEvents() {
    this.tabs.forEach((t) => {
      t.addEventListener("click", () => {
        if (!this.enabled) return;
        this.switchTab(t.dataset.tab);
      });
    });

    this.chips.forEach((chip) => {
      chip.addEventListener("click", () => {
        if (!this.enabled) return;
        const cat = chip.dataset.cat;
        const val = chip.dataset.val;

        if (cat === "base") {
          this.state.base = val;
          this.state.fill = 0;
          this.state.pourQuality = null;
          this.pourBox.classList.remove("hidden");
          this.updatePourMeter(0);
          this.pourLabel.textContent = "Giữ nút đến vùng vàng!";
          this.cb.onBase?.(val);
        } else if (cat === "sugar") {
          this.state.sugar = Number(val);
          this.cb.onSugar?.(Number(val));
          if (this.state.ice) setTimeout(() => this.switchTab("shake"), 260);
        } else if (cat === "ice") {
          this.state.ice = val;
          this.cb.onIce?.(val);
          if (this.state.sugar) setTimeout(() => this.switchTab("shake"), 260);
        } else if (cat === "topping") {
          this.state.topping = val;
          this.cb.onTopping?.(val);
          setTimeout(() => this.switchTab("finish"), 320);
        } else if (cat === "foam") {
          this.state.foam = val;
          this.cb.onFoam?.(val);
        } else if (cat === "deco") {
          this.state.deco = val;
          this.cb.onDeco?.(val);
        } else if (cat === "sticker") {
          this.state.sticker = val;
          if (this.customStickerInput) this.customStickerInput.value = "";
          this.cb.onSticker?.(val);
        }
        this._updateUI();
      });
    });

    // Hold-to-pour button
    let pouring = false;
    const stopPour = () => {
      if (!pouring) return;
      pouring = false;
      this.pourBtn.classList.remove("holding");
      this.cb.onPourStop?.();
    };

    this.pourBtn.addEventListener("pointerdown", (e) => {
      if (!this.enabled || !this.state.base || this.state.fill >= 1) return;
      e.preventDefault();
      pouring = true;
      this.pourBtn.classList.add("holding");
      this.pourBtn.setPointerCapture(e.pointerId);
      this.cb.onPourStart?.();
    });
    ["pointerup", "pointercancel", "pointerleave"].forEach((ev) => {
      this.pourBtn.addEventListener(ev, stopPour);
    });

    // Shake button
    this.shakeBtn.addEventListener("click", () => {
      if (!this.enabled) return;
      this._addShake(10);
    });

    this.resetBtn.addEventListener("click", () => {
      if (!this.enabled) return;
      this.resetUI();
      this.cb.onReset?.();
    });

    this.hintBtn.addEventListener("click", () => {
      if (!this.enabled) return;
      this.cb.onHint?.(this.currentTab);
    });

    this.serveBtn.addEventListener("click", () => {
      if (!this.enabled || this.serveBtn.disabled) return;
      this.cb.onServe?.({ ...this.state });
    });

    if (this.customStickerInput) {
      this.customStickerInput.addEventListener("input", () => {
        const txt = this.customStickerInput.value.trim();
        this.state.sticker = txt ? "custom" : "none";
        this.cb.onCustomSticker?.(txt);
        this._updateUI();
      });
    }
  }

  _bindShakeMotion() {
    if (typeof window === "undefined" || !("DeviceMotionEvent" in window)) return;
    window.addEventListener("devicemotion", (e) => {
      if (!this.enabled || this.currentTab !== "shake" || this.state.shaken) return;
      const acc = e.accelerationIncludingGravity;
      if (!acc) return;
      const mag = Math.hypot(acc.x || 0, acc.y || 0, acc.z || 0);
      const now = performance.now();
      if (mag > 18 && now - this._lastMotionAt > 120) {
        this._lastMotionAt = now;
        this._addShake(6);
      }
    });
  }

  _addShake(delta) {
    if (this.state.shaken) return;
    this.state.shakePct = Math.min(100, this.state.shakePct + delta);
    this.cb.onShake?.(this.state.shakePct);
    if (this.state.shakePct >= 100) {
      this.state.shaken = true;
      this.cb.onShakeDone?.();
      setTimeout(() => this.switchTab("topping"), 350);
    }
    this._updateUI();
  }

  switchTab(tabId) {
    this.currentTab = tabId;
    this.tabs.forEach((t) => t.classList.toggle("active", t.dataset.tab === tabId));
    this.panels.forEach((p) => p.classList.toggle("active", p.dataset.panel === tabId));
    this.cb.onTabChange?.(tabId, this.state.shaken);
  }

  updatePourMeter(fill) {
    this.state.fill = fill;
    this.pourFill.style.width = `${Math.round(fill * 100)}%`;
    if (fill >= 1) {
      this.state.pourQuality = "overflow";
      this.pourLabel.textContent = "Úi tràn ly rồi! 😅";
    } else if (fill >= 0.78 && fill <= 0.92) {
      this.state.pourQuality = "perfect";
      this.pourLabel.textContent = "Perfect ✨ Đẹp xuất sắc!";
    } else if ((fill >= 0.6 && fill < 0.78) || (fill > 0.92 && fill < 1)) {
      this.state.pourQuality = "good";
      this.pourLabel.textContent = "Ổn áp! (Thử canh vạch vàng)";
    } else if (fill > 0) {
      this.state.pourQuality = "low";
      this.pourLabel.textContent = "Hơi ít, giữ rót thêm nha 🫗";
    }
    this._updateUI();
  }

  onPourReleased(fill) {
    this.updatePourMeter(fill);
    if (fill >= 0.6 && fill < 1) {
      setTimeout(() => {
        if (this.currentTab === "tea") this.switchTab("sugarIce");
      }, 380);
    }
  }

  setEnabled(bool) {
    this.enabled = bool;
    this.root.classList.toggle("disabled", !bool);
  }

  resetUI() {
    this.state = {
      base: null,
      fill: 0,
      pourQuality: null,
      sugar: null,
      ice: null,
      shakePct: 0,
      shaken: false,
      topping: null,
      foam: null,
      deco: null,
      sticker: "none",
    };
    this.pourBox.classList.add("hidden");
    this.pourFill.style.width = "0%";
    this.pourLabel.textContent = "Giữ nút đến vùng vàng!";
    if (this.customStickerInput) this.customStickerInput.value = "";
    this.switchTab("tea");
    this._updateUI();
  }

  highlightHint(tabId, vals) {
    const list = Array.isArray(vals) ? vals : [vals];
    this.chips.forEach((c) => {
      if (list.some((v) => v !== null && String(v) === c.dataset.val)) {
        c.classList.add("hint-glow");
        setTimeout(() => c.classList.remove("hint-glow"), 2500);
      }
    });
    if (tabId === "tea" && this.state.base && this.state.fill < 0.78) {
      this.pourBtn.classList.add("hint-glow");
      setTimeout(() => this.pourBtn.classList.remove("hint-glow"), 2500);
    }
    if (tabId === "shake" && !this.state.shaken) {
      this.shakeBtn.classList.add("hint-glow");
      setTimeout(() => this.shakeBtn.classList.remove("hint-glow"), 2500);
    }
  }

  _updateUI() {
    const s = this.state;
    this.chips.forEach((c) => {
      const cat = c.dataset.cat;
      const val = c.dataset.val;
      const active = s[cat] !== null && String(s[cat]) === val;
      c.classList.toggle("selected", active);
    });

    // Mark completed tabs with check
    const doneMap = {
      tea: Boolean(s.base && s.fill >= 0.3),
      sugarIce: Boolean(s.sugar !== null && s.ice !== null),
      shake: s.shaken,
      topping: Boolean(s.topping),
      finish: Boolean(s.foam !== null && s.deco !== null),
    };

    const labels = {
      tea: ["🧋", "Trà"],
      sugarIce: ["🧊", "Đá"],
      shake: ["🫨", "Lắc"],
      topping: ["⚫", "Top"],
      finish: ["✨", "Kem"],
    };

    this.tabs.forEach((t) => {
      const k = t.dataset.tab;
      const [ico, txt] = labels[k];
      t.innerHTML = `<span class="tab-ico">${doneMap[k] ? "✔" : ico}</span>${txt}`;
      t.classList.toggle("done", doneMap[k]);
    });

    this.shakeFill.style.width = `${s.shakePct}%`;
    this.shakeText.textContent = s.shaken
      ? "Đã lắc đều cực ngon! ✨"
      : `Bấm liên tục hoặc lắc điện thoại (${s.shakePct}%)`;

    const ready = Object.values(doneMap).every(Boolean);
    this.serveBtn.disabled = !ready;
  }
}
