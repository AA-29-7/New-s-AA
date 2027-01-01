const euro = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 })
export const euros = (v: number) => euro.format(v)
export const pourcent = (v: number, decimales = 1) => `${(v * 100).toLocaleString('fr-FR', { maximumFractionDigits: decimales })} %`
export const dateLongue = (iso: string) =>
  new Date(`${iso}T12:00:00`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })
