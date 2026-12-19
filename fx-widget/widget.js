// Exchange board: type an amount in KWD, SAR, USD or EGP and read it in the other three. Live rates per US dollar.
const CUR = ["KWD", "SAR", "USD", "EGP"], DEC = { KWD: 3, SAR: 2, USD: 2, EGP: 2 };
const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
const system = ({ ground = { light: "#FFFFFF", dark: "#1F1F1F" }, well = { light: "#F4F4F4", dark: "#2C2C2C" }, ink = { light: "#1A1A1A", dark: "#EFEFEF" }, gray = { light: "#1A1A1AB3", dark: "#EFEFEFB3" }, accent = ink, muted = { light: "#1A1A1A9E", dark: "#EFEFEF8C" } } = {}) => {
  const t = (s, font, weight, o = {}) => Text(String(s), { font, weight, color: ink, lineLimit: 1, ...o }), pill = (label, color, { icon, font = 15, ...o }) => HStack({ spacing: 6, clip: "capsule", ...o }, icon ? Icon(icon, { font: 17, weight: "semibold", color }) : null, t(label, font, "semibold", { color, padding: { trailing: icon ? 4 : 0 } }));
  return { ground, well, ink, gray, accent, muted, t, second: (s, font = 15, o = {}) => t(s, font, "regular", { color: gray, ...o }),
    main: (label, action, args, o = {}) => Button({ action, args }, pill(label, ground, { height: 40, padding: { horizontal: 16 }, background: ink, ...o })),
    round: (icon, label, action, args, o = {}) => Button({ action, args }, Icon(icon, { label, font: 17, color: gray, width: 32, height: 32, ...o })),
    root: { containerBackground: { linear: [ground, ground] }, tint: accent, color: ink, lineGap: 3, padding: 4, ...FULL } }; };
const P = (light, dark) => ({ light, dark });
const S = system({ ground: P("#121214", "#121214"), well: P("#232326", "#232326"), ink: P("#FFFFFF", "#FFFFFF"), gray: P("#FFFFFFB3", "#FFFFFFB3"), accent: P("#FEC394", "#FEC394"), muted: P("#FFFFFF8C", "#FFFFFF8C") });
const { t, second, root } = S, LIT = "#121214", LEFT = { maxWidth: "infinity", frameAlign: "leading" };

const NF = {}, nf = (key, o) => (NF[key] ??= new Intl.NumberFormat("en-US", o));
const fixed = d => nf("f" + d, { minimumFractionDigits: d, maximumFractionDigits: d });
const typed = s => { const [i, f] = s.split("."); return fixed(0).format(+i || 0) + (f !== undefined ? "." + f : ""); };
const conv = (st, c) => { const r = st.rates || {}; return r[c] > 0 && r[st.base] > 0 ? (+st.amt || 0) / r[st.base] * r[c] : null; };
const money = (v, c) => (v == null ? "\u2014" : v >= 1e8 ? nf("c", { notation: "compact", maximumSignificantDigits: 4 }).format(v) : fixed(DEC[c]).format(v));
const short = (v, c) => (v == null ? "\u2014" : v >= 1e5 ? nf("c", { notation: "compact", maximumSignificantDigits: 4 }).format(v) : fixed(v >= 1000 ? 0 : DEC[c]).format(v));
const four = v => (v < 0.01 ? v.toFixed(4) : v < 10 ? v.toFixed(3) : v < 100 ? v.toFixed(2) : v < 1000 ? v.toFixed(1) : String(Math.round(v)));
const valueOf = (st, c, fmt = money) => (c === st.base ? typed(st.amt) : fmt(conv(st, c), c));
const nextOf = c => CUR[(CUR.indexOf(c) + 1) % CUR.length];

// The board row: code at the left, amount at the right. The lit row is the amount you type.
const row = (st, c, font, h, o = {}) => { const lit = c === st.base;
  return HStack({ spacing: 8, height: h, padding: { horizontal: 12 }, background: lit ? S.accent : S.well, cornerRadius: 10, maxWidth: "infinity", margin: { horizontal: -4 }, ...o },
    t(c, font, lit ? "bold" : "semibold", { color: lit ? LIT : S.gray, fixedSize: true }),
    t(valueOf(st, c), font, lit ? "bold" : "semibold", { color: lit ? LIT : S.ink, monospacedDigit: true, contentTransition: "numericText", maxWidth: "infinity", frameAlign: "trailing", minScale: 0.6 })); };
const tapRow = (st, c, font, h, o = {}) => Button({ action: "pick", args: { c } }, row(st, c, font, h, { ...o, label: c === st.base ? "Typing in " + c : "Type in " + c }));

// The keypad, 5 keys a line.
const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "0", ".", "00", "del", "C", "next"];
const key = (st, k, w, h, font) => {
  const face = k === "del" ? Icon("backspace", { label: "Delete", font: 20, color: S.ink })
    : k === "next" ? Icon("arrows-left-right", { label: "Type in " + nextOf(st.base), font: 20, color: LIT })
    : t(k, font, "semibold", { label: k === "C" ? "Clear" : undefined });
  const body = ZStack({ width: w, height: h, background: k === "next" ? S.accent : S.well, cornerRadius: 10 }, face);
  return k === "next" ? Button({ action: "pick", args: { c: nextOf(st.base) } }, body) : Button({ action: "key", args: { k } }, body);
};
const pad = (st, w, h, gap, font, m = { horizontal: -4 }) => { const kw = (w - 4 * gap) / 5;
  return VStack({ spacing: gap, margin: m }, [0, 5, 10].map(i => HStack({ spacing: gap }, KEYS.slice(i, i + 5).map(k => key(st, k, kw, h, font))))); };

// A table of 1 unit of each currency in the others.
const table = (st, w) => { const r = st.rates || {}, cw = (w - 52) / 4, ok = CUR.every(c => r[c] > 0);
  return VStack({ align: "leading", spacing: 8, maxWidth: "infinity" }, t("1 unit in each", 15, "semibold"),
    Grid({ hSpacing: 0, vSpacing: 6 },
      GridRow(t("", 13, "regular", { width: 52 }), CUR.map(c => second(c, 13, { width: cw, frameAlign: "trailing" }))),
      CUR.map(a => GridRow(second("1 " + a, 13, { width: 52, frameAlign: "leading" }),
        CUR.map(b => t(a === b ? "1" : ok ? four(r[b] / r[a]) : "\u2014", 13, a === b ? "regular" : "semibold", { color: a === b ? S.muted : S.ink, monospacedDigit: true, width: cw, frameAlign: "trailing" }))))));
};

widget = {
  layout: 2,
  initialState: { base: "KWD", amt: "1", fresh: true, src: null, rates: {}, at: 0 },
  refreshMinutes: 360,
  async load(ctx) {
    const r = await fetch("https://open.er-api.com/v6/latest/USD");
    if (!r.ok) throw new Error("HTTP " + r.status + " for USD rates: " + (await r.text()).slice(0, 200));
    const j = await r.json(), rates = { USD: 1 };
    for (const c of ["KWD", "SAR", "EGP"]) { if (!(j?.rates?.[c] > 0)) throw new Error("no rate for " + c); rates[c] = j.rates[c]; }
    ctx.state.rates = rates; ctx.state.at = (j.time_last_update_unix || 0) * 1000 || ctx.now;
  },
  actions: {
    async key(ctx, args) { const s = ctx.state, k = args?.k;
      if (k === "C") { s.amt = "0"; s.fresh = false; s.src = null; return; }
      if (k === "del") { s.amt = s.fresh ? "0" : s.amt.slice(0, -1) || "0"; s.fresh = false; s.src = null; return; }
      let a = s.fresh ? "0" : s.amt;
      if (k === ".") { if (!a.includes(".")) a += "."; }
      else if (a === "0") a = k === "00" ? "0" : k;
      else a += k;
      const [i, f = ""] = a.split(".");
      if (i.length > 7 || f.length > DEC[s.base]) return;
      s.amt = a; s.fresh = false; s.src = null;
    },
    async pick(ctx, args) { const s = ctx.state, c = args?.c;
      if (!CUR.includes(c) || c === s.base) return;
      const src = s.fresh && s.src ? s.src : { base: s.base, amt: s.amt }, v = conv(src.base === s.base ? s : { ...s, ...src }, c);   // convert from what was typed, so a round trip does not drift
      if (src.base === c) s.amt = src.amt;
      else if (v != null) { const x = v.toFixed(DEC[c]).replace(/\.?0+$/, ""); s.amt = x.split(".")[0].length > 7 ? "1" : x; }
      s.src = src; s.base = c; s.fresh = true;
    },
    async refresh(ctx) { await widget.load(ctx); },
  },
  leftOut: { small: ["key", "refresh"], medium: ["refresh"] },
  extraWide: ctx => widget.render(ctx),
  render(ctx) { const st = ctx.state, f = ctx.family, W = ctx.width, H = ctx.height, cw = W - 40, ch = H - 40;
    const col = { ...root, align: "leading", spacing: 0 };
    const day = st.at ? "Rates " + new Intl.DateTimeFormat(ctx.locale, { month: "short", day: "numeric" }).format(new Date(st.at)) : "Getting rates";
    const head = () => HStack({ spacing: 8, height: 32, maxWidth: "infinity" }, t("Exchange", 17, "semibold"), second(day, 17, LEFT), S.round("arrow-clockwise", "Refresh rates", "refresh", undefined, { frameAlign: "trailing" }));

    if (f === "small") {
      const line = c => { const lit = c === st.base;
        return HStack({ spacing: 6, height: 18, padding: { horizontal: 8 }, background: lit ? S.accent : undefined, cornerRadius: 6, maxWidth: "infinity", margin: { horizontal: -4 } },
          t(c + "  " + valueOf(st, c, short), 13, lit ? "bold" : "semibold", { color: lit ? LIT : S.ink, monospacedDigit: true, maxWidth: "infinity", frameAlign: "leading" })); };
      return VStack({ ...col, spacing: 2 }, CUR.map(line), Spacer({ minLength: 0 }),
        S.main(nextOf(st.base), "pick", { c: nextOf(st.base) }, { icon: "arrows-left-right", height: 36, maxWidth: "infinity", margin: { horizontal: -4 } }));
    }
    if (f === "medium") {
      const line = c => { const lit = c === st.base;
        return HStack({ spacing: 4, height: 26, padding: { horizontal: 8 }, background: lit ? S.accent : undefined, cornerRadius: 8, maxWidth: "infinity", margin: { leading: -4 } },
          t(c, 13, "bold", { color: lit ? LIT : S.gray, fixedSize: true }),
          t(valueOf(st, c, short), 13, lit ? "bold" : "semibold", { color: lit ? LIT : S.ink, monospacedDigit: true, maxWidth: "infinity", frameAlign: "trailing", minScale: 0.7 })); };
      return HStack({ ...root, spacing: 12, align: "center" },
        VStack({ spacing: 6, maxWidth: "infinity" }, CUR.map(line)),
        VStack({ spacing: 8, width: 192, margin: { trailing: -4 } }, [0, 5, 10].map(i => HStack({ spacing: 8 }, KEYS.slice(i, i + 5).map(k => key(st, k, 32, 32, 17))))));
    }
    if (f === "extraWide") { const half = (cw - 32) / 2, rh = (ch - 40 - 12) / 4;
      return VStack(col, head(), Spacer({ minLength: 8 }),
        HStack({ spacing: 32, align: "top", maxWidth: "infinity" },
          VStack({ spacing: 4, width: half }, CUR.map(c => tapRow(st, c, 20, rh, { margin: { horizontal: 0 }, cornerRadius: c === "EGP" ? "concentric" : 10 }))),
          VStack({ align: "leading", spacing: 0, width: half }, table(st, half), Spacer({ minLength: 12 }), pad(st, half, 40, 6, 20, { leading: 0 }))));
    }
    const xl = f === "extraLarge", rh = xl ? 38 : 33, kh = xl ? 44 : 36;
    return VStack(col, head(), Spacer({ minLength: 8 }),
      VStack({ spacing: 4 }, CUR.map(c => tapRow(st, c, 17, rh))),
      Spacer({ minLength: 12 }),
      pad(st, cw + 8, kh, 6, 20),
      xl ? VStack({ spacing: 0, maxWidth: "infinity", padding: { top: 16 } }, table(st, cw)) : null);
  },
};
