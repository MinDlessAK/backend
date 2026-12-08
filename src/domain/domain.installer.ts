import './documents/user.document.js';
import './documents/refresh-token.document.js';
import './documents/chat.document.js';
import './documents/message.document.js';

/**
 * Mirrors Equ-Email-Template DomainInstaller — ensures all Mongoose
 * schemas are registered at startup before indexes or repositories run.
 */
export const DomainInstaller = {
  install(): void {
    // Document schemas are registered via side-effect imports above.
  },
};
