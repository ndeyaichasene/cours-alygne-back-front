import { z } from 'zod';

export function utf8ByteLength(value) {
  return new TextEncoder().encode(value).length;
}

export function normalizeEmail(value) {
  return value.trim().toLowerCase();
}

function parseFirstError(schema, value) {
  const result = schema.safeParse(value);
  return result.success ? '' : result.error.issues[0].message;
}

const nameSchema = z
  .string()
  .trim()
  .min(2, 'Indiquez votre nom complet (2 caractères minimum).')
  .max(120, 'Votre nom ne doit pas dépasser 120 caractères.');

const emailSchema = z
  .string()
  .trim()
  .min(1, 'Indiquez votre adresse e-mail.')
  .max(190, 'Votre adresse e-mail est trop longue.')
  .email('Saisissez une adresse e-mail valide, comme vous@exemple.com.');

const basePasswordSchema = z
  .string()
  .min(1, 'Indiquez votre mot de passe.')
  .refine(
    (value) => value.length <= 128 && utf8ByteLength(value) <= 72,
    'Votre mot de passe dépasse la limite de 72 octets.'
  );

const registrationPasswordSchema = basePasswordSchema
  .min(8, 'Utilisez au moins 8 caractères.')
  .regex(/[A-Z]/, 'Ajoutez au moins une majuscule (A à Z).')
  .regex(/[a-z]/, 'Ajoutez au moins une minuscule (a à z).')
  .regex(/[0-9]/, 'Ajoutez au moins un chiffre.');

export function validateName(value) {
  return parseFirstError(nameSchema, value);
}

export function validateEmail(value) {
  return parseFirstError(emailSchema, value);
}

export function validatePassword(value, { isRegistration = false } = {}) {
  const schema = isRegistration ? registrationPasswordSchema : basePasswordSchema;
  return parseFirstError(schema, value);
}

export function validatePasswordConfirmation(value, password) {
  const schema = z
    .string()
    .min(1, 'Confirmez votre mot de passe.')
    .refine((val) => val === password, 'Les deux mots de passe ne correspondent pas.');

  return parseFirstError(schema, value);
}

export function getPasswordRuleChecks(value) {
  return {
    length: z.string().min(8).safeParse(value).success,
    upper: /[A-Z]/.test(value),
    lower: /[a-z]/.test(value),
    number: /[0-9]/.test(value),
  };
}
