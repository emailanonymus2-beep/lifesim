import type { ImageProvider, TextProvider } from './types';

/** Без ИИ: короткий текст + служебный блок, чтобы проверять разбор */
export const mockText: TextProvider = {
  id: 'mock',
  async generate(r) {
    if (r.prompt.includes('ВЫБОР ИГРОКА')) {
      return '[mock] Ты сделал выбор, и мир чуть сдвинулся.\n\nПРОШЛО: 2 дня\nЗАПОМНИТЬ: mock-запись о выборе\nЭФФЕКТ: счастье +2';
    }
    if (r.prompt.includes('Сожми всё')) return '[mock] Краткий рассказ о жизни героя, где было много всего.';
    if (r.prompt.startsWith('Переведи')) return 'freckles';
    return 'ПРОШЛО: 3 месяца\n[mock] Прошло время, ты подрос.\n\n[mock] Что-то случилось.\nВАРИАНТ: Сделать одно\nВАРИАНТ: Сделать другое\nКАРТИНКА: the main character in a quiet room, soft light.';
  },
};
export const mockImage: ImageProvider = {
  id: 'mock',
  async generate() {
    return 'data:image/svg+xml;utf8,' + encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" width="768" height="512"><rect width="100%" height="100%" fill="#222"/><text x="50%" y="50%" fill="#777" text-anchor="middle">mock scene</text></svg>');
  },
};
