/** Class for utility functions */
class Util {
  /**
   * Extend an array just like JQuery's extend.
   * @returns {object} Merged objects.
   */
  static extend() {
    for (let i = 1; i < arguments.length; i++) {
      for (let key in arguments[i]) {
        if (Object.prototype.hasOwnProperty.call(arguments[i], key)) {
          if (key === '__proto__' || key === 'constructor') {
            continue; // Prevent prototype pollution
          }

          if (
            typeof arguments[0][key] === 'object' &&
            typeof arguments[i][key] === 'object'
          ) {
            this.extend(arguments[0][key], arguments[i][key]);
          }
          else {
            arguments[0][key] = arguments[i][key];
          }
        }
      }
    }
    return arguments[0];
  }

  /**
   * Sanitize URL. Expects a plain string, i.e. HTML entities must be decoded already.
   * @param {string} input Input to sanitize.
   * @param {string[]} [allowedProtocols] Allowed protocols including the colon.
   * @returns {string|null} Normalized safe URL or null if invalid/not allowed.
   */
  static sanitizeURL(input, allowedProtocols = ['https:', 'http:']) {
    if (typeof input !== 'string' || input.trim() === '') {
      return null;
    }

    try {
      const url = new URL(input.trim(), document.baseURI);
      return allowedProtocols.includes(url.protocol) ? url.href : null;
    }
    catch {
      return null;
    }
  }

  /**
   * Shuffle array in place.
   * @param {object[]} array Array.
   */
  static shuffleArray(array) {
    let j, x, i;
    for (i = array.length - 1; i > 0; i--) {
      j = Math.floor(Math.random() * (i + 1));
      x = array[i];
      array[i] = array[j];
      array[j] = x;
    }
  }

  /**
   * Find semantics field in the semantics structure by name of the field.
   * Returns first found by depth first search if name used repeatedly.
   * @param {string} fieldName Name of the field to find.
   * @param {object|object[]} semanticsStructure Semantics to look in.
   * @returns {null|object} Returns the field if found, otherwise null.
   */
  static findSemanticsField(fieldName, semanticsStructure) {
    if (Array.isArray(semanticsStructure)) {
      for (let i = 0; i < semanticsStructure.length; i++) {
        const semanticsField = Util.findSemanticsField(fieldName, semanticsStructure[i]);
        if (semanticsField !== null) {
          // Return immediately if field is found
          return semanticsField;
        }
      }
      return null;
    }
    else if (semanticsStructure.name === fieldName) {
      return semanticsStructure;
    }
    else if (semanticsStructure.field) {
      // Process field
      return Util.findSemanticsField(fieldName, semanticsStructure.field);
    }
    else if (semanticsStructure.fields) {
      // Process fields
      return Util.findSemanticsField(fieldName, semanticsStructure.fields);
    }
    else {
      // No matching semantics found within known properties and list structures
      return null;
    }
  }

  /**
   * Decode HTML entities and strip HTML tags until none are left, so the result is safe as text and as HTML.
   * @param {string} input Text, may contain HTML and HTML entities.
   * @returns {string} Plain text.
   */
  static toPlainText(input) {
    if (typeof input !== 'string') {
      return '';
    }

    // Template content is inert, so no scripts or event handlers will run while parsing
    const template = document.createElement('template');

    let text = input;
    let previousText;
    do {
      previousText = text;
      template.innerHTML = previousText;
      text = template.content.textContent;
    } while (text !== previousText);

    return text;
  }
}

export default Util;
