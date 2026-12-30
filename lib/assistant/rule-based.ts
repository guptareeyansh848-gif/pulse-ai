import { periodComparison, productStats, weekdayStats } from '@/lib/analytics'
import { formatINR, formatNumber, formatPercent } from '@/lib/format'
import type { Lang } from '@/lib/i18n'
import type { InventoryInsight } from '@/lib/types'
import type { AssistantContext, AssistantEngine, AssistantReply } from './types'

const WEEKDAYS: Record<Lang, string[]> = {
  en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
  hi: ['रविवार', 'सोमवार', 'मंगलवार', 'बुधवार', 'गुरुवार', 'शुक्रवार', 'शनिवार'],
}

const PATTERNS = {
  why: /\bwhy\b|decreas|drop|declin|\bfall|\bfell|\bdown\b|क्यों|घट|गिर/,
  focus: /focus|this week|priorit|should i|what to do|next step|ध्यान|हफ़्ते|हफ्ते|प्राथमिक|क्या करूँ|क्या करूं/,
  slow: /slow|not selling|dead stock|excess|overstock|धीमे|धीमी|नहीं बिक|ज़्यादा स्टॉक|ज्यादा स्टॉक/,
  restock: /restock|reorder|stock|run out|refill|replenish|स्टॉक|मँगा|मंगा|ख़त्म|खत्म|रीऑर्डर|ऑर्डर/,
  top: /\bmost\b|\bbest\b|\btop\b|selling|popular|highest|सबसे|ज़्यादा|ज्यादा|बिक रहा/,
  revenue: /revenue|sales|total|earn|income|turnover|राजस्व|कमाई|बिक्री|कुल/,
}

const GENERIC_TOKENS = new Set(['pack', 'plus', 'easy', 'strong', 'wash', 'gate', 'label', 'week', 'most', 'best', 'sell', 'stock', 'what', 'which', 'product', 'products'])

function findProduct(q: string, ctx: AssistantContext) {
  const names = new Set([...ctx.sales.map((r) => r.product), ...ctx.inventory.map((i) => i.product)])
  let best: { name: string; score: number } | null = null
  for (const name of names) {
    const lower = name.toLowerCase()
    if (q.includes(lower)) return name
    const tokens = lower
      .split(/[^a-z0-9\u0900-\u097f]+/)
      .filter((tk) => tk.length >= 4 && !/^\d/.test(tk) && !GENERIC_TOKENS.has(tk))
    const score = tokens.filter((tk) => q.includes(tk)).length
    if (score > 0 && (!best || score > best.score)) best = { name, score }
  }
  return best?.name ?? null
}

function noData(lang: Lang): AssistantReply {
  return {
    intent: 'no-data',
    text:
      lang === 'hi'
        ? 'इसका जवाब देने के लिए मेरे पास पर्याप्त डेटा नहीं है। बिक्री या स्टॉक CSV अपलोड करें, या नमूना डेटा पर वापस जाएँ।'
        : "I don't have enough data to answer that. Upload a sales or inventory CSV, or switch back to the sample data.",
  }
}

function stockLine(i: InventoryInsight, lang: Lang) {
  const days = i.daysOfCover != null ? Math.round(i.daysOfCover * 10) / 10 : null
  if (lang === 'hi') {
    const state = i.status === 'out' ? 'स्टॉक ख़त्म' : `${formatNumber(i.stock)} बचे${days != null ? ` (~${days} दिन)` : ''}`
    return `${i.product}: ${state} — ${formatNumber(i.suggestedReorder)} यूनिट मँगाएँ`
  }
  const state = i.status === 'out' ? 'out of stock' : `${formatNumber(i.stock)} left${days != null ? ` (~${days} days)` : ''}`
  return `${i.product}: ${state} — reorder ${formatNumber(i.suggestedReorder)} units`
}

function topProduct(ctx: AssistantContext): AssistantReply {
  const { lang } = ctx
  const cmp = periodComparison(ctx.sales, 30)
  if (!cmp) return noData(lang)
  const end = cmp.end
  const recent = ctx.sales.filter((r) => r.date > addDaysIso(end, -30))
  const stats = productStats(recent)
  if (stats.length === 0) return noData(lang)
  const byUnits = [...stats].sort((a, b) => b.units - a.units)[0]
  const top = stats[0]
  const bullets = stats.slice(0, 5).map((s, i) =>
    lang === 'hi'
      ? `${i + 1}. ${s.product} — ${formatINR(s.revenue)} · ${formatNumber(s.units)} यूनिट`
      : `${i + 1}. ${s.product} — ${formatINR(s.revenue)} · ${formatNumber(s.units)} units`,
  )
  const sameProduct = byUnits.product === top.product
  const text =
    lang === 'hi'
      ? `पिछले 30 दिनों में ${top.product} ने सबसे ज़्यादा राजस्व कमाया: ${formatINR(top.revenue)} (कुल का ${formatPercent(top.share)})।${
          sameProduct ? '' : ` यूनिट के हिसाब से ${byUnits.product} सबसे आगे है (${formatNumber(byUnits.units)} यूनिट)।`
        }`
      : `In the last 30 days, ${top.product} earned the most revenue: ${formatINR(top.revenue)} (${formatPercent(top.share)} of total).${
          sameProduct ? '' : ` By units, ${byUnits.product} leads with ${formatNumber(byUnits.units)} sold.`
        }`
  return { intent: 'top', text, bullets }
}

function restock(ctx: AssistantContext): AssistantReply {
  const { lang } = ctx
  if (ctx.inventory.length === 0) return noData(lang)
  const needs = ctx.inventory
    .filter((i) => i.suggestedReorder > 0)
    .sort((a, b) => {
      const rank = (s: string) => (s === 'out' ? 0 : s === 'low' ? 1 : 2)
      return rank(a.status) - rank(b.status) || (a.daysOfCover ?? 0) - (b.daysOfCover ?? 0)
    })
  if (needs.length === 0) {
    return {
      intent: 'restock',
      text:
        lang === 'hi'
          ? 'अभी किसी उत्पाद को तुरंत मँगाने की ज़रूरत नहीं है। सभी उत्पाद अपने रीऑर्डर स्तर से ऊपर हैं।'
          : 'Nothing needs restocking right now — every product is above its reorder level.',
    }
  }
  return {
    intent: 'restock',
    text:
      lang === 'hi'
        ? `${needs.length} उत्पादों को दोबारा मँगाना चाहिए। मात्रा = दैनिक बिक्री × (लीड टाइम + 30 दिन) − मौजूदा स्टॉक।`
        : `${needs.length} product(s) should be restocked. Quantity = daily sales × (lead time + 30 days) − current stock.`,
    bullets: needs.slice(0, 8).map((i) => stockLine(i, lang)),
  }
}

function slowMoving(ctx: AssistantContext): AssistantReply {
  const { lang } = ctx
  if (ctx.inventory.length === 0) return noData(lang)
  const slow = ctx.inventory.filter((i) => i.status === 'slow')
  if (slow.length === 0) {
    return {
      intent: 'slow',
      text: lang === 'hi' ? 'कोई उत्पाद धीमा नहीं बिक रहा — सबका स्टॉक 90 दिनों के अंदर बिक जाएगा।' : 'No slow-moving products — all stock should sell within 90 days at the current rate.',
    }
  }
  return {
    intent: 'slow',
    text:
      lang === 'hi'
        ? `${slow.length} उत्पाद धीमे बिक रहे हैं। इन पर छोटी छूट या कॉम्बो ऑफ़र से पैसा और जगह खाली हो सकती है:`
        : `${slow.length} product(s) are slow-moving. A small discount or combo offer could free up cash and shelf space:`,
    bullets: slow.map((i) =>
      lang === 'hi'
        ? `${i.product}: ${formatNumber(i.stock)} स्टॉक, 30 दिनों में ${formatNumber(i.resolvedUnitsSold30d ?? 0)} बिके${i.daysOfCover ? ` (~${Math.round(i.daysOfCover * 10) / 10} दिन का स्टॉक)` : ''}`
        : `${i.product}: ${formatNumber(i.stock)} in stock, ${formatNumber(i.resolvedUnitsSold30d ?? 0)} sold in 30 days${i.daysOfCover ? ` (~${Math.round(i.daysOfCover * 10) / 10} days of stock)` : ''}`,
    ),
  }
}

function revenueWhy(ctx: AssistantContext): AssistantReply {
  const { lang } = ctx
  const cmp = periodComparison(ctx.sales, 30)
  if (!cmp || !cmp.hasPrevious || cmp.revenueChange == null) return noData(lang)
  const change = cmp.revenueChange
  const deltas = cmp.products.map((p) => ({ ...p, delta: p.current - p.previous }))

  if (change >= 0) {
    const gainers = deltas.filter((d) => d.delta > 0).sort((a, b) => b.delta - a.delta).slice(0, 3)
    return {
      intent: 'why',
      text:
        lang === 'hi'
          ? `असल में राजस्व घटा नहीं — पिछले 30 दिनों में यह ${formatPercent(change)} बढ़कर ${formatINR(cmp.current.revenue)} हुआ। सबसे ज़्यादा बढ़त:`
          : `Revenue actually didn't decrease — it rose ${formatPercent(change)} to ${formatINR(cmp.current.revenue)} in the last 30 days. Biggest contributors:`,
      bullets: gainers.map((g) => `${g.product}: +${formatINR(g.delta)}`),
    }
  }

  const drop = cmp.previous.revenue - cmp.current.revenue
  const losers = deltas.filter((d) => d.delta < 0).sort((a, b) => a.delta - b.delta).slice(0, 4)
  const bullets = losers.map((l) => {
    const share = drop > 0 ? (Math.abs(l.delta) / drop) * 100 : 0
    return lang === 'hi'
      ? `${l.product}: −${formatINR(Math.abs(l.delta))} (गिरावट का ${formatPercent(share)})`
      : `${l.product}: −${formatINR(Math.abs(l.delta))} (${formatPercent(share)} of the drop)`
  })
  const outItems = ctx.inventory.filter((i) => i.status === 'out')
  if (outItems.length) {
    bullets.push(
      lang === 'hi'
        ? `स्टॉक ख़त्म: ${outItems.map((i) => i.product).join(', ')} — इनकी बिक्री छूट रही हो सकती है।`
        : `Out of stock: ${outItems.map((i) => i.product).join(', ')} — these may be losing sales.`,
    )
  }
  const unitsNote =
    cmp.unitsChange != null
      ? lang === 'hi'
        ? ` बिकी यूनिट ${formatPercent(cmp.unitsChange, true)} बदलीं, यानी गिरावट मुख्य रूप से ${Math.abs(cmp.unitsChange) >= Math.abs(change) * 0.7 ? 'कम ग्राहकों/मात्रा' : 'उत्पाद मिश्रण'} की वजह से है।`
        : ` Units sold changed ${formatPercent(cmp.unitsChange, true)}, so the drop is mainly driven by ${Math.abs(cmp.unitsChange) >= Math.abs(change) * 0.7 ? 'lower volumes' : 'a shift in product mix'}.`
      : ''
  const seasonalNote =
    cmp.end.slice(5, 7) === '12' || cmp.end.slice(5, 7) === '11'
      ? lang === 'hi'
        ? ' पिछली अवधि में त्योहारी सीज़न शामिल हो सकता है, इसलिए कुछ गिरावट मौसमी हो सकती है।'
        : ' The previous period may include the festive season, so part of this dip can be seasonal.'
      : ''
  return {
    intent: 'why',
    text:
      lang === 'hi'
        ? `पिछले 30 दिनों में राजस्व ${formatPercent(Math.abs(change))} घटा (${formatINR(cmp.previous.revenue)} → ${formatINR(cmp.current.revenue)})।${unitsNote}${seasonalNote} सबसे बड़ी गिरावट:`
        : `Revenue fell ${formatPercent(Math.abs(change))} in the last 30 days (${formatINR(cmp.previous.revenue)} → ${formatINR(cmp.current.revenue)}).${unitsNote}${seasonalNote} Biggest drops:`,
    bullets,
  }
}

function focus(ctx: AssistantContext): AssistantReply {
  const { lang } = ctx
  const bullets: string[] = []
  const urgent = ctx.inventory
    .filter((i) => i.status === 'out' || i.status === 'low')
    .sort((a, b) => (b.resolvedUnitsSold30d ?? 0) - (a.resolvedUnitsSold30d ?? 0))
    .slice(0, 3)
  if (urgent.length) {
    bullets.push(
      lang === 'hi'
        ? `दोबारा मँगाएँ: ${urgent.map((u) => `${u.product} (${formatNumber(u.suggestedReorder)})`).join(', ')}`
        : `Restock: ${urgent.map((u) => `${u.product} (${formatNumber(u.suggestedReorder)})`).join(', ')}`,
    )
  }
  const cmp = periodComparison(ctx.sales, 30)
  if (cmp) {
    const meaningful = cmp.products.filter((p) => p.change != null && p.previous >= 500)
    const grower = [...meaningful].sort((a, b) => (b.change ?? 0) - (a.change ?? 0))[0]
    const decliner = [...meaningful].sort((a, b) => (a.change ?? 0) - (b.change ?? 0))[0]
    if (grower && (grower.change ?? 0) > 3) {
      bullets.push(
        lang === 'hi'
          ? `${grower.product} की माँग ${formatPercent(grower.change!)} बढ़ी है — इसे आगे रखें और स्टॉक बनाए रखें।`
          : `${grower.product} demand is up ${formatPercent(grower.change!)} — keep it visible and well stocked.`,
      )
    }
    if (decliner && (decliner.change ?? 0) < -3) {
      bullets.push(
        lang === 'hi'
          ? `${decliner.product} की बिक्री ${formatPercent(Math.abs(decliner.change!))} घटी — कीमत और शेल्फ़ पर जगह जाँचें।`
          : `${decliner.product} sales fell ${formatPercent(Math.abs(decliner.change!))} — review its price and shelf placement.`,
      )
    }
  }
  const slow = ctx.inventory.filter((i) => i.status === 'slow')
  if (slow.length) {
    bullets.push(
      lang === 'hi'
        ? `धीमे बिकने वाले ${slow[0].product}${slow.length > 1 ? ` और ${slow.length - 1} अन्य` : ''} पर छोटा ऑफ़र चलाएँ।`
        : `Run a small offer on slow-moving ${slow[0].product}${slow.length > 1 ? ` and ${slow.length - 1} other(s)` : ''}.`,
    )
  }
  const wd = weekdayStats(ctx.sales.filter((r) => cmp && r.date > addDaysIso(cmp.end, -90)))
  if (wd && wd.lift > 5) {
    bullets.push(
      lang === 'hi'
        ? `${WEEKDAYS.hi[wd.best]} सबसे व्यस्त दिन है (+${formatPercent(wd.lift)}) — उससे पहले शेल्फ़ भर लें।`
        : `${WEEKDAYS.en[wd.best]} is your busiest day (+${formatPercent(wd.lift)}) — refill shelves the day before.`,
    )
  }
  if (bullets.length === 0) return noData(lang)
  return {
    intent: 'focus',
    text: lang === 'hi' ? 'आपके डेटा के आधार पर इस हफ़्ते की प्राथमिकताएँ:' : 'Based on your data, here are this week’s priorities:',
    bullets,
  }
}

function revenueSummary(ctx: AssistantContext): AssistantReply {
  const { lang } = ctx
  const cmp = periodComparison(ctx.sales, 30)
  if (!cmp) return noData(lang)
  const changeText =
    cmp.revenueChange != null
      ? lang === 'hi'
        ? `, पिछले 30 दिनों से ${formatPercent(cmp.revenueChange, true)}`
        : `, ${formatPercent(cmp.revenueChange, true)} vs the previous 30 days`
      : ''
  return {
    intent: 'revenue',
    text:
      lang === 'hi'
        ? `पिछले 30 दिनों में कुल राजस्व ${formatINR(cmp.current.revenue)} रहा${changeText}। कुल ${formatNumber(cmp.current.units)} यूनिट बिकीं।`
        : `Revenue for the last 30 days is ${formatINR(cmp.current.revenue)}${changeText}. You sold ${formatNumber(cmp.current.units)} units.`,
  }
}

function productReport(name: string, ctx: AssistantContext): AssistantReply {
  const { lang } = ctx
  const cmp = periodComparison(ctx.sales, 30)
  const p = cmp?.products.find((x) => x.product === name)
  const units = cmp ? ctx.sales.filter((r) => r.product === name && r.date > addDaysIso(cmp.end, -30)).reduce((s, r) => s + r.units, 0) : 0
  const inv = ctx.inventory.find((i) => i.product.toLowerCase() === name.toLowerCase())
  const bullets: string[] = []
  if (p) {
    bullets.push(
      lang === 'hi'
        ? `पिछले 30 दिन: ${formatINR(p.current)} · ${formatNumber(units)} यूनिट${p.change != null ? ` (${formatPercent(p.change, true)})` : ''}`
        : `Last 30 days: ${formatINR(p.current)} · ${formatNumber(units)} units${p.change != null ? ` (${formatPercent(p.change, true)})` : ''}`,
    )
  }
  if (inv) {
    const statusText = {
      en: { out: 'out of stock', low: 'low stock', slow: 'slow-moving', healthy: 'healthy' },
      hi: { out: 'स्टॉक ख़त्म', low: 'कम स्टॉक', slow: 'धीमी बिक्री', healthy: 'ठीक' },
    }[lang][inv.status]
    bullets.push(
      lang === 'hi'
        ? `स्टॉक: ${formatNumber(inv.stock)} (${statusText})${inv.daysOfCover != null ? `, ~${Math.round(inv.daysOfCover * 10) / 10} दिन चलेगा` : ''}`
        : `Stock: ${formatNumber(inv.stock)} (${statusText})${inv.daysOfCover != null ? `, lasts ~${Math.round(inv.daysOfCover * 10) / 10} days` : ''}`,
    )
    if (inv.suggestedReorder > 0) {
      bullets.push(lang === 'hi' ? `सुझाव: ${formatNumber(inv.suggestedReorder)} यूनिट मँगाएँ` : `Suggestion: reorder ${formatNumber(inv.suggestedReorder)} units`)
    }
  }
  if (bullets.length === 0) return noData(lang)
  return { intent: 'product', text: lang === 'hi' ? `${name} का हाल:` : `Here’s how ${name} is doing:`, bullets }
}

function help(lang: Lang): AssistantReply {
  return {
    intent: 'help',
    text:
      lang === 'hi'
        ? 'मैं अभी इन विषयों पर जवाब दे सकता हूँ: सबसे ज़्यादा बिकने वाले उत्पाद, दोबारा मँगाने वाला स्टॉक, राजस्व में बदलाव, धीमी बिक्री वाले उत्पाद, किसी उत्पाद का हाल, और इस हफ़्ते की प्राथमिकताएँ।'
        : 'I can currently answer questions about: top-selling products, what to restock, revenue changes, slow-moving products, how a specific product is doing, and this week’s priorities.',
  }
}

function addDaysIso(iso: string, days: number) {
  return new Date(Date.parse(`${iso}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10)
}

export const ruleBasedEngine: AssistantEngine = {
  id: 'rule-based',
  async answer(question, ctx) {
    const q = question.toLowerCase().trim()
    if (!q) return help(ctx.lang)
    const product = findProduct(q, ctx)
    if (product) return productReport(product, ctx)
    if (PATTERNS.why.test(q)) return revenueWhy(ctx)
    if (PATTERNS.focus.test(q)) return focus(ctx)
    if (PATTERNS.slow.test(q)) return slowMoving(ctx)
    if (PATTERNS.restock.test(q)) return restock(ctx)
    if (PATTERNS.top.test(q)) return topProduct(ctx)
    if (PATTERNS.revenue.test(q)) return revenueSummary(ctx)
    return help(ctx.lang)
  },
}
