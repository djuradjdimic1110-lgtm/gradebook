-- ============================================================================
-- GradeBook — Каталог предмета за основне и средње школе у Републици Србији
-- Стандардни SQL (компатибилан са PostgreSQL / MySQL / SQLite уз минималне измене)
-- ============================================================================

CREATE TABLE IF NOT EXISTS school_types (
  id VARCHAR(32) PRIMARY KEY,
  name VARCHAR(100) NOT NULL
);

CREATE TABLE IF NOT EXISTS grade_levels (
  id VARCHAR(32) PRIMARY KEY,
  school_type_id VARCHAR(32) NOT NULL REFERENCES school_types(id),
  name VARCHAR(40) NOT NULL,
  sort_order INT NOT NULL
);

CREATE TABLE IF NOT EXISTS subjects_catalog (
  id VARCHAR(64) PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  category VARCHAR(64) NOT NULL,
  default_color VARCHAR(20) NOT NULL DEFAULT '#B84A4A',
  counts_toward_average BOOLEAN NOT NULL DEFAULT TRUE,
  is_mathematics BOOLEAN NOT NULL DEFAULT FALSE,
  description VARCHAR(500) NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS subject_grade_map (
  subject_id VARCHAR(64) NOT NULL REFERENCES subjects_catalog(id),
  grade_level_id VARCHAR(32) NOT NULL REFERENCES grade_levels(id),
  is_mandatory BOOLEAN NOT NULL DEFAULT TRUE,
  PRIMARY KEY (subject_id, grade_level_id)
);

-- Табеле за корисничке предмете и оцене са аутоматским прегледом просека
CREATE TABLE IF NOT EXISTS student_subjects (
  id VARCHAR(64) PRIMARY KEY,
  user_id VARCHAR(128) NOT NULL,
  name VARCHAR(120) NOT NULL,
  counts_toward_average BOOLEAN NOT NULL DEFAULT TRUE,
  current_average DECIMAL(4,2) DEFAULT NULL,
  grades_count INT NOT NULL DEFAULT 0,
  final_grade SMALLINT DEFAULT NULL CHECK (final_grade BETWEEN 1 AND 5)
);

CREATE TABLE IF NOT EXISTS student_grades (
  id VARCHAR(64) PRIMARY KEY,
  subject_id VARCHAR(64) NOT NULL REFERENCES student_subjects(id) ON DELETE CASCADE,
  user_id VARCHAR(128) NOT NULL,
  value SMALLINT NOT NULL CHECK (value BETWEEN 1 AND 5),
  grade_type VARCHAR(64) NOT NULL,
  grade_date DATE NOT NULL,
  description VARCHAR(300) NOT NULL DEFAULT ''
);

-- Аутоматски преглед просека унетих оцена по предмету
CREATE OR REPLACE VIEW v_subject_averages AS
SELECT
  s.id AS subject_id,
  s.user_id,
  s.name AS subject_name,
  COUNT(g.id) AS grades_count,
  ROUND(AVG(g.value)::numeric, 2) AS current_average,
  s.final_grade
FROM student_subjects s
LEFT JOIN student_grades g ON g.subject_id = s.id
GROUP BY s.id, s.user_id, s.name, s.final_grade;

-- ============================================================================
-- ПОЧЕТНИ ПОДАЦИ: Врсте школа и разреди
-- ============================================================================

INSERT INTO school_types (id, name) VALUES
  ('osnovna', 'Основна школа'),
  ('srednja', 'Средња школа')
ON CONFLICT (id) DO NOTHING;

INSERT INTO grade_levels (id, school_type_id, name, sort_order) VALUES
  ('os_1', 'osnovna', 'I разред', 1),
  ('os_2', 'osnovna', 'II разред', 2),
  ('os_3', 'osnovna', 'III разред', 3),
  ('os_4', 'osnovna', 'IV разред', 4),
  ('os_5', 'osnovna', 'V разред', 5),
  ('os_6', 'osnovna', 'VI разред', 6),
  ('os_7', 'osnovna', 'VII разред', 7),
  ('os_8', 'osnovna', 'VIII разред', 8),
  ('ss_1', 'srednja', 'I разред', 1),
  ('ss_2', 'srednja', 'II разред', 2),
  ('ss_3', 'srednja', 'III разред', 3),
  ('ss_4', 'srednja', 'IV разред', 4)
ON CONFLICT (id) DO NOTHING;

-- ============================================================================
-- ПРЕДМЕТИ ЗА ОСНОВНУ И СРЕДЊУ ШКОЛУ У СРБИЈИ
-- ============================================================================

INSERT INTO subjects_catalog (id, name, category, default_color, counts_toward_average, is_mathematics, description) VALUES
  -- Заједнички и основношколски предмети
  ('srpski', 'Српски језик и књижевност', 'Општеобразовни', '#B84A4A', TRUE, FALSE, 'Језик, књижевност, граматика и писмено изражавање.'),
  ('strani_1', 'Страни језик (Енглески)', 'Језици', '#5B8DEF', TRUE, FALSE, 'Први страни језик.'),
  ('strani_2', 'Други страни језик', 'Језици', '#4FB3BF', TRUE, FALSE, 'Немачки, француски, руски, шпански или италијански језик.'),
  ('matematika', 'Математика', 'Природне науке', '#E3B45C', TRUE, TRUE, 'Редовна настава и изборни програм.'),
  ('svet_oko_nas', 'Свет око нас', 'Разредна настава', '#55B987', TRUE, FALSE, 'Основе природе и друштва за I и II разред ОШ.'),
  ('priroda_drustvo', 'Природа и друштво', 'Разредна настава', '#55B987', TRUE, FALSE, 'Основе природних и друштвених наука за III и IV разред ОШ.'),
  ('likovno', 'Ликовна култура', 'Уметност', '#C46D9E', TRUE, FALSE, 'Ликовно стваралаштво и историја уметности.'),
  ('muzicko', 'Музичка култура', 'Уметност', '#9D7CD8', TRUE, FALSE, 'Певање, теорија музике и слушање музичких дела.'),
  ('fizicko', 'Физичко и здравствено васпитање', 'Физичко', '#55B987', TRUE, FALSE, 'Спортске активности, гимнастика и здравствене навике.'),
  ('digitalni_svet', 'Дигитални свет', 'Технологија', '#4FB3BF', TRUE, FALSE, 'Дигитална писменост и безбедност у нижим разредима ОШ.'),
  ('tehnika_tehnologija', 'Техника и технологија', 'Технологија', '#D97757', TRUE, FALSE, 'Техничко цртање, конструкције и технологије.'),
  ('informatika_racunarstvo', 'Информатика и рачунарство', 'Информатика', '#4FB3BF', TRUE, FALSE, 'Рачунарство, алгоритми и дигиталне вештине.'),
  ('biologija', 'Биологија', 'Природне науке', '#7A9A65', TRUE, FALSE, 'Живи свет, ћелија, екологија и хумана биологија.'),
  ('geografija', 'Географија', 'Друштвене науке', '#3B9B72', TRUE, FALSE, 'Физичка, друштвена и регионална географија.'),
  ('istorija', 'Историја', 'Друштвене науке', '#C88A36', TRUE, FALSE, 'Општа и национална историја.'),
  ('fizika', 'Физика', 'Природне науке', '#5B6AD0', TRUE, FALSE, 'Механика, термодинамика, електромагнетизам и оптика.'),
  ('hemija', 'Хемија', 'Природне науке', '#D97757', TRUE, FALSE, 'Општа, неорганска и органска хемија.'),
  ('gradjansko_verska', 'Грађанско васпитање / Верска настава', 'Обавезни изборни', '#6F7480', FALSE, FALSE, 'Обавезни изборни програм (не улази у општи просек).'),

  -- Средња школа (Гимназије и стручне школе)
  ('racunarstvo_inf', 'Рачунарство и информатика', 'Информатика', '#4FB3BF', TRUE, FALSE, 'Основе програмирања, података и алгоритама.'),
  ('latinski', 'Латински језик', 'Језици', '#9D7CD8', TRUE, FALSE, 'Основе латинске граматике, лексике и стручних термина.'),
  ('psihologija', 'Психологија', 'Друштвене науке', '#C46D9E', TRUE, FALSE, 'Психички процеси, личност и развојна психологија.'),
  ('sociologija', 'Социологија са правима грађана', 'Друштвене науке', '#9D7CD8', TRUE, FALSE, 'Друштвене појаве, установе и људска права.'),
  ('filozofija', 'Филозофија', 'Друштвене науке', '#6E88A8', TRUE, FALSE, 'Логика, етика и историја филозофије.'),
  ('ustav_prava', 'Устав и права грађана', 'Друштвене науке', '#6E88A8', TRUE, FALSE, 'Уставно уређење и правни систем.'),

  -- ИТ / Електротехнички смерови
  ('programiranje', 'Програмирање', 'ИТ струка', '#4FB3BF', TRUE, FALSE, 'Алгоритми, структуре података и ООП.'),
  ('baze_podataka', 'Базе података', 'ИТ струка', '#D97757', TRUE, FALSE, 'Релациони модел, SQL и пројектовање база.'),
  ('racunarske_mreze', 'Рачунарске мреже и интернет сервиси', 'ИТ струка', '#6E88A8', TRUE, FALSE, 'Мрежни протоколи, рутирање и сервиси.'),
  ('veb_programiranje', 'Веб програмирање', 'ИТ струка', '#7A9A65', TRUE, FALSE, 'Развој клијентских и серверских веб апликација.'),
  ('preduzetnistvo', 'Предузетништво', 'Економија', '#C46D9E', TRUE, FALSE, 'Пословни планови, маркетинг и финансије.'),
  ('razvoj_projekata', 'Развој софтверских пројеката', 'ИТ струка', '#5B6AD0', TRUE, FALSE, 'Тимски рад, Git и софтверско инжењерство.'),
  ('testiranje_softvera', 'Тестирање софтвера', 'ИТ струка', '#3B9B72', TRUE, FALSE, 'Обезбеђивање квалитета и аутоматизовани тестови.'),
  ('operativni_sistemi', 'Оперативни системи', 'ИТ струка', '#6E88A8', TRUE, FALSE, 'Архитектура ОС, процеси, меморија и Linux/Windows администрација.'),
  ('objektno_prog', 'Објектно оријентисано програмирање', 'ИТ струка', '#4FB3BF', TRUE, FALSE, 'Класе, наслеђивање, полиморфизам и обрасци.'),

  -- Економски, медицински и остали стручни предмети
  ('racunovodstvo', 'Рачуноводство', 'Економија', '#E3B45C', TRUE, FALSE, 'Финансијско и пословно књиговодство.'),
  ('poslovna_ekonomija', 'Пословна економија', 'Економија', '#C88A36', TRUE, FALSE, 'Организација и економика предузећа.'),
  ('anatomija', 'Анатомија и физиологија', 'Медицина', '#B84A4A', TRUE, FALSE, 'Грађа и функција људског организма.'),
  ('zdravstvena_nega', 'Здравствена нега', 'Медицина', '#55B987', TRUE, FALSE, 'Практична и теоријска здравствена нега.')
ON CONFLICT (id) DO NOTHING;
