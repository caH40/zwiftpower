import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

import TablePrizes from '../../../../components/Tables/TablePrizes/TablePrizes';

// Мок-данные розыгрышей: заезд, этап серии, генеральная классификация.
const mockDraws = [
  {
    id: 'draw-event-1',
    imageUrl: '/images/background/1.jpg',
    name: 'Zwift Racing League — Round 1',
    sourceLabel: 'заезд',
    sourceUrl: '/race/results/5325771',
    prizeName: 'Джерси ZwiftPower',
    prizeUrl: 'https://example.com/prizes/jersey',
    prizeQuantity: 5,
    drawUrl: '/organizer/prizes/draw/draw-event-1',
  },
  {
    id: 'draw-stage-1',
    imageUrl: '/images/background/2.jpg',
    name: 'Тур де Цвифт — Этап 3',
    sourceLabel: 'этап',
    sourceUrl: '/series/tur-de-czwift/results/stage/3',
    prizeName: 'Бутылка ZwiftPower',
    prizeUrl: 'https://example.com/prizes/bottle',
    prizeQuantity: 3,
    drawUrl: '/organizer/prizes/draw/draw-stage-1',
  },
  {
    id: 'draw-gc-1',
    imageUrl: '/images/background/3.jpg',
    name: 'Тур де Цвифт — Генеральная классификация',
    sourceLabel: 'генерал',
    sourceUrl: '/series/tur-de-czwift/results',
    prizeName: 'Велошорты ZwiftPower',
    prizeUrl: 'https://example.com/prizes/shorts',
    prizeQuantity: 1,
    drawUrl: '/organizer/prizes/draw/draw-gc-1',
  },
];

/**
 * Страница со всеми призами, созданными Организатором.
 */
export default function OrganizerPrizesList() {
  const [draws, setDraws] = useState(mockDraws);

  const navigate = useNavigate();

  // Обработчик нажатия на иконку редактирования розыгрыша.
  const editDraw = () => {
    navigate('/organizer/prizes/edit');
  };

  // Обработчик нажатия на иконку удаления розыгрыша.
  const deleteDraw = (drawId, prizeName) => {
    const confirmed = window.confirm(
      `Вы действительно хотите удалить розыгрыш приза "${prizeName}"?`
    );

    if (!confirmed) {
      return;
    }

    setDraws((prev) => prev.filter((draw) => draw.id !== drawId));
  };

  return (
    <section>
      <TablePrizes draws={draws} onEdit={editDraw} onDelete={deleteDraw} />
    </section>
  );
}
