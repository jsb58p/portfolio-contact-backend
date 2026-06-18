import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import { Resend } from 'resend'

const app = express()
const resend = new Resend(process.env.RESEND_API_KEY)

// Only allow requests from your deployed frontend (set this in Render's
// environment variables, e.g. https://yourusername.github.io or your
// custom domain). Defaults to '*' for local testing only.
const allowedOrigin = process.env.ALLOWED_ORIGIN || '*'
app.use(cors({ origin: allowedOrigin }))
app.use(express.json())

// Removes line breaks from user input before it is placed into an email
// header (the subject line), preventing header injection attacks.
function sanitizeHeaderValue(value) {
  return String(value).replace(/[\r\n]/g, ' ').slice(0, 200)
}

app.post('/api/contact', async (req, res) => {
  const { name, email, message } = req.body || {}

  if (!name || !email || !message) {
    return res.status(400).json({ error: 'Name, email, and message are all required.' })
  }

  try {
    const { data, error } = await resend.emails.send({
      from: 'Portfolio Contact Form <onboarding@resend.dev>',
      to: process.env.CONTACT_RECEIVING_EMAIL,
      replyTo: email,
      subject: `New portfolio message from ${sanitizeHeaderValue(name)}`,
      text: `Name: ${name}\nEmail: ${email}\n\nMessage:\n${message}`,
    })

    if (error) {
      console.error('Resend error:', error)
      return res.status(502).json({ error: 'The email failed to send.' })
    }

    return res.status(200).json({ success: true, id: data.id })
  } catch (err) {
    console.error('Server error:', err)
    return res.status(500).json({ error: 'Server error.' })
  }
})

app.get('/', (req, res) => {
  res.send('Portfolio contact form backend is running.')
})

const PORT = process.env.PORT || 3001
app.listen(PORT, () => {
  console.log(`Server listening on port ${PORT}`)
})
