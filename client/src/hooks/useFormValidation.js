import { useState, useCallback, useMemo } from "react";
import { reportFormSchema, validateField, validateForm } from "../utils/reportFormSchema";

const REQUIRED_FIELDS = ["title", "summary", "category"];
const CHAR_COUNT_FIELDS = {
  title: { max: 150, warn: 120 },
  summary: { max: 500, warn: 400 },
  seoTitle: { max: 70, warn: 55 },
  seoDesc: { max: 165, warn: 140 },
};

export default function useFormValidation(form) {
  const [touched, setTouched] = useState({});
  const fieldErrors = useMemo(() => {
    const errors = {};
    for (const field of REQUIRED_FIELDS) {
      if (!touched[field]) continue;
      const value = form[field] ?? "";
      if (value === "" || value === null || value === undefined) {
        errors[field] = "This field is required.";
        continue;
      }
      const err = validateField(reportFormSchema, field, value);
      if (err) errors[field] = err;
    }
    for (const field of Object.keys(CHAR_COUNT_FIELDS)) {
      if (!touched[field]) continue;
      if (field === "title" || field === "summary") continue;
      const err = validateField(reportFormSchema, field, form[field] ?? "");
      if (err) errors[field] = err;
    }
    return errors;
  }, [form, touched]);

  const submitErrors = useMemo(() => {
    const allTouched = {};
    for (const field of REQUIRED_FIELDS) allTouched[field] = true;
    for (const field of Object.keys(CHAR_COUNT_FIELDS)) allTouched[field] = true;
    return doValidate(form, allTouched);
  }, [form]);

  const blur = useCallback((field) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
  }, []);

  const touchAll = useCallback(() => {
    const all = {};
    for (const field of REQUIRED_FIELDS) all[field] = true;
    for (const field of Object.keys(CHAR_COUNT_FIELDS)) all[field] = true;
    setTouched(all);
  }, []);

  const charInfo = useCallback(
    (field) => {
      const config = CHAR_COUNT_FIELDS[field];
      if (!config) return null;
      const len = String(form[field] ?? "").length;
      return { len, max: config.max, warn: len >= config.warn };
    },
    [form]
  );

  return { fieldErrors, submitErrors, touched, blur, touchAll, charInfo };
}

function doValidate(form, activeFields) {
  const errors = {};
  for (const field of Object.keys(activeFields)) {
    const value = form[field] ?? "";
    if (value === "" || value === null || value === undefined) {
      errors[field] = "This field is required.";
      continue;
    }
    const err = validateField(reportFormSchema, field, value);
    if (err) errors[field] = err;
  }
  return errors;
}
