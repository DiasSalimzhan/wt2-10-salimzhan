function getGradeInfo(percentage) {
  if (percentage >= 95) return { letter: 'A', points: 4.0 };
  if (percentage >= 90) return { letter: 'A-', points: 3.67 };
  if (percentage >= 85) return { letter: 'B+', points: 3.33 };
  if (percentage >= 80) return { letter: 'B', points: 3.0 };
  if (percentage >= 75) return { letter: 'B-', points: 2.67 };
  if (percentage >= 70) return { letter: 'C+', points: 2.33 };
  if (percentage >= 65) return { letter: 'C', points: 2.0 };
  if (percentage >= 60) return { letter: 'C-', points: 1.67 };
  if (percentage >= 55) return { letter: 'D+', points: 1.33 };
  if (percentage >= 50) return { letter: 'D', points: 1.0 };
  if (percentage >= 25) return { letter: 'FX', points: 0.0 };
  return { letter: 'F', points: 0.0 };
}

function getStanding(gpa) {
  if (gpa >= 3.5) return 'Dean’s List (High Standing)';
  if (gpa >= 2.0) return 'Good Standing';
  if (gpa >= 1.0) return 'Academic Warning';
  return 'Academic Probation';
}

function calculateGpa(courses) {
  let totalCredits = 0;
  let totalWeightedPoints = 0;

  const evaluatedCourses = courses.map((course) => {
    const { letter, points } = getGradeInfo(course.percentage);
    const weightedPoints = points * course.credits;

    totalCredits += course.credits;
    totalWeightedPoints += weightedPoints;

    return {
      name: course.name,
      credits: course.credits,
      percentage: course.percentage,
      letter,
      points
    };
  });

  const rawGpa = totalCredits > 0 ? totalWeightedPoints / totalCredits : 0;
  const gpa = Number(rawGpa.toFixed(2));

  return {
    courses: evaluatedCourses,
    totalCredits,
    gpa,
    standing: getStanding(gpa)
  };
}

module.exports = { calculateGpa, getGradeInfo, getStanding };