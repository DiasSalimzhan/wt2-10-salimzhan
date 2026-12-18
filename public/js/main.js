document.addEventListener('DOMContentLoaded', () => {
  // Confirm before deleting a course
  document.querySelectorAll('form[data-confirm]').forEach((form) => {
    form.addEventListener('submit', (event) => {
      const message = form.getAttribute('data-confirm') || 'Are you sure?';
      if (!window.confirm(message)) {
        event.preventDefault();
      }
    });
  });

  // Dynamic course rows for the GPA calculator
  const container = document.getElementById('courses-container');
  const addBtn = document.getElementById('add-course-btn');

  if (container && addBtn) {
    let rowCounter = container.querySelectorAll('.course-row').length;

    container.addEventListener('click', (event) => {
      if (event.target.classList.contains('remove-row-btn')) {
        const rows = container.querySelectorAll('.course-row');
        if (rows.length > 1) {
          event.target.closest('.course-row').remove();
        }
      }
    });

    addBtn.addEventListener('click', () => {
      rowCounter += 1;
      const row = document.createElement('div');
      row.className = 'course-row';
      row.innerHTML = `
        <div class="field">
          <label for="courseName-${rowCounter}">Course Title</label>
          <input id="courseName-${rowCounter}" name="courseName" type="text" required minlength="2" maxlength="80" placeholder="Course name">
        </div>
        <div class="field">
          <label for="credits-${rowCounter}">Credits (1–10)</label>
          <input id="credits-${rowCounter}" name="credits" type="number" required min="1" max="10" step="1" value="5">
        </div>
        <div class="field">
          <label for="percentage-${rowCounter}">Percentage (0–100)</label>
          <input id="percentage-${rowCounter}" name="percentage" type="number" required min="0" max="100" step="0.01" placeholder="85">
        </div>
        <button type="button" class="btn btn-danger remove-row-btn" aria-label="Remove course">&times;</button>
      `;
      container.appendChild(row);
    });
  }
});
