const test = require('node:test');
const assert = require('node:assert/strict');
const { calculateGpa, getGradeInfo } = require('../lib/calculator');

test('Typical input 1: mixed high grades (A, B+, A-)', () => {
  // (4.0 * 5 + 3.33 * 5 + 3.67 * 3) / 13 = (20 + 16.65 + 11.01) / 13 = 47.66 / 13 = 3.666 -> 3.67
  const result = calculateGpa([
    { name: 'Web Technologies 2', credits: 5, percentage: 96 },
    { name: 'Algorithms', credits: 5, percentage: 87 },
    { name: 'Kazakh Language', credits: 3, percentage: 91 }
  ]);

  assert.equal(result.totalCredits, 13);
  assert.equal(result.gpa, 3.67);
  assert.equal(result.standing, 'Dean’s List (High Standing)');
  assert.equal(result.courses[0].letter, 'A');
  assert.equal(result.courses[1].letter, 'B+');
  assert.equal(result.courses[2].letter, 'A-');
});

test('Typical input 2: average grades (C+, B-, C)', () => {
  // (2.33 * 4 + 2.67 * 4 + 2.0 * 2) / 10 = (9.32 + 10.68 + 4.0) / 10 = 24 / 10 = 2.4
  const result = calculateGpa([
    { name: 'Computer Architecture', credits: 4, percentage: 72 },
    { name: 'Computational Math', credits: 4, percentage: 76 },
    { name: 'Physical Education', credits: 2, percentage: 68 }
  ]);

  assert.equal(result.totalCredits, 10);
  assert.equal(result.gpa, 2.4);
  assert.equal(result.standing, 'Good Standing');
});

test('Boundary values: exact 95 (A), 94 (A-), 50 (D), 49 (FX), 25 (FX), 24 (F)', () => {
  assert.deepEqual(getGradeInfo(95), { letter: 'A', points: 4.0 });
  assert.deepEqual(getGradeInfo(94), { letter: 'A-', points: 3.67 });
  assert.deepEqual(getGradeInfo(50), { letter: 'D', points: 1.0 });
  assert.deepEqual(getGradeInfo(49), { letter: 'FX', points: 0.0 });
  assert.deepEqual(getGradeInfo(25), { letter: 'FX', points: 0.0 });
  assert.deepEqual(getGradeInfo(24), { letter: 'F', points: 0.0 });
});

test('Boundary value: exact 2.0 GPA for Good Standing vs 1.99 Academic Warning', () => {
  const exactTwo = calculateGpa([{ name: 'Course 1', credits: 5, percentage: 65 }]);
  assert.equal(exactTwo.gpa, 2.0);
  assert.equal(exactTwo.standing, 'Good Standing');

  const belowTwo = calculateGpa([{ name: 'Course 2', credits: 5, percentage: 62 }]);
  assert.equal(belowTwo.gpa, 1.67);
  assert.equal(belowTwo.standing, 'Academic Warning');
});

test('Category test: Academic Warning (1.0 <= GPA < 2.0)', () => {
  const result = calculateGpa([
    { name: 'Course A', credits: 5, percentage: 56 }, // D+ (1.33)
    { name: 'Course B', credits: 5, percentage: 52 }  // D (1.0)
  ]);

  assert.equal(result.gpa, 1.17);
  assert.equal(result.standing, 'Academic Warning');
});

test('Category test: Academic Probation (GPA < 1.0)', () => {
  const result = calculateGpa([
    { name: 'Course A', credits: 5, percentage: 40 }, // FX (0.0)
    { name: 'Course B', credits: 5, percentage: 15 }  // F (0.0)
  ]);

  assert.equal(result.gpa, 0);
  assert.equal(result.standing, 'Academic Probation');
});