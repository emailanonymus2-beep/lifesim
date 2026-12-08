const M = ['Дима', 'Саша', 'Миша', 'Артём', 'Кирилл', 'Егор', 'Влад', 'Костя', 'Илья', 'Паша', 'Денис', 'Рома', 'Женя', 'Олег', 'Стас', 'Гоша', 'Тимур', 'Лёша', 'Макс', 'Виталик'];
const F = ['Аня', 'Маша', 'Катя', 'Лиза', 'Даша', 'Оля', 'Настя', 'Вика', 'Юля', 'Света', 'Полина', 'Алина', 'Соня', 'Таня', 'Ира', 'Лена', 'Кристина', 'Вера', 'Нина', 'Зоя'];

export function pickName(gender: 'm' | 'f', used: Set<string>, rng = Math.random): string {
  const pool = (gender === 'f' ? F : M).filter((n) => !used.has(n));
  const list = pool.length ? pool : gender === 'f' ? F : M;
  return list[Math.floor(rng() * list.length)];
}
