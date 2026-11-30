export function shippingRows(catalog, country) {
  const format = new Intl.NumberFormat('en', { style: 'currency', currency: catalog.currency })
  return (catalog.shipping[country] ?? []).map(({ name, amount }) => [name, format.format(amount / 100)])
}

const preview = typeof document === 'undefined' ? null : document.querySelector('[data-shipping-preview]')
if (preview) {
  const select = preview.querySelector('select')
  const status = preview.querySelector('[role="status"]')
  const list = preview.querySelector('ul')
  const names = new Intl.DisplayNames(['en'], { type: 'region' })
  let revision = 0
  let catalog
  function render() {
    if (!catalog) {
      return
    }
    list.replaceChildren()
    const rows = shippingRows(catalog, select.value)
    for (const [name, price] of rows) {
      const item = document.createElement('li')
      item.textContent = `${name}: ${price}`
      list.append(item)
    }
    status.textContent = rows.length ? '' : 'Shipping is unavailable.'
  }
  async function refresh() {
    const current = ++revision
    list.replaceChildren()
    status.textContent = 'Loading shipping rates…'
    catalog = undefined
    try {
      const response = await fetch(preview.dataset.shippingPreview, { cache: 'no-store' })
      if (!response.ok) {
        throw new Error('Catalog unavailable')
      }
      const data = await response.json()
      if (current !== revision) {
        return
      }
      const country = select.value || 'PL'
      const countries = Object.keys(data.shipping).map(code => [code, names.of(code)])
      countries.sort((a, b) => a[1].localeCompare(b[1]))
      select.replaceChildren(...countries.map(([code, name]) => new Option(name, code)))
      if (Object.hasOwn(data.shipping, country)) {
        select.value = country
      }
      catalog = data
      render()
    }
    catch {
      if (current === revision) {
        catalog = undefined
        status.textContent = 'Could not load checkout catalog.'
      }
    }
  }
  select.addEventListener('change', render)
  preview.querySelector('button').addEventListener('click', refresh)
  void refresh()
}
