import Util from '@services/h5p-advent-calendar-util.js';
import './h5p-advent-calendar-overlay.scss';

/** Class representing the content */
export default class Overlay {
  /**
   * @class
   * @param {object} [params] Parameters.
   * @param {HTMLElement} params.content Content to set.
   * @param {object} [callbacks] Callbacks.
   */
  constructor(params = {}, callbacks = {}) {
    this.params = Util.extend({
      container: document.body,
      content: document.createElement('div'),
      styleBase: 'h5p-advent-calendar-overlay',
      position: {
        offsetHorizontal : 0,
        offsetVertical : 0,
      },
      a11y: {
        closeWindow: 'Close',
      },
    }, params);

    this.callbacks = Util.extend({
      onClose: () => {},
    }, callbacks);

    this.isVisible = false;
    this.focusableElements = [];

    this.overlay = document.createElement('div');
    this.overlay.classList.add(`${this.params.styleBase}-outer-wrapper`);
    this.overlay.classList.add('h5p-advent-calendar-invisible');
    this.overlay.setAttribute('role', 'dialog');
    this.overlay.setAttribute('aria-modal', 'true');

    this.content = document.createElement('div');
    this.content.classList.add(`${this.params.styleBase}-content`);
    this.content.appendChild(this.params.content);
    this.overlay.appendChild(this.content);

    this.buttonClose = document.createElement('button');
    this.buttonClose.classList.add(`${this.params.styleBase}-button-close`);
    this.buttonClose.setAttribute('aria-label', this.params.a11y.closeWindow);
    this.buttonClose.addEventListener('click', () => {
      this.callbacks.onClose();
    });
    this.overlay.appendChild(this.buttonClose);

    // Trap focus if overlay is visible
    document.addEventListener('focus', (event) => {
      if (!this.isVisible || this.focusableElements.length === 0) {
        return;
      }

      this.trapFocus(event);
    }, true);

    document.addEventListener('keydown', (event) => {
      if (this.isVisible && (event.key === 'Escape' || event.key === 'Esc')) {
        this.callbacks.onClose();
      }
    });

    this.overlay.addEventListener('keydown', (event) => {
      const modified = event.ctrlKey || event.altKey || event.metaKey;
      if (!this.isVisible || event.key !== 'Tab' || event.defaultPrevented || modified) {
        return;
      }

      // At the end of the page, Tab can move to the browser without a document focus event.
      this.updateFocusableElements();
      const first = this.focusableElements[0];
      const last = this.focusableElements.at(-1);
      if (!event.shiftKey && event.target === last) {
        event.preventDefault();
        first.focus();
      }
      else if (event.shiftKey && event.target === first && !first.matches('audio, video, iframe')) {
        event.preventDefault();
        last.focus();
      }
    });

    // Blocker
    this.blocker = document.createElement('div');
    this.blocker.classList.add('h5p-advent-calendar-overlay-blocker');
    this.blocker.classList.add('h5p-advent-calendar-display-none');
    this.blocker.addEventListener('click', () => {
      this.callbacks.onClose();
    });

    // Extra classes
    this.modifierClasses = [];
  }

  /**
   * Return the DOM for this class.
   * @returns {HTMLElement} DOM for this class.
   */
  getDOM() {
    return this.overlay;
  }

  /**
   * Set overlay content.
   * @param {HTMLElement} content Content to set.
   */
  setContent(content) {
    while (this.content.firstChild) {
      this.content.removeChild(this.content.firstChild);
    }
    this.content.appendChild(content);
  }

  /**
   * Set an extra class that can be used for CSS styling.
   * @param {string} className Class name.
   * @param {boolean} [clear] If false, will not erase all other extra classes.
   */
  setModifierClass(className, clear = true) {
    if (clear) {
      this.modifierClasses.forEach((oldClassName) => {
        this.overlay.classList.remove(oldClassName);
      });
      this.modifierClasses = [];
    }

    if (this.modifierClasses.indexOf(className) === -1) {
      this.modifierClasses.push(className);
    }

    this.overlay.classList.add(className);
  }

  /**
   * Trap focus in overlay.
   * @param {Event} event Focus event.
   */
  trapFocus(event) {
    if (this.isChild(event.target)) {
      this.currentFocusElement = event.target;
      return; // Focus is inside overlay
    }

    // Focus was either on first or last overlay element
    if (this.currentFocusElement === this.focusableElements[0]) {
      this.currentFocusElement = this.focusableElements[this.focusableElements.length - 1];
    }
    else {
      this.currentFocusElement = this.focusableElements[0];
    }
    this.currentFocusElement.focus();
  }

  /**
   * Check whether an HTML element is a child of the overlay.
   * @param {HTMLElement} element Element.
   * @returns {boolean} True, if element is a child.
   */
  isChild(element) {
    const parent = element.parentNode;

    if (!parent) {
      return false;
    }

    if (parent === this.overlay) {
      return true;
    }

    return this.isChild(parent);
  }

  /**
   * Update list of focusable elements.
   */
  updateFocusableElements() {
    this.focusableElements = []
      .slice.call(this.overlay.querySelectorAll(
        'video[controls], audio[controls], button, [href], input, select, textarea, iframe, [tabindex]',
      ))
      .filter((element) =>
        !element.matches(':disabled, [tabindex="-1"]') &&
        !element.closest('[inert]') &&
        element.getClientRects().length > 0 &&
        getComputedStyle(element).visibility === 'visible',
      );
  }

  /**
   * Show overlay.
   * @param {string} [title] Accessible name for the current content.
   */
  show(title = this.params.a11y.title) {
    if (title) {
      this.overlay.setAttribute('aria-label', title);
    }
    else {
      this.overlay.removeAttribute('aria-label');
    }

    if (!this.blockerAppended) {
      this.container = document.body.querySelector('.h5p-container');
      this.container.appendChild(this.blocker);
    }
    this.blockerAppended = true;

    this.overlay.classList.remove('h5p-advent-calendar-invisible');
    this.blocker.classList.remove('h5p-advent-calendar-display-none');

    setTimeout(() => {
      this.updateFocusableElements(); // Won't find YouTube elements in iframe

      const focusableInContent = this.focusableElements.filter(
        (element) => this.content.contains(element),
      );

      if (focusableInContent.length === 0) {
        const firstChild = this.content.querySelector('.h5p-advent-calendar-instance-wrapper')?.firstChild;

        firstChild?.setAttribute('tabindex', '0');
        this.updateFocusableElements();

        firstChild?.addEventListener('blur', () => {
          firstChild.removeAttribute('tabindex');
          this.updateFocusableElements();
        }, { once: true });
      }

      this.isVisible = true;
      if (this.focusableElements.length > 0) {
        this.focusableElements[0].focus();
      }
    }, 0);
  }

  /**
   * Hide overlay.
   */
  hide() {
    this.isVisible = false;
    this.overlay.classList.add('h5p-advent-calendar-invisible');
    this.blocker.classList.add('h5p-advent-calendar-display-none');
  }
}
