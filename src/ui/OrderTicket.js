export class OrderTicket {
  constructor(rootEl) {
    this.root = rootEl;
    this.avatarEl = rootEl.querySelector("#otAvatar");
    this.nameEl = rootEl.querySelector("#otName");
    this.badgeEl = rootEl.querySelector("#otBadge");
    this.lineEl = rootEl.querySelector("#otLine");
    this.chipsEl = rootEl.querySelector("#otChips");
    this.patienceWrap = rootEl.querySelector("#otPatienceWrap");
    this.patienceFill = rootEl.querySelector("#otPatienceFill");
  }

  _find(list, id) {
    return list.find((x) => x.id === id);
  }

  render(order, customerInfo, menu, orderNum, totalOrders) {
    const isVip = order.customer === "boyfriend";
    this.avatarEl.textContent = customerInfo.emoji;
    this.nameEl.textContent = customerInfo.name;
    this.badgeEl.textContent = isVip
      ? `💖 VIP · Đơn ${orderNum}/${totalOrders}`
      : `Đơn ${orderNum}/${totalOrders}`;
    this.badgeEl.classList.toggle("vip", isVip);
    this.lineEl.textContent = order.line;

    const base = this._find(menu.bases, order.base);
    const ice = this._find(menu.ices, order.ice);
    const top = this._find(menu.toppings, order.topping);
    const foam = this._find(menu.foams, order.foam);
    const deco = order.deco ? this._find(menu.decos, order.deco) : null;

    const chips = [
      `${base.icon} ${base.label}`,
      `🍬 ${order.sugar}%`,
      `🧊 ${ice.label}`,
      `${top.icon} ${top.label}`,
      `${foam.icon} ${foam.label}`,
    ];
    if (deco) chips.push(`${deco.icon} ${deco.label}`);

    this.chipsEl.innerHTML = chips.map((c) => `<span class="ot-chip">${c}</span>`).join("");
    this.patienceWrap.classList.toggle("hidden", isVip);
    this.setPatience(1);
  }

  setPatience(frac) {
    const pct = Math.max(0, Math.min(1, frac)) * 100;
    this.patienceFill.style.width = `${pct}%`;
    this.patienceFill.classList.toggle("low", frac < 0.3);
  }

  setLine(text) {
    this.lineEl.textContent = text;
  }
}
