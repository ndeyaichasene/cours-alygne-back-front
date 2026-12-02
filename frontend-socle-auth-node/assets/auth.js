/* Interactions de la maquette : aucun appel à l'API et aucun stockage de mot de passe. */
(() => {
  'use strict'

  const form = document.querySelector('#auth-form')
  if (!form) return
  const isRegistration = form.dataset.mode === 'register'
  const fields = [...form.querySelectorAll('input')]
  const feedback = document.querySelector('#form-feedback')
  let submitted = false

  function checkField(input) {
    const value = input.value

    if (input.name === 'name') {
      const name = value.trim()
      if (name.length < 2) return 'Indiquez votre nom complet (2 caractères minimum).'
      if (name.length > 120) return 'Votre nom ne doit pas dépasser 120 caractères.'
    }

    if (input.name === 'email') {
      if (!value.trim()) return 'Indiquez votre adresse e-mail.'
      if (value.trim().length > 190) return 'Votre adresse e-mail est trop longue.'
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())) {
        return 'Saisissez une adresse e-mail valide, comme vous@exemple.com.'
      }
    }

    if (input.name === 'password') {
      if (!value) return 'Indiquez votre mot de passe.'
      if (value.length > 128 || new TextEncoder().encode(value).length > 72) {
        return 'Votre mot de passe dépasse la limite de 72 octets.'
      }
      if (isRegistration) {
        if (value.length < 8) return 'Utilisez au moins 8 caractères.'
        if (!/[A-Z]/.test(value)) return 'Ajoutez au moins une majuscule (A à Z).'
        if (!/[a-z]/.test(value)) return 'Ajoutez au moins une minuscule (a à z).'
        if (!/[0-9]/.test(value)) return 'Ajoutez au moins un chiffre.'
      }
    }

    if (input.name === 'password_confirmation') {
      if (!value) return 'Confirmez votre mot de passe.'
      if (value !== form.elements.password.value) return 'Les deux mots de passe ne correspondent pas.'
    }

    return ''
  }

  function showFieldError(input, message) {
    const error = document.getElementById(`${input.name}-error`)
    input.setAttribute('aria-invalid', String(Boolean(message)))
    error.textContent = message
    error.hidden = !message
  }

  fields.forEach(input => {
    input.addEventListener('blur', () => {
      if (input.value || submitted) showFieldError(input, checkField(input))
    })
    input.addEventListener('input', () => {
      feedback.hidden = true
      if (submitted || input.getAttribute('aria-invalid') === 'true') {
        showFieldError(input, checkField(input))
      }
      if (isRegistration && input.name === 'password') {
        updatePasswordRules(input.value)
        const confirmation = form.elements.password_confirmation
        if (confirmation.value) showFieldError(confirmation, checkField(confirmation))
      }
    })
  })

  function updatePasswordRules(value) {
    const checks = {
      length: value.length >= 8,
      upper: /[A-Z]/.test(value),
      lower: /[a-z]/.test(value),
      number: /[0-9]/.test(value),
    }
    for (const [rule, met] of Object.entries(checks)) {
      document.querySelector(`[data-rule="${rule}"]`).classList.toggle('is-met', met)
    }
  }

  document.querySelectorAll('[data-toggle-password]').forEach(button => {
    button.addEventListener('click', () => {
      const input = document.getElementById(button.dataset.togglePassword)
      const visible = input.type === 'password'
      input.type = visible ? 'text' : 'password'
      button.setAttribute('aria-pressed', String(visible))
      const label = input.name === 'password_confirmation' ? 'la confirmation du mot de passe' : 'le mot de passe'
      button.setAttribute('aria-label', `${visible ? 'Masquer' : 'Afficher'} ${label}`)
      button.querySelector('[data-eye-open]').toggleAttribute('hidden', visible)
      button.querySelector('[data-eye-closed]').toggleAttribute('hidden', !visible)
    })
  })

  form.addEventListener('submit', event => {
    event.preventDefault()
    submitted = true
    let firstInvalid = null

    fields.forEach(input => {
      const message = checkField(input)
      showFieldError(input, message)
      if (message && !firstInvalid) firstInvalid = input
    })

    if (firstInvalid) {
      feedback.hidden = true
      firstInvalid.focus()
      return
    }

    form.elements.email.value = form.elements.email.value.trim().toLowerCase()
    if (isRegistration) form.elements.name.value = form.elements.name.value.trim()
    feedback.textContent = isRegistration
      ? 'Formulaire valide. Vous êtes dans une maquette : aucun compte n’a été créé.'
      : 'Formulaire valide. Vous êtes dans une maquette : aucune connexion au serveur n’a été effectuée.'
    feedback.hidden = false
  })

  const dialog = document.querySelector('#recovery-dialog')
  if (dialog) {
    document.querySelector('[data-open-recovery]').addEventListener('click', () => {
      document.querySelector('#recovery-email').value = form.elements.email.value
      dialog.showModal()
    })
    document.querySelector('[data-close-recovery]').addEventListener('click', () => dialog.close())
    dialog.addEventListener('click', event => {
      if (event.target !== dialog) return
      const bounds = dialog.getBoundingClientRect()
      if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close()
    })
    document.querySelector('#recovery-form').addEventListener('submit', event => {
      event.preventDefault()
      const input = document.querySelector('#recovery-email')
      const error = document.querySelector('#recovery-error')
      const result = document.querySelector('#recovery-feedback')
      const valid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.value.trim()) && input.value.trim().length <= 190
      error.textContent = valid ? '' : 'Indiquez une adresse e-mail valide.'
      error.hidden = valid
      input.setAttribute('aria-invalid', String(!valid))
      result.hidden = !valid
      if (valid) result.textContent = 'Adresse valide. Aucun e-mail n’a été envoyé dans cette maquette.'
      else input.focus()
    })
  }
})()
