import type {
  CalendarEvent,
  CivicsOrReligionChoice,
  Grade,
  MathChapter,
  Note,
  Subject,
  Task,
} from '../types/gradebook';
import { addDaysIso, todayIso } from './calculations';

export interface DefaultSubjectBlueprint {
  name: string;
  description: string;
  color: string;
  countsTowardAverage: boolean;
  isMathematics: boolean;
}

export function getDefaultSubjectsBlueprint(
  civicsChoice: CivicsOrReligionChoice = 'Грађанско/верска настава'
): DefaultSubjectBlueprint[] {
  return [
    {
      name: 'Српски језик и књижевност',
      description: 'Књижевност, језичка култура, граматика и писмени задаци.',
      color: '#B84A4A',
      countsTowardAverage: true,
      isMathematics: false,
    },
    {
      name: 'Страни језик',
      description: 'Енглески језик — конверзација, граматика и стручни текстови.',
      color: '#5B8DEF',
      countsTowardAverage: true,
      isMathematics: false,
    },
    {
      name: 'Физичко васпитање',
      description: 'Спортске активности, моторичка спремност и тимске игре.',
      color: '#55B987',
      countsTowardAverage: true,
      isMathematics: false,
    },
    {
      name: 'Математика',
      description: 'Редовна настава и изборни програм (поглавља и задаци).',
      color: '#E3B45C',
      countsTowardAverage: true,
      isMathematics: true,
    },
    {
      name: 'Социологија са правима грађана',
      description: 'Друштвене појаве, установе, људска и грађанска права.',
      color: '#9D7CD8',
      countsTowardAverage: true,
      isMathematics: false,
    },
    {
      name: 'Програмирање',
      description: 'Алгоритми, структуре података и објектно-оријентисано програмирање.',
      color: '#4FB3BF',
      countsTowardAverage: true,
      isMathematics: false,
    },
    {
      name: 'Базе података',
      description: 'Релациони модел, SQL упити, нормализација и пројектовање база.',
      color: '#D97757',
      countsTowardAverage: true,
      isMathematics: false,
    },
    {
      name: 'Рачунарске мреже и интернет сервиси',
      description: 'TCP/IP, рутирање, DNS, HTTP и мрежна безбедност.',
      color: '#6E88A8',
      countsTowardAverage: true,
      isMathematics: false,
    },
    {
      name: 'Веб програмирање',
      description: 'HTML, CSS, TypeScript, React и развој веб апликација.',
      color: '#7A9A65',
      countsTowardAverage: true,
      isMathematics: false,
    },
    {
      name: 'Предузетништво',
      description: 'Пословни планови, стартапи и основе финансија.',
      color: '#C46D9E',
      countsTowardAverage: true,
      isMathematics: false,
    },
    {
      name: 'Развој софтверских пројеката',
      description: 'Агилне методологије, Git, архитектура и тимски рад.',
      color: '#5B6AD0',
      countsTowardAverage: true,
      isMathematics: false,
    },
    {
      name: 'Тестирање софтвера',
      description: 'Јединични, интеграциони тестови и обезбеђивање квалитета.',
      color: '#3B9B72',
      countsTowardAverage: true,
      isMathematics: false,
    },
    {
      name: civicsChoice,
      description: 'Изборни предмет — по правилу не улази у нумерички општи просек.',
      color: '#6F7480',
      countsTowardAverage: false,
      isMathematics: false,
    },
  ];
}

export function buildSamplePayload(
  userId: string,
  subjects: Subject[]
): {
  chapters: Omit<MathChapter, 'createdAt' | 'updatedAt'>[];
  grades: Omit<Grade, 'createdAt' | 'updatedAt'>[];
  tasks: Omit<Task, 'createdAt' | 'updatedAt'>[];
  notes: Omit<Note, 'createdAt' | 'updatedAt'>[];
  events: Omit<CalendarEvent, 'createdAt' | 'updatedAt'>[];
} {
  const today = todayIso();
  const findSub = (keyword: string) =>
    subjects.find((s) => s.name.toLowerCase().includes(keyword.toLowerCase()))?.id ??
    subjects[0]?.id ??
    '';

  const mathId = subjects.find((s) => s.isMathematics)?.id ?? findSub('математика');
  const progId = findSub('програмирање');
  const srpId = findSub('српски');
  const dbId = findSub('базе');
  const webId = findSub('веб');
  const netId = findSub('мреже');
  const engId = findSub('страни');

  const ch1 = `sample_ch_1_${Date.now()}`;
  const ch2 = `sample_ch_2_${Date.now()}`;

  const chapters: Omit<MathChapter, 'createdAt' | 'updatedAt'>[] = mathId
    ? [
        {
          id: ch1,
          userId,
          subjectId: mathId,
          name: 'Комбинаторика и вероватноћа',
          notes: 'Пермутације, варијације, комбинације и биномна формула.',
          progress: 80,
          completed: false,
          order: 0,
          isSample: true,
        },
        {
          id: ch2,
          userId,
          subjectId: mathId,
          name: 'Математичка индукција и низови',
          notes: 'Доказивање неједнакости и рекурентни низови.',
          progress: 45,
          completed: false,
          order: 1,
          isSample: true,
        },
      ]
    : [];

  const grades: Omit<Grade, 'createdAt' | 'updatedAt'>[] = [
    {
      id: `sample_g1_${Date.now()}`,
      userId,
      subjectId: progId,
      chapterId: null,
      programType: 'regular',
      value: 5,
      date: addDaysIso(today, -28),
      type: 'Практичан рад',
      description: 'Имплементација стабла претраге и рекурзије',
      teacherComment: 'Одлично структуриран код и јасна анализа сложености.',
      isSample: true,
    },
    {
      id: `sample_g2_${Date.now()}`,
      userId,
      subjectId: mathId,
      chapterId: null,
      programType: 'regular',
      value: 4,
      date: addDaysIso(today, -21),
      type: 'Контролни задатак',
      description: 'Тригонометријске једначине и неједначине',
      teacherComment: 'Мањи превид у знаку код последњег задатка.',
      isSample: true,
    },
    {
      id: `sample_g3_${Date.now()}`,
      userId,
      subjectId: mathId,
      chapterId: ch1,
      programType: 'elective',
      value: 5,
      date: addDaysIso(today, -15),
      type: 'Тест',
      description: 'Изборни програм: Комбинаторика',
      teacherComment: 'Сви задаци тачно решени.',
      isSample: true,
    },
    {
      id: `sample_g4_${Date.now()}`,
      userId,
      subjectId: srpId,
      chapterId: null,
      programType: 'regular',
      value: 5,
      date: addDaysIso(today, -12),
      type: 'Усмено одговарање',
      description: 'Анализа романа и књижевни стил реализма',
      teacherComment: 'Сигурно и аргументовано излагање.',
      isSample: true,
    },
    {
      id: `sample_g5_${Date.now()}`,
      userId,
      subjectId: dbId,
      chapterId: null,
      programType: 'regular',
      value: 5,
      date: addDaysIso(today, -7),
      type: 'Пројекат',
      description: 'ER дијаграм и нормализација до 3NF',
      teacherComment: '',
      isSample: true,
    },
    {
      id: `sample_g6_${Date.now()}`,
      userId,
      subjectId: webId,
      chapterId: null,
      programType: 'regular',
      value: 5,
      date: addDaysIso(today, -3),
      type: 'Практичан рад',
      description: 'Респонзивни интерфејс и управљање стањем',
      teacherComment: 'Веома чист интерфејс и добра организација компоненти.',
      isSample: true,
    },
    {
      id: `sample_g7_${Date.now()}`,
      userId,
      subjectId: netId,
      chapterId: null,
      programType: 'regular',
      value: 4,
      date: addDaysIso(today, -2),
      type: 'Тест',
      description: 'Подмрежавање (Subnetting IPv4)',
      teacherComment: '',
      isSample: true,
    },
  ];

  const tasks: Omit<Task, 'createdAt' | 'updatedAt'>[] = [
    {
      id: `sample_t1_${Date.now()}`,
      userId,
      subjectId: mathId,
      title: 'Контролни задатак — Логаритми и експоненцијалне функције',
      category: 'Контролни',
      description: 'Поновити збирку страна 112–134 и проверити све задатке са променом базе.',
      deadline: addDaysIso(today, 2),
      priority: 'Хитан',
      status: 'У току',
      isSample: true,
    },
    {
      id: `sample_t2_${Date.now()}`,
      userId,
      subjectId: dbId,
      title: 'SQL упити са JOIN и агрегатним функцијама',
      category: 'Домаћи задатак',
      description: 'Решити 8 задатака из радне свеске и послати .sql фајл.',
      deadline: today,
      priority: 'Висок',
      status: 'Није започето',
      isSample: true,
    },
    {
      id: `sample_t3_${Date.now()}`,
      userId,
      subjectId: srpId,
      title: 'Припрема за писмени задатак',
      category: 'Писмени задатак',
      description: 'Написати тезе за есеј о српском модернизму.',
      deadline: addDaysIso(today, 5),
      priority: 'Средњи',
      status: 'Није започето',
      isSample: true,
    },
    {
      id: `sample_t4_${Date.now()}`,
      userId,
      subjectId: engId,
      title: 'Презентација о савременим технологијама',
      category: 'Презентација',
      description: 'Припремити 6 слајдова на енглеском језику.',
      deadline: addDaysIso(today, -1),
      priority: 'Висок',
      status: 'У току',
      isSample: true,
    },
    {
      id: `sample_t5_${Date.now()}`,
      userId,
      subjectId: progId,
      title: 'Збирка задатака: Графови и BFS',
      category: 'Практичан рад',
      description: 'Завршен програм за проналажење најкраћег пута.',
      deadline: addDaysIso(today, -3),
      priority: 'Средњи',
      status: 'Завршено',
      isSample: true,
    },
  ];

  const notes: Omit<Note, 'createdAt' | 'updatedAt'>[] = [
    {
      id: `sample_n1_${Date.now()}`,
      userId,
      subjectId: mathId,
      title: 'Подсетник за формуле — Логаритми',
      content:
        'log_a(x * y) = log_a(x) + log_a(y)\nlog_a(x / y) = log_a(x) - log_a(y)\nlog_a(x^k) = k * log_a(x)\nПромена базе: log_a(b) = log_c(b) / log_c(a)\nУвек проверити услов дефинисаности: аргумент > 0, база > 0 и база != 1.',
      pinned: true,
      isSample: true,
    },
    {
      id: `sample_n2_${Date.now()}`,
      userId,
      subjectId: dbId,
      title: 'Нормалне форме (1NF, 2NF, 3NF)',
      content:
        '1NF: Сви атрибути су атомични, без поновљених група.\n2NF: Испуњава 1NF + нема парцијалних зависности од сложеног кључа.\n3NF: Испуњава 2NF + нема транзитивних зависности између некључних атрибута.',
      pinned: false,
      isSample: true,
    },
  ];

  const events: Omit<CalendarEvent, 'createdAt' | 'updatedAt'>[] = [
    {
      id: `sample_e1_${Date.now()}`,
      userId,
      subjectId: webId,
      title: 'Одбрана мини веб пројекта',
      type: 'Пројекат',
      date: addDaysIso(today, 4),
      time: '10:30',
      description: 'Демонстрација апликације у кабинету 204.',
      isSample: true,
    },
    {
      id: `sample_e2_${Date.now()}`,
      userId,
      subjectId: srpId,
      title: 'Усмено одговарање — Лектира',
      type: 'Усмено одговарање',
      date: addDaysIso(today, 1),
      time: '08:00',
      description: 'Прва два часа.',
      isSample: true,
    },
  ];

  return { chapters, grades, tasks, notes, events };
}
