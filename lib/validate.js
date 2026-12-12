function validateCoursesInput(raw) {
  const errors = {};
  const courses = [];

  // Поддержка формата из HTML-формы (courseName, credits, percentage как массивы или одиночные строки)
  // и формата из query-строки API (/api/calculate?name=...&credits=...&percentage=...)
  const rawNames = raw.courseName ?? raw.name;
  const rawCredits = raw.credits;
  const rawPercentages = raw.percentage;

  if (rawNames === undefined && rawCredits === undefined && rawPercentages === undefined) {
    errors.courses = 'At least one course is required';
    return { ok: false, values: { courses: [] }, errors };
  }

  const names = Array.isArray(rawNames) ? rawNames : [rawNames ?? ''];
  const creditsArr = Array.isArray(rawCredits) ? rawCredits : [rawCredits ?? ''];
  const percentagesArr = Array.isArray(rawPercentages) ? rawPercentages : [rawPercentages ?? ''];

  const count = Math.max(names.length, creditsArr.length, percentagesArr.length);

  if (count === 0 || count > 20) {
    errors.courses = 'Provide between 1 and 20 courses';
    return { ok: false, values: { courses: [] }, errors };
  }

  for (let i = 0; i < count; i++) {
    const idx = i + 1;
    const nameStr = String(names[i] ?? '').trim();
    const creditStr = String(creditsArr[i] ?? '').trim();
    const percentStr = String(percentagesArr[i] ?? '').trim();

    if (!nameStr || nameStr.length < 2 || nameStr.length > 80) {
      errors[`course_${idx}_name`] = `Course #${idx}: title must be 2–80 characters`;
    }

    if (creditStr === '' || Number.isNaN(Number(creditStr))) {
      errors[`course_${idx}_credits`] = `Course #${idx}: credits must be a number`;
    } else {
      const creditsNum = Number(creditStr);
      if (!Number.isInteger(creditsNum) || creditsNum < 1 || creditsNum > 10) {
        errors[`course_${idx}_credits`] = `Course #${idx}: credits must be an integer between 1 and 10`;
      }
    }

    if (percentStr === '' || Number.isNaN(Number(percentStr))) {
      errors[`course_${idx}_percentage`] = `Course #${idx}: percentage must be a number`;
    } else {
      const percentNum = Number(percentStr);
      if (percentNum < 0 || percentNum > 100) {
        errors[`course_${idx}_percentage`] = `Course #${idx}: percentage must be between 0 and 100`;
      }
    }

    courses.push({
      name: nameStr,
      credits: creditStr === '' ? '' : Number(creditStr),
      percentage: percentStr === '' ? '' : Number(percentStr)
    });
  }

  const ok = Object.keys(errors).length === 0;
  return { ok, values: { courses }, errors };
}

module.exports = { validateCoursesInput };