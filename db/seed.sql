INSERT INTO students (student_code, full_name, email, major, enrollment_year) VALUES
('254959', 'Dias Salimzhan', '254959@astanait.edu.kz', 'Software Engineering', 2025),
('254960', 'Maksat Niyazov', '254960@astanait.edu.kz', 'Software Engineering', 2025),
('254961', 'Amina Serik', '254961@astanait.edu.kz', 'Computer Science', 2025),
('254962', 'Alikhan Berik', '254962@astanait.edu.kz', 'Cybersecurity', 2025),
('254963', 'Madina Kazybek', '254963@astanait.edu.kz', 'Data Science', 2024),
('254964', 'Nurlan Tolegen', '254964@astanait.edu.kz', 'Software Engineering', 2025);

INSERT INTO courses (code, title, credits, trimester, language, capacity, topic) VALUES
('WT1208', 'Web Technologies 2 (Back End)', 5, 4, 'en', 30, 'javascript'),
('DB2104', 'Database Management Systems', 5, 3, 'en', 25, 'databases'),
('DAA310', 'Design and Analysis of Algorithms', 5, 4, 'en', 30, 'algorithms'),
('SE1101', 'Software Engineering Fundamentals', 4, 1, 'en', 40, 'software engineering'),
('OS2205', 'Operating Systems and Linux', 5, 3, 'ru', 25, 'linux'),
('CN2302', 'Computer Networks', 5, 4, 'en', 28, 'computer networks'),
('KAZ101', 'Kazakh Language (B1)', 3, 1, 'kz', 20, 'kazakhstan'),
('PY1402', 'Python for Data Science', 4, 2, 'en', 35, 'python'),
('JAVA21', 'Object-Oriented Programming (Java)', 5, 2, 'en', 30, 'java'),
('ML3401', 'Introduction to Machine Learning', 5, 5, 'en', 20, 'machine learning');

INSERT INTO enrollments (student_id, course_id, grade_percent, status) VALUES
(1, 1, 95, 'enrolled'),
(1, 2, 90, 'completed'),
(1, 3, 88, 'enrolled'),
(2, 1, 84, 'enrolled'),
(2, 2, 79, 'completed'),
(3, 1, 92, 'enrolled'),
(4, 4, 75, 'completed'),
(5, 8, 96, 'completed');