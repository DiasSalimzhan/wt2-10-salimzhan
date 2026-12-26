const pool = require('../db/pool');

const SORT_WHITELIST = {
  id: 'id',
  code: 'code',
  title: 'title',
  credits: 'credits',
  trimester: 'trimester',
  created_at: 'created_at',
};

async function findAll({ q, language, sort = 'id', order = 'asc', page = 1, limit = 10 }) {
  const safeLimit = Math.min(Math.max(parseInt(limit, 10) || 10, 1), 50);
  const safePage = Math.max(parseInt(page, 10) || 1, 1);
  const offset = (safePage - 1) * safeLimit;
  const sortCol = SORT_WHITELIST[sort] || 'id';
  const sortOrder = String(order).toLowerCase() === 'desc' ? 'DESC' : 'ASC';

  const conditions = [];
  const params = [];

  if (q) {
    params.push(`%${q}%`);
    conditions.push(`(title ILIKE $${params.length} OR code ILIKE $${params.length})`);
  }
  if (language) {
    params.push(language);
    conditions.push(`language = $${params.length}`);
  }

  const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

  const countRes = await pool.query(`SELECT COUNT(*)::int AS total FROM courses ${whereClause}`, params);
  const total = countRes.rows[0].total;

  params.push(safeLimit, offset);
  const dataRes = await pool.query(
    `SELECT * FROM courses ${whereClause} ORDER BY ${sortCol} ${sortOrder} LIMIT $${params.length - 1} OFFSET $${params.length}`,
    params
  );

  return {
    data: dataRes.rows,
    meta: { page: safePage, limit: safeLimit, total },
  };
}

async function findByIdWithEnrollments(id) {
  const res = await pool.query(
    `SELECT c.*,
            COALESCE(
              json_agg(
                json_build_object(
                  'enrollment_id', e.id,
                  'student_id', s.id,
                  'student_code', s.student_code,
                  'full_name', s.full_name,
                  'grade_percent', e.grade_percent,
                  'status', e.status
                )
              ) FILTER (WHERE e.id IS NOT NULL),
              '[]'
            ) AS enrollments
     FROM courses c
     LEFT JOIN enrollments e ON e.course_id = c.id
     LEFT JOIN students s ON s.id = e.student_id
     WHERE c.id = $1
     GROUP BY c.id`,
    [id]
  );
  return res.rows[0] || null;
}

async function create(course) {
  const res = await pool.query(
    `INSERT INTO courses (code, title, credits, trimester, language, capacity, topic, recommended_book)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
     RETURNING *`,
    [
      course.code,
      course.title,
      course.credits,
      course.trimester,
      course.language,
      course.capacity,
      course.topic || 'computer science',
      course.recommended_book || null,
    ]
  );
  return res.rows[0];
}

async function update(id, course) {
  const res = await pool.query(
    `UPDATE courses
     SET code = $1, title = $2, credits = $3, trimester = $4, language = $5, capacity = $6, topic = $7, recommended_book = $8
     WHERE id = $9
     RETURNING *`,
    [
      course.code,
      course.title,
      course.credits,
      course.trimester,
      course.language,
      course.capacity,
      course.topic || 'computer science',
      course.recommended_book || null,
      id,
    ]
  );
  return res.rows[0] || null;
}

async function remove(id) {
  const res = await pool.query('DELETE FROM courses WHERE id = $1 RETURNING id', [id]);
  return res.rowCount > 0;
}

async function findEnrollmentsByCourse(courseId) {
  const res = await pool.query(
    `SELECT e.id, e.student_id, s.student_code, s.full_name, e.grade_percent, e.status, e.created_at
     FROM enrollments e
     JOIN students s ON s.id = e.student_id
     WHERE e.course_id = $1
     ORDER BY e.created_at DESC`,
    [courseId]
  );
  return res.rows;
}

// TRANSACTION: Check capacity with FOR UPDATE lock, then insert enrollment
async function enrollStudentTx(courseId, { student_id, grade_percent = null, status = 'enrolled' }) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const courseRes = await client.query(
      'SELECT id, capacity FROM courses WHERE id = $1 FOR UPDATE',
      [courseId]
    );
    if (courseRes.rowCount === 0) {
      const err = new Error('Course not found');
      err.status = 404;
      throw err;
    }

    const countRes = await client.query(
      `SELECT COUNT(*)::int AS cnt FROM enrollments WHERE course_id = $1 AND status <> 'dropped'`,
      [courseId]
    );
    if (countRes.rows[0].cnt >= courseRes.rows[0].capacity) {
      const err = new Error('Course capacity is full');
      err.status = 409;
      throw err;
    }

    const insertRes = await client.query(
      `INSERT INTO enrollments (student_id, course_id, grade_percent, status)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [student_id, courseId, grade_percent, status]
    );

    await client.query('COMMIT');
    return insertRes.rows[0];
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

// REPORT: Enrollments count & average grade per course
async function getEnrollmentReport() {
  const res = await pool.query(
    `SELECT c.id,
            c.code,
            c.title,
            c.credits,
            COUNT(e.id)::int AS enrolled_count,
            ROUND(AVG(e.grade_percent)::numeric, 2) AS avg_grade
     FROM courses c
     LEFT JOIN enrollments e ON e.course_id = c.id
     GROUP BY c.id
     ORDER BY enrolled_count DESC, c.code ASC`
  );
  return res.rows;
}

module.exports = {
  findAll,
  findByIdWithEnrollments,
  create,
  update,
  remove,
  findEnrollmentsByCourse,
  enrollStudentTx,
  getEnrollmentReport,
};