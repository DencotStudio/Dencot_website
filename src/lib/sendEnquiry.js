import { brand } from '../data/content'

/**
 * Sends an enquiry to the business inbox via Web3Forms.
 * Create a free access key at https://web3forms.com using {brand.email}.
 */
export async function sendEnquiry(form) {
  const accessKey = import.meta.env.VITE_WEB3FORMS_ACCESS_KEY

  if (!accessKey) {
    throw new Error(
      'Email is not configured yet. Add VITE_WEB3FORMS_ACCESS_KEY to your .env file.',
    )
  }

  const payload = {
    access_key: accessKey,
    subject: `DENCOT enquiry from ${form.name}`,
    from_name: form.name,
    email: form.email,
    name: form.name,
    business: form.business,
    phone: form.phone,
    message: form.details,
    to: brand.email,
    replyto: form.email,
  }

  const res = await fetch('https://api.web3forms.com/submit', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify(payload),
  })

  const data = await res.json().catch(() => ({}))

  if (!res.ok || data.success === false) {
    throw new Error(data.message || 'Could not send enquiry. Please try again or WhatsApp us.')
  }

  return data
}
