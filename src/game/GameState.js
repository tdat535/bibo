const SAVE_KEY = "boba3d-save-v1";

export class GameState {
  constructor(config) {
    this.config = config;
    this.coins = 0;
    this.decor = [];
    this.accessories = [];
    this.equippedAccessory = null;
    this.load();
    this.resetRun();
  }

  load() {
    if (typeof localStorage === "undefined") return;
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return;
      const data = JSON.parse(raw);
      if (typeof data.coins === "number" && Number.isFinite(data.coins)) {
        this.coins = Math.max(0, Math.floor(data.coins));
      }
      if (Array.isArray(data.decor)) {
        this.decor = data.decor.filter((id) => typeof id === "string");
      }
      if (Array.isArray(data.accessories)) {
        this.accessories = data.accessories.filter((id) => typeof id === "string");
      }
      if (typeof data.equippedAccessory === "string") {
        this.equippedAccessory = data.equippedAccessory;
      }
    } catch {
      // ignore corrupted save
    }
  }

  save() {
    if (typeof localStorage === "undefined") return;
    try {
      localStorage.setItem(
        SAVE_KEY,
        JSON.stringify({
          coins: this.coins,
          decor: this.decor,
          accessories: this.accessories,
          equippedAccessory: this.equippedAccessory,
        })
      );
    } catch {
      // ignore storage quota errors
    }
  }

  resetRun() {
    this.orderIdx = 0;
    this.endlessMode = false;
    this.endlessOrder = null;
    this.forgiveness = 0;
    this.combo = 0;
    this.reviews = [];
    this.unreadReviews = 0;
    this.stats = {
      served: 0,
      totalStars: 0,
      perfectPours: 0,
    };
  }

  startEndless() {
    this.endlessMode = true;
    this.endlessOrder = this._generateEndlessOrder();
  }

  _pick(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  _generateEndlessOrder() {
    const { menu, customers } = this.config;
    const custTypes = ["cat", "bunny", "penguin", "bear", "boyfriend"];
    const customer = this._pick(custTypes);
    const base = this._pick(menu.bases).id;
    const sugar = this._pick(menu.sugars);
    const ice = this._pick(menu.ices).id;
    const topping = this._pick(menu.toppings).id;
    const foam = this._pick(menu.foams).id;
    const deco = Math.random() > 0.35 ? this._pick(menu.decos.filter((d) => d.id !== "none")).id : null;
    const name = customers[customer].name;

    return {
      customer,
      base,
      sugar,
      ice,
      topping,
      foam,
      deco,
      line: `${name} quay lại quán nè! Cho 1 ly ${this._labelOf(menu.bases, base)} ${sugar}% đường nhé! ✨`,
      thanks: `Ngon quá chừng luôn! Cảm ơn chủ quán dễ thương nha 💖`,
      review: `${name} ghé lại lần nữa vẫn mê ly ${this._labelOf(menu.bases, base)} ở quán! ✨`,
    };
  }

  currentOrder() {
    if (this.endlessMode) return this.endlessOrder;
    return this.config.orders[this.orderIdx] || null;
  }

  advance() {
    if (this.endlessMode) {
      this.endlessOrder = this._generateEndlessOrder();
      return true;
    }
    this.orderIdx += 1;
    return this.orderIdx < this.config.orders.length;
  }

  _labelOf(list, id) {
    const found = list.find((item) => item.id === id);
    return found ? found.label : id;
  }

  scoreDrink(cup, order, patienceFrac = 1) {
    const { menu } = this.config;
    let stars = 5;
    const mistakes = [];

    if (cup.base !== order.base) {
      stars -= 1.5;
      mistakes.push(`Khách gọi ${this._labelOf(menu.bases, order.base)} nè 🧋`);
    }
    if (cup.topping !== order.topping) {
      stars -= 1;
      mistakes.push(`Khách thích ${this._labelOf(menu.toppings, order.topping)} cơ ✨`);
    }
    if (cup.foam !== order.foam) {
      stars -= 1;
      mistakes.push(`Lớp phủ đúng là ${this._labelOf(menu.foams, order.foam)} nè 🧀`);
    }
    if (Number(cup.sugar) !== Number(order.sugar)) {
      stars -= 0.5;
      mistakes.push(`Khách muốn ${order.sugar}% đường nè 🍬`);
    }
    if (cup.ice !== order.ice) {
      stars -= 0.5;
      mistakes.push(`Khách dặn ${this._labelOf(menu.ices, order.ice)} đó 🧊`);
    }
    if (order.deco !== null && cup.deco !== order.deco) {
      stars -= 0.5;
      mistakes.push(`Thiếu ${this._labelOf(menu.decos, order.deco)} ở trên rồi ⭐`);
    }

    if (cup.pourQuality === "good") {
      stars -= 0.5;
      mistakes.push("Rót hơi lệch vạch vàng xíu 🫗");
    } else if (cup.pourQuality === "low") {
      stars -= 1;
      mistakes.push("Rót hơi ít xíu 🫗");
    } else if (cup.pourQuality === "overflow") {
      stars -= 0.5;
      mistakes.push("Úi rót tràn mất xíu rồi 😅");
    }

    stars = Math.max(1, Math.min(5, Math.round(stars * 2) / 2));
    const safePatience = Math.max(0, Math.min(1, patienceFrac));
    const baseCoins = Math.round(stars * 6) + Math.round(safePatience * 10);
    const perfect = stars === 5 && mistakes.length === 0;
    const nextCombo = stars === 5 ? this.combo + 1 : 0;
    const comboMult = nextCombo >= 2 ? 2 : 1;
    const coins = baseCoins * comboMult;

    return { stars, coins, mistakes, perfect, comboMult, nextCombo };
  }

  addCoins(n) {
    this.coins = Math.max(0, this.coins + Math.round(n));
    this.save();
  }

  owns(id) {
    return this.decor.includes(id);
  }

  buyDecor(id) {
    if (this.owns(id)) return false;
    const item = this.config.decorShop.find((d) => d.id === id);
    if (!item || this.coins < item.price) return false;
    this.coins -= item.price;
    this.decor.push(id);
    this.save();
    return true;
  }

  ownsAccessory(id) {
    return this.accessories.includes(id);
  }

  buyAccessory(id) {
    if (this.ownsAccessory(id)) return false;
    const item = this.config.accessoryShop.find((a) => a.id === id);
    if (!item || this.coins < item.price) return false;
    this.coins -= item.price;
    this.accessories.push(id);
    this.equippedAccessory = id;
    this.save();
    return true;
  }

  equipAccessory(id) {
    if (id !== null && !this.ownsAccessory(id)) return false;
    this.equippedAccessory = this.equippedAccessory === id ? null : id;
    this.save();
    return true;
  }

  canAffordAnything() {
    const d = this.config.decorShop.some((x) => !this.owns(x.id) && this.coins >= x.price);
    const a = this.config.accessoryShop.some((x) => !this.ownsAccessory(x.id) && this.coins >= x.price);
    return d || a;
  }

  addForgiveness(n) {
    this.forgiveness = Math.max(0, Math.min(100, this.forgiveness + n));
    return this.forgiveness;
  }

  recordServe(stars, perfectPour) {
    this.stats.served += 1;
    this.stats.totalStars += stars;
    if (perfectPour) this.stats.perfectPours += 1;
    this.combo = stars === 5 ? this.combo + 1 : 0;
  }

  addReview(entry) {
    this.reviews.unshift(entry);
    this.unreadReviews += 1;
  }

  markReviewsRead() {
    this.unreadReviews = 0;
  }
}
