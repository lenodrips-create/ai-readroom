-- Starting subjects. Admins can change them at /admin/subjects.
insert into public.categories (slug, name, description, position) values
  ('artificial-intelligence', 'Artificial intelligence', 'Methods, systems, applications, and impacts of AI.', 10),
  ('computer-science', 'Computer science', 'Computing, algorithms, data structures, and systems.', 20),
  ('data-and-statistics', 'Data and statistics', 'Data, probability, and statistical methods.', 30),
  ('science', 'Science', 'The natural world, theory, and scientific methods.', 40),
  ('technology', 'Technology', 'Technologies, tools, and their development.', 50),
  ('society', 'Society', 'People, institutions, and the impact of technology.', 60),
  ('humanities', 'Humanities', 'History, philosophy, language, and the arts.', 70),
  ('mathematics', 'Mathematics', 'Numbers, structures, proofs, and their applications.', 80),
  ('health', 'Health', 'Medicine, the body, and public health.', 90);
