/**
 * Разметка изображения в тексте письма-оповещения: ![подпись](url).
 */
const imageMarkupRegex = /!\[[^\]]*\]\(https?:\/\/[^\s)]+\)/g;

/**
 * Форматирование обычного текста в HTML
 */
export const createHtml = {
  // форматирование текса описания
  description: function (text) {
    if (!text) {
      return '';
    }
    // Разметка изображений временно скрывается, чтобы адрес картинки не превратился в ссылку <a>.
    const { textWithPlaceholders, images } = this.extractImages(text);
    const htmlWithLink = this.replaceWithUrl(textWithPlaceholders);
    const htmlWithBr = this.replaceWithBr(htmlWithLink);

    return htmlWithBr.replace(/@@IMAGE_(\d+)@@/g, (_match, index) => images[Number(index)]);
  },

  // замена разметки изображений на временные метки
  extractImages: function (text) {
    const images = [];

    const textWithPlaceholders = text.replace(imageMarkupRegex, (markup) => {
      images.push(markup);
      return `@@IMAGE_${images.length - 1}@@`;
    });

    return { textWithPlaceholders, images };
  },

  // замена перевода строки \n на Тэг <br>
  replaceWithBr: function (text = '') {
    return text.replace(/\n/g, '<br />');
  },

  // замена url на Тэг <a> с соответствующим url
  replaceWithUrl: function (text) {
    return text.replace(
      /((http|https):\/\/[^\s]+)/g,
      '<a class="link" target="_blank" rel="noreferrer" href="$1">$1</a>'
    );
  },

  renderTextWithLinks: function (text) {
    const urlRegex = /(https?:\/\/[^\s]+)/g;
    const parts = text.split(urlRegex);

    return parts.map((part, index) =>
      urlRegex.test(part) ? (
        <a key={index} href={part} className="link" target="_blank" rel="noopener noreferrer">
          {part}
        </a>
      ) : (
        part
      )
    );
  },

  /**
   * Добавляет переносы строк вокруг амперсанда для мобильных устройств
   */
  addLineBreaksAroundAmpersand: function (text) {
    if (!text || typeof text !== 'string') {
      return text;
    }
    return text.replace(/&/g, '\n&\n');
  },
};
