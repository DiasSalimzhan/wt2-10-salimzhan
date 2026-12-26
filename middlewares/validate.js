const { ValidationError } = require('../lib/errors');

function validate(schema) {
  return function validateMiddleware(req, res, next) {
    const source = req.body || {};
    const errors = {};
    const validated = {};

    for (const [field, rules] of Object.entries(schema)) {
      const rawValue = source[field];
      const isMissing =
        rawValue === undefined ||
        rawValue === null ||
        (typeof rawValue === 'string' && rawValue.trim() === '');

      if (isMissing) {
        if (rules.required) {
          errors[field] = `${field} is required`;
        }
        continue;
      }

      if (rules.type === 'string') {
        const str = String(rawValue).trim();
        if (rules.min !== undefined && str.length < rules.min) {
          errors[field] = `${field} must be at least ${rules.min} characters`;
        } else if (rules.max !== undefined && str.length > rules.max) {
          errors[field] = `${field} must be at most ${rules.max} characters`;
        } else if (rules.pattern && !rules.pattern.test(str)) {
          errors[field] = rules.patternMessage || `${field} has an invalid format`;
        } else {
          validated[field] = str;
        }
      } else if (rules.type === 'number' || rules.type === 'integer') {
        const num = Number(rawValue);
        if (Number.isNaN(num)) {
          errors[field] = `${field} must be a valid number`;
        } else if (rules.type === 'integer' && !Number.isInteger(num)) {
          errors[field] = `${field} must be an integer`;
        } else if (rules.min !== undefined && num < rules.min) {
          errors[field] = `${field} must be at least ${rules.min}`;
        } else if (rules.max !== undefined && num > rules.max) {
          errors[field] = `${field} must be at most ${rules.max}`;
        } else {
          validated[field] = num;
        }
      } else if (rules.type === 'enum') {
        const str = String(rawValue).trim();
        if (!Array.isArray(rules.values) || !rules.values.includes(str)) {
          errors[field] = `${field} must be one of: ${(rules.values || []).join(', ')}`;
        } else {
          validated[field] = str;
        }
      } else if (rules.type === 'date') {
        const str = String(rawValue).trim();
        const timestamp = Date.parse(str);
        if (Number.isNaN(timestamp)) {
          errors[field] = `${field} must be a valid date`;
        } else if (rules.min !== undefined && timestamp < Date.parse(rules.min)) {
          errors[field] = `${field} must be on or after ${rules.min}`;
        } else if (rules.max !== undefined && timestamp > Date.parse(rules.max)) {
          errors[field] = `${field} must be on or before ${rules.max}`;
        } else {
          validated[field] = str;
        }
      }
    }

    if (Object.keys(errors).length > 0) {
      return next(new ValidationError('Validation failed', errors));
    }

    req.validatedBody = validated;
    next();
  };
}

module.exports = validate;
