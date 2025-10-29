import { useState } from 'react';

export default function usePasswordValidation(password) {
  const [errors, setErrors] = useState([]);

  // Validation rules
  const validate = () => {
    const newErrors = [];
    if (password.length < 4) {
      newErrors.push('Password should be at least 4 characters.');
    }
    if (!/[A-Z]/.test(password)) {
      newErrors.push('Password should have at least one capital letter.');
    }
    if (!/[!@#$%^&*(),.?":{}|<>]/.test(password)) {
      newErrors.push('Password should have at least one special character (!@#$%^&*(),.?":{}|<>).');
    }
    setErrors(newErrors);
    return newErrors.length === 0;
  };

  return { errors, validate };
}